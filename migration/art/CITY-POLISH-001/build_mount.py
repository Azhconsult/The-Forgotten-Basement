from PIL import Image
from pathlib import Path
p=Path(__file__).resolve().parent
im=Image.open(p/'mount-source.png').convert('RGBA')
atlas=Image.new('RGBA',(640,528))
for j,(y0,y1) in enumerate([(0,355),(355,685),(685,1086)]):
 for i in range(4):
  a=im.crop((i*362,y0,(i+1)*362,y1))
  box=a.getchannel('A').point(lambda x:255 if x>32 else 0).getbbox()
  a=a.crop(box)
  a=a.resize((round(a.width*.46),round(a.height*.46)),Image.Resampling.LANCZOS)
  atlas.alpha_composite(a,(i*160+(160-a.width)//2,j*176+170-a.height))
atlas.save(p/'mount-atlas.png',optimize=True)
