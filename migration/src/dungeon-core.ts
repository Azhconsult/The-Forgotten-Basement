// Strict TypeScript port of the frozen donor. dungeon.js remains the executable oracle.
export type RoomType='start'|'fight'|'boss'|'shop'|'treasure'|'trial'|'altar'|'curse'|'exchange'|'choice'|'pact'|'SECRET'|'SUPER_SECRET'|'ULTRA_SECRET'|'red'
export type DungeonRoom={id:number,type:RoomType,seed:number,doors:number[],visited:boolean,discovered:boolean,cleared:boolean,rewardClaimed:boolean,blocks:unknown[],loot:unknown[],mobs:unknown[]}
export type DungeonMap={legacy:boolean,main:number[],rooms:Record<number,DungeonRoom>,boss:number,sup:number,secret:number,ultra:number,via:number[],near:(i:number)=>number[],room:(id:number,type:RoomType)=>DungeonRoom,link:(a:DungeonRoom,b:DungeonRoom)=>void,attempt:number,fallback:boolean}
type SecretOption={i:number,a:number[]}
type PassageContext={map:DungeonMap,room:DungeonRoom}
  const specialsList=["altar","curse","exchange","choice","pact"] as const;
  function chooseSecret(options:SecretOption[],roll:(n:number)=>number):number{
    const weights=[0,1,5,30,100];
    let ticket=roll(options.reduce((sum,o)=>sum+weights[o.a.length],0));
    return options.find(o=>(ticket-=weights[o.a.length])<0)!.i;
  }
  function dungeon(seed:number,floor:number,route:number,limit=100,legacy=false):DungeonMap{
    const salt=seed^Math.imul(floor,0x45d9f3b)^(route===2?0x8bc01e:0);
    function mix(x:number){
      x=Math.imul(x^(x>>>16),0x7feb352d);
      x=Math.imul(x^(x>>>15),0x846ca68b);
      return (x^(x>>>16))>>>0;
    }
    function near(i:number){
      return [i-13,i+1,i+13,i-1].filter(j=>j>=0&&j<169&&Math.abs(j%13-i%13)<=1);
    }
    function room(id:number,type:RoomType):DungeonRoom{
      return {id,type,seed:mix(salt^id),doors:[],visited:false,discovered:false,
        blocks:[],rewardClaimed:false,cleared:false,loot:[],mobs:[]};
    }
    function link(a:DungeonRoom,b:DungeonRoom){
      if(!a.doors.includes(b.id)){a.doors.push(b.id);b.doors.push(a.id);}
    }
    function bfs(rooms:Record<number,DungeonRoom>,start:number){
      const queue=[start],d:Record<number,number>={[start]:0};
      for(const i of queue)for(const j of rooms[i].doors){
        if(d[j]===undefined){d[j]=d[i]+1;queue.push(j);}
      }
      return d;
    }
    for(let attempt=0;attempt<=limit;attempt++){
      const fallback=attempt===limit;
      let s=fallback?371:mix(salt+Math.imul(31,attempt));
      function roll(n:number){s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(n*s/4294967296);}
      const rooms:Record<number,DungeonRoom>={},main=[84],n=8+roll(7);
      rooms[84]=room(84,"start");
      const fringe=()=>[...new Set(main.flatMap(near))].filter(i=>!rooms[i]);
      while(main.length<n){
        const open=fringe(),i=open[roll(open.length)];
        rooms[i]=room(i,"fight");
        for(const j of near(i))if(rooms[j])link(rooms[i],rooms[j]);
        main.push(i);
      }
      const fromStart=bfs(rooms,84);
      const rest=main.slice(1).sort((a,b)=>fromStart[b]-fromStart[a]);
      // A closed door cannot substitute for an empty cell. Keep three empty neighbours.
      const boss=legacy?rest[0]:rest.find(i=>rooms[i].doors.length===1&&near(i).length===4);
      if(boss===undefined||fromStart[boss]<3)continue;
      rest.splice(rest.indexOf(boss),1);
      rooms[boss].type="boss";
      // Keep at least one fight between the entrance and the boss.
      const gate=rooms[boss].doors.find(i=>fromStart[i]===fromStart[boss]-1);
      const specials=rest.filter(i=>i!==gate);
      for(const type of ["shop","treasure","trial"] as const){
        rooms[specials.splice(roll(specials.length),1)[0]].type=type;
      }
      const candidates=specials.filter(i=>rooms[i].type==="fight");
      const bonus=candidates[mix(salt+attempt)%candidates.length];
      rooms[bonus].type=specialsList[mix(salt+13)%specialsList.length];
      if(legacy){
        const safe=new Set([84]);
        for(const i of safe)for(const j of rooms[i].doors){
          if(!["fight","trial"].includes(rooms[j].type))safe.add(j);
        }
        if(safe.has(boss))continue;
      }
      const fromBoss=bfs(rooms,boss),adj=(i:number)=>near(i).filter(j=>rooms[j]);
      const edges=fringe().map(i=>({i,a:adj(i)}));
      const single=edges.filter(({a})=>a.length===1&&rooms[a[0]].type==="fight")
        .sort(({a:[a]},{a:[b]})=>fromStart[b]-fromStart[a]||fromBoss[a]-fromBoss[b]);
      if(!single.length)continue;
      const sup=single[0].i;
      rooms[sup]=room(sup,"SUPER_SECRET");
      const eligible=edges.filter(({i,a})=>i!==sup&&!near(i).includes(sup)&&!a.includes(boss));
      let options=eligible.filter(o=>o.a.length>=2);
      if(!options.length&&!legacy&&floor===1&&attempt>=5)options=eligible;
      if(!options.length)continue;
      // Only resume the old geometry for a floor already in progress before this patch.
      const secret=legacy?options.map(({i,a})=>({i,score:10+roll(5)-(a.length===2?3:0)}))
        .sort((a,b)=>b.score-a.score)[0].i:chooseSecret(options,total=>Math.floor(mix(s^main[0])*total/4294967296));
      rooms[secret]=room(secret,"SECRET");
      const red=fringe().filter(i=>adj(i).every(j=>j!==sup&&j!==secret&&j!==boss));
      const choices:{i:number,via:number[],score:number}[]=[];
      for(const i of new Set(red.flatMap(near))){
        if(rooms[i]||adj(i).length)continue;
        const via=near(i).filter(j=>red.includes(j));
        if(via.length<2)continue;
        const sources=new Set(via.flatMap(adj));
        const premium=[...sources].some(j=>["shop","treasure"].includes(rooms[j].type));
        choices.push({i,via,score:(sources.size>=3?2:0)+Number(premium)});
      }
      if(!choices.length)continue;
      const {i:ultra,via}=choices.sort((a,b)=>b.score-a.score)[0];
      rooms[ultra]=room(ultra,"ULTRA_SECRET");
      const valid=Object.keys(fromStart).length===n&&Object.keys(rooms).length===n+3&&
        main.every(i=>rooms[i].doors.every(j=>near(i).includes(j)&&rooms[j].doors.includes(i)))&&
        (legacy||adj(boss).length===1)&&adj(sup).length===1&&adj(secret).length>0&&!adj(ultra).length&&
        via.every(i=>!rooms[i]&&adj(i).some(j=>main.includes(j)));
      if(valid)return {legacy,main,rooms,boss,sup,secret,ultra,via,near,room,link,attempt,fallback};
    }
    throw Error("Неверная геометрия резервного этажа");
  }

export {chooseSecret,dungeon}
export function passages(g:PassageContext){
  const hidden=(r:DungeonRoom|undefined)=>r&&(r.type==="SECRET"||r.type==="SUPER_SECRET");
  function redCell(from:number,i:number){
    const m=g.map,r=m.rooms[from];
    return !!r&&!hidden(r)&&from!==m.boss&&from!==m.ultra&&!m.rooms[i]&&
      m.near(from).includes(i)&&!m.near(i).some(j=>j===m.boss||hidden(m.rooms[j]));
  }
  function secretWall(w:{d:number}){
    const m=g.map,r=g.room,id=r.id+w.d,other=m.rooms[id];
    return !r.doors.includes(id)&&m.near(r.id).includes(id)&&other&&
      (hidden(other)&&m.main.includes(r.id)||hidden(r)&&m.main.includes(id));
  }
  function canLeave(j:number){
    return g.room.doors.includes(j)&&(g.room.cleared||g.room.type==="red"&&j===g.map.ultra);
  }
  return {redCell,secretWall,canLeave}
}
