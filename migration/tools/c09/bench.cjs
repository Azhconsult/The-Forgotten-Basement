"use strict"
const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
const document={createElement:()=>createCanvas(1,1)}
const path='migration/art/c09/atlas/'
const {actorKit,defaultLook,clips}=eval(fs.readFileSync('migration/src/c09/actor.js','utf8').replace(/^export /gm,'')+';({actorKit,defaultLook,clips})')
;(async()=>{
let kit=actorKit(Object.fromEntries(await Promise.all(['kit','skin','hair','face'].map(async k=>[k,await loadImage(path+k+'.png')]))),...['heads','kit'].map(x=>JSON.parse(fs.readFileSync(path+x+'.json'))))
let a=createCanvas(224,224),c=a.getContext('2d')
let stats=[]
for(let i=0;i<560;i++){
 let t=performance.now()
 c.clearRect(0,0,224,224)
 kit.paint(c,{...defaultLook,id:i%10,weapon:'axe',shield:true},'run',i%8,i%18,112,169,112)
 c.getImageData(80,90,1,1)
 if(i>=80)stats.push(performance.now()-t)
}
stats.sort((a,b)=>a-b)
console.log(stats[240],stats[456],kit.count())
})()
