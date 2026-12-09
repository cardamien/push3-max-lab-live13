# Contributing

## Building a device? Read BUILDING.md

If your task is to build a Max for Live device that works on Push 3, follow [`BUILDING.md`](BUILDING.md): idea to finished device, one check per step, starting from [`templates/push-device/`](templates/push-device/) and ending with [`tools/check-device/`](tools/check-device/). The screen follows "The Push look" at the top of [`guides/design-rules.md`](guides/design-rules.md#the-push-look); complete code for one job each is in [`recipes/`](recipes/). The rest of this file is about working in the repository itself. Read it and `README.md` before changing anything.

## What this repository is

Research and tools for Max for Live on Ableton Push 3. It holds documentation (guides, studies), Max for Live test devices, tools (hardware, capture and check scripts), raw data and evidence. There is no build system for the whole repo and no CI: each tool and device builds and runs on its own, as its README says.

## Layout

| Path | Holds | Rule |
|---|---|---|
| `guides/<subject>.md` | One guide per subject | New findings go here, in the right guide (see Adding a finding). |
| `studies/YYYY-MM-DD-<slug>.md` | One dated investigation each | Never rewrite a study's results after the fact; add a correction to the guide and a dated note at the end of the study. |
| `devices/<kebab-name>/` | Example Max for Live devices only, one per folder; screenshots live here, in `screens/` | README.md required (title, what it shows, controls, tested versions, where documented). Do not add test benches or probes: keep them out of the repo and describe their results in the study. |
| `tools/<name>/` | Runnable tools | README.md or a usage line at the top of each script. |
| `data/<topic>/` | Raw results (CSV, JSONL, logs) | Name the device or script that wrote them in `data/README.md`. |
| `evidence/<study>/` | Videos, logs and probe scripts behind a study (no screenshots) | Name the folder in the study's header line. |

`docs/push3-internals.md` belongs to the push-hack project by Federico Pepe; it is not in this repository.

## Versions: the facts that decide everything

- Drawing on the Push screen needs **Live 13 public beta, Max 9.2.x and the Push 3 beta firmware** (tested Live 13.0b25 to 13.0b28, Push firmware 13.0b25).
- `view_device`, `view_state` and `request_view_state_change` on the Push control surface exist only in Live 13.
- Live 12 cannot tell a device which bank the Push shows; Live 13 can (`view_state` `BankIndex`).
- `Device.store_chosen_bank` crashes Live (12.4.15, 13.0b26, 13.0b28). Never call it.
- Results from the virtual Push are provisional until checked on a real Push 3.

Every finding states the versions it was measured on. Never generalise a result to a version it was not measured on.

## Adding a finding

Add a section to the right guide under its "Findings" heading, and a row to its "At a glance" table:

```markdown
### <One sentence that states the rule>

Live: <13.0b28 | 12.4.15 | not stated> | Push: <virtual | tethered | standalone> | recorded: YYYY-MM-DD | confidence: <observed | tested | verified>

#### Rules
- **<The rule, as an instruction.>** [<confidence>, YYYY-MM-DD]

#### Evidence
- YYYY-MM-DD, <Live build>, <Push>: <what was run and what was seen>, `<path to evidence or data>`.
```

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists; **inferred** = concluded from other findings or from reading, not run (older findings only; do not use it for new ones). Raise confidence only with a new run, never by argument.

If a finding contradicts an earlier one, keep both, say which versions each holds for, and add the correction to `CHANGELOG.md`.

## Verifying claims

- Measure before stating a number, a count or a version. Run the check; do not reason your way to it.
- The [virtual Push](https://github.com/cardamien/virtual-push) is the default test bench: `./run.sh` from a clone of that repository starts it with Live 13 Beta. Capture the screen with `tools/capture/shotnow.py` and compare frames with `tools/capture/cropdiff.py`.
- A Max for Live device is not working while it writes any error to the Max console or to Live's log (`~/Library/Preferences/Ableton/Live <version>/Log.txt`).
- Push bank results need many loads on fresh tracks (at least 9), not one.

## Before every commit

```bash
python3 tools/check-repo.py
```

It checks Markdown links, device READMEs, private values (personal paths, e-mail addresses, tokens, private network addresses) and files that must never be committed. Fix every problem it lists. To refuse more words, list them in an untracked `.leak-words` file (one regular expression per line).

Commits: conventional style (`docs:`, `feat:`, `fix:`, `chore:`), one subject per commit, and a `CHANGELOG.md` entry for anything a reader would notice.

## Never commit

- Screenshots anywhere outside `devices/<name>/screens/`. Describe what a capture showed in the study's text instead.

- Any part of Ableton's software: Push helper copies (`helper-fake*/`, `helper-copy/`, `helper-tap/`, `live-copy/`), Live's Python files or their disassembly, firmware, release notes, bundled images or fonts. Link Ableton's pages instead.
- Hardware serial numbers, pairing tokens, personal paths and e-mail addresses.
- Raw frame dumps (`frame.bin`, `rec.bin`) and logs from your own unit.

## Published facts

- Live's own code: publish only facts proven by a run. No line numbers, file, function or class names from Live's or the Push helper's code, and no claim that rests only on reading that code.
- Devices: name only Ableton's stock devices and this repository's example devices; describe any other device generically (for example "a 775-parameter synthesizer device").
- Screenshots: only the example devices' own, in `devices/<name>/screens/`.

## Writing style

Plain English for a musician who has never opened Max, then the technical detail. No emojis. Every guide and study opens with a short "how it works" in everyday words. State versions, dates and evidence paths; do not round numbers.
