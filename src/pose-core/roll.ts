import { cross, dot, length, scale, sub, type Vec3 } from "./vec3";

const MIN_ACROSS = 0.3;
const MAX_WOUND_ROLL_RAD = Math.PI * 1.25;

export const rollAngle = (axis: Vec3, from: Vec3, to: Vec3): number | null => {
  const flatFrom = sub(from, scale(axis, dot(from, axis)));
  const flatTo = sub(to, scale(axis, dot(to, axis)));
  if (length(flatFrom) < MIN_ACROSS || length(flatTo) < MIN_ACROSS) return null;
  return Math.atan2(dot(axis, cross(flatFrom, flatTo)), dot(flatFrom, flatTo));
};

export const continuousRoll = (previous: number, measured: number): number => {
  const turns = Math.round((previous - measured) / (2 * Math.PI));
  const unwound = measured + turns * 2 * Math.PI;
  return Math.abs(unwound) > MAX_WOUND_ROLL_RAD ? measured : unwound;
};
