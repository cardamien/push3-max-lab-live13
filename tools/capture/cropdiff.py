# cropdiff.py a.bin b.bin [x0 x1]: count differing pixels of two 960x160 RGB565 frames inside columns x0..x1
import sys
a, b = open(sys.argv[1], "rb").read(), open(sys.argv[2], "rb").read()
x0, x1 = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (400, 700)
n = sum(1 for y in range(160) for x in range(x0, x1) if a[(y * 960 + x) * 2:(y * 960 + x) * 2 + 2] != b[(y * 960 + x) * 2:(y * 960 + x) * 2 + 2])
print(f"{sys.argv[1]} vs {sys.argv[2]}: {n} pixels differ in x {x0}-{x1}")
