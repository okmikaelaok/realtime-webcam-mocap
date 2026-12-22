import { GizmoHelper, GizmoViewport, OrbitControls } from "@react-three/drei";
import { useEffect, type ComponentRef, type RefObject } from "react";

export type ViewControlsHandle = ComponentRef<typeof OrbitControls>;

interface ViewControlsProps {
  controlsRef: RefObject<ViewControlsHandle | null>;
}

const AXIS_COLORS: [string, string, string] = ["#e5484d", "#46a758", "#3e8fea"];

export function ViewControls({ controlsRef }: ViewControlsProps) {
  useEffect(() => {
    controlsRef.current?.saveState();
  }, [controlsRef]);

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, 0.9, 0]}
        enablePan={false}
        minDistance={1.5}
        maxDistance={6}
      />
      <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
        <GizmoViewport axisColors={AXIS_COLORS} labelColor="#ffffff" />
      </GizmoHelper>
    </>
  );
}
