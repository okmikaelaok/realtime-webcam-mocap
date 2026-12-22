import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "three";
import { loadSkeleton } from "./load-skeleton";

const STREET = "assets/street/Street.glb";

interface Gltf {
  nodes: { name: string }[];
  animations: {
    channels: { target: { node: number; path: string } }[];
  }[];
}

const readJson = (path: string): Gltf => {
  const data = readFileSync(path);
  return JSON.parse(
    data.subarray(20, 20 + data.readUInt32LE(12)).toString(),
  ) as Gltf;
};

describe.each(["dancing", "walking", "six-seven"])("preset %s", (preset) => {
  const path = `assets/presets/${preset}.glb`;

  it("moves the arms, legs, torso and head, and nothing else", () => {
    const { nodes, animations } = readJson(path);
    const bones = animations[0].channels.map(
      ({ target }) => nodes[target.node].name,
    );
    expect(bones).toHaveLength(16);
    expect(bones).toEqual(
      expect.arrayContaining(["Spine", "Skull", "Palm.L", "Foot.R"]),
    );
    expect(bones.some((bone) => /Root|Pelvis|Clavicle/.test(bone))).toBe(false);
  });

  it("was made for the skeleton the app shows", () => {
    const street = loadSkeleton(STREET);
    const clip = loadSkeleton(path);
    const palm = clip.getObjectByName("PalmL")!;
    const expected = street.getObjectByName("PalmL")!;
    expect(palm.position.distanceTo(expected.position)).toBeLessThan(1e-6);
    expect(
      palm
        .getWorldQuaternion(new Quaternion())
        .angleTo(expected.getWorldQuaternion(new Quaternion())),
    ).toBeLessThan(1e-3);
    expect(palm.getWorldPosition(new Vector3()).x).toBeGreaterThan(0);
  });
});
