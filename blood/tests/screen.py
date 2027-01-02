import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time
root=Path(__file__).resolve().parents[1]
out=root/'review'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--autoplay-policy=no-user-gesture-required'])
 page=b.new_page(viewport={'width':1440,'height':810})
 errors=[]
 def error(e):
  print('ERROR',str(e)[:180],flush=True)
  errors.append(str(e))
 page.on('pageerror',error)
 page.goto((root/'dist/Goldvale/index.html').as_uri())
 ev=page.evaluate
 def wait():
  page.wait_for_function('assetsReady && frames>2',timeout=8000)
  page.wait_for_timeout(300)
 def snap(name):
  wait()
  page.screenshot(path=str(out/(name+'.jpg')),quality=93)
  print(name,ev('[s[Z],s[HP],s[PAGE],s[LETTER],cache.size]'),flush=True)
 wait();snap('village')
 page.keyboard.press('f');page.wait_for_timeout(200);assert ev('s[LETTER]')==1
 page.keyboard.down('d');page.wait_for_timeout(490);page.keyboard.up('d')
 assert ev('s[X]')>-7
 page.reload();wait();assert ev('s[LETTER]')==1
 page.keyboard.press('F2');page.wait_for_timeout(480);assert ev('s[HERO]')==2
 page.keyboard.press('n');snap('inventory')
 page.keyboard.press('n');page.wait_for_timeout(150)
 page.keyboard.press('r');page.wait_for_timeout(120);assert ev('s[PAGE]')==9
 page.keyboard.press('Escape');page.wait_for_timeout(120)
 page.keyboard.press('m');snap('map')
 page.keyboard.press('m');page.wait_for_timeout(120)
 page.keyboard.press('F6');page.wait_for_timeout(3400);page.keyboard.down('ArrowUp')
 page.wait_for_timeout(460);snap('descent');page.keyboard.up('ArrowUp')
 page.keyboard.press('F8');page.wait_for_timeout(400);assert ev('s[Z]==1 && s[LETTER]==1')
 # Exercise the same browser event transport for reward/secret with forced clear.
 ev("init(4,23,true);for(let j=0;j<182;j++)tick();for(let j=0;j<20;j++)s[MOB+40*j+2]=0;tick()")
 snap('reward');page.keyboard.press('Enter');page.wait_for_timeout(200)
 ev("s[X]=-9.2;s[Y]=0");page.keyboard.press('b');page.wait_for_function('s[SECRET]==1',timeout=5000)
 page.keyboard.press('f');page.wait_for_timeout(240);assert ev('s[SECRET]')==2
 snap('cache')
 # Take a late battle frame from the actual input-only trial. Only add an early return.
 driver=(root/'tests/route.cjs').read_text().split('function trial')[1].split('let wins=')[0]
 driver=driver.replace('if(s[PAGE]==7','if(s[Z]==38 && s[LOCK]<-3.85) return true; if(s[PAGE]==7')
 assert ev("(()=>{let trial=function"+driver+";return trial(1,4)})()") is True
 page.wait_for_timeout(400)
 snap('guardian')
 assert not errors
 b.close()
