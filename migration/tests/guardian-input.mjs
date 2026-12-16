// Fixed-step input only. Serializable for the browser replay.
export function guardianInput(s,p){
 const dodge=(s.state==='windup'&&s.ticks<=40&&['charge','roots'].includes(s.attack))||s.state==='active'
 const x=s.x<320?800:s.x>640?130:p.x<480?120:810
 const y=dodge?(s.y>280?155:430):s.y
 const keys=[s.x>p.x?'arrowright':'arrowleft']
 if(Math.abs(p.x-x)>10)keys.push(p.x<x?'d':'a')
 if(Math.abs(p.y-y)>6)keys.push(p.y<y?'s':'w')
 return keys
}
