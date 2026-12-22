import {
  LANDMARK,
  LANDMARK_COUNT,
  type PosePoint,
} from "../../src/pose-core/landmarks";

type Named = Partial<Record<keyof typeof LANDMARK, [number, number, number]>>;

export const STANDING_A_POSE: Named = {
  nose: [0, 1.62, 0.1],
  leftEar: [0.07, 1.63, 0],
  rightEar: [-0.07, 1.63, 0],
  leftShoulder: [0.18, 1.4, 0],
  rightShoulder: [-0.18, 1.4, 0],
  leftElbow: [0.36, 1.27, 0],
  rightElbow: [-0.36, 1.27, 0],
  leftWrist: [0.58, 1.1, 0],
  rightWrist: [-0.58, 1.1, 0],
  leftIndex: [0.66, 1.04, 0.02],
  leftPinky: [0.64, 1.03, -0.02],
  rightIndex: [-0.66, 1.04, 0.02],
  rightPinky: [-0.64, 1.03, -0.02],
  leftHip: [0.09, 0.85, 0],
  rightHip: [-0.09, 0.85, 0],
  leftKnee: [0.11, 0.49, 0],
  rightKnee: [-0.11, 0.49, 0],
  leftAnkle: [0.12, 0.1, 0],
  rightAnkle: [-0.12, 0.1, 0],
  leftFootIndex: [0.15, 0.03, 0.15],
  rightFootIndex: [-0.15, 0.03, 0.15],
};

export const makePose = (named: Named, visibility = 0.99): PosePoint[] => {
  const points: PosePoint[] = Array.from({ length: LANDMARK_COUNT }, () => ({
    x: 0,
    y: 0,
    z: 0,
    visibility: 0,
  }));
  for (const [name, coords] of Object.entries(named)) {
    if (!coords) continue;
    const [x, y, z] = coords;
    points[LANDMARK[name as keyof typeof LANDMARK]] = { x, y, z, visibility };
  }
  return points;
};
