import { Quaternion, Vector3, type Object3D } from "three";
import {
  FINGER_IDS,
  outOfFrame,
  palmFrame,
  type FingerId,
  type FingerPart,
  type HandPoses,
  type PalmFrame,
  type Side,
} from "@/pose-core/fingers";
import type { RegionModes } from "@/pose-core/regions";
import { stepFraction, trackingState } from "@/pose-core/safety";
import type { Vec3 } from "@/pose-core/vec3";

const SIDES: readonly { side: Side; suffix: "L" | "R" }[] = [
  { side: "left", suffix: "L" },
  { side: "right", suffix: "R" },
];

const MAX_THUMB_SWING = (75 * Math.PI) / 180;
const BONE_AXIS = new Vector3(0, 1, 0);
const WRIST: Vec3 = { x: 0, y: 0, z: 0 };

interface Joint {
  part: FingerPart;
  object: Object3D;
  rest: Quaternion;
  restDirection: Vector3;
  desired: Quaternion;
  current: Quaternion;
}

interface Finger {
  id: FingerId;
  joints: Joint[];
}

interface Hand {
  side: Side;
  frame: PalmFrame;
  fingers: Finger[];
  lastGoodMs: number;
}

export interface FingerUpdate {
  poses: HandPoses | null;
  modes: RegionModes;
  dtSeconds: number;
  nowMs: number;
  frozen: boolean;
}

const FINGER_BONES: readonly FingerPart[] = ["proximal", "middle", "distal"];
const THUMB_BONES: readonly FingerPart[] = ["middle", "distal"];

const createJoint = (
  object: Object3D,
  direction: Vector3,
  part: FingerPart,
): Joint => {
  object.quaternion.normalize();
  return {
    part,
    object,
    rest: object.quaternion.clone(),
    restDirection: direction.clone().normalize(),
    desired: object.quaternion.clone(),
    current: object.quaternion.clone(),
  };
};

const createHand = (
  avatar: Object3D,
  side: Side,
  suffix: "L" | "R",
): Hand | null => {
  const fingers: Finger[] = [];
  for (const id of FINGER_IDS) {
    const parts = id === "Thumb" ? THUMB_BONES : FINGER_BONES;
    const bones = parts.flatMap(
      (_, index) => avatar.getObjectByName(`${id}${index + 1}${suffix}`) ?? [],
    );
    if (bones.length < parts.length) return null;
    fingers.push({
      id,
      joints: bones.map((bone, index) =>
        createJoint(
          bone,
          bones[index + 1]?.position ?? BONE_AXIS,
          parts[index],
        ),
      ),
    });
  }
  const knuckle = (id: FingerId): Vec3 =>
    fingers.find((finger) => finger.id === id)!.joints[0].object.position;
  const frame = palmFrame(
    WRIST,
    knuckle("Index"),
    knuckle("Middle"),
    knuckle("Pinky"),
    side,
  );
  return (
    frame && { side, frame, fingers, lastGoodMs: Number.NEGATIVE_INFINITY }
  );
};

export class FingerDriver {
  private readonly hands: Hand[];
  private readonly rest = new Vector3();
  private readonly target = new Vector3();
  private readonly swing = new Quaternion();
  private readonly inverse = new Quaternion();
  private readonly parent = new Quaternion();
  private readonly identity = new Quaternion();

  constructor(avatar: Object3D) {
    this.hands = SIDES.flatMap(({ side, suffix }) => {
      const hand = createHand(avatar, side, suffix);
      return hand ? [hand] : [];
    });
  }

  get ready(): boolean {
    return this.hands.length === SIDES.length;
  }

  update({ poses, modes, dtSeconds, nowMs, frozen }: FingerUpdate): void {
    if (frozen) return;
    for (const hand of this.hands) {
      this.aim(hand, poses, modes, nowMs);
      for (const { joints } of hand.fingers) {
        for (const joint of joints) {
          const angle = joint.current.angleTo(joint.desired);
          joint.current.slerp(joint.desired, stepFraction(angle, dtSeconds));
          joint.object.quaternion.copy(joint.current);
        }
      }
    }
  }

  private aim(
    hand: Hand,
    poses: HandPoses | null,
    modes: RegionModes,
    nowMs: number,
  ): void {
    const live = modes[`${hand.side}Hand`] === "live";
    const tracked = live ? poses?.[hand.side] : null;
    const state = live
      ? trackingState(tracked?.confidence, nowMs - hand.lastGoodMs)
      : "lost";

    if (state === "tracking" && tracked) {
      hand.lastGoodMs = nowMs;
      for (const { id, joints } of hand.fingers) {
        this.parent.identity();
        for (const joint of joints) {
          this.solve(joint, hand.frame, tracked.pose[id][joint.part], id);
          this.parent.multiply(joint.desired);
        }
      }
      return;
    }

    for (const { joints } of hand.fingers) {
      for (const joint of joints) {
        joint.desired.copy(state === "holding" ? joint.current : joint.rest);
      }
    }
    if (state === "lost") hand.lastGoodMs = Number.NEGATIVE_INFINITY;
  }

  private solve(
    joint: Joint,
    frame: PalmFrame,
    direction: Vec3,
    id: FingerId,
  ): void {
    const { x, y, z } = outOfFrame(frame, direction);
    this.target
      .set(x, y, z)
      .applyQuaternion(this.inverse.copy(this.parent).invert())
      .normalize();
    this.rest.copy(joint.restDirection).applyQuaternion(joint.rest);
    this.swing.setFromUnitVectors(this.rest, this.target);
    if (id === "Thumb") {
      const angle = this.identity.angleTo(this.swing);
      if (angle > MAX_THUMB_SWING) {
        this.swing.slerpQuaternions(
          this.identity,
          this.swing.clone(),
          MAX_THUMB_SWING / angle,
        );
      }
    }
    joint.desired.copy(this.swing).multiply(joint.rest);
  }
}
