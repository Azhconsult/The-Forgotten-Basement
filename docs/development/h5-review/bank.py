"""Rebuild the offline index from design data, in-game names and actual atlases."""
import re, json, base64
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parents[2]
game=root/'godot4'
data=root/'docs/fantasy/data'
def read(path):
    return json.loads(path.read_text(encoding='utf-8'))
def gd(script,key):
    s=(game/'src'/f'{script}.gd').read_text(encoding='utf-8')
    i=s.index('const '+key+' := ')+len('const '+key+' := ')
    return json.JSONDecoder().raw_decode(s[i:])[0]
bank={}
for file in ['items-draft','items-expansion-draft','room-pool-expansion-items','trinkets-consumables-draft']:
    for key,rows in read(data/(file+'.json')).items():
        if key not in ('items','permanent','trinkets','potions','runes'): continue
        for row in rows:
            assert row['id'] not in bank
            bank[row['id']]=row
assert len(bank)==len(set(r['name'] for r in bank.values()))==378
# Reviewed subset of unconditional numerical changes to base hero stats.
# Exclude status durations, pets, situational and trajectory modifiers.
stats={
'Урон':([16,31,109,152,183],[1,42]),
'Темп бросков':([32,76,85,110,184],[2]),
'Ходьба':([11,81,91,170],[4,41]),
'Здоровье':([12,88],[]),
'Мана':([36,111],[]),
'Скорость снаряда':([4,8,72,98,151],[5,45]),
'Дальность':([3,33,66,69,83,99,116,153,240],[3,46,76]),
'Критический удар':([73,115,157],[7,47]),
'Радиус попадания':([28,97],[6]),
'Крит и скорость':([186],[])}
traits={f'{kind}-{n:03d}':label for label,pair in stats.items() for kind,nums in zip(['IT','TR'],pair) for n in nums}
assert traits.keys()<=bank.keys()
ids=gd('relics','IDS')
assert [c['id'] for c in read(game/'models/relics.json')['cells']]==ids
assert not (set(ids[8:])&traits.keys()) and set(ids[:8])<=traits.keys()
assert [bank[i]['name'] for i in ids]==gd('relics','NAMES')
live={}
for j,i in enumerate(ids):
    live[i]=[j,'N  ·  '+'123456789QWE'[j],gd('relics','DETAIL')[j],gd('relics','STORY')[j]]
for j,i in enumerate(gd('infusion','ITEMS')):
    if i=='LAB-POWDER':continue
    assert bank[i]['name']==gd('infusion','NAMES')[j]
    live[i]=[12+j,'B  ·  '+str(j+1),gd('infusion','HELP')[j],'']
assert len(live)==16
def item(i):
    r=bank[i]
    return dict(id=i,n=r['name'],d=r.get('designEffect',r.get('effect')),t=traits.get(i,''),l=live.get(i))
out=game/'out/H5-Bank.html'
out.parent.mkdir(exist_ok=True)
html=(here/'bank.template').read_text(encoding='utf-8')
for atlas in ['Relics','Elements']:
    raw=(game/'models'/(atlas+'.png')).read_bytes()
    html=html.replace('@'+atlas+'@',base64.b64encode(raw).decode('ascii'))
rows=[item(i) for i in sorted(bank,key=lambda i:(live.get(i,[99])[0],not i in traits,i))]
out.write_text(html.replace('@DATA@',json.dumps(rows,ensure_ascii=False).replace('</','<\\/')),encoding='utf-8')
print(len(rows),'unique items /',len(live),'playable /',len(traits),'stats',sum(k.startswith('IT') for k in traits),'IT')
