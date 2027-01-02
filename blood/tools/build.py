"""Build a file:// distribution. Blood 0.0.30, Clang/LLD 19, Python 3, Go."""
import base64, json, os, re, shutil, subprocess, sys, zipfile
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
out=Path('dist/Goldvale')
out.mkdir(exist_ok=True,parents=True)
db=json.loads(Path('assets/book.json').read_text())
if '--compile' in sys.argv:
    subprocess.run(['blood','build','--target','wasm32','--emit','cdylib','-o','web/core.wasm'],check=True)
# The bank ratings are labels only. They do not change H6 reward probabilities.
bank={}
for src in ['items-draft','items-expansion-draft','room-pool-expansion-items']:
    for key,rows in json.loads(Path('../docs/fantasy/data/'+src+'.json').read_text()).items():
        if key in ('items','permanent'):
            for row in rows: bank[row['id']]=row.get('rarity')
catalog=[]
for file in ('relics','elements'):
    catalog.extend(x['id'] for x in json.loads(Path('../godot4/models/'+file+'.json').read_text())['cells'] if x['cell'][1]==0 or file=='relics')
db['quality']=[bank.get(k) for k in catalog+['IT-016']]
assert len(db['quality'])==18
constants=dict((k,int(v)) for k,v in re.findall(r'priv const (\w+): u64 = (\d+)',Path('main.blood').read_text()))
# Static projection of the H8.1 map metadata into the numeric simulation ABI.
ids=dict(door=1,mentor=2,captain=3,well=4,rest=4,lesson=5,gather=6,farmer=7,mill=8,coil=9,gardener=10,garden=11,test=12,cache=13,store=14,miner=15,guard=16,hint=17,watch=18,scout=19,forge=20,smith=21,bench=22,buy=23,sell=24,bombshop=25,herbs=26,prison=27)
ids.update({key:100+i for i,key in enumerate(db['facts'])})
ids.update({key:120+i for i,key in enumerate(db['jobs'])})
ids.update(ratmir=121,archive=125,drill=28)
tables={}
for area,z in db['zones'].items():
    a=10000+int(area)*2000
    tables[a]=[len(z[k]) for k in ('blocks','points','enemies')]
    assert len(z['blocks'])<238 and len(z['points'])<=32 and len(z['enemies'])<=20
    tables[a+10]=sum(z['blocks'],[])
    tables[a+1200]=sum(([ids[k],x,y,dest,r] for k,_,x,y,dest,r in z['points']),[])
    tables[a+1400]=sum(([k,x,y,{'6/24/8':2,'7/22/-14':1}.get(tag,0)] for k,x,y,tag in z['enemies']),[])
for i,row in enumerate(db['types']):
    tables[68000+i*16+1]=row[1:11]+[int(i in group) for group in ((3,6,7,19,25),(7,10,14,15,19,25),(2,3,4,5,6,11,16,20,21,24))]
for i,row in enumerate(db['traits']): tables[69000+3*i]=row[2:4]+[db['metres'][i]]
for i,row in enumerate(db['jobs'].values()): tables[69500+3*i]=([list(db['facts']).index(k) for k in row[2]]+[-1]*3)[:3]
for i,(pack,layout) in enumerate(zip(db['packs'],db['layouts'])):
    a=70000+100*i
    tables[a]=[len(pack),len(layout)]
    tables[a+2]=sum(( [dict(W=10,F=19,G=12)[key],(x-480)/40,(y-270)/30.2] for key,(x,y) in zip(pack,db['places'])),[])
    tables[a+32]=sum(([(x-480)/40,(y-270)/30.2,kind] for x,y,kind in layout),[])
def js(v): return json.dumps(v,ensure_ascii=False,separators=(',',':'))
core=base64.b64encode(Path('web/core.wasm').read_bytes()).decode()
(out/'data.js').write_text(f'const K={js(constants)},book={js(db)},tables={js(tables)},binary="{core}";',encoding='utf8')
for f in Path('web').glob('*'):
    if f.suffix in ('.js','.html'): shutil.copyfile(f,out/f.name)
if '--quick' in sys.argv: sys.exit()
art=out/'art'
art.mkdir(exist_ok=True)
for f in list(Path('assets').glob('*.webp'))+list(Path('assets').glob('*.png')):
    shutil.copyfile(f,art/f.name)
for folder,names in [('../godot4/kingdom/art','edges props grove town folk brass trade'),('../godot4/models','Relics Elements Decoy Seals'),('../migration/art/casemates/sprites','stone urn crystals jar coin secret'),('../migration/art/casemates/thresholds/frames','stairs')]:
    for name in names.split(): shutil.copy(Path(folder)/(name+'.png'),art)
if '--zip' in sys.argv:
    subprocess.run(['go','build','-trimpath','-ldflags=-s -w -H=windowsgui','-o',str(out/'Goldvale.exe'),'tools/launch.go'],env=dict(os.environ,GOOS='windows',GOARCH='amd64',CGO_ENABLED='0'),check=True)
    shutil.copyfile('README.md',out/'README.txt')
    with zipfile.ZipFile('dist/Goldvale-B1-Win64.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
        for f in sorted(out.rglob('*')):
            if f.is_file(): archive.write(f,f.relative_to(out.parent))
