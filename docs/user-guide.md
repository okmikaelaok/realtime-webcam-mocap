# Realtime Webcam Mocap: user guide

For researchers running a session. The app is experimental: only Avatar test mode works so far.

## Before you use it: one person in view

The app tracks **one person**, and it does not know which person is the Wizard. If someone else is in front of the camera, tracking **can switch to them**, and their movements then drive the avatar.

- Keep the Wizard the only person in the camera's view. Check what is behind you: doorways, walkways, mirrors, posters and screens showing people.
- Tell others in the room where the camera looks, and mark that area on the floor if you can.
- If someone enters the view, hold `Space` to freeze, or press `Esc` to turn every region Off.
- The app does **not** warn you about a second person yet.

## Safe use

- Turn on only the regions you need. Every region starts Off.
- Watch the skeleton on your camera preview: it shows who is being tracked.
- `Space` (hold) freezes the output. `Esc` turns every region Off.
- Do not rely on these keys as an emergency stop for a physical robot. They only work while the app window has keyboard focus.
- Test every new movement, live or preset, on the avatar first.

## Body regions and preset movements

Each body region has its own mode:

| Mode | What it does |
| --- | --- |
| **Live** | Follows the Wizard's body |
| **Preset** | Plays the movement picked under **Preset movements** (`F1` to `F3`; speed with `-` and `+`) |
| **Hold** | Stays in its current pose |
| **Off** | Not driven; the avatar returns to the rest pose |

**6-7** (`F3`) also sets the regions for you: head and legs Off, everything else Preset. It starts moving right away and replaces any Live or Hold region. The other movements only play on regions you set to Preset yourself.

**When a Live part is not fully in view**, it pauses where it is, and so does everything attached beyond it: a lost elbow pauses the whole lower arm and hand, a lost hand pauses only the hand. The region shows **Paused: not fully in view**. When the part is seen again, it waits 0.3 seconds, then starts slowly. Only **Off**, **Preset** or `Esc` moves it away from that pose.

Hand turning (palm up, palm down) needs the **hand** region on Live. With only the **arm** on Live, the forearm still takes half of the turn.

The status bar shows **Hand turning**: Both, Left only, Right only, Not found or Unavailable. A hand is ignored if the two tracking models disagree on which side it is, or if it is not at the Wizard's wrist. When a hand is ignored or hidden, its turn stays as it is.

## Pinch

The app shows how open or closed each hand is: one **pinch** bar per hand at the bottom left of the avatar preview. 0% is closed, 100% is open. It is meant to control a robot's hand later. No robot is connected yet.

- **Live:** touch your thumb and index fingertips together to close, or fold your whole hand against your thumb; spread your fingers to open. The app measures the gap between thumb and index fingertips, relative to your hand size.
- **Finger lines on the camera preview** show what the hand model sees, while an arm or hand is Live. Each finger has its own color while the hand is Live. Solid finger lines: the hand is trusted. Dashed finger lines, or only a few short lines from the wrist: the hand is not trusted and the pinch reading waits.
- The avatar's fingers follow yours while that **hand** is Live. When the hand is hidden or not trusted, they stay as they are. They are for viewing only: the pinch bar shows the output, so check the bar, not the avatar's fingers.
- Keep your hand facing the camera and move slowly: fast or side-on movements are often missed, and the pinch reading then waits.
- **Preset:** uses the **Pinch** choice under **Preset movements** (Keep, Open, Half, Closed) for every hand set to Preset. The preset movements have no finger movement of their own.
- **When your hand is hidden, blurry or not trusted, the pinch reading stays exactly as it is.** It also stays as it is on Hold, Off, `Space` and `Esc`, so stopping never drops an object, but it also never lets go. To release, open your hand on Live or choose Open on Preset.
- After your hand reappears, it must be seen without a break for 0.15 seconds before the pinch reading follows again, at a limited speed.

Hand turning has been checked with one person and one short recording only. The open and closed limits were set from the same person's recordings, so another Wizard may need other values. Test it with your own camera, light and Wizard before relying on it.

## Before each session

1. Check the camera position: the Wizard fully in view, nobody else.
2. Check that the status bar shows **Tracking: Good**.
3. Turn on each region you plan to use, one at a time, and watch the avatar.
4. Try `Space` and `Esc` once.

## About the app

The **i** button next to the app name shows the version, copyright, license and a link to the source code. The Stop button and `Esc` still turn every region Off while it is open.

## Privacy

- Video is processed on your computer and is not recorded.
- `H` changes the preview: video, silhouette (your shape in one color) or skeleton only. Tracking continues when the video is hidden. A silhouette still shows body shape and posture. Its fingers are separate while an arm or hand is Live and the hand is trusted; otherwise hands look like soft mittens. If the shape can't be drawn, the preview says so and shows the skeleton only.
- Tell anyone who may appear in the camera's view that it is on.
