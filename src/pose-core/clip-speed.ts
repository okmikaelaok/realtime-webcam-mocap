export const CLIP_SPEEDS = [0.25, 0.5, 0.75, 1] as const;

export type ClipSpeed = (typeof CLIP_SPEEDS)[number];

export const DEFAULT_CLIP_SPEED: ClipSpeed = 0.5;

export const stepClipSpeed = (current: ClipSpeed, step: -1 | 1): ClipSpeed => {
  const index = CLIP_SPEEDS.indexOf(current) + step;
  return CLIP_SPEEDS[Math.min(Math.max(index, 0), CLIP_SPEEDS.length - 1)];
};
