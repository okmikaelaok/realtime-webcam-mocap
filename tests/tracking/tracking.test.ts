import { describe, expect, it } from "vitest";
import { nextPreviewView } from "../../src/components/preview-view";
import { freshTargets, SAFETY } from "../../src/pose-core/safety";
import {
  fromRedChannel,
  showsPerson,
  toSilhouetteMask,
} from "../../src/tracking/silhouette-mask";

describe("toSilhouetteMask", () => {
  it("keeps person pixels opaque and the rest transparent, at a smaller size", () => {
    const confidence = new Float32Array([0.9, 0, 0.1, 0, 0, 0, 0, 0]);
    const mask = toSilhouetteMask(confidence, 4, 2, 2);
    expect(mask.width).toBe(2);
    expect(mask.height).toBe(1);
    expect([...mask.alpha]).toEqual([255, 0]);
  });
});

describe("fromRedChannel", () => {
  it("reads the person confidence from the red channel only", () => {
    const rgba = new Uint8Array([230, 0, 0, 0, 20, 255, 255, 255]);
    expect([...fromRedChannel(rgba, 2, 1).alpha]).toEqual([255, 0]);
  });
});

describe("mask edges", () => {
  const alphaAt = (confidence: number) =>
    toSilhouetteMask(new Float32Array([confidence]), 1, 1, 1).alpha[0];

  it("fades through the edge, so the outline has no stair-steps", () => {
    expect(alphaAt(0.3)).toBe(0);
    expect(alphaAt(0.45)).toBeGreaterThan(0);
    expect(alphaAt(0.45)).toBeLessThan(alphaAt(0.5));
    expect(alphaAt(0.5)).toBe(128);
    expect(alphaAt(0.55)).toBeLessThan(255);
    expect(alphaAt(0.7)).toBe(255);
  });

  it("keeps half the camera size by default, for detail in hands", () => {
    const mask = toSilhouetteMask(new Float32Array(16), 4, 4);
    expect([mask.width, mask.height]).toEqual([2, 2]);
  });

  it("does not count a faint smudge as a person", () => {
    expect(
      showsPerson({ width: 1, height: 1, alpha: new Uint8ClampedArray([60]) }),
    ).toBe(false);
  });
});

describe("showsPerson", () => {
  it("spots an empty mask, so a failed read is reported", () => {
    expect(showsPerson(fromRedChannel(new Uint8Array(8), 2, 1))).toBe(false);
    expect(showsPerson(null)).toBe(false);
    expect(
      showsPerson(fromRedChannel(new Uint8Array([255, 0, 0, 0]), 1, 1)),
    ).toBe(true);
  });
});

describe("preview view", () => {
  it("cycles video, silhouette, skeleton and back", () => {
    expect(nextPreviewView("video")).toBe("silhouette");
    expect(nextPreviewView("silhouette")).toBe("skeleton");
    expect(nextPreviewView("skeleton")).toBe("video");
  });
});

describe("freshTargets", () => {
  const frame = { targets: "pose", timeMs: 1000 };

  it("uses a recent pose", () => {
    expect(freshTargets(frame, 1000 + SAFETY.lostTrackingHoldMs)).toBe("pose");
  });

  it("drops a stale pose, so a stalled camera cannot keep driving", () => {
    expect(freshTargets(frame, 1001 + SAFETY.lostTrackingHoldMs)).toBeNull();
    expect(freshTargets(null, 0)).toBeNull();
  });
});
