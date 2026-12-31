// Local test of the generated page. No network and no external modules.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync(process.argv[2],'utf8')
const script=html.match(/<script>([\s\S]*)<\/script>/)[1]
class El {
  constructor(tab){this.dataset={tab};this.value='';this.children=[];this.style={}}
  add(x){this.children.push(x)}
  append(x){this.add(x)}
  setAttribute(k,v){this[k]=v}
  replaceChildren(){this.children=[]}
}
const buttons=['live','stats','all'].map(s=>new El(s))
const ui={},document={querySelectorAll:()=>buttons,getElementById:id=>ui[id]??=new El(),createElement:()=>new El()}
vm.runInNewContext(script,{document,Option:El})
function size(n){
 for(let i=0;i<12&&!ui.more.hidden;i++)ui.more.onclick()
 assert.equal(ui.grid.children.length,n)
}
size(html.includes("В забеге · 18")?18:16)
buttons[1].onclick()
size(51)
ui.kind.value='TR';ui.kind.oninput();size(13)
ui.reset.onclick()
ui.stat.value='Урон';ui.stat.oninput();size(7)
buttons[2].onclick()
size(378)
for(const [k,n] of Object.entries({RU:24,PT:24,IT:250,TR:80})){
 ui.kind.value=k;ui.kind.oninput();size(n)
}
ui.reset.onclick()
for(const s of ['ИТЕМ НЕТ','IT-031','ровного полета','руна точного пути']){
 ui.search.value=s;ui.search.oninput();size(s.startsWith('ИТЕМ')?0:1)
}
assert.equal(html.split('data:image/png;base64,').length,3)
const images=[...html.matchAll(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g)]
for(const [i,name] of ['Relics','Elements'].entries()){
 assert.ok(Buffer.from(images[i][1],'base64').equals(fs.readFileSync('godot4/models/'+name+'.png')),name+' matches game source')
}
console.log('Bank filters, pagination, search and embedded atlases OK')
