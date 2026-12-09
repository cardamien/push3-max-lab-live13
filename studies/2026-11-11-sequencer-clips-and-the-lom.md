# Sequencer clips and the LOM (Live 13)

live_build: 13.0b25 | date: 2026-11-11 | status: new (confirmed by run) | method: LOM console of a probe device, virtual Push (Clip mode CC 113, Sequencer Clip CC 103, Convert CC 35), Live window capture; evidence in `../evidence/live13-seq-lom/`

| Test | Result |
|---|---|
| `midi_clip_type` on a notes clip made with `create_clip` | 0 |
| `midi_clip_type` on a sequencer clip made on Push | 1 (length 12 beats in a 3/4 set, 12 steps per row) |
| `set midi_clip_type 1` on a notes clip | refused with "Invalid syntax", the same error as setting the read-only `is_midi_clip`; value stays 0. Read-only. |
| LOM members of a sequencer clip vs a notes clip (`info`) | identical: no step, row, rate, direction or swing property or function |
| 4 steps added on Push pads, then `get_all_notes_extended` and `get_notes_extended` | `{"notes": []}`: steps are not visible as notes |
| `add_new_notes` (2 notes) into the sequencer clip | accepted and readable back through the LOM, but not shown as steps on Push or in Live's step view (a capture of Live's window shows only the 4 Push steps) |
| Convert (Push) to Notes Clip | `midi_clip_type` 0; the 4 steps become notes, each 12-step row (3 beats) repeated over the 12-beat clip (16 notes); the 2 LOM-written notes are gone |

Meaning for Max for Live: a device can tell a sequencer clip apart but cannot read or write its steps; notes written through the LOM into a sequencer clip are hidden and lost on Convert. Whether those hidden notes play was not tested.

Live's own clip view: Steps and Envelopes tabs, rows named by pitch (D4 A#3 A3 F3 E3 D3 in D Hirajoshi), per-row Steps, Rate, Dir, Swing; bottom lane selectors Velocity, Offset, Length, Repeat.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
