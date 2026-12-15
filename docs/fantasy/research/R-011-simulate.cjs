// R-011 standalone research simulation, Node.js >=18. Run from docs/fantasy: node research/R-011-simulate.cjs
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const simulate=function simulate(input,hashes){
 const N=10000, tiers=["common","uncommon","rare","epic","legendary"], weights={treasure:[40,30,20,9,1],boss:[55,35,10,0,0],shop:[35,40,20,5,0],secret:[10,25,45,18,2],shrine:[0,20,45,30,5]};
 const classes=[["hunter",1,1,["pet"]],["mage",1.05,.95,["arcane","mana"]],["shaman",1.1,.9,["elemental","totem"]],["warlock",1.1,.95,["curse","spirit"]]];
 const route=["S01","S04","F01","F02","F03"], tags=[["nature","pet","speed"],["poison","nature"],["fire","metal"],["fire","metal"],["fire","arcane"]], hp=[24,44,68,95,140], prices=[12,12,16,20,Infinity],wp={WP01:[1,1],WP02:[1.1,.9],WP03:[.75,1.3],WP04:[1.2,.8],WP05:[1.45,.65],WP06:[1.35,.75],WP07:[.8,1.2],WP08:[1.35,.7],WP09:[.95,1],WP10:[1.2,.8]};
 const items=input["items-draft.json"].items.map(x=>({...x,num:Number(x.id.slice(3)),tier:tiers.indexOf(x.rarity)})), sets=input["sets-draft.json"].sets.map(s=>({id:s.id,ids:s.memberItemIds.map(x=>Number(x.slice(3)))})), member=new Map(sets.flatMap((s,i)=>s.ids.map(n=>[n,i]))), pets=new Set([41,42,46]);
 const sourceItems=Object.fromEntries(Object.keys(weights).map(p=>[p,tiers.map((_,t)=>items.filter(i=>i.tier===t&&i.pools.includes(p)))]));
 function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
 function pick(a,w,r){let z=r()*w.reduce((s,v)=>s+v,0);for(let i=0;i<a.length;i++){z-=w[i];if(z<0)return a[i]}return a[a.length-1]}
 function summary(a){let sorted=[...a].sort((a,b)=>a-b),q=p=>sorted[Math.floor((sorted.length-1)*p)];return {mean:+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(3),p10:+q(.1).toFixed(3),p50:+q(.5).toFixed(3),p90:+q(.9).toFixed(3),p99:+q(.99).toFixed(3),max:+sorted.at(-1).toFixed(3)}}
 function combat(s,cl,accuracy=.75){const has=n=>s.got.has(n),[_,cd,cf]=cl,[wd,wf]=s.weapon;
 const statDamage=s.tuned?.15:.05,statRate=s.tuned?.12:.05,multi=s.tuned?1.4:1.2;
 const damage=cd*wd*(1+statDamage*Number(has(16))+statDamage*Number(has(31))), rate=cf*wf*(1+statRate*Number(has(32)));
 const primary=damage*rate*(has(25)?multi:1)*accuracy;
 const petCount=s.petCount,pet=petCount*.125*(1+(cl[0]==="hunter"?.02:0)+(has(47)?.1:0)+(s.selectedForm===8?.1:0))*(has(65)?1.05:1)*.75;
 // Sustained single-target proxy. Successful contacts modeled as Poisson, ICD gates not simulated; burn uptime and poison stacks are rough caps, not realized DPS.
 const contacts=rate*(has(25)?2:1)*accuracy;
 const burn=has(2)?.08*(1-Math.exp(-contacts*3)):0;
 const poisonProb=1-(has(9)?.85:1)*(has(35)?.8:1);
 const poison=.04*Math.min(3,Math.min(1,contacts*poisonProb)*4);
 const exposed=has(61)?.08*(1-Math.exp(-contacts*3)):0,curse=has(62)?.08*(1-Math.exp(-contacts*4)):0;
 const reaction=has(1)&&has(2)?.35*Math.min(.5,contacts/2):0;
 const echo=has(40)?damage*(has(25)?multi/2:1)*.4/8:0;
 const form=s.selectedForm===1&&has(2)?.30/4:s.selectedForm===2&&has(1)?.35/4:s.selectedForm===7?.40/5:0;
 const proxy=primary*(1+Math.min(.15,exposed+curse))+pet+burn+poison+reaction+echo+form;
 return {primary,pet,proxy,area:damage*rate*(has(25)?multi:1)*accuracy*(1+(has(24)?1:0)+(has(7)?1:0))+(has(22)?.4*damage*rate*accuracy:0)+pet};
 }
 const scenarios=[
 {id:"rush",policy:"rush",setWeight:1.5,petCap:2},
 {id:"shop",policy:"shop",setWeight:1.5,petCap:2},
 {id:"explore_w1",policy:"explore",setWeight:1,petCap:2},
 {id:"explore_w15",policy:"explore",setWeight:1.5,petCap:2},
 {id:"explore_w2",policy:"explore",setWeight:2,petCap:2},
 {id:"explore_pet1",policy:"explore",setWeight:1.5,petCap:1},
 {id:"ideal14",policy:"ideal",setWeight:1.5,petCap:2},
 {id:"explore_offense",policy:"explore",setWeight:1,petCap:2,tuned:true}
 ];
 const output={};
 for(const cfg of scenarios){
 const a={items:[],gold:[],shops:[],legendary:[],sets:[],resonance:[],pets:[],hpPotential:[],manaPotential:[],firstFormRank:[],rank:hp.map(()=>({items:[],primary:[],pet:[],proxy:[],area:[],ttk:[],ttk50:[],ttk90:[],ttkRevised:[]})),sources:{treasure:0,boss:0,shop:0,secret:0,shrine:0},rarities:Object.fromEntries(tiers.map(t=>[t,0])),fallbacks:0,unaffordable:0,extraTaken:0,extraOffers:0,shopOffers:0,duplicates:0,classes:Object.fromEntries(classes.map(c=>[c[0],{proxy:[],items:[]}]))};
 for(let seed=1;seed<=N;seed++){
  const r=rng(seed), resource=rng(seed^0x9E3779B9),cl=classes[(seed-1)%4],s={got:new Set(),counts:Array(sets.length).fill(0),gold:0,weapon:[1,1],petCount:0,selectedForm:-1,firstFormRank:0,shop:0,active:0,tuned:!!cfg.tuned};
  function draw(pool,k){const valid=i=>!s.got.has(i.num)&&(!pets.has(i.num)||s.petCount<cfg.petCap);
   let eligible=sourceItems[pool].map((xs,t)=>weights[pool][t]?xs.filter(valid):[]),w=weights[pool].map((x,t)=>eligible[t].length?x:0);
   if(!w.some(Boolean)&&pool!=="treasure"){a.fallbacks++;return draw("treasure",k)}if(!w.some(Boolean))return null;
   const t=pick([0,1,2,3,4],w,r),xs=eligible[t];return pick(xs,xs.map(i=>Math.min(2.5,(i.baseWeight||1)*(i.tags.some(t=>cl[3].includes(t))?1.2:1)*(i.tags.some(t=>tags[k].includes(t))?1.25:1)*(s.counts[member.get(i.num)]===2?cfg.setWeight:1))),r);
  }
  function acquire(i,p,k){if(!i)return false;if(s.got.has(i.num))throw Error("duplicate");s.got.add(i.num);a.sources[p]++;a.rarities[i.rarity]++;if(pets.has(i.num))s.petCount++;if(i.num===19)s.gold+=3;if(i.weaponProfileId){const v=wp[i.weaponProfileId];if(v&&v[0]*v[1]>s.weapon[0]*s.weapon[1]+1e-9)s.weapon=v}if([49,51,52,53,54,55,58,59,60].includes(i.num))s.active=i.num;const j=member.get(i.num);if(j!==undefined){s.counts[j]++;if(s.counts[j]===3&&s.selectedForm===-1){s.selectedForm=j;s.firstFormRank=k+1}}return true}
  for(let k=0;k<5;k++){
   let income=cfg.policy==="rush"?4+Math.floor(resource()*4):7+Math.floor(resource()*5);s.gold+=income;if(s.got.has(43))s.gold+=cfg.policy==="rush"?0:1;
   // Optional paid resource purchase (assumption); guaranteed treasure access intentionally abstracted.
   if(cfg.policy!=="ideal"&&resource()<(cfg.policy==="rush"?.45:.40)&&s.gold>=4)s.gold-=4;
   if(k===0||cfg.policy!=="rush"||resource()<.7)acquire(draw("treasure",k),"treasure",k);
   let taken=false;
   if(cfg.policy!=="rush"){
    if(cfg.policy==="ideal"){const i=draw("secret",k);a.extraOffers++;taken=acquire(i,"secret",k)}
    else {
     const offer=draw("shop",k);a.extraOffers++;a.shopOffers++;
     if(offer&&s.gold>=prices[offer.tier]){s.gold-=prices[offer.tier];taken=acquire(offer,"shop",k);s.shop++}else if(offer){a.unaffordable++}
     if(!taken&&cfg.policy==="explore"&&resource()<.65){const i=draw("secret",k);taken=acquire(i,"secret",k)}
    }
   }else if(resource()<.15){a.extraOffers++;taken=acquire(draw("secret",k),"secret",k)}
   if(taken)a.extraTaken++;
   const c=combat(s,cl),m=a.rank[k];m.items.push(s.got.size);m.primary.push(c.primary);m.pet.push(c.pet);m.proxy.push(c.proxy);m.area.push(c.area);m.ttk.push(hp[k]/c.proxy);m.ttk50.push(hp[k]/combat(s,cl,.5).proxy);m.ttk90.push(hp[k]/combat(s,cl,.9).proxy);m.ttkRevised.push([24,40,55,70,90][k]/c.proxy);
   if(k<4)acquire(draw("boss",k),"boss",k);
   if(s.got.size>2*(k+1)+k+1-(k===4?1:0)||s.petCount>cfg.petCap||s.gold<0)throw Error("invariant");
  }
  const last=combat(s,cl);a.items.push(s.got.size);a.gold.push(s.gold);a.shops.push(s.shop);a.legendary.push(Number([...s.got].some(n=>[30,40,60].includes(n))));a.sets.push(s.counts.filter(c=>c>=3).length);a.resonance.push(Number(s.counts.some(c=>c>=2)));a.pets.push(s.petCount);a.firstFormRank.push(s.firstFormRank);
  a.hpPotential.push(Number(s.got.has(12)));a.manaPotential.push(Number(s.got.has(36)));a.classes[cl[0]].proxy.push(last.proxy);a.classes[cl[0]].items.push(s.got.size);
 }
 const frac=(a,p)=>+(a.filter(p).length/a.length*100).toFixed(2);
 output[cfg.id]={config:cfg,runs:N,items:summary(a.items),gold:summary(a.gold),shopPurchases:summary(a.shops),legendaryPct:frac(a.legendary,x=>x>0),anyFormPct:frac(a.sets,x=>x>0),multipleFormsPct:frac(a.sets,x=>x>1),resonancePct:frac(a.resonance,x=>x>0),firstFormByRankPct:hp.map((_,i)=>frac(a.firstFormRank,x=>x>0&&x<=i+1)),petPct:frac(a.pets,x=>x>0),twoPetsPct:frac(a.pets,x=>x>1),sources:a.sources,rarities:a.rarities,fallbacks:a.fallbacks,unaffordableShopPct:a.shopOffers?+(100*a.unaffordable/a.shopOffers).toFixed(2):null,extraTakenPerRun:a.extraTaken/N,rank:a.rank.map(m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,summary(v)]))),classes:Object.fromEntries(Object.entries(a.classes).map(([k,v])=>[k,{proxy:summary(v.proxy),items:summary(v.items)}]))};
 }
 // Diversity: actual candidate signatures, no guest substitutions, 8 rooms per full exploration, soft roster and early gate.
 const b=input["bestiary-draft.json"], diversity={};
 for(const reg of b.regions.filter(r=>r.rank===1)){
  const all=b.rooms.filter(x=>x.regionId===reg.id),em=new Map(b.enemies.map(x=>[x.id,x]));
  for(const size of [7,9,12]){
   const unique=[],advanced=[],fallback=[],signatures=new Set();
   for(let seed=1;seed<=1000;seed++){
    const r=rng(seed),pool=[...reg.localEnemyIds];for(let i=pool.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
    const roster=new Set(pool.slice(0,size)),seen=new Set(),enc=new Set(),seq=[];let fb=0,adv=0;
    for(let i=0;i<8;i++){
     let valid=all.filter(x=>(x.minCombatRoomsCleared||0)<=i&&!seen.has(x.id)&&x.groups.every(g=>roster.has(g.enemyId)));
     if(!valid.length){fb++;valid=all.filter(x=>(x.minCombatRoomsCleared||0)<=i&&!seen.has(x.id))}
     if(!valid.length){fb++;valid=all.filter(x=>(x.minCombatRoomsCleared||0)<=i)}
     if(!valid.length)throw Error("no room");
     const x=pick(valid,valid.map(x=>x.groups.some(g=>!enc.has(g.enemyId))?1.5:1),r);seen.add(x.id);seq.push(x.id);for(const g of x.groups)enc.add(g.enemyId);if(x.minCombatRoomsCleared>0)adv++;
    }
    unique.push(enc.size);advanced.push(adv);fallback.push(fb);signatures.add(seq.join(","));
   }
   diversity[reg.id+"_"+size]={runs:1000,rooms:8,unique:summary(unique),fallback:summary(fallback),advanced:summary(advanced),distinctSequences:signatures.size};
  }
 }
 return {schemaVersion:"research-0.2",status:"executed_abstract_model_not_playtest",seedRange:[1,N],dataBlobShas:hashes,assumptions:{route,tiers,weights,classes:classes.map(c=>c[0]),regionTagsProxy:tags,accuracy:.75,petAccuracy:.75,baseF0PerSecond:1,fullCatalogAssumedSupported:true,noDeaths:true,treasureAccess:"abstracted; rush skip probability .3 after rank1",resourceIncome:"rush uniform integer 4–7, others 7–11; resource purchase 4 gold with probability .45/.40",secret:"explore .65 conditional on no purchase; rush .15; ideal guaranteed one free secret each rank; no bomb or key costs",shop:"one offer, immediately buy if affordable, no simultaneous offers",activeArtifact:"last acquired only; no active damage/healing modeled",combat:"single-target approximate primary+pet+burn+poison+exposed/cursed+fire/cold reaction+echo+selected set damage; no movement simulation; no active damage, crit, low-HP damage, return, special delivery or actual proc engine; area index assumes every permitted pierce hits distinct target, excludes statuses",offenseSensitivity:"IT-016/031 +15% each, IT-032 +12%, IT-025 two 0.70 shots; set weight 1; all else same; candidate, not approved",setSelection:"first complete form kept",weapon:"equip only if D×F improves, otherwise extract",diversity:"8 rooms, 1000 seeds per roster size and region; no geometry/guest substitution"},scenarios:output,diversity};
};
const names=["items-draft.json","sets-draft.json","bestiary-draft.json","bosses-draft.json","magic-draft.json"];const input={},hashes={};for(const name of names){const bytes=fs.readFileSync(path.join(__dirname,"..","data",name));input[name]=JSON.parse(bytes);hashes[name]=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");}console.log(JSON.stringify(simulate(input,hashes),null,2));
