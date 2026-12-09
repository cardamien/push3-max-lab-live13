# CustomKnobs

Draw your own knobs on the Push 3 screen in place of Live's, and see every option Live 13 offers for what it draws on each encoder.

![CustomKnobs on the virtual Push: the device's own rings, a touched and turned encoder, then each Style option on encoders 1-4](screens/custom-knobs.gif)

Status: working on the virtual Push with Live 13.0b28 and Max 9.2.1 (2026-11-27). Not yet checked on a real Push 3.

| | |
|---|---|
| Type | Max for Live audio effect (a small saturator: the sound is not the point) |
| Controls | Drive (0 to 24 dB), Tone (200 Hz to 20 kHz), Output (-24 to +6 dB), Mix (0 to 100 %), Style (menu) |
| Push bank | Main: Drive, Tone, Output, Mix, Style on encoders 1-5, saved inside the device |
| Needs | Live 13 public beta, Max 9.2.x, Push 3 on the beta firmware (or the virtual Push). Live 12 has no `request_view_state_change`: there Live keeps drawing its own dials over the picture. |
| Files | `CustomKnobs.amxd` (the device), `custom-knobs.js` (everything Push-related, one script) |

## How it works

Think of the Push screen as a shop window. Live paints a label, a number and a dial on the glass for each encoder. A device can hang a poster behind the glass with `live.push`, but Live's paint stays on top. Live 13 adds a way to ask Live to leave parts of the glass clean, encoder by encoder: then the poster shows through, and the device can draw its own knobs there.

CustomKnobs asks Live to leave encoders 1-4 clean and paints a ring, a name and a value in each of those four columns, in the track's colour. Turning an encoder still changes the real parameter, because the device never takes the encoders away from Live: automation, undo and "hold Delete and touch to reset" keep working. Touching an encoder turns its ring white.

The Style menu on encoder 5 shows the other choices Live offers. Each item asks Live for one combination of label, value and dial on encoders 1-4, and the device writes the option's name under them:

![The nine Style options on the Push screen, one per row](screens/view-state-options.png)

| Style item | What Live is asked | What you see (Live 13.0b28) |
|---|---|---|
| Custom | label off, value None, visual None | Live draws nothing; the device draws its own rings |
| Default | label on, value Normal, visual Default | Live's own look |
| Huge | value Huge | looks the same as Normal |
| Small | value Small | a small value under the name |
| NoValue | value None | name and dial only |
| NoDial | visual None | name and value only |
| Dial | visual Dial | looks the same as Default for these dials |
| NoLabel | label off | value and dial, no name |
| Hidden | label off, value None, visual None | nothing (the device writes only the option's name) |

## The script, step by step

`custom-knobs.js` reads top to bottom:

1. `stylesFor()` builds the `request_view_state_change` argument: three keys, each a list of exactly 8 entries, one per encoder. Lists of 1 or 4 entries are refused, and values are case-sensitive.
2. `compose()` draws the picture into a 960 x 160 matrix and hands its name to `live.push`. It paints an opaque black ground under its columns first: the Push shows any pixel with alpha above 0 at full colour, so anti-aliased edges on a transparent ground would turn into hard blocks. Rows 0-22 and 141-159 stay transparent so Live's device row and track row show.
3. The picture clock sends at most 30 pictures a second (the Push shows no more), redraws only when something changed, and resends the last picture every 200 ms.
4. `watchParameters()` observes the device's own parameters through the Live API and formats values with `str_for_value`, so the rings follow encoders, the mouse and automation, in Live's own units.
5. `findPush()` finds the Push 3 by its id, never its position (Live 13 lists it at position 0 with id -1).
6. `onViewDevice()` reacts only when the Push starts or stops showing this device. `request_view_state_change` itself makes `view_device` fire again, so reacting to every call would loop about 40 times a second. Live resets the styles whenever the Push shows another device, so they are sent again on each return.
7. The poll reads `view_state` every 50 ms: `EncodersTouched` for the touched ring and `TrackColor` (`{red, green, blue, alpha}`, 0-255) for the accent, the exact colour the Push draws for the track.
8. `writebanks()` is a build helper: run it once with the device open in Live's Max editor, then save the device there, so the bank is stored in the `.amxd`. Banks written only at run time can arrive after the Push has read the device, and the Push then falls back to Live's alphabetical defaults.

## Limitations

- `Huge` (value) and `Dial` (visual) show no difference from `Normal` and `Default` for these four dials in Live 13.0b28. They are kept in the menu so each option can be seen.
- Checked on the virtual Push only, not on a real Push 3 or Push 3 standalone.
- A second Push bank holding the same parameters again (tried first for the Style demo) showed only its first four slots on the Push, and `view_state` `BankIndex` stayed 0 while that bank was on screen (Live 13.0b28); the menu on encoder 5 replaced it.
