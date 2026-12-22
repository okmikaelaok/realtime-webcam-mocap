import type { FingerId } from "@/pose-core/fingers";
import type { RegionMode } from "@/pose-core/regions";

export type SkeletonBackground = "video" | "plain";

export interface SkeletonPalette {
  lines: Record<RegionMode, string>;
  left: string;
  right: string;
  fingers: Record<FingerId, string>;
  shadow: string | null;
}

export const SKELETON_PALETTES: Record<SkeletonBackground, SkeletonPalette> = {
  video: {
    lines: {
      live: "#ffffff",
      clip: "#a78bfa",
      hold: "#fbbf24",
      off: "#94a3b8",
    },
    left: "#ff8a00",
    right: "#00d9e7",
    fingers: {
      Thumb: "#ffb27a",
      Index: "#d17bff",
      Middle: "#ffd60a",
      Ring: "#4ade80",
      Pinky: "#4da3ff",
    },
    shadow: "rgba(2, 6, 23, 0.55)",
  },
  plain: {
    lines: {
      live: "#334155",
      clip: "#7c3aed",
      hold: "#b45309",
      off: "#94a3b8",
    },
    left: "#f97316",
    right: "#06b6d4",
    fingers: {
      Thumb: "#ea580c",
      Index: "#a21caf",
      Middle: "#ca8a04",
      Ring: "#16a34a",
      Pinky: "#2563eb",
    },
    shadow: null,
  },
};
