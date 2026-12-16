"""Deterministic original temporary environment candidates; no existing art is overwritten."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import random, math, hashlib, json
import numpy as np
R=Path(__file__).parent/'environment'; R.mkdir(exist_ok=True)
rng=random.Random(31003)
def noisy(im,seed,amp=8):
 a=np.array(im).astype(np.int16); noise=np.random.default_rng(seed).normal(0,amp,(a.shape[0],a.shape[1],1)); a[:,:,:3]=np.clip(a[:,:,:3]+noise,0,255); return Image.fromarray(a.astype('uint8'),'RGBA')
def poly(d,pts,fill,edge=(25,28,23,255),w=2):d.polygon(pts,fill=fill); d.line(pts+[pts[0]],fill=edge,width=w,joint='curve')
def save(im,name):im.save(R/(name+'.png'),optimize=True)
# Seamless floor: toroidal multiscale noise, separate detail decals; no seams at repeat edges.
N=128; ar=np.zeros((N,N,4),dtype=np.uint8)
y,x=np.mgrid[0:N,0:N]; base= np.sin(x*2*np.pi/N)*3+np.cos(y*2*np.pi/N)*3+np.sin((x+y)*6*np.pi/N)*3+np.cos((x-2*y)*4*np.pi/N)*4
base+=np.random.default_rng(42).normal(0,4,(N,N));
for j,b in enumerate([58,54,43]): ar[:,:,j]=np.clip(b+base,0,255)
ar[:,:,3]=255; save(Image.fromarray(ar,'RGBA'),'floor-earth')
# Horizontal wall module, top cap + shaded masonry face. Draw beyond boundaries for repeat.
im=Image.new('RGBA',(128,96));d=ImageDraw.Draw(im);d.rectangle((0,20,127,95),fill=(34,34,29,255))
for row in range(3):
 yy=23+row*24
 for col in range(-1,5):
  xx=col*36+(18 if row%2 else 0); c=rng.randrange(49,77); pts=[(xx+1,yy+1),(xx+31,yy),(xx+35,yy+5),(xx+34,yy+20),(xx+5,yy+22),(xx,yy+17)]; poly(d,pts,(c,c+1,c-6,255)); d.line(pts[:3],fill=(c+27,c+25,c+13,255),width=2)
for xx in range(-12,140,32):
 c=rng.randrange(77,99); poly(d,[(xx,8),(xx+29,6),(xx+32,11),(xx+30,22),(xx+1,24)],(c,c+2,c-9,255));d.line([(xx+2,9),(xx+27,8)],fill=(c+22,c+20,c+10,255),width=2)
save(noisy(im,1,6),'wall-horizontal')
# Door frame and separate locked grate. Transparent opening and standardized 96 px passage.
im=Image.new('RGBA',(160,112));d=ImageDraw.Draw(im)
for side in [0,1]:
 x0=0 if side==0 else 128
 for y0 in range(28,108,20):
  c=rng.randrange(58,85); poly(d,[(x0+2,y0),(x0+29,y0-2),(x0+31,y0+16),(x0+3,y0+18)],(c,c+1,c-8,255));d.line([(x0+4,y0+1),(x0+27,y0)],fill=(c+25,c+25,c+10,255),width=2)
for k in range(9):
 a=math.pi+k*math.pi/9;b=math.pi+(k+1)*math.pi/9
 # elliptical voussoirs around the opening
 pts=[(round(80+rx*math.cos(t)),round(48+ry*math.sin(t))) for rx,ry,t in [(78,44,a),(78,44,b),(48,24,b),(48,24,a)]];c=rng.randrange(68,95);poly(d,pts,(c,c+1,c-9,255))
save(noisy(im,2,6),'door-frame')
im=Image.new('RGBA',(96,76));d=ImageDraw.Draw(im)
for xx in range(5,96,12):
 d.rounded_rectangle((xx,0,xx+5,75),radius=2,fill=(60,64,61,255),outline=(24,26,24,255));d.line((xx+1,2,xx+1,72),fill=(116,120,105,255),width=1)
for yy in [14,56]:d.rectangle((0,yy,95,yy+5),fill=(65,67,61,255),outline=(31,32,28,255))
save(noisy(im,3,4),'door-grate')
# Boss seal and portal. Separate sprite, no external labels.
im=Image.new('RGBA',(128,96));d=ImageDraw.Draw(im);d.ellipse((4,26,124,91),fill=(38,38,31,255),outline=(108,97,66,255),width=3);d.ellipse((13,32,115,85),outline=(132,114,64,255),width=2)
for i in range(8):
 a=i*math.pi/4;x=64+47*math.cos(a);y=58+23*math.sin(a);d.line((x-4,y,x+4,y),fill=(164,125,55,255),width=2)
poly(d,[(64,36),(83,58),(64,78),(45,58)],(59,50,33,255),(159,113,45,255));save(noisy(im,4,5),'boss-seal')
# Portal with layered translucent magic; avoid opaque background.
im=Image.new('RGBA',(128,144)); glow=Image.new('RGBA',im.size);g=ImageDraw.Draw(glow);g.ellipse((24,12,104,121),fill=(55,174,157,150));g.ellipse((12,105,116,137),fill=(67,188,163,105));im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(10)));d=ImageDraw.Draw(im)
for i in range(13):
 a=math.pi+i*math.pi/12;x=64+48*math.cos(a);y=73+60*math.sin(a);pts=[(x-8,y-8),(x+8,y-7),(x+10,y+6),(x-7,y+9)];c=rng.randrange(62,92);poly(d,pts,(c,c+3,c-5,255))
for x in [16,104]:d.rounded_rectangle((x-8,68,x+8,119),radius=3,fill=(65,70,62,255),outline=(32,34,29,255),width=2)
d.ellipse((18,111,110,139),outline=(104,115,87,255),width=3);d.arc((29,21,99,124),20,345,fill=(104,220,186,225),width=4);d.arc((38,34,90,116),100,380,fill=(72,180,158,180),width=3);save(im,'exit-portal')
# Clay pot, intact and shards.
im=Image.new('RGBA',(64,72));d=ImageDraw.Draw(im);poly(d,[(17,19),(45,19),(51,33),(48,53),(41,63),(23,63),(15,53),(12,33)],(114,76,46,255));d.ellipse((15,13,48,29),fill=(146,103,63,255),outline=(46,34,22,255),width=2);d.ellipse((21,16,42,23),fill=(40,30,22,255));d.arc((15,24,45,58),80,255,fill=(174,118,69,255),width=3);d.arc((18,40,47,63),0,100,fill=(65,42,25,255),width=3);save(noisy(im,5,6),'pot-intact')
im=Image.new('RGBA',(64,72));d=ImageDraw.Draw(im)
for pts in [[(8,50),(20,38),(30,52),(19,59)],[(35,42),(48,40),(54,53),(41,57)],[(26,58),(38,49),(39,64)]]:poly(d,pts,(127,80,48,255),(54,35,22,255));save(noisy(im,6,6),'pot-broken')
# Root obstacle: winding independent shadowless world sprite.
im=Image.new('RGBA',(96,96));d=ImageDraw.Draw(im)
for k in range(12):
 a=k*2*math.pi/12; x=48+36*math.cos(a);y=58+25*math.sin(a);points=[(48,55),(48+17*math.cos(a+0.2),57+10*math.sin(a+0.2)),(x,y)];d.line(points,fill=(40,31,20,255),width=9,joint='curve');d.line(points,fill=(86,64,38,255),width=5,joint='curve')
poly(d,[(28,56),(26,26),(38,15),(60,19),(70,33),(67,59),(52,72),(35,68)],(82,60,37,255));d.ellipse((28,18,66,39),fill=(125,92,55,255),outline=(47,35,21,255),width=3);d.ellipse((36,23,58,34),outline=(76,54,30,255),width=2);save(noisy(im,7,7),'root-intact')
# Attack effects, 128px ground-aligned telegraphs.
for name,color in [('telegraph-slam',(232,118,44)),('telegraph-roots',(189,99,39)),('telegraph-charge',(244,157,57))]:
 im=Image.new('RGBA',(128,128));d=ImageDraw.Draw(im);d.ellipse((5,5,122,122),fill=(*color,35),outline=(*color,220),width=3);d.ellipse((11,11,116,116),outline=(*color,110),width=2);save(im,name)
manifest={'status':'TECHNICAL_ART_CANDIDATES_NOT_APPROVED','files':{p.name:{'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'size':list(Image.open(p).size)} for p in sorted(R.glob('*.png'))}}
(R/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(len(manifest['files']),'environment and FX sprites')
