import { Kbd } from "@/components/ui/kbd";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  REGION_IDS,
  REGION_LABELS,
  REGION_MODE_LABELS,
  REGION_MODES,
  type RegionId,
  type RegionMode,
  type RegionModes,
} from "@/pose-core/regions";
import { Panel } from "./panel";

interface RegionsPanelProps {
  modes: RegionModes;
  paused: readonly RegionId[];
  cameraOn: boolean;
  onChange: (region: RegionId, mode: RegionMode) => void;
}

export function RegionsPanel({
  modes,
  paused,
  cameraOn,
  onChange,
}: RegionsPanelProps) {
  return (
    <Panel title="Body regions">
      <ul className="flex flex-col gap-1 overflow-y-auto p-2">
        {REGION_IDS.map((region, index) => (
          <li
            key={region}
            className="flex items-center justify-between gap-2 min-h-11 rounded-lg px-1 py-1"
          >
            <span className="flex items-center gap-2">
              <Kbd>{index + 1}</Kbd>
              <span className="flex flex-col">
                <span className="font-medium">{REGION_LABELS[region]}</span>
                {modes[region] === "live" && paused.includes(region) && (
                  <span className="text-xs text-amber-300">
                    {cameraOn
                      ? "Paused: not fully in view"
                      : "Paused: camera is off"}
                  </span>
                )}
              </span>
            </span>
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              spacing={0}
              value={modes[region]}
              onValueChange={(value) => {
                if (value) onChange(region, value as RegionMode);
              }}
              aria-label={`${REGION_LABELS[region]} mode`}
            >
              {REGION_MODES.map((mode) => (
                <ToggleGroupItem
                  key={mode}
                  value={mode}
                  className="px-2 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  {REGION_MODE_LABELS[mode]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
