"""A Max for Live device on the virtual Push: pad lights, pad presses, top-row buttons.

Needs the virtual Push running without its Max face, so that this script owns UDP 7476 (the Max face is not public).
Usage: python3 push_test.py load|grid|pad X Y|cc N|shot NAME ...   (steps run in order)

Pad (x, y): x = column 0-7 from the left, y = row 0-7 from the top (Live's Button_Matrix axes).
Push 3 pad notes run 36 (bottom left) to 99 (top right).
"""
import glob
import os
import socket
import struct
import subprocess
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
DEVICE = os.path.join(HERE, "..", "device.amxd")
TMP = os.environ.get("TMPDIR", "/tmp")
LIVE = os.path.join(TMP, "virtual-push-live", "Ableton Live 13 Beta.app")
FRAME = os.path.join(TMP, "virtual-push", "frame.bin")
FRAME2PNG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/capture/frame2png.py")
OUT = os.path.join(HERE, "frames")

led = {}          # pad note -> last colour (velocity of note-on, channel 1)
lock = threading.Lock()


def osc(addr, ints):
    d = addr.encode() + b"\0"
    d += b"\0" * ((4 - len(d) % 4) % 4)
    t = ("," + "i" * len(ints)).encode() + b"\0"
    t += b"\0" * ((4 - len(t) % 4) % 4)
    return d + t + b"".join(struct.pack(">i", i) for i in ints)


def parse(pkt):
    end = pkt.index(b"\0")
    addr = pkt[:end].decode()
    i = (end + 4) & ~3
    tend = pkt.index(b"\0", i)
    tags = pkt[i + 1:tend].decode()
    i = (tend + 4) & ~3
    vals = []
    for t in tags:
        if t == "i":
            vals.append(struct.unpack(">i", pkt[i:i + 4])[0])
            i += 4
    return addr, vals


def listen():
    r = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    r.bind(("127.0.0.1", 7476))
    while True:
        addr, vals = parse(r.recv(65536))
        if addr != "/in" or len(vals) < 4:
            continue
        b = vals[1:]
        for k in range(0, len(b) - 2):
            if b[k] == 0x90 and 36 <= b[k + 1] <= 99:
                with lock:
                    led[b[k + 1]] = b[k + 2]
                break


s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)


def send(b):
    s.sendto(osc("/midi", b), ("127.0.0.1", 7475))
    time.sleep(0.05)


def note(x, y):
    return 36 + (7 - y) * 8 + x


def grid():
    send([])  # no-op keeps timing
    s.sendto(osc("/resend", []), ("127.0.0.1", 7475))
    time.sleep(0.6)
    rows = []
    with lock:
        for y in range(8):
            rows.append(" ".join(f"{led.get(note(x, y), '.'):>3}" for x in range(8)))
    return "\n".join(rows)


def push3_log():
    logs = sorted(glob.glob(os.path.expanduser("~/Library/Preferences/Ableton/Live 13*/Push3.log")),
                  key=os.path.getmtime)
    return open(logs[-1], errors="replace").read() if logs else ""


threading.Thread(target=listen, daemon=True).start()
os.makedirs(OUT, exist_ok=True)
args = sys.argv[1:]
while args:
    st = args.pop(0)
    if st == "wait":                                   # until a NEW "Push script initialized" appears
        before = push3_log().count("Push script initialized")
        t = time.time()
        while time.time() - t < 180 and push3_log().count("Push script initialized") <= before:
            time.sleep(2)
        up = push3_log().count("Push script initialized") > before
        print("push script up" if up else "timeout")
        time.sleep(5)
    elif st == "load":
        subprocess.run(["open", "-g", "-a", LIVE, DEVICE])
        time.sleep(12)
        print("loaded")
    elif st == "open":
        subprocess.run(["open", "-g", "-a", LIVE, args.pop(0)])
        time.sleep(12)
        print("opened")
    elif st == "hold":                                 # hold CC A, press CC B, release A
        a, b = int(args.pop(0)), int(args.pop(0))
        send([0xB0, a, 127]); time.sleep(0.4)
        send([0xB0, b, 127]); send([0xB0, b, 0]); time.sleep(0.4)
        send([0xB0, a, 0]); time.sleep(0.8)
        print(f"held cc {a} + cc {b}")
    elif st == "holdpad":                              # hold CC A, press pad X Y, release A
        a, x, y = int(args.pop(0)), int(args.pop(0)), int(args.pop(0))
        send([0xB0, a, 127]); time.sleep(0.4)
        send([0x90, note(x, y), 100]); send([0x80, note(x, y), 0]); time.sleep(0.4)
        send([0xB0, a, 0]); time.sleep(0.8)
        print(f"held cc {a} + pad {x},{y}")
    elif st == "enc":                                  # relative encoder CC N by D steps (positive or negative)
        n, d = int(args.pop(0)), int(args.pop(0))
        for _ in range(abs(d)):
            send([0xB0, n, 1 if d > 0 else 127])
        time.sleep(0.6)
        print(f"encoder cc {n} {d:+d}")
    elif st == "down":
        n = int(args.pop(0)); send([0xB0, n, 127]); time.sleep(0.6); print(f"cc {n} down")
    elif st == "up":
        n = int(args.pop(0)); send([0xB0, n, 0]); time.sleep(0.6); print(f"cc {n} up")
    elif st == "pdown":
        x, y = int(args.pop(0)), int(args.pop(0)); send([0x90, note(x, y), 100]); time.sleep(0.6); print(f"pad {x},{y} down")
    elif st == "pup":
        x, y = int(args.pop(0)), int(args.pop(0)); send([0x80, note(x, y), 0]); time.sleep(0.6); print(f"pad {x},{y} up")
    elif st == "grid":
        print(grid())
    elif st == "pad":
        x, y = int(args.pop(0)), int(args.pop(0))
        send([0x90, note(x, y), 100])
        send([0x80, note(x, y), 0])
        time.sleep(0.5)
        print(f"pad {x},{y} pressed")
    elif st == "cc":
        n = int(args.pop(0))
        send([0xB0, n, 127])
        send([0xB0, n, 0])
        time.sleep(0.8)
        print(f"cc {n} pressed")
    elif st == "shot":
        name = args.pop(0)
        time.sleep(1.0)
        subprocess.run(["python3", FRAME2PNG, FRAME, f"{OUT}/{name}.png"], capture_output=True)
        import hashlib, shutil
        shutil.copy(FRAME, f"{OUT}/{name}.bin")
        print(f"screen -> frames/{name}.png md5 {hashlib.md5(open(FRAME,'rb').read()).hexdigest()}")
    elif st == "sleep":
        time.sleep(float(args.pop(0)))
