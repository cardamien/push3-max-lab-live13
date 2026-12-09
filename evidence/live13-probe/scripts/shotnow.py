import subprocess, sys, os
subprocess.run(["python3", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/capture/frame2png.py"), os.environ["TMPDIR"] + "/virtual-push/frame.bin", f"frames/{sys.argv[1]}.png"])
import shutil; shutil.copy(os.environ["TMPDIR"] + "/virtual-push/frame.bin", f"frames/{sys.argv[1]}.bin")
