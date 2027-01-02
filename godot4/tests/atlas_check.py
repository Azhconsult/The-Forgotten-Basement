from pathlib import Path
import hashlib,json
from PIL import Image
g=Path(__file__).resolve().parents[1]
book=json.loads((g/'frames/book.json').read_text())
def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()
assert book['schema']==1 and len(book['samples'])==22
total=0
for name,item in book['samples'].items():
    path=g/'frames'/(name+'.png')
    assert item['png']==sha(path) and item['sha256']==sha(g/'models'/(name+'.glb'))
    im=Image.open(path)
    w,h=item['cell']
    assert im.mode=='RGBA' and im.size==(8*w,17*h)
    px,py=item['pivot']
    assert 0<px<w and 0<py<h
    frames=set()
    for row in range(17):
        dirs=set()
        for col in range(8):
            cell=im.crop((w*col,h*row,w*(col+1),h*(row+1)))
            l,t,r,b=cell.getchannel('A').getbbox()
            assert min(l,t,w-r,h-b)>=2,(name,row,col)
            dirs.add(hashlib.sha256(cell.tobytes()).digest())
            total+=1
        assert len(dirs)==8
        frames.add(tuple(sorted(dirs)))
    assert len(frames)==17,name
print('OK',len(book['samples']),'bodies, directions, pivots, source hashes, distinct rows, padded RGBA frames',total)
