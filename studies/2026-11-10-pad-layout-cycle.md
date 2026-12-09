# Layout button cycle on Live 13.0b25 vs Live 12.4.16 (virtual Push, empty MIDI track)

live_build: 13.0b25 vs 12.4.16 | push_fw: virtual | date: 2026-11-10 | status: changed (ran once each, one track, no device or clip; layout names not read from the screen)

Method: same rig steps and same script on both Live versions (virtual Push, no Max face; a probe script reading note-on velocities on the lit pad grid). Press the Layout button (CC 31) five times on Live 12 and six times on Live 13 and read the 8x8 grid after each press. Top row printed first. Values are LED palette indices: 6 = root, 122 = in-scale, 123 and 124 = faint lifts, 0 = unlit.

| Press | Live 12.4.16 | Live 13.0b25 |
|---|---|---|
| start | in-scale notes (root 6, scale 122) | same |
| 1 | top row unlit, rest notes (read 0.6 s after the press; looks like a transient, not a layout) | same |
| 2 | all pads 124 | all pads 124 |
| 3 | top 4 rows 124, bottom 4 rows notes (123) | same |
| 4 | top 4 rows unlit, bottom 4 rows notes (122) | top 4 rows 123, bottom 4 rows notes (122) |
| 5 | back to start (notes) | all pads unlit |
| 6 | not run | back to start (notes) |

Result: From the start state, Live 13 cycles through five states before returning, Live 12 through four, on the same kind of empty set. The Live 13 cycle has one extra state and a different fourth state: "top 4 rows 123 over notes" replaces the Live 12 "top 4 rows unlit", and "all unlit" is added. The 5-state count equals the count in the Live 12 note (64 Notes, + Macro Variations, Sequencer, Sequencer + 32, XYZ), but Live 12 gave four here, so the cycle depends on context (the Macro Variations entry needs a device). Which Live 13 state is which named layout is NOT established. The Push screen stayed on the empty-track view in all states, so it gave no names.

Caveats: single run each, the first press shows only a cleared top row, which I read as a transient (not confirmed); the Live 12 and 13 sets were whatever each Live opened at start; no hardware.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
