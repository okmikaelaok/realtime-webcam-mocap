import { describe, expect, it } from "vitest";
import { OneEuroFilter } from "../../src/pose-core/one-euro-filter";
import {
  createRegionModes,
  REGION_BONES,
  REGION_IDS,
  regionOfBone,
} from "../../src/pose-core/regions";
import { BONE_NAMES } from "../../src/pose-core/bones";
import {
  SAFETY,
  stepFraction,
  trackingState,
} from "../../src/pose-core/safety";

describe("regions", () => {
  it("start Off, so nothing moves until the Wizard turns a region on", () => {
    const modes = createRegionModes();
    for (const region of REGION_IDS) expect(modes[region]).toBe("off");
  });

  it("assign every bone to at most one region", () => {
    const seen = new Set<string>();
    for (const region of REGION_IDS) {
      for (const bone of REGION_BONES[region]) {
        expect(seen.has(bone)).toBe(false);
        seen.add(bone);
      }
    }
  });

  it("leave Root, Pelvis and the clavicles out of every region", () => {
    for (const bone of [
      "Root",
      "Pelvis",
      "Clavicle.L",
      "Clavicle.R",
    ] as const) {
      expect(regionOfBone(bone)).toBeNull();
    }
    expect(BONE_NAMES).toHaveLength(22);
  });
});

describe("stepFraction (angular speed cap)", () => {
  it("allows the full step when the angle is within the speed limit", () => {
    expect(stepFraction(0.01, 1 / 60)).toBe(1);
  });

  it("limits a large jump to the maximum speed per frame", () => {
    const dt = 1 / 60;
    const angle = Math.PI;
    const fraction = stepFraction(angle, dt);
    expect(fraction * angle).toBeCloseTo(
      SAFETY.maxAngularSpeedRadPerSecond * dt,
      9,
    );
  });

  it("does not move when no time has passed", () => {
    expect(stepFraction(1, 0)).toBe(0);
  });

  it("is done when there is no angle left", () => {
    expect(stepFraction(0, 1 / 60)).toBe(1);
  });
});

describe("trackingState", () => {
  it("tracks when confidence is high enough", () => {
    expect(trackingState(0.9, 5000)).toBe("tracking");
  });

  it("holds briefly after tracking drops", () => {
    expect(trackingState(0.1, SAFETY.lostTrackingHoldMs - 1)).toBe("holding");
  });

  it("reports lost after the hold time, so the region eases to rest", () => {
    expect(trackingState(undefined, SAFETY.lostTrackingHoldMs + 1)).toBe(
      "lost",
    );
  });
});

describe("OneEuroFilter", () => {
  it("passes the first value through", () => {
    expect(new OneEuroFilter().filter(1.5, 0)).toBe(1.5);
  });

  it("smooths a jittery value that is standing still", () => {
    const filter = new OneEuroFilter();
    let output = 0;
    for (let frame = 0; frame < 60; frame++) {
      const jitter = frame % 2 === 0 ? 0.01 : -0.01;
      output = filter.filter(jitter, frame / 30);
    }
    expect(Math.abs(output)).toBeLessThan(0.01);
  });

  it("follows a steady movement closely", () => {
    const filter = new OneEuroFilter();
    let output = 0;
    for (let frame = 0; frame <= 30; frame++)
      output = filter.filter(frame / 30, frame / 30);
    expect(output).toBeGreaterThan(0.85);
  });
});
