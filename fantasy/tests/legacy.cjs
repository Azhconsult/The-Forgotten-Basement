// The same VM context for factory + assertions avoids cross-realm Array prototypes.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict")
const path=require("node:path"),crypto=require("node:crypto")
const root=path.resolve(__dirname,'../..'), read=file=>fs.readFileSync(root+'/'+file,'utf8')
const pin=JSON.parse(read("docs/fantasy/data/legacy-regression-isolate.json"))
function verify(file,expected){
  const raw=read(file)
  assert.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(raw)+'\0'+raw).digest('hex'),expected,file)
  return raw
}
verify('index.html',pin.sourceBlob)
for(const [name,sha] of Object.entries(pin.testBlobShas))verify('tests/'+name+'.cjs',sha)
const sandbox=vm.createContext({console,__dirname:root+'/tests',module:{exports:{}},require:id=>id==='node:vm'?{runInNewContext:src=>vm.runInContext(src,sandbox)}:id==='./core.cjs'?sandbox.module.exports:require(id)})
for(const name of ['core','game'])vm.runInContext('(function(){'+read('tests/'+name+'.cjs')+'\n})()',sandbox,{filename:name+'.cjs'})
