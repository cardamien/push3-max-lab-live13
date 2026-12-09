# Screen drawing and Max for Live: Live 12.4.16 vs 13.0b25 (static study)

live_build: 13.0b25 vs 12.4.16 | date: 2026-11-10 | method: files only (strings, symbol lists, plist diffs), nothing run | status: docs-only until probed on the virtual Push
Source: a first file-only pass; items marked [rechecked] were re-run a second time.

## Answer
- The `live.push` route to the screen did not change: a `jit_matrix` frame goes into the same realtime image channel; the four channels (RTC_Image, Waveform, Playhead, CountIn) and the 960x160 USB protocol look unchanged.
- New in Live 13: a layer that lets a Max device control how Push draws its parameters (see below). Unconfirmed until run.
- The release notes say nothing about the Push display, `live.push` or screen drawing for Max for Live. Only Max for Live API item: `midi_clip_type`. Max updated to 9.2.0. See Ableton's [Live 13 beta](https://www.ableton.com/en/release-notes/live-13-beta/) and [Push 13 beta](https://www.ableton.com/en/release-notes/push-13-beta/) release notes.

## Findings
- Bundled Max: 9.1.5 (3db35fa476d) in Live 12, 9.2.0 (e9c80e453de) in Live 13 [rechecked, plist].
- Live 12's bundled `live.push` has no `jit_matrix`, `drawpushscreen` or `push_display_frame` symbols; Live 13's bundled one has them. Live prefs in all three versions point at /Applications/Max.app (9.2.0), which would explain why Live 12 tests worked. Not checked which Max Live loaded.
- `live.push` refpage and help file identical in both.
- Live 13 LOM: three new `ControlSurfaceProxy` properties, `view_device`, `view_state`, `request_view_state_change`, with help text saying Push uses a JSON string, exposed in Max as a dictionary. In the Live binary 'view_state' strings: 0 in Live 12, 22 in Live 13 [rechecked]. Names and help text only.
- Other Max changes: V8 engine string 10.1.69 -> 14.6.206 (v8.mxo 50 MB -> 159 MB; from a strings match); live.dial "Free" appearance; new jit.web, dspstress~, sysaudio.
- Legacy Push 2: the in-app Push 2 script is gone from Live 13; the release notes also remove the -Push2UseLegacyScript option.

## Inferred (not proven)
A Max device may read `view_state` and send `request_view_state_change` through the LOM to hide labels, dials or values per encoder, leaving more room for a `live.push` picture.

## Probe next (virtual Push, Live 13)
1. In v8: LiveAPI on the Push 3 control surface; get `view_state` and `view_device`; check dictionary vs JSON text.
2. Call `request_view_state_change` with eight-entry None lists; capture frames; compare with the Live 12 screen map.
3. Check it only acts while the device is the one Push shows.
4. Re-measure the 30 pictures per second cap and the black tabs under Live 13.

## Not checked
Runtime behaviour of everything above; which Max Live loads; how Max turns view_state into a dictionary.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
