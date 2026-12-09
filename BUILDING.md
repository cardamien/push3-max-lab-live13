# Building a Max for Live device that works on Push 3

From an idea to a finished device with its own Push 3 screen, step by step. Every step ends with a check; do not start the next step while a check fails.

## How it works

Building a Push device is like fitting out a stall in a market that Live runs. Live owns the building: it puts your device's controls on the eight encoders in pages called banks, writes each control's name, value and dial on the screen, and keeps its own signs (the device chain on top, the track list at the bottom) in place. You decide which controls go on which page, what the empty spaces of the screen show, and what the encoders, jog wheel and buttons do while the user is at your stall. When the user walks away, you hand everything back. Most of the work is not the picture: it is choosing the controls, naming them well, saving the pages inside the device, and checking that nothing goes wrong in Live's log.

## Before you start

- **Versions.** Drawing on the Push screen needs **Live 13 public beta, Max 9.2.x and the Push 3 beta firmware** (tested Live 13.0b25 to 13.0b28, Push firmware 13.0b25). The calls that hide Live's dials and say which device and bank the Push shows exist only in Live 13. See "Versions" in [`CONTRIBUTING.md`](CONTRIBUTING.md).
- **What to read.** [`guides/how-live-talks-to-push.md`](guides/how-live-talks-to-push.md) for the big picture; "The Push look" at the top of [`guides/design-rules.md`](guides/design-rules.md#the-push-look) for the rules every screen follows; [`recipes/`](recipes/) for complete code for one job each (dial through menus and pages, Add to Matrix, hiding Live's dials, double tap, jog wheel, saved Push banks, grabbing and releasing encoders).
- **What you need.** A Mac with Live 13 beta and Max 9.2.x. A Push 3 is not needed until step 7: the [virtual Push](https://github.com/cardamien/virtual-push) runs Live's own Push software with no hardware.
- **Rule of evidence.** State nothing about the Push you have not run. Results from the virtual Push are provisional until checked on a real Push 3 ([finding](guides/screen-drawing.md#treat-virtual-push-screen-and-timing-results-as-provisional-until-re-checked-on-real-hardware), observed).

## 1. Write the parameter table first

List every control before drawing anything: one row each with its long name, short name (what the Push prints over the encoder), range and unit, default, what it does, and which bank and slot it sits in (eight slots a bank). Mark which controls are switches or menus (quantized) and which are continuous.

Why: the table decides the banks, the screen and the Info View text in one go, and most Push problems are naming and bank problems. The Push picks the widget for each parameter (dial, text list or icon list) from whether it is quantized and from exact parameter names ([widgets](guides/design-rules.md#push-3-parameter-widgets-dial-text-list-or-icon-list-chosen-by-is_quantized-and-exact-names), tested 2026-10-29); a quantized parameter needs about 16 encoder detents per item ([detents](guides/banks-and-parameters.md#push-3-quantized-parameters-need-about-16-encoder-detents-per-item), Live 13.0b25, observed).

Check:
- every short name is unique and readable on its own ("A Length", not "Length" twice), and short enough not to be cut ([short names](guides/design-rules.md#keep-push-control-names-and-unit-suffixes-short-to-avoid-header-truncation), observed; [unique long names](guides/banks-and-parameters.md#refuse-duplicate-control-long-names-so-the-push-shows-the-right-parameter), tested);
- every bank holds the controls a player needs together, no more than eight.

## 2. Start from the template

Copy [`templates/push-device/`](templates/push-device/) and rename it as its README says. It holds a device built in Max from real `live.*` objects, a v8 script that already finds the Push, draws on its screen and cleans up, saved Push banks, and Info View text on every control.

Build the device in Max, from the copied `.amxd`. Do not write or edit the `.amxd` file as text: Max and Live check and cache it in ways a text edit breaks silently ([freezing and caching](guides/controls-and-live-api.md#freezing-reloading-and-verifying-m4l-and-gen-devices-what-max-and-live-cache-and-what-fails-silently), tested).

Check: the copy opens in Live 13 on an empty track with nothing in Max's console or Live's log (step 8 says how to read both).

## 3. Make the controls

Add one `live.*` object per row of the table, with its long name, short name, range, unit and initial value.

Give every control its **Info View text**: set `annotation_name` (the title) and `annotation` (what it does, its range and unit, how it interacts with other controls) so Live's Info View explains it when the mouse is over it. These are attributes of the `live.*` objects in Max's reference; `live.meter~` takes `annotation` only as a box attribute, and an object that is not a parameter (such as `live.adsrui`) takes none, so put the text on the controls that carry its values. Write the text in your own words; for a model of existing gear, read the original's manual first and name it in your README. Not measured on the Push: this is a Live feature, required here so the device explains itself.

Check: every `live.*` control has both attributes set (the checker in step 9 reads them).

## 4. Save the Push banks inside the device

Write the banks from the table into the device (`parameterbanks`, saved in the `.amxd`), even when the device rewrites its banks at run time with `live.banks`. Saved banks are what the Push loads with the device, and Push automation needs them. Devices with no saved banks fell back to Live's alphabetical default pages in about 4 of 9 loads; Ableton's Looplet, which saves its banks, loaded right 9 of 9 times ([default banks](guides/banks-and-parameters.md#push-3-keeps-lives-default-banks-when-livebanks-edits-arrive-after-it-takes-up-the-device), Live 13.0b25, virtual and tethered Push, tested). The recipe is in [`recipes/`](recipes/); the example device is [`devices/banks/`](devices/banks/).

- Remove the extra empty bank Live adds after a single bank, and keep the bank names fixed while the device is shown ([`guides/banks-and-parameters.md`](guides/banks-and-parameters.md)).
- A device cannot select an arbitrary bank; never call `Device.store_chosen_bank` (it crashed Live 12.4.15, 13.0b26 and 13.0b28). It can jump the Push to its last bank, never back ([jump to the last bank](guides/banks-and-parameters.md#a-device-can-jump-the-push-to-its-last-bank-but-never-back), Live 13.0b28, virtual Push, tested).

Check: read `parameterbanks` from the saved `.amxd` and confirm every bank names real parameters ([read the saved banks](guides/banks-and-parameters.md#check-a-devices-saved-push-banks-by-reading-parameterbanks-from-the-amxd), Live 13.0b25 and 13.0b26, tested). Then load the device at least 9 times on fresh empty tracks, never by replacing a device already there, and see the device's own banks each time ([fresh tracks](guides/banks-and-parameters.md#repeat-push-bank-load-tests-on-fresh-empty-tracks-instead-of-replacing-a-device-already-on-the-track), observed).

## 5. Design the two Push views

Every Push device has two views, and both are designed and tested:

- **Unfocused** (the device is selected): the view for playing. Encoders only (turns, touches, taps, double taps); Live keeps its top row (device chain) and bottom row (track list), the upper display buttons and the jog wheel. Draw only between those rows, y 23-140.
- **Focused** (the display button above the device is pressed): the full view. The whole screen, the upper display buttons and the jog wheel are the device's while it stays focused.

Follow "The Push look" in [`guides/design-rules.md`](guides/design-rules.md#the-push-look) and the device patterns after it (jog wheel, the three kinds of item, one level deep, dimming, double tap). Pick a pattern that exists before inventing one.

Check: a drawing of both views, made from the real screen geometry ([`guides/screen-drawing.md`](guides/screen-drawing.md)), with every encoder named in every view.

## 6. Draw on the Push screen

One v8 script owns the picture: it builds a 960 x 160 frame and sends it to `live.push` with `jit_matrix <name>`, at most 30 new frames a second ([the route](guides/screen-drawing.md#custom-push-3-screen-pictures-from-a-max-for-live-device-livepush-jit_matrix-rate-cap-screen-map-and-host-pull-mechanism), Live 12.4.15 and 13.0b25, tested). The template's script already does this; [`recipes/`](recipes/) adds the controls (grabbing and releasing encoders, the jog wheel, hiding Live's dials, double tap).

- Grab a control only while the device needs it, and release every grab when the Push shows another device, when the device loses focus (jog wheel and upper buttons) and when the device is deleted ([`guides/controls-and-live-api.md`](guides/controls-and-live-api.md)).
- On deletion: stop every timer, release grabs, and send one all-zero frame. Make no LiveAPI call in the last ~50 ms before `notifydeleted`; observe `view_state` instead of polling from a timer ([delete safely](guides/controls-and-live-api.md#never-call-liveapi-from-a-v8-task-while-live-may-delete-the-device-observe-view_state-instead), Live 13.0b26, virtual Push, tested).
- Guard every LiveAPI call against an object that is not set: with the device open in Max's editor, unguarded calls flooded Live's log at about 1,000 lines a minute ([editor flood](guides/controls-and-live-api.md#v8liveapi-floods-get-no-valid-object-set-when-the-device-is-open-in-maxs-editor), observed).

Check: on the virtual Push, both views look as drawn, and a focused view keeps one equal margin on all four edges, measured on the captured frame: capture it with `python3 tools/capture/shotnow.py <name>`, find the first and last lit row and column, and compare the four distances ([margins](guides/screen-drawing.md#measure-push-screen-margins-on-the-rendered-frame-not-in-the-drawing-code), tested).

## 7. Test: virtual Push, then tethered, then standalone

Test in this order, and record the Live, Max and Push versions of each run.

1. **Virtual Push** (no hardware): run it as [`guides/testing.md`](guides/testing.md) says ("Recipes"), in a real Live set of several tracks with devices before and after yours, not a bare test set ([real set](guides/testing.md#judge-a-push-ui-in-a-real-multi-track-live-set-not-a-bare-patcher), observed). Check every change on the running virtual Push, not on a drawing, and confirm each control really moved its parameter ([verify on the rig](guides/testing.md#verify-push-ui-changes-on-the-running-virtual-push-never-on-a-sketch), observed).
2. **Tethered Push 3** (the Push plugged into the Mac): check what the virtual Push cannot prove: display timing, exact pixel colours and touch.
3. **Push 3 standalone** (the Push running Live by itself): send the device as [`guides/standalone.md`](guides/standalone.md) says. A frozen device carries its scripts ([deploy](guides/standalone.md#deploy-a-device-to-push-3-standalone-by-freezing-it-in-live-and-using-places--push--connect), inferred); an unfrozen device needs every file it opens by name uploaded beside it, abstractions included ([unfrozen upload](guides/standalone.md#deploy-a-device-to-push-3-standalone-by-freezing-it-in-live-and-using-places--push--connect), tested 2026-11-23). If it fails to load, read the Push's Live log for `Message from Max: mfl_device` lines ([Push log](guides/standalone.md#read-the-pushs-live-log-for-message-from-max-mfl_device-errors-when-a-device-fails-to-load), observed). Compiled externals need a Linux build for the Push: [`guides/porting-to-externals.md`](guides/porting-to-externals.md).

Check: each stage passes steps 4 to 8 again.

## 8. No errors in the console or Live's log, in any state

A device is not working while it writes any error or warning to Max's console or to Live's log (`~/Library/Preferences/Ableton/Live <version>/Log.txt`: lines that start "Message from Max", and MxDCore errors). Read the log over each state; do not assume a quiet state. A single burst counts.

States to go through: loading the device; playing; turning every control; the unfocused and the focused Push view; switching the Push to another device and back; opening the device in Max's editor and closing it again (the reload can write a burst of errors); deleting the device.

Check: note the log's length before each state and read only the new lines after it; zero new error or warning lines, and Max's console empty.

## 9. Run the device checker

Run [`tools/check-device/`](tools/check-device/) on the device file as its README says. It checks what a script can read from the `.amxd` (saved banks, Info View text and the rest it lists) and lists the steps that need Live by hand.

Check: the checker passes. A failing line is a failure, not a note; never run it with its errors hidden.

## Release checklist

- [ ] Parameter table written; every short name unique and short (step 1).
- [ ] Built from the template in Max, not edited as text (step 2).
- [ ] Info View text on every control (step 3).
- [ ] Push banks saved in the device and seen on 9 of 9 fresh loads (step 4).
- [ ] Both views drawn and tested; focused margins equal on the captured frame (steps 5 and 6).
- [ ] Every grab released on another device, on focus loss and on deletion (step 6).
- [ ] Tested on the virtual Push, tethered, and standalone if the device must run there (step 7).
- [ ] Zero errors and warnings in Max's console and Live's log in every state of step 8.
- [ ] [`tools/check-device/`](tools/check-device/) passes (step 9).
- [ ] The device frozen for distribution, so its scripts travel inside it.
- [ ] A README with what the device does, its controls, a plain-language "How it works", its known limitations, and the exact Live, Max and Push versions it was tested on ([state the versions](guides/testing.md#state-the-exact-live-and-push-versions-a-device-is-tested-on-in-its-manual-readme-changelog-and-about-box), Live 13.0b25, observed).

## Going further

- Complete code for one job each: [`recipes/`](recipes/).
- Example devices, one technique each: [`devices/`](devices/).
- A compiled external (C or C++) instead of Max objects or gen~, with builds for Mac, Windows and Push 3 standalone: [`guides/porting-to-externals.md`](guides/porting-to-externals.md).
- Every finding behind these steps, with its versions and confidence: [`guides/`](guides/).
