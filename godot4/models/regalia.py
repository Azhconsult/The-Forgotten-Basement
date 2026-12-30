"""Blender 4.3: blender -b --factory-startup --python-exit-code 1 -P regalia.py
Rigid wardrobe modules, authored relative to each socket, Y-up, +Z forward.
"""
import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from forge import *
bpy.ops.wm.read_factory_settings(use_empty=True)
palettes=[
    ('93302a','e6cfaa','ffb334'), ('471d32','bd3920','ffad0a'),
    ('325384','98cdff','dfffff'), ('372450','8658dc','cadbff'),
    ('362334','a16f4d','ffdfa7'), ('ffbb30','fff5cc','ffff72'),
    ('395325','92512a','beff41'), ('28134d','7026af','ee79ff'),
    ('653728','d7935a','ffe6c0')]
mat=bpy.data.materials.new('Enamel')
mat.use_nodes=True
tree=mat.node_tree
attr=tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Tint'
tree.links.new(attr.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
def finish():
    mesh=bpy.data.meshes.new(s.name)
    mesh.from_pydata(s.v,[],s.f);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    col=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
    for v,c in zip(col.data,s.colors):v.color=c
    mesh.materials.append(mat)
    ob=bpy.data.objects.new(s.name,mesh);bpy.context.scene.collection.objects.link(ob)
def part(socket):
    global s,T,E,B
    s=Skin('S%d_%s'%(i,socket));T=s.tube;E=s.egg;B=s.band
def jewel(p,r,c):
    for j,(d,hue) in enumerate([(1.2,'341926'),(1.,trim),(.7,c)]):
        E(hue,V(p)+Z*.025*j,(r*d,r*d,.044),n=4,m=5)
def arc(c,x,y,z,rx,ry,r):
    T(c,[(x+rx*cos(j*tau/32),y+ry*sin(j*tau/32),z) for j in range(33)],r)
def skull(p,r):
    E('ffe4b2',p,(r,r*.92,r*.49))
    for k in (-1,1):
        E('29192b',V(p)+V((k*r*.42,-.01,.44*r)),(.31*r,.3*r,.09*r),rot(0,0,k*.36))
    for k in range(-1,2):E('ecc08c',V(p)+V((k*r*.34,-.77*r,.2*r)),(.175*r,.34*r,.21*r))
for i,(coat,trim,fire) in enumerate(palettes,1):
    part('Tunic')
    # Breastplate, central seal, overlapping lames, split tabard.
    s.rings(coat,[(-.24,.441,.362),(-.07,.433,.366),(.21,.5,.386),(.37,.431,.323)],16)
    for k in [-1,1]:
        for j in range(3):
            h=.03+j*.114
            T(trim,[(0,h-.111,.388),(k*.32,h,.315),(k*.483,h+.08,.14)],[.035,.059,.012],5)
        T(coat,[(k*.202,-.027,.294),(k*.233,-.342,.355),(k*.336,-.61,.337),(k*.421,-.802,.296)],[.174,.194,.134,.003],6,.37,X)
        T(trim,[(k*.108,-.234,.423),(k*.202,-.56,.418),(k*.421,-.802,.296)],[.023,.031,.004])
    B(trim,(0,-.157,0),.48,.404,.119)
    jewel((0,-.129,.439),.154,fire)
    if i in (3,5,7,9):
        for j in range(-4,5):
            a=.267*j
            col={3:'e6f4ff',5:'513338',7:'78a432',9:'ffe6c1'}[i]
            x=.553*sin(a);z=.434*cos(a)
            T(col,[(x*.76,.508,z*.69),(x,.387,z),(x*1.12,.236+.109*abs(x)+.054*(j%2),z+.069)],[.071,.119,.003],7,.66,X)
    if i==5: skull((0,-.116,.485),.146)
    finish()
    for k in (-1,1):
        part('Arm'+str(k))
        s.frame((k*.112,.007,0),rot(0,0,-k*.238))
        B(coat,(0,-.326,.095),.232,.244,.226)
        B(trim,(0,-.429,.095),.234,.251,.06)
        for j in range(3):
            r=.375-.048*j
            B(trim if j!=1 else coat,(0,.022+.074*j,0),r,r,.133)
        E(coat,(0,.14,0),(.277,.182,.276))
        jewel((0,.086,.36),.114,fire)
        if i==5:skull((0,.095,.349),.164)
        for j in range(4):
            a=.21+j*.72
            d=V((k*sin(a),0,cos(a)))
            if i in (3,7,9):
                T(fire if i!=7 or j%2 else '5d9c26',[d*.17+Y*.206,d*.337+Y*.169,d*.47-Y*(.069+.048*(j%2))],[.078,.123,.002],6,.68,Y)
            elif i!=1:
                T(fire if i==2 else trim,[d*.157+Y*.13,d*.289+Y*.201,d*.436+Y*(.37-.049*j)],[.117,.085,.002],5)
        finish()
    part('Tails')
    for k in (-1,1):
        if i in (4,6):
            for j in range(4):
                x=k*(1.54-.126*j);y=1.01-.465*j
                T(trim,[(k*.22,-.13,-.134),(k*.651,.038-.192*j,-.4),(x*.8,y-.13,-.548),(x,y,-.61)],[.118,.188,.128,.002],5,.36,Y)
                T(fire,[(k*.447,-.073,-.293),(x*.74,y-.24,-.464),(x*.65,y-.008,-.46),(x,y,-.601)],[.034,.052,.045,.002],4)
        elif i==7:
            for j in range(5):
                x=.487+.139*j
                T(trim,[(k*.16,-.11,-.04),(k*.483,-.33,-.267),(k*x,-.218-j*.206,-.46)],[.085,.06,.008],6)
                T(['59922b','92c335','add74c'][j%3],[(k*.34,-.188,-.243),(k*x,-.244-j*.139,-.394),(k*(x+.175),-.105-j*.262,-.536)],[.072,.191,.003],6,.27,Y)
        elif i==8:
            for j in range(5):
                a=-1.05+j*.52
                x=k*(.43+.638*cos(a));y=.29+sin(a)
                jewel((x,y,-.485),.099 if j%2 else .149,fire)
                T(coat,[(k*.182,-.104,-.055),(k*.386,-.368,-.244),(x*.763,-.693,-.48),(x*.929,-1.152+j*.106,-.945)],[.124,.187,.133,.003],5,.25,X)
        else:
            for j in range(3):
                x=k*(.156+.29*j)
                T(coat if j!=2 else trim,[(k*.16,.01,-.021),(x*.62,-.291,-.264),(x,-.85,-.475),(x*1.14,-1.34+.141*j,-.732)],[.166,.259,.258,.019],7,.29,X)
                T(fire if i==2 else trim,[(x*.6,-.33,-.177),(x,-.851,-.395),(x*1.14,-1.34+.141*j,-.732)],[.008,.027,.002])
    finish()
    part('Head')
    s.frame((0,.28,0),rot(-.299))
    if i==1:
        B('eddcbc',(0,.229,-.047),.543,.514,.077)
        jewel((0,.22,.511),.095,'db4931')
    elif i in (5,8):
        s.rings(coat,[(-.28,.56,.47,-.15),(.12,.637,.59,-.094),(.434,.524,.489,-.047),(.705,.108,.115,-.113)],24,
            lambda p,a,j: p+Y*(max(0,cos(a))**2*(.66 if j==0 else .32 if j==1 else 0)))
        for k in (-1,1):
            T(trim,[(0,.215,.334),(k*.312,.422,.422),(k*.53,.222,.222),(k*.526,-.312,.17)],[.034,.043,.066,.021])
        if i==5:
            skull((0,-.257,.454),.154)
        else:
            arc('c147f4',0,.224,-.51,.828,.859,.035)
            for j in range(8):
                a=tau*j/8
                jewel((.836*cos(a),.224+.857*sin(a),-.467),.092,fire)
    elif i==6:
        arc('ff9011',0,.233,-.489,.811,.811,.071)
        arc('fffca1',0,.233,-.421,.811,.811,.031)
        for j in range(12):
            a=tau*j/12
            T(fire,[(.77*cos(a),.233+.77*sin(a),-.431),(1.022*cos(a),.233+1.022*sin(a),-.431)],[.074,.003],5)
    elif i==9:
        E('eec594',(0,.401,.036),(.587,.28,.567))
        E('ffedc7',(0,.337,.426),(.291,.162,.213))
        E('301629',(0,.366,.612),(.113,.079,.062))
        for k in (-1,1):
            T(coat,[(k*.276,.438,.024),(k*.418,.601,.011),(k*.454,.84,-.082)],[.183,.132,.003],6)
            E('321c29',(k*.262,.426,.46),(.121,.06,.035),rot(0,0,k*.431))
            E('ffb825',(k*.258,.427,.489),(.071,.021,.011),rot(0,0,k*.431))
            T('fff1bd',[(k*.214,.281,.475),(k*.198,.104,.495)],[.056,.002])
    elif i==7:
        for k in (-1,1):
            T(trim,[(k*.208,.234,.231),(k*.604,.393,.043),(k*.731,.642,-.146),(k*.69,.881,-.219)],[.103,.091,.069,.004])
            for j in range(3):
                T('79ab2a' if j%2 else fire,[(k*.376,.296,.138),(k*(.621+j*.076),.324+j*.152,.161),(k*(.958-j*.104),.421+j*.197,.174)],[.039,.111,.001],6,.45,Y)
    else:
        if i==4:
            for k in (-1,1):
                T('422a68',[(0,.149,.452),(k*.296,.194,.419),(k*.462,.358,.296)],[.063,.075,.009],5)
                T('e1cdff',[(k*.138,.167,.479),(k*.312,.221,.436),(k*.437,.38,.31)],[.01,.028,.002],4)
        B(trim,(0,.228,0),.544,.551,.097)
        for j in range(-3,4):
            a=j*.61
            d=V((sin(a),0,cos(a)))
            h={1:.494,2:.912,3:.841,4:.693}[i]-.09*(j%2)
            T(coat if i in (1,2) else trim,[d*.502+Y*.215,d*.527+Y*.368,d*.64+Y*h-Z*.21],[.124,.137,.001],5,.47,Y)
            T(fire,[d*.581+Y*.244,d*.59+Y*.427,d*.64+Y*h-Z*.208],[.022,.045,.003],4)
        jewel((0,.215,.559),.112,fire)
    finish()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Regalia.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'Regalia.glb'),export_format='GLB',export_vertex_color='MATERIAL')
