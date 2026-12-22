import { describe, expect, it } from "vitest";
import { hideOutsideFrame } from "../../src/pose-core/landmarks";

describe("hideOutsideFrame", () => {
  it("does not trust a point the model guesses outside the picture", () => {
    const points = [
      { x: 0.5, y: 0.5, visibility: 0.9 },
      { x: 0.5, y: 1.05, visibility: 0.9 },
      { x: -0.01, y: 0.5, visibility: 0.9 },
    ];
    expect(hideOutsideFrame(points).map((point) => point.visibility)).toEqual([
      0.9, 0, 0,
    ]);
  });
});
