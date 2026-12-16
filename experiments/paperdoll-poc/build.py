from pathlib import Path
import base64, json
p=Path(__file__).parent
h=(p/'index.html').read_text()
s=(p/'demo.js').read_text()
s=s.replace("fetch('manifest.json').then(r=>r.json())",'Promise.resolve('+ (p/'manifest.json').read_text()+')').replace("Promise.resolve('../diablo-sprite-poc/atlas.png')",'Promise.resolve("data:image/png;base64,'+base64.b64encode((p.parent/'diablo-sprite-poc'/'atlas.png').read_bytes()).decode()+'")')
h=h.replace('<script src="compositor.js"></script>','<script>'+(p/'compositor.js').read_text()+'</script>').replace('<script src="demo.js"></script>','<script>'+s+'</script>')
(p.parent/'PaperDoll-Equipment-Test.html').write_text(h)
