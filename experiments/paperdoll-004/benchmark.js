// The scene runs the test locally. A hidden tab would invalidate frame timing.
let measuring=false,abortTest=false
document.addEventListener('visibilitychange',()=>{if(measuring&&document.hidden)abortTest=true})
async function benchmark(){
 if(measuring){abortTest=true;return}
 if(!scene||window.busy)return
 const controls=[...document.querySelectorAll('button:not(#bench),input,select')]
 const old={count:$('amount').value,play:playing}
 const report=$('report'),button=$('bench')
 const phases=[[2,'Старт'],[100,'100'],[300,'300'],[600,'600'],[2,'Возврат']]
 const results=[]
 measuring=true;abortTest=false
 controls.forEach(c=>c.disabled=true)
 if(!playing)toggle()
 button.textContent='Остановить'
 try{
  for(const [size,name] of phases){
   if(abortTest)break
   report.textContent='Замер · '+size+' героев'
   $('amount').value=String(size)
   await refresh()
   const frame=()=>new Promise(r=>scene.events.once('postupdate',r))
   const warm=performance.now()
   while(!abortTest&&performance.now()-warm<850)await frame()
   const start=performance.now()
   let ticks=0
   while(!abortTest&&performance.now()-start<2200){await frame();ticks++}
   if(!abortTest)results.push(name+' — '+(1000*ticks/(performance.now()-start)).toFixed(1))
  }
  report.textContent=abortTest?'Замер остановлен':$('renderer').textContent+' · FPS · '+results.join('   /   ')
 }finally{
  $('amount').value=old.count
  if(playing!==old.play)toggle()
  try{await refresh()}finally{
   controls.forEach(c=>c.disabled=false)
   measuring=false;button.textContent='Замерить FPS'
  }
 }
}
$('bench').onclick=benchmark
