// Bake reference cycles from the live procedural rig, including support phases.
import {shapes} from '../src/volume/mesh.js'
import {hero} from '../src/volume/hero.js'
import {enemy} from '../src/volume/bestiary.js'
import {species} from '../src/bestiary/catalog.js'
import {advanceMotion} from '../src/bestiary/motion.js'
import {track} from '../src/volume/scene.js'
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
const meshes={}
for(const [k,g] of Object.entries(shapes())){
 const vertices=Array.from(g.attributes.position.array)
 const indices=g.index?Array.from(g.index.array):Array.from({length:vertices.length/3},(_,i)=>i)
 meshes[k]={vertices,indices}
}
const dir=mkdtempSync(tmpdir()+'/volume-')
try{
 for(const [name,type] of Object.entries({Rogue:null,Weaver:'cen050',Grub:'cen090',BlueFly:'cen012'})){
  const spec=species[type],w={type,spec,id:1,hp:1,x:0,y:0,dir:0,angle:Math.PI/2,phase:'chase',age:0}
  const frames=[]
  for(let i=0;i<=60;i++){
   const time=i/60
   w.y=(time-.5)*(spec?.speed||90);w.age=time
   const frame=[],batch={shade(){},write(k,c,m){frame.push([k,c,m.toArray()])}}
   const state=track(w,w,time)
   if(type){advanceMotion(w,time);enemy(batch,w,state)}
   else hero(batch,{p:w,time,slots:{},health:{}},{model:0,style:0,wear:{armor:'pads',back:'cloak'}},state)
   if(i%3===0)frames.push(frame)
  }
  writeFileSync(dir+'/'+name+'.json',JSON.stringify({name,meshes,frames}))
 }
 execFileSync('blender',['-b','--factory-startup','-t','3','--python-exit-code','1','-P','migration/tools/volume.py','--',dir],{stdio:'inherit'})
}finally{rmSync(dir,{recursive:true,force:true})}
