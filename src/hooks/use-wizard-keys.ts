import { useEffect, useLayoutEffect, useRef } from "react";
import { CLIPS, type ClipId } from "@/avatar/clips";
import { REGION_IDS, type RegionId } from "@/pose-core/regions";

interface WizardKeyActions {
  setFrozen: (frozen: boolean) => void;
  stop: () => void;
  toggleRegion: (region: RegionId) => void;
  selectClip: (clip: ClipId) => void;
  swapViews: () => void;
  toggleVideo: () => void;
  resetView: () => void;
  stepSpeed: (step: -1 | 1) => void;
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

const nothingFocused = () =>
  document.activeElement === null || document.activeElement === document.body;

export const useWizardKeys = (actions: WizardKeyActions) => {
  const actionsRef = useRef(actions);
  useLayoutEffect(() => {
    actionsRef.current = actions;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const act = actionsRef.current;

      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) act.setFrozen(true);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        act.stop();
        return;
      }
      if (
        isTyping(event.target) ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;

      if (/^Digit[1-7]$/.test(event.code)) {
        event.preventDefault();
        if (!event.repeat)
          act.toggleRegion(REGION_IDS[Number(event.code.slice(5)) - 1]);
        return;
      }
      if (event.code === "KeyH") {
        event.preventDefault();
        if (!event.repeat) act.toggleVideo();
        return;
      }
      if (event.code === "KeyR") {
        event.preventDefault();
        if (!event.repeat) act.resetView();
        return;
      }
      if (event.key === "-" || event.key === "+") {
        event.preventDefault();
        act.stepSpeed(event.key === "+" ? 1 : -1);
        return;
      }
      const clip = CLIPS.find((entry) => entry.key === event.key);
      if (clip) {
        event.preventDefault();
        act.selectClip(clip.id);
        return;
      }
      if (event.key === "Tab" && !event.shiftKey && nothingFocused()) {
        event.preventDefault();
        act.swapViews();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        event.preventDefault();
        actionsRef.current.setFrozen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("keyup", onKeyUp, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("keyup", onKeyUp, { capture: true });
    };
  }, []);
};
