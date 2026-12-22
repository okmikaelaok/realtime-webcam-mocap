import { Quaternion, Vector3, Object3D } from "three";
import { beforeEach, describe, expect, it } from "vitest";
import {
  FingerDriver,
  type FingerUpdate,
} from "../../src/avatar/finger-driver";
import {
  FINGER_IDS,
  handPose,
  type HandPoses,
} from "../../src/pose-core/fingers";
import {
  createRegionModes,
  type RegionMode,
} from "../../src/pose-core/regions";
import { SAFETY } from "../../src/pose-core/safety";
import {
  FIST,
  OPEN,
  palmForwardHand,
  type HandShape,
} from "../pose-core/hand-fixture";
import { loadSkeleton } from "./load-skeleton";

const FRAME = 1 / 60;

const poses = (shape: HandShape, confidence = 0.9): HandPoses => ({
  left: {
    pose: handPose(
      palmForwardHand("left", [shape, shape, shape, shape]),
      "left",
    )!,
    confidence,
  },
  right: {
    pose: handPose(
      palmForwardHand("right", [shape, shape, shape, shape]),
      "right",
    )!,
    confidence,
  },
});

const modes = (mode: RegionMode) => ({
  ...createRegionModes(),
  leftHand: mode,
  rightHand: mode,
});

describe("FingerDriver", () => {
  let root: Object3D;
  let driver: FingerDriver;
  let rest: Map<string, Quaternion>;
  let nowMs: number;

  const joints = () =>
    FINGER_IDS.flatMap((id) =>
      ["1L", "2L", "3L", "1R", "2R", "3R"]
        .map((end) => `${id}${end}`)
        .filter((name) => root.getObjectByName(name)),
    );
  const snapshot = () =>
    new Map(
      joints().map((name) => [
        name,
        root.getObjectByName(name)!.quaternion.clone(),
      ]),
    );
  const largestMove = (from: Map<string, Quaternion>) =>
    Math.max(
      ...joints().map((name) =>
        from.get(name)!.angleTo(root.getObjectByName(name)!.quaternion),
      ),
    );
  const run = (frames: number, overrides: Partial<FingerUpdate>) => {
    for (let frame = 0; frame < frames; frame++) {
      nowMs += FRAME * 1000;
      driver.update({
        poses: null,
        modes: modes("live"),
        dtSeconds: FRAME,
        nowMs,
        frozen: false,
        ...overrides,
      });
    }
  };
  const tipHeight = (id: string, side: "L" | "R") => {
    const first = root.getObjectByName(`${id}1${side}`)!;
    const second = root.getObjectByName(`${id}2${side}`)!;
    return new Vector3(0, 0.03, 0)
      .applyQuaternion(second.quaternion)
      .add(second.position)
      .applyQuaternion(first.quaternion).y;
  };

  beforeEach(() => {
    root = loadSkeleton("assets/street/Street.glb");
    driver = new FingerDriver(root);
    rest = snapshot();
    nowMs = 0;
  });

  it("finds all fingers on both hands", () => {
    expect(driver.ready).toBe(true);
  });

  it("does nothing on a model without finger bones", () => {
    const plain = new FingerDriver(new Object3D());
    expect(plain.ready).toBe(false);
    plain.update({
      poses: poses(FIST),
      modes: modes("live"),
      dtSeconds: FRAME,
      nowMs: 0,
      frozen: false,
    });
  });

  it.each(["L", "R"] as const)(
    "curls and opens the fingers on side %s",
    (side) => {
      run(120, { poses: poses(OPEN) });
      const open = tipHeight("Index", side);
      run(120, { poses: poses(FIST) });
      expect(open).toBeGreaterThan(0.05);
      expect(tipHeight("Index", side)).toBeLessThan(0);
    },
  );

  it("curls toward the palm, not the back of the hand", () => {
    run(120, { poses: poses(FIST) });
    for (const [side, sign] of [
      ["L", -1],
      ["R", 1],
    ] as const) {
      const first = root.getObjectByName(`Middle1${side}`)!;
      const second = root.getObjectByName(`Middle2${side}`)!;
      const x = second.position.clone().applyQuaternion(first.quaternion).x;
      expect(Math.sign(x)).toBe(sign);
    }
  });

  it("never turns a finger joint faster than the safety limit", () => {
    for (let frame = 0; frame < 30; frame++) {
      const before = snapshot();
      run(1, { poses: poses(frame % 2 ? OPEN : FIST) });
      expect(largestMove(before)).toBeLessThanOrEqual(
        SAFETY.maxAngularSpeedRadPerSecond * FRAME + 1e-6,
      );
    }
  });

  it("stops where they are when the hand is lost, and never opens by itself", () => {
    run(120, { poses: poses(FIST) });
    const fist = snapshot();
    run(600, { poses: null });
    expect(largestMove(fist)).toBeLessThan(1e-6);
  });

  it("starts slowly when a lost hand comes back", () => {
    run(120, { poses: poses(FIST) });
    run(60, { poses: null });
    const fist = snapshot();
    run(15, { poses: poses(OPEN) });
    expect(largestMove(fist)).toBeLessThan(1e-6);
    run(8, { poses: poses(OPEN) });
    expect(largestMove(fist)).toBeGreaterThan(0);
    expect(largestMove(fist)).toBeLessThan(
      SAFETY.maxAngularSpeedRadPerSecond * FRAME * 8 * 0.25,
    );
  });

  it("pauses the fingers while the arm holding them is paused", () => {
    run(120, { poses: poses(FIST) });
    const fist = snapshot();
    run(120, { poses: poses(OPEN), blocked: { left: true, right: true } });
    expect(largestMove(fist)).toBeLessThan(1e-6);
  });

  it("keeps the current fingers on Hold", () => {
    run(120, { poses: poses(FIST) });
    const fist = snapshot();
    run(120, { poses: poses(OPEN), modes: modes("hold") });
    expect(largestMove(fist)).toBeLessThan(1e-6);
  });

  it("ignores a hand it does not trust", () => {
    run(60, { poses: poses(FIST, 0.3) });
    expect(largestMove(rest)).toBeLessThan(1e-6);
  });

  it("does not move while frozen", () => {
    run(120, { poses: poses(FIST) });
    const fist = snapshot();
    run(60, { poses: poses(OPEN), frozen: true });
    expect(largestMove(fist)).toBeLessThan(1e-6);
  });

  it.each(["off", "clip"] as const)("rests when the hand is on %s", (mode) => {
    run(120, { poses: poses(FIST) });
    run(120, { poses: poses(FIST), modes: modes(mode) });
    expect(largestMove(rest)).toBeLessThan(1e-6);
  });
});
