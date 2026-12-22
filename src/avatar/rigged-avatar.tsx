import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { SkinnedMesh, type Object3D } from "three";
import type { ClipSpeed } from "@/pose-core/clip-speed";
import { freshTargets } from "@/pose-core/safety";
import {
  REGION_BONES,
  REGION_IDS,
  type RegionId,
  type RegionModes,
} from "@/pose-core/regions";
import type { TrackingFrame } from "@/tracking/use-pose-tracking";
import { createAvatarRig } from "./avatar-rig";
import { ClipPlayer } from "./clip-player";
import { AVATAR_MODEL_URL, CLIPS, type ClipId } from "./clips";

const MAX_FRAME_SECONDS = 0.1;
const CLIP_URLS = CLIPS.map((clip) => clip.url);
const rigs = new WeakMap<Object3D, ReturnType<typeof createAvatarRig>>();

const rigOf = (scene: Object3D) => {
  const rig = rigs.get(scene) ?? createAvatarRig(scene);
  rigs.set(scene, rig);
  return rig;
};

interface RiggedAvatarProps {
  frameRef: RefObject<TrackingFrame | null>;
  modes: RegionModes;
  frozen: boolean;
  clipId: ClipId;
  clipSpeed: ClipSpeed;
  onPausedChange: (regions: RegionId[]) => void;
}

export function RiggedAvatar({
  frameRef,
  modes,
  frozen,
  clipId,
  clipSpeed,
  onPausedChange,
}: RiggedAvatarProps) {
  const reportedRef = useRef("");
  const { scene } = useGLTF(AVATAR_MODEL_URL, false, false);
  const clipFiles = useGLTF(CLIP_URLS, false, false);
  const { avatar, driver, fingers } = useMemo(() => rigOf(scene), [scene]);

  useEffect(() => {
    avatar.traverse((object) => {
      if (object instanceof SkinnedMesh) object.frustumCulled = false;
    });
  }, [avatar]);

  const clipBoneKey = REGION_IDS.filter((region) => modes[region] === "clip")
    .flatMap((region) => REGION_BONES[region])
    .join(",");

  const player = useMemo(() => {
    const index = CLIPS.findIndex((clip) => clip.id === clipId);
    const source = clipFiles[index]?.animations[0];
    if (!source || !clipBoneKey) return null;
    const bones = REGION_IDS.flatMap((region) => REGION_BONES[region]).filter(
      (bone) => clipBoneKey.split(",").includes(bone),
    );
    return new ClipPlayer(source, bones);
  }, [clipId, clipBoneKey, clipFiles]);

  useFrame((_, delta) => {
    const dtSeconds = Math.min(delta, MAX_FRAME_SECONDS);
    if (!frozen) player?.advance(dtSeconds * clipSpeed);
    const nowMs = performance.now();
    const frame = frameRef.current;
    driver.update({
      targets: freshTargets(frame, nowMs),
      modes,
      dtSeconds,
      nowMs,
      frozen,
      clipPose: player?.pose,
    });
    fingers.update({
      poses:
        frame &&
        freshTargets({ targets: frame.fingers, timeMs: frame.timeMs }, nowMs),
      modes,
      dtSeconds,
      nowMs,
      frozen,
      blocked: {
        left: !driver.isSeen("Palm.L"),
        right: !driver.isSeen("Palm.R"),
      },
    });
    const paused = driver.pausedRegions(modes);
    const report = paused.join();
    if (report !== reportedRef.current) {
      reportedRef.current = report;
      onPausedChange(paused);
    }
  });

  return <primitive object={avatar} />;
}

useGLTF.preload(AVATAR_MODEL_URL, false, false);
useGLTF.preload(CLIP_URLS, false, false);
