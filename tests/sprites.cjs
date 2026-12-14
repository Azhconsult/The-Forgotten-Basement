const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const game=require('./core.cjs')(1);
const tiles=game.g.items.map(()=>Array(256).fill(null));
let writes=0,frames=[],copies=[];
const paint={
  fillRect(x,y,w,h){
    writes++;
    assert([x,y,w,h].every(Number.isInteger)&&w>0&&h>0);
    assert(x%16+w<=16&&y%16+h<=16);
    const tile=tiles[Math.floor(y/16)*10+Math.floor(x/16)];
    for(let i=0;i<h;i++)for(let j=0;j<w;j++)tile[(y%16+i)*16+x%16+j]=this.fillStyle;
  }
};
const atlas={getContext:()=>paint};
const env={game,document:{createElement:()=>atlas},ivory:'white',mint:'mint',gold:'gold',ink:'ink',
  rect:(...a)=>frames.push(a),c:{drawImage:(...a)=>copies.push(a)}};
vm.runInNewContext(html.slice(html.indexOf('const itemAtlas='),html.indexOf('function drawHeart')),env);
assert.equal(atlas.width,160);assert.equal(atlas.height,128);
assert.equal(new Set(tiles.map(t=>JSON.stringify(t))).size,80);
const initial=writes,colors=new Map();
for(const [id,tile] of tiles.entries()){
  assert(tile.filter(Boolean).length>15&&new Set(tile.filter(Boolean)).size>=2,game.g.items[id][0]);
  for(const size of [16,22,24]){
    env.itemSprite(id,40,40,size);
    const [image,...coords]=copies.shift();assert.equal(image,atlas);
    const pos=40-size/2;
    assert.deepEqual(coords,[id%10*16,(id/10|0)*16,16,16,pos,pos,size,size]);
    const level=game.g.rarity[id],color=frames[0][4];
    if(!colors.has(level))colors.set(level,color);
    assert.deepEqual(frames.shift(),[pos-2,pos-2,size+4,size+4,colors.get(level)]);
    assert.deepEqual(frames.shift(),[pos-1,pos-1,size+2,size+2,'ink']);
  }
}
assert.equal(new Set(colors.values()).size,4);assert.equal(writes,initial);
console.log('80 distinct 16×16 sprites, four rarity frames, cached copies at three sizes OK');
