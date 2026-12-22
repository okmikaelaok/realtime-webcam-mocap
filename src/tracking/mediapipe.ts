import { FilesetResolver } from "@mediapipe/tasks-vision";

const BASE = import.meta.env.BASE_URL;

export const modelPath = (file: string) => `${BASE}models/${file}`;

export type Delegate = "GPU" | "CPU";

export type VisionFileset = Awaited<
  ReturnType<typeof FilesetResolver.forVisionTasks>
>;

export const createWithFallback = async <T>(
  create: (fileset: VisionFileset, delegate: Delegate) => Promise<T>,
): Promise<T> => {
  const fileset = await FilesetResolver.forVisionTasks(`${BASE}mediapipe/wasm`);
  try {
    return await create(fileset, "GPU");
  } catch {
    return create(fileset, "CPU");
  }
};
