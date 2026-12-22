import { useEffect, useRef, useState, type RefObject } from "react";
import {
  PinchTracker,
  type PinchPreset,
  type PinchStatus,
} from "@/pose-core/pinch";
import type { RegionModes } from "@/pose-core/regions";
import { SAFETY } from "@/pose-core/safety";
import type { TrackingFrame } from "@/tracking/use-pose-tracking";

const MAX_FRAME_SECONDS = 0.1;

export interface PinchReading {
  percent: number;
  status: PinchStatus;
}

export interface PinchReadings {
  left: PinchReading;
  right: PinchReading;
}

interface PinchInputs {
  modes: RegionModes;
  preset: PinchPreset;
  frozen: boolean;
}

const read = ({ openness, status }: PinchTracker): PinchReading => ({
  percent: Math.round(openness * 100),
  status,
});

const same = (a: PinchReading, b: PinchReading) =>
  a.percent === b.percent && a.status === b.status;

export const usePinches = (
  frameRef: RefObject<TrackingFrame | null>,
  { modes, preset, frozen }: PinchInputs,
): PinchReadings => {
  const inputsRef = useRef<PinchInputs>({ modes, preset, frozen });
  const [trackers] = useState(() => ({
    left: new PinchTracker(),
    right: new PinchTracker(),
  }));
  const [readings, setReadings] = useState<PinchReadings>(() => ({
    left: read(trackers.left),
    right: read(trackers.right),
  }));

  useEffect(() => {
    inputsRef.current = { modes, preset, frozen };
  }, [modes, preset, frozen]);

  useEffect(() => {
    let handle = 0;
    let previous = performance.now();
    const tick = () => {
      handle = requestAnimationFrame(tick);
      const now = performance.now();
      const dtSeconds = Math.min((now - previous) / 1000, MAX_FRAME_SECONDS);
      previous = now;
      const current = inputsRef.current;
      const frame = frameRef.current;
      const pinches =
        frame && now - frame.timeMs <= SAFETY.lostTrackingHoldMs
          ? frame.pinches
          : null;
      const shared = {
        preset: current.preset,
        frozen: current.frozen,
        dtSeconds,
      };
      trackers.left.update({
        ...shared,
        mode: current.modes.leftHand,
        tracked: pinches?.left ?? null,
      });
      trackers.right.update({
        ...shared,
        mode: current.modes.rightHand,
        tracked: pinches?.right ?? null,
      });
      const next = { left: read(trackers.left), right: read(trackers.right) };
      setReadings((shown) =>
        same(shown.left, next.left) && same(shown.right, next.right)
          ? shown
          : next,
      );
    };
    tick();
    return () => cancelAnimationFrame(handle);
  }, [frameRef, trackers]);

  return readings;
};
