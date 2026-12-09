# Step Sequencer clip view, 8-Row Sequencer and playheads (Live 13)

live_build: 13.0b25 | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run) | method: new MIDI track via LOM (`create_midi_track`), Clip mode on the virtual Push, clip fired via LOM, frames captured while playing

Evidence: `../evidence/live13-probe/` (lom/*.txt, scripts/). The captured frames are not kept in this repository.

| Step | Observed |
|---|---|
| Clip mode (CC 113) on the empty MIDI track | Two create buttons with new icons: "+ Notes Clip" and "+ Sequencer Clip" |
| Sequencer Clip (CC 103) | Sequencer clip view: Loop, Start 1.1.1, Length 4.0.0, step-count chooser 8 16 32 64 128, Groove Pool, Groove Swing 16th, then a framed row section: Row D4, Steps 12, Rate 1/16, Direction (arrow), Swing 0 %. Step grid of 12 columns x rows on screen; pads show the 8-Row Sequencer (rows 3-8 lit, selected row brighter) |
| LOM on that clip | `midi_clip_type` = 1, length 12 |
| Pads (0,2) (4,2) (2,3) (6,4) | Steps added: pad colour 65 on those pads, step cells on screen |
| Clip fired, playing | Green playhead column across the rows; pads show the playhead column (126) |
| Selected row: Steps 12 -> 11, Direction changed | That row's playhead runs at a different position from the other rows (two playheads on screen at once); Direction shows a left arrow |
| Direction turned further | Icon changes to a two-way (ping-pong) arrow; two more steps left it unchanged |

The label-and-value-on-one-line cells (Start 1.1.1, Steps 12, Rate 1/16) are new in this view; no Live 12 clip view was captured as a control.

## Open
- Which Direction values exist after ping-pong (encoder stopped changing it in this run).
- A Live 12 Notes clip frame as a control for the one-line cells.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
