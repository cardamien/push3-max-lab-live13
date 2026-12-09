// extras_v5.js (v8, inside ExtrasBench.amxd, an instrument): bloom, sound pictures and Push interaction tests for the
// Push 3 screen (Live 13 study).
// Scenes: 0 glow (jit.gl.pass bloom on the node), 1 glowfx (blur + add chain), 2 scope, 3 spectrum, 4 ridges,
// 5 touch (custom knobs, name only while the encoder is touched), 6 pads (rings from pad notes, touch strip zoom).
// Inlet 0: live.thisdevice bang; "scene|orbit|zoom|glow|gain|hue|decay|tone v"; "note p v"; "bend v"; "cc n v".
// Inlet 1: jit_matrix from [jit.catch~ @mode 0] (all samples since the last bang). Inlet 2: jit_matrix from the node readback.
// Inlet 3: jit_matrix from the blur + add readback.
// Outlets: 0 -> [live.push]; 1 -> GL control (route w pass cam sh1 sh2 sh3 add); 2 unused. [jit.catch~] is banged by its own [qmetro 33].
autowatch = 1;
inlets = 4;
outlets = 3;

const W = 960;
const H = 160;
const NAME = `exb_${Math.floor(Math.random() * 1e6)}`;
const mat = new JitterMatrix(NAME, 4, "char", 960, 160);
const SCENES = ["glow", "glowfx", "scope", "spectrum", "ridges", "touch", "pads"];
const P = { scene: 0, orbit: 0, zoom: 0.5, glow: 0.5, gain: 0.5, hue: 0.08, decay: 0.6, tone: 0 };
// Push shows a device's parameters in alphabetical order when the device has no live.banks
const BANK = ["decay", "gain", "glow", "hue", "orbit", "scene", "tone", "zoom"];
let t = 0;
const RING = 4096;
const ring = new Float32Array(RING);
let wr = 0;
let got = 0;
let arrivals = 0;
let started = false;
let touched = [false, false, false, false, false, false, false, false];
let surface = null;
let bend = 0;
const rings = [];
const spec = new Float32Array(96);
const peaks = new Float32Array(96);
const ridges = [];

function logf(m) {
	post(`extras: ${m}\n`);
	try {
		const dir = String(patcher.filepath).replace(/[^/]*$/, "").replace(/^[^:]*:/, "");
		const f = new File(`${dir}extras_log.txt`, "write", "TEXT");
		if (f.isopen) { f.position = f.eof; f.writestring(`${m}\n`); f.close(); }
	} catch (e) { /* no log */ }
}

function hsv(h, s, v) {
	const i = Math.floor(h * 6);
	const f = h * 6 - i;
	const p = v * (1 - s); const q = v * (1 - f * s); const u = v * (1 - (1 - f) * s);
	return [[v, u, p], [q, v, p], [p, v, u], [p, q, v], [u, p, v], [v, p, q]][((i % 6) + 6) % 6];
}

function show(mg) {
	new Image(mg).tonamedmatrix(NAME);
	outlet(0, "jit_matrix", NAME);
}

function canvas() {
	const mg = new MGraphics(W, H);
	mg.set_source_rgba(0, 0, 0, 1);
	mg.rectangle(0, 0, W, H);
	mg.fill();
	return mg;
}

// the last k samples, oldest first
function recent(k) {
	const out = new Float32Array(k);
	for (let i = 0; i < k; i += 1) out[i] = ring[(wr - k + i + RING * 2) % RING];
	return out;
}

function samples(n) {
	const buf = recent(n * 2);
	// start at an upward zero crossing for a steady scope
	let s0 = 0;
	for (let i = 1; i < n; i += 1) if (buf[i - 1] <= 0 && buf[i] > 0) { s0 = i; break; }
	return buf.slice(s0, s0 + n);
}

function drawScope() {
	const mg = canvas();
	const n = 480;
	const s = samples(n);
	const g = 0.5 + P.gain * 6;
	const [r, gg, b] = hsv(P.hue, 0.7, 1);
	for (const [w, a] of [[8, 0.1], [4, 0.25], [1.6, 1]]) {
		mg.set_source_rgba(r, gg, b, a);
		mg.set_line_width(w);
		for (let i = 0; i < n; i += 1) {
			const x = (i / (n - 1)) * W;
			const y = 70 - Math.max(-1, Math.min(1, s[i] * g)) * 60;
			if (i === 0) mg.move_to(x, y); else mg.line_to(x, y);
		}
		mg.stroke();
	}
	show(mg);
}

// radix-2 FFT of 1024 samples (Hann window), magnitudes into 96 log-spaced bands
const N = 1024;
const re = new Float32Array(N);
const im = new Float32Array(N);
function analyse() {
	const buf = recent(N);
	for (let i = 0; i < N; i += 1) {
		const v = buf[i];
		re[i] = v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
		im[i] = 0;
	}
	for (let i = 1, j = 0; i < N; i += 1) {
		let bit = N >> 1;
		for (; j & bit; bit >>= 1) j ^= bit;
		j ^= bit;
		if (i < j) { const tr = re[i]; re[i] = re[j]; re[j] = tr; }
	}
	for (let size = 2; size <= N; size <<= 1) {
		const ang = (-2 * Math.PI) / size;
		for (let i = 0; i < N; i += size) {
			for (let k = 0; k < size / 2; k += 1) {
				const c = Math.cos(ang * k); const sn = Math.sin(ang * k);
				const a = i + k; const b = a + size / 2;
				const xr = re[b] * c - im[b] * sn; const xi = re[b] * sn + im[b] * c;
				re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
			}
		}
	}
	const fall = 0.5 + P.decay * 0.48;
	for (let k = 0; k < 96; k += 1) {
		const lo = Math.floor(2 * Math.pow(256, k / 96));
		const hi = Math.max(lo + 1, Math.floor(2 * Math.pow(256, (k + 1) / 96)));
		let m = 0;
		for (let i = lo; i < hi && i < N / 2; i += 1) m = Math.max(m, Math.hypot(re[i], im[i]));
		// bands narrower than one FFT bin read between the two nearest bins instead of repeating one bin
		if (hi - lo <= 1) {
			const f = 2 * Math.pow(256, (k + 0.5) / 96);
			const i0 = Math.floor(f);
			const fr = f - i0;
			m = (1 - fr) * Math.hypot(re[i0], im[i0]) + fr * Math.hypot(re[i0 + 1], im[i0 + 1]);
		}
		// dB relative to a full-scale sine (Hann window: peak bin = N / 4); Gain shifts the -54..+12 dB window
		const dbfs = 20 * Math.log10((m * 4) / N + 1e-9);
		const db = Math.max(0, Math.min(1, (dbfs + 54 + P.gain * 24) / 66));
		spec[k] = Math.max(db, spec[k] * fall);
		peaks[k] = Math.max(spec[k], peaks[k] - 0.01);
	}
}

function drawSpectrum() {
	analyse();
	const mg = canvas();
	const bw = W / 96;
	for (let k = 0; k < 96; k += 1) {
		const [r, g, b] = hsv((P.hue + k / 300) % 1, 0.75, 0.4 + 0.6 * spec[k]);
		const h = spec[k] * 130;
		mg.set_source_rgba(r, g, b, 1);
		mg.rectangle(k * bw + 1, 140 - h, bw - 2, h);
		mg.fill();
		mg.set_source_rgba(1, 1, 1, 0.8);
		mg.rectangle(k * bw + 1, 138 - peaks[k] * 130, bw - 2, 2);
		mg.fill();
	}
	show(mg);
}

function drawRidges() {
	analyse();
	if (t % 3 === 0) { ridges.unshift(Float32Array.from(spec)); if (ridges.length > 14) ridges.pop(); }
	const mg = canvas();
	for (let r = ridges.length - 1; r >= 0; r -= 1) {
		const base = 150 - (ridges.length - 1 - r) * 0 - r * 9;
		const line = ridges[r];
		mg.move_to(80, base);
		for (let k = 0; k < 96; k += 1) mg.line_to(80 + k * 8.4, base - line[k] * 70 * (1 - r / 20));
		mg.line_to(80 + 95 * 8.4, base);
		mg.close_path();
		mg.set_source_rgba(0, 0, 0, 1);
		mg.fill_preserve();
		const [cr, cg, cb] = hsv(P.hue, 0.5, 1 - r / 16);
		mg.set_source_rgba(cr, cg, cb, 1);
		mg.set_line_width(1.4);
		mg.stroke();
	}
	show(mg);
}

// custom knobs: 8 arcs; value always shown, the name only while that encoder is touched
const RANGE = { orbit: [-1, 1], scene: [0, 6] };
function drawTouch() {
	const mg = canvas();
	mg.select_font_face("Ableton Sans Medium");
	for (let k = 0; k < 8; k += 1) {
		const name = BANK[k];
		const [lo, hi] = RANGE[name] || [0, 1];
		const v = (P[name] - lo) / (hi - lo);
		const cx = 60 + k * 120;
		const cy = 92;
		const [r, g, b] = hsv((P.hue + k * 0.04) % 1, 0.7, 1);
		mg.set_line_width(6);
		mg.set_source_rgba(0.2, 0.2, 0.2, 1);
		mg.arc(cx, cy, 30, Math.PI * 0.75, Math.PI * 2.25);
		mg.stroke();
		mg.set_source_rgba(r, g, b, 1);
		mg.arc(cx, cy, 30, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0.001, v)));
		mg.stroke();
		mg.set_font_size(13);
		const val = name === "scene" ? SCENES[P.scene] : P[name].toFixed(2);
		const vw = mg.text_measure(val)[0];
		mg.set_source_rgba(1, 1, 1, 0.9);
		mg.move_to(cx - vw / 2, cy + 5);
		mg.show_text(val);
		if (touched[k]) {
			mg.set_font_size(16);
			const nw = mg.text_measure(name)[0];
			mg.set_source_rgba(r, g, b, 1);
			mg.move_to(cx - nw / 2, 44);
			mg.show_text(name.toUpperCase());
		}
	}
	show(mg);
}

function drawPads() {
	const mg = canvas();
	const zoom = 1 + bend * 1.5;
	for (let i = rings.length - 1; i >= 0; i -= 1) {
		const g = rings[i];
		g.age += 1;
		const life = 1 - g.age / (20 + P.decay * 60);
		if (life <= 0) { rings.splice(i, 1); continue; }
		const [r, gg, b] = hsv(g.hue, 0.8, 1);
		mg.set_source_rgba(r, gg, b, life);
		mg.set_line_width(2 + 6 * g.vel * life);
		mg.arc(g.x, 75, (8 + g.age * 3 * g.vel) * zoom, 0, Math.PI * 2);
		mg.stroke();
	}
	mg.set_source_rgba(1, 1, 1, 0.6);
	mg.rectangle(480, 150, bend * 470, 4);
	mg.fill();
	show(mg);
}

function pollTouch() {
	try {
		if (!surface) {
			const app = new LiveAPI("live_app");
			const ids = app.get("control_surfaces").filter((x) => x !== "id");
			for (const id of ids) {
				const cs = new LiveAPI("live_app");
				cs.id = Number(id);
				if (String(cs.type).indexOf("Push") >= 0 || String(cs.get("name")).indexOf("Push") >= 0) { surface = cs; break; }
			}
		}
		if (surface) {
			const vs = JSON.parse(String(surface.get("view_state")));
			if (vs.EncodersTouched) touched = vs.EncodersTouched;
		}
	} catch (e) { /* no Push */ }
}

function cam() {
	const a = P.orbit * Math.PI;
	const d = 6 - P.zoom * 4;
	outlet(1, "cam", "position", Math.sin(a) * d, 0.6, Math.cos(a) * d);
	outlet(1, "cam", "lookat", 0, 0, 0);
	const [r, g, b] = hsv(P.hue, 0.8, 1);
	outlet(1, "sh1", "color", r, g, b, 1);
	outlet(1, "pass", "enable", P.glow > 0.05 ? 1 : 0);
	outlet(1, "add", "amount", P.glow * 2, P.glow * 2, P.glow * 2, 1);
}

function setScene(n) {
	P.scene = Math.max(0, Math.min(SCENES.length - 1, Math.round(n)));
	outlet(1, "w", "enable", P.scene <= 1 ? 1 : 0);
	cam();
}

const clock = new Task(() => {
	t += 1;
	if (P.scene <= 1) {
		outlet(1, "sh2", "rotatexyz", t * 1.5, t * 2.2, 0);
		outlet(1, "sh3", "rotatexyz", 0, t * 3, t);
		return; // frames arrive from the readbacks
	}
	try {
		if (P.scene === 5 && t % 2 === 0) pollTouch();
		if (P.scene === 2) drawScope();
		else if (P.scene === 3) drawSpectrum();
		else if (P.scene === 4) drawRidges();
		else if (P.scene === 5) drawTouch();
		else if (P.scene === 6) drawPads();
	} catch (e) {
		if (t % 60 === 0) logf(`draw error scene ${P.scene}: ${e}`);
	}
});
clock.interval = 33;

function jit_matrix(name) {
	if (inlet === 1) {
		// mode 0: every sample since the last bang, appended to a ring buffer
		const m = new JitterMatrix(name);
		// a 1-D matrix reports dim as a plain number in v8, not an array
		const n = Number([].concat(m.dim)[0]) || 0;
		const buf = new Float32Array(n);
		m.copymatrixtoarray(buf);
		for (let i = 0; i < n; i += 1) { ring[wr] = buf[i]; wr = (wr + 1) % RING; }
		got = n;
		arrivals += 1;
		if (arrivals < 3 || arrivals % 600 === 0) {
			let pk = 0; for (let i = 0; i < n; i += 1) pk = Math.max(pk, Math.abs(buf[i]));
			logf(`catch #${arrivals} n ${n} peak ${pk.toFixed(3)}`);
		}
	}
	else if (inlet === 2 && P.scene === 0) outlet(0, "jit_matrix", name);
	else if (inlet === 3 && P.scene === 1) outlet(0, "jit_matrix", name);
}

// read the dials back (their varnames are the capitalised P keys), so a script reload keeps the device's state
function resync() {
	for (const k of Object.keys(P)) {
		const o = patcher.getnamed(k[0].toUpperCase() + k.slice(1));
		if (o) P[k] = Number([].concat(o.getvalueof())[0]);
	}
}

function bang() {
	resync();
	setScene(P.scene);
	if (started) return;
	started = true;
	clock.repeat();
}

// live.thisdevice bangs only when the device loads; after an autowatch reload this restarts the clock
const boot = new Task(() => { if (!started) bang(); });
boot.schedule(1000);

function anything() {
	const a = Array.from(arguments).map(Number);
	if (messagename === "scene") setScene(a[0]);
	else if (messagename === "note") {
		if (a[1] > 0) rings.push({ x: ((a[0] - 36) / 64) * W, hue: ((a[0] % 12) / 12), vel: a[1] / 127, age: 0 });
	} else if (messagename === "bend") bend = a[0] > 127 ? Math.max(0, (a[0] - 8192) / 8191) : Math.max(0, (a[0] - 64) / 63);
	else if (messagename === "cc") { if (a[0] === 1) bend = a[1] / 127; }
	else if (messagename in P) { P[messagename] = a[0]; cam(); }
}

function notifydeleted() { clock.cancel(); }
