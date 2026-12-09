# Regression: runnable static checks on Live 13.0b25

live_build: 13.0b25 vs 12.4.16 | date: 2026-11-10 | method: three file-and-string checks written earlier for Live 12, run unchanged on Live 12 (control) and with the Live path swapped to 13 | status: confirmed (ran)

| Check | Live 12.4.16 | Live 13.0b25 |
|---|---|---|
| Web routes, key and challenge strings of the Push's LAN service are present | pass | pass |
| Push helper process: three IPC channels, mock D-Bus, Python package named `Push2` and none named `Push3` | pass | pass |
| Parameter icon and short-name files are present | pass | pass, but the files moved: they are now only inside the helper bundle (`Helpers/Push3.app/.../python/Push2`), no longer in the Live app's `MIDI Remote Scripts/Push2` folder |

Notes
- The path change is a finding: any check or tool that reads the Push 2 script folder in the Live app must read the helper bundle on 13.
- Strings only prove the names exist, not behaviour; behaviour claims (banks, layouts, MPE, lag, encoder ticks) are not re-run here.
- Screen: the virtual Push shows a live frame from the Live 13 set (960x160).
- Not run: banks (LOM database, independent of the app), palette (data file), hardware-only checks (USB topology, sysex query, standalone CPU).

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
