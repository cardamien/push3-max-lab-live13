# Loading samples into a Max for Live device from Push's browser: the live.drop trigger, what the device receives, what Push shows

live_build: 13.0b30 | push_fw: virtual Push (helper from 13.0b30) | date: 2026-12-09 | status: new (confirmed by run) | method: one probe device (a Max instrument with a `v8` inlet logger) and 21 variants, each loaded on a fresh track and driven from the virtual Push; frames compared

Requirement: **Live 13 public beta 13.0b30 or later** (Ableton's Push 13.0b30 notes: "Samples can now be loaded on Max for Live devices"), Max 9.2.x. The test devices and frames are not kept in this repository.

Short answer: a `live.drop` with Parameter Mode Enable on (`parameter_enable 1`), present in the saved device, is the whole trigger. Push then offers its sample browser for the device and sends the picked file to that `live.drop` as an ordinary drop. The guide [`guides/samples-from-push.md`](../guides/samples-from-push.md) gives the recipe.

## Question

Which objects must a Max for Live device contain for Push 3 to load a sample into it, what activates the swap, what does the device receive, and what does Push show?

## Method

1. Take a Max instrument with a `v8` script that logs everything arriving at its inlet. Without a `live.drop`, press Browse on the Push, then the lower-left display button, and compare the screen before and after.
2. Add one variation at a time (listed below), save, load the device on a new empty track, select it, and repeat step 1. "Active" means the lower-left button lit Sample and the browser root changed.
3. For devices that switched, press the jog wheel on a file and read the log.
4. Read Live's log after each device.

## Results

| Variant | Sample mode | Receiver |
|---|---|---|
| No `live.drop` | no (button drawn, inert) | none |
| `live.drop`, parameter on, wired | yes | that drop |
| same, not wired / not in presentation / hidden in presentation / 40 x 20 | yes | that drop |
| parameter name long or short | yes | that drop |
| parameter visibility Hidden / Stored only | yes (both) | that drop |
| parameter off | no | none |
| `dropfile` instead | no | none |
| inside a `p` subpatcher | yes | that drop |
| inside a bpatcher (shipped example device) | yes | that drop |
| two drops, parameter on, a created first | yes | b (last in box order) |
| two drops, positions swapped | yes | b (position does not decide) |
| two drops, b created first | yes | a (last in box order) |
| two drops, second with parameter off | yes | a |
| `live.drop` added by script after load, three steps | no | none |
| `live.drop` removed by script after load | yes (kept) | none, no log line |
| MIDI effect, audio effect, each without / with `live.drop` | no / yes | that drop |
| shipped example device whose drop feeds a buffer | yes | two picks loaded two files |
| sample loaded through Live's browser API with the device as hot-swap target | not applicable | device replaced by a Simpler |

What the device receives, from the logger: one message, the file's path as a single symbol with no arguments, in Max's volume form (`Macintosh HD:/Users/...`). A `bang` to the `live.drop` sends the same path again; before any drop it sends `none`.

## What Push shows

Browse opens in Device mode with the lower-left button reading "Device Sample". One press lights Sample and lists the browser roots; the user opens a folder and then a file. After the jog wheel is pressed on a file the list stays as it is and nothing confirms the load. A stock Simpler in Sample mode opens straight on its sample list and shows an `X` at the top left; a Max device shows the back arrow and its name.

## Not tested

A real Push 3 and standalone (planned as soon as the standalone's beta is updated); saving and reopening the set; parameter visibility "Automated and stored"; a Rack chain or Drum Rack pad; `decodemode` and non-wav files; Live 13.0b29 or earlier; mouse hot-swap in Live's window. One unexplained event: during script edits Live logged "Inconsistent Flip model state, can't synchronize" and the Push helper restarted, leaving the virtual Push on its logo until Live restarted; two repeats did not reproduce it.

2026-12-09: written for publication; results as measured, none yet checked on a real Push 3.
