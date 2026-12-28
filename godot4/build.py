"""Run with Python 3 and Godot 4.8 stable. Original artwork stays in migration."""
from pathlib import Path
import os, shutil, subprocess, sys, zipfile

root = Path(__file__).resolve().parent
os.chdir(root)
art = root.parent / 'migration/art'
godot = os.getenv('GODOT', 'godot')
def run(*args):
    subprocess.run([godot, '--headless', '--path', str(root), *args], check=True, timeout=180)

def stage(src):
    target = root / 'assets' / src.name
    if not target.exists() or src.read_bytes() != target.read_bytes():
        shutil.copyfile(src, target)

Path('assets').mkdir(exist_ok=True)
for actor in ('Rogue','BlueFly','Weaver','Grub'):
    source = root/'models'/f'{actor}.glb'
    stage(source if source.exists() else art/'volume'/source.name)
for sprite in 'floor0 north0 south0 west0 east0 sw0 se0 side sideShut sideOpen bottom stone crystals jar urn'.split():
    stage(art/'casemates/sprites'/f'{sprite}.png')
for gate in ('bossClosed', 'bossSide'):
    stage(art/'casemates/thresholds/frames'/f'{gate}.png')
run('--import')
if '--prepare' in sys.argv:
    sys.exit(0)
run('--fixed-fps','60','--','--check')
out = root/'out'
out.mkdir(exist_ok=True)
run("--script", "res://tests/notices.gd")
exe = out/'Casemates.exe'
exe.unlink(missing_ok=True)
run('--export-release', 'Windows Desktop', str(exe))
assert exe.stat().st_size > 10000000 and exe.read_bytes()[-4:] == b'GDPC'
with zipfile.ZipFile(out/'Casemates-Godot4-win64.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.write(exe,exe.name)
    z.write(out/"Godot-Licenses.txt","Godot-Licenses.txt")
    z.write("Controls.txt","Controls.txt")
