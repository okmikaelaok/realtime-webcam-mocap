import type { HandRoll, HandRolls } from "./body-targets";
import {
  handPose,
  type HandPoses,
  type Side,
  type TrackedHandPose,
} from "./fingers";
import { pinchOpenness, type PinchPoints } from "./pinch";
import { isInFrame, LANDMARK } from "./landmarks";
import { SAFETY } from "./safety";
import { direction, type Vec3 } from "./vec3";

export interface ImagePoint {
  x: number;
  y: number;
  visibility?: number;
}

export interface HandObservation {
  label: string;
  score: number;
  wrist: ImagePoint;
  points: ImagePoint[];
  world: Vec3[];
  index: Vec3;
  pinky: Vec3;
  pinch: PinchPoints;
}

export interface HandOutline {
  points: ImagePoint[];
  clear: boolean;
}

export interface MatchedHands {
  rolls: HandRolls;
  pinches: { left: number | null; right: number | null };
  outlines: { left: HandOutline | null; right: HandOutline | null };
  fingers: HandPoses;
}

export const NO_HANDS: MatchedHands = {
  rolls: { left: null, right: null },
  pinches: { left: null, right: null },
  outlines: { left: null, right: null },
  fingers: { left: null, right: null },
};

export const HAND_POINT_COUNT = 21;

export const HAND_LANDMARK = {
  wrist: 0,
  thumbTip: 4,
  indexKnuckle: 5,
  indexTip: 8,
  middleKnuckle: 9,
  pinkyKnuckle: 17,
};

export const MAX_WRIST_GAP = 0.3;

const SIDES = {
  left: {
    label: "Left",
    wrist: LANDMARK.leftWrist,
    elbow: LANDMARK.leftElbow,
  },
  right: {
    label: "Right",
    wrist: LANDMARK.rightWrist,
    elbow: LANDMARK.rightElbow,
  },
} as const;

const rollOf = (hand: HandObservation | null): HandRoll | null => {
  if (!hand) return null;
  const thumbward = direction(hand.pinky, hand.index);
  const forward = direction(hand.pinch.wrist, hand.pinch.middleKnuckle);
  return thumbward && forward && { forward, thumbward, confidence: hand.score };
};

const pinchOf = (hand: HandObservation | null): number | null =>
  hand && hand.score >= SAFETY.minVisibility ? pinchOpenness(hand.pinch) : null;

const outlineOf = (hand: HandObservation | null): HandOutline | null =>
  hand && { points: hand.points, clear: hand.score >= SAFETY.minVisibility };

const fingersOf = (
  hand: HandObservation | null,
  side: Side,
): TrackedHandPose | null => {
  const pose = hand && handPose(hand.world, side);
  return pose && { pose, confidence: hand.score };
};

export const matchHands = (
  body: ImagePoint[],
  hands: HandObservation[],
  aspect: number,
): MatchedHands => {
  const gap = (a: ImagePoint, b: ImagePoint) =>
    Math.hypot((a.x - b.x) * aspect, a.y - b.y);
  const shoulders = gap(
    body[LANDMARK.leftShoulder],
    body[LANDMARK.rightShoulder],
  );

  const handAt = (side: keyof typeof SIDES): HandObservation | null => {
    const { label, wrist, elbow } = SIDES[side];
    const other = SIDES[side === "left" ? "right" : "left"].wrist;
    const visibility = body[wrist].visibility ?? 0;
    if (visibility < SAFETY.minVisibility) return null;
    const limit =
      MAX_WRIST_GAP * Math.max(shoulders, gap(body[elbow], body[wrist]));

    const nearby = hands.filter((hand) => {
      const own = gap(hand.wrist, body[wrist]);
      return own <= limit && own < gap(hand.wrist, body[other]);
    });
    if (nearby.length !== 1 || nearby[0].label !== label) return null;

    const [hand] = nearby;
    const complete = hand.points.every(isInFrame);
    return { ...hand, score: complete ? Math.min(visibility, hand.score) : 0 };
  };

  const left = handAt("left");
  const right = handAt("right");
  return {
    rolls: { left: rollOf(left), right: rollOf(right) },
    pinches: { left: pinchOf(left), right: pinchOf(right) },
    outlines: { left: outlineOf(left), right: outlineOf(right) },
    fingers: {
      left: fingersOf(left, "left"),
      right: fingersOf(right, "right"),
    },
  };
};
