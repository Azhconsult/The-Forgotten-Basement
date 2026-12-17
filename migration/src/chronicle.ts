import rewards from '../data/rewards.json' with {type:'json'}
export type Ledger={prison:number[],garden:number[]}
export type Victory={region:keyof Ledger,depth:number,id:number,rank:number}
export function blankLedger():Ledger{return {prison:[0,0,0,0,0],garden:[0,0,0,0,0]}}
export function validLedger(v:Ledger){
 return !!v&&[v.prison,v.garden].every(row=>Array.isArray(row)&&[5,25].includes(row.length)&&row.every(mask=>Number.isInteger(mask)&&mask>=0&&mask<=63))
}
export function recordVictory(ledger:Ledger,v:Victory){
 const row=ledger[v.region]
 if(!row||!Number.isInteger(v.id)||v.id<0||v.id>4||!Number.isInteger(v.rank)||v.rank<0||v.rank>5)throw RangeError('boss')
 const depth=v.depth??1
 if(!Number.isInteger(depth)||depth<1||depth>5)throw RangeError('depth')
 if(depth>1&&row.length===5)row.push(...Array(20).fill(0))
 row[(depth-1)*5+v.id]|=1<<v.rank
}
// Future progression uses the ledger only after the open development pool is switched off.
const unlocks={prison:[101,102,104,111,112],garden:[106,107,105,110,113]}
export function discoveries(l:Ledger){
 const ids=new Set<number>()
 for(const region of ['prison','garden'] as const){
  const row=l[region]
  row.forEach((mask,i)=>{if(mask)ids.add(unlocks[region][i%5])})
  if(row.some(mask=>mask>1))ids.add(region==='prison'?103:108)
 }
 if(l.prison.some(Boolean)&&l.garden.some(Boolean))ids.add(109)
 return rewards.filter(([id])=>ids.has(Number(String(id).slice(3))))
}
