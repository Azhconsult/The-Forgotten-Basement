"""Small adapters for opt-in laboratory controls from the source build."""
def training(cut,line):
 return [
 cut('const bg=document.createElement','const gearDefs='),
 line('function drawTarget('),line('const itemLocations='),line('const groundGear='),
 line('function nearestGear('),
 line('function pickGear('),
 line('function drawGroundGear('),
 cut("let groundMode='fx'","const fxButtons=").replace('refreshFx();',''),
 line('function smokeStep('),
 line('function preset(').replace('refreshFx();cv.focus()',''),
 line('function hitVector(').replace("$('hitSource').value",'settings.hitSource'),
 cut('function directHurt()', 'function revive()').replace('cv.focus({preventScroll:true})','')]
