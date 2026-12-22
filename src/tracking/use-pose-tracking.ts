import type {
  NormalizedLandmark,
  PoseLandmarkerResult,
} from "@mediapipe/tasks-vision";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  computeBodyTargets,
  type BodyTargets,
  type HandRolls,
} from "@/pose-core/body-targets";
import type { HandPoses } from "@/pose-core/fingers";
import { HandPoseFilter } from "@/pose-core/hand-pose-filter";
import {
  HAND_POINT_COUNT,
  matchHands,
  NO_HANDS,
  type HandOutline,
  type MatchedHands,
} from "@/pose-core/hands";
import { ImagePointFilter } from "@/pose-core/image-point-filter";
import {
  hideOutsideFrame,
  LANDMARK,
  LANDMARK_COUNT,
  toAvatarSpace,
} from "@/pose-core/landmarks";
import { PoseFilter } from "@/pose-core/one-euro-filter";
import { normalize } from "@/pose-core/vec3";
import { createHandTracker, type HandTracker } from "./hand-tracker";
import type { Delegate } from "./mediapipe";
import { createPoseTracker, type PoseTracker } from "./pose-tracker";
import {
  readSilhouette,
  showsPerson,
  type SilhouetteMask,
} from "./silhouette-mask";

export type CameraStatus = "off" | "starting" | "on" | "error";
export type HandsTracked =
  "off" | "unavailable" | "none" | "left" | "right" | "both";
export type TrackingQuality = "good" | "weak" | "none";

export interface TrackingFrame {
  imageLandmarks: NormalizedLandmark[] | null;
  targets: BodyTargets | null;
  pinches: MatchedHands["pinches"];
  handOutlines: MatchedHands["outlines"];
  fingers: HandPoses;
  silhouette: SilhouetteMask | null;
  timeMs: number;
}

export interface TrackingStats {
  fps: number;
  modelMs: number;
  quality: TrackingQuality;
  delegate: Delegate | null;
  silhouetteMissing: boolean;
  hands: HandsTracked;
}

const NO_STATS: TrackingStats = {
  fps: 0,
  modelMs: 0,
  quality: "none",
  delegate: null,
  silhouetteMissing: false,
  hands: "off",
};

const handsTracked = (left: boolean, right: boolean): HandsTracked => {
  if (left && right) return "both";
  if (left) return "left";
  return right ? "right" : "none";
};

const KEY_POINTS: readonly number[] = [
  LANDMARK.nose,
  LANDMARK.leftShoulder,
  LANDMARK.rightShoulder,
  LANDMARK.leftElbow,
  LANDMARK.rightElbow,
  LANDMARK.leftWrist,
  LANDMARK.rightWrist,
];

const STATS_INTERVAL_MS = 250;

export const qualityOf = (
  landmarks: NormalizedLandmark[] | null,
): TrackingQuality => {
  if (!landmarks) return "none";
  const average =
    KEY_POINTS.reduce(
      (sum, index) => sum + (landmarks[index]?.visibility ?? 0),
      0,
    ) / KEY_POINTS.length;
  if (average >= 0.8) return "good";
  if (average >= 0.5) return "weak";
  return "none";
};

const describeError = (error: unknown): string => {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError")
      return "Camera permission was denied.";
    if (error.name === "NotFoundError") return "No camera was found.";
    if (error.name === "NotReadableError")
      return "The camera is in use by another app.";
  }
  return error instanceof Error ? error.message : "The camera could not start.";
};

export const usePoseTracking = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<TrackingFrame | null>(null);
  const trackerRef = useRef<PoseTracker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopRef = useRef<number | null>(null);
  const filterRef = useRef(new PoseFilter(LANDMARK_COUNT));
  const handTrackerRef = useRef<HandTracker | null>(null);
  const rollFiltersRef = useRef({
    left: new PoseFilter(2),
    right: new PoseFilter(2),
  });
  const fingerFiltersRef = useRef({
    left: new HandPoseFilter(),
    right: new HandPoseFilter(),
  });
  const previewFiltersRef = useRef({
    body: new ImagePointFilter(LANDMARK_COUNT),
    left: new ImagePointFilter(HAND_POINT_COUNT),
    right: new ImagePointFilter(HAND_POINT_COUNT),
  });
  const wantsMaskRef = useRef(false);
  const wantsHandsRef = useRef(false);
  const sessionRef = useRef(0);
  const [status, setStatus] = useState<CameraStatus>("off");
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<TrackingStats>(NO_STATS);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    const video = videoRef.current;
    if (loopRef.current !== null) {
      if (video && "cancelVideoFrameCallback" in video) {
        video.cancelVideoFrameCallback(loopRef.current);
      } else {
        cancelAnimationFrame(loopRef.current);
      }
      loopRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    trackerRef.current?.landmarker.close();
    trackerRef.current = null;
    handTrackerRef.current?.close();
    handTrackerRef.current = null;
    rollFiltersRef.current.left.reset();
    rollFiltersRef.current.right.reset();
    fingerFiltersRef.current.left.reset();
    fingerFiltersRef.current.right.reset();
    Object.values(previewFiltersRef.current).forEach((filter) =>
      filter.reset(),
    );
    if (video) video.srcObject = null;
    frameRef.current = null;
    filterRef.current.reset();
    setStatus("off");
    setStats(NO_STATS);
  }, []);

  const start = useCallback(async () => {
    const video = videoRef.current;
    if (!video || streamRef.current) return;
    setStatus("starting");
    setError(null);
    sessionRef.current += 1;
    const session = sessionRef.current;
    const isCurrent = () => sessionRef.current === session;
    const fail = (caught: unknown) => {
      if (!isCurrent()) return;
      stop();
      setStatus("error");
      setError(describeError(caught));
    };

    const findHands = (video: HTMLVideoElement, timeMs: number) => {
      try {
        return handTrackerRef.current?.detect(video, timeMs) ?? [];
      } catch {
        handTrackerRef.current?.close();
        handTrackerRef.current = null;
        return [];
      }
    };

    const smoothRolls = (rolls: HandRolls, timeSeconds: number): HandRolls => {
      const smooth = (side: keyof HandRolls) => {
        const roll = rolls[side];
        if (!roll) return null;
        const [thumbward, forward] = rollFiltersRef.current[side]
          .filter(
            [roll.thumbward, roll.forward].map((axis) => ({
              ...axis,
              visibility: roll.confidence,
            })),
            timeSeconds,
          )
          .map(normalize);
        return (
          thumbward &&
          forward && { thumbward, forward, confidence: roll.confidence }
        );
      };
      return { left: smooth("left"), right: smooth("right") };
    };

    const smoothFingers = (
      fingers: HandPoses,
      timeSeconds: number,
    ): HandPoses => ({
      left: fingerFiltersRef.current.left.smooth(fingers.left, timeSeconds),
      right: fingerFiltersRef.current.right.smooth(fingers.right, timeSeconds),
    });

    const smoothOutlines = (
      outlines: MatchedHands["outlines"],
      timeSeconds: number,
    ): MatchedHands["outlines"] => {
      const smooth = (side: "left" | "right"): HandOutline | null => {
        const outline = outlines[side];
        const points = previewFiltersRef.current[side].smooth(
          outline?.points ?? null,
          timeSeconds,
        );
        return outline && points && { ...outline, points };
      };
      return { left: smooth("left"), right: smooth("right") };
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: false,
      });
      if (!isCurrent()) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        fail(new Error("The camera was disconnected."));
      });
      video.srcObject = stream;
      await video.play();

      const tracker = await createPoseTracker();
      if (!isCurrent()) {
        tracker.landmarker.close();
        return;
      }
      const hands = await createHandTracker().catch(() => null);
      if (!isCurrent()) {
        tracker.landmarker.close();
        hands?.close();
        return;
      }
      trackerRef.current = tracker;
      handTrackerRef.current = hands;
      findHands(video, performance.now());
      setStatus("on");

      let lastVideoTime = -1;
      let frames = 0;
      let modelMsTotal = 0;
      let windowStart = performance.now();
      let quality: TrackingQuality = "none";
      let requestedMask = false;
      let sawLeftHand = false;
      let sawRightHand = false;
      let reconfiguring = false;

      const schedule = (callback: () => void) => {
        loopRef.current =
          "requestVideoFrameCallback" in video
            ? video.requestVideoFrameCallback(callback)
            : requestAnimationFrame(callback);
      };

      const step = (current: PoseTracker) => {
        if (!reconfiguring && wantsMaskRef.current !== requestedMask) {
          requestedMask = wantsMaskRef.current;
          reconfiguring = true;
          current.landmarker
            .setOptions({ outputSegmentationMasks: requestedMask })
            .catch(fail)
            .finally(() => {
              reconfiguring = false;
            });
        }

        if (
          !reconfiguring &&
          video.currentTime !== lastVideoTime &&
          video.readyState >= 2
        ) {
          lastVideoTime = video.currentTime;
          const startedAt = performance.now();
          let silhouette: SilhouetteMask | null = null;
          let detected: PoseLandmarkerResult | null = null;
          current.landmarker.detectForVideo(video, startedAt, (output) => {
            detected = output;
            const mask = output.segmentationMasks?.[0];
            if (mask) {
              silhouette = readSilhouette(mask, current.canvas);
            }
          });
          const result = detected as PoseLandmarkerResult | null;
          if (!result) return;
          const imageLandmarks = result.landmarks[0]
            ? hideOutsideFrame(result.landmarks[0])
            : null;
          const worldLandmarks = result.worldLandmarks[0] ?? null;

          if (imageLandmarks && worldLandmarks) {
            const { rolls, pinches, outlines, fingers } = wantsHandsRef.current
              ? matchHands(
                  imageLandmarks,
                  findHands(video, startedAt),
                  video.videoWidth / video.videoHeight,
                )
              : NO_HANDS;
            sawLeftHand ||= rolls.left !== null;
            sawRightHand ||= rolls.right !== null;
            const points = worldLandmarks.map((landmark, index) =>
              toAvatarSpace({
                ...landmark,
                visibility:
                  imageLandmarks[index]?.visibility ?? landmark.visibility,
              }),
            );
            const smoothed = filterRef.current.filter(points, startedAt / 1000);
            frameRef.current = {
              imageLandmarks: previewFiltersRef.current.body.smooth(
                imageLandmarks,
                startedAt / 1000,
              ),
              pinches,
              handOutlines: smoothOutlines(outlines, startedAt / 1000),
              fingers: smoothFingers(fingers, startedAt / 1000),
              targets: computeBodyTargets(
                smoothed,
                smoothRolls(rolls, startedAt / 1000),
              ),
              silhouette,
              timeMs: performance.now(),
            };
          } else {
            filterRef.current.reset();
            frameRef.current = {
              imageLandmarks: previewFiltersRef.current.body.smooth(
                null,
                startedAt / 1000,
              ),
              pinches: NO_HANDS.pinches,
              handOutlines: smoothOutlines(NO_HANDS.outlines, startedAt / 1000),
              fingers: smoothFingers(NO_HANDS.fingers, startedAt / 1000),
              targets: null,
              silhouette: null,
              timeMs: performance.now(),
            };
          }

          frames += 1;
          modelMsTotal += performance.now() - startedAt;
          quality = qualityOf(imageLandmarks);
        }

        const now = performance.now();
        if (now - windowStart >= STATS_INTERVAL_MS) {
          const seconds = (now - windowStart) / 1000;
          setStats({
            fps: frames / seconds,
            modelMs: frames > 0 ? modelMsTotal / frames : 0,
            quality,
            delegate: current.delegate,
            silhouetteMissing:
              requestedMask &&
              !reconfiguring &&
              Boolean(frameRef.current?.imageLandmarks) &&
              !showsPerson(frameRef.current?.silhouette),
            hands: !wantsHandsRef.current
              ? "off"
              : handTrackerRef.current
                ? handsTracked(sawLeftHand, sawRightHand)
                : "unavailable",
          });
          sawLeftHand = false;
          sawRightHand = false;
          frames = 0;
          modelMsTotal = 0;
          windowStart = now;
        }
      };

      const tick = () => {
        const current = trackerRef.current;
        if (!current || !isCurrent()) return;
        try {
          step(current);
        } catch (caught) {
          fail(caught);
          return;
        }
        schedule(tick);
      };

      schedule(tick);
    } catch (caught) {
      fail(caught);
    }
  }, [stop]);

  const setSilhouetteEnabled = useCallback((enabled: boolean) => {
    wantsMaskRef.current = enabled;
  }, []);

  const setHandsEnabled = useCallback((enabled: boolean) => {
    wantsHandsRef.current = enabled;
  }, []);

  useEffect(() => stop, [stop]);

  return {
    videoRef,
    frameRef,
    status,
    error,
    stats,
    start,
    stop,
    setSilhouetteEnabled,
    setHandsEnabled,
  };
};
