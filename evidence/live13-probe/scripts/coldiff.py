"""coldiff.py A.bin B.bin: which of the 8 encoder columns (120 px) differ between two Push frames, by row band."""
import sys
a, b = (open(p, "rb").read() for p in sys.argv[1:3])
W, H = 960, 160
bands = [(0, 20, "top"), (20, 40, "label"), (40, 75, "value"), (75, 140, "dial"), (140, 160, "tracks")]
out = []
for c in range(8):
    diffs = []
    for y0, y1, name in bands:
        n = 0
        for y in range(y0, y1):
            o = (y * W + c * 120) * 2
            ra, rb = a[o:o + 240], b[o:o + 240]
            if ra != rb:
                n += sum(1 for i in range(0, 240, 2) if ra[i:i + 2] != rb[i:i + 2])
        if n: diffs.append(f"{name}:{n}")
    out.append(f"col{c + 1} " + (",".join(diffs) or "same"))
print(" | ".join(out))
