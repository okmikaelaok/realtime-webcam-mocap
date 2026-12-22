import { Grid } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, type RefObject } from "react";
import type { ClipSpeed } from "@/pose-core/clip-speed";
import type { RegionId, RegionModes } from "@/pose-core/regions";
import type { TrackingFrame } from "@/tracking/use-pose-tracking";
import type { ClipId } from "./clips";
import { RiggedAvatar } from "./rigged-avatar";
import { ViewControls, type ViewControlsHandle } from "./view-controls";

interface AvatarViewProps {
  frameRef: RefObject<TrackingFrame | null>;
  modes: RegionModes;
  frozen: boolean;
  clipId: ClipId;
  clipSpeed: ClipSpeed;
  onPausedChange: (regions: RegionId[]) => void;
  controlsRef: RefObject<ViewControlsHandle | null>;
}

export function AvatarView({ controlsRef, ...props }: AvatarViewProps) {
  return (
    <Canvas camera={{ position: [0, 1.1, 3.4], fov: 35 }} dpr={[1, 2]}>
      <color attach="background" args={["#14161a"]} />
      <hemisphereLight args={["#ffffff", "#30343c", 1.4]} />
      <directionalLight position={[2, 4, 3]} intensity={1.6} />
      <Suspense fallback={null}>
        <RiggedAvatar {...props} />
      </Suspense>
      <Grid
        args={[6, 6]}
        cellColor="#2a2e36"
        sectionColor="#3a404c"
        fadeDistance={10}
        infiniteGrid
      />
      <ViewControls controlsRef={controlsRef} />
    </Canvas>
  );
}
