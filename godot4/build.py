"""Run with Python 3 and Godot 4.8 stable. Original artwork stays in migration."""
from pathlib import Path
import json, os, shutil, subprocess, sys, zipfile

root = Path(__file__).resolve().parent
os.chdir(root)
art = root.parent / 'migration/art'
godot = os.getenv('GODOT', 'godot')
def run(*args):
    result = subprocess.run([godot, '--headless', '--path', str(root), *args],
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=180)
    sys.stdout.buffer.write(result.stdout)
    result.check_returncode()
    if b"SCRIPT ERROR:" in result.stdout or ('--check' in args and b'H6_TESTS 0' not in result.stdout):
        raise RuntimeError(f"Godot reported script errors or incomplete tests during {args}")

def stage(src):
    target = root / 'assets' / src.name
    if not target.exists() or src.read_bytes() != target.read_bytes():
        shutil.copyfile(src, target)

Path('assets').mkdir(exist_ok=True)
for source in sorted((root/'models').glob('*.glb')):
    stage(source)
for sprite in ("Straw.png","Seals.png","Elements.png","Relics.png"):
    stage(root/"models"/sprite)
for sprite in 'floor0 north0 south0 west0 east0 sw0 se0 topShut ring cuffs caps moss bottom stone crystals jar urn'.split():
    stage(art/'casemates/sprites'/f'{sprite}.png')
stage(art/'casemates/thresholds/frames/stairs.png')
for name in ("skin.png", "hair.png", "face.png", "kit.png", "kit.json", "heads.json"):
    stage(art/"c09"/"atlas"/name)
gear = art/"096"/"rogue"
stage(gear/"rogue.png")
atlas = json.loads((gear/"manifest.json").read_text(encoding="utf-8"))["parts"]
Path("assets/rogue.json").write_text(json.dumps({k:v["frame"] for k,v in atlas.items()}), encoding="utf-8")
bestiary = art/"bestiary"/"game"
for name in ("wings.png", "larva.png", "atlas.png"):
    stage(bestiary/name)
def data(key):
    return json.loads((bestiary/(key+'.json')).read_text(encoding="utf-8"))
frames = data("frames")["frames"]
parts = dict(weaver=frames["cen050"], fly=frames["cen012"][0], wings=data("wings")["cen012"],
             grub=data("larva")["cen090"])
Path("assets/bestiary.json").write_text(json.dumps(parts), encoding="utf-8")
run('--import')
# The paperdoll layers shrink to about a quarter of source size at 720p.
changed = False
for layer in ("Straw","Seals","Elements","Relics","rogue","skin","hair","face","kit","wings","larva","atlas"):
    settings = Path("assets")/(layer+".png.import")
    original = settings.read_text()
    if "mipmaps/generate=false" in original:
        settings.write_text(original.replace("mipmaps/generate=false","mipmaps/generate=true"))
        changed = True
if changed:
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
    for script in ('Performance.cmd','Reference.cmd'):
        z.write(script,script)
