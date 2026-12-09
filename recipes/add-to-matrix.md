# "Add to Matrix": jump the Push to the device's Matrix bank

Ableton's Wavetable and Meld have a button on Push: touch a knob that can be modulated, the top-right button lights "Add to Matrix", press it and the Push jumps to the Matrix bank for that knob. A Max for Live device can do nearly the same: show "Add to Matrix" while a target is touched, set its own Mod Target, and make the Push switch to its Matrix bank. It cannot offer stock's "Back": a device can make the Push jump forward to its last bank, never back to the one it came from.

Think of the banks as chapters in a book the Push is reading. A device cannot tell the reader which page to open. But the reader always follows a chapter newly glued in at the end of the book. So the device keeps the Matrix chapter last, tears it out and glues it back in 300 ms later, and the reader turns to it. There is no way to send the reader back to the earlier chapter.

| | |
|---|---|
| Measured on | Live 13.0b28, virtual Push, 2026-11-27 |
| Confidence | the jump: tested (a probe device, and again in [`devices/banks/`](../devices/banks/)). The whole flow (touch, lit button, jump): observed, on one synthesizer device on the virtual Push |
| Example device | [`devices/banks/`](../devices/banks/): the Open EQ button jumps to the EQ bank, kept last. The full flow ran in a synthesizer device that is not in this repo; its script is quoted below |
| Study and findings | [`studies/2026-11-27-push-add-to-matrix.md`](../studies/2026-11-27-push-add-to-matrix.md) (stock Wavetable step by step, the two options, the decision); [`guides/banks-and-parameters.md`](../guides/banks-and-parameters.md): "A device can jump the Push to its last bank, but never back" |

## Steps

1. Save the device's banks inside it, the Matrix bank **last** ([saved-push-banks.md](saved-push-banks.md)). Keep eight banks or fewer, or the Matrix tab sits behind the Push's arrow.
2. Every 80 ms while the Push shows the device, read `view_state`: `EncodersTouched` (which encoder) and `BankIndex` (which bank). Exactly one touched encoder whose slot holds a matrix target arms the button.
3. Armed: rewrite that bank's button row with "Add to Matrix" in slot 7 (upper display button 8; shown only while the device is focused). Disarmed: write the row back without it.
4. Pressed: take the target at the press (the finger may lift before the Task runs), set Mod Target, `delete` the Matrix bank, and `new` it again 300 ms later. Set the button back to 0.
5. 400 ms after the Push arrives on a bank, write that bank's button row twice (the opposite row, then the right one 100 ms later).
6. No Back button. The player leaves the Matrix bank with the jog wheel or a bank button, as on any tab.

## Code: the jump alone

From [`devices/banks/banks.js`](../devices/banks/banks.js) (ran on Live 13.0b28, virtual Push, 2026-11-27). `BANKS[LAST]` is the bank to jump to; `openEq` is the LiveAPI object observing the button parameter.

```javascript
let jumping = false;
const readd = new Task(() => {
	const [name, encoders, buttons] = BANKS[LAST];
	bank("new", LAST, name, encoders, buttons);   // added at the end: the Push switches to it
	tidy.schedule(300);
});
const tidy = new Task(() => { jumping = false; outlet(0, "getcount"); }); // then check that no extra bank appeared
const jump = new Task(() => {
	// The Push toggles a live.text (1 on one press, 0 on the next): set it back to 0 ourselves, from a Task,
	// because a LiveAPI "set" inside an observer callback is refused.
	if (openEq && Number(openEq.id) !== 0) openEq.set("value", 0);
	if (jumping) return;                  // one jump at a time
	jumping = true;
	outlet(0, "delete", LAST);
	readd.schedule(300);
});
// the button's observer: if (x[0] === "value" && Number(x[1]) === 1) jump.schedule(0);
```

## Code: touch, arm, press (the full flow)

Condensed (the Matrix bank's own button refresh and the trace log left out) from a device script, as it ran on Live 13.0b28 on the virtual Push, 2026-11-27: touching Struct showed "Add to Matrix", and pressing it landed on the Matrix bank for Struct; Live's log was clean at load, on adding a track and over the Push run. `base` is the device's own banks (the Matrix bank is `base.length`, the last); `P.params[target]` is each target's parameter long name; `P.addButton` is the button's scripting name and long name.

```javascript
const thePatcher = this.patcher;          // captured once at the top of the script, as the original does
const TOUCH_MS = 80, READD_MS = 300, REFRESH_MS = 400;
let armedBank = -1, armedTarget = null, pressedTarget = null, shownBank = -1, ignoreAdd = false;

function buttons(row, add) {   // eight button slots; "Add to Matrix" on the last while a target is touched
	const r = Array.from({ length: 8 }, (_, k) => row?.[k] ?? "-");
	if (add) { r[7] = add; }
	return ["@buttons", ...r];
}
function writeBase(verb, i, withAdd) {
	const l = base[i];
	outlet(0, verb, i, l.name, ...l.slots, ...Array(8 - l.slots.length).fill("-"), ...buttons(l.buttons, withAdd ? P.addButton[1] : null));
}
function arm(bank, t) {
	if (bank === armedBank && t === armedTarget) { return; }
	disarm();
	armedBank = bank; armedTarget = t;
	writeBase("edit", bank, true);
}
function disarm() {
	if (armedBank >= 0) { writeBase("edit", armedBank, false); }
	armedBank = -1; armedTarget = null;
}

const touchPoll = new Task(() => {
	if (!shown || !surface) { return; }
	if (Number(surface.id) === 0) { return; }   // invalid while the device is open in Live's Max editor
	let vs = null;
	try { vs = JSON.parse(String(surface.get("view_state"))); } catch (e) { return; }   // empty outside Device mode
	const touched = (vs.EncodersTouched ?? []).map((x, k) => (x ? k : -1)).filter((k) => k >= 0);
	const bank = Number(vs.BankIndex ?? -1);
	// The Push applies a button change only to the bank on screen, and ignores one sent while it is still switching
	// banks: 400 ms after the Push arrives on a bank, rewrite that bank's buttons.
	if (bank !== shownBank) { shownBank = bank; refresh.schedule(REFRESH_MS); }
	if (touched.length !== 1 || bank < 0 || bank >= base.length) {
		if (touched.length === 0 && armedBank >= 0) { disarm(); }
		return;
	}
	const param = base[bank].slots[touched[0]];
	const t = targets.find((x) => P.params[x] === param);
	if (t) { arm(bank, t); } else { disarm(); }
});
touchPoll.interval = TOUCH_MS;

// live.banks forwards only a real change: write the opposite button row first, then the right one 100 ms later.
let refreshBank = -1;
const refresh = new Task(() => {
	refreshBank = shownBank;
	if (shownBank >= 0 && shownBank < base.length) { writeBase("edit", shownBank, shownBank !== armedBank); refresh2.schedule(100); }
});
const refresh2 = new Task(() => {
	if (refreshBank === shownBank && shownBank >= 0 && shownBank < base.length) { writeBase("edit", shownBank, shownBank === armedBank); }
});

// The press. The button is a live.text; act on a change to 1 only, then set it back to 0 (the listener also
// hears that reset, and acting on every change sent the Matrix bank's delete 4 to 19 times).
const readd = new Task(() => writeMatrix("new"));
const addTask = new Task(() => {
	const t = pressedTarget;          // taken at the press: the finger may leave the encoder before this runs
	if (!t) { return; }
	setTarget(t);                     // sets the Mod Target menu and rewrites the Matrix bank for t
	outlet(0, "delete", base.length); // the Matrix bank is not on screen while Add is pressed
	readd.schedule(READD_MS);         // the Push switches to a bank added last
	const b = thePatcher.getnamed(P.addButton[0]);
	if (b) { ignoreAdd = true; b.setvalueof(0); ignoreAdd = false; }
});
// listener on the button object:
//   new MaxobjListener(b, (d) => {
//     if (ignoreAdd || !armedTarget || Number([].concat(d.value)[0]) !== 1) { return; }
//     pressedTarget = armedTarget;
//     addTask.schedule(0);
//   });
```

`writeMatrix(verb)` sends the Matrix bank: Mod Target, then up to six amount parameters for that target, then a Source list, as Meld lays it out. `setTarget(t)` ignores an unchanged target, so the menu's own listener cannot rewrite the banks between the delete and the re-add.

## Pitfalls

- **Same tick does nothing.** `delete` and `new` sent together leave the Push where it was; 300 ms apart, it switches.
- **Only the last bank works.** Re-adding an earlier bank the same way does not move the Push.
- **Never remove the bank on screen.** The Push freezes on a tab that no longer exists, and rebuilding every bank does not unfreeze it. This is why there is no Back.
- **No `BankIndex` writes.** `request_view_state_change` with `{"BankIndex": 0}` changed nothing. `Device.store_chosen_bank` crashes Live (12.4.15, 13.0b26, 13.0b28).
- **Clean up Live's extra empty bank once**, right after the first write. Running the clean-up on every `count` answer deleted the re-added Matrix bank 19 times in a row.
- **The bank count changes for 300 ms.** Anything else reading the bank list in that moment sees one bank fewer.
- **The button looks like a toggle.** A `live.text` in a bank's button row is drawn with a square before the label, unlike stock's plain label. No way around it was found.
- **More than eight banks**: the Matrix tab lands behind the Push's arrow and is not highlighted, though the knobs are right.

## Not measured

- A real Push 3 and Push 3 standalone.
- An "in place" Matrix page (the bank on screen rewritten as the Matrix, with a Back that restores it): tested in MatrixProbe and works, but not built into a device. Use it when a Back is a must; the tab then keeps its own name instead of highlighting "Matrix".
