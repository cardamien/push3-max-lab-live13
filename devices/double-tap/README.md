# DoubleTap

Put a second parameter behind a double tap on a Push 3 encoder: tap, tap, and the encoder now moves another parameter, with Live's own name, value and dial for it.

![DoubleTap on the virtual Push, slowed down 3x: encoder 1 tapped twice (the white ring marks the finger), the dots fill one then two, the slot switches from Cutoff to Res, then two more taps switch it back](screens/double-tap.gif)

The GIF is slowed down about 3x so each dot can be seen; the white ring around encoder 1 marks where the finger is (the virtual Push's web face draws no touches). The screen in it is the real picture the Push received, frame by frame.

Status: working on the virtual Push with Live 13.0b28 and Max 9.2.1 (2026-11-27). Not yet checked on a real Push 3.

| | |
|---|---|
| Type | Max for Live audio effect (a small drive into a resonant low-pass filter: the sound is not the point) |
| Controls | Cutoff (40 Hz to 20 kHz), Resonance (0 to 100 %), Drive (0 to 24 dB), Bias (0 to 100 %), Mix (0 to 100 %) |
| Push bank | Main: Cutoff, Drive, Mix on encoders 1-3, saved inside the device. A double tap on encoder 1 swaps Cutoff and Resonance; on encoder 2, Drive and Bias |
| Needs | Live 13 public beta, Max 9.2.x, Push 3 on the beta firmware (or the virtual Push). The double tap itself only needs touch and `live.banks`, so it should work in Live 12 too; not checked there |
| Files | `DoubleTap.amxd` (the device), `double-tap.js` (everything Push-related, one script), `build/doubletap-spec.json` (the `max9cli apply` spec the patch was built from) |

## How it works

Think of each encoder as a key on a ring with room for two keys. The Push only shows the key in front: its name, its value, its dial. A quick double knock on the encoder turns the ring, and the other key comes to the front. The encoder now opens a different door, and Live labels it properly, because as far as Live knows, that parameter simply sits in that slot of the bank.

The device listens to the touch sensor in each encoder (the encoders are touch-sensitive: Live knows when a finger rests on one). It never takes the encoders away from Live, so turning still changes the real parameter, automation still records, and "hold Delete and touch the encoder" still resets the parameter to its default.

Under the dial, two small dots count the taps, and a grey label says where the next double tap goes:

- at rest both dots are empty rings: `○○ › Res`;
- the first touch fills the first dot, and it stays filled while the finger is down and for 350 ms after it lifts: `●○ › Res`;
- a second touch within those 350 ms fills both: `●● › Res`;
- 150 ms later the slot switches: Live now shows Res, its value and its dial, the dots are empty again and the label points back: `○○ › Cutoff`.

The switch is a rewrite of the Push bank: the device sends `live.banks` the same bank with the other parameter in that slot. Same bank, same name, one slot changed, so the Push stays where it is and just redraws that column.

## The script, step by step

`double-tap.js` reads top to bottom:

1. `SLOTS` and `SWAPS` say which parameters sit on encoders 1-3 and which two slots hide a second one. Long names go to `live.banks`; the short names are for the label.
2. `touch()` counts taps per encoder: a touch while a first tap is still "armed" (less than 350 ms after it lifted) is the second tap and sets the switch time 150 ms ahead. Touches while Delete is held are ignored, so Delete + touch keeps its stock meaning (reset to default) and never switches a slot.
3. `update()` runs on every clock tick: it switches a slot whose time has come and forgets a first tap left alone for 350 ms. It returns true while a dot waits on time, so the picture keeps being redrawn.
4. `writeBank()` sends `edit 0 Main <param> <param> <param>` to `live.banks`. Live then draws the new parameter's own name, value and dial; automation and Delete + touch follow it.
5. `drawSwap()` paints, for each swappable slot, an opaque black patch, the two dots (radius 2.5 px, 7 px apart; empty = 1.2 px grey ring at 75 %, filled = white) and the label 4 px after them (a chevron, a thin space, the target), in the strip under Live's dial (dot centre y 128.5, label baseline y 132.5, starting at Live's text edge `14 + 121 k`). The black patch matters: the Push shows any pixel with alpha above 0 at full colour, so a round dot drawn on a transparent ground would turn square. Every other pixel stays transparent, so Live's name, value, dial and rows show.
6. The picture clock sends at most 30 pictures a second, redraws only when something changed or a dot is waiting, and resends the last picture every 200 ms. When a slot switches, the new picture goes out first and the bank edit right after it: Live redraws its own column faster than a picture arrives, and the other order showed one frame of "Res" with both dots still filled.
7. `setup()` finds the Push 3 by its id, never its position (Live 13 lists it at position 0 with id -1), and observes the touch sensors `Track_Control_Touch_0..7` and `Delete_Button`. Observing a control does not grab it. Touch sensors send one event per touch and per release, so a quick tap is never missed (polling `view_state` `EncodersTouched` every 50 ms can miss one).
8. `viewPoll` reads the surface's `view_device` every 100 ms to know whether the Push shows this device. The device draws and counts taps only then.
9. `writebanks()` is a build helper: run it once with the device open in Live's Max editor, then save the device there, so the bank is stored in the `.amxd` (`parameterbanks`). The saved bank is what the Push reads on load and what makes automation from Push work; the run-time edits only change which parameter sits in a slot.

## Limitations

- Checked on the virtual Push only (Live 13.0b28), not on a real Push 3 or Push 3 standalone.
- Which parameter a slot shows is not saved: after reloading the device or the set, every slot starts on its first parameter (Cutoff, Drive). Resonance and Bias are always on the device's Live panel.
- Live reports touch about 100 ms late. Taps still count, but the dots trail the finger by that much.
- An observer on the surface's `view_device` (what CustomKnobs uses) received its first value and then nothing in Live 13.0b28: switching the Push to another device and back never reached the script. So this device polls `view_device` every 100 ms instead.
- Every Max for Live device on the virtual Push, including an empty template device with no script, writes `RemoteScriptError` ... `The Max function "SendMessage" returned with error 9999` (the error type and message Live logs) to Live's log when it loads and each time the Push switches to or from it (measured 2026-11-27: template 2 on load and 4 on switching; DoubleTap with its script switched off 1 and 4; two stock Utility devices 0). These lines come from Live's Max layer, not from this device's code. DoubleTap itself writes no "Message from Max" line.
- `live13cli check-device` (gate check D1) was not run: the shared Live set holds other Max devices, and the check fails on any device's log line by design.
