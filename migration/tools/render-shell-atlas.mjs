import {sheet} from './boss-cut.mjs'
import {Path2D} from '@napi-rs/canvas'
// The original patch, shell, pauldrons, glove spikes and studs retain
// their handedness. Never mirror the whole character on turns.
const {layer,finish,origin}=await sheet('migration/art/095/shell','shell.png',627,0,313,313,[157,295],.535)
const cap=layer('cap',(c,cut)=>cut('M4 35 H311 V210 L242 188 L203 185 L162 198 L134 193 L104 185 L79 190 L5 205Z'))
layer('back',(c,cut)=>{
 c.drawImage(cap,0,0)
 const p=c.getImageData(0,0,320,320),src=p.data.slice()
 for(let x=29;x<288;x++){
  const u=(x-157)/128,lip=148+Math.round(30*u*u)
  for(let y=107;y<199;y++){
   const k=(y*320+x)*4,j=(Math.round(107+(y-107)*(lip-107)/88)*320+x)*4
   if(p.data[k+3]&&src[j+3])for(let i=0;i<3;i++)p.data[k+i]=src[j+i]*(1-.22*(y-107)/88)
  }
 }
 c.putImageData(p,0,0)
})
layer('core',(c,cut)=>{
 c.fillStyle='#2a1712';c.beginPath();c.ellipse(158,211,79,63,0,0,7);c.fill()
 cut('M117 185 L155 193 L200 181 L223 203 L210 223 L229 251 L214 261 L187 242 L151 246 L102 263 L88 246 L111 222Z')
 c.fillStyle='#542616';c.beginPath();c.ellipse(158,211,45,33,0,0,7);c.fill()
 c.drawImage(origin,109,203,8,11,124,186,72,48)
})
layer('face',(c,cut)=>cut('M122 184 L159 194 L198 179 L204 224 L186 238 L166 238 L157 233 L134 241 L123 233Z'))
layer('clawL',(c,cut)=>cut('M0 211 L53 207 L59 214 L58 232 L84 246 L88 258 L94 264 L93 306 H0Z'))
layer('clawR',(c,cut)=>cut('M300 211 L265 207 L260 234 L233 246 L224 267 L224 303 H300Z'))
layer('guardL',(c,cut)=>cut('M51 216 L82 185 L119 213 L88 253 L53 237Z'))
layer('guardR',(c,cut)=>cut('M206 220 L234 188 L265 216 L264 237 L233 252Z'))
layer('footL',(c,cut)=>cut('M94 259 L113 256 L134 268 L133 296 H95Z'))
layer('footR',(c,cut)=>cut('M181 270 L204 255 L222 265 L221 301 L180 295Z'))
layer('mailL',(c,cut)=>cut('M109 223 L143 237 L142 276 L103 256Z'))
layer('mailR',(c,cut)=>cut('M174 237 L205 223 L211 254 L175 276Z'))
layer('clasp',(c,cut)=>cut('M139 239 L158 229 L176 239 L178 276 L159 284 L138 276Z'))
for(const [i,d] of [
 'M119 150 L125 132 L117 127 L128 117 L124 107 M124 132 L137 126',
 'M233 153 L222 146 L233 131 L219 124 M231 131 L248 127',
 'M60 155 L69 142 L64 132 L77 125 L73 110 M65 132 L52 127',
 'M165 145 L176 126 L164 114 L181 96 L169 89 L185 73 M165 114 L154 104 L157 93'
].entries())layer('fissure'+i,c=>{
 c.lineJoin='round'
 for(const [w,color] of [[8,'#762819'],[5,'#ff7609'],[2,'#fff78a']]){
  c.lineWidth=w;c.strokeStyle=color;c.stroke(new Path2D(d))
 }
})
finish('prison-1-3')
