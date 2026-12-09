# A second parameter behind a double tap on an encoder

Tap an encoder twice and it now moves another parameter, with Live's own name, value and dial for it. Tap twice again and it goes back. Two small dots under the dial count the taps, and a grey label says where the next double tap goes.

Think of each encoder as a key ring with room for two keys. The Push only shows the key in front. A quick double knock turns the ring and the other key comes to the front; Live labels it properly, because as far as Live knows, that parameter simply sits in that slot of the bank.

| | |
|---|---|
| Measured on | Live 13.0b28, Max 9.2.1, virtual Push, 2026-11-27 |
| Confidence | observed (working on the virtual Push, recorded as a GIF; no repeat count recorded) |
| Needs | the switch itself needs only touch and `live.banks`, so it should work in Live 12 too; not checked there |
| Example device | [`devices/double-tap/`](../devices/double-tap/) (encoder 1 swaps Cutoff and Resonance, encoder 2 Drive and Bias) |
| Findings | [`guides/controls-and-live-api.md`](../guides/controls-and-live-api.md): "Push 3 double-tap indicator", "Keep the Push double-tap label grey", "Distinguishing a double tap from a triple"; [`guides/banks-and-parameters.md`](../guides/banks-and-parameters.md): "Rewrite the bank's parameter assignment on a double tap" |

## Steps

1. Save the bank inside the device with every slot on its first parameter ([saved-push-banks.md](saved-push-banks.md)).
2. Observe the touch sensors `Track_Control_Touch_0..7` (127 on touch, 0 on release). Observing grabs nothing: Live keeps the encoders.
3. Count taps: a touch less than 350 ms after the first release is the second tap.
4. Fill both dots at once, wait 150 ms (5 Push frames), then switch: send the new picture, then `live.banks edit` with the other parameter in that slot, same bank name.
5. Ignore touches while Delete is held, so "Delete + touch" keeps Live's meaning (reset to default).
6. Draw only while the Push shows this device.

## Code

From [`devices/double-tap/double-tap.js`](../devices/double-tap/double-tap.js) (ran on Live 13.0b28, virtual Push, 2026-11-27). The full file adds the drawing of the dots and the label (`drawSwap()`), the picture clock and the common block.

```javascript
const BANK = "Main";                      // bank 0, saved inside the .amxd with the same three names
const SLOTS = ["Cutoff", "Drive", "Mix"]; // encoders 1-3
const SWAPS = [
	{ slot: 0, a: "Cutoff", b: "Resonance", shortA: "Cutoff", shortB: "Res" },
	{ slot: 1, a: "Drive", b: "Bias", shortA: "Drive", shortB: "Bias" },
];
const WIN = 350;                          // a second touch counts this long after the first release, ms
const HOLD = 150;                         // both dots stay filled this long before the slot switches, ms

const swaps = SWAPS.map((s) => ({ ...s, on: false }));            // on: the slot shows b
const enc = [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ down: false, upAt: -1e9, armed: false, taps: 0, switchAt: -1 }));
const swapAt = (k) => swaps.find((s) => s.slot === k);
let shown = false, dirty = true, bankDue = false, deleteHeld = false;

// A touch (v > 0) or a release (v = 0) on encoder k.
function touch(k, v, now) {
	const e = enc[k];
	if (!swapAt(k)) return;
	// Delete + touch is Live's "reset to default": it keeps that meaning and never counts as a tap
	if (deleteHeld) { if (v > 0) { e.armed = false; e.taps = 0; e.down = true; } else e.down = false; dirty = true; return; }
	if (v > 0) {
		if (e.down) return;
		e.down = true;
		if (e.armed && now - e.upAt < WIN) { e.armed = false; e.taps = 2; e.switchAt = now + HOLD; } // the second tap
		else { e.armed = true; e.taps = 1; }
	} else if (e.down) { e.down = false; e.upAt = now; }
	dirty = true;
}

// Rewrite the bank with each slot's current parameter. Same bank index and name: only the slot's parameter changes.
function writeBank() {
	const list = SLOTS.map((p, k) => { const s = swapAt(k); return s && s.on ? s.b : p; });
	outlet(1, "edit", 0, BANK, ...list);
}

// On every clock tick: switch the slots whose time has come, forget a first tap left alone too long.
function update(now) {
	let busy = false;
	enc.forEach((e, k) => {
		if (e.switchAt >= 0) {
			if (now >= e.switchAt) {
				const s = swapAt(k);
				s.on = !s.on;
				bankDue = true;               // the bank is rewritten right after this picture is sent
				e.switchAt = -1; e.taps = 0; dirty = true;
			} else busy = true;
		}
		if (e.armed && !e.down) {
			if (now - e.upAt >= WIN) { e.armed = false; e.taps = 0; dirty = true; } else busy = true;
		}
	});
	return busy;
}

let lastSend = 0;
const tick = new Task(() => {
	const now = Date.now(), busy = update(now);
	if (busy || dirty) compose(now);      // draws the dots and the "› target" label
	if (busy || dirty || now - lastSend > 200) { outlet(0, "jit_matrix", NAME); lastSend = now; dirty = false; }
	// After the picture: Live redraws the slot faster than a picture arrives, so the new label goes out first
	if (bankDue) { bankDue = false; writeBank(); }
});
tick.interval = 33;

function setup() {
	myId = Number(new LiveAPI(null, "this_device").id);
	if (!(myId > 0)) return false;
	surface = findPush();
	if (!surface) return false;
	for (let k = 0; k < 8; k++) {
		const id = controlId(`Track_Control_Touch_${k}`);
		if (id !== null) observe(id, "value", (a) => { if (a[0] === "value" && shown) touch(k, Number(a[1]), Date.now()); });
	}
	const del = controlId("Delete_Button");   // watched, not grabbed: Delete keeps all its jobs
	if (del !== null) observe(del, "value", (a) => { if (a[0] === "value") deleteHeld = Number(a[1]) > 0; });
	viewPoll.repeat();
	return true;
}
// Which device the Push shows, read every 100 ms (an observer on view_device went silent in Live 13.0b28).
const viewPoll = new Task(() => {
	if (!surface || Number(surface.id) === 0) return;   // the surface goes invalid while the device is being deleted
	const v = [].concat(surface.get("view_device"));
	const now = Number(v[v.length - 1]) === myId;
	if (now !== shown) { shown = now; dirty = true; }
});
viewPoll.interval = 100;
```

The indicator, as DoubleTap draws it (the double-tap findings in the guide give the reasons): two dots of radius 2.5 px, 7 px apart; empty = a 1.2 px grey ring at 75 %, filled = white; then a chevron, a thin space and the target name in grey, 4 px after the dots, in the strip under Live's dial (dot centre y 128.5, label baseline y 132.5, starting at x = 14 + 121 k). Paint an opaque black patch behind them first.

## Pitfalls

- **Observe the touch sensors, do not poll `EncodersTouched`** for taps: the sensors send one event per touch and per release, while a 50 ms poll of `view_state` `EncodersTouched` can miss a quick tap. Polling is fine for a highlight.
- **Touch arrives about 100 ms late.** Taps still count, but the dots trail the finger by that much. Design only slow gestures on touch.
- **Picture first, bank second.** The other order showed one frame of the new name with both dots still filled.
- **Rewrite the bank, not only the drawing.** A drawing-only swap leaves the encoder moving the old parameter, and automation and Delete + touch follow the bank, not the picture.
- **A triple tap costs about 250 ms**: to tell a double from a triple, the device must wait after the second tap. DoubleTap does not try.
- **Round dots on a transparent ground turn square**: the Push shows any pixel with alpha above 0 at full colour. Paint opaque black behind them.
- **The slot choice is not saved**: after reloading the device or the set, every slot starts on its first parameter.
- **Live's log**: every Max for Live device on the virtual Push, including an empty template device, wrote `RemoteScriptError` ... `"SendMessage" returned with error 9999` on load and on each switch (Live 13.0b28). These come from Live's Max layer, not from the script; count them against an empty device before blaming yours.

## Not measured

- A real Push 3, Push 3 standalone, Live 12.
