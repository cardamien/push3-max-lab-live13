#!/usr/bin/env python3
"""check-repo.py: checks to run before every commit.

1. Markdown links ([text](path)), same-page anchors (#heading) and backticked repo paths (`guides/...`, `../devices/...`) resolve.
2. Every devices/<name>/ folder has a README.md with a title.
3. No personal paths, e-mail addresses or tokens in tracked text files, and none of the words listed in
   `.leak-words` (untracked, one regular expression per line) when that file exists.
4. No file that must never be committed (Live helper copies, raw frames).
5. Screenshots only in devices/<name>/screens/.

Exit code 0 when clean, 1 otherwise. Usage: python3 tools/check-repo.py
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
files = [f for f in subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True).stdout.split('\n') if f]
problems = []

for f in files:
    if not f.endswith('.md'):
        continue
    text = open(f, encoding='utf-8', errors='replace').read()
    for m in re.finditer(r'\]\(([^)\s]+)\)', text):
        ref = m.group(1).split('#')[0]
        if not ref or re.match(r'^[a-z]+:', ref):
            continue
        if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f), ref))):
            problems.append(f'{f}: broken link {m.group(1)}')
    heads = {re.sub(r'[^\w\- ]', '', h.strip().lower()).replace(' ', '-') for h in re.findall(r'^#+ (.+)$', text, re.M)}
    for m in re.finditer(r'\]\(#([^)]+)\)', text):
        if m.group(1) not in heads:
            problems.append(f'{f}: broken anchor #{m.group(1)}')
    for m in re.finditer(r'`((?:\.\./)*(?:guides|studies|devices|tools|data|evidence|sources)/[^`\s*<>]*)`', text):
        ref = m.group(1).split('#')[0].split(':')[0]
        base = os.path.dirname(f)
        if not (os.path.exists(os.path.normpath(os.path.join(base, ref))) or (not ref.startswith('../') and os.path.exists(ref))):
            problems.append(f'{f}: missing path `{m.group(1)}`')

for d in sorted(os.listdir('devices')):
    p = os.path.join('devices', d)
    if os.path.isdir(p):
        r = os.path.join(p, 'README.md')
        if not os.path.exists(r) or not re.search(r'^# ', open(r).read(), re.M):
            problems.append(f'{p}: missing README.md with a title')

patterns = [r'/Users/[a-z]+/', r'/var/folders/', r'@gmail\.com', r'ghp_[A-Za-z0-9]{20}', r'github_pat_', r'sk-ant-', r'xox[bp]-',
            r'\b(?:192\.168|10\.\d{1,3})\.\d{1,3}\.\d{1,3}\b']
if os.path.exists('.leak-words'):
    patterns += [l.strip() for l in open('.leak-words', encoding='utf-8') if l.strip() and not l.startswith('#')]
private = re.compile('|'.join(patterns))
for f in files:
    if f in ('tools/check-repo.py', '.leak-words') or f.endswith(('.png', '.jpg', '.mp4', '.amxd', '.bin', '.dylib')) or not os.path.exists(f):
        continue
    try:
        text = open(f, encoding='utf-8').read()
    except (UnicodeDecodeError, IsADirectoryError):
        continue
    for m in private.finditer(text):
        problems.append(f'{f}:{text.count(chr(10), 0, m.start()) + 1}: private value {m.group(0)}')

for f in files:
    if re.search(r'(^|/)(helper-fake[^/]*|helper-copy|helper-tap|live-copy)/|(^|/)frame\.bin$|\.pyc$', f):
        problems.append(f'{f}: must never be committed')

for f in files:
    if re.search(r'\.(png|jpe?g|gif|webp)$', f, re.I) and not re.match(r'devices/[^/]+/screens/', f):
        problems.append(f'{f}: screenshot outside devices/<name>/screens/')

for p in problems:
    print(p)
print(f'{len(problems)} problem(s)')
sys.exit(1 if problems else 0)
