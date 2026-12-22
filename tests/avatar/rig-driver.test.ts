import { beforeEach, describe, expect, it } from "vitest";
import { Euler, Matrix4, Object3D, Quaternion, Vector3 } from "three";
import {
  RigDriver,
  rigNodeName,
  type RigUpdate,
} from "../../src/avatar/rig-driver";
import {
  computeBodyTargets,
  type BodyTargets,
} from "../../src/pose-core/body-targets";
import type { BoneName } from "../../src/pose-core/bones";
import {
  createRegionModes,
  type RegionModes,
} from "../../src/pose-core/regions";
import { SAFETY } from "../../src/pose-core/safety";
import { makePose, STANDING_A_POSE } from "../pose-core/fixtures";
import { createAvatarRig } from "../../src/avatar/avatar-rig";
import { loadSkeleton } from "./load-skeleton";

const MODEL = "assets/street/Street.glb";
const FRAME = 1 / 60;
const ANGLE_TOLERANCE_RAD = 1e-4;

const bone = (root: Object3D, name: BoneName) =>
  root.getObjectByName(rigNodeName(name))!;

const worldDirection = (root: Object3D, from: BoneName, to: BoneName) => {
  const a = bone(root, from).getWorldPosition(new Vector3());
  const b = bone(root, to).getWorldPosition(new Vector3());
  return b.sub(a).normalize();
};

const run = (
  driver: RigDriver,
  frames: number,
  overrides: Partial<RigUpdate> & { modes: RegionModes },
  startMs = 0,
) => {
  for (let frame = 1; frame <= frames; frame++) {
    driver.update({
      targets: null,
      dtSeconds: FRAME,
      nowMs: startMs + frame * FRAME * 1000,
      frozen: false,
      ...overrides,
    });
  }
  return startMs + frames * FRAME * 1000;
};

const directionTargets = (
  bones: Partial<Record<BoneName, [number, number, number]>>,
) => {
  const targets: BodyTargets = {};
  for (const [name, [x, y, z]] of Object.entries(bones)) {
    targets[name as BoneName] = {
      kind: "direction",
      direction: { x, y, z },
      confidence: 0.99,
    };
  }
  return targets;
};

const liveLeftArm = (): RegionModes => ({
  ...createRegionModes(),
  leftArm: "live",
});

describe("RigDriver on the avatar model", () => {
  let root: Object3D;
  let driver: RigDriver;
  let rest: Map<string, Quaternion>;

  beforeEach(() => {
    root = loadSkeleton(MODEL);
    driver = new RigDriver(root);
    rest = new Map();
    root.traverse((object) => rest.set(object.name, object.quaternion.clone()));
  });

  it("finds every bone except the toes, which Street does not have", () => {
    expect(driver.missingBones).toEqual(["Toe.L", "Toe.R"]);
  });

  it("raises the left upper arm to the target direction (T-pose)", () => {
    run(driver, 120, {
      modes: liveLeftArm(),
      targets: directionTargets({
        "UpperArm.L": [1, 0, 0],
        "Forearm.L": [1, 0, 0],
      }),
    });
    const upper = worldDirection(root, "UpperArm.L", "Forearm.L");
    const fore = worldDirection(root, "Forearm.L", "Palm.L");
    expect(upper.distanceTo(new Vector3(1, 0, 0))).toBeLessThan(1e-3);
    expect(fore.distanceTo(new Vector3(1, 0, 0))).toBeLessThan(1e-3);
  });

  it("moves no bone while every region is Off", () => {
    run(driver, 60, {
      modes: createRegionModes(),
      targets: directionTargets({ "UpperArm.L": [1, 0, 0] }),
    });
    root.traverse((object) => {
      const before = rest.get(object.name)!.toArray();
      object.quaternion
        .toArray()
        .forEach((value, axis) => expect(value).toBeCloseTo(before[axis], 9));
    });
  });

  it("caps rotation speed: one frame turns a bone by at most the safety limit", () => {
    const upper = bone(root, "UpperArm.L");
    const before = upper.quaternion.clone();
    run(driver, 1, {
      modes: liveLeftArm(),
      targets: directionTargets({ "UpperArm.L": [-1, 0, 0] }),
    });
    const maxStep = SAFETY.maxAngularSpeedRadPerSecond * FRAME;
    expect(upper.quaternion.angleTo(before)).toBeLessThanOrEqual(
      maxStep + 1e-9,
    );
  });

  it("keeps the pose frozen while the clutch is held", () => {
    run(driver, 1, {
      modes: liveLeftArm(),
      targets: directionTargets({ "UpperArm.L": [1, 0, 0] }),
      frozen: true,
    });
    expect(
      bone(root, "UpperArm.L").quaternion.angleTo(rest.get("UpperArmL")!),
    ).toBe(0);
  });

  it("stops where it is when tracking is lost, and never returns to the A-pose", () => {
    const modes = liveLeftArm();
    const lifted = directionTargets({ "UpperArm.L": [1, 0, 0] });
    let now = run(driver, 120, { modes, targets: lifted });
    const upper = bone(root, "UpperArm.L");
    const raised = upper.quaternion.clone();

    run(driver, 600, { modes, targets: null }, now);
    expect(upper.quaternion.angleTo(raised)).toBeLessThan(1e-9);
    expect(driver.pausedRegions(modes)).toEqual(["leftArm"]);
  });

  it("starts slowly when a lost arm comes back somewhere else", () => {
    const modes = liveLeftArm();
    const upper = bone(root, "UpperArm.L");
    const at = (x: number, y: number) =>
      directionTargets({ "UpperArm.L": [x, y, 0], "Forearm.L": [x, y, 0] });
    let now = run(driver, 120, { modes, targets: at(1, 0) });
    now = run(driver, 60, { modes, targets: null }, now);
    const paused = upper.quaternion.clone();

    now = run(driver, 15, { modes, targets: at(0, 1) }, now);
    expect(upper.quaternion.angleTo(paused)).toBeLessThan(1e-9);
    now = run(driver, 8, { modes, targets: at(0, 1) }, now);
    const early = upper.quaternion.angleTo(paused);
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(
      SAFETY.maxAngularSpeedRadPerSecond * FRAME * 8 * 0.25,
    );

    run(driver, 120, { modes, targets: at(0, 1) }, now);
    expect(
      worldDirection(root, "UpperArm.L", "Forearm.L").distanceTo(
        new Vector3(0, 1, 0),
      ),
    ).toBeLessThan(1e-3);
    expect(driver.pausedRegions(modes)).toEqual([]);
  });

  it("keeps the upper arm moving when only the wrist is out of view", () => {
    const modes = liveLeftArm();
    let now = run(driver, 120, {
      modes,
      targets: directionTargets({
        "UpperArm.L": [1, 0, 0],
        "Forearm.L": [1, 0, 0],
      }),
    });
    const forearm = bone(root, "Forearm.L").quaternion.clone();
    now = run(
      driver,
      120,
      { modes, targets: directionTargets({ "UpperArm.L": [0, 1, 0] }) },
      now,
    );
    expect(
      worldDirection(root, "UpperArm.L", "Forearm.L").distanceTo(
        new Vector3(0, 1, 0),
      ),
    ).toBeLessThan(1e-3);
    expect(bone(root, "Forearm.L").quaternion.angleTo(forearm)).toBeLessThan(
      1e-9,
    );
  });

  it("pauses everything beyond a lost elbow, even a hand that is still seen", () => {
    const modes: RegionModes = { ...liveLeftArm(), leftHand: "live" };
    const all = directionTargets({
      "UpperArm.L": [1, 0, 0],
      "Forearm.L": [1, 0, 0],
      "Palm.L": [1, 0, 0],
    });
    const now = run(driver, 120, { modes, targets: all });
    const palm = bone(root, "Palm.L").quaternion.clone();
    run(
      driver,
      120,
      { modes, targets: directionTargets({ "Palm.L": [0, 1, 0] }) },
      now,
    );
    expect(bone(root, "Palm.L").quaternion.angleTo(palm)).toBeLessThan(1e-9);
    expect(driver.isSeen("Palm.L")).toBe(false);
    expect(driver.pausedRegions(modes)).toEqual(["leftArm", "leftHand"]);
  });

  it("holds the current pose on Hold and returns to rest only on Off", () => {
    const upper = bone(root, "UpperArm.L");
    let now = run(driver, 120, {
      modes: liveLeftArm(),
      targets: directionTargets({ "UpperArm.L": [1, 0, 0] }),
    });
    const raised = upper.quaternion.clone();
    now = run(
      driver,
      120,
      { modes: { ...createRegionModes(), leftArm: "hold" } },
      now,
    );
    expect(upper.quaternion.angleTo(raised)).toBeLessThan(1e-9);
    run(driver, 120, { modes: createRegionModes() }, now);
    expect(upper.quaternion.angleTo(rest.get("UpperArmL")!)).toBeLessThan(1e-6);
  });

  it("ignores low-confidence targets", () => {
    const targets = directionTargets({ "UpperArm.L": [1, 0, 0] });
    targets["UpperArm.L"]!.confidence = 0.2;
    run(driver, 60, { modes: liveLeftArm(), targets });
    expect(
      bone(root, "UpperArm.L").quaternion.angleTo(rest.get("UpperArmL")!),
    ).toBeLessThan(1e-9);
  });

  it("keeps the chest at rest for a neutral, front-facing torso", () => {
    const chest = bone(root, "Chest");
    const restWorld = chest.getWorldQuaternion(new Quaternion());
    run(driver, 60, {
      modes: { ...createRegionModes(), torso: "live" },
      targets: computeBodyTargets(makePose(STANDING_A_POSE)),
    });
    expect(
      chest.getWorldQuaternion(new Quaternion()).angleTo(restWorld),
    ).toBeLessThan(1e-6);
  });

  it("turns the skull fully and the neck halfway when the head turns", () => {
    const skull = bone(root, "Skull");
    const neck = bone(root, "Neck");
    const skullRest = skull.getWorldQuaternion(new Quaternion());
    const neckRest = neck.getWorldQuaternion(new Quaternion());
    const turn = new Quaternion().setFromEuler(new Euler(0, Math.PI / 6, 0));
    const basis = new Matrix4().makeRotationFromQuaternion(turn);
    const side = new Vector3();
    const up = new Vector3();
    const forward = new Vector3();
    basis.extractBasis(side, up, forward);
    const frame = { side, up, forward };

    run(driver, 120, {
      modes: { ...createRegionModes(), head: "live" },
      targets: {
        Neck: { kind: "frame", frame, share: 0.5, confidence: 0.99 },
        Skull: { kind: "frame", frame, share: 1, confidence: 0.99 },
      },
    });

    const expectedSkull = turn.clone().multiply(skullRest);
    const expectedNeck = new Quaternion().slerp(turn, 0.5).multiply(neckRest);
    expect(
      skull.getWorldQuaternion(new Quaternion()).angleTo(expectedSkull),
    ).toBeLessThan(ANGLE_TOLERANCE_RAD);
    expect(
      neck.getWorldQuaternion(new Quaternion()).angleTo(expectedNeck),
    ).toBeLessThan(ANGLE_TOLERANCE_RAD);
  });

  it("matches the arms to a tracked A-pose", () => {
    run(driver, 120, {
      modes: { ...createRegionModes(), leftArm: "live", rightArm: "live" },
      targets: computeBodyTargets(makePose(STANDING_A_POSE)),
    });
    const expected = new Vector3(0.18, -0.13, 0).normalize();
    expect(
      worldDirection(root, "UpperArm.L", "Forearm.L").distanceTo(expected),
    ).toBeLessThan(1e-3);
  });

  describe.each(["L", "R"] as const)("hand roll, side %s", (hand) => {
    const palm = `Palm.${hand}` as const;
    const forearm = `Forearm.${hand}` as const;
    const sign = hand === "L" ? 1 : -1;
    const modes: RegionModes = {
      ...createRegionModes(),
      leftArm: "live",
      rightArm: "live",
      leftHand: "live",
      rightHand: "live",
    };

    const pose = (thumbs: [number, number, number], visibility = 0.99) => {
      const [x, y, z] = thumbs;
      const points = makePose({
        ...STANDING_A_POSE,
        leftElbow: [0.45, 1.4, 0],
        leftWrist: [0.7, 1.4, 0],
        rightElbow: [-0.45, 1.4, 0],
        rightWrist: [-0.7, 1.4, 0],
      });
      const roll = (side: number) => ({
        forward: { x: side, y: 0, z: 0 },
        thumbward: { x, y, z },
        confidence: visibility,
      });
      return computeBodyTargets(points, { left: roll(1), right: roll(-1) });
    };

    const thumbDirection = () => {
      const at = (name: string) =>
        root.getObjectByName(name)!.getWorldPosition(new Vector3());
      return at(`Index1${hand}`)
        .sub(at(`Pinky1${hand}`))
        .projectOnPlane(new Vector3(1, 0, 0))
        .normalize();
    };

    const forearmRotation = () =>
      bone(root, forearm).getWorldQuaternion(new Quaternion());

    it.each([
      ["forward", [0, 0, 1]],
      ["up", [0, 1, 0]],
      ["down", [0, -1, 0]],
    ] as [string, [number, number, number]][])(
      "turns the thumb %s and keeps the fingers pointing out",
      (_, thumbs) => {
        run(driver, 240, { modes, targets: pose(thumbs) });
        expect(
          thumbDirection().distanceTo(new Vector3(...thumbs)),
        ).toBeLessThan(1e-3);
        const fingers = root
          .getObjectByName(`Middle1${hand}`)!
          .getWorldPosition(new Vector3())
          .sub(bone(root, palm).getWorldPosition(new Vector3()))
          .normalize();
        expect(fingers.distanceTo(new Vector3(sign, 0, 0))).toBeLessThan(1e-3);
      },
    );

    it("gives the forearm half of the turn", () => {
      run(driver, 240, { modes, targets: pose([0, 0, 1]) });
      const before = forearmRotation();
      run(driver, 240, { modes, targets: pose([0, 1, 0]) }, 5000);
      expect(forearmRotation().angleTo(before)).toBeCloseTo(Math.PI / 4, 3);
      expect(
        worldDirection(root, forearm, palm).distanceTo(new Vector3(sign, 0, 0)),
      ).toBeLessThan(1e-3);
    });

    it("keeps the wrist straight, not guessed, when the hand model finds no hand", () => {
      const wristBend = () =>
        bone(root, palm).quaternion.angleTo(rest.get(palm.replace(".", ""))!);
      const targets = pose([0, 0, 1]);
      delete targets[palm];
      run(driver, 240, { modes, targets });
      expect(wristBend()).toBeLessThan(1e-3);
    });

    it("never turns faster than the safety limit", () => {
      let now = run(driver, 240, { modes, targets: pose([0, 1, 0]) });
      const maxStep = SAFETY.maxAngularSpeedRadPerSecond * FRAME;
      for (let frame = 0; frame < 30; frame++) {
        const before = [palm, forearm].map((name) =>
          bone(root, name).quaternion.clone(),
        );
        now = run(driver, 1, { modes, targets: pose([0, -1, 0]) }, now);
        [palm, forearm].forEach((name, index) =>
          expect(
            bone(root, name).quaternion.angleTo(before[index]),
          ).toBeLessThanOrEqual(maxStep + 1e-6),
        );
      }
    });

    it("keeps the forearm turned as it was while the hand is hidden", () => {
      const now = run(driver, 240, { modes, targets: pose([0, 1, 0]) });
      const rolled = forearmRotation();
      run(driver, 240, { modes, targets: pose([0, -1, 0], 0.1) }, now);
      expect(forearmRotation().angleTo(rolled)).toBeLessThan(1e-6);
    });
  });
});

describe("createAvatarRig", () => {
  it("returns to the Blender A-pose on Off, even when rebuilt mid-movement", () => {
    const source = loadSkeleton(MODEL);
    const aPose = new Map<string, Quaternion>();
    source.traverse((object) =>
      aPose.set(object.name, object.quaternion.clone().normalize()),
    );

    const first = createAvatarRig(source);
    run(first.driver, 120, {
      modes: liveLeftArm(),
      targets: directionTargets({ "UpperArm.L": [0, 1, 0] }),
    });
    expect(
      bone(first.avatar, "UpperArm.L").quaternion.angleTo(
        aPose.get("UpperArmL")!,
      ),
    ).toBeGreaterThan(0.5);

    const second = createAvatarRig(source);
    run(second.driver, 60, {
      modes: createRegionModes(),
    });
    second.avatar.traverse((object) => {
      expect(object.quaternion.angleTo(aPose.get(object.name)!)).toBeLessThan(
        1e-6,
      );
    });
  });
});
