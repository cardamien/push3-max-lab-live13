# check-device

Checks a Max for Live device file before you put it in front of anyone: are its Push banks saved inside it, does every control explain itself in Live's Info View, are its parameters named properly, does its face fit Live's device strip. For what only Live can show (errors while it loads and plays, the Push views), it prints the steps to do by hand and reads Live's log for you.

```bash
python3 tools/check-device/check_device.py <device.amxd>          # file checks, then the Live steps
python3 tools/check-device/check_device.py <device.amxd> --json   # the same as JSON
python3 tools/check-device/check_device.py --log-mark             # before the Live steps: prints N
python3 tools/check-device/check_device.py --log-since N          # after them: problem lines in Live's log
```

Exit 0 when every check passes, 1 on any FAIL (or any problem line in the log), 2 when the device or the log cannot be read. Needs Python 3.8 or later and nothing else. It only reads the device; it never changes it.

Status: 1.0.0 (2026-11-28). Tested on this repository's devices: `templates/push-device/PushDevice.amxd`, `devices/banks/Banks.amxd` and `devices/double-tap/DoubleTap.amxd` pass; a device with no saved banks fails `saved-banks`. Log reading tested on macOS with Live 13.0b28 (the log path is the macOS one; Windows is not supported yet).

## How it works

A `.amxd` file is a short header followed by the patch written as text (JSON). Everything Live needs to know about the device's controls is in that text: each control's names, range, initial value and Info View text, the face's size, and the Push banks saved with the device. The checker reads that text and compares it with the rules below, the way a proofreader checks a manuscript against a style sheet before it goes to print.

What it cannot see in the file is how the device behaves once Live runs it. For that, Live keeps a diary, `Log.txt`, where it and Max write every error. `--log-mark` notes the diary's last page; after you have loaded, played and deleted the device, `--log-since` shows only what was written since, filtered to errors, warnings and Max messages.

## What each check reads

| Check | Passes when | Why it matters |
|---|---|---|
| `device-type` | the header says audio effect, MIDI effect or instrument | an unreadable header means a damaged file |
| `info-view` | every `live.*` control has `annotation_name` and `annotation` | Live's Info View shows them; a control without them explains nothing |
| `param-fields` | every control has a long name, a short name and an initial value | the short name is what the Push shows; without an initial value a fresh device starts anywhere |
| `param-names` | long names are unique, and no int parameter spans more than 256 steps | Live renames duplicates, which breaks banks and automation; Live clamps wider int ranges |
| `saved-banks` | `parameterbanks` holds at least one bank with a parameter, and every name in it is a parameter of the device | the Push reads saved banks the moment it shows the device; banks written only at run time can arrive too late, and the Push then keeps Live's alphabetical list (measured on the virtual Push: devices with empty saved banks fell back to Live's list in about 4 of 9 loads, Looplet with saved banks loaded its own 9 of 9 times on Live 13.0b25, the Banks example 9 of 9 on 13.0b28; see [`guides/banks-and-parameters.md`](../../guides/banks-and-parameters.md)) |
| `bank-names` | no bank is left with Live's default name `Bank N` | the bank name is what the Push shows above the encoders |
| `face` | the device opens in presentation mode, has a width, and nothing sits below 169 pt | Live shows the presentation view in a 169 pt tall strip and cuts anything below |
| `scripts` | every `v8` / `js` script the patch names sits beside the device (WARN otherwise) | an unfrozen device opens its scripts from disk |
| `no-leftovers` | no `print`, `dac~`, `adc~`, `ezdac~` or meter objects | development leftovers write to the console or cost CPU |

A bank of eight `-` slots counts as no bank: that is the empty placeholder Max saves by default, and the Push ignores it.

## The checks that need Live

The checker prints these after its table. Do them in a Live started with an empty set and no other Max for Live devices, because every device's errors land in the same log:

1. `--log-mark`, and keep the number.
2. Drop the device on a new track, select it, play audio or notes through it.
3. Move every control from its minimum to its maximum and back while the transport runs.
4. On Push 3 or the [virtual Push](https://github.com/cardamien/virtual-push): show the device, page its banks, focus it, unfocus it, show another device and come back.
5. Open the device in Max's editor, close the editor, delete the device.
6. `--log-since N` must print no problem line, and Max's console must stay empty while the editor is open.
7. Load it on fresh tracks at least 9 times and check that the Push shows the saved banks each time.

## Limitations

- Static only: it reads the file. A device can pass every check and still misbehave in Live; that is what the Live steps are for.
- It does not judge the face's look, the sound, or whether the Info View text is any good, only that it is there.
- `--log-mark` and `--log-since` pick the most recently written `Live <version>/Log.txt` under `~/Library/Preferences/Ableton/` (macOS only).
- Frozen devices: scripts embedded in the file count as present only if they also sit beside the device; a WARN there is expected for a frozen device.
