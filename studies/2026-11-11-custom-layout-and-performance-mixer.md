# Custom Layout, Fader element and Performance Mixer on the screen (Live 13)

live_build: 13.0b25 | push_fw: virtual | date: 2026-11-11 | status: new (screens confirmed by run; pad playing not confirmed) | method: probe13.py button/pad/encoder steps on the virtual Push, frames captured from frame.bin

Evidence: `../evidence/live13-probe/` (lom/*.txt, scripts/). The captured frames are not kept in this repository.

| Step | Observed |
|---|---|
| Note mode (CC 50), hold Layout (CC 31) | Top row "Custom" and "+"; lower row 64 Notes, Macro Variations, Sequencer, Sequencer + 32, XYZ. A Max device's request_view_state_change styles stay drawn under the menu |
| Hold Layout, press "+" (upper button 2, CC 103) | "Custom 2" added, notification "Custom Layout 2" with a page-dot row; all 64 pads dark |
| Shift + empty pad (0,7) | Element editor: Element list (XYZ, Session, Instrument, Fader, Pad), Height 4 Pads, Width 4 Pads, Mapping Auto/Custom, Delete, Done, yellow line "Element is overlapping, reposition or resize" |
| Encoder 1 (CC 71) | Steps through element types; needs about 15 relative ticks per item on the virtual encoder |
| Fader element | Width fixed at 1 Pad (greyed), Mapping Custom, "Add Mapping", "Delete Map", target "None" |
| Done while "overlapping" | Ignored |
| Press empty pad (3,0) | Fader moved to column 3, rows 0-3 (pad lights 122); warning gone, Done enabled |
| Add Mapping (CC 106) | Device view with "Press Save to exit mapping", "Fader -> Select a Parameter on Push" |
| Touch and turn encoder 1 on the probe device | "Fader -> Pr1" |
| Save (CC 82) | Editor shows mapping "Pr1 / probe device": a Custom Layout fader can target a Max for Live parameter |
| Done (CC 109) | Back to the device screen; nothing fader-specific is drawn on the display |
| Press fader pads (note on, poly and channel pressure, channel 1) | Pr1 did not move (1.488 before and after). Fader pads are lit by messages probe13.py does not decode (shown as "."). Not concluded: the virtual Push may not send what the fader expects |
| Session pads (CC 51), then Layout | Notification "Performance Mixer"; session overview shows only scene rows 1-4 active (5-8 dimmed); lower four pad rows lit by non-note messages |
| Press a lower pad in Performance Mixer | Track 1 volume unchanged (0.85). Same caveat as the fader |

## Open
- Fader and Performance Mixer pads: what input they need (MPE channel per pad and pressure is the likely candidate; untested).
- A Fader element is meant to show a widget somewhere; the display showed none during playing because playing did not work here.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
