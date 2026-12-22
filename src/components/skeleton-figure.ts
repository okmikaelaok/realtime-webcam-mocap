import { FINGER_IDS } from "@/pose-core/fingers";
import type { ImagePoint, MatchedHands } from "@/pose-core/hands";
import {
  LANDMARK_REGION,
  regionOfConnection,
} from "@/pose-core/landmark-regions";
import { LANDMARK } from "@/pose-core/landmarks";
import type { RegionId, RegionModes } from "@/pose-core/regions";
import { SAFETY } from "@/pose-core/safety";
import type { SkeletonPalette } from "./skeleton-colors";

export interface Connection {
  start: number;
  end: number;
}

export interface Line {
  from: ImagePoint;
  to: ImagePoint;
  color: string;
  clear: boolean;
  width: number;
}

export interface Dot {
  at: ImagePoint;
  fill: string;
  ring: string;
  clear: boolean;
  radius: number;
}

export interface Figure {
  lines: Line[];
  dots: Dot[];
}

interface FigureInput {
  body: ImagePoint[];
  hands: MatchedHands["outlines"];
  modes: RegionModes;
  palette: SkeletonPalette;
  bodyConnections: readonly Connection[];
  handConnections: readonly Connection[];
  width: number;
  height: number;
}

const FACE_SCALE = 0.55;
const DOT_SCALE = 1.25;
const PALM_TO_FINGER_WIDTH = 0.055;
const LEFT_FACE: ReadonlySet<number> = new Set([
  LANDMARK.leftEyeInner,
  LANDMARK.leftEye,
  LANDMARK.leftEyeOuter,
  LANDMARK.leftEar,
  LANDMARK.mouthLeft,
]);

const isFace = (index: number) => index < LANDMARK.leftShoulder;

const isLeft = (index: number) =>
  isFace(index) ? LEFT_FACE.has(index) : index % 2 === 1;

const fingerOf = (index: number) =>
  index === 0 ? null : FINGER_IDS[Math.floor((index - 1) / 4)];

export const buildFigure = ({
  body,
  hands,
  modes,
  palette,
  bodyConnections,
  handConnections,
  width,
  height,
}: FigureInput): Figure => {
  const lines: Line[] = [];
  const dots: Dot[] = [];
  const base = Math.max(2, width / 230);

  const detailed = (region: RegionId) =>
    (region === "leftHand" && hands.left !== null) ||
    (region === "rightHand" && hands.right !== null);
  const at = (index: number): ImagePoint | undefined => {
    if (index === LANDMARK.leftWrist && hands.left) return hands.left.points[0];
    if (index === LANDMARK.rightWrist && hands.right)
      return hands.right.points[0];
    return body[index];
  };
  const clear = (index: number) =>
    (body[index]?.visibility ?? 0) >= SAFETY.minVisibility;
  const accent = (index: number) => {
    if (index === LANDMARK.nose) return palette.lines.live;
    return isLeft(index) ? palette.left : palette.right;
  };

  for (const { start, end } of bodyConnections) {
    const from = at(start);
    const to = at(end);
    const region = regionOfConnection(start, end);
    if (!from || !to || detailed(region)) continue;
    lines.push({
      from,
      to,
      color: palette.lines[modes[region]],
      clear: clear(start) && clear(end),
      width: isFace(start) ? base * FACE_SCALE : base,
    });
  }

  body.forEach((_, index) => {
    const region = LANDMARK_REGION[index];
    const point = at(index);
    if (!point || detailed(region)) return;
    const ring = palette.lines[modes[region]];
    dots.push({
      at: point,
      fill: modes[region] === "live" ? accent(index) : ring,
      ring,
      clear: clear(index),
      radius: base * DOT_SCALE * (isFace(index) ? FACE_SCALE : 1),
    });
  });

  for (const side of ["left", "right"] as const) {
    const hand = hands[side];
    if (!hand) continue;
    const mode = modes[`${side}Hand`];
    const bone = palette.lines[mode];
    const [wrist, knuckle] = [hand.points[0], hand.points[9]];
    const palm = Math.hypot(
      (knuckle.x - wrist.x) * width,
      (knuckle.y - wrist.y) * height,
    );
    const thickness = Math.min(
      base,
      Math.max(base * 0.4, palm * PALM_TO_FINGER_WIDTH),
    );
    const colorOf = (index: number) => {
      const finger = fingerOf(index);
      return mode === "live" && finger ? palette.fingers[finger] : bone;
    };

    for (const { start, end } of handConnections) {
      const inFinger = start !== 0 && fingerOf(start) === fingerOf(end);
      lines.push({
        from: hand.points[start],
        to: hand.points[end],
        color: inFinger ? colorOf(end) : bone,
        clear: hand.clear,
        width: thickness,
      });
    }
    hand.points.forEach((point, index) => {
      if (index === 0) return;
      dots.push({
        at: point,
        fill: colorOf(index),
        ring: bone,
        clear: hand.clear,
        radius: thickness * DOT_SCALE,
      });
    });
  }

  return { lines, dots };
};
