import { describe, expect, it } from "vitest";
import type { ImagePoint } from "../../src/pose-core/hands";
import { ImagePointFilter } from "../../src/pose-core/image-point-filter";
import { DEFAULT_ONE_EURO } from "../../src/pose-core/one-euro-filter";

const FRAME = 1 / 30;
const at = (x: number): ImagePoint[] => [{ x, y: 0.5, visibility: 0.9 }];

describe("ImagePointFilter", () => {
  it("steadies a shaky point that is standing still", () => {
    const filter = new ImagePointFilter(1);
    const shown = Array.from(
      { length: 60 },
      (_, frame) =>
        filter.smooth(at(0.5 + (frame % 2 ? 0.004 : -0.004)), frame * FRAME)![0]
          .x,
    ).slice(30);
    expect(Math.max(...shown) - Math.min(...shown)).toBeLessThan(0.008 / 2);
  });

  it("stays close to a fast hand, so shapes do not trail behind it", () => {
    const filter = new ImagePointFilter(1);
    let shown = 0;
    for (let frame = 0; frame <= 15; frame++) {
      shown = filter.smooth(at(0.2 + frame * 0.04), frame * FRAME)![0].x;
    }
    expect(0.8 - shown).toBeLessThan(0.04);
  });

  it("starts fresh after a loss, so a hand does not slide in from its old place", () => {
    const filter = new ImagePointFilter(1);
    filter.smooth(at(0.1), 0);
    expect(filter.smooth(null, FRAME)).toBeNull();
    expect(filter.smooth(at(0.9), 2 * FRAME)![0].x).toBe(0.9);
  });

  it("keeps how sure the model is", () => {
    const filter = new ImagePointFilter(1);
    expect(filter.smooth(at(0.5), 0)![0].visibility).toBe(0.9);
  });
});

describe("avatar smoothing", () => {
  it("uses the measured setting that steadies a still body", () => {
    expect(DEFAULT_ONE_EURO.minCutoff).toBe(0.5);
  });
});
