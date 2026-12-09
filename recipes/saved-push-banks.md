# Save the device's Push banks inside the device

On Push, a device's parameters come in banks: pages of eight encoders, each with a name. Save those banks inside the `.amxd` file, so the Push reads them the moment it picks the device up. Do this for every device, even one that rewrites its banks while it runs: the saved banks are what makes automation from Push work, and the run-time edits only change what sits in a slot.

Think of the banks as the chapter list printed in a book. A device that only writes its banks once it is running hands the reader loose pages: if the Push has already opened the book, it keeps Live's own list (every parameter in alphabetical order) and ignores the pages that arrive later.

| | |
|---|---|
| Measured on | Live 13.0b28, Max 9.2.1, virtual Push, 2026-11-27 |
| Confidence | tested: Banks showed its own banks on 9 of 9 fresh loads (Live 13.0b28); devices with banks written only at run time fell back to Live's defaults in about 4 of 9 loads (Live 13.0b25, [Looplet study](../studies/2026-11-17-looplet.md)) |
| Example device | [`devices/banks/`](../devices/banks/) (three saved banks); also [`devices/double-tap/`](../devices/double-tap/) and [`devices/custom-knobs/`](../devices/custom-knobs/) (one each) |
| Findings | [`guides/banks-and-parameters.md`](../guides/banks-and-parameters.md): "Check a device's saved Push banks by reading parameterbanks from the .amxd" and the Looplet comparison at the top |

## Steps

1. Decide the banks: a name and eight encoder slots each, by each parameter's **long name** (`live.banks` takes long names, one word, no spaces; the Push shows the short names). `-` leaves a slot empty. Optionally eight button slots per bank; button slot 0 is never shown (the device name sits there), so the first usable button is slot 1.
2. Put a `writebanks` build helper in the device's script (code below) and wire `[v8] -> [live.banks]`, with `live.banks` answering back into the v8.
3. Load the device in Live 13, open it in **Live's own Max editor** (right-click the device title, Edit), send `writebanks` to the v8 box, then save the device there (Cmd+S). Saving from standalone Max does not work: `live.banks` needs Live, and standalone Max logs "could not get parameter hub for this device".
4. Read the banks back from the saved file (script below) and check that every bank lists real parameters. A bank whose eight slots are all `-` counts as no bank on the Push.
5. Load the device on fresh empty tracks, several times (at least 9; `CONTRIBUTING.md`), and check that the Push shows your bank names and parameters each time.

## Code

The build helper, from [`devices/banks/banks.js`](../devices/banks/banks.js) (ran on Live 13.0b28, virtual Push, 2026-11-27). It clears the banks first, so it can be run again.

```javascript
// [name, encoders, buttons], by long name; "-" = empty slot. Button slot 0 is never shown.
const MAIN = ["Drive", "Tone", "Mix", "Output", "-", "-", "-", "-"];
const MAIN_BUTTONS = ["-", "OpenEQ", "-", "-", "-", "-", "-", "-"];
const DYN_COMP = ["DynMode", "Thresh", "Ratio", "Attack", "Release", "-", "-", "-"];
const EQ = ["Low", "Mid", "MidFreq", "High", "-", "-", "-", "-"];
const NO_BUTTONS = ["-", "-", "-", "-", "-", "-", "-", "-"];
const BANKS = [
	["Main", MAIN, MAIN_BUTTONS],
	["Dynamics", DYN_COMP, NO_BUTTONS],
	["EQ", EQ, NO_BUTTONS],
];

// "new <index> <name> <8 encoders> @buttons <8 buttons>": the positional form, one name per slot (Live 13).
function bank(verb, i, name, encoders, buttons) {
	outlet(0, verb, i, name, ...encoders, "@buttons", ...buttons);
}

// live.banks answers "count <n>" to getcount. Live sometimes adds an empty bank after the ones we write: remove
// every bank past ours (from the end, so the indices stay valid).
let rebuilding = false;
function count(n) {
	if (rebuilding) { rebuildFrom(n); return; }
	for (let i = n - 1; i >= BANKS.length; i--) outlet(0, "delete", i);
}

// Build helper: send "writebanks" to the v8 box with the device open in Live's Max editor, then save the device there.
function writebanks() { rebuilding = true; outlet(0, "getcount"); }
function rebuildFrom(n) {
	rebuilding = false;
	for (let i = n - 1; i >= 0; i--) outlet(0, "delete", i);
	BANKS.forEach(([name, encoders, buttons], i) => bank("new", i, name, encoders, buttons));
	outlet(0, "getcount");                // and remove the empty bank Live may add after ours
}
```

A device with one bank and no buttons can use the short form, as [`devices/double-tap/double-tap.js`](../devices/double-tap/double-tap.js) does:

```javascript
function writebanks() {
	outlet(1, "new", 0, "Main", "Cutoff", "Drive", "Mix");
	outlet(1, "getcount");
}
```

Reading the saved banks from the file. The `.amxd` is a short binary header followed by the patcher as JSON; the banks are in `patcher.parameters.parameterbanks`. This script was run on 2026-11-28 on the three example devices that save banks:

```python
import json, sys
data = open(sys.argv[1], 'rb').read()
start = data.index(b'{')                      # the patcher JSON starts after a short binary header
patch, _ = json.JSONDecoder().raw_decode(data[start:].decode('utf-8', 'replace'))
banks = patch['patcher'].get('parameters', {}).get('parameterbanks', {})
if not banks:
    print('no saved banks'); sys.exit(1)
for key in sorted(banks, key=int):
    b = banks[key]
    print(key, b.get('name'), b.get('parameters'), b.get('buttons', ''))
```

Its output for `devices/banks/Banks.amxd`:

```
0 Main ['Drive', 'Tone', 'Mix', 'Output', '-', '-', '-', '-'] ['-', 'OpenEQ', '-', '-', '-', '-', '-', '-']
1 Dynamics ['DynMode', 'Thresh', 'Ratio', 'Attack', 'Release', '-', '-', '-'] ['-', '-', '-', '-', '-', '-', '-', '-']
2 EQ ['Low', 'Mid', 'MidFreq', 'High', '-', '-', '-', '-'] ['-', '-', '-', '-', '-', '-', '-', '-']
```

## Pitfalls

- **Do not trust Live's bank count.** `MaxDevice.get_bank_count` also counts banks a device writes at run time, so a device with no saved banks can report 10 in Live (seen in Live 13.0b26). Read the file.
- **A rebuild can empty the saved banks.** A device rebuilt in standalone Max kept 17 bank names with every slot `-`. After any rebuild, re-run `writebanks` in Live's Max editor, save, and read the file again.
- **Live adds an empty bank of its own** after the ones you write; `count()` above removes it. Picked on the Push, it shows "No parameters mapped".
- **Keep each bank's name fixed** when the device rewrites it at run time: renaming the shown bank sends the Push to another bank ([dial-through-menus-and-pages.md](dial-through-menus-and-pages.md)).
- **Page buttons do not page device banks on Push 3.** Press the upper display button over the device (focus), then a lower display button picks a bank; in Live 13 the jog wheel also steps through the banks while the device is focused. The device needs no code for either.
- **Never call `Device.store_chosen_bank`** to choose a bank: it crashes Live (12.4.15, 13.0b26, 13.0b28).

## Not measured

- A real Push 3 and Push 3 standalone.
- Live 12 with saved banks (the 9-of-9 count was taken on Live 13.0b28; the Looplet comparison on 13.0b25).
