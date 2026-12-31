"""Assemble the optional offline guide after tests/offline/alchemy.sh."""
import base64,csv,json,re
from pathlib import Path
root = Path(__file__).resolve().parent
game = root.parents[2]/'godot4'
def b64(p):
    return base64.b64encode(p.read_bytes()).decode()
def rows(file):
    with (root/file).open(encoding='utf-8') as f:
        result=list(csv.DictReader(f))
    assert [int(x['mask']) for x in result]==list(range(32))
    return result
src=(game/'src/infusion.gd').read_text(encoding='utf-8')
def field(key):
    return json.loads(re.search('const '+key+r' := (\[.*?\])',src,re.S)[1])
names={'FIRE':1,'ICE':2,'BOMB':4,'VENOM':8,'HEX':16}
pairs=[sum(names[s] for s in pair.split('|')) for pair in re.search(r'const PAIRS := \[(.*?)\]',src)[1].split(',')]
data={key:field(key) for key in ['NAMES','SHORT','HELP','TITLE','RESULT']}
data.update(pairs=pairs,normal=rows('classic.csv'),hard=rows('veteran.csv'))
guide=(root/'guide.template').read_text(encoding='utf-8')
for key,value in [('DATA',json.dumps(data,ensure_ascii=False)),('ATLAS',b64(game/'models/Elements.png')),('FILM',b64(game/'out/review/alchemy.mp4'))]:
    guide=guide.replace('@@'+key+'@@',value)
(game/'out/H4-Guide.html').write_text(guide,encoding='utf-8')
