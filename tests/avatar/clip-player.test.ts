import { describe, expect, it } from "vitest";
import {
  AnimationClip,
  Quaternion,
  QuaternionKeyframeTrack,
  Vector3,
} from "three";
import { ClipPlayer } from "../../src/avatar/clip-player";
import { RigDriver, rigNodeName } from "../../src/avatar/rig-driver";
import {
  CLIP_SPEEDS,
  DEFAULT_CLIP_SPEED,
  stepClipSpeed,
} from "../../src/pose-core/clip-speed";
import { createRegionModes } from "../../src/pose-core/regions";
import { SAFETY } from "../../src/pose-core/safety";
import { loadSkeleton } from "./load-skeleton";

const turn = new Quaternion().setFromAxisAngle(
  new Vector3(1, 0, 0),
  Math.PI / 2,
);

const clip = new AnimationClip("test", 2, [
  new QuaternionKeyframeTrack(
    `${rigNodeName("UpperArm.L")}.quaternion`,
    [0, 2],
    [0, 0, 0, 1, ...turn.toArray()],
  ),
]);

describe("clip speed", () => {
  it("starts below full speed and never goes above the recorded speed", () => {
    expect(DEFAULT_CLIP_SPEED).toBe(0.5);
    expect(Math.max(...CLIP_SPEEDS)).toBe(1);
    expect(stepClipSpeed(1, 1)).toBe(1);
    expect(stepClipSpeed(0.25, -1)).toBe(0.25);
    expect(stepClipSpeed(0.5, 1)).toBe(0.75);
  });
});

describe("ClipPlayer", () => {
  it("samples the clip at the time it has been advanced to, and loops", () => {
    const player = new ClipPlayer(clip);
    const angle = () =>
      player.pose.get("UpperArm.L")!.angleTo(new Quaternion());
    player.advance(1);
    expect(angle()).toBeCloseTo(Math.PI / 4, 4);
    player.advance(2);
    expect(angle()).toBeCloseTo(Math.PI / 4, 4);
  });

  it("only plays the bones it is given", () => {
    expect(new ClipPlayer(clip, ["Thigh.L"]).pose.size).toBe(0);
  });

  it("cannot make a bone jump: clips obey the same speed cap as tracking", () => {
    const root = loadSkeleton("assets/street/Street.glb");
    const driver = new RigDriver(root);
    const arm = root.getObjectByName(rigNodeName("UpperArm.L"))!;
    const before = arm.quaternion.clone();
    const dtSeconds = 1 / 60;
    driver.update({
      targets: null,
      modes: { ...createRegionModes(), leftArm: "clip" },
      dtSeconds,
      nowMs: 0,
      frozen: false,
      clipPose: new ClipPlayer(clip).pose,
    });
    expect(arm.quaternion.angleTo(before)).toBeLessThanOrEqual(
      SAFETY.maxAngularSpeedRadPerSecond * dtSeconds + 1e-9,
    );
  });
});
