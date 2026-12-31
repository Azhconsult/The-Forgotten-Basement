"""Rebuild the offline index from design data, in-game names and actual atlases."""
import re, json, base64, sys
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
descent='--descent' in sys.argv
if descent:
    extra=gd('descent','BRACERS')
    assert bank[extra]['name']=='Медные наручи'
    live[extra]=[17,'Только в забеге','Складываются с кольцом и медальоном.','']
    for code in gd('descent','GUARD_SET'):
        live[code][3]='Страж рубежей · Соберите сапоги, жилет и наручи.'
def item(i):
    r=bank[i]
    return dict(id=i,n=r['name'],d=r.get('designEffect',r.get('effect')),t=traits.get(i,''),l=live.get(i))
out=game/'out'/('H6-Bank.html' if descent else 'H5-Bank.html')
out.parent.mkdir(exist_ok=True)
html=(here/'bank.template').read_text(encoding='utf-8')
rows=[item(i) for i in sorted(bank,key=lambda i:(live.get(i,[99])[0],not i in traits,i))]
if descent:
    rows.append(dict(id='LAB-POWDER',n='Пороховая бомба',d=gd('infusion','HELP')[2],t='',l=[14,'B  ·  3','Испытательный предмет вне основного банка.','']))
    html=html.replace('H5','H6').replace('В сборке · 16','В забеге · 18')
    intro='<p><b>F5</b> открывает подземелье. После боя выберите одну из трёх наград клавишами <b>1–3</b>. Нажмите <b>N</b>, чтобы посмотреть вещи. Клавиши на карточках действуют в тренировке.</p>'
    html=html[:html.index('<p>В игре')]+intro+html[html.index('</header>'):]
    html=html.replace("tab==='all'||(tab==='live'?a.l:a.t)","tab==='all'?a.id!=='LAB-POWDER':(tab==='live'?a.l:a.t)")
    html=html.replace("a.l?'В игре   ·   '","a.l?'◆   '").replace("a.t||groups[a.id.slice(0,2)]","a.t||groups[a.id.slice(0,2)]||'Испытание'")
    html=html.replace("m?'magic':''","j===17?'cuffs':m?'magic':''")
    html=html.replace('</style>',"""i.cuffs{background:none;display:flex;gap:6px;align-items:center;justify-content:center}i.cuffs:before,i.cuffs:after{content:'';transform:rotate(-10deg);width:24px;height:51px;border-radius:5px;border:2px solid #512d1f;background:repeating-linear-gradient(#fabe83,#dc8951 4px,#ae582d 12px,#543123 13px,#5e3829 17px)}i.cuffs:after{transform:rotate(10deg)}</style>""")
    html=html.replace('доступна в мастерской по B → 3','встречается в забеге и доступна в мастерской по B → 3')
    assert sum(bool(r['l']) for r in rows)==18
for atlas in ['Relics','Elements']:
    raw=(game/'models'/(atlas+'.png')).read_bytes()
    html=html.replace('@'+atlas+'@',base64.b64encode(raw).decode('ascii'))
out.write_text(html.replace('@DATA@',json.dumps(rows,ensure_ascii=False).replace('</','<\\/')),encoding='utf-8')
print(len(bank),'bank entries,',sum(bool(r['l']) for r in rows),'playable,',len(traits),'stats of which',sum(k.startswith('IT') for k in traits),'IT')
