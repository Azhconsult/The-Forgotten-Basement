"""Run blender -b --factory-startup --python-exit-code 1 -P migration/tools/check-volume.py"""
from pathlib import Path
import math
import bpy
from mathutils import Vector

def pose(frame):
    scene=bpy.context.scene
    scene.frame_set(frame)
    graph=bpy.context.evaluated_depsgraph_get()
    points=[]
    for obj in scene.objects:
        if obj.type=='MESH' and any(m.type=='ARMATURE' for m in obj.modifiers):
            evaluated=obj.evaluated_get(graph)
            points += [evaluated.matrix_world @ v.co for v in evaluated.data.vertices]
    assert points and all(math.isfinite(x) for v in points for x in v)
    low=Vector([min(v[i] for v in points) for i in range(3)])
    high=Vector([max(v[i] for v in points) for i in range(3)])
    return (low+high)*.5,high-low

for source in sorted(Path('migration/art/volume').glob('*.blend')):
    for path in [source,source.with_suffix('.glb')]:
        if path.suffix=='.blend':
            bpy.ops.wm.open_mainfile(filepath=str(path.resolve()))
        else:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            bpy.context.scene.render.fps=20
            bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
        arm,=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
        assert len(arm.pose.bones)>20 and arm.animation_data
        start,mid,end=[pose(f) for f in [1,11,21]]
        assert (start[0]-end[0]).length>.4
        assert all(.1<d<6 for _,extent in [start,mid,end] for d in extent)
        if path.suffix=='.blend':
            reference=(start,mid,end)
        else:
            for src,dst in zip(reference,(start,mid,end)):
                assert all((u-v).length < .002 for u,v in zip(src,dst)),(source.name,src,dst)
        print(path.name,'joint count',len(arm.pose.bones),'bounds',tuple(round(x,3) for x in mid[1]),flush=True)
