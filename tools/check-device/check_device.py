#!/usr/bin/env python3
"""check_device.py: static checks of a Max for Live device (.amxd) for Push 3, plus a Live log reader.

Usage:
  python3 tools/check-device/check_device.py <device.amxd> [--json]   check the device file, then print the Live steps
  python3 tools/check-device/check_device.py --log-mark                print where Live's Log.txt ends now
  python3 tools/check-device/check_device.py --log-since <N>           print the problem lines written after mark N

Exit: 0 every check passes, 1 at least one FAIL (or problem lines in the log), 2 unreadable device or no log.
Needs only Python 3.8+. Nothing is changed: the device is read, never written.
"""
import argparse
import json
import pathlib
import re
import sys

FACE_H = 169                                   # every Live device is 169 pt tall
LEFTOVERS = {"print", "dac~", "adc~", "ezdac~", "ezadc~", "meter~", "levelmeter~", "scope~", "spectroscope~"}
SCRIPT_RE = re.compile(r"^(?:v8|js|node\.script)\s+(\S+\.(?:js|mjs))\b")
KINDS = {b"aaaa": "audio effect", b"mmmm": "MIDI effect", b"iiii": "instrument"}


# ---------- reading the device ----------

def load_amxd(path):
    """The .amxd is a short binary header, then the patcher as JSON (and, when frozen, the files it embeds)."""
    raw = path.read_bytes()
    kind = KINDS.get(raw[8:12], "unknown")
    text = raw.decode("latin1")
    m = re.search(r'\{\s*"patcher"\s*:', text)
    if not m:
        raise ValueError("no patcher JSON in the file")
    obj, _ = json.JSONDecoder().raw_decode(text, m.start())
    return obj["patcher"], kind


def walk(patcher):
    """Every box, subpatchers included."""
    for b in patcher.get("boxes", []):
        box = b["box"]
        yield box
        if isinstance(box.get("patcher"), dict):
            yield from walk(box["patcher"])


def valueof(box):
    return box.get("saved_attribute_attributes", {}).get("valueof", {})


def live_params(patcher):
    return [b for b in walk(patcher)
            if str(b.get("maxclass", "")).startswith("live.") and valueof(b).get("parameter_longname")]


def classname(box):
    if box.get("maxclass") != "newobj":
        return box.get("maxclass", "")
    return str(box.get("text", "")).split(" ")[0]


# ---------- checks ----------

class Report:
    def __init__(self):
        self.rows = []

    def add(self, name, status, detail=""):
        self.rows.append({"check": name, "status": status, "detail": detail})

    @property
    def failed(self):
        return any(r["status"] == "FAIL" for r in self.rows)


def check_info_view(r, params):
    """Live's Info View shows annotation_name as the title and annotation as the text, for each control."""
    missing = [valueof(b)["parameter_longname"] for b in params
               if not ((b.get("annotation") or valueof(b).get("parameter_info"))
                       and (b.get("annotation_name") or valueof(b).get("parameter_annotation_name")))]
    r.add("info-view", "FAIL" if missing else "PASS",
          f"no Info View text on: {', '.join(missing[:8])}" + (" ..." if len(missing) > 8 else "")
          if missing else f"{len(params)} controls have a title and a text")


def check_param_fields(r, params):
    bad = []
    for b in params:
        v = valueof(b)
        lacks = [f for f in ("parameter_longname", "parameter_shortname") if not v.get(f)]
        if not v.get("parameter_initial_enable"):
            lacks.append("initial value")
        if lacks:
            bad.append(f"{v.get('parameter_longname')} ({', '.join(lacks)})")
    r.add("param-fields", "FAIL" if bad else "PASS",
          "; ".join(bad[:6]) + (" ..." if len(bad) > 6 else "") if bad else "long name, short name and initial value on each")


def check_param_names(r, params):
    """Live renames a duplicate long name (adds a number), which breaks banks and automation that name it."""
    seen, dups = set(), set()
    for b in params:
        n = valueof(b)["parameter_longname"]
        (dups if n in seen else seen).add(n)
    int_wide = [valueof(b)["parameter_longname"] for b in params
                if valueof(b).get("parameter_type") == 1
                and (valueof(b).get("parameter_mmax", 127) - valueof(b).get("parameter_mmin", 0)) > 255]
    problems = []
    if dups:
        problems.append(f"duplicate long names: {', '.join(sorted(dups))}")
    if int_wide:
        problems.append(f"int parameters wider than 256 steps (Live clamps them): {', '.join(int_wide)}")
    r.add("param-names", "FAIL" if problems else "PASS", "; ".join(problems) or "unique long names")


def check_banks(r, p, params):
    """The Push reads the banks saved in the device the moment it takes it up. Banks written only at run time can
    arrive too late, and the Push then keeps Live's alphabetical list. A bank of eight '-' counts as none."""
    pb = p.get("parameters", {}).get("parameterbanks", {}) or {}
    longs = {valueof(b)["parameter_longname"] for b in params}
    shorts = {valueof(b).get("parameter_shortname") for b in params}
    real, unknown, names = 0, set(), []
    for key in sorted(pb, key=lambda k: int(k) if str(k).isdigit() else 0):
        bank = pb[key]
        slots = [s for s in bank.get("parameters", []) + bank.get("buttons", []) if s and s != "-"]
        if slots:
            real += 1
            names.append(str(bank.get("name", key)))
        unknown |= {s for s in slots if s not in longs and s not in shorts}
    if real == 0:
        r.add("saved-banks", "FAIL", f"{len(pb)} saved bank(s), none with a parameter: write the banks with live.banks "
              "and save the device from Live's own Max editor")
    elif unknown:
        r.add("saved-banks", "FAIL", f"banks name parameters the device does not have: {', '.join(sorted(unknown)[:6])}")
    else:
        r.add("saved-banks", "PASS", f"{real} bank(s): {', '.join(names)}")
    default_name = [n for n in names if re.fullmatch(r"Bank \d+", n)]
    if default_name:
        r.add("bank-names", "FAIL", f"Live's default bank names left: {', '.join(default_name)}")
    else:
        r.add("bank-names", "PASS" if names else "SKIP", "every bank named" if names else "no banks")


def check_face(r, p):
    width = p.get("devicewidth") or 0
    pres = [b["box"] for b in p.get("boxes", []) if b["box"].get("presentation")]
    problems = []
    if not p.get("openinpresentation"):
        problems.append("does not open in presentation mode (Live shows the patching view)")
    tall = [b.get("varname") or b.get("maxclass") for b in pres
            if b.get("presentation_rect") and b["presentation_rect"][1] + b["presentation_rect"][3] > FACE_H + 0.5]
    if tall:
        problems.append(f"below y {FACE_H} (cut off in Live): {', '.join(map(str, tall[:5]))}")
    if not width:
        problems.append("devicewidth not set")
    r.add("face", "FAIL" if problems else "PASS", "; ".join(problems) or f"{width:g} x {FACE_H} pt")


def scripts_of(p):
    names = set()
    for b in walk(p):
        m = SCRIPT_RE.match(str(b.get("text", "")))
        if m:
            names.add(m.group(1))
        if b.get("maxclass") in ("v8ui", "jsui") and b.get("filename"):
            f = str(b["filename"])
            names.add(f if f.endswith(".js") else f + ".js")
    return sorted(names)


def check_scripts(r, p, dev_dir):
    """A device that is not frozen opens its scripts from beside it (or Max's search path): a missing one fails in Live."""
    scripts = scripts_of(p)
    if not scripts:
        r.add("scripts", "PASS", "no scripts")
        return
    missing = [s for s in scripts if not (dev_dir / s).exists()]
    if missing:
        r.add("scripts", "WARN", f"not beside the device: {', '.join(missing)} (fine only if the device is frozen or "
              "the files are on Max's search path)")
    else:
        r.add("scripts", "PASS", ", ".join(scripts))


def check_leftovers(r, p):
    left = sorted({classname(b) for b in walk(p) if classname(b) in LEFTOVERS})
    r.add("no-leftovers", "FAIL" if left else "PASS",
          f"development objects left in the device: {', '.join(left)}" if left else "no print, dac~, adc~ or meters")


def check_kind(r, kind):
    r.add("device-type", "PASS" if kind != "unknown" else "FAIL", kind)


# ---------- Live's log ----------

PROBLEM = re.compile(r"error|warning|exception|traceback|Message from Max|MxDCore", re.I)


def live_log():
    """The newest Live <version>/Log.txt on this Mac (Live writes its own and Max's messages there)."""
    found = sorted(pathlib.Path.home().glob("Library/Preferences/Ableton/Live */Log.txt"),
                   key=lambda f: f.stat().st_mtime, reverse=True)
    return found[0] if found else None


def log_mark():
    lp = live_log()
    if not lp:
        print("no Live Log.txt found under ~/Library/Preferences/Ableton/", file=sys.stderr)
        return 2
    n = len(lp.read_text(errors="replace").splitlines())
    print(n)
    print(f"# {lp}: {n} lines now; after your steps run: --log-since {n}", file=sys.stderr)
    return 0


def log_since(n):
    lp = live_log()
    if not lp:
        print("no Live Log.txt found under ~/Library/Preferences/Ableton/", file=sys.stderr)
        return 2
    lines = lp.read_text(errors="replace").splitlines()[n:]
    bad = [ln for ln in lines if PROBLEM.search(ln)]
    for ln in bad:
        print(ln)
    print(f"{len(lines)} new line(s) in {lp}, {len(bad)} problem line(s)", file=sys.stderr)
    return 1 if bad else 0


LIVE_STEPS = """\
Checks that need Live (no script can do them from the file; do each by hand):
  1. Start Live with an empty set and no other Max for Live devices (any device's errors land in the same log).
  2. python3 tools/check-device/check_device.py --log-mark   (note the number N it prints)
  3. Drop the device on a new track. Select it. Play some audio or notes through it for a few seconds.
  4. Move every control from its minimum to its maximum and back, with the transport running.
  5. On Push 3 (or the virtual Push): show the device, page through its banks, focus it (the button above it),
     unfocus it, show another device, come back.
  6. Open the device in Max's editor (Edit), close the editor, then delete the device.
  7. python3 tools/check-device/check_device.py --log-since N   must print no problem line.
     Also look at Max's console while the editor is open: it must stay empty.
  8. Push banks as Live sees them: on the Push, the device's banks must be the saved ones, by name, on at least
     9 loads on fresh tracks (a single load can be right by luck).
"""


# ---------- main ----------

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("device", nargs="?")
    ap.add_argument("--json", action="store_true", help="print the report as JSON")
    ap.add_argument("--log-mark", action="store_true", help="print the current length of Live's Log.txt")
    ap.add_argument("--log-since", type=int, metavar="N", help="print the problem lines after line N of Live's Log.txt")
    a = ap.parse_args()
    if a.log_mark:
        return log_mark()
    if a.log_since is not None:
        return log_since(a.log_since)
    if not a.device:
        ap.print_usage()
        return 2

    path = pathlib.Path(a.device).resolve()
    try:
        p, kind = load_amxd(path)
    except (OSError, ValueError, KeyError) as e:
        print(f"check-device: cannot read {a.device}: {e}", file=sys.stderr)
        return 2
    params = live_params(p)
    r = Report()
    check_kind(r, kind)
    check_info_view(r, params)
    check_param_fields(r, params)
    check_param_names(r, params)
    check_banks(r, p, params)
    check_face(r, p)
    check_scripts(r, p, path.parent)
    check_leftovers(r, p)
    verdict = "FAIL" if r.failed else "PASS"
    if a.json:
        print(json.dumps({"device": path.name, "kind": kind, "verdict": verdict, "checks": r.rows}, indent=2))
    else:
        print(f"check-device  {path.name}  ({kind}, {len(params)} parameters)")
        for row in r.rows:
            print(f"  {row['check']:<14} {row['status']:<5} {row['detail']}")
        print(f"check-device: {verdict}")
        print()
        print(LIVE_STEPS)
    return 1 if r.failed else 0


if __name__ == "__main__":
    sys.exit(main())
