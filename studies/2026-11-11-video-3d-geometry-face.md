# Video, 3D models, jit.geom and a knob-driven head on the Push 3 screen (test device, Live 13)

live_build: 13.0b25 (bundled Max 9.2.0) | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run, one open problem) | device: a test device (not kept in this repository) | evidence: none published (the recording shows a Max example model) | results: ../data/jitter-on-push/jit-cases.csv (mb0-mb5)

Phase 2 of `2026-11-11-jit-push-test-suite-design.md`. All media are the files bundled with Live's own Max (`C74/media/jitter`), referenced by name; nothing is copied into the device.

## The device
Six scenes on one `Scene` menu, two knobs (`Knob A`, `Knob B`). Each GPU scene has its own `jit.world` (hidden) and `jit.gl.node @capture 1` read back with `jit.gl.tex2mat` (the clean route from `2026-11-11-readback-routes.md`). Only the shown scene's world is enabled. `[receive mb_cmd]` reaches every GL object and `[receive mb_js]` the script, so another device (`messnamed` from the probe) can test variants inside Live without rebuilding.

| Scene | Chain | Knobs | Live 13 on the Push |
|---|---|---|---|
| movie-cpu | `jit.movie @output_texture 0`, v8 crops a centred 6:1 band | A: rate | yes |
| movie-gpu | `jit.movie @output_texture 1` -> `jit.gl.videoplane` | A: rate | yes, 1080p clip |
| model | `jit.gl.model Seymour.dae` | A: turn, B: animation time | yes |
| gltf | `jit.gl.model` on a textured glTF scan | A: turn | yes (dark) |
| geom | model `@matrixoutput 1` -> `jit.geom.togeom` -> `subdivide` -> `twist` -> `waves` -> `tomesh` -> `jit.gl.mesh` | A: twist, B: waves | yes, with the clock-world rule (below) |
| face | Seymour close-up; `head` bone bound to `[jit.anim.node mb_head]` | A: turn +-60, B: nod +-30 | yes, smooth |

Recording: a 60 fps capture (2x upscale of the Push frame) was made while a script moved the knobs through the Live API. It is not published, because it shows a 3D model that Max ships.

## Findings
- Video plays on the Push both ways: CPU (`jit.movie` matrix, cropped in v8) and GPU (movie texture on a videoplane, read back).
- Textured 3D models (Collada with skinning, glTF scans) render in Live and reach the Push.
- A knob can animate a model: bind a bone with `nodebind <bone> <jit.anim.node name>`, stop the model's own animation on that bone (`nodeanimenable <bone> 0`, `animrate 0`), then rotate the anim node. Bone names carry a per-instance prefix (`u<number>_head`), so the script finds the bone from `getbonenames` at run time.
- None of Max's bundled models has facial bones (jaw, eyes, mouth) or morph targets; with Max models, "face animates with a knob" means head turn and nod. Facial expression needs another model (rigged face or blend shapes) or a procedural face (for example a raymarched signed-distance head in `jit.gl.pix`).
- Aspect: the 960x160 capture is stretched sideways by default, because the projection follows the hidden world window (640x477), not the node `@dim`. `jit.gl.node @adapt 0` and `jit.world @size 960 160` did not change it. Fix: a `jit.gl.camera` on the node with `@projection_mode frustum @frustum -0.2485 0.2485 -0.0414 0.0414 0.1 100` (right/top = 6, 45 degree vertical view).
- Resolved 2026-11-11 (`../guides/screen-drawing.md`, section 9 of the Live 13 screen guide): the jit.geom chain only advances while the world `mbc5` renders, not `mbc4` where the mesh draws; with `mbc5` disabled it held every change, which looked like a freeze after the knob sweep. The device's script keeps `mbc5` on in the geom scene. The empty standalone frames were not geom-specific: the model scene was black there too.
- Not reproduced: in the first Live take the GPU movie, model and glTF scenes gave frames that were all black; after deleting and reloading the device, the same scenes rendered every time. One occurrence, cause unknown.
- Frame rate: the CPU movie scene changed the Push picture about 9 times a second, with a 15 fps source clip; the Push's own ceiling is not measured yet.

## Not done
Per-scene CPU, a facial model, Push 3 hardware and standalone (the procedural face is a separate test device, see `../guides/screen-drawing.md`).

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
