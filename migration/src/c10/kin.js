// The C09 pose solver owns contacts, item sockets and combat timing.
// Each row extends the same measurements with head width and jaw offset.
export const builds=[
 [222,1.35,76,108,53,1.15,195,43],[212,1.03,59,86,44,.96,177,45],
 [226,.89,54,93,43,1.12,165,18],[217,.82,48,81,39,1.01,157,15],
 [212,1.07,63,90,44,1,153,9],[209,.89,53,79,39,.91,152,17],
 [209,.91,53,81,42,.94,191,8],[198,.81,47,74,37,.86,174,42],
 [211,1.25,69,101,49,1.09,154,6],[203,.94,54,79,40,.94,166,6],
 [211,1,57,84,41,.99,154,4],[207,.86,51,78,40,.9,168,13]]
const {sin,cos,PI}=Math
export function kindred(sheet,regions){
 const heads=new Map()
 function part(c,name,x,y,w,h,angle=0,ox=.5,oy=.5){
  const [u,v,a,b]=regions[name]
  c.save();c.translate(x,y);c.rotate(angle)
  if(w<0){c.scale(-1,1);w=-w}
  c.drawImage(sheet,u,v,a,b,-ox*w,-oy*h,w,h);c.restore()
 }
 // Split colour-keyed hair / crests from the face on first use only.
 function head(c,o,d){
  const key='head'+o.id+'_'+d,slot=key+'/'+o.dye
  const [u,v,w,h]=regions[key],row=builds[o.id-10],r=o.id-10>>1
  let a=heads.get(slot)
  if(!a){
   a=document.createElement('canvas');a.width=w;a.height=h
   const g=a.getContext('2d')
   g.drawImage(sheet,u,v,w,h,0,0,w,h)
   if(o.dye){
    const pic=g.getImageData(0,0,w,h),p=pic.data
    const dye=[[0],[1.45,.69,.32],[1.13,1.14,1.2],[1.04,.59,1.26]][o.dye]
    for(let i=0;i<p.length;i+=4){
     const x=(i/4%w)/w,y=Math.floor(i/4/w)/h,[R,G,B]=[p[i],p[i+1],p[i+2]]
     const l=(R*.4+G*.48+B*.12)
     if(!p[i+3]||l<28)continue
     const locks=[G<R&&B<G&&((y<.38&&x>.29&&x<.71)||y>.69||d>2&&y>.38)&&R<225,
      R>G*1.6&&B>G*.75,B>G&&R<105&&B<112,
      y>.32&&(y<.57||d>2||x<.33&&o.id%2)&&R>1.3*B,
      B>R&&G>R&&l<155,y<.5||d>2||x<.27||x>.93][r]
     if(locks)for(let k=0;k<3;k++)p[i+k]=l*dye[k]*(o.dye===2?1.33:1.04)
    }
    g.putImageData(pic,0,0)
   }
   if(heads.size>=32)heads.delete(heads.keys().next().value)
   heads.set(slot,a)
  }
  const width=row[6]*([.99,1,1.03,1,.99][d])
  const height=Math.min(width*h/w,359-row[0]+row[7])
  const turn=[0,.73,1,.58,0][d]
  const x=turn*[12,12,10,12,14,9][r]
  c.drawImage(a,x-width/2,row[7]-height,width,height)
 }
 function back(c,r,lean,neck,hips,d,beat,flight,moving,bulk){
  const side=sin(d*PI/4)
  if(r===0||r===4){
   const fin=r===4
   part(c,fin?'fin':'tuft',lean*.25-side*20-(1-side)*35,-116+hips,-(fin?135:118)*bulk,fin?83:79,.23*sin(beat)-side*.23,fin?.1:.24,.12)
  }
  if(r!==2)return
  const flap=flight?.5-.5*cos(beat*2):moving?.13+.15*sin(beat):.04+.04*sin(beat)
  const k=flight?Math.round(flap*3):1,size=[1,1.02,1.16,1.15][k]*bulk
  for(const s of [1,-1]){
   const w=[107,145,175,169][k]*size*(1-side*(s===1?.79:.15))
   const h=[186,177,98,144][k]*size
   const x=lean+s*50*bulk*(1-side)-side*18
   part(c,'wing'+k,x,neck+26,s*w,h,s*(flap*-.17+.09*sin(beat)+.08),.08,[.41,.4,.59,.79][k])
  }
 }
 function drift(c,t,hips,dx,moving){
  for(let i=0;i<5;i++){
   const a=t+i*PI*.5,z=i===4?0:cos(a),x=i===4?0:sin(a)*39
   const y=-71+z*13+sin(2*t+i)*5+hips*.5+(i===4?24:0)
   const size=i===4?1.1:.7+z*.18
   part(c,'shard',x-(moving?dx*22:0),y,33*size,58*size,.16*sin(a)+dx*.2)
  }
  c.save();c.globalAlpha=.88
  part(c,'wisp',-dx*(moving?21:0),-57+hips*.6,98,63,.18*sin(t))
  c.restore()
 }
 return {part,head,drift,back,builds,clear:()=>heads.clear()}
}
