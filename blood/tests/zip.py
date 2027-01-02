"""Smoke test after extraction. Pass packaged directory as first argument."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,struct,hashlib,base64
folder=Path(sys.argv[1]).resolve()
exe=(folder/'Goldvale.exe').read_bytes()
pos=struct.unpack_from('<I',exe,60)[0]
assert exe[:2]==b'MZ' and exe[pos:pos+6]==b'PE\0\0\x64\x86'
core=Path('web/core.wasm').read_bytes()
assert base64.b64encode(core) in (folder/'data.js').read_bytes()
print('PE AMD64, WASM SHA256',hashlib.sha256(core).hexdigest())
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    page=b.new_page()
    page.context.set_offline(True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((folder/'index.html').as_uri())
    page.wait_for_function('frames>2 && s[Z]==1',timeout=7000)
    page.keyboard.press('f')
    page.wait_for_function('s[LETTER]==1')
    page.keyboard.press('F6')
    page.wait_for_function('assetsReady && s[Z]==30 && s[LOCK]<2.85')
    page.keyboard.press('F8')
    page.wait_for_function('assetsReady && s[Z]==1 && s[LETTER]==1')
    assert not errors,errors
    print('PASS offline file, mentor, descent, restore')
    b.close()
