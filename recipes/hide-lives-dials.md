# Hide Live's dials on chosen encoders, and draw your own

Live paints a name, a value and a dial on the Push screen for each encoder. A device can ask Live 13 to leave out any of the three, encoder by encoder, and draw its own knob in that space with `live.push`. The encoder still moves the real parameter, because nothing is taken from Live: automation, undo and "hold Delete and touch to reset" keep working.

Think of the Push screen as a shop window. Live paints a label, a number and a dial on the glass; the device can hang a poster behind the glass. Live 13 lets the device ask for parts of the glass to be left clean, so the poster shows through.

| | |
|---|---|
| Measured on | Live 13.0b25 (the probe, 2026-11-11) and 13.0b28 (CustomKnobs, 2026-11-27), Max 9.2.1, virtual Push |
| Confidence | tested |
| Needs | Live 13. Live 12 has no `request_view_state_change`: there Live keeps drawing over the picture |
| Example device | [`devices/custom-knobs/`](../devices/custom-knobs/) (hides encoders 1-4 and draws rings; a Style menu shows every option on screen) |
| Findings | [`guides/controls-and-live-api.md`](../guides/controls-and-live-api.md): "request_view_state_change: hiding labels, values and dials per encoder (Live 13)", "Custom knob visuals", "Push 3 hidden-encoder graphics styles reset on view changes" |

## Steps

1. Find the Push (the common block in [README.md](README.md)) and know when it shows this device (`view_device` equals `this_device`'s id).
2. When the device becomes shown, call `request_view_state_change` on the Push surface with a JSON text of three keys, each a list of exactly 8 entries, encoder 1 first.
3. Send it again every time the Push comes back to the device: Live resets the styles whenever the Push shows another device.
4. React only to a change of "shown": the call itself makes `view_device` fire again, and re-sending on every notification loops at about 40 Hz.
5. Draw your own knob in the cleared columns (column k starts at x = 121 k; the band y 23-140 while the device is not focused). Paint an opaque black ground under what you draw.
6. Keep at least one parameter in the shown bank, or Live writes "No parameters mapped" over the picture.

The three keys and their values (case-sensitive):

| Key | Values | What it changes |
|---|---|---|
| `EncodersShowLabel` | `true`, `false` | the parameter's name |
| `EncodersValueStyle` | `"Normal"`, `"Huge"`, `"Small"`, `"None"` | the value text; `Huge` looked the same as `Normal` in 13.0b28 |
| `EncodersVisualStyle` | `"Default"`, `"Dial"`, `"None"` | the dial (`Default` lets Live pick a dial, list or icon); `Dial` looked the same as `Default` for plain dials in 13.0b28 |

No other key takes effect: `BankIndex` sent this way changed nothing (Live 13.0b28).

## Code

From [`devices/custom-knobs/custom-knobs.js`](../devices/custom-knobs/custom-knobs.js) (ran on Live 13.0b28, virtual Push, 2026-11-27). `surface` and `myId` come from `setup()` (the common block).

```javascript
// Hide name, value and dial on encoders 1-4; encoder 5 keeps Live's look with a small value; 6-8 untouched.
// (The device's stylesFor(0), the "Custom" item of its Style menu, written out: it sends this exact text.)
function styles() {
	return JSON.stringify({
		EncodersShowLabel: [false, false, false, false, true, true, true, true],
		EncodersValueStyle: ["None", "None", "None", "None", "Small", "Normal", "Normal", "Normal"],
		EncodersVisualStyle: ["None", "None", "None", "None", "Default", "Default", "Default", "Default"],
	});
}

let shown = false, sentStyles = "";
const restyle = new Task(() => {
	// Live resets the styles whenever the Push shows another device: send them again on each return;
	// on the same device, only when they differ from the last ones sent.
	const s = styles();
	if (s === sentStyles) return;
	try { surface?.call("request_view_state_change", s); sentStyles = s; } catch (e) { /* Live 12 has no such call */ }
});
function onViewDevice(a) {
	const x = [].concat(a);
	if (x[0] !== "view_device") return;
	const now = Number(x[x.length - 1]) === myId;
	// request_view_state_change itself makes view_device fire again: act on changes only, or it loops at ~40 Hz.
	if (now === shown) return;
	shown = now;
	if (shown) { sentStyles = ""; restyle.schedule(0); }
}

// in setup(), once the Push is found:
//   viewObserver = new LiveAPI(onViewDevice, "live_app");
//   viewObserver.id = Number(surface.id);
//   viewObserver.property = "view_device";
```

Drawing the knob itself, condensed from the same file (`compose()` and `drawKnob()`): an opaque black ground under the columns, then a 270-degree ring, the name and Live's own value text.

```javascript
const W = 960, H = 160, COL = 121, BAND_TOP = 23, BAND_BOTTOM = 141;
const NAME = `customknobs_${Math.floor(Math.random() * 1e6)}`;   // one picture per device instance
const mat = new JitterMatrix(NAME, 4, "char", W, H);
function compose() {
	g = new MGraphics(W, H);              // transparent everywhere we do not paint
	// The Push shows any pixel with alpha above 0 at full colour, so anti-aliased edges on a transparent
	// ground turn into hard blocks: paint opaque black under the columns first.
	g.set_source_rgba(0, 0, 0, 1);
	g.rectangle(0, BAND_TOP, COL * 4, BAND_BOTTOM - BAND_TOP);
	g.fill();
	for (let k = 0; k < 4; k++) drawKnob(k);   // ring at (121 k + 60, 92), radius 30; name at (121 k + 14, 34)
	new Image(g).tonamedmatrix(NAME);
	g = null;
}
// then outlet(0, "jit_matrix", NAME) into live.push: at most 30 pictures a second, and resend the last one
// every 200 ms at rest, or the screen blanks.
```

The value text comes from Live, so it carries Live's units: `api.call("str_for_value", value)` on the parameter's LiveAPI object.

## Pitfalls

- **Lists must have 8 entries.** Lists of 1 or 4 entries are refused.
- **Styles reset on every device change**, and also stay across banks of the same device: if the layout differs per bank, re-send on a bank change (`view_state` `BankIndex`). Ableton's Looplet keeps one style set per bank and sends it only when it differs from the last one sent.
- **The re-send storm**: see step 4. CPU climbs and Live's log fills if every `view_device` notification re-sends.
- **`view_device` observer went silent in Live 13.0b28 in one device**: [`devices/double-tap/`](../devices/double-tap/) received only the first value and then nothing, with "SendMessage ... error 9999" in Live's log. CustomKnobs, with the observer above, worked on the same build. If yours goes silent, poll `surface.get("view_device")` every 100 ms instead (DoubleTap's `viewPoll`).
- **Leave Live's rows alone while unfocused**: rows y 0-22 (device row) and 141-159 (track names) belong to Live. Keep them transparent.
- **Two routes, test before mixing**: v8 `LiveAPI.call` with a JSON text (above) is tested; a `live.object` message `call request_view_state_change dictionary <name>` is what Looplet uses and was not run by us.

## Not measured

- A real Push 3 and Push 3 standalone.
- The `live.object` dictionary route.
