export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const vec3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

export const add = (a: Vec3, b: Vec3): Vec3 =>
  vec3(a.x + b.x, a.y + b.y, a.z + b.z);

export const sub = (a: Vec3, b: Vec3): Vec3 =>
  vec3(a.x - b.x, a.y - b.y, a.z - b.z);

export const scale = (a: Vec3, s: number): Vec3 =>
  vec3(a.x * s, a.y * s, a.z * s);

export const midpoint = (a: Vec3, b: Vec3): Vec3 => scale(add(a, b), 0.5);

export const dot = (a: Vec3, b: Vec3): number =>
  a.x * b.x + a.y * b.y + a.z * b.z;

export const cross = (a: Vec3, b: Vec3): Vec3 =>
  vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);

export const length = (a: Vec3): number => Math.sqrt(dot(a, a));

export const MIN_LENGTH = 1e-6;

export const normalize = (a: Vec3): Vec3 | null => {
  const len = length(a);
  return len < MIN_LENGTH ? null : scale(a, 1 / len);
};

export const direction = (from: Vec3, to: Vec3): Vec3 | null =>
  normalize(sub(to, from));
