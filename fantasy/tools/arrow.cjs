const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const arrow=[
 '...........k...',
 'kkk........kk..',
 '.krkkkkkkkkkfk.',
 '..kyyyyyyyyyyfk',
 '.krkkkkkkkkkfk.',
 'kkk........kk..',
 '...........k...']
const canvas=createCanvas(15,7),ctx=canvas.getContext('2d')
for(const [y,row] of arrow.entries())for(const [x,k] of [...row].entries()){
 if(k==='.')continue
 ctx.fillStyle=({k:'#592027',y:'#ffb653',f:'#ffefcb',r:'#f4582b'})[k];ctx.fillRect(x,y,1,1)
}
fs.writeFileSync(require('path').join(__dirname,'../assets/export/arrow.png'),canvas.toBuffer('image/png'))
