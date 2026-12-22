import type { Object3D, Vector3 } from "three";
import type { BoneName } from "@/pose-core/bones";

export type HandBone = "Palm.L" | "Palm.R";

export const HAND_KNUCKLE: Partial<Record<BoneName, string>> = {
  "Palm.L": "Middle1L",
  "Palm.R": "Middle1R",
};

export const thumbwardLocal = (
  hand: Object3D,
  bone: HandBone,
): Vector3 | null => {
  const side = bone.slice(-1);
  const index = hand.getObjectByName(`Index1${side}`);
  const pinky = hand.getObjectByName(`Pinky1${side}`);
  if (!index || !pinky) return null;
  return index.position.clone().sub(pinky.position).normalize();
};

export const ROLL_BONES: Partial<
  Record<BoneName, { hand: HandBone; share: number }>
> = {
  "Forearm.L": { hand: "Palm.L", share: 0.5 },
  "Palm.L": { hand: "Palm.L", share: 1 },
  "Forearm.R": { hand: "Palm.R", share: 0.5 },
  "Palm.R": { hand: "Palm.R", share: 1 },
};
