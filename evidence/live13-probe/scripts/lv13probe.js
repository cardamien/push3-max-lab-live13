// lv13probe.js (v8, inside Lv13Probe.amxd): remote LiveAPI console for the Live 13 Push view_state study.
// The shell sends OSC "/cmd <javascript>" to udpreceive 7482 (send13.py); the code runs here with the helpers
// below in scope; every result is appended to lv13-log.txt beside the device.
autowatch = 1;
inlets = 1;
outlets = 1;

const t0 = Date.now();
const observers = [];

function logDir() {
	return patcher.filepath.replace(/[^/]*$/, "").replace(/^[^:]*:/, "");
}

function log(m) {
	const stamp = ((Date.now() - t0) / 1000).toFixed(3);
	const add = String(m).split("\n").map((l) => `${stamp} ${l}`);
	try {
		const f = new File(`${logDir()}lv13-log.txt`, "write", "TEXT");
		if (f.isopen) { f.position = f.eof; f.writestring(`${add.join("\n")}\n`); f.close(); }
	} catch (e) { post(`lv13 log failed ${e}\n`); }
}

function fmt(v) {
	if (v === undefined) return "undefined";
	try { return typeof v === "string" ? v : JSON.stringify(v); } catch (e) { return String(v); }
}

function at(x) {
	const a = new LiveAPI("live_set");
	if (typeof x === "number") a.id = x; else a.path = x;
	return a;
}
const get = (x, prop) => at(x).get(prop);
const set = (x, prop, v) => at(x).set(prop, v);
const call = (x, fn, ...args) => at(x).call(fn, ...args);
const info = (x) => at(x).info;
const idOf = (x) => Number(at(x).id);
const pathOf = (x) => at(x).unquotedpath;
const ids = (raw) => [].concat(raw).filter((v) => v !== "id").map(Number).filter((n) => n > 0);

// Dictionary helpers: a LiveAPI value of the form ["dictionary", name] or a bare name.
function dictText(v) {
	const a = [].concat(v);
	const name = a[0] === "dictionary" ? a[1] : a[0];
	try { const d = new Dict(String(name)); return d.stringify(); } catch (e) { return `! dict ${name}: ${e}`; }
}
function mkdict(obj) {
	const d = new Dict();
	d.parse(JSON.stringify(obj));
	return d;
}

// The Push control surface: first control_surfaces entry whose type_name starts with Push.
function push() {
	const app = at("live_app");
	const n = [].concat(app.get("control_surfaces")).filter((v) => v !== "id").length;
	for (let i = 0; i < 8; i++) {
		const c = at(`live_app control_surfaces ${i}`);
		if (Number(c.id) > 0 && /Push/.test(`${c.get("type_name")}`)) return c;
	}
	return null;
}

function wfile(name, text) {
	const f = new File(`${logDir()}${name}`, "write", "TEXT");
	if (f.isopen) { f.eof = 0; f.writestring(String(text)); f.close(); return `wrote ${name}`; }
	return `could not write ${name}`;
}

function observe(x, prop, onChange) {
	const a = new LiveAPI((args) => {
		log(`obs ${prop} @${a.id}: ${fmt(args)}`);
		if (onChange) { try { onChange(args); } catch (e) { log(`obs handler error ${e}`); } }
	}, "live_set");
	if (typeof x === "number") a.id = x; else a.path = x;
	a.property = prop;
	observers.push(a);
	return `observing ${prop} on id ${a.id}`;
}

function unobserveAll() {
	for (const a of observers) a.property = "";
	observers.length = 0;
	return "observers cleared";
}

function run(code) {
	log(`> ${code}`);
	try {
		const r = new Function("at", "get", "set", "call", "info", "idOf", "pathOf", "ids", "observe",
			"unobserveAll", "log", "fmt", "dictText", "mkdict", "push", "wfile", "Dict",
			`return (${code});`)(at, get, set, call, info, idOf, pathOf, ids, observe, unobserveAll, log, fmt,
			dictText, mkdict, push, wfile, Dict);
		log(`= ${Array.isArray(r) && r.every((l) => typeof l === "string") ? r.join("\n") : fmt(r)}`);
	} catch (e) {
		log(`! ${e}`);
	}
}

function anything() {
	const a = arrayfromargs(arguments);
	if (messagename === "/cmd" || messagename === "cmd") run(a.join(" "));
}

function bang() { log("lv13probe bang (live.thisdevice)"); }
function loadbang() { log("lv13probe loaded"); }
