import { Kbd } from "@/components/ui/kbd";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CLIPS, type ClipId } from "@/avatar/clips";
import { CLIP_SPEEDS, type ClipSpeed } from "@/pose-core/clip-speed";
import {
  PINCH_PRESET_LABELS,
  PINCH_PRESETS,
  type PinchPreset,
} from "@/pose-core/pinch";
import { Panel } from "./panel";

interface ClipsPanelProps {
  clipId: ClipId;
  onChange: (clip: ClipId) => void;
  speed: ClipSpeed;
  onSpeedChange: (speed: ClipSpeed) => void;
  pinchPreset: PinchPreset;
  onPinchPresetChange: (preset: PinchPreset) => void;
}

export function ClipsPanel({
  clipId,
  onChange,
  speed,
  onSpeedChange,
  pinchPreset,
  onPinchPresetChange,
}: ClipsPanelProps) {
  return (
    <Panel title="Preset movements">
      <div className="flex flex-col gap-2 p-2">
        <ToggleGroup
          type="single"
          variant="outline"
          orientation="vertical"
          spacing={1}
          value={clipId}
          onValueChange={(value) => onChange((value || clipId) as ClipId)}
          aria-label="Movement for body regions set to Preset"
          className="w-full"
        >
          {CLIPS.map((clip) => (
            <ToggleGroupItem
              key={clip.id}
              value={clip.id}
              className="justify-between data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
            >
              {clip.label}
              <Kbd>{clip.key}</Kbd>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            Speed <Kbd>-</Kbd>
            <Kbd>+</Kbd>
          </span>
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            spacing={0}
            value={String(speed)}
            onValueChange={(value) => {
              if (value) onSpeedChange(Number(value) as ClipSpeed);
            }}
            aria-label="Preset movement speed"
          >
            {CLIP_SPEEDS.map((option) => (
              <ToggleGroupItem
                key={option}
                value={String(option)}
                className="px-2 tabular-nums data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                {option}×
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Pinch</span>
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            spacing={0}
            value={pinchPreset}
            onValueChange={(value) => {
              if (value) onPinchPresetChange(value as PinchPreset);
            }}
            aria-label="Pinch for hands set to Preset"
          >
            {PINCH_PRESETS.map((option) => (
              <ToggleGroupItem
                key={option}
                value={option}
                className="px-2 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                {PINCH_PRESET_LABELS[option]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <p className="text-xs text-muted-foreground">
          Plays on body regions set to Preset. 6-7 sets them for you: head and
          legs Off, the rest Preset.
        </p>
      </div>
    </Panel>
  );
}
