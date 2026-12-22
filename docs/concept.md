# Realtime Webcam Mocap: concept

Status: concept for the first build (2026-12-22). Choices can still change as we build.

Realtime Webcam Mocap shows a person's movements on a 3D avatar in real time, using only a consumer-grade webcam. It is its own project, for trying out and judging webcam motion capture. It is also developed with [reachy1-unityproject](https://github.com/SamiKamara/reachy1-unityproject) in mind, so what works here can extend that project later: a researcher (the "Wizard") controlling a robot with their own body in Wizard of Oz studies and live demos.

See also: [UI design](ui-design.md).

## Constraints

- Runs in the browser; lightweight, modern and up to date.
- Not Unity. A Unity variant will be built separately inside the Reachy simulator ([reachy1-unityproject](https://github.com/SamiKamara/reachy1-unityproject)).
- **Precision and safety first:** this is research with real people, and in Robot Oz mode a real robot moves near them. See [Safety defaults](#safety-defaults).

## Modes

| Mode | Output | Purpose |
| --- | --- | --- |
| **Avatar test mode** | A rigged 3D avatar on screen | Test tracking and rehearse without hardware |
| **Robot Oz mode** | A connected robot, e.g. Reachy 1 (simulator or real) | Run a study or a live demo |

## Stack

All free and open source (MIT or Apache 2.0), compatible with the project's GPLv3 license.

### App

| Tool | What it does |
| --- | --- |
| **Vite** | Dev server and build tool: starts instantly, reloads on save, builds small files |
| **React** | UI components (panels, buttons, region toggles) |
| **TypeScript 7** | Types catch mistakes like a misspelled bone name while typing. Version 7 is the new, much faster compiler |
| **Tailwind CSS** | Styling with utility classes, driven by design tokens |
| **shadcn/ui** | Accessible components copied into the code, so they can be owned and restyled |

### Tracking

| Tool | What it does |
| --- | --- |
| **MediaPipe Pose Landmarker** (`@mediapipe/tasks-vision`) | Reads the webcam; outputs 33 body points in 2D and 3D world space with a visibility score each. Runs in the browser on the GPU, no server |
| **MediaPipe Hand Landmarker** (same package) | Hand turning (roll) now; open hand vs fist for Reachy's gripper later. Loaded with the camera so it can't stall a session; it only runs while an arm or hand region is Live |

### 3D

| Tool | What it does |
| --- | --- |
| **Three.js** | The 3D engine: renders the avatar, its bones and its clips |
| **React Three Fiber** (`@react-three/fiber`) | The 3D scene as React components |
| **drei** (`@react-three/drei`) | Helpers: `useGLTF` loads the `.glb`, `useAnimations` plays its clips |

### Quality

| Tool | What it does |
| --- | --- |
| **Prettier** | Formats code (pinned version; `format` and `format:check` scripts) |
| **Oxlint** | Catches bugs and bad patterns, e.g. a React hook used wrongly. The current Vite template uses Oxlint instead of ESLint; it is much faster |
| **Vitest** | Tests. The pose core's math (points → bone rotations, joint limits) is tested with recorded poses, for precision and safety |

### Later

| Tool | When |
| --- | --- |
| Rapier (`@react-three/rapier`) | Only if a physics ragdoll is added |
| A bridge program (language to be decided) | Robot Oz mode: browser messages → Reachy's gRPC calls |
| Storybook | Building and checking UI components on their own, in different states |

### What's unusual about it

| Tool | How common |
| --- | --- |
| Vite, React, TypeScript, Tailwind, shadcn/ui | Very common: the default for a new React app |
| Prettier, Oxlint, Vitest | Standard in TypeScript projects (Oxlint is newer than ESLint) |
| Three.js | Common for 3D on the web, rare in everyday apps |
| React Three Fiber + drei | Niche: known among React developers doing 3D |
| MediaPipe (`tasks-vision`) | Specialized: a machine-learning model running in the browser on the GPU, fed video frames in a loop |

The truly original part is the combination (live webcam machine learning, 3D animation and robot control in one browser app, in real time) and the in-house pose solver that turns 33 points into 22 bone rotations. Few tutorials join these pieces, so that's where most of the original work is.

### Pose trackers considered

| Option | Output | Notes |
| --- | --- | --- |
| **MediaPipe Pose Landmarker** (chosen) | 33 points, 2D and 3D, visibility per point | Lite, full and heavy models (speed vs accuracy) |
| TensorFlow.js MoveNet | 17 points, 2D only | Very fast, but no depth for rotating 3D bones |
| YOLO pose (ONNX Runtime Web) | 17 points, 2D only | Good with several people; Ultralytics models are AGPL |

## Pipeline

```text
webcam → MediaPipe → smoothing → pose solver → region modes → avatar                    (Avatar test mode)
                                                     └→ robot profile → bridge → robot   (Robot Oz mode)
```

1. **Smoothing:** a One Euro filter smooths more when still and less when moving fast, so it adds little lag. Low-visibility points are held or faded, never followed.
2. **Pose solver:** for each bone, the direction from one point to the next becomes a rotation relative to the parent bone. Forearm twist isn't visible from two points, so it comes from the Hand Landmarker's knuckles. A hand is only used if both models agree on which side it is and where the wrist is. Written in-house (Kalidokit is unmaintained and built for a different avatar format).
3. **Region modes:** decide which bones pass through (see [Body regions](#body-regions-and-robot-profiles)).
4. **Output:** bone rotations to the avatar, or joint commands to the robot through a bridge.

### Portable pose core

Steps 1 to 3 live in their own folder as plain TypeScript, with no React or Three.js inside. They are the core of the project, both modes reuse them, and plain math ports easily to C# for the Unity variant.

### Direct bone control first

The avatar's bones are rotated to match the pose every frame: simple, accurate and easy to compare with the robot. A physics ragdoll (parts linked by joints, pulled toward the pose) moves with more weight but adds jitter and lag; it can be added later on top of the same pose core.

### Record and replay

The pose stream can be saved as JSON: to test without a camera, to rehearse, and to give researchers a log of each session.

## Avatar model

Files in `assets/`:

- `street/Street.glb`: the avatar the app shows. One mesh (5,602 triangles), vertex colors instead of a texture, released under [CC0](../assets/street/CC0.txt). Source: `Street.blend`.
- 48 bones: Root → Pelvis → Spine → Chest; Clavicle, UpperArm, Forearm, Palm per arm; 3 bones per finger and 2 per thumb; Neck → Skull; Thigh, Shin, Foot per leg. No toe or face bones.
- `presets/`: `dancing`, `walking` and `six-seven`, 2 seconds each, rotations only (about 29 KB each). They move 16 bones: arms, hands, legs, torso and head.

### Using another avatar

The model and its presets are set in `src/avatar/clips.ts`. A new avatar needs the same bone names, an A-pose or T-pose, +Y up and facing +Z, and its own preset files. Fingers need 3 bones each and thumbs 2, starting at the knuckle.

## Grounding

### Human body → MediaPipe → avatar bone

| Avatar bone | MediaPipe points |
| --- | --- |
| UpperArm / Forearm | shoulder → elbow → wrist |
| Palm | Hand Landmarker only: wrist → middle knuckle; roll from the pinky knuckle → index knuckle line. The body model's hand points were typically 19 to 39 degrees off on three recordings of one person, against 3 to 4 for the hand model |
| Fingers (3 bones each, thumb 2) | Hand Landmarker: knuckle → finger joints → fingertip, relative to the palm, limited to natural angles (the thumb only by total swing) |
| Forearm roll | half of the hand's roll, so the wrist doesn't pinch (avatar only; Reachy's `forearm_yaw` would need its own mapping) |
| Thigh / Shin / Foot / Toe | hip → knee → ankle → heel / foot index |
| Spine / Chest | middle of the hips → middle of the shoulders |
| Neck / Skull | shoulders → nose, ears |

### Reachy 1 joints

From the simulator's `Packages/ReachySimulator/Prefabs/Reachy.prefab` (checked 2026-12-22):

| Region | Reachy 1 joints | Can a webcam track it? |
| --- | --- | --- |
| Head | `neck_roll`, `neck_pitch`, `neck_yaw` | Yes, from nose, eyes and ears |
| Each arm | `shoulder_pitch`, `shoulder_roll`, `arm_yaw`, `elbow_pitch`, `forearm_yaw`, `wrist_pitch`, `wrist_roll` | Yes; the twisting joints (`arm_yaw`, `forearm_yaw`) are estimated |
| Each hand | `gripper` (open / close) | Needs Hand Landmarker (open hand vs fist) |
| Antennas | `l_antenna`, `r_antenna` | No human equivalent; triggered, not tracked |
| Torso | none (fixed) | Avatar only |
| Legs | none | Avatar only |

Ports from the simulator's README: joint service `50055`, camera service `50057`. Browsers can't call gRPC directly, so Robot Oz mode needs a small bridge program.

## Body regions and robot profiles

Not every robot has legs, so the body is split into regions that can be turned off: head, torso, left arm, right arm, left hand, right hand, legs.

| Mode | What drives the region |
| --- | --- |
| **Live** | The Wizard's tracked pose |
| **Preset** (`clip` in the code) | A ready-made animation (e.g. `Walking` on the legs) |
| **Hold** | Stays in its current pose |
| **Off** | Not sent to the robot; dimmed on the avatar |

- **A filter after the solver:** the solver computes every bone; region modes decide what passes through.
- **Robot profile:** a JSON file with region modes and the mapping from regions to a robot's joints. A new robot needs a new profile, not new code. The Reachy 1 profile has no torso or legs.
- **Seated or standing Wizard:** seated, legs are set to Preset or Off and Root stays fixed; standing, Root follows the hips.
- **Preview:** with a robot profile loaded, Off regions are dimmed on the avatar, so the Wizard sees what the robot won't copy.
- **Clips with live tracking:** e.g. legs play `Walking` while the upper body is live, or `Dancing` is triggered and control returns to live tracking afterwards.
- **Saves work:** the hand model only runs when a hand region is Live.

## Safety defaults

- Regions start **Off**; the Wizard turns them on on purpose.
- Every joint is clamped to its limits; speed and acceleration are capped; sudden jumps are smoothed. Clips obey the same speed cap as tracking.
- Clip playback starts at 0.5× and never exceeds the recorded speed (0.25×, 0.5×, 0.75×, 1×).
- When a body part is not fully in view, it pauses in place, together with everything attached beyond it (a lost elbow also pauses the hand). It never returns to the rest pose by itself.
- When the part is seen again, it waits 0.3 seconds, then eases in to normal speed over 0.7 seconds.
- **Stop** is always visible, with `Esc` as a shortcut from any screen.
- **Clutch:** holding a key freezes the output while the Wizard uses the mouse (see [UI design](ui-design.md)).
- Test every motion change in Avatar test mode and the simulator before the real robot.
- Webcam frames stay on the device. Recordings store pose data, not video, unless a researcher opts in.
- **MediaPipe metrics:** MediaPipe sends usage and performance metrics (not video) to Google at `odml.pa.googleapis.com`, and its notice says app makers must get informed consent for them. The app blocks every request outside its own origin with a Content Security Policy, and serves MediaPipe's Wasm files and model itself. Verify in the browser's Network tab before a study.
- What is sent to the robot is logged with timestamps.

## Things to keep in mind

- **Name clash:** the Reachy app already has an "Oz Mode" (speech only). "Robot Oz mode" could be confused with it.
- **License:** the Reachy simulator is CC BY-NC-SA 4.0. Reusing its code or assets would require the same license; talking to it over the network does not.
