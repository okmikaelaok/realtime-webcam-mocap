import { PoseLandmarker } from "@mediapipe/tasks-vision";
import { createWithFallback, modelPath, type Delegate } from "./mediapipe";

export interface PoseTracker {
  landmarker: PoseLandmarker;
  canvas: HTMLCanvasElement;
  delegate: Delegate;
}

export const createPoseTracker = (): Promise<PoseTracker> =>
  createWithFallback(async (fileset, delegate) => {
    const canvas = document.createElement("canvas");
    const landmarker = await PoseLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: modelPath("pose_landmarker_full.task"),
        delegate,
      },
      runningMode: "VIDEO",
      numPoses: 1,
      canvas,
    });
    return { landmarker, canvas, delegate };
  });

export const POSE_CONNECTIONS = PoseLandmarker.POSE_CONNECTIONS;
