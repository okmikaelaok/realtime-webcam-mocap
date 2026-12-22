import dancingUrl from "../../assets/presets/dancing.glb?url";
import sixSevenUrl from "../../assets/presets/six-seven.glb?url";
import walkingUrl from "../../assets/presets/walking.glb?url";
import modelUrl from "../../assets/street/Street.glb?url";
import type { RegionModes } from "@/pose-core/regions";

export const AVATAR_MODEL_URL = modelUrl;

export const CLIPS = [
  { id: "dancing", label: "Dancing", key: "F1", url: dancingUrl },
  { id: "walking", label: "Walking", key: "F2", url: walkingUrl },
  { id: "six-seven", label: "6-7", key: "F3", url: sixSevenUrl },
] as const;

export type ClipId = (typeof CLIPS)[number]["id"];

export const CLIP_REGION_MODES: Partial<Record<ClipId, RegionModes>> = {
  "six-seven": {
    head: "off",
    torso: "clip",
    leftArm: "clip",
    rightArm: "clip",
    leftHand: "clip",
    rightHand: "clip",
    legs: "off",
  },
};

export const DEFAULT_CLIP: ClipId = "walking";
