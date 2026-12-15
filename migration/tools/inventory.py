"""Audit an unmodified checkout, or read the original tree via git show."""
import hashlib,subprocess,re,json,sys
from pathlib import Path
src='7b3a182483bdd9f47a83f093e4aa15b3a8f7fb37'
donor='aaca9ef16d6a5ab0a1fd97b63d6c28ac0a2f5df3'
def git(*args):return subprocess.check_output(['git',*args])
def ls():
 for row in git('ls-tree','-r',src).decode().splitlines():
  meta,p=row.split('\t')
  yield p,meta.split()[2]
files=json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv)>1 else list(ls())
report=[]
for name,sha in files:
 p=Path(name)
 b=p.read_bytes() if len(sys.argv)>1 else git('show',src+':'+name)
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==sha,name
 code=b.decode() if p.suffix!='.png' else ''
 kind='test' if 'tests' in p.parts else 'art-source' if 'source' in p.parts else 'atlas/export' if 'export' in p.parts else 'reference' if 'results' in p.parts else 'manifest' if p.suffix=='.json' else 'document' if p.suffix=='.md' else 'code'
 ids=set(re.findall(r'\b[A-Z]{1,9}-?\d{2,5}[A-Z]?\b',code))
 if p.suffix=='.json':ids.update(re.findall(r'"(?:id|animation|key)"\s*:\s*"([^"]+)"',code))
 if p.suffix=='.md':ids=set()
 functions=sorted(set(re.findall(r'(?:function\s+|def\s+|const\s+)(\w+)\s*(?:\(|=\s*(?:\([^;\n]*?\)|\w+)\s*=>)',code))) if kind in ('code','test') else []
 report.append(dict(path=name,kind=kind,git=sha,sha256=hashlib.sha256(b).hexdigest(),bytes=len(b),ids=sorted(ids),functions=functions,license='unverified' if p.suffix=='.png' else None))
out=dict(fantasy=src,legacy=donor,files=report)
Path('migration/reports/inventory.json').write_text(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
print(len(files),'verified')
