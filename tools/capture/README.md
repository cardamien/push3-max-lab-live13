# Capture scripts

Scripts that read and drive the [virtual Push](https://github.com/cardamien/virtual-push) while it runs. They read the screen from `$USBFAKE_DIR/frame.bin` (default `$TMPDIR/virtual-push/frame.bin`): 960 x 160 pixels, BGR565. The current virtual Push rewrites that file only when the pixels change, so `fpsmeter.py` and `changerate.py` count picture changes, not the helper's frame rate (the figures in the guides were measured with an earlier rig that rewrote it on every frame).


| Script | Use |
|---|---|
| `frame2png.py <frame.bin> <out.png>` | Decode a 960 x 160 BGR565 Push frame into a PNG (no PIL). |
| `shotnow.py <name>` | Save the current virtual Push screen as `<name>.png` and `.bin`. |
| `recpush.py <seconds> <out.mp4>` | Record the virtual Push screen at 60 fps, upscaled 2x. |
| `cropdiff.py a.bin b.bin [x0 x1]` | Count differing pixels of two frames inside columns x0..x1. |
| `changerate.py [secs] [x0 x1]` | Sample the frame at 200 Hz and count region changes per second. |
| `fpsmeter.py <seconds> [label]` | Distinct pictures per second and dropped frames, read from a 16-bit counter that a test device draws in the frame (that bench device is not in this repository). |
| `latency.py <encoder\|api> <n>` | Time from an input to a change of a latency bar drawn by the same kind of bench device. |
| `midi.py 'b1 b2 b3' ...` | Send raw MIDI to the virtual Push's Live Port through the virtual Push's bridge (OSC on UDP 7475). |
| `send13.py` | Send one JavaScript expression to a probe device running `evidence/live13-probe/scripts/lv13probe.js` in a v8 object (UDP 7482) and print its new log lines. |
| `hidelabels.sh` | Hide Live's labels, values and dials on the Push with `request_view_state_change`. |


Example: run the virtual Push, select your device, then `python3 tools/capture/shotnow.py my-device` from the repo root and open `my-device.png`.
