import { describe, expect, it } from "vitest";
import { OneEuroFilter } from "../../src/pose-core/one-euro-filter";
import {
  createRegionModes,
  REGION_BONES,
  REGION_IDS,
  regionOfBone,
} from "../../src/pose-core/regions";
import { BONE_NAMES } from "../../src/pose-core/bones";
import { SAFETY, stepFraction, TrackingGate } from "../../src/pose-core/safety";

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

describe("TrackingGate", () => {
  const FRAME_MS = 20;
  const follow = (
    gate: TrackingGate,
    seen: boolean,
    fromMs: number,
    durationMs: number,
  ) => {
    const speeds: number[] = [];
    for (let ms = fromMs; ms < fromMs + durationMs; ms += FRAME_MS) {
      speeds.push(gate.update(seen, ms));
    }
    return speeds;
  };

  it("waits until a part is steadily seen before it moves", () => {
    const gate = new TrackingGate();
    const speeds = follow(gate, true, 0, SAFETY.resumeSteadyMs);
    expect(Math.max(...speeds)).toBe(0);
    expect(gate.paused).toBe(true);
  });

  it("then eases in from zero to full speed", () => {
    const gate = new TrackingGate();
    follow(gate, true, 0, SAFETY.resumeSteadyMs);
    const speeds = follow(
      gate,
      true,
      SAFETY.resumeSteadyMs,
      SAFETY.resumeRampMs + FRAME_MS,
    );
    expect(speeds[1]).toBeLessThan(0.05);
    speeds
      .slice(1)
      .forEach((speed, index) =>
        expect(speed).toBeGreaterThanOrEqual(speeds[index]),
      );
    expect(speeds.at(-1)).toBe(1);
    expect(gate.paused).toBe(false);
  });

  it("stops at once, but forgives a dropout shorter than the hold time", () => {
    const gate = new TrackingGate();
    follow(gate, true, 0, 2000);
    expect(gate.update(false, 2000)).toBe(0);
    expect(gate.paused).toBe(false);
    expect(gate.update(true, 2100)).toBe(1);
  });

  it("pauses after a longer loss and eases in again", () => {
    const gate = new TrackingGate();
    follow(gate, true, 0, 2000);
    follow(gate, false, 2000, SAFETY.lostTrackingHoldMs + 100);
    expect(gate.paused).toBe(true);
    expect(gate.update(true, 3000)).toBe(0);
  });

  it("starts the wait again when a part flickers at the edge", () => {
    const gate = new TrackingGate();
    let fastest = 0;
    for (let ms = 0; ms < 3000; ms += FRAME_MS) {
      fastest = Math.max(fastest, gate.update((ms / FRAME_MS) % 5 !== 0, ms));
    }
    expect(fastest).toBe(0);
  });

  it("eases in after a gap without updates, such as the clutch", () => {
    const gate = new TrackingGate();
    follow(gate, true, 0, 2000);
    expect(gate.update(true, 5000)).toBe(0);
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
