# push3-max-lab

Research and tools for Max for Live on Ableton Push 3: drawing on the Push screen from a device, Push banks and controls, the Live 13 Push API, Push 3 standalone, the Push hardware, and a virtual Push 3 that runs on a Mac with no hardware attached.

## Requirements

**Drawing on the Push screen needs Live 13 public beta, Max 9.2.x and the Push 3 beta firmware.** The calls a device uses to hide Live's dials, read the Push's colours and the bank on screen exist only in Live 13's Push software, and Ableton says this API may still change during the beta ([Push with Live 13, beta release notes](https://www.ableton.com/en/release-notes/push-13-beta/)). Ableton's own example device is Looplet; our study of it is [`studies/2026-11-17-looplet.md`](studies/2026-11-17-looplet.md).

| Part | Verified | Not verified |
|---|---|---|
| Live | 13 public beta, 13.0b25 to 13.0b28; the first results on 12.4.15 | Live 12 with its bundled Max 9.1.5 |
| Max | 9.2.x | 9.1.5 |
| Push 3 | virtual Push (most runs); tethered; standalone on firmware 13.0b25 (beta) for deployment, externals and screens | release firmware |
| Computer | macOS | Windows |

## See it working

Each example device in `devices/` teaches one technique and shows it on the virtual Push 3 (screen, encoders and both button rows).

### Custom knobs and every view_state option

Hide Live's label, value and dial per encoder, draw your own knobs, and step through each `request_view_state_change` option, named on screen. [`devices/custom-knobs/`](devices/custom-knobs/)

![CustomKnobs on the virtual Push](devices/custom-knobs/screens/custom-knobs.gif)

### Pictures from sound

Draw a scope, spectrum bars or a ridgeline of past spectra from the device's audio, beside Live's own dials. [`devices/sound-pictures/`](devices/sound-pictures/)

![SoundPictures on the virtual Push](devices/sound-pictures/screens/sound-pictures.gif)

### A second parameter behind a double tap

Tap twice on an encoder and it moves another parameter, with Live's own name, value and dial for it; two dots count the taps. [`devices/double-tap/`](devices/double-tap/)

![DoubleTap on the virtual Push](devices/double-tap/screens/double-tap.gif)

### Banks: saved, edited, and a jump to a page

Banks saved inside the device so Push shows them on load, edited at run time, paged with the jog wheel, and a button that jumps to a page. [`devices/banks/`](devices/banks/)

![Banks on the virtual Push](devices/banks/screens/banks.gif)

Still to come: compiled externals on Push 3 standalone, and the first-picture starter.

## Start here

| If you want to | Read |
|---|---|
| Understand how Live and the Push work together | [`guides/how-live-talks-to-push.md`](guides/how-live-talks-to-push.md) |
| Draw your own picture on the Push screen | [`guides/screen-drawing.md`](guides/screen-drawing.md), then the device [`devices/viz-probe/`](devices/viz-probe/) |
| Make your device's parameters work well on Push | [`guides/banks-and-parameters.md`](guides/banks-and-parameters.md) and [`guides/design-rules.md`](guides/design-rules.md) |
| Read touches, the jog wheel and buttons, or hide Live's dials | [`guides/controls-and-live-api.md`](guides/controls-and-live-api.md) |
| Load a sample into a Max device from Push's browser | [`guides/samples-from-push.md`](guides/samples-from-push.md) |
| Run a device on Push 3 standalone | [`guides/standalone.md`](guides/standalone.md) |
| Test without a Push | the [virtual Push](https://github.com/cardamien/virtual-push) (its own repository) and [`guides/testing.md`](guides/testing.md) |
| Talk to the Push hardware directly (SysEx, LEDs, battery) | [`guides/hardware-and-sysex.md`](guides/hardware-and-sysex.md) |

## How the repository is organised

| Folder | Contents |
|---|---|
| [`guides/`](guides/) | One guide per subject: what holds, for which versions, with every finding tagged (Live version, Push, date, confidence). Start here. |
| [`studies/`](studies/) | Dated investigations kept whole (method, results, evidence), such as the Looplet study and Add to Matrix. |
| [`devices/`](devices/) | Example Max for Live devices, one folder each with its README. The four above are the featured ones. |
| [`companion-tools/`](companion-tools/) | Pointers to the three separate repositories that hold the tools used here: virtual-push, live13cli and max9cli. |
| [`tools/`](tools/) | Hardware tools, capture scripts, the device checker and the repository checker. |
| [`data/`](data/) | Raw results (CSV, JSONL, logs). |
| [`evidence/`](evidence/) | Videos, logs and probe scripts behind the studies. Screenshots live only with the devices. |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to work in this repository: conventions, versions, adding a finding, checks before a commit. |
| [`CHANGELOG.md`](CHANGELOG.md) | What changed, by date. |

## How it works, in one paragraph

Live does not drive the Push itself. A separate program shipped inside Live, the Push helper, plays stage manager: it receives the song from Live, decides what each pad, button and light means, draws every frame of the Push screen and talks to the hardware. A Max for Live device reaches the Push through Live: its parameters appear on the Push's encoders in banks, it can observe and grab Push controls, and with `live.push` it can hang its own picture behind the labels Live paints on the screen. The guides explain each of these doors and what fits through it.

## Companion tools

Three separate repositories hold the tools used to build and test the devices here. [`companion-tools/`](companion-tools/) lists them with what each is used for.

| Repository | What it does |
|---|---|
| [virtual-push](https://github.com/cardamien/virtual-push) | A virtual Push 3 on a Mac: screen, encoders and both button rows, with no hardware. |
| [max9cli](https://github.com/cardamien/max9cli) | Builds and edits Max patches from the command line, so an agent or a script can create a device without the mouse. |
| [live13cli](https://github.com/cardamien/live13cli) | Drives a running Live 13 set from the terminal: read and write properties, load devices, watch changes, and check a device against Live's log. |

## Important notice

This project is not approved, endorsed or supported by Ableton or Cycling '74. It comes from studying how Live, Max for Live and Push 3 work together, for interoperability. Findings are described in our own words, and tools that need parts of Live (such as the virtual Push) build them on your machine from your own copy of Live, without modifying the installed application.

Use it at your own risk. Back up your Sets and User Library before trying anything on a standalone Push. A Live or Push update can break any of this at any time.

## How it was made

Built with Claude (Anthropic), mainly with Opus 5.5 and Fable 5.1 on high, as a coding and research agent, directed, tested on real hardware and reviewed by me.

## Licence

Code is under the MIT licence (`LICENSE`). Documentation, notes and images are under Creative Commons Attribution 4.0 (`LICENSE-docs.md`), except the third-party material listed there. Ableton, Push and Live are trademarks of Ableton AG; Max is a trademark of Cycling '74. They are named here only to describe what the tools work with.
