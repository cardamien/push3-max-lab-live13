"""afcurve.py frame.bin: per-column curve y (topmost bright track-colour pixel, y 50-150, x 120-600) and the dot centre."""
import sys, struct
W, H = 960, 160
d = open(sys.argv[1], 'rb').read()
def px(x, y):
    v = d[(y * W + x) * 2] | d[(y * W + x) * 2 + 1] << 8   # BGR565 little-endian as frame.bin stores it
    b = (v >> 11) & 31; g = (v >> 5) & 63; r = v & 31
    return r * 255 // 31, g * 255 // 63, b * 255 // 31
def curve(x):
    ys = [y for y in range(55, 150) if sum(px(x, y)) > 150 and px(x, y)[0] > px(x, y)[2] + 40]
    return ys
cols = {}
for x in range(120, 600):
    ys = curve(x)
    if ys: cols[x] = ys
dotx = max(cols, key=lambda x: len(cols[x])) if cols else None
print("dot_x", dotx, "dot_y", (min(cols[dotx]) + max(cols[dotx])) / 2 if dotx else None)
print("curve", " ".join(f"{x}:{cols[x][0]}" for x in range(120, 600, 20) if x in cols))
