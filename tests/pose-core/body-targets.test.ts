import { describe, expect, it } from "vitest";
import {
  computeBodyTargets,
  frameFromSideAndForward,
  frameFromSideAndUp,
  type DirectionTarget,
  type FrameTarget,
} from "../../src/pose-core/body-targets";
import { toAvatarSpace } from "../../src/pose-core/landmarks";
import { dot, length } from "../../src/pose-core/vec3";
import { makePose, STANDING_A_POSE } from "./fixtures";

const asDirection = (target: unknown) => target as DirectionTarget;
const asFrame = (target: unknown) => target as FrameTarget;

describe("toAvatarSpace", () => {
  it("flips MediaPipe's y-down and z-away axes into the avatar's y-up, z-forward space", () => {
    expect(
      toAvatarSpace({ x: 0.2, y: -0.5, z: -0.1, visibility: 0.9 }),
    ).toEqual({
      x: 0.2,
      y: 0.5,
      z: 0.1,
      visibility: 0.9,
    });
  });

  it("treats a missing visibility as not visible", () => {
    expect(toAvatarSpace({ x: 0, y: 0, z: 0 }).visibility).toBe(0);
  });
});

describe("computeBodyTargets", () => {
  const targets = computeBodyTargets(makePose(STANDING_A_POSE));

  it("points the left upper arm out to the left (+x) and down", () => {
    const { direction } = asDirection(targets["UpperArm.L"]);
    expect(direction.x).toBeGreaterThan(0.5);
    expect(direction.y).toBeLessThan(0);
  });

  it("mirrors the right upper arm to -x", () => {
    const left = asDirection(targets["UpperArm.L"]).direction;
    const right = asDirection(targets["UpperArm.R"]).direction;
    expect(right.x).toBeCloseTo(-left.x, 6);
    expect(right.y).toBeCloseTo(left.y, 6);
  });

  it("returns unit-length directions", () => {
    for (const bone of [
      "UpperArm.L",
      "Forearm.L",
      "Thigh.R",
      "Shin.R",
      "Foot.R",
    ]) {
      const { direction } = asDirection(targets[bone as keyof typeof targets]);
      expect(length(direction)).toBeCloseTo(1, 6);
    }
  });

  it("points the shins straight down when standing", () => {
    const { direction } = asDirection(targets["Shin.L"]);
    expect(direction.y).toBeLessThan(-0.99);
  });

  it("gives an upright, front-facing torso frame for a neutral pose", () => {
    const { frame, share } = asFrame(targets.Chest);
    expect(share).toBe(1);
    expect(frame.side.x).toBeCloseTo(1, 6);
    expect(frame.up.y).toBeCloseTo(1, 6);
    expect(frame.forward.z).toBeCloseTo(1, 6);
  });

  it("splits the torso rotation between Spine (half) and Chest (full)", () => {
    expect(asFrame(targets.Spine).share).toBe(0.5);
    expect(asFrame(targets.Neck).share).toBe(0.5);
  });

  it("faces the head frame toward the nose (+z)", () => {
    const { frame } = asFrame(targets.Skull);
    expect(frame.forward.z).toBeGreaterThan(0.9);
    expect(frame.up.y).toBeGreaterThan(0.9);
  });

  it("reports the lowest visibility of the points it used as confidence", () => {
    const pose = makePose(STANDING_A_POSE);
    pose[13].visibility = 0.2;
    const lowElbow = computeBodyTargets(pose);
    expect(asDirection(lowElbow["UpperArm.L"]).confidence).toBe(0.2);
    expect(asDirection(lowElbow["UpperArm.R"]).confidence).toBeCloseTo(0.99);
  });

  it("falls back to world up for the torso when the hips are hidden (seated)", () => {
    const pose = makePose(STANDING_A_POSE);
    pose[23] = { x: 0.3, y: 0.2, z: 0.5, visibility: 0.1 };
    pose[24] = { x: -0.3, y: 0.9, z: 0.5, visibility: 0.1 };
    const { frame, confidence } = asFrame(computeBodyTargets(pose).Chest);
    expect(frame.up.y).toBeCloseTo(1, 6);
    expect(confidence).toBeCloseTo(0.99);
  });

  it("skips a bone whose two points are in the same place", () => {
    const pose = makePose(STANDING_A_POSE);
    pose[13] = { ...pose[11] };
    expect(computeBodyTargets(pose)["UpperArm.L"]).toBeUndefined();
  });
});

describe("frames", () => {
  it("builds an orthonormal frame from side and up hints", () => {
    const frame = frameFromSideAndUp(
      { x: 1, y: 0.2, z: 0 },
      { x: 0, y: 1, z: 0.1 },
    );
    expect(frame).not.toBeNull();
    const { side, up, forward } = frame!;
    expect(dot(side, up)).toBeCloseTo(0, 6);
    expect(dot(side, forward)).toBeCloseTo(0, 6);
    expect(dot(up, forward)).toBeCloseTo(0, 6);
    expect(length(forward)).toBeCloseTo(1, 6);
  });

  it("keeps a right-handed frame (side x up = forward)", () => {
    const frame = frameFromSideAndForward(
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
    );
    expect(frame!.up).toEqual({ x: 0, y: 1, z: 0 });
  });
});
