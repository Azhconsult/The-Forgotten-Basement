// Tick times come from the combat controller. The attack hits on column 3.
export function sporeFrame(s,age,moving,attack,recovery){
 if(s.state==='dying'||s.defeated)return ['death',s.defeated?5:Math.min(5,Math.floor((90-s.ticks)/15))]
 if(s.state==='windup'){
  const t=1-s.ticks/attack.windup
  return ['attack',t<.22?0:t<.57?1:2]
 }
 if(s.state==='active')return ['attack',3]
 if(s.state==='recover'){
  const t=recovery-s.ticks
  return ['attack',t<5?3:t<13?4:t<22?5:0]
 }
 if(s.state==='phaseShift')return ['attack',s.ticks>24?1:2]
 return moving?['walk',Math.floor(age/6)%6]:['attack',0]
}
export function drawSpore(c,images,row,pose){
 const [action,k]=pose
 c.imageSmoothingEnabled=true
 c.imageSmoothingQuality='high'
 c.drawImage(images[action+'092'],192*k,192*row,192,192,-83,-150,166,166)
}
