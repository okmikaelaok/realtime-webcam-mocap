export const PREVIEW_VIEWS = ["video", "silhouette", "skeleton"] as const;

export type PreviewView = (typeof PREVIEW_VIEWS)[number];

export const PREVIEW_VIEW_LABELS: Record<PreviewView, string> = {
  video: "Video",
  silhouette: "Silhouette",
  skeleton: "Skeleton only",
};

export const nextPreviewView = (view: PreviewView): PreviewView =>
  PREVIEW_VIEWS[(PREVIEW_VIEWS.indexOf(view) + 1) % PREVIEW_VIEWS.length];
