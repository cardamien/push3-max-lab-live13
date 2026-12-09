# recpush.py <seconds> <out.mp4>: record the virtual Push screen (frame.bin, 960x160 BGR565) at 60 fps, upscaled 2x.
import os, subprocess, sys, time
if len(sys.argv) > 1 and sys.argv[1] in ("-h", "--help"): print('recpush.py <seconds> <out.mp4>: record the virtual Push screen (frame.bin, 960x160 BGR565) at 60 fps, upscaled 2x.'); sys.exit(0)
secs, out = float(sys.argv[1]), sys.argv[2]
src = os.environ.get("USBFAKE_DIR", os.path.join(os.environ.get("TMPDIR", "/tmp"), "virtual-push")) + "/frame.bin"
ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr565le", "-s", "960x160", "-r", "60", "-i", "-",
    "-vf", "scale=1920:320:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
    stdin=subprocess.PIPE)
n, t0 = int(secs * 60), time.perf_counter()
last = b"\0" * 307200
for i in range(n):
    with open(src, "rb") as f:
        d = f.read()
    if len(d) == 307200: last = d
    ff.stdin.write(last)
    wait = t0 + (i + 1) / 60 - time.perf_counter()
    if wait > 0: time.sleep(wait)
ff.stdin.close(); ff.wait()
print("wrote", out, n, "frames")
