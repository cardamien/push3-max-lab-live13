import socket, struct, sys, time
def osc(addr, ints):
    d = addr.encode() + b"\0"; d += b"\0" * ((4 - len(d) % 4) % 4)
    t = ("," + "i" * len(ints)).encode() + b"\0"; t += b"\0" * ((4 - len(t) % 4) % 4)
    return d + t + b"".join(struct.pack(">i", i) for i in ints)
s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
note, vel = int(sys.argv[1]), int(sys.argv[2])
s.sendto(osc("/midi", [0x90, note, vel]), ("127.0.0.1", 7475))
