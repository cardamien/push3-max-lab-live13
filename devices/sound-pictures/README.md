# SoundPictures

Draw pictures from the sound passing through a device onto the Push 3 screen: a scope, a spectrum and a ridgeline, on one Scene menu.

![SoundPictures on the virtual Push with a drum loop: Scope, then Bars, then Ridges; encoder 1 is touched at each change of scene](screens/sound-pictures.gif)

Status: working on the virtual Push with Live 13.0b28 and Max 9.2.1 (2026-11-27). Not yet checked on a real Push 3.

| | |
|---|---|
| Type | Max for Live audio effect (the sound passes through unchanged) |
| Controls | Scene (Scope, Bars, Ridges), Gain (-12 to +24 dB, the picture only), Decay (0 to 100 %) |
| Push bank | Main: Scene, Gain, Decay on encoders 1-3, saved inside the device; encoders 4-8 are left empty for the picture |
| Needs | Live 13 public beta, Max 9.2.x, Push 3 (or the virtual Push). The track colour comes from Live 13's `view_state`. Not tried on Live 12. |
| Files | `SoundPictures.amxd` (the device), `sound-pictures.js` (everything Push-related, one script) |

## How it works

Think of the Push screen as a shop window. Live paints a label, a number and a dial on the glass for each encoder that has a parameter. A device can hang a poster behind the glass with `live.push`, but Live's paint stays on top. SoundPictures puts its three controls on the first three encoders and leaves the other five empty, so the right-hand five columns of glass are clean: the picture lives there, between Live's top row (the devices on the track) and its bottom row (the tracks).

The device listens like a microphone clipped to the track. Thirty times a second it takes the last moment of sound and draws it, in the track's own colour, on a black ground:

- Scope shows the shape of the wave itself, like an oscilloscope. Each trace starts where the wave crosses zero going up, so a held note stands still instead of sliding. Decay leaves fading copies of the last few traces behind the newest one.
- Bars (a spectrum) splits the sound into 48 bands from low to high, like the graphic equaliser on an old hi-fi, and draws a bar for each. A grey line marks each band's recent peak and sinks slowly.
- Ridges (a ridgeline) keeps the last 16 spectra and stacks them from front to back, like a mountain range seen from a plane: the newest line in front, the older ones higher, narrower and darker behind it.

Gain only changes the picture: raise it when quiet sound draws too small. Nothing the device does changes what you hear.

## The script, step by step

`sound-pictures.js` reads top to bottom:

1. The patch hands the script the audio: `plugin~` -> `+~` -> `*~ 0.5` (left and right summed to mono) -> `jit.catch~ @mode 0`. A `qmetro 33` bangs `jit.catch~`, which then outputs every sample since the last bang as a one-row matrix. Bang it from its own clock, not from the script: a bang sent by the script from inside its own matrix handler gave flat output in the earlier bench.
2. `jit_matrix()` copies the samples into a ring buffer of the newest 4096. In v8 a one-row matrix reports `dim` as a plain number, not a list: read it as `Number([].concat(m.dim)[0])`. After about 2 s of silence it stops asking for new pictures.
3. `captureTrace()` and `drawScope()` draw the waveform from an upward zero crossing, with up to six darker older traces (Decay) and a soft glow under the newest.
4. `fft()` and `analyse()` run a 2048-point FFT with a Hann window and fold it into 96 bands spaced evenly in pitch. Bands narrower than one FFT bin (the lowest ones) read between the two nearest bins, or they would show as flat steps. Levels are in dB below a full-scale sine, tilted by 3 dB per octave so music reads level across the picture, and fall back at a rate set by Decay.
5. `drawSpectrum()` draws 48 bars (two bands each) and their peak lines; `drawRidgeline()` draws the last 16 spectra back to front, each filled with black before it is stroked so nearer ridges hide the ones behind.
6. `compose()` paints an opaque black ground over its area first: the Push shows any pixel with alpha above 0 at full colour, so anti-aliased lines on a transparent ground would turn into hard blocks. Everything outside the area stays transparent, so Live's rows and encoders 1-3 show.
7. The picture clock sends at most 30 pictures a second (the Push shows no more), makes a new one only when new sound or a control change arrived, and resends the last one every 200 ms at rest (the screen blanks if pictures stop).
8. `findPush()` finds the Push 3 by its id, never its position (Live 13 lists it at position 0 with id -1).
9. `poll` runs every 250 ms: it reads the surface's `view_device` to know whether the Push shows this device (the picture is drawn only then), and `view_state` `TrackColor` (`{red, green, blue, alpha}`, 0-255), the exact colour the Push draws for the track, which the user can change on the Push itself. It reads instead of observing: an observer on `view_device` set right after the device loaded was moved to another id by Live a moment later and never fired again (Live 13.0b28), so the picture stayed off until the script reloaded.
10. `writebanks()` is a build helper: run it once with the device open in Live's Max editor, then save the device there, so the bank is stored in the `.amxd`.

Test outside Live: send the script `demo` (a two-tone test signal) and `snap <path.png>` to write the current picture to a PNG.

## Limitations

- The Scene items are short on purpose: the Push cuts a menu value at its column edge ("Spectrum" showed as "Spectru", "Ridgeline" as "Ridgelin").
- A loud signal at high Gain is clipped at the picture's edge in Scope.

- One view: the picture is the same whether the device is focused or not (checked on the virtual Push), and stays in the band between Live's rows.
- Mono: the picture shows left and right summed.
- No frequency or level labels: the bands span about 30 Hz to 20 kHz at 44.1 or 48 kHz.
- Checked on the virtual Push only, not on a real Push 3 or Push 3 standalone.
