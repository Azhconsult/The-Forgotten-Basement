// Offline simulation + Skia frames. No browser, layout or native keyboard claims.
const fs=require('node:fs'),vm=require('node:vm'),{createCanvas,Image}=require('@napi-rs/canvas')
async function load(file){
 const html=fs.readFileSync(file,'utf8'),nodes={},all=[],events={},pending=[]
 let now=1000,raf
 const listener=(e,k,f)=>(e[k]??=[]).push(f)
 const document={createTextNode:s=>s,createElement:element,getElementById:id=>nodes[id],
  querySelectorAll:q=>all.filter(b=>b.dataset[q.slice(6,-1)]!==undefined),
  addEventListener:(k,f)=>listener(events,k,f)}
 function element(tag,attrs=''){
  const attr=k=>attrs.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))?.[1]
  const obj=tag==='canvas'?createCanvas(+attr('width')||300,+attr('height')||150):{}
  Object.assign(obj,{tagName:tag.toUpperCase(),id:attr('id'),value:attr('value')||'',type:attr('type'),checked:attrs.includes(' checked'),dataset:{},children:[],listeners:{},
   style:{setProperty(){}},classList:{toggle(){},add(){},remove(){}},focus(){document.activeElement=this},
   setAttribute(k,v){this[k]=v},append(...a){this.children.push(...a)},addEventListener(k,f){listener(this.listeners,k,f)},
   dispatch(k,e={}){this['on'+k]?.(e);for(const fn of this.listeners[k]||[])fn(e)},click(){this.dispatch('click',{target:this})}})
  for(const [,k,v] of attrs.matchAll(/data-(\w+)="([^"]+)"/g))obj.dataset[k]=v
  if(obj.id)nodes[obj.id]=obj
  all.push(obj);return obj
 }
 for(const [,tag,attrs] of html.split('<script>')[0].matchAll(/<(\w+)([^>]*)>/g))element(tag,attrs)
 for(const [,id,options] of html.matchAll(/<select[^>]*id="([^"]+)"[^>]*>(.*?)<\/select>/gs))
  nodes[id].value=options.match(/value="([^"]+)" selected/)?.[1]||options.match(/value="([^"]+)"/)?.[1]
 function Sprite(){
  const i=new Image()
  pending.push(new Promise((resolve,reject)=>{
    const d=Object.getOwnPropertyDescriptor(Image.prototype,'src')
    Object.defineProperty(i,'src',{set(v){
      const on=i.onload;i.onload=()=>{on?.();resolve()};i.onerror=reject
      d.set.call(i,Buffer.from(v.split(',')[1],'base64'))
    }})
  }))
  return i
 }
 const ctx=vm.createContext({document,Image:Sprite,console,performance:{now:()=>now},requestAnimationFrame:f=>raf=f,
   addEventListener:(k,f)=>listener(events,k,f),setTimeout,clearTimeout})
 ctx.window=ctx
 const ev=(s,arg)=>{let r=vm.runInContext(s,ctx);return typeof r==='function'?r(arg):r}
 ev(html.split('<script>')[1].split('</script>')[0])
 await Promise.all(pending);await new Promise(r=>setImmediate(r))
 const step=(ms=0)=>{for(let i=0;i<Math.ceil(ms*.06);i++){now+=1000/60;raf(now)}}
 raf(now)
 function key(kind,code){for(const cb of events['key'+kind]||[])cb({code,key:code.replace('Key','').toLowerCase(),preventDefault(){}})}
 return {ev,step,nodes,key,frame:()=>raf(now)}
}
module.exports=load
if(require.main===module)load('preview.html').then(({ev,step,nodes,key,frame})=>{
 require('node:readline').createInterface({input:process.stdin}).on('line',line=>{
  try{
   let [op,a,b]=JSON.parse(line),r
   if(op==='js')r=ev(a,b)
   else if(op==='time')step(a)
   else if(op==='wait'){let i=0;while(!ev(a)){if(++i>b*.06)throw Error('timeout '+a);step(16)}}
   else if(['up','down','press'].includes(op)){if(op!=='up')key('down',a);if(op!=='down')key('up',a)}
   else{
    const el=nodes[a.slice(1)]
    if(op==='click')el.click()
    else if(op==='png'){frame();fs.writeFileSync(b,el.toBuffer('image/png'))}
    else if(op==='value'){if(typeof b==='boolean')el.checked=b;else el.value=b;el.dispatch('change',{target:el})}
    else throw Error(op)
   }
   console.log(JSON.stringify({r}))
  }catch(e){console.log(JSON.stringify({error:e.stack}))}
 })
})
