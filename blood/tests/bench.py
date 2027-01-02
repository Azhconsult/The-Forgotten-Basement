import os,psutil,statistics
from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROME'),headless=True,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1440,'height':810})
    page.on('pageerror',lambda error: print('ERROR',error))
    page.goto((root/'dist/Goldvale/index.html').as_uri())
    page.wait_for_function('assetsReady && frames>3')
    page.evaluate("""window.place=(ids,x,y)=>{
       init(0,123);
       for(let id of ids){let p=book.zones[s[Z]].points.find(a=>a[4]===id);s[X]=p[2];s[Y]=p[3];tick();tick(1)}
       s[X]=x;s[Y]=y;zoneId=-1;assetsReady=false;tick()
    };void 0""")
    print(browser.version)
    for name,route,x,y in [('village',[],-8,1),('market',[2,3],0,4),('gardens',[2,3,4],40,-28),('forge',[2,3,20],-6,2)]:
        page.evaluate(f'place({route},{x},{y})')
        page.wait_for_function('assetsReady')
        times=page.evaluate("""async ()=>{let a=[],t=0;
        for(let i=0;i<101;i++){await new Promise(requestAnimationFrame);let q=performance.now();if(i>10)a.push(q-t);t=q}return a}""")
        procs=[i for i in psutil.Process().children(recursive=True) if 'chrom' in i.name()]
        print(name,'fps',round(1000/statistics.mean(times),2),'p95_ms',round(sorted(times)[85],2),'sum_rss_KiB',sum(i.memory_info().rss for i in procs)//1024,'processes',len(procs),flush=True)
        page.screenshot(path=str(root/'review'/(name+'.jpg')),quality=92)
    page.evaluate("place([2,3,21],7,-3);tick(1);tick(9)")
    page.wait_for_timeout(650)
    page.screenshot(path=str(root/'review/trade.jpg'),quality=92)
    browser.close()
