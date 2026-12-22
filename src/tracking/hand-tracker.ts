import { HandLandmarker } from "@mediapipe/tasks-vision";
import { HAND_LANDMARK, type HandObservation } from "@/pose-core/hands";
import { toAvatarSpace } from "@/pose-core/landmarks";
import { createWithFallback, modelPath } from "./mediapipe";

const MIN_CONFIDENCE = 0.3;

export interface HandTracker {
  detect: (
    source: HTMLVideoElement | HTMLCanvasElement,
    timeMs: number,
  ) => HandObservation[];
  close: () => void;
}

export const HAND_CONNECTIONS = HandLandmarker.HAND_CONNECTIONS;

export const createHandTracker = async (): Promise<HandTracker> => {
  const landmarker = await createWithFallback((fileset, delegate) =>
    HandLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: modelPath("hand_landmarker.task"),
        delegate,
      },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: MIN_CONFIDENCE,
      minHandPresenceConfidence: MIN_CONFIDENCE,
      minTrackingConfidence: MIN_CONFIDENCE,
    }),
  );

  return {
    detect: (source, timeMs) => {
      const result = landmarker.detectForVideo(source, timeMs);
      return result.landmarks.flatMap((image, hand) => {
        const world = result.worldLandmarks[hand];
        const side = result.handedness[hand]?.[0];
        if (!world || !side) return [];
        return [
          {
            label: side.categoryName,
            score: side.score,
            wrist: image[HAND_LANDMARK.wrist],
            points: image,
            world: world.map(toAvatarSpace),
            index: toAvatarSpace(world[HAND_LANDMARK.indexKnuckle]),
            pinky: toAvatarSpace(world[HAND_LANDMARK.pinkyKnuckle]),
            pinch: {
              wrist: toAvatarSpace(world[HAND_LANDMARK.wrist]),
              middleKnuckle: toAvatarSpace(world[HAND_LANDMARK.middleKnuckle]),
              thumbTip: toAvatarSpace(world[HAND_LANDMARK.thumbTip]),
              indexTip: toAvatarSpace(world[HAND_LANDMARK.indexTip]),
            },
          },
        ];
      });
    },
    close: () => landmarker.close(),
  };
};
