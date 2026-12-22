import {
  FINGER_IDS,
  FINGER_PARTS,
  type HandPose,
  type TrackedHandPose,
} from "./fingers";
import { PoseFilter } from "./one-euro-filter";
import { normalize } from "./vec3";

const KEYS = FINGER_IDS.flatMap((id) =>
  FINGER_PARTS.map((part) => ({ id, part })),
);

export class HandPoseFilter {
  private readonly filter = new PoseFilter(KEYS.length);

  smooth(
    hand: TrackedHandPose | null,
    timeSeconds: number,
  ): TrackedHandPose | null {
    if (!hand) {
      this.reset();
      return null;
    }
    const smoothed = this.filter.filter(
      KEYS.map(({ id, part }) => ({ ...hand.pose[id][part], visibility: 1 })),
      timeSeconds,
    );
    const pose = Object.fromEntries(
      FINGER_IDS.map((id) => [id, { ...hand.pose[id] }]),
    ) as HandPose;
    KEYS.forEach(({ id, part }, index) => {
      pose[id][part] = normalize(smoothed[index]) ?? hand.pose[id][part];
    });
    return { pose, confidence: hand.confidence };
  }

  reset(): void {
    this.filter.reset();
  }
}
