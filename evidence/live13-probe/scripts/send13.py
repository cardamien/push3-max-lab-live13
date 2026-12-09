#!/usr/bin/env python3
"""Send one JavaScript expression to the probe device (udpreceive 7482) and print the new log lines.

  send.py '<expression>' [wait_seconds]

The expression runs inside the probe's v8 with its helpers (at, get, set, call, info, tree, observe, mailslot,
loadbuf, bufinfo, log). Results are appended to probe-log.txt beside this script.
"""
import os, socket, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "7482"))
LOG = os.path.join(HERE, "device2" if PORT == 7483 else "device", "lv13-log.txt")


def osc_string(s):
    b = s.encode("utf-8") + b"\0"
    return b + b"\0" * (-len(b) % 4)


def main():
    code = sys.argv[1]
    wait = float(sys.argv[2]) if len(sys.argv) > 2 else 0.6
    before = open(LOG, encoding="utf-8").read().splitlines() if os.path.exists(LOG) else []
    msg = osc_string("/cmd") + osc_string(",s") + osc_string(code)
    socket.socket(socket.AF_INET, socket.SOCK_DGRAM).sendto(msg, ("127.0.0.1", PORT))
    time.sleep(wait)
    after = open(LOG, encoding="utf-8").read().splitlines() if os.path.exists(LOG) else []
    # the log is rewritten (last 600 lines); print what follows the last line we had seen
    start = 0
    if before:
        last = before[-1]
        for i in range(len(after) - 1, -1, -1):
            if after[i] == last:
                start = i + 1
                break
    print("\n".join(after[start:]))


main()
