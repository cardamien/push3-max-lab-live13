// sound-pictures.js (v8, inside the SoundPictures Max for Live device, Live 13 + Max 9.2.x + Push 3)
//
// Teaches one thing: draw pictures from the audio that passes through a device onto the Push 3 screen.
//   1. Catch the audio: [jit.catch~ @mode 0], banged by its own [qmetro 33], hands this script every sample since
//      the last bang as a one-row matrix (inlet 1). We keep the newest samples in a ring buffer.
//   2. Turn them into a picture, chosen with the Scene menu:
//        Scope      the waveform, with fading copies of the last traces behind it
//        Bars       the spectrum: one bar per frequency band, from an FFT, with a peak line that falls slowly
//        Ridges     the last spectra stacked from front to back, like a mountain range
//   3. Hand the picture to [live.push] as a 960 x 160 matrix, at most 30 times a second.
// The device's three parameters sit on encoders 1-3, where Live keeps drawing their names, values and dials.
// Encoders 4-8 are empty, so their columns are ours: the picture lives there, between Live's top and bottom rows.
//
// Patch: [live.thisdevice] and the three controls (through [prepend]) -> inlet 0;
//        [plugin~] -> [+~] -> [*~ 0.5] -> [jit.catch~ @mode 0] -> inlet 1;  [qmetro 33 @active 1] bangs jit.catch~.
//        Outlet 0 -> [live.push]; outlet 1 -> [live.banks] (build helper only). Audio goes [plugin~] -> [plugout~].
autowatch = 1;
inlets = 2;                               // 0: messages (bang, scene, gain, decay), 1: audio as jit_matrix
outlets = 2;                              // 0: pictures to live.push, 1: bank messages to live.banks

const W = 960, H = 160;
const NAME = `soundpictures_${Math.floor(Math.random() * 1e6)}`; // one picture per device instance
const mat = new JitterMatrix(NAME, 4, "char", W, H);
// Short item names: the Push cuts a menu value at its column edge ("Spectrum" showed as "Spectru").
const SCENES = ["Scope", "Bars", "Ridges"];

// ---- where we draw. Live's top row (y 0-22) and bottom row (y 141-159) must stay visible, and encoders 1-3 keep
// Live's own drawing: our area is columns 4-8 (the Push's column pitch is 121 px) in the band y 23-140, with a
// 5 px margin inside it so nothing touches Live's elements.
const COL = 121;
const AREA = { x: COL * 3, y: 23, w: W - COL * 3, h: 141 - 23 };
const PIC = { x: AREA.x + 5, y: AREA.y + 5, w: AREA.w - 10, h: AREA.h - 10 };

// ---- the controls (values arrive from the patch as "scene 1", "gain 6.", "decay 50.")
let scene = 0;                            // index into SCENES
let gainDb = 0;                           // display gain, dB: makes quiet sound fill the picture
let decay = 50;                           // 0-100 %: how long the picture holds on to the past

// ---- colours: light on black. One accent, the track colour the Push itself draws (view_state TrackColor), and
// Live's Push greys for everything else.
let accent = [255, 100, 0];
const GREY = [115, 117, 115], TRACK = [40, 44, 40];
const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k];   // a darker opaque colour, never a see-through one
let g = null;
const rgb = (c) => g.set_source_rgba(c[0] / 255, c[1] / 255, c[2] / 255, 1);

// ---- 1. the audio: a ring buffer of the newest samples (mono: left + right, halved, in the patch)
const RING = 4096;
const ring = new Float32Array(RING);
let write = 0, fresh = false, quietFor = 0;
function jit_matrix(name) {
	if (inlet !== 1) return;
	const m = new JitterMatrix(name);
	// a one-row matrix reports dim as a plain number in v8, not a list: read it through [].concat
	const n = Number([].concat(m.dim)[0]) || 0;
	if (n < 1) return;
	const buf = new Float32Array(n);
	m.copymatrixtoarray(buf);
	let loudest = 0;
	for (let i = 0; i < n; i++) { ring[write] = buf[i]; write = (write + 1) % RING; loudest = Math.max(loudest, Math.abs(buf[i])); }
	// silence for about 2 s stops the redraws: the picture is still, and the 200 ms resend keeps it on screen
	quietFor = loudest > 1e-5 ? 0 : quietFor + 1;
	fresh = quietFor < 60;
}
function newest(k, out) {               // the last k samples, oldest first
	for (let i = 0; i < k; i++) out[i] = ring[(write - k + i + RING) % RING];
	return out;
}

// ---- 2a. Scope: the waveform. Start each trace where the wave crosses zero going up, so a steady tone stands
// still instead of sliding. Decay keeps up to 6 older traces, each one darker.
const SPAN = 1024;                        // samples across the picture: about 23 ms at 44.1 kHz
const win = new Float32Array(SPAN * 2);
const traces = [];
function captureTrace() {
	newest(SPAN * 2, win);
	let s0 = 0;
	for (let i = 1; i < SPAN; i++) if (win[i - 1] <= 0 && win[i] > 0) { s0 = i; break; }
	const k = Math.pow(10, gainDb / 20);
	const half = PIC.h / 2 - 2;
	const ys = new Float32Array(PIC.w);
	for (let x = 0; x < PIC.w; x++) {
		const v = win[s0 + Math.floor((x / PIC.w) * SPAN)] * k;
		ys[x] = PIC.y + PIC.h / 2 - Math.max(-1, Math.min(1, v)) * half;
	}
	traces.unshift(ys);
	traces.length = Math.min(traces.length, 1 + Math.round((decay / 100) * 6));
}
function polyline(ys) {
	g.move_to(PIC.x, ys[0]);
	for (let x = 1; x < ys.length; x++) g.line_to(PIC.x + x, ys[x]);
	g.stroke();
}
function drawScope() {
	rgb(TRACK);                           // the zero line
	g.rectangle(PIC.x, PIC.y + PIC.h / 2, PIC.w, 1);
	g.fill();
	g.set_line_join("round");
	for (let i = traces.length - 1; i >= 1; i--) {   // the oldest first, so the newest lands on top
		rgb(dim(accent, 0.6 * Math.pow(0.6, i - 1)));
		g.set_line_width(1);
		polyline(traces[i]);
	}
	if (!traces.length) return;
	rgb(dim(accent, 0.3));               // a soft glow under the newest trace...
	g.set_line_width(5);
	polyline(traces[0]);
	rgb(accent);                          // ...and the trace itself
	g.set_line_width(1.5);
	polyline(traces[0]);
}

// ---- 2b. the analysis shared by Bars and Ridges: a 2048-point FFT with a Hann window, folded into 96
// bands spaced evenly in pitch (each band covers the same musical interval), from about 30 Hz to 20 kHz.
const N = 2048, BANDS = 96;
const re = new Float32Array(N), im = new Float32Array(N), hann = new Float32Array(N);
for (let i = 0; i < N; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
const level = new Float32Array(BANDS);    // 0-1, what the picture shows
const peak = new Float32Array(BANDS);     // the peak line of the Bars scene
const edge = (b) => 1.4 * Math.pow((N / 2) / 1.4, b / BANDS);   // band b starts at this FFT bin
function fft() {
	newest(N, re);
	for (let i = 0; i < N; i++) { re[i] *= hann[i]; im[i] = 0; }
	for (let i = 1, j = 0; i < N; i++) {          // bit-reversed order...
		let bit = N >> 1;
		for (; j & bit; bit >>= 1) j ^= bit;
		j ^= bit;
		if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; }
	}
	for (let size = 2; size <= N; size <<= 1) {   // ...then the butterflies
		const step = (-2 * Math.PI) / size;
		for (let i = 0; i < N; i += size) {
			for (let k = 0; k < size / 2; k++) {
				const c = Math.cos(step * k), s = Math.sin(step * k);
				const a = i + k, b = a + size / 2;
				const xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c;
				re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
			}
		}
	}
}
const mag = (i) => Math.hypot(re[i], im[i]);
function analyse() {
	fft();
	// Decay sets how fast a band falls back once the sound stops: 0 % drops at once, 100 % sinks slowly
	const fall = 0.12 - 0.115 * (decay / 100);
	for (let b = 0; b < BANDS; b++) {
		const lo = edge(b), hi = edge(b + 1);
		let m = 0;
		if (hi - lo < 1) {
			// a band narrower than one FFT bin (the low end): read between the two nearest bins, or the low bands
			// would repeat one bin and turn into flat steps
			const f = (lo + hi) / 2, i0 = Math.floor(f), fr = f - i0;
			m = (1 - fr) * mag(i0) + fr * mag(i0 + 1);
		} else for (let i = Math.floor(lo); i < Math.ceil(hi) && i < N / 2; i++) m = Math.max(m, mag(i));
		// dB below a full-scale sine (with a Hann window its peak bin is N / 4), plus 3 dB per octave so music,
		// which gets quieter towards the highs, reads level across the picture; then Gain, then 72 dB to 0-1
		const octaves = Math.log2(hi / 1.4) - 5;
		const db = 20 * Math.log10((m * 4) / N + 1e-9) + 3 * octaves + gainDb;
		const v = Math.max(0, Math.min(1, (db + 72) / 72));
		level[b] = Math.max(v, level[b] - fall);
		peak[b] = Math.max(level[b], peak[b] - fall * 0.25);
	}
}

// ---- 2c. Bars (the spectrum): 48 bars (two bands each), filled with a dark accent, topped with the full accent, and a grey
// peak line that sinks more slowly than the bars.
function drawSpectrum() {
	const bars = BANDS / 2, pitch = PIC.w / bars, bw = Math.floor(pitch) - 3;
	const bottom = PIC.y + PIC.h;
	for (let i = 0; i < bars; i++) {
		const x = Math.round(PIC.x + i * pitch);
		const v = Math.max(level[2 * i], level[2 * i + 1]);
		const p = Math.max(peak[2 * i], peak[2 * i + 1]);
		const h = Math.round(v * (PIC.h - 4));
		rgb(TRACK);                       // a short stub, so silent bands still mark their place
		g.rectangle(x, bottom - 2, bw, 2);
		g.fill();
		if (h > 2) {
			rgb(dim(accent, 0.45));
			g.rectangle(x, bottom - h, bw, h);
			g.fill();
			rgb(accent);
			g.rectangle(x, bottom - h, bw, 2);
			g.fill();
		}
		if (p > v + 0.02) {
			rgb(GREY);
			g.rectangle(x, bottom - Math.round(p * (PIC.h - 4)) - 1, bw, 1);
			g.fill();
		}
	}
}

// ---- 2d. Ridges (a ridgeline): keep the last 16 spectra; draw them from the back (top, narrower, darker) to the front.
// Each line is filled with black before it is stroked, so a nearer ridge hides the ones behind it.
const DEPTH = 16, ridges = [];
let ridgeTick = 0;
function captureRidge() {
	if (ridgeTick++ % 3 === 0) {          // a new line every 3 pictures: about 10 a second
		ridges.unshift(Float32Array.from(level));
		ridges.length = Math.min(ridges.length, DEPTH);
	}
}
function drawRidgeline() {
	const rise = 6, tall = 52;            // each line sits 6 px above the one in front; the front ridge is 52 px tall
	for (let r = ridges.length - 1; r >= 0; r--) {
		const inset = r * 9, base = PIC.y + PIC.h - 1 - r * rise;
		const x0 = PIC.x + inset, span = PIC.w - 2 * inset, k = tall * (1 - r / (DEPTH * 1.6));
		const line = ridges[r];
		g.move_to(x0, base);
		for (let b = 0; b < BANDS; b++) g.line_to(x0 + (b / (BANDS - 1)) * span, base - line[b] * k);
		g.line_to(x0 + span, base);
		g.close_path();
		g.set_source_rgba(0, 0, 0, 1);
		g.fill_preserve();
		rgb(r === 0 ? accent : dim(accent, 0.75 * (1 - r / DEPTH)));
		g.set_line_width(r === 0 ? 1.5 : 1);
		g.stroke();
	}
}

// ---- 3. compose and send. The ground: opaque black over our area only. The Push shows any pixel with alpha above
// 0 at full colour, so anti-aliased edges drawn on a transparent ground would turn into hard blocks; on an opaque
// black ground they blend into darker opaque pixels. Everything outside the area stays transparent (alpha 0), so
// Live's rows and encoders 1-3 show through.
function compose() {
	g = new MGraphics(W, H);
	g.set_source_rgba(0, 0, 0, 1);
	g.rectangle(AREA.x, AREA.y, AREA.w, AREA.h);
	g.fill();
	if (scene === 0) drawScope();
	else if (scene === 1) drawSpectrum();
	else drawRidgeline();
	new Image(g).tonamedmatrix(NAME);
	g = null;
}

// The picture clock: at most 30 pictures a second (the Push shows no more), a new picture only when new sound
// arrived or a control moved, and the last picture sent again every 200 ms at rest (the screen blanks if frames stop).
let shown = false, dirty = true, lastSend = 0;
const tick = new Task(() => {
	if (!shown) return;
	const now = Date.now();
	if (fresh) {
		fresh = false;
		if (scene === 0) captureTrace();
		else { analyse(); if (scene === 2) captureRidge(); }
		dirty = true;
	}
	if (dirty) compose();
	if (dirty || now - lastSend > 200) { outlet(0, "jit_matrix", NAME); lastSend = now; dirty = false; }
});
tick.interval = 33;

// ---- the controls, from the patch
function scenechange() { traces.length = 0; ridges.length = 0; level.fill(0); peak.fill(0); dirty = true; }
function anything() {
	const v = Number(arguments[0]);
	if (!Number.isFinite(v)) return;
	if (messagename === "scene") { scene = Math.max(0, Math.min(SCENES.length - 1, Math.round(v))); scenechange(); }
	else if (messagename === "gain") { gainDb = v; dirty = true; }
	else if (messagename === "decay") { decay = v; dirty = true; }
}
function resync() { // read the controls back, so an autowatch reload of this script keeps the device's state
	for (const [varname, msg] of [["Scene", "scene"], ["Gain", "gain"], ["Decay", "decay"]]) {
		const o = patcher.getnamed(varname);
		if (!o) continue;
		const v = Number([].concat(o.getvalueof())[0]);
		if (msg === "scene") scene = Math.round(v); else if (msg === "gain") gainDb = v; else decay = v;
	}
}

// ---- the Push 3: find it, follow whether it shows this device, read the track colour
let surface = null, probe = null, device = null, myId = 0;
function findPush() {
	probe ??= new LiveAPI(null, "live_app");
	for (let i = 0; i < 16; i++) {
		probe.path = `live_app control_surfaces ${i}`;
		// Live 13 lists the Push at position 0 with id -1: test the id against 0, never the position
		if (Number(probe.id) !== 0 && /push ?3/i.test(String(probe.type))) {
			surface ??= new LiveAPI(null, "live_app");   // one object, moved by .id: a thrown-away LiveAPI keeps logging
			surface.id = Number(probe.id);
			return true;
		}
	}
	return false;
}
function readColour() {
	try {
		const c = JSON.parse(String(surface.get("view_state"))).TrackColor;
		// TrackColor is {red, green, blue, alpha}, 0-255: the exact colour the Push draws for this track
		if (c && (c.red !== accent[0] || c.green !== accent[1] || c.blue !== accent[2])) { accent = [c.red, c.green, c.blue]; dirty = true; }
	} catch (e) { /* view_state is empty outside Device mode */ }
}
// Every 250 ms: is the Push showing this device, and in which colour? We read view_device instead of observing it:
// an observer set on the surface right after the device loads was moved to another id by Live a moment later and
// never fired again (Live 13.0b28), so the picture stayed off until the script reloaded.
const poll = new Task(() => {
	// the surface goes invalid while the device is open in Max's editor: find the Push again before reading
	if (Number(surface?.id ?? 0) === 0 && !findPush()) return;
	let now = false;
	try { const v = [].concat(surface.get("view_device")); now = Number(v[v.length - 1]) === myId; } catch (e) { /* no device shown */ }
	if (now !== shown) { shown = now; if (shown) scenechange(); }
	if (shown) readColour();             // the user can recolour the track on the Push itself
});
poll.interval = 250;

function setup() {
	device ??= new LiveAPI(null, "this_device");
	myId = Number(device.id);
	if (!(myId > 0)) return false;        // the device is not ready yet
	if (!findPush()) return false;
	poll.repeat();
	return true;
}
let started = false, tries = 0;
const retry = new Task(() => { tries += 1; let ok = false; try { ok = setup(); } catch (e) { /* Live not ready yet: try again */ } if (!ok && tries < 30) retry.schedule(2000); }); // the Push can appear after the device
function bang() { // from live.thisdevice once Live has loaded the device
	if (started) return;
	started = true;
	resync();
	tick.repeat();
	retry.schedule(0);
}
const boot = new Task(() => { if (!started) bang(); }); // after an autowatch reload live.thisdevice does not bang again
boot.schedule(1500);

// Build helper, run once from Max with the device open in Live's Max editor, then save the device there: it writes
// the Push bank, and saving stores it inside the .amxd (parameterbanks), where the Push reads it on load.
function writebanks() {
	outlet(1, "new", 0, "Main", "Scene", "Gain", "Decay");
	outlet(1, "getcount");
}

// Test outside Live: [demo] fills the ring with a two-tone test signal, [snap <path.png>] writes the picture to a PNG.
function demo() {
	for (let i = 0; i < RING; i++) ring[i] = 0.4 * Math.sin((2 * Math.PI * 220 * i) / 44100) + 0.2 * Math.sin((2 * Math.PI * 1320 * i) / 44100);
	for (let i = 0; i < 20; i++) { captureTrace(); analyse(); captureRidge(); }
}
function snap(path) { compose(); mat.exportimage(String(path), "png"); }

function notifydeleted() { // stop, and leave a blank picture so no stripe stays on the screen
	tick.cancel(); poll.cancel(); retry.cancel(); boot.cancel();
	mat.setall(0, 0, 0, 0);
	outlet(0, "jit_matrix", NAME);
}
