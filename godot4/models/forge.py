"""Blender 4.3: blender -b --factory-startup --python-exit-code 1 -P forge.py
Authoring axes are screen-right, up, forward. One painted skin per actor.
"""
import bpy, bmesh, sys, math
from math import sin,cos,pi,sqrt,tau
from mathutils import Vector as V, Matrix as M, Euler
from pathlib import Path
from functools import lru_cache

folder=Path(__file__).parent.resolve()
sys.path.insert(0,str(folder))
C=M.Rotation(pi/2,3,'X')
I=M.Identity(3)
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def rot(x=0,y=0,z=0): return Euler((x,y,z)).to_matrix()
def unit(a): return V(a).normalized()
def clamp(x): return max(0,min(1,x))
@lru_cache(None)
def rgb(c):
    return V(tuple((int(c[i:i+2],16)/255)**2.2 for i in [0,2,4]))

class Skin:
    def __init__(self,name):
        self.name=name
        self.v=[]; self.f=[]; self.colors=[]; self.bones={}
        self.base=V((0,0,0)); self.axis=I
        self.joint('Root',(0,0,0))
    def joint(self,name,p):
        self.key=name
        self.bones[name]=(V(p),[])
        self.frame()
    def frame(self,p=(0,0,0),R=I):
        self.base=V(p); self.axis=R
    def vert(self,p,c,shade=1):
        self.bones[self.key][1].append(len(self.v))
        self.v.append(C@(self.base+self.axis@V(p)))
        value=rgb(c) if isinstance(c,str) else c
        self.colors.append(tuple(clamp(a*shade) for a in value)+(1,))
    def stitch(self,start,n,m):
        for j in range(m-1):
            for i in range(n):
                a=start+j*n+i; b=start+j*n+(i+1)%n
                self.f.append((a,b,b+n,a+n))
        for j in [0,m-1]:
            self.f.append(tuple(start+j*n+i for i in range(n)))
    def rings(self,c,rows,n=16,fn=None):
        # y, horizontal radii, centre z, optional centre x, tone
        start=len(self.v)
        for j,row in enumerate(rows):
            y,rx,rz,z,x,s=(list(row)+[0,0,1][len(row)-3:])[:6]
            for i in range(n):
                t=tau*i/n
                p=V((x+rx*sin(t),y,z+rz*cos(t)))
                if fn: p=fn(p,t,j)
                self.vert(p,c,s)
        self.stitch(start,n,len(rows))
    def egg(self,c,p,r,R=I,n=10,m=7,shade=.32,fn=None):
        a,b,d=r; start=len(self.v)
        for j in range(m):
            lat=(j/(m-1)-.5)*(pi-.06)
            for i in range(n):
                t=tau*i/n
                v=V((a*cos(lat)*sin(t),b*sin(lat),d*cos(lat)*cos(t)))
                if fn: v=fn(v,t,j)
                self.vert(V(p)+R@v,c,1+shade*sin(lat))
        self.stitch(start,n,m)
    def tube(self,c,path,r,n=8,flat=1,axis=None,tones=None):
        pts=[V(p) for p in path]; start=len(self.v)
        if isinstance(r,(float,int)): r=[r]*len(pts)
        if 3<=len(pts)<=8 and n!=4:
            def smooth(seq):
                seq=[seq[0]]+list(seq)+[seq[-1]]
                out=[]
                for a,b,c,d in zip(seq,seq[1:],seq[2:],seq[3:]):
                    for t in (0,.333,.667):
                        out.append(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-3*c+d-a))))
                return out+[seq[-1]]
            pts=smooth(pts); r=[max(.001,v) for v in smooth(r)]
            if tones: tones=smooth(tones)
        for j,p in enumerate(pts):
            t=unit(pts[min(j+1,len(pts)-1)]-pts[max(0,j-1)])
            if not j:
                seed=axis if axis is not None else min([X,Y,Z],key=lambda q: abs(q.dot(t)))
            u=unit(seed-t*seed.dot(t)); seed=u; v=t.cross(u)
            for i in range(n):
                a=tau*i/n
                self.vert(p+r[j]*(u*cos(a)+v*flat*sin(a)),c,(tones[j] if tones else 1)*(.95+.17*sin(a)))
        self.stitch(start,n,len(pts))
    def band(self,c,p,rx,rz,h,n=18,R=I):
        a,b,d=p
        old=self.base,self.axis
        self.frame(self.base+self.axis@V(p),self.axis@R)
        self.rings(c,[(h*u,rx*f,rz*f,0,0,tone) for u,f,tone in [(-.5,.92,.54),(-.32,1,.81),(.25,1,1),(.5,.91,1.3)]],n)
        self.frame(*old)

def write(s,cycle):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ctx=bpy.context; scene=ctx.scene
    scene.render.fps=24; scene.frame_start=1; scene.frame_end=25
    arm=bpy.data.armatures.new(s.name)
    rig=bpy.data.objects.new(s.name,arm); scene.collection.objects.link(rig)
    ctx.view_layer.objects.active=rig; rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for key,(p,_) in s.bones.items():
        bone=arm.edit_bones.new(key); bone.head=C@p; bone.tail=bone.head+V((0,.09,0))
        if key!='Root':bone.parent=arm.edit_bones['Root']
    bpy.ops.object.mode_set(mode='OBJECT')
    mesh=bpy.data.meshes.new(s.name+'Paint')
    mesh.from_pydata(s.v,[],s.f); mesh.update()
    bm=bmesh.new(); bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces)); bm.to_mesh(mesh); bm.free()
    for f in mesh.polygons: f.use_smooth=True
    attr=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
    # Bake short-range contact shadows into the painted skin in the bind pose.
    # Golden-angle hemisphere sampling keeps this independent of render hardware.
    from mathutils.bvhtree import BVHTree
    tree=BVHTree.FromPolygons(s.v,[list(face.vertices) for face in mesh.polygons])
    rays=[]
    for j in range(24):
        r=sqrt((j+.5)/24); a=2.39996323*j
        rays.append(V((r*cos(a),r*sin(a),sqrt(1-r*r))))
    for vert,data,c in zip(mesh.vertices,attr.data,s.colors):
        nv=vert.normal
        if nv.length<.05: data.color=c; continue
        basis=Z.rotation_difference(nv)
        pt=vert.co+nv*.003
        occ=0.
        for ray in rays:
            d=tree.ray_cast(pt,basis@ray,.17)[3]
            if d!=None: occ+=(1-d/.17)
        f=max(.23,1-1.11*occ/len(rays))
        data.color=(c[0]*f,c[1]*f**1.25,c[2]*f**.84,1)
    mat=bpy.data.materials.new('Pigment'); mat.use_nodes=True
    tree=mat.node_tree; vc=tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Tint'
    bs=tree.nodes.get('Principled BSDF')
    tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=.82
    mesh.materials.append(mat)
    ob=bpy.data.objects.new('PaintedSkin',mesh);scene.collection.objects.link(ob)
    ob.parent=rig; ob.modifiers.new('Skin','ARMATURE').object=rig
    for name,(_,ids) in s.bones.items():
        if ids: ob.vertex_groups.new(name=name).add(ids,1,'REPLACE')
    if hasattr(s,'undulation'):
        knots=[s.bones['Wave'+str(i)][0].z for i in range(8)]
        groups=[ob.vertex_groups.new(name='Wave'+str(i)) for i in range(8)]
        for idx in s.undulation:
            u=max(0.,min(7.,(C.inverted()@s.v[idx]).z/knots[1]))
            lo=min(6,int(u))
            mix=u-lo
            if mix<1:groups[lo].add([idx],1-mix,'REPLACE')
            if mix>0:groups[lo+1].add([idx],mix,'REPLACE')
    for frame in range(25):
        t=tau*frame/24
        for key in s.bones:
            bone=rig.pose.bones[key]
            offset,rotation=cycle(key,t)
            bone.location=C@V(offset)
            q=(C@rotation@C.inverted()).to_quaternion()
            if bone.rotation_quaternion.dot(q)<0:q.negate()
            bone.rotation_quaternion=q
            for prop in ['location','rotation_quaternion']: bone.keyframe_insert(data_path=prop,frame=frame+1)
    rig.animation_data.action.name=s.name+'_Locomotion'
    scene.frame_set(1)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(s.name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(folder/(s.name+'.glb')),export_format='GLB',export_animations=True,export_skins=True,export_force_sampling=True,export_vertex_color='MATERIAL')
    print(s.name,len(s.v),'verts',len(s.bones),'joints')
if __name__=='__main__':
    sys.modules['forge']=sys.modules[__name__]
    for script in ('scout','brood','kin'):
        if (folder/(script+'.py')).exists() and ('--' not in sys.argv or script in sys.argv[sys.argv.index('--')+1:]):
            exec(compile((folder/(script+'.py')).read_text(),script+'.py','exec'),globals().copy())
