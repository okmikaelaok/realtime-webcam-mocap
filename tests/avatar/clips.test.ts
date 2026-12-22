import { describe, expect, it } from "vitest";
import { CLIP_REGION_MODES } from "../../src/avatar/clips";

describe("CLIP_REGION_MODES", () => {
  it("plays 6-7 on the torso, arms and hands, with head and legs Off", () => {
    expect(CLIP_REGION_MODES["six-seven"]).toEqual({
      head: "off",
      torso: "clip",
      leftArm: "clip",
      rightArm: "clip",
      leftHand: "clip",
      rightHand: "clip",
      legs: "off",
    });
  });

  it("leaves the regions to the Wizard for the other movements", () => {
    expect(CLIP_REGION_MODES.dancing).toBeUndefined();
    expect(CLIP_REGION_MODES.walking).toBeUndefined();
  });
});
