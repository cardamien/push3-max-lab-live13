# Web pages (jit.web, jweb, three.js) and every jit object on the Push 3 screen (Live 13)

live_build: 13.0b25 (bundled Max 9.2.0) | push_fw: virtual | date: 2026-11-11 | status: new (run in Live unless marked) | devices: three test devices (not kept in this repository) | evidence: ../evidence/live13-web | results: ../data/jitter-on-push/jit-coverage.csv, ../data/jitter-on-push/jit-*.csv

Follows the Live 13 screen guide (`../guides/screen-drawing.md`). Two questions: can web pages (HTML, WebGL, three.js, WebGPU, video, WebAudio) reach the Push, and which of Max 9.2's 345 `jit.*` objects work there and how.

## How it works (for a musician)

A web page is a second kind of painter. Max carries a small copy of the Chrome browser, so a device can open a page and show what the page draws. There are two doors. `jit.web` is a browser with no window: Max asks it for a picture and gets the whole page, text and styles included. `jweb` is a browser inside the device panel, the one you see in Live; it cannot hand its picture to Max, so the page itself copies its drawing canvas into a Max picture, and only canvas drawings travel that way.

For the Jitter objects, think of a big toolbox with 345 tools. Each tool has a manual (its help patch). We read all 340 manuals that exist, built each tool the way its manual shows, and ran it on the Push. 288 work. The rest are tools for a computer screen or a mouse, Windows-only or retired tools, or tools that write files.

## 1. Web pages

### Results

| Page | jit.web (test device) | jweb~ (test device) |
|---|---|---|
| three.js r170 (WebGL2, lit torus knot, 4000 points) | yes, about 25 pictures/s | yes, about 25/s |
| raw WebGL shader | yes, 24.5/s | yes, 26.2/s |
| HTML + CSS (animations, gradients, blur, SVG, fonts) | yes, 26.8/s | no (page code cannot read the painted page) |
| WebGPU (`navigator.gpu`, Apple metal-3) | yes, 24.5/s | yes, via a canvas copy (24.8/s) |
| HTML video, H.264 .mp4 | no: `canPlayType` "no", error 4 | no |
| HTML video, VP9 .webm and AV1 .mp4 | yes | yes, drawn into a canvas (26.8/s); CSS filters do not carry over |
| canvas 2D | yes, 24.0/s | yes, 26.0/s |
| WebAudio synth | (not tested here) | sound reaches the track (meter 0.81) and the analyser drawing reaches the Push |

Pages report 30 frames a second inside the browser; the Push shows about 25 distinct pictures a second from them (measured on the raw frames, `../tools/capture/changerate.py`).

CPU (Live and its helper processes, three.js page): 132.6% without a web device, 143.2% with jit.web (+10.6), 148.9% with jweb~ (+16.3). Switching the device off does not stop the page.

### How to use it

- jit.web, matrix route (the one that works): `[jit.web @dim 960 160 @fps 30]` without `@drawto`; outlet 0 matrix to the script, script to `live.push`. Inside Live, jit.web does not output frames by itself (it does in standalone Max): send `outputmatrix` 30 times a second (a pull Task in the device's script). `bang` does nothing.
- jit.web texture route: `jit.gl.web` is `jit.web @output_texture 1` (Max's `init/jitter-objectmappings.txt`); in our device it gave no texture, so use the matrix route.
- jweb / jweb~: the page draws on a canvas, copies it into a named Max matrix with `window.max.setJitterMatrix(name, {planecount: 4, type: "char", dim: [960, 160], data})` (ARGB order), then `window.max.outlet("frame", n)`; the script answers by sending `jit_matrix <name>` to `live.push` (push mode). jweb needs no pull.
- Knobs into the page: send `a 0.5` to the browser object; the page reads it with `window.max.bindInlet("a", fn)`. Page messages to Max: `window.max.outlet(...)` (jit.web: dumpout outlet; jweb~: outlet 2).
- Local files: load with `url file:///<folder>/page.html`; ES modules and import maps work (`"three": "./three.module.js"`).
- Video in a page: ship VP9 (.webm) or AV1, not H.264. The test clips were made from Max's own media with `ffmpeg -i dust.mp4 -t 6 -vf scale=-2:160 -c:v libvpx-vp9 -b:v 300k -an dust-vp9.webm` and `... chickens.mp4 ... -c:v libsvtav1 -crf 40 ... chickens-av1.mp4` (not committed; regenerate beside video.html).
- three.js must ship with the device (MIT licence, ship its licence file with it). Max's own example `matrix.pointcloud.html` loads three.js 0.160.0 from a CDN at run time, so it fails offline. Freezing a device does not see files that only a page names; whether a frozen device keeps the page and its scripts together is the open test below.

## 2. Every jit object

### Method

1. Every help patch was extracted to text (340 of 345; the four `jit.qt.*` objects and `jit.unpackl.gl` have none) and read in full; each became a usage recipe (kind, setup, inputs, companions, files, gotchas; the recipes are not published, because they paraphrase Cycling '74's help patches).
2. A test device runs an object four ways: `gl` (texture filter on a moving test card), `mop` (matrix operator on the card), `draw` (builds a small 3D scene in a captured node, with the companions the help uses), `util` (feeds inputs, probes every output). It creates objects by script inside the running device, scores the result, and saves a thumbnail.
3. Each object that failed with our first setup was rebuilt from its help recipe (`@help` cases) and run again.
4. Scoring a 3D scene counts lit pixels over the whole frame. An earlier score sampled 96 points and called small objects black; all draw cases were re-run with the full count.

### Results (../data/jitter-on-push/jit-coverage.csv, one row per object)

| Status | Count | Objects |
|---|---|---|
| works on the Push | 288 | see the CSV; includes all jit.fx except the seven below, all jit.geom operators, physics, particles, animation, motion, codeboxes, jit.ui widgets |
| runs, picture unchanged | 22 | pass-throughs by design (jit.coerce, glue, multiplex, scissors, thin, change, demultiplex...), alpha-only results the Push ignores (jit.fx.alphaglue, co.chromakey, co.lumakey, jit.lumakey, jit.alphablend), and effects whose defaults are neutral on our card (jit.fx.co.lighten, cf.bilateral, tp.delay, jit.plume, jit.rubix, jit.scanwrap, jit.altern, jit.bsort, jit.colorspace, jit.glop) |
| no output in our setup | 19 | patcher UI or windows (jit.window, pwindow, pworld, fpsgui, cellblock, path.ui, gradient.ui, playlist), console or files (jit.print, fprint, vcr), privacy-gated capture (jit.grab camera, jit.desktop screen, not run), network (jit.uldl, not run), legacy QuickTime (jit.qt.grab/movie/record), jit.freeframe (no plug-ins), jit.gl.render (legacy driver; jit.world replaces it), jit.obref |
| cannot be created in Live 13 | 6 | jit.avc (FireWire), jit.dx.grab and jit.dx.videoout (Windows), jit.qt.videoout, jit.unpackl.gl, jit.movie~ |
| no frames / nothing drawn | 4 | jit.luma2uyvy and jit.reverse (a message object, not a matrix op), jit.fx.an.min (analysis reducer), jit.gl.handle (mouse) |
| crashed Max | 1 | jit.geom.todict (standalone Max 9.2, geometry thread) |
| not run | 4 | jit.mo.fieldmask, jit.phys.picker (mouse), jit.phys.world (legacy; jit.world already contains a physics world), jit.plot |
| runs, no visible effect | 1 | jit.gl.pass (bloom on a captured node) |

### What the help patches changed (each was black or silent before, works after)

| Object(s) | What the help shows |
|---|---|
| jit.ui.* | Widgets never take `@drawto`. Make `jit.ui.canvas @drawto <context> @name c`, then `jit.ui.button @canvas c @position x y @position_anchor 0 0`; group children use `@group`. Positions are window pixels of the hidden world (640x477), so a layout appears squashed into 960x160. `@output_texture 1` on the canvas gives its own texture. |
| jit.phys.* | No `jit.phys.world`: the device's `jit.world` is the physics world (`@phys_worldname name`); bodies `@worldname name`; each body drives a gl shape from its outlet 0; joints connect to their bodies with cords (outlet 0 to body A, outlet 1 to body B); `sendphys reset` to the world. |
| jit.p.* (particles) | A named feedback matrix `jit.matrix brahma 5 float32 1000 2`, banged every frame, through shiva, vishnu, bounds and back into brahma; draw planes 2-4 (x y z) of row 0. |
| jit.gl.isosurf | A smooth field: `jit.bfg 1 float32 32 32 32 @basis noise.voronoi @scale 3.5 3.5 3.5` into `jit.clip` into the isosurf `@isolevel 0.1`, and send `dim 32 32 32` to the isosurf too (99,519 triangles). |
| jit.anim.path | `append t x y z` points, then `start`; output into the shape. |
| jit.mo.* | `jit.mo.join 3 100 @drawto <world>` steps the animation on that world's frames; funcs plug into its inlets; output to `jit.gl.path @pathstyle tube` or a mesh. |
| jit.gl.tf, jit.gl.buffer | Transform feedback: gridshape `@matrixoutput 1` into `jit.pack 1 @jump 3` into `jit.gl.buffer @type position`, noise into `@type normal`, both into `jit.gl.tf 2 @shader <tf.locomotion.jxs>`, into `jit.gl.mesh @draw_mode points`. |
| jit.gl.picker | Works without a mouse: `touch_ray x1 y1 z1 x2 y2 z2` (or `touch x y` in window pixels); results on the dump outlet. |
| jit.geom.* | Every operator works in a `jit.geom.shape -> operator -> jit.geom.tomesh -> jit.gl.mesh` chain (`../guides/screen-drawing.md`, section 9, for the clock-world rule). |
| jit.charmap, convolve, traffic, shade, roy | Each needs its second input: a 256-cell lookup, a small kernel, a 4x5 float matrix, a 1-plane long matrix, a halftone strip (generated with `@x 8 @y 8 @shades 11 @in2_dim 88 8`). |
| jit.turtle, jit.linden, jit.conway | Turtle takes character codes and drives `jit.lcd`; linden is a feedback loop on a 1-D char matrix with `production` rules; conway needs a seeded matrix fed back each step. |
| codeboxes | `jit.pix.codebox`, `jit.gen.codebox`, `jit.gl.pix.codebox` all work in Live. Their code only comes from a saved patch (a script cannot set it), so keep them in an abstraction and feed them by cord: a `jit_matrix` message sent to an abstraction box with `message()` did not reach its inlet. |
| jit.gl.bfg | Bang it each frame and draw its texture on a videoplane. |
| jit.record | Writes a playable movie (`write <file> 30 h264`, frames, `stop`). |

### Pitfalls found

- A Jitter `write` or `read` with no file name opens a modal Save dialog inside Live's Max and stops every device until it is answered (it was cancelled by script). Always pass a path.
- Live CPU: these tests ran with several bench devices loaded; per-object CPU was not measured.

## Not done

Freezing a web device and loading it from another folder (needs the snowflake in Live's editor, by hand), jit.web~ audio (the picture works, the first audio samples read 0), jit.openexr writing (no file appeared), Push 3 hardware and standalone.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
