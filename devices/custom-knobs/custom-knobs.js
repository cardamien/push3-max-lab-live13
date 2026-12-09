// custom-knobs.js (v8, inside the CustomKnobs Max for Live device, Live 13 + Max 9.2.x + Push 3)
//
// Teaches one thing: draw your own knobs on the Push 3 screen, in place of Live's.
//   1. Ask Live to hide its label, value and dial on encoders 1-4 (request_view_state_change, Live 13 only).
//   2. Draw our own ring, name and value in those four columns into a 960 x 160 picture and hand it to live.push.
//   3. Read the device's own parameters through the Live API, so the rings follow encoders, the mouse and automation.
//   4. Light the ring of the encoder the user is touching (view_state EncodersTouched).
//   5. Show every view_state option: the Style menu on encoder 5 applies each one to encoders 1-4 and names it.
// The encoders stay mapped to the parameters by Live: we never grab them, so automation, undo and Delete + touch
// (reset to default) keep working. Encoders 5-8 are left to Live.
//
// Patch: [live.thisdevice] -> [v8 custom-knobs.js] -> [live.push]; its second outlet -> [live.banks]
autowatch = 1;
inlets = 1;
outlets = 2;                              // 0: pictures to live.push, 1: bank messages to live.banks

const W = 960, H = 160;
const NAME = `customknobs_${Math.floor(Math.random() * 1e6)}`; // one picture per device instance
const mat = new JitterMatrix(NAME, 4, "char", W, H);
const PARAMS = ["Drive", "Tone", "Output", "Mix"];           // our parameters, on encoders 1-4 (the saved bank)
const STYLE_PARAM = "Style";                                 // the menu on encoder 5 that picks what Live shows on 1-4
const FONT = "Ableton Sans Light";

// ---- what Live shows on encoders 1-4, chosen with the Style menu on encoder 5. request_view_state_change takes
// three keys; every key takes exactly 8 entries, one per encoder, left to right (lists of 1 or 4 entries are refused).
// Values are case-sensitive.
//   EncodersShowLabel    true | false                          the parameter's name
//   EncodersValueStyle   "Normal" | "Huge" | "Small" | "None"   the value text: its size, or hidden
//   EncodersVisualStyle  "Default" | "Dial" | "None"            the dial ("Default" lets Live pick a dial, list or icon)
// Encoder 5 (Style) shows its value small so the names fit; encoders 6-8 are empty.
const STYLE_OPTIONS = [
	// [Style menu item, label, value, visual, what the screen says under encoders 1-4]
	["Custom", false, "None", "None", "Custom: Live hides its drawing, the device draws its own knobs"],
	["Default", true, "Normal", "Default", "Label true, Value Normal, Visual Default (Live's own look)"],
	["Huge", true, "Huge", "Default", "EncodersValueStyle Huge (looks like Normal in Live 13.0b28)"],
	["Small", true, "Small", "Default", "EncodersValueStyle Small: small value under the name"],
	["NoValue", true, "None", "Default", "EncodersValueStyle None: no value"],
	["NoDial", true, "Normal", "None", "EncodersVisualStyle None: no dial"],
	["Dial", true, "Normal", "Dial", "EncodersVisualStyle Dial (looks like Default for these dials)"],
	["NoLabel", false, "Normal", "Default", "EncodersShowLabel false: no name"],
	["Hidden", false, "None", "None", "All three off: Live draws nothing"],
]
function stylesFor(i) {
	const [, label, value, visual] = STYLE_OPTIONS[i] ?? STYLE_OPTIONS[0];
	return JSON.stringify({
		EncodersShowLabel: [label, label, label, label, true, true, true, true],
		// encoder 5 (Style) uses the small value so the menu names fit
		EncodersValueStyle: [value, value, value, value, "Small", "Normal", "Normal", "Normal"],
		EncodersVisualStyle: [visual, visual, visual, visual, "Default", "Default", "Default", "Default"],
	});
}

// ---- state
const knobs = PARAMS.map((name) => ({ name, api: null, min: 0, max: 1, value: 0, text: "" }));
let touched = -1;                         // encoder being touched (0-7), -1 for none
let style = 0;                            // index into STYLE_OPTIONS, from the Style parameter
let accent = [255, 100, 0];               // the track colour, as the Push draws it (view_state TrackColor)
let dirty = true;

// ---- drawing: light on black. Only the band y 23-140 is ours while the device is not focused: rows 0-22
// (Live's device row) and 141-159 (the track row) stay transparent so Live's rows show.
const BAND_TOP = 23, BAND_BOTTOM = 141;
const COL = 121;                          // the Push screen's column pitch: column k starts at x = 121 k
const GREY = [115, 117, 115], TRACK = [40, 44, 40], WHITE = [255, 255, 255];
const START = Math.PI * 0.75, SWEEP = Math.PI * 1.5;   // a 270-degree ring, open at the bottom

let g = null;
const rgb = (c) => g.set_source_rgba(c[0] / 255, c[1] / 255, c[2] / 255, 1);
function text(s, x, y, size, c, centre) {
	g.select_font_face(FONT);
	g.set_font_size(size);
	const w = centre ? g.text_measure(String(s))[0] : 0;
	rgb(c);
	g.move_to(x - w / 2, y);
	g.show_text(String(s));
}
function drawKnob(k) {
	const kn = knobs[k], on = touched === k;
	const cx = COL * k + 60, cy = 92, r = 30;
	const t = kn.max > kn.min ? (kn.value - kn.min) / (kn.max - kn.min) : 0;
	text(kn.name, COL * k + 14, 34, 14, on ? WHITE : GREY, false);    // our own name, where Live's would be
	g.set_line_width(on ? 6 : 4);
	g.set_line_cap("round");
	rgb(TRACK);
	g.arc(cx, cy, r, START, START + SWEEP);
	g.stroke();
	if (t > 0.002) {
		rgb(on ? WHITE : accent);
		g.arc(cx, cy, r, START, START + SWEEP * t);
		g.stroke();
	}
	text(kn.text, cx, cy + 5, on ? 15 : 13, on ? WHITE : accent, true); // Live's own text for the value
}
function drawStyleName() {
	// Live draws encoders 1-4 in the chosen style; we only name it, in the strip under the dials (y 118-138)
	const s = STYLE_OPTIONS[style][4];
	g.set_source_rgba(0, 0, 0, 1);
	g.rectangle(4, 118, COL * 4 - 8, 20);
	g.fill();
	text(s, 14, 133, 13, WHITE, false);
}
function compose() {
	g = new MGraphics(W, H);
	if (style === 0) {
		// An opaque black ground under our columns: the Push shows any pixel with alpha above 0 at full colour, so
		// anti-aliased edges drawn on a transparent ground would turn into hard blocks.
		g.set_source_rgba(0, 0, 0, 1);
		g.rectangle(0, BAND_TOP, COL * PARAMS.length, BAND_BOTTOM - BAND_TOP);
		g.fill();
		for (let k = 0; k < PARAMS.length; k++) drawKnob(k);
	} else drawStyleName();
	new Image(g).tonamedmatrix(NAME);
	g = null;
}

// ---- the picture clock: at most 30 pictures a second (the Push shows no more), redraw only when something changed,
// and resend the last picture every 200 ms at rest.
let lastSend = 0, shown = false;
const tick = new Task(() => {
	const now = Date.now();
	if (!shown) return;
	if (dirty) compose();
	if (dirty || now - lastSend > 200) { outlet(0, "jit_matrix", NAME); lastSend = now; dirty = false; }
});
tick.interval = 33;

// ---- our own parameters, read through the Live API (so automation and mouse moves show too)
let device = null, styleApi = null, watching = false;
function readValue(k) {
	const kn = knobs[k];
	if (!kn.api || Number(kn.api.id) === 0) return; // invalid while the device is open in Max's editor
	kn.value = Number(kn.api.get("value"));
	kn.text = String(kn.api.call("str_for_value", kn.value)).replace(/\s+/g, " ").trim();
	dirty = true;
}
function watchParameters() {
	if (watching) return; // once: each LiveAPI observer stays registered with Live
	watching = true;
	device ??= new LiveAPI(null, "this_device");
	const count = device.getcount("parameters");
	// One probe moved along by .path: a LiveAPI made and thrown away stays registered with Live and logs errors later.
	const p = new LiveAPI(null, "this_device");
	for (let i = 0; i < count; i++) {
		p.path = `this_device parameters ${i}`;
		const name = String(p.get("name"));
		if (name === STYLE_PARAM) {
			styleApi = new LiveAPI((a) => {
				const x = [].concat(a);
				if (x[0] === "value") { style = Math.round(Number(x[1])); restyle.schedule(0); dirty = true; }
			}, `this_device parameters ${i}`);
			styleApi.property = "value";
			continue;
		}
		const k = PARAMS.indexOf(name);
		if (k < 0) continue;
		const kn = knobs[k];
		kn.min = Number(p.get("min"));
		kn.max = Number(p.get("max"));
		kn.api = new LiveAPI((a) => { if ([].concat(a)[0] === "value") readValue(k); }, `this_device parameters ${i}`);
		kn.api.property = "value";
		readValue(k);
	}
}

// ---- the Push 3: find it, follow which device it shows, hide Live's drawing on 1-4, read touches and colours
let surface = null, myId = 0, viewObserver = null;
let probe = null;
function findPush() {
	probe ??= new LiveAPI(null, "live_app");
	for (let i = 0; i < 16; i++) {
		probe.path = `live_app control_surfaces ${i}`;
		// Live 13 lists the Push at position 0 with id -1: test the id against 0, never the position
		if (Number(probe.id) !== 0 && /push ?3/i.test(String(probe.type))) {
			const cs = new LiveAPI(null, "live_app");
			cs.id = Number(probe.id);
			return cs;
		}
	}
	return null;
}
let sentStyles = "";
const restyle = new Task(() => {
	// Send the chosen styles. Live resets them whenever the Push shows another device, so we send them again
	// each time we come back; on the same device, only when they differ from the last ones sent.
	const s = stylesFor(style);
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
	if (shown) { sentStyles = ""; restyle.schedule(0); dirty = true; }
}
const poll = new Task(() => {
	// view_state holds the touched encoders and the Push's own colours. It is empty outside Device mode, and the
	// surface object goes invalid while the device is open in Max's editor: check before reading.
	if (!shown || !surface || Number(surface.id) === 0) return;
	try {
		const vs = JSON.parse(String(surface.get("view_state")));
		const t = (vs.EncodersTouched ?? []).findIndex(Boolean);
		if (t !== touched) { touched = t; dirty = true; }
		const c = vs.TrackColor;
		// TrackColor is {red, green, blue, alpha}, 0-255: the exact colour the Push draws for this track
		if (c && (c.red !== accent[0] || c.green !== accent[1] || c.blue !== accent[2])) { accent = [c.red, c.green, c.blue]; dirty = true; }
	} catch (e) { /* not in Device mode */ }
});
poll.interval = 50;

function setup() {
	device ??= new LiveAPI(null, "this_device");
	myId = Number(device.id);
	if (!(myId > 0)) return false; // the device is not ready yet
	watchParameters();
	surface = findPush();
	if (!surface) return false;
	viewObserver = new LiveAPI(onViewDevice, "live_app");
	viewObserver.id = Number(surface.id);
	viewObserver.property = "view_device";
	poll.repeat();
	return true;
}
let started = false, tries = 0;
const retry = new Task(() => { tries += 1; let ok = false; try { ok = setup(); } catch (e) { /* Live not ready yet: try again */ } if (!ok && tries < 30) retry.schedule(2000); }); // the Push can appear after the device
function bang() { // from live.thisdevice once Live has loaded the device
	if (started) return;
	started = true;
	tick.repeat();
	retry.schedule(0);
}
const boot = new Task(() => { if (!started) bang(); }); // after an autowatch reload live.thisdevice does not bang again
boot.schedule(1500);

// Build helper, run once from Max with the device open in Live's Max editor, then save the device there: it writes
// the Push bank, and saving stores them inside the .amxd (parameterbanks), where Push reads them on load.
// Runtime-only banks are not enough: Push may read the banks before they arrive and fall back to Live's defaults.
function writebanks() {
	outlet(1, "new", 0, "Main", "Drive", "Tone", "Output", "Mix", "Style");
	outlet(1, "getcount");
}

// Test outside Live: [snap <path.png>] writes the current picture to a PNG.
function snap(path) { compose(); mat.exportimage(String(path), "png"); }

function notifydeleted() { // stop, and leave a blank picture so no stripe stays on the screen
	tick.cancel(); poll.cancel(); retry.cancel(); restyle.cancel(); boot.cancel();
	if (viewObserver) viewObserver.property = "";
	for (const kn of knobs) if (kn.api) kn.api.property = "";
	if (styleApi) styleApi.property = "";
	mat.setall(0, 0, 0, 0);
	outlet(0, "jit_matrix", NAME);
}
