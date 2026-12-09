# Push banks and parameters

On Push, a device's parameters are reached through banks: pages of eight encoders. This guide covers how a device defines its banks (saved in the `.amxd` and edited at runtime with `live.banks`), what the Push reads and when, how quantized and list parameters behave on encoders, and what a device can and cannot learn about the bank on screen.

The rule that matters most: **save the device's banks inside the device file** (`parameterbanks` in the `.amxd`), even when the device rewrites them at runtime. Devices with empty saved banks fell back to Live's alphabetical defaults in about 4 of 9 loads; Looplet, which saves its banks, loaded correctly 9 of 9 times. A device cannot select an arbitrary bank: the only call, `Device.store_chosen_bank`, crashes Live (12.4.15, 13.0b26, 13.0b28). It can make the Push jump to one bank of its own, by removing its last bank and adding it again 300 ms later, but it cannot bring the Push back afterwards (finding "A device can jump the Push to its last bank, but never back" below).

Versions: Live 12 cannot tell a device which bank is shown; Live 13 can (`view_state` `BankIndex`). The probe devices used here (a bank probe and a matrix probe) are not in this repository. Study: `../studies/2026-11-27-push-add-to-matrix.md`.

## At a glance

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists; **inferred** = concluded from other findings or from reading, not run. "not stated" means the evidence does not name a version; the work was done from 2026-11-12 to 2026-12-02, mostly on Live 13 beta. Push "virtual" means Live's own Push software driving the [virtual Push](https://github.com/cardamien/virtual-push), not the hardware.

| Finding | Live | Push | Recorded | Confidence |
|---|---|---|---|---|
| [A Live parameter's choice list is fixed at save, so folder-backed menus need a refresh path](#a-live-parameters-choice-list-is-fixed-at-save-so-folder-backed-menus-need-a-refresh-path) | not stated | not stated | 2026-11-25 | inferred |
| [Cap a device at 8 Push banks: a 9th tab hides behind the arrow and never highlights](#cap-a-device-at-8-push-banks-a-9th-tab-hides-behind-the-arrow-and-never-highlights) | not stated | not stated | 2026-11-27 | observed |
| [Check a device's saved Push banks by reading parameterbanks from the .amxd](#check-a-devices-saved-push-banks-by-reading-parameterbanks-from-the-amxd) | 13.0b25, 13.0b26 | not stated | 2026-11-18 | tested |
| [Check which Push bank is showing before turning an encoder](#check-which-push-bank-is-showing-before-turning-an-encoder) | not stated | not stated | 2026-11-17 | observed |
| [Copy Meld's Push bank patterns: selector knobs that swap in place and switches on the upper buttons](#copy-melds-push-bank-patterns-selector-knobs-that-swap-in-place-and-switches-on-the-upper-buttons) | not stated | not stated | 2026-11-27 | observed |
| [Curate Push encoder banks to eight parameters by dropping a rarely used one](#curate-push-encoder-banks-to-eight-parameters-by-dropping-a-rarely-used-one) | not stated | not stated | 2026-11-17 | inferred |
| [Custom on-screen controls in a MIDI Tool are not Live parameters and ignore remotes](#custom-on-screen-controls-in-a-midi-tool-are-not-live-parameters-and-ignore-remotes) | not stated | not stated | 2026-11-12 | observed |
| [Do not assume a huge parameter count blocks a device on Push 3 standalone](#do-not-assume-a-huge-parameter-count-blocks-a-device-on-push-3-standalone) | not stated | standalone | 2026-12-02 | observed |
| [Embed stock banks in the v8 logic at build time; saved sets keep their own banks](#embed-stock-banks-in-the-v8-logic-at-build-time-saved-sets-keep-their-own-banks) | not stated | not stated | 2026-11-22 | tested |
| [Every Max for Live parameter is a real Live parameter on load; a VST3 over 64 parameters opens an empty panel](#every-max-for-live-parameter-is-a-real-live-parameter-on-load-a-vst3-over-64-parameters-opens-an-empty-panel) | not stated | not stated | 2026-11-15 | tested |
| [Fold MIDI modulation sources into one Matrix bank with a Source selector instead of a separate tab](#fold-midi-modulation-sources-into-one-matrix-bank-with-a-source-selector-instead-of-a-separate-tab) | not stated | not stated | 2026-11-27 | observed |
| [Give a very large parameter set about a dozen Push pages that follow a selection](#give-a-very-large-parameter-set-about-a-dozen-push-pages-that-follow-a-selection) | not stated | not stated | 2026-12-02 | observed |
| [Keep a multi-bank Push parameter layout in one ordered list in the build script](#keep-a-multi-bank-push-parameter-layout-in-one-ordered-list-in-the-build-script) | not stated | not stated | 2026-11-17 | observed |
| [Lay out Push bank browsing as two lists: banks on encoder 1, the bank's voices on encoder 2](#lay-out-push-bank-browsing-as-two-lists-banks-on-encoder-1-the-banks-voices-on-encoder-2) | not stated | not stated | 2026-11-15 | observed |
| [Name the first Push bank Main and give it the unfocused view's controls](#name-the-first-push-bank-main-and-give-it-the-unfocused-views-controls) | not stated | not stated | 2026-11-27 | observed |
| [Plan Push operator-parameter banks of six values on encoders 3-8](#plan-push-operator-parameter-banks-of-six-values-on-encoders-3-8) | not stated | not stated | 2026-11-16 | observed |
| [Prefer a knob or a wider list over a two-entry value list on Push: about 30 clicks to switch](#prefer-a-knob-or-a-wider-list-over-a-two-entry-value-list-on-push-about-30-clicks-to-switch) | not stated | not stated | 2026-11-17 | observed |
| [Press a page-jump button even when its page is already shown: it is harmless](#press-a-page-jump-button-even-when-its-page-is-already-shown-it-is-harmless) | not stated | not stated | 2026-11-27 | observed |
| [Push 3 devices: runtime banks, press-action encoders, screen protocol and CPU budget](#push-3-devices-runtime-banks-press-action-encoders-screen-protocol-and-cpu-budget) | 13.0b25 | virtual | 2026-11-04 | tested |
| [Push 3 keeps Live's default banks when live.banks edits arrive after it takes up the device](#push-3-keeps-lives-default-banks-when-livebanks-edits-arrive-after-it-takes-up-the-device) | 13.0b25 | virtual, tethered | 2026-11-16 | tested |
| [Push 3 live.banks: the bank page is unreadable, so infer it or let the device own the page](#push-3-livebanks-the-bank-page-is-unreadable-so-infer-it-or-let-the-device-own-the-page) | 12.4.15, 12.4.16, 13.0b25, 13.0b26 | virtual | 2026-11-04 | tested |
| [Push 3 parameter paging: continuous parameters on encoders, switches on the focused-view upper buttons](#push-3-parameter-paging-continuous-parameters-on-encoders-switches-on-the-focused-view-upper-buttons) | not stated | not stated | 2026-11-17 | inferred |
| [Push 3 quantized parameters need about 16 encoder detents per item](#push-3-quantized-parameters-need-about-16-encoder-detents-per-item) | 13.0b25 | virtual | 2026-11-12 | observed |
| [Push 3 screen: keep the bottom 20 pixels clear for Push's bottom row and bank view](#push-3-screen-keep-the-bottom-20-pixels-clear-for-pushs-bottom-row-and-bank-view) | 12.4.15 | virtual | 2026-11-12 | tested |
| [Push banks and Push 3 standalone parameter mapping: live.banks needs Live, build banks at load, mod_mapping_device](#push-banks-and-push-3-standalone-parameter-mapping-livebanks-needs-live-build-banks-at-load-mod_mapping_device) | not stated | standalone, tethered | 2026-11-04 | tested |
| [Read library syx banks in place and copy into the device on write](#read-library-syx-banks-in-place-and-copy-into-the-device-on-write) | not stated | not stated | 2026-11-15 | tested |
| [Reading the live.banks reply: name/value pairs, never slot numbers as names](#reading-the-livebanks-reply-namevalue-pairs-never-slot-numbers-as-names) | not stated | not stated | 2026-11-20 | tested |
| [Refresh the Push twice after a scripted bank switch, or the old button label stays](#refresh-the-push-twice-after-a-scripted-bank-switch-or-the-old-button-label-stays) | not stated | not stated | 2026-11-27 | observed |
| [Refuse duplicate control long names so the Push shows the right parameter](#refuse-duplicate-control-long-names-so-the-push-shows-the-right-parameter) | not stated | not stated | 2026-11-17 | tested |
| [Repeat Push bank-load tests on fresh empty tracks instead of replacing a device already on the track](#repeat-push-bank-load-tests-on-fresh-empty-tracks-instead-of-replacing-a-device-already-on-the-track) | not stated | not stated | 2026-11-18 | observed |
| [Send 1 on press and 0 on release for momentary buttons, holding the press long enough for an edge-triggered engine](#send-1-on-press-and-0-on-release-for-momentary-buttons-holding-the-press-long-enough-for-an-edge-triggered-engine) | not stated | not stated | 2026-11-30 | tested |
| [Send the exact underlying value for a non-linear list parameter, not the dial's quantised value](#send-the-exact-underlying-value-for-a-non-linear-list-parameter-not-the-dials-quantised-value) | not stated | not stated | 2026-11-17 | tested |
| [Split rates and levels across separate Push encoder banks rather than adding a Shift modifier](#split-rates-and-levels-across-separate-push-encoder-banks-rather-than-adding-a-shift-modifier) | not stated | not stated | 2026-11-16 | observed |
| [Stock Push step locks already cover any device parameter; add tooling only for map, stamp, ramp and copy](#stock-push-step-locks-already-cover-any-device-parameter-add-tooling-only-for-map-stamp-ramp-and-copy) | not stated | not stated | 2026-11-12 | inferred |
| [Update hard-coded screenshot fingerprints when the bank order changes, and trust the screen over the check](#update-hard-coded-screenshot-fingerprints-when-the-bank-order-changes-and-trust-the-screen-over-the-check) | not stated | not stated | 2026-11-17 | observed |
| [Use the bank buttons, not the jog wheel, to reach later Push banks](#use-the-bank-buttons-not-the-jog-wheel-to-reach-later-push-banks) | not stated | not stated | 2026-11-17 | observed |
| [A device can jump the Push to its last bank, but never back](#a-device-can-jump-the-push-to-its-last-bank-but-never-back) | 13.0b28 | virtual | 2026-11-27 | tested |

## Findings

### A device can jump the Push to its last bank, but never back

Live: 13.0b28 | Push: virtual | recorded: 2026-11-27 | confidence: tested

#### Rules
- **To show one of the device's banks on demand, keep that bank last, remove it and add it again 300 ms later; the Push switches to it.** [tested, 2026-11-27]
- **Do not offer a "Back" that returns to the previous bank: removing the shown bank freezes the Push on a tab that no longer exists, and rebuilding the banks does not unfreeze it.** [tested, 2026-11-27]
- **If the user must be able to return, rewrite the bank on screen in place instead of jumping (same tab, new content), and restore it on Back.** [tested, 2026-11-27]
- This is the one accepted exception to "keep the number of banks fixed while the device is on the Push screen" (below).

#### Evidence
- 2026-11-27, Live 13.0b28, virtual Push, a matrix probe device: remove and re-add in the same tick does not move the Push; 300 ms apart it switches to the re-added bank; re-adding bank 0 the same way does nothing (the Push jumps only to the last bank). In-place rewrite with Back worked. Study `../studies/2026-11-27-push-add-to-matrix.md`.

### A Live parameter's choice list is fixed at save, so folder-backed menus need a refresh path

Live: not stated | Push: not stated | recorded: 2026-11-25 | confidence: inferred

#### Rules
- **Add a refresh path to folder-backed Live menus because a Live parameter's choice list is fixed when the device saves.** [inferred, 2026-11-25]
- **Reset a folder picker to its idle label when the Choose folder dialog is cancelled, because it otherwise stays on the old label and no longer reopens the dialog.** [tested, 2026-11-25]

#### Evidence
- 2026-11-24: a Live parameter's list is fixed when the device saves, so a folder that changes later needs a refresh button (concluded from how Live saves the list, not run).
- 2026-11-24: a device's folder menu stayed on "Choose folder..." after the dialog was cancelled; resetting the menu on a cancelled dialog fixed it.

### Cap a device at 8 Push banks: a 9th tab hides behind the arrow and never highlights

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Merge banks until a device has at most 8, because the Push shows 8 tabs and a 9th bank's tab stays hidden behind the arrow even though its knobs work.** [observed, 2026-11-27]

#### Evidence
- 2026-11-27: a device with 9 banks showed 8 tabs on the Push; the 9th (a Matrix bank) sat behind the arrow and its knobs still worked. Merging two banks into one brought the device to 8.

### Check a device's saved Push banks by reading parameterbanks from the .amxd

Live: 13.0b25, 13.0b26 | Push: not stated | recorded: 2026-11-18 | confidence: tested

#### Rules
- **Read parameterbanks from the device file and confirm every bank names real parameters before shipping, because empty saved banks fall back to Live's defaults.** [tested, 2026-11-18]
- **After a build script re-creates live.banks, re-send the bank edits and re-save from Live's Max editor, then read each bank's parameter list rather than trusting the bank count, because standalone Max keeps the bank names with every slot empty and script-only changes never need the rebuild in the first place.** [observed, 2026-11-19]
- **Re-read parameterbanks from the device file after any rebuild, because a bank can keep its name and still lose all 128 values.** [tested, 2026-11-20]
- **Treat a saved bank whose eight slots are all "-" as no bank, because Push ignores it.** [inferred, 2026-11-22]
- **Write the banks as static parameterbanks in the .amxd, because banks created only at runtime leave the saved file with one empty bank.** [observed, 2026-11-25]
- **Save the device from Live's Max editor after the bank script has run, because live.banks changes never reach the .amxd on their own.** [tested, 2026-11-25]
- **Load the device into Live and save it from Live's own Max editor to get parameterbanks written into the .amxd, since runtime live.banks edits do not persist them.** [inferred, 2026-11-25]
- **Check saved Push banks from patcher.parameters.parameterbanks in the .amxd and treat a single all-dash bank as empty, never MaxDevice.get_bank_count, which also reports banks a device sets with live.banks at run time.** [tested, 2026-11-25]
- **Treat MaxDevice.get_bank_count as a runtime-only check and still read parameterbanks from the .amxd, because it cannot tell saved banks from banks set at run time.** [observed, 2026-11-26]

#### Evidence
- 2026-11-19: a device rebuilt through max9cli in standalone Max 9.2 kept 17 named banks whose 8 slots were all "-" (parameterbanks read from the .amxd), while an earlier save from Live had 8 parameters per bank. Fix that ran: the device opened with Edit in Max from Live 13.0b25, its v8 script re-sent the live.banks edit messages and then `this.patcher.message('write')` (same effect as Cmd+S, no screen control); the file's modification time changed and parameterbanks then read 16 banks x 8 parameters plus one bank of 3. live.banks in standalone Max logs "could not get parameter hub for this device". Script-only changes do not need the patch-building step, so skipping it keeps the banks.
- 2026-11-21: a device saved one placeholder bank whose 8 slots were all "-"; on Push that counts as no banks.
- 2026-11-23 to 2026-11-24: a device's Push banks saved inside the .amxd were one empty bank while its ten real banks existed only while it ran; the banks reached the .amxd once the device was saved from Live's Max editor.
- 2026-11-25, Live 13.0b26, the check-device tool (`../tools/check-device/`, Go unit test for saved banks): one device showed 10 banks and another 8 through `get_bank_count`, but both .amxd files held only the placeholder bank; a third showed 24 banks in Live and 24 saved. The file path comes from the browser item's uri (`userfolder:<root>#A:B:file.amxd`, percent-encoded).
- 2026-11-24: the API cannot tell saved banks from runtime banks, so for a device that sets its banks when it runs, "no saved banks" is not proven.

### Check which Push bank is showing before turning an encoder

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Check which bank the Push is showing before turning any encoder, because a wrong-bank turn silently edits another parameter.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: turning an encoder on the wrong bank changed Volume (50 % to 42 %) instead of Pan; it was set back to 50 %.

### Copy Meld's Push bank patterns: selector knobs that swap in place and switches on the upper buttons

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Use a selector knob to swap controls in place and put on/off switches on upper buttons, as Meld does, rather than adding overflow banks.** [observed, 2026-11-27]

#### Evidence
- 2026-11-27: Meld (Ableton) has no overflow banks such as "Shapes" or "Options". It uses a selector knob that swaps the knobs in place, puts switches on the upper buttons instead of on knobs, and keeps an "Add to Matrix" button in the button row of every sound bank.

### Curate Push encoder banks to eight parameters by dropping a rarely used one

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: inferred

#### Reference claims
- **Curate each Push bank to eight encoder parameters and drop the least-played parameter (such as a post-release level that is usually 0) rather than exceed eight.** [inferred, 2026-11-17]

#### Evidence
- 2026-11-16: Ableton's banks are curated subsets of the device and never promise every parameter on every page. With one encoder given to an operator selector, eight envelope values need 8 encoders but only 7 remain.
- 2026-11-16: a design decision put a secondary parameter (detune) behind a double tap on its neighbour (O2 Pitch) instead of dropping it.

#### Conflicts
- Contradiction (2026-11-17, 2026-11-16): use a double tap to reach a secondary parameter (a detune behind a pitch, a pulse-width offset behind pulse width) rather than dropping it, versus dropping the least-played parameter to stay within eight. The 2026-11-16 design decision is newer and stronger than the inferred reference rule.

### Custom on-screen controls in a MIDI Tool are not Live parameters and ignore remotes

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: observed

#### Rules
- **Test tools whose settings live in a custom editor with the mouse, because those controls are not Live parameters and never reach the Push encoders.** [observed, 2026-11-12]
- **Let overlay controls accept clicks while MIDI-map mode is on, because Live outlines click-through controls as mappable but the click lands on the panel, so they can never be selected.** [tested, 2026-11-22]
- **Add an explicit MIDI-map switch that makes overlay controls take clicks, because a Max device cannot detect Live's map mode and a permanently clickable overlay blocks normal panel use.** [inferred, 2026-11-22]

#### Evidence
- 2026-11-11: a MIDI Tool's main settings lived in an on-screen slider bank that the LOM cannot set, so testing it needed the mouse on the device; controls inside a tool's custom on-screen editor are not Live parameters and do not appear on the Push encoders.
- 2026-11-21: an invisible control only takes a mapping if it accepts clicks; with click-through on, Live still outlines it but the click lands on the panel, so it can never be selected for mapping.
- 2026-11-21: a Max device cannot tell when Live is in map mode, so a map switch cannot flip by itself.

### Do not assume a huge parameter count blocks a device on Push 3 standalone

Live: not stated | Push: standalone | recorded: 2026-12-02 | confidence: observed

#### Rules
- **Do not assume a huge parameter count blocks Push 3 loading: a 775-parameter synthesizer device loaded in 1.0 s with all controls exposed.** [observed, 2026-12-02]

#### Evidence
- 2026-12-02: a 775-parameter synthesizer device (774 controls plus Device On) loaded on the Push in 1.0 s, and Live showed all 775 parameters.

### Embed stock banks in the v8 logic at build time; saved sets keep their own banks

Live: not stated | Push: not stated | recorded: 2026-11-22 | confidence: tested

#### Rules
- **Build stock banks into the device's logic script by the build script and expect only fresh instances to take them, because sets and presets that already hold banks keep their own.** [tested, 2026-11-22]

#### Evidence
- 2026-11-21: a device with a third-party bank library (MIT licence) embedded by its build script: a new device loads the library, saved sets keep their banks; a new test confirmed both cases.

### Every Max for Live parameter is a real Live parameter on load; a VST3 over 64 parameters opens an empty panel

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: tested

#### Rules
- **Count device cost in Live parameters, because each becomes an automation lane, Push bank entry and saved value at load, while a VST3 over 64 parameters opens an empty panel.** [tested, 2026-11-15]

#### Evidence
- 2026-11-14: a Max for Live control set up as a Live parameter becomes a full Live parameter as soon as the device loads; a VST3 plug-in with more than 64 parameters opens an empty device panel. Live 13 accepted all 774 parameters of a Max for Live device and made 97 Push banks of them.

### Fold MIDI modulation sources into one Matrix bank with a Source selector instead of a separate tab

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Put all modulation sources in one Matrix bank and swap the amount knobs with a Source selector, because a separate MIDI tab wastes one of the 8 Push banks.** [observed, 2026-11-27]

#### Evidence
- 2026-11-27: the final build had one Matrix bank like Meld's: Mod Target, the shown group's amounts, and a Source selector (Matrix or MIDI) that swaps them in place; 8 banks in total. Two LFOs, a filter envelope and velocity fit one grid on a single Matrix tab, with the separate MIDI page removed.

### Give a very large parameter set about a dozen Push pages that follow a selection

Live: not stated | Push: not stated | recorded: 2026-12-02 | confidence: observed

#### Rules
- **Give a very large parameter set about a dozen fixed Push pages that follow a selection, because one page per section produces 97 jog-wheel banks with no picture.** [observed, 2026-12-02]

#### Evidence
- 2026-12-02: a 775-parameter synthesizer device gave the Push 97 mechanical banks of 8 parameters in the synthesizer's storage order: 97 pages to scroll with the jog wheel and no picture of what is being edited.

### Keep a multi-bank Push parameter layout in one ordered list in the build script

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Define the Push bank order once in the generator's bank list and edit that list rather than the individual bank definitions, so page order stays consistent.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: a synthesizer port's build script keeps the bank order in one list, so changing the order is one edit.

### Lay out Push bank browsing as two lists: banks on encoder 1, the bank's voices on encoder 2

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed

#### Rules
- **Put banks under Push encoder 1 and the selected bank's voices under encoder 2, and light the button above encoder 2 while the voice list is being browsed.** [observed, 2026-11-15]

#### Evidence
- 2026-11-14: a preset browser was laid out like Ableton's browser, banks on the left and voices on the right: banks under encoder 1, the bank's 32 voices under encoder 2, and the button above encoder 2 lit while browsing.

### Name the first Push bank Main and give it the unfocused view's controls

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Make bank 1 'Main' and populate it with exactly the controls the Push shows when unfocused, so the default view and first tab match.** [observed, 2026-11-27]

#### Evidence
- 2026-11-27: a device's first bank was renamed Main; it stays the bank the Push shows when the device is unfocused, so the first tab and the unfocused view hold the same controls.

### Plan Push operator-parameter banks of six values on encoders 3-8

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed

#### Rules
- **Reserve Push encoders 1-2 for context (algorithm and operator selection) and split an operator's 21 parameters into four banks of six.** [observed, 2026-11-16]

#### Evidence
- 2026-11-15: each operator of an FM synthesizer port has 21 parameters; with a double tap on Ratio for Fixed, they fit into four banks on encoders 3-8: OSC, RATES, LEVELS, KEY SCALE.

### Prefer a knob or a wider list over a two-entry value list on Push: about 30 clicks to switch

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Prefer a knob or a wider list over a two-entry value list on Push, because a two-item list needed roughly 30 encoder clicks to switch.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: a two-item list needs about 30 encoder clicks to change, so it feels stiff.

### Press a page-jump button even when its page is already shown: it is harmless

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Let a page-jump button fire when its page is already shown, because the Push stays on the page and the jog wheel keeps working.** [observed, 2026-11-27]

#### Evidence
- 2026-11-27: pressing an "Open EQ" button while the EQ page was already on screen left the Push on the EQ page and the jog wheel still worked.

### Push 3 devices: runtime banks, press-action encoders, screen protocol and CPU budget

Live: 13.0b25 | Push: virtual | recorded: 2026-11-04 | confidence: tested

#### Rules
- **Budget about 0.2 % of one M1 Pro core for a stereo `cornerclip~` and about 2.5 % for a stereo `kplate140~` (both in `../devices/standalone-externals/`), at 44.1 kHz.** First CPU-cost measurements: `cornerclip~` 0.18 %, `kplate140~` 2.3-2.5 % of one core per stereo instance. State the bench conditions when quoting them. [tested, 2026-10-30]
- **Save the Push encoder banks as static `parameterbanks` inside the device, and use `live.banks` edit messages only to change them at runtime.** A device shipped with empty saved banks loses its banks when the edits arrive after Push takes up the device (about 4 of 9 loads), and saved banks are the only way automation works on Push. [observed, 2026-11-17]
- **When driving the Push 3 screen directly over USB, send frames to interface 0, bulk OUT 0x01:** a 16-byte header, then 160 lines of 2048 bytes of BGR565 pixels XOR-masked with `e7 f3 e7 ff`, about 48 frames a second, after six start-up commands. [observed, 2026-11-01, decoded from the USB traffic of Live's Push helper; no frame has been sent to a real Push yet]

#### Evidence
- 2026-11-17: Looplet 1.4 beta (Ableton) saves parameterbanks Main/Mix/Performance/Global in the .amxd and adds live.banks edits per lane; on the Live 13.0b25 virtual Push it showed its own banks and the runtime edits 9 of 9 loads. The earlier rule (ship empty static banks, assign at runtime) is withdrawn; see "Push 3 keeps Live's default banks when live.banks edits arrive after it takes up the device".
- 2026-10-30, a CPU-cost tool (not published): `cornerclip~` 0.18 % of one M1 Pro core per stereo instance at 44.1 kHz; `kplate140~` 2.3-2.5 % per stereo instance.
- 2026-11-01: the display protocol was decoded from captured USB traffic between Live's Push helper and the virtual Push (interface 0, bulk OUT 0x01, 16-byte header, 160 lines of 2048 bytes BGR565 XOR `e7 f3 e7 ff`, about 48 frames a second, six start-up commands).

#### Conflicts
- Contradiction (2026-11-18, 2026-11-17): saved static parameterbanks are required for Push automation and runtime-only live.banks banks break it, versus populate Push banks at runtime with live.banks. The 2026-11-17 saved-banks rule is newer and rests on Looplet loading its own banks 9 of 9 times against about 4 of 9 failures for runtime-only devices.

### Push 3 keeps Live's default banks when live.banks edits arrive after it takes up the device

Live: 13.0b25 | Push: virtual, tethered | recorded: 2026-11-16 | confidence: tested

#### Rules
- **After writing a device's live.banks banks at load, select a neighbouring device and, 300 ms later, the device again, because the Push 3 reads the banks once when it takes up the device and ignores later edits.** [tested, 2026-11-16]
- The two `select_device` calls must not run in the same tick: back to back they did nothing (3 of 8 loads good); with a 300 ms Task between them, 16 of 16 loads were good.
- Do not check banks with live.banks `getparameters` or the MaxDevice `get_bank_parameters` call: both return our banks on bad loads. Only the Push screen shows the fault.
- **Log what live.banks holds after each load and load the device many times, because bank edits still intermittently come up as Live's default alphabetical parameters, about 4 of 9 loads.** [tested, 2026-11-17]
- **Skip bank-count edits and a bare re-select of the same device when Push shows Live's default banks; over 8 loads neither changed the banks.** [tested, 2026-11-17]
- **Keep another device on the track or handle the sole-device case separately, because the re-select fix cannot re-select a device that is alone on its track.** [observed, 2026-11-17]
- **Ship the device's Push banks as static parameterbanks saved in the .amxd and use live.banks edits only for runtime changes, so Push shows the device's own banks on takeover instead of Live's alphabetical defaults.** [observed, 2026-11-17]
- **Save the device's Push parameter banks statically inside the .amxd as well as writing them at runtime, because empty saved banks fall back to Live's defaults in about 4 loads out of 9 while static banks loaded 9 of 9 times.** [observed, 2026-11-18]
- **Audit whether a device ships saved Push banks and a live.banks object before calling it Push-ready, since a device with neither works on Push only through its encoder takeover.** [observed, 2026-11-18]
- **Load a fresh device instance so its bank script runs from the first load before saving, because an instance opened earlier may never have executed the loader.** [tested, 2026-11-25]

#### Evidence
- 2026-11-16, Live 13.0b25 virtual Push, a synthesizer port. Banks are written from live.thisdevice (`getcount` answers 0 at that moment) and again 1.5 s later.
- Symptom, about half of all loads (5 of 12, then 5 of 8, 6 of 8): the Push showed our bank names over Live's default parameter lists, in device order (A Attack, A Curve, ...). A double-tap edit that changed a bank's contents did not repair it, so the Push ignored every edit after the first read.
- Cause, shown by a manual test on a bad load: switching to another track and back made the Push show our banks. So the Push reads the banks once when it takes up the device; if our edits come later it falls back to Live's defaults.
- Ruled out by measurement: a rebuilt file (bad on second loads too); a new control (the build before it failed too); a count change (`new` then `delete` of a spare bank, 2 of 8 good); `select_device` on the device itself (3 of 8); neighbour then device in one tick (3 of 8).
- Fix measured: neighbour, 300 ms Task, device again: 8 of 8, then 8 of 8.
- 2026-11-16: a first version blamed the first load after a rebuild; a bad second load disproved it. The cause stayed unknown and intermittent (about 4 of 9 test loads) until the Push-reads-once test above; the device now logs what live.banks holds after loading. A neighbour round-trip with no gap between the two selections did nothing; only the round-trip with the pause made the Push re-read the banks. If the device is the only one on its track, it is not re-selected, so the glitch can still happen there.
- 2026-11-17: Live 13.0b25 virtual Push: Looplet 1.4 beta saves parameterbanks Main/Mix/Performance/Global (lane 1) in the device and sends live.banks edits per lane. Nine preset loads (Chirps, Relevance, Phasing Loops, Notomoto, Crafts, Rainy Day, Poles, Calculus, Windy Day) by `open -g`, each replacing the instrument: encoder 1 'Playhead' 9/9, lane-numbered names matching the Playhead value 9/9. Caveat: loads replaced an existing Looplet on the same track, not fresh tracks. Compare about 4 of 9 failures for devices with empty static banks.
- 2026-11-17: a synthesizer port that ships with no saved banks and sets them only while running fell back to Live's default banks in about 4 loads out of 9. A device with neither saved banks nor a live.banks object works on Push only through its encoder takeover.
- 2026-11-24: loading a fresh instance so the new script runs from its first load, then saving the device again from Live's Max editor.

#### Limits
- Only runs when the Push shows the device (`view_device` is this device). A device alone on its chain is not re-taken (logged); switching tracks would be the fallback, untested.
- Not yet tried on a real Push 3.

#### Conflicts
- None recorded.

### Push 3 live.banks: the bank page is unreadable, so infer it or let the device own the page

Live: 12.4.15, 12.4.16, 13.0b25, 13.0b26 | Push: virtual | recorded: 2026-11-04 | confidence: tested

#### Rules
- **The Push 3 bank page is not readable from Max for Live on Live 12.** Over 12 page changes, 19 observers (device, its view, song and track views, app view, the Push 3 control surface) never fired, and the LOM has no bank getter. `Device.store_chosen_bank(script_index, bank_index)` (Live 12.3+) only writes. Live 13 can read it (see the Conflicts below). [observed, 2026-10-30; virtual Push]
- **Infer the page from the first encoder turn that moves one of the device's own parameters.** Observe `Track_Control_0..7` (turns: 1 up, 127 down) and `Track_Control_Touch_0..7` (127 touch, 0 release) on the Push 3 control surface, found from `live_app control_surfaces` (type `Push3`) with `call get_control_by_name`; the Push keeps working normally because nothing is grabbed. When encoder k and parameter p change together (4-9 ms apart, either order), the shown page is the bank whose slot k holds p. This matched 6 of 6 times (B, C, A, C, B, A) on the virtual Push; touch reported 127 and 0. The real Push has not been checked. [tested, 2026-10-30]
- **Until an encoder turn answers, assume the first bank; after a press of the upper display button over the device, treat the page as unknown.** A parameter at the end of its range does not move, so that turn gives no answer. The Page buttons on Push 3 do not change device banks: the bank list opens with the upper display button above the selected device, a lower display button picks the bank, and the same upper button closes it. [observed, 2026-10-31, virtual Push]
- **Read each slot's parameter with `get_bank_parameters`, never assume creation order.** `Device.parameters` lists Device On first (index 0), then the rest sorted by name (Probe 1, Probe 10, Probe 11, ..., Probe 2); `get_bank_parameters i` returns indices into it, -1 for an empty slot. [tested, 2026-10-30]
- **Do not call `Device.store_chosen_bank` from a Max for Live device.** The one call tried (`store_chosen_bank 6 2` from `this_device`, via v8 LiveAPI, four seconds after load) crashed Live 12.4.15 with a SIGSEGV on its main thread and took the virtual Push rig down. One attempt, not repeated. [observed, 2026-10-30]
- **Keep the number of banks fixed while the device is on the Push screen; build all banks at load.** (Exception: the deliberate jump in "A device can jump the Push to its last bank, but never back".) Adding a bank makes the Push jump to the newest one, and deleting the bank on screen freezes the Push on it until another bank is picked. Live also adds an empty extra bank ("Bank 4") to a `live.banks` device; remove it with `delete 1` after building the one bank, because picking it hides the dials and the button. [observed, 2026-10-31; virtual Push only]
- **When the device may own the page, keep one bank and rewrite it from an own Page parameter.** The device then always knows its page, draws the `live.push` picture for the same page, and the Push shows the new names and values after each swap (4 of 4 swaps set from the LOM; 5 of 5 presses of the Page button; encoder 3 then moved the chosen page's dial 9 of 9 times). [tested, 2026-10-31; virtual Push]
- **Put a device's own Page button in `live.banks` button slot 1.** Slot 0 is never shown on Push 3 (the device name sits there) and a button there did not reach the device; buttons appear in the Push top row only while the device is focused. A first try with `@buttons Page` (slot 0) showed no button; `@buttons 0 - 1 Page` showed `< PushPageSwap | Page`. [tested, 2026-10-31]
- **Keep one fixed bank name across every swap.** Renaming the bank on each swap sent the Push to Live's empty extra bank with the bank list open ("Bank 2 / No parameters mapped" on every press); keeping the name and re-sending the buttons with `edit` worked 5 of 5. [tested, 2026-10-31]
- **A Push button bound to a momentary `live.text` toggles it (1 on one press, 0 on the next) and draws it as a toggle square instead of press and release.** Act on each change to 1, set the button back to 0 yourself from a deferred `Task`, and ignore the returned 0; otherwise the old button stays at 1 and the next press is lost (every third press did nothing before the fix; 5 of 5 after, with a Bank A / Bank B label swap). [tested, 2026-10-31]
- **For a momentary-style button meant for Push, use `live.text` in toggle mode (`mode 1`, the default, so it is not written to the saved file) and reset it with a deferred `set 0` from a `Task`.** Turned from a Push 3 encoder, a `live.text` in button mode (`mode 0`) stayed at 1 and the v8 `msg_int` handler on it did not act (cause not isolated); the same control in toggle mode delivered 0/1, the handler ran, and `set 0` from a `Task` turned it back off. [observed, 2026-11-07, Live 12.4.16 virtual Push, a sample-loading device's Find button]
- **Draw parameter labels on the Push screen from the device, which can rewrite its banks and labels at any time.** [tested, 2026-11-08]
- **Grab a Push button directly while the device is focused or its mode is on instead of adding a live.banks entry for it, because a bank slot changes how Live pages the device's knob slots.** [inferred, 2026-11-13]
- **Re-read the encoder name, value and dial after a layer switch, because a device that rewrites its bank changes all three together.** [inferred, 2026-11-17]
- **Rewrite the bank's parameter assignment on a double tap so Live's name, value, dial, automation and Delete-to-reset follow, because a drawing-only swap changes nothing in the device.** [observed, 2026-11-17]
- **Change Push 3 device banks by pressing the upper display button over the device then a lower display button; CC 62/63 paging does nothing.** [tested, 2026-11-18]
- **Page a device's banks by focusing the device and then pressing a lower display button, because Push's Page buttons do not move through a device's banks.** [observed, 2026-11-18]
- **Wire live.banks through a route object so its replies cannot reach the device's own bank function and open the file dialog.** [tested, 2026-11-22]

#### Code
Inference of the page (v8, ES2022), condensed from the bank probe script (the probe is not in this repository):

```javascript
outlets = 1;
const api = (path, cb = null) => new LiveAPI(cb, path);
const byId = (id, cb = null) => { const o = api('live_app', cb); o.id = id; return o; };  // valid path first, then set id
const ids = (l) => l.flatMap((x, i) => (x === 'id' ? [Number(l[i + 1])] : []));
const keep = [];                                  // observers must stay referenced
let slots = [], enc = null, par = null, armedAt = 0;
function bang() {
  const me = api('this_device');
  const n = Number(me.call('get_bank_count'));
  slots = Array.from({ length: n }, (_, i) => [].concat(me.call('get_bank_parameters', i)).map(Number));
  const push = ids(api('live_app').get('control_surfaces')).map((id) => byId(id)).find((c) => c.type === 'Push3');
  if (!push) return;
  for (let k = 0; k < 8; k += 1) {
    const cid = ids([].concat(push.call('get_control_by_name', `Track_Control_${k}`)))[0];
    const o = byId(cid, () => { enc = { k, t: Date.now() }; pair(); });
    o.property = 'value'; keep.push(o);
  }
  ids(me.get('parameters')).forEach((pid, p) => {  // index 0 is Device On
    const o = byId(pid, () => { if (Date.now() - armedAt > 1000) { par = { p, t: Date.now() }; pair(); } });
    o.property = 'value'; keep.push(o);
  });
  armedAt = Date.now();                            // every observer fires once when armed: ignore that
}
function pair() {
  if (!enc || !par || Math.abs(enc.t - par.t) > 300) return;
  const page = slots.findIndex((s) => s[enc.k] === par.p);
  if (page >= 0) outlet(0, 'page', page);
  enc = par = null;
}
```

Own-page swap, condensed from the page-swap probe (v8 outlet 1 feeds `[live.banks]`; same bank name every time; Page in button slot 1):

```javascript
// at load: outlet(1, ['new', 0, 'Pages', ...PAGES[0], '@buttons', '-', 'Page']);
function setPage(p) {
  page = p ? 1 : 0;
  outlet(1, ['edit', 0, 'Pages', ...PAGES[page].flatMap((s, k) => [k, s]), '@buttons', 0, '-', 1, 'Page']);
  draw();
}
```

#### Evidence
- 2026-10-30: 19 observers over 12 page changes never fired; the LOM reference has no bank getter; the encoder inference matched 6 of 6. `store_chosen_bank 6 2` crashed Live 12.4.15 with a SIGSEGV on the main thread.
- 2026-10-31: Page button at slot 0 never showed, at slot 1 showed `< PushPageSwap | Page`; renaming per swap gave "Bank 2 / No parameters mapped"; the first version left the old button on, so every third press did nothing; after the fix 5 of 5. Screen-map test: adding banks makes the Push jump to the newest one; deleting the bank on screen freezes the Push on it.
- 2026-10-31 (Push screen measurement, virtual Push only): Page parameter in slot 1 swapped encoders and picture on each of 5 presses; slot 0 failed; a momentary Bank A / Bank B button flipped the page with 6 of 6 encoder turns on the right page.
- 2026-11-07, Live 12.4.16, virtual Push: a sample-loading device's Find button, turned from a Push 3 encoder, stayed at 1 in button mode (mode 0) with no msg_int action; in toggle mode (mode 1) it delivered 0/1 and was reset by a deferred `set 0` from a Task (Find read back 0).
- 2026-11-07: a device can rewrite its own Push pages at any time and draw its own labels on the Push screen (takeover).
- 2026-11-11: Push kept Live's automatic alphabetical banks until the device was selected again. Live added an empty "Bank 3"; the device then deleted it 1.5 s after load. Pressing the jog wheel, turning it and pressing again, then Page Right, did not change banks.
- 2026-11-12: a modular-synth device without `live.banks` was left without one because adding one would change how the Push pages its 128 knob slots; its Push button is held only while the device is focused or its Patch mode is on, so Live keeps its 8th device button otherwise.
- 2026-11-16: Live's name, value and dial switch to the second parameter ("PW Ofs") because the device rewrites its bank in place; they switch back on the next double tap. A drawing-only swap changes nothing in the device.
- 2026-11-17: Looplet 1.4 beta r62304 (Ableton) on Live 13.0b25 virtual Push: it observes `this_device` `view_device`, then `view_state`, reading `BankIndex`, and shows its picture only for `BankIndex` <= 1. Picking banks with CC 102 then CC 20-23: Main and Mix drew the picture with dials 2-6 hidden, Performance and Global showed Live's dials, back to Main restored the picture.
- 2026-11-17: paging with CC 62/63 changed nothing. Page buttons do not change device banks on Push 3; pressing the upper display button over the device opens the bank list, then a lower display button picks a bank.
- 2026-11-21: a device wired `live.banks` through a route so its replies cannot trigger the logic's own bank function (the file dialog); banks read back correctly afterwards (23 banks, 166 parameters).
- 2026-11-24 and 2026-11-25: `store_chosen_bank(0, 0)` crashed Live 13.0b26 with a null-pointer fault on the main thread on two stock device types (CC Control and Compressor), each right after `save_preset_to_compare_ab_slot` answered.

#### Conflicts
- Slot 0 evidence differs in wording: "never shown" (the display) against "did not reach the device" (the button press). Both point to slot 1; no disagreement in the rule.
- Bank-count claims (jump on add, freeze on delete) come from the virtual Push only; the real Push has not been checked.
- The 2026-10-31 rule above calls the button a momentary `live.text` and it worked from a Push top-row button; on 2026-11-07 a button-mode (`mode 0`) `live.text` turned from an encoder did not act, while toggle mode did. The two inputs differ (button slot vs encoder) and the mode of the 2026-10-31 Bank A / Bank B button was not re-read; toggle mode plus a deferred `set 0` covers both observations.
- Contradiction (2026-11-12, 2026-11-11): deleting the empty Bank 3 about 1.5 s after load, versus the rule never to add or delete banks while shown. The tested paging measurement is stronger, so resolve before adopting deletion.
- Contradiction (2026-11-17): Live 13 exposes the shown bank as `this_device` `view_device` `view_state` `BankIndex`, so read it instead of inferring from encoder turns, versus the rule above that the bank page is unreadable and must be inferred. The Live 13.0b25 Looplet observation is newer and stronger than the Live 12.4.15 finding; the inference stays as the Live 12 fallback.

### Push 3 parameter paging: continuous parameters on encoders, switches on the focused-view upper buttons

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: inferred

#### Rules
- **Count about 17 encoder-only pages for 102 parameters and about 9 once switches move to the focused-view upper buttons, so a large device stays walkable by jog wheel.** [inferred, 2026-11-17]

#### Evidence
- 2026-11-16: everything on encoders: 102 / 8 gives about 17 pages, too many to walk with the jog wheel. Switches on the 8 upper buttons (focused view only) and dials on the encoders give about 9 pages.

### Push 3 quantized parameters need about 16 encoder detents per item

Live: 13.0b25 | Push: virtual | recorded: 2026-11-12 | confidence: observed

#### Rules
- **Send about 16 virtual-Push encoder detents per item when driving a quantized M4L parameter; integer parameters move one value per detent.** [observed, 2026-11-12]
- **Reserve two-value parameters for settings the player rarely changes, since flipping one costs about 16 detents.** [tested, 2026-11-14]
- **Budget about 10 virtual-Push encoder detents per item when stepping a Live list parameter, since two or three detents do not move it.** [observed, 2026-11-17]

#### Evidence
- 2026-11-12, virtual Push, Live 13.0b25: Rate +1 detent every 50 ms read 2,2,2,3(16),3,3,3,4(32); Write -detents 1,1,1,0(16); Rotate 30 detents 0->30, Velocity -30 100->70.
- 2026-11-11: a virtual-Push run measured about 13-16 detents per step on list parameters such as Rate and Write; slow stepping through lists is normal Push behaviour.
- 2026-11-12: a two-choice encoder such as Mode needs about 16 detents to flip.
- 2026-11-16: a wave list did not move on two encoder detents; it stepped fine with enough detents, about 10 per item on the virtual Push, so wave lists feel slow to turn.

### Push 3 screen: keep the bottom 20 pixels clear for Push's bottom row and bank view

Live: 12.4.15 | Push: virtual | recorded: 2026-11-12 | confidence: tested

#### Rules
- **Stop custom Push screen drawings 20 pixels above the bottom edge so Push's bottom row and bank view stay visible.** [tested, 2026-11-12]
- **Lay screen controls on the 960x160 pixel grid with 120 px encoder spacing so each control sits over the encoder that turns it.** [observed, 2026-11-13]

#### Evidence
- 2026-11-11: a panel stopped 20 pixels above the bottom edge, so Push's bottom row stayed visible and bank view showed "EQ | Dynamics".
- 2026-11-12: the picture is drawn at the screen's own 960 x 160 pixels; the encoders sit under the screen every 120 px, so whatever fills that width can also line controls up over their encoders.
- 2026-11-12, virtual Push, Live 12.4.15: Live draws the bottom row under our picture, so a fully opaque frame (alpha 255) covers it. The buttons still work.

#### Conflicts
- Contradiction (2026-11-13, 2026-11-12): a fully opaque alpha-255 frame covers Push's bottom row and bank view while their buttons keep working, versus the rule to stop drawings 20 pixels above the bottom edge, observed on the virtual Push with Live 12.4.15 on 2026-11-12 (newer, but not yet re-checked on hardware).

### Push banks and Push 3 standalone parameter mapping: live.banks needs Live, build banks at load, mod_mapping_device

Live: not stated | Push: standalone, tethered | recorded: 2026-11-04 | confidence: tested

#### Rules
- **Do not configure `live.banks` from a build script in plain Max.** It manages Push encoder banks through Live's parameter hub, which exists only when Live (or Push 3 standalone) hosts the device. In Max on its own, every message (`new`, `getcount`, `getparameters`, `getname`) prints `could not get parameter hub for this device`, so a bank set up while building cannot be applied or read back there. [tested, 2026-10-26, CornerClip and kPlate140, both read back in Live 12 and run on Push 3 standalone]
- **Rebuild the bank every time the device loads.** Wire `live.thisdevice` (bangs once the host has initialised the device) into a `v8` script that sends `getcount` to `live.banks`; on the reply `count <n>`, send `edit 0 ...` when `n > 0` (a saved device keeps its bank) and `new 0 ...` otherwise. The message shape is bank name then 8 encoder slots, `-` leaving a slot empty, with encoder 8 as Dry/Wet by convention (CornerClip: `Clip, Input, Pos Thr, Neg Thr, Voicing, -, -, -, Dry/Wet`). Build the list in JS when parameter names contain spaces: a message box typed through max9cli splits "Pos Thr" into two symbols. [tested, 2026-10-26]
- **Check the bank in Live, not in Max.** Open the device in Live and send `getparameters 0` to `live.banks`, or read the encoder labels on Push. After freezing, unpack the device and inspect `parameterbanks`: CornerClip stored bank 0 "Clip" plus an empty bank 1 that Live added itself; the load-time script still rebuilds bank 0, so the extra bank did no harm. [tested, 2026-10-26]
- **Write test output to a file when the device runs inside Live.** Prints from a Live-hosted device never reached the Max console reader; a temporary script wrote the `live.banks` reply to a file. [observed, 2026-10-26]
- **Replace the desktop Map flow on Push 3 standalone with the `mod_mapping_device` toggle.** There is no Live GUI or mouse, so `live.map` is unusable. Write `set mod_mapping_device id <this_device id>` through a `live.object` bound to `live_set view` (the id from `live.path this_device`) to tell Push to route its next mapping gesture into this device, and `set mod_mapping_device id 0` to release. Read the parameter the user picked on the hardware from the path `live_set view mod_mapping_parameter`. Use two separate `live.path live_set view` instances, one for the writer and one for the observer. [observed, 2026-06-19: parsing of a set of Map abstractions plus a clean load in Max 9.1.3; no Push 3 hardware test]
- **Follow Push's state with `live.observer mod_mapping_device`, and clear the local Map button when it becomes 0.** Push or another device arming can change the value underneath you, and a one-way UI desyncs (the LED stays lit after Push cancels). [observed, 2026-06-19]
- **Filter the captured target before it reaches the engine.** Reject a parameter whose `canonical_parent` is this device (self-target), and hold the id with a `gate 2 2` opened by the `live.thisdevice` init bang so restored ids do not reach the engine before the API is ready. [observed, 2026-06-19]
- **Register the Map/Unmap controls with `live.banks` as the `@buttons` press-action row, never as turn-encoders.** Without bank population the device shows an error screen on Push. The methods are `new`, `edit`, `delete`, `getcount`, `getname`, `getparameters`; `new` assigns the 8 turn-encoders positionally, and `edit ... @buttons <index> <param>` assigns the button row. [observed, 2026-06-19]
- **Drive the captured id into `live.modulate~` or `live.remote~ @normalized 1`.** `live.modulate~` applies offset modulation and keeps the target user-editable and automatable (default for LFO-style sources); `live.remote~` takes the parameter over completely, so the user cannot move it while mapped. [observed, 2026-06-19]
- **Persist the mapped id at runtime, never as a `live.object` argument,** because an argument creates an undo on load; do not emit `id 0` on init, undo or when the parameter disappears (it creates undos, and `id 0` is reserved for the explicit user reset); drive the UI from the `mapped` boolean outlet, not by observing `id 0`. This follows the live.* + dict persistence convention, not `pattr`. [observed, 2026-06-19]
- **Add a focus gate when a set can hold two mapping-capable devices.** The abstractions provide no inter-device arbitration; only the focused instance should arm (the `tk.focus` pattern in the takeover guide). [observed, 2026-06-19]
- **Send live.banks button edits as one symbol through fromsymbol at every load, because an edit sent in standalone Max is not stored in the .amxd's parameterbanks.** [tested, 2026-11-07]
- **Build Push bank buttons from Max objects loaded from `live.thisdevice`, because `live.banks edit` button changes sent in standalone Max do not survive into the saved device.** [tested, 2026-11-08]
- **Keep at least one parameter in the displayed Push bank, because Live writes "No parameters mapped" over a device with none.** [observed, 2026-11-13]
- **Save the device's banks as static parameterbanks inside the .amxd even when it grabs the encoders or rewrites banks at runtime, because saved banks are the only way automation works on Push.** [tested, 2026-11-18]
- **At load, ask live.banks how many banks exist and rewrite the full intended set when they are missing, then save the device from Live's Max editor so the banks reach the file.** [tested, 2026-11-20]
- **Save the device from Live's Max editor after the load-time live.banks write, then delete the trailing empty bank Live adds, since standalone Max cannot store banks.** [tested, 2026-11-22]
- **Load the device in Live with its banks saved before judging or photographing any bank or voice menu, because a bare test patcher draws the menu empty.** [observed, 2026-11-22]
- **Open the device in Live's Max editor to save its Push banks, because Live refuses a plain device write and standalone Max does not update the saved banks.** [tested, 2026-11-23]

#### Evidence
- 2026-10-26: live.banks only works inside Live and reports "could not get parameter hub for this device" elsewhere, so the device builds its bank each time it loads. Prints from a Live-hosted device did not reach the console reader; a temporary script wrote the live.banks reply to a file instead. An earlier max9cli testing campaign had recorded the same: "live.banks: needs Ableton Live (parameter hub)". Banks came from `../devices/standalone-externals/device/cornerclip_banks.js` and `../devices/standalone-externals/device/kplate140_banks.js`.
- 2026-10-26: CornerClip read back through `getparameters 0`: `Input, Pos Thr, Neg Thr, Voicing, -, -, -, Dry/Wet`.
- 2026-06-19: a captured set of Map abstractions for Push 3 mapping; verification was parsing the mapping and remote-or-modulate subpatchers and loading an example host patch; no on-hardware test, hence observed.
- 2026-11-07: a sequencer device's `live.banks edit ... @buttons` sent in standalone Max was not saved into the .amxd's parameterbanks; sent at load (a message box holding one symbol into `fromsymbol` keeps "Random Pattern" as one atom), the top row read `< device name | Random | Clear` in Live. Banks that lost their buttons after saving were fixed by a 10-atom `edit` per bank with the spaced names intact; all six bank names survived the `edit ... -`.
- 2026-11-11: Live sorts device parameters alphabetically, which scrambles Push encoder order unless a live.banks bank is rebuilt at load.
- 2026-11-12: "No parameters mapped": Live writes this over the left of the picture because the test device has no parameters; an empty bank slot draws nothing even over the picture.
- 2026-11-13, Max 9.2.0: live.banks `new 0..14` sent with a device open in the Max editor was not saved (one bank of "-"); `getcount` gave no answer until a count ran from live.thisdevice at load. A saved device kept only Live's empty default bank after live.banks `new` was sent in Max's editor, so banks must be built from live.thisdevice at load inside Live.
- 2026-11-17: Ableton's Looplet loaded its own banks 9 of 9 times, while devices with empty saved banks fall back to Live's defaults about 4 of 9.
- 2026-11-19: writing banks from standalone Max fails with "could not get parameter hub for this device"; written from Live's Max editor the hub found 18 banks, rewrote 17 and deleted the extra one. At load, the device asks live.banks how many banks exist and writes the 17 if they are not there; in Live that works at once, and saving the device from Live's Max editor stores them in the file.
- 2026-11-21: a device first showed 24 banks with the last one empty, then the saved file held exactly 23 banks and all 166 parameters with no empty bank, once its logic wrote the banks through live.banks when Live loads the device and trimmed Live's extra empty bank.
- 2026-11-20: a test patcher with no banks draws the voice menu empty, so a picture of the menu needs the device loaded in Live with banks saved.
- 2026-11-22: Live refuses the write unless the device is open in Max's editor; standalone Max does not write the new banks, so they have to be saved from Live's Max editor.

#### Conflicts
- None. The three records of the "live.banks only works inside Live" rule agree.

### Read library syx banks in place and copy into the device on write

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: tested

#### Rules
- **Read library banks from disk and copy a bank into the device before any save, so sets stay small and the user's original files are never modified.** [tested, 2026-11-15]

#### Evidence
- 2026-11-14: saving into a library bank made a device copy named "brass_09", and the original file (dated 1997) was left unchanged.

### Reading the live.banks reply: name/value pairs, never slot numbers as names

Live: not stated | Push: not stated | recorded: 2026-11-20 | confidence: tested

#### Rules
- **Build the live.banks bank list from explicit parameter name strings, because slot numbers sent as names give "parameter '0' not found" and the alternating parse leaves every other slot empty.** [tested, 2026-11-20]
- **Re-query the bank count after writing and delete the empty bank Live appends, so the saved file holds exactly the intended banks.** [tested, 2026-11-25]

#### Evidence
- 2026-11-19: the bank list was being read as alternating slot numbers and names, which left every other slot empty; the console showed "live.banks: parameter '0' not found", meaning it took the slot numbers as names.
- 2026-11-24: the script asks the count again after writing and deletes the empty bank Live adds after a `new`; parameterbanks then held exactly the two banks.

### Refresh the Push twice after a scripted bank switch, or the old button label stays

Live: not stated | Push: not stated | recorded: 2026-11-27 | confidence: observed

#### Rules
- **Send the Push refresh twice after a script switches banks, because a single refresh leaves the previous button label on screen.** [observed, 2026-11-27]
- **Re-send the button-row changes 400 ms after a bank switch, because the Push ignores them while the switch is in progress.** [tested, 2026-11-27]
- **Refresh only the Push button rows after a bank switch, because a full refresh blanks the knob values.** [observed, 2026-11-27]

#### Evidence
- 2026-11-27: a device's test was updated for a two-step refresh after a listed fault: the button label stayed on screen after a switch.
- 2026-11-27: the Push ignores button-row changes during a bank switch; refreshing 400 ms later applied them.
- 2026-11-27: refreshing only the button rows after a bank switch did not blank the knobs.

### Refuse duplicate control long names so the Push shows the right parameter

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: tested

#### Rules
- **Make the control generator refuse duplicate long names, because two parameters sharing one long name make the Push display the wrong one.** [tested, 2026-11-17]

#### Evidence
- 2026-11-16: a new Env Amt control and a synthesizer's own Env Amount shared one long name, so the Push showed the wrong one. The generator now refuses duplicate names.

### Repeat Push bank-load tests on fresh empty tracks instead of replacing a device already on the track

Live: not stated | Push: not stated | recorded: 2026-11-18 | confidence: observed

#### Rules
- **Repeat bank-load tests on fresh, empty tracks, because replacing a device already loaded on a track is not how the failures were observed and leaves the result open to doubt.** [observed, 2026-11-18]
- **Load a rebuilt device on a fresh track when the existing device holds the user's voice, because reloading it replaces the device and loses that state.** [observed, 2026-11-21]
- **Create and select a fresh empty track yourself before loading a test device, because loading into the current selection can replace a device that is already on that track.** [observed, 2026-11-25]

#### Evidence
- 2026-11-17: each preset load replaced the Looplet already on the track; the test was not repeated on a fresh, empty track, which is how the failures were seen.
- 2026-11-20: a rebuilt device went on a fresh track so the voice held in an existing device stayed safe; reloading replaces the device and loses the voice.
- 2026-11-24: a clip played into the wrong device on a track that already held another test's device; test devices now load only onto a new empty track created and selected for the test.

### Send 1 on press and 0 on release for momentary buttons, holding the press long enough for an edge-triggered engine

Live: not stated | Push: not stated | recorded: 2026-11-30 | confidence: tested

#### Rules
- **Send 1 on press and 0 on release for momentary buttons: hold a mouse click at least 30 ms and a MIDI, Push or automation press 250 ms, because the ported modules fire on the 0-to-1 edge.** [tested, 2026-11-30]

#### Evidence
- 2026-11-30: in a device that hosts ported Rack-style modules, a click is held at least 30 ms so the module never misses it, and a press from MIDI, Push or automation lasts 250 ms, which is still one bang; a click tested in Live returned to 0.

### Send the exact underlying value for a non-linear list parameter, not the dial's quantised value

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: tested

#### Rules
- **Send the exact underlying value (such as the 1/32 T top division) straight to the target parameter instead of routing it through the display dial, whose quantisation shifts it.** [tested, 2026-11-17]

#### Evidence
- 2026-11-16: the top division, 1/32 T, needed a fix: the value is now sent to the synthesizer exactly instead of through the Hz dial.

### Split rates and levels across separate Push encoder banks rather than adding a Shift modifier

Live: not stated | Push: not stated | recorded: 2026-11-16 | confidence: observed

#### Rules
- **Keep rates and levels in separate Push encoder banks even with encoders left empty, so control stays within stock Push behaviour.** [observed, 2026-11-16]

#### Evidence
- 2026-11-15: rates and levels were split into two banks because 8 values do not fit on 6 encoders; RATES leaves one encoder empty, LEVELS two. Merging them would move away from how the stock Push works. A rig test set R1 to 11 and L2 to 75.

#### Conflicts
- Contradiction (2026-11-16, 2026-11-15): put all eight envelope encoders in one bank (R1-R4 on 1-4, L1-L4 on 5-8) versus keeping rates and levels in separate banks. A 2026-11-15 request to have all 8 dials available when the jog wheel is on the envelope, plus the rig test, is newer and tested-confidence rather than observed.

### Stock Push step locks already cover any device parameter; add tooling only for map, stamp, ramp and copy

Live: not stated | Push: not stated | recorded: 2026-11-12 | confidence: inferred

#### Reference claims
- **Rely on Push's stock hold-step-and-turn locks and Delete-to-clear on any device parameter, and build custom tooling only for the lock map, stamp, ramp and copy.** [inferred, 2026-11-12]

#### Evidence
- 2026-11-11: Live's own locks already work on any device parameter. A richer lock tool (map, stamp, ramp) means the device draws its own step grid on the screen and writes the locks itself; which clip-envelope calls can write them was not confirmed.

### Update hard-coded screenshot fingerprints when the bank order changes, and trust the screen over the check

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Update hard-coded screenshot fingerprints when the bank order changes, and read the screenshot itself before trusting a BAD verdict.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: a "BAD" verdict came only from the check: its reference fingerprint was "Volume", which used to be bank 0. On the screen itself, Osc was the first bank.

### Use the bank buttons, not the jog wheel, to reach later Push banks

Live: not stated | Push: not stated | recorded: 2026-11-17 | confidence: observed

#### Rules
- **Reach later banks with the bank buttons, because the Matrix page takes over the jog wheel and stops jog-wheel bank stepping.** [observed, 2026-11-17]

#### Evidence
- 2026-11-16: stepping through banks with the jog wheel stops on the Matrix page, which takes over the jog wheel. The bank buttons reach the Variation and Pan banks instead.
