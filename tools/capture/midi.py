"""midi.py 'b1 b2 b3' ['b1 b2 b3' ...] [--gap S]: send raw MIDI messages (decimal or 0x hex) to the virtual Push's Live Port via pushbridge (UDP 7475)."""
import socket, struct, sys, time
def osc(addr, ints):
    d = addr.encode() + b"\0"; d += b"\0" * ((4 - len(d) % 4) % 4)
    t = ("," + "i" * len(ints)).encode() + b"\0"; t += b"\0" * ((4 - len(t) % 4) % 4)
    return d + t + b"".join(struct.pack(">i", i) for i in ints)
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
gap = 0.05
args = sys.argv[1:]
if "--gap" in args:
    i = args.index("--gap"); gap = float(args[i + 1]); del args[i:i + 2]
for m in args:
    s.sendto(osc("/midi", [int(x, 0) for x in m.split()]), ("127.0.0.1", 7475))
    time.sleep(gap)
