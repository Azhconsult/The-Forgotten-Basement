import {sheet} from './boss-cut.mjs'
// One original face below the fork. The two lamellae are independent.
const {layer,finish,origin}=await sheet('migration/art/094/morel','morel-atlas.png',0,0,310,310,[155,300],.53)
const right=layer('right',(c,cut)=>cut('M142 136 Q141 111 166 95 L196 70 L230 68 L251 95 L301 126 L301 174 L280 196 L227 195 L212 211 L176 209 L185 186 L151 176Z'))
const left=layer('left',(c,cut)=>{
 c.save();c.beginPath();c.rect(136,103,34,92);c.clip();c.translate(313,0);c.scale(-1,1);c.drawImage(right,0,0);c.restore()
 cut('M6 138 L36 108 L67 88 L94 65 L129 61 L157 104 L144 157 L154 177 L121 185 L133 208 L96 212 L82 194 L22 194 L6 165Z')
})
// Project the actual cap texture around the rear rim. Keep each cap's
// original spots, outline and the stem, exposing less gill toward the back.
for(const [part,mid] of [[left,92],[right,220]]){
 for(const [view,k] of [['profile',.52],['back',1]]){
  layer(view+mid,(c,cut)=>{
   c.drawImage(part,0,0)
   const pix=c.getImageData(0,0,320,320),out=pix.data,a=out.slice()
   const start=mid===92?14:145
   const stop=mid===92?164:295
   for(let x=start;x<stop;x++){
    let top=65
    const off=y=>(320*y+x)*4
    while(top<157&&a[off(top)+3]<120)top++
    if(top>=157)continue
    const v=(x-mid)/76,lip=Math.round(141+24*v*v)
    const edge=Math.round(190-12*v*v)
    const end=Math.round(lip+(edge-lip)*k)
    const fac=Math.min(1,Math.max(0,(1-Math.abs(v))*4))
    const y0=Math.min(lip-4,top+6)
    for(let y=y0;y<=end;y++){
     const v=y0+Math.floor((y-y0)*(lip-y0)/(end-y0))
     const pos=off(y),from=off(v)
     if(!a[from+3]||!a[pos+3])continue
     const w=fac*(y>=end-3?0:1)
     for(let i=0;i<3;i++)out[pos+i]=a[from+i]*w+[54,47,10][i]*(1-w)
    }
   }
   c.putImageData(pix,0,0)
  })
 }
}
layer('trunk',(c,cut)=>{
 // Close hidden interstices behind the moving rootlets with trunk material.

 cut('M86 200 L109 184 L129 188 L154 177 L188 186 L208 189 L224 204 L211 224 L223 242 L199 258 L186 283 L137 289 L122 266 L113 256 L97 245Z')
 c.beginPath();c.ellipse(158,225,42,19,0,0,Math.PI*2);c.clip()
 c.drawImage(origin,147,249,28,13,114,205,88,41)
})
layer('eyes',(c,cut)=>cut('M116 208 L153 218 L161 211 L165 219 L198 207 L195 234 L181 246 L160 236 L133 246 L118 237Z'))
layer('leftRoot',(c,cut)=>cut('M29 255 L57 229 L79 219 L88 185 L112 210 L105 231 L82 247 L57 240 L47 269 L48 288 L26 289Z'))
layer('rightRoot',(c,cut)=>cut('M206 212 L221 184 L247 195 L239 215 L260 233 L286 263 L279 293 L249 266 L243 247 L219 244 L207 232Z'))
layer('leftPaw',(c,cut)=>cut('M47 246 L70 236 L89 257 L79 285 L51 287Z M79 260 Q94 231 128 257 L136 285 L123 302 L86 305Z'))
layer('rightPaw',(c,cut)=>cut('M207 253 L228 241 L249 249 L252 284 L217 285Z M187 274 L198 256 L217 265 L227 284 L216 300 L186 300Z'))
layer('pore',(c,cut)=>cut('M64 46 L79 28 L100 30 L107 49 L91 71 L69 68Z'))
finish('prison-1-1')
