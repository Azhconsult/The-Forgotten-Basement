// Acquire a whole generation before replacing visible textures. Cancel stale requests.
let revision=0
let pending=[]
window.busy=false
async function refresh(){
 if(!scene)return
 pending.splice(0).forEach(k=>cache.release(k))
 const token=++revision,desired=Number($('amount').value),angle=dir
 const styles=desired>2&&$('mix').checked?[dye,...Object.keys(sets).filter(x=>x!==dye)]:[dye]
 const needs=styles.flatMap(id=>fits.map((fit,j)=>[fit,$('solo'+j).checked?
  [id,+$('pads').checked,+$('cape').checked,$('cut').value].join(':'):'plain']))
 window.busy=true
 $('status').textContent='Подготовка…'
 const keys=pending=[]
 let committed=false
 try{
  for(const [fit,look] of needs){
   const prev=cache.builds
   keys.push(cache.get(fit,look,assets,angle))
   if(cache.builds!==prev&&keys.length<needs.length)await new Promise(r=>requestAnimationFrame(r))
   if(token!==revision)return
  }
  count=desired;activeDir=angle
  mount(keys)
  committed=true;pending=[]
  $('status').textContent=new Set(keys).size+' обр. · '+cache.pages.size+' стр.'
 }finally{
  if(!committed)keys.splice(0).forEach(k=>cache.release(k))
  if(token===revision)window.busy=false
 }
}
