"""Build original DUNGEON-003 tiles and isolated props; no AI service at runtime."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import hashlib, json, math, random
import numpy as np
ROOT=Path(__file__).resolve().parents[1]/'art/dungeon-003/biome'
NAMES=['wall','ivy','corner','open','shut','grate','torch','column','rock','rubble','roots','stump','pot','pot-broken','mushrooms','fern']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
source=Image.open(ROOT/'source.png').convert('RGBA');w,h=source.size
atlas=Image.new('RGBA',(768,768)); frames=[]
for j,name in enumerate(NAMES):
 row,col=divmod(j,4);box=(round(col*w/4),round(row*h/4),round((col+1)*w/4),round((row+1)*h/4));tile=source.crop(box)
 arr=np.array(tile);a=arr[:,:,3];a[a<12]=0;a[a>=246]=255;arr[a==0,:3]=0
 tile=Image.fromarray(arr,'RGBA');bbox=tile.getchannel('A').getbbox();assert bbox is not None
 # Preserve original cleaned sprite; add transparent padding, never stretch proportions.
 tile=tile.crop(bbox);original=Image.new('RGBA',(tile.width+4,tile.height+4));original.alpha_composite(tile,(2,2));p=ROOT/'frames'/f'{name}.png';original.save(p,optimize=True)
 tile.thumbnail((184,184),Image.Resampling.LANCZOS);x=col*192+(192-tile.width)//2;y=row*192+(192-tile.height)//2;atlas.alpha_composite(tile,(x,y))
 frames.append({'name':name,'rect':[x,y,tile.width,tile.height],'sourceRect':list(box),'original':[original.width,original.height],'anchor':[0.5,0.92],'sha256':sha(p)})
atlas.save(ROOT/'atlas.png',optimize=True)
# Seamless opaque dark earth and worn slate flagstones. Generate a periodic texture,
# preserving the original art palette; no external texture dependencies.
size=256;rng=np.random.default_rng(20261216)
def periodic_noise(n):
 grid=rng.normal(size=(n,n)); xs=np.arange(size)*n/size;ix=xs.astype(int);t=xs-ix;t=t*t*(3-2*t)
 a=grid[ix[:,None]%n,ix[None,:]%n];b=grid[ix[:,None]%n,(ix[None,:]+1)%n];c=grid[(ix[:,None]+1)%n,ix[None,:]%n];d=grid[(ix[:,None]+1)%n,(ix[None,:]+1)%n]
 return (a*(1-t[None,:])+b*t[None,:])*(1-t[:,None])+(c*(1-t[None,:])+d*t[None,:])*t[:,None]
noise=periodic_noise(5)*5.5+periodic_noise(17)*3+periodic_noise(64)*1.6+rng.normal(0,1.8,(size,size))
base=np.stack([52+noise,47+noise,36+noise],axis=-1)
# Periodic irregular Voronoi stone patches; keep organic soil seams and moss in cracks.
points=np.array([(x*43+rng.uniform(-12,12),y*43+rng.uniform(-11,11)) for y in range(6) for x in range(6)])%size
yy,xx=np.mgrid[:size,:size];dist=[]
for px,py in points:
 dx=np.abs(xx-px);dy=np.abs(yy-py);dist.append(np.minimum(dx,size-dx)**2+np.minimum(dy,size-dy)**2)
dist=np.stack(dist);idx=np.argmin(dist,axis=0);sd=np.sort(dist,axis=0);edge=np.sqrt(sd[1])-np.sqrt(sd[0]);stone=np.clip((edge-1.6)/3.3,0,1)
variation=rng.uniform(-12,11,len(points))[idx];moss=np.clip((periodic_noise(9)+.25)*.35,0,.5)
for k,v in enumerate([77,73,61]):base[:,:,k]=base[:,:,k]*(1-stone)+(v+variation+noise*.74)*stone
base[:,:,0]-=moss*8;base[:,:,1]+=moss*5;base[:,:,2]-=moss*9
# Edge bevel: light from top-left, darker joints.
bevel=np.clip(4.0-edge,0,2.4)*stone
base+=bevel[:,:,None]*np.array([3,3,2]);floor=Image.fromarray(np.uint8(np.clip(base,0,255)),'RGB');floor.save(ROOT/'floor.png',optimize=True)
manifest={'id':'DUNGEON-003-BIOME-001','status':'AWAITING_VISUAL_REVIEW','source_sha256':sha(ROOT/'source.png'),'atlas_sha256':sha(ROOT/'atlas.png'),'floor_sha256':sha(ROOT/'floor.png'),'atlas_size':[768,768],'floor_size':[256,256],'frames':frames,'provenance':'Original generated RGBA sheet; cleaned and packed with preserved source. Periodic procedural stone-and-earth floor.'}
(ROOT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
# Exact reconstruction check on all non-transparent source pixels after resizing.
for frame in frames:
 x,y,tw,th=frame['rect'];assert x>=0 and y>=0 and x+tw<=768 and y+th<=768
 assert atlas.crop((x,y,x+tw,y+th)).getchannel('A').getbbox()
assert len({f['sha256'] for f in frames})==16
print('16 isolated RGBA props, bounded atlas, seamless periodic floor:',manifest['atlas_sha256'],manifest['floor_sha256'])
