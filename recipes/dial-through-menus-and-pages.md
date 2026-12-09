# Turn one encoder to step through a menu or a page

A menu parameter (`live.menu`, or a `live.tab`) placed in a Push bank becomes an encoder you turn to step through its items; the Push draws it as a list. This recipe goes one step further: the device listens to that menu and rewrites the bank in place, so the other seven encoders change with it. One encoder becomes the page dial: turn it, and the encoders next to it now move another set of parameters, with Live's own names, values and dials.

Think of the bank as a single picture frame on the wall. Rather than hanging more frames and hoping the visitor looks at the right one, the device swaps the picture inside the frame whenever the visitor turns the dial beside it. The Push never moves to another bank, so the device always knows what is on screen.

| | |
|---|---|
| Measured on | the menu: Live 13.0b28, Max 9.2.1, virtual Push, 2026-11-27 (Banks, Dyn Mode). The page: Live 12.4.15, Max 9.2, virtual Push, 2026-10-31 (a page-swap probe, removed from the repo) |
| Confidence | tested: the page probe swapped 4 of 4 times from the device and 5 of 5 from its Push button, and encoder 3 then moved the chosen page's parameter 9 of 9 times |
| Example device | [`devices/banks/`](../devices/banks/): the Dyn Mode menu on encoder 1 of the Dynamics bank swaps Ratio for Floor in slot 3 |
| Findings | [`guides/banks-and-parameters.md`](../guides/banks-and-parameters.md): "Push 3 live.banks: the bank page is unreadable, so infer it or let the device own the page" |

## Steps

1. Add the menu parameter (a `live.menu`) to the device and put it in the bank, usually on encoder 1 or encoder 8.
2. Observe its value through the Live API (not a patch cord), so a turn on the Push, a mouse click and automation all count.
3. On a change, schedule a `Task` (never act inside the observer callback) that sends `live.banks edit <index> <same name> <8 slots> @buttons <8 buttons>`.
4. Keep the bank's name the same in every version; keep the menu itself in the same slot in every version, so the dial you are turning never moves away from your finger.
5. Send the edit only when the list really changes.
6. Read the menu once at start-up and apply it: a set saved on page 2 must open on page 2.

## Code

From [`devices/banks/banks.js`](../devices/banks/banks.js) (ran on Live 13.0b28, virtual Push, 2026-11-27). The Dynamics bank has two versions; the menu "Dyn Mode" picks one.

```javascript
const DYN_COMP = ["DynMode", "Thresh", "Ratio", "Attack", "Release", "-", "-", "-"];
const DYN_GATE = ["DynMode", "Thresh", "Floor", "Attack", "Release", "-", "-", "-"]; // slot 3: Floor for Ratio
const NO_BUTTONS = ["-", "-", "-", "-", "-", "-", "-", "-"];
const DYN = 1;                            // the bank's index

function bank(verb, i, name, encoders, buttons) {
	outlet(0, verb, i, name, ...encoders, "@buttons", ...buttons);
}

// The runtime edit: the Dynamics bank follows the DynMode menu, under the same name.
// Renaming the shown bank would send the Push to another bank, so the name never changes.
let mode = 0;                             // 0 Comp, 1 Gate
let shownMode = 0;                        // what the Dynamics bank lists now (the saved bank lists Ratio: Comp)
const remap = new Task(() => {
	if (mode === shownMode) return;
	bank("edit", DYN, "Dynamics", mode ? DYN_GATE : DYN_COMP, NO_BUTTONS);
	shownMode = mode;
});

// Watch the menu through the Live API, once. One probe moved along by .path: a LiveAPI made and thrown away
// stays registered with Live and logs errors later.
let device = null, watching = false, modeApi = null;
function watch() {
	if (watching) return;
	device ??= new LiveAPI(null, "this_device");
	if (!(Number(device.id) > 0)) return; // not ready yet
	watching = true;
	const n = device.getcount("parameters");
	const p = new LiveAPI(null, "this_device");
	for (let i = 0; i < n; i++) {
		p.path = `this_device parameters ${i}`;
		// LiveAPI gives the short name, as the Push shows it, split at its spaces: ["Dyn", "Mode"]
		const name = [].concat(p.get("name")).join(" ");
		if (name === "Dyn Mode") {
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

// 1 s after load: live.banks drops messages sent in the first instant after live.thisdevice.
let started = false;
const start = new Task(() => { try { watch(); } catch (e) { /* Live not ready: the next bang retries */ } });
function bang() { if (started) return; started = true; start.schedule(1000); }
```

With more than two pages, the same pattern holds: one list per page, `mode` is the menu's index, and `remap` sends `edit DYN <name> PAGES[mode] ...`. Only two versions per bank were measured.

### A page button instead of a dial

The page probe of 2026-10-31 (Live 12.4.15) paged with a button in the bank's button row instead of an encoder. The parts that differ, from its script (`push-page-swap.js`):

```javascript
// Button slot 0 is never shown (the device name sits there): the page button goes in slot 1.
// "edit" here uses the paired form: slot index, then name.
function bankMessage(verb) {
	const slots = PAGES[page];
	if (verb === 'new') return ['new', 0, BANK_NAME, ...slots, '@buttons', '-', bankButton()];
	return ['edit', 0, BANK_NAME, ...slots.flatMap((s, k) => [k, s]), '@buttons', 0, '-', 1, bankButton()];
}
```

The Push toggles a `live.text` bound to a Push button (1 on one press, 0 on the next). Act on each change to 1, then set the button back to 0 yourself from a `Task`; otherwise the button stays at 1 and presses are lost (every third press did nothing before this fix; 5 of 5 after). The same reset is in `devices/banks/banks.js` (`jump`).

## Pitfalls

- **Never rename the bank.** Renaming it on each swap sent the Push to Live's empty extra bank ("Bank 2, No parameters mapped") on every press. Keeping the name worked 5 of 5.
- **Never add or remove banks to page.** Adding a bank makes the Push jump to it; removing the bank on screen freezes the Push. The one deliberate exception is [add-to-matrix.md](add-to-matrix.md).
- **Swap like for like.** In one example (a synthesizer device, Live 13.0b28) a continuous Rate swapped for a Sync list in the same slot was not redrawn by the Push; swaps between two continuous parameters or two lists were.
- **A menu fills its whole cell** on the Push screen, down to about y 125. Do not draw a picture under a menu's column.
- **Menu names can pick up Ableton's icons**: a list named exactly `Filter Type`, `LFO Waveform`, `Waveform`, `Sync`, `LFO Sync` and a few others is drawn with icons instead of text, and its items must match the icon set ([`guides/design-rules.md`](../guides/design-rules.md)). Name your page menu something else.
- **LiveAPI returns a name with a space as a list** (`["Dyn", "Mode"]`): join before comparing.

## Not measured

- More than two versions of one bank; a page dial on encoder 8 (Polymath and Hub do this, read from those devices, not run).
- A real Push 3 and Push 3 standalone; the page probe on Live 13 (the menu version ran on Live 13.0b28).
