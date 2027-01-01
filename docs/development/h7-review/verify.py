"""Verify H7 documentation, native asset signatures, clip bounds and worktree contents."""
from pathlib import Path
import re, json, struct, subprocess

here = Path(__file__).resolve().parent
repo = here.parents[2]
game = repo / 'godot4' / 'kingdom'
doc = (here / 'README.md').read_text(encoding='utf-8')
for dest in re.findall(r'\]\(([^ )]+)\)', doc):
    if not dest.startswith("https://"):
        assert (here / dest).exists(), dest
frames = list((here / "frames").glob("*.jpg"))
assert len(frames) == 40
for image in frames:
    data = image.read_bytes()
    assert data.startswith(b"\xff\xd8") and data.endswith(b"\xff\xd9")
bank = json.loads((game / 'frames.gd').read_text().split('CELLS = ')[1])
assert len(bank) == 7
for key, frames in bank.items():
    data = (game / 'art' / (key + '.png')).read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n' and data[25] == 6
    width, height = struct.unpack('>II', data[16:24])
    assert len(frames) == 9
    for x, y, w, h in frames:
        assert 0 <= x < x+w <= width and 0 <= y < y+h <= height
for logfile in here.glob('*.log'):
    raw = logfile.read_text(encoding='utf-8')
    assert 'SCRIPT ERROR:' not in raw and 'FAIL ' not in raw and 'failed=true' not in raw, logfile
old = '0b318f2d21640c4e811a748c11c4810fd39af7d2'
subprocess.run(['git', 'diff', '--exit-code', old, '--', 'godot4/models', 'migration/art',
                'godot4/src/descent.gd', 'godot4/src/ancestry.gd', 'godot4/src/sets.gd',
                'godot4/src/rig.gd', 'godot4/src/wardrobe.gd', 'godot4/src/relics.gd',
                'godot4/src/infusion.gd'], cwd=repo, check=True)
print('H7: local links, 63 source cells, logs and protected donors OK')
