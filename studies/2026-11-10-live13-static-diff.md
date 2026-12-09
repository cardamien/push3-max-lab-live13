# Static diff: Live 12.4.16 vs Live 13.0b25 (Push 3 helper and App-Resources)

live_build: 13.0b25 (2026-11-03) vs 12.4.16 | push_fw: not tested (no hardware) | date: 2026-11-10 | method: file lists and `strings` only, nothing run | status: docs-only (not yet confirmed by running)

## Push 3 helper (Helpers/Push3.app), its bundled Python package
- 421 -> 446 Python files (29 added, 4 removed). The package is still named `Push2`; there is no `Push3` package.
- Same `/api/v1` string count (27) and no difference in the helper's command-line option or IPC channel strings: the socket and web-route surface looks unchanged (strings only, not confirmed).
- New modules, by theme (behaviour not read): custom layouts; step sequencing and MIDI clip screens; new devices (drum synth, transient shaper, clipper); UI widgets (fader, page selector, paginator).
- The old step sequencer module was split into several step-sequencer modules.

## App-Resources (Live app)
- The Push 2 MIDI Remote Script folder is no longer present in App-Resources (the Push 3 helper bundle still carries its own copy).
- Core Library reorganised: Racks -> Presets; Grooves and Tunings -> Utilities; Devices folder removed; new Samples/Legacy Samples.
- Bundled Python: `future` 0.18.3 -> 1.0.0.
- New assets include drum synth images (kick, snare, hihat, clap, cymbal, tom, rim, percussion, fx), rack macro pages 1-4, play-direction icons.

## Impact on the Live 12 findings (to be tested)
- Banks and paging: re-test.
- Pad layouts and layout button (custom layouts are new): re-test; likely new behaviour. Done in [the pad layout cycle](2026-11-10-pad-layout-cycle.md).
- Step sequencer and pad MPE notes: step sequencing was reworked; re-test.
- Virtual Push: its helper copy is patched per Live version, so it must be rebuilt from the Live 13 helper before any test.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
