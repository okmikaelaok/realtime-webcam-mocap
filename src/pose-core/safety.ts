export const SAFETY = {
  maxAngularSpeedRadPerSecond: Math.PI * 1.5,
  minVisibility: 0.5,
  lostTrackingHoldMs: 300,
  resumeSteadyMs: 300,
  resumeRampMs: 700,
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

export const isTrusted = (confidence: number | undefined): boolean =>
  confidence !== undefined && confidence >= SAFETY.minVisibility;

const easeInOut = (progress: number): number => {
  const t = Math.min(1, Math.max(0, progress));
  return t * t * (3 - 2 * t);
};

export class TrackingGate {
  private lastSeenMs = Number.NEGATIVE_INFINITY;
  private steadySinceMs: number | null = null;
  private moving = false;
  private seenNow = false;

  get seen(): boolean {
    return this.seenNow;
  }

  get paused(): boolean {
    return !this.moving;
  }

  update(seen: boolean, nowMs: number): number {
    this.seenNow = seen;
    const lost = nowMs - this.lastSeenMs > SAFETY.lostTrackingHoldMs;
    if (!seen) {
      if (lost || !this.moving) this.disengage();
      return 0;
    }
    if (lost || this.steadySinceMs === null) this.steadySinceMs = nowMs;
    this.lastSeenMs = nowMs;
    const movingMs = nowMs - this.steadySinceMs - SAFETY.resumeSteadyMs;
    this.moving = movingMs >= 0;
    return easeInOut(movingMs / SAFETY.resumeRampMs);
  }

  reset(): void {
    this.seenNow = false;
    this.lastSeenMs = Number.NEGATIVE_INFINITY;
    this.disengage();
  }

  private disengage(): void {
    this.steadySinceMs = null;
    this.moving = false;
  }
}

export const freshTargets = <T>(
  frame: { targets: T | null; timeMs: number } | null,
  nowMs: number,
  maxAgeMs: number = SAFETY.lostTrackingHoldMs,
): T | null =>
  frame && nowMs - frame.timeMs <= maxAgeMs ? frame.targets : null;
