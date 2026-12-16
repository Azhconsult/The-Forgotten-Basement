from pathlib import Path
from PIL import Image
import numpy as np, json, shutil
P=Path(__file__).parent
src=P/'source.png'
im=Image.open(src).convert('RGBA'); atlas=Image.new('RGBA',(768,768)); frames=[]
for j in range(4):
 for i in range(4):
  tile=im.crop((round(i*im.width/4),round(j*im.height/4),round((i+1)*im.width/4),round((j+1)*im.height/4)))
  a=np.array(tile); alpha=a[:,:,3]; ys,xs=np.where(alpha>25); assert len(xs)>5000 and not any((alpha[0]>25,alpha[-1]>25,alpha[:,0]>25,alpha[:,-1]>25)[k].any() for k in range(4))
  box=(max(0,int(xs.min())-2),max(0,int(ys.min())-2),min(tile.width,int(xs.max())+3),min(tile.height,int(ys.max())+3))
  crop=tile.crop(box); crop=crop.resize((round(crop.width*.6),round(crop.height*.6)),Image.Resampling.LANCZOS)
  cell=Image.new('RGBA',(192,192)); cell.alpha_composite(crop,((192-crop.width)//2,184-crop.height)); atlas.alpha_composite(cell,(i*192,j*192)); n=j*4+i
  frames.append({'index':n,'direction':['S','SW','W','NW','N','NE','E','SE'][n//2],'phase':n%2,'x':i*192,'y':j*192,'w':192,'h':192,'origin':[96,184]})
  (P/'frames').mkdir(exist_ok=True);cell.save(P/'frames'/f'{n:02}.png')
atlas.save(P/'atlas.png',optimize=True)
(P/'manifest.json').write_text(json.dumps({'status':'UNAPPROVED_POC','cell':192,'frames':frames,'walkPhases':2,'origin':[96,184],'idleRollThrow':'programmatic prototype'},indent=2))
