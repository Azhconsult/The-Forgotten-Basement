// Browser adapter contract. No browser, canvas or npm dependency required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(__dirname+'/../index.html','utf8').split('<script>')[1].split('</script>')[0];
assert(!/\b(fetch|XMLHttpRequest|WebSocket|AudioContext)\s*\(/.test(script));
function check(quality,fps,blocked){
  let f,t=10,draws=0,writes=0;
  const empty=()=>{},events={},data={},el={};
  const ctx={fillRect:empty,fillText:empty,arc:empty,fill:empty,stroke:empty,beginPath:empty,moveTo:empty,
    lineTo:empty,setTransform:empty,drawImage:()=>draws++};
  const listen=(k,v)=>events[k]=v;
  const doc={hidden:false,createElement:()=>({getContext:()=>ctx}),addEventListener:listen,
    getElementById:id=>el[id]??={value:'',blur:empty,getContext:()=>ctx}};
  const env={document:doc,window:{addEventListener:listen},requestAnimationFrame:fn=>f=fn,
    localStorage:{getItem:k=>{if(blocked)throw Error();return data[k];},
      removeItem:k=>delete data[k],setItem:(k,v)=>{if(blocked)throw Error();data[k]=v;writes++;}}};
  vm.runInNewContext(script.replace('function frame(t){','function frame(t){globalThis.game=game;'),env);
  function frame(n=1){while(n--)f(t+=1000/60);}
  function key(code,n=1){events.keydown({code,preventDefault:empty});frame(n);events.keyup({code});}
  el.quality.value=String(quality);el.quality.onchange();
  el.fps.value=String(fps);el.fps.onchange();
  frame(20);assert.equal(env.game.g.elapsed,0);assert.equal(el.game.width,quality);
  assert(!el.menuBar.hidden);
  el.settings.open=true;key('Escape');assert(!el.settings.open);
  el.seed.value="1";key('Enter');const {g}=env.game;
  assert(el.menuBar.hidden&&el.menuNav.hidden);
  draws=0;key('KeyD',60);assert(Math.abs(draws-fps)<=1);
  assert(g.p.x>450&&g.p.shards===1);
  key('ArrowRight',15);assert(g.bullets.length);
  key('Escape');assert(!el.menuBar.hidden&&!el.menuNav.hidden);const old=g.elapsed;frame(20);assert.equal(g.elapsed,old);
  key('Escape');events.blur();frame(15);assert(g.elapsed<old+.03);
  key('Escape');doc.hidden=true;events.visibilitychange();const before=g.elapsed;frame(30);
  assert.equal(g.elapsed,before);doc.hidden=false;events.visibilitychange();
  key('Escape');key('KeyR');assert.equal(env.game.g.seed,1);
  key('KeyS',72);frame(3600);assert.equal(env.game.g.state,'dead');
  const end=writes;frame(20);assert.equal(writes,end);
  if(!blocked)assert.equal(JSON.parse(data['tfb.01']).deaths,1);
  key('KeyR');assert.equal(env.game.g.p.hp,7);
  return g.p.x;
}
for(const size of [480,640,960])assert.equal(check(size,30,true),check(size,60,false));
console.log('Input, quality, FPS, visibility, death, reset, storage OK');
function session(store){
  const events={},el={},noop=()=>{},ctx=new Proxy({},{get:(o,k)=>o[k]||noop});
  const listen=(k,v)=>events[k]=v;
  let time=10,frame;
  const env={document:{createElement:()=>({getContext:()=>ctx}),addEventListener:listen,
    getElementById:id=>el[id]??={value:'',blur:noop,getContext:()=>ctx}},
    window:{addEventListener:listen},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},
    requestAnimationFrame:cb=>frame=cb};
  vm.runInNewContext(script.replace('function frame(t){','function frame(t){globalThis.game=game;'),env);
  function key(code,n=1){
    events.keydown({code,preventDefault:noop});
    while(n--)frame(time+=1000/60);
    events.keyup({code});
  }
  frame(time);
  return {el,key,events,get g(){return env.game.g;}};
}
for(const debug of [false,true]){
  const store={},a=session(store);
  a.el.seed.value="4";a.key("ArrowRight");a.key("Enter");
  assert.equal(a.g.heroId,1);
  a.key("KeyA",130);a.key("KeyE");a.key("KeyD",72);a.key("KeyA",82);
  assert.equal(a.g.room.type,"SECRET");
  if(debug){const t=a.g.elapsed;a.key("F8",65);assert.equal(a.g.elapsed,t);a.key("F8");}
  a.events.pagehide();
  const b=session(store);assert(!b.el.resume.hidden);b.key("KeyC");assert.equal(b.g.heroId,1);
  assert.equal(b.g.room.type,"SECRET");assert.equal(!!b.g.assisted,debug);
  b.key("KeyI");b.key("ArrowRight");b.key("KeyH");b.key("Escape");b.key("Escape");
  for(let i=0;i<3;i++)b.key("KeyE",100);
  if(b.g.state==="playing"){b.g.p.hp=1;b.g.p.bombs=1;b.key("KeyE",120);}
  assert.equal(b.g.state,"dead");assert(!store["tfb.run.02"]);
  assert.equal(JSON.parse(store["tfb.01"]).badges.includes(6),!debug);
}
const corrupted=session({"tfb.run.02":"broken"});
assert(corrupted.el.resume.hidden);corrupted.key("Enter");assert.equal(corrupted.g.state,"playing");
console.log("Continue, codex, achievement credit, F8 exclusion, corrupt save recovery OK");
