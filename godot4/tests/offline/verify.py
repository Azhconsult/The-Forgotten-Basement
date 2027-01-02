"""Run from the root of a full checkout: python godot4/tests/offline/verify.py"""
import hashlib,json,pathlib,re,struct,zipfile
from pathlib import Path
art=Path("docs/development/art-h3")
def sha(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()
pngs=sorted(art.glob('*.png'))
assert len(pngs)==12
for f in pngs:
    assert sha(f) in f.with_suffix('.md').read_text(encoding="utf-8")
sets=json.loads(Path("docs/fantasy/data/sets-draft.json").read_text(encoding='utf-8'))['sets']
g=Path('godot4')
meta=json.loads((g/'models/elements.json').read_text(encoding='utf-8'))
assert len(meta['cells'])==20
assert {tuple(c['cell']) for c in meta['cells']}=={(x*256,y*256,256,256) for x in range(5) for y in range(4)}
for key, dims in [('source',(1402,1122)),('atlas',(1280,1024))]:
    header=(g/'models'/meta[key]).read_bytes()[:26]
    assert header[:4]==b'\x89PNG' and struct.unpack('>II',header[16:24])==dims and header[25]==6
assert sha(g/'models/Elements.png')==sha(g/'assets/Elements.png')
print("RGBA source + 20 sprites + staged atlas OK")
src=(g/"src/sets.gd").read_text(encoding="utf-8")
for name,values in [('NAMES',[s['form'] for s in sets]),('MEMBERS',[s['memberItemIds'] for s in sets])]:
    assert json.loads(re.search('const '+name+' := (.*)',src)[1])[1:]==values
heroes=json.loads(re.search('const HEROES := (.*)',(g/'src/rig.gd').read_text())[1])
assert len(set(heroes))==22
for name in heroes+['Regalia']:
    binary=(g/'models'/(name+'.glb')).read_bytes()
    assert binary[:4]==b'glTF' and struct.unpack_from('<I',binary,8)[0]==len(binary)
    doc=json.loads(binary[20:20+struct.unpack_from('<I',binary,12)[0]])
    assert (g/'models'/(name+'.blend')).stat().st_size>10000
    if name=='Regalia':
        parts={n['name'] for n in doc['nodes']}
        assert parts=={'S%d_%s'%(i,j) for i in range(1,10) for j in ('Tunic','Tails','Arm1','Arm-1','Head')}
    else:
        assert name+'_Locomotion' in [a['name'] for a in doc['animations']]
print('12/12 masters; R-008; 22 GLBs; 45 modules OK')
archive=g/'out/Casemates-Godot4-win64.zip'
if archive.exists():
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        assert set(z.namelist())=={'Casemates.exe','Controls.txt','Godot-Licenses.txt','Performance.cmd','Reference.cmd'}
        binary=z.read('Casemates.exe')
        assert binary[:2]==b'MZ' and binary[-4:]==b'GDPC'
        pe=struct.unpack_from('<I',binary,60)[0]
        assert binary[pe:pe+6]==b'PE\x00\x00\x64\x86'
        pos=len(binary)-12-struct.unpack_from('<Q',binary,len(binary)-12)[0]
        assert binary[pos:pos+4]==b'GDPC'
        print('Win64 PE + PCK + ZIP OK',sha(archive))
