"""Reproduce the full Skia checkpoint from a checkout."""
from pathlib import Path
import tempfile, subprocess, shutil, sys, os, json
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
def run(*cmd): subprocess.run(cmd,cwd=root,check=True)
run(sys.executable,'tools/build.py')
run('node','tools/check.cjs')
for suite in 'modes en02 group en04 en01 en03 heath challenge agent relics statuses loot'.split():
    run('node','dist/'+suite+'.cjs')
with tempfile.TemporaryDirectory() as folder:
    if 'ROGUE_BASELINE_DIR' not in os.environ:
        # build.py has independently checked this copy against the pinned source hashes.
        os.environ['ROGUE_BASELINE_DIR']=folder
        for f in json.loads((dist/'approved-hero-png-sha256.json').read_text()):
            shutil.copyfile(dist/f,Path(folder)/f)
        shutil.copyfile(dist/'baseline.html',Path(folder)/'preview.html')
    run(sys.executable,'dist/offline.py')
