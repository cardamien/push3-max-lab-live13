# ExtrasBench

Sound-driven and interactive pictures: glow, scope, spectrum, ridgeline, touch names, pad rings, 3D orbit.

| | |
|---|---|
| Type | Max for Live instrument |
| Controls | Scene, Orbit, Zoom, Glow, Gain, Hue, Decay, Tone; pads and touch strip |
| Tested on | Live 13 public beta (tested 13.0b25), Max 9.2.x, Push 3 (virtual Push; real Push needs the beta firmware) |
| Status | test device (2026-11-11 campaign), not a product |
| Documented in | `../../guides/screen-drawing.md` (sections "6. Sound-driven pictures" and "7. Interaction") |
| Evidence | `../../evidence/live13-campaign/` |

## Use

Drop `ExtrasBench.amxd` on a track in Live 13 with a Push 3 (or the [virtual Push](https://github.com/cardamien/virtual-push)) and select the device so the Push shows it. Scripts load from this folder, so keep the files together.

## On the Push

![Scene "scope": the audio waveform drawn across the screen, Live 13.](screens/scope.png)

Scene "scope": the audio waveform drawn across the screen, Live 13.

![Scene "touch names": the device draws its own knob rings and values, and the touched encoder reads "touch".](screens/touch-names.png)

Scene "touch names": the device draws its own knob rings and values, and the touched encoder reads "touch".
