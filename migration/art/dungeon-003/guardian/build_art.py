from pathlib import Path
from PIL import Image, ImageDraw
import json, hashlib, shutil, sys
root=Path(__file__).parent
src=root/'root-guardian-source.png'
if not src.exists(): shutil.copyfile(sys.argv[1],src)
img=Image.open(src).convert('RGBA'); assert img.size==(1774,887)
xs=[0,227,451,669,888,1106,1324,1546,1774]; ys=[0,221,458,696,887]
dirs=['s','sw','w','nw','n','ne','e','se']; poses=['idle','windup','slam','fallen']
frames=root/'frames'; frames.mkdir(exist_ok=True)
atlas=Image.new('RGBA',(2048,1024)); manifest={'id':'BOSS-001-root-guardian','status':'ART_CANDIDATE_NOT_APPROVED','sourceSize':list(img.size),'frameSize':[256,256],'anchor':[128,224],'directionOrder':dirs,'poses':poses,'frames':{},'limitations':['Four distinct authored poses per direction; no dedicated walk, multi-frame attack or death cycle yet.','All images require in-engine visual acceptance.']}
for row,pose in enumerate(poses):
 for col,direction in enumerate(dirs):
  tile=img.crop((xs[col],ys[row],xs[col+1],ys[row+1])); mask=tile.getchannel('A').point(lambda a: 0 if a<32 else a); tile.putalpha(mask); bbox=mask.getbbox(); assert bbox
  tile=tile.crop(bbox); assert tile.width<=250 and tile.height<=218,(pose,direction,tile.size)
  frame=Image.new('RGBA',(256,256)); frame.alpha_composite(tile,(128-tile.width//2,224-tile.height))
  a=frame.getchannel('A'); b=a.getbbox(); assert b[0]>0 and b[1]>0 and b[2]<256 and b[3]<256
  name=f'{pose}-{direction}'; path=frames/(name+'.png'); frame.save(path,optimize=True)
  atlas.alpha_composite(frame,(col*256,row*256)); manifest['frames'][name]={'frame':{'x':col*256,'y':row*256,'w':256,'h':256},'rotated':False,'trimmed':False,'spriteSourceSize':{'x':0,'y':0,'w':256,'h':256},'sourceSize':{'w':256,'h':256},'anchor':{'x':0.5,'y':0.875},'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
atlas.save(root/'root-guardian-atlas.png',optimize=True)
manifest['meta']={'image':'root-guardian-atlas.png','size':{'w':2048,'h':1024},'scale':'1'}
manifest['sha256']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [src,root/'root-guardian-atlas.png']}
(root/'root-guardian-atlas.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
for name, data in manifest['frames'].items():
 r=data['frame']; a=atlas.crop((r['x'],r['y'],r['x']+256,r['y']+256)); b=Image.open(frames/(name+'.png')).convert('RGBA'); assert a.tobytes()==b.tobytes()
assert len({d['sha256'] for d in manifest['frames'].values()})==32
print('PASS: 32 unique RGBA frames, 32 atlas pixel-exact checks, safe margins, shared anchor.')
# Review contact sheet, not a game asset.
review=Image.new('RGB',(1024,512),(35,40,37)); scaled=atlas.resize((1024,512),Image.Resampling.LANCZOS); review.paste(scaled,(0,0),scaled); review.save(root/'qa.jpg',quality=92)
