# Encoders, touch, jog wheel, buttons and the Live 13 Push API

How a Max for Live device sees and drives Push 3 controls: reading encoder touches and turns, grabbing controls, the jog wheel, display buttons, and the Live 13 API on the Push control surface (`view_device`, `view_state`, `request_view_state_change`). Also the Live API traps met on the way.

Versions: the `view_device` / `view_state` / `request_view_state_change` calls exist only in **Live 13** (tested 13.0b25 to 13.0b28). Grabbing and observing controls also works in Live 12.

## How do I...

| Task | Go to |
|---|---|
| Hide Live's dial and value on one encoder | [Worked example: hide Live's drawing on encoder 3 only](#worked-example-hide-lives-drawing-on-encoder-3-only) |
| Know the argument formats and their traps | [request_view_state_change: hiding labels, values and dials per encoder (Live 13)](#request_view_state_change-hiding-labels-values-and-dials-per-encoder-live-13) |
| Keep hidden styles after the user switches devices | [Push 3 hidden-encoder graphics styles reset on view changes: re-send them from a view_device observer](#push-3-hidden-encoder-graphics-styles-reset-on-view-changes-re-send-them-from-a-view_device-observer) |
| Know when an encoder is touched | [Push 3 encoder touch state: read view_state EncodersTouched or observe Track_Control_Touch_N](#push-3-encoder-touch-state-read-view_state-encoderstouched-or-observe-track_control_touch_n) |
| Know whether my device is focused | [Push 3 device focus state: read view_state ButtonsVisible on the Push3 control surface](#push-3-device-focus-state-read-view_state-buttonsvisible-on-the-push3-control-surface) |
| Find the Push control surface reliably | [Push 3 control surface lookup in Live 13: bind by id, not list position](#push-3-control-surface-lookup-in-live-13-bind-by-id-not-list-position) |
| Grab a button, encoder or the jog wheel | [Every Push 3 control can be grabbed and driven with send_value](#every-push-3-control-can-be-grabbed-and-driven-with-send_value) |
| Use the jog wheel | [Push 3 jog wheel in Live 13 Device mode: Shift + jog press is free for a device](#push-3-jog-wheel-in-live-13-device-mode-shift--jog-press-is-free-for-a-device) |
| Read the jog wheel nudges | [Live 13 names Push jog nudges Jogwheel_Left_nudge and Jogwheel_Right_nudge (CC 93/95)](#live-13-names-push-jog-nudges-jogwheel_left_nudge-and-jogwheel_right_nudge-cc-9395) |
| Design touch gestures | [Push 3 touch input arrives about 100 ms late: design only slow gestures](#push-3-touch-input-arrives-about-100-ms-late-design-only-slow-gestures) |
| Tell a double tap from a triple | [Distinguishing a double tap from a triple on Push costs about 250 ms of hold-off](#distinguishing-a-double-tap-from-a-triple-on-push-costs-about-250-ms-of-hold-off) |
| Take over the Push safely (grabs, release, shortcuts) | [Push and Move takeover: gate on the appointed device, release grabs, and avoid Live's own shortcuts](#push-and-move-takeover-gate-on-the-appointed-device-release-grabs-and-avoid-lives-own-shortcuts) |
| Avoid crashing Live from a v8 task | [Never call LiveAPI from a v8 Task while Live may delete the device; observe view_state instead](#never-call-liveapi-from-a-v8-task-while-live-may-delete-the-device-observe-view_state-instead) |

## At a glance

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists; **inferred** = concluded from other findings or from reading, not run. "not stated" means the evidence does not name a version; the work was done from late October to 1 December 2026, mostly on Live 13 beta. Push "virtual" means Live's own Push software driving the [virtual Push](https://github.com/cardamien/virtual-push), not the hardware.

| Finding | Live | Push | Recorded | Confidence |
|---|---|---|---|---|
| [Distinguishing a double tap from a triple on Push costs about 250 ms of hold-off](#distinguishing-a-double-tap-from-a-triple-on-push-costs-about-250-ms-of-hold-off) | not stated | not stated | 2026-11-15 | observed |
| [Every Push 3 control can be grabbed and driven with send_value](#every-push-3-control-can-be-grabbed-and-driven-with-send_value) | not stated | not stated | 2026-11-13 | tested |
| [Freezing, reloading and verifying M4L and gen~ devices: what Max and Live cache, and what fails silently](#freezing-reloading-and-verifying-m4l-and-gen-devices-what-max-and-live-cache-and-what-fails-silently) | not stated | not stated | 2026-11-04 | tested |
| [Gate a device's window-open announcement on the window's actual open state](#gate-a-devices-window-open-announcement-on-the-windows-actual-open-state) | not stated | not stated | 2026-11-21 | tested |
| [Hide a Push control and disable its encoder when its parameter does not apply to the current selection](#hide-a-push-control-and-disable-its-encoder-when-its-parameter-does-not-apply-to-the-current-selection) | not stated | not stated | 2026-11-14 | observed |
| [Hot-swapping Reverb into Delay through Push's API writes a bad_cast error to Live's log](#hot-swapping-reverb-into-delay-through-pushs-api-writes-a-bad_cast-error-to-lives-log) | not stated | not stated | 2026-11-26 | tested |
| [Keep the Push double-tap indicator neutral: the second layer may be a menu, a switch or a value change](#keep-the-push-double-tap-indicator-neutral-the-second-layer-may-be-a-menu-a-switch-or-a-value-change) | not stated | not stated | 2026-11-17 | observed |
| [Keep the Push double-tap label grey and let only the dots react to touch](#keep-the-push-double-tap-label-grey-and-let-only-the-dots-react-to-touch) | not stated | not stated | 2026-11-17 | observed |
| [Live 13 LOM view properties: view_device, view_state and request_view_state_change](#live-13-lom-view-properties-view_device-view_state-and-request_view_state_change) | 13.0b26 | virtual | 2026-11-11 | inferred |
| [Live 13 names Push jog nudges Jogwheel_Left_nudge and Jogwheel_Right_nudge (CC 93/95)](#live-13-names-push-jog-nudges-jogwheel_left_nudge-and-jogwheel_right_nudge-cc-9395) | not stated | virtual | 2026-11-13 | observed |
| [Live Browser.load_item appends at the chain end and leaves hot-swap targeting the new device](#live-browserload_item-appends-at-the-chain-end-and-leaves-hot-swap-targeting-the-new-device) | 13.0b26 | not stated | 2026-11-25 | tested |
| [Loading and testing .amxd devices and presets in Live: one editor at a time, background loads, crash traps](#loading-and-testing-amxd-devices-and-presets-in-live-one-editor-at-a-time-background-loads-crash-traps) | 12.4.16, 13.0b25 | virtual | 2026-11-04 | tested |
| [Max for Live devices cannot see Live-mode button presses or step-held state](#max-for-live-devices-cannot-see-live-mode-button-presses-or-step-held-state) | 13.0b25 | virtual | 2026-11-12 | inferred |
| [Multiband and Mid-Side racks are plain fixed-chain racks to the LOM](#multiband-and-mid-side-racks-are-plain-fixed-chain-racks-to-the-lom) | not stated | not stated | 2026-11-13 | observed |
| [Never call LiveAPI from a v8 Task while Live may delete the device; observe view_state instead](#never-call-liveapi-from-a-v8-task-while-live-may-delete-the-device-observe-view_state-instead) | 13.0b26 | virtual | 2026-11-21 | tested |
| [Omit an on/off button when the source's Level already reaches -inf](#omit-an-onoff-button-when-the-sources-level-already-reaches--inf) | not stated | not stated | 2026-11-25 | observed |
| [Push 3 control surface lookup in Live 13: bind by id, not list position](#push-3-control-surface-lookup-in-live-13-bind-by-id-not-list-position) | not stated | not stated | 2026-11-13 | tested |
| [Push 3 d-pad centre 600 ms hold pins the jog wheel to the device](#push-3-d-pad-centre-600-ms-hold-pins-the-jog-wheel-to-the-device) | not stated | not stated | 2026-11-13 | observed |
| [Push 3 d-pad centre touch: read Nav_Select_Touch without a grab, and Live 13 leaves it free](#push-3-d-pad-centre-touch-read-nav_select_touch-without-a-grab-and-live-13-leaves-it-free) | 13.0b25 | virtual | 2026-11-12 | tested |
| [Push 3 device focus state: read view_state ButtonsVisible on the Push3 control surface](#push-3-device-focus-state-read-view_state-buttonsvisible-on-the-push3-control-surface) | 13.0b25 | virtual | 2026-11-12 | tested |
| [Push 3 display button 8 maps to Track_State_Button7 above and Track_Select_Button7 below](#push-3-display-button-8-maps-to-track_state_button7-above-and-track_select_button7-below) | not stated | not stated | 2026-11-13 | tested |
| [Push 3 double-tap indicator: unfilled dots at rest, filled while the second layer is active](#push-3-double-tap-indicator-unfilled-dots-at-rest-filled-while-the-second-layer-is-active) | not stated | not stated | 2026-11-17 | observed |
| [Push 3 encoder touch state: read view_state EncodersTouched or observe Track_Control_Touch_N](#push-3-encoder-touch-state-read-view_state-encoderstouched-or-observe-track_control_touch_n) | 13.0b25 | virtual | 2026-11-11 | tested |
| [Push 3 hidden-encoder graphics styles reset on view changes: re-send them from a view_device observer](#push-3-hidden-encoder-graphics-styles-reset-on-view-changes-re-send-them-from-a-view_device-observer) | 13.0b25 | virtual | 2026-11-12 | tested |
| [Push 3 jog wheel in Live 13 Device mode: Shift + jog press is free for a device](#push-3-jog-wheel-in-live-13-device-mode-shift--jog-press-is-free-for-a-device) | 13.0b25 | virtual, tethered, standalone | 2026-11-12 | observed |
| [Push 3 pad_layout is read-only and misnames XYZ and Custom Layout](#push-3-pad_layout-is-read-only-and-misnames-xyz-and-custom-layout) | not stated | not stated | 2026-11-12 | observed |
| [Push 3 pad layouts: the 64 Notes grid and the layout cycle](#push-3-pad-layouts-the-64-notes-grid-and-the-layout-cycle) | not stated | not stated | 2026-11-04 | observed |
| [Push 3 SysEx command ids, Live's power and audio polls, User Mode input and button CCs](#push-3-sysex-command-ids-lives-power-and-audio-polls-user-mode-input-and-button-ccs) | 12.4.15 | virtual, standalone, tethered | 2026-11-04 | tested |
| [Push 3 Tempo/Swing encoder press cycles Tempo, Swing Amount and Global Groove](#push-3-temposwing-encoder-press-cycles-tempo-swing-amount-and-global-groove) | not stated | not stated | 2026-11-12 | tested |
| [Push 3 touch input arrives about 100 ms late: design only slow gestures](#push-3-touch-input-arrives-about-100-ms-late-design-only-slow-gestures) | not stated | not stated | 2026-11-12 | observed |
| [Push 3 view-state writes: only the labels, values and dials keys take effect](#push-3-view-state-writes-only-the-labels-values-and-dials-keys-take-effect) | not stated | not stated | 2026-11-13 | tested |
| [Push and Move takeover: gate on the appointed device, release grabs, and avoid Live's own shortcuts](#push-and-move-takeover-gate-on-the-appointed-device-release-grabs-and-avoid-lives-own-shortcuts) | 13.0b25 | virtual | 2026-11-04 | tested |
| [Reveal dot rulers only while an encoder is touched and highlight the linked control in white](#reveal-dot-rulers-only-while-an-encoder-is-touched-and-highlight-the-linked-control-in-white) | not stated | not stated | 2026-11-13 | observed |
| [Select operators or engines with upper buttons 1-6 while a device is focused, as Meld does](#select-operators-or-engines-with-upper-buttons-1-6-while-a-device-is-focused-as-meld-does) | not stated | virtual | 2026-11-17 | observed |
| [Sequencer Clip steps are unavailable through Max for Live's LiveAPI (Live 13)](#sequencer-clip-steps-are-unavailable-through-max-for-lives-liveapi-live-13) | 13.0b25 | not stated | 2026-11-11 | tested |
| [Show Push help only in the focused view](#show-push-help-only-in-the-focused-view) | not stated | not stated | 2026-11-22 | observed |
| [Unfocused Push 3 views can use only encoder turns, taps and double taps](#unfocused-push-3-views-can-use-only-encoder-turns-taps-and-double-taps) | not stated | not stated | 2026-11-16 | observed |
| [Use a static fill rather than a blink for Push encoder tap feedback](#use-a-static-fill-rather-than-a-blink-for-push-encoder-tap-feedback) | not stated | not stated | 2026-11-17 | observed |
| [v8liveapi floods 'get: no valid object set' when the device is open in Max's editor](#v8liveapi-floods-get-no-valid-object-set-when-the-device-is-open-in-maxs-editor) | not stated | not stated | 2026-11-22 | observed |
| [view_state is empty outside Push 3 Device mode, the only mode hint a device gets](#view_state-is-empty-outside-push-3-device-mode-the-only-mode-hint-a-device-gets) | not stated | not stated | 2026-11-13 | observed |
| [Watch Push 3 controls without grabbing them; pads only outside melodic Note mode](#watch-push-3-controls-without-grabbing-them-pads-only-outside-melodic-note-mode) | 13.0b28, 13.0.0 (Push 13.0b26) | virtual, standalone | 2026-12-01 | tested |
| [Track.insert_device takes Live's own device names only, never an .amxd](#trackinsert_device-takes-lives-own-device-names-only-never-an-amxd) | 13.0b28 | none | 2026-12-01 | tested |
| [Act on a Push screen button's press event, not its release](#act-on-a-push-screen-buttons-press-event-not-its-release) | not stated | not stated | 2026-11-27 | observed |
| [Avoid naming a Push list exactly 'Sync': it crashes the Push screen update](#avoid-naming-a-push-list-exactly-sync-it-crashes-the-push-screen-update) | not stated | not stated | 2026-11-27 | observed |
| [Bind a custom Push 3 mode to Shift + Capture and leave plain Capture stock](#bind-a-custom-push-3-mode-to-shift--capture-and-leave-plain-capture-stock) | not stated | virtual | 2026-11-30 | observed |
| [Expect a click when switching effect types that allocate; schedule type changes outside performance](#expect-a-click-when-switching-effect-types-that-allocate-schedule-type-changes-outside-performance) | not stated | not stated | 2026-12-02 | observed |
| [Fill Drum Rack pads with Simpler, because Drum Sampler's API cannot load a sample from a device](#fill-drum-rack-pads-with-simpler-because-drum-samplers-api-cannot-load-a-sample-from-a-device) | not stated | not stated | 2026-11-30 | observed |
| [Live API cannot save a set to a chosen path: Save As is a macOS file window](#live-api-cannot-save-a-set-to-a-chosen-path-save-as-is-a-macos-file-window) | not stated | not stated | 2026-11-28 | observed |
| [Real Push encoder and button input cannot be injected from the Mac](#real-push-encoder-and-button-input-cannot-be-injected-from-the-mac) | not stated | not stated | 2026-12-01 | tested |
| [Re-select the device after replace_sample: Live jumps to the new Simpler](#re-select-the-device-after-replace_sample-live-jumps-to-the-new-simpler) | not stated | not stated | 2026-11-30 | observed |
| [Retry the Push surface lookup until the surface exists](#retry-the-push-surface-lookup-until-the-surface-exists) | not stated | not stated | 2026-12-02 | observed |
| [Take over Push 3 pads as a temporary mode and hand them back untouched](#take-over-push-3-pads-as-a-temporary-mode-and-hand-them-back-untouched) | 13.0b28 | virtual | 2026-11-30 | tested |
| [Use a log line instead of show_message in a Remote Script](#use-a-log-line-instead-of-show_message-in-a-remote-script) | not stated | not stated | 2026-11-25 | tested |

## The Push control surface in the Live API: view_device and view_state (Live 13)

live_build: 13.0b25 | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run) | method: v8 LiveAPI console in a Max for Live probe device on the virtual Push, commands over OSC, results logged to a file

Evidence root: `../evidence/live13-probe/` (lom/*.txt, scripts/). The frame images named below were removed on 2026-11-27 (see [the evidence README](../evidence/README.md)); the names stay as references to the runs. Frame names are relative to the evidence root.

Set: a copy of a hot-swap test set, track 5 (Instrument). Devices: a console probe (no parameters, port 7482) and a dial probe (16 dials, port 7483), both built from a plain audio-effect template (`../evidence/live13-probe/scripts/DEVICES.txt`). Logs: `../evidence/live13-probe/lom/lv13-log-*.txt`.

### Finding the surface
`live_app control_surfaces` returned `id 0` six times, then `id -1`. Slot 6 is the Push: `new LiveAPI(null, "live_app control_surfaces 6")` has id `-1`, type `Push3`, unquotedpath `control_surfaces 0`. Its `info` (`lom/cs-info.txt`) lists, new against Live 12: `property view_device MaxDevice`, `property view_state str`, `function request_view_state_change`.

### Results

| Question | Result | Evidence |
|---|---|---|
| Type of `view_device` | A MaxDevice id. `get` gives `["id",519]` = this_device when the Push shows our device | log 40.330, 41.875 |
| `view_device` when the Push shows another Max device | That device's id (a second probe device on track 1: `id 496`, path `live_set tracks 0 devices 0`), from any track | log 89.440, 92.421; frames/05-track1.png |
| `view_device` when the Push shows a non-Max device (Simpler) | `id 0` | log 71.694; frames/03-simpler-selected.png |
| `view_device` settable? | No. `set view_device id 519` gives "set: unsupported property type" in Live's log; value and screen unchanged | log 98.5-99.5; frames/06 (same hash as 05) |
| `view_device` observable? | Yes: an observer fires on every change of the shown device (519, 0, 519, 496) | log 64-89 |
| Type of `view_state` with `get` | A JSON string (one-element list holding the text) | lom/view_state-00.txt |
| Type of `view_state` in an observer callback | A parsed dictionary (booleans become 1/0) | log 65.249 |
| `view_state` when a non-Max device is shown | Empty string `""` | log 71.690 |
| Content | Keys IsActive, TrackColor, EncodersTouched, EncodersShowLabel, EncodersValueStyle, EncodersVisualStyle, BankIndex, DeviceVisible, ButtonsVisible, then the static part Version 2, Colors (70 IndexedColors plus named greys and accents), Text (Normal 14 pt, Huge 28 pt, Ableton Sans Light / ExtraLight), Measurements (960 x 160, ButtonSpacing 121, RowSpacing 20 ...), Positions (EncoderValueLargeBaselineY 65, EncoderDisplayTopY 75 ...) | lom/view_state-00.pretty.json |
| Changes with track | TrackColor follows the track (orange 255/50/0 on track 5, 169/115/33 on track 1) | log 89.438 |
| Changes with bank | BankIndex 0 -> 1 -> 0 when Bank 2 then Bank 1 is picked in the Push bank list | dial probe log; frames/35, 36, 37 |
| Bank list open | ButtonsVisible 1 while the device is focused with its bank list | dial probe log |
| Encoder touch | EncodersTouched `[0,0,1,0,0,0,0,0]` on touch of encoder 3, back to all 0 on release | dial probe log; frames/38-touch-enc3.png |
| Works from standalone Max (no Live) | Not tested: the test patcher opened in standalone Max could not be reached by the test tooling and was left unbuilt | - |

### What it changes against Live 12
The Live 12 bank probe (2026-10-30) found no readable bank page. In Live 13 a Max device can read the page of whichever Max device the Push shows (`BankIndex`), the encoder touches, and whether the Push is showing a Max device at all (`view_device`). Only for Max devices: for a native device the state is empty.

### Open
- `control_surfaces` slot ids `0` and `-1`: the Push proxy has id -1 here; not checked against Live 12.
- Whether `IsActive` or `DeviceVisible` ever reads false while a Max device is shown (never seen).

## request_view_state_change: hiding labels, values and dials per encoder (Live 13)

live_build: 13.0b25 | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run) | method: `call request_view_state_change <arg>` from v8 LiveAPI in the dial probe, Push frame before/after, per-column pixel diff (`scripts/rv.sh`, `scripts/coldiff.py`)

Evidence root: `../evidence/live13-probe/` (lom/*.txt, scripts/). Frame names below are relative to it; the images were removed on 2026-11-27.

Baseline frame: frames/07-probeP-loaded.png (8 dials Pr1, Pr10..Pr16, defaults). Column diff bands: label y 20-40, value 40-75, dial 75-140. Errors were read from Live 13's Push log (`Push3.log`).

### Argument
A JSON text works: `call("live_app control_surfaces 6", "request_view_state_change", JSON.stringify({...}))`. The call returns `id 0`. A v8 `Dict` object also works (frames/31). From v8 `LiveAPI.call`, sending `dictionary <name>` is refused by Live ("Invalid arguments"); a bare dict name reaches the Push side as text and fails with a JSON decode error.

Two routes, do not mix them up: (1) v8 `LiveAPI.call` with a JSON text or a v8 `Dict`: tested here, works. (2) A `live.object` message `call request_view_state_change dictionary <name>`: this is how Ableton's Looplet sends it (read from the device on 2026-11-17, see the finding on hidden-encoder styles below); we have not run this route ourselves. Use route 1 unless you have tested route 2.

### What each key does on screen

| Key and value | On screen | Evidence |
|---|---|---|
| EncodersShowLabel false | Hides the parameter name of that slot | frames/22-label-only.png |
| EncodersValueStyle "Small" | Value drawn in the small font under the label instead of the large one | frames/23-value-only.png |
| EncodersValueStyle "None" | Value hidden | frames/23 |
| EncodersVisualStyle "None" | Dial hidden | frames/10-matrix.png col 7, 8 |
| EncodersVisualStyle "Dial" vs "Default" | Identical pixels for these continuous 0-127 dials; a difference may exist for other parameter types (not tested) | frames/10 col 1 vs 2 |
| All three None/false | The whole encoder area is black; device list header and track row stay | frames/09-all-none.png |
| Mixed per slot (matrix) | Each slot follows its own entry | frames/10-matrix.png (same frame.bin md5 d58ef354 in 6 captures: 10, 15, 21, 34, 39, 42) |

### Variants

| Variant | Result | Evidence |
|---|---|---|
| One key only (others omitted) | Applied; omitted keys keep their previous values | frames/22, 23 |
| Lists of 1 entry or 4 entries | Nothing changes; Live's Push log shows an IndexError; next device change shows defaults | frames/12, 26; lom/push3log-oneslot-indexerror.txt |
| List of 9 entries (all false) | Accepted: all 8 labels hidden, no error; view_state echoes 9 entries (which 8 are used not distinguishable in this run) | frames/25 |
| Unknown value ("Huge", lowercase "small") | That key ignored silently, the other keys in the same call applied | frames/24, 28 |
| 0/1 instead of false/true | Accepted | frames/27 |
| Text that is not JSON | JSON decode error in Live's Push log, no change | frames/29; lom/push3log-notjson-jsondecodeerror.txt |
| `{}` | No change | frames/30 |

### Who it acts on, and how long it lasts

| Question | Result | Evidence |
|---|---|---|
| Called by a device that the Push is not showing | Acts on the device the Push shows. The console probe (not shown) restyled the dial probe (shown); the dial probe called while the console probe was shown changed the reported view_state of the console probe | frames/21 (same hash as 10), frames/19 |
| Turning encoders | Styles stay; values update in their style | frames/43 |
| Push bank change (Bank 1 to 2) | Styles stay per slot on the new bank | frames/35, 36 |
| Bank list / focused device view, Layout menu, save prompt, mapping mode | Styles stay | frames/35, 51, 46, 63 |
| Another device selected and back | Reset to defaults | frames/17 (same hash as 11-reset) |
| Another track selected and back | Reset to defaults | frames/41 |
| Live restart | Not tested: the Push Save button asks for a Project folder for this set copy (frames/45), so the set was not saved; Live was quit without saving | - |

### Consequence for a device
Live's Push side keeps the styles for the current device view only. A device that wants a cleared area (for a live.push picture) has to observe `view_device` and send its request each time `view_device` becomes its own id. Any Max device can restyle whichever Max device is shown, so two devices on a track can fight.

### Open
- Dial vs Default for quantized or enum parameters.
- Interaction with a live.push picture in the cleared area (not run here).
- Persistence across a saved-set reload.

## Custom knob visuals: a picture under hidden encoder styles (Live 13)

live_build: 13.0b25 | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run) | method: a 9-parameter probe device drawing with `live.push` + `jit_matrix` (script `../evidence/live13-custom-knobs/push-viz-probe-knobs.js`) on track 5, with the console probe as LOM console; `request_view_state_change` sent from the console; frames from the virtual Push; evidence in `../evidence/live13-custom-knobs/`

### Answer
- A Max device can now draw its own knob graphics on Push 3 while the encoder stays mapped to its parameter. Hide Live's label, value and dial for that slot with `request_view_state_change`; the `live.push` picture then shows through the whole column, with no black tab, and the encoder still changes the parameter.
- Drawing still goes only through `live.push` + `jit_matrix`; the runs below used no other picture route. The bundled `live.push` (Max 9.2.0) has the same message names as the standalone Max 9.2.0 copy.
- Live draws the native visuals (filter curves of Auto Filter, EQ Eight...) itself; no way to feed them from a Max device was found. A stock-looking visual must be rendered by the device as a picture.

### Runs
| Step | Observed | Evidence |
|---|---|---|
| Gradient picture, default styles | Live's labels, values, dials and black tabs drawn over the picture in all 8 columns | v1-grad-default.png |
| Slots 1-4: label false, value None, visual None | Columns 1-4 show only the picture, top to the track row; no black tab; columns 5-8 unchanged | v3-grad-hide1to4-send.png |
| Touch and turn hidden encoder 4 (Rate, 10 -> 11 after +5 ticks) | Parameter changes; `EncodersTouched` shows slot 4; nothing drawn on screen by Live | log; v4 identical to v3 |
| Mixed styles | Label without value or dial (col 1, black tab returns with the label); quantized Order with value Small = one-line horizontal list and visual Dial = dial (a list parameter can now show a dial); quantized with Default and no icon = no visual; continuous Small = small number under the label | v6-mixed.png, v7-small.png |
| Custom drawing: low-pass slope in column 1 from Alpha, bar in column 4 from Rate (both slots hidden) | Turning encoder 1 on the Push (-60 ticks, Alpha 128 -> 68) moved the cutoff left; encoder 4 (+40 ticks, Rate 10 -> 15) grew the bar; only those columns changed | k1, k2, k3 (coldiff col1 / col4 only) |
| Select another device and back | Styles reset to Default (Live draws over the picture again) | k4-after-reselect.png |
| Observer on `view_device` that re-sends the styles when it equals the device id | Works from inside the notification (no "changes cannot be triggered by notifications" error); frame identical to k3 | k5-observer-reapply.png (md5 = k3) |
| Request while Push shows a native device (Instrument Rack) | No change on screen (frame identical) | log |

### Rules for a device (from these runs)
1. Observe `live_app control_surfaces N view_device` (N = the Push3 surface); when it equals `this_device`, send `request_view_state_change` with 8-entry lists (EncodersShowLabel, EncodersValueStyle None/Small/Normal, EncodersVisualStyle None/Dial/Default).
2. Re-send on bank change if the layout differs per bank (styles persist across banks; `BankIndex` in `view_state` gives the page).
3. Draw custom knobs in hidden columns (120 px each, y 0-140 free); keep the picture rate at 30 fps or less.
4. Use `EncodersTouched` from a `view_state` observer to draw a touched state.

### Worked example: hide Live's drawing on encoder 3 only

Each key takes a list of exactly 8 entries, one per encoder, left to right: the first entry is encoder 1, the third is encoder 3. Lists of 1 or 4 entries fail (see Variants). Values are case-sensitive.

```javascript
// v8, inside a Max for Live device, Live 13 only. N = index of the Push3 surface in live_app control_surfaces.
const push = new LiveAPI(null, "live_app control_surfaces N");
const styles = {
  EncodersShowLabel:   [true, true, false, true, true, true, true, true],
  EncodersValueStyle:  ["Normal", "Normal", "None", "Normal", "Normal", "Normal", "Normal", "Normal"],
  EncodersVisualStyle: ["Default", "Default", "None", "Default", "Default", "Default", "Default", "Default"],
};
push.call("request_view_state_change", JSON.stringify(styles));
```

Send it again from a `view_device` observer when the Push shows this device again (styles reset on every device change), and only when the device or the styles changed, or the observer loops at about 40 Hz.

### Not tested
- With `live.banks` (the probe pages automatically).
- Saved-set reload; Push 3 hardware; standalone Push.
- Icons for quantized parameters with a generic icon name (`LFO Waveform`, `Filter Type`...) under Default vs Dial: see the added runs below.

### Added runs (2026-11-11, later)
- Label shown, value None, visual None, custom picture under it: column shows only the parameter name over the device's own knob (k6-label-only-knobs.png: "Alpha" over the filter slope, "Rate" over the bar). Live's black tab next to the name is drawn too, invisible on a black picture.
- Icons for a Max device (screenshots removed 2026-11-27; an icon probe device with menus named `Filter Type`, `LFO Waveform`, `Waveform`, toggle `Sync`, and `Plain Menu`): with Default visual the generic icon names get Ableton's icons (filter curve, sine, sync), `Plain Menu` gets none (i3.png). Styles (i4-styles.png): `Filter Type` Small + Default = a row of four small filter icons with the current one lit, plus the big icon; `LFO Waveform` Normal + Dial = big text plus a dial; `Plain Menu` Small + Dial = one-line text list plus a dial; `Sync` Small + None = one-line list only; `Waveform` with no label, value None, Default = icon alone. The table of generic icon names (11 names) is the same in Live 12 and 13 (dumped from both).

## Findings (2026-11-12 to 2026-12-01)

### Distinguishing a double tap from a triple on Push costs about 250 ms of hold-off

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed
#### Rules
- **Budget about 250 ms of hold-off after the second Push encoder tap before firing the double-tap action, because the device must wait to see whether a third tap arrives.** [observed, 2026-11-15]
- **Fill both dots on the second tap, then delay the parameter switch by 150 ms (5 Push frames) so the confirmation is visible before the target name changes.** [observed, 2026-11-17]

#### Evidence
- 2026-11-14: After two taps the device has to wait about 250 ms in case a third tap comes, so a double tap always feels a little delayed.
- 2026-11-16: The design fills both dots on the second tap, then switches the other target a few ms later and both dots go back to empty. The delay was set to 150 ms, which is 5 frames on the Push screen.

### Every Push 3 control can be grabbed and driven with send_value

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Grab any of the Push 3's 176 named controls and send values through send_value to light buttons and pads, because every control exposes it.** [tested, 2026-11-13]
- **Log get_control_names from live.push at script startup and capture the full 176-name list before coding a takeover, because guessed control names fail.** [tested, 2026-11-14]

#### Evidence
- 2026-11-12: All 176 Push controls can be grabbed by a device, and each offers `send_value`, so a device can light its buttons and pads.
- 2026-11-13: a temporary line in the face script logs `get_control_names` at startup. ... Got all 176 names; the face script is restored.

### Freezing, reloading and verifying M4L and gen~ devices: what Max and Live cache, and what fails silently

Live: not stated | Push: not stated | recorded: 2026-11-04 | confidence: tested
#### Rules

Freezing
- **Freeze an M4L device only from the editor opened in Live, as the last step.** In Live right-click the device header, choose Edit in Max, click the snowflake, then Cmd+S. A device opened directly in Max shows no snowflake, and no scripted freeze was found. Rebuild from the unfrozen source rather than unfreezing. A device was frozen and checked this way on 2026-10-26. [tested, 2026-10-26]
- **Freeze a device that uses `require()` before distributing it, and test the freeze by moving the library out of every folder in Max's search path.** The frozen `.amxd` embeds the gen~ library text (its dependency list names the library file and embeds it), so it loads with both files removed from every search path; Max searches every project folder, so moving the file out of one folder proves nothing. A test device reloaded in Live and read 42 with an empty Max console after both files were moved. [tested, 2026-10-25]

Reloading and editing windows
- **To iterate a generated `.amxd`, rewrite it on disk and reopen it with `open -a Max`.** Max replaces the in-memory boxes with the disk copy without closing the window first. Scripted window-close messages and AppleScript close both fail to close an M4L device window, so do not rely on them. [tested, 2026-04-22]
- **Close the Max editing window of an `.amxd` before testing it in Live.** The Live copy came up blank while the same file was open for editing in Max; closing the Max window fixed it. [observed, 2026-10-27]
- **Restart both Max and Live after rebuilding a compiled external.** Each keeps the copy of the external it loaded first; reloading the device is not enough. [observed, 2026-10-28]

Verification and export
- **Verify a new gen~ block by measuring captured output, not by opening the patch.** A `.gendsp` that fails to compile produces no visible error; the check is a signal measurement (a click and record rig; eight cases asserted on a captured WAV on 2026-11-03). [tested, 2026-11-03]
- **`.amxd` export can be automated by clicking File > Export Max for Live Device through AppleScript, in about 7 s.** Use the menu click, not a keystroke, because it was more reliable; the script is English-only, macOS-only, timing-dependent and has no recovery if the save dialog does not open. [observed, 2026-03-26]
- **Before refreezing a device, copy the clean `.mxo`/`.mxe64`/`.mxl_x86_64` builds into the device's `<Device> Project/externals/` folder between unfreeze and refreeze, because Max refreezes from that folder, not your build directory.** [observed, 2026-11-07]
- **Replace binaries in the device's Project/externals/ folder before refreezing, because unfreezing unpacks there and the snowflake packs from there.** [observed, 2026-11-08]
- **Plan freeze/unfreeze as manual Live clicks (Edit device, snowflake, save) rather than looking for a command-line route; none was found.** [observed, 2026-11-08]
- **Run `strings -a <device>.amxd | grep -c /Users` and the same on every embedded external, expecting 0, before making a repository public.** [tested, 2026-11-08]
- **Freeze the device in Live before moving it when it reads sibling assets such as an image or scripts from its own folder.** [observed, 2026-11-09]
- **Remove and reload the M4L device before diagnosing a black textured jit.gl scene, since a reload cleared the black frames here.** [observed, 2026-11-12]
- **Give each build a new v8 script filename, because re-saving a frozen .amxd otherwise keeps the old embedded copy from Max's cache.** [tested, 2026-11-13]
- **Check which .mxo Max actually loaded and remove duplicate builds, because Max once loaded an older build of an external from another build folder instead of the new build.** [observed, 2026-11-14]
- **Delete stale .mxo copies left in other build folders before rebuilding, because they shadow the fresh binary and Max picks the new one up only after a restart.** [observed, 2026-11-14]
- **Upload the .amxd together with its script and Push external in one folder for iteration, and freeze only for the final copy.** [observed, 2026-11-15]
- **Save and reopen a real Live set before calling device state persistent, because headless and Max-only checks can pass while the set stores nothing.** [observed, 2026-11-15]
- **Reopen the built .amxd and require zero console errors and object and parameter-box counts matching the build's control count before calling it built.** [tested, 2026-11-21]
- **Test a rebuilt external as a copy under a new object name, because Max keeps the first load in memory until it restarts.** [tested, 2026-11-25]
- **Give a changed compiled external a new filename or restart the Push, because Live cannot unload an external once it is loaded; never overwrite a loaded external's file on the Push in place, but upload it into a fresh device folder and restart Live.** Overwriting the file a running device was using crashed Live on the Push (exit code -7). [observed, 2026-12-01]

#### Evidence
- 2026-10-26: Freezing worked only from the M4L editor opened in Live. Opened directly in Max, a device shows no snowflake button, and Max alone has no scripted freeze.
- 2026-10-25: A frozen test device lists its gen~ library as an embedded dependency and read 42 with both files moved out of the search paths; with both moved, the device reloaded in Live with an empty Max console.
- 2026-04-22: Max reloads an open .amxd when it is reopened from disk and replaces the in-memory boxes with the disk copy; scripted window close and AppleScript close both failed for M4L windows.
- 2026-10-27: A device was blank in Live while its `.amxd` was open for editing in Max; closing the Max window fixed it.
- 2026-10-28: Live kept the first copy of a compiled external it loaded until it restarted, so Live was restarted after the rebuild.
- 2026-11-03: A `.gendsp` that fails to compile is silent, so the check is a signal measurement.
- 2026-03-26: Clicking the export menu item through AppleScript worked in about 7 s with delays. It is fragile: timing-dependent, English-only menu names, macOS-only.
- 2026-11-07: Two devices were refrozen with 0 `/Users` strings; Max refreezes from the device's Project/externals folder, so clean builds must be copied there between unfreeze and refreeze.
- 2026-11-07: When a device is unfrozen, Max unpacks its frozen externals into the Project/externals folder and refreezes from there, not from the files beside the device. Freezing cannot be scripted: it is done by hand in Live (Edit the device, snowflake button in the Max editor's bottom toolbar, save).
- 2026-11-07: `strings -a` over a device's `.amxd` and its externals found 9 `/Users` strings before the clean-up and 0 after.
- 2026-11-08: A device that reads an image and its script from its own folder is not portable until frozen: Edit in Max, snowflake, save in Live.
- 2026-11-11: In Live, three jit.gl scenes that had shown black now produced correct pictures after a reload; the earlier black frames did not come back.
- 2026-11-12: A save did not pick up a new script: the frozen device kept its old embedded copy. Max probably runs a cached copy of frozen files; a new script name each build fixed it.
- 2026-11-13: After a rebuild, the rig's Live kept the old external, so features that depend on it did nothing until Live restarted. Max also loaded an older build of an external from another folder in its search path; deleting the stale copy fixed it, and Max keeps the first-loaded external class, so a rebuilt `.mxo` is picked up only after a relaunch.
- 2026-11-14: Max kept the previously loaded external for the session; a relaunch about a minute after the build was needed before the Max checks saw the new binary.
- 2026-11-14: A test version could be uploaded to the Push without freezing: the device, its script and its Push build go in the same folder.
- 2026-11-14: A first test in Live failed because banks did not survive, after the headless and Max checks had all passed.
- 2026-11-16: A rebuilt external needed a Max relaunch, then a Live restart to load the new build, because both kept the old copy in memory.
- 2026-11-19: No message exists for freezing, and standalone Max offers no freeze button; it appears only when the device is edited from Live. After rebuilding the external, Live kept the old engine loaded until restarted and did not recognise a new message.
- 2026-11-20: A running Live kept the old external loaded and sent no report messages until both Max and Live were restarted; re-dropping a rebuilt `.amxd` in Live reloaded only the panel, and the old engine stayed in memory.
- 2026-11-20: A built device was closed and reopened from its file with 0 console errors and 184 objects, of which 161 parameter boxes plus a volume, matching the 162 controls of the build.
- 2026-12-01: Once Live has loaded an external into memory, it cannot unload it while running; externals keep the new-name rule.
- 2026-12-02: An upload overwrote an external while a loaded device was using it, and Live on the Push crashed (exit code -7). Replacing the file in place is what crashed it.
- 2026-11-24: A Max check ran under a copy of the external with another name and the same code. Max keeps an external's first load until it restarts, and it was not restarted because another window had a patch open; a running Max kept the build it first loaded while Live's own Max instance picked up the current build.

### Gate a device's window-open announcement on the window's actual open state

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: tested
#### Rules
- **Announce a device window as open only when it actually opens, because announcing on load makes the host show its window-mode indicator with no window open.** [tested, 2026-11-21]

#### Evidence
- 2026-11-20: A device showed its window-mode indicator (a dot display) with no window open. The cause was that the window copy announced "window up" when it loaded, not when it actually opened. The fix was checked in Live 13.

### Hide a Push control and disable its encoder when its parameter does not apply to the current selection

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: observed
#### Rules
- **Hide a control whose parameter is inert for the current selection, disable its encoder, and fade it in over about 200 ms instead of showing an empty slot.** [observed, 2026-11-14]

#### Evidence
- 2026-11-13: A feedback control should appear only on the operator that has feedback; it fades in and out over 200 ms, and its encoder follows it.

### Hot-swapping Reverb into Delay through Push's API writes a bad_cast error to Live's log

Live: not stated | Push: not stated | recorded: 2026-11-26 | confidence: tested
#### Rules
- **Expect a bad_cast line in Live's log when Reverb is hot-swapped into Delay through Push's API, and do not blame the driver script, because other swaps stayed clean.** [tested, 2026-11-26]

#### Evidence
- 2026-11-24: Hot-swapping Reverb into Delay makes Push's API write a `bad_cast` error to Live's log, twice out of two tries. Other swaps and plain loads do not.

### Keep the Push double-tap indicator neutral: the second layer may be a menu, a switch or a value change

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed
#### Rules
- **Design one neutral double-tap indicator and never label it with a menu name or browser icon, because the second layer may toggle or change a parameter.** [observed, 2026-11-17]
- **Make a double tap switch the mode on directly and let the same encoder turn that mode's values, rather than showing an Off/On switch the user must turn and dismiss.** [tested, 2026-11-17]
- **Place the double-tap dots and chevron label on the control's name line under the dial, not beside the parameter value.** [observed, 2026-11-22]

#### Evidence
- 2026-11-16: The second layer is not always a menu; it may just switch or change a parameter. The dots stay unfilled at rest and fill only while double tapping (2026-11-16).
- 2026-11-16: A double tap switched a rate control to tempo sync and the same dial then changed the sync values; on the rig it went from 4.0 Hz to "1/4 T", and a second double tap returned to free Hz.
- 2026-11-21: The double-tap dots for the Hertz mode belong next to the label under the dial, not next to the parameter value.

### Keep the Push double-tap label grey and let only the dots react to touch

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed
#### Rules
- **Keep the chevron label grey and unchanged while touched and let only the dots react, so the label stays readable instead of competing with the touch state.** [observed, 2026-11-17]
- **Draw the double-tap mark 6 px after the knob name, with radius-2.5 px dots 7 px apart, then 4 px and a thin-space chevron before the destination label at the name's size, and never light the label on touch.** [observed, 2026-11-22]

#### Evidence
- 2026-11-16: Only the two dots blink on touch; the label stays grey all the time and never changes on touch.
- 2026-11-21: Dots 7 px apart instead of 8, so 2 px between them. Chevron and label: a thin space after the chevron, 4 px from the second dot to the label, and the dots sit 6 px after the knob name.

### Live 13 LOM view properties: view_device, view_state and request_view_state_change

Live: 13.0b26 | Push: virtual | recorded: 2026-11-11 | confidence: inferred
#### Rules
- **Read Live 13's view_device, view_state and request_view_state_change as JSON strings exposed to Max as dictionaries, and test whether a device can drive Push's views.** [inferred, 2026-11-11]
- **Poll view_state about 10 times a second while Push shows the device, because its observer can stay silent while direct reads show the change.** [tested, 2026-11-12]
- **Call request_view_state_change to hide an encoder's name, value and dial on Live 13 beta, but do not depend on it elsewhere since no other version is proven to remove that layer.** [tested, 2026-11-12]
- **Treat only EncodersShowLabel, EncodersValueStyle and EncodersVisualStyle as proven request_view_state_change keys, and test any other key before designing around it.** [tested, 2026-11-13]
- **Do not hunt for a LOM route onto a stock device's page: view_device and view_state are read-only, request_view_state_change only restyles the shown Max device's encoder labels, and select_device only chooses whose page is shown.** [tested, 2026-11-13]
- **Version-gate view_device, view_state and request_view_state_change to Live 13, because Live 13's control-surface `info` lists them as new against Live 12.** [observed, 2026-11-18]
- **Read BankIndex from view_state under Live 13 to learn which bank Push is showing, and keep the older derived workaround as the Live 12 fallback.** [observed, 2026-11-18]
- **In a v8 LiveAPI observer on view_state, read the callback's second argument as a Max Dict via JSON.parse(arg.stringify()), since the observer delivers a Dict (keys name, quiet) rather than the JSON string surface.get('view_state') returns.** [tested, 2026-11-21]
- **Read the view_state observer payload as a Max Dict with keys 'name' and 'quiet' and expect one firing per press, because converting it to text yields '[object Object]' and hides every focus change.** [tested, 2026-11-22]

#### Evidence
- 2026-11-10: Live 13 adds view_device, view_state and request_view_state_change; the help text says Push uses a JSON string exposed in Max as a dictionary. Runtime behaviour was unchecked at that point.
- 2026-11-11: The device's `view_state` observer never reported touches or bank changes, though reading `view_state` directly showed them. The device now polls 10 times a second while Push shows it.
- 2026-11-11: Live 13 beta lets a device hide the name, value and dial per encoder (`request_view_state_change`). The in-front layer is removable, but only on this beta.
- 2026-11-12: `request_view_state_change` is proven only for three encoder settings: EncodersShowLabel, EncodersValueStyle, EncodersVisualStyle. All 15 functions and 176 controls of the control surface were listed; with Drift shown, the call did nothing and came back empty.
- 2026-11-17: In Live 13, view_state BankIndex says which bank is shown; the older workaround stays as the Live 12 fallback.
- 2026-11-21: A device on the virtual Push (Live 13.0b26): the callback args were ['view_state', [object Object]] with Object.keys = name,quiet and ButtonsVisible undefined; JSON.parse(a[1].stringify()).ButtonsVisible then followed every focus change (false, true, false, true over cc93/cc102 presses). Ableton's Looplet uses live.observer 'property view_state' the same way.
- 2026-11-21: Each press fires the observer once, and what arrives is a Max Dict (keys 'name' and 'quiet'). Read as a dictionary it carries the state; converted to text it gives '[object Object]'.

### Live 13 names Push jog nudges Jogwheel_Left_nudge and Jogwheel_Right_nudge (CC 93/95)

Live: not stated | Push: virtual | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Treat Jogwheel_Left_nudge and Jogwheel_Right_nudge (CC 93/95) as unverified: test a grab in a rig run before designing around them.** [observed, 2026-11-13]
- **Grab Jogwheel, Jogwheel_Press and both nudge directions to own device navigation, because all four return 1 on Live 13 and Live stops reacting while held.** [tested, 2026-11-13]
- **Treat an ungrabbed right nudge as free input inside a focused view and expect a left nudge to unfocus the device, since the right nudge changed nothing on screen when tested.** [tested, 2026-11-16]
- **Verify capture file names after closing Push pages with the CC 93 left nudge, because the virtual Push page driver overshot one stop past Mod and shifted every file name by one page.** [observed, 2026-11-22]

#### Evidence
- 2026-11-12: In Live 13 the Push 3 lists Jogwheel_Left_nudge and Jogwheel_Right_nudge as named controls (CC 93 and 95). A grab test was still to run in the next rig session.
- 2026-11-12: Both return 1 when grabbed, and Live stops reacting while they are held; no d-pad fallback is needed (log "grab Jogwheel_Left_nudge -> 1").
- 2026-11-15: Ungrabbed, a right nudge changed nothing on screen, focused or unfocused. A left nudge is different: earlier tests showed it unfocuses the device.
- 2026-11-21: Pages close with a left nudge (CC 93). A page driver went one stop past the Mod page, so the capture file names were shifted by one page; the pictures were checked and the files renamed.

### Live Browser.load_item appends at the chain end and leaves hot-swap targeting the new device

Live: 13.0b26 | Push: not stated | recorded: 2026-11-25 | confidence: tested
#### Rules
- **After Browser.load_item, move the new device with Song.move_device to position it, and reset browser.hotswap_target to None, because load_item appends to the chain end and hot-swap stays armed.** [tested, 2026-11-25]
- **Report which device a load replaced and point to undo, because loading an instrument onto a track that already holds one silently replaces it.** [observed, 2026-11-26]

#### Evidence
- 2026-11-25: Live 13.0b26 through a command-line client over a Remote Script: with Compressor selected, loading Reverb gave ['Compressor', 'EQ Eight', 'Reverb'] in 80 ms; after hotswap_target=Reverb and load_item(Delay), hotswap_target read back as the new Delay; move_device placed loads at 0 and 1. An instrument loaded onto a MIDI track replaced Drift with Wavetable. A Max for Live device held Live about 18 s on the first load of the session, 3.8 s on the next.
- 2026-11-24: Loading Wavetable onto a track with Drift replaced it without asking. Undo brings it back.

### Loading and testing .amxd devices and presets in Live: one editor at a time, background loads, crash traps

Live: 12.4.16, 13.0b25 | Push: virtual | recorded: 2026-11-04 | confidence: tested
#### Rules
- **Close the .amxd's Max editor window before loading it in Live.** While the file is open for editing in Max, Live loads it blank, refuses to instantiate it, or logs "Other loadable locations" and does nothing; it loads at once after the Max window is closed. Observed repeatedly (Live 12.4, 12.4.16 with Max 9.1.3, three times on one device); with several devices close every Max window first (eight were closed for one batch). [observed, 2026-11-03]
- **Do not open a device's .amxd in Max while Live has it loaded.** The open copy can leave the Live device blank or leave hidden windows; close the device in Live first. [observed, 2026-10-27]
- **With a heavy device loaded in Live, opening its .amxd in standalone Max can also stall or hang Max, so remove the device from Live (or quit Live), open, rebuild and save it in Max, close its window, then load it back with `open -g -b com.ableton.live <file>`.** With a 123 MB device (28 compiled circuits) in Live, a scripted rebuild ran over 10 minutes instead of about 1, and a later one-attribute test left Max hung and had to be force-quit. Probable cause, not isolated: the device's DSP running in both hosts at once. [observed twice, 2026-11-08]
- **Load a device or preset into the running Live set with `open -g -b com.ableton.live <file>`.** It works in the background with no mouse input: a preset replaced the instrument on track 1; an instrument preset replaces the instrument on the selected track, an effect preset is inserted after the selected device and scrolls into view. 11 instruments, 53 effects and 36 Ableton Max devices were captured this way. `open -a Live file.amxd` did not load a device into a running set. [tested, 2026-10-26]
- **Check that a load changed the screen before a capture batch.** Once Live stops accepting loads, `open -g` presets are ignored and every capture returns the same image. [observed, 2026-10-27]
- **Test a changed device look on a fresh track.** Replacing a device on the same track kept the previous instance's appearance; a fresh track gives the default. [observed, 2026-10-26]
- **Never let a device delete its own device or track through LiveAPI, on load or otherwise; leave removing the device to the user.** `delete_device` on the device's own position crashed Live 12.4.7 with a segfault, and Live then waited on a recovery dialog that could not be clicked remotely. A first version of a test helper that deleted itself after creating its track, and another helper that deleted itself, did the same. [observed, 2026-10-26]
- **Open a hand-built .als in Live yourself before relying on it.** Live segfaulted after loading a hand-built test set. [observed, 2026-10-25]
- **Restart Live (without saving) after restarting the Push helper process, not the helper alone.** After a hand restart of the helper, Live did not resend the song and the virtual Push face showed only the logo; a Live restart with `run.sh` of the virtual Push restored the song and the probe device. [observed, 2026-10-30]
- **To reload a rebuilt device without losing its set state, reopen the same .amxd with open -g -b com.ableton.live while it is on the selected track, because Live reloads that instance instead of adding a copy.** [observed, 2026-11-07]
- **Before reporting a note-generating device as tested in Live, place a MIDI probe after it and measure note numbers and intervals, because a face and Push-light test can pass while the device sends no MIDI.** [observed, 2026-11-07]
- **Verify page switching inside Live itself, because page-hiding that works in Max can fail in Live and leave the hidden page's controls drawn on top.** [observed, 2026-11-08]
- **Wait until Live is fully running before loading the device, because a load issued during startup leaves an empty set and the device never appears.** [observed, 2026-11-08]
- **When a device expects a source device on its track, load the source before the dependent device on a fresh audio track.** [observed, 2026-11-08]
- **After rebuilding an .amxd, remove the device from the track and add it again, because Live keeps running the copy it loaded before the rebuild.** [observed, 2026-11-09]
- **Take the .amxd off its Live track before opening or rebuilding it in Max, because with it loaded the rebuild hung over 10 minutes against 12 seconds without.** [tested, 2026-11-09]
- **Activate Live before sending a device load, because when it sits on another Space it stops taking loads and stops redrawing.** [observed, 2026-11-09]
- **Read Live's own log to confirm which set actually opened before attributing CPU to devices, because a launch can open the user template instead of the last session.** [observed, 2026-11-12]
- **When no device can be injected by command, copy the .amxd and its scripts into a folder in the User Library and load it on the Push via Add > Device > User Library.** [tested, 2026-11-13]
- **Do not re-issue a device-load command that Live appears to ignore, because queued earlier commands can all fire together and leave one copy per attempt on the track.** [observed, 2026-11-13]
- **Send open -g -a 'Ableton Live 13 Beta' file.amxd only after Live's set window exists, because a file opened during launch is dropped silently.** [observed, 2026-11-13]
- **Load a new .amxd by navigating Live's own browser to the device folder or by overwriting an already-indexed file, because opening the file does nothing and a freshly added folder is not indexed yet.** [observed, 2026-11-15]
- **Give a device under construction a test-only command file polled every 0.3 s so scripts can load patches and request checks inside Live before it has a panel.** [observed, 2026-11-15]
- **Test playback by loading a preset that ships with its sample instead of dragging an audio file into Live's window.** [tested, 2026-11-18]
- **Drive reload tests from different presets, because re-opening the same .amxd did not replace the running instance.** [tested, 2026-11-18]
- **Test a standalone-Max copy of a device that Live also has open by messaging a named object in standalone Max and reading the Max console, never through a shared /tmp command file that both v8 copies poll and race for.** [observed, 2026-11-19]
- **Load the device in Live and compare its face with the approved preview before calling it working, because preview approval is not Live validation.** [observed, 2026-11-21]
- **Open the .amxd a second time when Live is already running, because the first open only launches Live and does not load the device.** [observed, 2026-11-21]
- **Load test devices on a dedicated scratch track and keep Cmd-Z ready, because opening an .amxd drops it on the selected track and can replace the device there.** [observed, 2026-11-22]
- **Load preview .amxd files onto an empty track, because opening a device file replaces the selected track's instrument.** [inferred, 2026-11-23]
- **Create or select your own track before loading a probe, because Live loads it onto the current target track, which may not be the track you made.** [observed, 2026-11-25]
- **Build the face patch into an .amxd before testing it in Live, because a bare .maxpat cannot load as a Live device.** [inferred, 2026-11-25]
- **Save a device from Live's Max editor only when no other copies are loaded in the set, because doing so reset the other copies' files and settings to minimums.** [observed, 2026-11-25]
- **Load a rebuilt .amxd by dragging it onto a track or with open -g -b com.ableton.live, never open -a "Ableton Live" file.amxd, which replaces the device on the selected track.** [observed, 2026-11-25]
- **Allow up to a minute for the first Max for Live device load in a session and a few seconds thereafter, because Live holds while Max starts.** [tested, 2026-11-26]

#### Evidence
- 2026-11-03 (observed three times, Live 12.4.16 with Max 9.1.3): `open -g -b com.ableton.live <device>.amxd` logs "Other loadable locations" and does nothing while the device is open in Max; it loads at once after its Max window is closed. A batch test closed eight Max windows first.
- 2026-10-27 (Live 12.4): loading a device while it was open in Max left it blank. Opening the `.amxd` in Max while Live has it loaded can leave the device blank or leave hidden windows.
- 2026-10-26: Opening a preset works in the background. It replaced the instrument on track 1 of the untitled set. A test helper that also deleted itself through Live's API crashed Live (segfault on `delete_device` of its own position).
- 2026-10-26: `open -g -b com.ableton.live <.adv|.amxd>` loads into the open set in the background. Replacing a device on the same track kept the previous instance's look. `delete_device` on itself crashed Live 12.4.7.
- 2026-10-25: `open -a Live file.amxd` did not load the device into a running set. Live segfaulted after loading a hand-built test set.
- 2026-10-27: Live stopped accepting loads during one session: windows kept returning the same image and `open -g` presets were ignored.
- 2026-10-30: After a helper restart the virtual Push face showed only the Push logo.
- 2026-10-29: Opening an `.amxd` already on the track reloads it in Live and keeps its state. Saving identical content seems not to add an undo step.
- 2026-11-07: A chronology device was committed as "tested in Live on the virtual Push"; the user then reported it was not sending MIDI. A MIDI probe found and confirmed the fix.
- 2026-11-03: In Live, the More page's controls (Bend Range, Release, Quantize Cutoff) were drawn on top of the Main page. Either the page-hiding code did not run in Live, or hiding objects does not work there.
- 2026-11-05: Live opened with an empty set: the device did not load because Live was still starting. Loading it again once Live was running worked.
- 2026-11-07: On a fresh audio track, load the source device first, then the main device.
- 2026-11-08 (Max 9.2.0 and Live 12.4 on one Mac, a heavy device loaded in Live, DSP on): (1) the scripted rebuild in standalone Max took over 10 minutes instead of about 1, Max at 48 % CPU, with `read response failed: i/o timeout` on many calls; the saved file showed the attributes had been applied, only the replies timed out. (2) Reopening the file for a one-attribute test left Max at 125 % CPU with no visible windows and its control socket not answering; Max was force-quit and the device file was unchanged. Cause attributed to the device's DSP running in both hosts; not tested with DSP off or with a light device.
- 2026-11-08: Live kept running the copy of the device it loaded before the rebuild. Removing the device from the track and adding it again gave the new version.
- 2026-11-08: The rebuild went cleanly after the device was taken out of Live before opening it in Max: 12 seconds, against more than 10 minutes the time it was not.
- 2026-11-08: When Live is on another Space it stops taking loads and stops redrawing; bringing Live to the front fixed it.
- 2026-11-11: Live opened the user template, not the earlier session's set. The template's devices were read from the file.
- 2026-11-12: `open -g -b com.ableton.live <device>.amxd` while the rig ran a cloned Live started the installed Live 13 Beta (a different process) and loaded nothing into the rig; `open -g -a` with the clone's path loaded the device. Also seen: loads sent while Live was stalled were queued, not dropped (five copies of one test device appeared at once later).
- 2026-11-12: Loading through the Push browser works: the device and its three scripts were copied to a folder in the User Library, then loaded from Add > Device > User Library on the virtual Push.
- 2026-11-12: There were five copies on the track: three earlier load commands, thought ignored, were queued and all ran together.
- 2026-11-13: Live 13.0b25: an instrument `.amxd` passed with the launching open left the instrument slot empty; the probe and source opened later loaded; reopening the instrument then inserted it.
- 2026-11-14: Opening the file did not load the device; Live ignored it. Live's browser index did not have the new file yet, so the fix was to navigate Live's own browser to the device folder.
- 2026-11-14: To drive a device without a panel, it was given a test-only command file, checked every 0.3 s, through which patches can be loaded and checks requested.
- 2026-11-17: The Looplet pack includes 11 presets that come with samples, so playback can be tested without a person: the sample plays, with a waveform, a moving playhead line and turning reels.
- 2026-11-17: The first reload test did not count: opening the same Looplet.amxd again did not replace the running instrument. The rerun loads 9 different Looplet presets instead.
- 2026-11-19: With a test hook (a /tmp command file polled every 500 ms by a v8 Task), a dump written for standalone Max 9.2 was answered by Live's copy (ready=false); a targeted message answered from the standalone copy (ready=true, patch 21 lines).
- 2026-11-19: Opening a device in standalone Max while Live's Max editor held it split the device state.
- 2026-11-20: Nothing from that day had been loaded in Live yet; every picture validated was the preview drawing.
- 2026-11-20: Opening an `.amxd` with Live only starts Live if it was not running; a second call loads the device.
- 2026-11-21: The device went onto whichever track was selected. If the insert did not take, it may have replaced a device on track 3. Undo (Cmd-Z) reverses it.
- 2026-11-22: Opening a device file in Live replaces the selected track's instrument.
- 2026-11-24: A probe loaded in Live, but onto the selected track, which held a Meld in use elsewhere. It was tested quickly and then removed.
- 2026-11-24: A face patch is a Max patch, not a Live device, so Live cannot load it until it is built into one.
- 2026-11-24: Saving a device from Live's Max editor made the other copies of that device in the set reload and lose their files and settings (values went to their minimums). The cause was not explained.
- 2026-11-24: `open -a "Ableton Live 13 Beta" <device>.amxd` replaced the instrument on track 4 of a set in use.
- 2026-11-24: Max for Live devices hold Live while Max loads them: about 18 s for the first one in a session, about 4 s after that. A scripted `load` waits up to 60 s.

#### Conflicts
- (none) The two "blank device" claims describe opposite orders (Max open first, Live open first) and agree that only one editor should hold the file.
- Contradiction (2026-11-12): when the virtual Push rig's cloned Live is running, load with `open -g -a '<rig>/Ableton Live 13 Beta.app' file.amxd` and never `open -b com.ableton.live`, versus the earlier rule to load with `open -g -b com.ableton.live`. The 2026-11-12 rig evidence is newer and shows the bundle id launching the installed copy.

### Max for Live devices cannot see Live-mode button presses or step-held state

Live: 13.0b25 | Push: virtual | recorded: 2026-11-12 | confidence: inferred
#### Rules
- **Do not design around Shift, Select, Duplicate or Undo presses or step-held state unless a User Mode route is proven, because a device cannot see them today.** [inferred, 2026-11-12]
- **Grab only the Push controls the device needs, because ungranted controls stay invisible to the device and grabbing a mode button such as Shift or Select stops it working for Live.** [inferred, 2026-11-13]

#### Evidence
- 2026-11-11: A Max device cannot see "step held". Whether a device can see Live-mode button presses (Shift, Select, Duplicate, Undo) had not been confirmed; the likely route, User Mode, was untested.
- 2026-11-12: Live 13.0b25 virtual Push, a face probe: observers on Shift_Button (id -6) and Jogwheel_Press logged 'shift down / up' and 'jog press (grabbed false, shift true)'; Push Undo set a parameter 3.906 -> 0 and Shift + Undo restored 3.906 while Shift was observed; an ungrabbed jog press still unfocused the device.
- 2026-11-12: While Jogwheel was held, Live's bank view did not open.

#### Conflicts
- Contradiction (2026-11-12): Shift_Button and Jogwheel_Press are readable with a LiveAPI value observer and no grab, and Live's Undo and jog actions still work versus the note's rule that a device cannot see Shift presses, tested Live 13.0b25 evidence being newer and stronger than the note's inferred claim.

### Multiband and Mid-Side racks are plain fixed-chain racks to the LOM

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Drive Multiband and Mid-Side racks as ordinary racks with fixed chains and normal crossover parameters a device can read, set and insert.** [observed, 2026-11-13]

#### Evidence
- 2026-11-12: To a device, both are ordinary racks with fixed chains... The multiband crossovers are normal parameters a device can read and set. A device can also insert both racks.

### Never call LiveAPI from a v8 Task while Live may delete the device; observe view_state instead

Live: 13.0b26 | Push: virtual | recorded: 2026-11-21 | confidence: tested
#### Rules
- **Observe the control surface's view_state from v8 instead of polling LiveAPI in Task timers, because reads in the ~50 ms before notifydeleted log 'Bad parameter value' errors.** [tested, 2026-11-21]
- **Skip every LiveAPI read and call in the ~50 ms before notifydeleted, including focus polls, LED writes, screen frames and grabbed-control releases, because each logs 'Bad parameter value' and Live releases the deleted device's controls itself.** [tested, 2026-11-22]

#### Evidence
- 2026-11-21: A device on the virtual Push, Live 13.0b26: replacing the device through a scripted load gave 64 'Message from Max' error lines per replace in `~/Library/Preferences/Ableton/Live 13.0b26/Log.txt` (SendMessage returned with error 2: Bad parameter value; call send_value 0/123/37: no valid object set; call release_control: no valid object; get: no valid object set). A timestamp trace put both last errors inside the gap before notifydeleted, coming from the poll and an id check. After moving focus to a v8 LiveAPI observer (property = 'view_state') and removing Live reads from the frame and LED Tasks: 0 lines over a full session (load, play view, focused pages, help, unfocus), a replace and a delete.
- 2026-11-21: While Live removes a device there are about 50 ms in which any LiveAPI read or call writes a 'Bad parameter value' error; Live already releases a deleted device's controls.
- 2026-11-21: The screen-state poll wrote 1,138 console lines a minute while a device was open in Max's editor; the observer that replaced it wrote 0.

### Omit an on/off button when the source's Level already reaches -inf

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: observed
#### Rules
- **Omit an on/off button for a source whose Level already reaches -inf, because the level silences it on its own.** [observed, 2026-11-25]

#### Evidence
- 2026-11-24: A noise source set to minus infinity needs no on/off button; the colour control alone (W / P / R) is enough. Applied in the device.

### Push 3 control surface lookup in Live 13: bind by id, not list position

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Find the Push 3 control surface by its id in Live 13, because the reported position is 0 and its id is -1.** [tested, 2026-11-13]

#### Evidence
- 2026-11-12: The Push surface reports a wrong position in Live's list (position 0 and id -1), so the device now finds it by its id.
- 2026-11-12: Following the Push through its LOM path reported the wrong position and misdrew a rack; binding by id fixed it.

### Push 3 d-pad centre 600 ms hold pins the jog wheel to the device

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Pin the jog wheel to the device on a 600 ms d-pad centre hold, reusing the gesture and focus notification already proven in an earlier device.** [observed, 2026-11-13]
- **Hold the d-pad centre to lock the jog wheel before expecting bank paging in the focused view, because the view receives the wheel only while it is grabbed.** [observed, 2026-11-16]
- **Claim the jog wheel only while the device is focused and the page is open, then release it, so Live's own navigation keeps working elsewhere.** [tested, 2026-11-17]

#### Evidence
- 2026-11-12: A d-pad centre hold of 600 ms locks the jog wheel to the device, the same hold as in an earlier device.
- 2026-11-15: The jog wheel still has to be locked first (hold the d-pad centre) before bank paging in the focused view.
- 2026-11-16: On the rig, the jog wheel picked a dot and clicks cycled it Off, On, Inverted. The jog wheel is grabbed only while the device is focused and on this page.

### Push 3 d-pad centre touch: read Nav_Select_Touch without a grab, and Live 13 leaves it free

Live: 13.0b25 | Push: virtual | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Read the Push 3 d-pad centre touch by observing Nav_Select_Touch value (127 on touch, 0 on release) without grabbing it, and treat it as a free gesture because Live 13 makes no screen, light or selection change for it.** [tested, 2026-11-12]
- **Treat only the d-pad centre square as touch-sensitive, because the rest of the Push 3 d-pad does not report touch.** [observed, 2026-11-13]
- **Delay the d-pad centre lock ring by about 150 ms and cancel any pending hold when the centre is pressed, because a press also emits touch and a passing finger should not start the lock.** [inferred, 2026-11-13]

#### Evidence
- 2026-11-12: Live 13.0b25 virtual Push, console probe: get_control_by_name Nav_Select_Touch gave id -2; a value observer logged 127 then 0 for a 0.5 s touch sent as note 13. A 2.5 s touch in Device, Session and Note modes: Push frame md5 unchanged (4bb94803, b5d8c3f3), no light message from Live in the virtual Push's log, selected track and device unchanged. The centre-only touch area was stated from the hardware by the person running the rig.
- 2026-11-12: Design choices: the lock ring is not shown for the first 150 ms or so, and a pending hold is cancelled if the d-pad centre is pressed down (implemented the same day).

### Push 3 device focus state: read view_state ButtonsVisible on the Push3 control surface

Live: 13.0b25 | Push: virtual | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Test view_state ButtonsVisible to know whether the user focused your device on Push 3, since it is the only field that flips false to true on focus.** [tested, 2026-11-12]
- **Give every Push device an unfocused play view and a focused edit view, each with a mock and a test, because a player judges the device from its unfocused state first.** [observed, 2026-11-16]
- **Toggle device focus on a rig by injecting MIDI CC 102, and expect the display to switch views rather than page.** [observed, 2026-12-02]

#### Evidence
- 2026-11-12: Live 13.0b25 virtual Push, a face probe (v8 + live.push): view_state dumped unfocused and after pressing the upper display button (CC 102); the diff was only ButtonsVisible False -> True (IsActive, TrackColor, EncodersTouched, EncodersShowLabel, EncodersValueStyle, EncodersVisualStyle, BankIndex, DeviceVisible, Version and the static Colors/Text/Measurements/Positions unchanged). Jog press (Live's own action) set it back to false.
- 2026-11-12: Saved view_state captures confirm ButtonsVisible is the only field differing with focus (false unfocused, true focused).
- 2026-11-15: Every Push device UI was set to have two views: unfocused, the view for playing, and focused. Every device gets a mock and a test of both views.
- 2026-12-02: During a full labelled capture pass over three devices, injected CC 102 toggled focus each time.

### Push 3 display button 8 maps to Track_State_Button7 above and Track_Select_Button7 below

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Grab Track_State_Button7 for upper display button 8 and Track_Select_Button7 for lower button 8, because the naming is the opposite of the intuitive mapping.** [tested, 2026-11-13]

#### Evidence
- 2026-11-12: Upper button 8 is Track_State_Button7 and lower button 8 is Track_Select_Button7, the opposite of what was assumed (checked on the rig).

### Push 3 double-tap indicator: unfilled dots at rest, filled while the second layer is active

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed
#### Rules
- **Draw the double-tap indicator as unfilled dots at rest and fill them only while the double-tap state is on, so the return gesture is visible.** [observed, 2026-11-17]
- **Always show a chevron plus the next target's name beside a double-tap encoder, switching the name with the layer, so the player sees where a double tap goes and how to return.** [observed, 2026-11-17]
- **Keep dot 1 lit while the encoder is touched or turned and for 0.35 s after release, because the counter is still waiting for a second tap.** [observed, 2026-11-17]
- **Draw the double-tap indicator with 5 px dots at 8 px centre-to-centre (6 px gap) and a 12 px label over an opaque black patch, and draw empty rings as a 1.2 px line in grey 90.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: Two dots work best. They are always unfilled and fill only while double tapping, then return to normal, so the user knows to double tap to return.
- 2026-11-16: The indicator should always say what the double tap is for, and show the original parameter again when the layer changes: a chevron and an offset label, and when on, the chevron and the second parameter's label (for example PW).
- 2026-11-16: When on the second value, the dots go back to rest. That is how the user knows a double tap returns to the other parameter.
- 2026-11-16: While the finger turns the dial, the first dot stays lit; after the finger lifts, dot 1 also stays lit for the 0.35 s in which a second tap still counts.
- 2026-11-16: Chosen size: dots 5 px across, 8 px apart centre to centre, then a 6 px gap. Label: 12 px. Empty rings: 1.2 px line in grey 90.

#### Conflicts
- Contradiction (2026-11-17, 2026-11-16): Dots return to the empty rest state once the layer has switched, so they count taps and do not mark the active layer, versus the earlier rule to fill them while the second layer is active. The 2026-11-16 decision that the dots return to rest is newer.

### Push 3 encoder touch state: read view_state EncodersTouched or observe Track_Control_Touch_N

Live: 13.0b25 | Push: virtual | recorded: 2026-11-11 | confidence: tested
#### Rules
- **Read Push 3 encoder touch from view_state EncodersTouched or a Track_Control_Touch_N observer, because get('value') on the touch proxy always returns 1.** [tested, 2026-11-11]
- **Assume touch and bank observers are unavailable on Push 3 under Live 13 beta and poll at 10 Hz (about 100 ms latency) for touch gestures.** [observed, 2026-11-12]
- **Reserve the Volume, Swing and Tempo encoders from gesture input, because touching them opens Live's own readout overlays such as "Main Output: -38.0 dB" and "Global Groove Amount".** [observed, 2026-11-12]
- **Never treat touch as a safety gate around a turn, since a turn always implies a touch; use touch only for no-turn rests and taps, onset before the first value change, release, and a second finger on another encoder.** [observed, 2026-11-12]
- **Subscribe to Track_Control_Touch_N touch and release messages instead of polling touch state every 50 ms, since polling misses short taps entirely.** [tested, 2026-11-15]
- **Drive touch highlights from the per-encoder Track_Control_Touch_N events instead of polling view_state EncodersTouched, because the poll misses touches while the per-encoder events arrive.** [tested, 2026-11-16]

#### Evidence
- 2026-11-11: Live 13.0b25, virtual Push: get_control_by_name Track_Control_Touch_7 gives a ControlProxy (id -2); get('value') = 1 while touched and after release; an observer on the same proxy reported value 127 on touch and 0 on release; a bench device's 10 Hz poll of view_state EncodersTouched[7] triggered on every touch.
- 2026-11-11: In an earlier test the EncodersTouched observer failed and 10 Hz polling was used instead (about 100 ms latency), which limits every touch-based idea; touch and bank observers did not work and the device polled at 10 Hz.
- 2026-11-11: Touching the Volume, Swing or Tempo encoders shows a readout such as "Main Output: -38.0 dB" or "Global Groove Amount" (virtual Push button test, 2026-10-30).
- 2026-11-11: Dials are always touched anyway; a turn always implies a touch, which makes "touch as a safety gate" meaningless.
- 2026-11-14: A device that checked touch every 50 ms missed short taps; the new way gets a message on every touch and release. The device then counted every tap correctly on the virtual Push.
- 2026-11-15: Touch highlights did not show: the view_state poll misses them, but the per-encoder touch events arrive (log). The device switched to those.

### Push 3 hidden-encoder graphics styles reset on view changes: re-send them from a view_device observer

Live: 13.0b25 | Push: virtual | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Re-send the hidden-encoder styles from a view_device observer, since they reset whenever Push shows another device.** [tested, 2026-11-12]
- **Inside a view_device observer, compare the incoming device against the last shown device and apply styles only when it differs, because request_view_state_change itself re-fires view_device and unguarded re-application loops at roughly 40 Hz.** [observed, 2026-11-12]
- **Guard every view-state or style re-send with a shown-device check, because sending them fires the shown-device observer, which re-sends about 40 times a second.** [tested, 2026-11-13]
- **Keep one style dict per bank (EncodersVisualStyle None/Default, EncodersValueStyle Small/Normal per encoder) and send `call request_view_state_change dictionary <dict>` on `live.object` (Looplet's route, not run by us; from v8 use JSON text, see Argument) only when `dict.compare` says it differs from the last sent, because that guard also stops the loop and lets the device restore Live's dials on banks it does not draw.** [observed, 2026-11-17]
- **Keep one hidden-dial style dict per bank and re-send it only when it differs from the last one sent, since re-sending identical styles self-triggers the redraw loop.** [observed, 2026-11-18]
- **Hide Live's label, value and dial per encoder with request_view_state_change instead of grabbing encoders, because grabbing breaks automation, undo and Delete + touch.** [observed, 2026-11-27]

#### Evidence
- 2026-11-11: Re-sending the styles from a `view_device` observer works, and Live allows it from inside the notification. The styles reset whenever Push shows another device, so the device re-sends them from a `view_device` observer.
- 2026-11-12: Live 13.0b25 virtual Push, a face probe: with 'if (now !== shown || now) apply()' the log showed 'shown true' every 20-30 ms for as long as the device was shown; with 'if (now !== shown)' one line; styles still re-applied after another device was shown and back.
- 2026-11-12: Screen settings were re-sent about 40 times a second. Sending them triggers the "shown device" observer, which sent them again. The device now re-sends only when the shown device changes.
- 2026-11-17: Looplet 1.4 beta (Ableton) holds two embedded dicts (all Default/Normal; None/Small on encoders 2-6), chosen by view_state BankIndex <= 1 and gated by dict.compare against the last sent dict (its comment: prevent endless loop when changing a property of view_state). Live 13.0b25 virtual Push: dials hidden on Main/Mix, restored on Performance/Global, re-hidden after returning from EQ Eight twice.
- 2026-11-17: Looplet prevents the redraw loop by comparing the style it is about to send with the last one. A device can instead compare which device Push is showing, and keep per-bank hidden-dial style dicts guarded by dict.compare.
- 2026-11-27: A device script hid Live's label, value and dial on encoders 1-4 only and grabbed no encoders, so automation, undo and Delete + touch kept working.

### Push 3 jog wheel in Live 13 Device mode: Shift + jog press is free for a device

Live: 13.0b25 | Push: virtual, tethered, standalone | recorded: 2026-11-12 | confidence: observed
#### Rules
- **Reuse Shift + jog press as a device gesture while holding the jog wheel, because Live 13 Device mode treats it exactly like a jog press and Shift + jog turn does nothing.** [observed, 2026-11-12]
- **Grab Jogwheel_Left_nudge and Jogwheel_Right_nudge before giving them a device job, because Live 13 uses a left nudge to unfocus a focused device and moves the selected track with nudges in Session and Note modes.** [tested, 2026-11-12]
- **Grab Jogwheel_Left_nudge and Jogwheel_Right_nudge alongside Jogwheel and Jogwheel_Press when a device needs the second jog direction, because Live 13 returns 1 for both and stops acting on them until release_control.** [tested, 2026-11-12]
- **Lock the jog wheel when you need section navigation, because a device can take control of it and receive its turns.** [tested, 2026-11-13]
- **Grab Jogwheel and Jogwheel_Press for a locked navigation mode, decoding a turn as 1 for right and 127 for left and a press as 127 then 0.** [tested, 2026-11-13]
- **Make parameter navigation an explicit jog-wheel lock you switch into rather than a permanent grab, because Live 13 already uses the wheel for device, rack-chain and bank navigation.** [inferred, 2026-11-13]
- **Keep the jog-lock hold default at 600 ms with 500/600/1000/1500 ms choices, because 600 ms was chosen on the real Push 3.** [observed, 2026-11-13]
- **Use a 600 ms hold of the d-pad centre to lock and to release the jog, since both return 1 within 615-618 ms and Live ignores the jog while locked.** [tested, 2026-11-13]
- **Read Shift from its state without grabbing it, and toggle the peek with Shift + jog press while the jog is locked, because the picture dims to 30 % and restores exactly.** [tested, 2026-11-13]
- **Grab Jogwheel_Left_nudge and Jogwheel_Right_nudge before using them, because an ungrabbed left nudge unfocuses the focused device and Session-mode nudges move the track selection even though both still report 127 on press and 0 on release.** [tested, 2026-11-13]
- **Map Shift + jog turn to device-specific actions such as algorithm selection, because Live 13 leaves that combination unused.** [observed, 2026-11-13]
- **Also use Shift + jog wheel turn as a device gesture in Device mode, since Live leaves Shift + jog turn unbound as well as Shift + jog press.** [inferred, 2026-11-15]
- **Claim, lock or hand a gesture to the jog wheel only while the device is focused, and release it the moment focus is lost, because unfocused the jog wheel drives Live's device navigation.** [observed, 2026-11-16]
- **Bind jog turn to selection, jog click to opening a page and left nudge to going back only in the focused view, keeping pages one level deep.** [observed, 2026-11-16]
- **Avoid locking grabbed Push controls for the session, because a locked jog wheel or grabbed dials stop working in Push's own browser and settings screens.** [observed, 2026-11-23]
- **Release encoder grabs deliberately in testing, and do not grab the Push 3 jog wheel from a device unless you release it, because a grabbed jog wheel stays locked for the rest of the Push session and stops working everywhere on Push until the Push restarts.** [observed, 2026-11-27]

#### Evidence
- 2026-11-12: Live 13.0b25 virtual Push, one device on the track: jog press unfocused the focused device (frame 0933a520 -> 5a24bcc2, view_state ButtonsVisible true -> false); Shift + jog press gave the identical frame 5a24bcc2; Shift + jog turn and plain jog turn left the frame unchanged. Not tested with several devices or racks.
- 2026-11-12: Live 13.0b25 virtual Push (nudge CC 93 left, CC 95 right), probe observers on Jogwheel_Left_nudge (id -7) and Jogwheel_Right_nudge (id -8): every nudge logged value 127 then 0 without a grab. Device mode, device focused: right nudge left frame and view_state unchanged, left nudge set ButtonsVisible true -> false (unfocused); device unfocused: no change. With both nudges grabbed and the device focused, a left nudge left it focused (frame aed21098 unchanged); after release the same nudge unfocused it. Session mode: right nudge from the last track removed the clip-grid track highlight, two left nudges ended with 5-Audio selected (selected_track); the Note mode screen showed the same frames.
- 2026-11-12: Live 13.0b25 virtual Push, a patch-mode device: grab Jogwheel_Left_nudge -> 1, grab Jogwheel_Right_nudge -> 1; with the device focused a left nudge (CC 93) left view_state ButtonsVisible true and reached the device ('nudge -1 at mod'); after release the same nudge set ButtonsVisible false (Live unfocused the device).
- 2026-11-12: A parallel rig test confirmed that a device can lock and take control of the jog wheel to navigate the parameters of a device.
- 2026-11-12: A grabbed jog wheel's turn arrives as 1 (right) or 127 (left), and its press as 127 then 0.
- 2026-11-12: In Live 13 the jog wheel already does a lot in Device mode, so navigating parameters has to be a mode you switch into.
- 2026-11-12: The default hold time was set to 600 ms.
- 2026-11-12: Locked after 615-618 ms, both grabs return 1; the same hold releases, and Live reacts again.
- 2026-11-12: Shift is readable without grabbing it (log "shift down / up"). Shift + jog press while locked toggles the peek: the picture dims to 30 %, Live's top row and encoder labels show, and off restores the exact frame.
- 2026-11-12: Device mode, device focused: a left nudge unfocuses the device, like a "back"; right nudge does nothing. Session mode: nudges move the track selection. A device can watch both nudges without grabbing them. Each push arrives as 127 on press, then 0 on release, and Live still does its own thing.
- 2026-11-12: Shift + jog turn changes a device's algorithm while you hear it; Live 13 does not use this combination.
- 2026-11-14: Shift + turn steps to the previous or next voice and Shift + press mutates the current voice. Live does not use Shift with the jog wheel in Device mode, so nothing clashes.
- 2026-11-15: The jog wheel cannot be used when unfocused, because Live uses it for device navigation now. A previous d-pad-centre lock that worked unfocused was removed.
- 2026-11-15: Pattern: the jog wheel is the device's only while focused. It moves the selection, a click opens a page, and a left nudge goes back.
- 2026-11-15: In Live 13 the jog click switches focus both ways: one press focuses the device, the next press unfocuses it. Three presses in a row on the virtual Push showed it.
- 2026-11-16: No stock device lets a device take over the jog wheel. Live keeps it for navigation: one turn moves between devices, one click toggles focus. A lock on the right nudge was this project's own idea and does nothing visible until you already know it is there.
- 2026-11-22: When the jog wheel is grabbed and locked, it becomes unavailable for everything on Push (browser, settings and so on), and the same holds for the dials, which is strange.
- 2026-11-27: A grabbed jog wheel stays locked for the rest of the Push session.
- 2026-11-30: A Push 3 standalone check failed: once the device locks the jog wheel, the jog wheel stops working everywhere on Push.

#### Conflicts
- Contradiction (2026-11-16, 2026-11-15): A jog press toggles device focus on and off in Live 13 (focused/unfocused/focused over three presses) versus Shift + jog press being free for a device because Live treats it like a jog press, and the three-press virtual-Push test is newer and tested-confidence rather than observed.

#### Reference claims
- **Do not design a jog-wheel takeover: leave turns and clicks to Live's navigation and put device controls on other gestures, because no stock device takes the wheel over and hidden gestures are undiscoverable.** [inferred, 2026-11-17]

### Push 3 pad_layout is read-only and misnames XYZ and Custom Layout

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: observed
#### Rules
- **Treat pad_layout as read-only and wrongly named on XYZ and Custom Layout, and do not look for layout storage in the Live API.** [observed, 2026-11-12]

#### Evidence
- 2026-11-11: `pad_layout` is read-only and reports the wrong name on XYZ and Custom Layout, so a device cannot select or even see a custom layout. `get_data` does not exist in the Live API there.

### Push 3 pad layouts: the 64 Notes grid and the layout cycle

Live: not stated | Push: not stated | recorded: 2026-11-04 | confidence: observed
#### Rules
- **Expect the 64 Notes layout to map +1 semitone per pad to the right and +5 per row up, with the root at bottom-left; the Layout button cycles 64 Notes, + Macro Variations, Sequencer, Sequencer + 32, XYZ.** A face or test must match this grid. [observed, 2026-10-30]
- **Load an instrument on the track before mapping Push layout names, because an empty MIDI track shows only the cleared grid and a context-dependent cycle.** [observed, 2026-11-11]
- **Treat Live 13's Custom Layout as a new layout to probe, since it appears after XYZ and lights no pads initially.** [observed, 2026-11-11]
- **Use the 'Melodic: Sequencer + 32 Notes' layout to demonstrate clip writing, because the top 32 pads redraw the clip's notes and the playing step within one redraw of each edit.** [observed, 2026-11-13]
- **Take over the pad grid only in the 64 Notes layout and never inside a Drum Rack, where the pads mean something else.** [observed, 2026-11-18]

#### Evidence
- 2026-10-30: 64 Notes: +1 semitone per pad to the right, +5 per row up, root at bottom-left. Layout cycles 64 Notes, + Macro Variations, Sequencer, Sequencer + 32, XYZ (Push 3, captured behaviour).
- 2026-11-10: On an empty MIDI track the Push screen showed only the empty-track view in every layout state; with an Instrument Rack loaded, the named layouts appeared. The cycle depends on context such as a device on the track.
- 2026-11-10: Live 13 showed 64 Notes + Macro Variations, Sequencer, Sequencer + 32 Notes, XYZ, Custom Layout (all pads unlit), then back to 64 Notes.
- 2026-11-12: In Note mode with the 'Melodic: Sequencer + 32 Notes' layout, the top 32 pads show the clip's notes for C3, and the playing step lights green. Each turn of an encoder on the Push changed the lit steps within the next redraw. Frames checked against the expected pattern.
- 2026-11-17: A device design takes the pads only in the 64-note layout and never inside a Drum Rack.

#### Conflicts
- None.

### Push 3 SysEx command ids, Live's power and audio polls, User Mode input and button CCs

Live: 12.4.15 | Push: virtual, standalone, tethered | recorded: 2026-11-04 | confidence: tested
Firmware package 1.5.4 (XMOS 1.0 build 91), Live 12.4.15. Behaviour comes from MIDI captures on the hardware; the command descriptions below say what each captured command did.

#### Rules
- **Address Push 3 SysEx as `F0 00 21 1D 01 01 <cmd> ... F7`.** The commands are Ableton-internal and undocumented, so a firmware update can change them. [tested, 2026-10-30]
- **Read the recurring `3A` and `38` SysEx as replies to Live's polls, not a heartbeat.** Live sends a power-state query (`0x3A`) about once a second and an audio-controls query (`0x38`) about every 300 ms; idle hardware sends only Active Sensing (`FE`, about every 260 ms) on Live Port and User Port, nothing on External Port, and no SysEx. In one long session `0x38` was sent 48766 times and `0x3A` 12191 times. [tested, 2026-10-30]
- **Query power state with `F0 00 21 1D 01 01 3A F7`.** Reply `F0 00 21 1D 01 01 3A <status> <level> F7`: in `status`, bit `0x20` = power supply connected, `0x08` / `0x10` = short / long power-button press; `level` = battery 0 to 100 %. Observed `22 64` (supply connected, 100 %) and `21 55` (85 %). The hardware answers `3A` to any sender, with no Live involved. Which low-bit value means charging is not yet known; only bit `0x20` and the level byte are confirmed. [tested, 2026-10-30]
- **Send a `0x38` poll with at least one audio-control id.** The request lists ids and the reply repeats `id lo hi` for each; a `0x38` request with no ids gets no reply. Ids: `0x0D` sample rate, `0x18` / `0x19` ADC overflow channel 0/1 (the input clip indicators), `0x1E` master DAC volume, `0x3A` external sample rate, `0x3B` external clock valid, `0x3C` external clock select. [tested, 2026-10-30]
- **Use the command table:** `0x0A` mode switch (`0` Live, `1` User); `0x20` pad velocity curve (chunks of 16); `0x26` set pad parameter (`26 07 <pad> <value> 00`, Live's most frequent message); `0x37` set audio controls (`id lo hi` triples); `0x38` get audio controls; `0x39` power command (`01` power off, `02` clear short press, `05` clear long press); `0x3A` get power state; `0x3B` set arbitrary RGB LED colour (`3B 00 <led> r_lo r_hi g_lo g_hi b_lo b_hi`); `0x3E` get host mode; `0x42` get firmware update results (`42 <n>`); `0x43` get pad velocity curve. The Push 2 commands are unchanged (`0x03` palette entry, `0x06` LED brightness, `0x08` display brightness, `0x17` touch-strip config, `0x19` touch-strip LEDs, `0x1E` aftertouch mode, where Push 3 adds value `02` = MPE). Touch-strip config ids: `0x0C` / `0x0D` / `0x0E` (X axis output type, CC, relative down position) and `0x1A` / `0x1B` / `0x1C` (same for Y). [tested, 2026-10-30]
- **Read sysex `06` (LED brightness), `08` (display brightness) and `19` (touch-strip LEDs) when mirroring a Push.** Live sent LED brightness `7F` (127, the maximum) and display brightness `7F 01` (255); in mod-wheel mode it lights all 31 strip LEDs bright, in pitch-bend mode it dims them all. A face that ignores them cannot dim or light the strip like the hardware. [observed, 2026-10-30]
- **Send New as CC 92 and the d-pad centre press as CC 91 on Push 3.** CC 87 is the Push 2 number and does nothing on Push 3. [tested, 2026-10-30]
- **With Live closed, a Mac program can drive a Push 3 by sending the User Mode SysEx (`0A 01`) and reading the User Port.** Pads arrive as MPE with one channel per finger, encoders as CC 72-76 each with a touch note, and the touch strip as pitch bend. Verified on a Push 3 with Live closed. [tested, 2026-11-01]
- **Light Push pads from a User Mode device with RGB SysEx (`3B`) on either port.** A plain palette note lit only when sent on the User Port (the port Live considers active) and did not light from the Live Port, while `3B 00 <note> r g b` lit from both. [tested, 2026-10-31]
- **Look up each CC or note in the Push controller map before sending test MIDI, pick one with no set-changing action (CC 82 is Save), and release every press you send.** [observed, 2026-11-11]
- **Look up a Push control's CC number before using it in a timing or stress test, because CC 82 is Save.** [observed, 2026-11-12]

#### Evidence
- 2026-10-30: A query `> F0 00 21 1D 01 01 3A F7` was answered `< F0 00 21 1D 01 01 3A 22 64 F7`; an idle 20 s capture shows only `FE`. This settles an open item in the push-hack project's live-handshake notes.
- 2026-10-30: On Push 3 the New button is CC 92 (87 is the Push 2 number) and the d-pad centre press is CC 91; LED brightness `7F`, display brightness `7F 01` and the strip LED behaviour per mode were read from Live's traffic.
- 2026-11-01 (Live closed): pads arrive as MPE, one channel per finger; encoders as CC 72-76, each with a touch note; the touch strip as pitch bend.
- 2026-10-31 (Live closed, user-observed): a palette note on the User Port lit a pad, on the Live Port it did not; RGB SysEx lit from both ports.
- 2026-11-11: A virtual Push latency test sent 20 messages as CC 82 with values 0-19, which hit the Push's Save button with no release. Live showed no save and no dialog and the template kept its date, and `B0 52 00` was sent afterwards. The traffic went through the virtual Push's WebSocket, not Max.
- 2026-11-11: CC 82 was picked at random for that timing test and turned out to be the Push's Save button. Nothing was saved: the template's date is unchanged.

#### Conflicts
- None.

#### Reference claims
- Which `status` low-bit value means charging is unknown (see Rules).

### Push 3 Tempo/Swing encoder press cycles Tempo, Swing Amount and Global Groove

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Count Tempo/Swing encoder presses to drive a three-state overlay, because each press cycles Tempo, Swing Amount and Global Groove Amount and wraps back to Tempo.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: The press cycles through three modes, Tempo, Swing Amount, Global Groove Amount, which is why there are three dots. One more press brings it back to Tempo.

### Push 3 touch input arrives about 100 ms late: design only slow gestures

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: observed
#### Rules
- **Design Push 3 touch interactions around slow gestures only, because touch arrives roughly 100 ms late and fast rhythmic touch and onset/release boundaries are unreliable.** [observed, 2026-11-12]
- **Do not promise stock-overlay latency from a device, because the 10 Hz touch poll adds up to 100 ms and a device picture reaches the Push about 108 ms after input, versus one frame for Live's Push script.** [tested, 2026-11-12]
- **Prefer a direct touch or button gesture over touch-then-grab, because the grab must be held during the touch and encoder touch arrives about 100 ms late.** [observed, 2026-11-13]
- **Budget one ~33 ms screen-update frame when validating Push 3 hold thresholds, since a 600 ms hold measured 627 ms lock and 630 ms release.** [tested, 2026-11-13]
- **Use Push encoder touch only for highlights that a resting finger can trigger, because encoder touch arrives about 100 ms late.** [observed, 2026-11-13]
- **Use Push touch for hold-to-toggle gestures of a second or more, but never for anything that must feel instantaneous.** [tested, 2026-11-14]

#### Evidence
- 2026-11-11: Touch is polled at about 100 ms, so only slow gestures are viable. Boundaries from onset and release are weaker than they look, because both events arrive about 100 ms late.
- 2026-11-11: The 10 Hz poll adds up to 100 ms, and a device's picture reaches the Push about 108 ms after an input, while the stock overlay comes from Live's Push script within one frame.
- 2026-11-12: Touch reaches the device about 100 ms late. It also needs the jog press grabbed during the touch, which is fragile.
- 2026-11-12: A 600 ms hold locked after 627 ms and released after 630 ms (the extra 30 ms is the screen updating every 33 ms).
- 2026-11-12: Touch reaches the device about 100 ms late, so the highlight appears just after the finger lands. That is fine, because you rest your finger on an encoder before turning it.
- 2026-11-12: Touch arrives about 100 ms late, which does not matter for a 2-second hold (encoder-touch tests).
- 2026-11-14: A table shows single, double, triple and very fast taps all arrive about 100 ms late, and the spacing between taps stays within about 5 ms. To count taps, the spacing is all that matters.

#### Conflicts
- Contradiction (2026-11-15, 2026-11-14): Encoder tap spacing stays accurate to about 5 ms so taps can be counted by interval versus the note's rule that fast rhythmic touch is unreliable; the 2026-11-14 measured table is newer and tested.

### Push 3 view-state writes: only the labels, values and dials keys take effect

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Send only the labels, values and dials view-state keys, because writes to DeviceVisible, ButtonsVisible, IsActive, BankIndex, TrackColor and EncodersTouched are ignored.** [tested, 2026-11-13]

#### Evidence
- 2026-11-12: Writes to `DeviceVisible`, `ButtonsVisible`, `IsActive`, `BankIndex`, `TrackColor` and `EncodersTouched` were all ignored, while a known setting sent the same way worked.

### Push and Move takeover: gate on the appointed device, release grabs, and avoid Live's own shortcuts

Live: 13.0b25 | Push: virtual | recorded: 2026-11-04 | confidence: tested
#### Rules
- **These Push 3 combinations are confirmed on the Push screen with a clip present; use them when a takeover must not clash with Live's own behaviour:** Shift+Undo redoes the last undone action; Select + clip pad selects the clip without launching it; Shift+Stop stops all clips; Shift+Record toggles Arrangement recording. [tested, 2026-10-30, 11378aa1]
- **Gate Push takeover on the appointed device (`IsDeviceAppointed`, the device Live's blue hand points at), not the selected device.** The two diverge when the user clicks a track header, and controllers follow the appointment. [observed, 2026-04-24]
- **Register Move as a control surface in Live > Preferences > Control Surfaces before probing its LOM.** With no registration all 7 `control_surfaces` slots return id 0; Control Live mode alone is insufficient. [tested, 2026-04-15]
- **Grab Jogwheel and Jogwheel_Press by their control id to take the jog wheel from Live, observing 1/127 for turns and 127/0 for presses, and call release_control to hand it back immediately.** [tested, 2026-11-12]
- **Release every grabbed control when the mode turns off, when the Push shows another device, and in notifydeleted, because a held grab keeps swallowing Live's jog until the device is refocused.** [tested, 2026-11-13]
- **Gate pad takeover on pad_layout == note.melodic.64_notes and on canonical_parent not being a Drum Rack chain, and treat a grab as complete only after a deferred (deferlow) wait, since the API sends no grab-complete notification.** [observed, 2026-11-17]

#### Evidence
- 2026-10-30: Shift+Undo redoes the last undone action; Select + clip pad selects the clip without launching it; Shift+Stop stops all clips; Shift+Record toggles Arrangement recording (confirmed on the Push screen with a clip present).
- 2026-04-15: When Move is not registered in Live > Preferences > Control Surfaces, all 7 control_surfaces slots return [id, 0]. Control Live mode alone is insufficient.
- 2026-04-24: Notes from a Push 3 + Move takeover guide: IsDeviceAppointed is not IsDeviceSelected; a takeover device used it as its gate.
- 2026-11-12: Live 13.0b25 virtual Push, console probe: control names include Jogwheel, Jogwheel_Press, Jogwheel_Tap, Jogwheel_Left_nudge, Jogwheel_Right_nudge (355 names). Free: jog press changed the Push frame 4bb94803 -> 6eb2a84f (bank view), second press restored it. Grabbed (grab_control returned 1 for both): press and turn left the frame at 4bb94803 and the observers logged value 1, 127 for the turn and 127, 0 for the press. After release_control: press opened the bank view again (6eb2a84f).
- 2026-11-12: Test 2 passed: with the lock on, a left nudge kept focus and reached the device; off, it unfocused the device and a jog press refocused it (grab/release returned 1).
- 2026-11-17: Looplet 1.4 beta's takeover patch: property pad_layout compared with note.melodic.64_notes; Drum Rack detected through the `canonical_parent` of this_device and its type; appointment read from a live.observer on appointed_device; the pad-matrix grab waits `del 200` then `deferlow` (patch comment: the API gives no grab-complete notification).

#### Conflicts
- None.

### Reveal dot rulers only while an encoder is touched and highlight the linked control in white

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Keep the face bare at rest, reveal dot rulers only while an encoder is touched, and brighten the linked control in white instead of the accent orange.** [observed, 2026-11-13]

#### Evidence
- 2026-11-12: The dot ruler looks best because it only displays when an encoder is touched, and the parameter linked to the encoder gets more luminosity. The white brightening reads more clearly than the orange highlight did.

### Select operators or engines with upper buttons 1-6 while a device is focused, as Meld does

Live: not stated | Push: virtual | recorded: 2026-11-17 | confidence: observed
#### Rules
- **Wire upper buttons 1-6 to operator or engine selection while the device is focused, lighting the chosen button in its role colour, as Meld does.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: Upper buttons became the engine select. Implemented and tested on the virtual Push: pressing button 3 jumped to op 3, button 6 to op 6 and button 1 back to op 1. Upper buttons are now operator select only.

### Sequencer Clip steps are unavailable through Max for Live's LiveAPI (Live 13)

Live: 13.0b25 | Push: not stated | recorded: 2026-11-11 | confidence: tested
#### Rules
- **Do not plan a device that reads or writes Sequencer Clip steps through LiveAPI in Max for Live; use plain notes clips with add_new_notes instead.** [tested, 2026-11-11]
- **Identify Sequencer Clips by midi_clip_type reading 1 (read-only) and expect LOM-written notes to stay hidden and be dropped on Convert.** [tested, 2026-11-12]
- **Test the clip type first: notes written into a Sequencer Clip from a device stay hidden and are lost when the clip is converted.** [tested, 2026-11-12]
- **Do not look for Push's rhythm generator through LiveAPI; write the notes into a clip yourself, as a pattern-generator device would, because Live does not expose the generator to Max devices.** [tested, 2026-11-13]

#### Evidence
- 2026-11-11: Live 13.0b25, v8 LiveAPI: ClipSlot `info` lists only create_audio_clip, create_clip, delete_clip, duplicate_clip_to, fire, set_fire_button_state and stop. Calling a sequencer-clip creation function returned the same as a made-up function name and created no clip; reading sequencer step properties returned the same as a nonexistent property; the path 'clip step_sequencer' gave id 0; setting the clip type left midi_clip_type at 0.
- 2026-11-11: `midi_clip_type` is 1 for them and is read-only. Their steps are invisible to the LOM note functions, and notes written in through the LOM are hidden and then dropped on Convert.
- 2026-11-11: A created Sequencer Clip answers as if every LOM member is absent: writes behave like a made-up function name and reads like a missing property.
- 2026-11-11: A device can only tell that a clip is a Sequencer Clip. That matches the earlier test: notes written into one stay hidden and are lost when the clip is converted.
- 2026-11-12: A Max device cannot reach the generator through the Live API, because Live does not expose it there.

### Show Push help only in the focused view

Live: not stated | Push: not stated | recorded: 2026-11-22 | confidence: observed
#### Rules
- **Show Push help only while the device is focused so play, menu and bank views stay uncluttered.** [observed, 2026-11-22]

#### Evidence
- 2026-11-21: Recorded design decisions: dots on the voice encoder, and help stays in the focused view only.

### Unfocused Push 3 views can use only encoder turns, taps and double taps

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed
#### Rules
- **Design unfocused Push views around encoder turns, taps and double taps alone, because the jog wheel and Live's own rows are unavailable while a device is unfocused.** [observed, 2026-11-16]
- **Give every Push device both an unfocused and a focused view, and keep the jog wheel and full screen takeover for the focused view only.** [observed, 2026-11-16]
- **Split the Push screen into an unfocused playing view holding only the encoders between Live's two rows, and a focused editing view that owns the whole screen, upper buttons and jog wheel.** [observed, 2026-11-16]
- **Do not use upper-button tabs for extra sections on a dense Push view; put them on the encoders, jog wheel and touch instead, because the user rejected the button version as too cluttered.** [observed, 2026-11-16]

#### Evidence
- 2026-11-15: While a device is unfocused, the jog wheel belongs to Live for device navigation, so an unfocused view uses only turns, taps and double taps on the encoders.
- 2026-11-15: Every Push device UI has two views, unfocused and focused.
- 2026-11-15: Unfocused is for playing: the space between Live's two rows, encoders only. Focused is for editing: the whole screen, plus the upper buttons and the jog wheel.
- 2026-11-15: A design with upper-button tabs for extra sections was rejected as too cluttered and reverted.

### Use a static fill rather than a blink for Push encoder tap feedback

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed
#### Rules
- **Use a static fill instead of a blink animation for Push encoder tap feedback, because blinking reads as too much on screen.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: The blinking animation was judged too much; a plain fill is enough, so the double-tap dots fill without blinking.

### v8liveapi floods 'get: no valid object set' when the device is open in Max's editor

Live: not stated | Push: not stated | recorded: 2026-11-22 | confidence: observed
#### Rules
- **Guard every v8liveapi call against an unresolved object, because opening an M4L device in Max's editor floods Live's console at about 1,000 lines a minute.** [observed, 2026-11-22]
- **Read Live's log at the moment Max's editor closes and the device reloads, because the reload can emit a burst of Bad parameter value and no valid object errors.** [observed, 2026-11-22]

#### Evidence
- 2026-11-21: While a device was open in Max's editor, the Push script flooded Live's console with errors (about 1,000 lines a minute); the flood started exactly when the device was opened in Max's editor. Once the screen-state poll was replaced, it was down to one line.
- 2026-11-21: One small burst is left: 17 Bad parameter value errors plus one no valid object error, all at the moment Max's editor closes and the device reloads (22:15:15).

### view_state is empty outside Push 3 Device mode, the only mode hint a device gets

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Gate Device-mode-only behaviour on view_state being non-empty, because a device cannot see the Push mode and it is empty in Session and Note.** [observed, 2026-11-13]

#### Evidence
- 2026-11-12: The screen state is empty outside Device mode. Making the check tolerant and rerunning... A device can't see which mode the Push is in.

### Watch Push 3 controls without grabbing them; pads only outside melodic Note mode

Live: 13.0b28 (virtual Push), 13.0.0 on Push software 13.0b26 | Push: virtual, standalone | recorded: 2026-12-01 | confidence: tested

#### Rules
- **Put a `value` observer on each control with no `grab_control`.** A `LiveAPI` with `property = "value"` on `live_app control_surfaces N controls M` fires on presses, turns and touches, and the Push keeps working as usual. `info` on a control does not list `value`, yet it works. [tested, 2026-12-01]
- **Pads in melodic Note mode are not visible** to observers, `Button_Matrix` or `grab_midi`: the Push sends them straight to the track's MIDI input. Pads report in Session mode and on audio tracks. [tested on the virtual Push, 2026-12-01]
- **The touch strip's observed value is the low 8 bits of the pitch bend as a signed number** (`(0, 65)` gives -128). For the full 14-bit position use `grab_midi` on the surface and read `received_midi`; on the virtual Push this did not block Play, Session or Note, and it also passes Live's own `3A`/`38` SysEx replies. Release it in `notifydeleted`. [tested on the virtual Push, 2026-12-01]
- **`Scene_Launch_Button7` is the top scene button, `Scene_Launch_Button0` the bottom.** [tested on the virtual Push, 2026-12-01]

#### Evidence
- 2026-12-01, Live 13.0b28, virtual Push: 176 of 176 control entries attached, no Live log line; seven touch-strip value pairs matched the 8-bit rule, for example (10,64) gives 10, (0,65) gives -128 and (127,127) gives -1. Push 3 standalone 13.0b26: 166 individual controls observed (the 10 container entries skipped). Study: `../studies/2026-12-01-push-bridge-and-remote-testing.md`.

### Track.insert_device takes Live's own device names only, never an .amxd

Live: 13.0b28 | Push: none | recorded: 2026-12-01 | confidence: tested

#### Rules
- **Use `insert_device(name, index)` for Live's devices or an empty "Max Audio Effect" only.** `"Reverb"` and `"Max Audio Effect"` were inserted; an `.amxd` by name, file name or full path gave "Device ... not found". To load your own devices remotely, use a Remote Script (`standalone.md`). [tested, 2026-12-01]

#### Evidence
- 2026-12-01, Live 13.0b28, a fresh audio track, five calls with the replies quoted in `../studies/2026-12-01-push-bridge-and-remote-testing.md`.

### Act on a Push screen button's press event, not its release

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Trigger a Push screen button's action on its press event only, because release handling failed in testing.** [observed, 2026-11-27]

#### Evidence
- 2026-11-27: A device acted on its Add button's press only; handling the release failed in testing.

### Avoid naming a Push list exactly 'Sync': it crashes the Push screen update

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Avoid naming a Push list exactly "Sync", and never use a name from Ableton's generic icon names as a parameter short name, because a list named "Sync" crashed the Push's screen update.** Also avoid spaces in list entries. [observed, 2026-11-27]

#### Evidence
- 2026-11-27: A list named exactly "Sync" crashed the Push's screen update. A second device hit two naming traps: spaces in list entries, and a short name taken from the Push's icon names (the "Sync" crash).
- Different case, same name: on 2026-11-11 (Live 13.0b25, virtual Push) a toggle named `Sync` with value Small and visual None drew a one-line list and showed no crash (see the custom knobs section). The crash was seen on a list, on versions the note does not state.

### Bind a custom Push 3 mode to Shift + Capture and leave plain Capture stock

Live: not stated | Push: virtual | recorded: 2026-11-30 | confidence: observed

#### Rules
- **Bind a custom Push 3 mode to Shift + Capture and leave plain Capture as Capture MIDI, so no stock feature is lost.** [observed, 2026-11-30]

#### Evidence
- 2026-11-30: Shift + Capture on a drum track opened a custom mode, and plain Capture kept its stock job (Capture MIDI) throughout.

### Expect a click when switching effect types that allocate; schedule type changes outside performance

Live: not stated | Push: not stated | recorded: 2026-12-02 | confidence: observed

#### Rules
- **Expect a click or dropout on Push when switching effect types that allocate, such as a granular processor or a second reverb, and schedule type changes outside performance; note playback caused none.** [observed, 2026-12-02]

#### Evidence
- 2026-12-02: A test produced one audio dropout, while it switched to a heavy sound that loads two such effects. There were none while notes played.

### Fill Drum Rack pads with Simpler, because Drum Sampler's API cannot load a sample from a device

Live: not stated | Push: not stated | recorded: 2026-11-30 | confidence: observed

#### Rules
- **Fill Drum Rack pads with Simpler, because Drum Sampler's API exposes no way to load a sample file from a device.** [observed, 2026-11-30]

#### Evidence
- 2026-11-30: Drum Sampler could not load a file from a device; its API has no way in. New pads used Simpler as the fallback.

### Live API cannot save a set to a chosen path: Save As is a macOS file window

Live: not stated | Push: not stated | recorded: 2026-11-28 | confidence: observed

#### Rules
- **Plan a manual or full-screen Save As step, because the Live API offers no path-targeted save and a command-line client for Live can only press buttons in Live's own dialogs.** [observed, 2026-11-28]

#### Evidence
- 2026-11-28: Live's API has no way to save a set to a chosen path. Save As opens a macOS file window, which a command-line client can not drive.

### Real Push encoder and button input cannot be injected from the Mac

Live: not stated | Push: not stated | recorded: 2026-12-01 | confidence: tested

#### Rules
- **Do not fake Push hardware input with receive_value or the control-surface object, because Max for Live refuses the call.** [tested, 2026-12-01]
- **Drive encoders the device does not grab through their Live parameter, because an injected turn reaches only the device's own reaction.** [tested, 2026-12-01]
- **Keep the grabbed-encoder-to-Live-parameter path out of recipes and label it unmeasured until a rig test proves it.** [observed, 2026-11-28]

#### Evidence
- 2026-12-01: A Drive parameter stayed at 6.0 after 8 injected encoder turns; another parameter, Rate, stayed at 99. Called properly, Max for Live refuses the call outright. Test loops drive such encoders through the parameter instead.
- 2026-11-28: Setting a Live parameter from a grabbed encoder was never measured. The recipe says so instead of giving code.

### Re-select the device after replace_sample: Live jumps to the new Simpler

Live: not stated | Push: not stated | recorded: 2026-11-30 | confidence: observed

#### Rules
- **Select the device again after filling a pad with replace_sample, because Live switches to the new Simpler and hides the overlay while the pads stay in takeover.** [observed, 2026-11-30]

#### Evidence
- 2026-11-30: After filling a pad, Live jumped to the new Simpler. The screen showed its waveform instead of the device's overlay, while the pads stayed in sampling mode.

### Retry the Push surface lookup until the surface exists

Live: not stated | Push: not stated | recorded: 2026-12-02 | confidence: observed

#### Rules
- **Retry acquiring the Push surface until it exists, because a script can start before the Push is up and otherwise stays on "surface none" forever.** [observed, 2026-12-02]

#### Evidence
- 2026-12-02: A device script logged "surface none": it looked for the Push before the Push was up and never retried.

### Take over Push 3 pads as a temporary mode and hand them back untouched

Live: 13.0b28 | Push: virtual | recorded: 2026-11-30 | confidence: tested

#### Rules
- **Store the selected device, select the Max device, grab the 64 pads, forward presses as notes, then release and reselect the stored device, because Push repaints its stock layout on release.** A sampling mode built as a temporary layer over a drum track looked feasible: the device steps in front, takes the screen and pads, then hands them back. [tested, 2026-11-30]
- **Delay the pad repaint by about 300 ms after grabbing the Push pads, because the takeover blanks them right after the device colours them.** [observed, 2026-11-30]

#### Evidence
- 2026-11-30, Live 13.0b28, virtual Push: Shift + Capture in and out 20 of 20 twice; the screens before and after were byte-identical; stock drum colours 122/123/124 came back on release; a forwarded press on a filled pad peaked the track meter at 0.72; Capture grabbed only while Shift is held left plain Capture making a clip (Capture MIDI); a selected_track observer closed the mode on a track change and left the user on the chosen track.
- 2026-11-30: Taking over the pads blanks them right after the device has coloured them; painting 300 ms later solves it.

### Use a log line instead of show_message in a Remote Script

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: tested

#### Rules
- **Use a log line instead of show_message in a Remote Script, because Live never builds the text object it needs.** [tested, 2026-11-25]

#### Evidence
- 2026-11-25: show_message could not be called from a Remote Script: Live would not build the text object it needs.
