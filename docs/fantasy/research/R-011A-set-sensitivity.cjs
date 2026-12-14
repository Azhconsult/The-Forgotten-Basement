// R-011A set membership sensitivity and targeted model checks, Node.js >=18.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const simulate=function simulate(input,hashes,N=10000){
 const tiers=["common","uncommon","rare","epic","legendary"], weights={treasure:[40,30,20,9,1],boss:[55,35,10,0,0],shop:[35,40,20,5,0],secret:[10,25,45,18,2]}, prices=[12,12,16,20,Infinity], classes=[["hunter",1,1,["pet"]],["mage",1.05,.95,["arcane","mana"]],["shaman",1.1,.9,["elemental","totem"]],["warlock",1.1,.95,["curse","spirit"]]], regionTags=[["nature","pet","speed"],["poison","nature"],["fire","metal"],["fire","metal"],["fire","arcane"]], hp=[24,44,68,95,140], hpAlt=[24,40,55,70,90], wp={WP01:[1,1],WP02:[1.1,.9],WP03:[.75,1.3],WP04:[1.2,.8],WP05:[1.45,.65],WP06:[1.35,.75],WP07:[.8,1.2],WP08:[1.35,.7],WP09:[.95,1],WP10:[1.2,.8]};
 const base=input["items-draft.json"].items, extra=input["items-expansion-draft.json"].items, other=input["trinkets-consumables-draft.json"], all=[...base,...extra].map(x=>({...x,n:+x.id.slice(3),t:tiers.indexOf(x.rarity)})), petIds=new Set([41,42,46,123,124,125,126]), oldSets=input["sets-draft.json"].sets.map(s=>s.memberItemIds.map(id=>+id.slice(3)));
 const membershipAdd=[[81,82,83,85,88],[70,90,100,112,148],[101,113,124,140],[68,77,94,119,146],[79,92,147],[75,107,138,143],[69,93,114,129,135,137],[91,104,108,116,144],[120,123,125,126,131,132,136]];
 const extSets=oldSets.map((x,i)=>[...x,...membershipAdd[i]]), configs=[1,2,3,4].map(n=>({id:"members_plus"+n,size:150,resources:true,extended:true,memberLimit:n,setWeight:1}));
 const checks=[];function check(name,condition){if(!condition)throw Error("FAIL "+name);checks.push({name,pass:true})}
 check("238 unique catalog IDs",new Set([...all,...other.trinkets,...other.potions,...other.runes].map(x=>x.id)).size===238);
 check("extended membership disjoint and existing",new Set(extSets.flat()).size===extSets.flat().length&&extSets.flat().every(n=>all.some(i=>i.n===n)));
 function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
 function pick(a,w,r){let z=r()*w.reduce((s,v)=>s+v,0);for(let i=0;i<a.length;i++){z-=w[i];if(z<0)return a[i]}return a.at(-1)}
 function stats(a){const v=[...a].sort((a,b)=>a-b),q=p=>v[Math.floor((v.length-1)*p)];return {mean:+(a.reduce((s,x)=>s+x,0)/a.length).toFixed(4),p10:+q(.1).toFixed(4),p50:+q(.5).toFixed(4),p90:+q(.9).toFixed(4),p99:+q(.99).toFixed(4),max:+v.at(-1).toFixed(4)}}
 const pct=(n,d=N)=>+(100*n/d).toFixed(2);
 function ranked(items,r){const buckets=tiers.map(t=>items.filter(i=>i.rarity===t)),w=[50,35,14,1,0].map((x,i)=>buckets[i].length?x:0);const t=pick([0,1,2,3,4],w,r);return pick(buckets[t],buckets[t].map(()=>1),r)}
 function makeLedger(){return {used:new Set(),copied:new Set(),rerolled:new Set(),vamp:new Set(),trFlags:new Set(),heals:new Map(),exchange:new Set()}}
 function consume(l,id,valid){if(!valid||l.used.has(id))return false;l.used.add(id);return true}
 function reroll(l,id,valid){if(!valid||l.rerolled.has(id))return false;l.rerolled.add(id);return true}
 function copy(l,origin,kind,qty){if(l.copied.has(origin)||!["gold","key","bomb","red","blue"].includes(kind)||qty<1||qty>(kind==="gold"?2:1))return false;l.copied.add(origin);return true}
 function vampire(l,region,kills,missing){if(kills<4||l.vamp.has(region))return 0;l.vamp.add(region);return missing?1:0}
 function flag(l,key){if(l.trFlags.has(key))return false;l.trFlags.add(key);return true}
 function exchange(l,region,curHP,mana,maxMana){if(curHP<=1||mana>=maxMana||l.exchange.has(region))return false;l.exchange.add(region);return true}
 function heal(l,region){let n=l.heals.get(region)||0;if(n>=2)return false;l.heals.set(region,n+1);return true}
 function buff(s,group,val){s[group]=val;return s}
 const l=makeLedger();check("invalid use preserves consumable",!consume(l,"p1",false)&&!l.used.has("p1"));check("consume once",consume(l,"p1",true)&&!consume(l,"p1",true));check("reroll once same offer",!reroll(l,"offer",false)&&reroll(l,"offer",true)&&!reroll(l,"offer",true));check("copy origin cap and whitelist",!copy(l,"it","permanent",1)&&!copy(l,"g","gold",3)&&copy(l,"g","gold",2)&&!copy(l,"g","gold",1));check("copy through shared lineage",copy(l,"origin","key",1)&&!copy(l,"origin","key",1));check("vamp requires four eligible kills",vampire(l,1,3,true)===0&&vampire(l,1,4,true)===1&&vampire(l,1,8,true)===0);check("vamp full HP consumes opportunity",vampire(l,2,4,false)===0&&vampire(l,2,4,true)===0);check("trinket flag survives re-equip",flag(l,"region1:TR-025")&&!flag(l,"region1:TR-025"));check("shared HP mana exchange",!exchange(l,1,1,0,4)&&!exchange(l,1,3,4,4)&&exchange(l,1,3,0,4)&&!exchange(l,1,3,0,4));check("shared heal limit",heal(l,1)&&heal(l,1)&&!heal(l,1)&&heal(l,2));const buffs={};buff(buffs,"offense",.3);buff(buffs,"offense",.4);check("buff replaces not stacks",buffs.offense===.4);
 function combat(s,cl,cfg,accuracy=.75){
  const has=n=>s.got.has(n),sum=xs=>xs.reduce((a,[n,v])=>a+(has(n)?v:0),0),tr=s.tr?.id, last=xs=>[...s.got].filter(n=>xs.includes(n)).at(-1),tuned=!!cfg.tuned, [_,cd,cf]=cl,[wd,wf]=s.weapon;
  const dmg=cd*wd*(1+sum([[16,tuned?.15:.05],[31,tuned?.15:.05],[90,.05],[109,.05]])+(tr==="TR-001"?.05:0));
  const rate=cf*wf*(1+sum([[32,tuned?.12:.05],[76,.05],[85,.06],[110,.04]])+(tr==="TR-002"?.05:0));
  const crit=Math.min(1,(cl[0]==="rogue"?.03:0)+sum([[73,.05],[115,.07]])+(tr==="TR-007"?.03:0));
  let emit=last([25,96]),delivery=last([29,30,106,107]),multi=emit===25?(tuned?1.4:1.2):emit===96?1.2:1,contacts=emit===25?2:emit===96?3:1;
  // Conservative delivery adapter: suppress incompatible multishot, pierce and split. 29/30 unsupported exact profile => budget 1 proxy.
  if(delivery){multi=delivery===106?.9:delivery===107?1.1:1;contacts=1}
  const primary=dmg*rate*multi*accuracy*(1+.5*crit)*(has(78)?1.05:1), hits=rate*contacts*accuracy;
  const petDamage=1+(cl[0]==="hunter"?.02:0)+sum([[47,.1],[120,.15],[132,.12],[136,.1]])+(s.form===8?.1:0)+(tr==="TR-010"?.08:0);
  const petRate=1+sum([[65,.05],[131,.08]])+(tr==="TR-011"?.05:0);
  const pet=s.petCount*.125*petDamage*petRate*.75;
  const burnP=has(2)?1:has(100)?.25:0,chillP=has(1)?1:has(101)?.25:0,poisonP=1-(has(9)?.85:1)*(has(35)?.8:1)*(has(102)?.85:1);
  const burn=.08*(1-Math.exp(-hits*burnP*3*(1+sum([[70,.2],[90,.1],[112,.1]])+(tr==="TR-017"?.1:0))));
  const poison=.04*Math.min(3,Math.min(1,hits*poisonP)*4);
  const exposure=has(61)?1:has(75)?.2:0,exposed=.08*(1-Math.exp(-hits*exposure*3)),curse=has(62)?.08*(1-Math.exp(-hits*4)):0;
  const reaction=burnP&&chillP?.35*Math.min(.5,hits*Math.min(burnP,chillP)/2):0;
  const echo=(has(40)?dmg*(multi/contacts)*.4/8:0)+(has(104)?.3/6:0)+(has(117)?.25*hits/6:0)+(tr==="TR-028"?.2/8:0);
  const form=s.form===1&&burnP?.3/4:s.form===2&&chillP?.35/4:s.form===7?.4/5:0;
  const proxy=primary*(1+Math.min(.15,exposed+curse))+pet+burn+poison+reaction+echo+form;
  const split=last([22,105]),area=delivery?primary*(delivery===106||delivery===107?3:1)+pet:primary*(1+Number(has(7))+Number(has(24)))+(split?(split===22?.4:.36)*dmg*rate*accuracy:0)+pet;
  return {primary,pet,proxy,area,dmg,rate,crit};
 }
 const trScore=(tr,s,cl,cfg)=>{const prev=s.tr;s.tr=tr;const val=combat(s,cl,cfg).proxy;s.tr=prev;return val};
 const offensive={"PT-003":[.3,0,12],"PT-004":[0,.4,10],"PT-006":[0,0,12,.15],"PT-008":[0,.2,12],"PT-009":[.15,.15,10],"PT-022":[0,0,15,0,.25]};
 const burst={"RU-001":1.5,"RU-003":1,"RU-019":2,"RU-020":2.5,"RU-021":1}; // RU021 proxy .125*8, assumes nominal uptime, no extra target
 function bonus(c,held,time){if(!held)return 0;const a=offensive[held.id];if(a){const [d,f,t,crit=0,pet=0]=a;return Math.min(t,time)*(c.primary*((1+d)*(1+f)-1+crit*.5)+c.pet*pet)}return burst[held.id]||0}
 function ttk(c,held,H){let lo=0,hi=H/c.proxy;for(let i=0;i<24;i++){let t=(lo+hi)/2;if(t*c.proxy+bonus(c,held,t)>=H)hi=t;else lo=t}return hi}
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 const state=(ids=[],pets=0,tr=null)=>({got:new Set(ids),weapon:[1,1],petCount:pets,tr,form:-1});
 const standard=classes[0],cfg0={tuned:false};
 const c0=combat(state(),standard,cfg0,1),cPet=combat(state([41],1),standard,cfg0,1);
 check("unmodified primary at full accuracy",near(c0.primary,1));
 check("pet damage independent from hero equipment",near(cPet.pet,combat(state([41,16,31,32,25,22],1),standard,cfg0,1).pet));
 check("two pets exactly double pet channel",near(combat(state([41,42],2),standard,cfg0,1).pet,2*cPet.pet));
 check("emission latest wins",near(combat(state([25,96]),standard,cfg0,1).primary,1.2)&&near(combat(state([96,25]),standard,{tuned:true},1).primary,1.4));
 check("delivery suppresses multishot and split proxy",near(combat(state([25,22,106]),standard,cfg0,1).primary,.9)&&near(combat(state([25,22,106]),standard,cfg0,1).area,2.7));
 const pure={primary:1,pet:0,proxy:1};
 check("strength potion expires at 12 seconds",near(bonus(pure,{id:"PT-003"},12),3.6)&&near(bonus(pure,{id:"PT-003"},120),3.6));
 check("strength potion short boss",Math.abs(ttk(pure,{id:"PT-003"},10)-10/1.3)<.00001);
 check("strength potion long boss",near(ttk(pure,{id:"PT-003"},90),86.4)||Math.abs(ttk(pure,{id:"PT-003"},90)-86.4)<.00001);
 check("rune burst fixed and not scaled",near(bonus(pure,{id:"RU-020"},10),2.5)&&near(bonus({...pure,primary:10,proxy:10},{id:"RU-020"},10),2.5));
 check("unmodeled defensive consumable no DPS invented",bonus(pure,{id:"PT-012"},100)===0);
 const runOne=(cfg,seed,pools,member,sets)=>{
  const loot=rng(seed),resource=rng(seed^0x9E3779B9),special=rng(seed^0xA341316C),cl=classes[(seed-1)%4],s={got:new Set(),counts:Array(sets.length).fill(0),gold:0,keys:0,bombs:0,weapon:[1,1],petCount:0,form:-1,firstForm:0,tr:null,held:null,ledger:makeLedger(),serial:0};
  const m={rank:[],drops:{trinket:0,consumable:0,legacy:0},uses:{boss:0,reroll:0,copy:0,key:0,other:0},sources:{treasure:0,boss:0,shop:0,secret:0},trSwaps:0,consSwaps:0,shopOffers:0,unaffordable:0,treasureMiss:0,extra:0,fallback:0,maxPet:0};
  function valid(i){return !s.got.has(i.n)&&(!petIds.has(i.n)||s.petCount<(cfg.petCap||2))}
  function draw(pool,k,forcedTier=null,exclude=null){let a=pools[pool].map((xs,t)=>weights[pool][t]?xs.filter(i=>valid(i)&&i.n!==exclude):[]),w=weights[pool].map((v,t)=>a[t].length?v:0);if(forcedTier!==null){if(!a[forcedTier].length)return null;w=w.map((v,t)=>t===forcedTier?v:0)}
   if(!w.some(Boolean)){if(forcedTier===null&&pool!=="treasure"){m.fallback++;return draw("treasure",k)}return null}
   const t=pick([0,1,2,3,4],w,loot),xs=a[t];return pick(xs,xs.map(i=>Math.min(2.5,(i.baseWeight||1)*(i.tags.some(t=>cl[3].includes(t))?1.2:1)*(i.tags.some(t=>regionTags[k].includes(t))?1.25:1)*(s.counts[member.get(i.n)]===2?cfg.setWeight:1))),loot)}
  function take(i,source,k){if(!i)return false;if(!valid(i))throw Error("invalid acquisition");s.got.add(i.n);m.sources[source]++;if(petIds.has(i.n))s.petCount++;if(i.n===19)s.gold+=3;if(i.weaponProfileId){const v=wp[i.weaponProfileId];if(v&&v[0]*v[1]>s.weapon[0]*s.weapon[1]+1e-9)s.weapon=v}const j=member.get(i.n);if(j!==undefined){s.counts[j]++;if(s.counts[j]===3&&s.form<0){s.form=j;s.firstForm=k+1}}return true}
  function useHeld(kind,valid=true){if(!s.held||!consume(s.ledger,s.held.instance,valid))return false;s.held=null;m.uses[kind]++;return true}
  function heldScore(i){const c=combat(s,cl,cfg);return i.id==="RU-013"?4:i.id==="RU-014"?3:i.id==="RU-011"?(!s.keys?5:1):bonus(c,i,100)+(["PT-005","PT-012","PT-016","RU-006","RU-024"].includes(i.id)?1:0)}
  function offer(pool,k){let i=draw(pool,k);const offerId=k+":"+pool;if(i&&s.held?.id==="RU-013"){const alt=draw(pool,k,i.t,i.n);if(alt&&reroll(s.ledger,offerId,true)){useHeld("reroll");i=alt}}return i}
  for(let k=0;k<5;k++){
   let rooms=cfg.rush?5:8;
   for(let j=0;j<rooms;j++){
    const u=resource(),origin=k+":"+j;let kind,qty=1;
    if(cfg.resources&&u<.08){m.drops.trinket++;const tr=ranked(other.trinkets,special);if(!s.tr||trScore(tr,s,cl,cfg)>trScore(s.tr,s,cl,cfg)+1e-9){s.tr={...tr,instance:++s.serial};m.trSwaps++}}
    else if(cfg.resources&&u<.20){m.drops.consumable++;const a=special()<2/3?other.potions.slice(2):other.runes,found=ranked(a,special);if(!s.held||heldScore(found)>heldScore(s.held)){s.held={...found,instance:++s.serial};m.consSwaps++}}
    else{m.drops.legacy++;const v=resource();if(v<.65){kind="gold";qty=1+Math.floor(resource()*3)}else if(v<.76)kind="key";else if(v<.87)kind="bomb";else if(v<.94)kind="red";else kind="blue";
     const add=()=>{if(kind==="gold")s.gold+=qty;else if(kind==="key")s.keys++;else if(kind==="bomb")s.bombs++};add();
     if(s.held?.id==="RU-014"&&["gold","key","bomb"].includes(kind)&&copy(s.ledger,origin,kind,Math.min(qty,2))){if(kind==="gold")s.gold+=Math.min(qty,2);else add();useHeld("copy")}
    }
   }
   if(k===0)take(offer("treasure",k),"treasure",k);
   else{let opened=false;if(!s.keys&&s.held?.id==="RU-011")opened=useHeld("key");if(!opened&&!s.keys&&!cfg.rush&&s.gold>=3){s.gold-=3;s.keys++}if(!opened&&s.keys){s.keys--;opened=true}if(opened)take(offer("treasure",k),"treasure",k);else m.treasureMiss++;}
   let taken=false;if(!cfg.rush){m.shopOffers++;const i=offer("shop",k);if(i&&s.gold>=prices[i.t]){s.gold-=prices[i.t];taken=take(i,"shop",k)}else if(i)m.unaffordable++}
   if(!taken&&s.bombs&&resource()<(cfg.rush?.30:.65)){s.bombs--;taken=take(offer("secret",k),"secret",k)}
   if(taken)m.extra++;
   const c=combat(s,cl,cfg),held=s.held,boost=bonus(c,held,9999)>0, tBase=hp[k]/c.proxy,tBuff=ttk(c,boost?held:null,hp[k]),tAlt=ttk(c,boost?held:null,hpAlt[k]);
   m.rank.push({items:s.got.size,proxy:c.proxy,area:c.area,pet:c.pet,ttk:tBase,ttkBuff:tBuff,ttkAlt:tAlt,held:!!s.held,tr:!!s.tr,boost});
   if(boost)useHeld("boss");
   if(k<4)take(offer("boss",k),"boss",k);
   if(s.got.size>2*(k+1)+Math.min(k+1,4)||s.got.size>14||s.petCount>(cfg.petCap||2)||s.gold<0||s.keys<0||s.bombs<0||s.ledger.used.size!==Object.values(m.uses).reduce((a,b)=>a+b,0))throw Error("run invariant "+cfg.id+" "+seed);
  }
  return {...m,items:s.got.size,gold:s.gold,keys:s.keys,bombs:s.bombs,forms:s.counts.filter(c=>c>=3).length,resonance:s.counts.some(c=>c>=2),firstForm:s.firstForm,legendary:[...s.got].some(n=>all[n-1].rarity==="legendary"),pets:s.petCount,unique:[...s.got].length};
 };
 // Replace key-rune handling with explicit opened boolean in source before execution, see outside function.
 function evaluate(cfg,count=N){
  const catalog=all.slice(0,cfg.size),sets=cfg.extended?oldSets.map((x,i)=>[...x,...membershipAdd[i].slice(0,cfg.memberLimit)]):oldSets,member=new Map(sets.flatMap((s,i)=>s.map(n=>[n,i]))),pools=Object.fromEntries(Object.keys(weights).map(p=>[p,tiers.map((_,t)=>catalog.filter(i=>i.t===t&&i.pools.includes(p)))]));
  const a=[];for(let seed=1;seed<=count;seed++)a.push(runOne(cfg,seed,pools,member,sets));
  const avg=k=>stats(a.map(x=>x[k])),sum=(group,k)=>a.reduce((n,x)=>n+x[group][k],0);
  return {config:cfg,runs:count,items:avg("items"),gold:avg("gold"),formsPct:pct(a.filter(x=>x.forms).length,count),multiFormsPct:pct(a.filter(x=>x.forms>1).length,count),resonancePct:pct(a.filter(x=>x.resonance).length,count),firstFormByRankPct:hp.map((_,k)=>pct(a.filter(x=>x.firstForm&&x.firstForm<=k+1).length,count)),legendaryPct:pct(a.filter(x=>x.legendary).length,count),petPct:pct(a.filter(x=>x.pets).length,count),twoPetsPct:pct(a.filter(x=>x.pets>1).length,count),treasureMiss:avg("treasureMiss"),extra:avg("extra"),trSwaps:avg("trSwaps"),consSwaps:avg("consSwaps"),drops:Object.fromEntries(["trinket","consumable","legacy"].map(k=>[k,sum("drops",k)/count])),uses:Object.fromEntries(["boss","reroll","copy","key","other"].map(k=>[k,sum("uses",k)/count])),sources:Object.fromEntries(["treasure","boss","shop","secret"].map(k=>[k,sum("sources",k)/count])),unaffordableShopPct:pct(a.reduce((n,x)=>n+x.unaffordable,0),a.reduce((n,x)=>n+x.shopOffers,0)||1),rank:hp.map((_,k)=>({...Object.fromEntries(["items","proxy","area","pet","ttk","ttkBuff","ttkAlt"].map(v=>[v,stats(a.map(x=>x.rank[k][v]))])),boostPct:pct(a.filter(x=>x.rank[k].boost).length,count),trPct:pct(a.filter(x=>x.rank[k].tr).length,count)})),invariantViolations:0};
 }
 const a=evaluate(configs[0],100),b=evaluate(configs[0],100);check("100-seed repeat deterministic",JSON.stringify(a)===JSON.stringify(b));
 const results=Object.fromEntries(configs.map(cfg=>[cfg.id,evaluate(cfg)]));
 check("no item cap breach in all runs",Object.values(results).every(r=>r.items.max<=14&&r.rank[0].items.max<=2));
 check("no permanent resource duplication",Object.values(results).every(r=>Math.abs(r.items.mean-Object.values(r.sources).reduce((a,b)=>a+b,0))<.001));
 check("membership limits recorded",Object.values(results).every(r=>r.config.memberLimit>=1&&r.config.memberLimit<=4));
 check("no resource roll count inflation",Object.values(results).every(r=>Math.abs(Object.values(r.drops).reduce((a,b)=>a+b,0)-(r.config.rush?25:40))<1e-9));
 return {schemaVersion:"research-0.1",status:"executed_abstract_model_not_playtest",seedRange:[1,N],dataBlobShas:hashes,assumptions:{route:["S01","S04","F01","F02","F03"],roomsPerRank:8,rushRooms:5,resourceRoll:"8% TR, 12% held PT/RU, else legacy (65% gold 1–3; 11% key; 11% bomb; 7% red; 6% blue). Legacy-only in no-resource configs.",secret:"bomb + probability .65 explore/.30 rush",treasure:"first free; later key or key rune, buy key at 3 gold if explore; otherwise skip",shop:"one permanent offer, buy if affordable, no paid trinket/consumable offers modeled",sets:"old membership vs candidate disjoint extension; x1/x1.5 within-tier, no extra drops",heldPolicy:"one slot, choose highest approximate combat/economy score; use modeled offensive potions/runes at boss, reroll/copy/key on opportunity; other effects unmodeled",trinketPolicy:"one slot, greedily choose highest sustained proxy, no economy/defense trinket benefits modeled",combat:"D0F0 normalized, F0=1/s, accuracy .75, independent pets .75; approximate direct, burn/poison/expose/curse, limited echo, crit, set proc and select offensive buffs; no movement, mortality, active mana damage, shield/healing or full elemental engine; delivery overrides multishot/split conservative proxy, not implemented contract",hp:[24,44,68,95,140],hpAlt:[24,40,55,70,90],tuned:"IT016/031 +15%, IT032 +12%, IT025 2x.70; not approved",rng:"independent loot/resource/special streams; fixed seed per run; class seed mod4",noMortality:true},candidateSetMembershipOrder:membershipAdd.map((ids,i)=>({setId:"SET"+String(i+1).padStart(2,"0"),ids:ids.map(n=>"IT-"+String(n).padStart(3,"0"))})),checks,results};
};
const names=["items-draft.json","items-expansion-draft.json","trinkets-consumables-draft.json","sets-draft.json","bosses-draft.json"],input={},hashes={};for(const n of names){const b=fs.readFileSync(path.join(__dirname,"..","data",n));input[n]=JSON.parse(b);hashes[n]=crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");}console.log(JSON.stringify(simulate(input,hashes),null,2));
