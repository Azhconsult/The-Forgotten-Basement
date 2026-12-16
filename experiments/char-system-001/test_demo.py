"""Run from the experiment folder with Python Playwright and Chromium."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text(encoding='utf-8').replace('<script src="demo.js"></script>', '<script>'+(root/'demo.js').read_text(encoding='utf-8')+'</script>')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('BROWSER_PATH','/usr/bin/chromium'), headless=True, args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    page = browser.new_page(viewport={'width':1100,'height':1000})
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content(html,wait_until='domcontentloaded')
    page.wait_for_function('window.__comparison && document.querySelector("#stats").textContent.length > 10')
    assert page.evaluate('__comparison.bank.flat().length') == 64
    assert page.evaluate('__comparison.bank.every(row=>row.every(c=>c.width===128&&c.height===128))')
    page.locator('#pause').click()
    page.wait_for_timeout(100)
    old2d=page.evaluate('document.querySelector("#sprite").toDataURL()')
    old3d=page.evaluate('document.querySelector("#live").toDataURL()')
    page.locator('#pitch').fill('65')
    page.wait_for_timeout(150)
    assert old2d==page.evaluate('document.querySelector("#sprite").toDataURL()')
    assert old3d!=page.evaluate('document.querySelector("#live").toDataURL()')
    assert not errors, errors
    print('PASS: 64 frames, 128px, independent elevation, no page errors')
    browser.close()
