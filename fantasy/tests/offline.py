"""Run unmodified test assertions using an explicit deterministic Node driver."""
import subprocess,json,sys,os
from pathlib import Path
class Driver:
 def __enter__(self):
  self.process=subprocess.Popen(['node','canvas.cjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
  return self
 def __exit__(self,*args):
  self.process.stdin.close();self.process.wait()
 def call(self,*args):
  print(json.dumps(args),file=self.process.stdin,flush=True)
  msg=json.loads(self.process.stdout.readline())
  if 'error' in msg:raise RuntimeError(msg['error'])
  return msg.get('r')
 def launch(self,**kwargs):return self
 new_page=launch
 chromium=keyboard=property(lambda self:self)
 def on(self,*args):pass # driver errors propagate synchronously
 def close(self):pass
 def set_content(self,s,**kwargs):assert s==Path('preview.html').read_text()
 def evaluate(self,s,arg=None):return self.call('js',s,arg)
 def wait_for_timeout(self,t):self.call('time',t)
 def wait_for_function(self,s,timeout=30000):self.call('wait',s,timeout)
 def down(self,k):self.call('down',k)
 def up(self,k):self.call('up',k)
 def press(self,k):self.call('press',k)
 def locator(self,k):
  return type('Element',(),dict(click=lambda _:self.call('click',k),check=lambda _:self.call('value',k,True),uncheck=lambda _:self.call('value',k,False),select_option=lambda _,v:self.call('value',k,v),screenshot=lambda _,path:self.call('png',k,str(path))))()
if __name__=='__main__':
 os.chdir(Path(__file__).resolve().parent)
 failures=[]
 for suite in sys.argv[1:] or 'browser idle health death actions_v560 wolf_animation'.split():
  f=Path('test_'+suite+'.py').resolve()
  print('Skia',suite,flush=True)
  try:
   code=f.read_text().replace('from playwright.sync_api import sync_playwright','sync_playwright=Driver')
   exec(compile(code,str(f),'exec'),dict(__file__=str(f),Driver=Driver))
  except Exception:
   import traceback
   traceback.print_exc()
   failures.append(suite)
 if failures:sys.exit(str(failures))
