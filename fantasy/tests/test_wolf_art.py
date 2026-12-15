from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import json, hashlib, re, base64
p=Path(__file__).parent
results=[]
def check(n,v):
 results.append({'name':n,'pass':bool(v)});assert v,n
s=(p/'preview.html').read_text(); old=(p/'baseline.html').read_text()
check('66 hero data URIs unchanged',len(re.findall(r'data:image/png;base64,[A-Za-z0-9+/=]+',s))==66 and re.findall(r'data:image/png;base64,[A-Za-z0-9+/=]+',old)==re.findall(r'data:image/png;base64,[A-Za-z0-9+/=]+',s))
check('wolf physics byte identical', (p/'wolf.js').read_text().replace('if(WolfArt.draw(c,wolf,spec,showHP))return;','')==(p/'wolf-logic-v561-reference.js').read_text())
check('atlas byte identical to embedded',base64.b64decode(re.search(r"const WOLF_ATLAS_B64='([^']+)'",s).group(1))==(p/'wolf-atlas.png').read_bytes())
a=Image.open(p/'wolf-atlas.png').convert('RGBA');check('atlas size',a.size==(1024,112));cells=[a.crop((128*i,0,128*(i+1),112)) for i in range(8)]
check('eight distinct nonclipped poses',len({hashlib.sha256(c.tobytes()).digest() for c in cells})==8 and all(c.getbbox() and c.getbbox()[0]>0 and c.getbbox()[1]>0 and c.getbbox()[2]<128 and c.getbbox()[3]<112 for c in cells))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);pg=b.new_page(viewport={'width':1250,'height':1000});errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_content(s);pg.wait_for_function('window.__test?.ready&&WolfArt.ready()');ev=pg.evaluate
 check('atlas decoded',ev('WolfArt.ready()'))
 check('angle mapping including boundaries',ev('[-Math.PI/2,-Math.PI/4,0,Math.PI/4,Math.PI/2,3*Math.PI/4,Math.PI,-3*Math.PI/4].every((v,i)=>WolfArt.indexFor(v)===i)'))
 check('gallery actually drawn',ev('$("wolfGallery").dataset.drawn==="1"'))
 pg.locator('#wolfGallery').screenshot(path=str(p/'wolf-gallery.png'))
 check('all directions draw nonempty distinct pixels',ev('''()=>{const cv=document.createElement('canvas');cv.width=128;cv.height=112;const g=cv.getContext('2d');const hashes=[];for(let i=0;i<8;i++){g.clearRect(0,0,128,112);if(!WolfArt.draw(g,{x:64,y:82,angle:(i-2)*Math.PI/4,phase:'chase',flash:0,hp:2},WolfLab.state().spec,false))return false;let d=g.getImageData(0,0,128,112).data;let hash=0,n=0;for(let j=0;j<d.length;j++){hash=(hash*31+d[j])|0;if(j%4===3&&d[j]>50)n++;}if(n<300)return false;hashes.push(hash);}return new Set(hashes).size===8}'''))
 pg.locator('#wolfToggle').click();ev('WolfLab.reset();p.x=530;p.y=290');pg.locator('#scene').screenshot(path=str(p/'wolf-art-scene.png'))
 check('no errors',not errors);b.close()
(p/'wolf-art-tests.json').write_text(json.dumps(results,indent=2));print(f'{len(results)}/{len(results)} art passed')
