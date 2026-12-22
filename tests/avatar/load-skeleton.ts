import { readFileSync } from "node:fs";
import { Group, Object3D, PropertyBinding } from "three";

interface GltfNode {
  name?: string;
  children?: number[];
  translation?: [number, number, number];
  rotation?: [number, number, number, number];
  scale?: [number, number, number];
}

export const loadSkeleton = (glbPath: string): Group => {
  const data = readFileSync(glbPath);
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString()) as {
    nodes: GltfNode[];
    scenes: { nodes: number[] }[];
  };

  const build = (index: number): Object3D => {
    const node = gltf.nodes[index];
    const object = new Object3D();
    object.name = PropertyBinding.sanitizeNodeName(node.name ?? "");
    if (node.translation) object.position.fromArray(node.translation);
    if (node.rotation) object.quaternion.fromArray(node.rotation);
    if (node.scale) object.scale.fromArray(node.scale);
    for (const child of node.children ?? []) object.add(build(child));
    return object;
  };

  const root = new Group();
  for (const index of gltf.scenes[0].nodes) root.add(build(index));
  root.updateMatrixWorld(true);
  return root;
};
