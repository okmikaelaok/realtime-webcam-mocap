import { vec3, type Vec3 } from "./vec3";

export const LANDMARK = {
  nose: 0,
  leftEyeInner: 1,
  leftEye: 2,
  leftEyeOuter: 3,
  rightEyeInner: 4,
  rightEye: 5,
  rightEyeOuter: 6,
  leftEar: 7,
  rightEar: 8,
  mouthLeft: 9,
  mouthRight: 10,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftPinky: 17,
  rightPinky: 18,
  leftIndex: 19,
  rightIndex: 20,
  leftThumb: 21,
  rightThumb: 22,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
  leftHeel: 29,
  rightHeel: 30,
  leftFootIndex: 31,
  rightFootIndex: 32,
} as const;

export const LANDMARK_COUNT = 33;

export interface PosePoint extends Vec3 {
  visibility: number;
}

export interface MediaPipeLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export const toAvatarSpace = (landmark: MediaPipeLandmark): PosePoint => ({
  ...vec3(landmark.x, -landmark.y, -landmark.z),
  visibility: landmark.visibility ?? 0,
});

export const isInFrame = ({ x, y }: { x: number; y: number }): boolean =>
  x >= 0 && x <= 1 && y >= 0 && y <= 1;

export const hideOutsideFrame = <
  T extends { x: number; y: number; visibility?: number },
>(
  landmarks: T[],
): T[] =>
  landmarks.map((landmark) =>
    isInFrame(landmark) ? landmark : { ...landmark, visibility: 0 },
  );
