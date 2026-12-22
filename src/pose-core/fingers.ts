import {
  add,
  cross,
  dot,
  normalize,
  scale,
  sub,
  vec3,
  type Vec3,
} from "./vec3";

export type Side = "left" | "right";

export const FINGER_IDS = [
  "Thumb",
  "Index",
  "Middle",
  "Ring",
  "Pinky",
] as const;

export type FingerId = (typeof FINGER_IDS)[number];

export const FINGER_PARTS = ["proximal", "middle", "distal"] as const;

export type FingerPart = (typeof FINGER_PARTS)[number];

export type FingerDirections = Record<FingerPart, Vec3>;

export type HandPose = Record<FingerId, FingerDirections>;

export interface TrackedHandPose {
  pose: HandPose;
  confidence: number;
}

export interface HandPoses {
  left: TrackedHandPose | null;
  right: TrackedHandPose | null;
}

export interface PalmFrame {
  forward: Vec3;
  thumbward: Vec3;
  palmar: Vec3;
}

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

export const FINGER_LIMITS = {
  minCurl: radians(-20),
  maxCurl: radians(100),
  maxMiddleBend: radians(110),
  maxDistalBend: radians(80),
  maxSpread: radians(25),
} as const;

const FINGER_POINTS: Record<
  FingerId,
  readonly [root: number, joint: number, end: number, tip: number]
> = {
  Thumb: [1, 2, 3, 4],
  Index: [5, 6, 7, 8],
  Middle: [9, 10, 11, 12],
  Ring: [13, 14, 15, 16],
  Pinky: [17, 18, 19, 20],
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const wrapAngle = (angle: number): number =>
  Math.atan2(Math.sin(angle), Math.cos(angle));

export const palmFrame = (
  wrist: Vec3,
  index: Vec3,
  middle: Vec3,
  pinky: Vec3,
  side: Side,
): PalmFrame | null => {
  const forward = normalize(sub(middle, wrist));
  if (!forward) return null;
  const row = sub(index, pinky);
  const thumbward = normalize(sub(row, scale(forward, dot(row, forward))));
  if (!thumbward) return null;
  const palmar =
    side === "left" ? cross(forward, thumbward) : cross(thumbward, forward);
  return { forward, thumbward, palmar };
};

const intoFrame = (frame: PalmFrame, v: Vec3): Vec3 =>
  vec3(dot(v, frame.forward), dot(v, frame.thumbward), dot(v, frame.palmar));

export const outOfFrame = (frame: PalmFrame, v: Vec3): Vec3 =>
  add(
    add(scale(frame.forward, v.x), scale(frame.thumbward, v.y)),
    scale(frame.palmar, v.z),
  );

const fromAngles = (curl: number, spread: number): Vec3 =>
  vec3(
    Math.cos(curl) * Math.cos(spread),
    Math.sin(spread),
    Math.sin(curl) * Math.cos(spread),
  );

const curlOf = (v: Vec3): number => Math.atan2(v.z, v.x);

export const limitFinger = (raw: FingerDirections): FingerDirections => {
  const limits = FINGER_LIMITS;
  const curl = curlOf(raw.proximal);
  const bend = (from: number, to: Vec3, max: number): number =>
    clamp(wrapAngle(curlOf(to) - from), 0, max);

  const spread = clamp(
    Math.asin(clamp(raw.proximal.y, -1, 1)),
    -limits.maxSpread,
    limits.maxSpread,
  );
  const proximal = clamp(curl, limits.minCurl, limits.maxCurl);
  const middle = proximal + bend(curl, raw.middle, limits.maxMiddleBend);
  const distal =
    middle + bend(curlOf(raw.middle), raw.distal, limits.maxDistalBend);
  return {
    proximal: fromAngles(proximal, spread),
    middle: fromAngles(middle, spread),
    distal: fromAngles(distal, spread),
  };
};

export const handPose = (points: Vec3[], side: Side): HandPose | null => {
  const frame = palmFrame(points[0], points[5], points[9], points[17], side);
  if (!frame) return null;
  const along = (from: number, to: number): Vec3 | null =>
    normalize(intoFrame(frame, sub(points[to], points[from])));

  const pose: Partial<HandPose> = {};
  for (const id of FINGER_IDS) {
    const [root, joint, end, tip] = FINGER_POINTS[id];
    const proximal = along(root, joint);
    const middle = along(joint, end);
    const distal = along(end, tip);
    if (!proximal || !middle || !distal) return null;
    const raw = { proximal, middle, distal };
    pose[id] = id === "Thumb" ? raw : limitFinger(raw);
  }
  return pose as HandPose;
};
