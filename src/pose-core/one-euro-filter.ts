import type { PosePoint } from "./landmarks";

export interface OneEuroSettings {
  minCutoff: number;
  beta: number;
  derivativeCutoff: number;
}

export const DEFAULT_ONE_EURO: OneEuroSettings = {
  minCutoff: 1.0,
  beta: 0.8,
  derivativeCutoff: 1.0,
};

const smoothingFactor = (cutoffHz: number, dtSeconds: number): number => {
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dtSeconds);
};

export class OneEuroFilter {
  private previousValue: number | null = null;
  private previousDerivative = 0;
  private previousTime: number | null = null;

  private readonly settings: OneEuroSettings;

  constructor(settings: OneEuroSettings = DEFAULT_ONE_EURO) {
    this.settings = settings;
  }

  filter(value: number, timeSeconds: number): number {
    if (this.previousValue === null || this.previousTime === null) {
      this.previousValue = value;
      this.previousTime = timeSeconds;
      return value;
    }

    const dt = timeSeconds - this.previousTime;
    if (dt <= 0) return this.previousValue;

    const rawDerivative = (value - this.previousValue) / dt;
    const derivativeAlpha = smoothingFactor(this.settings.derivativeCutoff, dt);
    const derivative =
      derivativeAlpha * rawDerivative +
      (1 - derivativeAlpha) * this.previousDerivative;

    const cutoff =
      this.settings.minCutoff + this.settings.beta * Math.abs(derivative);
    const alpha = smoothingFactor(cutoff, dt);
    const filtered = alpha * value + (1 - alpha) * this.previousValue;

    this.previousValue = filtered;
    this.previousDerivative = derivative;
    this.previousTime = timeSeconds;
    return filtered;
  }

  reset(): void {
    this.previousValue = null;
    this.previousDerivative = 0;
    this.previousTime = null;
  }
}

export class PoseFilter {
  private readonly filters: OneEuroFilter[][];

  constructor(
    pointCount: number,
    settings: OneEuroSettings = DEFAULT_ONE_EURO,
  ) {
    this.filters = Array.from({ length: pointCount }, () => [
      new OneEuroFilter(settings),
      new OneEuroFilter(settings),
      new OneEuroFilter(settings),
    ]);
  }

  filter(points: PosePoint[], timeSeconds: number): PosePoint[] {
    return points.map((point, index) => {
      const [fx, fy, fz] = this.filters[index];
      return {
        x: fx.filter(point.x, timeSeconds),
        y: fy.filter(point.y, timeSeconds),
        z: fz.filter(point.z, timeSeconds),
        visibility: point.visibility,
      };
    });
  }

  reset(): void {
    for (const axisFilters of this.filters) {
      for (const axisFilter of axisFilters) axisFilter.reset();
    }
  }
}
