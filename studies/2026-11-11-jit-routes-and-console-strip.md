# Jitter routes to the Push screen, and a console-style strip with live.banks (Live 13)

live_build: 13.0b25 (bundled Max 9.2.0) | push_fw: virtual | date: 2026-11-11 | status: new (confirmed by run) | devices: two test devices (not kept in this repository)

## Four ways to make the Push picture (test device, all shown on the virtual Push)
| Route | How | Result |
|---|---|---|
| 1 v8 MGraphics | `new MGraphics(960,160)`, draw, `new Image(mg).tonamedmatrix("jr_v8")` into `new JitterMatrix("jr_v8",4,"char",960,160)`, outlet `jit_matrix jr_v8` | works; 30 Image-to-matrix conversions took 6 ms; ARGB order correct; unpainted pixels are alpha 0 |
| 2 jit.mgraphics | v8 sends `set_source_rgba`, `arc`, `show_text`... then `bang` to `[jit.mgraphics 960 160]` | works |
| 3 GPU | `[jit.world jr @visible 0 @dim 960 160 @output_matrix 1 @enable 1]` with `jit.gl.gridshape` / `jit.gl.text` | works: a lit 3D torus; output is opaque, so it covers Live's labels; the default camera stretches the 6:1 frame (set the camera/lens for the aspect) |
| 4 jit.web | page draws on canvas, `window.max.setJitterMatrix('pushout', ...)`, outlet `frame` -> `jit_matrix pushout` | works |
Live's CPU stayed 73.7-76.5 % for all four (other routes keep running when not selected), so the routes' costs were not separated.

## Console-style face with live.banks
- 16 `live.dial` parameters (names, ranges, units, exponents, Info View text), audio passes through untouched. Inspired by large-format console strips; no brand name or logo.
- `live.banks` built at load from v8 (`getcount` -> `new`/`edit` per bank): "EQ" (HF Gain, HF Freq, HMF Gain, HMF Freq, LMF Gain, LMF Freq, LF Gain, LF Freq), "Dynamics" (HPF, LPF, Ratio, Threshold, Release, Gate, Drive, Output). Read back with the LOM `get_bank_name`/`get_bank_parameters`: correct. Live added an empty "Bank 3" after the build; a second `getcount` 1.5 s later deletes it (bank view then shows only EQ | Dynamics).
- The face: v8 MGraphics at 20 fps (redraw only on change, frame resent every tick): brushed dark panel, column grooves, section and function labels, scale ticks and end values, drop shadow, dark skirt, coloured radial-gradient cap, white pointer placed with the dial's exponent; value readout under a knob while it is touched ("3.5 dB" on HF Gain). The panel stops at y 140 so Push's bottom row (tracks or bank names) stays visible.
- Live's own graphics hidden for all 8 slots with `request_view_state_change` whenever `view_device` is this device; after leaving and coming back the styles were re-applied.
- Bank switching on Live 13 Push: press the jog wheel (CC 94) to open the bank view, turn it (CC 70) to pick the bank, press again; Page Right did not change the bank. `BankIndex` from `view_state` picked the drawing.
- Encoder 1 moved HF Gain (0 -> 4.69 dB with +40 ticks) and the drawn knob followed.

## Problems met
- The `view_state` observer in this device did not report touches or the bank, although `get view_state` showed them; the device polls `view_state` 10 times a second while the Push shows it. To understand: the probe device's observer did report changes earlier, so the difference is unexplained.
- First load: Push kept its automatic alphabetical banks until the device was selected again (encoder 1 moved "Drive"); after re-selecting, the live.banks banks applied.
- A v8 edit with `autowatch` reloads the script without `live.thisdevice` re-firing, so the device stops drawing until reloaded in Live.

## Not tested
Push 3 hardware and standalone (v8 MGraphics and jit.mgraphics are the candidates for standalone; jit.web needs CEF and jit.world needs a GL context there), DSP, saving the set with the device, CPU per route.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
