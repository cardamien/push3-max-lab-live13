# Drawing on the Push 3 screen from Max for Live

A Max for Live device can paint its own picture on the Push 3 screen while Live keeps its labels, values and dials on top: like hanging a poster behind a shop window that already has the shop's name painted on the glass. The device draws into a 960 x 160 Jitter matrix and hands it to `live.push` with the `jit_matrix` message, which is not on the object's reference page.

**Requirement: Live 13 public beta, Max 9.2.x and the Push 3 beta firmware.** The first route was found on Live 12.4.15 with a separately installed Max 9.2 (section "Live 12.4.15: the first route"); Live 13 adds the calls that hide Live's dials and read the Push's colours (`controls-and-live-api.md`). Ableton's own example is Looplet (`../studies/2026-11-17-looplet.md`).

Read in this order: the Live 13 screen guide (what works, how, examples), then the findings list for specific rules, then the Live 12 section for the original measurements. Devices: `../devices/` (viz-probe, stress-test, orbit-demo, icon-test, limits-bench, face-bench, extras-bench, media-bench, route-bench, jit-*).

## How do I...

| Task | Go to |
|---|---|
| Get my first picture onto the Push screen | [1. Getting a picture onto the screen](#1-getting-a-picture-onto-the-screen) |
| Know which part of the screen I can draw on | [Push 3 screen: where a device picture fits, frame format and rate, blanking, and track colours](#push-3-screen-where-a-device-picture-fits-frame-format-and-rate-blanking-and-track-colours) |
| Stop small text and circles looking blocky | [Push 3 screen ignores partial alpha: paint black behind anti-aliased shapes and text](#push-3-screen-ignores-partial-alpha-paint-black-behind-anti-aliased-shapes-and-text) |
| Pick the fastest drawing route | [Push 3 screen rendering route: v8 MGraphics is the fastest measured conversion path](#push-3-screen-rendering-route-v8-mgraphics-is-the-fastest-measured-conversion-path) |
| Keep CPU low | [Cache static Push layers; a full face costs 11-13 ms per redraw against 1.2-1.9 ms cached](#cache-static-push-layers-a-full-face-costs-11-13-ms-per-redraw-against-12-19-ms-cached) |
| Budget CPU for an animated picture | [CPU budget for an animated Push 3 screen picture: about 14% of a core while animating, about 3% idle](#cpu-budget-for-an-animated-push-3-screen-picture-about-14-of-a-core-while-animating-about-3-idle) |
| Know what Live always draws on top | [Live owns the top layer of the Push 3 screen: mode pages and readouts cannot be covered](#live-owns-the-top-layer-of-the-push-3-screen-mode-pages-and-readouts-cannot-be-covered) |
| Clear my picture when my device is not shown | [Live clears a Push 3 device picture on its own when the view moves to another device](#live-clears-a-push-3-device-picture-on-its-own-when-the-view-moves-to-another-device) |
| Use fonts that match the Push | [Ableton Sans faces that best match Push 3 screen text when drawn from Max MGraphics](#ableton-sans-faces-that-best-match-push-3-screen-text-when-drawn-from-max-mgraphics) |
| Draw 3D or GPU pictures | [3. GPU pictures: the readback route](#3-gpu-pictures-the-readback-route) |
| Hide Live's dials under my picture | [Worked example in the controls guide](controls-and-live-api.md#worked-example-hide-lives-drawing-on-encoder-3-only) |

## At a glance

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists; **inferred** = concluded from other findings or from reading, not run. "not stated" means the evidence does not name a version; the work was done from 2026-11-12 to 2026-12-02, mostly on Live 13 beta. Push "virtual" means Live's own Push software driving the [virtual Push](https://github.com/cardamien/virtual-push), not the hardware.

| Finding | Live | Push | Recorded | Confidence |
|---|---|---|---|---|
| [A drawn Push 3 picture survives unsent, so periodic resends are overhead until a test proves otherwise](#a-drawn-push-3-picture-survives-unsent-so-periodic-resends-are-overhead-until-a-test-proves-otherwise) | not stated | not stated | 2026-11-18 | observed |
| [A failing Push custom screen floods the Push log with repeated messages](#a-failing-push-custom-screen-floods-the-push-log-with-repeated-messages) | not stated | not stated | 2026-11-15 | observed |
| [Ableton Sans faces that best match Push 3 screen text when drawn from Max MGraphics](#ableton-sans-faces-that-best-match-push-3-screen-text-when-drawn-from-max-mgraphics) | 12.4.16, 13.0b25 | not stated | 2026-11-11 | tested |
| [Bracket canvas translate calls in save/restore so drawing state does not leak](#bracket-canvas-translate-calls-in-saverestore-so-drawing-state-does-not-leak) | not stated | not stated | 2026-11-26 | observed |
| [Browser or canvas face costs far less CPU than a Max repaint loop for a busy screen](#browser-or-canvas-face-costs-far-less-cpu-than-a-max-repaint-loop-for-a-busy-screen) | not stated | not stated | 2026-11-12 | tested |
| [Cache static Push layers; a full face costs 11-13 ms per redraw against 1.2-1.9 ms cached](#cache-static-push-layers-a-full-face-costs-11-13-ms-per-redraw-against-12-19-ms-cached) | not stated | not stated | 2026-11-13 | tested |
| [Capture the virtual Push top face with both button rows in Push test screenshots](#capture-the-virtual-push-top-face-with-both-button-rows-in-push-test-screenshots) | not stated | virtual | 2026-11-17 | observed |
| [Centre an algorithm drawing in the space left of a fixed operator number](#centre-an-algorithm-drawing-in-the-space-left-of-a-fixed-operator-number) | not stated | not stated | 2026-11-16 | observed |
| [Check the device's own paint code before blaming a face preview fault](#check-the-devices-own-paint-code-before-blaming-a-face-preview-fault) | not stated | not stated | 2026-11-21 | observed |
| [CPU budget for an animated Push 3 screen picture: about 14% of a core while animating, about 3% idle](#cpu-budget-for-an-animated-push-3-screen-picture-about-14-of-a-core-while-animating-about-3-idle) | not stated | not stated | 2026-11-18 | tested |
| [Custom Push 3 screen pictures from a Max for Live device: live.push jit_matrix, rate cap, screen map and host-pull mechanism](#custom-push-3-screen-pictures-from-a-max-for-live-device-livepush-jit_matrix-rate-cap-screen-map-and-host-pull-mechanism) | 12.4.15, 13.0b25 | virtual, standalone, tethered | 2026-11-04 | tested |
| [Derive dim and secondary colours as palette colours over the background at a stated opacity](#derive-dim-and-secondary-colours-as-palette-colours-over-the-background-at-a-stated-opacity) | not stated | not stated | 2026-11-21 | tested |
| [Draw 0-7 parameters as a seven-segment stepped bar like the velocity display](#draw-0-7-parameters-as-a-seven-segment-stepped-bar-like-the-velocity-display) | not stated | not stated | 2026-11-14 | observed |
| [Draw a blend parameter's resulting waveform in the Push encoder column instead of a dial](#draw-a-blend-parameters-resulting-waveform-in-the-push-encoder-column-instead-of-a-dial) | not stated | not stated | 2026-11-17 | tested |
| [Draw a synced LFO wave once instead of re-anchoring it to engine phase every frame](#draw-a-synced-lfo-wave-once-instead-of-re-anchoring-it-to-engine-phase-every-frame) | not stated | not stated | 2026-11-21 | tested |
| [Draw all 32 FM algorithms in one fixed box and verify each layout against the operator wiring](#draw-all-32-fm-algorithms-in-one-fixed-box-and-verify-each-layout-against-the-operator-wiring) | not stated | not stated | 2026-11-14 | tested |
| [Draw no dotted border around face previews; modules are separate panels with a gap](#draw-no-dotted-border-around-face-previews-modules-are-separate-panels-with-a-gap) | not stated | not stated | 2026-11-21 | observed |
| [Draw operator wires grey and brightening toward the target, with no arrowhead](#draw-operator-wires-grey-and-brightening-toward-the-target-with-no-arrowhead) | not stated | not stated | 2026-11-21 | tested |
| [Draw patch face dots at full palette grey, not at 60 percent](#draw-patch-face-dots-at-full-palette-grey-not-at-60-percent) | not stated | not stated | 2026-11-21 | observed |
| [Draw shared-parameter and routing links as explicit connector lines on the face](#draw-shared-parameter-and-routing-links-as-explicit-connector-lines-on-the-face) | not stated | not stated | 2026-11-25 | observed |
| [Drive a jit.gl.model bone from a knob with nodebind and jit.anim.node](#drive-a-jitglmodel-bone-from-a-knob-with-nodebind-and-jitanimnode) | 13.0b25 | virtual | 2026-11-11 | observed |
| [Exercise a Push screen headlessly when the harness does not reach it](#exercise-a-push-screen-headlessly-when-the-harness-does-not-reach-it) | not stated | not stated | 2026-11-14 | tested |
| [Fit a painter's content inside its box, because a Max painter cannot draw outside it](#fit-a-painters-content-inside-its-box-because-a-max-painter-cannot-draw-outside-it) | not stated | not stated | 2026-12-04 | observed |
| [Follow stock Push behaviour first and tag each screen as stock, extension or departure](#follow-stock-push-behaviour-first-and-tag-each-screen-as-stock-extension-or-departure) | not stated | not stated | 2026-11-16 | observed |
| [Forward a captured screen frame only when its pixels change](#forward-a-captured-screen-frame-only-when-its-pixels-change) | not stated | not stated | 2026-11-12 | tested |
| [Give an eight-encoder section its own Push 3 screen](#give-an-eight-encoder-section-its-own-push-3-screen) | not stated | not stated | 2026-11-14 | observed |
| [Give each Push 3 screen button a single role](#give-each-push-3-screen-button-a-single-role) | not stated | not stated | 2026-11-15 | observed |
| [GPU jit.world scenes in Live: a bloom pass or late enablement stops frame output](#gpu-jitworld-scenes-in-live-a-bloom-pass-or-late-enablement-stops-frame-output) | not stated | not stated | 2026-11-12 | tested |
| [jit.geom chains only compute while their bound jit.world is enabled](#jitgeom-chains-only-compute-while-their-bound-jitworld-is-enabled) | 13.0b25 | not stated | 2026-11-11 | inferred |
| [jit.web in matrix mode outputs nothing itself; the page must push pixels with setJitterMatrix](#jitweb-in-matrix-mode-outputs-nothing-itself-the-page-must-push-pixels-with-setjittermatrix) | not stated | not stated | 2026-11-12 | tested |
| [Keep LFO visualisations a still picture instead of a travelling light](#keep-lfo-visualisations-a-still-picture-instead-of-a-travelling-light) | not stated | not stated | 2026-11-21 | observed |
| [Lay out Push faces across the full 960 px width with a 4 px margin and overlay labels](#lay-out-push-faces-across-the-full-960-px-width-with-a-4-px-margin-and-overlay-labels) | not stated | not stated | 2026-12-04 | observed |
| [Live clears a Push 3 device picture on its own when the view moves to another device](#live-clears-a-push-3-device-picture-on-its-own-when-the-view-moves-to-another-device) | not stated | not stated | 2026-11-18 | tested |
| [Live owns the top layer of the Push 3 screen: mode pages and readouts cannot be covered](#live-owns-the-top-layer-of-the-push-3-screen-mode-pages-and-readouts-cannot-be-covered) | 13.0b25 | virtual | 2026-11-12 | inferred |
| [Live's track tab stays drawn over an unfocused Push 3 device picture](#lives-track-tab-stays-drawn-over-an-unfocused-push-3-device-picture) | not stated | not stated | 2026-11-13 | tested |
| [Max sees only OS-installed fonts and fonts in a Max package's fonts folder, never a device's own folder](#max-sees-only-os-installed-fonts-and-fonts-in-a-max-packages-fonts-folder-never-a-devices-own-folder) | not stated | not stated | 2026-11-18 | inferred |
| [Measure frame-change rates from raw captured frames, not lossy video](#measure-frame-change-rates-from-raw-captured-frames-not-lossy-video) | not stated | not stated | 2026-11-12 | tested |
| [Measure Push screen margins on the rendered frame, not in the drawing code](#measure-push-screen-margins-on-the-rendered-frame-not-in-the-drawing-code) | not stated | not stated | 2026-11-16 | tested |
| [Mirror the Live panel on the Push home screen: encoders 1-2 for algorithm and feedback, 3-8 per operator](#mirror-the-live-panel-on-the-push-home-screen-encoders-1-2-for-algorithm-and-feedback-3-8-per-operator) | not stated | not stated | 2026-11-14 | tested |
| [Name every knob in all view states, including framed left-side sections](#name-every-knob-in-all-view-states-including-framed-left-side-sections) | not stated | not stated | 2026-11-22 | observed |
| [Never draw a single near-closed SVG arc; split it, because rounded caps push it off-centre](#never-draw-a-single-near-closed-svg-arc-split-it-because-rounded-caps-push-it-off-centre) | not stated | not stated | 2026-12-04 | observed |
| [Never stretch envelope or key-scaling graphics; reuse the drawing at one uniform scale factor](#never-stretch-envelope-or-key-scaling-graphics-reuse-the-drawing-at-one-uniform-scale-factor) | not stated | not stated | 2026-11-16 | observed |
| [Paint Push knob rings with live_dial_fg because Live 13's live_dial_bg is transparent](#paint-push-knob-rings-with-live_dial_fg-because-live-13s-live_dial_bg-is-transparent) | not stated | not stated | 2026-11-13 | tested |
| [Per-voice LFO visualisations freeze when no note is held](#per-voice-lfo-visualisations-freeze-when-no-note-is-held) | not stated | not stated | 2026-12-04 | observed |
| [Porting a face's gestures: reuse the original drawing code and prove byte-identical MIDI output](#porting-a-faces-gestures-reuse-the-original-drawing-code-and-prove-byte-identical-midi-output) | not stated | not stated | 2026-11-12 | tested |
| [Push 3 browser layout grid: 121 px columns from x 14, 20 px rows from y 54, baselines 14 and 154](#push-3-browser-layout-grid-121-px-columns-from-x-14-20-px-rows-from-y-54-baselines-14-and-154) | not stated | not stated | 2026-11-13 | tested |
| [Push 3 button glow: dim grey 64/255 does not render on the virtual face](#push-3-button-glow-dim-grey-64255-does-not-render-on-the-virtual-face) | not stated | not stated | 2026-11-15 | observed |
| [Push 3 display-button labels can be repainted, but their Live actions cannot be changed](#push-3-display-button-labels-can-be-repainted-but-their-live-actions-cannot-be-changed) | 13.0b25 | virtual | 2026-11-12 | observed |
| [Push 3 face composition: one shared drawing band, one extras line, sections on the 121 px grid](#push-3-face-composition-one-shared-drawing-band-one-extras-line-sections-on-the-121-px-grid) | not stated | not stated | 2026-11-14 | tested |
| [Push 3 jack pitch ranges 10.3-22.7 px, so a 13 px selection ring reads without zooming](#push-3-jack-pitch-ranges-103-227-px-so-a-13-px-selection-ring-reads-without-zooming) | not stated | tethered | 2026-11-13 | tested |
| [Push 3 pads, MPE, XYZ, Rhythm Generator and LED colour: what Live and the hardware do (virtual Push findings)](#push-3-pads-mpe-xyz-rhythm-generator-and-led-colour-what-live-and-the-hardware-do-virtual-push-findings) | not stated | virtual | 2026-11-04 | tested |
| [Push 3 parameter cell geometry: 21 px dial radius, 300-degree arc, y bands and 121 px column pitch](#push-3-parameter-cell-geometry-21-px-dial-radius-300-degree-arc-y-bands-and-121-px-column-pitch) | not stated | not stated | 2026-11-12 | tested |
| [Push 3 screen curves: draw on one pixel row or they read one pixel thick](#push-3-screen-curves-draw-on-one-pixel-row-or-they-read-one-pixel-thick) | not stated | not stated | 2026-11-12 | tested |
| [Push 3 screen height fits about six 20 px rows, so eight jacks need scrolling or a zoomed view](#push-3-screen-height-fits-about-six-20-px-rows-so-eight-jacks-need-scrolling-or-a-zoomed-view) | not stated | not stated | 2026-11-13 | observed |
| [Push 3 screen ignores partial alpha: paint black behind anti-aliased shapes and text](#push-3-screen-ignores-partial-alpha-paint-black-behind-anti-aliased-shapes-and-text) | 13.0b25 | virtual, tethered | 2026-11-16 | observed |
| [Push 3 screen rendering route: v8 MGraphics is the fastest measured conversion path](#push-3-screen-rendering-route-v8-mgraphics-is-the-fastest-measured-conversion-path) | not stated | standalone | 2026-11-12 | tested |
| [Push 3 screen: grow primary pictograms and shrink auxiliary indicators to fill space](#push-3-screen-grow-primary-pictograms-and-shrink-auxiliary-indicators-to-fill-space) | not stated | not stated | 2026-11-13 | observed |
| [Push 3 screen: outline sections with the jog wheel instead of labels](#push-3-screen-outline-sections-with-the-jog-wheel-instead-of-labels) | not stated | not stated | 2026-11-13 | observed |
| [Push 3 screen: show encoder values only while touched to free space for pictograms](#push-3-screen-show-encoder-values-only-while-touched-to-free-space-for-pictograms) | not stated | not stated | 2026-11-13 | observed |
| [Push 3 screen: where a device picture fits, frame format and rate, blanking, and track colours](#push-3-screen-where-a-device-picture-fits-frame-format-and-rate-blanking-and-track-colours) | 12.4.15, 13.0b25 | virtual, tethered | 2026-11-04 | tested |
| [Push 3 screens omit gesture hints and follow Ableton's own navigation UX](#push-3-screens-omit-gesture-hints-and-follow-abletons-own-navigation-ux) | not stated | not stated | 2026-11-13 | observed |
| [Push 3 standalone planning constraints: v8ui does not render and a screen-grab route has nothing to copy](#push-3-standalone-planning-constraints-v8ui-does-not-render-and-a-screen-grab-route-has-nothing-to-copy) | not stated | standalone, tethered | 2026-11-04 | observed |
| [Push 3 stock overlay dims with a per-row black gradient over y 0-140](#push-3-stock-overlay-dims-with-a-per-row-black-gradient-over-y-0-140) | not stated | not stated | 2026-11-12 | tested |
| [Push 3 stock overlay page dots: 6x6 selected, 4x4 at 47.5% otherwise, over y 132-137](#push-3-stock-overlay-page-dots-6x6-selected-4x4-at-475-otherwise-over-y-132-137) | not stated | not stated | 2026-11-12 | tested |
| [Push 3 stock overlay timing: one frame after touch, 8-step fade after release](#push-3-stock-overlay-timing-one-frame-after-touch-8-step-fade-after-release) | not stated | not stated | 2026-11-12 | tested |
| [Push 3 upper-button LEDs accept only a fixed palette; map accents to the nearest colour](#push-3-upper-button-leds-accept-only-a-fixed-palette-map-accents-to-the-nearest-colour) | not stated | not stated | 2026-11-15 | tested |
| [Push 3: a device-drawn knob picture lands one pull cycle after Live's own dial](#push-3-a-device-drawn-knob-picture-lands-one-pull-cycle-after-lives-own-dial) | not stated | not stated | 2026-11-12 | tested |
| [Redraw controls larger instead of optically zooming a full-height Push region](#redraw-controls-larger-instead-of-optically-zooming-a-full-height-push-region) | not stated | not stated | 2026-11-13 | observed |
| [Redraw vendor diagrams as live drawings instead of copying printed artwork](#redraw-vendor-diagrams-as-live-drawings-instead-of-copying-printed-artwork) | not stated | not stated | 2026-11-13 | observed |
| [Remove duplicated information from a Push 3 screen](#remove-duplicated-information-from-a-push-3-screen) | not stated | not stated | 2026-11-15 | observed |
| [Render audio-rate modulation as a min/max band instead of a moving point](#render-audio-rate-modulation-as-a-minmax-band-instead-of-a-moving-point) | not stated | not stated | 2026-12-04 | observed |
| [Reuse Ableton's own stock SVGs instead of hand-drawing icons from captures](#reuse-abletons-own-stock-svgs-instead-of-hand-drawing-icons-from-captures) | not stated | not stated | 2026-11-25 | tested |
| [Rule out partial-alpha handling before concluding small round elements cannot be drawn on Push](#rule-out-partial-alpha-handling-before-concluding-small-round-elements-cannot-be-drawn-on-push) | not stated | not stated | 2026-11-17 | tested |
| [Run a rendered-frame margin checker on every focused Push mock](#run-a-rendered-frame-margin-checker-on-every-focused-push-mock) | not stated | not stated | 2026-11-16 | tested |
| [Scaling a wide desktop panel to the Push screen height leaves large side margins and tiny text](#scaling-a-wide-desktop-panel-to-the-push-screen-height-leaves-large-side-margins-and-tiny-text) | not stated | not stated | 2026-11-13 | observed |
| [Share one face-drawing module between the Push wrapper and the Live panel wrapper](#share-one-face-drawing-module-between-the-push-wrapper-and-the-live-panel-wrapper) | not stated | not stated | 2026-11-14 | tested |
| [Show Push screens at the native 960 x 160 size, as whole-pixel enlargements or at true physical size](#show-push-screens-at-the-native-960-x-160-size-as-whole-pixel-enlargements-or-at-true-physical-size) | not stated | not stated | 2026-12-04 | observed |
| [Source Push's colour table from the canonical theme file instead of retyping it](#source-pushs-colour-table-from-the-canonical-theme-file-instead-of-retyping-it) | not stated | not stated | 2026-11-13 | tested |
| [Stack rows above and below inside small screens instead of laying everything side by side](#stack-rows-above-and-below-inside-small-screens-instead-of-laying-everything-side-by-side) | not stated | not stated | 2026-11-23 | observed |
| [Stub the v8ui globals to run real device drawing code outside Max](#stub-the-v8ui-globals-to-run-real-device-drawing-code-outside-max) | not stated | not stated | 2026-11-26 | tested |
| [Supersample only pictures that are drawn larger and shrunk; draw native-size views at 1x](#supersample-only-pictures-that-are-drawn-larger-and-shrunk-draw-native-size-views-at-1x) | not stated | not stated | 2026-12-04 | tested |
| [Throttle a Push screen query that costs milliseconds to once per 250 ms](#throttle-a-push-screen-query-that-costs-milliseconds-to-once-per-250-ms) | not stated | not stated | 2026-12-04 | tested |
| [Treat virtual-Push screen and timing results as provisional until re-checked on real hardware](#treat-virtual-push-screen-and-timing-results-as-provisional-until-re-checked-on-real-hardware) | 13.0b25 | virtual, standalone, tethered | 2026-11-12 | observed |
| [Use the device's own palette on Push instead of the Live track colour](#use-the-devices-own-palette-on-push-instead-of-the-live-track-colour) | not stated | not stated | 2026-11-16 | observed |
| [v8 display objects return no pixels, so share state and drawing code instead of copying the screen](#v8-display-objects-return-no-pixels-so-share-state-and-drawing-code-instead-of-copying-the-screen) | not stated | not stated | 2026-11-13 | inferred |
| [Voice-global parameters belong on the voice screen, not on per-operator controls](#voice-global-parameters-belong-on-the-voice-screen-not-on-per-operator-controls) | not stated | not stated | 2026-11-14 | observed |
| [Write flats and sharps in ASCII or draw them because Ableton Sans has no music glyphs](#write-flats-and-sharps-in-ascii-or-draw-them-because-ableton-sans-has-no-music-glyphs) | not stated | not stated | 2026-12-04 | tested |
| [Zoom a control page to fill the Push screen instead of squeezing a whole panel into the strip](#zoom-a-control-page-to-fill-the-push-screen-instead-of-squeezing-a-whole-panel-into-the-strip) | not stated | not stated | 2026-12-04 | tested |

## Live 13: the screen guide (2026-11-11)

live_build: 13.0b25 (bundled Max 9.2.0) | push_fw: virtual | date: 2026-11-11 | status: new (every claim below was run in Live on the virtual Push unless marked) | devices: limits-bench (removed 2026-11-27), JitSweep, FaceBench, ExtrasBench, MediaBench, RouteBench | evidence: ../evidence/live13-campaign, ../evidence/live13-mediabench, ../evidence/live13-routebench | results: ../data/jitter-on-push/sweep-*.csv

This is the reference for the six test groups of the 2026-11-11 campaign: screen limits, GPU effects, matrix objects, sound-driven pictures, interaction, and jit.geom. The studies `../studies/2026-11-11-jitter-scenes-on-push.md`, `../studies/2026-11-11-readback-routes.md` and `../studies/2026-11-11-video-3d-geometry-face.md` hold the detail of the earlier probes; this section supersedes their open items.

### How it works (for a musician)

Think of the Push screen as a small shop window, 960 by 160 pixels, that Live lends to whichever device you are looking at. A Max for Live device paints a picture in memory, a strip of tiny coloured tiles, and hands it to `live.push`, which puts it in the window. Live then writes its own labels (parameter names, values, track names along the bottom) on the glass in front of your picture.

The window refreshes about 30 times a second at most. Painting faster does not make it smoother, it only makes the computer work harder. Colours are slightly coarser than on a computer screen (65,536 colours instead of 16 million), which shows as visible bands in very smooth gradients unless you add a little fine-grained noise.

Pictures can come from two kinds of painters. The CPU painter (plain drawing commands, like a pen on paper) is simple and good for text, meters and knobs. The GPU painter (the graphics card, through Jitter's 3D world) can draw 3D models, video, glow and shader effects, but its picture lives on the graphics card and has to be copied back into memory before the Push can show it.

### What works, at a glance

| Want | Works in Live 13 | How (section) | Example device | Evidence |
|---|---|---|---|---|
| Any picture from a script | yes | `live.push` + 4-plane char matrix 960x160 (1) | LimitsBench | frames/lb_*.png |
| Up to 30 pictures a second | yes, hard ceiling | send at 30 Hz or less (2) | LimitsBench | results in section 2 |
| Smooth gradients | yes with dither | 4x4 ordered dither (2) | LimitsBench | frames/lb_ramp.png |
| Text | yes | MGraphics, 9 px and up (2) | LimitsBench | frames/lb_text.png |
| Transparency over Live's view | no (on/off only) | alpha 0 or opaque (2) | LimitsBench | frames/lb_alpha.png |
| 3D scenes | yes | node capture + tex2mat + frustum camera (3) | RouteBench, MediaBench | readback-routes, video-3d-geometry-face studies |
| Shader effects (jit.gl.pix) | yes | flip y in the shader (4) | FaceBench | frames/facebench.png |
| jit.fx effects | 76 of 83 | GPU route (4) | JitSweep | sweep-gallery.md |
| Glow | blur + add only | `jit.fx.cf.gaussian` + `jit.fx.co.additive` (4) | ExtrasBench | frames/glow_*.png |
| Matrix (CPU) effects | yes, most | matrix route (5) | JitSweep | sweep-gallery.md |
| Oscilloscope, spectrum, ridgeline | yes | `jit.catch~` + v8 ring buffer (6) | ExtrasBench | video/audio_*.mp4 |
| Names on encoder touch | yes | poll `view_state` EncodersTouched (7) | ExtrasBench | video/touch_names_60fps.mp4 |
| Pads and touch strip | yes | MIDI into the instrument (7) | ExtrasBench | video/pads_60fps.mp4 |
| Camera orbit on a knob | yes | camera position from a dial (7) | ExtrasBench | video/orbit_60fps.mp4 |
| Video | yes | `jit.movie` matrix or texture (8) | MediaBench | video-3d-geometry-face study |
| Animated 3D model on a knob | yes | `nodebind` a bone (8) | MediaBench | video-3d-geometry-face study |
| A drawn face with expressions | yes | raymarched SDF in jit.gl.pix (8) | FaceBench | video/face_sdf_60fps.mp4 |
| jit.geom deformations | yes, with a rule | keep the geometry clock world running (9) | MediaBench | not published (shows a Max example model) |
| `jit.gl.pass` bloom | no | nothing reaches the Push (4) | ExtrasBench | frames/glow_bloom_pass.png |

### 1. Getting a picture onto the screen

```
[v8 script] --jit_matrix name--> [live.push]
```

- `live.push` takes `jit_matrix <name>`: a 4-plane `char` matrix, 960x160, planes ARGB.
- Create the named matrix before you write into it: `const mat = new JitterMatrix(NAME, 4, "char", 960, 160);`. `new Image(mg).tonamedmatrix(NAME)` into a name that does not exist yet draws nothing (ExtrasBench v1 showed a blank screen until this line was added).
- Use a unique name per device instance (`exb_${Math.floor(Math.random() * 1e6)}`), so two copies of a device do not share a picture.
- Fast CPU drawing: fill a `Uint8Array(960*160*4)` and `mat.copyarraytomatrix(px)` (LimitsBench). Drawing with shapes and text: `MGraphics` then `new Image(mg).tonamedmatrix(NAME)` (ExtrasBench).
- The Push shows the device that is in focus (`live_set view select_device`).

### 2. Screen limits (measured, LimitsBench)

| Measure | Result |
|---|---|
| Distinct pictures per second | about 30 maximum. Sent at 5/10/15/20/25 -> shown 5.2/10.2/15.2/20.5/25.5; sent at 30, 40, 60, 90, 120 -> 29.2, 29.0, 30.0, 29.5, 29.5 |
| Cost of sending faster | Live CPU (whole process) 57.0% at 5/s, 62.0% at 30/s, 66.3% at 60/s, 82.7% at 120/s: no gain above 30, only cost |
| Encoder turn -> device picture | 107.8 ms median (98.3-124.7, 20 trials) |
| Live API set -> device picture | 113.7 ms median (88.6-147.0) |
| Encoder turn -> Live's own value | 51.5 ms median (32.6-68.5) |
| Colour depth | 16-bit RGB565: 32 levels of red and blue, 64 of green. A grey ramp shows 64 steps with a green tint on alternate steps |
| Dither | 4x4 ordered (Bayer) dither sized to one RGB565 step: grey ramp 123 distinct values instead of 64, dark ramp 33 instead of 17 |
| Alpha | 0 = Live's own background shows; any value 1 to 255 = fully opaque. No blending |
| Live's overlay | parameter names, values, dial arcs and the bottom 20 px track row are drawn on top of the device picture whatever its alpha |
| Text | Ableton Sans Medium, Small, Light, Lato, Arial and Menlo all render through MGraphics in Live's Max; legible from 9 px, 8 px marginal |

How to use it:
- Run the drawing clock at 30 Hz (`Task.interval = 33`). For a meter that follows audio this is the right rate; for a static page redraw only on change.
- A device picture follows a knob about 56 ms later than Live's own value display. Draw values that must feel instant (a dial position) as Live's own parameters, not in the picture.
- Keep important content out of the bottom 20 px and away from where Live writes names and values, or hide Live's overlay with `request_view_state_change` (`../tools/capture/hidelabels.sh`).

### 3. GPU pictures: the readback route

Use one route, the clean one from `../studies/2026-11-11-readback-routes.md`:

```
[jit.world ctx @visible 0 @dim 960 160 @output_matrix 0 @enable 1 @erase_color 0 0 0 1]
[jit.gl.node ctx @capture 1 @dim 960 160 @erase_color 0 0 0 1 @name nd]   (objects draw to "nd")
[jit.gl.camera nd @projection_mode frustum @frustum -0.2485 0.2485 -0.0414 0.0414 0.1 100]
[jit.gl.node] -> [jit.gl.tex2mat 960 160] -> [v8] -> [live.push]
```

- The frustum camera is required for a 6:1 picture without sideways stretch (the projection otherwise follows the hidden world window, 640x477).
- `jit.world @output_matrix 1` and `jit.gl.asyncread` also produce frames but show overlapping copies of moving objects (`../studies/2026-11-11-readback-routes.md`).
- Live CPU: the FaceBench shader head alone took Live from 59.8% to 71.0% (one 960x160 jit.gl.pix pass at 30 Hz); other scenes were not measured one by one.

### 4. GPU effects

- `jit.gl.pix` shaders work. Their output comes back bottom-up through tex2mat: flip y inside the shader (`uy = -snorm.y`).
- GenExpr in jit.gl.pix: every function definition must come before any statement, including `Param` lines; `e` is a reserved constant (use another name).
- jit.fx (83 objects, the GPU effect family that ships with Max 9.2): 51 change the picture at their defaults, 25 more once settings are given (for example `jit.fx.cf.gaussian @amt 6`), 76 in all. Seven do not change it on the Push: `jit.fx.alphaglue`, `jit.fx.co.chromakey`, `jit.fx.co.lumakey` (their result is in the alpha plane, which the Push treats as on/off), `jit.fx.co.lighten` (two similar test cards), `jit.fx.cf.bilateral` (no setting exposed), `jit.fx.tp.delay` (too little motion in the card); `jit.fx.an.min` is an analysis reducer and gives a near-black picture. Full list with pictures: `live13-campaign/sweep-gallery.md` (screenshots removed 2026-11-27); overview: `sheet-jitfx.jpg` (screenshot removed 2026-11-27).
- Two-input effects (`jit.fx.co.*`, `jit.fx.tr.*`, `multiplex`, `concat`, `tp.warp`): feed the second texture to inlet 1.
- Glow: `jit.gl.pass @fxname bloom` on a captured node shows nothing on the Push (frames/glow_bloom_pass.png). A glow that works: node capture -> `jit.fx.cf.gaussian @amt 6` -> inlet 1 of `jit.fx.co.additive`, with the sharp capture on inlet 0, then tex2mat (frames/glow_blur_add.png; `@amount` sets the strength).

### 5. Matrix (CPU) effects

From JitSweep (83 cases plus 18 re-runs with settings, `../data/jitter-on-push/sweep-matrix-pass*.csv`, `sheet-matrix.jpg` (screenshot removed 2026-11-27)):
- Visual effects work on the 4-plane char card at 30 Hz.
- Pass-through utilities return their input by design (`jit.matrix`, `coerce`, `glue`, `change`, `thin`, `scissors`, `multiplex`, `demultiplex` and similar).
- Some need a second input or setup before they show anything: `jit.convolve` (kernel), `jit.charmap` (map), `jit.traffic` (matrix), `jit.shade`, `jit.keyscreen`; `jit.luma2ayuv` and `jit.luma2uyvy` expect a 1-plane input; `jit.bfg` needs `@basis` and `@scale`.
- `jit.roy` and `jit.reverse` gave no output in this harness (not investigated).

### 6. Sound-driven pictures (scope, spectrum, ridgeline)

```
audio --> [jit.catch~ @mode 0] <-- bang -- [qmetro 33] <-- [live.thisdevice]
             |
          jit_matrix (all samples since the last bang, about 1536 per bang)
             v
          [v8]: append to a ring buffer -> draw -> [live.push]
```

- Bang `jit.catch~` from its own `qmetro`, not from the drawing script (a script bang inside its own handler was re-entrant and gave flat output). `@mode 0` returns every sample since the last bang, so nothing is lost between frames.
- In v8, a 1-D matrix reports `dim` as a plain number: `m.dim[0]` is `undefined`. Read the length as `Number([].concat(m.dim)[0])` and copy with `m.copymatrixtoarray(new Float32Array(n))`. This was the cause of "all samples read 0".
- Spectrum: a 1024-point FFT in the script with a Hann window is enough at 30 Hz. Scale magnitudes to dB relative to a full-scale sine (peak bin = N/4 with a Hann window); for log-spaced bands narrower than one FFT bin, interpolate between the two nearest bins instead of repeating one bin, or the low end turns into flat steps.
- Ridgeline: keep the last 14 spectra, draw each as a filled black polygon with a coloured outline, back to front, so near lines hide far ones.
- Examples: `../evidence/live13-campaign/video/audio_scope_60fps.mp4`, `../evidence/live13-campaign/video/audio_spectrum_60fps.mp4`, `../evidence/live13-campaign/video/audio_ridges_60fps.mp4` (pad notes into ExtrasBench's saw synth plus a 220 + 331 Hz test tone).

### 7. Interaction

- Encoders: with no `live.banks`, the Push lists a device's parameters in alphabetical order of their names, eight per page. Plan names so the order makes sense, or define banks.
- Encoder touch: the touched state is in the Push control surface's `view_state` (`EncodersTouched`, eight booleans). Find the surface once (`live_app control_surfaces`, type or name containing "Push"), then poll `get("view_state")` (JSON) at 15 Hz; draw names only while touched (`../evidence/live13-campaign/video/touch_names_60fps.mp4`).
- Pads and touch strip: pads send notes and the strip sends pitch bend to the instrument on the selected track, so an instrument device receives them through `[midiin] -> [midiparse]` (note and pitch bend outlets). `../evidence/live13-campaign/video/pads_60fps.mp4`: rings per note, strip zooms them.
- Camera orbit on a dial: compute the camera position from the dial (`position sin(a)*d 0.6 cos(a)*d`, `lookat 0 0 0`) and send it on change (`../evidence/live13-campaign/video/orbit_60fps.mp4`).
- Drive a device from another device with `messnamed` to a `[receive]` in it, never by setting several Live parameters 30 times a second through the Live API: each set is an undo step, and eight parameters at 30 Hz stalled Live.

### 8. Video, models and faces

- Video: `jit.movie @output_texture 0` (matrix, crop a 6:1 band in the script) or `@output_texture 1` into `jit.gl.videoplane` on the node (`../studies/2026-11-11-video-3d-geometry-face.md`).
- 3D models: `jit.gl.model` with Max's bundled Collada and glTF files render and reach the Push.
- A knob that moves a model: `animrate 0`, `nodeanimenable <bone> 0`, `nodebind <bone> <jit.anim.node name>`, then rotate the `jit.anim.node`. Bone names carry a per-instance prefix (`u<number>_head`): read them from `getbonenames` at run time.
- A face with expressions: Max's models have no facial bones, so FaceBench draws a head procedurally: a raymarched signed-distance head in `jit.gl.pix` (ellipsoids and capsules joined with smooth minimum) with eight parameters (Smile, Jaw, Blink, Brow, Turn, Nod, Look, Light). It runs in Live at about 11% CPU. `../evidence/live13-campaign/video/face_sdf_60fps.mp4`, `facebench.png` (screenshot removed 2026-11-27).

### 9. jit.geom: the clock world rule

In a device with several `jit.world` objects, a jit.geom chain (`togeom` -> `subdivide` -> `twist` -> `waves` -> `tomesh` -> `jit.gl.mesh`) only updates while one particular world renders. In MediaBench that world is `mbc5`, the last world in the patch's load order, which is not the world that draws the mesh (`mbc4`). With `mbc5` disabled the mesh never changes, whatever is sent (angle changes, `bang`, `@async 0`, `cancel`, toggling `mbc4`): this was the "freeze" in `../studies/2026-11-11-video-3d-geometry-face.md`. Turning `mbc5` on flushes every pending change at once, and the mesh then follows every knob turn, including a sweep of two encoders at about 30 changes a second each.

- Rule: use one `jit.world` per device when it contains jit.geom, or keep the geometry clock world enabled whenever a geometry scene is shown. MediaBench's `setScene` now keeps `mbc5` on during the geom scene; verified from a cold device load (the recording is not published, because it shows a Max example model; frozen vs flushed: `geom_frozen*.png` (screenshot removed 2026-11-27), `geom_flushed_by_mbc5.png` (screenshot removed 2026-11-27)).
- Not effective: a context name as first argument of the jit.geom objects, and a new `jit.world` created later by script.
- Why `mbc5` and not another world is not established (it is last in load order and also holds the only `jit.anim.node`). In standalone Max a one-world patch followed 25 twist changes a second without freezing.
- Avoid `jit.geom.todict` as a probe: it crashed Max 9.2.
- `jit.geom.shape` shape names are `icosphere`, `uv_sphere`, `plane`, `cone`, `cylinder`, `torus`, `cube`, `icosahedron` (not `sphere`).

### 10. Building and testing these devices

- Parameters: `live.dial` defaults to the Int display (`_parameter_unitstyle 0`), so a 0..1 control shows 0 or 1 on the Push and in Live. Set `_parameter_unitstyle 1` (Float) and an initial value (`_parameter_initial_enable 1`, `_parameter_initial v`). All five bench devices were fixed this way on 2026-11-11.
- A v8 script reloaded by `autowatch` does not get `live.thisdevice`'s bang again: give it a one-shot `Task` that starts it, and read the dials back with `patcher.getnamed(varname).getvalueof()` (ExtrasBench).
- Live's Max may resolve a script by name from another folder; give each script version its own name (`_v4`) and retext the object box to the new file name (arguments only, not the class name).
- MediaBench has a debug hook: `dbg <js>` sent to `[receive mb_js]` evaluates code inside the device and logs the result. It is how section 9 was found without rebuilding the device each time.

### Examples (devices built for this guide; removed from the repo on 2026-11-27)

| Device | Type | Shows | Controls |
|---|---|---|---|
| LimitsBench | audio effect | frame counter, ramps, text, latency bar, alpha columns | Test, Rate, Dither, Knob |
| JitSweep | audio effect | any Jitter object on a moving test card, scored and saved | `run gl|mop <cases>` to `[receive js_sweep]` |
| FaceBench | audio effect | raymarched head with expressions | Smile, Jaw, Blink, Brow, Turn, Nod, Look, Light |
| ExtrasBench | instrument | glow, scope, spectrum, ridgeline, touch names, pad rings, 3D orbit | Scene, Orbit, Zoom, Glow, Gain, Hue, Decay, Tone; pads and strip |
| MediaBench | audio effect | video, models, glTF, jit.geom, bone-driven head | Scene, Knob A, Knob B |
| RouteBench | audio effect | six GPU readback routes side by side | Route |

Tools (`../tools/capture/`): `midi.py` (Push MIDI into the virtual Push), `shotnow.py` + `frame2png.py` (save the screen), `recpush.py` (60 fps video of the screen), `../tools/capture/cropdiff.py` (pixel changes in a region), `../tools/capture/fpsmeter.py`, `../tools/capture/latency.py`, `../tools/capture/hidelabels.sh`, `send13.py` (JavaScript into the probe device).

### Not tested

Push 3 hardware (all runs on the virtual Push), standalone Push 3, per-scene CPU for every scene, the cause of the clock-world choice in section 9, `jit.roy` and `jit.reverse`.

## Findings (2026-11-12 to 2026-12-04)

### A drawn Push 3 picture survives unsent, so periodic resends are overhead until a test proves otherwise

Live: not stated | Push: not stated | recorded: 2026-11-18 | confidence: observed
#### Rules
- **Do not resend an unchanged Push 3 picture on a timer once it stays up without sends; keep any 200 ms resend only until a test shows the picture survives without it.** [observed, 2026-11-18]

#### Evidence
- 2026-11-17: the picture stayed up for 90 s with nothing sent; the 200 ms resend rule was kept until a test proves it unnecessary.

#### Conflicts
- The tethered Push 3 run of 2026-10-31 (Live 12.4.15) blanked after a while without new pictures, and the finding on frame format and rate keeps the resend advice. The 2026-11-17 run was on the virtual Push with Live 13.0b25. Both stand for their own setup.

### A failing Push custom screen floods the Push log with repeated messages

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed
#### Rules
- **Unload a device whose custom screen fails before reading the Push log, because it keeps resending the screen message and buries the real errors.** [observed, 2026-11-15]

#### Evidence
- 2026-11-14: a device whose custom screen failed kept resending the screen message to the Push and flooded the log; removing the device from its track stopped it.

### Ableton Sans faces that best match Push 3 screen text when drawn from Max MGraphics

Live: 12.4.16, 13.0b25 | Push: not stated | recorded: 2026-11-11 | confidence: tested
#### Rules
- **Draw your own live.push text in 'Ableton Sans Light' 14 for labels and 'Ableton Sans ExtraLight' 14 or 28 for small or large values; no Max face matches Push text exactly.** [tested, 2026-11-11]
- **Place replica overlay text at x 14 with 20 px white capitals, cap top y 99 and baseline y 118, and accept a small face mismatch instead of chasing the exact font.** [tested, 2026-11-12]
- **Use one face and one size, 'Ableton Sans Light' 14 px, for every Push browser line (header, rows and bottom row), since it matched Live's word widths within 2 px.** [tested, 2026-11-13]
- **Measure Live's own Push browser frame (font, size, pitch, menus) before drawing a face, because the device must stay as close as possible to Ableton's UI.** [observed, 2026-11-13]
- **Build Push mocks with Ableton Sans Light and ExtraLight loaded from inside Live 13's application files, without copying the fonts into your repository, because a face named "Ableton Sans" is absent on macOS and Chrome silently substitutes Helvetica.** [observed, 2026-11-16]

#### Evidence
- 2026-11-11: font fit against Live 13.0b25 Push frames with text starting at cellX 14+121k: names Light 14 IoU 0.818, small values ExtraLight 14 IoU 0.713, large values ExtraLight 28 IoU 0.716.
- 2026-11-11: The text is white, starting at x 14, cap top y 99, baseline y 118, 20 px capitals. Max's closest font is Ableton Sans ExtraLight at 28.25 pt, but the exact font can't be identified from pixels.
- 2026-11-11: Pixel comparison against the Push overlay: 85.3% of text pixels within 1 level and inked-pixel overlap 0.65 to 0.67, a fail.
- 2026-11-11: Max's rendering of Ableton Sans matched stock Push text at only 0.65-0.71 inked-pixel overlap in the overlay test.
- 2026-11-12: four faces fitted at sizes 12-16 px against one exact 960x160 frame of Live 12.4.16's Push browser, pixel by pixel. The best fit is Ableton Sans Light at 14 px, with capitals 10 px tall. Word widths match within 2 px.
- 2026-11-12: a web page cannot use Ableton's font and the font cannot be published, so the page fell back to Helvetica Neue Light. Judge the type on the rendered PNG; on the Push the device draws with the font Live already has.
- 2026-11-15: a mock asked for "Ableton Sans", which was not installed on the Mac, so Chrome used Helvetica instead. The fonts are read only from inside Live's application and are not copied into the repository.

#### Reference claims
- **Render typed mockups to PNG for judging type and let the device draw with Live's own font, because Ableton's font cannot be published and a web artifact substitutes a different face.** [inferred, 2026-11-13]

### Bracket canvas translate calls in save/restore so drawing state does not leak

Live: not stated | Push: not stated | recorded: 2026-11-26 | confidence: observed
#### Rules
- **Bracket any translate used in a drawing experiment with save/restore, because the shift leaked into later drawing and corrupted the comparison.** [observed, 2026-11-26]

#### Evidence
- 2026-11-25: a translate left unbracketed leaked into later drawing; the experiment was repeated with the translate wrapped in save/restore.

### Browser or canvas face costs far less CPU than a Max repaint loop for a busy screen

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Prefer a browser or canvas face over a Max repaint loop for a busy screen: about 5.5% of a core at rest and 25% while changing, against 190% for the Max face.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: A browser face (Chrome plus a bridge) cost about 5.5% of a core when still and about 25% with the screen changing; a face repainted by a Max loop cost 190% in the same session.

### Cache static Push layers; a full face costs 11-13 ms per redraw against 1.2-1.9 ms cached

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Cache static Push layers and redraw only changed elements, because a full detailed face costs 11-13 ms while a cached one costs 1.2-1.9 ms.** [tested, 2026-11-13]
- **Cache static panel tiles and recomposite only the moving controls: a static frame fell from 5.6 ms to 0.10 ms and a frame with eight sweeping knobs from 7.4 ms to 2.8 ms, with identical output.** [tested, 2026-12-04]

#### Evidence
- 2026-11-12: a face redraw took 11 to 13 ms without a cache and 1.2 to 1.9 ms with one.
- 2026-11-12: a full face of a modular-synthesizer device measured 12 ms on average and 20 ms worst per frame, about 18 frames a second while a note played.
- 2026-12-02: tile cache in a software renderer: static frame 0.10 ms (from 5.6), eight knobs sweeping 2.8 ms (from 7.4), output identical across 30 animated frames with the cache on and off.

### Capture the virtual Push top face with both button rows in Push test screenshots

Live: not stated | Push: virtual | recorded: 2026-11-17 | confidence: observed
#### Rules
- **Include the virtual Push top face, both button rows and the screen, in every Push screenshot, because screen-only captures hide the button LEDs.** [observed, 2026-11-17]
- **Capture a screen recording of the interaction and label each UI variant A, B, C on its frame when presenting Push layout options.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: decision to show the top face of the virtual Push with both rows of buttons in every screenshot, so the LEDs can be judged.
- 2026-11-16: layout options were presented as a recording, with each variant named A, B, C.

### Centre an algorithm drawing in the space left of a fixed operator number

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed
#### Rules
- **Centre the algorithm drawing between the left edge and a fixed-position operator number, narrowing wide algorithms so a gap remains and the number never jumps.** [observed, 2026-11-16]

#### Evidence
- 2026-11-15: the drawing was centred between the left edge and the operator number, so the left margin changes with the algorithm; wide algorithms such as number 32 keep about 10 px of space on each side.

### Check the device's own paint code before blaming a face preview fault

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: observed
#### Rules
- **Compare each face element against the device painter and reuse its constants, because preview faults often exist in the device too.** [observed, 2026-11-21]

#### Evidence
- 2026-11-20: the device painter clears dots under jacks, names and tie lines, but not under lights, so both faults were real in the device as well as the preview; the keyboard drawing was read from the device's paint code so the two cannot drift.

### CPU budget for an animated Push 3 screen picture: about 14% of a core while animating, about 3% idle

Live: not stated | Push: not stated | recorded: 2026-11-18 | confidence: tested
#### Rules
- **Budget about 14% of one core for an animated Push screen picture and about 3% at rest.** [tested, 2026-11-18]

#### Evidence
- 2026-11-17: Live uses about 70% of a core with Looplet's picture showing, against about 57% with EQ Eight showing while the same sample plays. So the animated picture costs about 14% of a core.

### Custom Push 3 screen pictures from a Max for Live device: live.push jit_matrix, rate cap, screen map and host-pull mechanism

Live: 12.4.15, 13.0b25 | Push: virtual, standalone, tethered | recorded: 2026-11-04 | confidence: tested
#### Rules
- **Paint a picture on the Push 3 screen by sending a 4-plane `char` `jit.matrix` to `[live.push]` with the undocumented message `jit_matrix <name>`.** Push shows the frame at native pixel size with its origin at the top-left of the 960x160 screen. The frame sits above Live's header (device name, bank name) and below Live's parameter row, so dials, names, values and bank pages stay drawn and usable. It needs no Push Hack and no takeover. Proof level: Push 3 tethered to Live 12.4.15 on a Mac; standalone Push 3 is untested. [tested, 2026-10-31]
- **Send a 4-plane `char` matrix of at least two dimensions; a wrong matrix is a silent no-op with no console message.** A 480x80 frame kept its native size at the top-left; 960x160 covered the whole screen, no flip. Send ordinary Jitter ARGB: the Corners test pattern showed correct colours in ARGB order. When bringing up a device, use a known test pattern (corners, grid), because every failure is silent. [tested, 2026-10-29]
- **It works only inside a Max for Live device running in Live.** In plain Max the message is a silent no-op, so nothing can be checked without Live and a Push. [tested, 2026-10-29]
- **Structure the script as one `v8` object that owns the matrix and the frame clock.** `new JitterMatrix(uniqueName, 4, "char", 960, 160)` (a random suffix per instance so two devices never share one), a `Uint8Array(W*H*4)` in A,R,G,B order, one bulk `matrix.copyarraytomatrix(px)` per frame (no per-cell `setcell`), then `outlet(0, "jit_matrix", matrix.name)` on a `Task` clock. One message is one frame. A live.* toggle should start and stop it so state persists with the set. Reference code: [`../devices/viz-probe/`](../devices/viz-probe/). [tested, 2026-10-29]
- **On stop, cancel the Task first, then send one all-zero frame.** Without it the last picture stays on the screen after sending stops; the all-zero frame clears it fully. [tested, 2026-10-29]
- **Design light on black.** Pure black pixels show Live's background, so black cannot erase, and dark-on-light designs vanish. The first byte (alpha) fades the frame over the background: at 255 it hides the device and bank names wherever it covers them, at 0 to 1 they show fully. A black-to-white gradient showed visible banding, probably the display's 16-bit colour (inferred): consider dithering. [tested, 2026-10-29]
- **Send at 30 frames per second or less; prototype at 15 on standalone.** On the tethered real Push 3 the Push-side software sends the Push a frame every 20.7 ms (48.2 fps) whether or not anything changed, but a `live.push` picture changes in at most about 30 of them per second: Rate 18 gave 18.0 distinct frames per second, and rates 30, 39, 60 and 120 gave 29.5, 29.9, 29.6 and 28.9. At 960x160, 5 fps shows visible jumps and 15 and 30 fps look steady, with Live CPU at 1%. Whether Live or the Push-side software sets the 30 Hz limit is not known; standalone CPU and cap are not measured. [tested, 2026-10-31, a stress-test device with a USB capture of the frames sent to the Push]
- **Live's own layout paints over and under the picture; plan the canvas around it.** Measured from the exact frames Live sends (virtual Push, Live 12.4.15), with cell k = 0..7 starting near x = 121*k. Above the picture, always visible: parameter name (y 25-34), its fade (x 100-109 of the cell, y 23-38), value (y 45-64), dial (x 14-57 of the cell, y 75-115), "No parameters mapped" (x 16-293, y 99-123) when the bank has no parameter, and the track tab (cell 0, y 141-158) when the device is not focused. Below the picture, coverable: the top row (device tabs, or "< Name" and the `@buttons` labels when focused, y 1-18) and the focused bottom row (one bank tab per bank, y 141-158); covered buttons still work. Free in every layout: y 19-22, 39-44, 65-74 and 116-140, and the strip right of each dial (x 58-120 of the cell, y 65-115); an empty encoder slot is free from y 23 to 140, with nothing drawn even over an opaque picture. [tested, 2026-10-31, virtual Push; real Push not yet checked]
- **Shape the canvas with the bank.** Fewer dials free whole columns, no buttons frees the focused top row, one bank frees the focused bottom row except the first tab. Keep at least one parameter in the bank. Text has to be drawn into the pixels by the script; there is no text message. [tested, 2026-10-31, virtual Push]
- **Behaviour on hardware.** Two instances on two tracks each show only their own picture when selected, with no bleeding; the picture keeps moving across bank pages (9 parameters, 2 banks); it returns by itself after selecting another track or device and coming back; a probe inside a Drum Rack pad chain shows its picture normally and pressing other pads did not change the selected device. [observed, 2026-10-29, photos of the hardware]
- **Name a parameter `Filter Type` or `Sync` to make Push show an icon instead of a dial.** On the Push 3, renaming the Order menu `Filter Type` and the Send toggle `Sync` showed icons instead of dials. Other names were not tested. [observed, 2026-10-29]
- **Add a jit.gl.camera with @projection_mode frustum @frustum -0.2485 0.2485 -0.0414 0.0414 0.1 100 to the jit.gl.node when capturing 3D into a 960x160 matrix for live.push, because the projection follows the hidden 640x477 jit.world window, not the node @dim.** [observed, 2026-11-11]
- **In a Max for Live device on Live 13, pull matrices from [jit.web @dim 960 160] by sending it outputmatrix about 30 times a second from a v8 Task, because the browser does not push frames by itself inside Live while the same patch outputs on its own in standalone Max.** [tested, 2026-11-11]
- **To show a jweb or jweb~ page on the Push, paint on a canvas, copy the pixels with getImageData into ARGB, call window.max.setJitterMatrix(name, {planecount: 4, type: 'char', dim: [960, 160], data}), send window.max.outlet('frame') and forward that message as jit_matrix <name> to live.push, because a jweb page has no picture outlet and DOM content reaches the Push only through jit.web.** [tested, 2026-11-11]
- **Add 0.5 to integer coordinates when rasterising antialiased 1 px lines or odd-sized discs from v8 into the live.push matrix, so a line lights one row and an 11 px node spans 11 px as Live's own drawing does.** [tested, 2026-11-11]
- **Hide Live's label, value and dial per encoder with the Live 13 style settings, then draw that column through live.push and jit_matrix, since the hidden encoder still controls its parameter.** [tested, 2026-11-12]
- **Add a jit.gl.camera with an explicit 6:1 frustum to every Push-screen 3D scene, because the renderer otherwise uses its hidden window's 4:3 aspect and stretches the image.** [tested, 2026-11-12]
- **Treat the matrix picture as additive: pure black is invisible and cannot darken or mask Live's content, so build the image only by adding light.** [tested, 2026-11-12]
- **To reveal Live's rows under a full-screen picture, multiply the matrix alpha plane by about 0.3 and send request_view_state_change with EncodersShowLabel true, then restore alpha 255.** [tested, 2026-11-12]
- **Send only `jit_matrix` to `live.push` from a patch.** A Max dump of the object lists two more hidden messages, `drawpushscreen` and `drawpushscreen_direct`, described as compiled code for Live's own use; sending them from a patch was not tried. [tested, 2026-11-13]
- **Check the host version before relying on a custom screen: on Push 3 standalone running Live 12 (bundled Max 9.1.5) live.push rejects jit_matrix, so update the Push to Live 13 first.** [observed, 2026-11-14]
- **Require the Push 3 standalone software to be on Live 13 beta (13.0b25 or later) before relying on live.push jit_matrix, since Live 12 (Max 9.1.5) answered 'doesn't understand jit_matrix'.** [observed, 2026-11-14]
- **Treat screen drawing through `live.push` as undocumented: the object's reference page documents it only for configuring Push settings.** [observed, 2026-11-17]
- **Build icons, SVGs and curves by drawing into an offscreen MGraphics 960x160 over opaque black and converting with new Image(mg).tonamedmatrix(name) before sending jit_matrix <name> to live.push.** [tested, 2026-11-17]
- **Build the live.push matrix from vector shapes and SVG converted with Image.tonamedmatrix rather than filling pixels by hand.** [observed, 2026-11-18]

#### Evidence
- 2026-10-31: a stress-test device on the tethered Push 3 (Plasma scene at Rate 18, 30, 39, 60 and 120), with a USB capture of the frames sent to the Push: figures above; Push-side frame interval 20.7 ms.
- 2026-10-31: "where a device can draw" probe: frames from Live to the virtual Push, blank picture versus opaque grey picture; the virtual Push frame capture matched on bank 1.
- 2026-10-29: a probe device run by hand on a tethered Push 3, results read from photos; test patterns (corners, grid) showed correct colours in ARGB order and no flip.
- 2026-11-08: Live sends 960x160 frames about 39 times a second, and getting those into a web page means encoding every frame as text through Max, which would likely cost more than it saves (an estimate, not measured).
- 2026-11-10: On Live 13.0b25 live.push pictures still arrive at 960x160 and the unchanged virtual Push rendered them.
- 2026-11-11: video, 3D and geometry bench device, Max 9.2 standalone snapshots and virtual Push frames in Live 13.0b25: scenes were stretched sideways; jit.gl.node @adapt 0 and jit.world @size 960 160 changed nothing (the world's size stayed 640 477); the frustum camera gave correct proportions ([study](../studies/2026-11-11-video-3d-geometry-face.md)).
- 2026-11-11: web bench device in Live 13.0b25: page reported 30 fps but tex=0 matrices; one 'outputmatrix' gave exactly one matrix, 'bang' none; with a 33 ms Task sending outputmatrix the device received 60 matrices per 2 s and the Push changed about 25 times a second. Standalone Max 9.2 gave 60 per 2 s with no pull. jit.gl.web is jit.web @output_texture 1 (Max's init/jitter-objectmappings.txt) and gave no texture in the device.
- 2026-11-11: jweb bench device in Live 13.0b25: three.js, WebGL, canvas, WebAudio analyser pages pushed 60 frames per 2 s (Push 25-26 changes/s); DOM page and an unconverted video page pushed 0; video drawn into a canvas then pushed reached 26.8/s; jweb~ WebAudio raised the track meter to 0.81.
- 2026-11-11: gallery v4: before the offset a flat curve at y 100 lit rows 99-100 and the inactive node measured 10x10; after adding 0.5 in the curve and node drawing the curve lit only row 100 in exact accent 213 20 8 and the node measured 11x11 (x 136-146, y 121-131), matching the stock Auto Filter frame.
- 2026-11-11: Custom knob visuals work: turning hidden encoder 1 moved the filter cutoff, and encoder 4 grew the bar.
- 2026-11-11: The renderer used its hidden window's 4:3 shape instead of the screen's 6:1. Adding a camera with a 6:1 frustum fixed it; the two obvious size settings changed nothing.
- 2026-11-11: Captures at 1920x320 are the 960x160 Push screen recorded at 2x.
- 2026-11-11: our picture adds light and can't darken Live's background (pure black is invisible).
- 2026-11-11: Live 13 on hardware caps the Push 3 screen at about 30 distinct pictures a second, as Live 12 did; sending faster only burns CPU.
- 2026-11-12: Live 13.0b25 virtual Push, a test device with the jog locked: Shift + jog press set peek on (the '< Name' top row and encoder names and values visible over the dimmed picture; unfocused also the track row and the bank tab); a second Shift + jog press restored a frame identical to the one before the peek.
- 2026-11-12: v8 drawing code rendered 30 pictures in 6 ms, far inside the screen's roughly 30 pictures/s refresh.
- 2026-11-12: Live 13 dump of live.push: jit_matrix is a normal message flagged undocumented; drawpushscreen and drawpushscreen_direct are "only compiled C code, normally Live itself". Sending the hidden names from a patch was not run.
- 2026-11-14: Push 3 standalone web service release 2.4.15, Log.txt 'Max: Version 9.1.5': loading a frozen device (v8 drawing into live.push with jit_matrix) logged 'Message from Max: live.push: doesn't understand jit_matrix' with 'Last message repeated 810 time(s)', and no custom screen appeared. In the same set the Push3 surface was found at live_app control_surfaces 6 with id -1 and type Push3, get_control_by_name Track_Control_0 returned id -7 and get_control_names listed 176 controls (read through a remote-control device), so finding and grabbing controls works; only the picture fails.
- 2026-11-14: before the update the Push log showed 'live.push: doesn't understand jit_matrix' for the device; after installing 13.0b25 and power-cycling, a tester loaded it and reported the custom screen working. The version was not re-read from the Push afterwards.
- 2026-11-16: the object `[live.push]` itself is in Max's reference pages, but only as a way to configure Push settings; drawing on the screen with it is undocumented.
- 2026-11-17: A 60 fps live.push send showed 31 distinct pictures a second on a virtual Push and Looplet's animated picture added about 14 points of one core (Live 70.2 % shown versus 56.6 % with EQ Eight, 10 samples, Live 13.0b25).
- 2026-11-17: Looplet 1.4 beta's Push display script (classic js): MGraphics 960x160, MGraphicsSVG reels rotated per frame, waveform from a hi/lo buffer, opaque black rect 0,23,960,118 (commented as needed for proper alpha blending), Image -> tonamedmatrix -> outlet jit_matrix. Virtual Push Live 13.0b25: picture drawn with SVG tape, waveform and lanes. Works in v8 too only if MGraphics/Image exist there; not tested in v8.
- 2026-11-17: Ableton's own Looplet draws its custom Push screen through the same live.push jit_matrix message, view_state calls and runtime live.banks takeover, confirming these are the supported routes.
- 2026-11-17: Ableton's Looplet draws its Push picture with vector graphics (shapes plus SVG) converted to an image, where a hand-filled pixel loop was used before: draw with shapes, convert with Image.tonamedmatrix, send to live.push.

#### Conflicts
- An earlier note held that Live's bank and parameter names were the only Push 3 display surface open to a device. The picture route is a second surface, so the hardware-observed result wins.

#### Reference claims
- **Undocumented-message risk.** The message may change or vanish in a later Live or Push version; keep the drawing code separable so the picture can be dropped without breaking the device. Alternatives are Live's bank and parameter names only, or Push Hack (full control, not distributable as a normal device). [inferred, 2026-10-29]
- **Still unknown:** standalone Push 3 CPU and its picture cap; whether Live or the Push-side software sets the 30 Hz picture refresh; behaviour when navigating to another pad's device inside a Drum Rack. [candidate, 2026-10-31]

### Derive dim and secondary colours as palette colours over the background at a stated opacity

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: tested
#### Rules
- **Compute dim text and line colours as brand colours over the background at a stated percentage, so the result stays inside the palette while matching the intended contrast.** [tested, 2026-11-21]

#### Evidence
- 2026-11-20: two greys checked by arithmetic: the label grey is the palette's light colour at 55 % over the background and the dim line is the structure colour at 45 %, so both follow the "flat colour plus opacity" rule.

### Draw 0-7 parameters as a seven-segment stepped bar like the velocity display

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: observed
#### Rules
- **Use a seven-segment stepped bar with one lit segment per step for any 0-7 parameter, matching the original synth's front panel and velocity display.** [observed, 2026-11-14]

#### Evidence
- 2026-11-13: a review asked for a 0-7 parameter to be drawn like the original synth's velocity output: 7 segments, one lit per step from 0 to 7.

### Draw a blend parameter's resulting waveform in the Push encoder column instead of a dial

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: tested
#### Rules
- **For wave-blend parameters, draw the resulting waveform in the encoder column and redraw it as the encoder turns instead of adding a visible dial.** [tested, 2026-11-17]

#### Evidence
- 2026-11-16: encoders 3, 4 and 5 got no dial; each column draws its wave and redraws as the encoder turns: sine/triangle, pulse/saw (pulse width bends the saw), sample-and-hold steps or glide.

### Draw a synced LFO wave once instead of re-anchoring it to engine phase every frame

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: tested
#### Rules
- **Draw the LFO wave once at a synced key press and redraw only on setting changes, because re-anchoring it to engine phase each frame makes S/Hold steps slide.** [tested, 2026-11-21]

#### Evidence
- 2026-11-20: the steps slid because the wave was re-anchored to the engine's position on every frame so a light could ride it. After the change two captures of S/Hold taken 2 s apart are byte-identical.

### Draw all 32 FM algorithms in one fixed box and verify each layout against the operator wiring

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: tested
#### Rules
- **Render every algorithm into a single non-resizing box and check each layout programmatically: modulators above their targets, carriers on the bottom row, no overlaps.** [tested, 2026-11-14]
- **Size the algorithm box from its widest layout, algorithm 32, since six 44 px boxes side by side need about 280 px while the four-row layouts, 1 and 18, fit in about 160 px at 34 px per row.** [tested, 2026-11-14]
- **At about 170 x 120 px, give each of the 32 algorithms a 21 x 30 px cell and draw 3 px role-coloured operator squares instead of numbered boxes.** [observed, 2026-11-14]
- **Generate every algorithm thumbnail from the device's own layout data; never crop an existing chart, which loses legibility and carries the wrong highlight.** [tested, 2026-11-16]
- **Size every algorithm cell from the largest diagram plus 3 px on each side and centre the diagram in it, so no outline touches a neighbour or the drawing.** [tested, 2026-11-16]
- **Keep each diagram's proportions and spread the 32 algorithms over five rows at even spacing instead of compressing the drawings to fit.** [observed, 2026-11-21]
- **Route long wire runs through a clear lane and cap wire stacking so every wire stays under the device's top parameter row, including algorithm 16's three wires into operator 1.** [tested, 2026-11-21]

#### Evidence
- 2026-11-13: All 32 layouts are consistent with the wiring (every modulator above its target, carriers on the bottom row, no overlaps); the widest algorithm (32) and the tallest (1) were rendered and checked.
- 2026-11-13: the widest algorithm, 32, has six operators side by side; at 44 px per box it needs about 280 px. The tallest, algorithms 1 and 18 with four rows, fit in 160 px of height at 34 px per row.
- 2026-11-13: the left area has roughly 170 x 120 px free between the name and the icons. A grid of 8 x 4 gives each algorithm a cell of about 21 x 30 px, too small for numbered boxes but enough for each operator to be a 3 px square in its colour.
- 2026-11-15: small diagrams cut from an old chart were tiny, and the old chart still highlighted algorithm 1 in brighter colours instead of 5. They were redrawn from the device's own algorithm layouts; margin and overlap checks pass.
- 2026-11-15: every algorithm gets a cell of the same size, set by the largest diagram plus 3 px on each side, so there is always at least 3 px between the outline and the diagram. The first attempt overlapped.
- 2026-11-20: a review found the algorithms looked squashed; the fix was five rows at even spacing.
- 2026-11-20: three wires into operator 1 stacked up and the highest touched the device's top parameter row; later all wires stay under that row, including the worst case found (algorithm 16).

### Draw no dotted border around face previews; modules are separate panels with a gap

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: observed
#### Rules
- **Show each module face as a plain separate panel with a gap and no dotted outline, because the dotted edge came from the preview tool.** [observed, 2026-11-21]
- **Draw every part of a preview with the same rule the device uses, and check the preview part by part before showing it, because preview-only mismatches waste review rounds.** [observed, 2026-11-21]
- **Separate module panels with a 2 px gap and no dotted column dividers, keeping the original panel separation.** [observed, 2026-11-21]
- **Keep output boxes separate with a gap, equal for the same plate size, and centred when shrunk.** [observed, 2026-11-21]

#### Evidence
- 2026-11-20: the modules are separated by a gap, not by the dotted lines seen in the captures; the preview was restyled so the dotted edge is gone.
- 2026-11-20: the preview tool drew parts differently from the device, so two review rounds went on faults that were only in the picture.
- 2026-11-20: a review asked to retain the separation between modules instead of the dots; the final restyle used a 2 px gap.
- 2026-11-20: modules are separate panels with a gap and no dotted column at the edge; output boxes stay separate with a gap, are equal by plate size, and are centred.

### Draw operator wires grey and brightening toward the target, with no arrowhead

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: tested
#### Rules
- **Draw modulator-to-carrier wires grey and brightening toward the target with no arrowhead, as the design review asked.** [tested, 2026-11-21]

#### Evidence
- 2026-11-20: a review asked for grey wiring and found the arrow unattractive; the wires now brighten toward their target with no arrowhead, drawn as a true gradient.

### Draw patch face dots at full palette grey, not at 60 percent

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: observed
#### Rules
- **Draw patch face dots at 100% of the palette grey, matching tie lines and arrows, so they stand out on compact faces.** [observed, 2026-11-21]

#### Evidence
- 2026-11-20: the dots were drawn in the palette's grey at 60 % strength; they are now at 100 %, the same grey as the tie lines and arrows.

### Draw shared-parameter and routing links as explicit connector lines on the face

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: observed
#### Rules
- **Draw a shared parameter or a cross-oscillator route as an explicit connector line on the face rather than leaving it implied.** [observed, 2026-11-25]

#### Evidence
- 2026-11-24: a review asked why the face did not add lines and connectors; the lines were built as one of several layout options (G).

### Drive a jit.gl.model bone from a knob with nodebind and jit.anim.node

Live: 13.0b25 | Push: virtual | recorded: 2026-11-11 | confidence: observed
#### Rules
- **Read bone names from getbonenames at run time, set animrate 0 and nodeanimenable <bone> 0, then nodebind the bone to a named jit.anim.node and rotate it, because prefixes change per instance.** [observed, 2026-11-11]

#### Evidence
- 2026-11-11: face scene of a media bench device (a v8 script parses the dumpout bonenames, finds /_head$/, binds it to [jit.anim.node @name mb_head]); Max's Seymour.dae head turned +-60 and nodded +-30 on two live.dial knobs in Max 9.2 and on the virtual Push in Live 13.0b25; prefixes seen: u145001608, u019007996, u061012017, u787004926.
- 2026-11-11: Seymour's head turns +-60 degrees on knob A and nods +-30 degrees on knob B, smoothly on the Push.

### Exercise a Push screen headlessly when the harness does not reach it

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: tested
#### Rules
- **When a Push harness passes without reaching the screen under test, draw it, turn encoders, jog rows and enter sections headlessly to expose rendering errors.** [tested, 2026-11-14]
- **Keep a headless harness that draws every Push view state (270+) before touching the rig, so removed views leave no dangling references.** [tested, 2026-11-22]

#### Evidence
- 2026-11-13: the harness passed without reaching the home screen, so the screen was also tested headlessly: draw it, turn an encoder, jog through the rows, and go into the sections and back. The run raised a ReferenceError for an undefined helper.
- 2026-11-21: the harness caught a leftover reference to a removed view; 272 states drawn with no errors, later 277 states with no errors.

### Fit a painter's content inside its box, because a Max painter cannot draw outside it

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: observed
#### Rules
- **Fit a painter's tick inside the object's box and shrink the dial ring to make room, because a Max painter is clipped to its own box.** [observed, 2026-12-04]

#### Evidence
- 2026-12-01: a dial's tick had to fit inside the dial's box, because a Max painter can't draw outside its box. The chosen option draws in both the preview and the device dial, and the ring shrinks to make room.

### Follow stock Push behaviour first and tag each screen as stock, extension or departure

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed
#### Rules
- **Check every new Push screen against stock Push behaviour first, then tag each element as stock, extension or departure so the device stays legible to users.** [observed, 2026-11-16]

#### Evidence
- 2026-11-15: design decision: a device's own way of doing things has to make sense and follow stock Push as much as possible, extending it while retaining its core principles.
- 2026-11-21: A short press of Select opens the help layer; another press closes it.

### Forward a captured screen frame only when its pixels change

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Diff each screen frame before forwarding and reuse the frame file the [virtual Push](https://github.com/cardamien/virtual-push) already writes, so an idle page costs nothing and the bridge stays near 2% of a core.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: The bridge reads the screen image that the virtual Push already saves to disk (`frame.bin`) and forwards it only when the image is different. That costs the bridge about 2% of a core.

### Give an eight-encoder section its own Push 3 screen

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: observed
#### Rules
- **Give a section with eight encoders its own Push 3 screen rather than sharing one that already hosts another section.** [observed, 2026-11-14]

#### Evidence
- 2026-11-13: the Mod section comes last on the Push, after Voice, not straight after LFO as first proposed. It needs a screen of its own for eight encoders, and Voice already shares the LFO screen.

### Give each Push 3 screen button a single role

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed
#### Rules
- **Give every button on a Push 3 screen one job, and do not add an action to a button that already serves another purpose on that screen.** [observed, 2026-11-15]

#### Evidence
- 2026-11-14: a screen's eight buttons light with the encoders. Giving them actions there would mean one button doing two jobs. On the Library screen they are free.

### GPU jit.world scenes in Live: a bloom pass or late enablement stops frame output

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Test GPU jit.world patches in standalone Max first: in Live, jit.gl.pass @fxname bloom stops frames and a jit.world enabled after creation renders nothing.** [tested, 2026-11-12]
- **Build glow for the Push 3 screen from a blur plus add chain, because jit.gl.pass bloom produced no visible result there.** [tested, 2026-11-12]
- **Audit loaded devices for a hidden jit.world left enabled when Live's main thread sits in window drawing, since an invisible world on in the default scene is enough.** [inferred, 2026-11-12]

#### Evidence
- 2026-11-11: in Live, `jit.gl.pass @fxname bloom` stops the GPU scene from producing any frames; the same patch works in standalone Max. A `jit.world` has to be switched on from the moment it's created; switching it on later gave nothing in Live.
- 2026-11-11: confirmed: the `jit.gl.pass` bloom shows nothing on the Push, while the blur-and-add chain glows.
- 2026-11-11: an invisible `jit.world` in a bench device, switched on for its scenes 0-1 (scene 0 is the default). This attribution is inferred from track names.
- 2026-11-11: a profiler sample showed Live's main thread mostly in jit.world window drawing and buffer swapping, plus a v8 task copying the array into the matrix.

#### Reference claims
- **Profile the Live main thread with a sampler when a jit.world scene runs hot: expect the cost in jit.world window drawing and buffer swapping plus a v8 array-copy task, and cut jit.world drawing first.** [inferred, 2026-11-12]

### jit.geom chains only compute while their bound jit.world is enabled

Live: 13.0b25 | Push: not stated | recorded: 2026-11-11 | confidence: inferred
#### Rules
- **Throttle or smooth jit.geom parameter updates, because a sweep at about 30 changes per second froze the mesh and later bangs did not recover it.** [observed, 2026-11-12]
- **Bind a jit.geom chain to its world some other way than a first-argument context name, because the named world in that position left the torus invisible.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: Live 13.0b25 media bench device, five jit.world objects (mbc1..mbc5), geom chain jit.gl.model mbc4 @matrixoutput 1 -> jit.geom.togeom -> subdivide -> twist -> waves -> tomesh -> jit.gl.mesh mbn4. With only mbc4 enabled the mesh never changed (0 pixels differed after twist angle 180 + bang, after async 0, after cancel, after toggling mbc4). Enabling mbc5 (the last jit.world in load order, also holding a jit.anim.node) flushed every pending change at once and then the mesh followed every knob turn (27276 and 11866 pixels changed between angle steps), including through a 30 Hz two-encoder sweep. A first-argument context name on jit.geom objects and a newly scripted jit.world did not rebind the chain. Fix verified from a cold device load: the scene switch keeps mbc5 enabled in the geom scene. In standalone Max a one-world test patch followed 25 twist changes a second with no freeze.
- 2026-11-11: After a fast knob sweep in this take, about 30 changes a second, it froze on one pose and ignored new values. A copy of the device in standalone Max then showed empty geometry frames.
- 2026-11-11: a second run confirmed it: a jit.geom mesh stayed frozen until one specific world (mbc5) was enabled; from a fresh load the shape follows fast knob turns.
- 2026-11-11: the torus never appears, so a first-argument context name does not bind a jit.geom chain.

#### Reference claims
- **In a device with several jit.world objects, keep the world that clocks a jit.geom chain enabled, or give each device one jit.world, because a disabled world freezes the geom chain with its changes pending.** [inferred, 2026-11-11]

### jit.web in matrix mode outputs nothing itself; the page must push pixels with setJitterMatrix

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Call setJitterMatrix from the HTML page every frame, because jit.web in matrix mode does not emit the page on its own.** [tested, 2026-11-12]
- **Send jit.web one outputmatrix per frame in a device, because bang yields no matrix and only the standalone object self-drives.** [tested, 2026-11-12]
- **Route the page through jit.web's matrix output rather than jit.gl.web, which is jit.web with a hidden output_texture 1 attribute and gave no texture in a device.** [tested, 2026-11-12]
- **Remove the device rather than switching it off when measuring jit.web frame output, because a disabled device's page kept pushing 60 frames per 2 s.** [observed, 2026-11-12]

#### Evidence
- 2026-11-11: HTML canvas to Max works: the page pushes 30 frames a second into the `pushout` matrix. `jit.web` does not output the page by itself in matrix mode; the page has to push its pixels.
- 2026-11-11: each `outputmatrix` gives exactly one picture, and `bang` gives none. So inside Live, `jit.web` must be asked for every frame.
- 2026-11-11: `jit.gl.web` is jit.web with a hidden `@output_texture 1` attribute, defined in Max's init/jitter-objectmappings.txt; it gave no texture in a device.
- 2026-11-11: switching the device off does not stop its page (it still pushes 60 frames per 2 s), so that reading is not a baseline. Measured with the device removed.

### Keep LFO visualisations a still picture instead of a travelling light

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: observed
#### Rules
- **Draw an LFO visualisation as a still picture with no travelling light or playhead unless motion is asked for.** [observed, 2026-11-21]

#### Evidence
- 2026-11-20: a review asked to fix the S/Hold drift and to drop the LED light from this visualisation.

### Lay out Push faces across the full 960 px width with a 4 px margin and overlay labels

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: observed
#### Rules
- **Lay out Push faces across the full 960 px width and fill the screen height inside a 4 px margin, using overlay labels instead of a header row.** [observed, 2026-12-04]

#### Evidence
- 2026-12-01: a rack-style face now uses the full 960 px, and a new device starts with eleven modules instead of eight. The faces fill the screen inside a 4 px margin; encoder numbers, names and the patch tag are small overlays. The reason given: the screen is wider, so more modules fit, and a focused view should use the full height.

#### Conflicts
- The 18 px margin findings below (focused views, 2026-11-15 to 2026-11-22) and this 4 px margin (rack-style strip faces with overlay labels, 2026-12-01) describe different face types. Both stand for their own face type.

### Live clears a Push 3 device picture on its own when the view moves to another device

Live: not stated | Push: not stated | recorded: 2026-11-18 | confidence: tested
#### Rules
- **Do not send a clear frame when the Push view leaves a device, because Live removes the picture itself and redraws it on return.** [tested, 2026-11-18]
- **Redraw the Push 3 picture only when it changes, because the screen keeps the last frame after sending stops and does not blank.** [observed, 2026-11-18]

#### Evidence
- 2026-11-17: Switching to EQ Eight clears Looplet's picture completely, with no leftover stripe. Coming back to Looplet, the picture returns and the dials are hidden again.
- 2026-11-17: an earlier note said the Push screen goes blank if pictures stop coming. Looplet stops sending whenever nothing changes; after 30 and 90 seconds with nothing playing, the screen was identical to the first capture and did not go blank.

### Live owns the top layer of the Push 3 screen: mode pages and readouts cannot be covered

Live: 13.0b25 | Push: virtual | recorded: 2026-11-12 | confidence: inferred
#### Rules
- **Never make on-screen feedback a requirement on Push 3, since Live draws its mode pages and touch/value readouts above any device picture and a device cannot cover or suppress them.** [inferred, 2026-11-12]
- **Design device pictures to stay legible under Live's overlay, which dims the picture and Live's own labels and draws its text and dots on top rather than hiding them.** [tested, 2026-11-12]
- **Keep critical content out of Live's parameter-name/value strip and the track-name row, because Live draws them over any device picture and a device cannot cover or dim them.** [tested, 2026-11-12]
- **Confine device drawing to what Live leaves blank: visualisations, icons, icon rows and our own labels, since Live already draws each parameter's name, value and dial.** [observed, 2026-11-12]
- **Fake any dimming or darkening effect by drawing your own darker graphics inside the device picture, since a picture can only add light and cannot darken the screen or reach Live's overlay layer.** [inferred, 2026-11-12]
- **Keep essential picture content out of y 141-158 while the device is unfocused, because Live draws the track row there over an alpha-255 picture, or require focus.** [tested, 2026-11-12]
- **Put a custom Push face only on a device the user can select, and expect that face to disappear, with view_device reporting id 0, as soon as another device is shown.** [tested, 2026-11-13]
- **Keep custom drawing out from under an encoder whose parameter is a list, because Live expands the list over that strip while the encoder is touched.** [observed, 2026-11-17]

#### Evidence
- 2026-11-11: nothing a device draws can sit above Live's own pages or popups; a device cannot assume it owns the screen, and any technique that draws feedback may be hidden exactly when it matters.
- 2026-11-11: Our full-opacity picture is dimmed, not hidden. Live's own parameter names and values are dimmed too, and the overlay text and dots are drawn on top.
- 2026-11-11: Live draws them above any device picture, so a device can't dim them; Live's track-name row covers the bottom of the picture.
- 2026-11-11: Live draws each parameter's name, value and dial above our picture, so a device should not redraw what Live already shows (never a second copy of a value).
- 2026-11-11: our picture only adds light and can't darken, so a dim effect has to be faked by drawing our own darker-looking graphics (with the hidden encoder graphics, if needed); this does not mean drawing above Live's own overlay layer, which a device cannot reach.
- 2026-11-12: Live 13.0b25 virtual Push, a test device with a full 960x160 picture at alpha 255 and request_view_state_change hiding labels, values and dials: the unfocused frame showed '1-MIDI ... 6-<device>' over the picture and no device row; after the device's display button (CC 102) no Live element remained.
- 2026-11-12: with the test device drawing, selecting Drift made the Push draw Drift's own page, and the test device's picture disappeared. The Push reported no device shown (view_device id 0, empty screen state).
- 2026-11-16: on one encoder Live draws a list (Legato). While that encoder is touched, the list expands down over the strip and covers our label. So any encoder whose parameter is a list will hide the dots and label while touched.

### Live's track tab stays drawn over an unfocused Push 3 device picture

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Expect Live's track tab to remain visible over a Push 3 device picture while unfocused, since only a focused device covers it.** [tested, 2026-11-13]
- **Require device focus for a full-screen Push layout, because Live draws the track tab at bottom left (y 141-158) above an unfocused device picture and nothing covers it.** [observed, 2026-11-13]
- **Gate any Push screen takeover on the device being focused, and leave the top band to Live's device chain rather than lighting its upper buttons while unfocused.** [observed, 2026-11-15]
- **Colour the unfocused view's active items with the track colour and everything else in Live's Push greys, accepting carriers and modulators then differ only in brightness.** [observed, 2026-11-16]
- **Keep the device chain row above and the track list row below visible in unfocused views, and take the upper buttons only while the device is focused.** [observed, 2026-11-16]
- **Keep custom drawing inside y 23-141 of the 960x160 picture, because Live paints its device tab on top and its track tab at the bottom regardless.** [observed, 2026-11-18]

#### Evidence
- 2026-11-12: Track row over the picture, unfocused: yes. Live draws it at y about 141-158, even over alpha 255.
- 2026-11-12: Live draws a track tab at the bottom left, y 141-158, above the picture. Nothing covers it, so the full-screen design needs the device focused.
- 2026-11-14: a device took over and lit the upper buttons on its home screen even when unfocused; that had to change so it happens only while the device is focused.
- 2026-11-15: Live lists all eight tracks across the whole bottom row, not one tab at the bottom left; the earlier "one track tab at the bottom left" held only in a one-track set.
- 2026-11-15: a device's track colour on the Push was orange (255 100 0, track colour index 1). The cost of using it is that carriers and modulators are no longer two different colours; they differ only in brightness.
- 2026-11-15: rule adopted that unfocused devices leave Live's top and bottom rows alone; the device script now takes the upper buttons only while focused and clears the top band while unfocused.
- 2026-11-17: Live's device tab at the top and track tab at the bottom stay drawn over the picture; drawing only between y 23 and 141 is confirmed, which adds a top limit that can be used.

#### Conflicts
- Contradiction (2026-11-16, 2026-11-15): an earlier note held that only the track tab is drawn over an unfocused picture. The 2026-11-15 observation on an eight-track set (Live paints the track's device chain in the top row and all eight tracks across the bottom row, leaving only y 23-140 for the device) is newer and supersedes the one-track-set finding.

### Max sees only OS-installed fonts and fonts in a Max package's fonts folder, never a device's own folder

Live: not stated | Push: not stated | recorded: 2026-11-18 | confidence: inferred
#### Rules
- **Draw or outline custom lettering instead of shipping a font file, because Max uses only OS-installed fonts and fonts inside a Max package's fonts folder, never a device's own folder.** [inferred, 2026-11-18]
- **Restart both Max and Live's bundled Max after adding font files, because each process loads fonts only at start-up.** [observed, 2026-11-21]

#### Evidence
- 2026-11-17: Max's documentation says a package's fonts folder holds "Custom fonts available to Max when the Package is present", and nothing in the documentation says a device can load a font from its own folder (documentation read, no Max test run).
- 2026-11-20: a device cannot carry its own font files, so a panel drew all its text from letter shapes embedded in its script (0 failures in a harness). This does not test font loading itself.
- 2026-11-20: Max was restarted in the background to load new fonts; Live's bundled Max also needs a restart before it sees the new fonts.

#### Reference claims
- **Ship a bespoke face as a Max package whose fonts folder Max picks up, and tell the user to install that package, because Max documents no per-device font lookup.** [inferred, 2026-11-19]

### Measure frame-change rates from raw captured frames, not lossy video

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Count picture changes from raw captured frames, because lossy video encoding makes every frame differ slightly and inflates the count.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: a count from video was invalid because lossy video encoding makes every frame slightly different; the rate was measured again from the raw Push frames.

### Measure Push screen margins on the rendered frame, not in the drawing code

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: tested
#### Rules
- **Measure every block edge and margin on the rendered 960x160 frame after drawing, because the drawing code can report correct margins while the pixels disagree.** [tested, 2026-11-16]
- **Enforce one equal margin on the screen's four outer edges only, and leave gaps between blocks and each block's own top and bottom free.** [tested, 2026-11-16]
- **Nudge text by 1 px for its side bearing after rendering, because the offset shows only on the rendered frame.** [tested, 2026-11-16]
- **Check each captured 960x160 frame for the same 18 px margin on all four sides, because frame-by-frame drift shows up there.** [tested, 2026-11-22]

#### Evidence
- 2026-11-15: the edges were measured on the rendered image, not just in the drawing code; the margin must be measured on the rendered frame, not trusted from the drawing code.
- 2026-11-15: a review narrowed the spacing rule to the top, bottom and sides of the screen. Checker re-run: the mock passes with 18 px on all four sides, a real Push screen fails with 15/18/3/15 px.
- 2026-11-15: a 1 px margin miss on the right and bottom was fixed; the text side bearing is 1 px, so the tabs were nudged by 1; all four frames then passed the margin check at 18 px.
- 2026-11-21: all screens keep the same 18 px margin on all four sides (25 of 25 frames checked).

### Mirror the Live panel on the Push home screen: encoders 1-2 for algorithm and feedback, 3-8 per operator

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: tested
#### Rules
- **Assign Push home-screen encoders 1-2 to the algorithm and feedback, 3-8 one per operator, with the jog wheel scrolling rows and a jog press opening that row's section.** [tested, 2026-11-14]
- **Let the six operator strips sit on the 64 px grid with 16 px gaps rather than under encoders 3-8, because forcing alignment stretches the layout.** [tested, 2026-11-16]
- **Highlight the jog-selected row across all six operator columns and toggle an operator between RATIO and FIXED Hz on a double tap.** [observed, 2026-11-16]
- **Make the jog wheel page through banks and the eight encoders adjust the current bank's values, matching the stock Live 13 navigation model.** [observed, 2026-11-16]

#### Evidence
- 2026-11-13: encoders 1-2 sit over the voice name and the 32-algorithm chart (Algorithm, Feedback); encoders 3-8 sit over operators 1-6 in the panel's column style. The locked jog wheel picks the row, and pressing it enters the existing section screens.
- 2026-11-15: a review asked that each operator not align with the dial, because that stretches everything and looks off. Six strips then passed the checker at 64 px wide with 16 px gaps.
- 2026-11-15: turning the jog wheel to select parameters highlights them; a double tap on pitch turns it to FIXED. The mock then showed six levels lit on the Level row and operator 4 at 440 FIXED Hz.
- 2026-11-15: using the jog wheel to select a new bank of parameters, with the dials adjusting each, was judged right; in Live 13 the jog wheel pages through a device's banks.

### Name every knob in all view states, including framed left-side sections

Live: not stated | Push: not stated | recorded: 2026-11-22 | confidence: observed
#### Rules
- **Show VOICE and ALGORITHM above knobs 1-2 whenever Voice, Algorithm, Pitch EG, LFO or Mod is framed, because the knobs still act with nothing opened.** [observed, 2026-11-22]

#### Evidence
- 2026-11-21: nothing was named while a left-side item was framed. Knob 1 still changes the voice and knob 2 the algorithm, but nothing said so; fixed and verified on the rig.

### Never draw a single near-closed SVG arc; split it, because rounded caps push it off-centre

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: observed
#### Rules
- **Never draw a single SVG arc that nearly closes; its round line caps meet off-centre, so use a full circle or two arcs instead.** [observed, 2026-12-04]

#### Evidence
- 2026-11-25: in a first render, near-full arcs drew off-centre (the rounded endpoints of an almost-closed SVG arc).

### Never stretch envelope or key-scaling graphics; reuse the drawing at one uniform scale factor

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed
#### Rules
- **Scale an envelope or key-scaling drawing by one factor in both axes or redraw it; never stretch it to fill a box, because that misrepresents the shape.** [observed, 2026-11-16]
- **Draw envelope editors on a fixed time scale with key-on and key-off markers measurably apart, because a picture stretched to fill the window hides stage-length changes.** [tested, 2026-11-21]
- **Draw all envelopes in a multi-envelope panel on one shared time scale, because stretching each to its own box makes a fast pluck and a slow pad look identical.** [observed, 2026-11-21]
- **Place a key-scaling split key where it actually sits on the drawn keyboard, because a split key always drawn in the middle misrepresents the scaling.** [observed, 2026-11-21]
- **Draw every envelope and key-scaling shape on one shared time scale so the boxes stay comparable, instead of stretching each curve to its own box width.** [observed, 2026-11-22]
- **Draw every envelope on one fixed time scale instead of widening its curve to fill the display, so shapes stay comparable between envelopes.** [observed, 2026-11-23]
- **Give each envelope picture its own zoom or per-curve time scale instead of one shared fixed axis, so a 1 ms attack is not squeezed into a few pixels.** [observed, 2026-11-25]

#### Evidence
- 2026-11-15: a review rejected stretched and scaled envelopes ("never do that, especially for envelopes"); the decision was saved as a standing rule.
- 2026-11-20: the picture was stretched to always fill the window, whatever the times. After the change the key-on and key-off markers measured about 62 px apart with fast stages and about 96 px with slow ones.
- 2026-11-20: every envelope was stretched to fill its box, so a fast pluck and a slow pad ended up looking alike and operators could not be compared; all six envelopes now share one time scale, so short ones are short.
- 2026-11-20: the scaling's split key was always drawn in the middle, wherever it really is on the keyboard; the scaling is now drawn against a small keyboard with octave ticks, the split key where it really is.
- 2026-11-22: the open Pitch EG stretched its curve to fill the wider screen, which breaks the rule against stretching envelopes. Every envelope now uses one fixed time scale.
- 2026-11-23: the Init patch's envelope times are all about 1 ms. Because both curves share one fixed time scale (up to about 10 s), the attack and decay squeeze into the left edge of each picture.

#### Conflicts
- The 2026-11-25 rule (per-curve time scale or zoom) differs from the 2026-11-21 to 2026-11-23 rules (one shared fixed scale). The 2026-11-23 observation that 1 ms envelopes squeeze into the left edge led to it, so the 2026-11-25 rule is newer; both are kept.

### Paint Push knob rings with live_dial_fg because Live 13's live_dial_bg is transparent

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Paint knob rings with the live_dial_fg theme colour on Push faces, because Live 13 reports live_dial_bg as [0,0,0,0] and the rings otherwise disappear.** [tested, 2026-11-13]
- **Set activefgdialcolor to colour a live.dial's track ring, because the inactive-state colour attributes leave it dark.** [tested, 2026-11-25]

#### Evidence
- 2026-11-12: Theme probe returned live_dial_bg [0,0,0,0]; Live draws the ring in live_dial_fg, so drawing switched to that and the rings then drew.
- 2026-11-24: the track ring is `activefgdialcolor`; the inactive-state colours were the ones that had been set.

### Per-voice LFO visualisations freeze when no note is held

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: observed
#### Rules
- **Decide explicitly whether a device's LFO is note-driven or free-running, and expect per-voice visualisations to freeze with no note held.** [observed, 2026-12-04]

#### Evidence
- 2026-11-27: Meld's bars only move while a note plays, because each note gets its own LFO. A device whose LFOs run all the time, also without notes, behaves differently.

### Porting a face's gestures: reuse the original drawing code and prove byte-identical MIDI output

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Port gestures line by line from the existing code and compare every emitted MIDI byte with the original, because identical bytes prove parity.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: every gesture in the face's guide sends the same MIDI bytes as the original Max face's code, checked byte by byte in the bridge log.

### Push 3 browser layout grid: 121 px columns from x 14, 20 px rows from y 54, baselines 14 and 154

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Lay out Push browser faces on Live's grid: 121 px columns from x 14, 20 px rows from y 54, header baseline 14 and bottom baseline 154.** [tested, 2026-11-13]
- **Cap value slider bars at 180 px and keep every row at least 13 px clear of the menu row, because longer bars overflow the page and tight rows collide with it.** [tested, 2026-11-16]

#### Evidence
- 2026-11-12: everything starts at the Push's column edges, x = 14, 135, 256, ... (every 121 px). Icons sit on that edge and their text starts 22 px after it. List rows: one every 20 px, baselines at 54, 74, 94 and 114. Bottom row: baseline at y 154. Selected row: a solid white bar 18 px tall.
- 2026-11-15: slider bars are capped at 180 px so the rows stay compact, and the rows sit at least 13 px clear of the menu row.

### Push 3 button glow: dim grey 64/255 does not render on the virtual face

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed
#### Rules
- **Use light grey (about 204) rather than dim grey 64 for an idle Push button glow, because 64 does not show on the virtual face and real-hardware brightness is unconfirmed.** [observed, 2026-11-15]
- **Use a grey near 90 and a line about 1.2 px for idle rings and secondary marks on the Push face, because greys around 49 of 255 read as invisible.** [tested, 2026-11-17]

#### Evidence
- 2026-11-14: the dim grey (64 out of 255) doesn't show on the virtual face, so all seven idle buttons look off there. The real buttons may show a faint glow.
- 2026-11-16: empty rings were very faint (brightness about 49 out of 255) and needed a lighter grey or a thicker line; final spec: 1.2 px line in grey 90.

### Push 3 display-button labels can be repainted, but their Live actions cannot be changed

Live: 13.0b25 | Push: virtual | recorded: 2026-11-12 | confidence: observed
#### Rules
- **Only relabel Push's top and bottom display buttons when Live's assigned action (bank or device select) is acceptable, because repainting changes the drawing, not the behaviour.** [observed, 2026-11-12]
- **Grab an upper display button with Track_State_ButtonN (CC 102-109) and a lower one with Track_Select_ButtonN (CC 20-27), holding them only while the device needs them, because the control names run opposite to the Push 2 habit.** [tested, 2026-11-12]
- **Leave the button row below the Push screen to Live, because claiming it for device UI fights live.banks paging and device selection.** [inferred, 2026-11-13]
- **Check what Live assigns to a Push upper button before grabbing it on a device screen, because grabbing buttons 1-7 on the home screen removed Live's bank tabs from button 1.** [observed, 2026-11-15]
- **Hand the upper display buttons back to Live while the device is unfocused and take them over only on focus, because owning them on the home screen swallows the press that would focus the device.** [tested, 2026-11-16]
- **Re-send the upper-button LEDs about once a second while the device owns them, because Live repaints those buttons just after the device takes control.** [observed, 2026-11-22]

#### Evidence
- 2026-11-11: the button labels in the top and bottom rows can be repainted, but the buttons still do what Live assigns. A button labelled 'Stamp' would still select a bank or device: the look can be faked, not the function.
- 2026-11-12: Live 13.0b25 virtual Push, probe value observers on Track_Select_Button7 (id -9) and Track_State_Button7 (id -10): sending CC 109 (upper 8) logged value 127/0 on -10, CC 27 (lower 8) on -9. A modular-synthesizer device's Push script then grabbed Track_State_Button7 as its Patch toggle and Track_Select_Button7 as Cancel (grab_control -> 1) and both worked.
- 2026-11-12: Live keeps that row for its own bank and device selection, so using it means grabbing the row, and that fights with live.banks paging.
- 2026-11-14: on the home screen, buttons 1-7 belonged to the device and did nothing when pressed. The one that is missed is button 1: pressing it no longer shows Live's bank tabs.
- 2026-11-15: pressing the display button above a device did nothing, because its script took over those buttons on the home screen, so Live never got the press and the device could not be focused. After the change pressing the button focused the device and the log shows the switch.
- 2026-11-21: Live repaints the upper buttons right after the device takes them, so the device re-sends their lights every second. It works, but the cause is not found.

### Push 3 face composition: one shared drawing band, one extras line, sections on the 121 px grid

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: tested
#### Rules
- **Place every main Push face drawing in one shared band (y 16-124) with small extras on a single line under it, edges on the 121 px grid.** [tested, 2026-11-14]
- **Lay every focused Push view on one margin on all four sides with one gutter size, and start and end each block on shared top and bottom lines.** [tested, 2026-11-16]

#### Evidence
- 2026-11-13: a mock with no shared lines had tops and bottoms that did not line up, so the eye found no row. Proposal: every main drawing sits in the same band, y 16 to 124, with sections on the Push's 8 columns and the 121 px encoder grid. The review judged the result good.
- 2026-11-15: the rule was made standard for building focused views as a sign of quality. The checker then returned 18 px on every side and both 18 px gutters.

### Push 3 jack pitch ranges 10.3-22.7 px, so a 13 px selection ring reads without zooming

Live: not stated | Push: tethered | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Keep the jack selection ring at 13 px and skip zoom for dense Push 3 modules, because jacks sit as close as 10.3 px and the ring stays readable.** [tested, 2026-11-13]
- **Keep operator or label boxes larger than 22 x 13 px when their numbers must be read on the Push screen, since 11 px digits are hard to read on hardware.** [tested, 2026-11-14]

#### Evidence
- 2026-11-12: jacks sit 10.3 px apart (a sample-and-hold module) to 22.7 px (a VCA module); the 13 px ring is readable even at 10.3, and the bottom row names the jack. Zoom only matters below about 10 px.
- 2026-11-13: the boxes are about 22 x 13 px on the Push screen, so the numbers are small (11 px). If they are hard to read on the hardware, the next step is larger boxes.

### Push 3 pads, MPE, XYZ, Rhythm Generator and LED colour: what Live and the hardware do (virtual Push findings)

Live: not stated | Push: virtual | recorded: 2026-11-04 | confidence: tested
Findings come from building and hand-testing the virtual Push (a Max face plus bridge at the time, driving Live's own Push software; the face is now a browser page in the virtual-push repository) on 2026-10-30. Findings about what the virtual Push does are not hardware results unless stated.

#### Rules
- **Test XYZ by dragging or bending, not pressing.** X, Y and Z respond only to MPE slide, bend and pressure; a plain press changes nothing, and the Push software writes the mapped parameters directly with no MIDI sent. [tested, 2026-10-30]
- **Drive Rhythm Generator Length, Density, Pattern and Shift with CC 4, 5, 7 and 8.** Pad notes move the same sliders only together with MPE slide: Length 40/48/56/64, Density 41/49/57/65, Pattern 42/50/58/66, Shift 43/51/59/67, bottom to top. Ranges: 1-16 steps, 1-16 notes, 1-3002 pattern variations, shift +-8; the screen showed "Rhythm Length: 16 Steps". [tested, 2026-10-30]
- **Enable MPE in the Push's Setup before sending pad notes on per-note channels.** With MPE off, Live's Push script takes pad notes only on channel 1; a pad note on channel 6 was logged as an unknown message while the same note on channel 1 was accepted silently. [tested, 2026-10-30]
- **Send pad slide and bend only with MPE on.** With MPE off a slide sent as CC 74 on channel 1 is the same message as encoder 4, and sliding on a pad moved the clip's Start Offset. [observed, 2026-10-30]
- **Read sysex 3B (set arbitrary RGB, `3B 00 <pad> <r> <g> <b>`) in any face that mirrors XYZ.** Live repaints the 16 XY pads with it 8 to 17 times a second while a finger is down, so palette colours alone show none of that glow. [tested, 2026-10-30]
- **Draw palette colours 123 and 124 as faint lifts on a dim base, not as dark pads.** Live uses these two dim greys for empty sequencer steps, in-scale melodic pads and empty drum pads, and a dark draw makes most layouts look off. [observed, 2026-10-30]
- **Draw an unlit pad as flat cream and a lit pad as light added from the centre outward.** Light only adds: a dim LED colour gives a faint glow and a pad never looks darker than an unlit one (read from a photo of the hardware). [observed, 2026-10-30]
- **Show a Push press as the LED lighting up, never as a recessed key.** Draw keys raised and uniform, because the real hardware has no recessed keys and shows all state through LED lighting. [observed, 2026-10-30]
- **Before a turn test, check whether the Swing/Tempo encoder is on Tempo.** Pressing it (CC 14 push) switches its target, and an earlier test left it on Swing so the turn moved the groove amount. The Tempo knob centre press cycles three pages (Tempo, Swing Amount, Global Groove Amount); the Volume knob has four pages; the rim turn changes the shown value. [observed, 2026-10-30]
- **Do not sign off Rhythm Generator writing or drum-layout step writing on the virtual Push.** No test wrote a generator pattern (whatever the preset, selected drum, Play or Record), and in the drum sequencer pressing steps 1 and 5 wrote notes at G#5 and C6 (MIDI 92 and 96), the step pads' own note numbers, not the selected snare, because the fake does not send the grouped-pad input the hardware does. Only a hardware capture can settle the write path. [observed, 2026-10-30]
- **Drive Performance Mixer and Custom Layout faders with MPE, one channel per pad carrying slide, because a plain press does nothing and the virtual Push does not yet mirror the real Push's pad-grouping sysex.** [tested, 2026-11-12]
- **Use MPE slide for the Push 3 fader-style pads instead of assuming fader behaviour.** [observed, 2026-11-12]

#### Evidence
- 2026-10-30: XYZ responds only to slide and bend: a plain press does nothing, and the Push software sets the parameters directly with no MIDI sent.
- 2026-10-30: Rhythm Generator note and CC tables as listed; writing the pattern never happened, whatever the preset, selected drum, Play or Record; pressing steps 1 and 5 in the drum sequencer wrote two notes into the clip, at G#5 and C6 (MIDI 92 and 96).
- 2026-10-30: a pad note on channel 6 was logged as unknown message, while the same note on channel 1 was accepted silently; with MPE off, a slide was sent as CC 74 on channel 1, which is also encoder 4.
- 2026-10-30: the pattern repaints 8 to 17 times a second while the finger is down; palette 123/124 are two dim greys; light only ever adds; the hardware has no recessed buttons, the status is always shown through LED lighting.
- 2026-10-30: hand test: the Tempo press cycles three pages (Tempo, Swing Amount, Global Groove Amount); Volume has four pages.
- 2026-11-11: Performance Mixer and Custom Layout faders work only with MPE input: each pad on its own channel with a slide value; a plain press does nothing. The real Push merges a fader's pads into one strip with a pad-grouping sysex that already existed in Live 12; the virtual Push doesn't copy that yet.
- 2026-11-11: the fader-pad question is settled: they respond to MPE slide.

#### Conflicts
- None.

### Push 3 parameter cell geometry: 21 px dial radius, 300-degree arc, y bands and 121 px column pitch

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Draw parameter-cell dials with radius 21 px centred at y 96.5, a 60-degree bottom gap (300-degree arc), names at y 25-34, values per the measured bands and a 121 px column pitch.** [tested, 2026-11-12]
- **Reserve the thin strip under each dial (y 116-140) for per-encoder glyphs, or draw inside our own picture when a column has no Live dial.** [observed, 2026-11-17]

#### Evidence
- 2026-11-11: dials: radius 21 px, a 60 degree opening at the bottom (300 degrees of arc), centred at y 96.5. The centre x is 35.5 + 121*k for column k (an earlier batch measured it against 122*k, hence the spread).
- 2026-11-16: a per-encoder glyph must live in our drawing area. That means the thin strip under the dial (y 116-140), or inside our own picture when the column has no Live dial.

### Push 3 screen curves: draw on one pixel row or they read one pixel thick

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Rasterise 1 px Push curves onto a single pixel row (not between two rows) and make nodes 11x11, or curves measure thicker than the stock screen.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: curves and nodes came out one pixel too thick at first. They were drawn between two pixel rows instead of on one; this was fixed and measured again.

### Push 3 screen height fits about six 20 px rows, so eight jacks need scrolling or a zoomed view

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Plan scrolling or a zoomed module view when a Push 3 face needs more than about six rows, since eight jacks at 20 px pitch do not fit 160 px.** [observed, 2026-11-13]
- **Use 11 px text with 13.6 px line spacing to fit four columns of eight voice rows in the reduced unfocused Push band instead of scrolling.** [observed, 2026-11-16]

#### Evidence
- 2026-11-12: eight jacks at Ableton's 20 px pitch don't fit in 160 px, so the rack view needs its own decision (the rack view then used 16.6 px jack rows).
- 2026-11-15: all 32 voices of the bank on the right, in 4 columns of 8 rows. They still fit, with smaller line spacing (13.6 px, text at 11 px). The current voice sits on a bar in the track colour.

### Push 3 screen ignores partial alpha: paint black behind anti-aliased shapes and text

Live: 13.0b25 | Push: virtual, tethered | recorded: 2026-11-16 | confidence: observed
#### Rules
- **Paint opaque black (alpha 1) behind small anti-aliased shapes and text drawn into the live.push jit_matrix from a v8 MGraphics, only over the area the drawing needs, because the Push shows any pixel with alpha above 0 at its full colour, so soft edges become hard blocks.** [observed, 2026-11-16]
- Unfocused views must keep everything outside the drawing transparent (alpha 0), so the black patch stays local to the drawing; black under Live's own black band is invisible.

#### Evidence
- 2026-11-16: Live 13.0b25 virtual Push, a synthesizer device's dot display (v8 -> live.push, MGraphics left transparent). A filled circle of radius 2.5 px arrived in frame.bin as a solid 5 x 5 block with all four corners at red 255. With an opaque black rectangle drawn first, the same circle arrived round: corners 24-57, edge pixels 189, centre 255. 1 px grey rings and the label text became thin as intended.
- Not yet separated: whether live.push or the Push's display path drops the partial alpha; a real Push 3 is untested.
- 2026-11-16: a small 5 px orange dot arrived as a solid 5 x 5 block with all four corner pixels at full colour; after the opaque backing the corners measure 24-57 of 255 and the dot reads round.

### Push 3 screen rendering route: v8 MGraphics is the fastest measured conversion path

Live: not stated | Push: standalone | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Convert Push screen frames with v8 MGraphics (30 conversions in 6 ms) and measure a route alone, since idle routes keep running and blur CPU comparisons.** [tested, 2026-11-12]
- **Do not route Push screen frames through Max as text, since converting Live's roughly 39 fps of 960x160 frames that way costs more CPU than offloading drawing to a browser saves.** [observed, 2026-11-12]

#### Evidence
- 2026-11-11: v8 `MGraphics` is quick (30 frame conversions in 6 ms) and the most likely to work on a standalone Push. The four routes' CPU cost could not be separated: Live stayed at 74-77 % whichever was selected, because the unused routes keep running.
- 2026-11-11: a design note says sending Live's roughly 39 fps of 960x160 frames through Max as text costs more than the browser saves.

### Push 3 screen: grow primary pictograms and shrink auxiliary indicators to fill space

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **When Push 3 screen space is left over, enlarge the main pictograms and reduce secondary indicators instead of leaving empty space.** [observed, 2026-11-13]

#### Evidence
- 2026-11-12: a review found a screen left quite a bit of empty space, which is not ideal: first reduce the size of the sliding keyboard and increase the size of all pictograms.

### Push 3 screen: outline sections with the jog wheel instead of labels

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Outline the active Push 3 screen section with a jog-wheel-moved frame and let the encoders follow it, instead of labelling every control.** [observed, 2026-11-13]
- **Once the jog wheel frames a section, give every parameter inside it its own encoder so each control is a separate automatable Live parameter.** [observed, 2026-11-14]
- **Inside the jog-wheel frame, give each parameter its own encoder and avoid Shift, touch-strip and hold modifiers, which are already-free gestures left unused by the jog-wheel grammar.** [observed, 2026-11-14]
- **On a matrix page, move a jog-wheel cursor across the cells, use a jog click to toggle that route, a left nudge to leave the page, and reserve the encoders for the amounts.** [observed, 2026-11-16]

#### Evidence
- 2026-11-12: a review found there were still too many labels and asked to use the jog wheel to highlight sections, as an earlier device did, which means it can outline the ADSR or key scaling.
- 2026-11-12: with the jog wheel per section, a dial can serve each parameter (one encoder per parameter on an FM synth device).
- 2026-11-13: One encoder per parameter inside the framed section. This replaces the earlier ideas of Shift for fine pitch, the touch strip for detune and a 2-second hold.
- 2026-11-13: the grey-out is real: the sections you aren't on are drawn at 40% brightness, while Algorithm stays bright. Live's own Push screens never dim anything; they show focus with one marker.
- 2026-11-15: instead of a frame, the selection is shown by dimming everything else, because an outline would push past the margins.
- 2026-11-15: the jog wheel moves a cursor across the 9 dots, a click switches that route on or off, and a left nudge leaves the page; this was accepted and the three placeholder routing encoders were removed.

#### Conflicts
- Contradiction (2026-11-16, 2026-11-15): show jog-wheel selection by dimming the other sections because a frame would push past the outer margins, versus outline the active section with a jog-wheel-moved frame; the 2026-11-15 margin observation is newer and stronger than the observed outline rule.

#### Reference claims
- **Never dim unfocused sections to show focus; keep every section at full brightness and mark the focused one with a single frame or marker.** [inferred, 2026-11-14]

### Push 3 screen: show encoder values only while touched to free space for pictograms

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Show a Push 3 encoder value only while its encoder is touched: dropping the always-visible row frees about 18 px so pictograms can grow by roughly a third.** [observed, 2026-11-13]
- **Omit permanent labels as well as the always-visible value row, so the screen carries only values revealed on encoder touch.** [observed, 2026-11-14]
- **On faces whose drawing already encodes the state, print no numeric read-out even while touched: the drawing is the readout and the numbers crowd it.** [observed, 2026-11-14]

#### Evidence
- 2026-11-12: a review found that values need not be visible at all times; a value can appear only when the knob is touched, which highlights the part being changed. Merging each encoder's name and value onto one line frees about 18 px.
- 2026-11-13: show values only while an encoder is touched; use as few labels as possible.
- 2026-11-13: a review asked not to show the value, because the design is self-explanatory and looks too cramped with it.

### Push 3 screen: where a device picture fits, frame format and rate, blanking, and track colours

Live: 12.4.15, 13.0b25 | Push: virtual, tethered | recorded: 2026-11-04 | confidence: tested
#### Rules
- **Send a `jit_matrix` message to `live.push` to draw a custom picture on the Push 3 screen.** The route is undocumented but works on a tethered Push 3, with Live's own labels, banks and parameters still drawn on top. [tested, 2026-10-29]
- **Build the frame at its native pixel size and send it from the top-left; the Push does not scale it.** A 480 x 80 frame keeps its native size in the top-left corner. Use alpha for fades: at alpha 255 the frame fully hides the device name and the yellow track tag. [tested, 2026-10-29]
- **Draw a picture only where Live draws nothing above it: the band y 116-140 and the columns of empty encoder slots.** Live paints names, values and dials on top of the picture, and an empty encoder slot draws nothing even over an opaque frame. Leave leading slots empty where the picture needs the space (an orbit demo with Speed, Density, Spread, Glow in slots 5-8 and the left slots empty ran correctly). [tested, 2026-10-29 and 2026-10-31]
- **Plan art around the solid black tab Live draws at the top-right of each active parameter column on the name row.** The tabs sit on top of a picture and cannot be painted over. [observed, 2026-10-29]
- **Send at most 30 new pictures a second; the screen shows about 30 whatever the device sends.** Rate 18 gives 18 on screen and rate 30 gives 29.5; devices sending 30, 39, 60 or 120 fps showed 29-30 new pictures a second on the tethered Push; faster rates only cost CPU. [tested, 2026-10-31]
- **Keep sending pictures for as long as the screen must show content.** After sending stops the screen holds the last picture for a while (delay not timed) and then blanks on its own; at 5 pictures a second the picture was steady. [tested, 2026-10-31]
- **Send one all-zero frame when stopping a picture, or the last frame stays on the screen as a stripe.** After a clearing frame the screen is fully back. [tested, 2026-10-29]
- **A `live.push` picture stays visible over every bank page; Live does not hide it per bank.** A device that wants different pictures per page must know the page itself. PushOrbitDemo drawn on bank 1 "Orbit" and bank 2 "Run" stayed visible three times each way. [tested, 2026-10-30]
- **Encode and decode Push screen frames with the Push 2 layout:** header `ff cc aa 88`, 160 rows of 2048 bytes, XOR key `e7 f3 e7 ff`; recorded Push 3 frames decode correctly only with it. [tested, 2026-10-30]
- **A program that drives the Push screen over libusb needs no start-up commands:** claim interface 0 only (vid `0x2982`, pid `0x1969`), send frames at 5-30 per second (150 frames at 30 per second ran with no USB error, Live closed), and keep sending. [tested, 2026-11-01]
- **Colour screen elements with the Push screen colour for the track's `color_index`, not Live's RGB for the track.** Live's RGB for one track is 153 114 75 while the Push draws 172 113 32; the index-3 yellow drew as 238 218 57. Read it live and redraw on change. [tested, 2026-10-31, virtual Push, BGR565]
- **A muted track is drawn grey on the Push screen whatever its colour.** Check mute state before judging a colour (unmuting showed teal). [observed, 2026-10-30]
- **Keep custom graphics in the free columns left of the rightmost encoder dial, because Live overlays its own parameter label in that column.** [observed, 2026-11-09]
- **Plan for the Tempo, Swing and Volume overlays to dim the whole picture from y 0 to y 140 while an encoder is touched, with a black linear gradient (zero by y 138) and an 8-step fade gone roughly 270 ms after release.** [tested, 2026-11-11]
- **Do not promise a device-side pixel-identical copy of a stock Push overlay: text rendering, Live's own widgets above the picture, and the 30 picture/s cap plus latency prevent it even when the dimming and dots match.** [tested, 2026-11-11]
- **Draw live.push pictures with the stock Push 3 vocabulary (1 px track-colour curves with no fill or axis, 11 px nodes, 2 px line icons in the dial square at x 15+121k and y 76-117, icon rows at y 45-54, content from cellX 14+121k) and never redraw parameter names, values or dials, because Live draws those itself when the parameter is in the shown bank.** [tested, 2026-11-11]
- **Validate Push screen output by pixels or a contact sheet, not by frame rate, because a black scene still arrived at about 60 fps.** [tested, 2026-11-12]
- **Measure Push screen refresh with content that changes faster than the screen, never with a slow source video whose own update rate sets the result.** [observed, 2026-11-12]
- **Draw the device picture as a middle layer: it hides the top row (device tabs, name, button labels) and the bottom-row bank tabs, while encoder names, values and dials still draw in front of it.** [tested, 2026-11-12]
- **Expect a device-driven fade to reach only about 30 fps (7 frames) against about 40 fps (9 frames) for the stock overlay, and budget frame count accordingly.** [tested, 2026-11-12]
- **Draw the accent from the track colour and keep every other role a fixed neutral: names mid grey (~106), dial tracks dark (~24-28), highlights white, muted tracks grey.** [tested, 2026-11-12]
- **Budget roughly 108 ms from a turn to a device redraw and avoid smooth gradients, because 16-bit RGB565 colour bands with a green bias.** [observed, 2026-11-12]
- **Resend the last cached frame about five times a second at rest, because the Push screen blanks if pictures stop arriving.** [observed, 2026-11-13]
- **Keep one accent colour per Push screen and never assign a colour per operator or section.** [observed, 2026-11-14]
- **Target Push firmware 13.0b25 or newer for custom device screens, since the screen failed under Live 12 and drew correctly after the update.** [observed, 2026-11-15]
- **Rely on Live to clear the device picture when Push shows another device, and send the all-zero frame only to stop a picture while the device stays shown.** [tested, 2026-11-17]
- **Redraw only when the picture changes and cap the redraw rate at about 60 a second, since the screen itself refreshes only about 31 times a second.** [observed, 2026-11-18]
- **Take picture colours from Live's palette through TrackColor and Colors instead of hard-coding RGB values.** [observed, 2026-11-18]

#### Evidence
- 2026-10-29: a probe device on a tethered Push 3: at alpha 255 our frame fully hides the device name and the yellow track tag; a frame keeps its native pixel size and sits in the top-left corner; a left-over stripe when sending stopped was fixed with a clearing frame, and the screen was confirmed fully back; an orbit demo ran correctly; a black tab sits at the top-right of each column.
- 2026-10-29: a first impression that 60 fps looked smooth on the Push is corrected by the 2026-10-31 measurement to about 30 new pictures a second.
- 2026-10-30: the Push 3 screen protocol is the Push 2 one: ff cc aa 88 header, 160 lines x 2048 bytes, XOR key e7 f3 e7 ff. Pixel format and XOR key are confirmed correct. A muted track stays grey.
- 2026-10-31: screen map from frames Live sends to the virtual Push, checked on the pages of a test device; the yellow recolour matched Live 12.4.15's Push 3 colour mapping.
- 2026-10-31: a stress-test device with a USB capture: "Rate 18 gives 18 on screen and Rate 30 gives 29.5 ... capped at about 30 distinct frames per second whatever the Rate".
- 2026-11-01: a screen test on the tethered Push: when sending stopped, the screen held the last picture for a while, then went blank on its own.
- 2026-10-31: colour via palette tables, verified on the virtual Push with a test device.
- 2026-11-08: a design chose the free columns left of the dial so Live's own labels stay readable; anything bigger would cover Live's labels.
- 2026-11-11: Live 13.0b25, virtual Push, exact frames from an overlay test device: brightness factor k(y) = 0.9936 - 0.007191*y (0 from y 138), rows 141-159 untouched; one k per row predicts 115010/115010 dimmed pixels within 1 RGB565 level in all six captures (Tempo, Swing, Volume; Simpler and a full-opacity device picture). Device picture and Live's own parameter names/values are dimmed, not hidden. White text cap top y 99, baseline 118, x 14; dots 6x6 white (selected) and 4x4 at opacity 0.475 at y 132-137. Appears in one frame 30-46 ms after touch; fades in 8 linear steps about 25 ms apart starting 50-76 ms after release, gone after 243-271 ms.
- 2026-11-11: the overlay test device (replica overlay against the stock one): dim region 100% within 1 level, dots 100%, text box within 1 px, but text pixels 85.3% within 1 level (Max's Ableton Sans ExtraLight 28.25 vs the Push renderer, inked-pixel overlap 0.65-0.67), Live's cell-0 name/value not dimmable (93.0%), appear +215.7 ms vs +41.9 ms, turns +120-141 ms vs +40-46 ms, fade start +303.8 ms vs +50.0 ms, 7 fade pictures vs 9 at about 40 fps.
- 2026-11-11: measured on Live 13.0b25's Push 3 frames (virtual Push, BGR565) across 38 stock devices; a theme gallery device verified 2026-11-11: accent core 213 20 8 exact, 1 px curve on one row, nodes 11x11, icon row y 45-54, waveform y 101-114, icons within 1 px of the dial square.
- 2026-11-11: the frames do arrive, about 60 per second, but they are empty (a black scene).
- 2026-11-11: the Push picture itself changed about 9 times per second during the movie scene. That clip is only 15 fps to begin with, so this number doesn't yet tell us the Push's own limit.
- 2026-11-11: behind our picture (an opaque picture covers them): the top row (device tabs, device name and the labels above the display buttons) and the bottom row (bank tabs). In front of our picture: each encoder's name, value and dial, and a small tab at the top-right of each parameter column.
- 2026-11-11: replica fade frames 7, 22 to 51 ms apart, against 9 stock frames 21 to 26 ms apart. The stock fade runs at about 40 frames a second; a device gets about 30.
- 2026-11-11: a review found "colours always follow the track colour" only half true; the sweeps then matched value-text, dial-arc and tab-fill colours for 70/70 indices against Live 12.4's track-colour map after 16-bit rounding.
- 2026-11-11: 16-bit RGB565 colour (banding, the green bias), about 30 device pictures a second, about 108 ms from a turn to a device picture. Live's own animations are faster (overlay fades run at 40 frames a second).
- 2026-11-11: a painter in Max repainting a full-size picture of the Push 30 times a second, including the body and every pad, resized images on each repaint. That kept Max's main thread at 63-90% of a core.
- 2026-11-12: at rest, resend the same picture about 5 times a second, because the Push screen blanks if pictures stop.
- 2026-11-17: Looplet 1.4 beta (Ableton): its Push display configuration unpacks TrackColor into red, green, blue and alpha and divides by 255 as the highlight colour, and uses the Colors entries BackgroundGray and InactiveGray for lane colours. On the virtual Push the picture's highlight matched the track colour.
- 2026-11-17: Live 13.0b25 virtual Push: EQ Eight added after Looplet and shown on Push; screen showed EQ Eight only, no stripe; back to Looplet with CC 102 twice restored the picture. Looplet's own comment says its graphics are automatically cleared when this device is no longer the active device; it sends a 1x1 opaque black jit.matrix on deactivation.
- 2026-11-17: Ableton's own Looplet offers up to 60 pictures a second but the Push 3 screen showed 31 distinct ones while playing, confirming the ~30 per second cap.
- 2026-11-17: Looplet redraws only on change, up to 60 a second, though the screen shows 31.
- 2026-11-17: Looplet takes its colours straight from TrackColor and Colors, as part of the same drawing route as ours.

#### Conflicts
- **Frame rate.** A first impression (2026-10-29) called 60 fps smooth on the Push. Later measurements (a USB capture on the tethered Push, 2026-10-31) show the screen changes at most about 30 times a second at any send rate. The measured 30 fps cap wins; the 60 fps impression is superseded. Settled.
- Contradiction (2026-11-17): colour from view_state TrackColor and Colors, which carry the exact Push screen colours, versus the rule to colour by the Push palette for color_index rather than Live's RGB, with the 2026-11-17 view_state observation newer than the palette-only finding.

#### Reference claims
- **Cache per-element images and paste only the changed regions, because redrawing the whole Push body at 30 fps with per-frame image resizing kept Max's main thread at 63-90% of a core.** [inferred, 2026-11-12]

### Push 3 screens omit gesture hints and follow Ableton's own navigation UX

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Do not draw navigation hints such as 'nudge left to exit' on a Push screen; follow Ableton's Push UX, which users already know.** [observed, 2026-11-13]

#### Evidence
- 2026-11-12: a review found no need to add nudge left or right information, because the screens follow Ableton's Push UX and users will know it.

### Push 3 standalone planning constraints: v8ui does not render and a screen-grab route has nothing to copy

Live: not stated | Push: standalone, tethered | recorded: 2026-11-04 | confidence: observed
#### Rules
- **Do not rely on a v8ui rendering on Push 3 standalone.** Design the parameter surface as a laptop-side v8ui that drives `live.*` controls, with the Push banks as the second surface, and route every write through one `live.*` funnel. This was adopted at an early project milestone after a v8ui did not render on standalone, and reaffirmed the next day. The custom-screen route that does work (`live.push` picture) was observed tethered, so it does not contradict this. [observed, 2026-06-13]
- **On Push 3 standalone, skip jit.desktop and any screen-grab route; draw the face from data, since no display server means there are no screen pixels to copy and the object may be absent from the Linux Max build.** [inferred, 2026-11-13]

#### Evidence
- 2026-06-13: an early project (milestone 0): "Push 3 standalone does not render v8ui; dual-surface architecture adopted"; reaffirmed on 2026-06-14.
- 2026-11-12: On Push 3 standalone a v8ui's paint() never runs because headless Live has no view for it to draw (observed in that project, June).
- 2026-11-12: jit.desktop needs a window system. It copies pixels that the operating system has already put on a screen. With no screen, it has nothing to copy, and the object may not even exist in the Linux Max build.

### Push 3 stock overlay dims with a per-row black gradient over y 0-140

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Apply one black-gradient factor per row over y 0-140 when dimming a fake Push overlay, and leave y 141-159 untouched.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: One factor per row predicts every dimmed pixel within 1 level, in all six captures (115,010 of 115,010 pixels each). The bottom row of track tabs (y 141 to 159) is untouched.

### Push 3 stock overlay page dots: 6x6 selected, 4x4 at 47.5% otherwise, over y 132-137

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Draw the selected page dot 6x6 px and the others 4x4 px at 47.5% opacity over y 132-137, with three dots for Tempo and Swing and four for Volume.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: The page dots are white squares at y 132 to 137: the selected one 6x6 px, the others 4x4 px at 47.5% opacity. Tempo and Swing have three, Volume four.

### Push 3 stock overlay timing: one frame after touch, 8-step fade after release

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Budget the stock overlay at one frame (30-46 ms) after touch and an 8-step linear fade from 50-76 ms after release, gone by 243-271 ms.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: The overlay appears in one frame, 30 to 46 ms after the touch. On release it fades in 8 linear steps about 25 ms apart, starting 50 to 76 ms after release and gone after 243 to 271 ms.

### Push 3 upper-button LEDs accept only a fixed palette; map accents to the nearest colour

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: tested
#### Rules
- **Map a screen accent to the nearest entry of the Push upper-button palette and accept the approximation, because the button LEDs accept only a fixed colour set.** [tested, 2026-11-15]
- **Choose button LED colours from the full LED palette rather than the bright subset, because role colours such as salmon have no match among the bright colours and light as the wrong hue.** [tested, 2026-11-17]

#### Evidence
- 2026-11-14: CC 106 (the button above encoder 5) goes to palette 7 when the encoder turns, then back to 123 (dim). The closest colour the buttons can show is yellow, so the button reads a little yellower than the amber.
- 2026-11-16: the first face capture showed operator 1's button yellow instead of the carrier salmon. The button colour was picked from only the 26 bright LED colours, and none of them is salmon. After the fix, pressing button 5 lit it salmon.

### Push 3: a device-drawn knob picture lands one pull cycle after Live's own dial

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested
#### Rules
- **Budget one extra pull cycle (about 56 ms) when a device draws the knob picture, so knob-linked animation is not expected to feel instant.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: Live's own dial redraws about 52 ms after an encoder turn; a device picture takes about 108 ms (one extra pull cycle).

### Redraw controls larger instead of optically zooming a full-height Push region

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Redraw a framed region's controls larger instead of applying an optical zoom when the region already fills the screen height.** [observed, 2026-11-13]
- **Redraw a Push page's editors natively at Push resolution instead of shrinking a Live panel capture, because shrunk text becomes unreadable and selection dimming hides the editor.** [observed, 2026-11-16]

#### Evidence
- 2026-11-12: a device's regions already fill the full screen height, so a true optical zoom gains almost nothing. Instead, the three options redraw the framed region's controls larger.
- 2026-11-15: the editors were too small to read when shrunk from the Live capture, and the selection dimming covered them; each editor is redrawn natively at Push size instead.

### Redraw vendor diagrams as live drawings instead of copying printed artwork

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Redraw every diagram yourself as a live drawing driven by model data, never copy vendor artwork, so the pictures stay legally ours and follow patch values.** [observed, 2026-11-13]
- **Generate diagrams from the engine's own wiring tables so the picture always matches what the engine plays.** [observed, 2026-11-23]

#### Evidence
- 2026-11-12: the diagrams are live drawings in the faceplate's diagram style, not copies of the original maker's printed artwork.
- 2026-11-22: the drawings use the device's own wiring tables, so they match what the engine plays, not a hand-drawn copy.

#### Conflicts
- 2026-12-02: for third-party module panels the decision went the other way: display each developer's own panel artwork exactly as drawn rather than redrawing it, which keeps the work outside a no-derivatives restriction. Which rule applies depends on the artwork's licence; both stand.

### Remove duplicated information from a Push 3 screen

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed
#### Rules
- **Show each piece of information once per Push screen and drop repeated readouts, because doubling it wastes space.** [observed, 2026-11-15]
- **Let each editor grow from the left with its own labelled rows and values instead of adding a centre panel that repeats what the left side already shows.** [observed, 2026-11-16]

#### Evidence
- 2026-11-14: a review found that on the voice menu the voice column on the left doubles the information. The voice column was removed and the bank sheet extended to the left edge.
- 2026-11-15: a review rejected an additional window in the centre when the left side already has the information.

### Render audio-rate modulation as a min/max band instead of a moving point

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: observed
#### Rules
- **Switch to a min/max band once a source is too fast to follow as a point, because a screen that redraws 60 times a second turns anything above about 20 Hz into flicker.** [observed, 2026-12-04]

#### Evidence
- 2026-12-02: above about 20 Hz, a moving point is useless on a screen that redraws about 60 times a second. A saw on one lane was shown as a shimmering band whose width follows level. The Push screen shows about 30 new pictures a second (see the frame-rate finding), so the limit there would be lower; that was not measured.

### Reuse Ableton's own stock SVGs instead of hand-drawing icons from captures

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: tested
#### Rules
- **Use Ableton's real SVG artwork for stock controls instead of hand-drawing a copy from a screen capture, and keep Ableton's files out of your repository (see AGENTS.md, "Never commit").** [tested, 2026-11-25]
- **Render the SVG with MGraphicsSVG under a transparent live.text so the control keeps real Live behaviour.** [observed, 2026-11-25]

#### Evidence
- 2026-11-24: a review asked for the stock Ableton arrow-in-circle SVG on the extra panels; the face then used Ableton's own artwork instead of a drawn copy.
- 2026-11-24: drawn through MGraphicsSVG under a transparent live.text.

### Rule out partial-alpha handling before concluding small round elements cannot be drawn on Push

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: tested
#### Rules
- **When small dots or text render square or blocky on Push, test the partial-alpha handling before assuming a minimum-size limit for round drawing.** [tested, 2026-11-17]

#### Evidence
- 2026-11-16: first report: below about 5 px, a filled dot draws as a square. Corrected later: they looked square because the Push screen ignores partial transparency, and it was fixed on the rig: the dots arrive round.

### Run a rendered-frame margin checker on every focused Push mock

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: tested
#### Rules
- **Pass a margin-checking script a 960x160 render and each block's bounds so it prints every edge, the four margins and the gutters with PASS or FAIL; the script is not in this repository, and BUILDING.md describes the manual check.** [tested, 2026-11-16]
- **Require at least 18 px of margin on all four sides of every Push frame, and check it before committing.** [tested, 2026-11-16]

#### Evidence
- 2026-11-15: the checker measures a rendered 960x160 frame (block bounds, outer margins, gutters) and prints PASS or FAIL. Tested both ways: the new layout passes, the live screen fails.
- 2026-11-15: PASS on all four sides; later all five frames pass the check at 18 px on every side.

### Scaling a wide desktop panel to the Push screen height leaves large side margins and tiny text

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed
#### Rules
- **Do not simply scale a wide desktop panel to the Push screen height: a 588x169 panel shrinks to about 557 wide, leaves roughly 200 px black per side and about 8 px values, so plan margins or redraw.** [observed, 2026-11-13]
- **Scale the Live panel's six operator columns to fit between the Push margins instead of redrawing them, since together they then take 260 px.** [tested, 2026-11-16]
- **Budget about 11 px for ratio text when Live's columns are scaled into the Push frame, and enlarge the columns evenly at the cost of the right panel if it is unreadable.** [tested, 2026-11-16]
- **Lay out every Push 3 screen drawing on a 960 x 160 canvas, the resolution confirmed against the Push notes.** [tested, 2026-11-17]
- **Redraw panel-proportioned graphics enlarged for the Push, because panel-sized algorithm diagrams and envelopes read too small at 960x160.** [observed, 2026-11-22]

#### Evidence
- 2026-11-12: a 588 x 169 panel shrinks to about 557 wide to fit the screen's 160 px height. That leaves about 200 px of black on each side.
- 2026-11-15: the same strips side by side: number box, ratio, fine scale, envelope, level bar. The only change is that the panel's dark grey background is made black. Scaled to fit between the top and bottom margins, together they take 260 px.
- 2026-11-15: at this size the column text is small, with ratios around 11 px tall. If it is too small to read on the Push, the columns could be enlarged evenly at the cost of some of the right panel.
- 2026-11-16: Push 3 screen is 960 x 160: pass (checked against the Push notes, with [live.push] present in the object database).
- 2026-11-21: enlarging the algorithm diagram (boxes came out too small to read); the envelopes use the panel's own drawing at panel proportions, to be checked for how they read at this size.

### Share one face-drawing module between the Push wrapper and the Live panel wrapper

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: tested
#### Rules
- **Extract the face drawing into one shared module that both the Push wrapper and the panel wrapper consume, so the face renders identically in Live and on Push.** [tested, 2026-11-14]
- **Keep every helper used by both faces (ratio text, mini envelope, mini key-scaling drawing) in the shared module, not in one wrapper's panel script.** [tested, 2026-11-14]
- **Drive both the panel and the Push face's colours from the same Look menu, using the device's own palette on pure black and Ableton's stock Push style with the track-colour accent, so the two faces stay in step.** [observed, 2026-11-14]
- **Build each Push page with the Live panel's parts in the Live panel's places (menu row in the left block, Random and Mutate over the operators, editor values where the algorithm sits), so both surfaces stay consistent.** [observed, 2026-11-16]
- **Check each kind of part in an offline preview of a face (SVG, HTML) against the painter that draws it in the device and copy its shape, size, colour and opacity, so reviewers do not judge faults that exist only in the picture.** [observed, 2026-11-20]
- **Make the snapshot command call the same paint routine as the live panel, because drawing the panel directly bypasses overlays such as the dot display.** [observed, 2026-11-21]

#### Evidence
- 2026-11-13: the shared drawing module was extracted (469 lines) and reads the real voice bytes; the Push wrapper, the panel wrapper and the logic script then sit on top of it: two faces from one drawing code.
- 2026-11-13: the ratio, mini-envelope and mini-key-scaling helpers lived in the panel's script, not in the shared drawing code; moving them into the shared module lets both faces use them.
- 2026-11-13: the Push follows the panel's logo menu. One look uses the panel's palette on the Push's pure black; the other uses the stock Push style with the track-colour accent (the stock look on the Push itself was left untested).
- 2026-11-15: a review asked to use the same menu as the Live UI and to stay consistent; the focused view now follows the Live panel's layout and the separate icon column is gone.
- 2026-11-20: a preview generator (SVG) for a modular-synthesizer device differed from the device's own painters in five ways that were reported as faults of the faces: dots cut at an output patch's edge (the preview filled a rounded rect with a pattern; the device centres whole dots), sliders drawn as dials (the layout stores a slider with its own painter and the preview ignored the painter), a see-through slider handle (the preview used opacity .85; the painter mixes the colour toward the panel and draws it opaque), a blank ADSR screen, and a dotted column at the panel edge the device does not draw. The device itself was not reloaded in Live during these rounds.
- 2026-11-20: the snapshots bypassed the dot display because the snapshot command drew the panel directly; the snapshot now shows what the device really paints.

### Show Push screens at the native 960 x 160 size, as whole-pixel enlargements or at true physical size

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: observed
#### Rules
- **Capture Push 3 focused-view screenshots at 960 x 160 px so evidence matches the device's own screen and never needs upscaling.** [observed, 2026-12-04]
- **Use captures to judge layout and static states only, because a capture rate of roughly 3 frames per second misses short animations and flashes.** [observed, 2026-12-04]
- **Deliver Push results as an integer-block upscale of the exact hardware pixels in the hardware colour format (each Push pixel drawn as a 4x4 block gives 3840 x 640), so a reviewer can judge them without the device.** [observed, 2026-12-04]
- **State the screen's resolution and pixel pitch and scale the frame to its true physical size: by the host screen's ppi ratio (2.4x on a 254-ppi display) the 960 x 160 frame appears at the device's true 23 cm width.** [tested, 2026-12-04]

#### Evidence
- 2026-11-28: a Push focused-view capture was 960 x 160, the Push screen's own size.
- 2026-12-01: at about 3 pictures a second, short animations and flashes can be missed. Fine for layout, not enough to judge motion.
- 2026-12-01: a reviewer asked for a high-resolution view of the Push screen built from the actual hardware's technical details; the answer was 3840 x 640, each Push pixel drawn as a 4x4 block. A second request asked to show exactly what the eye sees in front of the screen, from the screen hardware and its pixel size.
- 2026-12-01: the host screen has 254 pixels per inch, so each Push pixel becomes 2.4 screen pixels and the picture is exactly 23 cm wide.

### Source Push's colour table from the canonical theme file instead of retyping it

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested
#### Rules
- **Copy Push's palette from one canonical theme file and run the checker, rather than retyping colours from memory.** [tested, 2026-11-13]

#### Evidence
- 2026-11-12: a colour table typed from memory needed to be the real one; copying it from the theme file, then running the checker, fixed it.

### Stack rows above and below inside small screens instead of laying everything side by side

Live: not stated | Push: not stated | recorded: 2026-11-23 | confidence: observed
#### Rules
- **Stack rows above and below to use the full height of each small screen instead of placing everything side by side.** [observed, 2026-11-23]

#### Evidence
- 2026-11-22: a review found everything laid out next to each other when things can go above and below.

### Stub the v8ui globals to run real device drawing code outside Max

Live: not stated | Push: not stated | recorded: 2026-11-26 | confidence: tested
#### Rules
- **Stub box.rect, outlet, post, require, Task and max.getcolor with seeded Live theme colours so real v8ui drawing code runs unchanged outside Max.** [tested, 2026-11-26]

#### Evidence
- 2026-11-25: the v8ui globals are box.rect, outlet, post, require, Task and a max.getcolor stub with the five Live theme colours. Both real sources drew, and the saved PNGs were inspected.

### Supersample only pictures that are drawn larger and shrunk; draw native-size views at 1x

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: tested
#### Rules
- **Render a strip that squeezes large artwork into the Push height at twice the pixel size and average it down: an error figure fell from 16.3 to 8.7, about half the blur, while cached 4x pictures only reached 13.8.** [tested, 2026-12-04]
- **Leave a native-size zoomed view at 1x, because its modules are about 90% size and already sharp, and 2x drawing would cost four times as much (1.1 to 4.3 ms a frame).** [tested, 2026-12-04]
- **Prefer native-resolution drawing for Live panels as well: 2x-then-shrink measured 1.1-3.1 ms per frame against 0.5-0.9 ms at 1:1, with no consistent error gain.** [tested, 2026-12-04]

#### Evidence
- 2026-12-02: a strip frame went from 0.80 to 1.14 ms with knobs moving when drawn at 2x instead of 1x (measured on a Mac). Strip error figure: 16.3 before; cached 4x module pictures 13.8, barely better, so not kept; whole strip drawn at 2x and shrunk 8.7. Each module, normally 380 pixels tall, gets about 115 on the Push strip, so a label such as "FREQ" is only 2 to 3 pixels tall. The error figure's units were not recorded.
- 2026-12-02: the zoomed view was never blurry. Drawing it at 2x would have cost 4 times as much (1.1 to 4.3 ms a frame).
- 2026-12-02: table for Live panels: A, drawn at the screen's own resolution and shown 1:1 (kept): 4.94, 4.73, 4.97 on three panels, 0.5 to 0.9 ms; B, drawn at twice the size then shrunk: 5.39, 4.37, 4.85, 1.1 to 3.1 ms. B costs two to three times the time with no consistent gain.

### Throttle a Push screen query that costs milliseconds to once per 250 ms

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: tested
#### Rules
- **Measure each Push screen query's cost and throttle any that takes milliseconds; a synthesizer device's filter-curve query took 7.3 ms, so request it at most every 250 ms.** [tested, 2026-12-04]

#### Evidence
- 2026-12-02: all the queries for a synthesizer device's Push visuals are fast except the filter curve, which takes 7.3 ms, so it is asked for at most every 250 ms.

### Treat virtual-Push screen and timing results as provisional until re-checked on real hardware

Live: 13.0b25 | Push: virtual, standalone, tethered | recorded: 2026-11-12 | confidence: observed
#### Rules
- **Re-verify display timing, exact pixel values and capacitive touch on a real Push 3 before treating virtual-Push results as final.** [observed, 2026-11-12]
- **Start a Push 3 hold gesture at 1 s and choose the final threshold on real hardware, because the virtual Push only sends scripted touch timings.** [inferred, 2026-11-13]

#### Evidence
- 2026-11-11: needs a real Push 3: overlay and picture timing over USB and on a standalone Push, whether the display path changes the exact pixel values, real capacitive touch through the 10 Hz poll, and Live 12.4 (only Live 13.0b25 was captured).
- 2026-11-12: a hold gesture should start at 1 second: 500 ms can easily be held that long by accident, 2 seconds is safe but makes you wait; the virtual Push can't settle this.

### Use the device's own palette on Push instead of the Live track colour

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed
#### Rules
- **Colour Push operator number boxes salmon for carriers and cyan for modulators, and keep the device's cream, grey and amber palette instead of the Live track colour.** [observed, 2026-11-16]

#### Evidence
- 2026-11-15: salmon for carriers, cyan for modulators, with the selected operator outlined; colours are the device's cream, grey and amber. They don't follow the track colour.
- 2026-11-15: the Push patterns were changed to colour by view (track colour unfocused, device palette focused); the older Colour section was rescoped to the unfocused view.
- 2026-11-17: Looplet takes the track colour and Push's greys straight from view_state, while our drawing translated colours with its own table; recorded as a conflict with the colour-table rule.

#### Conflicts
- Contradiction (2026-11-16, 2026-11-15): use the track colour while unfocused and the device palette once focused, versus keep the device's cream, grey and amber palette instead of the Live track colour; the later rescope of the Colour section is newer and splits the palette by view.
- Contradiction (2026-11-18, 2026-11-17): pulling TrackColor and Push greys from view_state versus the rule to keep the device's own palette instead of the Live track colour; Looplet's tested Live 13 behaviour is newer and stronger than our observed palette rule.

### v8 display objects return no pixels, so share state and drawing code instead of copying the screen

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: inferred
#### Rules
- **Share state and drawing code instead of copying a v8 display's pixels, because those objects draw straight to the screen and return no image.** [inferred, 2026-11-13]

#### Evidence
- 2026-11-12: the v8 display objects draw straight to the screen, and nothing in Max hands those pixels back.

### Voice-global parameters belong on the voice screen, not on per-operator controls

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: observed
#### Rules
- **Place voice-global parameters such as key sync on the voice-wide screen, since per-operator placement implies a scope they do not have.** [observed, 2026-11-14]

#### Evidence
- 2026-11-12: a review noted that key sync is global; the gesture was reassigned to Ratio/Fixed and key sync returned to encoder 2 of the Voice screen.

### Write flats and sharps in ASCII or draw them because Ableton Sans has no music glyphs

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: tested
#### Rules
- **Write degrees and chord names with a plain b or # (b3, b7, F#m7) or draw the symbols as shapes, because Ableton Sans has no flat or sharp glyph and a device cannot load a music font.** [tested, 2026-12-04]

#### Evidence
- 2026-11-30: degrees are written with a plain letter b for flat because Ableton Sans has no flat sign, and chord names such as F#m7 with a plain # because the font has no sharp sign either; clefs are drawn as shapes rather than taken from a music font.

### Zoom a control page to fill the Push screen instead of squeezing a whole panel into the strip

Live: not stated | Push: not stated | recorded: 2026-12-04 | confidence: tested
#### Rules
- **Group controls by their real panel position and zoom each page to fill the screen height, because full-height panel labels stay unreadable.** [tested, 2026-12-04]
- **Judge Push legibility against the actual drawn panel heights (117 px in the normal view, 151 px in the full-screen view): only main names stay readable, and dense modules break up even full-screen.** [tested, 2026-12-04]
- **Treat the Push strip as a status view and put label reading in the zoomed view, because squeezing a 380 px module to about 115 px leaves a 'FREQ' label 2-3 px tall.** [tested, 2026-12-04]

#### Evidence
- 2026-12-01: a modular-synthesizer device's Push view: the panel is 117 px tall in the normal view and 151 px tall in the full-screen view; modules that pack many small controls break up even in the full-screen view.
- 2026-12-01: at full height the labels measure 2-4.6 px, which a reviewer called barely readable on a real Push 3, and zooming one page was judged much better; the log reports zoomed labels at 5.5-11.5 px.
- 2026-12-02: the strip squeezes each module from 380 pixels tall to about 115, so a label like "FREQ" is only 2 to 3 pixels tall. That will never be fully readable; the zoomed view is the one for reading labels, as decided on 2026-12-01.

## Live 12.4.15: the first route (2026-10-29 to 2026-11-09)

A Max for Live device can draw its own graphics on the Push 3 screen, in full colour, while Live keeps drawing its usual parameter names, values, dials and banks. It has been verified only tethered (standalone Push 3 is untested), inside a normal device: no Push hack, no modified Live files, no firmware change.

The route uses the stock `live.push` object with a message that is not in its reference page, so it is undocumented and could change in any Live or Push update. Measurements below were made on a Push 3 tethered to Live 12.4.15 on a Mac (firmware 1.5.4), unless a line says otherwise.

### How it works

Think of the Push screen as a shop window. Live already paints the labels on the glass. `live.push` has a slot behind that glass where a device can hang its own poster. The device paints a grid of coloured tiles (a Jitter matrix), hands the whole board to `live.push`, and repeats that several times a second. Live keeps its labels in front of the poster.

Recipe:

1. A Max for Live device (an audio effect is fine) containing a `[live.push]` object.
2. A `jit.matrix` with 4 planes of type `char`. 960 x 160 matches the screen. Plane order is ARGB (alpha first).
3. Fill it, then send `jit_matrix <matrix name>` to `live.push`. From a v8 script: `matrix.copyarraytomatrix(bytes)`, then `outlet(0, "jit_matrix", matrix.name)`.
4. Pace the frames yourself with a timer (`Task`). `live.push` has no rate limit; each message shows one frame.
5. When you stop, send one frame with every byte at zero (alpha 0), also when the device is deleted. Otherwise the last picture stays on the screen.

### What was verified

| Question | Result |
|---|---|
| Does the picture appear with banks and parameters? | Yes. Live's names, values and dials are always drawn on top of it. |
| Position and size | A 960 x 160 frame fills the screen from the top-left corner, pixel for pixel. A smaller frame keeps its size and sits in the top-left corner: no scaling, no centring. |
| Colours | ARGB in the matrix gives correct colours. Gradients show some banding (the display has 16-bit colour); light dithering helps. |
| Transparency | Alpha fades the whole picture. Pure black is invisible: the picture adds light over Live's background and cannot darken it. Design light on black. At alpha 255 the picture hides the labels that Live draws behind it (device name, bank tabs). |
| Frame rate | The screen shows at most about 30 new pictures a second, whatever the device sends. Measured by copying the frames sent to the real Push: 18 sent gave 18 shown; 30, 39, 60 or 120 sent gave 29 to 30 shown. Sending more than 30 only costs CPU. |
| Banks | The picture stays on every bank page. Live does not hide it per page, so a device that wants a different picture per page has to know the page itself (see `bank-probe/` (removed 2026-11-27)). |
| Selection | Selecting another track or device and coming back restores the picture. |
| Several devices | Each instance shows only its own picture when selected. |
| Drum Rack | A device inside a pad chain shows its picture. |
| Stopping | The last frame stays until a transparent frame is sent; one transparent frame clears the screen. If a device just stops sending, the screen holds the last picture for a while and then blanks on its own. |

### Where to draw: the screen map

Live draws some things behind the picture and some in front of it. Measured from the exact frames sent to the Push (details and maps in `bank-probe/README.md` (removed 2026-11-27), "Where a device can draw"). Coordinates are screen pixels, x 0 to 959 from the left, y 0 to 159 from the top; the screen is 8 columns of about 121 pixels, one per encoder.

- **In front of the picture (always visible):** each parameter's name (y 25-34), value (y 45-64) and dial (y 75-115); "No parameters mapped" when the shown bank is empty; the track tab at the bottom left when the device is not focused; a small black tab at the top-right of each parameter column.
- **Behind the picture (an opaque picture covers them, the buttons still work):** the top row (device tabs, device name, button labels) and the bottom row (bank tabs).
- **Free everywhere:** the band y 116-140 across the whole screen, and every column whose encoder slot is empty, from y 23 to 140.

Practical rules:

- Put drawings where Live draws nothing in front: empty encoder columns, or a thin strip in y 116-140. Plan the bank so the columns you need are empty (in `live.banks`, write `-` for an empty slot).
- Keep at least one parameter in the shown bank, or Live writes "No parameters mapped" over the picture.
- Leave a few pixels of margin around Live's elements; long names and values take more width.
- There is no text message. Text is pixels your script draws into the matrix, lighter than black.
- A menu parameter (`live.menu`, an enum `live.numbox`) is drawn by the Push as a text list over its whole cell.

### Colours that match Live's

Live's own Push widgets use the track colour, and so should yours. Read the track's `color_index` (observe it; the user can change it on the Push) and redraw on change. The Push draws track colours from its own palette, which is brighter than the RGB Live reports through `color`: one track Live reports as 153 114 75 is drawn by the Push as about 172 113 32. A muted track is drawn grey on the Push whatever its colour.

### Banks and buttons

- (Live 12) A device cannot read which bank page the Push shows; Live 13 gives it in `view_state` `BankIndex` (`controls-and-live-api.md`, `banks-and-parameters.md`). Either infer it from encoder turns, or let the device own the page: one bank that the device rewrites itself (`live.banks edit 0 ...`) when its own Page button changes (`bank-probe/swap/` (removed 2026-11-27)).
- Keep the bank name fixed when rewriting it: renaming the shown bank sends the Push to another bank.
- Don't change the bank count while the device is shown: creating a bank jumps the Push to it, deleting the shown bank freezes the Push on it.
- `live.banks` button slots appear in the Push top row only while the device is focused (press the display button above it). Slot 0 is never shown (the device name sits there): start at slot 1.
- The Push toggles a momentary `live.text` (1 on one press, 0 on the next) and draws it as a toggle square. React to each change to 1 and set the button back to 0 yourself, deferred with a `Task` (a LiveAPI `set` inside an observer callback is refused).
- Give every parameter a short name that is unique and readable on its own: the Push labels each encoder with it.
- Calling `Device.store_chosen_bank` from a device crashed Live 12.4.15. Don't.

### Icons instead of dials

The Push shows an icon per value, instead of a dial, for parameters with specific exact names. Tested on hardware with `Filter Type` and `Sync` (`icon-test/` (removed 2026-11-27)); other names were not tested here. Live's icon images belong to Ableton and are not included here.

### The devices

| Folder | Device | What it does |
|---|---|---|
| `../devices/viz-probe/` | PushVizProbe | Test pictures (colour, gradient, grid, moving stripe, counter), sizes, alpha and colour order. Start here. |
| `../devices/orbit-demo/` | PushOrbitDemo | An animation of orbiting dots on the left half, four dials on the right. |
| `stress-test/` (removed 2026-11-27) | PushStressTest | Frame-rate scenes from light to heavy, with a counter on screen. |
| `icon-test/` (removed 2026-11-27) | PushIconTest | Parameters renamed to show Push icons instead of dials. |
| `bank-probe/` (removed 2026-11-27) | PushBankProbe, PushPageSwap | What a device can learn about the Push's bank page, a device that owns its page, and the screen map. |

Each folder has a README with a plain-language "How it works" and a test procedure. Keep each `.js` file beside its `.amxd`, or freeze the device before moving it.
