import { Quaternion, type AnimationClip } from "three";
import { BONE_NAMES, type BoneName } from "@/pose-core/bones";
import { rigNodeName } from "./rig-driver";

export class ClipPlayer {
  readonly pose = new Map<BoneName, Quaternion>();
  private readonly samplers: {
    bone: BoneName;
    sample: (time: number) => ArrayLike<number>;
  }[] = [];
  private readonly duration: number;
  private time = 0;

  constructor(clip: AnimationClip, bones: readonly BoneName[] = BONE_NAMES) {
    this.duration = clip.duration;
    for (const bone of bones) {
      const trackName = `${rigNodeName(bone)}.quaternion`;
      const track = clip.tracks.find((entry) => entry.name === trackName);
      if (!track) continue;
      const interpolant = track.InterpolantFactoryMethodLinear(
        new Float32Array(4),
      );
      this.samplers.push({
        bone,
        sample: (time) => interpolant.evaluate(time),
      });
      this.pose.set(bone, new Quaternion());
    }
    this.advance(0);
  }

  advance(seconds: number): void {
    if (this.duration > 0) this.time = (this.time + seconds) % this.duration;
    for (const { bone, sample } of this.samplers) {
      this.pose.get(bone)!.fromArray(sample(this.time)).normalize();
    }
  }
}
