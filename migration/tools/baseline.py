from pathlib import Path
import subprocess as sp,sys,os,json,shutil,tempfile,hashlib
root=Path(__file__).resolve().parents[2]
os.chdir(root)
reports=root/'migration/reports'
def run(cmd,cwd=root):
 print(cmd,flush=True)
 x=sp.run(cmd.split(),cwd=cwd,stdout=sp.PIPE,stderr=sp.STDOUT,text=True)
 print(x.stdout.replace(str(root),'.'),'exit',x.returncode,flush=True)
 return x.returncode
if 'legacy' in sys.argv:
 for f in sorted(Path('tests').glob('*.cjs')):run('node '+str(f))
 run('node fantasy/tests/legacy.cjs')
if 'fantasy' in sys.argv:
 with tempfile.TemporaryDirectory() as t:
  work=Path(t)/'fantasy'
  shutil.copytree('fantasy',work,ignore=shutil.ignore_patterns('dist'))
  os.environ['NODE_PATH']=str(root/'node_modules')+os.pathsep+os.getenv('NODE_PATH','')
  os.environ['PYTHONUNBUFFERED']='1'
  run('python3 tools/regress.py',work)
  d=work/'dist'
  for f in sorted(d.glob('*.html')):print(f.name,hashlib.sha256(f.read_bytes()).hexdigest())
  base=Path(t)/'approved'
  base.mkdir()
  for f in json.loads((d/'approved-hero-png-sha256.json').read_text()):shutil.copyfile(d/f,base/f)
  shutil.copyfile(d/'baseline.html',base/'preview.html')
  os.environ['ROGUE_BASELINE_DIR']=str(base)
  for suite in 'browser idle health death actions_v560 wolf_animation actions wolf wolf_art'.split():
   f=d/('test_'+suite+'.py')
   if 'BROWSER_PATH' in os.environ:f.write_text(f.read_text().replace('/usr/bin/chromium',os.environ['BROWSER_PATH']).replace("'--no-sandbox'","'--no-sandbox','--disable-gpu'"))
   run('python3 '+f.name,d)
