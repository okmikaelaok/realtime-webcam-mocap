import { describe, expect, it } from "vitest";
import {
  buildHandShape,
  findClearing,
} from "../../src/components/hand-silhouette";
import type { HandOutline, ImagePoint } from "../../src/pose-core/hands";
import { LANDMARK, LANDMARK_COUNT } from "../../src/pose-core/landmarks";
import { OPEN, palmForwardHand } from "../pose-core/hand-fixture";

const WIDTH = 1280;
const HEIGHT = 720;

const openHand = (size: number, squash = 1, clear = true): HandOutline => ({
  points: palmForwardHand("left", [OPEN, OPEN, OPEN, OPEN]).map(({ x, y }) => ({
    x: 0.5 + (x * size) / WIDTH,
    y: 0.5 - (y * size * squash) / HEIGHT,
  })),
  clear,
});

const shapeOf = (hand: HandOutline) => buildHandShape(hand, WIDTH, HEIGHT)!;

describe("buildHandShape", () => {
  it("draws five separate fingers, each ending at its fingertip", () => {
    const hand = openHand(1000);
    const { fingers } = shapeOf(hand);
    expect(fingers).toHaveLength(5);
    fingers.forEach(({ path }, finger) => {
      const tip = hand.points[4 + finger * 4];
      expect(path.at(-1)!.x).toBeCloseTo(tip.x * WIDTH);
      expect(path.at(-1)!.y).toBeCloseTo(tip.y * HEIGHT);
    });
  });

  it("leaves a gap between open fingers", () => {
    const { fingers } = shapeOf(openHand(1000));
    const [, index, middle] = fingers;
    const apart = Math.abs(index.path.at(-1)!.x - middle.path.at(-1)!.x);
    expect((index.width + middle.width) / 2).toBeLessThan(apart);
  });

  it("makes fingers wider when the hand is closer", () => {
    const far = shapeOf(openHand(500)).fingers[1].width;
    const near = shapeOf(openHand(1000)).fingers[1].width;
    expect(near).toBeCloseTo(far * 2);
  });

  it("keeps fingers thick when the hand points at the camera", () => {
    const flat = shapeOf(openHand(1000)).fingers[1].width;
    const pointing = shapeOf(openHand(1000, 0.1)).fingers[1].width;
    expect(pointing).toBeGreaterThan(flat * 0.6);
  });

  it("skips a hand that is missing or not trusted", () => {
    expect(buildHandShape(null, WIDTH, HEIGHT)).toBeNull();
    expect(buildHandShape(openHand(1000, 1, false), WIDTH, HEIGHT)).toBeNull();
  });
});

describe("findClearing", () => {
  const body: ImagePoint[] = Array.from({ length: LANDMARK_COUNT }, () => ({
    x: 0.5,
    y: 0.9,
  }));
  const place = (index: number, x: number, y: number) => {
    body[index] = { x: x / WIDTH, y: y / HEIGHT };
  };
  place(LANDMARK.nose, 640, 200);
  place(LANDMARK.leftShoulder, 760, 380);
  place(LANDMARK.rightShoulder, 520, 380);
  place(LANDMARK.leftElbow, 960, 520);
  place(LANDMARK.rightElbow, 330, 520);
  place(LANDMARK.leftWrist, 1000, 320);
  place(LANDMARK.rightWrist, 300, 320);
  place(LANDMARK.leftHip, 730, 700);
  place(LANDMARK.rightHip, 550, 700);

  const clearingAt = (x: number, y: number, squash = 1) => {
    const hand = openHand(1000, squash);
    const points = hand.points.map((point) => ({
      x: point.x - 0.5 + x / WIDTH,
      y: point.y - 0.5 + y / HEIGHT,
    }));
    return findClearing({ points, clear: true }, body, "left", WIDTH, HEIGHT);
  };

  it("clears the blur around fingers held away from the body", () => {
    const clearing = clearingAt(1000, 320);
    expect(clearing?.fingers).toHaveLength(4);
  });

  it("stops before the wrist, so the forearm is not cut", () => {
    const { origin, toward } = clearingAt(1000, 320)!;
    expect((320 - origin.y) * toward.y).toBeLessThan(0);
  });

  it("never cuts a hole in the head, chest or other arm", () => {
    expect(clearingAt(640, 320)).toBeNull();
    expect(clearingAt(640, 620)).toBeNull();
    expect(clearingAt(320, 520)).toBeNull();
  });

  it("does nothing when the hand points at the camera or is not trusted", () => {
    expect(clearingAt(1000, 320, 0.1)).toBeNull();
    expect(
      findClearing(openHand(1000, 1, false), body, "left", WIDTH, HEIGHT),
    ).toBeNull();
  });
});
