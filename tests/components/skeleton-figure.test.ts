import { describe, expect, it } from "vitest";
import { SKELETON_PALETTES } from "../../src/components/skeleton-colors";
import { buildFigure } from "../../src/components/skeleton-figure";
import type { ImagePoint, MatchedHands } from "../../src/pose-core/hands";
import { LANDMARK, LANDMARK_COUNT } from "../../src/pose-core/landmarks";
import {
  createRegionModes,
  type RegionModes,
} from "../../src/pose-core/regions";

const palette = SKELETON_PALETTES.video;
const HAND_WRIST = { x: 0.8, y: 0.5 };

const body: ImagePoint[] = Array.from({ length: LANDMARK_COUNT }, () => ({
  x: 0.5,
  y: 0.5,
  visibility: 1,
}));

const hand = (clear: boolean): MatchedHands["outlines"] => ({
  left: {
    points: Array.from({ length: 21 }, (_, index) => ({
      ...HAND_WRIST,
      y: HAND_WRIST.y - index * 0.01,
    })),
    clear,
  },
  right: null,
});

const NO_HANDS: MatchedHands["outlines"] = { left: null, right: null };

const build = (hands: MatchedHands["outlines"], modes: Partial<RegionModes>) =>
  buildFigure({
    body,
    hands,
    modes: { ...createRegionModes(), ...modes },
    palette,
    bodyConnections: [
      { start: LANDMARK.leftElbow, end: LANDMARK.leftWrist },
      { start: LANDMARK.leftWrist, end: LANDMARK.leftIndex },
    ],
    handConnections: [
      { start: 0, end: 5 },
      { start: 5, end: 6 },
    ],
    width: 1280,
    height: 720,
  });

describe("buildFigure", () => {
  it("joins the arm to the detailed hand and drops the rough one", () => {
    const { lines } = build(hand(true), { leftArm: "live", leftHand: "live" });
    expect(lines).toHaveLength(3);
    expect(lines[0].to).toMatchObject(HAND_WRIST);
  });

  it("keeps the rough hand when there is no detailed one", () => {
    const { lines } = build(NO_HANDS, { leftHand: "live" });
    expect(lines).toHaveLength(2);
    expect(lines[0].to).toBe(body[LANDMARK.leftWrist]);
  });

  it("colors fingers only while the hand is Live", () => {
    const finger = (modes: Partial<RegionModes>) =>
      build(hand(true), modes).lines.at(-1)!.color;
    expect(finger({ leftHand: "live" })).toBe(palette.fingers.Index);
    expect(finger({ leftHand: "clip" })).toBe(palette.lines.clip);
    expect(finger({ leftHand: "off" })).toBe(palette.lines.off);
  });

  it("marks every finger line unsure when the hand is not trusted", () => {
    const { lines } = build(hand(false), { leftHand: "live" });
    expect(lines.slice(-2).map((line) => line.clear)).toEqual([false, false]);
  });
});
