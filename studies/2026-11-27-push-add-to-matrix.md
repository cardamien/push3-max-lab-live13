# Push "Add to Matrix" from a Max for Live device: stock Wavetable, what a device can do, and the choice made

live_build: 13.0b28 | push_fw: virtual Push (helper from 13.0b28) | date: 2026-11-27 | status: new (confirmed by run) | method: stock Wavetable captured on the virtual Push, two probe devices (not kept in this repository)

Requirement: **Live 13 public beta, Max 9.2.x and the Push 3 beta firmware**. Captures are not kept in this repository.

Short answer: a device can show its own Matrix page and make the Push jump to it (remove and re-add the last bank 300 ms apart), but it cannot bring the Push back to the bank it came from. The only bank-selection call, `Device.store_chosen_bank`, crashes Live (12.4.15, 13.0b26 and 13.0b28). Stock Wavetable and Meld jump to their Matrix bank themselves; no call a device can make does that.


Status: design decided 2026-11-27: B, jump to the Matrix tab, no Back (after the virtual-Push comparison with stock Wavetable).
Date: 2026-11-27. Device: a wavetable-style synthesizer device (not in this repo).

## What stock Wavetable does (virtual Push, Live 13.0b28, 2026-11-27)

| Step | What the Push shows |
|---|---|
| Focused, nothing touched | upper display button 8 reads "Add to Matrix" in grey, its LED dim |
| Touch Table (not modulatable) | the name turns white; "Add to Matrix" stays grey |
| Touch Position (modulatable) | "Add to Matrix" turns the accent colour, LED lit |
| Press button 8 while touching | the Push jumps to the Matrix bank (tab highlighted): encoder 1 "Mod Target" = Osc 1 Pos (a list), encoder 2 = that parameter's own value, encoder 3 empty, encoders 4-8 = the amounts from Amp Env, Env 2, Env 3, LFO 1, LFO 2. Upper buttons: 2 "Back", 4-8 "Go to <source>" |
| Release | unchanged: the page stays until Back or another bank |
| MIDI & MPE bank | the same Mod Target on 1 and its value on 2, then Velocity, Key, Note PB, Pressure, Slide, Random |

All of it is native Push drawing: banks, a list parameter for the target, dials for the amounts, button labels. No
custom picture.

## The device's own pages (same layout)

Matrix bank (8 encoders): Mod Target (list of Tune, Struct, Bright, Damp, Pos, Volume) | the target's own value |
(empty) | Env 1 | Env 2 | LFO 1 | LFO 2 | (empty).
MIDI bank: Mod Target | value | Vel | Key | PB | Press | Mod | Slide.

When Mod Target changes, the device rewrites slots 2-8 of that bank (`live.banks edit`) with the chosen target's own
parameter and its amount parameters (one amount parameter per page, column and target), so Live draws the names, values and dials,
Delete + touch resets an amount, and automation works (the slot-swap method).

"Add to Matrix" on upper button 8 (focused only): lit while one encoder is touched and its parameter is a target,
grey otherwise. Pressing it sets Mod Target to that target, shows the matrix page, and touches the target in the Live
panel's matrix (`touch <target>`, so its row shows there too). "Back" on upper button 2 returns.

Touch: `Track_Control_Touch_N` observers (nothing grabbed) plus the shown bank (`view_state` `BankIndex`) give the
touched parameter.

## What must change in the device

- The 60 amounts are `parameter_invisible 1` (stored, not automated). Push banks probably list only visible
  parameters, so they likely become automatable, as Wavetable's amounts are. Probe first.
- A new hidden-from-the-face list parameter "Mod Target" (6 entries), saved, automatable or not (to decide in the probe).
- Saved banks gain Matrix and MIDI; the Push still needs its banks saved from Live's Max editor (open item
  in the device README).

## Decision: where the Matrix page appears

Stock jumps to a bank called Matrix and Back returns to the bank you came from. A Max for Live device cannot select
a Push bank: the only call (`store_chosen_bank`) crashed Live twice and is banned. Two ways remain:

- A. In place: the bank you are on turns into the Matrix page (same tab, its content rewritten), Back restores it.
  Reliable (the slot-swap method already in use); differs from stock in one way: the bank tab keeps its own name
  instead of highlighting "Matrix". The Matrix and MIDI banks also exist as normal tabs for browsing.
- B. Jump: add a bank to make the Push jump to it (observed: the Push jumps to a newly added bank). Closer to stock
  on screen, but Back cannot return (deleting the shown bank freezes the Push), and the bank count would change while
  shown, which the rules forbid.

### Can a device bring the Push back to an earlier bank? (checked 2026-11-27)

- A call to `request_view_state_change` with `{"BankIndex": 0}` changed nothing on Live 13.0b28: a device can send label and dial styles, not a bank.
- Bank probe on the virtual Push: adding a bank made the Push jump to the newest one (Live's automatic empty
  "Bank 5", not ours); deleting the added bank left the Push's tab list unchanged and did not return to Extra 1.
- The only bank writer, `Device.store_chosen_bank`, crashed Live again on 13.0b28 when given the Push's own slot
  (`store_chosen_bank(6, 1)` on a Max device, test on a scratch set; SIGSEGV at null + 0x38), as it did with slot 0 on 13.0b26 and from a device on 12.4.15.
- So with B, Back has no way to return; with A, Back returns to exactly what was showing because the Push never left
  that bank.

### Both options on the virtual Push (2026-11-27)

A works with Back. B switches to the real Matrix tab (remove and re-add the last bank 300 ms apart) but cannot come back.

## Decision (2026-11-27): B, jump, no Back

"Add to Matrix" removes the Matrix bank (kept last, not on screen at that moment) and adds it again 300 ms later, so
the Push switches to the real Matrix tab. There is no Back button: the player leaves with the jog wheel or a bank button,
as on any tab. The Matrix bank's upper buttons stay free for later (stock's "Go to <source>" cannot work either, for the
same reason).

## Build order

1. Probe on the virtual Push: can an invisible (`parameter_invisible 1`) parameter sit in a Push bank; does a button
   slot accept a label without the toggle square; grey versus lit label for a button.
2. Build the Mod Target parameter, amounts visibility, banks and wiring in the device; add a patch gate and check the virtual Push faces against the stock captures.
3. Release checks: Live log clean in every state, both Push views.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
