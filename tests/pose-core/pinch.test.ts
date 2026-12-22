import { describe, expect, it } from "vitest";
import {
  PINCH,
  PinchTracker,
  pinchOpenness,
  type PinchUpdate,
} from "../../src/pose-core/pinch";

const FRAME = 1 / 60;

const run = (
  tracker: PinchTracker,
  frames: number,
  update: Partial<PinchUpdate>,
) => {
  for (let frame = 0; frame < frames; frame++) {
    tracker.update({
      mode: "live",
      tracked: null,
      preset: "keep",
      frozen: false,
      dtSeconds: FRAME,
      ...update,
    });
  }
};

const hand = (gap: number, size = 0.09) => ({
  wrist: { x: 0, y: 0, z: 0 },
  middleKnuckle: { x: 0, y: size, z: 0 },
  thumbTip: { x: 0, y: size, z: 0 },
  indexTip: { x: gap * size, y: size, z: 0 },
});

describe("pinchOpenness", () => {
  it("is 0 for touching fingertips and 1 for a spread hand", () => {
    expect(pinchOpenness(hand(0.2))).toBe(0);
    expect(pinchOpenness(hand(0.6))).toBeCloseTo(0.5, 6);
    expect(pinchOpenness(hand(1.1))).toBe(1);
  });

  it.each([
    ["left fingertip pinch, other fingers spread", 0.42],
    ["right fingertip pinch, other fingers spread", 0.19],
    ["whole hand folded against the thumb", 0.44],
  ])("closes for a %s, as measured on video", (_, gap) => {
    expect(pinchOpenness(hand(gap))).toBe(0);
  });

  it("is open for a relaxed or spread hand, as measured on video", () => {
    expect(pinchOpenness(hand(0.76))).toBe(1);
    expect(pinchOpenness(hand(1.05))).toBe(1);
  });

  it("gives the same result for small and large hands", () => {
    expect(pinchOpenness(hand(0.6, 0.06))).toBeCloseTo(
      pinchOpenness(hand(0.6, 0.11))!,
      6,
    );
  });

  it("gives no answer for a broken hand reading", () => {
    expect(pinchOpenness(hand(0.5, 0))).toBeNull();
    expect(pinchOpenness(hand(Number.NaN))).toBeNull();
  });
});

describe("PinchTracker", () => {
  it("follows a pinch", () => {
    const tracker = new PinchTracker();
    run(tracker, 120, { tracked: 0 });
    expect(tracker.openness).toBeCloseTo(0, 6);
    expect(tracker.status).toBe("following");
  });

  it.each([0, 0.5, 1])(
    "stays at %s for as long as the hand is lost",
    (value) => {
      const tracker = new PinchTracker();
      run(tracker, 120, { tracked: value });
      const before = tracker.openness;
      run(tracker, 1800, { tracked: null });
      expect(tracker.openness).toBe(before);
      expect(tracker.status).toBe("holding");
    },
  );

  it("stops at once, even halfway through closing, when the hand is lost", () => {
    const tracker = new PinchTracker();
    run(tracker, 25, { tracked: 0 });
    const before = tracker.openness;
    expect(before).toBeGreaterThan(0.1);
    expect(before).toBeLessThan(0.9);
    run(tracker, 60, { tracked: null });
    expect(tracker.openness).toBe(before);
  });

  it("ignores a hand that only flashes up for a moment", () => {
    const tracker = new PinchTracker();
    for (let flash = 0; flash < 20; flash++) {
      run(tracker, 5, { tracked: 0 });
      run(tracker, 1, { tracked: null });
    }
    expect(tracker.openness).toBe(1);
  });

  it("never moves faster than the limit", () => {
    const tracker = new PinchTracker();
    for (let frame = 0; frame < 120; frame++) {
      const before = tracker.openness;
      run(tracker, 1, { tracked: frame % 40 < 20 ? 0 : 1 });
      expect(Math.abs(tracker.openness - before)).toBeLessThanOrEqual(
        PINCH.maxSpeedPerSecond * FRAME + 1e-9,
      );
    }
  });

  it("does not flicker when the reading trembles", () => {
    const tracker = new PinchTracker();
    run(tracker, 120, { tracked: 0.5 });
    for (const tracked of [0.52, 0.48, 0.53, 0.47]) {
      run(tracker, 10, { tracked });
      expect(tracker.openness).toBeCloseTo(0.5, 6);
    }
  });

  it.each(["off", "hold"] as const)("keeps its pinch on %s", (mode) => {
    const tracker = new PinchTracker();
    run(tracker, 120, { tracked: 0 });
    run(tracker, 120, { mode, tracked: 1, preset: "open" });
    expect(tracker.openness).toBeCloseTo(0, 6);
  });

  it("keeps its pinch while frozen", () => {
    const tracker = new PinchTracker();
    run(tracker, 120, { tracked: 0 });
    run(tracker, 120, { tracked: 1, frozen: true });
    expect(tracker.openness).toBeCloseTo(0, 6);
  });

  it("uses the preset pinch on Preset, and Keep moves nothing", () => {
    const tracker = new PinchTracker();
    run(tracker, 60, { mode: "clip", preset: "keep", tracked: 0 });
    expect(tracker.openness).toBe(1);
    run(tracker, 60, { mode: "clip", preset: "half", tracked: 0 });
    expect(tracker.openness).toBeCloseTo(0.5, 6);
    run(tracker, 60, { mode: "clip", preset: "closed" });
    expect(tracker.openness).toBeCloseTo(0, 6);
  });
});
