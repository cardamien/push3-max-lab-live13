# Drum Synth, Transient Shaper, rack expander and chain item on the Push screen (Live 13)

live_build: 13.0b25 | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run) | method: devices inserted with LOM `Track.insert_device`, shown with select_device and the Device button; jog wheel CC 70 (relative), press CC 94

Evidence: `../evidence/live13-probe/` (lom/*.txt, scripts/). The captured frames are not kept in this repository.

## Loading
`call("live_set tracks 5", "insert_device", "DrumSynth", 0)` and `("TransientShaper", 1)` worked (ids 533, 534). Names with a space ("Drum Synth") are split by v8 LiveAPI and refused as "Invalid syntax".

| Screen | Observed |
|---|---|
| Drum Synth, Main bank | Sound Type "Kick" with a kick-drum icon under it, Kick Model "Kick 80>", Transpose / Decay / Color with small values over a waveform drawn across slots 3-5, Click and Volume with dials |
| Drum Synth bank list | Banks Main, Modulation |
| Drum Synth, Modulation | Same left half; Timbre Mod and Vol Mod each with a "Velo / Slide" source selector above them |
| Transient Shaper | Attack, Sustain, an Att/Sus meter pair with a +24..-24 scale over slots 3, Soft Clip On, Dry/Wet, Filter Type |
| Transient Shaper banks | Main, Sidechain |
| Instrument Rack | Device list: "Instrument R" followed by a ">" expander, then chain device, Simpler, Max devices, "+" at the end |
| Hold the rack's upper button | Chains on the lower buttons (0 first chain, second chain, +) and "Edit" top right |
| Jog +1 | Expander highlighted |
| Jog +2 | Chain item selected: chain list (0 first chain, second chain, +), Volume, Pan, On/Off, Solo |
| Jog press on the expander | Rack content collapsed: chain and Simpler leave the list, icon becomes a down chevron |
| Jog to a device and press | Opens that device's bank list ("Main") |

## Not observed
- Macro item and rack macro page images (only the plain Macro 1-8 page with "To map a Macro..." appeared; the rack has no mapped macros).
- Flicker fix when switching between devices with visualisations: not testable with single frame captures; not attempted.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
