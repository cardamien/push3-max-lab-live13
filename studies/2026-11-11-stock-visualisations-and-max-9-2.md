# Stock device visualisations, HTML screens with jit.web, and Max 9.2 in Live 13

live_build: 13.0b25 (bundled Max 9.2.0 e9c80e453de) | date: 2026-11-11 | status: new (confirmed by run) | sources: https://cycling74.com/releases/max/9.2.0 (read 2026-11-11), Live 13 beta release notes (beta/changelog)

## Who draws the stock visualisations
Live itself renders the stock device pictures (filter curves, drum synth waveform and so on) and sends the pixels to the Push through the same image channel a `live.push` picture uses. Live offers no API to get that picture. What we can get is the exact pixels, from the virtual Push frames.

## Capturing a stock visualisation (run)
Auto Filter (loaded from `Core Library/Defaults/Audio Effects/Auto Filter.adv`), 27 combinations of Filter Type (low-pass, high-pass, band-pass), Resonance (0, 50 %, 100 %) and Frequency, plus a sweep (../evidence/live13-stock-viz/). The curve is drawn across columns 2-5 under Live's labels, in the track colour, with a dot at the cutoff.
| Frequency param | Value | Dot x |
|---|---|---|
| 0.05 | 28.3 Hz | 163 |
| 0.15 | 56.4 Hz | 207 |
| 0.25 | 112 Hz | 250 |
| 0.35 | 224 Hz | 293 |
| 0.45 | 448 Hz | 337 |
| 0.55 | 893 Hz | 378 |
| 0.65 | 1.78 kHz | 425 |
| 0.75 | 3.56 kHz | 468 |
| 0.85 | 7.10 kHz | 513 |
| 0.95 | 14.2 kHz | 555 |
The x axis is linear in the normalised Frequency parameter (one octave per 0.1): about 43.6 px per octave, from x about 141 (parameter 0) to about 577 (parameter 1). `../evidence/live13-stock-viz/afcurve.py` extracts the curve row per column from a frame. Next step to reproduce one exactly: fit the curve height (dB per pixel) per filter type and resonance from these frames, draw it in our own code, and check the pixel difference against the captures. The dot y and label overlap make the automatic dot reading approximate (labels cross the curve).
Caution: reproducing Ableton's look by measurement is fine for our devices; shipping captured Ableton pixels or copying their art is a licence question to settle before release.

## HTML and canvas screens on Push with jit.web (run, new in Max 9.2)
- A test device (page in `../evidence/live13-jitweb/pushscreen.html`): `[loadbang] -> [url file://.../pushscreen.html] -> [jit.web @dim 960 160 @fps 30 @ui_listen 0]`; the page draws with canvas 2D, converts RGBA to ARGB and calls `window.max.setJitterMatrix('pushout', {planecount: 4, type: 'char', dim: [960, 160], data})`, then `window.max.outlet('frame', n)`; the patch turns each `frame` message into `jit_matrix pushout` for `[live.push]` (and a `jit.matrix pushout 4 char 960 160` registers the name).
- In Max: 30 frames per second arrived, and `exportimage` of the matrix gave the exact picture (text, gradient title, SVG-like arc, sine).
- In Live 13 on the virtual Push: the same picture on the Push screen, animating (Live adds "No parameters mapped" because the device has none).
- In plain matrix mode `jit.web` does not output the page by itself (no output on bang); the page must push pixels with `setJitterMatrix` (or use a GL texture). CPU: Live ran at 57-65 % with the device and 66-68 % without it on this set, so the cost was not separable from the other devices.
- What it brings: Push screens designed in HTML/CSS/canvas (fonts, gradients, anti-aliased vector drawing), reusable as a browser mock-up on the laptop.

## v8 in Live 13's Max 9.2 (run)
- Present: `MaxFFT`, `MaxFFT2D`, `setTimeout`, `setInterval`, `queueMicrotask`, `fetch`, `WebSocket`, `XMLHttpRequest`, `console`, `TextEncoder`; absent: `structuredClone`, `OffscreenCanvas`, `ImageData`. `max.version` = 920.
- `MaxFFT`: `new MaxFFT(1024)`, `MaxFFT.alloc(n)` gives an aligned Float32Array, `forward(x)` returns a Float32Array of interleaved re/im (a sine at bin 8 gave 512 at bin 8); 1000 forward transforms of 1024 points took 2 ms; `isFastSize`, `nearestFastSize`; instance has `normalize`, `precision`, `spectrum`, `spectrumLength`. A spectrum display for the Push screen is cheap in v8 now.

## live.dial "Free" appearance (run)
- Max 9.2's `live.dial` has a fifth `appearance` value, Free (4) (refpage enum added, text is still a placeholder). In a 120 x 60 box the Free dial scales up with the box (name above, value below); Tiny (1) stays small. Not yet checked how Push shows a Free dial (Push draws its own widget from the parameter, so likely unchanged).

## Max for Live items from the Live 13 notes
- `midi_clip_type`: tested (`2026-11-11-sequencer-clips-and-the-lom.md`).
- Bug fixes not re-tested here because they do not change Push work: amxd~ help/undo/drawing/title bar, jweb scaling at Live zoom, live.gain~ automation dot, live.thisdevice in amxd~, JUCE accessibility, modifiers, Parameter Window focus/sorting/read-only in Live, parameter undo crash, clean state after save, attribute setting via Parameter Window, blob string restore, overridden attribute dirtying. Two can change device behaviour and are worth a regression check on any device: "no longer re-output on device off/on after a set loads with the device enabled" and "restored output-on-change behavior on devicestate/live.ui @active".
- Other Max 9.2 additions relevant to us: `buffer~` `url` attribute, `trim`, `replacechannel`, `setsize` keep-contents argument; `thispatcher showparameterwindow`; `udpsend`/`udpreceive` `@active` and string support; v8 `toJSON()` for Dict.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
