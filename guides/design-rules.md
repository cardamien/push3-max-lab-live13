# Push UI design rules

The design decisions applied to every device that must work on Push 3: two views (unfocused for playing, focused for everything), paging, Push buttons, what to draw and what to leave to Live, labels, the double-tap indicator. First the rules at a glance as this repository applies them, then the findings behind them.

Versions: measured on the virtual Push with Live 12.4.15 and Live 13 beta, with the picture itself checked on a tethered Push 3. These are design choices backed by measurements, not Ableton's guidelines.

## The Push look

The short list to build from. Think of the Push screen as a shop window that Live dresses first: your device may light up the empty spaces, but Live's own labels stay in front, and a shopper who knows Live must find their way at once. Each line gives the versions it was measured on and its confidence, and links the finding that proves it; the full rule list follows in "Rules at a glance".

1. **Two views.** Unfocused (device selected) is for playing: encoders only, drawn between Live's top and bottom rows (y 23-140). Focused (display button above the device pressed) may use the whole screen, the upper display buttons and the jog wheel. Read focus from `view_state` `ButtonsVisible`. Live 13.0b25, virtual Push, tested: [focus state](controls-and-live-api.md#push-3-device-focus-state-read-view_state-buttonsvisible-on-the-push3-control-surface); [Live's rows stay over an unfocused picture](screen-drawing.md#lives-track-tab-stays-drawn-over-an-unfocused-push-3-device-picture) (tested); [unfocused input](controls-and-live-api.md#unfocused-push-3-views-can-use-only-encoder-turns-taps-and-double-taps) (observed).
2. **Behave like stock Push first.** Keep stock gestures (touch shows details, Delete + touch resets, Shift lights its combinations) and add only where stock has nothing; draw no gesture hints. Not version-specific, observed: [follow stock](screen-drawing.md#follow-stock-push-behaviour-first-and-tag-each-screen-as-stock-extension-or-departure); [no hints](screen-drawing.md#push-3-screens-omit-gesture-hints-and-follow-abletons-own-navigation-ux).
3. **Add light where Live draws nothing; never copy Live.** Live draws each parameter's name, value and dial, its readouts and mode pages above your picture, and black shows Live's background. Draw what Live cannot show, once. Live 13.0b25, virtual Push; the overlay rules tested, the finding as a whole inferred: [Live owns the top layer](screen-drawing.md#live-owns-the-top-layer-of-the-push-3-screen-mode-pages-and-readouts-cannot-be-covered); [show each thing once](screen-drawing.md#remove-duplicated-information-from-a-push-3-screen) (observed).
4. **Paint opaque black behind anything anti-aliased.** The Push shows any pixel with alpha above 0 at full colour, so soft edges turn into blocks. Live 13.0b25, virtual and tethered Push, observed: [partial alpha](screen-drawing.md#push-3-screen-ignores-partial-alpha-paint-black-behind-anti-aliased-shapes-and-text).
5. **At most 30 new pictures a second.** The screen shows about 30 whatever the device sends; send a 960 x 160 4-plane `char` matrix to `live.push` at native size. Live 12.4.15 and 13.0b25, virtual and tethered Push, tested: [frame format and rate](screen-drawing.md#push-3-screen-where-a-device-picture-fits-frame-format-and-rate-blanking-and-track-colours).
6. **Hide Live's dials only where you draw your own (Live 13 only).** Send `request_view_state_change` per encoder and per bank, send it again each time the Push returns to the device, and restore Live's dials on banks with no picture. Live 13 beta, virtual Push, observed and tested: [hide Live's dials](#hide-lives-push-dials-with-the-live-13-only-call-and-reapply-it-when-the-push-returns).
7. **One accent colour.** Unfocused, lit things take the track's Push screen colour and everything else Live's greys; a focused view may use the device's own palette to match its Live panel. Live 12.4.15 and 13.0b25, tested for the track colours: [track colours](screen-drawing.md#push-3-screen-where-a-device-picture-fits-frame-format-and-rate-blanking-and-track-colours); [own palette when focused](screen-drawing.md#use-the-devices-own-palette-on-push-instead-of-the-live-track-colour) (observed).
8. **One equal margin on all four edges of a focused view, measured on the rendered frame.** Check the captured 960 x 160 frame, not the drawing code (18 px in the worked example). Not version-specific, tested: [measure on the frame](screen-drawing.md#measure-push-screen-margins-on-the-rendered-frame-not-in-the-drawing-code); [margin check](screen-drawing.md#run-a-rendered-frame-margin-checker-on-every-focused-push-mock).
9. **Thin lines on one pixel row.** 1 px curves on a single row, 11 px nodes, or they read thicker than stock. Not version-specific, tested: [curves](screen-drawing.md#push-3-screen-curves-draw-on-one-pixel-row-or-they-read-one-pixel-thick).
10. **Text of your own in Ableton Sans Light 14, and only where a picture cannot say it.** It matched Live's word widths within 2 px (Live 12.4.16 and 13.0b25, tested): [fonts](screen-drawing.md#ableton-sans-faces-that-best-match-push-3-screen-text-when-drawn-from-max-mgraphics). A device cannot carry a font file (inferred): [fonts and devices](screen-drawing.md#max-sees-only-os-installed-fonts-and-fonts-in-a-max-packages-fonts-folder-never-a-devices-own-folder). No labels a diagram already says (observed): [no redundant labels](#omit-redundant-text-labels-and-algorithm-numbers-beside-a-diagram).
11. **Short, unique parameter names.** The Push labels each encoder with the short name; long names truncate and two parameters with one long name show the wrong one. Observed and tested: [short names](#keep-push-control-names-and-unit-suffixes-short-to-avoid-header-truncation); [unique names](banks-and-parameters.md#refuse-duplicate-control-long-names-so-the-push-shows-the-right-parameter).
12. **Let the Push pick the widget.** A dial, a text list or an icon list comes from `is_quantized` and, for icons, the exact parameter name. Tested (2026-10-29): [widgets](#push-3-parameter-widgets-dial-text-list-or-icon-list-chosen-by-is_quantized-and-exact-names).
13. **Slow gestures and snapped states.** Touch arrives about 100 ms late, so use it for highlights and slow gestures; switch a discrete indicator in one snap, with no fade. Observed and tested: [touch latency](controls-and-live-api.md#push-3-touch-input-arrives-about-100-ms-late-design-only-slow-gestures); [snap](#snap-discrete-push-indicator-state-changes-instead-of-animating-them) (observed).


## At a glance

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists; **inferred** = concluded from other findings or from reading, not run. "not stated" means the evidence does not name a version; the work was done from 2026-11-12 to 2026-12-02, mostly on Live 13 beta. Push "virtual" means Live's own Push software driving the [virtual Push](https://github.com/cardamien/virtual-push), not the hardware.

| Finding | Live | Push | Recorded | Confidence |
|---|---|---|---|---|
| [Accept a repeated parameter name when the source panel prints that word at each jack](#accept-a-repeated-parameter-name-when-the-source-panel-prints-that-word-at-each-jack) | not stated | not stated | 2026-11-21 | tested |
| [Clear dots under jacks, names and tie lines, and drop corner dots on module faces](#clear-dots-under-jacks-names-and-tie-lines-and-drop-corner-dots-on-module-faces) | not stated | not stated | 2026-11-21 | observed |
| [Cost Push workflows in presses, holds and mode changes, not jog clicks](#cost-push-workflows-in-presses-holds-and-mode-changes-not-jog-clicks) | not stated | not stated | 2026-12-01 | observed |
| [Cover the jog wheel, touch and key combinations in every Push UI design](#cover-the-jog-wheel-touch-and-key-combinations-in-every-push-ui-design) | not stated | not stated | 2026-11-12 | observed |
| [Draw the pictograms of a classic FM synthesizer faceplate at its proportions: envelope grid 1.76:1, key-scaling box 1.38:1](#draw-the-pictograms-of-a-classic-fm-synthesizer-faceplate-at-its-proportions-envelope-grid-1761-key-scaling-box-1381) | not stated | not stated | 2026-11-13 | tested |
| [Expect a leading square before a Max for Live button's label on Push](#expect-a-leading-square-before-a-max-for-live-buttons-label-on-push) | not stated | not stated | 2026-11-27 | observed |
| [Extend a shared UI element with default-on options instead of forking it](#extend-a-shared-ui-element-with-default-on-options-instead-of-forking-it) | not stated | not stated | 2026-11-25 | tested |
| [Fixed-Hz operators: label knobs RANGE and HERTZ and keep Fine active](#fixed-hz-operators-label-knobs-range-and-hertz-and-keep-fine-active) | not stated | not stated | 2026-11-22 | observed |
| [Give the LFO section the least panel width and move its neighbour controls beneath it](#give-the-lfo-section-the-least-panel-width-and-move-its-neighbour-controls-beneath-it) | not stated | not stated | 2026-11-25 | observed |
| [Hand-laying dense module faces widens them, so budget face width against the rack limit](#hand-laying-dense-module-faces-widens-them-so-budget-face-width-against-the-rack-limit) | not stated | not stated | 2026-11-20 | observed |
| [Hide Live's Push dials with the Live 13-only call and reapply it when the Push returns](#hide-lives-push-dials-with-the-live-13-only-call-and-reapply-it-when-the-push-returns) | not stated | not stated | 2026-11-13 | observed |
| [Keep 24 px between 3-column dot rows so axis labels do not collide](#keep-24-px-between-3-column-dot-rows-so-axis-labels-do-not-collide) | not stated | not stated | 2026-11-14 | inferred |
| [Keep Push control names and unit suffixes short to avoid header truncation](#keep-push-control-names-and-unit-suffixes-short-to-avoid-header-truncation) | not stated | not stated | 2026-11-17 | observed |
| [Leave output dot boxes off faces whose source panel prints no output boxes](#leave-output-dot-boxes-off-faces-whose-source-panel-prints-no-output-boxes) | not stated | not stated | 2026-11-21 | observed |
| [Mark page-opening items with a trailing chevron and leave immediate actions unmarked](#mark-page-opening-items-with-a-trailing-chevron-and-leave-immediate-actions-unmarked) | not stated | not stated | 2026-11-16 | inferred |
| [Omit redundant text labels and algorithm numbers beside a diagram](#omit-redundant-text-labels-and-algorithm-numbers-beside-a-diagram) | not stated | not stated | 2026-11-16 | observed |
| [Place a shared control between the two sub-sections it affects so its ownership reads visually](#place-a-shared-control-between-the-two-sub-sections-it-affects-so-its-ownership-reads-visually) | not stated | not stated | 2026-11-25 | observed |
| [Place transient Push labels in the top border and fade them instead of hiding content](#place-transient-push-labels-in-the-top-border-and-fade-them-instead-of-hiding-content) | not stated | not stated | 2026-11-22 | observed |
| [Prototype new Push face ideas at true size on the virtual Push before building the real device](#prototype-new-push-face-ideas-at-true-size-on-the-virtual-push-before-building-the-real-device) | not stated | virtual | 2026-11-13 | observed |
| [Push 3 parameter widgets: dial, text list or icon list, chosen by is_quantized and exact names](#push-3-parameter-widgets-dial-text-list-or-icon-list-chosen-by-is_quantized-and-exact-names) | not stated | not stated | 2026-11-04 | tested |
| [Push custom layouts live in the saved Set's ViewData list and PushData CustomLayouts block and can be hand-authored](#push-custom-layouts-live-in-the-saved-sets-viewdata-list-and-pushdata-customlayouts-block-and-can-be-hand-authored) | not stated | not stated | 2026-11-12 | tested |
| [Push knob-name animation timing: 0.65 s in, 0.75 s out](#push-knob-name-animation-timing-065-s-in-075-s-out) | not stated | not stated | 2026-11-22 | observed |
| [Push oscillator page: wave and pitch per oscillator with secondary parameters on double tap](#push-oscillator-page-wave-and-pitch-per-oscillator-with-secondary-parameters-on-double-tap) | not stated | not stated | 2026-11-17 | observed |
| [Rely on Live's Shift-plus-encoder fine adjustment instead of a custom coarse and fine path](#rely-on-lives-shift-plus-encoder-fine-adjustment-instead-of-a-custom-coarse-and-fine-path) | not stated | not stated | 2026-12-01 | observed |
| [Set dense module face labels at 5.5 px and keep the title larger](#set-dense-module-face-labels-at-55-px-and-keep-the-title-larger) | not stated | not stated | 2026-11-21 | observed |
| [Show a Push knob only on the operator where its control acts](#show-a-push-knob-only-on-the-operator-where-its-control-acts) | not stated | not stated | 2026-11-22 | observed |
| [Show four values at a time behind selectable sections, not all eight parameters](#show-four-values-at-a-time-behind-selectable-sections-not-all-eight-parameters) | not stated | not stated | 2026-11-23 | observed |
| [Show one reach side for unipolar sources and two for bipolar ones](#show-one-reach-side-for-unipolar-sources-and-two-for-bipolar-ones) | not stated | not stated | 2026-12-02 | observed |
| [Shrink a long label inside its column before shortening or dropping letters](#shrink-a-long-label-inside-its-column-before-shortening-or-dropping-letters) | not stated | not stated | 2026-11-21 | tested |
| [Size a Push display block to its content row, not the surrounding pane](#size-a-push-display-block-to-its-content-row-not-the-surrounding-pane) | not stated | not stated | 2026-11-16 | observed |
| [Snap discrete Push indicator state changes instead of animating them](#snap-discrete-push-indicator-state-changes-instead-of-animating-them) | not stated | not stated | 2026-11-17 | observed |
| [Space stacked Live control rows 56 pt apart, not 52](#space-stacked-live-control-rows-56-pt-apart-not-52) | not stated | not stated | 2026-11-25 | tested |
| [Use a three-cell text-only live.tab for Off, On and Inverted route switches](#use-a-three-cell-text-only-livetab-for-off-on-and-inverted-route-switches) | not stated | not stated | 2026-11-27 | tested |
| [Visible static cues beat timing-only cues for gesture discoverability](#visible-static-cues-beat-timing-only-cues-for-gesture-discoverability) | not stated | not stated | 2026-11-17 | inferred |

## Rules at a glance

live_build: 13.0b25 to 13.0b28 | push_fw: 13.0b25 and virtual | date: 2026-11-27 | status: summary of the guides in this folder

Requirement for drawing: **Live 13 public beta, Max 9.2.x and the Push 3 beta firmware**. This is the rule list applied to every device that must work on Push 3 (screen drawing, banks, paging, Push buttons).

Rules for any Max for Live device that must work on Push 3: what it shows on the Push screen, how it pages, and how its Push buttons behave. The facts and measurements live in the findings below and in the other guides; this section keeps only the decisions.

How-to (grabbing controls, drawing, transitions, testing): [`controls-and-live-api.md`](controls-and-live-api.md), [`screen-drawing.md`](screen-drawing.md) and [`../recipes/`](../recipes/).

Proof level: measured on the virtual Push (Live 12.4.15's Push 3 script, [virtual Push](https://github.com/cardamien/virtual-push)) and, for the picture itself, on a tethered Push 3. The screen map, picture rate and Map chart were also checked on a tethered real Push 3 by capturing the USB frames sent to it (2026-10-31). Standalone Push 3 is untested. When a rule meets the real Push for the first time, record the vantage.

### Two views (design rule, 2026-11-15)

- Every Push device UI is designed as two views, and both are mocked and tested:
  - **Unfocused** (device selected, not focused): the view for playing. It lives between Live's top row (device chain) and bottom row (track list), y 23-140, and leaves the upper display buttons and the jog wheel to Live: encoders only.
  - **Focused** (the display button above the device pressed): the full view. It may use the whole screen, the upper display buttons and the jog wheel.
- Switch on `view_state` `ButtonsVisible` (true = focused), read on each tick while the device is shown.

### Founding principle (design rule, 2026-11-15)

This guide is global: it applies to every Push device built here. Many people will build Push interfaces, each with its own way of using the jog wheel and buttons. A new interface must make sense to a Push user at once: **follow the stock Push behaviour as closely as possible, and extend it only where stock has nothing, without breaking its core principles.** Every pattern below is tagged *stock* (Push already does it), *extension* (new, but built from stock behaviour) or *departure* (differs from stock, with the reason). A departure needs a recorded reason; anything that contradicts stock behaviour is reworked.

#### Stock Push reference (Push 3 manual, ableton.com/en/push/manual, and Push release notes, read 2026-11-15)

- Jog wheel: turn to navigate, press to select (browser, Session Screen); nudge left/right moves the cursor in text entry; the Session D-pad does the same as the jog wheel (arrows navigate, centre selects). In Live 13 Device mode the jog wheel navigates a device's banks; it is the fast, fluid way users page through a device, so lower-button tab picking is no longer the main route.
- Upper display button above a device's name: shows that device's parameter tabs (focus); lower display buttons then pick a tab. Hold Delete / Mute / Duplicate and press the upper button: delete / mute / duplicate the device.
- Encoders: touch shows details; lists expand while their encoder is touched; hold Delete and touch an encoder to reset that parameter to its default.
- Shift: while held, the buttons that combine with it light up.
- An arrow icon next to a device name marks a device with more banks or options (Push software 2.2).
- A small dot next to a parameter name marks it as modulated by a Max for Live device (Push software 2.4).

### Device UI patterns (design rules, 2026-11-15)

Pick a pattern before drawing a new screen; invent one only when none fits, and add it here with its tag. Worked example: a synthesizer port with a focused and an unfocused view.

1. **Two views** (*stock + extension*; section above): unfocused = play, encoders only; focused = edit, whole screen, upper buttons and jog wheel. How an unfocused view opens a menu (double tap, tap, none) is the device's choice; the worked example uses a double tap.
2. **Jog wheel, focused only** (*stock*: in Live 13 the jog wheel pages through a device's banks, press selects; *extension*: the selection walks the device's own sections and pages, left nudge goes back): turn moves the selection (the selected section stays bright, the rest dims), click opens a page, left nudge goes back.
3. **Three kinds of item, told apart at a glance** (*extension*; the page marker follows stock's arrow icon for "more settings"):
   - action: does something at once (Random, Mutate); turn or tap; the icon animates to confirm;
   - page: opens with a jog click (Pitch EG, LFO, Mod, an operator); sits in the menu row or carries a chevron;
   - value: shows its setting (Transpose C3, Key Sync ON); turn to change.
4. **Mirror the Live panel** (*stock*: Ableton's devices show the same parameters on Push and in Live): same layout, menus, editors, icons and colours as the device's own Live UI, so the device is learned once.
5. **Show each thing once** (*stock*): no second panel repeating what an editor or column already shows.
6. **One level deep** (*stock*: a device's tabs are one level under its name): a page opens in place (its editor takes the area the Live panel gives it) and a left nudge always returns; no page opens another page.
7. **Pictures over words** (*stock*: Push device visualisations): a label only where the picture cannot say it (no "ALGORITHM", no algorithm number beside its diagram).
8. **A turn may open a picker** (*extension*, like stock lists that expand while their encoder is touched): a value with many choices (the 32 algorithms) shows all of them while its encoder turns, inside the space it would otherwise leave; it closes about a second after the turn stops.
9. **Craft** (*stock* fonts and colours): equal outer margins checked on the rendered frame (section "Margins"), nothing touching (check at 4x), the Push's own fonts (Ableton Sans Light / ExtraLight).
10. **Colour by view** (*stock* unfocused; *departure* focused: the device's palette, to match its Live panel): unfocused follows the track colour and Live's greys, like Live's rows around it; focused uses the device's own palette, matching its Live panel.
11. **Upper display buttons (focused): no fixed rule** (keep the stock Delete / Mute / Duplicate + upper button combinations working). Each device chooses (section jumps, actions, or left to Live); whatever it chooses, a lit button always does something and its job is visible on screen.
12. **Lower display buttons: free, device's choice** (pages are reached with the jog wheel as in Live 13, so the lower buttons need not pick tabs; a device may give them other jobs, shown on screen).
13. **Stock gestures keep their meaning** (*stock*): Delete + touch resets a control to its default; touch shows details; Shift lights its combinations. A device never gives these gestures another job.
14. **Merge linked parameters** (*extension*; design rule 2026-11-16, worked example a ported analog-style synthesizer): when a ported device spreads one idea over several controls, show it as one control on the Push and the Live panel. The original parameters stay as hidden Live parameters, set by the device's hub, so the original's patches, presets and automation still load exactly. Ways to merge:
    - switches that combine into states -> one list (Saw + Pulse -> Wave: Triangle / Saw / Pulse / Saw+Pulse; 4-Pole + BP + Xpander -> Type);
    - an amount and its Invert switch -> one centre-zero dial, negative = inverted (Env > Pitch);
    - a shared Invert that flips several amounts at once -> give each amount its own centre-zero sign, and let the hub compute the original switches so each dial's sign is what you hear (the filter-envelope amount's sign is the filter-envelope Invert; each send's own Invert is set to Invert XOR the sign it shows);
    - a control that only matters in one state of another -> it follows that state on the same encoder (Mode becomes Xp Mode when Type is Xpander).
    Check the original's code before merging: what each switch really flips, and which combinations do nothing.
15. **Show every double tap** (*extension*; design rule 2026-11-16; see [`../recipes/double-tap.md`](../recipes/double-tap.md) and [`../devices/double-tap/`](../devices/double-tap/)): an encoder with a second parameter behind a double tap carries two dots and a label under its dial, in the thin strip under Live's widgets.
    - Label: a chevron and the parameter the next double tap goes to, always shown and grey ("› Osc2 PW" while on PW, "› PW" while switched). Short names, about 40 px.
    - Dots: two empty rings at rest, on both layers. They count taps with plain fills, no blink: the first touch fills dot 1 and it stays filled while the finger is down (turning included) and through the 350 ms second-tap window; the second tap fills both; 150 ms later the slot switches, the label changes and both dots are empty again.
    - **Definitive design** (decided 2026-11-21 as the final double-tap design). One compact group that reads as part of the knob's name: name, then dots, then label.
      - Placement: right after the knob's name, 6 px after it, on the name's line (the dots centred on the name's lower half). Where the device draws the knob names (a focused view with Live's labels hidden), the group moves and fades with the names. Where Live draws the name (unfocused), the group sits in the thin strip under the dial as before, with the same spacings.
      - Dots: radius 2.5 px, 7 px centre to centre (2 px between the rings); empty = 1.2 px ring in grey at 75 %, filled = solid white.
      - Label: 4 px after the second dot; a chevron, a thin space (U+2009), then the target ("› Hz", "› ratio"); same size as the knob name (10 px in the worked example's focused view), grey at 75 %, never lit by touch.
    - Paint an opaque black patch behind dots and label first: the Push shows partial alpha at full colour, so round dots turn square (see [partial alpha](screen-drawing.md#push-3-screen-ignores-partial-alpha-paint-black-behind-anti-aliased-shapes-and-text)).
    - The switch itself: the device rewrites that bank (`live.banks edit`) with the other parameter in the slot, so Live's name, value, dial, automation and Delete-to-reset follow. A slot can also follow a switch instead of a tap (`toggle`: LFO Rate shows the sync divisions while Sync is on, and a double tap flips Sync) or follow another control with no tap and no dots (`auto`: Mode becomes Xp Mode on Xpander).
    - Touch comes from `Track_Control_Touch_N` observers, so nothing is grabbed and the unfocused view keeps working.
16. **Save the banks inside the device** (*stock*; design rule 2026-11-17, mandatory for every device here): every Push device saves its parameter banks as static `parameterbanks` in the .amxd, even when it grabs the encoders or rewrites banks with `live.banks edit` at runtime. Saved banks are the only way automation works on Push, and they stop Push falling back to Live's default banks on load. Check: read `parameterbanks` from the .amxd JSON; every bank lists real parameters ([recipe](../recipes/saved-push-banks.md)).
17. **Use dimming actively to say what the knobs belong to** (*extension*, built from stock's dimmed inactive parameters; design rule 2026-11-21: use dimming as a tool for UX; worked example the focused view of a synthesizer port). Dimming is the first tool to show focus, before a frame, a label or a layout change:
    - Three levels. Bright (100 %): what the knobs move right now. Soft (about 60 %): neighbours you can reach with one jog step but that are not on the knobs (the unframed operators while one is framed). Hard (about 20-25 %): whatever belongs to no knob while a page or a large view is open, so every knob name on screen reads as that page's.
    - Dim by state, never by decoration: when the jog wheel moves the frame, opens a page or zooms in, the levels follow at once (or with the same short transition as the frame); nothing stays dim at rest without a reason.
    - Dim instead of hiding: what is dimmed stays readable as context (where you are in the voice), and it saves re-laying a page out so each control sits under its knob.
    - Keep the knob names, the logo and the voice name out of the dimming; they orient the user on every screen.
18. **Jump to a bank by adding it last** (*departure* from "never change the bank count while shown", accepted 2026-11-27 for an "Add to Matrix" button): a device cannot select a Push bank (`store_chosen_bank` crashes Live). The Push does switch to a bank added at the end of the list, so a device that must open a page (the Matrix) keeps that bank last, removes it while another bank is shown and adds it again 300 ms later (in the same tick nothing happens). It cannot go back: re-adding an earlier bank does not move the Push, and removing the shown bank freezes it. Offer no Back button; the user leaves with the jog wheel or a bank button. Evidence: [the finding](banks-and-parameters.md#a-device-can-jump-the-push-to-its-last-bank-but-never-back) and [recipe](../recipes/add-to-matrix.md).

### The picture

- Draw with `live.push` and `jit_matrix <name>`: one 4-plane `char` matrix, 960 x 160, Jitter ARGB, one v8 script owning it, sent on a `Task` (15-30 fps; the screen shows at most about 30 new pictures a second, measured on the real Push, so never more), and an all-zero frame on stop and in `notifydeleted`. Source and limits: [screen drawing](screen-drawing.md).
- Draw light on black. Pure black shows Live's background, so it cannot erase or outline.
- There is no text message. Text is pixels drawn by the script (bitmap font or Max text rendering into the matrix), lighter than black.

### Where to draw (screen map)

Coordinates and maps: [screen drawing](screen-drawing.md).

- Unfocused (design rule, 2026-11-15): Live's top row (the track's device chain) and bottom row (the track list) always stay visible. Never draw over them: an unfocused device draws only in the band between them, y 23-140, and keeps rows 0-22 and 141-159 fully transparent (alpha 0, not black). Read focus from `view_state` `ButtonsVisible`; only a focused device may use the whole screen. Measured in an 8-track Live 13.0b25 set on the virtual Push: unfocused, the bottom row lists every track across the full width, not one tab at the bottom left.
- Unfocused, the upper display buttons belong to Live (they select the track's devices; pressing the one above the device is how the user focuses it). Grab them only while the device is focused.
- The jog wheel is free for the device only while the device is focused (design rule, 2026-11-15). Unfocused it belongs to Live (device navigation): never grab it, lock it or give it a gesture (turn, press, nudge, Shift + jog), and release the grabs and the lock the moment focus is lost. An unfocused view works with the encoders and their touch alone (turn, tap, double tap).

The aim is a clean, Ableton-style screen: Live already shows each parameter's name, value and dial, so a drawing adds what Live cannot show, never a second copy of a value.

- An icon, animation or picture takes the place of a dial: draw it only in a column with no parameter in the shown bank (free from y 23 to 140). Never draw in the gaps around Live's widgets (the strip right of a dial, the thin bands y 19-22, 39-44, 65-74), even where the map shows them free.
- Plan the columns with the bank: an empty encoder slot frees its whole column, so leave as many slots empty as the drawings need.
- One exception: a thin strip under a group of dials in the band y 116-140 (for example a step lane under the dials that shape it). Keep it small, with visible margins: at least 4 px below the lowest Live element above it (dials end at y 115, menu lists at y ~125) and above the bank row (y 141), and inside Live's cell margins (x 14 from the cell's left edge, about the same from its right edge).
- Leave visible margins around every drawing (about 5 px from the column edges and the free band's limits); nothing touches Live's elements.
- Never place content under what Live draws above the picture: each parameter's name, name fade, value and dial; "No parameters mapped"; the top and bottom rows when the device is not focused (rule above).
- The top row and the focused bank tabs lie below the picture. Focused only: cover them (alpha 255) when hiding those labels is acceptable; covered buttons still work. Unfocused, never cover them (rule above).
- Shape the canvas with the bank: no buttons free the focused top row, one bank frees the focused bottom row except the first tab.
- Keep at least one parameter in the shown bank, or Live writes "No parameters mapped" over the picture.
- A menu (enum: `live.menu`, enum `live.numbox`) is drawn by the Push as a text list over its whole cell, down to y ~125.
- Long parameter names and value strings take more width than the measured ones; check the widest value on screen.

### Margins (mandatory for every focused view, design rule 2026-11-15, narrowed the same day)

Equal spacing at the screen's edges is the first sign of quality to check. A focused (full-screen) view is not finished until:
- The content keeps one margin on all four sides of the screen: left, right, top and bottom (18 px in the worked example).
- Gutters between blocks and each block's own top and bottom are free; set them by eye for the layout (the first spacing rule was too strong, and mattered mainly for the top, bottom and sides of the screen).
- Columns need not sit under their encoders when that stretches the layout; spacing comes first.
- Measure it on the rendered frame, never in the drawing code (outlines, glyph caps and descenders move the edges): run a margin checker on the captured frame (`frame.bin` of the [virtual Push](https://github.com/cardamien/virtual-push) turned into a PNG with [`../tools/capture/frame2png.py`](../tools/capture/frame2png.py)); it must pass for every mock and every real frame.

### Colour

Scope (pattern 10): this section is the unfocused view's colour, and any device without a palette of its own. A focused view uses the device's own palette, as its Live panel does.

- Follow the track colour, as Live's own Push widgets do (values, dial arcs, the chosen button and the bank tab are drawn in it). The user can change a track's colour on the Push itself, so read it live: observe `color_index` on the device's track (the `live_set tracks N`, `return_tracks N` or `master_track` prefix of `this_device`'s path) and redraw on each change.
- Use the Push's screen colour for that index, not Live's `color` RGB: the two differ. Live's `color` for the same track is a duller RGB (153 114 75 where the Push draws 169 115 33). See [track colours](screen-drawing.md#push-3-screen-where-a-device-picture-fits-frame-format-and-rate-blanking-and-track-colours).
- One accent, Ableton-style: active or lit elements in the track colour, everything else in Live's Push neutrals (names grey ~106, dial track grey ~24-28, white for a highlight such as a playhead). No fixed hues, no colour per category; vary brightness instead.
- Measured on the virtual Push (BGR565, so within a few units): accent orange 172 113 32 and yellow 238 218 57 after a recolour, names 106 105 106, dial track 24 28 24.
- Live 13.0b25 (2026-11-11): the accent matches the Push screen colour for all 70 colour indices (value text, dial arc, device tab); names 115 117 115, off/unselected 65 68 65, inactive node ring 41 44 41.

### Visual language

- Draw in the stock style: 1 px accent curves with no fill, axis or grid; 11 px nodes (filled accent when active, grey ring when not); line icons with a 2 px stroke in a dial's square; small icon rows in the value band (y 45-54), chosen one in the accent; visuals in y 60-136, starting at a column's text edge (`14 + 121 k`).
- Never redraw a parameter's name, value or dial: Live draws them in its own font. Text of our own (a label inside a visual) uses Ableton Sans Light 14 in grey 115 117 115.
- Icons are our own drawings in the measured style; never copy or trace Live's or the Push helper's images.

### Banks and paging

- The device cannot read the Push's bank page on Live 12; on Live 13 it reads `view_state` `BankIndex`. Prefer one bank that the device rewrites itself (`live.banks edit 0 ...`) when its own page state changes, and draw the picture for that state; then the device knows the page by construction. If the Push's own bank list must page on Live 12, infer the page from encoder turns ([finding](banks-and-parameters.md#push-3-livebanks-the-bank-page-is-unreadable-so-infer-it-or-let-the-device-own-the-page)).
- Keep the bank name fixed across swaps. Renaming the shown bank sends the Push to another bank.
- Do not change the bank count while the device is shown: creating banks jumps the Push to the newest, deleting the shown bank freezes the Push on it.
- Remove Live's extra empty bank with `delete 1` after building a single bank.
- Never call `Device.store_chosen_bank` from a device (crashed Live 12.4.15).

- The Push labels each encoder with the parameter's **short name**, and LiveAPI `DeviceParameter.name` returns it too. Give every parameter a short name that is unique and readable on its own ("A Length", not "Length" twice).

### Buttons

- Banks written from `live.thisdevice` reach the Push only about half the time: the Push reads them once when it takes up the device and keeps Live's default lists if they come later, ignoring every later edit. After writing them, select a neighbouring device and, 300 ms later (a Task, not the same tick), the device again: 16 of 16 loads good ([finding](banks-and-parameters.md#push-3-keeps-lives-default-banks-when-livebanks-edits-arrive-after-it-takes-up-the-device)).
- `live.banks` has encoder slots and button slots. Button slot 0 is never shown (the device name sits there): start at slot 1 (`@buttons - Name ...` with `new`, `@buttons 0 - 1 Name` with `edit`).
- Buttons appear in the Push top row only while the device is focused (the display button above it pressed).
- The Push toggles a momentary `live.text` (1 on one press, 0 on the next) and draws it as a toggle square. React to each change to 1, then set the button back to 0 yourself.
- A LiveAPI `set` inside an observer callback is refused: defer it with a `Task` (`schedule(0)`).
- A button whose label shows state (for example "Bank A" / "Bank B") is two parameters swapped in the same button slot on each change.

### Parameter widgets

- The Push picks the widget per parameter (dial, text list, icon list) from `is_quantized` and, for icons, the exact parameter name: see the finding below.

### Testing

- Test on the virtual Push before the real one: load the device into the rig's Live, drive encoders and buttons over OSC, and read the frames the Push receives ([virtual Push](https://github.com/cardamien/virtual-push); [testing guide](testing.md)).
- A frozen device stays frozen when Max saves it, and Live runs the script copies embedded at that save, not the files on disk. After editing a script, save the device again from Max before reloading it in Live.
- Sending an unfrozen device to Push 3 standalone: upload every file it opens by name into the device's folder: scripts, `.mxl_x86_64` externals and abstractions (`.maxpat`, including ones only opened by `pcontrol`). A missing abstraction makes Push report incompatible objects while the screen still draws; the Push's Live log (`Log.txt`) names it as `No such object` (a device on standalone Push 3, 2026-11-22).
- Every exposed control still needs Info View text.

## Findings

### Accept a repeated parameter name when the source panel prints that word at each jack

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: tested

#### Rules
- **Fail a duplicate parameter name only when the source panel does not print that word at each of those jacks, because dual modules legitimately repeat a label per half.** [tested, 2026-11-21]
- **Never drop a label the module prints, and repeat a name when the panel repeats it, because omission and de-duplication both break fidelity.** [observed, 2026-11-21]

#### Evidence
- 2026-11-20: a face linter flagged parameters with the same name, but a repeat is normal on modules with two functions. After the rework, a repeat is only an error when the source panel does not print that word at each of those jacks.
- 2026-11-20: never drop a label the module prints; check against the real module; a repeated name is fine when the panel repeats it (dual modules).

### Clear dots under jacks, names and tie lines, and drop corner dots on module faces

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: observed

#### Rules
- **Leave dots out under each jack, its name and arriving tie lines, and drop the four corner dots, so text and connections stay legible.** [observed, 2026-11-21]

#### Evidence
- 2026-11-20: dots are left out under the jack, under its name and where a tie line arrives; corners are soft and the four corner dots are dropped.

### Cost Push workflows in presses, holds and mode changes, not jog clicks

Live: not stated | Push: not stated | recorded: 2026-12-01 | confidence: observed

#### Rules
- **Compare Push workflows by presses, holds and mode changes rather than jog clicks, because one swift jog turn produces about 40 clicks.** [observed, 2026-12-01]
- **Count a jog-wheel walk of any length as one gesture when costing a Push workflow.** [observed, 2026-12-01]

#### Evidence
- 2026-12-01: the jog wheel is very fast: 40 clicks can happen in one swift movement. A comparison of patching concepts was revised so that jog clicks no longer count as a cost: concepts are compared on presses, holds and mode switches, and a jog walk of any length counts as one gesture.
- 2026-12-01: a jog-walk single-cable patch costs 4 presses against 6 for the sequential walk, however far apart the jacks are.

### Cover the jog wheel, touch and key combinations in every Push UI design

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: observed

#### Rules
- **Cover jog turn/press/nudge, encoder touch and Shift combinations in every Push UI design, not only encoders, display buttons and pads.** [tested, 2026-11-13]
- **Check the jog wheel, touch and key-combination vocabulary before inventing any Push gesture, because every design must consider all three.** [observed, 2026-11-14]

#### Evidence
- 2026-11-12: tests with a test face showed that a device can take over three kinds of Push input: the jog wheel, touch and key combinations. Every Push design considers all three, besides buttons, touch, dials and pads.

### Draw the pictograms of a classic FM synthesizer faceplate at its proportions: envelope grid 1.76:1, key-scaling box 1.38:1

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: tested

#### Rules
- **Draw the envelope grid at about 1.76 times as wide as tall and the key-scaling box at about 1.38, matching the faceplate proportions.** [tested, 2026-11-13]
- **Draw the envelope and key-scaling pictures from the device's own drawing functions, not from the Live panel, which edits them in place and has no popup.** [observed, 2026-11-16]

#### Evidence
- 2026-11-12: both pictograms keep the faceplate's proportions, measured from photographs of the hardware: the envelope grid is about 1.76 times as wide as it is tall, and the scaling box about 1.38.
- 2026-11-15: the Live panel edits envelopes in place and has no popup; the Push pictures come from the device's own drawing code (an envelope function and a key-scaling function).

### Expect a leading square before a Max for Live button's label on Push

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Expect a leading square before a Max for Live button's label on Push, because Live draws the button as a toggle where stock devices show plain text.** [observed, 2026-11-27]

#### Evidence
- 2026-11-27: an "Add to Matrix" button showed a small square before its label on Push; Live draws Max for Live buttons as toggles, while stock devices show a plain label.

### Extend a shared UI element with default-on options instead of forking it

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: tested

#### Rules
- **Add new options to the canonical shared element with defaults that preserve current output, and re-run its checks so existing faces stay unchanged.** [tested, 2026-11-25]

#### Evidence
- 2026-11-24: two options were added to a shared face element: `global: false` hides a row and `targetLabel: false` frees the "Target" corner. Both are on by default, so existing faces do not change, and the element's 11 checks all still pass.

### Fixed-Hz operators: label knobs RANGE and HERTZ and keep Fine active

Live: not stated | Push: not stated | recorded: 2026-11-22 | confidence: observed

#### Rules
- **On a fixed-Hz operator, label knob 1 RANGE and knob 2 HERTZ, keep Fine active inside the range, and return to ratio on a RANGE double tap.** [observed, 2026-11-22]

#### Evidence
- 2026-11-21: for a six-operator FM synthesizer port, a double tap on a fixed-frequency operator should say HERTZ and Fine should stay active. RANGE (knob 1) picks 1, 10, 100 or 1000 Hz; HERTZ (knob 2) sets the frequency inside that range, so Fine stays active, as on the original hardware.

### Give the LFO section the least panel width and move its neighbour controls beneath it

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: observed

#### Rules
- **Allocate the LFO the least panel width possible (118 pt sufficed) and move Voices, Unison, Detune, Transpose and Tune beneath it.** [observed, 2026-11-25]

#### Evidence
- 2026-11-23: the LFO section of a synthesizer panel took more width than it needed; it shrank to 118 pt, and Voices, Unison, Uni Det, Transpose and Tune moved under it.

### Hand-laying dense module faces widens them, so budget face width against the rack limit

Live: not stated | Push: not stated | recorded: 2026-11-20 | confidence: observed

#### Rules
- **Budget extra face width when hand-laying dense module faces (SEQ 3 209 to 392 px) and check it against the 1000 px rack limit and edge scroll.** [observed, 2026-11-20]
- **Render a module face from the settings the patch actually sets, slots or lanes (first four otherwise), marking the rest with a 'more' sign, because 8 to 12 settings per module make faces unreadably wide and collide their labels.** [tested, 2026-11-20]
- **Keep each module face close to its source panel's width and shrink own-drawn jacks, dials and type rather than widening, accepting sub-8 px labels with hover or Info View as backup, because a visual modular rack only works when many modules fit side by side.** [observed, 2026-11-21]
- **Encode the face width budget (1.35 times the source panel) as a lint failure so compact layout work cannot silently widen the rack.** [tested, 2026-11-21]

#### Evidence
- 2026-11-19: the cost is wider generated faces: LFO 95 to 116 px, Delay 104 to 144, Mixer 94 to 148, and SEQ 3 209 to 392.
- 2026-11-19: a saw has 12 settings, an LFO 11, a ladder 8; showing all of them makes modules very wide and the labels collide. A module face now shows the settings the patch sets, slotted or laned.
- 2026-11-20: faces that are too wide defeat the purpose of a visual modular rack, so jack and parameter sizes adapt to the source panel.
- 2026-11-20: a compact lint required every face within the width budget (1.35 times the source panel) and reported no width failures.

### Hide Live's Push dials with the Live 13-only call and reapply it when the Push returns

Live: not stated | Push: not stated | recorded: 2026-11-13 | confidence: observed

#### Rules
- **Hide Live's Push dials with the Live 13-only call and reapply it each time the Push returns, since Live 12 lacks it and Live redraws its own dials.** [observed, 2026-11-13]
- **Send request_view_state_change per encoder to clear that encoder's name, value and dial, and target Live 13 only because Live 12 lacks the call.** [observed, 2026-11-13]
- **Gate the hidden dials and custom screen by bank: hide dials 2-6 on Main and Mix, and drop the picture on Performance and Global so Live's own dials return.** [tested, 2026-11-18]
- **Send dial hiding per encoder and per bank, resend it only when the setting changes, and explicitly restore Live's own dials on banks that have no drawn picture.** [observed, 2026-11-18]
- **Expect only `EncodersValueStyle` Small and None, `EncodersVisualStyle` None and `EncodersShowLabel` false to change continuous `live.dial` dials on Push, since Huge and Dial matched the defaults.** [observed, 2026-11-27, Live 13.0b28, virtual Push]

#### Evidence
- 2026-11-12: a device uses a Live 13-only call and re-applies it each time the Push comes back to the device; Live 12 would still draw its dials over the rack. The call, `request_view_state_change`, hides encoder names, values and dials per encoder; proven on Live 13 beta only.
- 2026-11-17: on Main and Mix, Looplet draws its picture and hides dials 2-6. On Performance and Global it removes the picture and Live's dials come back. Back on Main, its picture returns.
- 2026-11-17: hiding dials per encoder and per bank, re-sent only when the setting changes, with Live's dials restored on banks without a picture.
- 2026-11-27, Live 13.0b28, virtual Push: a test device's Style menu on encoder 5 stepped through all nine combinations on four `live.dial` parameters. Huge matched Normal and Dial matched Default; Small, value None, visual None and label false took effect.

### Keep 24 px between 3-column dot rows so axis labels do not collide

Live: not stated | Push: not stated | recorded: 2026-11-14 | confidence: inferred

#### Rules
- **Keep at least 24 px between 3-column dot rows, because at 19 px the VIB, TREM and EG labels overlap.** [inferred, 2026-11-14]
- **Centre each patch's whole-dot grid on its jacks and name, adjust the dot spacing per patch (about 2.4 px) so every jack lands on a dot, and never trim a side below one full row.** [tested, 2026-11-21]

#### Evidence
- 2026-11-13: the rows were spread apart rather than squeezing the columns together, because at 19 px the VIB, TREM and EG labels would overlap.
- 2026-11-20: a single grid for the whole face left the dots uneven around each jack, because jacks do not sit on that grid. So each patch's dots are centred on its own jacks instead; dot spacing is adjusted slightly (around 2.4 px) so every jack lands on a dot; it never trims a side below one full row of dots.

### Keep Push control names and unit suffixes short to avoid header truncation

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Keep Push control names and unit suffixes short, because long names truncate ('Xpander' to 'Xpande') and unit text overflows into the neighbouring column.** [observed, 2026-11-17]
- **Keep Push parameter values short or fix the unit so the full text fits, because Live truncates long values at the encoder display.** [observed, 2026-11-27]

#### Evidence
- 2026-11-16: 'Xpander' is cut to 'Xpande', 'Saw+Pulse' to 'Saw+Pu', and Detune's 'cents' overflows into the next column. On Tune and Detune a "0.0 cents" suffix ran into the neighbouring value.
- 2026-11-27: in the last test frame Live cut a Mid Freq value to "1000 H"; a unit or range change would fix it.

### Leave output dot boxes off faces whose source panel prints no output boxes

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: observed

#### Rules
- **Do not draw dot boxes around outputs on faces whose source panels print no output boxes, because there is nothing to match.** [observed, 2026-11-21]

#### Evidence
- 2026-11-20: for one family of ported modules no output sits in a dot box, because their panels print no output boxes.

### Mark page-opening items with a trailing chevron and leave immediate actions unmarked

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: inferred

#### Reference claims
- **Add a trailing chevron to anything that opens a page and leave immediate actions unmarked, because users read an unmarked icon as acting at once.** [inferred, 2026-11-16]

#### Evidence
- 2026-11-15: anything that opens something more carries a trailing sign, most often a chevron; anything without the mark is understood to act immediately.

### Omit redundant text labels and algorithm numbers beside a diagram

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed

#### Rules
- **Do not print labels such as "ALGORITHM" or an algorithm number beside a diagram; show only the item's name and the drawing.** [observed, 2026-11-16]
- **Omit text labels for icons that are self-explanatory, because the user reads the symbols directly.** [observed, 2026-11-23]

#### Evidence
- 2026-11-15: a menu needs no "algorithm" label and no algorithm number; the same goes for the menu.
- 2026-11-22: no need to print the name of the waveform; the icons are self-explanatory.

### Place a shared control between the two sub-sections it affects so its ownership reads visually

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: observed

#### Rules
- **Place a control shared by two sub-sections in the middle column between them, because on one side it reads as belonging to the first alone.** [observed, 2026-11-25]

#### Evidence
- 2026-11-24: on the left, PW reads as if it comes before the oscillators; the synthesizer being ported puts PW in the middle column, between oscillator 1's and oscillator 2's wave buttons.

### Place transient Push labels in the top border and fade them instead of hiding content

Live: not stated | Push: not stated | recorded: 2026-11-22 | confidence: observed

#### Rules
- **Move transient labels into the top border and fade them in and out rather than hiding the content beneath.** [observed, 2026-11-22]

#### Evidence
- 2026-11-21: the dials can sit closer to the top border so nothing has to be hidden, and a smooth transition or animation when knobs appear or disappear reads well.

### Prototype new Push face ideas at true size on the virtual Push before building the real device

Live: not stated | Push: virtual | recorded: 2026-11-13 | confidence: observed

#### Rules
- **Draw each Push mockup on the virtual Push face at true hardware size (screen, encoders, jog) rather than as plain boxes, because only real scale exposes unreadable text and bad control spacing.** [observed, 2026-11-13]
- **Code the actual device UI and show it on the virtual Push before proposing a design, because a design is judged on the real screen rather than an HTML mock.** [observed, 2026-11-16]
- **Build and load the face in Live before judging it, because still sheets hide real scale, clipping and interaction faults.** [observed, 2026-11-21]

#### Evidence
- 2026-11-12: a first test of a new face idea on a specimen device was drawn on the virtual Push face, because it is always better to see it at the real size.
- 2026-11-15: from then on the actual device UI and display are coded and shown on the virtual Push.
- 2026-11-16: a before and after comparison stays a sketch; the real UI is coded on the virtual Push.
- 2026-11-20: building the face and loading it is the only way to see it.

### Push 3 parameter widgets: dial, text list or icon list, chosen by is_quantized and exact names

Live: not stated | Push: not stated | recorded: 2026-11-04 | confidence: tested

#### Rules
- **Expect a dial for a parameter with `is_quantized` false, and a vertical text list of its items (or an icon list when its name is one of the icon names below) with `is_quantized` true.** [observed, 2026-10-30]
- **For a Max for Live device, icons appear only for exact generic parameter names:** renaming a menu to `Filter Type` and a toggle to `Sync` showed icons instead of dials on the Push 3 (2026-10-29); in Live 13, `Filter Type`, `LFO Waveform`, `Sync` and `Waveform` get Ableton's icons and a menu named `Plain Menu` gets none (2026-11-11). [tested, 2026-10-29]
- **Keep a menu parameter's cell clear of picture content.** The Push fills the whole cell with the list, down to about y 125 (on one test device's Clock page the menu lists filled the whole third column); place drawings in a column that has a dial. [observed, 2026-10-31]
- **Give every parameter in a bank a unique short name that reads alone** (for example `A Length` and `B Length`, not two parameters called `Length`). The Push labels each encoder with the parameter short name and LiveAPI `DeviceParameter.name` returns it too; after renaming, the Push showed the pattern on each dial. [observed, 2026-10-31]
- **Give Push 3 a named Type list plus a Morph knob instead of one continuous control, because Push shows a number, not a mode name, for continuous knobs.** [inferred, 2026-11-09]
- **In Live 13 keep the generic icon names for Max list parameters, which can now also show a dial.** [tested, 2026-11-12]
- **Keep Push parameter names near 8 characters and shorten units (cents to ct), because the screen cuts "Saw+Pulse" to "Saw+Pu" and long units run into the neighbouring column.** [observed, 2026-11-17]

#### Evidence
- 2026-10-29, Push 3 display: a menu renamed Filter Type and a toggle renamed Sync (renamed from Order and Send) both showed icons instead of dials.
- 2026-10-31: a pattern of two parameters renamed to `A Length` and `B Length` showed on each dial; menu lists filled the whole cell down to about y 125.
- 2026-11-08: on Push a continuous knob shows a number, not a mode name. The cleanest way to get both names and morphing is two controls: Type (a named list) and Morph.
- 2026-11-11, Live 13: generic icon names work for a Max device: Filter Type, LFO Waveform, Sync and Waveform get Ableton's icons, and Plain Menu gets none.
- 2026-11-16: on the Push screen "Saw+Pulse" is cut to "Saw+Pu"; a "17.7 cents" detune value runs into the next column, so the unit could become "ct".

#### Limits
- Only Filter Type and Sync were seen on the Push 3 display; whether an integer `live.numbox` is shown as a dial or a list was not tested.

### Push custom layouts live in the saved Set's ViewData list and PushData CustomLayouts block and can be hand-authored

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: tested

#### Rules
- **Author custom layouts offline by editing the saved Set's ViewData list and its PushData CustomLayouts block, because Push loads handwritten layouts.** [tested, 2026-11-12]

#### Evidence
- 2026-11-11: Push listed "Custom 2", a layout written by hand into the Set file; selecting it and testing its faders showed it loads and drives M4L parameters on Live 13.

### Push knob-name animation timing: 0.65 s in, 0.75 s out

Live: not stated | Push: not stated | recorded: 2026-11-22 | confidence: observed

#### Rules
- **Use 0.65 s sliding in and 0.75 s sliding out for knob-name animation, since 0.3 s / 0.45 s over 16 px read as too fast.** [observed, 2026-11-22]

#### Evidence
- 2026-11-21: the first timing felt a bit too fast; the slower name slide (in 0.65 s, out 0.75 s) was accepted without further complaint.

### Push oscillator page: wave and pitch per oscillator with secondary parameters on double tap

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Build the oscillator page as wave/pitch per oscillator, pulse width with the second oscillator's offset on double tap, crossmod, sync and brightness, and move the six filter-envelope sends to a separate modulation page.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: the oscillator page of a synthesizer port was decided as above; the six filter-envelope sends go to the mod matrix page.

### Rely on Live's Shift-plus-encoder fine adjustment instead of a custom coarse and fine path

Live: not stated | Push: not stated | recorded: 2026-12-01 | confidence: observed

#### Rules
- **Rely on Live's built-in Shift-plus-encoder fine adjustment instead of building a custom coarse/fine path.** [observed, 2026-12-01]

#### Evidence
- 2026-12-01: pushing and turning an encoder with Shift gives fine adjustment, and Live already does this.

### Set dense module face labels at 5.5 px and keep the title larger

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: observed

#### Rules
- **Set jack and control labels on dense module faces at 5.5 px, 5 px where a whole word needs it, and leave the title larger.** [observed, 2026-11-21]
- **Never drop a printed label: give a shortened name its whole panel word back, at 5.5 px with a 5 px floor, title unchanged.** [observed, 2026-11-21]

#### Evidence
- 2026-11-20: names and labels were reduced to 5.5 px (apart from the title) because they took too much space.
- 2026-11-20: the rule became never to drop a label the module prints: names and labels at 5.5 px (5 px floor), the title keeps its size, and names get their whole panel word back.

### Show a Push knob only on the operator where its control acts

Live: not stated | Push: not stated | recorded: 2026-11-22 | confidence: observed

#### Rules
- **Draw a control on a Push knob only where it takes effect, leaving that knob empty on other operators while keeping one value for the whole voice.** [observed, 2026-11-22]
- **Place the single Feedback control on the operator the selected algorithm routes it to, moving it when the algorithm changes, since it stays one parameter.** [inferred, 2026-11-23]

#### Evidence
- 2026-11-21: operators without feedback should not have a dial at knob 4; feedback is one amount for the whole voice, so knob 4 sets it from any operator, not just the one that feeds itself.
- 2026-11-22: feedback belongs at the operator level, not on the algorithm (operator 6 in algorithm 5, operator 2 in algorithm 2). It is still the one parameter, so mapping and automation do not change; the device just moves the box.

### Show four values at a time behind selectable sections, not all eight parameters

Live: not stated | Push: not stated | recorded: 2026-11-23 | confidence: observed

#### Rules
- **Group envelope and scaling parameters behind selectable sections that show one row of four values, not all eight at once.** [observed, 2026-11-23]

#### Evidence
- 2026-11-22: for the envelopes and pitch EG, not all 8 parameters need to be displayed; they can sit in selectable sections, and the envelope and scaling views can show a row of four.

### Show one reach side for unipolar sources and two for bipolar ones

Live: not stated | Push: not stated | recorded: 2026-12-02 | confidence: observed

#### Rules
- **Draw the reach on one side for unipolar sources such as envelopes and on both sides for bipolar sources such as LFOs.** [observed, 2026-12-02]

#### Evidence
- 2026-12-02: an envelope only goes up from zero, so its reach has only one side; an LFO with bipolar on swings both ways, so its reach shows both sides.

### Shrink a long label inside its column before shortening or dropping letters

Live: not stated | Push: not stated | recorded: 2026-11-21 | confidence: tested

#### Rules
- **Set a long label smaller inside its own column before cutting letters, because RIGHT, RESET, CLEAR, SHAPE, DRIVE, V/OCT and NOT A then read in full.** [tested, 2026-11-21]
- **Shorten a label that still collides with the neighbouring column after shrinking down to its first word, because 'ordinal (1st, 2nd' ran into 'hidden' at 375 px.** [observed, 2026-11-22]
- **Reflow a labelled button row into two rows of two so every full word fits before shrinking or shortening it.** [tested, 2026-11-25]

#### Evidence
- 2026-11-20: a face generator shrinks before it shortens (multi-word labels, no invented names); RIGHT, RESET, CLEAR, SHAPE, DRIVE, V/OCT and NOT A now read in full.
- 2026-11-21: a panel showed 'ordinal (1st, 2nd' running into 'hidden'; the lane then shortened the name to 'ordinal'.
- 2026-11-24: the Type row cut "Xpander" to "Xpand"; switching it to two rows of two made every word fit.

### Size a Push display block to its content row, not the surrounding pane

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed

#### Rules
- **Size each display block to the width of its content row (91 px for 7 dots, not the 218 px pane), because stretched sliders beside compact rows look incoherent.** [observed, 2026-11-16]

#### Evidence
- 2026-11-15: a level slider looked far too stretched; it is now as wide as the row of 7 dots (91 px) instead of 218.

### Snap discrete Push indicator state changes instead of animating them

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Switch discrete Push indicator state in one snap, with no fade or size animation, so the change reads instantly.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: a snap was judged the best choice; an earlier blink-and-grow idea was superseded and the first-touch blink was dropped.

### Space stacked Live control rows 56 pt apart, not 52

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: tested

#### Rules
- **Space stacked control rows 56 pt apart in a Live face, because at 52 pt the upper row's values touch the next row's names and Live's own rows use 56 pt.** [tested, 2026-11-25]

#### Evidence
- 2026-11-24: with the second row of knobs 52 pt down, the first row's values touched the second row's names. Rows are now 56 pt apart, like Live's own rows.

### Use a three-cell text-only live.tab for Off, On and Inverted route switches

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: tested

#### Rules
- **Build route switches as a three-cell live.tab with no boxes and an orange selected cell, so one click picks Off, On or Inverted.** [tested, 2026-11-27]

#### Evidence
- 2026-11-27: a three-cell `live.tab` per route (Off | On | Inv, one click picks a state) works with text-only cells: the chosen state is orange and the others are dim grey, with no boxes.

### Visible static cues beat timing-only cues for gesture discoverability

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: inferred

#### Reference claims
- **Prefer an always-visible mark plus a one-time coach mark for gesture discoverability, because visible cues beat timing cues and a pulse alone tested weakest.** [inferred, 2026-11-17]

#### Evidence
- 2026-11-16: a published touch-screen study (not repeated here) found that cues you can see always beat timing cues, and that a pulse alone tested weakest; a coach mark works when shown once, in a style that cannot be mistaken for the real controls.
