# Changelog

All notable changes to this repository, newest first. Dates are when the work was committed.

## 2026-12-10: where Push's sample browser opens for a Max device

- [`guides/samples-from-push.md`](guides/samples-from-push.md): 2 new findings. Sample mode opens in the folder the device was loaded from, so ship the samples there (subfolders, the parent fallback, load route, survival across duplicate, Rack chain and set reopen). In Device mode a sample beside the device replaces the device with a Simpler. A fifth step in "Make it work".
- Correction: "Expect the root of the browser in Sample mode" (2026-12-09) holds only for the first switch on a device; later Browse presses open in the device's folder.
- New study [`studies/2026-12-10-push-sample-browser-location.md`](studies/2026-12-10-push-sample-browser-location.md): the folder layouts, routes and states tested.
- Follow-up the same day: a subfolder does not stop a Device-mode pick from replacing the device (finding now tested); new finding: in a Drum Rack pad Push shows the pad's drum browser and a pick replaces the device; the `live.drop` sends its saved file again when the set is reopened.

## 2026-12-09: samples from Push's browser (Live 13.0b30)

- New guide [`guides/samples-from-push.md`](guides/samples-from-push.md): a Max for Live device with a `live.drop` (Parameter Mode Enable on) gets Push's sample browser, and the picked file arrives as a normal drop. 10 findings: the trigger, what does not count, placement, device types, read at load, several drops, what the device receives, what Push shows, the browser API, Live 12.4.16.
- New study [`studies/2026-12-09-push-file-drop.md`](studies/2026-12-09-push-file-drop.md): the 22 test devices and the results table.

## 2026-12-09: companion tools folder

- `companion-tools/` points to the three tool repositories (virtual-push, live13cli, max9cli) and says what each is used for here.

## 2026-12-08: public edition and findings from 2 to 4 December

- This repository replaces the earlier public `push3-max-lab`.
- Removed material that is Cycling '74's or Ableton's, or paraphrases it: two recordings that show Max example models, the table of Jitter help-patch recipes, the two lists of Live's internal class names, and an excerpt of a Live set file. Studies and guides say where a result used one of them. Added the Airwindows licence text next to its code.
- The README links the companion tools: [virtual-push](https://github.com/cardamien/virtual-push), [max9cli](https://github.com/cardamien/max9cli) and [live13cli](https://github.com/cardamien/live13cli).
- The virtual Push moved to its own repository, [cardamien/virtual-push](https://github.com/cardamien/virtual-push), rebuilt for Live 13 Beta. Its old copy here is removed; guides, recipes and tools link there.
- 51 new findings from work on 2 to 4 December 2026, mostly on Live 13 Beta and Push 3 standalone:
  - `guides/screen-drawing.md`: 10, such as frame and query costs, the full-width layout with a 4 px margin (beside the 18 px margin findings, each for its own face type), music signs in Ableton Sans, and showing Push screens at native size.
  - `guides/controls-and-live-api.md`: 11, such as acting on a screen button's press, the 'Sync' list name crash, Shift + Capture for a custom mode, pad takeover as a temporary mode, and Simpler rather than Drum Sampler for loading a sample from a device.
  - `guides/banks-and-parameters.md` and `guides/design-rules.md`: 14, such as eight banks at most, a first bank named Main, a dozen pages for very large parameter sets, and the double refresh after a scripted bank switch.
  - `guides/standalone.md` and `guides/testing.md`: 16, such as Wi-Fi over UDP from a device, one self-contained folder per device, no Max search path on the Push, a hands-off test pass of about 6 s, and subtracting the test rig's own CPU cost.
- Edited for publication: findings that rested only on reading Live's code were removed or cut back to what a run proved; studies keep their results and end with a dated note; other developers' and unreleased devices are described generically; private paths and notes are gone.
- Removed: copies of Ableton's release notes (link Ableton's pages instead) and a disassembly listing.
- `AGENTS.md` is now `CONTRIBUTING.md`. `tools/check-repo.py` also refuses private network addresses and the words in an untracked `.leak-words` file.

## 2026-12-01: testing on Push 3 standalone without touching it

- `recipes/test-entry.md`: a test entry so a script can play a device's Push controls on a real Push 3 (the Push's own knobs cannot be driven from outside).
- `templates/push-device/`: first run on a real Push 3 standalone.

- `studies/2026-12-01-push-bridge-and-remote-testing.md`: a monitoring device, the Push's screenshot route and a user Remote Script together let a computer load, play and read a device on a Push 3 in Standalone Mode.
- `guides/standalone.md`: new findings: load any device with your own Remote Script; read the screen with `GET /api/v1/screenshot` on Push software 13.0b26 (it answered 404 on 2.4.15); Linux facts a v8 device can read. **Correction:** the battery is readable from a device with `send_receive_sysex` `0x3A` (the 2026-11-15 finding said it was not).
- `guides/controls-and-live-api.md`: watch Push controls without grabbing them; `insert_device` takes Live's own device names only.
- `guides/hardware-and-sysex.md`, `guides/testing.md`: battery correction and the hands-off test route.

## 2026-11-28: the build guide

- `BUILDING.md`: from an idea to a finished Push 3 device in nine steps, each with its check (parameter table, template, Info View text, saved Push banks, two views, drawing, virtual then tethered then standalone tests, no errors in Max's console or Live's log in any state, the device checker), and a release checklist.
- `AGENTS.md` opens by sending device builders to `BUILDING.md`.
- `guides/design-rules.md` opens with "The Push look": 13 rules, each with its versions, confidence and the finding that proves it. No finding was removed.
- `recipes/`: one file per Push 3 job, each with what it does in plain words, the versions it was measured on and its confidence, the code as it ran, pitfalls and the example device: saved Push banks, hiding Live's dials, a dial through menus and pages, double tap, Add to Matrix, the jog wheel, encoder grab and release. `recipes/README.md` holds the shared start-up and Push lookup code and the rules every recipe follows. None checked on a real Push 3.
- `guides/porting-to-externals.md`: when to port DSP code to a compiled external rather than gen~, the method (answer key from the original source, control scripts, one proven slice before parallel work, documented deviations only for undefined behaviour), two-stage verification (tolerance 0 at the native rate, an ideal resampler at other rates), the source layout to copy, builds for Mac `.mxo`, Windows `.mxe64` and Push 3 `.mxl_x86_64`, freezing and sending to the Push, limits and licences.
- `templates/push-device/`: a small audio effect to copy for a new Push 3 device: four `live.dial` controls with Info View text, a Push bank saved inside the device, and one v8 script that draws a picture on the Push screen beside Live's dials (Live 13). README with how to copy, rename and change it.
- `tools/check-device/`: `check_device.py` reads a `.amxd` and checks saved Push banks, Info View text, parameter names and initial values, the 169 pt face and development leftovers; it prints the steps that need Live and reads Live's `Log.txt` before and after them (`--log-mark`, `--log-since`).

## 2026-11-27: sound-pictures, double-tap and banks examples

- Three example devices with their GIFs in the root README: `devices/sound-pictures/`, `devices/double-tap/`, `devices/banks/`. Each checked on the virtual Push with Live 13.0b28; not on a real Push 3.

## 2026-11-27: custom-knobs example

- `devices/custom-knobs/`: draw your own knobs in place of Live's (Live 13), with a Style menu that shows every `request_view_state_change` option named on screen; GIF in the root README.

## 2026-11-27: screenshots only with devices

- Screenshots now live only in the example devices' `screens/` folders (one or two each, shown in their READMEs). The other 582 captures and the thumbnail gallery were removed; studies mark each reference. Videos stay in `evidence/`.

## 2026-11-27: four example devices

- `devices/` keeps four examples (viz-probe, orbit-demo, extras-bench, standalone-externals). The 14 test benches and probes were removed; guides and studies mark each reference to them.

## 2026-11-27: one branch

- The repository has a single branch, `main`, which now holds everything formerly on `live13-beta`; the other branches were removed.

## 2026-11-27: fixes from a blind test by a first-time reader

- `guides/controls-and-live-api.md`: worked example for hiding Live's drawing on one encoder (8-entry lists, positions left to right); the two ways to send `request_view_state_change` told apart (v8 JSON text, tested; `live.object` with a named dictionary, Looplet's route, not run by us).
- `guides/banks-and-parameters.md`: "a device cannot select a bank" corrected to "cannot select an arbitrary bank; can jump the Push to its last bank, never back", with its own finding; the fixed-bank-count rule names this exception.
- "How do I..." task indexes at the top of the screen-drawing and controls guides; recipes in `guides/testing.md`; `tools/capture/README.md`; capture scripts honour `USBFAKE_DIR` and `--help`.
- Virtual Push README covers Live 13; branch roles stated in README and AGENTS.md; "inferred" defined; repeated notes and doubled dates removed.
- `tools/check-repo.py` also checks backticked repo paths and same-page anchors.

## 2026-11-27: restructure

- Reorganised by subject: `guides/` (one per subject, every finding tagged with Live version, Push, date and confidence), `studies/` (dated investigations), `devices/`, `tools/`, `data/`, `evidence/`. The numbered `beta/` chapters and the old `screens/`, `hardware/`, `standalone/` and `docs/` pages were merged into the guides or moved to studies.
- Added `AGENTS.md`, folder indexes, READMEs for ten test devices, and `tools/check-repo.py`.
- Two evidence scripts now use `tools/capture/frame2png.py` instead of a path on one computer.

## 2026-11-27: Live 13 findings from 2026-11-12 to 2026-11-27

- Looplet study (`studies/2026-11-17-looplet.md`), Add to Matrix (`studies/2026-11-27-push-add-to-matrix.md`) with the MatrixProbe device.
- Findings on banks, screen drawing, controls and the Live 13 API, standalone, testing and design rules (now in `guides/`).
- Virtual Push: browser face (default), Live 13 support, helper rebuilt automatically when Live's version changes, measured frame rate 33-35 fps.
- Requirement stated everywhere: drawing needs Live 13 public beta, Max 9.2.x and the Push 3 beta firmware.

### Corrections
- Bank index: Live 12 gives a device no way to read which Push bank is shown; Live 13 does, through `view_state` `BankIndex`.
- Transparency: on Live 12.4.15 alpha seemed to fade the whole picture; on Live 13.0b25 the Push shows any pixel with alpha above 0 at full colour, so paint opaque black behind anti-aliased drawing.
- Virtual Push frame rate: 33-35 fps measured, not the 40-48 first stated.

## 2026-11-10 to 2026-11-11: Live 13 beta study

- Static diff of the Live 12.4.16 and 13.0b25 Push helpers, regression checks, layout names and the Layout button cycle.
- Runtime probes of the Live 13 Push API (`view_device`, `view_state`, `request_view_state_change`), custom knob visuals, custom layouts, the step sequencer clip view, sample loading.
- The Push screen guide for Live 13 with six test groups and example devices; Jitter scenes, GPU readback routes, video and 3D, web pages and every `jit.*` object on the Push screen.

## 2026-11-07 to 2026-11-09: first publication (Live 12.4.15)

- Virtual Push, custom Push screens with `live.push`, hardware tools (SysEx, LEDs, battery, User Mode), compiled externals on Push 3 standalone, the Push's web service, and how Live and Push talk to each other.
- Verified only with a tethered Push 3, Live 12.4.15 and Max 9.2.
