import { stepFraction } from "./safety";
import type { RegionMode } from "./regions";
import { length, sub, type Vec3 } from "./vec3";

export const PINCH = {
  closedGap: 0.45,
  openGap: 0.75,
  deadband: 0.05,
  settleMs: 150,
  maxSpeedPerSecond: 1.5,
} as const;

export const PINCH_PRESETS = ["keep", "open", "half", "closed"] as const;

export type PinchPreset = (typeof PINCH_PRESETS)[number];

export const PINCH_PRESET_LABELS: Record<PinchPreset, string> = {
  keep: "Keep",
  open: "Open",
  half: "Half",
  closed: "Closed",
};

const PRESET_OPENNESS: Record<PinchPreset, number | null> = {
  keep: null,
  open: 1,
  half: 0.5,
  closed: 0,
};

export interface PinchPoints {
  wrist: Vec3;
  middleKnuckle: Vec3;
  thumbTip: Vec3;
  indexTip: Vec3;
}

export const pinchOpenness = (hand: PinchPoints): number | null => {
  const palm = length(sub(hand.middleKnuckle, hand.wrist));
  const gap = length(sub(hand.thumbTip, hand.indexTip)) / palm;
  if (!Number.isFinite(gap)) return null;
  const openness = (gap - PINCH.closedGap) / (PINCH.openGap - PINCH.closedGap);
  return Math.min(1, Math.max(0, openness));
};

export type PinchStatus = "following" | "preset" | "holding" | "frozen" | "off";

export interface PinchUpdate {
  mode: RegionMode;
  tracked: number | null;
  preset: PinchPreset;
  frozen: boolean;
  dtSeconds: number;
}

export class PinchTracker {
  openness = 1;
  status: PinchStatus = "off";
  private goal = 1;
  private seenMs = 0;

  update({ mode, tracked, preset, frozen, dtSeconds }: PinchUpdate): void {
    const seen = mode === "live" && tracked !== null && !frozen;
    this.seenMs = seen ? this.seenMs + dtSeconds * 1000 : 0;

    const target = this.resolve(mode, tracked, preset, frozen);
    if (target === null) {
      this.goal = this.openness;
      return;
    }

    const atEnd = target === 0 || target === 1;
    if (atEnd || Math.abs(target - this.goal) > PINCH.deadband) {
      this.goal = target;
    }
    const distance = this.goal - this.openness;
    this.openness +=
      distance *
      stepFraction(Math.abs(distance), dtSeconds, PINCH.maxSpeedPerSecond);
  }

  private resolve(
    mode: RegionMode,
    tracked: number | null,
    preset: PinchPreset,
    frozen: boolean,
  ): number | null {
    if (frozen) {
      this.status = "frozen";
      return null;
    }
    if (mode === "live") {
      const settled = tracked !== null && this.seenMs >= PINCH.settleMs;
      this.status = settled ? "following" : "holding";
      return settled ? tracked : null;
    }
    if (mode === "clip") {
      this.status = preset === "keep" ? "holding" : "preset";
      return PRESET_OPENNESS[preset];
    }
    this.status = mode === "hold" ? "holding" : "off";
    return null;
  }
}
