// Browser adapter contract. No browser, canvas or npm dependency required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(__dirname+'/../index.html','utf8').split('<script>')[1].split('</script>')[0];
assert(!/\b(fetch|XMLHttpRequest|WebSocket|AudioContext)\s*\(/.test(script));
function check(quality,fps,blocked){
  let f,t=10,draws=0,writes=0;
  const empty=()=>{},events={},data={},el={};
  const ctx={fillRect:empty,fillText:empty,arc:empty,stroke:empty,beginPath:empty,moveTo:empty,
    lineTo:empty,setTransform:empty,drawImage:()=>draws++};
  const listen=(k,v)=>events[k]=v;
  const doc={hidden:false,createElement:()=>({getContext:()=>ctx}),addEventListener:listen,
    getElementById:id=>el[id]??={value:'',blur:empty,getContext:()=>ctx}};
  const env={document:doc,window:{addEventListener:listen},requestAnimationFrame:fn=>f=fn,
    localStorage:{getItem:k=>{if(blocked)throw Error();return data[k];},
      setItem:(k,v)=>{if(blocked)throw Error();data[k]=v;writes++;}}};
  vm.runInNewContext(script.replace('function frame(t){','function frame(t){globalThis.game=game;'),env);
  function frame(n=1){while(n--)f(t+=1000/60);}
  function key(code,n=1){events.keydown({code,preventDefault:empty});frame(n);events.keyup({code});}
  el.quality.value=String(quality);el.quality.onchange();
  el.fps.value=String(fps);el.fps.onchange();
  frame(20);assert.equal(env.game.g.elapsed,0);assert.equal(el.game.width,quality);
  el.seed.value="1";key('Enter');const {g}=env.game;
  draws=0;key('KeyD',60);assert(Math.abs(draws-fps)<=1);
  assert(g.p.x>450&&g.p.shards===1);
  key('ArrowRight',15);assert(g.bullets.length);
  key('Escape');const old=g.elapsed;frame(20);assert.equal(g.elapsed,old);
  key('Escape');events.blur();frame(15);assert(g.elapsed<old+.03);
  key('Escape');doc.hidden=true;events.visibilitychange();const before=g.elapsed;frame(30);
  assert.equal(g.elapsed,before);doc.hidden=false;events.visibilitychange();
  key('Escape');key('KeyR');assert.equal(env.game.g.seed,1);
  key('KeyA',140);frame(3600);assert.equal(env.game.g.state,'dead');
  const end=writes;frame(20);assert.equal(writes,end);
  if(!blocked)assert.equal(JSON.parse(data['tfb.01']).deaths,1);
  key('KeyR');assert.equal(env.game.g.p.hp,7);
  return g.p.x;
}
for(const size of [480,640,960])assert.equal(check(size,30,true),check(size,60,false));
console.log('Input, quality, FPS, visibility, death, reset, storage OK');
