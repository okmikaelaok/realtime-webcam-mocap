# Third-party notices

Realtime Webcam Mocap is licensed under the [GNU GPLv3](LICENSE). It includes or builds on the following third-party work. Licenses were read from each package's own files (checked 2026-12-22).

## Shipped in the app

| Component | Version | License | Source |
| --- | --- | --- | --- |
| MediaPipe Tasks Vision (`@mediapipe/tasks-vision`), including its Wasm files | 1.5.0 | Apache-2.0 | https://github.com/google-ai-edge/mediapipe |
| Three.js (`three`) | 0.188.0 | MIT | https://github.com/mrdoob/three.js |
| React Three Fiber (`@react-three/fiber`) | 9.8.2 | MIT | https://github.com/pmndrs/react-three-fiber |
| drei (`@react-three/drei`) | 10.7.9 | MIT | https://github.com/pmndrs/drei |
| React, React DOM | 19.3.1 | MIT | https://github.com/react/react |
| Radix UI (`radix-ui`) | 1.9.1 | MIT | https://github.com/radix-ui/primitives |
| shadcn/ui components and `shadcn` CSS | 4.24.1 | MIT | https://github.com/shadcn-ui/ui |
| `cn` | 0.5.2 | MIT | https://github.com/shadcn-ui/cn |
| class-variance-authority | 0.7.1 | Apache-2.0 | https://github.com/joe-bell/cva |
| Lucide icons (`lucide-react`) | 1.94.0 | ISC | https://github.com/lucide-icons/lucide |
| Tailwind CSS | 4.3.5 | MIT | https://github.com/tailwindlabs/tailwindcss |
| tw-animate-css | 1.5.0 | MIT | https://github.com/Wombosvideo/tw-animate-css |
| Geist font (`@fontsource-variable/geist`) | 5.3.1 | OFL-1.1 | https://github.com/fontsource/font-files |

## Models and assets

| Asset | License | Notes |
| --- | --- | --- |
| `public/models/pose_landmarker_full.task` (MediaPipe Pose Landmarker, full, float16, version 1) | See Google's model card for the Pose Landmarker | Downloaded from `storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/`. SHA-256 `5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1` |
| `public/models/hand_landmarker.task` (MediaPipe Hand Landmarker, float16, version 1) | Apache-2.0, per Google's model card "Hand Tracking (Lite/Full) with Fairness, Oct 2021" | Downloaded from `storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/`. SHA-256 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1` |
| `assets/street/` (Street, the rigged character) | CC0-1.0 | Made by okmikaelaok for this project; see [CC0.txt](assets/street/CC0.txt) |

## Build and development tools (not shipped)

Vite, TypeScript, Vitest, Oxlint, Prettier and the `@types/*` packages (MIT or Apache-2.0). Their dependencies include `lightningcss` (MPL-2.0) and `caniuse-lite` (CC-BY-4.0, browser support data); these run at build time and are not part of the app.

## Privacy note on MediaPipe

MediaPipe's README states that input data (video) is processed on device and not sent to Google, but that the library sends usage and performance metrics to Google, for which app makers must obtain informed consent. The metrics go to `https://odml.pa.googleapis.com/v1/log` (found in the package code). Realtime Webcam Mocap blocks all network requests outside its own origin with a Content Security Policy (see `vite.config.ts`), which is meant to stop these metrics from being sent. Confirm it in the browser's developer tools (Network tab, and a CSP warning in the Console) before running a study.
