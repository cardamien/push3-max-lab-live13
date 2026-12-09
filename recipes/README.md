# Recipes: one Push 3 job per file

A recipe is a single job a Max for Live device does on Push 3, written so you can copy it into your own device: what it does in plain words, the versions it was measured on, the code as it ran, the traps already paid for, and the example device that shows it working.

Think of the guides as the encyclopaedia and the recipes as the cookbook: the guides explain why the Push behaves as it does, with every finding and its evidence; a recipe tells you which steps to take, in which order, for one dish.

## The recipes

| Job | Recipe | Measured on | Confidence |
|---|---|---|---|
| Save the device's Push banks inside the device, so the Push shows them on load | [saved-push-banks.md](saved-push-banks.md) | Live 13.0b28, Max 9.2.1, virtual Push | tested (9 of 9 loads) |
| Hide Live's name, value and dial on chosen encoders, and draw your own | [hide-lives-dials.md](hide-lives-dials.md) | Live 13.0b25 to 13.0b28, Max 9.2.1, virtual Push | tested |
| Turn one encoder to step through a menu or a page, and have the bank follow | [dial-through-menus-and-pages.md](dial-through-menus-and-pages.md) | Live 13.0b28 (menu), Live 12.4.15 (page), virtual Push | tested |
| A second parameter behind a double tap on an encoder | [double-tap.md](double-tap.md) | Live 13.0b28, Max 9.2.1, virtual Push | observed |
| "Add to Matrix": jump the Push to the device's Matrix bank from a touched control | [add-to-matrix.md](add-to-matrix.md) | Live 13.0b28, virtual Push | tested (the jump), observed (the whole flow) |
| Take the jog wheel while the device is focused, and give it back | [jog-wheel.md](jog-wheel.md) | Live 13.0b25, virtual Push | tested |
| Take the encoders from Live (grab) and give them back (release) | [encoder-grab-and-release.md](encoder-grab-and-release.md) | Live 13.0b25, virtual Push | tested |
| Let an automated test play the device's Push controls (test entry) | [test-entry.md](test-entry.md) | Push 3 standalone, Push software 13.0b26 | tested |

None of these has been checked on a real Push 3 or on Push 3 standalone unless the recipe says so. Results from the virtual Push ([virtual Push](https://github.com/cardamien/virtual-push)) are provisional until a real Push confirms them (`CONTRIBUTING.md`, "Versions").

Confidence words are the repository's: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists.

## What every recipe needs

- **Live 13 public beta, Max 9.2.x and the Push 3 beta firmware**, or the virtual Push with Live 13. `request_view_state_change`, `view_state` (`BankIndex`, `EncodersTouched`, `ButtonsVisible`, `TrackColor`) exist only in Live 13. A recipe that also works in Live 12 says so.
- **One v8 script per device** that owns everything Push-related, in a patch like this:

```
[live.thisdevice] -> [v8 your-script.js] -> outlet 0 [live.push]   (pictures, when the device draws)
                                         -> outlet 1 [live.banks]  (bank messages; its "count <n>" replies come back into the v8)
```

- **The same start-up, Push lookup and clean-up code.** Every example device in `devices/` uses it. This block is copied from `devices/double-tap/double-tap.js` (ran on Live 13.0b28, virtual Push, 2026-11-27); the recipes refer to it as "the common block" and do not repeat it.

```javascript
// Find the Push 3 control surface. Live 13 lists it at position 0 with id -1: test the id against 0, never the position.
function findPush() {
	const probe = new LiveAPI(null, "live_app");
	for (let i = 0; i < 16; i++) {
		probe.path = `live_app control_surfaces ${i}`;
		if (Number(probe.id) !== 0 && /push ?3/i.test(String(probe.type))) {
			const cs = new LiveAPI(null, "live_app");
			cs.id = Number(probe.id);
			return cs;
		}
	}
	return null;
}
// The id of a named Push control (names: guides/controls-and-live-api.md; encoders are Track_Control_0..7).
function controlId(name) {
	const r = [].concat(surface.call("get_control_by_name", name));
	const id = Number(r[r.length - 1]);
	return Number.isFinite(id) && id !== 0 ? id : null;
}
// Observe a property of a Live object given by id. Make each LiveAPI once and keep it.
const observers = [];
function observe(id, prop, cb) {
	const o = new LiveAPI((a) => cb([].concat(a)), "live_set");
	o.id = id;
	o.property = prop;
	observers.push(o);
}
// Start: live.thisdevice bangs once Live has loaded the device; the Push can appear later, so retry every 2 s.
let started = false, tries = 0;
const retry = new Task(() => {
	tries += 1;
	let ok = false;
	try { ok = setup(); } catch (e) { /* Live not ready yet */ }
	if (!ok && tries < 30) retry.schedule(2000);
});
function bang() {
	if (started) return;
	started = true;
	retry.schedule(0);
}
// After an autowatch reload live.thisdevice does not bang again: start on our own too.
const boot = new Task(() => { if (!started) bang(); });
boot.schedule(1500);
```

`setup()` is where each recipe does its own work (finds its controls, starts its observers) and returns `true` once the Push was found. `notifydeleted()` must cancel every Task, clear every observer (`o.property = ""`), release every grab and, for a device that draws, send one all-zero picture.

## Rules every recipe follows

These are measured, and every example device obeys them. The finding behind each is in the guide named.

- **Make each `LiveAPI` object once and reuse it** (move it with `.path` or `.id`). A discarded one stays registered with Live and later logs "SendMessage returned with error 2: Bad parameter value" (Live 13.0b28, about 10 lines per load). `devices/banks/banks.js`, `watch()`.
- **Never `set` through LiveAPI inside an observer callback**: Live refuses it. Schedule a `Task` and set from there. `guides/banks-and-parameters.md`.
- **Never call `Device.store_chosen_bank`**: it crashes Live (12.4.15, 13.0b26, 13.0b28). `CONTRIBUTING.md`.
- **Send `live.banks` messages 1 s after load, not at load**: `new` sent within 1 ms of `live.thisdevice` is dropped (count stays 0). `devices/banks/banks.js`, `bang()`.
- **A device is not working while it writes any error to the Max console or to Live's log** (`~/Library/Preferences/Ableton/Live <version>/Log.txt`). Read the log after loading, after the Push switches to and from the device, and after deleting it. `guides/testing.md`.

## Where the rest lives

- Why each rule holds, with its evidence: [`guides/`](../guides/), above all [`guides/controls-and-live-api.md`](../guides/controls-and-live-api.md) and [`guides/banks-and-parameters.md`](../guides/banks-and-parameters.md).
- Drawing on the screen (picture format, rates, where Live draws over you): [`guides/screen-drawing.md`](../guides/screen-drawing.md).
- Testing without a Push: [`guides/testing.md`](../guides/testing.md) and the [virtual Push](https://github.com/cardamien/virtual-push).
- The example devices: [`devices/`](../devices/).
