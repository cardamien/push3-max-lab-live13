# Testing on Push 3 standalone without touching it: the Push bridge, the real screen and remote loading

live_build: 13.0.0 (Push software 13.0b26) on the Push; 13.0b28 on the Mac | push_fw: Push 3 standalone 13.0b26, and the virtual Push (helper from 13.0b28) | date: 2026-12-01 | status: new (confirmed by run) | method: a monitoring device on the Push, the Push's local web service, a user Remote Script on the Push, probes run first on the virtual Push

Requirement: **Live 13 public beta, Max 9.2.x and the Push 3 beta firmware.**

## How it works

Testing a device on a Push in Standalone Mode used to mean someone holding the Push: loading the device by hand, turning knobs, reading the screen and reporting back. This study removes the hands. Three parts work together, like a flight recorder, a camera and a remote control:

- **The recorder:** a small Max for Live device on the Push watches every control (knobs, buttons, pads, jog wheel), the Push's view and bank, the battery, CPU and memory, and sends each change over the Wi-Fi to the computer, without taking any control away from the Push.
- **The camera:** from Push software 13.0b26, the Push's own web service hands out a picture of its screen. The computer asks about three times a second.
- **The remote:** our own Remote Script (the same kind of Python program Ableton writes for each controller) runs inside the Push's Live and takes orders from the computer. It can do what Live's browser does, so it loads any device, preset or sample from the User Library.

After a one-time setup on the Push (pick the script in a slot), a test is: upload the files, load the device, play it, read the recorder and the screen, remove it.

## Short answer

| Question | Answer (Push 3 standalone 13.0b26 unless stated) |
|---|---|
| Can a computer load an `.amxd` on the Push? | Yes, through a user Remote Script: upload it to `User Library/Remote Scripts/<Name>/`, restart the Push, pick it in a control-surface slot on the Setup screen, then send it requests over TCP. |
| Can a Max for Live device load one? | No. `Track.insert_device(name, index)` takes only Live's own device names (and an empty "Max Audio Effect"); an `.amxd` name or path gives "Device not found" (Live 13.0b28). Live's browser is not reachable from a device. |
| Can the computer see the Push screen? | Yes from 13.0b26: `GET /api/v1/screenshot` returns a 960 x 160 PNG (it answered 404 on release 2.4.15). About 3 new pictures a second; some requests answer HTTP 500 and must be retried. |
| Can a device read the battery? | Yes: `send_receive_sysex` with `F0 00 21 1D 01 01 3A F7` on the Push 3 control surface returned battery 79 %, plugged in, charging. This corrects the earlier "not readable" finding. |
| Can a device watch the Push's controls without taking them? | Yes: a `value` observer on each control, no grab. 166 individual controls on the real Push. Pads in melodic Note mode are not visible (virtual Push). |

## What was run

1. **Device on the virtual Push first** (Live 13.0b28): observing all 176 control entries attached with no Live log line; the power query answered in 34 ms; the touch strip's observed value is the low 8 bits of the pitch bend as a signed number ((0, 65) gave -128).
2. **Screen route** (Push 3 standalone 13.0b26, Wi-Fi): 32 pictures in 10 s, median 53 ms a request, one 2 s stall. A poller over a longer run counted 536 HTTP 500 replies out of 772 requests, most of them around a Push restart.
3. **Remote Script on the Push:** a copy of a Remote Script that normally listens on a Unix socket, changed to listen on TCP port 9874 and to accept only addresses listed in a text file beside it, plus one UDP hello at start. After a power cycle and a slot pick on the Push's Setup screen, its hello arrived; a `ping` answered Live 13.0.0 with Python 3.11.6; browsing the User Library listed the uploaded device; `load` placed it on a track in a few seconds; `delete_device` removed a probe again.
4. **Monitoring device loaded remotely:** it reported 166 observed controls, the view state, CPU (about 10 to 16 % of the system at idle) and the battery.
5. **Linux probe loaded remotely:** a v8 device read `/proc` and `/sys` with `File` and wrote its findings beside itself; the computer fetched the file through the web service: Live runs as uid 1000; CPU governor `performance`; audio card 0 is the Push 3 USB interface (16 channels, 24-bit packed, 44.1 kHz, period 128, buffer 384); no `/dev/fb`; `/dev/dri` has `card0` and `renderD128`.

## Limits and cautions

- The Remote Script controls Live completely. Restrict who may connect (an address allowlist at minimum) and remove its folder from `User Library/Remote Scripts/` when done.
- Uploading files through the web service is undocumented; Live's browser is the supported route (`../guides/standalone.md`, "The local web service").
- A changed script or external needs a new file name or a Push restart: Live keeps the first copy it loaded.
- Not yet run on the real Push: `grab_midi` as a passive tap, the `0x38` audio-controls reply and the Note-mode pad limit (virtual Push only).
