# Sample loading for a Max device, and what changed in the Max for Live bridge (Live 13)

live_build: 13.0b25 vs 12.4.16 | date: 2026-11-11 | status: unchanged (confirmed) | method: LOM `info` at runtime, comparison of the Max for Live bridge's LOM type lists between the two Live versions

- **No new way to load a sample into a custom Max device.** The Max for Live bridge's LOM type list differs from Live 12 only by two names: `max_num_chains` and `midi_clip_type` (string diff of the bridge modules; the raw lists are not published).
- `Simpler.replace_sample` exists in both versions and is the existing technique; `Sample` gains nothing (functions: clear_slices, gain_display_string, insert_slice, move_slice, remove_slice, reset_slices).
- Drum Sampler (inserted with `insert_device "DrumSampler"`): no `sample` child, no `replace_sample`; only `gain` beyond the Device base.
- `Application.View` functions unchanged (`toggle_browse` still the only browser entry); no Browser object in the LOM.
- So the options stay: `buffer~ replace <path>` from the device's own UI (drop or file menu), `replace_sample` on a Simpler, or the Simpler mail-slot pattern for Push's browser.

Other runtime LOM checks:
- `insert_device` takes names without spaces (`DrumSampler`, `DrumSynth`, `TransientShaper`); `DrumCell` and names with spaces fail with "Invalid syntax".
- `RackDevice` lists `max_num_chains` (new name in LomTypes).
- 32 Macros: `add_macro` called 30 times on an Instrument Rack raised `visible_macro_count` from 8 to 32; the parameter list stayed 37 long before and after (the 32 macro parameters exist whether visible or not).
- `insert_device` with `MidSideRack`, `MultibandRack`, `AudioEffectRack`, `MidiEffectRack` inserted nothing (returned 1, no device); racks could not be created this way.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
