// DUNGEON-003 / task 01. Use the existing S01 art, N/E/S/W order.
// This pass is baked into one reusable dungeon terrain canvas, not into the map or collision logic.
export function paintDungeonBoundary(c,prop,doors){
 const portal=[
  {x:480,y:40,a:0},
  {x:920,y:285,a:Math.PI/2},
  {x:480,y:500,a:Math.PI},
  {x:40,y:285,a:-Math.PI/2}
 ]
 for(const side of [0,2])for(let i=0;i<11;i++){
  if(i===5&&doors[side]!=='wall')continue
  prop(c,i===2||i===8?'torch':i%3?'wall':'ivy',70+i*82,side===0?26:516,90)
 }
 for(const side of [1,3]){
  const ys=doors[side]==='wall'?[65,147,229,311,393,475]:[65,147,204,366,423,475]
  ys.forEach((y,i)=>prop(c,i%2?'wall':'ivy',side===1?936:24,y,92,portal[side].a))
 }
 for(const x of [26,934])for(const y of [25,515])prop(c,'corner',x,y,58)
 for(let side=0;side<4;side++)if(doors[side]!=='wall'){
  const {x,y,a}=portal[side]
  prop(c,doors[side],x,y,84,a)
 }
}
