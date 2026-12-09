// push-device.js (v8, inside PushDevice.amxd): the Push 3 part of the template device, in one script.
//
// What it does, in order:
//   1. Finds the Push 3 among Live's control surfaces (by its id, never its position).
//   2. Watches which device the Push shows; it draws only while that is this device, on bank 0.
//   3. Draws a small picture (the Drive curve) on the right half of the Push screen, beside Live's own
//      names, values and dials for the four parameters on the left half. Live draws its layers on top.
//   4. Resends the picture every 200 ms at rest (the screen blanks if pictures stop) and at most 30 a second.
//   5. Cleans up when the device is deleted: stops every Task, clears observers, sends a blank picture.
// It never grabs a Push control: Live keeps the encoders, automation and "hold Delete and touch to reset".
// writebanks() is a build helper: it writes the Push banks so they can be saved inside the .amxd (see README).
//
// Patch: [live.thisdevice] -> [v8 push-device.js] -> [live.push]; the Drive and Mix dials reach it through
// [prepend drive] and [prepend mix]; outlet 1 goes to [live.banks], whose replies come back into inlet 0.
// Tested: Live 13.0b28, Max 9.2.1 (see README for what was checked where).
autowatch = 1;
inlets = 1;
outlets = 2;                              // 0: pictures to live.push, 1: messages to live.banks

// ---- 1. what to change first: the banks and the picture area --------------------------------------------
// The Push banks, as saved in the device. live.banks takes each parameter's long name (no spaces); "-" leaves a
// slot empty; button slot 0 is never shown. Keep this list and the saved banks the same (writebanks()).
const BANKS = [
	["Main", ["Drive", "Tone", "Mix", "Output", "-", "-", "-", "-"], ["-", "-", "-", "-", "-", "-", "-", "-"]],
];
const W = 960, H = 160;                   // the Push 3 screen in pixels
// Unfocused, Live draws its device row at y 0-22 and the track names at y 141-159: draw in y 23-140 only.
// Columns sit at x = 14 + 121 k; this picture takes columns 5-8 (k = 4..7), where the bank has no parameters.
const AREA = { x: 14 + 121 * 4 - 8, y: 23, w: W - (14 + 121 * 4 - 8) - 4, h: 118 }; // x 490-956
const FONT = "Ableton Sans Light";        // Live's Push font; Max falls back to a system font where it is missing
const NAME = `pushdevice_${Math.floor(Math.random() * 1e6)}`; // one matrix name per device instance
const mat = new JitterMatrix(NAME, 4, "char", W, H);

// ---- 2. state the picture shows (sent by the patch) -------------------------------------------------------
const st = { drive: 6, mix: 100 };        // dB, percent; the dials' initial values
let accent = [255, 140, 40];              // replaced by the track colour Live hands over (view_state TrackColor)
let dirty = true;
function drive(v) { st.drive = Number(v); dirty = true; }
function mix(v) { st.mix = Number(v); dirty = true; }

// ---- 3. the picture --------------------------------------------------------------------------------------
// The Push shows any pixel with alpha above 0 at full colour and pixels at alpha 0 show Live's own layers.
// So: everything transparent, an opaque black patch only where the picture goes, then light lines on it.
function compose() {
	const g = new MGraphics(W, H);       // starts fully transparent
	const rgb = (c, a = 1) => g.set_source_rgba(c[0] / 255, c[1] / 255, c[2] / 255, a);
	rgb([0, 0, 0]); g.rectangle(AREA.x, AREA.y, AREA.w, AREA.h); g.fill();
	const x0 = AREA.x + 16, x1 = AREA.x + AREA.w - 16, y0 = AREA.y + 24, y1 = AREA.y + AREA.h - 10;
	const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
	g.set_line_width(1);                  // axes: one grey line each, on whole pixels plus 0.5 so they stay 1 px
	rgb([80, 80, 80]); g.move_to(x0, Math.round(cy) + 0.5); g.line_to(x1, Math.round(cy) + 0.5); g.stroke();
	g.move_to(Math.round(cx) + 0.5, y0); g.line_to(Math.round(cx) + 0.5, y1); g.stroke();
	// the curve: what the device does to a sound from -1 to +1 (gain, tanh, then the dry/wet mix)
	const gain = 10 ** (st.drive / 20), m = st.mix / 100;
	g.set_line_width(2); rgb(accent);
	for (let i = 0; i <= 120; i++) {
		const x = -1 + i / 60, y = m * Math.tanh(gain * x) + (1 - m) * x;
		const px = cx + x * rx, py = cy - y * ry;
		if (i === 0) g.move_to(px, py); else g.line_to(px, py);
	}
	g.stroke();
	g.select_font_face(FONT); g.set_font_size(14); rgb([115, 117, 115]);
	g.move_to(AREA.x + 16, AREA.y + 16); g.show_text("Drive curve");
	new Image(g).tonamedmatrix(NAME);
}

// ---- 4. the picture clock: 30 a second at most, a resend every 200 ms at rest -------------------------------
let shown = false, lastSend = 0, tickErr = false;
const tick = new Task(() => {
	try {
		const now = Date.now();
		if (!drawsNow()) return;
		if (dirty) compose();
		if (dirty || now - lastSend > 200) { outlet(0, "jit_matrix", NAME); lastSend = now; dirty = false; }
	} catch (e) { if (!tickErr) post(`push-device.js: draw error ${e}\n`); tickErr = true; }
});
tick.interval = 33;

function blank() { mat.setall(0, 0, 0, 0); outlet(0, "jit_matrix", NAME); }

// ---- 5. the Push 3 surface -------------------------------------------------------------------------------
// Make each LiveAPI once and keep it: a LiveAPI made and thrown away stays registered with Live and writes
// errors to Live's log later.
let lookup = null, surface = null, viewObs = null, myId = 0, bankIndex = 0;
function findPush() {
	lookup ??= new LiveAPI(null, "live_app");
	for (let i = 0; i < 16; i++) {
		lookup.path = `live_app control_surfaces ${i}`;
		// Live 13 lists the Push 3 at position 0 with id -1 when it is not there: test the id, not the index
		if (Number(lookup.id) !== 0 && /push ?3/i.test(String(lookup.type))) {
			const cs = new LiveAPI(null, "live_app"); cs.id = Number(lookup.id); return cs;
		}
	}
	return null;
}
function onView(a) {                      // observer callback: change our own state only, never a LiveAPI set
	const x = [].concat(a);
	if (x[0] !== "view_device") return;
	const now = Number(x[x.length - 1]) === myId;
	if (now === shown) return;           // react to changes only
	shown = now; dirty = true;
}
// view_state (Live 13) is a JSON text: TrackColor gives the accent, BankIndex the bank on screen. It is empty
// outside Device mode. Polled, because it changes with every touch and turn.
const statePoll = new Task(() => {
	if (!surface) return;
	try {
		const vs = JSON.parse(String(surface.get("view_state")) || "{}");
		const c = vs.TrackColor;
		if (c && typeof c.red === "number") {
			const next = [c.red, c.green, c.blue];
			if (next.join() !== accent.join()) { accent = next; dirty = true; }
		}
		if (typeof vs.BankIndex === "number" && vs.BankIndex !== bankIndex) {
			bankIndex = vs.BankIndex; dirty = true;
			if (bankIndex !== 0 && shown) blank();
		}
	} catch (e) { /* not in Device mode, or Live 12: keep the last values */ }
});
statePoll.interval = 150;
// Only bank 0 carries the picture: on other banks nothing is sent and Live's own view stays.
function drawsNow() { return shown && bankIndex === 0; }

function setup() {
	lookup ??= new LiveAPI(null, "live_app");
	lookup.path = "this_device";
	myId = Number(lookup.id);
	surface = findPush();
	if (!surface) return false;
	viewObs = new LiveAPI(onView, "live_app");
	viewObs.id = Number(surface.id);
	viewObs.property = "view_device";
	statePoll.repeat();
	return true;
}
let started = false, tries = 0;
const retry = new Task(() => {          // the Push can appear after the device loads: try again every 2 s
	tries += 1;
	let ok = false;
	try { ok = setup(); } catch (e) { post(`push-device.js: setup error ${e}\n`); }
	if (!ok && tries < 30) retry.schedule(2000);
});
function bang() {                         // from live.thisdevice, once Live has loaded the device
	if (started) return;
	started = true;
	tick.repeat();
	retry.schedule(0);
}
const boot = new Task(() => { if (!started) bang(); }); // after an autowatch reload nothing bangs again
boot.schedule(1500);

// ---- build helper: the Push banks -------------------------------------------------------------------------
// Send "writebanks" (the message box in the patch) with the device open in Live's own Max editor, then save
// the device there (Cmd+S): Live stores the banks inside the .amxd (parameterbanks), which the Push reads the
// moment it takes up the device. Standalone Max cannot do this: live.banks needs Live. Safe to run again.
let rebuilding = false;
function writebanks() { rebuilding = true; outlet(1, "getcount"); }
function count(n) {                       // live.banks answers getcount with "count <n>"
	if (rebuilding) {
		rebuilding = false;
		for (let i = Number(n) - 1; i >= 0; i--) outlet(1, "delete", i);
		BANKS.forEach(([name, enc, btn], i) => outlet(1, "new", i, name, ...enc, "@buttons", ...btn));
		outlet(1, "getcount");            // and remove the empty bank Live may add after ours
		return;
	}
	for (let i = Number(n) - 1; i >= BANKS.length; i--) outlet(1, "delete", i);
}

// ---- tests outside Live: "snap <file.png>" writes the current picture to a PNG (live.push draws nothing in Max)
function snap(file) { compose(); mat.exportimage(String(file), "png"); }

function anything() { /* other live.banks replies (bank names, parameters): not used here */ }

function notifydeleted() {                // release everything, or a stripe stays on the Push screen
	tick.cancel(); statePoll.cancel(); retry.cancel(); boot.cancel();
	if (viewObs) viewObs.property = "";
	blank();
}
