import type { BoneName } from "./bones";

export const REGION_IDS = [
  "head",
  "torso",
  "leftArm",
  "rightArm",
  "leftHand",
  "rightHand",
  "legs",
] as const;

export type RegionId = (typeof REGION_IDS)[number];

export const REGION_MODES = ["live", "clip", "hold", "off"] as const;

export type RegionMode = (typeof REGION_MODES)[number];

export type RegionModes = Record<RegionId, RegionMode>;

export const REGION_LABELS: Record<RegionId, string> = {
  head: "Head",
  torso: "Torso",
  leftArm: "Left arm",
  rightArm: "Right arm",
  leftHand: "Left hand",
  rightHand: "Right hand",
  legs: "Legs",
};

export const REGION_MODE_LABELS: Record<RegionMode, string> = {
  live: "Live",
  clip: "Preset",
  hold: "Hold",
  off: "Off",
};

export const REGION_BONES: Record<RegionId, readonly BoneName[]> = {
  head: ["Neck", "Skull"],
  torso: ["Spine", "Chest"],
  leftArm: ["UpperArm.L", "Forearm.L"],
  rightArm: ["UpperArm.R", "Forearm.R"],
  leftHand: ["Palm.L"],
  rightHand: ["Palm.R"],
  legs: [
    "Thigh.L",
    "Shin.L",
    "Foot.L",
    "Toe.L",
    "Thigh.R",
    "Shin.R",
    "Foot.R",
    "Toe.R",
  ],
};

export const regionOfBone = (bone: BoneName): RegionId | null => {
  for (const region of REGION_IDS) {
    if (REGION_BONES[region].includes(bone)) return region;
  }
  return null;
};

export const createRegionModes = (): RegionModes => ({
  head: "off",
  torso: "off",
  leftArm: "off",
  rightArm: "off",
  leftHand: "off",
  rightHand: "off",
  legs: "off",
});
