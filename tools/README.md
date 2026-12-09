# Tools

| Folder | What it does | Runs on |
|---|---|---|
| [`hardware/`](hardware/) | `pushmidi.swift` (Push 3 ports, User Mode, SysEx, LEDs) and `pushscreen.c` (draw on the screen with Live closed). Build with `build.sh`. Documented in `../guides/hardware-and-sysex.md`. | macOS, a real Push 3 |
| [`capture/`](capture/) | Scripts that read the virtual Push screen and drive it: screenshots, video, frame rate, latency, MIDI. See its README. | macOS, with the virtual Push running |
| [`check-device/`](check-device/) | `check_device.py` reads a `.amxd` and checks saved Push banks, Info View text, parameter names, the face size and leftovers; prints the steps that need Live. | any computer with Python 3 |
| [`check-repo.py`](check-repo.py) | Checks links, device READMEs, private values and forbidden files before a commit. | any computer with Python 3 |

The virtual Push, a Push 3 emulated on the Mac with Live's own Push software, now lives in its own repository: [cardamien/virtual-push](https://github.com/cardamien/virtual-push).
