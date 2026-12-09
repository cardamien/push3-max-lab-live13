# latency.py <mode> <n>: time from an input to a change of a bench device's latency bar on the virtual Push frame.
# mode "encoder": Push encoder 2 (CC 72, relative) through the virtual Push MIDI; mode "api": Live API set of the Knob parameter.
import os, socket, struct, sys, time, statistics
src = os.environ.get("USBFAKE_DIR", os.path.join(os.environ.get("TMPDIR", "/tmp"), "virtual-push")) + "/frame.bin"; W = 960
def barlen(d):
    y = 80; n = 0
    for x in range(0, W, 2):
        i = 2 * (y * W + x); p = d[i] | (d[i + 1] << 8)
        if ((p >> 5) & 63) > 40: n += 2
    return n
def osc(addr, ints=None, s=None):
    def pad(b): return b + b"\0" * (-len(b) % 4)
    if s is not None: return pad(addr.encode() + b"\0") + pad(b",s\0") + pad(s.encode() + b"\0")
    return pad(addr.encode() + b"\0") + pad(("," + "i" * len(ints)).encode() + b"\0") + b"".join(struct.pack(">i", i) for i in ints)
sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
mode, n = sys.argv[1], int(sys.argv[2])
res = []; val = 0.5
for k in range(n):
    before = barlen(open(src, "rb").read())
    up = k % 2 == 0
    t0 = time.perf_counter()
    if mode == "encoder":
        for _ in range(8): sock.sendto(osc("/midi", [0xB0, 72, 1 if up else 127]), ("127.0.0.1", 7475))
    else:
        val = 0.6 if up else 0.4
        sock.sendto(osc("/cmd", s=f"(set(613,'value',{val}),0)"), ("127.0.0.1", 7482))
    while time.perf_counter() - t0 < 1.0:
        if barlen(open(src, "rb").read()) != before:
            res.append(1000 * (time.perf_counter() - t0)); break
        time.sleep(0.0005)
    time.sleep(0.3)
print(f"{mode}: n={len(res)}/{n} median={statistics.median(res):.1f} ms min={min(res):.1f} max={max(res):.1f}" if res else f"{mode}: no change seen")
