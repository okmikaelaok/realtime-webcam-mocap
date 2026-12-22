import { AboutButton } from "@/components/about-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import type {
  CameraStatus,
  HandsTracked,
  TrackingStats,
} from "@/tracking/use-pose-tracking";
import { cn } from "cn";

interface StatusBarProps {
  cameraStatus: CameraStatus;
  stats: TrackingStats;
  frozen: boolean;
  onStop: () => void;
}

const CAMERA_LABEL: Record<CameraStatus, string> = {
  off: "Off",
  starting: "Starting",
  on: "On",
  error: "Error",
};

const HANDS_LABEL: Record<Exclude<HandsTracked, "off">, string> = {
  both: "Both",
  left: "Left only",
  right: "Right only",
  none: "Not found",
  unavailable: "Unavailable",
};

const QUALITY = {
  good: { label: "Good", dot: "bg-emerald-400" },
  weak: { label: "Weak", dot: "bg-amber-400" },
  none: { label: "No body found", dot: "bg-rose-400" },
} as const;

function Item({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-lg font-semibold tabular-nums">{children}</span>
    </div>
  );
}

export function StatusBar({
  cameraStatus,
  stats,
  frozen,
  onStop,
}: StatusBarProps) {
  const tracking = cameraStatus === "on" ? QUALITY[stats.quality] : null;

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border px-4 py-3">
      <div className="flex items-center gap-1">
        <h1 className="text-lg font-bold">Realtime Webcam Mocap</h1>
        <AboutButton />
      </div>
      <Badge variant="secondary" className="text-sm">
        Avatar test mode
      </Badge>

      <Item label="Camera">{CAMERA_LABEL[cameraStatus]}</Item>
      <Item label="Tracking">
        {tracking ? (
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn("size-3 rounded-full", tracking.dot)}
            />
            {tracking.label}
          </span>
        ) : (
          "Not running"
        )}
      </Item>
      {cameraStatus === "on" && stats.hands !== "off" && (
        <Item label="Hand turning">{HANDS_LABEL[stats.hands]}</Item>
      )}
      {cameraStatus === "on" && (
        <>
          <Item label="Pose rate">{stats.fps.toFixed(0)} fps</Item>
          <Item label="Model time">
            {stats.modelMs.toFixed(0)} ms
            {stats.delegate === "CPU" ? " (CPU)" : ""}
          </Item>
        </>
      )}

      <div className="ml-auto flex items-center gap-3">
        {frozen && (
          <Badge
            className="bg-sky-500 px-3 py-1 text-sm text-white"
            role="status"
          >
            Output frozen
          </Badge>
        )}
        <Button
          variant="destructive"
          size="lg"
          onClick={onStop}
          className="text-base"
        >
          Stop <Kbd className="ml-1">Esc</Kbd>
        </Button>
      </div>
    </header>
  );
}
