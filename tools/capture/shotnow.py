# shotnow.py <name>: save the virtual Push screen (frame.bin, 960x160 BGR565) as frames/<name>.png and frames/<name>.bin
import os, shutil, subprocess, sys
if len(sys.argv) > 1 and sys.argv[1] in ("-h", "--help"): print('shotnow.py <name>: save the virtual Push screen (frame.bin, 960x160 BGR565) as frames/<name>.png and frames/<name>.bin'); sys.exit(0)
HERE = os.path.dirname(os.path.abspath(__file__))
src = os.environ.get("USBFAKE_DIR", os.path.join(os.environ.get("TMPDIR", "/tmp"), "virtual-push")) + "/frame.bin"
os.makedirs("frames", exist_ok=True)
subprocess.run(["python3", os.path.join(HERE, "frame2png.py"), src, f"frames/{sys.argv[1]}.png"])
shutil.copy(src, f"frames/{sys.argv[1]}.bin")
