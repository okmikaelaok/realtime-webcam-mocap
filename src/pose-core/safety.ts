export const SAFETY = {
  maxAngularSpeedRadPerSecond: Math.PI * 1.5,
  minVisibility: 0.5,
  lostTrackingHoldMs: 300,
} as const;

export const stepFraction = (
  angleRad: number,
  dtSeconds: number,
  maxSpeedRadPerSecond: number = SAFETY.maxAngularSpeedRadPerSecond,
): number => {
  if (angleRad <= 0 || dtSeconds <= 0) return angleRad <= 0 ? 1 : 0;
  const maxStep = maxSpeedRadPerSecond * dtSeconds;
  return angleRad <= maxStep ? 1 : maxStep / angleRad;
};

export type TrackingState = "tracking" | "holding" | "lost";

export const trackingState = (
  confidence: number | undefined,
  msSinceLastGood: number,
): TrackingState => {
  if (confidence !== undefined && confidence >= SAFETY.minVisibility)
    return "tracking";
  return msSinceLastGood <= SAFETY.lostTrackingHoldMs ? "holding" : "lost";
};

export const freshTargets = <T>(
  frame: { targets: T | null; timeMs: number } | null,
  nowMs: number,
  maxAgeMs: number = SAFETY.lostTrackingHoldMs,
): T | null =>
  frame && nowMs - frame.timeMs <= maxAgeMs ? frame.targets : null;
