// Pure geometry helper for DUNGEON-003. The adapter supplies the true room footprint and collision state.
export const DOOR_WIDTH=96, ENTRY_DEPTH=64, COOLDOWN_TICKS=15;
const normal={n:[0,-1],e:[1,0],s:[0,1],w:[-1,0]};
export const opposite={n:'s',e:'w',s:'n',w:'e'};
export function doorState(port,room,links){
 if(!port||!port.discovered)return 'wall';
 if(!room.cleared)return 'combat-locked';
 if(port.requiresKey&&!links[port.linkId]?.unlocked)return 'key-locked';
 return 'open';
}
export function crossedPort(prev,next,port,bodyRadius=0){
 const [nx,ny]=normal[port.side];
 const depth=p=>(p.x-port.x)*nx+(p.y-port.y)*ny;
 const a=depth(prev),b=depth(next);
 if(a>0||b<=0||b<=a)return false;
 const t=-a/(b-a),x=prev.x+(next.x-prev.x)*t,y=prev.y+(next.y-prev.y)*t;
 const tangent=Math.abs((x-port.x)*ny-(y-port.y)*nx);
 return tangent+bodyRadius<=DOOR_WIDTH/2;
}
export function spawnAtPort(port){const [nx,ny]=normal[port.side];return {x:port.x-nx*ENTRY_DEPTH,y:port.y-ny*ENTRY_DEPTH};}
export function tryCross(prev,next,port,dest,room,links,gate,tick,bodyRadius=0){
 if(doorState(port,room,links)!=='open'||tick<gate.until||!gate.armed||!crossedPort(prev,next,port,bodyRadius))return null;
 if(!dest||dest.side!==opposite[port.side]||dest.otherPort!==port.id||port.otherPort!==dest.id)return null;
 gate.until=tick+COOLDOWN_TICKS;gate.armed=false;
 return {roomId:dest.owner,portId:dest.id,position:spawnAtPort(dest)};
}
export function armOutsideTrigger(gate,p,port,bodyRadius=0){
 const [nx,ny]=normal[port.side];
 if((p.x-port.x)*nx+(p.y-port.y)*ny<=-ENTRY_DEPTH-bodyRadius)gate.armed=true;
}
