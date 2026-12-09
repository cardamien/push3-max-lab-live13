# Push device template

A small Max for Live audio effect to copy when you start a new device that should work well on Push 3: four real Live controls with Info View text, Push banks saved inside the device, and one script that draws its own picture on the Push screen beside Live's dials. Copy the folder, rename it, change the sound and the picture; everything that makes it behave on Push is already in place.

Status: in progress (2026-11-28). Built in Max 9.2.1; the "Main" bank saved inside the `.amxd` from Live 13.0b28's Max editor; `tools/check-device/check_device.py` passes. Still to do: the clean-log check in Live (load, play, every control swept, delete) and the virtual Push check. 2026-12-01: loaded on a real Push 3 standalone (Push software 13.0b26) from a computer; the drive curve drew beside Live's dials and followed Drive and Mix in 10 reloads in a row, with no errors in the Push's log.

| | |
|---|---|
| Type | Max for Live audio effect (a soft clipper into a low-pass filter, with dry/wet mix: the sound is only a placeholder) |
| Controls | Drive (0 to 24 dB), Tone (200 Hz to 20 kHz), Mix (0 to 100 %), Output (-24 to +6 dB) |
| Push bank | Main: Drive, Tone, Mix, Output on encoders 1-4, saved inside the device. Encoders 5-8 are empty: the picture goes there |
| Push screen | "Drive curve": how the device bends a sound from -1 to +1, redrawn as Drive and Mix move, in the track's colour |
| Needs | Live 13 public beta, Max 9.2.x, Push 3 on the beta firmware (or the virtual Push) for the picture; the sound and the banks work without a Push |
| Files | `PushDevice.amxd` (the device), `push-device.js` (everything Push-related, one script) |

## How it works

Think of the Push screen as a shop window that Live dresses: Live puts the price tags in front (each encoder's name, value and dial), and a device may hang its own poster on the back wall. The template does three things to make that work well.

1. **It brings its own labels.** The four controls are real Live controls (`live.dial`), so Live, the Push and automation all treat them like any stock device's. Each one carries a title and a sentence for Live's Info View (the help panel at the bottom left of Live).
2. **It brings its own page order, printed in the device.** The Push groups a device's controls in banks of eight. The template's bank, "Main", is saved inside the `.amxd`, so the Push shows Drive, Tone, Mix and Output the moment it opens the device. A device that only sends its banks once it runs is handing over loose pages: the Push has often already opened the book and keeps Live's own alphabetical list.
3. **It hangs its poster where the tags are not.** The bank leaves encoders 5 to 8 empty, so the right half of the screen is free. The script draws the drive curve there, on a black patch only as large as the picture; everywhere else the picture is transparent and Live's own layers show. It never takes a control away from Live: turning, automation and "hold Delete and touch to reset" stay Live's.

The script only draws while the Push shows this device and its first bank, and it resends the picture every 200 ms at rest, because the Push screen blanks when pictures stop.

## Copy it and make it yours

1. Copy the whole folder (`PushDevice.amxd` and `push-device.js` stay side by side: the device opens the script from beside it).
2. Rename the device file, say `MyDevice.amxd`. Rename the script too, say `my-device.js`, then open the device in Max and change the object `v8 push-device.js` to `v8 my-device.js`. Save.
3. Open the device in Max (drop it on a track in Live, then click the Edit button in its title bar), and in the patching view:
   - Replace the sound between `plugin~` and `plugout~`. The chain is stereo through `mc.` objects.
   - Change or add `live.dial` (or `live.menu`, `live.toggle`, `live.text`) controls. In each control's Inspector set: Long Name (one word, it is what banks and automation use), Short Name (what the Push shows, up to about 10 characters), Type, Range, Unit Style, Initial Value with Initial Enable on, and Info View: Annotation Name and Annotation.
   - Keep the face 169 pt tall: Live cuts anything below.
4. In the script, change `BANKS` to your banks: up to eight long names per bank, `-` for an empty slot. Change `compose()` to draw your picture, and `AREA` if it should go elsewhere.
5. Save the banks inside the device: with the device open in Live's Max editor, click the `writebanks` message box, then save (Cmd+S) in that editor. Standalone Max cannot do this step: `live.banks` needs Live.
6. Check it: `python3 tools/check-device/check_device.py MyDevice.amxd`, then the Live steps it prints.

What to change first, in order: the controls (names, ranges, Info View text), then `BANKS` and the saved banks, then the sound, then the picture.

## The script, step by step

`push-device.js` reads top to bottom:

1. `BANKS`: the banks as they are saved in the device, by long name. `writebanks()` writes exactly this list.
2. `AREA`: where the picture goes. Unfocused, Live draws its device row at y 0-22 and the track names at y 141-159 over any picture, so the template draws in y 23-140, over columns 5-8 (Live's columns start at x = 14 + 121 k).
3. `drive()` and `mix()`: the patch sends the two dials' values through `[prepend drive]` and `[prepend mix]`.
4. `compose()`: one `MGraphics` of 960 x 160, transparent; an opaque black rectangle under the picture (the Push treats any alpha above 0 as fully opaque, so soft edges on a transparent ground turn square); the axes and the curve; then `Image` -> `tonamedmatrix`. The tick sends it to `live.push` as `jit_matrix <name>`.
5. The tick (a `Task` every 33 ms): composes only when something changed, sends at most 30 pictures a second, resends every 200 ms at rest.
6. `findPush()`: loops over Live's control surfaces and keeps the Push 3 by its id; Live 13 reports a Push slot at position 0 with id -1 when no Push is there, so the position alone is not enough.
7. `onView()`: observes the surface's `view_device` and draws only while the Push shows this device. It reacts to changes only.
8. `statePoll`: reads the surface's `view_state` (Live 13) every 150 ms for `TrackColor` (the picture's colour) and `BankIndex` (draw on bank 0 only).
9. `bang()` and `boot`: start 1.5 s after load at the latest; the Push may appear later, so setup retries every 2 s for a minute.
10. `writebanks()` and `count()`: the build helper for saved banks, and the removal of the extra empty bank Live sometimes adds.
11. `snap <file.png>`: writes the current picture to a PNG, for testing in standalone Max where `live.push` draws nothing.
12. `notifydeleted()`: stops every Task, stops the observer and sends a blank picture, so nothing stays on the Push screen.

Each `LiveAPI` is made once and kept: a `LiveAPI` made and thrown away stays registered with Live and writes errors to Live's log later.

## Versions tested

| Part | Checked | Not checked yet |
|---|---|---|
| Max | 9.2.1: built there; the picture rendered to PNG with `snap` | |
| Live | 13.0b28: loads; "Main" bank saved in the device from Live's Max editor | Live's log clean over load, play, sweep, delete |
| Push 3 | | virtual Push, tethered, standalone |
| Computer | macOS | Windows |

## Limitations

- The picture is a placeholder that shows the technique; it does not hide Live's dials or take over the encoders. Recipes for those are in [`recipes/`](../../recipes/).
- Live 13 only for the picture: `view_device` and `view_state` exist only in Live 13, so in Live 12 the script never sees the device shown and draws nothing (read from the API, not tested on Live 12). The sound, controls and saved bank do not depend on it.
- Fonts: Ableton Sans is installed with Live; where it is missing, Max draws the label in a system font.
- Mono is not handled specially: the stereo chain runs on both channels of whatever the track sends.
