import type { PinchStatus } from "@/pose-core/pinch";
import type { PinchReading, PinchReadings } from "@/hooks/use-pinches";

const STATUS_LABEL: Record<PinchStatus, string> = {
  following: "Following",
  preset: "Preset",
  holding: "Holding",
  frozen: "Frozen",
  off: "Off",
};

function Meter({ label, reading }: { label: string; reading: PinchReading }) {
  const active = reading.status === "following" || reading.status === "preset";
  return (
    <li className="flex flex-col gap-1">
      <span className="flex justify-between gap-2">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {STATUS_LABEL[reading.status]}
        </span>
      </span>
      <span
        role="meter"
        aria-label={`${label} openness`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={reading.percent}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <span
          className={`block h-full ${active ? "bg-teal-400" : "bg-slate-500"}`}
          style={{ width: `${reading.percent}%` }}
        />
      </span>
      <span className="flex justify-between text-muted-foreground">
        <span>Closed</span>
        <span className="tabular-nums">{reading.percent}%</span>
        <span>Open</span>
      </span>
    </li>
  );
}

export function PinchMeters({ left, right }: PinchReadings) {
  return (
    <ul
      aria-label="Pinch output"
      className="pointer-events-none absolute bottom-3 left-3 flex w-44 flex-col gap-2 rounded-lg border border-border bg-background/80 p-2 text-xs"
    >
      <Meter label="Left pinch" reading={left} />
      <Meter label="Right pinch" reading={right} />
    </ul>
  );
}
