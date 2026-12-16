// Exercise the actual inline player without a browser. This does not test CSS or DOM layout.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {createCanvas,Image}=require('@napi-rs/canvas')
const html=fs.readFileSync(process.argv[2]||'TFB-Professions-0.1.html','utf8')
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
class El{
  constructor(tagName){Object.assign(this,{tagName,children:[],dataset:{},style:{}})}
  append(...items){this.children.push(...items)}
  replaceChildren(){this.children=[]}
  setAttribute(k,v){this[k]=v}
  removeAttribute(k){delete this[k]}
  querySelectorAll(){return this.children.filter(b=>b.tagName==='button')}
  click(){this.onclick()}
}
const ui={}
for(const [,tag,id] of html.matchAll(/<(\w+)[^>]*? id="(\w+)"/g))ui[id]=new El(tag)
ui.scene=createCanvas(1000,570);ui.rate.value='1'
const listeners={}
let next
const doc={getElementById:k=>ui[k],createElement:k=>k==='canvas'?Object.assign(createCanvas(1,1),{style:{},removeAttribute(){}}):new El(k)}
const env=vm.createContext({document:doc,window:{addEventListener:(k,fn)=>listeners[k]=fn},Image,performance:{now:()=>0},requestAnimationFrame:fn=>{next=fn}})
async function run(){
  await vm.runInContext(scripts.join('\n'),env)
  assert.equal(ui.actions.children.length,5)
  assert.equal(ui.props.children.length,9)
  next(100);next(200);assert.equal(ui.phase.textContent,'Замах')
  let frames=0
  for(const a of ui.actions.children){
    a.click()
    for(const dir of ui.compass.querySelectorAll()){
      dir.click();assert.equal(dir['aria-pressed'],'true')
      for(const f of ui.frames.children){
        f.click();assert.equal(f['aria-pressed'],'true')
        assert(ui.phase.textContent)
        frames++
      }
    }
  }
  assert.equal(frames,192)
  const key=code=>listeners.keydown({target:{},code,preventDefault(){}})
  key('Digit3');key('KeyW');key('KeyD');key('ArrowRight')
  assert.match(ui.direction.textContent,/NE$/);assert.equal(ui.phase.textContent,'Замах')
  ui.next.click();assert.equal(ui.phase.textContent,'Удар')
  ui.station.click();assert.equal(ui.station['aria-pressed'],'false')
  ui.station.click();key('Digit2');ui.compass.children[5].click();ui.frames.children[3].click()
  if(process.env.SHOT)fs.writeFileSync(process.env.SHOT,ui.scene.toBuffer('image/png'))
  console.log(frames,'views, animation clock, pause, controls, impact OK on Canvas (mock DOM)')
}
run().catch(e=>{console.error(e);process.exitCode=1})
