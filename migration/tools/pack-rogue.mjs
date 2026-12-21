// npm run prepare:game && node migration/tools/pack-rogue.mjs
import fs from 'node:fs'
import path from 'node:path'
import {build} from 'esbuild'
const images={
 rogue096:'data:image/png;base64,'+fs.readFileSync('migration/art/096/rogue/rogue.png','base64'),
 yard:'data:image/webp;base64,'+fs.readFileSync('migration/art/096/rogue/yard.webp','base64')
}
const keys=new Set(('walk idle dagger throw0 throw1 throw2 deathPoses fxhammer fxorb neutral relics arrow props grass biomeProps biomeFloor duelFx shellParts morelParts mycelium treasury monsters rewards relicIcons').split(' '))
for(const gear of ['hood','vest','boots','bracers','crown']){
 for(const pose of ['neutral','idle','walk','death','throw0','throw1','throw2'])keys.add(gear+'_'+pose)
}
for(const file of ['migration/.generated/assets.js','migration/src/main.ts']){
 const source=fs.readFileSync(file,'utf8')
 for(const [,key,url] of source.matchAll(/(\w+):new URL\(["']([^"']+)["']/g)){
  if(!keys.delete(key))continue
  images[key]='data:image/png;base64,'+fs.readFileSync(path.resolve(path.dirname(file),url.split('?')[0])).toString('base64')
 }
}
if(keys.size)throw Error([...keys].join())
const dir='migration/reports/rogue'
const bundle=await build({entryPoints:['migration/src/rogue/lab.js'],bundle:true,format:'iife',target:'es2022',minify:true,write:false})
const html=fs.readFileSync('migration/src/rogue/lab.html','utf8')
fs.mkdirSync(dir,{recursive:true})
fs.writeFileSync(dir+'/Rogue-Workshop.html',html.replace('/* BOOT */',()=>('const atlas='+JSON.stringify(images)+';\n'+bundle.outputFiles[0].text)))
