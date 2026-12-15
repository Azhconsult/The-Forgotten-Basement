// Node >=18, R-005C set membership sensitivity.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const simulate=function simulate(input,hashes,N=10000){
const d=input["room-loot-quality-expanded.json"],setData=input["sets-draft.json"],add=input["balance-set-sensitivity.json"].candidateSetMembershipOrder;
const candidates=[[183,185,191,202],[219,222,224],[154,188],[158,190,231,237],[216,220,223,244],[200,203,206,212],[204,207,208,210],[163,166,243,246],[162,232]];
const idsBySet=setData.sets.map((s,i)=>({setId:s.id,base:[...s.memberItemIds,...add.find(x=>x.setId===s.id).ids.slice(0,2)],candidate:candidates[i].map(n=>"IT-"+n)}));
const allMembers=idsBySet.flatMap(s=>[...s.base,...s.candidate]);if(new Set(allMembers).size!==allMembers.length||allMembers.some(id=>!d.permanent.some(x=>x.id===id)))throw Error("set membership invalid");
const petIds=new Set(["IT-041","IT-042","IT-046","IT-123","IT-124","IT-125","IT-126",...d.permanent.filter(x=>x.countsAgainstAttackingPetCap===true).map(x=>x.id)]),classes=[["pet"],["arcane","mana"],["elemental","totem"],["curse","spirit"]],tags=[["nature","pet","speed"],["poison","nature"],["fire","metal"],["fire","metal"],["fire","arcane"]];
const pool={};for(const s of Object.keys(d.probabilitiesPercent.permanent))pool[s]=Array.from({length:5},(_,i)=>d.permanent.filter(x=>x.source===(s==="ultra"?"secret":s)&&x.quality===i+1));
const accPool={};for(const [kind,list] of [["trinket",d.trinkets],["consumable",d.consumables.filter(x=>x.source!=="immediate_resource")]])accPool[kind]=Object.fromEntries(Object.keys(d.probabilitiesPercent[kind]).map(s=>[s,Array.from({length:5},(_,i)=>list.filter(x=>[x.source,x.secondarySource].includes(s)&&x.quality===i+1))]));
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function pick(a,w,r){let z=r()*w.reduce((s,v)=>s+v,0);for(let i=0;i<a.length;i++){z-=w[i];if(z<0)return a[i]}return a.at(-1)}
const stats=a=>{const s=[...a].sort((a,b)=>a-b);return{mean:+(a.reduce((n,x)=>n+x,0)/a.length).toFixed(4),p50:s[Math.floor((s.length-1)*.5)],p90:s[Math.floor((s.length-1)*.9)],max:s.at(-1)}};
const rowCount=()=>[0,0,0,0,0];const cfgs=[0,2,4].map(n=>({id:"set_plus"+n,policy:"shop_first",memberLimit:n}));
const output={};
for(const cfg of cfgs){
const member=new Map(idsBySet.flatMap((s,i)=>[...s.base,...s.candidate.slice(0,cfg.memberLimit)].map(id=>[id,i])));
const runs=[],ranks=Array.from({length:5},()=>({offers:rowCount(),acquired:rowCount(),tr:rowCount(),cons:rowCount(),runsWithQ4plus:0,runsWithQ5:0,permanent:[],quality:[]})),sources=Object.fromEntries(Object.keys(pool).map(s=>[s,{offers:0,acquired:0,requested:rowCount(),actual:rowCount(),downgrade:0,empty:0}]));let fallbacks=0,invalid=0,capFailures=0,extraAttempts=0,failedTrial=0,failedVow=0;
for(let seed=1;seed<=N;seed++){
 const loot=rng(seed),res=rng(seed^0x9E3779B9),special=rng(seed^0xA341316C),acc=rng(seed^0xE2B79147),cl=classes[(seed-1)%4],got=new Set(),setCounts=Array(9).fill(0);let gold=0,keys=0,bombs=0,maxHP=6,curHP=6,pet=0,totalQ=0,q5=0,extra=0,miss=0,tr=0,cons=0,accessoryFallback=0,pactCost=0;
 for(let k=0;k<5;k++){
  const reserved=new Set(),regionGot=[];let extraTaken=false,rankQuality=0;
  const choose=(src)=>{const row=d.probabilitiesPercent.permanent[src][cfg.flat&&src!=="boss"?2:cfg.flat&&src==="boss"?2:k];if(!row)return null;const t=pick([0,1,2,3,4],row,loot),st=sources[src];st.offers++;st.requested[t]++;
   for(let q=t;q>=0;q--){const a=pool[src][q].filter(x=>!got.has(x.id)&&!reserved.has(x.id)&&(!petIds.has(x.id)||pet<2));if(!a.length)continue;const x=pick(a,a.map(i=>Math.min(2.5,i.baseWeight*(i.tags.some(t=>cl.includes(t))?1.2:1)*(i.tags.some(t=>tags[k].includes(t))?1.25:1))),loot);reserved.add(x.id);st.actual[q]++;ranks[k].offers[q]++;if(q<t){st.downgrade++;fallbacks++}return{...x,offerSource:src,requestedQuality:t+1};}st.empty++;return null};
  const acquire=x=>{if(!x)return false;if(got.has(x.id)||!reserved.has(x.id)||x.quality>x.requestedQuality)throw Error("transaction invariant");got.add(x.id);reserved.delete(x.id);if(petIds.has(x.id))pet++;if(x.id==="IT-019")gold+=3;if(x.id==="IT-169")keys++;const m=member.get(x.id);if(m!==undefined)setCounts[m]++;regionGot.push(x);rankQuality+=x.quality;totalQ+=x.quality;q5+=Number(x.quality===5);sources[x.offerSource].acquired++;ranks[k].acquired[x.quality-1]++;return true};
  function resource(kind,src){const row=d.probabilitiesPercent[kind][src][cfg.flat?2:k],t=pick([0,1,2,3,4],row,acc);for(let q=t;q>=0;q--){let a=accPool[kind][src][q];if(kind==="consumable"){const p=a.filter(x=>x.id.startsWith("PT")),r=a.filter(x=>x.id.startsWith("RU"));if(p.length&&r.length)a=acc()<2/3?p:r;}if(a.length){ranks[k][kind==="trinket"?"tr":"cons"][q]++;if(kind==="trinket")tr++;else cons++;return true}}accessoryFallback++;return false}
  const rooms=cfg.policy==="rush"?5:8;
  const legacy=()=>{const v=res();if(v<.65)gold+=1+Math.floor(res()*3);else if(v<.76)keys++;else if(v<.87)bombs++;else if(v<.94)curHP=Math.min(maxHP,curHP+1)};
  for(let j=0;j<rooms;j++){const v=res();if(v<.08){if(!resource("trinket","ordinary"))legacy()}else if(v<.20){if(!resource("consumable","ordinary"))legacy()}else legacy()}
  if(k===0)acquire(choose("treasure"));else{if(!keys&&cfg.policy!=="rush"&&gold>=3){gold-=3;keys++}if(keys){keys--;acquire(choose("treasure"))}else miss++}
  const candidates=[],sp=pick(d.specialSlot.types,d.specialSlot.weightsByRank[k],special);
  if(cfg.policy!=="rush"){const x=choose("shop");if(x&&gold>=d.policy.shopPriceByQuality[x.quality-1])candidates.push(x)}
  if(bombs&&special()<(cfg.policy==="rush"?.30:.65)){const x=choose("secret");if(x)candidates.push(x)}
  // Ultra opportunity is a separate assumed availability event, not proven generated reachability.
  if(cfg.policy!=="rush"&&special()<.10){const x=choose("ultra");if(x)candidates.push(x)}
  if(cfg.policy!=="rush"&&["trial","sanctuary","pact"].includes(sp)){const x=choose(sp);if(x){const cost=x.quality===1?0:x.quality<=3?1:2;if(sp!=="pact"||(maxHP-cost>=2&&curHP>=2))candidates.push(x)}}
  const pri=cfg.policy==="special_first"?["trial","sanctuary","pact","ultra","secret","shop"]:["shop","secret","ultra","trial","sanctuary","pact"];
  candidates.sort((a,b)=>cfg.policy==="highest_quality"?b.quality-a.quality||pri.indexOf(a.offerSource)-pri.indexOf(b.offerSource):pri.indexOf(a.offerSource)-pri.indexOf(b.offerSource));
  for(const x of candidates){extraAttempts++;const s=x.offerSource;
    if(s==="trial"&&special()>=.8){failedTrial++;continue} // abstract success; in actual play death ends run
    if(s==="sanctuary"&&special()>=.6){failedVow++;continue}
    if(s==="shop")gold-=d.policy.shopPriceByQuality[x.quality-1];if(s==="secret")bombs--;
    if(s==="pact"){if(x.quality===1){curHP--;pactCost++}else{const cost=x.quality<=3?1:2;maxHP-=cost;curHP=Math.min(curHP,maxHP);pactCost+=cost}}
    if(acquire(x)){extraTaken=true;extra++;break}
  }
  reserved.clear();if(k<4)acquire(choose("boss"));reserved.clear();
  if(got.size>Math.min(14,(k+1)*3-(k===4?1:0))||regionGot.length>3||pet>2||gold<0||keys<0||bombs<0||maxHP<2||curHP<1)throw Error("cap/price invariant");
  if(regionGot.some(x=>x.quality>=4))ranks[k].runsWithQ4plus++;if(regionGot.some(x=>x.quality===5))ranks[k].runsWithQ5++;ranks[k].permanent.push(regionGot.length);ranks[k].quality.push(regionGot.length?rankQuality/regionGot.length:0);
 }
 runs.push({items:got.size,q:got.size?totalQ/got.size:0,q5,forms:setCounts.some(x=>x>=3)?1:0,extra,miss,tr,cons,accessoryFallback,pactCost,maxHP});
}
const p=n=>+(100*n/N).toFixed(2);
output[cfg.id]={config:cfg,runs:N,items:stats(runs.map(x=>x.items)),meanQuality:stats(runs.map(x=>x.q)),anyQ5Pct:p(runs.filter(x=>x.q5).length),formsPct:p(runs.filter(x=>x.forms).length),extra:stats(runs.map(x=>x.extra)),treasureMiss:stats(runs.map(x=>x.miss)),trinkets:stats(runs.map(x=>x.tr)),consumables:stats(runs.map(x=>x.cons)),accessoryFallback:stats(runs.map(x=>x.accessoryFallback)),pactCost:stats(runs.map(x=>x.pactCost)),maxHP:stats(runs.map(x=>x.maxHP)),rank:ranks.map((r,i)=>({rank:i+1,offers:r.offers,acquired:r.acquired,trinkets:r.tr,consumables:r.cons,permanent:stats(r.permanent),meanQuality:stats(r.quality),runsWithQ4plusPct:p(r.runsWithQ4plus),runsWithQ5Pct:p(r.runsWithQ5)})),sources,fallbacks,extraAttempts,failedTrial,failedVow,invariantViolations:capFailures+invalid};
}
const checks=[];function check(name,pass){if(!pass)throw Error(name);checks.push({name,pass})}
check("all permanent caps",Object.values(output).every(x=>x.items.max<=14&&x.rank[0].permanent.max<=3));check("no upward fallback, unique acquired IDs and valid prices",Object.values(output).every(x=>x.invariantViolations===0));check("rank 5 no main boss reward",d.probabilitiesPercent.permanent.boss[4]===null);check("ordinary no permanent pool",!pool.ordinary);check("ranked quality progression",Object.values(output).every(x=>x.rank[4].meanQuality.mean>x.rank[0].meanQuality.mean));check("same loot across membership variants",Object.values(output).every(x=>JSON.stringify(x.sources)===JSON.stringify(output.set_plus0.sources)));check("pet cap and HP floor",Object.values(output).every(x=>x.maxHP.p50>=2));check("expanded permanent and accessory counts",d.permanent.length===250&&d.trinkets.length===80&&d.consumables.length===48);check("no positive empty trinket tier in full catalogue",Object.entries(d.probabilitiesPercent.trinket).every(([s,rows])=>rows.every(r=>r.every((v,i)=>!v||accPool.trinket[s][i].length>0))));
const drawAudit=[];for(const [s,rows] of Object.entries(d.probabilitiesPercent.permanent))for(let k=0;k<5;k++){const row=rows[k];if(!row)continue;const r=rng(12345+k*1009+Object.keys(pool).indexOf(s)*97),counts=rowCount(),n=100000;for(let i=0;i<n;i++)counts[pick([0,1,2,3,4],row,r)]++;const maxZ=Math.max(...row.map((v,q)=>v===0?counts[q]===0?0:Infinity:Math.abs(counts[q]-n*v/100)/Math.sqrt(n*v/100*(1-v/100))));drawAudit.push({source:s,rank:k+1,n,counts,maxZ:+maxZ.toFixed(3)})}
check("all 39 conditional tier rows within 5 sigma",drawAudit.length===39&&drawAudit.every(x=>x.maxZ<5));
return{schemaVersion:"research-0.2-expanded",status:"executed_abstract_loot_simulation_not_playtest",seedRange:[1,N],dataBlobShas:hashes,assumptions:{route:"S01/S04/F01/F02/F03",rooms:"8 ordinary per rank, rush5",noDeaths:true,trialSuccess:.8,vowSuccess:.6,ultraOpportunity:.1,secretAccess:"bomb and .65/.30",specialSlot:"one type assumed available each region",shop:"one permanent offer, no accessory sales simulated",resource:"8% TR/12% held/80% legacy; if empty legacy; no consumable effects, key/copy/reroll omitted; ordinary accessories only",pact:"abstract maxHP starting6, no damage simulation, red healing; no survival estimate",quality:"manual ordinal candidate; not DPS or rarity",flatBaseline:"all eligible ranks use rank3 quality row; final boss still no reward",reservation:"same-region preview IDs reserved, released unchosen before boss; no permanent if extra used; choose highest quality only in quality strategy",set:"R-011A +2 each as common baseline; candidate additions 0/up to2/up to4, disjoint IDs; weight1, no changes to historical set catalogue",unlock:"all 378 types assumed unlocked; IDEA-001 not active",newEffects:"IT-169 one-time key counted; other newly proposed item/TR effects not simulated"},checks,drawAudit,results:output,candidateMembership:idsBySet.map(s=>({setId:s.setId,newIds:s.candidate})),membershipCounts:Object.fromEntries(cfgs.map(cfg=>[cfg.id,idsBySet.reduce((n,s)=>n+s.base.length+s.candidate.slice(0,cfg.memberLimit).length,0)]))};
};
const names=["room-loot-quality-expanded.json","sets-draft.json","balance-set-sensitivity.json"],input={},hashes={};for(const n of names){const b=fs.readFileSync(path.join(__dirname,"..","data",n));input[n]=JSON.parse(b);hashes[n]=crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");}console.log(JSON.stringify(simulate(input,hashes),null,2));
