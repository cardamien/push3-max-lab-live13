# A test entry, so a script can play your device's Push controls

An automated test cannot turn the knobs of a real Push 3: the Push's own software reads them, and nothing outside it can pretend to be a knob. So the device opens a side door. Every control the device listens to goes through one handler, and the device also accepts a message that calls the same handler: "encoder 4 turned up one tick", "jog wheel pressed". A test can then play the device on a real Push and read the screen after each step.

Think of a piano with a player-piano roll: the keys still work for a pianist, and the roll presses the same hammers. The test entry is the roll. It reaches the same code the real controls reach; only the very first step (the hardware reaching the device) is skipped, so check that part once by hand.

| | |
|---|---|
| Measured on | Push 3 standalone, Push software 13.0b26 (Live 13.0.0 on the Push), 2026-12-01; device check on Live 13.0b28 |
| Confidence | tested (five encoders driven through the entry on a real Push 3 standalone; each screenshot changed as the device should) |
| Example device | none in this repo; the code is from a synthesizer device and a starter script |
| Findings | [`guides/standalone.md`](../guides/standalone.md), [`studies/2026-12-01-push-bridge-and-remote-testing.md`](../studies/2026-12-01-push-bridge-and-remote-testing.md) |

## Steps

1. Register every control's handler through one function that stores it by control name and observes the control's `value`.
2. Add `function pushtest(dev, name, v)`: if `dev` is 0 or this device's id, call the stored handler with `v`.
3. At load, make a `[receive pushtest]` by scripting and connect it to the script's own box, so the patch needs no change.
4. From the test side (another device in the same Live), send `messnamed("pushtest", "pushtest", 0, "Track_Control_3", 1)` once per tick. Encoders are relative: 1..63 up, 65..127 down. Buttons: 127, then 0.

## Code

As it ran in a synthesizer device on Push 3 standalone (13.0b26, 2026-12-01). `ids`, `observeId` and `logf` are the common helpers in [README.md](README.md) and the device's own script.

```js
const testIn = {};
const val = (fn) => (a) => { if (a[0] === "value") fn(Number(a[1])); };
const onCtl = (n, fn) => { testIn[n] = fn; if (ids[n] !== null) observeId(ids[n], "value", val(fn)); };

// in setup(), instead of observing each control directly:
ENC.forEach((n, k) => onCtl(n, (v) => onEnc(k, v)));
onCtl("Jogwheel", onJog);
onCtl("Jogwheel_Press", onJogPress);

function pushtest(dev, name, v) {
	if (Number(dev) !== 0 && Number(dev) !== myId) return;
	const fn = testIn[String(name)];
	if (fn) fn(Number(v)); else logf(`pushtest unknown ${name}`);
}
function installTestEntry() { // call once from bang()
	try {
		if (patcher.getnamed("pushtest_rx")) return;
		const rx = patcher.newdefault(20, 20, "receive", "pushtest");
		rx.varname = "pushtest_rx";
		patcher.connect(rx, 0, box, 0);
	} catch (e) { logf(`test entry error ${e}`); }
}
```

## Pitfalls

- **Send one message per tick.** A device that waits for several ticks before acting (that device's voice list moves one voice per 4 ticks) ignores a single large value differently from a real turn; 3 ticks changed nothing, 8 moved two voices.
- **Focus is not reachable.** Only the Push's own software sets `view_state` `ButtonsVisible`; anything that needs the user to press the display button above the device still needs a person or the virtual Push.
- **`ControlProxy.receive_value` is not a shortcut.** Called from a device it is refused ("Invalid arguments"), on Push software 13.0b26.
- Never wire a control's observer outside the registering function, or the test cannot reach it.
