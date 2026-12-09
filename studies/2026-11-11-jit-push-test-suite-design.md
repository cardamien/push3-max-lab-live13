# Design: a test suite for Jitter objects on the Push 3 screen (Live 13)

Status: design, not started (2026-11-11). Scope: the 345 jit.* objects in Max 9.2.0, grouped by how they can reach the Push picture.

## Question each test answers
For one object (or a small chain built around it): does it run inside a Live 13 Max for Live device, can its output reach `[live.push]` as a 960x160 4-plane char matrix, does a Push encoder change it, and what does it cost.

## Harness
- One host device `JitBench.amxd` on the virtual Push (Live 13). A v8 runner reads test cases (JSON: objects, connections, parameters, route, frames to run) and builds each case at run time inside a sub-patcher (`this.patcher` scripting), runs it, removes it.
- Routes from a case to the Push picture:
  - M (matrix): the case outputs a matrix; the runner resamples it to 960x160 char and sends `jit_matrix` to `[live.push]`.
  - G (GPU): the case draws in a context `jb`; `[jit.world jb @visible 0 @dim 960 160 @output_matrix 1 @enable 1]` created at load (enabling later gave no frames in Live).
  - R (readback, GPU alternatives): `jit.gl.node @capture 1` -> `jit.gl.tex2mat`; `jit.gl.asyncread`.
  - W (web): `jit.web` page with `setJitterMatrix`.
- Measures per case: created without console error (log file beside the device, since Live-hosted posts are not visible), frames produced (matrix not all zero, changes over time), knob response (set one parameter through LiveAPI, compare frames), time per frame (Date in v8 around the case), Live CPU (ps), and a Push capture (frame.bin -> PNG).
- Each case also runs in standalone Max first (same runner, exportimage instead of live.push), so a Live-only failure is visible as such.
- Output: one row per case in `results/jit-cases.csv` (object, route, max_ok, live_ok, push_frame, knob_ok, ms_per_frame, live_cpu, notes) plus captures; a summary note per family.

## Families and first cases (order of work)
1. Readback routes (G and R) and the known problems: jit.world enable timing, jit.gl.pass (bloom stopped output in Live), jit.gl.node capture, tex2mat, asyncread. Everything GPU depends on this.
2. Video (M): jit.movie with Max's media clips (bball.mov, dishes.mov), jit.playlist, jit.movie~ (audio + video), playback rate on a knob; jit.grab only with the device owner's permission (camera).
3. 3D (G): jit.gl.gridshape, mesh, model (.dae, .obj, .gltf from Max's media), pbr + light + material, multiple (instancing), text / textmult, nurbs, isosurf, volume, skybox / environment, camera, path, physics (jit.phys.*).
4. Jitter Geometry (G): jit.geom.shape -> modifiers (twist, waves, displace, dimples, subdivide, smooth, remesh, decimate, xform, distribute) -> jit.geom.tomesh -> jit.gl.mesh; a knob on each modifier.
5. GPU effects (G): jit.gl.slab / jit.gl.pix chains, the jit.fx.* family (compositors, effects, transitions, filters, generative), feedback.
6. Matrix (CPU) objects (M): generators (noise, gencoord, gradient, bfg as a patch object), math (op, expr, gen, pix), colour, spatial, analysis; these are the candidates for Push 3 standalone.
7. Web (W): jit.web, jit.gl.web.
8. UI-only objects (pwindow, cellblock...) are listed as not applicable.

## Showcase: a detailed 3D face driven by a knob
- Model: a head with expression shapes (morph targets), glTF or FBX; Max ships none, so a model must be downloaded (licence checked: CC0 or CC-BY with credit, recorded with its URL).
- Route G at 960x160, rendered at a larger size and scaled down for smoothness, jit.gl.pbr lighting, a knob driving one expression (jaw open or smile) if jit.gl.model exposes morph weights; otherwise a jit.geom.displace / twist deformation of the head mesh on the knob.
- Checks: frame rate on Push, Live CPU, and how much detail survives at 160 px height.

## Not in scope
Hardware Push 3 and standalone runs (a later pass for the cases that pass in Live), audio-reactive tuning, art direction.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
