"""Reassemble the lab in an isolated working directory, with no network access."""
from pathlib import Path
import hashlib, re, json, base64, shutil, subprocess, sys
root=Path(__file__).resolve().parents[1]
out=root/'dist'
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def assemble():
    out.mkdir(exist_ok=True)
    for folder in ('src','assets/export','assets/source','data','tests','tools'):
        for file in (root/folder).glob('*.*'):
            if file.is_file(): shutil.copyfile(file,out/file.name)
    lock=json.loads((out/'v563-lock.json').read_text())
    for name,value in json.loads((out/'approved-hero-png-sha256.json').read_text()).items():
        assert digest(out/name)==value==lock[name],name
    def insert(match):
        path=out/match[1]
        if path.suffix=='.js': return path.read_text().strip()
        return 'data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode()
    base=out/'baseline.html'
    base.write_text(re.sub('@@([a-z0-9_.-]+)@@',insert,(out/'stage.html').read_text()))
    assert digest(base)==lock[base.name]
    subprocess.run([sys.executable,'build_wolf.py'],cwd=out,check=True)
    return out/'preview.html'
if __name__=='__main__':
    page=assemble()
    assert digest(out/'wolf-extra.png')==json.loads((out/'wolf-extra.json').read_text())['sha256']
    print(page,digest(page))
    (out/'heath.html').write_text(page.read_text().replace('ready=true;refresh();refreshGear();','''ready=true;refresh();refreshGear();$('landscape').value='0';chooseRoom("ambush");'''))
    for mode in ('spider','mixed','boar','trail','archer','ambush'):
        target=out/(mode+'.html')
        target.write_text(page.read_text().replace('ready=true;refresh();refreshGear();',f'ready=true;refresh();refreshGear();chooseRoom("{mode}");'))
        assert target.read_bytes()!=page.read_bytes()
    (out/'items.html').write_text(page.read_text().replace("  $('claim').onclick=", "  choose('IT-001');\n  $('claim').onclick="))
    assert digest(out/'items.html')!=digest(page)
