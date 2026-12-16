from pathlib import Path
import base64
p=Path(__file__).parent
js=(p/'game.js').read_text().replace("atlas.src='atlas.png'", "atlas.src='data:image/png;base64,"+base64.b64encode((p/'atlas.png').read_bytes()).decode()+"'")
html=(p/'index.html').read_text().replace('<script src="game.js"></script>','<script>'+js+'</script>')
(p.parent/'Forgotten-Basement-Diablo-Test.html').write_text(html)
