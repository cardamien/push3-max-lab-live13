# Porting DSP code to a compiled external for Mac, Windows and Push 3

How to take existing DSP code (a synth module's firmware, a plug-in, an open-source effect) and run it inside a Max for Live device as a compiled Max external, built for the Mac (`.mxo`), Windows (`.mxe64`) and Push 3 standalone (`.mxl_x86_64`), and how to prove the port plays exactly what the original plays.

## How it works, in everyday words

There are two ways to bring someone else's sound engine into Max. You can **translate** it into gen~, Max's own DSP language, the way you would rewrite a recipe in your own words. Or you can **compile** the original code into an external, the way you would hand the cook the original recipe card, photocopied three times: once for macOS, once for Windows, once for the small Linux computer inside Push 3. The frozen device carries all three copies, and each machine reads its own.

A copy is only useful if it is faithful, and "it sounds right to me" is not proof. So the original code is also built as a plain command-line program, the **answer key**, and both the key and the port are fed the same **control scripts**: written-out lists of knob turns, notes and triggers, played sample by sample. Then the two outputs are compared number by number. At the original's own sample rate they must be identical, not close. At other rates (Push 3 runs at 44.1 kHz, much firmware at 48 kHz) the port's output is compared with the original's output converted by an ideal converter, and must match to better than 60 dB.

The work is done in one small slice first, proven end to end, and only then spread out. Where the original misbehaves (reads memory it does not own), the port and the answer key are changed in the same way, and every such change is written down.

Versions: the builds and their loading on Push 3 standalone are from 2026-10-26 to 2026-11-15, Max 9.2, Live 12 and Live 13 beta on the Mac, Push 3 standalone (the firmware version was not recorded for the first runs; the repo's standalone work since 2026-11-14 is on firmware 13.0b25). Toolchain: Zig 0.15.2 for Windows and Linux, Xcode command line tools for the Mac. The method results come from ports of open-source Eurorack oscillator firmware (one of them as a synthesizer instrument, others as modules), Airwindows plug-ins and a polyphonic synth. Example code you can build: [`../devices/standalone-externals/`](../devices/standalone-externals/). The Push side (deploying, logs, CPU) is in [`standalone.md`](standalone.md).

## At a glance

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists; **inferred** = concluded from other findings or from reading, not run. Push "standalone" means a real Push 3 running on its own; "not run" means the finding is about the Mac build and test rig only.

| Finding | Live | Push | Recorded | Confidence |
|---|---|---|---|---|
| [Port to a compiled external when the original is C or C++ and may ship as a binary; translate to gen~ when the DSP must stay editable in Max](#port-to-a-compiled-external-when-the-original-is-c-or-c-and-may-ship-as-a-binary-translate-to-gen-when-the-dsp-must-stay-editable-in-max) | 12 (Mac), not stated (Push) | standalone | 2026-10-27 | tested |
| [Build the answer key from the original source and drive it with control scripts](#build-the-answer-key-from-the-original-source-and-drive-it-with-control-scripts) | not run | not run | 2026-10-26 | tested |
| [Prove one slice end to end before starting parallel work](#prove-one-slice-end-to-end-before-starting-parallel-work) | not stated (Mac) | not run | 2026-10-26 | tested |
| [Change the original only where its behaviour is undefined, the same way in key and port, and document each change](#change-the-original-only-where-its-behaviour-is-undefined-the-same-way-in-key-and-port-and-document-each-change) | not run | not run | 2026-10-25 | tested |
| [Verify in two stages: tolerance 0 at the native rate, an ideal resampler at other rates](#verify-in-two-stages-tolerance-0-at-the-native-rate-an-ideal-resampler-at-other-rates) | not run | not run | 2026-10-26 | tested |
| [Make a passing comparison mean something: negative control, real signal, every branch, a transcription check](#make-a-passing-comparison-mean-something-negative-control-real-signal-every-branch-a-transcription-check) | not run | not run | 2026-10-31 | tested |
| [Run a fixed-rate engine at its own rate inside the external and convert to the host rate](#run-a-fixed-rate-engine-at-its-own-rate-inside-the-external-and-convert-to-the-host-rate) | 12 (Mac) | standalone | 2026-10-27 | tested |
| [Copy this source layout: engine wrapper, Max wrapper, one build script, a test folder](#copy-this-source-layout-engine-wrapper-max-wrapper-one-build-script-a-test-folder) | 12 (Mac) | standalone | 2026-10-27 | tested |
| [Build all three platforms from one Mac: universal .mxo, .mxe64 and .mxl_x86_64 at glibc 2.28](#build-all-three-platforms-from-one-mac-universal-mxo-mxe64-and-mxl_x86_64-at-glibc-228) | 13.0b26 | standalone | 2026-11-04 | verified |
| [Freeze all three builds into the device, then send it to the Push](#freeze-all-three-builds-into-the-device-then-send-it-to-the-push) | not stated | standalone | 2026-11-14 | tested |
| [Limits: Windows never run, cross builds never compared on the target, binaries hide the DSP](#limits-windows-never-run-cross-builds-never-compared-on-the-target-binaries-hide-the-dsp) | not stated | not stated | 2026-11-15 | observed |
| [Check the licence before shipping a binary, and ship the notices with it](#check-the-licence-before-shipping-a-binary-and-ship-the-notices-with-it) | not run | not run | 2026-10-26 | inferred |

## Findings

### Port to a compiled external when the original is C or C++ and may ship as a binary; translate to gen~ when the DSP must stay editable in Max

Live: 12 (Mac), not stated (Push) | Push: standalone | recorded: 2026-10-27 | confidence: tested

#### Rules
- **Choose a compiled external when the original exists as C or C++, its licence allows shipping binaries, and load time, sample-rate independence or size matter.** The same oscillator-firmware engine took about two minutes to compile when audio started as a gen~ translation, and loaded at once as an external; the external also plays in tune at any host rate, which the 48 kHz gen~ version does not. Both a Live 12 Mac run and a Push 3 standalone run on 2026-10-27 confirmed that the external version loads very fast and works. [tested, 2026-10-27]
- **Choose gen~ when the DSP must stay readable and editable in Max without a compiler, the code is small, or the licence forbids shipping binaries.** gen~ always computes in 64-bit floats, so a gen~ port of 32-bit firmware can match the original only once the original is rebuilt in 64-bit (see the answer key below); it can never be bit-identical to the 32-bit hardware. [tested, 2026-10-25]
- **Do not put large tables into gen~ code.** A 25,000-value wavetable written into a gen~ codebox kept Max compiling for 20 minutes at 33 GB of memory before it was stopped; in gen~, keep big tables in `buffer~` objects. An external has no such limit: tables are compiled in. [observed, 2026-10-25]
- **gen~ has no resampler object.** Code written for one fixed sample rate either gets redesigned around gen~'s `samplerate` or is wrapped in an oversampling `poly~`, which is weaker; an external can carry a proper converter (see below). [tested, 2026-10-27]
- **Expect these costs with an external:** one binary per platform, rebuilt on every change; a toolchain to keep; a frozen device whose DSP nobody can read in Max; Max (or Live) must be relaunched after a rebuild, because Max keeps an external's class until it quits. [tested, 2026-10-26]

#### Evidence
- 2026-10-26 and 2026-10-27, Mac (Max 9.2, Live 12) and Push 3 standalone: a synthesizer instrument built from an oscillator firmware (version 1.2) compiled as an external, against the gen~ translation of the same 24 engines (about two minutes of gen~ compile at audio start). The instrument was run in Live on the Mac and on Push 3 standalone.
- 2026-10-25: the gen~ port of the firmware matched the 64-bit rebuild of the firmware with zero difference on 212 control scripts; the 20-minute compile with the inline wavetable was stopped by hand.

### Build the answer key from the original source and drive it with control scripts

Live: not run | Push: not run | recorded: 2026-10-26 | confidence: tested

#### Rules
- **Compile the original source, unchanged, into a command-line renderer: that program's output is the answer key.** Pin the source to one commit and make the build refuse any other commit or a checkout with local edits, so the key always means the same thing. [tested, 2026-10-26]
- **Drive key and port with control scripts: plain text, one row per control period, holding every knob, CV, trigger and gate value, with a repeat count.** Read the controls at the same moments the original does (the firmware reads them once per 12-sample block at 48 kHz, so one row is one block). Cover the ranges: static settings across each knob, sweeps, triggered and free-running notes, every input, mode switches and back, extreme values, long randomised performances. That suite had 212 scripts, about 8.8 minutes of audio. [tested, 2026-10-26]
- **For a gen~ port of 32-bit code, keep two keys:** the fidelity key (the original rebuilt with every 32-bit float made 64-bit, same code and order of operations), which the port must match exactly; and the hardware gap (32-bit build against 64-bit build), measured and reported separately so its audibility can be judged. Judge that gap by median spectral difference and segment level, not the worst frame: chaotic patches (strong FM feedback, hard sync) jump by a sample when rounding crosses a threshold. A compiled external keeps the original's own precision, so it needs only the first kind of key, built from the 32-bit source. [tested, 2026-10-26]
- **Replace bit tricks with their exact meaning in the 64-bit key.** Tricks that read a float's bits (a fast inverse square root, a fast power of two) return garbage when widened mechanically; replace them, in key and port alike, with arithmetic that gives the same result, and check that exhaustively (one trick was checked on all 2.1 billion positive 32-bit inputs). [tested, 2026-10-25]

#### Evidence
- 2026-10-26: answer key from the pinned firmware source; 212 control scripts at one row per 12-sample block; zero difference for all 24 engines on both outputs and eight internal signals.

### Prove one slice end to end before starting parallel work

Live: not stated (Mac) | Push: not run | recorded: 2026-10-26 | confidence: tested

#### Rules
- **Port the shared part plus one engine first, make it exact against the key, and run it in Max and in Live as a small device before anything else starts.** In the firmware port the first slice (trigger handling, envelopes, engine selection, the low-pass gate, output conversion, plus the Virtual Analog engine) kept changing the method: the two-key standard, the test rig, a list of gen~ traps. Work started before the method settled would have been redone. [tested, 2026-10-26]
- **Then split the rest into groups by shared code and run the groups in parallel, each through the same steps:** an inventory of every function, state variable and table the code reaches; a written walkthrough citing file and line; independent reviewers whose job is to prove the walkthrough wrong, corrections applied before any code; the port; the comparison until every script passes. The 23 remaining engines went through eight such groups. [tested, 2026-10-26]
- **Give every part the same plug-in shape** (start-up, reset, once-per-block, once-per-sample) so groups can work without touching each other's files, and assemble them with a script that refuses name clashes. [tested, 2026-10-26]

#### Evidence
- 2026-10-26: firmware port, first slice (shared voice plus Virtual Analog) bit-exact and playable in Live on the Mac before the eight groups started; all groups then passed 212 of 212 scripts on the combined build.

### Change the original only where its behaviour is undefined, the same way in key and port, and document each change

Live: not run | Push: not run | recorded: 2026-10-25 | confidence: tested

#### Rules
- **Deviate from the original only where it is undefined, mainly reads outside its own tables.** On the hardware those reads return whatever is in memory; on a computer they crash or return arbitrary values. Clamp or zero the read, and change nothing where the original is defined. [tested, 2026-10-25]
- **Apply every deviation to the answer key and the port alike, from one script.** Keep the deviations as a list of exact text replacements (file, original text, new text, reason), applied by a script to a fresh copy of the pinned source; the build regenerates that copy whenever the pin or the list changes. Never edit the pinned checkout by hand. [tested, 2026-10-26]
- **Write each deviation down with its trigger and its effect.** The firmware needed three: past the end of the wavetable map in one HARMONICS/MORPH corner, past the speech engine's phoneme table after a word is cut short, and outside the sine table when one engine's path overshoots. Each found by a crash or an out-of-bounds probe, each with a comment in the patched code naming why. [tested, 2026-10-25]
- **Copy tables by script, never by hand, including their quirks** (one table is declared with 257 entries and filled with 256; the port keeps the trailing zero). [tested, 2026-10-25]

#### Evidence
- 2026-10-25: three deviations, each first seen as a crash of both keys or a probe reading past a table; with them applied, both keys and the port agree on every script.

### Verify in two stages: tolerance 0 at the native rate, an ideal resampler at other rates

Live: not run | Push: not run | recorded: 2026-10-26 | confidence: tested

#### Rules
- **Stage 1, at the original's native rate, must give identical output: tolerance 0, every sample, every output.** Run it where no rate converter is involved, so any difference is the wrapper's or the compiler's fault. The synthesizer port: 212 of 212 scripts gave 16-bit outputs identical to the original C++ at 48 kHz, every block. [tested, 2026-10-26]
- **Build the key and the port from the same source with the same flags, and turn off fused multiply-add (`-ffp-contract=off`).** Fusing changes float rounding between compilers and targets and breaks a tolerance-0 comparison. If the original's build system adds fast maths (VCV Rack module builds do), add `-fno-unsafe-math-optimizations -ffp-contract=off` to both sides: under fast maths, even adding `-g` changed which operations were fused (a drift of about -140 dB until both sides used strict maths, then 14 of 14 cases identical). [tested, 2026-11-08]
- **Stage 2, at other rates, compares the port's output with the native-rate output converted offline by an ideal resampler.** Method used: convert with `scipy.signal.resample_poly` (Kaiser window, beta 14); look for the integer delay only near the latency the port reports (on periodic sounds the global best match can land a whole period away); fit the fractional delay from the phase slope in the frequency domain; pass when the delay is within one sample of the reported latency and the in-band signal-to-difference ratio is above 60 dB. Judge 20 Hz to 16 kHz only, with sustained sounds rather than single strikes, and report the band above as a separate column. A mistuned port cannot stay 60 dB down over a one-second window, so this also proves pitch. The synthesizer port: 66 to 103 dB at 44.1, 88.2 and 96 kHz, delays 33, 59 and 64 samples, equal to the reported latency. [tested, 2026-10-26]
- **When the engine itself takes the host rate as a parameter, every rate is a stage-1 test.** Only a design that converts rates needs stage 2. A polyphonic synth ported this way recorded 11 of 11 cases identical to its command-line driver at 44.1, 48 and 96 kHz (buffers 64, 256 and 32). [tested, 2026-11-13]
- **Keep the stages apart.** Mixing them in one test hides which one failed. [tested, 2026-10-26]
- **Neither stage needs Max:** a command-line driver that links the same engine objects as the externals plays the scripts in about a second each. Then prove the native rate in Max itself once: load the external in a small check patch, record a note, and require it to equal the driver's output bit for bit (done for a polyphonic synth: 132,300 frames identical in Max 9.2.0). Then the device in Live. [tested, 2026-11-13]

#### Evidence
- 2026-10-26: the synthesizer port, stage 1 (212/212 at 48 kHz, tolerance 0) and stage 2 (five sustained sounds at 44.1, 88.2 and 96 kHz, 66 to 103 dB, delays 33, 59, 64).
- 2026-11-08: a VCV Rack module and its external drifted at -140 dB under fast maths, then matched 14 of 14 cases with strict maths on both sides.
- 2026-11-13: a polyphonic synth external, 11/11 recordings identical to its driver at three rates; a recorded note in Max 9.2.0 identical to the driver over 132,300 frames.

### Make a passing comparison mean something: negative control, real signal, every branch, a transcription check

Live: not run | Push: not run | recorded: 2026-10-31 | confidence: tested

#### Rules
- **Run a negative control.** Shift a script by one sample: the comparison must fail clearly (-19.4 dB in one rig) while the real case reaches zero. Also vary the host buffer size (1 to 4096 stayed identical in that rig). [tested, 2026-10-27]
- **Check the compared outputs carry real signal.** Nearly silent scripts match trivially: some scripts had a level input at 0 V that closed the output, and one suite "ran suspiciously fast". Check level and spectrum before counting a pass. [tested, 2026-10-31]
- **Probe that the scripts reach every branch of the original.** A limiter that never engages passes untested; a probe showed the firmware's limiter was active on 60 to 100 % of output samples in most of its scripts before its match was counted. [tested, 2026-10-26]
- **When the key shares code with the port, add a transcription check: compile the original's own source file against the same test drivers.** A key that reuses the port's transcription cannot catch a copying error. With the check, one oscillator-firmware module reached 117 of 117 scripts identical. If a check disagrees, first confirm both sides feed inputs at the same precision (28 of 125 scripts differed only because one side fed doubles where the other rounded to float). [tested, 2026-10-31]
- **Review the code that the key and every check share, and read the cleanup commits of the pinned source.** One module lost a line in a static-analysis cleanup of the pinned upstream source, so a whole mode went silent and every test still passed, because the bug sat in shared code; an adversarial review found it. [tested, 2026-10-31]
- **After the comparison passes, run the core under AddressSanitizer with every parameter at its minimum and maximum.** A reverb port bit-identical to the original in 67 of 68 cases still read past the end of a buffer at two parameter extremes; only the memory checker found it. [tested, 2026-11-09]

#### Evidence
- 2026-10-27: VCV Rack A/B rig, 14 of 14 cases identical, one-sample shift at -19.4 dB.
- 2026-10-31: a campaign on oscillator-firmware modules: silent scripts, transcription check (117/117), input precision (28 of 125), the shared-code bug found by review.
- 2026-11-08 to 2026-11-09: out-of-bounds read found under AddressSanitizer after a bit-exact pass.

### Run a fixed-rate engine at its own rate inside the external and convert to the host rate

Live: 12 (Mac) | Push: standalone | recorded: 2026-10-27 | confidence: tested

#### Rules
- **When the original assumes one sample rate, run it at that rate inside the external and convert to the host's rate.** Push 3 runs at 44.1 kHz; the oscillator firmware assumes 48 kHz. Not needed when the code already takes the rate as a parameter (most Airwindows plug-ins do). [tested, 2026-10-27]
- **Let the engine set the pace and the host pull:** render one native block whenever a small buffer (a FIFO) runs dry, convert it, and hand out one frame per host sample. Refill with a `while`, not an `if`: a block converted down can give zero frames while the converter fills its filter. [tested, 2026-10-26]
- **Convert with speexdsp (BSD) at quality 4, compiled as one C file with a symbol prefix** (`-DOUTSIDE_SPEEX -DFLOATING_POINT -DRANDOM_PREFIX=<name>`) so it cannot clash with another copy in the host. Do not create the converter at the native rate: there the output is the original's own, which keeps stage 1 possible inside Max. Qualities 6 to 10 measured no better than 4 between 20 Hz and 16 kHz. [tested, 2026-10-26]
- **Report the converter's delay to the patch** (33 host samples at 44.1 kHz, 59 at 88.2, 64 at 96 for quality 4), so fades and switches cover the whole path. [tested, 2026-10-26]

#### Evidence
- 2026-10-26 to 2026-10-27: the synthesizer port, 48 kHz engine with speexdsp quality 4 to the host rate; latency values read from `speex_resampler_get_output_latency`; device run in Live 12 on the Mac and on Push 3 standalone.

### Copy this source layout: engine wrapper, Max wrapper, one build script, a test folder

Live: 12 (Mac) | Push: standalone | recorded: 2026-10-27 | confidence: tested

#### Rules
- **Keep the original's code, the engine wrapper and the Max wrapper apart.** The engine wrapper holds no Max code, so the test driver and all three externals link the very same objects: what passes the comparison is what Max loads. [tested, 2026-10-26]
- **Use one build script with one target per platform plus the test driver,** which copies the three externals next to the device so a freeze picks them all up. This layout, from a synthesizer port, ran in Live on the Mac and on Push 3 standalone: [tested, 2026-10-27]

```text
<Device>/
  <Device>.amxd                 the device; the three builds sit next to it before freezing
  LICENSE.md                    the original's licence and every third-party notice
  external/
    build.sh                    ./build.sh [mac|win|linux|test|all]; refuses an unpinned or edited source
    source/<name>~.cpp          the Max external: inlets, outlets, messages, perform routine
    source/<name>_engine.h/.cpp the engine wrapper: drives the original code, no Max code
    third_party/<lib>/          vendored libraries, unmodified, with a SOURCE file naming the commit
    test/engine_test.cc         command-line driver: plays a control script through the engine
    test/ab.sh                  stage 1: every script through key and engine, first differing block
    test/resample_check.py      stage 2: other rates against an ideal resampler
    test/<name>_check.maxpat    Max smoke test: load, strike, record, check pitch and level
  reference/
    build.sh                    builds the answer-key renderer from the pinned source
    patches.py                  the documented deviations, applied to key and port alike
    scripts/                    the control scripts
```

- **Compile the original with the same flags in every build of it** (key, driver, three externals), for example `-O2 -ffp-contract=off`, and keep the wrappers' own flags separate. [tested, 2026-10-26]
- **Keep the build machine's folder names out of published binaries:** `-g0`, `-ffile-prefix-map=<source dir>=.` and strip the Linux build (`-s`), as the example's `build.sh` does. [observed, 2026-11-09]
- **Treat the `reference/` folder as a convention of this guide, not part of the original port.** The `external/` layout comes from the synthesizer port; the `reference/` folder (answer-key build, deviations script, control scripts) was added afterwards by generalising from the firmware port, and the synthesizer's own tree has no such folder. [observed, 2026-11-28]

#### Evidence
- 2026-10-26 to 2026-10-27: the synthesizer port (about 40 translation units of the original plus speexdsp) built from this layout for all three platforms; stage 1 and 2 passed; it ran in Live 12 on the Mac and on Push 3 standalone. The example in [`../devices/standalone-externals/`](../devices/standalone-externals/) uses a smaller version of the same layout (its `build.sh` and `source/`).

### Build all three platforms from one Mac: universal .mxo, .mxe64 and .mxl_x86_64 at glibc 2.28

Live: 13.0b26 | Push: standalone | recorded: 2026-11-04 | confidence: verified

#### Rules
- **Treat Push 3 standalone as x86-64 Linux, not ARM,** and name its build `<name>.mxl_x86_64`; Max picks the file for its platform. SIMD advice for Apple silicon (NEON) applies to the Mac build only; on the Push, SSE and AVX apply. [verified, 2026-11-04]
- **Mac `.mxo`: a universal bundle** (`-arch arm64 -arch x86_64 -mmacosx-version-min=11.0 -bundle`, the Max SDK's linker flags, `-framework MaxAudioAPI`), with an `Info.plist` and a `PkgInfo` holding `iLaX????`, ad-hoc signed (`codesign --force --sign -`) so Max on Apple silicon loads it. [tested, 2026-10-26]
- **Windows `.mxe64`: Zig with the `x86_64-windows-gnu` target,** linked against the Max SDK's x64 import libraries (`MaxAPI.lib`, `MaxAudio.lib`); define `_USE_MATH_DEFINES` or `M_PI` is missing. [tested, 2026-10-26]
- **Push 3 `.mxl_x86_64`: Zig with `x86_64-linux-gnu.2.28`,** `-fPIC -fvisibility=hidden`, C++ runtime linked statically (no libstdc++ dependency), Max's own functions left undefined to resolve from Max at load (`-Wl,--allow-shlib-undefined -Wl,-z,undefs`), linked against a stub `MaxAudioAPI.so` that only satisfies the linker, and only `ext_main` exported through a version script `{ global: ext_main; local: *; };`. Push 3 runs glibc 2.35; 2.28 leaves headroom. Check with `file` (x86-64 ELF) and `objdump -T` (no symbol newer than the Push's glibc). The full commands are in [`standalone.md`](standalone.md#reference-build-commands) and the example's `build.sh`. [verified, 2026-11-04]
- **When Zig cannot be used** (a large project whose own build system must build key and external with one compiler), build natively inside a Linux with glibc 2.35 or older (an Ubuntu 22.04 root), never a newer distribution: a build on Ubuntu 24.04 needed glibc 2.36 and 2.38 symbols the Push cannot resolve. [tested, 2026-11-15]
- **Keep exceptions on when the original uses `throw;`** (Airwindows plug-ins do); `-fno-exceptions` is for hand-written externals only. [tested, 2026-10-26]
- **Slim large dependencies for the Push build:** a synth's core library pulled in 9.7 MB of window and graphics code it never used on the Push. [observed, 2026-11-14]

#### Evidence
- 2026-10-26: CornerClip and kPlate140 (Airwindows) built this way ran on Push 3 standalone; 2026-11-04 re-run of `file` on both Linux builds: `ELF 64-bit LSB shared object, x86-64`. See [`standalone.md`](standalone.md) and [`../devices/standalone-externals/`](../devices/standalone-externals/).
- 2026-11-14 to 2026-11-15: a polyphonic synth built natively on Ubuntu 24.04 needed GLIBC_2.36 and GLIBC_2.38; rebuilt on Ubuntu 22.04 its newest symbol was GLIBC_2.35 (not yet loaded on a Push).

### Freeze all three builds into the device, then send it to the Push

Live: not stated | Push: standalone | recorded: 2026-11-14 | confidence: tested

#### Rules
- **Freeze from the Max for Live editor opened in Live, by hand, as the last step** (right-click the device title, Edit, the snowflake button, save); Max alone shows no freeze button. Then check the frozen file holds `<name>.mxo`, `<name>.mxe64` and `<name>.mxl_x86_64`, byte-identical to the builds. [tested, 2026-10-26]
- **Send the frozen device to the Push from Live's browser (Places, Push, Connect).** [inferred, 2026-11-15; see [`standalone.md`](standalone.md)]
- **To iterate without freezing, upload the unfrozen device, its scripts and the `.mxl_x86_64` into one User Library folder on the Push, and give a changed external a new name:** the Push keeps the first copy of an external it loaded until it restarts (a fresh frozen device ran with the old external's code). [observed, 2026-11-14]
- **When a device fails to load on the Push, read Live's log from the Push** (its web service's log bundle) for `Message from Max: mfl_device <name>:` lines; they name the missing object or file. [observed, 2026-11-23; see [`standalone.md`](standalone.md)]

#### Evidence
- 2026-10-26 and 2026-10-27: CornerClip, kPlate140 and a synthesizer port frozen with three builds each and run on Push 3 standalone.
- 2026-11-14: an unfrozen test device and its renamed external uploaded to one User Library folder answered on the Push; before the rename, the Push ran the old external until restarted.

### Limits: Windows never run, cross builds never compared on the target, binaries hide the DSP

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed

#### Rules
- **No `.mxe64` from this method has been run on Windows.** Their imports match a shipping third-party Windows external; that is the only evidence they load. [observed, 2026-10-26]
- **A cross-compiled build proves only that it links.** The comparisons above ran on the Mac; nothing here re-ran the answer key on Windows or on the Push's Linux. Before calling a Linux or Windows build proven, run the driver and the scripts on that platform (or a matching Intel Linux, not under emulation). [inferred, 2026-11-14]
- **The method covers the DSP, not the device:** the Max-side wiring, the Push banks and the Push screen need their own checks ([`testing.md`](testing.md), [`banks-and-parameters.md`](banks-and-parameters.md)). [tested, 2026-10-26]
- **Budget CPU on the Push from measurement, not from the Mac.** One kPlate140 instance cost about 2 % of one Push core, half the estimate derived from the Mac; figures are in [`standalone.md`](standalone.md). [tested, 2026-11-15]
- **The frozen binary hides the DSP from users and from Max:** nobody can patch it, and every change needs the toolchain and a rebuild for three platforms. [tested, 2026-10-26]

#### Evidence
- 2026-10-26: Windows builds of CornerClip, kPlate140 and the synthesizer port made, never run on Windows.
- 2026-11-14 to 2026-11-15: kPlate140 measured on Push 3 standalone at about 2 % of one core, against a Mac-derived estimate of about 4.3 %.

### Check the licence before shipping a binary, and ship the notices with it

Live: not run | Push: not run | recorded: 2026-10-26 | confidence: inferred

#### Rules
- **Read the original's licence before you start.** Permissive licences (MIT for Airwindows and for open-source oscillator firmware, BSD for speexdsp) allow shipping a binary in a device if the copyright notice travels with it. Copyleft licences (GPL) also cover the binary you freeze into a device: the device's distribution must then follow that licence, including offering the source. This is a reading of the licences, not legal advice. [inferred, 2026-10-26]
- **Keep each third-party notice next to its source and in the device's distribution,** and record the exact upstream commit of every vendored library. The example devices in this repo did not include the Airwindows notice inside their frozen files; add it to anything you distribute. [observed, 2026-10-26]
- **Do not commit the Max SDK unless its licence allows it;** the example's build script expects it in `vendor/`, cloned from Cycling '74's public repository. [observed, 2026-10-26]
- **Name the original honestly:** say the port is a port, credit the original authors, and do not present it as the original maker's product. [inferred, 2026-10-26]

#### Evidence
- 2026-10-26: licences of the ported code (Airwindows MIT, oscillator firmware MIT, speexdsp BSD), as listed in [`../devices/standalone-externals/README.md`](../devices/standalone-externals/README.md).
