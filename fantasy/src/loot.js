// R-005C, reduced S01 pool. Separate random stream and a single reservation per source.
function regionLoot(seed,initial=[],classTags=[]){
 const taken=new Set(initial),offers=new Map(),claimed=new Set()
 let a=(seed^0xad539f1d)>>>0
 function random(){
  a=(a+0x6d2b79f5)>>>0
  let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61)
  return ((t^t>>>14)>>>0)/4294967296
 }
 function pick(weights){
  let x=random()*weights.reduce((s,n)=>s+n,0)
  for(let i=0;i<weights.length;i++)if((x-=weights[i])<0)return i
  return weights.length-1
 }
 function reserve(source){
  if(offers.has(source))return offers.get(source)
  if(!['boss','treasure','shop'].includes(source))return null
  const requested=pick(LOOT.rows[source])+1
  let item=null
  for(let q=requested;q>0&&!item;q--){
   const list=LOOT.pool.filter(x=>x.quality===q&&x.source===source&&!taken.has(x.id)&&![...offers.values()].some(t=>t.id===x.id))
   if(!list.length)continue
   const weights=list.map(x=>Math.min(2.5,x.baseWeight*(x.tags.some(t=>classTags.includes(t))?1.2:1)*(x.tags.some(t=>['nature','pet','speed'].includes(t))?1.25:1)))
   item=list[pick(weights)]
  }
  const offer=Object.freeze({source,requested,id:item?.id||'PT-001',quality:item?.quality||0,price:item&&source==='shop'?LOOT.prices[item.quality-1]:0})
  offers.set(source,offer);return offer
 }
 function claim(source,apply){
  const offer=offers.get(source)
  if(!offer||claimed.has(source)||taken.has(offer.id)||claimed.size>=3||taken.size>=14)return false
  claimed.add(source)
  let ok=false
  try{ok=apply(offer)===true}finally{if(!ok)claimed.delete(source)}
  if(ok&&offer.quality)taken.add(offer.id)
  return ok
 }
 return {reserve,claim,pending:s=>offers.has(s)&&!claimed.has(s),count:()=>claimed.size}
}
const Spoils=(()=>{
 let loot,offer=null
 function reset(seed){loot=regionLoot(seed,Relics.state().owned);offer=null}
 function open(source){offer=loot.reserve(source)}
 function near(){return offer&&Math.hypot(p.x-430,p.y-276)<61}
 function take(extract=false){
  if(!near()||RogueActions.active()||HurtRig.busy())return false
  const ok=loot.claim(offer.source,o=>Relics.reward(o.id,extract))
  if(ok)offer=null
  return ok
 }
 function draw(c){
  if(!offer||!Heath.ready())return
  const item=RELICS.entries.find(x=>x.id===offer.id)
  Heath.prop(c,'altar',430,274,64);Relics.icon(c,item.id,430,237,42)
 }
 function label(c){
  if(!offer)return
  const item=RELICS.entries.find(x=>x.id===offer.id)
  c.save();c.fillStyle='#1b1813ef';c.fillRect(318,310,324,48);c.textAlign='center'
  c.fillStyle='#f7d697';c.font='bold 14px system-ui';c.fillText(item.name+(offer.quality?' · Q'+offer.quality:''),480,329)
  c.font='13px system-ui';c.fillStyle='#fff0c8'
  c.fillText(near()?'E · забрать'+(item.weaponProfileId?'     X · извлечь зачарование':''):'Подойдите к постаменту за наградой',480,348)
  c.restore()
 }
 return {reset,open,draw,label,take,dismiss:()=>{offer=null},state:()=>({offer,count:loot?.count()})}
})()
