# GPU-to-Push readback routes (test device, Live 13)

live_build: 13.0b25 (bundled Max 9.2.0) | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run) | device: a test device (not kept in this repository) | evidence: ../evidence/live13-routebench | results: ../data/jitter-on-push/jit-cases.csv (rb0-rb5)

Phase 1 of `2026-11-11-jit-push-test-suite-design.md`: every GPU test later depends on getting a rendered frame back into a matrix for `live.push`.

## The device
Six independent render contexts (`c1`..`c6`), each drawing the same lit torus spun by one v8 Task, each read back a different way. The v8 script counts frames per route, samples 64 cells per frame (content, change), logs every 2 s, and forwards the route picked by the `Route` menu to `live.push`.

| Route | Chain | Max | Live 13 | Push frame |
|---|---|---|---|---|
| world | `jit.world @output_matrix 1` | 75 fps | 77-85 fps, every frame lit and changing | yes, overlapping copies |
| world-late | same, created `@enable 0`, enabled by message at start | 75 fps | same | yes, overlapping copies |
| world+pass | world + `jit.gl.pass @fxname bloom` | 75 fps | same | yes, no visible bloom |
| node-tex2mat | `jit.gl.node @capture 1` -> `jit.gl.tex2mat 960 160` | 75 fps | same | yes, one clean image |
| asyncread | `jit.gl.asyncread` on the world | 75 fps | same | yes, overlapping copies |
| slab-blur | node capture -> 2x `jit.gl.slab cf.gaussian.2p.jxs` -> tex2mat | 75 fps | same | yes, blur visible |

Live CPU (Activity Monitor figure from `ps`) with all six contexts running: about 123% of one core; Push3 helper about 5%. Per-route cost is not separated yet.

## Findings
- All six routes produce frames inside Live 13 on the virtual Push. Use `jit.gl.node @capture 1` + `jit.gl.tex2mat` as the default route: it is the only one that gave a single clean image, and it is the one that carries a GPU effect chain (`jit.gl.slab`) to the screen.
- `jit.world @output_matrix 1` and `jit.gl.asyncread` captures show several overlapping copies of the moving torus in one frame, with an opaque erase colour (alpha 1). Cause not measured; avoid these routes for moving content until it is.
- `jit.gl.pass` does not stop output here, but the bloom does not show in the read-back matrix: `@output_matrix` appears to read the scene before the pass. For post effects, use the node + slab route.
- Not reproduced: in `2026-11-11-jitter-scenes-on-push.md` a late-enabled world and a world with a bloom pass gave no frames in Live. Here both work. Differences between the two devices: the first shared one context between two meshes and toggled the pass and meshes by message during the run; this one gives each route its own context and never toggles the pass. One probe rejects only that configuration, so the rule ("create jit.world with @enable 1") stays as a safe default, not a proven requirement.

## Not done
Per-route CPU, toggling the pass at runtime (the remaining difference from the first device), the cause of the overlapping copies, Push 3 hardware and standalone.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
