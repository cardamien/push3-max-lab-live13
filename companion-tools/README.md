# Companion tools

The tools used to build and test the devices in this repository live in their own repositories. This folder holds no code: it points to them.

| Repository | What it does | Used here for |
|---|---|---|
| [virtual-push](https://github.com/cardamien/virtual-push) | A virtual Push 3 for Live 13 Beta on a Mac. Live sees a Push 3. A browser page shows the screen, the pad and button lights, and plays the controls with a mouse. Scripts can press controls and read the screen. | Testing a device without a Push. See [`guides/testing.md`](../guides/testing.md). The capture scripts in [`tools/capture/`](../tools/capture/) read and drive it. |
| [live13cli](https://github.com/cardamien/live13cli) | Drives a running Live 13 set from the terminal through a Remote Script: read and write properties, call functions, watch changes, browse and load devices, check a device against Live's log. Built for coding agents. | Loading a device, moving its parameters and reading what Live reports while a device runs. |
| [max9cli](https://github.com/cardamien/max9cli) | Drives a running Max 9 from the terminal: build, wire and check patches. Built for coding agents. | Building and editing the example devices' patches without the mouse. |

All three run on macOS. Each repository has its own README, licence and issue tracker; report a problem in the repository that holds the tool.
