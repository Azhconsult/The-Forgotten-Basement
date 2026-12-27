import * as T from 'three'
import {shapes,pitch} from './mesh.js'

// Painted 3-level diffuse, warm point lights and a cool edge light in view space.
// Transform normals with the cofactor matrix to support anisotropic rig parts.
const vertexShader=`
varying vec3 N,C,P;
void main(){
 mat3 m=mat3(instanceMatrix);
 vec3 n=normalize(mat3(cross(m[1],m[2]),cross(m[2],m[0]),cross(m[0],m[1]))*normal);
 vec4 p=instanceMatrix*vec4(position,1.);
 N=mat3(viewMatrix)*n; C=instanceColor; P=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
}`
const fragmentShader=`
varying vec3 N,C,P;
uniform vec3 lamp;
uniform float time;
void main(){
 vec3 n=normalize(N);
 float d=dot(n,normalize(vec3(-.44,.78,.53)));
 float edge=1.-abs(n.z);
 float shine=pow(max(0.,dot(n,normalize(vec3(-.28,.45,.86)))),24.);
 vec3 col=C*mix(vec3(.32,.23,.39),vec3(1.25,1.14,1.02),.62*smoothstep(-.4,.85,d)+.38*smoothstep(.04,.16,d));
 col+=vec3(.012,.004,.009)*(1.-max(0.,d));
 col+=vec3(.12,.07,.03)*shine+vec3(.055,.107,.18)*pow(edge,3.)*max(0.,n.y);
 vec3 l=lamp-P;
 col+=vec3(1.,.52,.17)*(.11+.03*sin(time*9.))*max(0.,dot(n,mat3(viewMatrix)*normalize(l)))*max(0.,1.-length(l)/160.);
 col=mix(col,vec3(.024,.009,.021),smoothstep(.65,.97,edge)*.87);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
export function createBatch(auto=false){
 const canvas=document.createElement('canvas')
 const options={alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'}
 const context=canvas.getContext('webgl2',options)
 if(!context)return
 if(auto){
  const info=context.getExtension('WEBGL_debug_renderer_info')
  const name=context.getParameter(info?.UNMASKED_RENDERER_WEBGL??context.RENDERER)
  if(/swiftshader|llvmpipe|software rasterizer|softpipe/i.test(name)){
   context.getExtension('WEBGL_lose_context')?.loseContext()
   return
  }
 }
 const renderer=new T.WebGLRenderer({...options,context,canvas})
 const uniforms={time:{value:0},lamp:{value:new T.Vector3()}}
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms})
 const outline=new T.ShaderMaterial({side:T.BackSide,
  vertexShader:vertexShader.replace('projectionMatrix*viewMatrix*p;',`projectionMatrix*viewMatrix*p;
  gl_Position.xy+=N.xy*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*1.14;
  gl_Position.z+=.002;`),
  fragmentShader:'void main(){gl_FragColor=vec4(.115,.053,.092,1.);}'})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-480,480,270,-270,.1,5000)
 const batches={},colors=new Map(),tmp=new T.Color(),white=new T.Color(1,.83,.5)
 const geometry=shapes()
 const shadow=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`varying vec2 uv0; void main(){uv0=position.xy;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 uv0;void main(){gl_FragColor=vec4(.055,.016,.06,.65*(1.-smoothstep(.25,1.,length(uv0))));}`})
 geometry.shade=new T.PlaneGeometry(2,2)
 const mat=new T.Matrix4()
 function write(key,color,m,flash=0){
  let b=batches[key]
  if(!b||b.count===b.instanceMatrix.count){
   const next=new T.InstancedMesh(geometry[key],key==='shade'?shadow:material,b?b.count*2:64)
   next.instanceMatrix.setUsage(T.DynamicDrawUsage);next.frustumCulled=false;next.count=0
   if(b){
    next.instanceMatrix.array.set(b.instanceMatrix.array)
    if(b.instanceColor){next.setColorAt(0,tmp);next.instanceColor.array.set(b.instanceColor.array)}
    next.count=b.count;scene.remove(b);b.dispose();if(b.edge){scene.remove(b.edge);b.edge.dispose()}
   }
   if(key!=='shade'){
    const edge=next.edge=new T.InstancedMesh(geometry[key],outline,1)
    edge.instanceMatrix=next.instanceMatrix
    edge.frustumCulled=false;edge.renderOrder=1;scene.add(edge)
   }
   scene.add(next);b=batches[key]=next
  }
  if(key!=='shade'){
   if(!colors.has(color))colors.set(color,new T.Color(color))
   b.setColorAt(b.count,tmp.copy(colors.get(color)).lerp(white,flash))
  }
  b.setMatrixAt(b.count++,m)
 }
 function shade(x,y,r,z=r*.72){
  write('shade',0,mat.makeRotationX(-Math.PI/2).scale(new T.Vector3(r,z,1)).setPosition(x+1,.05,y/pitch))
 }
 function draw(width,o,time,p,portrait){
  const w=Math.min(2400,Math.max(960,Math.round(width/16)*16))
  const W=portrait?Math.ceil(w*.2):w,H=portrait?Math.ceil(w*.2):w*9/16
  if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false)
  camera.left=-(camera.right=portrait?96:480)
  camera.bottom=-(camera.top=portrait?96:270)
  uniforms.time.value=time
  uniforms.lamp.value.set(p.x-38,77,p.y/pitch+18)
  const x=(480+o.x)/o.scale,z=(270+o.y-(portrait?52:0))/o.scale/pitch
  camera.zoom=o.scale;camera.updateProjectionMatrix()
  camera.position.set(x,2000*pitch,z+2000*Math.sqrt(1-pitch*pitch))
  camera.lookAt(x,0,z)
  for(const b of Object.values(batches)){
   b.visible=!!b.count
   if(b.edge){b.edge.visible=b.visible;b.edge.count=b.count;b.edge.instanceColor=b.instanceColor}
   if(!b.count)continue
   b.instanceMatrix.needsUpdate=true
   if(b.instanceColor)b.instanceColor.needsUpdate=true
  }
  renderer.render(scene,camera)
  canvas.dataset.triangles=renderer.info.render.triangles
  canvas.dataset.calls=renderer.info.render.calls
  return canvas
 }
 return {write,shade,draw,canvas,clear(){for(const b of Object.values(batches))b.count=0},
  dispose(){for(const b of Object.values(batches)){b.edge?.dispose();b.dispose()};for(const g of Object.values(geometry))g.dispose()
   outline.dispose();material.dispose();shadow.dispose();renderer.dispose()}}
}
