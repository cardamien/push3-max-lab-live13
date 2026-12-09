# Devices

Example Max for Live devices, each showing one technique end to end. Open the folder's README for what it does, its controls and the versions it was tested on.

| Folder | Device | Shows how to |
|---|---|---|
| [`viz-probe/`](viz-probe/) | Push Viz Probe | Put your first picture on the Push screen with `live.push`: test patterns, sizes, alpha and colour order. Start here. |
| [`orbit-demo/`](orbit-demo/) | Push Orbit Demo | Animate a picture on part of the screen while Live keeps its own labels and dials. |
| [`custom-knobs/`](custom-knobs/) | CustomKnobs | Hide Live's drawing per encoder (Live 13), draw your own knobs, and see every `request_view_state_change` option named on the Push screen. |
| [`sound-pictures/`](sound-pictures/) | SoundPictures | Draw a scope, spectrum bars or a ridgeline from the device's audio into the Push picture. |
| [`double-tap/`](double-tap/) | DoubleTap | Put a second parameter behind a double tap on an encoder, with the two-dot indicator and Live's own drawing for it. |
| [`banks/`](banks/) | Banks | Save Push banks inside the device, edit them at run time, page with the jog wheel, and jump to a page from a button. |
| [`extras-bench/`](extras-bench/) | ExtrasBench | Draw from sound and from the user's hands: scope, spectrum, ridgeline, touch names, pad rings, a 3D orbit. Live 13. |
| [`standalone-externals/`](standalone-externals/) | CornerClip and kPlate140 | Build compiled Max externals (C, C++) that run on Push 3 standalone, and ship them inside a frozen device. |

The test benches and probes used in the studies (LimitsBench, RouteBench, MediaBench, the bank and matrix probes and others) were removed on 2026-11-27 to keep the repo focused.
