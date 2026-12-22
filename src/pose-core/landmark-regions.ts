import { LANDMARK_COUNT } from "./landmarks";
import type { RegionId } from "./regions";

const RANGES: [first: number, last: number, region: RegionId][] = [
  [0, 10, "head"],
  [11, 12, "torso"],
  [13, 13, "leftArm"],
  [14, 14, "rightArm"],
  [15, 15, "leftArm"],
  [16, 16, "rightArm"],
  [17, 17, "leftHand"],
  [18, 18, "rightHand"],
  [19, 19, "leftHand"],
  [20, 20, "rightHand"],
  [21, 21, "leftHand"],
  [22, 22, "rightHand"],
  [23, 24, "torso"],
  [25, 32, "legs"],
];

export const LANDMARK_REGION: readonly RegionId[] = Array.from(
  { length: LANDMARK_COUNT },
  (_, index) =>
    RANGES.find(([first, last]) => index >= first && index <= last)![2],
);

const PRIORITY: Record<RegionId, number> = {
  torso: 0,
  head: 1,
  legs: 2,
  leftArm: 3,
  rightArm: 3,
  leftHand: 4,
  rightHand: 4,
};

export const regionOfConnection = (start: number, end: number): RegionId => {
  const a = LANDMARK_REGION[start];
  const b = LANDMARK_REGION[end];
  return PRIORITY[a] >= PRIORITY[b] ? a : b;
};
