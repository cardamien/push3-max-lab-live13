# fpsmeter.py <seconds> [label]: read the virtual Push frame (frame.bin) every ~1 ms, decode a bench device's 16-bit counter,
# print distinct pictures per second, counter steps (1 = no drop) and the gap between picture changes.
import os, sys, time, statistics
src = os.environ.get("USBFAKE_DIR", os.path.join(os.environ.get("TMPDIR", "/tmp"), "virtual-push")) + "/frame.bin"
W = 960
def counter(d):
    v = 0
    for bit in range(16):
        x, y = 16 + bit * 58 + 27, 70
        i = 2 * (y * W + x)
        p = d[i] | (d[i + 1] << 8)
        g = (p >> 5) & 63
        v = (v << 1) | (1 if g > 40 else 0)
    return v
secs = float(sys.argv[1]); label = sys.argv[2] if len(sys.argv) > 2 else ""
seen = []; times = []; t0 = time.perf_counter(); last = None
while time.perf_counter() - t0 < secs:
    d = open(src, "rb").read()
    if len(d) == 307200:
        c = counter(d)
        if c != last:
            seen.append(c); times.append(time.perf_counter()); last = c
    time.sleep(0.001)
steps = [(b - a) & 0xffff for a, b in zip(seen, seen[1:])]
gaps = [1000 * (b - a) for a, b in zip(times, times[1:])]
print(f"{label} pictures/s={len(seen)/secs:.1f} step_mean={statistics.mean(steps) if steps else 0:.2f} "
      f"step_max={max(steps) if steps else 0} gap_ms median={statistics.median(gaps) if gaps else 0:.1f} max={max(gaps) if gaps else 0:.1f}")
