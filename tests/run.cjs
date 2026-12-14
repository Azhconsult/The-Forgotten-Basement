// Fixed-step player. Reads room state for navigation. Only keyboard input affects the game.
const make=require('./core.cjs'),assert=require('node:assert/strict');
function run(seed,route,stop){
  const a=make(seed),{g}=a,{p}=g,phases=new Set();
  const dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
  function go(x,y,k){
    if(Math.abs(x)>1.3)k[x>0?'KeyD':'KeyA']=true;
    if(Math.abs(y)>1.3)k[y>0?'KeyS':'KeyW']=true;
  }
  let next,prev,goal,move=[0,0],steps=0;
  while(g.state==='playing'&&steps++<60000){
    if(stop?.(a))return a;
    let k={};
    if(g.enemies.length){
      const e=g.enemies.slice().sort((x,y)=>dist(p,x)-dist(p,y))[0];
      if(e.boss)phases.add(g.zone*2+Number(e.hp<=e.max/2));
      const x=e.x-p.x,y=e.y-p.y;
      k[Math.abs(x)>Math.abs(y)?(x>0?'ArrowRight':'ArrowLeft'):(y>0?'ArrowDown':'ArrowUp')]=true;
      if(steps%5===1){
        let max=-Infinity;
        for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
          const f=36/(Math.hypot(dx,dy)||1);
          const u=Math.max(36,Math.min(604,p.x+dx*f)),v=Math.max(70,Math.min(324,p.y+dy*f));
          let score=-Math.abs(u-320)*.013-Math.abs(v-197)*.02;
          for(const o of g.room.blocks)score-=Math.max(0,39-Math.max(Math.abs(o.x-u),Math.abs(o.y-v)))*2;
          score-=Math.min(Math.abs(e.x-u),Math.abs(e.y-v))*.8+Math.abs(Math.hypot(e.x-u,e.y-v)-145)*.27;
          for(const j of g.enemies)score-=Math.max(0,90-Math.hypot(u-j.x,v-j.y))*1.6;
          for(const b of g.hostile)for(const t of [.4,.8,1.3]){
            const d=Math.hypot(p.x+(u-p.x)*t-b.x-b.vx*t*.26,p.y+(v-p.y)*t-b.y-b.vy*t*.26);
            score-=Math.max(0,28-d)*5;
          }
          if(score>max){max=score;move=[dx*10,dy*10];}
        }
      }
      go(...move,k);
    }else{
      const m=g.map,r=g.room;
      if(prev!==r){
        prev=r;
        const queue=[[r.id]],seen=new Set();
        for(const path of queue){
          const j=path.at(-1);
          if(j===(stop?97:m.boss)){next=path[1];break;}
          seen.add(j);
          for(const i of m.rooms[j].doors)if(!seen.has(i))queue.push([...path,i]);
        }
      }
      goal=['pact','curse','altar'].includes(r.type)?null:r.loot.find(o=>!o.price&&(g.hearts[o.type]&&(g.hearts[o.type][0]!=='red'||p.hp<p.maxHp)||o.type==='item'&&!g.items[o.id][3]));
      if(goal&&dist(p,goal)<19){a.use('KeyF');goal=null;}
      if(!goal&&r.type==='boss'){
        goal=a.stairs()[g.floor===2?route-1:0];
        if(dist(p,goal)<20){a.use('KeyF');continue;}
      }
      if(!goal)goal=g.walls.find(w=>w.d===next-r.id);
      go(goal.x-p.x,goal.y-p.y,k);
    }
    a.step(1/60,k);
  }
  return [g.state,g.floor,p.hp,g.kills,Math.round(g.elapsed),phases.size];
}
module.exports=run;
if(require.main===module)for(const route of [1,2]){
  let result;
  for(let seed=1;seed<=25;seed++){
    result=run(seed,route);console.log({route,seed,result});
    if(result[0]==='won'&&result[5]===8)break;
  }
  assert.equal(result[0],'won');assert.equal(result[5],8);
}
