import { describe, expect, it } from "vitest";
import {
  matchHands,
  NO_HANDS,
  type HandObservation,
  type ImagePoint,
} from "../../src/pose-core/hands";
import { LANDMARK_COUNT } from "../../src/pose-core/landmarks";

const ASPECT = 16 / 9;

const body = (): ImagePoint[] => {
  const points: ImagePoint[] = Array.from({ length: LANDMARK_COUNT }, () => ({
    x: 0,
    y: 0,
    visibility: 1,
  }));
  points[11] = { x: 0.6, y: 0.4, visibility: 1 };
  points[12] = { x: 0.4, y: 0.4, visibility: 1 };
  points[13] = { x: 0.7, y: 0.6, visibility: 1 };
  points[14] = { x: 0.3, y: 0.6, visibility: 1 };
  points[15] = { x: 0.75, y: 0.3, visibility: 1 };
  points[16] = { x: 0.25, y: 0.3, visibility: 1 };
  return points;
};

const hand = (
  label: string,
  x: number,
  overrides: Partial<HandObservation> = {},
): HandObservation => ({
  label,
  score: 0.9,
  wrist: { x, y: 0.31 },
  points: Array.from({ length: 21 }, () => ({ x, y: 0.31 })),
  world: Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 })),
  index: { x: -0.03, y: 0.08, z: 0 },
  pinky: { x: 0.03, y: 0.08, z: 0 },
  pinch: {
    wrist: { x: 0, y: 0, z: 0 },
    middleKnuckle: { x: 0, y: 0.09, z: 0 },
    thumbTip: { x: 0, y: 0.1, z: 0 },
    indexTip: { x: 0.01, y: 0.1, z: 0 },
  },
  ...overrides,
});

describe("matchHands", () => {
  it("gives each hand to the wrist it sits on", () => {
    const { rolls, pinches } = matchHands(
      body(),
      [hand("Right", 0.25), hand("Left", 0.75)],
      ASPECT,
    );
    expect(rolls.left!.thumbward.x).toBeCloseTo(-1, 6);
    expect(rolls.left!.forward.y).toBeCloseTo(1, 6);
    expect(rolls.left!.confidence).toBe(0.9);
    expect(rolls.right).not.toBeNull();
    expect(pinches).toEqual({ left: 0, right: 0 });
  });

  it("rejects a hand when the two models disagree on left or right", () => {
    expect(matchHands(body(), [hand("Right", 0.75)], ASPECT)).toEqual(NO_HANDS);
  });

  it("rejects a hand that is far from the wrist, such as another person's", () => {
    expect(
      matchHands(body(), [hand("Left", 0.95)], ASPECT).rolls.left,
    ).toBeNull();
  });

  it("rejects both when two hands crowd one wrist", () => {
    const hands = [hand("Left", 0.75), hand("Right", 0.76)];
    expect(matchHands(body(), hands, ASPECT).rolls.left).toBeNull();
  });

  it("ignores the hand when the body model cannot see the wrist", () => {
    const points = body();
    points[15].visibility = 0.2;
    expect(
      matchHands(points, [hand("Left", 0.75)], ASPECT).rolls.left,
    ).toBeNull();
  });

  it("passes on all 21 finger points, only for the hand it accepted", () => {
    const { outlines } = matchHands(
      body(),
      [hand("Left", 0.75), hand("Right", 0.95)],
      ASPECT,
    );
    expect(outlines.left!.points).toHaveLength(21);
    expect(outlines.left!.points[0].x).toBe(0.75);
    expect(outlines.left!.clear).toBe(true);
    expect(outlines.right).toBeNull();
  });

  it("does not trust a hand that is partly outside the picture", () => {
    const cut = hand("Left", 0.75);
    cut.points[8] = { x: 0.75, y: -0.02 };
    const { rolls, pinches, outlines } = matchHands(body(), [cut], ASPECT);
    expect(rolls.left!.confidence).toBe(0);
    expect(pinches.left).toBeNull();
    expect(outlines.left!.clear).toBe(false);
  });

  it("marks the outline unclear whenever the pinch ignores the hand", () => {
    const { outlines, pinches } = matchHands(
      body(),
      [hand("Left", 0.75, { score: 0.4 })],
      ASPECT,
    );
    expect(outlines.left!.clear).toBe(false);
    expect(pinches.left).toBeNull();
  });
});
