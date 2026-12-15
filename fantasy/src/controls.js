$('landscape').onchange=()=>chooseRoom(WolfLab.enabled()?WolfLab.room.mode:'ambush')
$('startTrail').onclick=()=>Challenge.start($('roomSeed').value)
function chooseRoom(id){
 Challenge.stop();Relics.cancel();Spoils.dismiss()
 if(id==='targets')$('landscape').value='-1'
 if(id==='targets')WolfLab.enable(false)
 else WolfLab.select(id)
 $('species').value=['spider','brood','mixed'].includes(id)?'spider':['trail','boar'].includes(id)?'boar':['archer','ambush'].includes(id)?'archer':'wolf'
 $('species').onchange()
 reset();$('formation').value=id
 $('wolfToggle').textContent=WolfLab.enabled()?'К мишеням':'Начать бой с волком'
 cv.focus()
}
$('formation').onchange=()=>chooseRoom($('formation').value)
$('wolfToggle').onclick=()=>chooseRoom(WolfLab.enabled()?'targets':'duel')
$('wolfReset').onclick=()=>Challenge.active()?Challenge.start($('roomSeed').value,Relics.state().keep):chooseRoom(WolfLab.enabled()?WolfLab.room.mode:'duel')
$('wolfHP').onchange=()=>{WolfLab.setShowHP($('wolfHP').checked);cv.focus()}
