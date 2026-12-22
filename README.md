<div align="center">
  <h1>Realtime Webcam Mocap</h1>
  <p><strong>v0.4.1</strong> · Experimental</p>
  <p><strong>See your movements on a 3D avatar in real time, with just a webcam.</strong></p>
  <p>Browser-based motion capture for Human-Technology Interaction research: no suit, no markers, no upload.</p>
  <p><a href="#features">Features</a> · <a href="#future-extending-reachy1-unityproject">Future</a> · <a href="#install">Install</a> · <a href="#build--test">Build & Test</a> · <a href="#license--credits">License</a></p>
  <p><a href="docs/images/v0.1.0/live-preview.png"><img src="docs/images/v0.1.0/live-preview.png" width="800" alt="The app in Avatar test mode: on the left, a person shown as a blue silhouette with colored finger lines, both hands raised with index finger, little finger and thumb out. In the middle, the 3D avatar copies the pose."></a></p>
  <p><em>The silhouette view hides the video while the avatar follows both hands and fingers.</em></p>
</div>

## About

Realtime Webcam Mocap tracks a person's body and hands from a normal webcam video and shows the movement on a rigged 3D avatar, live in the browser. It is a separate project with one purpose: to see how well webcam motion capture works, and where it fails, before any robot is involved.

It is also being developed with future features of [reachy1-unityproject](https://github.com/SamiKamara/reachy1-unityproject) in mind. See [Future](#future-extending-reachy1-unityproject).

> **Status:** this project is experimental. Expect missing features, rough edges and breaking changes.

**Before a session, read the [user guide](docs/user-guide.md).** Design docs: [Concept](docs/concept.md) · [UI design](docs/ui-design.md)

## Features

- **Body tracking:** reads your pose from a standard webcam with MediaPipe, in the browser.
- **Hand turning:** a second model follows your hands as you turn them.
- **Fingers:** the avatar's fingers curl, spread and pinch with yours.
- **3D avatar preview:** orbit, zoom, X Y Z axes and a reset button.
- **Pinch:** touch thumb and index finger to close, spread to open. It holds still when your hand is lost.
- **Steady movement:** One Euro filters smooth the avatar and the camera overlay: more when you stand still, less when you move fast.
- **Camera views:** video, silhouette or skeleton only, so you can hide yourself and your room. Finger lines, and separate fingers in the silhouette, appear while an arm or hand is Live.
- **Body regions:** head, torso, arms, hands and legs each have a mode: Live (tracked), Preset (plays a ready-made movement), Hold or Off. Every region starts Off.
- **Safety built in:** joint speed is capped, preset movements start at half speed, low-confidence tracking is ignored, a body part that leaves the camera view pauses in place and starts again slowly, and Stop (`Esc`) turns every region Off.
- **Clutch:** hold `Space` to freeze the output while you use the mouse.
- **Privacy:** video stays on the device; a Content Security Policy blocks requests to other servers.

## Future: extending reachy1-unityproject

[reachy1-unityproject](https://github.com/SamiKamara/reachy1-unityproject) is a separate project: a Unity simulator for the Reachy 1 robot. This app does not connect to it yet. It is built so that its working parts can extend that project later:

- **Robot control with your body (Robot Oz mode):** in a Wizard of Oz study, a hidden researcher controls a robot that seems to act on its own. Body tracking would let them do that with their own movements instead of a keyboard or scripts.
- **Portable core:** the movement and safety math in `src/pose-core/` is plain TypeScript without browser or 3D code, so it can be ported to C# for Unity.
- **Matching joints:** body regions and the pinch reading follow Reachy 1's parts, so its arms, head and grippers can be mapped later.

A real robot near people needs its own safety work first, such as joint limits, grip force limits and an emergency stop.

## Install

You need [Node.js](https://nodejs.org/) 22.12 or newer on an LTS line (22, 24 or 26), a webcam, and a current browser (Chrome or Edge recommended).

1. Download the project (**Code** > **Download ZIP**, or a [release](https://github.com/okmikaelaok/realtime-webcam-mocap/releases)) and unzip it.
2. Open the unzipped folder. You're in the right place when you see a file called `package.json`. If you see another folder with the same name, open that one.
3. Open a terminal **in that folder**. On Windows 11: right-click an empty spot in the folder and choose **Open in Terminal**.
4. Install the app (only needed the first time), then start it:

   ```sh
   npm install
   npm run dev
   ```

5. Keep the terminal open and go to the address it shows (usually `http://localhost:5173`).
6. Click **Start camera** and allow camera access.
7. Turn on a region with its number key (`1` to `7`) or its **Live** button. `Esc` turns every region Off.

**Error about `package.json`?** The terminal is in the wrong folder: go back to step 2. To close the app, press `Ctrl` + `C` in the terminal.

## Limitations

- Experimental: not yet ready for real studies with participants.
- Tracks one person and does not know which one is you: tracking can switch to someone else in view. Keep only one person in the frame. See the [user guide](docs/user-guide.md).
- Shows movement on the avatar only (Avatar test mode). Robot control, the robot camera, recording, notes and calibration are not built yet.
- Pose tracking from a single webcam is less accurate than dedicated motion capture, especially for depth and hidden limbs. Hand and forearm turning comes from a second model (MediaPipe Hand Landmarker) and has been checked on one person and one short recording only; it pauses when a hand is blurred or hidden. Finger movement has been checked on the same person only. Facial expressions are not tracked.
- Regions set to Off are not yet dimmed on the avatar.
- Live webcam tracking has been tried on one computer only; other cameras, graphics cards and browsers are untested.

## Folders

| Folder | What's in it |
| --- | --- |
| `src/pose-core/` | The movement math and safety limits, with no React or Three.js |
| `src/tracking/` | Webcam and MediaPipe |
| `src/avatar/` | Code that moves and shows the 3D avatar |
| `src/components/`, `src/hooks/` | The interface |
| `assets/` | The Street avatar, its Blender source and the preset movements |
| `public/models/` | The MediaPipe models |
| `tests/` | Unit tests, in the same folders as `src/` |
| `docs/` | User guide, concept and UI design |

## Build & Test

```sh
npm test              # unit tests (pose core and rig driver)
npm run lint          # Oxlint
npm run format:check  # Prettier
npm run build         # type check and production build into dist/
npm run preview       # serve the production build locally
```

## License & Credits

Licensed under the [GNU GPLv3](LICENSE). Third-party licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

- Reachy Unity simulator: [SamiKamara/reachy1-unityproject](https://github.com/SamiKamara/reachy1-unityproject)
- Reachy robot: [Pollen Robotics](https://www.pollen-robotics.com/)

Made by [okmikaelaok](https://github.com/okmikaelaok).
