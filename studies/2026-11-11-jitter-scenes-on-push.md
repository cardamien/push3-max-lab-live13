# Jitter scenes on the Push 3 screen (test device, Live 13)

live_build: 13.0b25 (bundled Max 9.2.0) | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run) | device: a test device (not kept in this repository)

## Sources looked at
- Max's own Jitter examples (installed, `Examples/jitter-examples`): gen/ (pix.game.of.life, reaction.diffusion.color.world, jit.gen.particles, jit.gen.superformula, mandelbrot.set.orbit.trap, julia.quat.raytracer, surfing.noise, smear.o.vision, iterated.function.systems, 60+ jit.gl.pix effects), audio/audio_viz (jit.catch~ visualisers), render/ (geometry, slab, texture).
- Online: Andrew Benson's Jitter Recipes (feedback, particles with jit.gen, bloom via jit.gl.pass), Cycling '74 "starting points in max 3" (audio-reactive jit.gl.node + jit.gl.multiple + bloom), shader porting to jit.gl.pix (forum), Federico Foderaro / Amazing Max Stuff (mostly Patreon), Push 2 screen projects (imp.push, sigabort).

## The device
- One v8 script runs every scene and owns the 960x160 output matrix; a `Scene` menu, `Speed`, `Amount`, `Hue` (one bank).
- CPU scenes (jit.gen JitterObjects from v8, work without a GPU, candidates for Push 3 standalone): Life (240x40, Max example rule, with fading trail), Reaction (Gray-Scott 320x54, 8 steps a frame), Noise (5-octave value noise written in GenExpr), Julia (480x80, animated c), Plasma, Scope (jit.catch~ waveform drawn with MGraphics glow).
- GPU scenes ([jit.world jl @output_matrix 1]): Particles (4096 points moved by a swirling flow field in GenExpr, drawn with jit.gl.mesh points), Superformula (the Max example's superf3D gen on a 100x100 grid, jit.gl.mesh tri_grid wireframe).
- All eight show on the virtual Push in Live 13 (labels hidden with request_view_state_change for six of them). Scope showed a flat line: the track had no audio.

## What failed and the fixes (Max 9.2 in Live 13 and in Max)
- `new JitterObject("jit.bfg")` and `new JitterObject("jit.gencoord")` fail in v8 ("jsjitterwrap_Constructor: error trying to register object"); `jit.bfg.matrixcalc is not a function`. Replaced by GenExpr noise and a coordinate grid filled once in JS.
- From v8, a `jit.gen` called with two inputs (`matrixcalc([a, b], out)`) gave an all-zero output; a `jit.gen` whose output vector has more planes than its input also gave zeros. Fix: one 4-plane state matrix per scene, one input per gen. Isolated tests (dbg2): `norm`, `cell`, `nearestpix` work; two inputs gave [0,0,0,0].
- GenExpr: `Param name(value);` in a codebox (`param name = value;` gives "declaration missing arguments or semicolon"). A Julia loop with `if (...) break;` never escaped; a branch-free loop with `inside ? new : old` works.
- Max keeps compiled gen patchers by name: editing a .genjit file did not change a running jit.gen until the file got a new name (`_v2`, `_v3`).
- `jit.gl.pass @fxname bloom` in the same context stopped `[jit.world @output_matrix 1]` from producing frames inside Live (the same patch rendered in standalone Max); with the pass disabled, both GPU scenes render in Live. A `jit.world` created with `@enable 0` and enabled later also produced nothing in Live; created with `@enable 1` it works.
- An erase colour with alpha below 1 (0 0 0 0.3) gave a grey background in the exported matrix; use alpha 1.

## Not done
Audio-driven scope with real audio, bloom via another route (a jit.gl.slab blur in the chain, or blur on the CPU), the camera aspect for the 6:1 frame, CPU cost per scene, Push 3 hardware and standalone.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
