# Banks

Push parameter banks done right: saved inside the device, edited at run time without losing the Push, and a button that jumps the Push to a page.

![Banks on the virtual Push: the jog wheel pages Main, Dynamics and EQ, then Open EQ on the Main page jumps straight to EQ](screens/banks.gif)

Status: working on the virtual Push with Live 13.0b28 and Max 9.2.1 (2026-11-27): the device's own banks on 9 of 9 fresh loads, jog-wheel paging, the Dyn Mode rewrite and the Open EQ jump all checked on the Push screen. Not yet checked on a real Push 3.

| | |
|---|---|
| Type | Max for Live audio effect (a small tone shaper: drive, EQ, compressor or gate; the sound is not the point) |
| Controls | Main: Drive (0 to 24 dB), Tone (200 Hz to 20 kHz), Mix (0 to 100 %), Output (-24 to +6 dB), Open EQ (button). Dynamics: Dyn Mode (Comp, Gate), Thresh (-60 to 0 dB), Ratio (1 to 20), Floor (-80 to 0 dB), Attack (0.1 to 100 ms), Release (5 to 1000 ms). EQ: Low, Mid, High (-12 to +12 dB), Mid Freq (200 Hz to 5 kHz) |
| Push banks | Main (Drive, Tone, Mix, Output; button Open EQ), Dynamics (Dyn Mode, Thresh, Ratio or Floor, Attack, Release), EQ (Low, Mid, Mid Freq, High), saved inside the device |
| Needs | Live 13 public beta, Max 9.2.x, Push 3 on the beta firmware (or the virtual Push). Checked in Live 13 only; paging banks with the jog wheel is new in Live 13. |
| Files | `Banks.amxd` (the device), `banks.js` (everything Push-related, one script) |

## How it works

Think of the Push as a reader with a bookmark, and the device's banks as the chapters of a small book.

1. **Print the chapters in the book.** The banks are saved inside the device file. When the Push picks the device up, it reads the chapter list straight away. A device that only writes its banks once it is running is handing the reader loose pages: if the Push has already opened the book, it keeps Live's own list (every parameter in alphabetical order) and ignores the pages that arrive later. That happened in about 4 loads out of 9 in our tests; with saved banks, 9 out of 9 were right.
2. **Swap a page, keep the chapter title.** Switch Dyn Mode from Comp to Gate and the Dynamics bank shows Floor where Ratio was. The device rewrites that bank while it runs (`live.banks edit`), but its name stays "Dynamics". Renaming a bank works like moving the bookmark: the Push would jump elsewhere.
3. **Jump with a button.** The Push follows a chapter added at the end of the book. So the EQ bank is kept last, and the Open EQ button (above encoder 2 on the Main page, while the device is focused) tears out the EQ chapter and glues it back in 300 ms later; the Push turns to it. Tearing out and gluing in the same instant does nothing. This trick only goes forward: gluing in an earlier chapter does not move the Push, and tearing out the chapter being read freezes the Push on a page that is gone. So there is no Back button: leave the EQ page with the jog wheel.
4. **Turn the pages with the jog wheel.** In Live 13, with the device focused (the display button above it pressed), the jog wheel steps through the device's banks. That is Live's own behaviour: the device needs no code for it, only well-named banks.

The device never draws on the Push screen and never takes a control away from Live: the dials, values, automation and "hold Delete and touch to reset" are all Live's.

## The script, step by step

`banks.js` reads top to bottom:

1. `BANKS` lists the three banks as they are saved in the device: each bank's name, its 8 encoder slots and its 8 button slots, by each parameter's long name (`live.banks` takes long names; the Push shows the short names, "Mid Freq", "Open EQ"). Button slot 0 is never shown, so Open EQ takes slot 1. EQ is last on purpose.
2. `bank()` sends one `new` or `edit` message in the positional form: name, 8 encoders, `@buttons`, 8 buttons.
3. `remap` is the runtime edit: when Dyn Mode changes it rewrites bank 1 with Floor or Ratio in slot 3, always under the name "Dynamics", and only when the list really changes.
4. `jump` is the button: it sets Open EQ back to 0 (the Push toggles a `live.text` on each press), removes the last bank, and `readd` adds it again 300 ms later. `tidy` then asks for the bank count and `count()` removes any extra empty bank Live may have added.
5. `watch()` finds Open EQ and Dyn Mode among the device's parameters through the Live API and observes their values, so a press on the Push, a mouse click and automation all count. LiveAPI returns a name with a space as a list (`Open`, `EQ`), so the script joins it before comparing. It moves one probe along with `.path`: a LiveAPI made and thrown away keeps logging errors later. LiveAPI `set` is refused inside an observer callback, so the callbacks only schedule Tasks.
6. `bang()` starts it all 1 s after `live.thisdevice` reports the device loaded: `live.banks` drops messages sent in the first instant.
7. `writebanks()` is the build helper. Send `writebanks` to the `v8` box with the device open in Live's own Max editor, then save the device there: Live stores the banks in the `.amxd` (`parameterbanks`). It clears the banks first, so it can be run again. Saving from standalone Max does not work: `live.banks` needs Live.

How the saved banks were checked: read `parameterbanks` from the `.amxd` (it is JSON after a short header) and compare with `BANKS`; then load the device on fresh empty tracks and read Live's view with `get_bank_count`, `get_bank_name` and `get_bank_parameters`.

## Limitations

- No Back from the EQ page (point 3 above): a device can make the Push jump forward to its last bank but cannot select any other bank. `Device.store_chosen_bank`, the only call that would, crashes Live (12.4.15, 13.0b26, 13.0b28); never call it.
- Clicking Open EQ in Live (or automating it) while the Push already shows the EQ bank removes the shown bank for 300 ms. In our test the Push stayed on EQ and the jog wheel kept working, unlike removing the shown bank for good, which freezes it. The button itself only appears on the Main page, so a press from the Push never hits this case.
- The jump changes the number of banks for 300 ms. Anything else that reads the bank list in that moment (another script, a controller) sees two banks.
- Checked on the virtual Push only, not on a real Push 3 or Push 3 standalone.
