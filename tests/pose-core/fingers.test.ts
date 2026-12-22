import { describe, expect, it } from "vitest";
import {
  FINGER_LIMITS,
  FINGER_PARTS,
  handPose,
  limitFinger,
  type FingerId,
  type HandPose,
} from "../../src/pose-core/fingers";
import { HandPoseFilter } from "../../src/pose-core/hand-pose-filter";
import { length, vec3 } from "../../src/pose-core/vec3";
import { FIST, OPEN, palmForwardHand, turn } from "./hand-fixture";

const curlOf = (pose: HandPose, id: FingerId) => {
  const { x, z } = pose[id].proximal;
  return (Math.atan2(z, x) * 180) / Math.PI;
};

describe("handPose", () => {
  it.each(["left", "right"] as const)(
    "reads a %s fist and open hand",
    (side) => {
      const open = handPose(
        palmForwardHand(side, [OPEN, OPEN, OPEN, OPEN]),
        side,
      )!;
      const fist = handPose(
        palmForwardHand(side, [FIST, FIST, FIST, FIST]),
        side,
      )!;
      for (const id of ["Index", "Middle", "Ring", "Pinky"] as const) {
        expect(curlOf(open, id)).toBeCloseTo(0, 0);
        expect(curlOf(fist, id)).toBeCloseTo(80, 0);
      }
    },
  );

  it("moves only the finger that moved", () => {
    const pose = handPose(
      palmForwardHand("left", [OPEN, FIST, FIST, FIST]),
      "left",
    )!;
    expect(curlOf(pose, "Index")).toBeCloseTo(0, 0);
    expect(curlOf(pose, "Middle")).toBeCloseTo(80, 0);
  });

  it.each([45, 90, 180])(
    "gives the same fingers when the hand is turned %d degrees",
    (degrees) => {
      const points = palmForwardHand("left", [OPEN, FIST, OPEN, FIST]);
      const straight = handPose(points, "left")!;
      const turned = handPose(turn(points, degrees), "left")!;
      for (const id of ["Thumb", "Index", "Middle", "Ring", "Pinky"] as const) {
        for (const part of FINGER_PARTS) {
          expect(turned[id][part].x).toBeCloseTo(straight[id][part].x, 5);
          expect(turned[id][part].y).toBeCloseTo(straight[id][part].y, 5);
          expect(turned[id][part].z).toBeCloseTo(straight[id][part].z, 5);
        }
      }
    },
  );

  it("gives nothing when the points collapse", () => {
    expect(
      handPose(
        Array.from({ length: 21 }, () => vec3(0, 0, 0)),
        "left",
      ),
    ).toBeNull();
  });
});

describe("limitFinger", () => {
  const straight = vec3(1, 0, 0);
  const angle = (v: { x: number; z: number }) => Math.atan2(v.z, v.x);

  it("never bends a finger backward past the limit", () => {
    const back = vec3(0, 0, -1);
    const limited = limitFinger({
      proximal: back,
      middle: vec3(-1, 0, -0.1),
      distal: vec3(-1, 0, 0.1),
    });
    for (const part of FINGER_PARTS) {
      expect(angle(limited[part])).toBeGreaterThanOrEqual(
        FINGER_LIMITS.minCurl - 1e-9,
      );
    }
  });

  it("limits sideways spread", () => {
    const { proximal } = limitFinger({
      proximal: vec3(0, 1, 0),
      middle: straight,
      distal: straight,
    });
    expect(Math.asin(proximal.y)).toBeCloseTo(FINGER_LIMITS.maxSpread, 6);
  });
});

describe("HandPoseFilter", () => {
  it("keeps unit directions and forgets the old hand once it is lost", () => {
    const pose = (shape: typeof OPEN) => ({
      pose: handPose(
        palmForwardHand("left", [shape, shape, shape, shape]),
        "left",
      )!,
      confidence: 0.9,
    });
    const filter = new HandPoseFilter();
    filter.smooth(pose(OPEN), 0);
    const between = filter.smooth(pose(FIST), 1 / 30)!;
    expect(length(between.pose.Index.proximal)).toBeCloseTo(1, 6);
    expect(curlOf(between.pose, "Index")).toBeLessThan(80);
    expect(filter.smooth(null, 2 / 30)).toBeNull();
    expect(
      curlOf(filter.smooth(pose(FIST), 3 / 30)!.pose, "Index"),
    ).toBeCloseTo(80, 0);
  });
});
