import dancingUrl from "../../assets/presets/dancing.glb?url";
import sixSevenUrl from "../../assets/presets/six-seven.glb?url";
import walkingUrl from "../../assets/presets/walking.glb?url";
import modelUrl from "../../assets/street/Street.glb?url";

export const AVATAR_MODEL_URL = modelUrl;

export const CLIPS = [
  { id: "dancing", label: "Dancing", key: "F1", url: dancingUrl },
  { id: "walking", label: "Walking", key: "F2", url: walkingUrl },
  { id: "six-seven", label: "6-7", key: "F3", url: sixSevenUrl },
] as const;

export type ClipId = (typeof CLIPS)[number]["id"];

export const DEFAULT_CLIP: ClipId = "walking";
