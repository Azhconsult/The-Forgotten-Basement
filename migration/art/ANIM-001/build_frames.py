from pathlib import Path
from PIL import Image
import json, hashlib, base64, textwrap
p=Path(__file__).resolve().parent
im=Image.open(p/'source.png').convert('RGBA')
assert im.size==(992,1586)
xs=[0,205,395,591,787,992]
ys=[0,206,397,592,789,987,1180,1378,1586]
dirs=['S','SE','E','NE','N','NW','W','SW']
W,H=144,180
anchor=(72,171)
atlas=Image.new('RGBA',(W*5,H*8))
frames={}; out=p/'frames';out.mkdir(exist_ok=True)
for j,d in enumerate(dirs):
 for i in range(5):
  cell=im.crop((xs[i],ys[j],xs[i+1],ys[j+1]))
  box=cell.getchannel('A').point(lambda a:255 if a>24 else 0).getbbox()
  assert box and box[0]>0 and box[1]>0 and box[2]<cell.width and box[3]<cell.height,(d,i,box)
  # Retain low alpha edging inside a 2 px margin; retain original scale and no recoloring.
  l,t,r,b=box; crop=cell.crop((l-2,t-2,r+2,b+2))
  x=anchor[0]-crop.width//2;y=anchor[1]-(b-t)-2
  assert x>=0 and y>=0 and x+crop.width<=W and y+crop.height<=H,(d,i,crop.size)
  frame=Image.new('RGBA',(W,H));frame.alpha_composite(crop,(x,y))
  name=f'loot_{d}_{i:02d}';frame.save(out/(name+'.png'),optimize=True)
  atlas.alpha_composite(frame,(i*W,j*H));frames[name]={'frame':{'x':i*W,'y':j*H,'w':W,'h':H},'rotated':False,'trimmed':False,'spriteSourceSize':{'x':0,'y':0,'w':W,'h':H},'sourceSize':{'w':W,'h':H},'anchor':{'x':anchor[0]/W,'y':anchor[1]/H}}
atlas.save(p/'atlas.png',optimize=True)
for n,f in frames.items():
 q=f['frame'];assert atlas.crop((q['x'],q['y'],q['x']+W,q['y']+H)).tobytes()==Image.open(out/(n+'.png')).tobytes()
(p/'atlas.json').write_text(json.dumps({'frames':frames,'meta':{'image':'atlas.png','format':'RGBA8888','size':{'w':W*5,'h':H*8},'scale':'1'}},indent=2)+'\n')
sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
manifest={'id':'ANIM-001','status':'ART_APPROVED_ENGINE_PENDING','directions':dirs,'cell':[W,H],'foot_anchor':list(anchor),'source_size':list(im.size),'source_sha256':sha(p/'source.png'),'atlas_sha256':sha(p/'atlas.png'),'sequence':{'enter':[0,1,2],'hold':[2,3],'exit':[1,4,0],'suggested_frame_ms':[120,120,180,180,120]},'frames':{n:sha(out/(n+'.png')) for n in frames},'note':'All eight views independently drawn. Source approved as art, not verified against C07 exact proportions, tool/gear layers or actual engine playback. No changes to existing assets.'}
(p/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('40 frames, exact atlas extraction verified',manifest['source_sha256'],manifest['atlas_sha256'])
