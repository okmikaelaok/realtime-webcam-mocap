# Realtime Webcam Mocap: UI design

Status: concept for the first build (2026-12-22).

See also: [Concept](concept.md).

## Priorities

The most important views are the researcher's camera preview and the avatar preview (or the robot).

## The core problem: the Wizard's hands are busy

The Wizard's body is the input. If the arms are Live and the Wizard reaches for the mouse, the robot reaches too.

- **Clutch:** hold `Space` (or a foot pedal) to freeze the output; the robot holds its pose. On release, it eases back to the live pose.
- **Keyboard and pedal first:** every action during a session has a shortcut, shown on its control. The mouse is for setup.
- **Readable from a distance:** the Wizard may stand 1.5 to 2 meters away to be in full camera view. Status is large, high contrast, and uses text as well as color.

## Two phases

| Phase | When | Layout |
| --- | --- | --- |
| **Setup** | Before participants arrive | Dense, mouse-driven: robot profile, calibration, region tests, connection check |
| **Live** | During the session | Minimal and large, shortcuts on every control |

## Live layout (Wizard window)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ ● REC 12:41   Reachy 1 ● connected   Tracking ● good   Delay 85 ms   [ STOP  Esc ] │
├───────────────────────┬──────────────────────────┬───────────────────────┤
│ YOUR CAMERA (mirrored) │                          │ BODY REGIONS          │
│ skeleton overlay       │                          │   ○ Head    Live   1  │
│                        │     AVATAR PREVIEW       │   ○ L arm   Live   2  │
├───────────────────────┤     Off regions dimmed    │   ○ R arm   Live   3  │
│ ROBOT CAMERA           │                          │   ○ Hands   Off    4  │
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ │                          │   ○ Legs    Preset 5  │
│   Not available in     │                          ├───────────────────────┤
│   Avatar test mode     │                          │ PRESET MOVEMENTS      │
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘ │                          │   Dancing   F1        │
│                        │                          │   Walking   F2        │
│                        │                          │   6-7       F3        │
├───────────────────────┴──────────────────────────┴───────────────────────┤
│ CLUTCH: hold Space to freeze   │  Note: N   │  timeline ▁▂▅▂▁▁▃▇▂         │
└──────────────────────────────────────────────────────────────────────────┘
```

### Panels

- **Status bar:** recording time, robot connection, tracking quality, delay from camera frame to output, and **Stop** (`Esc`), always top right.
- **Your camera:** the Wizard's webcam, mirrored, with the tracked skeleton drawn over it. Top half of the left column.
- **Robot camera:** bottom half of the left column. Both feeds are 16:9, so they stack without cropping.
- **Avatar preview:** the large center view. Regions set to Off are dimmed. Drag to orbit, scroll to zoom; **Reset view** (`R`) returns to the front view. The X Y Z axes in the corner show the viewing direction (X = the avatar's left, Y = up, Z = the way it faces); click an axis to look along it.
- **Body regions:** one row per region with its mode (Live, Preset, Hold, Off) and a number key. Only regions the robot profile has are listed (no torso for Reachy 1).
- **Preset movements:** the model's animation clips with function keys. Playback speed (0.25× to 1×, starts at 0.5×) with `-` and `+`.
- **Bottom bar:** clutch reminder, add a note (`N`), session timeline.

### Robot camera placeholder

In this app the robot camera is a placeholder for now.

- Same size and position as the real feed, so the layout doesn't shift when a feed arrives.
- States why it's empty in text: "Not available in Avatar test mode".
- Dashed border, so it reads as an empty slot, not a black video.
- Later source: the Reachy simulator's camera service (port `50057`), through the same bridge as joint commands.

### Swap views (`Tab`)

`Tab` swaps the robot camera into the large center and the avatar into the small slot. Useful when the Wizard is in another room and relies on what the robot sees.

## Participant window

A separate window for a projector or second screen, without any controls:

- **Avatar test mode:** the avatar, full screen.
- **Robot Oz mode:** nothing needed; the robot is the display.

## Open questions

- Where is the Wizard during a study: hidden in the same room, in another room, or visible (live demo)?
- Is there a second researcher who runs notes and the timeline, so the Wizard only performs?
- What does Stop do: freeze in place (instant, but arms may stay raised) or ease to a safe rest pose (safer near people, takes about a second)?
