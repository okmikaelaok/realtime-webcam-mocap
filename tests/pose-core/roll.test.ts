import { describe, expect, it } from "vitest";
import { computeBodyTargets } from "../../src/pose-core/body-targets";
import { continuousRoll, rollAngle } from "../../src/pose-core/roll";
import { makePose, STANDING_A_POSE } from "./fixtures";

const DEG = Math.PI / 180;

describe("rollAngle", () => {
  const axis = { x: 0, y: 1, z: 0 };

  it("measures a signed turn around the axis", () => {
    const from = { x: 0, y: 0, z: 1 };
    const to = { x: 1, y: 0, z: 0 };
    expect(rollAngle(axis, from, to)).toBeCloseTo(Math.PI / 2, 6);
    expect(rollAngle(axis, to, from)).toBeCloseTo(-Math.PI / 2, 6);
  });

  it("gives no answer when the hand line runs along the axis", () => {
    const from = { x: 0, y: 0, z: 1 };
    expect(rollAngle(axis, from, { x: 0.1, y: 1, z: 0 })).toBeNull();
  });
});

describe("continuousRoll", () => {
  it("keeps turning past 180 degrees instead of flipping back", () => {
    expect(continuousRoll(175 * DEG, -175 * DEG)).toBeCloseTo(185 * DEG, 6);
    expect(continuousRoll(-175 * DEG, 175 * DEG)).toBeCloseTo(-185 * DEG, 6);
  });

  it("does not wind up turn after turn", () => {
    expect(continuousRoll(220 * DEG, -130 * DEG)).toBeCloseTo(-130 * DEG, 6);
  });
});

describe("hand roll targets", () => {
  const roll = {
    forward: { x: 0, y: 1, z: 0 },
    thumbward: { x: 0, y: 0, z: 1 },
    confidence: 0.7,
  };

  it("passes the hand model's roll to that side's forearm and palm only", () => {
    const targets = computeBodyTargets(makePose(STANDING_A_POSE), {
      left: roll,
      right: null,
    });
    expect(targets["Forearm.L"]).toMatchObject({ roll });
    expect(targets["Palm.L"]).toMatchObject({ direction: roll.forward, roll });
    expect(targets["Palm.R"]).toBeUndefined();
  });

  it("never guesses the hand's direction or roll from the body model's hand points", () => {
    const targets = computeBodyTargets(makePose(STANDING_A_POSE));
    expect(targets["Palm.L"]).toBeUndefined();
    expect(targets["Forearm.L"]).not.toHaveProperty("roll");
  });
});
