# Push 3 standalone from Max for Live

Push 3 standalone is an x86-64 Linux computer running its own Live and Max. This guide covers the machine, getting a device onto it (freeze in Live, then Places > Push), compiled externals built for it, reading its logs and CPU, the local web service, and what does not work there.

Versions: deployment, externals and logs were tested on Push firmware 13.0b25 (beta) from 2026-11-14; the machine and web service measurements are from firmware package 1.5.4 with Live 12.4.15. Remote testing (a device loaded and read from a computer, the real screen, the battery) was run on Push software 13.0b26 on 2026-12-01: `../studies/2026-12-01-push-bridge-and-remote-testing.md`. **A device that draws on the screen needs Live 13 public beta, Max 9.2.x and the Push 3 beta firmware.** Example externals: `../devices/standalone-externals/`.

## At a glance

Confidence: **observed** = seen at least once; **tested** = re-run and checked; **verified** = a runnable check exists; **inferred** = concluded from other findings or from reading, not run. "not stated" means the evidence does not name a version; the work was done from 2026-10-23 to 2026-12-04, mostly on Live 13 beta. Push "virtual" means Live's own Push software driving the [virtual Push](https://github.com/cardamien/virtual-push), not the hardware.

| Finding | Live | Push | Recorded | Confidence |
|---|---|---|---|---|
| [A Max for Live device on Push 3 standalone can use Wi-Fi over UDP, and the Push announces itself on UDP 20909](#a-max-for-live-device-on-push-3-standalone-can-use-wi-fi-over-udp-and-the-push-announces-itself-on-udp-20909) | not stated | standalone | 2026-11-30 | observed |
| [Compiled externals on Push 3 standalone: x86-64 Linux, a .mxl_x86_64 build, made with Zig at glibc 2.28](#compiled-externals-on-push-3-standalone-x86-64-linux-a-mxl_x86_64-build-made-with-zig-at-glibc-228) | 13.0b26 | standalone | 2026-11-04 | verified |
| [CPU and load budgets measured for M4L devices, painted dials, Max externals and Push screen feeds](#cpu-and-load-budgets-measured-for-m4l-devices-painted-dials-max-externals-and-push-screen-feeds) | 12.4.15 | not stated | 2026-11-04 | tested |
| [CPU budget per instance for Airwindows cornerclip~ and kplate140~ (cost bench, M1 Pro)](#cpu-budget-per-instance-for-airwindows-cornerclip-and-kplate140-cost-bench-m1-pro) | not stated | not stated | 2026-11-04 | tested |
| [Deploy a device to Push 3 standalone by freezing it in Live and using Places > Push > Connect](#deploy-a-device-to-push-3-standalone-by-freezing-it-in-live-and-using-places--push--connect) | not stated | not stated | 2026-11-15 | inferred |
| [Load any device on Push 3 standalone from a computer with your own Remote Script](#load-any-device-on-push-3-standalone-from-a-computer-with-your-own-remote-script) | 13.0.0 (Push software 13.0b26) | standalone | 2026-12-01 | tested |
| [Measuring cost and latency in Max rigs: alternating runs, p99 gating, audio-thread CPU, in-Max versus offline, compile-check warnings](#measuring-cost-and-latency-in-max-rigs-alternating-runs-p99-gating-audio-thread-cpu-in-max-versus-offline-compile-check-warnings) | not stated | not stated | 2026-11-04 | tested |
| [On the Push there is no Max search path: resolve data folders beside the top patcher, and read its filepath in loadbang](#on-the-push-there-is-no-max-search-path-resolve-data-folders-beside-the-top-patcher-and-read-its-filepath-in-loadbang) | not stated | standalone | 2026-12-02 | observed |
| [Page UDP parameter replies because a long reply never leaves the Push](#page-udp-parameter-replies-because-a-long-reply-never-leaves-the-push) | not stated | not stated | 2026-11-15 | observed |
| [Push 3 battery and charging are readable from a device with send_receive_sysex 0x3A](#push-3-battery-and-charging-are-readable-from-a-device-with-send_receive_sysex-0x3a) | 13.0b28 (virtual Push), 13.0.0 on Push software 13.0b26 | virtual, standalone | 2026-12-01 | tested |
| [Push 3 helper process: three nanomsg sockets, its log, and what a virtual Push rig must respect](#push-3-helper-process-three-nanomsg-sockets-its-log-and-what-a-virtual-push-rig-must-respect) | 12.4.15, 12.4.16, 13.0b25, 13.0b26 | virtual, tethered | 2026-11-04 | tested |
| [Push 3 idle CPU baseline: 6.6 % of system, 13.6 % of one core on release 2.4.15](#push-3-idle-cpu-baseline-66--of-system-136--of-one-core-on-release-2415) | not stated | not stated | 2026-11-15 | tested |
| [Push 3 LAN web service (/api/v1): Standalone Mode only, D-Bus pairing, file routes, upload speed](#push-3-lan-web-service-apiv1-standalone-mode-only-d-bus-pairing-file-routes-upload-speed) | 12.4.15, 13.0b25 | standalone, tethered | 2026-11-04 | tested |
| [Push 3 network firmware installs do not restart Live; power-cycle the unit by hand](#push-3-network-firmware-installs-do-not-restart-live-power-cycle-the-unit-by-hand) | not stated | not stated | 2026-11-15 | observed |
| [Push 3 standalone Linux facts a v8 device can read](#push-3-standalone-linux-facts-a-v8-device-can-read) | 13.0.0 (Push software 13.0b26) | standalone | 2026-12-01 | observed |
| [Push 3 Standalone target: x86-64 Linux, how to build externals for it, and how to read its CPU](#push-3-standalone-target-x86-64-linux-how-to-build-externals-for-it-and-how-to-read-its-cpu) | not stated | standalone | 2026-11-04 | tested |
| [Read the Push 3 screen from a computer with GET /api/v1/screenshot (Push software 13.0b26)](#read-the-push-3-screen-from-a-computer-with-get-apiv1screenshot-push-software-130b26) | 13.0.0 (Push software 13.0b26) | standalone | 2026-12-01 | tested |
| [Read the Push's Live log for Message from Max mfl_device errors when a device fails to load](#read-the-pushs-live-log-for-message-from-max-mfl_device-errors-when-a-device-fails-to-load) | not stated | not stated | 2026-11-23 | observed |
| [Run a hands-off test pass on Push 3 standalone: about 6 s from upload to screenshot](#run-a-hands-off-test-pass-on-push-3-standalone-about-6-s-from-upload-to-screenshot) | 13.0.0 (Push software 13.0b26) | standalone | 2026-12-01 | tested |
| [Subtract the test rig's own cost before reporting device CPU on Push](#subtract-the-test-rigs-own-cost-before-reporting-device-cpu-on-push) | not stated | standalone | 2026-12-02 | tested |
| [Upload an unfrozen device as one self-contained folder, with every file it opens and no stale build elsewhere](#upload-an-unfrozen-device-as-one-self-contained-folder-with-every-file-it-opens-and-no-stale-build-elsewhere) | not stated | standalone | 2026-12-01 | observed |
| [Verify which Max app Live loads before comparing bundled object versions](#verify-which-max-app-live-loads-before-comparing-bundled-object-versions) | not stated | not stated | 2026-11-11 | inferred |

## The machine and planning a device (Live 12.4.15, firmware 1.5.4)

What runs on Push 3 standalone, without SSH and without installing anything on the Push beyond normal Max for Live devices.

| Topic | Where |
|---|---|
| Compiled Max externals (C, C++) on the Push | `../devices/standalone-externals/` |
| Custom pictures on the Push screen with `live.push` | `screen-drawing.md/` |
| The Push's local web service: pairing, logs, CPU readout, transfer speed | `standalone.md` |

### The machine

Push 3 standalone is an x86-64 Linux computer, not ARM: an Intel Core i3-1115G4 (4 threads, 3.0 GHz) with about 7.7 GB of usable memory, running Live and Max. Live's audio runs at 44.1 kHz with 128-sample buffers. Read advice written for Apple silicon (NEON) as applying to Mac builds only; on the Push, x86 instructions (SSE, AVX) apply.

### Planning a device for standalone

- **Parameters on `standalone.md/live.*` controls.** On the Push, encoders and banks are the user's surface. Put every parameter on a `standalone.md/live.*` control and arrange the Push banks with `live.banks`; build the banks at load (`live.thisdevice`), because `live.banks` only works inside Live.
- **Don't rely on `v8ui` for the Push.** A `v8ui` did not render on Push 3 standalone in our tests. The device's face in Live is for the laptop; on the Push, use banks and a `live.push` picture.
- **Freeze before sending.** Scripts, gen~ files and compiled externals then travel inside the `.amxd`.
- **CPU budget.** The Push is slower than a recent laptop. Read real load from the web service's `launcher.log` (`standalone.md`).
- **Audio outputs.** Check the Push's own output routing before sending signal anywhere but the main outputs.
- **No MIDI ports by name.** There is no macOS-style MIDI port list on the Push; devices get MIDI through Live's tracks.

## Findings

### A Max for Live device on Push 3 standalone can use Wi-Fi over UDP, and the Push announces itself on UDP 20909

Live: not stated | Push: standalone | recorded: 2026-11-30 | confidence: observed

A device that runs on the Push can talk to a computer on the same Wi-Fi with plain UDP messages, with no help from the Push's web service.

#### Rules
- **Rely on Wi-Fi over UDP from a Max for Live device on Push 3 standalone.** A monitoring device running on the Push already sent readings and received commands this way. [observed, 2026-11-30]
- **Discover the Push by its UDP announcement on port 20909.** [observed, 2026-12-01]

#### Evidence
- 2026-11-30, Push 3 standalone: a monitoring device on the Push sent readings and received commands over UDP.
- 2026-12-01: the Push announced itself on the network on UDP port 20909.

### Compiled externals on Push 3 standalone: x86-64 Linux, a .mxl_x86_64 build, made with Zig at glibc 2.28

Live: 13.0b26 | Push: standalone | recorded: 2026-11-04 | confidence: verified
#### Rules

Platform
- **Treat Push 3 standalone as an x86-64 Linux target.** Two x86-64 ELF externals (`cornerclip~`, `../devices/standalone-externals/source/kplate140~`, built with `zig -target x86_64-linux-gnu.2.28`) were loaded on Push 3 hardware on 2026-10-26 and both ran; an ARM CPU cannot load an x86-64 binary. Its CPU budget is still tighter than a laptop's. `file <name>.mxl_x86_64` reports `ELF 64-bit LSB shared object, x86-64`; re-run 2026-11-04 on both built files it printed exactly that. Ableton's Granulator III ships `g3_mono_24~.mxl_x86_64` and `g3_poly_24~.mxl_x86_64` the same way (x86-64 ELF, GCC 9.4). [verified, 2026-11-04, check re-run; hardware run 2026-10-26]
- **Ship a Linux build named `<name>.mxl_x86_64` beside the Mac `.mxo` and Windows `.mxe64`, and freeze all three into the `.amxd`.** Max picks the file for its platform; the frozen entry for the Linux file has type tag `ELFX`. Ableton's guidelines say non-standard externals "need to be compiled separately for Mac, PC and Push 3 Linux platforms". Three independent devices have run this way (CornerClip, kPlate140, and on 2026-10-27 a synthesizer built from open-source oscillator firmware). [tested, 2026-10-26 and 2026-10-27]
- **Freeze only from the M4L editor opened in Live, by hand, as the last step.** After freezing, unpack the file: it must hold `<name>.mxo`, `<name>.mxe64` and `<name>.mxl_x86_64`, byte-identical to `build/`. [tested, 2026-10-26]

Build recipe (all three platforms from one Mac)
- **Build the Linux external with Zig 0.15.2 targeting glibc 2.28 and export only `ext_main`.** Push 3 runs glibc 2.35 (AbletonOS 2025, measured by the third-party BRKNAM project) and Granulator III has a 2.29 floor, so 2.28 keeps every versioned symbol older than both: `cornerclip~` needs only `GLIBC_2.2.5`, `../devices/standalone-externals/source/kplate140~` at most `GLIBC_2.16`. A version script `{ global: ext_main; local: *; };` stops the static C++ runtime exporting `operator new/delete`; Zig links libc++ statically, so there is no libstdc++ dependency. Max core symbols stay undefined and resolve from the host at load; link against a stub `MaxAudioAPI.so` that only satisfies the linker (Push loads the real one). [tested, 2026-10-26]
- **Define `_USE_MATH_DEFINES` before the math headers in Windows builds,** because the Windows math header hides `M_PI` otherwise (found on the kPlate140 Windows build). [tested, 2026-10-26]
- **Keep exceptions enabled when the source uses `throw;`.** `-fno-exceptions` breaks Airwindows plugins such as kPlate140 (`setParameter` uses `throw;`); use it only for hand-written externals. [tested, 2026-10-26]
- **Airwindows plugins compile unchanged against a stand-in `../devices/standalone-externals/source/airwindows/shim/audioeffectx.h`** (`../devices/standalone-externals/source/airwindows/shim/`) that defines just enough of the VST 2 `AudioEffectX` class (`setSampleRate`, string helpers, category enums); a bridge file drives the plugin through `setParameter` and `processDoubleReplacing` and keeps its headers apart from Max's. [tested, 2026-10-26]

Limits and gotchas
- **The Windows `.mxe64` was built but never run on Windows.** Its imports (`MaxAPI.dll`, `MaxAudio.dll`, `KERNEL32`, the universal C runtime) match a shipping third-party external (Side Brain's Seeds); that match is the only evidence it loads. [observed, 2026-10-26]
- **`live.banks` is inert outside Live,** so the Push bank cannot be built or checked in Max alone; build it at load from `live.thisdevice`. [tested, 2026-10-26]
- **Choose this route only when the DSP may live in a binary.** Not for devices that must stay editable without a toolchain, and not when the source licence forbids redistributing binaries: Airwindows is MIT, so keep its notice with the source and ship it with any distributed device (the probe's frozen devices did not include one). Gains: original DSP unchanged, no translation errors, no gen~ compile time at load, one script for three platforms. Costs: a binary per platform rebuilt on every change, a toolchain in `vendor/`, and a frozen device that hides the DSP. [tested, 2026-10-26]
- **Use `cg external` for cross-platform builds (macOS, Windows and Push 3 standalone) instead of assuming a per-platform build script is missing.** [observed, 2026-11-09]
- **Strip unused interface modules from the external before the Push 3 build, since one synthesizer's core library shipped a 9.7 MB object carrying window and graphics code.** [observed, 2026-11-14]
- **When a cross-compiled dependency builds its own helper tools (as a LuaJIT build does), let them compile with the host clang and use Zig only for the Linux x86_64 target.** [observed, 2026-11-14]

- **When Zig is not usable (a port whose answer key must share the external's compiler, built by the original's own CMake), build key and external natively inside a glibc 2.35-or-older system, never on a newer distro, and read `objdump -T` before calling the module loadable.** A synthesizer external built natively on Ubuntu 24.04 (gcc 13.3, glibc 2.39) needed GLIBC_2.36 (`arc4random`, from the static libstdc++) and GLIBC_2.38 (`__isoc23_sscanf`/`fscanf`/`strtol`/`strtoll`/`strtoul` from the C23 header redirects, `fmod`), which Push 3's glibc 2.35 cannot resolve; rebuilt in an Ubuntu 22.04 debootstrap root (gcc 11.4, glibc 2.35) its newest symbol was GLIBC_2.35 and it `dlopen`ed on glibc 2.35. Link libstdc++ and libgcc statically (`-static-libstdc++ -static-libgcc`) and keep the `ext_main`-only version script. [tested, 2026-11-14; not yet loaded on a Push]
- **To iterate on a Push 3 standalone device without freezing, upload the unfrozen .amxd with its script and .mxl_x86_64 into one User Library folder, and give any changed script or external a new name because the Push keeps the first copy it loaded until restart.** [observed, 2026-11-14]
- **List every file an unfrozen device opens by name before uploading it to Push 3 standalone, abstractions (.maxpat) included, because one missing abstraction makes Push report incompatible objects even though the device's Push screen draws.** Failure: a device sent without one abstraction (a `.maxpat` opened by `pcontrol`) showed the incompatible-objects message on Push 13.0b26; Live's `Log.txt` from `bundle-logs` held `Message from Max: mfl_device <abstraction>: <abstraction>: No such object`. Fix: uploading that one file into the device's folder; after a reload the message was gone (2026-11-22). Find the names with `strings <device>.amxd | grep '"text"'` and check each first word against Max's own objects. [tested, 2026-11-22]
- **Cap the Push 3 external's glibc requirement at 2.35 by building inside an Ubuntu 22.04 environment, because a binary built on a newer Ubuntu needed 2.36 and 2.38 and would not load on the Push.** [tested, 2026-11-15]

#### Reference build commands
Condensed from the example's `build.sh` (`../devices/standalone-externals/`):

```zsh
GLIBC=2.28; ZIG=vendor/zig/zig; SDK=vendor/max-sdk-base/c74support
## 1. stub MaxAudioAPI.so (records DT_NEEDED MaxAudioAPI.so; Push supplies the real one)
print 'void z_dsp_setup(void){} void z_dsp_free(void){} void class_dspinit(void){} void sys_getsr(void){}' > stub.c
$ZIG cc -target x86_64-linux-gnu.$GLIBC -shared -fPIC -Wl,-soname,MaxAudioAPI.so -o MaxAudioAPI.so stub.c
## 2. export ext_main only
print '{ global: ext_main; local: *; };' > exports.map
## 3. the external
$ZIG c++ -target x86_64-linux-gnu.$GLIBC -std=c++17 -O2 -shared -fPIC -fvisibility=hidden \
  -I$SDK/max-includes -I$SDK/msp-includes -Wl,--allow-shlib-undefined -Wl,-z,undefs \
  -Wl,--version-script=exports.map -o build/cornerclip~.mxl_x86_64 source/cornerclip~.cpp MaxAudioAPI.so
## Windows .mxe64 (same Zig, mingw target, SDK x64 import libs)
$ZIG c++ -target x86_64-windows-gnu -std=c++17 -O2 -shared -I$SDK/max-includes -I$SDK/msp-includes \
  -o build/cornerclip~.mxe64 source/cornerclip~.cpp $SDK/max-includes/x64/MaxAPI.lib $SDK/msp-includes/x64/MaxAudio.lib
## Mac .mxo: universal bundle, PkgInfo 'iLaX????', ad-hoc signed so Max on Apple silicon loads it
clang++ -std=c++17 -O2 -arch arm64 -arch x86_64 -mmacosx-version-min=11.0 -bundle \
  $(cat $SDK/max-includes/c74_linker_flags.txt) -F$SDK/msp-includes -framework MaxAudioAPI \
  -o build/cornerclip~.mxo/Contents/MacOS/cornerclip~ source/cornerclip~.cpp
codesign --force --sign - build/cornerclip~.mxo
```

In the patch the external is one object box (`[plugin~] -> [cornerclip~] -> [plugout~]`); parameters come from `live.dial`/`live.numbox` (kplate140~ takes 0-100 % through `[* 0.01]`). Copy all three builds next to the unfrozen `.amxd` so they are in Max's search path.

#### Evidence
- 2026-10-26 hardware run: `cornerclip~` and `../devices/standalone-externals/source/kplate140~` were loaded on Push 3 standalone and both ran. The Linux build exports only `ext_main`; both were built with Zig 0.15.2 and checked by their imports. The run showed Push 3 is x86-64, which corrected two earlier notes that assumed an ARM CPU (one had ruled out a compiled external for a port because it "would need a Linux ARM build").
- Granulator III frozen binaries: x86-64 ELF built with GCC 9.4, need glibc 2.29 or older, list `MaxAudioAPI.so` and `JitterAPI.so` as `DT_NEEDED`, leave Max core symbols undefined, use `ext_main` as entry point.
- 2026-10-27: a synthesizer built from open-source oscillator firmware (about 40 translation units plus a resampler) ran on Push 3 standalone and in Live on the Mac; it loads very fast where the gen~ version compiles for about two minutes.
- 2026-11-04 re-run: `file` on the built `cornerclip~.mxl_x86_64` and `kplate140~.mxl_x86_64` printed `ELF 64-bit LSB shared object, x86-64, version 1 (SYSV), dynamically linked`.
- 2026-10-26: Windows' maths header hides `M_PI` unless `_USE_MATH_DEFINES` is set; adding it to the stand-in header fixed the kPlate140 Windows build.
- 2026-11-07: that synthesizer loads its external from the device folder, and freezing embeds the builds for Push 3.
- 2026-11-08: `cg external` was found to already build for macOS, Windows and Push 3 standalone.
- 2026-11-13: a synthesizer's Max object was 9.7 MB and loaded macOS window and graphics code it never used, because its core library includes interface modules; it should be slimmed for Push. Its LuaJIT build supports cross-compiling by compiling its helper tools with the host's clang; a Linux x86_64 configure with Zig was then tried.
- 2026-11-14: a monitoring device (unfrozen) uploaded with its script and Linux external to a User Library folder answered a ping with its version (0.2.0). Earlier the Push ran a freshly uploaded frozen copy with the old external ("doesn't understand say") until the Push was restarted.
- 2026-11-14: built inside an Ubuntu 22.04 environment, a synthesizer's `.mxl_x86_64` (11.9 MB) needed nothing newer than glibc 2.35, the Push's version. Built on a cloud machine's newer Ubuntu, it required 2.36 and 2.38 and would not have loaded on the Push.
- 2026-11-24: an amp-model external's Push 3 build was made (`.mxl_x86_64`); it exports only the entry point Max calls and needs nothing newer than glibc 2.27. It had not been loaded on a Push 3.

#### Conflicts
- Contradiction (2026-11-25, 2026-11-24): a target of glibc 2.27 or older versus the verified glibc 2.28 Zig build above, which is stronger evidence than a build not yet loaded on a Push.

### CPU and load budgets measured for M4L devices, painted dials, Max externals and Push screen feeds

Live: 12.4.15 | Push: not stated | recorded: 2026-11-04 | confidence: tested
#### Rules
- **A device with 128 Live dials loads in about 0.4 s in Live 12 (0.39-0.47 s); 8 dials load in 0.26-0.30 s.** CPU in Live was 2.3-2.4 % at 48 kHz, vector 64. [tested, 2026-10-28]
- **Live's own modulation arcs on 32 stock dials cost about 12-16 percent of one core, and the cost is flat from 8 to 32 dials** (a fixed redraw price). Live CPU read 52-54 % with 0 arcs, 66 at 8, 70 at 16, 69 at 32; allow about 3 points because the baseline was high from Live background analysis. [tested, 2026-10-29, Live 12.4.15]
- **32 painted dials repainting 30 times a second cost about 7 points of one core, whatever the CV ring count.** 0 rings: 68 %; 1 ring: 75.5; 2: 74.6; 3 on all 32 dials: 75.1. The redraw itself is the cost; 0-3 rings add nothing measurable. Baseline was raised by a running LFO device. [tested, 2026-10-29, Live 12.4.15]
- **Measure an external's cost by loading K copies, running DSP for 20 s, and reading only Max's audio-thread CPU time.** Other open patchers then do not disturb the figure and the cost is linear in K. On an M1 Pro: `cornerclip~` 0.18 % and `../devices/standalone-externals/source/kplate140~` 2.4 % of a core per stereo instance (a cost bench that is not published). [tested, 2026-10-30]
- **Use the 1.8 factor from the Mac M1 Pro figure to the Push 3 only as a placeholder estimate.** It is derived from the i3-1115G4 spec and public benchmarks, not measured; replace it with the LiveCPU and PushCPU readings from `launcher.log` when available. Treat the bench figures as estimates until one device is read on the Push CPU meter (about 4.3 percent of Push CPU for `../devices/standalone-externals/source/kplate140~`, about 0.3 for `cornerclip~`; roughly 15 `../devices/standalone-externals/source/kplate140~` under 70 percent of one core). [inferred, 2026-10-30]
- **Build new rate converters in `dsp64` and switch them in `perform`; never allocate or probe on the audio thread.** A review of an oscillator port found a rate change applied inside `perform` that allocated and probed on the audio thread. [tested, 2026-11-01]
- **Run a fixed-rate firmware core at its native rate and convert to the host rate with a resampler.** The core's tuning constants are correct only at 48 kHz (an oscillator-firmware core without a converter was in tune only at 48 kHz). [tested, 2026-10-25]
- **Keep a Max-driven Push 3 screen at 30 fps or below.** Even 4-5 ms frames drop above 30 fps because main-thread timer stalls of 25-170 ms dominate (one test scene builds a frame in 5.2 ms, another 8.5 ms at 60 fps); drop-free output was only possible at 30 fps for every scene, 10 s per cell. [tested, 2026-10-29]
- **Budget about 10 ms for Push-to-device sample propagation when designing sync logic.** [tested, 2026-11-08]
- **Budget about 75 fps per active GPU-to-Push readback route in standalone Max with six routes running, and re-measure after loading the device in Live.** [tested, 2026-11-12]
- **Treat a few hundred Live parameters per device as affordable: 774 parameters loaded in 2.3 s, cost 2 % of idle CPU and added no undo steps.** [observed, 2026-11-15]

#### Evidence
- 2026-10-28: load time 0.39-0.47 s with 128 slots, 0.26-0.30 s with 8; CPU in Live 2.3-2.4 %.
- 2026-10-29, Live 12.4.15: a modulation-arc CPU test and a ring probe gave the numbers above.
- 2026-10-30: a cost bench on an M1 Pro, linear in K; the 1.8 factor from the Core i3-1115G4 spec; no Push calibration run yet.
- 2026-10-31: a review fix on a ported external: applying a rate change inside the perform routine allocates and probes on the audio thread, so the converters are built in `dsp64`.
- 2026-10-29, a Push screen stress test: the highest drop-free rate was 30 fps for every scene; the limit is main-thread timer stalls of 25-170 ms, not drawing cost.
- 2026-11-07: a device loaded a sample in 9 ms; Push loaded a sample into Simpler and a sample-loading device loaded the same file 4 ms later.
- 2026-11-11: in standalone Max all six routes ran at about 75 frames a second each, all with content; all six reached the Push in Live 13.
- 2026-11-14, Live 13, 96 kHz: a 774-parameter device was ready 2.3 s after loading; the CPU meter went from 1 % to 3 % at rest; all 97 Push banks were accepted; loading added no parameter steps to Live's undo history.

#### Conflicts
- None. The 1.8 Push 3 factor and the bench percentages are estimates; a Push CPU meter reading would settle them.

### CPU budget per instance for Airwindows cornerclip~ and kplate140~ (cost bench, M1 Pro)

Live: not stated | Push: not stated | recorded: 2026-11-04 | confidence: tested
#### Rules
- **Budget cornerclip~ at about 0.18 % of one M1 Pro core per instance at 44.1 kHz (Max 9.2).** The 16- and 32-instance runs agree within 2 %. [tested, 2026-10-30]
- **Budget kplate140~ at about 2.3 to 2.5 % of one M1 Pro core per instance at 44.1 kHz (Max 9.2).** Measured 2.45 % at 4 instances and 2.32 % at 8; the per-instance cost holds from 4 to 32 copies, so 15 to 16 kplate140~ copies fit under 70 % of one core. [tested, 2026-10-30]
- **Treat the Push 3 figures as nominal until calibrated.** The estimate is the Mac share at 44.1 kHz times a factor of 1.8 (from public single-thread benchmarks of the Push's Intel Core i3-1115G4), giving cornerclip~ about 0.32 % and kplate140~ about 4.2 to 4.4 % per instance, and about 9 us and 121 to 128 us per 128-sample buffer (the buffer lasts 2902 us). No reading from the Push's own CPU meter had replaced the factor at the time. [inferred, 2026-10-30]
- **Read the estimate as external DSP only.** It excludes Live's per-track overhead, the device's UI (`live.*`, v8ui redraws) and the Push screen. [observed, 2026-10-30]
- **Use about 2 % of one Push core per kplate140~ instance and treat Mac-derived estimates such as 4.3 % as conservative.** [tested, 2026-11-15]
- **Budget about 20 % whole-system CPU and 47-48 °C for a synthesizer external plus cornerclip~ plus kplate140~ at dense 4-note 16ths, and treat cornerclip~ as below the measurement noise floor.** [tested, 2026-11-15]

#### Evidence
- 2026-10-30, first results of a cost bench (not published): cornerclip~ 0.18 (16 and 32 instances agree within 2 %); kplate140~ 2.45 at 4 instances, 2.32 at 8; 15-16 copies under 70 %. Method: K copies fed by `noise~`, audio-thread CPU time sampled per thread, divided by K.
- 2026-11-14: kPlate140 cost about 2 % of one core on the Push, half the estimate from the Mac measurement (about 4.3 %), so the estimate errs on the cautious side.
- 2026-11-14: with dense 4-note chords on every 16th the whole-system CPU read 20.2 / 21.4 % and Live's 31.2 / 34.0 %; CornerClip was too cheap to measure, since switching it off changed nothing beyond the noise.

### Deploy a device to Push 3 standalone by freezing it in Live and using Places > Push > Connect

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: inferred
#### Rules
- **Freeze the device in Live and send it with Places > Push > Connect, because its .amxd loads scripts from device/ and must be frozen to carry them.** [inferred, 2026-11-15]
- **Freeze every release device before shipping so its scripts and the macOS, Windows and Push engine builds travel inside the .amxd.** [inferred, 2026-11-22]
- **For an unfrozen device, upload every file it opens by name, including .maxpat abstractions, because a missing one makes Live report incompatible objects while the Push screen still draws.** [tested, 2026-11-23]

#### Evidence
- 2026-11-14: a device's `.amxd` on disk loads its scripts from there; to get it onto the Push, open the device in Live, freeze it, and send it with Places > Push > Connect.
- 2026-11-21: two example devices still loaded their scripts from disk, so they only worked next to the `device/` folder. A release device must be frozen, so that the scripts and the three engine builds (Mac, Windows, Push) travel inside it.
- 2026-11-22: the Push log named the missing abstraction (`mfl_device <name>: <name>: No such object`); after that one `.maxpat` was uploaded into the folder beside the device and the device reloaded, the message was gone.

### Load any device on Push 3 standalone from a computer with your own Remote Script

Live: 13.0.0 (Push software 13.0b26) | Push: standalone | recorded: 2026-12-01 | confidence: tested

Unit under test: Push 3 standalone, software 13.0b26, Wi-Fi; a Mac on the same network. The script and its client are not published yet, so this finding describes the method only.

#### Rules
- **Live on the Push runs user Remote Scripts like desktop Live.** Upload the script folder (`__init__.py` and its modules) to `User Library/Remote Scripts/<Name>/` with the web service `files/` route, restart the Push (power off and on), then choose the script in a control-surface slot on the Push's Setup screen. Live then starts it like a desktop control surface. [tested, 2026-12-01]
- **Restart the Push after copying the script, because Live scans for Remote Scripts only at launch.** A change to the script needs a restart too. [tested, 2026-12-01]
- **Use TCP, not a Unix socket, and restrict who may connect.** The script used here is the desktop live13cli Remote Script with a TCP listener that accepts only the addresses in an allowlist file beside it, and one UDP hello to a monitoring port at start. Without an allowlist it would let anyone on the Wi-Fi drive Live. Binding the listener to the Mac's address limits it further. A Remote Script reaches Live's browser, so it can load `.amxd` devices, presets and samples, which a Max for Live device cannot (`controls-and-live-api.md`, insert_device). [tested, 2026-12-01]
- **Every live13cli command then works on the Push.** Proven: `ping`, `children live_set tracks`, `browse user_library/<folder>`, `load <user_library item> --track`, and `call ... delete_device` with `expect`. Read browser folders and item names through the script before loading the chosen item. Loading a 39 kB monitoring device took a few seconds. [tested, 2026-12-01]
- **Index the script's device reply by its `controls` and `banks` keys.** The payload is a dictionary; treating it as a list raised `KeyError: 0`. [observed, 2026-12-02]
- **A device's changed v8 script is picked up under the same name after `delete_device` plus `load`.** Uploading alone while the device stays loaded is not enough (autowatch does not fire on the Push). Externals were not tested: give them a new name or restart. [tested, 2026-12-01]
- **A device could in principle write the Remote Script into `User Library/Remote Scripts` itself,** but a device cannot enable it: the user still picks the slot and restarts Live. [inferred, 2026-12-01]
- **The test loop needs no hands on the Push after the one-time slot pick:** upload files with the web service, load with the Remote Script, drive and read with a monitoring device, see the screen with `/api/v1/screenshot`, remove with `delete_device`. See [Run a hands-off test pass on Push 3 standalone](#run-a-hands-off-test-pass-on-push-3-standalone-about-6-s-from-upload-to-screenshot). [tested, 2026-12-01]

#### Evidence
- 2026-12-01, Push 3 standalone 13.0b26: the script's hello arrived after the restart and the slot pick, and its TCP port was open; `ping` answered Live 13.0.0, Python 3.11.6, with a 10 ms timer pump. `browse` listed the uploaded device's folder, `load` put the monitoring device on track 3 and returned the device, and its stream started (166 observed controls). `delete_device` removed a probe. Study: `../studies/2026-12-01-push-bridge-and-remote-testing.md`.
- The Push's syslog (2026-10-29) lists Remote Script slots, all `None`, as on the desktop.
- 2026-12-01: that a device can write the script text is a deduction (a v8 script can write text files with `File`); it was not tested.

#### Correction
- This supersedes the 2026-11-14 statement that loading devices is not possible through the LiveAPI and stays manual: true for a device's LiveAPI, false for a Remote Script.

### Measuring cost and latency in Max rigs: alternating runs, p99 gating, audio-thread CPU, in-Max versus offline, compile-check warnings

Live: not stated | Push: not stated | recorded: 2026-11-04 | confidence: tested
#### Rules
- **Compare two gen~ variants only in alternating back-to-back runs.** Unchanged code drifted up to 16 percent between sessions, noise alone read 15.3 percent, and two passes of one variant differed by up to 20 points; the fuzz face's claimed +23 percent came out at -2 percent when old and new were alternated. [tested, 2026-10-23 and 2026-10-24]
- **Gate gen~ CPU on per-block mean and p99, and take the worst case from the iteration maximum.** The per-block maximum is dominated by system interrupts, while p99 repeated within 5.5 percent. [observed, 2026-10-24]
- **Close every rig patcher with DSP on before timing a cold gen~ create.** Open patchers keep consuming CPU and moved a drum-machine patch's load time by 40 percent between sessions. [observed, 2026-10-24]
- **Measure CPU inside Max, in the real device, not offline.** The same patch read 2.7, 4.1 and 6.0 percent in Max against 0.74, 1.06 and 1.69 percent offline at 1, 8 and 16 voices (three to four times); the gap is unexplained, and the CPU meter of a ported module host inside Max showed the same gap, so do not compare an in-Max meter with a standalone benchmark. [tested, 2026-10-28 and 2026-10-29]
- **Find an external's per-instance CPU from the Core Audio thread's growth over a K=0 baseline.** Read per-thread CPU with `proc_pidinfo PROC_PIDTHREADINFO` (no root), pick the thread whose share grows most against a K=0 run (`com.apple.audio.IOThread.client` with the Core Audio driver) and divide that growth by K, because whole-process CPU also counts UI and worker threads. 16 and 32 `cornerclip~` instances agreed within 2 percent (a cost bench, Max 9.2, 2026-10-30). [tested, 2026-10-30]
- **Run a per-object CPU benchmark only on a real-time Core Audio driver.** With the NonRealTime driver DSP runs on the main thread and cannot be separated from UI work. [observed, 2026-10-30]
- **Mute idle poly~ voices.** Each unmuted reverb voice costs about 0.5 DSP-meter points: `adstatus cpu` median of three passes on an M1 Pro at 44.1 kHz read 7.5 with all six muted and 17.5 with six unmuted; a `top -pid` reading is dominated by about 32 percent Max idle load. [tested, 2026-08-04]
- **Use `udpsend` and `udpreceive` on 127.0.0.1 only for control-rate messages.** Loopback adds about 0.3 ms mean and 0.56 ms p95, so never use it for sample-accurate work such as sidechain or pitch tracking. [tested, undated]
- **Make every gen~ compile-check runner print warnings as well as errors.** A `peek` in a loop condition is reported only as a warning, so an error-only grep reports a clean compile; the runners were changed to report warnings too. [observed, 2026-10-23]
- **Rerun a gen~ capture that fails with a constant offset under full CPU load before debugging the model.** Three oversampled circuit-model captures (OS4, OS8 and OS1) failed with a constant offset decaying on C7's 5.1 s time constant, all under full CPU load, and all passed on rerun; suspect the unchecked `reset` message. [observed, undated]
- **Ask before switching Max to its non-realtime audio driver, because it is a user-visible settings change and the only way to measure built-ins and maker devices faster than real time.** [inferred, 2026-11-18]
- **Treat per-module CPU figures timed through a module's own render tool as upper bounds (median 144 ns per sample) and compare them only against modules measured the same way.** [observed, 2026-11-19]

#### Evidence
- 2026-10-24: unchanged code drifted by up to 16 %, and a fuzz face's +23 % was -2 % when the old and new versions were run alternately; per-block p99 repeated within 5.5 %, but the per-block maximum is dominated by system interrupts; a drum-machine patch's cold-create time moved 40 % between sessions.
- 2026-10-28, a modular synth device: 1, 8 and 16 voices read 2.7 to 2.8 percent in Max versus 0.74 percent outside; the three-to-four-times gap was not explained.
- 2026-10-30, a cost bench: with the NonRealTime driver the DSP runs on the main thread and cannot be separated from UI work, so the bench does not use it; its method thread is `com.apple.audio.IOThread.client`.
- 2026-10-23: runners that only looked for errors missed problems that gen~ reports as warnings.
- 2026-11-17: running them faster than real time needs Max's non-realtime audio driver, a change to Max's settings, so it was left until the owner agreed.
- 2026-11-18: CPU timed through each module's render tool is an upper bound; the median was 144 ns per sample.

#### Conflicts
- None open. The in-Max versus offline factor was reported twice (2026-10-28 and 2026-10-29) with the same numbers; the cause remains unexplained, which is itself the open question.

### On the Push there is no Max search path: resolve data folders beside the top patcher, and read its filepath in loadbang

Live: not stated | Push: standalone | recorded: 2026-12-02 | confidence: observed

#### Rules
- **Have externals look in `<top patcher folder>/<data folder>` before Max's search path,** because the Push has no `maxsearchpaths.txt` and a synthesizer's factory patches were not found otherwise. On the Mac, Max finds such a folder through its search path. [observed, 2026-12-02]
- **Read the top patcher's `filepath` in `loadbang`, not in `new()`.** Inside an `.amxd` the attribute is still empty during a C external's `new()` while the device loads. [observed, 2026-12-02]

#### Evidence
- 2026-12-02: a synthesizer external could not find its factory patches on the Push, which has no search path file.
- 2026-12-02: a C external inside an `.amxd` read an empty `filepath` of its top patcher in `new()` during a device load; the attribute was set by `loadbang`.

### Page UDP parameter replies because a long reply never leaves the Push

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed
#### Rules
- **Request parameters in small pages over UDP, because asking for a device's 60 parameters at once returned no reply from the Push.** [observed, 2026-11-15]

#### Evidence
- 2026-11-14: reading one device's 60 parameters at once got no reply; retrying in smaller pages worked. Nothing was cut on the Mac side, so the long reply never left the Push. The size limit was not yet found.

### Push 3 battery and charging are readable from a device with send_receive_sysex 0x3A

Live: 13.0b28 (virtual Push), 13.0.0 on Push software 13.0b26 | Push: virtual, standalone | recorded: 2026-12-01 | confidence: tested

#### Rules
- **Ask the Push 3 control surface for its power state with `send_receive_sysex`.** In v8: a `LiveAPI` with a callback on `live_app control_surfaces N` (the Push 3 slot), then `call("send_receive_sysex", 240, 0, 33, 29, 1, 1, 58, 247)`. The reply comes back to the callback as `... 58, <status>, <battery %>, 247`; status `0x20` set = power supply connected (see `hardware-and-sysex.md`, Battery). No grab, no Live log line. [tested, 2026-12-01]
- **The same call reads `0x38` (audio controls) and the Universal Device Inquiry.** [tested on the virtual Push only, 2026-12-01]

#### Evidence
- 2026-12-01, Push 3 standalone 13.0b26: the monitoring device logged battery 79, plugged in, charging, status byte 33 (`0x21`).
- 2026-12-01, Live 13.0b28, virtual Push: reply 85 % in 34 ms.

#### Correction
- 2026-11-15 (superseded): "Report battery as unavailable from an M4L device on the Push, because the Push controller sends it as a MIDI message that a device cannot send." A device cannot send on the Push's MIDI port, but `send_receive_sysex` on the control surface asks the controller for it.

### Push 3 helper process: three nanomsg sockets, its log, and what a virtual Push rig must respect

Live: 12.4.15, 12.4.16, 13.0b25, 13.0b26 | Push: virtual, tethered | recorded: 2026-11-04 | confidence: tested
#### Rules
- **Live talks to its Push 3 helper over three local Unix sockets in `$TMPDIR`, not MIDI.** `push-flip-api-ipc-channel` (held by Live: the document sync of song state and messages), `push-to-live-midi-ipc-channel` (held by Live: MIDI from the Push) and `live-to-push-midi-ipc-channel` (held by the helper: MIDI to the Push); the same names exist under `/data` on the Push itself. Real-time data (waveforms, playhead, images, count-in) goes through shared memory instead. [observed, 2026-10-30; one `lsof` run, Live 12.4.15]
- **Use the Mac helper as a proxy for the Push's own program for start-up milestones only, not exact behaviour.** It is the same program in both places as far as its sockets, web service routes and script version go (the Remote Script `ping` on a Push reported Python 3.11.6), but the device build is a different one and its first start died on a missing MIDI port before the retry reached the ready line in 3.3 s. Audio and the Live engine are not in the helper. [observed, 2026-10-30]
- **A Max for Live device has no Max-level access to these sockets.** It reaches the Push only through the LOM (`control_surfaces`, `live.push`, parameter banks) and the MIDI Live routes to tracks; do not try to open the sockets from Max, and treat the flip messages as private and version-dependent. [observed, 2026-10-30]
- **Debug a Push-targeted device on the Mac from `~/Library/Preferences/Ableton/Live 12.4.15/Push3.log`** (one `pid=` / `commit_id=` header per session). Live starts the helper with a parent-process id, an info log level, and no console logging; read the log first when the helper does not start. Milestones: "Push sends greeting to Live", then "Received song" about 0.5 s later (the document arriving). Push settings (velocity curve, brightness, MPE and aftertouch mode, audio routing, pedal CV) are in `PushPreferences.json` in the same folder (the folder name follows the Live version). [observed, 2026-10-30]
- **Live starts the Push 3 helper only when a Push 3 is attached** (it started 19 s after Live in the test), so start the helper yourself when testing without hardware. A hand-started helper gets no pad echo: a sandboxed Live kept retrying its own helper (21-30 failed starts a minute), reset the set-sync socket every 20 s and never echoed pad notes. Start Live from an APFS clone that carries the helper as its own child; after the [virtual Push](https://github.com/cardamien/virtual-push) rig cloned Live the pads lit. [tested, 2026-10-30]
- **Live respawns its Push 3 helper within about 2 s whenever it dies while a Push is attached** (killed 9 times in 50 s); a hand-started second helper gets the USB device but Live's respawn gets the song. The helper shuts down ("Failed to send sync signal to parent process") when Live quits. [tested, 2026-10-30]
- **To make a virtual Push take over from a real one, change only the CoreMIDI model property on the real Push's ports (to "Hardware").** The helper picks its Push by that property while Live keys on the device name, so names stay unchanged and Live still sees the real device; hiding, renaming or marking ports offline makes Live tear its Push session down. The virtual Push rig restores the property on exit. [tested, 2026-10-30]
- **Same code path in Control Mode and standalone:** a device that works with the Push script on the Mac meets the same script on the Push, but CPU, sample rate and file paths differ. Device-side start-up logs show the same milestones plus "Unmuting Push 3 audio channels" and "Found data partition firmwares"; Live on the device runs ALSA at 44100 Hz with 128-sample buffers. [observed, 2026-10-30]
- **Wait for the "Push script initialized" line count to rise past its pre-launch value before driving the virtual Push rig,** because a stale line from the previous run satisfies a plain search. Discard a run whose `Push3.log` gained no new line, because a timed-out wait can capture screenshots from an unstarted script. [observed, 2026-11-07 and 2026-11-11]
- **Stop every other virtual Push run before starting one,** because they share the Live clone, the `$TMPDIR/virtual-push` logs and the MIDI ports. Quit Live before starting the rig, because it refuses to launch while Live is running; quit a background-launched Live clone explicitly before starting a different target, because Ctrl-C does not stop it. [observed, 2026-11-08 to 2026-11-11]
- **An old rig needed its fake helper rebuilt from the installed Live after every Live update,** because a helper built for an older build never receives the song. Live 13.0b25 accepted the Live 12 fake unchanged, but after Live updated to 13.0b26 the fake built from 13.0b25 never received the song until it was rebuilt. The current rig's repository replaces that step; follow its README. [tested, 2026-11-22]

#### Code
Watch the channels and the helper log on the Mac while Live runs with a Push attached:

```zsh
lsof -U 2>/dev/null | grep -- '-ipc-channel'            # the three sockets; the PID column shows Live or Push3
log=~"/Library/Preferences/Ableton/Live 12.4.15/Push3.log"
grep -n 'Push script initialized\|Received song' "$log" | tail
tail -f "$log"                                           # script errors and USB resets land here
```

#### Evidence
- 2026-10-30, a probe of a tethered Mac: `lsof`, and the helper's `Push3.log` (53 sessions).
- 2026-10-30: the helper never started when no Push was attached; a hand-started helper left the pads dark; after the rig cloned Live the pads lit. The model property on the real Push's ports was the one thing changed, names stayed.
- 2026-10-30: Live respawned its helper within about 2 s when killed while a Push was attached (9 kills in 50 s).
- 2026-11-07: a test step waited for a new "Push script initialized" count; a readiness check was made to require a new line after a Live crash-recovery restart.
- 2026-11-06 and 2026-11-07: the fake helper was still the 12.4.15 one and needed a rebuild from 12.4.16 before the rig ran; the rig then ran on 12.4.16.
- 2026-11-07: a second rig run used the same Live clone, the same `$TMPDIR/virtual-push` logs and the same MIDI ports, and quit the Live that was open.
- 2026-11-08: the rig refused to start while Live ran, so the running Live 12 session was quit.
- 2026-11-10: the rig ran on Live 13.0b25 with no change to the fake. The helper log had no new "Push script initialized" line in another run, so whether the Live 12 helper came up was unknown and that run counted as no evidence. A Live 13 beta started in the background from the clone kept running; Ctrl-C does not stop it.
- 2026-11-21: Live updated to 13.0b26, but the fake helper was built from 13.0b25, so it never received the song; after rebuilding from b26 the device loaded and drew.

#### Conflicts
- **Real Push attached or not.** An early conclusion was that the virtual Push must run with no Push attached. Later work runs it with the real Push still attached, by changing its model property. The later method wins; the respawn finding still holds and is why a hand-started second helper fails. Settled.

### Push 3 idle CPU baseline: 6.6 % of system, 13.6 % of one core on release 2.4.15

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: tested
#### Rules
- **Subtract the monitoring device's Push idle baseline (6.6 % system CPU, 13.6 % of one core, 1.35 of 7.6 GB RAM, 49 °C) when judging a device's cost.** [tested, 2026-11-15]

#### Evidence
- 2026-11-14: idle baseline on the Push over 52 readings: whole-system CPU averaged 6.6 %, and Live's process 13.6 % of one core, including the load spike; RAM was 1.35 of 7.6 GB, Live's own memory 739 MB, and the temperature 49 °C.

### Push 3 LAN web service (/api/v1): Standalone Mode only, D-Bus pairing, file routes, upload speed

Live: 12.4.15, 13.0b25 | Push: standalone, tethered | recorded: 2026-11-04 | confidence: tested
Unit under test: Push 3 Standalone, firmware package 1.5.4, AbletonOS 3.21, web service release 2.4.15; Live 12.4.15 on the Mac.

#### Rules
- **Use the LAN API only in Standalone Mode.** In Control Mode the service answers on port 80 but cannot pair: `GET /api/v1/*` without credentials gives `401 {"error":"Unset credentials"}`, unknown paths `404 {"error":"Not Found"}`, and `POST /api/v1/challenge` gives `500 ... [org.freedesktop.DBus.Error.ServiceUnknown] The name com.ableton.push3 was not provided by any .service files`, because pairing is relayed over D-Bus to the Push3 application, which registers that name only while it runs standalone. [tested, 2026-10-30]
- **Do not call the LAN API from a device.** A Max patch using `maxurl` or `node.script` against `push.local/api/v1` gets 401 or 500 while tethered, and on Push 3 standalone the device runs on the Push and has no reason to call its own service; the API is for tools on another computer. [tested, 2026-10-30]
- **Pair with the on-screen code, then send the token as a header.** `POST /api/v1/challenge` (body `{}`) makes the Push show a six-digit code; `POST /api/v1/challenge-response` with `{"secret":"<code>"}` returns `{"token":"<64 chars>"}` and sets the cookie `Ableton-Challenge-Response-Token` (HttpOnly, SameSite=Strict, Max-Age 30 days). Send the token as the `Ableton-Challenge-Response-Token` header on every later request, because the header authenticates and the cookie alone is not needed. [tested, 2026-10-30]
- **Only that header name authenticates.** `Authorization` and `Cookie` headers are ignored; a wrong value of `Ableton-Challenge-Response-Token` changes the reply to `401 {"error":"Invalid credentials"}`, which confirms the name. [tested, 2026-10-30]
- **Read-only routes that answer after pairing:** `system/version` (`{"release":"2.4.15"}`), `syslog`, `syslog/current` (text, about 5 MB), `syslog/zip`, `bundle-logs` (zip with Live `Log.txt`, `Push3.log`, `PushWebServiceCli.log`, `launcher.log`, preferences, syslogs), `files/` and `files/<dir>` (JSON listing of `Sets`, `Factory Packs`, `Live Recordings`, `User Library`, `Crashes`, `AllCrashes`), `file-stats/<path>`, `options` and `access-allowed` (200, empty). `metadata`, `update-error-message` and `update` give 404 on GET; `cloud-auth/status` gives 500 `Unknown authentication status: -1`. [tested, 2026-10-30]
- **Read the device log through `bundle-logs`.** It is the practical way to get the device-side `Push3.log` and the launcher's per-minute `LiveCPU` / `PushCPU` telemetry without root. [observed, 2026-10-30]
- **On release 2.4.15 the screenshot route did not work.** `/api/v1/screenshot` answered 404 on every request, with the token as header and cookie, while `system/version` answered 200. From Push software 13.0b26 it returns the screen (see the finding above). [tested, 2026-10-31; superseded for 13.0b26 on 2026-12-01]
- **A 200 from `POST /api/v1/add-ssh-key` proves nothing.** A malformed body (`not json`) with a valid token answered 200 with an empty body, left no line in the web service, Push3, launcher or syslog logs, and changed nothing in the files listing; no real key was sent. Judge an undocumented route by a before-and-after read of state, not by its status code. [tested, 2026-10-30, cfcd995b]
- **Treat SSH key removal as unsolved.** No list or revoke route and no SSH setting on any Setup tab of the unit was found, so a key sent to `add-ssh-key` has no known way back out. Plan any SSH key test with an undo that is an `authorized_keys` edit over SSH; that undo is unverified. [observed, 2026-10-30]
- **Budget uploads as about 1.3 s per request plus about 0.3 to 0.5 s per MB; downloads are about ten times faster.** Mac to Push measured 400 kB in 1.5 s, 2 MB in 3.1 s, 8 MB in 4.8 s (about 2 MB/s for large files); Push to Mac about 21 MB/s (the 18.9 MB syslog in 0.9 s). The Mac-to-Push direction, not the Wi-Fi, is the slow part. A destination folder must exist before the POST. [tested, 2026-10-31]
- **Device files travel through the same `files/` routes Live's browser uses.** The web service log shows Live's device transfers as uploads through `files/`, and `.amxd` files land in `/data/Music/Ableton/User Library/Devices/`; driving those routes yourself is undocumented. [observed, 2026-10-30]
- **To get a device onto the Push, give users the Live browser route (documented).** With the Push in Standalone Mode on the same Wi-Fi, the Push appears under Places; Connect, enter the six-digit code, then drag a whole Project folder (a Set with its M4L devices, after Collect All and Save) onto Projects, or presets and samples onto User Library. [observed, 2026-10-30; Ableton's Push manual]
- **Freeze a Push-targeted M4L device before transfer**, so its `.gendsp`, JavaScript and externals travel inside the `.amxd`. [observed, 2026-10-30]
- **Plan for the LAN identity:** the Push advertises `push.local` with `push._http._tcp` (port 80) and `push._ssh._tcp` (port 22) and answers on both ports even while tethered. Upstream `ableton-push-hack` lists port 80 as closed on its unit; on this unit it is open. [observed, 2026-10-30]
- **Update Push 3 standalone over the LAN the way push.local/update does (POST /api/v1/update with the update.swu multipart field and paired token header, then POST /api/v1/update/reboot), but verify the new version from the syslog uptime afterwards and power-cycle by hand if Live keeps running, because the reboot command can return 0 without rebooting.** [observed, 2026-11-14]
- **A device's LiveAPI cannot load a file from the User Library, and the web service handles only files,** so without a Remote Script a human loads each device from the Push browser. A Remote Script on the Push can load it (see above). [observed, 2026-11-15; superseded for Remote Scripts on 2026-12-01]
- **Install beta firmware by uploading the image to the Push's web service and then sending the reboot command, expecting about 31 minutes for a 4 GB image.** [observed, 2026-11-15]
- **Without a Remote Script, scope remote Push tooling to file transfer, log reads and per-minute CPU counters,** since nothing below Live is reachable without shell access. [observed, 2026-11-15]

#### Evidence
- 2026-11-01, Push 3 standalone dev link: each send costs about 1.3 seconds however small it is, then large files move at about 2 MB/s; the Push sent its 18.9 MB log in 0.9 s; the screenshot route answered Not Found every time even though the token worked.
- 2026-10-31: pairing worked and `system/version` answered; screenshot 404 with the token as header and as cookie; 400 kB took 1.5 s, 2 MB 3.1 s, 8 MB 4.8 s; a folder must exist before the POST.
- 2026-10-30: the challenge POST in Control Mode returned the D-Bus error; pairing succeeded after switching to Standalone Mode; token 64 characters, 30-day cookie.
- 2026-10-30: one POST to `add-ssh-key` with body `not json` and a valid token answered 200, empty body, with no new log line; every Setup tab was checked on the unit for an SSH setting.
- 2026-10-30: an unauthenticated GET answers 401 Unset credentials on port 80 while tethered, and the challenge POST fails.
- 2026-11-14: `update-push3-13.0b25-release-v13.0b25.swu` (4,027,061,248 bytes) uploaded in 1874 s (the Push log: `transfer-completed:update speed-kbs=2148.9`), then "Software update successful" and "reboot.sh command returned 0"; the syslog uptime kept counting and Live kept logging for 20 minutes; after a manual power-cycle a device's `live.push` screen worked. Method from Ableton's article "How to install Public Beta software on Push 3" and the page script at http://push.local/update. The reboot command was accepted at 13:58:45 and the install of 13.0b25 then ran on its own.
- 2026-11-14: over the network the Push only lets you move files and read logs: upload, list and read logs, but not load a device, press anything or see the screen. Anything below Live on the Push's Linux system needs shell access, which was left off.

#### Conflicts
- None between claims.

#### Reference claims
- Authenticated replies for `files/` uploads were observed in logs and in a Push dev-link session, not in a dedicated probe.

### Push 3 network firmware installs do not restart Live; power-cycle the unit by hand

Live: not stated | Push: not stated | recorded: 2026-11-15 | confidence: observed
#### Rules
- **Power-cycle the Push by holding its power button after a network firmware install, since the installer reports success while Live keeps running on the old version.** [observed, 2026-11-15]

#### Evidence
- 2026-11-14: the installer ran its restart script, which reported success, but Live kept running afterwards, so the web service still showed the old version.

### Push 3 standalone Linux facts a v8 device can read

Live: 13.0.0 (Push software 13.0b26) | Push: standalone | recorded: 2026-12-01 | confidence: observed

#### Rules
- **A v8 device reads `/proc` and `/sys` with `File(path, "read")`; Live and Max run as uid 1000** (groups 6, 29, 100, 999, 1000), and so do compiled externals. [observed, 2026-12-01]
- **Audio is the Push 3's own USB interface:** card 0 `Ableton Push 3`, 16 channels, 24-bit packed (S24_3LE, MMAP interleaved), 44.1 kHz, period 128, buffer 384. Size DSP work for those values. CPU governor `performance`, cpu0 at about 1.17 GHz at idle, thermal zone `acpitz` 50 C. [observed, 2026-12-01]
- **There is no framebuffer (`/dev/fb*`); `/dev/dri` has `card0` and `renderD128`.** The screen is a USB device owned by the Push program, so a device cannot read the screen locally; pixels come only from `/api/v1/screenshot`. [observed, 2026-12-01]
- **`/dev/shm` holds one `RT_Client_<uuid>` segment and a `sem.ableton.live.omessage-factory` semaphore;** `/data` holds the three IPC channels `live-to-push-midi-ipc-channel`, `push-to-live-midi-ipc-channel` and `push-flip-api-ipc-channel`. [observed, 2026-12-01]

#### Evidence
- 2026-12-01: a probe device loaded remotely wrote a JSON report beside itself; it was fetched through the web service and its log read back.

### Push 3 Standalone target: x86-64 Linux, how to build externals for it, and how to read its CPU

Live: not stated | Push: standalone | recorded: 2026-11-04 | confidence: tested
#### Rules
- **Treat Push 3 Standalone as x86-64 Linux, not ARM.** It is an Intel NUC 11 Compute Element with a Core i3-1115G4 (3.0 GHz, 4 logical CPUs, 7.67 GB usable) running real-time Linux 5.15; the device's own logs name that hardware (CM11EBI38W). A Linux `.mxl_x86_64` binary runs on it, which an ARM CPU could not do (CornerClip and `../devices/standalone-externals/source/airwindows/kPlate140` ran on hardware 2026-10-26). Read forum NEON and Apple Silicon advice as applying to macOS arm64 builds only; on the Push SSE and AVX apply. [tested, 2026-10-26; hardware read 2026-10-30]
- **Ship a Linux x86-64 external (`<name>.mxl_x86_64`) beside the macOS `.mxo`, one build per C++ external, to run on Push 3 standalone.** Granulator III ships `g3_mono_24~` and `g3_poly_24~` as `.mxo`, `.mxe64` and `.mxl_x86_64`. [observed, 2026-10-24]
- **Compile Push 3 Linux externals with Zig for glibc 2.28, link C++ statically, add a `MaxAudioAPI.so` stub so `DT_NEEDED` is recorded, and export only `ext_main` with a version script.** zig rejects `--exclude-libs`. Both devices ran on Push 3 standalone. [tested, 2026-10-26]
- **Read Push 3 CPU load without the screen from `launcher.log` inside the web service `GET /api/v1/bundle-logs` zip.** It holds one line per minute (`T0=.. T1=.. LiveCPU=<%> PushCPU=<%>`); idle Live is 3-8 % CPU. This is the calibration source for CPU estimates. [observed, 2026-10-30]
- **Read a cost-bench figure as an estimate until one device is read on the Push CPU meter.** The factor applied to the Mac measurement is nominal (about 4.3 % of Push CPU per `../devices/standalone-externals/source/kplate140~` instance and 0.3 % per `cornerclip~`; roughly 15 `../devices/standalone-externals/source/kplate140~` under 70 % of one core). [inferred, 2026-10-30]
- **Run the x86_64 sweep natively on Intel Linux before trusting results, because crashes seen under Rosetta may not occur on real Push hardware.** [inferred, 2026-11-15]

#### Evidence
- 2026-10-26: a hardware run with CornerClip and kPlate140 (`.mxl_x86_64`) on Push 3 showed that rows in an SIMD notes file tying NEON or ARM to Push 3 were wrong: the externals are x86-64 Linux builds.
- A 2026-11-03 architecture plan states the machine: Intel NUC 11, i3-1115G4, 4 threads, 8 GB RAM, real-time Linux 5.15.
- 2026-10-26: the example externals export only `ext_main`, and both run on Push 3 standalone.
- 2026-10-30, a cost bench: pair with the Push's web service and `GET /api/v1/bundle-logs`; its `launcher.log` has one line per minute (idle Live is 3-8 %).
- 2026-11-14: a crash seen under Rosetta may or may not occur on real Intel hardware; a Linux run would show whether it does.

#### Conflicts
- An early plan assumed ARM64; this contradicts the hardware reads above, which win. Settled.

### Read the Push 3 screen from a computer with GET /api/v1/screenshot (Push software 13.0b26)

Live: 13.0.0 (Push software 13.0b26) | Push: standalone | recorded: 2026-12-01 | confidence: tested

#### Rules
- **From Push software 13.0b26, `GET /api/v1/screenshot` with the pairing token returns the live screen as a 960 x 160 RGBA PNG.** On release 2.4.15 the same route answered 404, so version-gate the fetch. [tested, 2026-12-01]
- **Expect about 3 new pictures a second and retry HTTP 500 replies.** 32 requests in 10 s (median 53 ms, one 2 s stall); a long poll counted 536 HTTP 500 out of 772, most around a restart. After a few failed tries, fall back to a simulated strip. [tested, 2026-12-01]
- **Capture the screen outside a benchmark run,** because the route answered HTTP 500 while the Push was busy. [observed, 2026-12-02]
- **It is the only way to read the screen from outside.** The Push has no framebuffer, and the screen is a USB device owned by the Push program. [observed, 2026-12-01]

#### Evidence
- 2026-12-01, Push 3 standalone 13.0b26 over Wi-Fi: first picture showed the track list of a new Set; later pictures showed a loaded device's bank. Asking repeatedly gave about 3 frames a second, which fits a picture saved every 300 ms or so.
- 2026-12-01: on release 2.4.15 the route answered 404 on a production unit, so pixels could not be read remotely there.
- 2026-12-02: a screen grab returned HTTP 500 during a CPU run and worked when retried after it.

#### Conflicts
- Contradiction (2026-12-01): an earlier rule "do not fetch Push pixels over HTTP, the route answers 404" holds for release 2.4.15 only; on 13.0b26 the route works. The newer evidence names the build and wins.

### Read the Push's Live log for Message from Max mfl_device errors when a device fails to load

Live: not stated | Push: not stated | recorded: 2026-11-23 | confidence: observed
#### Rules
- **Grep the Push Live log for `Message from Max: mfl_device <name>:` lines first, because a failed load names the missing object while the UI script still loads.** [observed, 2026-11-23]

#### Evidence
- 2026-11-22: the Push log named the missing object; it was the only Max error in the log, and the Push screen still drew because its script loaded fine.

### Run a hands-off test pass on Push 3 standalone: about 6 s from upload to screenshot

Live: 13.0.0 (Push software 13.0b26) | Push: standalone | recorded: 2026-12-01 | confidence: tested

One pass uploads a changed device, reloads it, drives a parameter and saves the screen, without touching the Push. The pass script is not published yet; the method is described here and in [Load any device on Push 3 standalone from a computer with your own Remote Script](#load-any-device-on-push-3-standalone-from-a-computer-with-your-own-remote-script).

#### Rules
- **Budget about 6 s per pass (4.8 to 10.6 s observed).** Upload takes 0.3 to 2.1 s, reload 0.25 to 0.8 s, then 1.9 to 5.8 s to set a parameter and save the screen. [tested, 2026-12-01]
- **Pick up a changed script by deleting the device and loading it again.** All 10 passes, each with a changed script, showed the new code. [tested, 2026-12-01]
- **Create each Push directory with its own request, and budget about 2.5 minutes per 1,400 small files,** since nested paths cannot be made in one call. [tested, 2026-12-02]
- **Allow about 2.5 minutes (158 s) to upload a device carrying roughly 32 MB of data; it then loads in about a second.** [tested, 2026-12-02]

#### Evidence
- 2026-12-01, Push 3 standalone 13.0b26: 10 passes of upload, `delete_device`, `load`, parameter set and screenshot, each with a changed device script; times 4.8 to 10.6 s, about 6 s typical.
- 2026-12-02: a synthesizer device's folder of 1,418 files (about 32 MB), one request per subfolder, uploaded in 158 s; the device loaded in 1.0 s and Live listed 775 parameters.

### Subtract the test rig's own cost before reporting device CPU on Push

Live: not stated | Push: standalone | recorded: 2026-12-02 | confidence: tested

#### Rules
- **Measure the harness alone in the same run and subtract it from the device's CPU figures, removing other instruments first,** so the rig's cost is not charged to the device. The test setup alone (a monitoring device, a Utility, and notes playing into no instrument) used 23 % of one core. [tested, 2026-12-02]
- **Budget against measured figures, in Live percent of one core with the rig's 23 % removed.** One synthesizer device read about 7 % at its Init patch, 13 % with 32 voices and 65 % with unison 8 on dense chords, with no audio dropouts. [tested, 2026-12-02]
- **Use a baseline measured on the same unit when comparing views.** Another synthesizer device read 22.5 % idle and 32 % playing (32.3 % playing, 32.7 % with a dense pattern) with its first Push look; a one-saw Init patch read 31-32 %, and a heavy patch (unison, wavetable, two effects) 40-42 %, against 21.6 / 23.0 for the monitoring device alone. [tested, 2026-12-02]

#### Evidence
- 2026-12-02, Push 3 standalone, Live % of one core: the first synthesizer read 30 at Init, 36 with 32 voices in high quality, 88 with unison 8 on dense chords, against 23 for the rig alone; its own cost is the table minus that 23. Factory patches could not be found at that time (see the search-path finding), and there were no audio dropouts.
- 2026-12-02: the second synthesizer's table (idle / playing): Init one saw 31.3 / 32.9 and 31.9 / 35.0 in two views; heavy 40.3 / 42.4 and 41.7 / 43.8; the monitoring device alone 21.6 / 23.0.

### Upload an unfrozen device as one self-contained folder, with every file it opens and no stale build elsewhere

Live: not stated | Push: standalone | recorded: 2026-12-01 | confidence: observed

#### Rules
- **Upload each Push device as one folder in the User Library holding its device, scripts, engine and images,** because it cannot load without them. A synthesizer device's folder held the device, its scripts, its Push-side sound engine and its picture files, about 32 MB. [observed, 2026-12-01]
- **List every script loaded through `require()` in the upload manifest.** A filename search of the `.amxd` misses it, and the device's Push script stopped with a `TypeError` when a required theme file was missing. [observed, 2026-12-02]
- **Remove or rename old external builds outside the device folder before testing in standalone Max,** because standalone Max can load a stale copy while Live loads the new one. Replace the copy Max actually loads (a shared build folder on its search path), not just the copy beside the device. [observed, 2026-11-30 and 2026-12-01]

#### Evidence
- 2026-12-01: each device folder held its device, scripts, the Push build of its engine and its picture files, about 32 MB, uploaded to its own User Library folder.
- 2026-12-02: a theme script was missing from an upload; the device's script loads it with `require`, so a file-name search of the `.amxd` did not show it, and without it the Push script stopped with a `TypeError`.
- 2026-11-30: an old engine from 1 November in another project folder still shadowed the new one in standalone Max (not in Live). 2026-12-01: Max loaded the old external from its search path instead of the new one beside the device; it used the shared build copy.

### Verify which Max app Live loads before comparing bundled object versions

Live: not stated | Push: not stated | recorded: 2026-11-11 | confidence: inferred
#### Rules
- **Check which Max app path Live actually loads before crediting or blaming the bundled Max for a result.** [inferred, 2026-11-11]

#### Evidence
- 2026-11-10: Live's preferences all pointed at /Applications/Max.app (9.2.0), which could explain why Live 12 tests worked; which Max Live actually loaded was not checked.

## The local web service

Push 3 runs a small web service on your local network. Live uses it when you browse or send files to the Push from Live's browser. Measured on one Push 3 (web service release 2.4.15, firmware package 1.5.4) from a Mac on the same Wi-Fi; nothing installed on the Push.

This interface is undocumented and private to Ableton. It can change with any update. To send devices, presets and samples to the Push, use Live's browser (below): it is the supported route.

### How it works

Think of it as a reception desk inside the Push. Before it answers, it asks you to prove you are standing next to the Push: it shows a six-digit code on the Push's screen, and you read it back. In exchange you get a visitor badge (a token) that you show with every later request. The desk only works while the Push is in Standalone Mode; tethered, it is there but cannot hand out badges.

### Getting devices onto the Push (documented route)

With the Push in Standalone Mode on the same Wi-Fi as the computer, the Push appears in Live's browser under Places. Click Connect, enter the six-digit code shown on the Push, then drag a whole Project folder (a Set with its devices, after Collect All and Save) onto Projects, or presets and samples onto User Library. Freeze a Max for Live device first, so its scripts, gen~ files and externals travel inside the `.amxd`.

### What was measured

- **Address:** the Push announces itself as `push.local` (mDNS), web service on port 80. It answers on port 80 even while tethered.
- **Pairing:** `POST /api/v1/challenge` (body `{}`) makes the Push show a six-digit code; `POST /api/v1/challenge-response` with `{"secret":"<code>"}` returns a 64-character token. Send it as the header `Ableton-Challenge-Response-Token` on every later request; other header names are ignored. The token stays valid for 30 days.
- **Standalone Mode only:** tethered, every request answers `401 Unset credentials`, and the challenge fails with a `500` error, because pairing is relayed to the Push's own program, which only listens in Standalone Mode.
- **Read-only routes that answer after pairing:** `system/version` (`{"release":"2.4.15"}`), the system log (`syslog`, `syslog/current`, `syslog/zip`), `bundle-logs` (a zip with Live's log, the Push program's log, the web service log and preferences), and `files/` (a listing of Sets, Factory Packs, Live Recordings, User Library and crash reports).
- **CPU without looking at the screen:** `bundle-logs` contains `launcher.log`, with one line per minute giving Live's and the Push program's CPU use (idle Live: 3 to 8 %).
- **Screenshots from 13.0b26:** the Push's own screenshot page asks the service for a picture. On release 2.4.15 the service answered `404`; on Push software 13.0b26 it returns the screen as a PNG (see the finding above).
- **Speed:** downloads from the Push run at about 21 MB/s over Wi-Fi. Uploads are slower: each request costs about 1.3 s, then about 2 MB/s, so a device of a few MB arrives in a few seconds. Live's own transfers go through the same file routes, and the files land in `User Library` on the Push.

### Not covered here

This page doesn't describe how to write, move or delete files on the Push through this service, or how to change system settings. Those routes exist, but mistakes there can lose your Sets and samples. Use Live's browser.
