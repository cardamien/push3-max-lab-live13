# Take the encoders from Live (grab) and give them back (release)

Normally Live owns the eight encoders: each one moves the parameter in that slot of the shown bank. A device can grab an encoder: Live then stops acting on it, and the device receives every turn and decides what it means. Grab only when you need meanings a bank cannot give (an encoder that moves a value held inside the script, a step size of your own, an encoder that edits whatever the jog wheel picked), and give the encoders back the moment the Push stops showing the device.

Think of a grab as borrowing a tool from the house crew. While you hold it, the crew cannot use it, and the things the crew does with it stop too: with a grabbed encoder, Live no longer moves the bank's parameter, so its automation, undo and "Delete + touch to reset" are gone for that encoder. Most devices are better off without a grab: rewrite the bank instead ([dial-through-menus-and-pages.md](dial-through-menus-and-pages.md), [double-tap.md](double-tap.md)), and Live keeps all of that.

| | |
|---|---|
| Measured on | Live 13.0b25, virtual Push, 2026-11-12 and 2026-11-13. Max 9.2.x (build not recorded) |
| Confidence | tested (`grab_control` on `Track_Control_0..7` returned 1; turns reached the device and not Live; release handed them back) |
| Example device | none in this repo: none of the example devices grabs an encoder, on purpose. The code below is from a synthesizer device's Push face study, which grabbed encoders 1-8 and upper display button 8 while the Push showed it |
| Findings | [`guides/controls-and-live-api.md`](../guides/controls-and-live-api.md): "Every Push 3 control can be grabbed and driven with send_value", "Push and Move takeover: gate on the appointed device, release grabs, and avoid Live's own shortcuts", "Never call LiveAPI from a v8 Task while Live may delete the device" |

## Steps

1. Find the Push and the ids of `Track_Control_0..7` (the common block in [README.md](README.md)).
2. Observe each encoder's `value`. Turns are relative: 1..63 up, 65..127 down, so the step is `v < 64 ? v : v - 128`.
3. Grab when the Push starts showing the device; release when it stops. React to a change of "shown" only.
4. Act on a turn only while shown, and only on your own state inside the callback (a LiveAPI `set` there is refused; schedule a `Task`).
5. In `notifydeleted`, release every grab before anything else.

## Code

From that study (ran on Live 13.0b25, virtual Push, 2026-11-13). The study also grabbed the jog wheel behind a lock gesture; that part, its dial hiding and its touch poll are left out here ([jog-wheel.md](jog-wheel.md) has the focus-gated jog wheel, [hide-lives-dials.md](hide-lives-dials.md) the dial hiding). `logf` appends a line to a log file beside the device.

```javascript
let surface = null, myId = 0, shown = false;
const ids = {}, grabbed = new Set(), obs = [];
const ENC = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `Track_Control_${k}`);
const CONTROLS = ["Track_State_Button7", ...ENC];   // upper display button 8 too: the study's mute button

function observeId(id, prop, cb) { const o = new LiveAPI((a) => { try { cb([].concat(a)); } catch (e) { logf(`observer error ${e}`); } }, "live_set"); o.id = id; o.property = prop; obs.push(o); return o; }
function grab(name, on) {
	const id = ids[name];
	if (!surface || id === null || id === undefined || grabbed.has(name) === on) return;
	try {
		const r = [].concat(surface.call(on ? "grab_control" : "release_control", "id", id)).join(" ");
		if (on) grabbed.add(name); else grabbed.delete(name);
		logf(`${on ? "grab" : "release"} ${name} -> ${r}`);
	} catch (e) { logf(`grab ${name} error ${e}`); }
}
// encoders and the mute button belong to the device while it is shown
function applyGrabs() {
	for (const n of CONTROLS) grab(n, shown);
}
function onView(a) {
	if (a[0] !== "view_device") return;
	const now = Number(a[a.length - 1]) === myId;
	if (now === shown) return; // request_view_state_change notifies view_device too: react to changes only
	shown = now;
	applyGrabs(); dirty = true;
}

// observer callbacks run inside Live's notification: change our own state only (no LiveAPI set here)
function onEnc(k, v) { if (shown) turn(k, v < 64 ? v : v - 128, Date.now()); }
function onMute(v) { if (shown && v > 0) mute(); }

function setup() {
	myId = Number(new LiveAPI(null, "this_device").id);
	surface = findPush();
	if (!surface) return;
	for (const n of CONTROLS) ids[n] = controlId(n);
	const val = (fn) => (a) => { if (a[0] === "value") fn(Number(a[1])); };
	ENC.forEach((n, k) => { if (ids[n] !== null) observeId(ids[n], "value", val((v) => onEnc(k, v))); });
	if (ids.Track_State_Button7 !== null) observeId(ids.Track_State_Button7, "value", val(onMute));
	observeId(Number(surface.id), "view_device", onView);
}

function notifydeleted() { // release everything, or Live's encoders stay swallowed
	for (const n of [...grabbed]) grab(n, false);
	for (const o of obs) o.property = "";
}
```

What a turn does is the device's business. In the study, `turn()` accumulated the steps per encoder, applied one value step per `ticks` steps, clamped it, and stored it in the script's own state, which the picture then drew:

```javascript
function turn(k, d, now) {
	const p = slots()[k];
	if (!p) return;
	acc[k] += d;
	const steps = Math.trunc(acc[k] / p.ticks);
	if (!steps) return;
	acc[k] -= steps * p.ticks;
	const v = Math.max(p.min, Math.min(p.max, p.get() + steps));
	if (v === p.get()) return;
	p.set(v);
	dirty = true;
}
```

The study kept its values in the script, not in Live parameters. Setting a Live parameter from a grabbed encoder (a `LiveAPI` `set` from a `Task`) was not measured in this repository.

## Pitfalls

- **Release in every exit path**: when the Push shows another device, when a mode turns off, and in `notifydeleted`. A held grab keeps swallowing Live's control until the device is refocused.
- **Grabbed controls stay dead in the Push's own browser and settings screens** too (observed 2026-11-22). Hold them only while the device needs them.
- **You lose what Live gave the encoder**: the bank's parameter no longer moves, so automation recording from Push, undo of the turn and Delete + touch stop for that encoder. If you only need a different parameter on an encoder, rewrite the bank instead.
- **Touch is separate from the encoder**: `Track_Control_Touch_0..7` are their own controls; grabbing `Track_Control_k` does not give you its touch. Read touch from the touch sensors or `view_state` `EncodersTouched` (a plain `get value` on a touch control always says 1).
- **Leave the Volume and Tempo encoders alone**: touching them opens Live's readouts.
- **Do not claim the lower display button row** for the device's own jobs: Live uses it for bank picking and device select.
- **Upper display button 8 is `Track_State_Button7`**, lower button 8 is `Track_Select_Button7`: the opposite of what the names suggest.
- **Two devices that may share a control**: release before grab, with a deferred grab (`deferlow`), so one instance can hand the control to the other (read from Sting 2-1, not run).
- **A takeover device should follow the appointed device** (`IsDeviceAppointed`, the one Live's blue hand points at), not the selected one; they differ after a click on a track header (observed 2026-04-24).

## Not measured

- A real Push 3 and Push 3 standalone; Live 12.
- Setting Live parameters from grabbed encoders.
