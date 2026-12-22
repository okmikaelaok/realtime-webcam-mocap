import type { BoneName } from "./bones";
import { LANDMARK, type PosePoint } from "./landmarks";
import { SAFETY } from "./safety";
import {
  cross,
  direction,
  dot,
  midpoint,
  normalize,
  scale,
  sub,
  vec3,
  type Vec3,
} from "./vec3";

export interface HandRoll {
  forward: Vec3;
  thumbward: Vec3;
  confidence: number;
}

export interface HandRolls {
  left: HandRoll | null;
  right: HandRoll | null;
}

export const NO_ROLLS: HandRolls = { left: null, right: null };

export interface DirectionTarget {
  kind: "direction";
  direction: Vec3;
  confidence: number;
  roll?: HandRoll;
}

export interface Frame {
  side: Vec3;
  up: Vec3;
  forward: Vec3;
}

export interface FrameTarget {
  kind: "frame";
  frame: Frame;
  share: number;
  confidence: number;
}

export type BoneTarget = DirectionTarget | FrameTarget;

export type BodyTargets = Partial<Record<BoneName, BoneTarget>>;

export const WORLD_UP = vec3(0, 1, 0);

const confidenceOf = (...points: PosePoint[]): number =>
  Math.min(...points.map((point) => point.visibility));

const directionTarget = (
  from: PosePoint,
  to: PosePoint,
): DirectionTarget | null => {
  const dir = direction(from, to);
  return dir
    ? { kind: "direction", direction: dir, confidence: confidenceOf(from, to) }
    : null;
};

const palmTarget = (hand: HandRoll | null): DirectionTarget | null =>
  hand && {
    kind: "direction",
    direction: hand.forward,
    confidence: hand.confidence,
    roll: hand,
  };

const withRoll = (
  target: DirectionTarget | null,
  roll: HandRoll | null,
): DirectionTarget | null => (target && roll ? { ...target, roll } : target);

export const frameFromSideAndUp = (
  sideHint: Vec3,
  upHint: Vec3,
): Frame | null => {
  const side = normalize(sideHint);
  if (!side) return null;
  const up = normalize(sub(upHint, scale(side, dot(upHint, side))));
  if (!up) return null;
  return { side, up, forward: cross(side, up) };
};

export const frameFromSideAndForward = (
  sideHint: Vec3,
  forwardHint: Vec3,
): Frame | null => {
  const side = normalize(sideHint);
  if (!side) return null;
  const forward = normalize(
    sub(forwardHint, scale(side, dot(forwardHint, side))),
  );
  if (!forward) return null;
  return { side, up: cross(forward, side), forward };
};

const torsoFrame = (
  points: PosePoint[],
): { frame: Frame; confidence: number } | null => {
  const leftShoulder = points[LANDMARK.leftShoulder];
  const rightShoulder = points[LANDMARK.rightShoulder];
  const leftHip = points[LANDMARK.leftHip];
  const rightHip = points[LANDMARK.rightHip];
  const shoulderConfidence = confidenceOf(leftShoulder, rightShoulder);
  const hipConfidence = confidenceOf(leftHip, rightHip);
  const side = sub(leftShoulder, rightShoulder);

  const hipsVisible = hipConfidence >= SAFETY.minVisibility;
  const upHint = hipsVisible
    ? sub(midpoint(leftShoulder, rightShoulder), midpoint(leftHip, rightHip))
    : WORLD_UP;
  const frame = frameFromSideAndUp(side, upHint);
  if (!frame) return null;
  return {
    frame,
    confidence: hipsVisible
      ? Math.min(shoulderConfidence, hipConfidence)
      : shoulderConfidence,
  };
};

const headFrame = (
  points: PosePoint[],
): { frame: Frame; confidence: number } | null => {
  const leftEar = points[LANDMARK.leftEar];
  const rightEar = points[LANDMARK.rightEar];
  const nose = points[LANDMARK.nose];
  const frame = frameFromSideAndForward(
    sub(leftEar, rightEar),
    sub(nose, midpoint(leftEar, rightEar)),
  );
  if (!frame) return null;
  return { frame, confidence: confidenceOf(leftEar, rightEar, nose) };
};

export const computeBodyTargets = (
  points: PosePoint[],
  rolls: HandRolls = NO_ROLLS,
): BodyTargets => {
  const p = (index: number) => points[index];
  const targets: BodyTargets = {};
  const set = (bone: BoneName, target: BoneTarget | null) => {
    if (target) targets[bone] = target;
  };

  set(
    "UpperArm.L",
    directionTarget(p(LANDMARK.leftShoulder), p(LANDMARK.leftElbow)),
  );
  set(
    "Forearm.L",
    withRoll(
      directionTarget(p(LANDMARK.leftElbow), p(LANDMARK.leftWrist)),
      rolls.left,
    ),
  );
  set("Palm.L", palmTarget(rolls.left));
  set(
    "UpperArm.R",
    directionTarget(p(LANDMARK.rightShoulder), p(LANDMARK.rightElbow)),
  );
  set(
    "Forearm.R",
    withRoll(
      directionTarget(p(LANDMARK.rightElbow), p(LANDMARK.rightWrist)),
      rolls.right,
    ),
  );
  set("Palm.R", palmTarget(rolls.right));

  set("Thigh.L", directionTarget(p(LANDMARK.leftHip), p(LANDMARK.leftKnee)));
  set("Shin.L", directionTarget(p(LANDMARK.leftKnee), p(LANDMARK.leftAnkle)));
  set(
    "Foot.L",
    directionTarget(p(LANDMARK.leftAnkle), p(LANDMARK.leftFootIndex)),
  );
  set("Thigh.R", directionTarget(p(LANDMARK.rightHip), p(LANDMARK.rightKnee)));
  set("Shin.R", directionTarget(p(LANDMARK.rightKnee), p(LANDMARK.rightAnkle)));
  set(
    "Foot.R",
    directionTarget(p(LANDMARK.rightAnkle), p(LANDMARK.rightFootIndex)),
  );

  const torso = torsoFrame(points);
  if (torso) {
    set("Spine", {
      kind: "frame",
      frame: torso.frame,
      share: 0.5,
      confidence: torso.confidence,
    });
    set("Chest", {
      kind: "frame",
      frame: torso.frame,
      share: 1,
      confidence: torso.confidence,
    });
  }

  const head = headFrame(points);
  if (head) {
    set("Neck", {
      kind: "frame",
      frame: head.frame,
      share: 0.5,
      confidence: head.confidence,
    });
    set("Skull", {
      kind: "frame",
      frame: head.frame,
      share: 1,
      confidence: head.confidence,
    });
  }

  return targets;
};
