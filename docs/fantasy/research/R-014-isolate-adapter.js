function runSuite(html,files){
 let active="", logs=[], assertionCount=0;const cache={};
 function fail(msg){throw Error(String(msg||"assertion failed"))}
 function assert(x,msg){assertionCount++;if(!x)fail(msg)}
 function deep(a,b){if(Object.is(a,b))return true;if(!a||!b||typeof a!=="object"||typeof b!=="object")return false;if(Array.isArray(a)!==Array.isArray(b))return false;if(a instanceof Set||b instanceof Set)return a instanceof Set&&b instanceof Set&&a.size===b.size&&[...a].every(x=>b.has(x));const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&deep(a[k],b[k]))}
 assert.equal=(a,b,msg)=>assert(Object.is(a,b),msg||`${JSON.stringify(a)} !== ${JSON.stringify(b)}`);
 assert.notEqual=(a,b,msg)=>assert(!Object.is(a,b),msg);assert.deepEqual=(a,b,msg)=>assert(deep(a,b),msg||`${JSON.stringify(a)} differs from ${JSON.stringify(b)}`);assert.fail=fail;assert.throws=fn=>{let thrown=false;try{fn()}catch(e){thrown=true}assert(thrown,"expected throw")};
 const vm={runInNewContext(code,env={}){env.globalThis=env;/* Node vm exposes script-level function declarations on the context object. */if(!code.trimStart().startsWith("(")){const declarations=[...code.matchAll(/^ {0,2}function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map(m=>m[1]);code+="\n;"+declarations.map(n=>"globalThis["+JSON.stringify(n)+"]="+n+";").join("\n")}return Function("scope","code","with(scope){return eval(code)}")(env,code)}};
 const fs={readFileSync(path,enc){if(!path.endsWith("/index.html")||enc!=="utf8")fail("unsupported fs read");return html}};
 const logger={log(...a){logs.push(a.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" "))}};
 function load(n,main){if(!main&&cache[n])return cache[n].exports;const m={exports:{}};if(!main)cache[n]=m;function req(p){if(p==="node:fs")return fs;if(p==="node:vm")return vm;if(p==="node:assert/strict")return assert;if(/^\.\/\w+\.cjs$/.test(p))return load(p.slice(2,-4),false);fail("unsupported require "+p)}req.main=main?m:{};Function("require","module","exports","__dirname","console",files[n])(req,m,m.exports,"/tests",logger);return m.exports}
 const result=[];for(const n of Object.keys(files).filter(n=>n!=="core")){active=n;logs=[];assertionCount=0;try{load(n,true);result.push({file:n+".cjs",status:"pass",assertionCount,logs:logs.slice(-20)})}catch(e){result.push({file:n+".cjs",status:"fail",assertionCount,error:String(e),stack:String(e.stack).split("\n").slice(0,5),logs:logs.slice(-10)})}}return result;
}
