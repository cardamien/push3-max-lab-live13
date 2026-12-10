# Loading samples into a Max for Live device from Push's browser

How a Max for Live device gets Push 3's own sample browser: what the device must contain, what activates the swap, what the device receives, and what Push shows. Everything here was measured on the virtual Push, none of it on a real Push 3 yet.

Versions: needs **Live 13.0b30 or later** (Ableton's Push 13.0b30 release notes: "Samples can now be loaded on Max for Live devices"). Measured on Live 13.0b30 (build 2026-12-03_ced01f5de5) with the bundled Max 9.2.1. On Live 12.4.16 the same steps do not work (see the last finding). Results from the virtual Push are provisional until checked on a real Push 3 (`CONTRIBUTING.md`, "Versions"). Testing on Push 3 standalone will follow as soon as its beta is updated; this guide will be updated with the result.

## Make it work

1. Put one `live.drop` in the device. Leave its **Parameter Mode Enable** attribute on (`parameter_enable 1`, the default).
2. Connect its left outlet to whatever loads a file in your device, exactly as you would for a drag from Live's browser.
3. Save the device. Push reads the `live.drop` when the device loads, so load the saved device in Live (do not add the object while it is running).
4. On Push: select the device, press Browse, press the lower-left display button until **Sample** is lit, open a folder, turn the jog wheel to a file and press it. The file reaches your `live.drop` as a drop.

5. Ship the device's samples in the device's own folder, best in a subfolder such as `Samples/`, and tell users to load the device from that folder. Push's Sample mode then opens there ([details](#sample-mode-opens-in-the-folder-the-device-was-loaded-from-so-ship-the-samples-there)).

Nothing else is needed: no extra object, no script, no Live API call, no visible drop area. The device stays on the track; Push does not replace it.

## How do I...

| Task | Go to |
|---|---|
| Make Push offer samples to my device | [Push offers its sample browser to a Max device that has a live.drop with Parameter Mode Enable on](#push-offers-its-sample-browser-to-a-max-device-that-has-a-livedrop-with-parameter-mode-enable-on) |
| Know which objects do not count | [A live.drop without a parameter, and dropfile, do not enable the sample browser](#a-livedrop-without-a-parameter-and-dropfile-do-not-enable-the-sample-browser) |
| Hide or resize the drop area | [Where and how the live.drop sits does not matter](#where-and-how-the-livedrop-sits-does-not-matter) |
| Use it in an effect | [Instruments, MIDI effects and audio effects all get the sample browser](#instruments-midi-effects-and-audio-effects-all-get-the-sample-browser) |
| Add the object from a script | [Push reads the live.drop when the device loads, not afterwards](#push-reads-the-livedrop-when-the-device-loads-not-afterwards) |
| Have several drop areas | [With several live.drop objects the last one with its parameter on receives the file](#with-several-livedrop-objects-the-last-one-with-its-parameter-on-receives-the-file) |
| Know what my device receives | [Push's pick arrives as a normal drop: one path symbol, kept by the live.drop](#pushs-pick-arrives-as-a-normal-drop-one-path-symbol-kept-by-the-livedrop) |
| Know what Push shows | [What Push shows while a sample is picked for a Max device](#what-push-shows-while-a-sample-is-picked-for-a-max-device) |
| Make Push open on my device's samples | [Sample mode opens in the folder the device was loaded from, so ship the samples there](#sample-mode-opens-in-the-folder-the-device-was-loaded-from-so-ship-the-samples-there) |
| Put my device in a Drum Rack pad | [In a Drum Rack pad Push shows the pad's drum browser and a pick replaces the device](#in-a-drum-rack-pad-push-shows-the-pads-drum-browser-and-a-pick-replaces-the-device) |
| Stop a pick from replacing my device | [In Device mode a sample next to the device replaces the device with a Simpler](#in-device-mode-a-sample-next-to-the-device-replaces-the-device-with-a-simpler) |
| Load a sample from my own code instead | [Loading a sample through Live's browser API still replaces the device with a Simpler](#loading-a-sample-through-lives-browser-api-still-replaces-the-device-with-a-simpler) |

## At a glance

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists.

| Finding | Live | Push | Recorded | Confidence |
|---|---|---|---|---|
| [Push offers its sample browser to a Max device that has a live.drop with Parameter Mode Enable on](#push-offers-its-sample-browser-to-a-max-device-that-has-a-livedrop-with-parameter-mode-enable-on) | 13.0b30 | virtual | 2026-12-09 | tested |
| [A live.drop without a parameter, and dropfile, do not enable the sample browser](#a-livedrop-without-a-parameter-and-dropfile-do-not-enable-the-sample-browser) | 13.0b30 | virtual | 2026-12-09 | tested |
| [Where and how the live.drop sits does not matter](#where-and-how-the-livedrop-sits-does-not-matter) | 13.0b30 | virtual | 2026-12-09 | tested |
| [Instruments, MIDI effects and audio effects all get the sample browser](#instruments-midi-effects-and-audio-effects-all-get-the-sample-browser) | 13.0b30 | virtual | 2026-12-09 | tested |
| [Push reads the live.drop when the device loads, not afterwards](#push-reads-the-livedrop-when-the-device-loads-not-afterwards) | 13.0b30 | virtual | 2026-12-09 | tested (add), observed (remove) |
| [With several live.drop objects the last one with its parameter on receives the file](#with-several-livedrop-objects-the-last-one-with-its-parameter-on-receives-the-file) | 13.0b30 | virtual | 2026-12-09 | tested |
| [Push's pick arrives as a normal drop: one path symbol, kept by the live.drop](#pushs-pick-arrives-as-a-normal-drop-one-path-symbol-kept-by-the-livedrop) | 13.0b30 | virtual | 2026-12-09 | tested |
| [What Push shows while a sample is picked for a Max device](#what-push-shows-while-a-sample-is-picked-for-a-max-device) | 13.0b30 | virtual | 2026-12-09 | tested |
| [Sample mode opens in the folder the device was loaded from, so ship the samples there](#sample-mode-opens-in-the-folder-the-device-was-loaded-from-so-ship-the-samples-there) | 13.0b30 | virtual | 2026-12-10 | tested |
| [In Device mode a sample next to the device replaces the device with a Simpler](#in-device-mode-a-sample-next-to-the-device-replaces-the-device-with-a-simpler) | 13.0b30 | virtual | 2026-12-10 | tested |
| [In a Drum Rack pad Push shows the pad's drum browser and a pick replaces the device](#in-a-drum-rack-pad-push-shows-the-pads-drum-browser-and-a-pick-replaces-the-device) | 13.0b30 | virtual | 2026-12-10 | tested |
| [Loading a sample through Live's browser API still replaces the device with a Simpler](#loading-a-sample-through-lives-browser-api-still-replaces-the-device-with-a-simpler) | 13.0b30 | virtual | 2026-12-09 | observed |
| [On Live 12.4.16 Push offers samples only to Simpler, Sampler and Drum Sampler](#on-live-12416-push-offers-samples-only-to-simpler-sampler-and-drum-sampler) | 12.4.16 | virtual | 2026-11-06 | tested |

## Findings

### Push offers its sample browser to a Max device that has a live.drop with Parameter Mode Enable on

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: tested

#### Rules
- **Give a device that should take samples from Push a `live.drop` with `parameter_enable 1`.** Push then lights Sample on its lower-left display button and sends the picked file to the device. [tested, 2026-12-09]
- **Check that it worked by pressing Browse and the lower-left button on the selected device.** If the screen does not change, Push does not see a usable `live.drop`. [tested, 2026-12-09]

#### Evidence
- 2026-12-09, Live 13.0b30, virtual Push: 22 test devices (a Max instrument with and without a `live.drop`, plus the variants in the findings below), each loaded on a fresh track. Every device with a `live.drop` with `parameter_enable 1` switched Browse to Sample mode; a plain Max instrument did not. Live's log showed no error line for any device. Method: [`studies/2026-12-09-push-file-drop.md`](../studies/2026-12-09-push-file-drop.md).
- 2026-12-09, Live 13.0b30, virtual Push: with a shipped example device whose `live.drop` feeds its own sample buffer, two picks from Push loaded two files; the device's waveform and length changed each time (2.87 s, then 11.8 s, the files' durations) and the device stayed on the track.

### A live.drop without a parameter, and dropfile, do not enable the sample browser

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: tested

#### Rules
- **Leave `parameter_enable` on for the `live.drop` that Push should use.** With it off the object is only a drop area and Push ignores it. [tested, 2026-12-09]
- **Do not use `dropfile` for this.** It does not enable the sample browser. [observed, 2026-12-09]

#### Evidence
- 2026-12-09, Live 13.0b30, virtual Push: a `live.drop` with `parameter_enable 0`: the lower-left button did nothing (frames before and after identical). The same device with `parameter_enable 1`: Sample mode. A `dropfile` object wired the same way: no change.
- 2026-12-09, Live 13.0b30, virtual Push: a device with two `live.drop` objects where the second had `parameter_enable 0`: Sample mode was on, and the file went to the first (the one with the parameter on).
- Max's reference for `live.drop` says that with Parameter Mode Enable on, a dropped file is saved in the Live set. That is consistent with the rule, but this study did not test saving the set.

### Where and how the live.drop sits does not matter

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: tested

#### Rules
- **Hide the drop area, shrink it, leave it out of presentation or leave it unwired if the device does not need a visible one.** Push still offers samples. [tested, 2026-12-09]
- **Put the `live.drop` in a subpatcher or bpatcher if the device is organised that way.** It still counts. [tested, 2026-12-09]
- **Rename the Live parameter freely.** Push shows no parameter name in the browser. [tested, 2026-12-09]
- **Set the parameter's visibility to "Stored only" (the default) or "Hidden".** Both work. [tested, 2026-12-09]

#### Evidence
- 2026-12-09, Live 13.0b30, virtual Push: each of these gave Sample mode: in presentation, wired; not in presentation, wired; in presentation, not wired; the box hidden in presentation; the minimum size (40 x 20); long and short parameter names changed; parameter visibility Hidden; inside a `p` subpatcher; inside a bpatcher (a shipped example device).
- Visibility "Automated and stored" (0) was not tested: the tool used to build the test devices did not save that value.

### Instruments, MIDI effects and audio effects all get the sample browser

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: tested

#### Rules
- **Use the same `live.drop` in an instrument, a MIDI effect or an audio effect.** The device type does not change anything. [tested, 2026-12-09]

#### Evidence
- 2026-12-09, Live 13.0b30, virtual Push: a MIDI effect and an audio effect, each without a `live.drop` (button inert) and with one (Sample mode). With a script logging the `live.drop` output, the picked file arrived in both. A Max instrument behaved the same.

### Push reads the live.drop when the device loads, not afterwards

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: tested (add), observed (remove)

#### Rules
- **Build the `live.drop` into the saved device. Do not create it by script after the device has loaded.** A `live.drop` added later does not enable the sample browser. [tested, 2026-12-09]
- **Do not delete the `live.drop` while the device runs and expect Push to notice.** Push keeps offering samples and the picked file arrives nowhere, with no log line. [observed, 2026-12-09]

#### Evidence
- 2026-12-09, Live 13.0b30, virtual Push: on a plain Max instrument, a `live.drop` was added by script in three steps (added; wired to a script; put in presentation). After each step Browse and the lower-left button were tried: no change each time, no log line.
- 2026-12-09, Live 13.0b30, virtual Push: on a device that had a `live.drop`, the object was removed by script. Push still switched to Sample mode; the pick produced no message in the device and Live's log stayed clean.
- Unexplained, once: while objects were being added by script, Live logged "Inconsistent Flip model state, can't synchronize", restarted the Push helper, and the virtual Push screen stayed on the Push logo until Live was restarted. Two repeats of the same steps did not reproduce it.

### With several live.drop objects the last one with its parameter on receives the file

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: tested

#### Rules
- **Put the drop area meant for Push last, or turn `parameter_enable` off on the others.** Push sends the file to one `live.drop` only: of those with `parameter_enable 1`, the last in the patcher's box order. [tested, 2026-12-09]
- **Do not rely on names or screen position to choose the receiver.** They do not decide it. [tested, 2026-12-09]

#### Evidence
- 2026-12-09, Live 13.0b30, virtual Push: two `live.drop` objects, each wired through a `prepend` that tags its path with `a` or `b`; the receiver was read from a script's log. Created `a` then `b`, `a` on the left: `b` received. Same order, positions swapped (`a` on the right): `b` received. Order reversed (`b` created first), `a` on the left: `a` received. Created `a` then `b` with `b`'s parameter off: `a` received.

### Push's pick arrives as a normal drop: one path symbol, kept by the live.drop

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: tested

#### Rules
- **Handle the output exactly as for a drag from Live's browser.** The `live.drop` outlet sends the file's path as one symbol, with no arguments. In a `v8` script it arrives in `anything()` with `messagename` set to the path. [tested, 2026-12-09]
- **Expect the path in Max's form with the volume name** (`Macintosh HD:/Users/...`). Convert it before giving it to an API that wants a POSIX path. [tested, 2026-12-09]
- **Read the current file back with a `bang` to the `live.drop`.** It sends the same path again; before any drop it sends `none`. [tested, 2026-12-09]
- **A second pick on a device that already holds a file replaces it.** [tested, 2026-12-09]
- **Expect the picked file back after the set is saved and reopened.** On load the `live.drop` sends the saved path by itself (a new device sends `none`), and a `bang` sends it again. [observed, 2026-12-10]

#### Evidence
- 2026-12-09, Live 13.0b30, virtual Push: a `v8` script logged its inlet. After a pick: one message, the path symbol, no arguments. A `bang` to the `live.drop` before any pick logged `none`; after a pick it logged the same path. Instrument, MIDI effect and audio effect gave the same.
- 2026-12-10, Live 13.0b30, virtual Push: a kick picked into the probe device; the set saved and reopened. 0.15 s after load the inlet log had the kick's path; a `bang` sent the same path. The same device loaded new logged `none` at load.
- The conversion to a POSIX path matters for `SimplerDevice.replace_sample`, which refused the volume form in an earlier test (2026-11-30, Live 13.0b28).

### What Push shows while a sample is picked for a Max device

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: tested

#### Rules
- **Do not expect a hint on the device screen.** A Max device with a `live.drop` shows its own parameters or "No parameters mapped". A stock empty Simpler shows "Press [swap] to load a Preset or Sample". Tell the user in your device's help or Info View text. [tested, 2026-12-09]
- **Tell the user to press the lower-left display button.** Browse opens in Device mode, with the button reading "Device Sample" and Device lit; one press lights Sample. [tested, 2026-12-09]
- **Expect the root of the browser the first time Sample is lit on a device, not a list of samples.** The user opens a folder (Samples, a place, a pack) and then a file. A stock Simpler's Sample mode opens straight on its list of samples. From the next Browse on, Push opens in the device's folder instead: see [Sample mode opens in the folder the device was loaded from](#sample-mode-opens-in-the-folder-the-device-was-loaded-from-so-ship-the-samples-there). [tested, 2026-12-09; corrected 2026-12-10]
- **Expect no confirmation.** After the jog wheel is pressed on a file the browser stays open on the same list, with no "Loading" message; the device itself must show that a file arrived. [tested, 2026-12-09]

#### Evidence
- 2026-12-09, Live 13.0b30, virtual Push (960 x 160 frames): Browse on a Max instrument with a `live.drop`: back arrow and device name at the top left, the device browser at the device's location, lower-left "Device Sample" with Device lit. After the button: Sample lit, roots listed (Collections, All, Drums, Samples, user collections, places, packs). Into Samples: a list of audio files with a "Load" hint at the lower right. After a press on a file: same list, nothing else changes.
- 2026-12-09, Live 13.0b30, virtual Push: a plain Max instrument: the button is drawn and does nothing, as on Live 12.4.16. A Simpler in Sample mode shows an `X` at the top left where the Max device shows the back arrow and its name.

### Sample mode opens in the folder the device was loaded from, so ship the samples there

Live: 13.0b30 | Push: virtual | recorded: 2026-12-10 | confidence: tested

#### Rules
- **Put the samples in the device's folder or in subfolders of it.** Once Push has Sample mode on for a device, Browse opens on the folder the device was loaded from, filtered to audio. Loose samples are listed as files. Subfolders that contain audio are listed as folders, and one jog press opens each. [tested, 2026-12-10]
- **Prefer a subfolder (`Samples/`, `Kicks/`) to loose files beside the `.amxd`.** It keeps Device mode's list to the device and a folder. It does not protect the device: a sample picked in Device mode replaces it, in the subfolder too (next finding). [tested, 2026-12-10]
- **Do not expect Push to return to the last pick.** The next Browse goes back to the device's folder with the cursor on its first item. This holds whether the last file came from a subfolder or from elsewhere in the library. To step through the files near the last pick, do it in the device: it receives the file's full path. [tested, 2026-12-10]
- **Expect the browser root the first time.** On a device just loaded, Browse opens in Device mode, and the first press of the lower-left button shows the root. Push then remembers Sample mode for that device until the set is reopened, and every later Browse opens straight in the device's folder. [tested, 2026-12-10]
- **Expect the nearest parent with audio when the device's folder has none.** If the device's folder holds no audio at any depth, Push opens on the nearest parent folder that does, and the device's own folder is not listed. [tested, 2026-12-10]
- **Tell users to load the device from its folder, not from a category.** The location is the browser item the device was loaded from. Loaded from a folder (a Place, a User Library folder, a Pack's folder), Push opens there. Loaded from a category (Max for Live > Max Instrument, Synths), Push opens on the browser root with the cursor on that category. The same file can therefore behave both ways. [tested, 2026-12-10]
- **Expect the location to survive a duplicated track, a Rack chain, and saving and reopening the set.** Sample mode itself does not survive the reopen: Browse starts in Device mode again. [tested, 2026-12-10]

#### Evidence
- 2026-12-10, Live 13.0b30, virtual Push: one probe device (a Max instrument with a `live.drop` and an inlet logger) copied into five folders of a Place: samples beside it; samples only in `Kicks/`; samples only in `Kicks/Deep/`; no audio in its folder (its sibling folders had some); samples beside it and in `Kicks/`. Each copy was loaded on a new track, then Browse, the lower-left button, and Browse twice (close, open). The second Browse showed, in order: the device's folder with its two files; the `Kicks` folder; the `Kicks` folder; the parent folder listing only the siblings with audio; `Kicks` and the loose file. Method and table: [`studies/2026-12-10-push-sample-browser-location.md`](../studies/2026-12-10-push-sample-browser-location.md).
- 2026-12-10, same rig: in the `Kicks/` case a file picked inside `Kicks/` reached the device, and the next Browse opened on the device's folder, not `Kicks/`. A device given a kick from the factory Drums list reopened on its own folder's parent (its folder held no audio).
- 2026-12-10, same rig: the same device file placed in a User Library folder and loaded twice. Through its User Library path, Push opened in that folder. Through Max for Live > Max Instrument, it opened on the browser root, in Device mode and in Sample mode. Ableton's Looplet (a Max for Live instrument with a sample browser) split the same way: loaded from its Pack's folder, Sample mode opened on the Pack with its `Samples` folder; loaded from Synths, on the root with the cursor on Synths.
- 2026-12-10, same rig: a duplicated track's device opened in the original's folder, in Device mode (Sample mode was not copied). The probe device inside an Instrument Rack chain opened in its folder and stayed in the chain after a pick. After the set was saved and reopened, devices loaded from folders still opened there, the device loaded from the category still opened on the root, and all started in Device mode.

### In Device mode a sample next to the device replaces the device with a Simpler

Live: 13.0b30 | Push: virtual | recorded: 2026-12-10 | confidence: tested

#### Rules
- **Warn users to light Sample before picking a file.** Device mode also lists the samples in the device's folder, beside the device itself. Pressing the jog wheel on one replaces the Max device with a Simpler holding that file. [observed, 2026-12-10]
- **Do not count on a subfolder to prevent it.** Device mode opens subfolders too, and a sample picked inside one replaces the device in the same way. [tested, 2026-12-10]

#### Evidence
- 2026-12-10, Live 13.0b30, virtual Push: the probe device with two samples beside it. Browse, lower-left button back to Device, one jog step to the first sample, jog press: the track then held a Simpler named after the sample, and the device was gone.
- 2026-12-10, same rig, twice (the second time after a restart of Live): the probe device with its samples only in `Kicks/`. Device mode, jog to `Kicks`, press to open it, press on the first sample: the track held a Simpler named after that sample; the device received nothing.

### In a Drum Rack pad Push shows the pad's drum browser and a pick replaces the device

Live: 13.0b30 | Push: virtual | recorded: 2026-12-10 | confidence: tested

#### Rules
- **Do not rely on Push's sample browser for a device placed in a Drum Rack pad.** Browse shows the pad browser (Drums: Drum Sampler, Drum Synth, Impulse, drum samples), not the device's folder. The lower-left button does not change it. A sample picked there replaces the device with a Simpler, and a preset picked there replaces it with that preset; the device receives nothing. [tested, 2026-12-10]
- An Instrument Rack chain is not affected: see [Sample mode opens in the folder the device was loaded from](#sample-mode-opens-in-the-folder-the-device-was-loaded-from-so-ship-the-samples-there).

#### Evidence
- 2026-12-10, Live 13.0b30, virtual Push, twice on new tracks: a Drum Rack with one pad (note 36) holding the probe device, loaded through the device's folder path. With the device selected, Browse showed the Drums list; Browse, the lower-left button and a second Browse showed the same list. A press on Drum Synth replaced the device with a Drum Synth preset; a press on a drum sample replaced it with a Simpler named after the sample. The probe's inlet log had no entry.

### Loading a sample through Live's browser API still replaces the device with a Simpler

Live: 13.0b30 | Push: virtual | recorded: 2026-12-09 | confidence: observed

#### Rules
- **Do not use `Browser.load_item` with the device as hot-swap target to put a sample in a Max device.** Live replaces the device with a Simpler. The file-drop route is Push's. [observed, 2026-12-09]
- Mouse hot-swap in Live's own window was not tested.

#### Evidence
- 2026-12-09, Live 13.0b30, through a command-line client over a Remote Script: a Max device with a `live.drop` on a track, a sample loaded with the device as the hot-swap target: the track then held a Simpler named after the file, and the device was gone. No log line.

### On Live 12.4.16 Push offers samples only to Simpler, Sampler and Drum Sampler

Live: 12.4.16 | Push: virtual | recorded: 2026-11-06 | confidence: tested

#### Rules
- **On Live 12, give a Max device samples through a different route.** Push's sample browser is not offered to a Max device there. [tested, 2026-11-06]

#### Evidence
- 2026-11-06, Live 12.4.16, virtual Push: Browse on a Max instrument opened in Device mode and the Device/Sample button was drawn but inert; the browser root listed Samples, and picking one replaced the Max device with a new Simpler holding the sample. For a Max audio effect the root had no Samples category.

## Open

- A real Push 3 and Push 3 standalone: planned as soon as the standalone's beta is updated.
- Parameter visibility "Automated and stored" (0).
- What the file list offers besides audio, and `live.drop`'s `decodemode` for non-wav files.
- Whether Live 13.0b29 or earlier already had this.
- Mouse hot-swap in Live's window, and where Push opens for a device dragged in from Live's browser.
