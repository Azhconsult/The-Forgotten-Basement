"""Protect all binary art, original source, historical tests and donor code.
Run in a disposable copy because regress.py writes its screenshots to results/."""
from pathlib import Path
import subprocess as sp,json,hashlib,shutil,tempfile,os
for rec in json.loads(Path('migration/reports/inventory.json').read_text())['files']:
 if rec['path'].startswith(('fantasy/','tests/')) or rec['path']=='index.html':
  assert hashlib.sha256(Path(rec['path']).read_bytes()).hexdigest()==rec['sha256'],rec['path']
with tempfile.TemporaryDirectory() as t:
 shutil.copytree('fantasy',Path(t)/'fantasy',ignore=shutil.ignore_patterns('dist'))
 env=dict(os.environ,NODE_PATH=str(Path('node_modules').resolve()))
 with open('dist/archive.log','w') as f:
  sp.run(['python3','fantasy/tools/regress.py'],cwd=t,env=env,stdout=f,stderr=sp.STDOUT,check=True)
  for suite in ['tests/dungeon.cjs','tests/run.cjs','fantasy/tests/legacy.cjs']:
   sp.run(['node',suite],stdout=f,stderr=sp.STDOUT,check=True)
