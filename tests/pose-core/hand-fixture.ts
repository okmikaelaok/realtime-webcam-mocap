import type { Side } from "../../src/pose-core/fingers";
import { vec3, type Vec3 } from "../../src/pose-core/vec3";

export interface HandShape {
  curl: number;
  bend: number;
}

const ROOTS: Vec3[] = [
  vec3(-0.03, 0.09, 0),
  vec3(-0.01, 0.095, 0),
  vec3(0.01, 0.09, 0),
  vec3(0.03, 0.08, 0),
];

export const OPEN: HandShape = { curl: 0, bend: 0 };
export const FIST: HandShape = { curl: 80, bend: 100 };

const along = (from: Vec3, degrees: number, distance: number): Vec3 => {
  const angle = (degrees * Math.PI) / 180;
  return vec3(
    from.x,
    from.y + Math.cos(angle) * distance,
    from.z + Math.sin(angle) * distance,
  );
};

export const palmForwardHand = (
  side: Side,
  shapes: [HandShape, HandShape, HandShape, HandShape],
): Vec3[] => {
  const points = [
    vec3(0, 0, 0),
    vec3(-0.02, 0.02, 0.005),
    vec3(-0.045, 0.045, 0.01),
    vec3(-0.055, 0.07, 0.012),
    vec3(-0.06, 0.09, 0.012),
  ];
  shapes.forEach(({ curl, bend }, finger) => {
    const root = ROOTS[finger];
    const middle = along(root, curl, 0.04);
    points.push(
      root,
      middle,
      along(middle, curl + bend, 0.02),
      along(middle, curl + bend, 0.04),
    );
  });
  return side === "left" ? points : points.map((p) => vec3(-p.x, p.y, p.z));
};

export const turn = (points: Vec3[], degrees: number): Vec3[] => {
  const angle = (degrees * Math.PI) / 180;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return points
    .map((p) => vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x))
    .map((p) => vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z));
};
