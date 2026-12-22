import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import {
  REGION_MODE_LABELS,
  REGION_MODES,
  type RegionModes,
} from "@/pose-core/regions";
import type { CameraStatus, TrackingFrame } from "@/tracking/use-pose-tracking";
import { Panel } from "./panel";
import { PREVIEW_VIEW_LABELS, type PreviewView } from "./preview-view";
import { SKELETON_PALETTES, type SkeletonBackground } from "./skeleton-colors";
import { SkeletonOverlay } from "./skeleton-overlay";

interface CameraPanelProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  frameRef: RefObject<TrackingFrame | null>;
  status: CameraStatus;
  error: string | null;
  modes: RegionModes;
  view: PreviewView;
  silhouetteMissing: boolean;
  onCycleView: () => void;
  onStart: () => void;
  onStop: () => void;
}

const MIRRORED = "absolute inset-0 h-full w-full -scale-x-100 object-contain";

function Legend({ background }: { background: SkeletonBackground }) {
  const { lines, left, right } = SKELETON_PALETTES[background];
  const surface =
    background === "plain"
      ? "border border-slate-200 bg-white/90 text-slate-900"
      : "bg-background/80 text-foreground";
  return (
    <ul
      aria-label="Skeleton line colors"
      className={`absolute inset-x-2 bottom-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-md px-2 py-1 text-xs ${surface}`}
    >
      {REGION_MODES.map((mode) => (
        <li key={mode} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-1 w-4 rounded-full"
            style={{ backgroundColor: lines[mode] }}
          />
          {REGION_MODE_LABELS[mode]}
        </li>
      ))}
      {[
        { label: "Left", color: left },
        { label: "Right", color: right },
      ].map(({ label, color }) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 rounded-full"
            style={{ backgroundColor: color }}
          />
          {label}
        </li>
      ))}
      <li className="inline-flex items-center gap-1.5 opacity-75">
        <span
          aria-hidden="true"
          className="w-4 border-t-2 border-dashed border-current"
        />
        Unsure
      </li>
    </ul>
  );
}

export function CameraPanel({
  videoRef,
  frameRef,
  status,
  error,
  modes,
  view,
  silhouetteMissing,
  onCycleView,
  onStart,
  onStop,
}: CameraPanelProps) {
  const running = status === "on" || status === "starting";
  const videoHidden = view !== "video";
  const background: SkeletonBackground = videoHidden ? "plain" : "video";

  return (
    <Panel
      title="Your camera"
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onCycleView}
            aria-label={`Preview: ${PREVIEW_VIEW_LABELS[view]}. Change view`}
          >
            {PREVIEW_VIEW_LABELS[view]} <Kbd>H</Kbd>
          </Button>
          {running && (
            <Button size="sm" variant="outline" onClick={onStop}>
              Stop camera
            </Button>
          )}
        </div>
      }
    >
      <video ref={videoRef} muted playsInline className={MIRRORED} />
      {videoHidden && (
        <div aria-hidden="true" className="absolute inset-0 bg-white" />
      )}
      <SkeletonOverlay
        frameRef={frameRef}
        videoRef={videoRef}
        modes={modes}
        background={background}
        silhouette={view === "silhouette"}
        className={MIRRORED}
      />
      {videoHidden && (
        <p className="absolute top-2 left-2 rounded-md bg-slate-900/80 px-2 py-0.5 text-xs text-white">
          Video hidden · tracking still on
          {view === "silhouette" && silhouetteMissing && (
            <span role="status" className="block">
              Body shape unavailable: showing skeleton only
            </span>
          )}
        </p>
      )}

      {running && status === "on" && <Legend background={background} />}

      {!running && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
          <Button onClick={onStart}>Start camera</Button>
          <p
            className={
              videoHidden
                ? "max-w-xs text-sm text-slate-600"
                : "max-w-xs text-sm text-muted-foreground"
            }
          >
            Video stays on this device. Nothing is recorded or uploaded.
          </p>
          {status === "error" && error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
        </div>
      )}

      {status === "starting" && (
        <p className="absolute inset-x-0 bottom-2 text-center text-sm text-muted-foreground">
          Starting camera and loading the pose model…
        </p>
      )}
    </Panel>
  );
}
