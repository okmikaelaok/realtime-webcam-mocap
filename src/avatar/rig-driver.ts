import { Matrix4, Object3D, PropertyBinding, Quaternion, Vector3 } from "three";
import type {
  BodyTargets,
  BoneTarget,
  DirectionTarget,
} from "@/pose-core/body-targets";
import { BONE_CHILD, BONE_NAMES, type BoneName } from "@/pose-core/bones";
import {
  regionOfBone,
  type RegionId,
  type RegionModes,
} from "@/pose-core/regions";
import { continuousRoll, rollAngle } from "@/pose-core/roll";
import { stepFraction, trackingState } from "@/pose-core/safety";
import { HAND_KNUCKLE, ROLL_BONES, thumbwardLocal } from "./hand-axes";

export const rigNodeName = (bone: BoneName): string =>
  PropertyBinding.sanitizeNodeName(bone);

interface BoneRoll {
  restThumbwardLocal: Vector3;
  share: number;
  angle: number;
  lastGoodMs: number;
}

interface DrivenBone {
  name: BoneName;
  object: Object3D;
  region: RegionId | null;
  restLocal: Quaternion;
  restInAvatar: Quaternion;
  restDirectionLocal: Vector3;
  current: Quaternion;
  lastGoodMs: number;
  roll: BoneRoll | null;
}

export interface RigUpdate {
  targets: BodyTargets | null;
  modes: RegionModes;
  dtSeconds: number;
  nowMs: number;
  frozen: boolean;
  clipPose?: ReadonlyMap<BoneName, Quaternion> | null;
}

const BONE_AXIS = new Vector3(0, 1, 0);

const createRoll = (
  avatar: Object3D,
  name: BoneName,
  object: Object3D,
): BoneRoll | null => {
  const settings = ROLL_BONES[name];
  const hand = settings && avatar.getObjectByName(rigNodeName(settings.hand));
  const thumbward = hand && thumbwardLocal(hand, settings.hand);
  if (!thumbward) return null;
  return {
    restThumbwardLocal: thumbward
      .applyQuaternion(hand.getWorldQuaternion(new Quaternion()))
      .applyQuaternion(object.getWorldQuaternion(new Quaternion()).invert())
      .normalize(),
    share: settings.share,
    angle: 0,
    lastGoodMs: Number.NEGATIVE_INFINITY,
  };
};

const clearRoll = (roll: BoneRoll | null) => {
  if (!roll) return;
  roll.angle = 0;
  roll.lastGoodMs = Number.NEGATIVE_INFINITY;
};

export class RigDriver {
  readonly missingBones: BoneName[] = [];
  private readonly bones: DrivenBone[] = [];
  private readonly avatarQuat = new Quaternion();
  private readonly parentQuat = new Quaternion();
  private readonly parentInverse = new Quaternion();
  private readonly desired = new Quaternion();
  private readonly frameQuat = new Quaternion();
  private readonly fullFrame = new Quaternion();
  private readonly identity = new Quaternion();
  private readonly basis = new Matrix4();
  private readonly restDirectionWorld = new Vector3();
  private readonly targetDirection = new Vector3();
  private readonly restThumbward = new Vector3();
  private readonly targetThumbward = new Vector3();
  private readonly side = new Vector3();
  private readonly up = new Vector3();
  private readonly forward = new Vector3();

  private readonly avatar: Object3D;

  constructor(avatar: Object3D) {
    this.avatar = avatar;
    for (const name of BONE_NAMES) {
      avatar.getObjectByName(rigNodeName(name))?.quaternion.normalize();
    }
    avatar.updateWorldMatrix(true, true);
    const avatarInverse = avatar.getWorldQuaternion(new Quaternion()).invert();

    for (const name of BONE_NAMES) {
      const object = avatar.getObjectByName(rigNodeName(name));
      if (!object) {
        this.missingBones.push(name);
        continue;
      }

      const childBone = BONE_CHILD[name];
      const childName = childBone ? rigNodeName(childBone) : HAND_KNUCKLE[name];
      const child = childName ? object.getObjectByName(childName) : undefined;
      const restDirectionLocal =
        child && child.position.lengthSq() > 1e-12
          ? child.position.clone().normalize()
          : BONE_AXIS.clone();

      this.bones.push({
        name,
        object,
        region: regionOfBone(name),
        restLocal: object.quaternion.clone(),
        restInAvatar: avatarInverse
          .clone()
          .multiply(object.getWorldQuaternion(new Quaternion())),
        restDirectionLocal,
        current: object.quaternion.clone(),
        lastGoodMs: Number.NEGATIVE_INFINITY,
        roll: createRoll(avatar, name, object),
      });
    }
  }

  update({
    targets,
    modes,
    dtSeconds,
    nowMs,
    frozen,
    clipPose,
  }: RigUpdate): void {
    if (frozen) return;
    this.avatar.getWorldQuaternion(this.avatarQuat);

    for (const bone of this.bones) {
      const mode = bone.region ? modes[bone.region] : "hold";
      if (mode !== "live") clearRoll(bone.roll);

      if (mode === "clip") {
        this.desired.copy(clipPose?.get(bone.name) ?? bone.restLocal);
      } else if (mode === "live") {
        const target = targets?.[bone.name];
        const state = trackingState(
          target?.confidence,
          nowMs - bone.lastGoodMs,
        );
        if (state === "tracking" && target) {
          bone.lastGoodMs = nowMs;
          this.solve(bone, target, nowMs);
        } else if (state === "holding") {
          this.desired.copy(bone.current);
        } else {
          clearRoll(bone.roll);
          this.desired.copy(bone.restLocal);
        }
      } else {
        this.desired.copy(bone.restLocal);
      }

      const angle = bone.current.angleTo(this.desired);
      bone.current.slerp(this.desired, stepFraction(angle, dtSeconds));
      bone.object.quaternion.copy(bone.current);
      bone.object.updateMatrixWorld(true);
    }
  }

  reset(): void {
    for (const bone of this.bones) {
      bone.current.copy(bone.restLocal);
      bone.object.quaternion.copy(bone.restLocal);
      bone.lastGoodMs = Number.NEGATIVE_INFINITY;
      clearRoll(bone.roll);
    }
    this.avatar.updateMatrixWorld(true);
  }

  private solve(bone: DrivenBone, target: BoneTarget, nowMs: number): void {
    const parent = bone.object.parent;
    if (parent) parent.getWorldQuaternion(this.parentQuat);
    else this.parentQuat.identity();
    this.parentInverse.copy(this.parentQuat).invert();

    if (target.kind === "direction") {
      const { x, y, z } = target.direction;
      this.targetDirection
        .set(x, y, z)
        .applyQuaternion(this.avatarQuat)
        .normalize();
      this.desired.copy(this.parentQuat).multiply(bone.restLocal);
      this.restDirectionWorld
        .copy(bone.restDirectionLocal)
        .applyQuaternion(this.desired);
      this.frameQuat.setFromUnitVectors(
        this.restDirectionWorld.normalize(),
        this.targetDirection,
      );
      this.desired.premultiply(this.frameQuat);
      if (bone.roll) this.applyRoll(bone.roll, target, nowMs);
      this.desired.premultiply(this.parentInverse);
      return;
    }

    const { side, up, forward } = target.frame;
    this.side.set(side.x, side.y, side.z);
    this.up.set(up.x, up.y, up.z);
    this.forward.set(forward.x, forward.y, forward.z);
    this.basis.makeBasis(this.side, this.up, this.forward);
    this.fullFrame.setFromRotationMatrix(this.basis);
    this.frameQuat.slerpQuaternions(
      this.identity,
      this.fullFrame,
      target.share,
    );
    this.desired
      .copy(this.avatarQuat)
      .multiply(this.frameQuat)
      .multiply(bone.restInAvatar)
      .premultiply(this.parentInverse);
  }

  private applyRoll(
    roll: BoneRoll,
    target: DirectionTarget,
    nowMs: number,
  ): void {
    this.restThumbward
      .copy(roll.restThumbwardLocal)
      .applyQuaternion(this.desired);
    let measured: number | null = null;
    if (target.roll) {
      const { x, y, z } = target.roll.thumbward;
      this.targetThumbward.set(x, y, z).applyQuaternion(this.avatarQuat);
      measured = rollAngle(
        this.targetDirection,
        this.restThumbward,
        this.targetThumbward,
      );
    }

    const state = trackingState(
      measured === null ? undefined : target.roll?.confidence,
      nowMs - roll.lastGoodMs,
    );
    if (state === "tracking" && measured !== null) {
      roll.lastGoodMs = nowMs;
      roll.angle = continuousRoll(roll.angle, measured);
    } else if (state === "lost") {
      roll.angle = 0;
    }

    this.frameQuat.setFromAxisAngle(
      this.targetDirection,
      roll.angle * roll.share,
    );
    this.desired.premultiply(this.frameQuat);
  }
}
