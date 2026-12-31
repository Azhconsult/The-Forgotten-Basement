// Offline interaction/logic check. No network or browser necessary.
const fs=require("node:fs"), vm=require("node:vm"), assert=require("node:assert/strict");
const html=fs.readFileSync(process.argv[2],"utf8");
const script=html.match(/<script>([\s\S]*)<\/script>/)[1];
class Element {
  children=[]; style={setProperty(){}}; dataset={};
  appendChild(el){this.children.push(el)}
  replaceChildren(){this.children=[]}
  setAttribute(k,v){this[k]=v}
  play(){return Promise.resolve()}
  pause(){}
}
const elements={}, document={
  createElement(){return new Element()},
  getElementById(id){return elements[id]??=new Element()}
};
vm.runInNewContext(script,{document,requestAnimationFrame(){}});
for(let mask=0;mask<32;mask++){
  elements.reset.onclick();
  let n=0;
  for(let i=0;i<5;i++)if(mask & 1<<i){elements.deck.children[i].onclick();n++}
  assert.equal(elements.choices.children.length,n*(n+1)/2);
  assert.ok(!elements.counts.innerHTML.includes('NaN'));
  for(let b of elements.choices.children){
    b.onclick();
    assert.ok(elements.title.textContent && elements.summary.textContent);
    assert.ok(elements.film.currentTime>=0 && elements.film.currentTime<49.68);
  }
}
assert.equal(elements.choices.children.length,15);
assert.ok(elements.counts.innerHTML.includes("20,80"));
document.onkeydown({key:"0"});
assert.equal(elements.title.textContent,"Обычный камень");
console.log("Guide logic: 32 selections, 15 chapters, reset OK");
