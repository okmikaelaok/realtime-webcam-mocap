import { describe, expect, it } from "vitest";
import { LANDMARK } from "../../src/pose-core/landmarks";
import {
  LANDMARK_REGION,
  regionOfConnection,
} from "../../src/pose-core/landmark-regions";

describe("landmark regions", () => {
  it("maps every one of the 33 MediaPipe points to a region", () => {
    expect(LANDMARK_REGION).toHaveLength(33);
    expect(LANDMARK_REGION.every(Boolean)).toBe(true);
  });

  it("puts face points in head, joints in their limbs", () => {
    expect(LANDMARK_REGION[LANDMARK.nose]).toBe("head");
    expect(LANDMARK_REGION[LANDMARK.leftEar]).toBe("head");
    expect(LANDMARK_REGION[LANDMARK.leftElbow]).toBe("leftArm");
    expect(LANDMARK_REGION[LANDMARK.rightWrist]).toBe("rightArm");
    expect(LANDMARK_REGION[LANDMARK.leftIndex]).toBe("leftHand");
    expect(LANDMARK_REGION[LANDMARK.rightFootIndex]).toBe("legs");
  });

  it("gives a line to the limb, not the torso, where they meet", () => {
    expect(regionOfConnection(LANDMARK.leftShoulder, LANDMARK.leftElbow)).toBe(
      "leftArm",
    );
    expect(regionOfConnection(LANDMARK.rightHip, LANDMARK.rightKnee)).toBe(
      "legs",
    );
    expect(regionOfConnection(LANDMARK.leftWrist, LANDMARK.leftPinky)).toBe(
      "leftHand",
    );
  });

  it("keeps the shoulder and hip lines in the torso", () => {
    expect(
      regionOfConnection(LANDMARK.leftShoulder, LANDMARK.rightShoulder),
    ).toBe("torso");
    expect(regionOfConnection(LANDMARK.leftShoulder, LANDMARK.leftHip)).toBe(
      "torso",
    );
  });
});
