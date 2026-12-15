import fs from 'node:fs'
let s=fs.readFileSync('dist/index.html','utf8')
s=s.replace(/<script type="module"[^>]+src="\.\/([^"]+)"><\/script>/,(_,path)=>'<script type="module">'+fs.readFileSync('dist/'+path,'utf8').replace(/<\/script/gi,'<\\/script')+'</script>')
if(/(?:src|href)="\.\//.test(s)) throw Error('external asset')
fs.writeFileSync('dist/Forgotten.html',s)
