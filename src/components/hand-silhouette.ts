import type { Side } from "@/pose-core/fingers";
import type { HandOutline, ImagePoint } from "@/pose-core/hands";
import { LANDMARK } from "@/pose-core/landmarks";

export interface Point {
  x: number;
  y: number;
}

export interface FingerShape {
  path: Point[];
  width: number;
}

export interface HandShape {
  palm: Point[];
  palmEdge: number;
  fingers: FingerShape[];
}

export interface Clearing {
  fingers: Point[][];
  width: number;
  origin: Point;
  toward: Point;
}

const PALM = [0, 1, 2, 5, 9, 13, 17];
const FINGER_ROOTS = [1, 5, 9, 13, 17];
const FINGER_WIDTHS = [0.23, 0.2, 0.2, 0.19, 0.16];
const PALM_EDGE = 0.18;
const PALM_LENGTH_TO_BREADTH = 1.5;
const CLEARING_WIDTH = 0.8;
const CLEARING_START = 0.4;
const MIN_PALM_LENGTH = 0.5;
const HEAD_RADIUS = 0.5;
const LIMB_RADIUS = 0.2;

const toPixels = (points: ImagePoint[], width: number, height: number) =>
  points.map(({ x, y }): Point => ({ x: x * width, y: y * height }));

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

const handSize = (points: Point[]) =>
  Math.max(
    distance(points[0], points[9]),
    distance(points[5], points[17]) * PALM_LENGTH_TO_BREADTH,
  );

const distanceToLine = (point: Point, from: Point, to: Point) => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const along =
    ((point.x - from.x) * dx + (point.y - from.y) * dy) /
    (dx * dx + dy * dy || 1);
  const t = Math.min(1, Math.max(0, along));
  return distance(point, { x: from.x + dx * t, y: from.y + dy * t });
};

const isInside = (point: Point, polygon: Point[]) =>
  polygon.reduce((inside, a, index) => {
    const b = polygon[(index + 1) % polygon.length];
    const crosses =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    return crosses ? !inside : inside;
  }, false);

const isOverBody = (point: Point, body: Point[], side: Side) => {
  const leftShoulder = body[LANDMARK.leftShoulder];
  const rightShoulder = body[LANDMARK.rightShoulder];
  const leftElbow = body[LANDMARK.leftElbow];
  const rightElbow = body[LANDMARK.rightElbow];
  const shoulders = distance(leftShoulder, rightShoulder);
  const otherForearm =
    side === "left"
      ? [rightElbow, body[LANDMARK.rightWrist]]
      : [leftElbow, body[LANDMARK.leftWrist]];
  const limbs = [
    [leftShoulder, rightShoulder],
    [leftShoulder, leftElbow],
    [rightShoulder, rightElbow],
    otherForearm,
  ];
  const torso = [
    leftShoulder,
    rightShoulder,
    body[LANDMARK.rightHip],
    body[LANDMARK.leftHip],
  ];
  return (
    distance(point, body[LANDMARK.nose]) < shoulders * HEAD_RADIUS ||
    isInside(point, torso) ||
    limbs.some(
      ([from, to]) => distanceToLine(point, from, to) < shoulders * LIMB_RADIUS,
    )
  );
};

export const buildHandShape = (
  hand: HandOutline | null,
  width: number,
  height: number,
): HandShape | null => {
  if (!hand?.clear) return null;
  const points = toPixels(hand.points, width, height);
  const size = handSize(points);

  return {
    palm: PALM.map((index) => points[index]),
    palmEdge: size * PALM_EDGE,
    fingers: FINGER_ROOTS.map((root, finger) => ({
      path: points.slice(root, root + 4),
      width: size * FINGER_WIDTHS[finger],
    })),
  };
};

export const findClearing = (
  hand: HandOutline | null,
  body: ImagePoint[],
  side: Side,
  width: number,
  height: number,
): Clearing | null => {
  if (!hand?.clear) return null;
  const points = toPixels(hand.points, width, height);
  const bodyPoints = toPixels(body, width, height);
  const [wrist, knuckle] = [points[0], points[9]];
  const size = handSize(points);
  const palmLength = distance(wrist, knuckle);
  if (palmLength < size * MIN_PALM_LENGTH) return null;
  if (points.slice(5).some((point) => isOverBody(point, bodyPoints, side)))
    return null;

  const toward = {
    x: (knuckle.x - wrist.x) / palmLength,
    y: (knuckle.y - wrist.y) / palmLength,
  };
  return {
    fingers: FINGER_ROOTS.slice(1).map((root) => points.slice(root, root + 4)),
    width: size * CLEARING_WIDTH,
    origin: {
      x: wrist.x + toward.x * palmLength * CLEARING_START,
      y: wrist.y + toward.y * palmLength * CLEARING_START,
    },
    toward,
  };
};

const tracePath = (context: CanvasRenderingContext2D, path: Point[]) => {
  context.beginPath();
  path.forEach(({ x, y }) => context.lineTo(x, y));
};

export const clearAroundFingers = (
  context: CanvasRenderingContext2D,
  { fingers, width, origin, toward }: Clearing,
) => {
  const reach = context.canvas.width + context.canvas.height;
  context.save();
  context.beginPath();
  context.translate(origin.x, origin.y);
  context.rotate(Math.atan2(toward.y, toward.x));
  context.rect(0, -reach, reach, reach * 2);
  context.resetTransform();
  context.clip();
  context.globalCompositeOperation = "destination-out";
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = width;
  for (const path of fingers) {
    tracePath(context, path);
    context.stroke();
  }
  context.restore();
};

export const paintHandShape = (
  context: CanvasRenderingContext2D,
  { palm, palmEdge, fingers }: HandShape,
  color: string,
) => {
  context.lineCap = "round";
  context.lineJoin = "round";
  context.fillStyle = color;
  context.strokeStyle = color;

  tracePath(context, palm);
  context.closePath();
  context.fill();
  context.lineWidth = palmEdge;
  context.stroke();

  for (const { path, width } of fingers) {
    tracePath(context, path);
    context.lineWidth = width;
    context.stroke();
  }
};
