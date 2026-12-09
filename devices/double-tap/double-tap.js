// double-tap.js (v8, inside the DoubleTap Max for Live device, Live 13 + Max 9.2.x + Push 3)
//
// Teaches one thing: put a second parameter behind a double tap on a Push encoder.
//   1. Listen to the encoders' touch sensors (Track_Control_Touch_N). Nothing is grabbed: Live keeps the encoders.
//   2. Count taps: a second touch within 350 ms of the first release is a double tap.
//   3. 150 ms later, rewrite the Push bank with `live.banks edit`, the other parameter in that slot. Live then draws
//      that parameter's own name, value and dial, and automation and Delete + touch (reset) follow it.
//   4. Show it on the screen: two dots that count the taps and a grey "› target" label under the dial
//      (the final design).
// Delete + touch keeps Live's meaning (reset to default) and never counts as a tap.
//
// Patch: [live.thisdevice] -> [v8 double-tap.js] -> outlet 0 [live.push], outlet 1 [live.banks]
autowatch = 1;
inlets = 1;
outlets = 2;                              // 0: pictures to live.push, 1: bank messages to live.banks

// ---- the Push bank, and which slots hide a second parameter
const BANK = "Main";                      // bank 0, saved inside the .amxd with the same three names
const SLOTS = ["Cutoff", "Drive", "Mix"]; // encoders 1-3
const SWAPS = [
	// slot: the encoder (0-based); a / b: the two parameters it switches between; short: names for the label
	{ slot: 0, a: "Cutoff", b: "Resonance", shortA: "Cutoff", shortB: "Res" },
	{ slot: 1, a: "Drive", b: "Bias", shortA: "Drive", shortB: "Bias" },
];
const WIN = 350;                          // a second touch counts as a double tap this long after the first release, ms
const HOLD = 150;                         // both dots stay filled this long before the slot switches, ms

// ---- state: one tap counter per encoder, one switched flag per swap
const swaps = SWAPS.map((s) => ({ ...s, on: false }));            // on: the slot shows b
const enc = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ down: false, upAt: -1e9, armed: false, taps: 0, switchAt: -1 }));
const swapAt = (k) => swaps.find((s) => s.slot === k);
let shown = false, dirty = true, bankDue = false, deleteHeld = false;

// A touch (v > 0) or a release (v = 0) on encoder k.
function touch(k, v, now) {
	const e = enc[k];
	if (!swapAt(k)) return;                                       // only the encoders with a second parameter count
	// Delete + touch is Live's "reset to default": it keeps that meaning and never counts as a tap
	if (deleteHeld) { if (v > 0) { e.armed = false; e.taps = 0; e.down = true; } else e.down = false; dirty = true; return; }
	if (v > 0) {
		if (e.down) return;
		e.down = true;
		if (e.armed && now - e.upAt < WIN) { e.armed = false; e.taps = 2; e.switchAt = now + HOLD; } // the second tap
		else { e.armed = true; e.taps = 1; }                          // the first tap (a turn while held still counts)
	} else if (e.down) { e.down = false; e.upAt = now; }
	dirty = true;
}

// Rewrite the bank with each slot's current parameter. Same bank index and name: only the slot's parameter changes.
function writeBank() {
	const list = SLOTS.map((p, k) => { const s = swapAt(k); return s && s.on ? s.b : p; });
	outlet(1, "edit", 0, BANK, ...list);
}

// Run on every clock tick: switch the slots whose time has come, forget a first tap left alone too long.
// Returns true while a dot is waiting on time, so the picture keeps being redrawn.
function update(now) {
	let busy = false;
	enc.forEach((e, k) => {
		if (e.switchAt >= 0) {
			if (now >= e.switchAt) {
				const s = swapAt(k);
				s.on = !s.on;
				bankDue = true;               // the bank is rewritten right after this picture is sent (see tick)
				e.switchAt = -1; e.taps = 0; dirty = true;
			} else busy = true;
		}
		if (e.armed && !e.down) {
			if (now - e.upAt >= WIN) { e.armed = false; e.taps = 0; dirty = true; } else busy = true;
		}
	});
	return busy;
}

// ---- drawing. Live draws the name, value and dial of each encoder above our picture; we draw only a thin strip
// under the dials (y 121-136, between Live's dials, which end at y 115, and the track row at y 141), and keep every
// other pixel transparent so Live's own rows show.
const W = 960, H = 160;
const NAME = `doubletap_${Math.floor(Math.random() * 1e6)}`;   // one picture per device instance
const mat = new JitterMatrix(NAME, 4, "char", W, H);
const FONT = "Ableton Sans Light";
const GREY = [115, 117, 115], WHITE = [255, 255, 255];
const cellX = (k) => 14 + 121 * k;       // where Live starts its text in column k
const DOT = { r: 2.5, pitch: 7, gap: 4, y: 128.5, base: 132.5, size: 12, ring: 1.2 };

let g = null;
const rgb = (c, a = 1) => g.set_source_rgba(c[0] / 255, c[1] / 255, c[2] / 255, a);

function drawSwap(s, now) {
	const e = enc[s.slot], x = cellX(s.slot);
	// dot 1: from the first touch, while the finger is down and through the second-tap window; dot 2: the second tap
	const d1 = e.switchAt >= 0 || (e.taps === 1 && (e.down || (e.armed && now - e.upAt < WIN)));
	const d2 = e.switchAt >= 0;
	// Opaque black behind dots and label first: the Push shows any pixel with alpha above 0 at full colour, so the
	// anti-aliased edge of a round dot drawn on a transparent ground would turn into a square.
	g.set_source_rgba(0, 0, 0, 1);
	g.rectangle(x - 2, DOT.y - 7, 100, 14);
	g.fill();
	[d1, d2].forEach((filled, i) => {
		const cx = x + DOT.r + i * DOT.pitch;
		if (filled) { g.ellipse(cx - DOT.r, DOT.y - DOT.r, 2 * DOT.r, 2 * DOT.r); rgb(WHITE); g.fill(); }
		else {                            // an empty ring: inset by half the line width so it keeps the same 5 px size
			const r = DOT.r - DOT.ring / 2;
			g.set_line_width(DOT.ring);
			g.ellipse(cx - r, DOT.y - r, 2 * r, 2 * r); rgb(GREY, 0.75); g.stroke();
		}
	});
	// the label: a chevron, a thin space, then where the next double tap goes; grey, never lit by touch
	g.select_font_face(FONT);
	g.set_font_size(DOT.size);
	rgb(GREY, 0.75);
	g.move_to(x + DOT.pitch + 2 * DOT.r + DOT.gap, DOT.base);
	g.show_text(`› ${s.on ? s.shortA : s.shortB}`);
}
function compose(now) {
	g = new MGraphics(W, H);              // transparent everywhere we do not paint
	if (shown) for (const s of swaps) drawSwap(s, now);
	new Image(g).tonamedmatrix(NAME);
	g = null;
}

// ---- the picture clock: 30 pictures a second at most (the Push shows no more), redraw only when something changed
// or a dot waits on time, and resend the last picture every 200 ms at rest (the screen blanks if pictures stop).
let lastSend = 0;
const tick = new Task(() => {
	const now = Date.now(), busy = update(now);
	if (busy || dirty) compose(now);
	if (busy || dirty || now - lastSend > 200) { outlet(0, "jit_matrix", NAME); lastSend = now; dirty = false; }
	// After the picture: Live redraws the slot faster than a picture arrives, so the new label goes out first
	if (bankDue) { bankDue = false; writeBank(); }
});
tick.interval = 33;

// ---- the Push 3: find it, follow which device it shows, listen to the encoders' touch sensors
let surface = null, myId = 0;
const observers = [];
function findPush() {
	const probe = new LiveAPI(null, "live_app");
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
function controlId(name) {
	const r = [].concat(surface.call("get_control_by_name", name));
	const id = Number(r[r.length - 1]);
	return Number.isFinite(id) && id !== 0 ? id : null;
}
function observe(id, prop, cb) {           // observe a property of a Live object given by id
	const o = new LiveAPI((a) => cb([].concat(a)), "live_set");
	o.id = id;
	o.property = prop;
	observers.push(o);
}
function setup() {
	myId = Number(new LiveAPI(null, "this_device").id);
	if (!(myId > 0)) return false;        // the device is not ready yet
	surface = findPush();
	if (!surface) return false;
	// Touch sensors send an event per touch and per release, so short taps are never missed (polling view_state
	// EncodersTouched every 50 ms can miss a quick tap). Observing them grabs nothing: Live still moves the parameters.
	for (let k = 0; k < 8; k++) {
		const id = controlId(`Track_Control_Touch_${k}`);
		if (id !== null) observe(id, "value", (a) => { if (a[0] === "value" && shown) touch(k, Number(a[1]), Date.now()); });
	}
	const del = controlId("Delete_Button");   // watched, not grabbed: Delete keeps all its jobs
	if (del !== null) observe(del, "value", (a) => { if (a[0] === "value") deleteHeld = Number(a[1]) > 0; });
	viewPoll.repeat();
	return true;
}
// Which device the Push shows: read the surface's view_device every 100 ms. An observer on view_device is not used:
// in Live 13.0b28 it received only its first value, then every change of the Push's view wrote a "SendMessage ...
// error 9999" RemoteScriptError to Live's log and never reached the script.
const viewPoll = new Task(() => {
	if (!surface || Number(surface.id) === 0) return;   // the surface goes invalid while the device is being deleted
	const v = [].concat(surface.get("view_device"));
	const now = Number(v[v.length - 1]) === myId;
	if (now !== shown) { shown = now; dirty = true; }
});
viewPoll.interval = 100;
let started = false, tries = 0;
const retry = new Task(() => {           // the Push can appear after the device: try again every 2 s, 30 times
	tries += 1;
	let ok = false;
	try { ok = setup(); } catch (e) { /* Live not ready yet */ }
	if (!ok && tries < 30) retry.schedule(2000);
});
function bang() {                         // from live.thisdevice once Live has loaded the device
	if (started) return;
	started = true;
	writeBank();                          // start from the saved bank: every slot on its first parameter
	tick.repeat();
	retry.schedule(0);
}
const boot = new Task(() => { if (!started) bang(); }); // after an autowatch reload live.thisdevice does not bang again
boot.schedule(1500);

// Build helper, run once from Max with the device open in Live's Max editor, then save the device there: it writes
// the Push bank, and saving stores it inside the .amxd (parameterbanks), where the Push reads it on load.
function writebanks() {
	outlet(1, "new", 0, BANK, ...SLOTS);
	outlet(1, "getcount");
}

// Test outside Live: [tap k] taps encoder k once, [show 1] pretends the Push shows the device, [snap <path.png>]
// writes the current picture to a PNG.
function tap(k) { const now = Date.now(); touch(Number(k), 1, now); touch(Number(k), 0, now + 60); }
function show(v) { shown = Number(v) > 0; dirty = true; }
function snap(path) { compose(Date.now()); mat.exportimage(String(path), "png"); }

function notifydeleted() {                // stop, and leave a blank picture so nothing stays on the screen
	tick.cancel(); retry.cancel(); boot.cancel(); viewPoll.cancel();
	for (const o of observers) o.property = "";
	mat.setall(0, 0, 0, 0);
	outlet(0, "jit_matrix", NAME);
}
