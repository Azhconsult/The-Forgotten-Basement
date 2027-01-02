// Only handles memory, browser persistence, input transport and the clock.
const engine=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(binary),x=>x.charCodeAt(0)))).exports;
engine.__wasm_call_ctors?.();
const length64=72000,base=engine.blood_alloc(length64*8,16);
let s=new Float64Array(engine.memory.buffer,base,length64);
for(const [offset,values] of Object.entries(tables))s.set(values,+offset);
function sync(){if(!s.byteLength)s=new Float64Array(engine.memory.buffer,base,length64)}
function init(hero=0,seed=1,run=false){engine.start(base,length64,hero,seed,+run);sync()}
function tick(code=0,x=0,y=0,u=0,v=0){engine.frame(base,length64,code,x,y,u,v);sync()}
