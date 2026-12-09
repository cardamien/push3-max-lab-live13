# Custom Layouts: how they are built and stored (Live 13 + Push 13 beta)

live_build: 13.0b25 | date: 2026-11-11 | status: new (set file and Push behaviour confirmed by run) | method: a Live 13 set saved with one Fader element and read back; a hand-edited set; LOM console; evidence in `../evidence/live13-custom-layout/`

## Where a custom layout lives
Two places, both inside the .als:
1. **Geometry, in the Song's `ViewData` JSON string:**
   `<ViewData Value='{"custom_layouts": [{"index": 0, "items": [{"x": 3, "y": 0, "width": 1, "height": 4, "component": "fader", "momentary": false, "targets": []}]}]}' />`
   Item fields: `x`, `y` (pad column 0-7, row 0-7 from the top), `width`, `height`, `component` (`fader`, `pad`, `xyz`, `session`, `instrument`), `momentary` (Pad behaviour Switch/Press), `targets`.
2. **Parameter mappings, in `<PushData><CustomLayouts>`:**
   `<CustomLayout Id="0" Index="0"><Mappings><CustomLayoutMapping Id="0" Identifier="3:0" Target="Filter Type" Axis=""><Owner><PointeeId Value="139148" /></Owner></CustomLayoutMapping></Mappings></CustomLayout>`
   `Identifier` = "x:y" of the element, `Target` = parameter name, `Axis` = "", x, y or z (XYZ), `Owner` = the device's `Pointee Id` in the same file.
- Each track's own `ViewData` keeps its selected Push note layout (`"push-selected-note-mode": "play" | "sequence" | "split_melodic_sequencer" | "macro_variations" ...`).

## Can we design one on the laptop?
- **By editing the set file: yes, confirmed by run.** I added a second layout by hand to the saved set (`authored-viewdata.xml`, `authored-pushdata.xml`): index 1 with two faders at x 0 and 1 (y 4, height 4) and a 4x4 Session block at x 4, y 0, plus two `CustomLayoutMapping` entries (Identifier "0:4" Target "Alpha", "1:4" Target "Rate", Owner = the probe device's `Pointee Id` 138976). Live 13 opened the set without complaint; holding Layout showed "Custom", "Custom 2", "+"; "Custom Layout 2" could be selected; MPE slide 10 on the two fader pads set Alpha 0 and Rate 1, slide 100 set Alpha 245 and Rate 29; the Session block lit the top-right pads with clip colours. So a laptop tool can generate custom layouts and bind them to Max device parameters by name, as long as it knows the device's `Pointee Id` in that set. Not tested: XYZ axis entries, Pad elements with `momentary` true, more than 2 layouts, a set loaded on a standalone Push.
- **From a Max for Live device: no, as far as this build goes.**
  - From the LOM, `call live_set get_data` fails with "'Song' object has no attribute 'get_data'"; `info live_set` lists no such function, and no custom-layout object appears in `live_app` or the control surface.
  - The control surface's `pad_layout` (read-only, `set` refused) reports Sequencer and Sequencer + 32 correctly but reported "note.melodic.64_notes_and_macro_variations" while Push showed XYZ and Custom Layout.
  - The Max for Live bridge's LOM type list differs from Live 12 only by `max_num_chains` and `midi_clip_type` (string diff of the six bridge modules; the raw lists are not published).
- **Activating a custom layout from a device**: no route found (no LOM function, `pad_layout` read-only).

## Editor on Push (run)
Hold Layout in Note mode: top row "Custom" and "+", lower row the stock layouts. Upper button 1 selects "Custom Layout". Shift + empty pad opens the element editor: Element (XYZ, Session, Instrument, Fader, Pad; about 15 encoder ticks per item on the virtual encoder), Height, Width, Mapping (Auto/Custom), Add Mapping, Delete Map, Done; Pad has Behavior Switch/Press. Fader = width 1, height up to 4. Add Mapping, then touch any device encoder: "Fader -> Filter Type", Save: "Filter Type | <device name>".

## Playing a Fader or the Performance Mixer (run)
They need MPE input: a pad note on its own channel plus CC 74 slide (Push setup Expression = MPE). A plain channel-1 press does nothing.
- Custom Layout fader mapped to `Filter Type` (4 items): slide 0 / 64 / 127 gave 0 / 2 / 3 on both its bottom and top pad.
- Performance Mixer (Session pads CC 51, then Layout): any lower-row pad of column 1 with slide 0 / 32 / 64 / 96 / 127 set track 1 volume to -inf / -41.1 / -15.4 / -2.8 / +0.016 dB, the same for all four rows.
- Why the row does not matter on the virtual Push: the real Push groups pads in its firmware (pad grouping modes: pad, column, row, all, drum sequencer, melodic step sequencer; set through SysEx command `26`, as in Live 12) and then reports slide across the group. The virtual Push does not emulate grouping, so each pad's slide spans the whole range.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
