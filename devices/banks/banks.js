// banks.js (v8, inside the Banks Max for Live device, Live 13 + Max 9.2.x + Push 3)
//
// Teaches one thing: Push parameter banks done right.
//   1. The banks are saved inside the .amxd (parameterbanks), so the Push shows them the moment it takes up the
//      device. This script does not write them at load; writebanks() below is the build helper that made them.
//   2. Runtime edits go on top with live.banks "edit", and keep the bank's name: the Dynamics bank shows Ratio in
//      Comp mode and Floor in Gate mode, always under the name "Dynamics".
//   3. A button jumps to a page: the "Open EQ" button removes the last bank (EQ) and adds it again 300 ms later,
//      and the Push follows a bank added at the end. There is no way back (see the README), so there is no Back.
//   4. Paging between banks is Live's own: the jog wheel in focused Device mode. Nothing here is needed for it.
// The script never draws on the Push screen and never grabs a control: Live shows every bank with its own dials.
//
// Patch: [live.thisdevice] -> [v8 banks.js] -> [live.banks] -> back into [v8 banks.js] (the "count" replies)
autowatch = 1;
inlets = 1;
outlets = 1;                              // 0: messages to live.banks

// ---- the banks, as saved in the device. live.banks takes each parameter's long name (one word, no spaces);
// the Push shows the short name ("Mid Freq"). "-" leaves a slot empty. Button slot 0 is never shown (the device
// name sits there), so the Open EQ button takes slot 1.
const MAIN = ["Drive", "Tone", "Mix", "Output", "-", "-", "-", "-"];
const MAIN_BUTTONS = ["-", "OpenEQ", "-", "-", "-", "-", "-", "-"];
const DYN_COMP = ["DynMode", "Thresh", "Ratio", "Attack", "Release", "-", "-", "-"];
const DYN_GATE = ["DynMode", "Thresh", "Floor", "Attack", "Release", "-", "-", "-"]; // slot 3: Floor for Ratio
const EQ = ["Low", "Mid", "MidFreq", "High", "-", "-", "-", "-"];
const NO_BUTTONS = ["-", "-", "-", "-", "-", "-", "-", "-"];
const BANKS = [
	// [name, encoders, buttons]. The bank to jump to (EQ) must stay last: the Push only follows a bank added at the end.
	["Main", MAIN, MAIN_BUTTONS],
	["Dynamics", DYN_COMP, NO_BUTTONS],
	["EQ", EQ, NO_BUTTONS],
];
const DYN = 1, LAST = BANKS.length - 1;

// "new <index> <name> <8 encoders> @buttons <8 buttons>" or the same with "edit": the positional form, one name per
// slot. It works for both verbs in Live 13.
function bank(verb, i, name, encoders, buttons) {
	outlet(0, verb, i, name, ...encoders, "@buttons", ...buttons);
}

// ---- 2. runtime edit: the Dynamics bank follows the DynMode menu, under the same name.
// Renaming the shown bank would send the Push to another bank, so the name never changes.
let mode = 0;                             // 0 Comp, 1 Gate
let shownMode = 0;                        // what the Dynamics bank lists now (the saved bank lists Ratio: Comp)
const remap = new Task(() => {
	if (mode === shownMode) return;
	bank("edit", DYN, "Dynamics", mode ? DYN_GATE : DYN_COMP, NO_BUTTONS);
	shownMode = mode;
});

// ---- 3. the jump: remove the last bank, add it again 300 ms later. In the same tick the Push does not move.
// It only works for the last bank (re-adding an earlier one does not move the Push), and only while that bank is
// not the one on screen (removing the shown bank freezes the Push on it). The button sits in the Main bank, so a
// press from the Push always comes from another bank.
let jumping = false;
const readd = new Task(() => {
	const [name, encoders, buttons] = BANKS[LAST];
	bank("new", LAST, name, encoders, buttons);   // added at the end: the Push switches to it
	tidy.schedule(300);
});
const tidy = new Task(() => { jumping = false; outlet(0, "getcount"); }); // then check that no extra bank appeared
let openEq = null;
const jump = new Task(() => {
	// The Push toggles a live.text (1 on one press, 0 on the next): set it back to 0 ourselves, from a Task,
	// because a LiveAPI "set" inside an observer callback is refused.
	if (openEq && Number(openEq.id) !== 0) openEq.set("value", 0);
	if (jumping) return;                  // one jump at a time
	jumping = true;
	outlet(0, "delete", LAST);
	readd.schedule(300);
});

// live.banks answers "count <n>" to getcount. Live sometimes adds an empty bank after the ones we write: remove
// every bank past ours (from the end, so the indices stay valid).
let rebuilding = false;
function count(n) {
	if (rebuilding) { rebuildFrom(n); return; }
	for (let i = n - 1; i >= BANKS.length; i--) outlet(0, "delete", i);
}

// ---- watch our two switches through the Live API, so a press on the Push, a mouse click and automation all count.
let device = null, watching = false;
let modeApi = null;
function watch() {
	if (watching) return;                 // once: each LiveAPI observer stays registered with Live
	device ??= new LiveAPI(null, "this_device");
	if (!(Number(device.id) > 0)) return; // not ready yet
	watching = true;
	const n = device.getcount("parameters");
	// One probe moved along by .path: a LiveAPI made and thrown away stays registered with Live and logs errors later.
	const p = new LiveAPI(null, "this_device");
	for (let i = 0; i < n; i++) {
		p.path = `this_device parameters ${i}`;
		// LiveAPI gives the short name, as the Push shows it, split at its spaces: ["Open", "EQ"]
		const name = [].concat(p.get("name")).join(" ");
		if (name === "Open EQ") {
			openEq = new LiveAPI((a) => {
				const x = [].concat(a);
				if (x[0] === "value" && Number(x[1]) === 1) jump.schedule(0);
			}, `this_device parameters ${i}`);
			openEq.property = "value";
		} else if (name === "Dyn Mode") {
			modeApi = new LiveAPI((a) => {
				const x = [].concat(a);
				if (x[0] === "value") { mode = Math.round(Number(x[1])); remap.schedule(0); }
			}, `this_device parameters ${i}`);
			modeApi.property = "value";
			mode = Math.round(Number(modeApi.get("value")));
		}
	}
	remap.schedule(0);                    // a set saved in Gate mode: show Floor from the start
}

let started = false;
// 1 s after load: live.banks drops messages sent in the first instant after live.thisdevice (count stayed 0).
const start = new Task(() => { try { watch(); } catch (e) { /* Live not ready: the next bang retries */ } });
function bang() {                         // from live.thisdevice once Live has loaded the device
	if (started) return;
	started = true;
	start.schedule(1000);
}
const boot = new Task(() => { if (!started) bang(); }); // after an autowatch reload live.thisdevice does not bang again
boot.schedule(1500);

// ---- 1. build helper: run once (send "writebanks" to the v8 box) with the device open in Live's Max editor, then
// save the device there: that stores the banks inside the .amxd as parameterbanks, which the Push reads on load.
// Banks written only at run time can arrive after the Push has read the device, and it then keeps Live's
// alphabetical default banks. It clears the banks first, so it can be run again.
function writebanks() { rebuilding = true; outlet(0, "getcount"); }
function rebuildFrom(n) {
	rebuilding = false;
	for (let i = n - 1; i >= 0; i--) outlet(0, "delete", i);
	BANKS.forEach(([name, encoders, buttons], i) => bank("new", i, name, encoders, buttons));
	shownMode = 0;
	outlet(0, "getcount");                // and remove the empty bank Live may add after ours
}

function notifydeleted() {
	start.cancel(); boot.cancel(); remap.cancel(); jump.cancel(); readd.cancel(); tidy.cancel();
	if (openEq) openEq.property = "";
	if (modeApi) modeApi.property = "";
}
