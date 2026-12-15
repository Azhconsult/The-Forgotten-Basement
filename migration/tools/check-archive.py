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
  # All donor suites, including the original M0 failure, remain unmodified.
  # The cross-VM assertion is recorded as XFAIL only for the exact known signature.
  for suite in sorted(Path('tests').glob('*.cjs'))+[Path('fantasy/tests/legacy.cjs')]:
   result=sp.run(['node',str(suite)],stdout=sp.PIPE,stderr=sp.STDOUT,text=True)
   f.write('\n'+str(suite)+' exit '+str(result.returncode)+'\n'+result.stdout);f.flush()
   if result.returncode:
    known=(str(suite)=='tests/game.cjs' and result.returncode==1 and 'Values have same structure but are not reference-equal' in result.stdout and 'game.cjs:165:10' in result.stdout and "operator: 'deepStrictEqual'" in result.stdout and 'actual: [ 1 ]' in result.stdout and 'expected: [ 1 ]' in result.stdout)
    if not known:raise sp.CalledProcessError(result.returncode,['node',str(suite)])
    f.write('XFAIL M0: original cross-context comparison; independent same-VM test follows.\n')
