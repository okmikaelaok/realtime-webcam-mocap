import type { Object3D } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { FingerDriver } from "./finger-driver";
import { RigDriver } from "./rig-driver";

export const createAvatarRig = (source: Object3D) => {
  const avatar = clone(source);
  return {
    avatar,
    driver: new RigDriver(avatar),
    fingers: new FingerDriver(avatar),
  };
};
