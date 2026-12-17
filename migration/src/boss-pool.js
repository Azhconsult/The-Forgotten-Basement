import {floors} from './roster091.js'
const names={
 prison:['Страж грибницы','Двуглавый сморчок','Шипастый споронос','Горящий панцирь','Царь плесени'],
 garden:['Яблочный пастырь','Терновый секач','Грач-похититель','Вдова сада','Корень проклятия']
}
const champions=['','Лазурь','Багрянец','Янтарь','Малахит','Аметист']
const hue=[0,178,324,33,96,243]
export const weights=[40,27,18,11,4]
export function selectBoss(seed,region,depth){
 let x=(seed^(region==='garden'?0x3817a:0x826b3)^Math.imul(depth,0xa0bf))>>>0
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);x^=x>>>16
 const roll=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)}
 const final=region==='garden'&&depth===5
 let t=roll(100),id=weights.findIndex(w=>(t-=w)<0)
 const index=(depth-2)*5+id
 const rank=roll(100)<15+depth*2?1+roll(5):0
 const patternShift=(depth-1)%4
 return {id,rank,final,depth,index,key:region+'-'+depth+'-'+id,name:(depth===1?names[region]:floors[region][depth-2])[id]+(rank?' · '+champions[rank]:''),
  frame:region==='garden'?4+id:id-1,tint:hue[rank],
  hp:Math.round((90+id*9+16*(depth-1))*(rank?1.12:1)*(final?1.25:1)),
  speed:1.15+.09*depth+.08*id+(rank===1?.26:0),damage:rank?2:1,
  count:[8,10,7,9,12][id]+(rank===3?2:0),minions:rank===4?3:2,recovery:rank===5?.78:1,
  pattern:(region==='prison'?[[0,1,2,3],[2,1,2,0],[0,2,0,1],[3,1,3,2],[2,3,1,0,1]]:
   [[2,0,1,3],[3,0,3,1],[0,3,2,0],[2,2,0,1],[1,2,3,0,1,2]])[id].map((n,i)=>depth===1?n:(n+patternShift+(i===1?id+depth:0))%4)}
}
