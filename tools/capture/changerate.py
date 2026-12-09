# changerate.py [secs] [x0 x1]: sample the virtual Push frame at 200 Hz and count how many times the region x0..x1 (rows 0-139) changes per second
import os, sys, time
src = os.environ.get("USBFAKE_DIR", os.path.join(os.environ.get("TMPDIR", "/tmp"), "virtual-push")) + "/frame.bin"
secs = float(sys.argv[1]) if len(sys.argv) > 1 else 4
x0, x1 = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (380, 960)
def region(b): return b"".join(b[(y * 960 + x0) * 2:(y * 960 + x1) * 2] for y in range(0, 140, 2))
last, n, t0 = None, 0, time.perf_counter()
while time.perf_counter() - t0 < secs:
    try: r = region(open(src, "rb").read())
    except OSError: continue
    if last is not None and r != last: n += 1
    last = r; time.sleep(0.005)
print(f"{n / secs:.1f} changes/s")
