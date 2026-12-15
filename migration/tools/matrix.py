"""Generate path-level cross-reference. Inventory carries IDs and function names."""
from pathlib import Path
import json,csv,re
reports=Path('migration/reports')
inventory=json.loads((reports/'inventory.json').read_text())
data=Path('migration/.generated/assets.js').read_text()
def entry(p):
 if p=='index.html':return ('donor','src/dungeon.js + src/run.ts','dungeon.test.mjs + travel.mjs','topology, passage predicates; no legacy art')
 if p.startswith('fantasy/assets/export/') and p.split('/')[-1] in data:
  return ('PNG','src/render.ts','browser.mjs','loaded; visual coverage sampled')
 if p.startswith('fantasy/src/'):
  if Path(p).name in ['stage.html','idle.js','health.js','death.js','rogue-actions.js','effects.js','wolf-art.js','wolf.js','lab.js','region.js','geometry.js','encounters.js','atlas.js','statuses.js','spider.js','archer.js','actors.js','challenge.js','loot.js','relics.js']:
   return ('V5.11.1','tools/extract.py + src/bridge.js','equivalence.mjs','subset; see MATRIX.md')
 if p.startswith('fantasy/tests/') or p.startswith('tests/'):return ('tests','archived','reports/*.log','baseline only')
 return ('archive','','inventory.py','no integration claimed')
with (reports/'paths.csv').open('w') as f:
 w=csv.writer(f)
 w.writerow(['source','path','sha256','group','prior review','module','test','result','commit','demo','published','accepted'])
 for row in inventory['files']:
  p=row['path'];kind,module,test,result=entry(p)
  old='unspecified'
  if p.startswith('fantasy/assets/export/') and Path(p).name in json.loads(Path('fantasy/data/approved-hero-png-sha256.json').read_text()):old='C07 V5.5.6 APPROVED'
  if 'wolf' in p and p.endswith('.png'):old='visual review pending'
  if p.endswith('/wolf.js'):old='V5.6.1 combat APPROVED; later contact patch'
  if p.endswith('/region.js'):old='ART-001 v3 composition APPROVED; implementation TESTING'
  w.writerow([inventory['fantasy'],p,row['sha256'],kind,old,module,test,result,'MATRIX.md' if module else '', 'dist/Forgotten.html' if kind in ('PNG','V5.11.1') else '', 'see DELIVERY.md','no'])
