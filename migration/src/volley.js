// Fixed 60 Hz. Telegraph and emission share the same trajectories.
export function volley(region,v,s,turn,depth){
 const shots=[],tau=2*Math.PI,n=v?.count??8,speed=122+8*depth
 const add=(angle,mult=1,curve=0,x=0,y=0,range=395)=>{
  shots.push({x:s.x+x,y:s.y+y,a:s.aim+angle+(depth>1?(depth-1)*.075*turn:0),speed:speed*mult,curve:curve+(depth>1?(depth%2?1:-1)*.0015*(depth-1):0),remaining:range,damage:v?.rank?1:.5,spore:true})
 }
 if(s.attack==='roots'&&v?.final){
  for(let i=0;i<16;i++)if(i%8>=2)add(Math.PI*i/8+turn*.32,(s.phase===1?116:148)/speed,s.phase===1?.008:-.012,0,0,450)
 }else if(s.attack==='sweep'&&v&&[2,4].includes(v.id)){
  const fan=region==='prison'&&v.id===2&&depth===1?n-2:n
  for(let i=0;i<fan;i++)add(((i+.5)/fan-.5)*tau/3)
 }else if(s.attack==='slam'){
  for(let i=0;i<n;i++){
   const a=tau*(i+.5)/n,side=i%2?1:-1
   if(region==='garden'){
    switch(v.id){
     case 0:add(a,i%2?.75:1.05,.003);break // seeds drift together
     case 1:add(side*(.33+.14*Math.floor(i/2)),1.22);break // tusks leave a central lane
     case 2:add((i-(n-1)/2)*.21,1.3,side*.004);break
     case 3:add(a,.85,side*.012);break // crossing threads
     case 4:add(a,1,s.phase===1?.009:-.009);break
    }
   }else{
    switch(v?.id){
     case 1:add((Math.floor(i/2)-(n/2-1)/2)*.29+side*.52,1,0,side*27);break
     case 2:add(a,1.27,0,0,0,510);break
     case 3:add(a,i%3===0?1.36:.77,0,0,0,330);break
     case 4:add(a+turn*.28,1.08,side*.006);break
     default:add(a)
    }
   }
  }
 }
 return shots
}
