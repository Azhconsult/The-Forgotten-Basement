from pathlib import Path
from PIL import Image,ImageFilter,ImageEnhance
import numpy as np
from scipy.ndimage import label,binary_fill_holes
import json,hashlib
p=Path(__file__).parent
names=['N','NE','E','SE','S','SW','W','NW']; modes=['stand','walk','paw','bite','death']; cell=(128,112); pivot=(64,82)
# Remove disconnected fragments from neighboring rows, retain a small antialias fringe.
def extract(im,idx,frame,mode):
 w,h=im.size; row=idx//4 if mode=='stand' else idx; col=idx%4 if mode=='stand' else frame; rows=2 if mode=='stand' else 8
 x0=col*w//4; x1=(col+1)*w//4; y0=row*h//rows; y1=(row+1)*h//rows
 a=np.array(im.crop((x0,y0,x1,y1))); mask=a[:,:,3]>55; labels,n=label(mask); counts=np.bincount(labels.ravel());counts[0]=0; m=labels==counts.argmax(); m=binary_fill_holes(m); a[:,:,3]=np.where(m,255,0); im=Image.fromarray(a); return im,im.getbbox()
# Match silhouette size across separate source sheets; pixel grid 2px at runtime.
atlas=Image.new('RGBA',(128*8,112*17)); refs={}; records=[]
for mi,mode in enumerate(modes):
 im=Image.open(p/f'wolf-{mode}-source.png').convert('RGBA'); count=1 if mode=='stand' else 4
 for i,name in enumerate(names):
  _,b=extract(im,i,0,mode); bw,bh=b[2]-b[0],b[3]-b[1]
  if mode=='stand': scale=.23; refs[i]=(bw*scale,bh*scale)
  else: scale=min(refs[i][0]/bw,refs[i][1]/bh)
  # Stable body origin within each row, independent of extended muzzle or paw.
  ax=(b[0]+b[2])/2; ay=b[3]-3
  for f in range(count):
   src,bb=extract(im,i,f,mode); cut=src.crop(bb); sw=max(1,round(cut.width*scale/2)); sh=max(1,round(cut.height*scale/2)); low=cut.resize((sw,sh),Image.Resampling.LANCZOS)
   al=low.getchannel('A').point(lambda a:255 if a>=115 else 0)
   rgb=ImageEnhance.Contrast(low.convert('RGB')).enhance(1.13).quantize(colors=36,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).convert('RGBA'); rgb.putalpha(al)
   # Dark one-pixel silhouette contour, like hero sprite. Keep alpha hard-edged.
   pad=Image.new('RGBA',(sw+2,sh+2)); pad.alpha_composite(rgb,(1,1)); a=pad.getchannel('A'); outline=Image.new('RGBA',pad.size,(30,23,22,255));outline.putalpha(a.filter(ImageFilter.MaxFilter(3)));outline.alpha_composite(pad); out=outline.resize((2*outline.width,2*outline.height),Image.Resampling.NEAREST)
   dx=round((pivot[0]+(bb[0]-ax)*scale-2)/2)*2; dy=round((pivot[1]+(bb[1]-ay)*scale-2)/2)*2
   if dx<0 or dy<0 or dx+out.width>128 or dy+out.height>112: raise ValueError((mode,name,f,dx,dy,out.size))
   row=0 if mi==0 else 1+(mi-1)*4+f; atlas.alpha_composite(out,(i*128+dx,row*112+dy));records.append({'mode':mode,'direction':name,'frame':f,'cell':[i,row],'bounds':[dx,dy,dx+out.width,dy+out.height]})
atlas.save(p/'wolf-animation-atlas.png',optimize=True)
(p/'wolf-art-manifest.json').write_text(json.dumps({'version':'5.6.3','cell':cell,'pivot':pivot,'directions':names,'atlas':'wolf-animation-atlas.png','frames':records,'sources':{m:hashlib.sha256((p/f'wolf-{m}-source.png').read_bytes()).hexdigest() for m in modes},'note':'Original generated sheets; 2 px grid, palette reduction and dark contour. Idle uses standing, hurt uses brief attack crouch frame and flash.'},indent=2))
