"""Convert Three.js joint matrices to reusable Blender rigid bone weights."""
import bpy, json, sys
from mathutils import Matrix, Vector
from pathlib import Path
out=Path('migration/art/volume').resolve()
out.mkdir(parents=True,exist_ok=True)
C=Matrix.Rotation(1.57079632679,4,'X')
def local(data):
    m=C @ Matrix([data[j:j+4] for j in range(0,16,4)]).transposed() @ C.inverted()
    m.translation/=40
    return m
def linear(x):
    x/=255
    return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
def generate(data):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    name,frames=data['name'],data['frames']
    ctx=bpy.context
    scene=ctx.scene
    scene.render.fps=20
    scene.frame_start=1
    scene.frame_end=len(frames)
    arm=bpy.data.armatures.new(name)
    rig=bpy.data.objects.new(name,arm)
    scene.collection.objects.link(rig)
    ctx.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    root=arm.edit_bones.new('Root')
    root.head=(0,0,0);root.tail=(0,.1,0)
    labels=[];origins=[]
    for j,(key,color,mat) in enumerate(frames[0]):
        bone=arm.edit_bones.new(f'{key}_{j:03}')
        pos=local(mat).translation
        bone.head=pos;bone.tail=pos+Vector((0,.09,0))
        bone.parent=root
        origins.append(pos.copy());labels.append(bone.name)
    bpy.ops.object.mode_set(mode='OBJECT')
    materials={}
    for j,(key,color,mat) in enumerate(frames[0]):
        d=data['meshes'][key];v=d['vertices'];idx=d['indices']
        vertices=[C @ (Vector(v[i:i+3])/40)+origins[j] for i in range(0,len(v),3)]
        faces=[idx[i:i+3] for i in range(0,len(idx),3)]
        mesh=bpy.data.meshes.new(labels[j])
        mesh.from_pydata(vertices,[],faces);mesh.update()
        if key not in ('rock','crystal'):
            for poly in mesh.polygons:poly.use_smooth=True
        ob=bpy.data.objects.new(labels[j],mesh)
        scene.collection.objects.link(ob)
        ob.parent=rig
        if color not in materials:
            material=bpy.data.materials.new(f'Pigment_{color:06x}')
            material.diffuse_color=tuple(linear(color>>bit & 255) for bit in (16,8,0))+(1,)
            materials[color]=material
        mesh.materials.append(materials[color])
        vg=ob.vertex_groups.new(name=labels[j]);vg.add(list(range(len(vertices))),1,'REPLACE')
        mod=ob.modifiers.new('Rigid skin','ARMATURE');mod.object=rig
    for n,frame in enumerate(frames,1):
        assert len(frame)==len(labels)
        for j,(key,color,mat) in enumerate(frame):
            assert [key,color]==frames[0][j][:2]
            bone=rig.pose.bones[labels[j]]
            q=bone.rotation_quaternion.copy()
            bone.matrix_basis=Matrix.Translation(-origins[j]) @ local(mat)
            if q.dot(bone.rotation_quaternion)<0:bone.rotation_quaternion.negate()
            for prop in ['location','rotation_quaternion','scale']:bone.keyframe_insert(data_path=prop,frame=n)
    rig.animation_data.action.name=name+'_Locomotion'
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_animations=True,export_skins=True,export_force_sampling=True)
bpy.context.preferences.filepaths.save_version=0
for path in sorted(Path(sys.argv[-1]).glob('*.json')):
    generate(json.loads(path.read_text()))
