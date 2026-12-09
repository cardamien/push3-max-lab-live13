# Take the jog wheel while the device is focused, and give it back

A device can take the Push 3's jog wheel from Live (grab it), so its turns and presses reach the device instead of Live, for example to pick an item on a page drawn by the device and click to change it. Live 13 already uses the wheel for a lot in Device mode: one turn moves between devices, a press toggles focus, and while the device is focused the wheel pages through its banks. So take it only while the device is focused and on the page that needs it, and give it back the moment either stops.

Think of the jog wheel as a shared steering wheel. Live drives most of the time. The device may take the wheel only while the user has clearly handed it over (the device's display button pressed, its page open) and must hand it back the moment the user looks elsewhere; a device that keeps the wheel leaves Live unable to steer at all.

| | |
|---|---|
| Measured on | Live 13.0b25, virtual Push: grab, turn and press values 2026-11-12; the focus-gated grab in a synthesizer device 2026-11-16. Max 9.2.x (build not recorded) |
| Confidence | tested (grab returned 1 for each control; Live stopped acting on the wheel while it was held and acted again after release) |
| Needs | Live 13 for `view_state` `ButtonsVisible` (focus) and `BankIndex` (bank) |
| Example device | none in this repo yet. The code below is from a synthesizer device whose Mod page picks a dot with the jog wheel and cycles it with a click |
| Findings | [`guides/controls-and-live-api.md`](../guides/controls-and-live-api.md): "Push 3 jog wheel in Live 13 Device mode: Shift + jog press is free for a device", "Push 3 device focus state: read view_state ButtonsVisible", "Live 13 names Push jog nudges", "Push and Move takeover: gate on the appointed device, release grabs" |

## Steps

1. Find the Push and the ids of `Jogwheel` and `Jogwheel_Press` (the common block in [README.md](README.md)).
2. Observe both. Turns arrive as 1 (right) or 127 (left); a press as 127 then 0.
3. Every 100 ms while the Push shows the device, read `view_state`: `ButtonsVisible` is true while the device is focused (its upper display button pressed), `BankIndex` is the bank on screen.
4. Grab both controls when shown, focused and on the page that uses the wheel; release them as soon as any of the three stops. Act on a turn or press only while you hold the grab.
5. Release in `notifydeleted` too.

## Code

From that device's Push script (the version that ran on Live 13.0b25, virtual Push, 2026-11-16; `BANK_MATRIX` was its page with the dots). Log lines trimmed; `logf` appends a line to a log file beside the device. Use the common block's `findPush()` in place of the device's older one, which made and dropped a `LiveAPI` object per surface slot (that logs errors in Live 13.0b28).

```javascript
let bankIndex = -1, shown = false, focused = false, sel = 0;
const obs = [], ids = {}, grabbed = new Set();
function observeId(id, prop, cb) { const o = new LiveAPI((a) => { try { cb([].concat(a)); } catch (e) { logf(`observer error ${e}`); } }, "live_set"); o.id = id; o.property = prop; obs.push(o); return o; }
function grab(n, on) {
	const id = ids[n];
	if (!surface || id === null || id === undefined || grabbed.has(n) === on) return;
	try { surface.call(on ? "grab_control" : "release_control", "id", id); if (on) grabbed.add(n); else grabbed.delete(n); } catch (e) { logf(`grab ${n} error ${e}`); }
}
// the jog wheel is ours only while the device is focused on the Matrix bank
function applyGrabs() { const on = shown && focused && bankIndex === BANK_MATRIX; for (const n of ["Jogwheel", "Jogwheel_Press"]) grab(n, on); }
function stateChanged() { applyGrabs(); restyle.schedule(0); dirty = true; }
const viewPoll = new Task(() => {   // which bank the Push shows, and focus (Live 13 view_state)
	if (!shown || !surface) return;
	try {
		const v = JSON.parse(String(surface.get("view_state")));
		const b = Number(v.BankIndex), f = Boolean(v.ButtonsVisible);
		if ((Number.isFinite(b) && b !== bankIndex) || f !== focused) {
			if (Number.isFinite(b)) bankIndex = b;
			focused = f; stateChanged();
		}
	} catch (e) { /* empty outside Device mode */ }
});
viewPoll.interval = 100;

// in setup(), once the Push is found:
for (const n of ["Jogwheel", "Jogwheel_Press"]) ids[n] = controlId(n);
if (ids.Jogwheel !== null) observeId(ids.Jogwheel, "value", (a) => {
	if (a[0] !== "value" || !grabbed.has("Jogwheel")) return;
	const d = Number(a[1]) < 64 ? 1 : -1;
	sel = (sel + d + CELLS.length) % CELLS.length; dirty = true;
});
if (ids.Jogwheel_Press !== null) observeId(ids.Jogwheel_Press, "value", (a) => {
	if (a[0] !== "value" || !grabbed.has("Jogwheel_Press") || Number(a[1]) === 0) return;
	const [i, j] = CELLS[sel]; cycleCell(ROWS[i].cells[j]);
});
observeId(Number(surface.id), "view_device", (a) => {
	if (a[0] !== "view_device") return;
	const now = Number(a[a.length - 1]) === myId;
	if (now !== shown) { shown = now; stateChanged(); }
});
viewPoll.repeat();

// and in notifydeleted():
for (const n of [...grabbed]) grab(n, false);
for (const o of obs) o.property = "";
```

`restyle` is the device's own `request_view_state_change` Task ([hide-lives-dials.md](hide-lives-dials.md)); drop it if the device does not hide dials.

## Pitfalls

- **A forgotten grab swallows Live's jog wheel.** Release when the Push shows another device, when focus or the page ends, and in `notifydeleted`. Until then Live cannot navigate with the wheel.
- **Grabbed controls also stop working in the Push's own browser and settings screens** (observed 2026-11-22): never hold the wheel or the encoders for the whole session.
- **Never grab the wheel while the device is not focused.** Unfocused, Live uses it for device navigation (design rule, 2026-11-15); design the unfocused view for encoders only.
- **A jog press toggles focus** in Live 13 (three presses: focused, unfocused, focused). Once you hold `Jogwheel_Press`, that toggle is yours to replace; the user can still leave by pressing the device's upper display button.
- **Nudges are separate controls**: `Jogwheel_Left_nudge` and `Jogwheel_Right_nudge` (CC 93 and 95). Ungrabbed, a left nudge unfocuses the device; grab both before giving them a job (both grabs return 1 in Live 13.0b25).
- **Free combinations**: Shift + jog turn does nothing in Live 13 Device mode and Shift + jog press acts as a plain jog press, so Shift can be read (observed, not grabbed) to give the wheel a second meaning.
- **`view_state` is empty outside Device mode**: the `try` above is not optional.
- **If the `view_device` observer goes silent** (seen in one device on Live 13.0b28, see [double-tap.md](double-tap.md)), poll `surface.get("view_device")` every 100 ms instead.
- **Ableton's Looplet** waits 200 ms and then `deferlow` before grabbing (Live sends no "grab complete" notification) and re-grabs when the device is selected again. Read from the device, not run by us.

## Not measured

- A real Push 3 and Push 3 standalone.
- The lock gesture used by earlier devices (hold the d-pad centre for 600 ms to lock the wheel to the device): it worked on Live 13.0b25 (lock after 615 to 630 ms, both grabs returned 1), but it was written for the unfocused view, which the rule above now forbids. It is not part of this recipe.
