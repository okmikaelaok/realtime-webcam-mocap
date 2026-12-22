import { useCallback, useEffect, useRef, useState } from "react";
import { AvatarView } from "@/avatar/avatar-view";
import { CLIP_REGION_MODES, DEFAULT_CLIP, type ClipId } from "@/avatar/clips";
import type { ViewControlsHandle } from "@/avatar/view-controls";
import { CameraPanel } from "@/components/camera-panel";
import { ClipsPanel } from "@/components/clips-panel";
import { PinchMeters } from "@/components/pinch-meters";
import { KeyHintsBar } from "@/components/key-hints-bar";
import { Panel } from "@/components/panel";
import { nextPreviewView, type PreviewView } from "@/components/preview-view";
import { RegionsPanel } from "@/components/regions-panel";
import { RobotCameraPanel } from "@/components/robot-camera-panel";
import { StatusBar } from "@/components/status-bar";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { usePinches } from "@/hooks/use-pinches";
import { useWizardKeys } from "@/hooks/use-wizard-keys";
import { DEFAULT_CLIP_SPEED, stepClipSpeed } from "@/pose-core/clip-speed";
import type { PinchPreset } from "@/pose-core/pinch";
import {
  createRegionModes,
  type RegionId,
  type RegionMode,
} from "@/pose-core/regions";
import { usePoseTracking } from "@/tracking/use-pose-tracking";

const HAND_ROLL_REGIONS: RegionId[] = [
  "leftArm",
  "rightArm",
  "leftHand",
  "rightHand",
];

export default function App() {
  const tracking = usePoseTracking();
  const [modes, setModes] = useState(createRegionModes);
  const [clipId, setClipId] = useState<ClipId>(DEFAULT_CLIP);
  const [clipSpeed, setClipSpeed] = useState(DEFAULT_CLIP_SPEED);
  const [pinchPreset, setPinchPreset] = useState<PinchPreset>("keep");
  const [frozen, setFrozen] = useState(false);
  const [paused, setPaused] = useState<RegionId[]>([]);
  const pinches = usePinches(tracking.frameRef, {
    modes,
    preset: pinchPreset,
    frozen,
  });
  const [swapped, setSwapped] = useState(false);
  const [view, setView] = useState<PreviewView>("video");
  const controlsRef = useRef<ViewControlsHandle>(null);
  const resetView = useCallback(() => controlsRef.current?.reset(), []);
  const cycleView = useCallback(() => setView(nextPreviewView), []);
  const { setSilhouetteEnabled, setHandsEnabled } = tracking;
  const handsNeeded = HAND_ROLL_REGIONS.some(
    (region) => modes[region] === "live",
  );

  useEffect(() => {
    setSilhouetteEnabled(view === "silhouette");
  }, [view, setSilhouetteEnabled]);

  useEffect(() => {
    setHandsEnabled(handsNeeded);
  }, [handsNeeded, setHandsEnabled]);

  const setRegion = useCallback((region: RegionId, mode: RegionMode) => {
    setModes((current) => ({ ...current, [region]: mode }));
  }, []);

  const selectClip = useCallback((clip: ClipId) => {
    setClipId(clip);
    const regionModes = CLIP_REGION_MODES[clip];
    if (regionModes) setModes(regionModes);
  }, []);

  const stop = useCallback(() => {
    setModes(createRegionModes());
    setPinchPreset("keep");
  }, []);

  useWizardKeys({
    setFrozen,
    stop,
    toggleRegion: (region) =>
      setModes((current) => ({
        ...current,
        [region]: current[region] === "off" ? "live" : "off",
      })),
    selectClip,
    swapViews: () => setSwapped((current) => !current),
    toggleVideo: cycleView,
    resetView,
    stepSpeed: (step) =>
      setClipSpeed((current) => stepClipSpeed(current, step)),
  });

  const avatar = (
    <Panel
      title="Avatar preview"
      className="h-full"
      actions={
        <Button size="sm" variant="outline" onClick={resetView}>
          Reset view <Kbd>R</Kbd>
        </Button>
      }
    >
      <AvatarView
        frameRef={tracking.frameRef}
        modes={modes}
        frozen={frozen}
        clipId={clipId}
        clipSpeed={clipSpeed}
        onPausedChange={setPaused}
        controlsRef={controlsRef}
      />
      <PinchMeters {...pinches} />
    </Panel>
  );
  const robotCamera = <RobotCameraPanel className="h-full" />;

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <StatusBar
        cameraStatus={tracking.status}
        stats={tracking.stats}
        frozen={frozen}
        onStop={stop}
      />

      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(18rem,0.9fr)] gap-3 p-3">
        <div className="grid min-h-0 grid-rows-2 gap-3">
          <CameraPanel
            videoRef={tracking.videoRef}
            frameRef={tracking.frameRef}
            status={tracking.status}
            error={tracking.error}
            modes={modes}
            view={view}
            silhouetteMissing={tracking.stats.silhouetteMissing}
            onCycleView={cycleView}
            onStart={tracking.start}
            onStop={tracking.stop}
          />
          {swapped ? avatar : robotCamera}
        </div>

        <div className="min-h-0">{swapped ? robotCamera : avatar}</div>

        <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto] gap-3">
          <RegionsPanel
            modes={modes}
            paused={paused}
            cameraOn={tracking.status === "on"}
            onChange={setRegion}
          />
          <ClipsPanel
            clipId={clipId}
            onChange={selectClip}
            speed={clipSpeed}
            onSpeedChange={setClipSpeed}
            pinchPreset={pinchPreset}
            onPinchPresetChange={setPinchPreset}
          />
        </div>
      </main>

      <KeyHintsBar />
    </div>
  );
}
