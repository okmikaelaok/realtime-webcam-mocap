import { useEffect, useRef, type RefObject } from "react";
import type { RegionModes } from "@/pose-core/regions";
import { HAND_CONNECTIONS } from "@/tracking/hand-tracker";
import { POSE_CONNECTIONS } from "@/tracking/pose-tracker";
import type { SilhouetteMask } from "@/tracking/silhouette-mask";
import type { TrackingFrame } from "@/tracking/use-pose-tracking";
import {
  buildHandShape,
  clearAroundFingers,
  findClearing,
  paintHandShape,
} from "./hand-silhouette";
import { SKELETON_PALETTES, type SkeletonBackground } from "./skeleton-colors";
import { buildFigure, type Figure } from "./skeleton-figure";

interface SkeletonOverlayProps {
  frameRef: RefObject<TrackingFrame | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  modes: RegionModes;
  background: SkeletonBackground;
  silhouette: boolean;
  className?: string;
}

const LOW_VISIBILITY_ALPHA = 0.6;
const SILHOUETTE_COLOR = "rgb(191 219 254)";

const paintSilhouette = (
  maskCanvas: HTMLCanvasElement,
  mask: SilhouetteMask,
) => {
  if (maskCanvas.width !== mask.width) maskCanvas.width = mask.width;
  if (maskCanvas.height !== mask.height) maskCanvas.height = mask.height;
  const maskContext = maskCanvas.getContext("2d");
  if (!maskContext) return;
  const image = maskContext.createImageData(mask.width, mask.height);
  for (let index = 0; index < mask.alpha.length; index++) {
    image.data[index * 4 + 3] = mask.alpha[index];
  }
  maskContext.putImageData(image, 0, 0);
  maskContext.globalCompositeOperation = "source-in";
  maskContext.fillStyle = SILHOUETTE_COLOR;
  maskContext.fillRect(0, 0, mask.width, mask.height);
};

const paintFigure = (
  context: CanvasRenderingContext2D,
  { lines, dots }: Figure,
  shadow: string | null,
) => {
  const { width, height } = context.canvas;
  context.lineCap = "round";
  context.lineJoin = "round";

  const strokeLines = (color: string | null, extra: number) => {
    for (const line of lines) {
      context.setLineDash(line.clear ? [] : [line.width, line.width * 2.2]);
      context.globalAlpha = line.clear ? 1 : LOW_VISIBILITY_ALPHA;
      context.strokeStyle = color ?? line.color;
      context.lineWidth = line.width + extra;
      context.beginPath();
      context.moveTo(line.from.x * width, line.from.y * height);
      context.lineTo(line.to.x * width, line.to.y * height);
      context.stroke();
    }
    context.setLineDash([]);
  };

  const circle = (x: number, y: number, radius: number, color: string) => {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x * width, y * height, radius, 0, Math.PI * 2);
    context.fill();
  };

  const edge = width / 480;
  if (shadow) strokeLines(shadow, edge * 2);
  strokeLines(null, 0);
  for (const { at, fill, ring, clear, radius } of dots) {
    context.globalAlpha = clear ? 1 : LOW_VISIBILITY_ALPHA;
    if (shadow) circle(at.x, at.y, radius * 1.35 + edge, shadow);
    circle(at.x, at.y, radius * 1.35, ring);
    circle(at.x, at.y, radius * 0.9, fill);
  }
  context.globalAlpha = 1;
};

export function SkeletonOverlay({
  frameRef,
  videoRef,
  modes,
  background,
  silhouette,
  className,
}: SkeletonOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const styleRef = useRef({ modes, background, silhouette });

  useEffect(() => {
    styleRef.current = { modes, background, silhouette };
  }, [modes, background, silhouette]);

  useEffect(() => {
    let handle = 0;
    const maskCanvas = document.createElement("canvas");
    let paintedMask: SilhouetteMask | null = null;
    const draw = () => {
      handle = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !video || !context) return;

      const width = video.videoWidth || 1280;
      const height = video.videoHeight || 720;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      context.clearRect(0, 0, width, height);

      const mask = frameRef.current?.silhouette;
      if (styleRef.current.silhouette && mask) {
        if (mask !== paintedMask) {
          paintSilhouette(maskCanvas, mask);
          paintedMask = mask;
        }
        context.drawImage(maskCanvas, 0, 0, width, height);
        const { handOutlines, imageLandmarks } = frameRef.current!;
        for (const side of ["left", "right"] as const) {
          const clearing =
            imageLandmarks &&
            findClearing(
              handOutlines[side],
              imageLandmarks,
              side,
              width,
              height,
            );
          if (clearing) clearAroundFingers(context, clearing);
        }
        for (const hand of [handOutlines.left, handOutlines.right]) {
          const shape = buildHandShape(hand, width, height);
          if (shape) paintHandShape(context, shape, SILHOUETTE_COLOR);
        }
      }

      const landmarks = frameRef.current?.imageLandmarks;
      if (!landmarks) return;

      const { modes: currentModes, background: currentBackground } =
        styleRef.current;
      const palette = SKELETON_PALETTES[currentBackground];
      const figure = buildFigure({
        body: landmarks,
        hands: frameRef.current!.handOutlines,
        modes: currentModes,
        palette,
        bodyConnections: POSE_CONNECTIONS,
        handConnections: HAND_CONNECTIONS,
        width,
        height,
      });
      paintFigure(context, figure, palette.shadow);
    };
    draw();
    return () => cancelAnimationFrame(handle);
  }, [frameRef, videoRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
