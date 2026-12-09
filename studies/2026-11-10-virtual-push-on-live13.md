# Virtual Push on Live 13.0b25

live_build: 13.0b25 (2026-11-03) | push_fw: virtual (fake reports package 1.5.4, same replies recorded from the real Push) | date: 2026-11-10 | status: confirmed (ran)

- Rebuilt the virtual Push's helper copy from the Live 13 helper (same steps as Live 12: swap the helper's `libusb-1.0.dylib` for the fake one, symlink `App-Resources`, ad hoc codesign). The [virtual Push](https://github.com/cardamien/virtual-push) now starts with Live 13 Beta by default (`run.sh` in that repository).
- The Live 13 real libusb differs byte-wise from Live 12's, but the fake needed no change.
- Result from the Push helper's log (Live 13.0b25 preferences folder), one run: "Found Push USB device (rev B)", "Push display USB device opened", "Push sends greeting to Live", "Starting the main loop", "Received song", "Push script initialized", all within 1.2 s of helper start. Live started the helper itself as a child of the clone.
- Not yet tested: pads and buttons through the face, screen frames, and any of the Live 12 claims.

2026-12-08: edited for publication (lab paths, private names and code-reading details removed); results unchanged.
