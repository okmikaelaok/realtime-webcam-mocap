import type { ImagePoint } from "./hands";
import { PoseFilter, type OneEuroSettings } from "./one-euro-filter";

export const PREVIEW_ONE_EURO: OneEuroSettings = {
  minCutoff: 1.0,
  beta: 5,
  derivativeCutoff: 1.0,
};

export class ImagePointFilter {
  private readonly filter: PoseFilter;

  constructor(pointCount: number) {
    this.filter = new PoseFilter(pointCount, PREVIEW_ONE_EURO);
  }

  smooth<T extends ImagePoint>(
    points: T[] | null,
    timeSeconds: number,
  ): T[] | null {
    if (!points) {
      this.reset();
      return null;
    }
    const smoothed = this.filter.filter(
      points.map(({ x, y }) => ({ x, y, z: 0, visibility: 1 })),
      timeSeconds,
    );
    return points.map((point, index) => ({
      ...point,
      x: smoothed[index].x,
      y: smoothed[index].y,
    }));
  }

  reset(): void {
    this.filter.reset();
  }
}
