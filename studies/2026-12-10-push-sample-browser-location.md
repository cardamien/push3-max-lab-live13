# Where Push's sample browser opens for a Max for Live device: the device's folder, the load route, subfolders

live_build: 13.0b30 | push_fw: virtual Push (helper from 13.0b30) | date: 2026-12-10 | status: new (confirmed by run) | method: one probe device copied into folders with different sample layouts, plus a User Library copy, Ableton's Looplet, a duplicated track, a Rack chain and a saved and reopened set; frames read after each Browse

Requirement: **Live 13 public beta 13.0b30 or later**, where Push can load samples into a Max for Live device with a `live.drop` ([`studies/2026-12-09-push-file-drop.md`](2026-12-09-push-file-drop.md)). The test devices and frames are not kept in this repository.

Short answer: once Push has Sample mode on for a device, Browse opens on the folder the device was loaded from, filtered to audio. Builders should ship the samples in the device's folder, best in a subfolder, and users should load the device from that folder. Push never goes back to the last picked file. The guide [`guides/samples-from-push.md`](../guides/samples-from-push.md) gives the rules.

## Question

When a user opens Push's sample browser on a Max device a second time, where does it open? Does it return to the folder of the last sample? What must a builder do so that it opens on the device's own samples?

## Method

1. Copy the probe device (a Max instrument with a `live.drop`, parameter on, and a script logging its inlet) into five folders of a Place, each with a different layout of short synthetic kick files (table below).
2. Load each copy on a new MIDI track through its folder path and select it.
3. Press Browse, then the lower-left button (Device to Sample), then Browse twice (close, open). Read the screen after each step.
4. In some cases, pick a file and press Browse twice again.
5. Repeat with other load routes, a duplicated track, a Rack chain, and after saving and reopening the set.

## Results: the folder layout

Second Browse = the Browse after Sample mode was lit once on that device.

| Layout of the device's folder | First Browse | First Sample | Second Browse |
|---|---|---|---|
| `.amxd` and two samples | Device mode, the folder: device and both samples | browser root | the folder: both samples, cursor on the first |
| `.amxd` and `Kicks/` with two samples | Device mode, the folder | browser root | the folder: `Kicks` |
| `.amxd` and `Kicks/Deep/` with one sample | Device mode, the folder | browser root | the folder: `Kicks` |
| `.amxd` only; sibling folders hold samples | Device mode, the folder | browser root | the parent folder: only the siblings with samples; the device's folder not listed |
| `.amxd`, one sample and `Kicks/` with one sample | Device mode, the folder | browser root | the folder: `Kicks` and the sample |

## Results: picks, routes and state

| Case | Second Browse after it |
|---|---|
| A file picked inside `Kicks/` (`Kicks/` layout) | the device's folder, not `Kicks/`; cursor on the first item |
| A kick picked from the factory Drums list, device folder without audio | the parent of the device's folder |
| User Library folder copy, loaded through its User Library path | that folder |
| Same file, loaded through Max for Live > Max Instrument | browser root (in Device mode as well) |
| Looplet, loaded from its Pack's folder | the Pack, showing its `Samples` folder |
| Looplet, loaded from Synths | browser root, cursor on Synths |
| Duplicated track | the original's folder; the copy starts in Device mode |
| Device inside an Instrument Rack chain | its folder; a pick reached it and it stayed in the chain |
| Set saved and reopened | folder-loaded devices: their folder; category-loaded: the root; all start in Device mode; the `live.drop` sends the saved file's path at load |
| Device inside a Drum Rack pad (twice) | the Drums pad browser, whatever the lower-left button; a sample pick replaced the device with a Simpler, a Drum Synth pick with that preset |

Device mode lists loose samples beside the device. Pressing the jog wheel on one of them replaced the device with a Simpler holding that file. A sample inside `Kicks/`, opened and picked in Device mode, did the same (twice).

## Not tested

A real Push 3 and Push 3 standalone; a device loaded by dragging from Live's window. While the probe device sat inside a Rack chain, Device mode's path column once showed a Pack name that was not in the device's path; it was not repeated.

2026-12-10: written for publication; results as measured, none yet checked on a real Push 3.
