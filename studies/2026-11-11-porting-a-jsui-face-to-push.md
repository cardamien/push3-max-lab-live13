# Porting an existing jsui device face to the Push 3 screen with v8 MGraphics (method)

live_build: 13.0b25 | date: 2026-11-11 | status: method confirmed by a run on a third-party device (not named; its code and captures are not kept here)

## Method
1. Extract the device: an .amxd holds the patcher JSON and every frozen file; write them out to a folder.
2. Map the face: list jsui/v8ui boxes with their presentation rects, and trace each script's inputs back to the live.* parameter that feeds it (`prepend set_*` chains). A live.numbox or live.dial right outlet sends the normalised 0-1 value; enums and toggles usually send the index.
3. Keep the device's own Push banks (`parameters.parameterbanks` in the patcher JSON) when it has them.
4. Run the original drawing scripts unchanged: embed each as text in one v8 runtime, run each in its own sandbox (`new Function`, sloppy mode, so `with (mgraphics)` works) with a stand-in `mgraphics` object that forwards every drawing call (set_source_rgba with array or four numbers, move_to/line_to/rel_*, curve_to, close_path, path_roundcorners, rectangle(_rounded), ellipse, arc, fill/stroke(_preserve), set_line_*) to one 960x160 `MGraphics` after `save`/`translate`/`scale`; stub `outlet`, `refresh`, `max.*`. Return the script's functions and a hover setter from the sandbox. Send the picture with `Image.tonamedmatrix` to `[live.push]`.
5. Feed each script its setters from LiveAPI observers on the device's parameters, with the same normalisation as the patch.
6. Hide Live's labels, values and dials with `request_view_state_change` while the Push shows the device; poll `view_state` for `BankIndex` and `EncodersTouched`.
7. Use touch as the script's mouse hover (its own `hover` index), so the touched parameter lights in the drawing.
8. An idea that worked well (an option, not a rule): drawings that show several parameters carry no names; a name and value appear while the encoder is touched.

## Traps
- In Live, a device's parameters may be visible only by their display names (duplicates such as four "Env Depth"); `original_name` gave the same. Live listed them in the alphabetical order of their long names, so map by sorted long names, and check the count.
- Saving a frozen device copy freezes the new v8 script too, and Max keeps serving the first extracted copy of a file name; version the script name on each build and rebuild from the original device.
- Posts from a Live-hosted device are not visible: also write errors to a log file beside the device.

## Licence
Running a third-party device's drawing code this way is for personal study. Do not commit or share the device, its scripts or captures of its drawings; anything shared must be our own drawings (clean-room).

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
