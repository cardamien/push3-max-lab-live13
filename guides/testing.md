# Testing Push devices: the virtual Push and measurement methods

How the findings in this repo were measured, and how to test a Push device without guessing: the [virtual Push](https://github.com/cardamien/virtual-push) rig, screen captures from raw frames, margin checks, bank-load tests, headless face tests, hands-off tests on a real Push 3 and the traps met.

Versions: the rig ran Live 12.4.15 and Live 13 beta (13.0b25 to 13.0b28); its repository now starts Live 13 Beta by default. Results from the virtual Push are provisional until checked on a real Push 3.

## Recipes

- Test on a real Push 3 in Standalone Mode without touching it (Push software 13.0b26, 2026-12-01): upload the device's files through the Push's web service, load it with your own Remote Script running on the Push, read controls, view, CPU and battery from a monitoring device, read the screen with `GET /api/v1/screenshot`, remove the device again. One pass takes about 6 s. To play the device's own Push controls in such a test, give it a test entry ([`../recipes/test-entry.md`](../recipes/test-entry.md)). The Remote Script and the pass script are not published yet; the methods are described as findings in [`standalone.md`](standalone.md) (Remote Script, hands-off pass, pairing, screenshot route). Setup and limits: `../studies/2026-12-01-push-bridge-and-remote-testing.md`.
- Run the virtual Push: clone [virtual-push](https://github.com/cardamien/virtual-push) and run `./run.sh` in the clone. It starts Live 13 Beta (`/Applications/Ableton Live 13 Beta.app`) by default. Quit Live first; allow about a minute after Live opens. The browser face is at http://127.0.0.1:7477. The rig writes the Push screen to `$TMPDIR/virtual-push/frame.bin`, only when pixels change. Stop with Ctrl-C. Its README lists the other options.
- Screenshot of the Push screen: `python3 tools/capture/shotnow.py <name>` from the repo root, then open `<name>.png` (screenshot removed 2026-11-27).
- Did anything change between two frames: `python3 tools/capture/cropdiff.py a.bin b.bin [x0 x1]`.
- Video of the screen: `python3 tools/capture/recpush.py <seconds> out.mp4`.
- Pictures per second and drops: `python3 tools/capture/fpsmeter.py 5`, with a device on the Push that draws a 16-bit frame counter (the bench device used for the figures here is not in this repository).
- Bank tests: load the device at least 9 times on fresh empty tracks, never by replacing a device already there.
- Before trusting a log or a count in a shared Live set, see [Attribute errors in a shared Live set to their device](#attribute-errors-in-a-shared-live-set-to-their-device-by-removing-yours-and-re-running).

## At a glance

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists; **inferred** = concluded from other findings or from reading, not run. "not stated" means the evidence does not name a version; the work was done from 2026-11-12 to 2026-12-04, mostly on Live 13 beta. Push "virtual" means Live's own Push software driving the [virtual Push](https://github.com/cardamien/virtual-push), not the hardware.

| Finding | Live | Push | Recorded | Confidence |
|---|---|---|---|---|
| [Attribute errors in a shared Live set to their device by removing yours and re-running](#attribute-errors-in-a-shared-live-set-to-their-device-by-removing-yours-and-re-running) | 13.0b28 | virtual, standalone | 2026-12-04 | tested |
| [Capture Push face steps for a GIF: about 2 s each, about 155 KB for 1660 x 800](#capture-push-face-steps-for-a-gif-about-2-s-each-about-155-kb-for-1660-x-800) | not stated | virtual | 2026-11-27 | tested |
| [Check the selected track and target device before loading in a shared Live set](#check-the-selected-track-and-target-device-before-loading-in-a-shared-live-set) | not stated | not stated | 2026-12-01 | observed |
| [Confirm old Live and bridge processes exited before restarting the Push rig](#confirm-old-live-and-bridge-processes-exited-before-restarting-the-push-rig) | not stated | virtual, tethered | 2026-11-11 | observed |
| [Confirm stock Push behaviours on the virtual Push instead of trusting the manual](#confirm-stock-push-behaviours-on-the-virtual-push-instead-of-trusting-the-manual) | not stated | virtual | 2026-11-16 | observed |
| [Confirm the device's config was read before trusting exported Push frames](#confirm-the-devices-config-was-read-before-trusting-exported-push-frames) | not stated | not stated | 2026-12-01 | observed |
| [Diff a face's rendered lights against the server's light record after each mode or layout change](#diff-a-faces-rendered-lights-against-the-servers-light-record-after-each-mode-or-layout-change) | not stated | not stated | 2026-11-12 | tested |
| [Drive a takeover device on a real Push 3 through a test entry, and fake focus there too](#drive-a-takeover-device-on-a-real-push-3-through-a-test-entry-and-fake-focus-there-too) | 13.0.0 (Push 13.0b26), 13.0b28 | standalone | 2026-12-01 | tested |
| [Judge a Push UI in a real multi-track Live set, not a bare patcher](#judge-a-push-ui-in-a-real-multi-track-live-set-not-a-bare-patcher) | not stated | virtual | 2026-11-16 | observed |
| [Keep Push block bounds on identical integer lines so the margin checker passes](#keep-push-block-bounds-on-identical-integer-lines-so-the-margin-checker-passes) | not stated | not stated | 2026-11-16 | tested |
| [Latency budget for a browser-based face on the virtual Push display](#latency-budget-for-a-browser-based-face-on-the-virtual-push-display) | not stated | not stated | 2026-11-12 | tested |
| [Live starts the Push helper on its own, so also disable the helper for a quiet Live](#live-starts-the-push-helper-on-its-own-so-also-disable-the-helper-for-a-quiet-live) | not stated | not stated | 2026-11-12 | observed |
| [Load or hot-swap a device beside another device while the Push shows that track](#load-or-hot-swap-a-device-beside-another-device-while-the-push-shows-that-track) | not stated | not stated | 2026-12-01 | observed |
| [Mark Push 3 recipes unverified until they have run on real hardware](#mark-push-3-recipes-unverified-until-they-have-run-on-real-hardware) | not stated | not stated | 2026-11-28 | observed |
| [Match cached-image scaling before comparing Max and browser previews](#match-cached-image-scaling-before-comparing-max-and-browser-previews) | not stated | not stated | 2026-11-25 | observed |
| [Pad press reaches the virtual Push device in about 18 ms; budget 80 ms to audible](#pad-press-reaches-the-virtual-push-device-in-about-18-ms-budget-80-ms-to-audible) | not stated | virtual | 2026-11-30 | tested |
| [Probe an undocumented control's current behaviour before designing a gesture around it](#probe-an-undocumented-controls-current-behaviour-before-designing-a-gesture-around-it) | 13 beta (build not stated) | not stated | 2026-11-13 | tested |
| [Record a repeat count before claiming a double-tap gesture works](#record-a-repeat-count-before-claiming-a-double-tap-gesture-works) | 13.0b28 | not stated | 2026-11-28 | observed |
| [Replay the full cached light state to every newly connected client](#replay-the-full-cached-light-state-to-every-newly-connected-client) | not stated | not stated | 2026-11-12 | observed |
| [Round-trip every new virtual parameter both ways in Max before the hardware rig](#round-trip-every-new-virtual-parameter-both-ways-in-max-before-the-hardware-rig) | not stated | not stated | 2026-11-17 | tested |
| [Serve a virtual Push face from a separate browser over a bridge, not jweb or a compiled external](#serve-a-virtual-push-face-from-a-separate-browser-over-a-bridge-not-jweb-or-a-compiled-external) | not stated | virtual | 2026-11-12 | inferred |
| [Set image-analysis brightness thresholds below the dimmest feature being measured](#set-image-analysis-brightness-thresholds-below-the-dimmest-feature-being-measured) | not stated | not stated | 2026-11-12 | tested |
| [Start shared state producers late and lock fields read by two threads](#start-shared-state-producers-late-and-lock-fields-read-by-two-threads) | not stated | not stated | 2026-11-12 | observed |
| [State the exact Live and Push versions a device is tested on in its manual, README, changelog and About box](#state-the-exact-live-and-push-versions-a-device-is-tested-on-in-its-manual-readme-changelog-and-about-box) | 13.0b25 | not stated | 2026-11-23 | observed |
| [Test show and hide from a uniquely named temporary copy of the device](#test-show-and-hide-from-a-uniquely-named-temporary-copy-of-the-device) | not stated | not stated | 2026-11-27 | observed |
| [Verify Push UI changes on the running virtual Push, never on a sketch](#verify-push-ui-changes-on-the-running-virtual-push-never-on-a-sketch) | not stated | virtual | 2026-11-17 | observed |
| [Virtual Push helper renders at 33-35 fps, below the documented 40-48 fps](#virtual-push-helper-renders-at-33-35-fps-below-the-documented-40-48-fps) | not stated | virtual | 2026-11-12 | tested |
| [Virtual Push rig CPU use of 45-98% of one core is a defect to fix](#virtual-push-rig-cpu-use-of-45-98-of-one-core-is-a-defect-to-fix) | not stated | virtual | 2026-11-12 | observed |

## Findings

### Attribute errors in a shared Live set to their device by removing yours and re-running

Live: 13.0b28 | Push: virtual, standalone | recorded: 2026-12-04 | confidence: tested

A Live set that other people or sessions also use already writes errors to Live's log. Before you blame your device, show that the errors stop when it is gone.

#### Rules
- **Remove your device and re-run the release check when a shared Live set logs errors, because lines that persist come from another device.** [tested, 2026-11-27]
- **Record the shared set's existing log lines and the tail of Live's `Log.txt` before loading your device, then compare against that baseline.** Compare each line's timestamp with your device's first load time: some `RemoteScriptError` lines about `view_state` observers predated the work. [observed, 2026-11-27]
- **Delete the suspect device and change views on other devices before blaming it for `SendMessage error 9999`.** The same lines appeared with the device deleted, with an empty template device, and with `live.push` and `live.banks` removed. [tested, 2026-11-27]
- **Load a stock device the same way before blaming yours.** A stock Utility load showed the same 1-3 lines. A/B the suspect against an empty template, a stock example and a version with `live.push` and `live.banks` removed to separate your bug from a rig-wide fault. [tested, 2026-11-27]
- **Do not conclude from an empty-set run that your device wrote the lines.** MxDCore lines persist across set changes and only a restart clears them. [tested, 2026-11-27]
- **Relaunch Live with an empty set before the no-console-error check.** An inherited set can already log about 200 `SendMessage error 2` lines that fail the check whatever the device does. [observed, 2026-11-28]
- **Start a fresh Live instance or reload the device before counting per-device log errors,** because script reloads leave old listeners and muddy the before and after counts. [observed, 2026-12-01]

#### Evidence
- 2026-11-27, Live 13.0b28, shared set: a check of the custom-knobs example logged 4 lines; with it deleted, the same lines still appeared, and selecting two other devices and touching encoders logged 4 more. The same lines had been logged at 15:34, before it was first loaded.
- 2026-11-27: the empty template, and versions with `live.push` and `live.banks` removed, logged the same 9999 errors (2 on load, 4 per view switch) as every device on the rig.
- 2026-11-27: a first run in an empty set seemed to show the errors came from the device under test; after a restart, the fresh Live wrote none. That first reading was wrong.
- 2026-11-27: adding a track in the shared set already logged one MxDCore traceback of 11 lines from devices already there; a stock Utility load logged the same 1-3 lines.
- 2026-11-28: a set open at launch logged about 200 `SendMessage error 2` lines.
- 2026-12-02: 14 identical MxDCore "Bad parameter value" errors appeared in a run with the synthesizer device removed.

### Capture Push face steps for a GIF: about 2 s each, about 155 KB for 1660 x 800

Live: not stated | Push: virtual | recorded: 2026-11-27 | confidence: tested

#### Rules
- **Budget about 2 seconds per Push face capture when recording a stepped sequence, and about 155 KB for a 1660 x 800 GIF.** [tested, 2026-11-27]
- **Build a Push demo GIF by compositing the recorded 960 x 160 BGR565 screen frames over a headless-Chrome capture of the virtual Push face, and draw a ring on the touched encoder,** because the web face does not show encoder touches. [tested, 2026-11-27]

#### Evidence
- 2026-11-27: face capture "about 2 s each"; the full-resolution GIF (1660 x 800) came out at 155 KB.
- 2026-11-27: a composited demo GIF of 122 KB, with each step's first column checked in order.

### Check the selected track and target device before loading in a shared Live set

Live: not stated | Push: not stated | recorded: 2026-12-01 | confidence: observed

#### Rules
- **Verify the selected track and the target device immediately before loading or reloading in a shared Live,** because a moved selection replaced another session's device. [observed, 2026-12-01]
- **Give each concurrent device session its own Live instance.** Sharing one causes track accidents and forced the clean-run gate check to be skipped. [observed, 2026-12-01]

#### Evidence
- 2026-12-01: after a test that added and deleted a track, the selection had moved; the next fresh load replaced another session's synthesizer device. Live's Undo restored it after 38 undos.
- 2026-12-01: the clean-run gate check was skipped because Live was shared with another session, and another session had replaced a device on its test track for a few minutes, restored with Undo.

### Confirm old Live and bridge processes exited before restarting the Push rig

Live: not stated | Push: virtual, tethered | recorded: 2026-11-11 | confidence: observed

#### Rules
- **Kill the previous Live and bridge processes and verify they exited before starting the rig,** because overlapping shutdown cost several invalid runs. [observed, 2026-11-11]
- **Run only one virtual Push rig at a time and quit a leftover Live clone cleanly (`osascript` quit) before starting a CPU profile.** [observed, 2026-11-12]
- **Launch Live through the rig's own application path when restarting it,** because `open -b` starts a second copy. [observed, 2026-11-13]
- **When the rig launcher dies before its cleanup runs, restore the real Push 3's MIDI identity yourself** so the hardware does not keep the rig's identity. [observed, 2026-11-14]
- **Confirm a Push restart from its log uptime and per-minute CPU lines,** because the web service can keep reporting the old version. [observed, 2026-11-15]

#### Evidence
- 2026-11-10: rig restarts raced with the previous Live still shutting down, which cost several wasted runs; the stray processes were cleaned up.
- 2026-11-11: a copy of Live 13 Beta had run for 12 hours from the rig; the rule to run one rig at a time followed.
- 2026-11-12: `open -b` started a second copy of Live.
- 2026-11-13: the rig's launcher was killed (exit 137) before its cleanup, so the MIDI-identity restore was run by hand and reported success.
- 2026-11-14: the Push's log showed it up since a 13:05 restart with per-minute CPU lines continuing, while the web service still showed the old version.

### Confirm stock Push behaviours on the virtual Push instead of trusting the manual

Live: not stated | Push: virtual | recorded: 2026-11-16 | confidence: observed

#### Rules
- **Check each stock Push behaviour on the virtual Push before putting it in a guide,** because manual-derived claims are untested. [observed, 2026-11-16]

#### Evidence
- 2026-11-15: the guide's list of stock behaviours was set to be confirmed on the virtual Push, not taken from the manual alone (a working decision, no separate run).

### Confirm the device's config was read before trusting exported Push frames

Live: not stated | Push: not stated | recorded: 2026-12-01 | confidence: observed

#### Rules
- **Check the log that the device's config file was read and its mode switched on before capturing or trusting exported Push frames.** [observed, 2026-12-01]

#### Evidence
- 2026-12-01: an export showed the default demo content instead of the intended one, and the log had no sign that the config was read, so the mode never switched on.

### Diff a face's rendered lights against the server's light record after each mode or layout change

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested

#### Rules
- **Snapshot the server's light record and diff the client against it after each mode or Layout press,** so a stale or missing light is caught. [tested, 2026-11-12]
- **After reloading the device script, press a button or delay the light capture before diffing,** because the first frame after reload showed button 1 dark until a press. [observed, 2026-11-17]

#### Evidence
- 2026-11-11: the page's lights match the bridge's record exactly at every step: 171 of 171 lights, after Note mode and after each of 5 Layout presses.
- 2026-11-16: in the first frame after a script reload, button 1 was dark and lit as soon as a button was pressed. Whether the capture came too early or the light is missing after a reload was not settled.

### Drive a takeover device on a real Push 3 through a test entry, and fake focus there too

Live: 13.0.0 (Push 13.0b26), 13.0b28 | Push: standalone | recorded: 2026-12-01 | confidence: tested

#### Rules
- **Do not try to fake the Push's controls from the Mac or from Live.** The Push script runs in the Push helper process, not in Live, so a Live Remote Script cannot feed it. The control surface offers grab, release, `send_value`, `send_midi` and `request_view_state_change` but no input call, and `receive_value` on a control's id from a v8 `LiveAPI` was refused with an "Invalid arguments" error. [tested, 2026-12-01]
- **Give the device a test entry instead:** register each control's handler once in a table (and observe the control's `value`), add a `pushtest(dev, name, v)` function that calls the stored handler, and at load make a `[receive pushtest]` by scripting so the patch is unchanged. Another device sends with `messnamed`. Create the receive object from the v8 script at load so a Mac-side loop can drive every control without editing the patch. Details: [`../recipes/test-entry.md`](../recipes/test-entry.md). [tested, 2026-12-01]
- **Send encoder input as relative ticks** (1 to 63 up, 65 to 127 down, one message per tick) so thresholds behave as with a real turn. One device's list needed 4 ticks a step; 3 ticks changed nothing. [tested, 2026-12-01]
- **Add a test-only focus override to the entry,** because only the Push's display button sets focus and a Mac-side loop cannot press it. With the override (`1` to take focus, `-1` to hand it back), the device's focused view, jog wheel, press and nudge ran on the real Push, each screenshot as expected. [tested, 2026-12-01]
- **Verify real Push focus separately.** The override reaches only the device's half: Live's own layer stays unfocused and its knob names were drawn along the top of the page. [observed, 2026-12-01]
- **Drive encoders the device does not grab through the parameter with LiveAPI `set`.** They belong to Live: injecting them reaches only the device's own reaction (a rate stayed at 99 after +15 ticks). [tested, 2026-12-01]
- **Check the first hop once per device on the virtual Push:** the entry does not cover the hardware reaching the observer or Live's layer in a real focus. [inferred, 2026-12-01]

#### Evidence
- 2026-12-01, Push 3 standalone 13.0b26, a takeover device loaded remotely: encoder 1 +8 ticks moved the voice two steps; encoder 3 +20 moved a value from 25 to 45 %; encoder 4 +8 ticks changed a choice from 1 to 3; encoder 5 +30 changed brightness; encoder 2 +6 ticks rolled a random value. Each screenshot changed accordingly, and the device's log on the Push recorded `pushtest Track_Control_0 1`. The device check passed on Live 13.0b28.
- An earlier reading the same night, that `receive_value` returns 1 but changes nothing, was a bad test (the monitoring device could not address the control's id and called the surface instead).

### Judge a Push UI in a real multi-track Live set, not a bare patcher

Live: not stated | Push: virtual | recorded: 2026-11-16 | confidence: observed

#### Rules
- **Evaluate a Push device in a full 8-track Live set with effects before and after it on its track,** because a single-track test misses layout faults. [observed, 2026-11-16]
- **Capture every screen and menu in one contact-sheet tour whenever the Push UI changes,** because a 16-screen tour caught controls not under their knobs and unnamed knobs that spot checks missed. [observed, 2026-11-22]

#### Evidence
- 2026-11-15: an 8-track set running in Live 13 on the virtual Push showed three problems with a device's screen.
- 2026-11-21: all 16 screens of a tour were captured and reviewed; the tour found two gaps that were then recorded for fixing.

### Keep Push block bounds on identical integer lines so the margin checker passes

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: tested

#### Rules
- **Keep block bounds on identical integer lines,** because the margin checker compares exact edges and fails on a 1 px drift such as y 17 against 18. [tested, 2026-11-16]
- **Measure a block's edge from its text box, not the glyph bounds,** because round letters such as G and O overshoot the line by 1 px. [observed, 2026-11-16]

#### Evidence
- 2026-11-15: a margin run printed "margins: left 18 right 18 top [17, 18] bottom [18, 19] ... FAIL: margins or block lines differ".
- 2026-11-15: the letters G and O in a label dipped 1 px below the bottom margin line, so the label was raised by 1 px.

### Latency budget for a browser-based face on the virtual Push display

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested

#### Rules
- **Budget sub-millisecond painting and a few tens of milliseconds round trip for a local web face: under 1 ms per frame, 1.3 ms page to bridge, 31 ms for Live's Play light.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: each frame takes under 1 ms to paint; the page reaches the bridge in 1.3 ms (median of 20). After a real click on Play, Live's Play light answered 31 ms later.

### Live starts the Push helper on its own, so also disable the helper for a quiet Live

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: observed

#### Rules
- **Disable the Push helper as well as the bridge when measuring a quiet Live,** since Live starts the helper itself and it keeps rendering about 34 fps. [observed, 2026-11-12]

#### Evidence
- 2026-11-11: a run without the bridge still had screen traffic. Live started the helper anyway, and the helper kept rendering about 34 fps, so that run measured Live plus an idle helper.

### Load or hot-swap a device beside another device while the Push shows that track

Live: not stated | Push: not stated | recorded: 2026-12-01 | confidence: observed

#### Rules
- **Load or hot-swap the device beside another device while the Push shows that track,** because a clean release-gate run misses errors written in that state. [observed, 2026-12-01]
- **Expect two console errors when hot-swapping a device beside another while the Push shows that track, and fix the existing script first:** 4 of 5 swaps failed on the previous script too. [observed, 2026-12-01]

#### Evidence
- 2026-12-01: loading or hot-swapping a synthesizer device next to another device while the Push showed that track wrote two MxDCore errors, on 4 of 5 swaps; the gate's clean-Live check does not exercise this state.
- 2026-12-01: the previous script produced the same two errors, so the fault predates the change.

### Mark Push 3 recipes unverified until they have run on real hardware

Live: not stated | Push: not stated | recorded: 2026-11-28 | confidence: observed

#### Rules
- **Do not cite a Push 3 recipe as tested until it has been run on a real Push 3; keep it marked unverified.** [observed, 2026-11-28]

#### Evidence
- 2026-11-28: a set of seven recipes had not been checked on a real Push 3; on 2026-11-30 a compact-face script of 561 lines had never been run on the Push either.

### Match cached-image scaling before comparing Max and browser previews

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: observed

#### Rules
- **Match the scaling of cached Push-face images explicitly before comparing renders,** because Max and Chrome scale them about 0.5 to 1 px apart. [observed, 2026-11-25]

#### Evidence
- 2026-11-25: Max and a browser scaled a face's prepared pictures about half a pixel to one pixel apart; the Push face stayed at 2.42 (CPU) after the other fixes.

### Pad press reaches the virtual Push device in about 18 ms; budget 80 ms to audible

Live: not stated | Push: virtual | recorded: 2026-11-30 | confidence: tested

#### Rules
- **Budget about 80 ms from pad press to audible sound at typical buffer sizes,** from a measured 17.9 ms median pad-to-device latency on the virtual Push. To be confirmed on hardware. [tested, 2026-11-30]

#### Evidence
- 2026-11-30: 20 pad presses reached the device in 4.6 to 26.6 ms (median 17.9 ms) on the virtual Push.

### Probe an undocumented control's current behaviour before designing a gesture around it

Live: 13 beta (build not stated) | Push: not stated | recorded: 2026-11-13 | confidence: tested

#### Rules
- **Probe what an undocumented control already does in Live before designing a gesture around it,** because the control may already be in use. [tested, 2026-11-13]

#### Evidence
- 2026-11-12: probing the nudge control showed that Live 13 does use it, a little, so it is not completely free.

### Record a repeat count before claiming a double-tap gesture works

Live: 13.0b28 | Push: not stated | recorded: 2026-11-28 | confidence: observed

#### Rules
- **Record the repeat or click count when testing a double-tap capture,** so the result can rise above observed confidence. [observed, 2026-11-28]

#### Evidence
- 2026-11-28: the double-tap example device's row in a test list read "13.0b28, observed (no repeat count recorded)".

### Replay the full cached light state to every newly connected client

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: observed

#### Rules
- **Replay the full cached light state on each client connection,** because a fresh client otherwise waits for Live to resend it. [observed, 2026-11-12]

#### Evidence
- 2026-11-11: when a web face connected, the server logged that it resent 301 light states to it.

### Round-trip every new virtual parameter both ways in Max before the hardware rig

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: tested

#### Rules
- **Verify each new virtual parameter round-trips from Patch to Push and Push to Patch in Max before loading the device on the rig.** [tested, 2026-11-17]

#### Evidence
- 2026-11-16: after rebuilding in Max, two parameters (a type and an envelope amount) were tested in both directions before the rig, and the round trip passed.

### Serve a virtual Push face from a separate browser over a bridge, not jweb or a compiled external

Live: not stated | Push: virtual | recorded: 2026-11-12 | confidence: inferred

#### Rules
- **Build a virtual Push face in a separate browser fed by a bridge,** because jweb and a compiled external both keep the drawing cost inside Live. [inferred, 2026-11-12]
- **A/B or close a face's Max patcher before blaming the bridge,** since a face that redraws fully every frame has a CPU cost that had never been measured. [observed, 2026-11-12]
- **Point the browser at http://127.0.0.1:7477 with Live 13 beta when capturing reference frames,** because that face renders the real Push screens. [observed, 2026-11-14]

#### Evidence
- 2026-11-11: a jweb face puts a Chromium browser inside Live's process, so its cost lands back in Live; a compiled external could draw the face fast but would still run inside Max or Live, moving the cost without removing it. This was reasoning, not a run.
- 2026-11-11: the face redraws fully on every frame, and its CPU cost had never been measured.
- 2026-11-13: the virtual Push ran with Live 13 beta, browser face at http://127.0.0.1:7477.

### Set image-analysis brightness thresholds below the dimmest feature being measured

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested

#### Rules
- **Choose the brightness threshold below the dimmest target, for example 15 when the track sits near 26,** or the detector finds no points and the fit fails silently. [tested, 2026-11-12]

#### Evidence
- 2026-11-11: an angle threshold of brightness 30 was above the grey dial track (about 26), so the track-only dial gave no points; lowering it to 15 fixed that.

### Start shared state producers late and lock fields read by two threads

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: observed

#### Rules
- **Create the web object only after the shared state exists, and guard every field the web and MIDI threads both read with a lock.** [observed, 2026-11-12]

#### Evidence
- 2026-11-11: the web object had to exist before MIDI started arriving, and the LED state was read from two threads; the fix moved the setup earlier and added a lock.

### State the exact Live and Push versions a device is tested on in its manual, README, changelog and About box

Live: 13.0b25 | Push: not stated | recorded: 2026-11-23 | confidence: observed

#### Rules
- **State the Live and Push 3 versions a device is tested on in its manual, README, changelog and About box,** since only those beta versions are tested. [observed, 2026-11-23]

#### Evidence
- 2026-11-22: a device's manual and project files were changed to say it works only with the latest beta of Live 13 and of Push 3 (13.0b25 that day), with a README reminder to add the line to the About box.

### Test show and hide from a uniquely named temporary copy of the device

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Capture view show and hide from a temporary, uniquely named copy of the device,** because a cached copy can show or hide the wrong views. [observed, 2026-11-27]

#### Evidence
- 2026-11-27: captures taken from a temporary copy under a unique name showed and hid the views correctly.

### Verify Push UI changes on the running virtual Push, never on a sketch

Live: not stated | Push: virtual | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Check every Push UI change on the real running virtual Push rather than a sketch or description,** so LED and display behaviour is actually confirmed. [observed, 2026-11-17]
- **After checking the Push screen, confirm the destination parameter or object actually received the value before calling the control verified.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: the rule was set to use the actual virtual Push, not a sketch.
- 2026-11-16: the Push showed "3" after turning and "Off" after turning back, but nobody had confirmed that the synthesizer behind it received unison on with 3 voices.

### Virtual Push helper renders at 33-35 fps, below the documented 40-48 fps

Live: not stated | Push: virtual | recorded: 2026-11-12 | confidence: tested

#### Rules
- **Budget the virtual Push helper at 33-35 frames per second, not the documented 40-48.** [tested, 2026-11-12]
- **Change the virtual Push screen frame rate in the fake USB layer's fixed 20 ms sleep rather than in the source device,** because that sleep sets the frame cost. [observed, 2026-11-12]
- **Correct for playback running about 10% fast when timing motion in virtual Push recordings,** since 32 s of video covered about 35 s of play. [tested, 2026-11-14]

#### Evidence
- 2026-11-11: the helper ran at 33.8 fps, in a range of 33-35, not the 40-48 stated in the rig's limitations list; the fake USB layer paces the screen with a fixed 20 ms sleep.
- 2026-11-12: Live's Push helper streams frames to the Push about 48 times a second whatever the device sends, so the device's rate does not change that side.
- 2026-11-13: the recorder ran a little slower than real time (32 s of video for about 35 s of play), so the motion looks about 10% faster than it was.

#### Conflicts
- Contradiction (2026-11-13, 2026-11-12): the helper streams frames to the Push at about 48 fps whatever the device sends, versus the 33-35 fps budget; the 2026-11-12 observation is newer, but it measures outbound streaming rather than rendering, so both figures may hold.

### Virtual Push rig CPU use of 45-98% of one core is a defect to fix

Live: not stated | Push: virtual | recorded: 2026-11-12 | confidence: observed

#### Rules
- **Reduce virtual Push CPU use as a defect rather than accepting it,** since the clone swings 45-98% of one core and keeps the fan on. [observed, 2026-11-12]

#### Evidence
- 2026-11-11: the Live clone swung between 45% and 98% of one core; the aim was to make the rig as light as possible.
