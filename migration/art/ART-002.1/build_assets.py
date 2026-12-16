from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,shutil
from scipy.ndimage import label, binary_dilation
ROOT=Path(__file__).resolve().parent
S=ROOT/'source'; OUT=ROOT/'sprites'; OUT.mkdir(exist_ok=True)
# Source bounding boxes are explicit, not automatic rectangular tiles. Coordinates are x0,y0,x1,y1.
SHEETS={
 'city':('a_clean_png_transparent_background_game_asset_shee.png',[
 ('wall_banner',(0,66,503,383)),('wall_corner',(508,87,781,390)),('gate_closed',(782,12,1279,397)),('watchtower',(1281,0,1536,397)),
 ('guardian_statue',(4,384,287,723)),('clay_jug',(294,503,444,686)),('brazier_lit',(453,398,651,687)),('crate',(677,507,866,686)),('barrel',(880,488,1066,691)),('market_blue',(1071,409,1536,709)),
 ('lantern_post',(0,729,196,1005)),('bench',(195,805,467,1000)),('signpost',(467,728,646,1000)),('fountain_static',(646,723,949,1008)),('planter',(947,791,1208,1008)),('staircase',(1208,736,1536,1007))]),
 'interior':('a_clean_png_transparent_background_game_asset_spri.png',[
 ('floor_stone_patch',(6,62,249,316)),('floor_wood_patch',(257,63,483,316)),('interior_wall',(487,43,777,332)),('arch_open',(778,32,1033,336)),('prison_gate',(1034,31,1282,339)),('wooden_door',(1284,31,1536,339)),
 ('chest',(10,411,253,615)),('weapon_rack',(254,346,502,643)),('bookshelf',(505,337,752,641)),('writing_table',(753,345,1065,640)),('chair',(1075,385,1243,639)),('bedroll',(1243,422,1536,635)),
 ('floor_torch_lit',(2,629,165,990)),('wall_torch_lit',(167,678,306,938)),('chains',(307,704,527,968)),('chaos_altar_lit',(528,636,849,985)),('mine_cart',(851,750,1112,982)),('wood_support',(1070,663,1306,985)),('bones',(1284,810,1536,977))]),
 'water':('a_clean_transparent_background_2d_fantasy_game_as.png',[
 ('cliff_corner',(0,0,345,274)),('cliff_straight',(350,0,630,278)),('grass_patch',(644,0,939,268)),('forest_floor_patch',(950,0,1244,268)),('mud_patch',(1250,0,1536,265)),
 ('shallow_water_patch',(0,284,239,505)),('deep_water_patch',(243,284,484,505)),('riverbank',(490,278,748,505)),('waterfall_rock_static',(750,280,1041,506)),('waterfall_sheet_static',(1042,270,1237,506)),('splash_rocks_static',(1238,277,1536,506)),
 ('pond',(0,509,372,735)),('dock',(377,507,702,738)),('stepping_stones',(705,543,991,739)),('bridge_stone',(992,501,1536,743)),
 ('cave_entrance',(0,742,433,1024)),('ruined_arch',(435,741,896,1024)),('hydrangea',(905,765,1213,1008)),('reeds',(1213,753,1536,1011))]),
 'nature':('a_detailed_clean_transparent_background_game_ass.png',[
 ('meadow_patch',(161,0,455,242)),('dirt_path_patch',(480,0,785,242)),('cobble_patch',(793,0,1091,242)),('moss_stone_patch',(1098,0,1390,242)),
 ('oak',(19,241,383,544)),('dead_tree',(390,242,683,543)),('berry_bush',(695,329,981,541)),('fern',(1000,345,1251,526)),('flower_cluster',(1265,340,1501,526)),
 ('waterfall_large_static',(13,546,390,800)),('stream_rapids',(395,550,747,791)),('bridge_wood',(758,537,1218,792)),('windmill_static',(1218,535,1536,990)),
 ('fallen_log',(1,812,275,989)),('boulder',(276,807,459,990)),('campfire_lit',(460,795,640,990)),('hay_bale',(638,800,819,990)),('scarecrow',(813,783,967,990)),('wood_fence',(968,825,1220,988))]),
 'architecture':('a_clean_high_detail_2d_fantasy_isometric_style_ga.png',[
 ('wall_long',(0,0,506,216)),('wall_inner_corner',(508,0,775,219)),('wall_outer_corner',(776,0,974,219)),('wall_pillar',(980,0,1130,217)),('gate_open',(1142,0,1526,218)),
 ('palisade',(0,228,380,417)),('palisade_gate',(383,215,724,417)),('roof_panel',(725,232,1077,425)),('roof_gable',(1077,233,1370,422)),('chimney',(1371,220,1536,422)),
 ('house_timber',(0,406,402,755)),('house_stone',(405,425,783,754)),('balcony',(786,451,1017,724)),('awning',(1022,472,1262,718)),('market_red',(1263,466,1536,718)),
 ('crossroads_patch',(157,749,536,1024)),('plaza_emblem_patch',(628,748,952,1024)),('well',(1018,717,1294,1024))])}
FX='a_clean_png_sprite_sheet_style_illustration_on_a_t.png'
manifest=[]; review=[]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def cleanup(im,lo,hi):
 a=np.array(im.convert('RGBA')); old=a[:,:,3].astype(float); a[:,:,3]=np.clip((old-lo)*255/(hi-lo),0,255).astype('uint8');a[a[:,:,3]==0,:3]=0;return Image.fromarray(a)
def save_asset(name,im,source,box,kind,trim=True,threshold=10):
 if trim:
  bb=im.getchannel('A').getbbox()
  if not bb:return
  im=im.crop(bb)
 else:bb=(0,0,*im.size)
 if trim:
  padded=Image.new('RGBA',(im.width+4,im.height+4));padded.paste(im,(2,2));im=padded
 p=OUT/(name+'.png'); im.save(p,compress_level=2)
 w,h=im.size
 # Conservative foot anchor proposal; collision footprint needs level designer review.
 alpha=np.array(im.getchannel('A'));border=np.concatenate([alpha[0,:],alpha[-1,:],alpha[:,0],alpha[:,-1]])
 entry={'id':name,'file':'sprites/'+p.name,'source':source,'source_rect_xyxy':list(box),'trim_xyxy':list(bb),'size':[w,h],'pivot_px':[round(w/2),max(0,h-4)],'kind':kind,'sha256':sha(p),'collision':None,'status':'DRAFT','seamless':False if kind=='ground_patch' else None}
 manifest.append(entry)
 if trim and (border>=220).sum()>max(25,(w+h)*0.13):review.append(name+': inspect edge contact')
for group,(fn,items) in SHEETS.items():
 im=Image.open(S/fn).convert('RGBA')
 for name,box in items:
  piece=im.crop(box);piece=cleanup(piece,211,240) if group=='architecture' else cleanup(piece,10,242)
  # Eliminate adjacent-object fragments for assets intended as one connected prop.
  if name in {'signpost','wood_support','fallen_log','campfire_lit','hay_bale','scarecrow','wood_fence','palisade'}:
   a=np.array(piece); labels,count=label(a[:,:,3]>55); counts=np.bincount(labels.ravel());counts[0]=0
   keep=labels==counts.argmax();keep=binary_dilation(keep,iterations=3)
   a[~keep]=0;piece=Image.fromarray(a)
  kind='ground_patch' if name.endswith('_patch') else 'prop' 
  save_asset(name,piece,fn,box,kind)
# FX: independent equal-size padded frames; source rows have intentionally different bounds.
fx=Image.open(S/FX).convert('RGBA'); fw,fh=fx.size
rows=[('fire_large',0,300),('fire_torch',300,568),('waterfall',568,930),('water_splash',930,1199)]
animations={}
for name,y0,y1 in rows:
 names=[]
 for i in range(4):
  x0=round(i*fw/4);x1=round((i+1)*fw/4);box=(x0,y0,x1,y1)
  p=cleanup(fx.crop(box),35 if name.startswith('fire') else 45,245)
  # Suppress the low-alpha sheet haze at the frame edge without hard rectangle borders.
  a=np.array(p); yy,xx=np.indices(a.shape[:2]); edge=np.minimum.reduce([xx,yy,a.shape[1]-1-xx,a.shape[0]-1-yy]);a[:,:,3]=(a[:,:,3]*np.clip(edge/15,0,1)).astype('uint8');a[a[:,:,3]==0,:3]=0;p=Image.fromarray(a)
  id=f'{name}_{i+1:02d}';save_asset(id,p,FX,box,'vfx_frame',False);names.append(id)
 animations[name]={'frames':names,'fps':8 if name.startswith('fire') else 6,'loop':True,'status':'DRAFT','note':'fixed cell dimensions; inspect anchor stability and loop in engine; no claim of approved animation'}
# Repeatable opaque ground textures. Use central samples and feather opposing edges.
# These are derivative technical tiles, not a claim that source patches were seamless.
tile_specs={
 'tile_grass':('grass_patch',(28,38,228,238)),
 'tile_earth':('dirt_path_patch',(54,34,234,214)),
 'tile_cobbles':('floor_stone_patch',(28,24,208,204)),
 'tile_wood':('floor_wood_patch',(22,20,182,180)),
 'tile_forest':('forest_floor_patch',(35,30,235,230)),
 'tile_water':('deep_water_patch',(20,20,190,190))}
for name,(src,box) in tile_specs.items():
 p=OUT/(src+'.png');im=Image.open(p).convert('RGBA');assert box[2]<=im.width and box[3]<=im.height,(name,im.size)
 a=np.array(im.crop(box).convert('RGB').resize((192,192),Image.Resampling.LANCZOS)).astype(float)
 # Matched opposite edges, with a 24 px symmetric feather in each axis.
 for axis in (1,0):
  b=np.swapaxes(a,0,axis);n=b.shape[0]
  for i in range(24):
   t=.5*(1-i/24)**2;u=b[i].copy();v=b[n-1-i].copy();b[i]=u*(1-t)+v*t;b[n-1-i]=v*(1-t)+u*t
  a=np.swapaxes(b,0,axis)
 a=np.round(a).astype('uint8');a[:,-1]=a[:,0];a[-1,:]=a[0,:];assert np.array_equal(a[:,0],a[:,-1]) and np.array_equal(a[0],a[-1])
 out=Image.fromarray(a).convert('RGBA');save_asset(name,out,src+'.png',box,'ground_tile',False)
 manifest[-1]['source']='sprites/'+src+'.png';manifest[-1]['seamless']=True;manifest[-1]['pivot_px']=None

# Pack sprites in row-based texture pages, 2048px max, with 4px gap and no resizing.
page=0; x=y=4; rh=0; atlas=Image.new('RGBA',(2048,2048)); placements=[]
def flush():
 global atlas,page
 if not placements:return
 used=max(q[1][1]+q[1][3] for q in placements)+4
 out=atlas.crop((0,0,2048,min(2048,used))); fn=f'atlases/atlas-{page:02d}.png';out.save(ROOT/fn,compress_level=2)
 for e,rect in placements:e['atlas']={'image':fn,'xywh':rect}
 page+=1;atlas=Image.new('RGBA',(2048,2048));placements.clear()
for e in manifest:
 im=Image.open(ROOT/e['file']);w,h=im.size
 if x+w+4>2048:x=4;y+=rh+8;rh=0
 if y+h+4>2048:flush();x=y=4;rh=0
 atlas.paste(im,(x,y));placements.append((e,[x,y,w,h]));x+=w+8;rh=max(rh,h)
flush()
# Contact sheet uses neutral light and dark fields to expose alpha issues.
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
for i in range(0,len(manifest),24):
 subset=manifest[i:i+24]; sheet=Image.new('RGB',(960,((len(subset)+5)//6)*154),'#263136'); d=ImageDraw.Draw(sheet)
 for j,e in enumerate(subset):
  tx=j%6*160;ty=j//6*154;d.rectangle((tx+1,ty+1,tx+158,ty+131),fill=('#89978d' if j%2 else '#303b42'))
  im=Image.open(ROOT/e['file']);im.thumbnail((150,124));sheet.paste(im,(tx+(160-im.width)//2,ty+5+(124-im.height)//2),im);d.text((tx+5,ty+135),e['id'][:22],fill='#f5e6ca',font=font)
 sheet.save(ROOT/'qa'/f'contact-{i//24+1}.png')
# Verify individual sprites and exact atlas round trip.
atlas_cache={}
for e in manifest:
 im=Image.open(ROOT/e['file']); assert im.mode=='RGBA' and (e['kind']=='ground_tile' or im.getchannel('A').getextrema()[0]==0), e['id']
 r=e['atlas']['xywh']; path=e['atlas']['image'];
 if path not in atlas_cache:atlas_cache[path]=Image.open(ROOT/path);atlas_cache[path].load()
 aa=atlas_cache[path].crop((r[0],r[1],r[0]+r[2],r[1]+r[3]));assert aa.tobytes()==im.tobytes(), e['id']
for name in sorted({e['atlas']['image'] for e in manifest}):
 im=atlas_cache[name];frames={}
 for e in manifest:
  if e['atlas']['image']!=name:continue
  x,y,w,h=e['atlas']['xywh'];frames[e['id']]={'frame':{'x':x,'y':y,'w':w,'h':h},'rotated':False,'trimmed':False,'spriteSourceSize':{'x':0,'y':0,'w':w,'h':h},'sourceSize':{'w':w,'h':h}}
 (ROOT/name).with_suffix('.json').write_text(json.dumps({'frames':frames,'meta':{'image':Path(name).name,'format':'RGBA8888','size':{'w':im.width,'h':im.height},'scale':'1'}},indent=2))
(ROOT/'manifest.json').write_text(json.dumps({'version':'ART-002.1','status':'DRAFT','assets':manifest,'animations':animations,'edge_review':review,'source_sha256':{p.name:sha(p) for p in S.glob('*.png')}},indent=2))
print('assets',len(manifest),'static',sum(e['kind']!='vfx_frame' for e in manifest),'vfx',len(manifest)-sum(e['kind']!='vfx_frame' for e in manifest),'atlas pages',page,'edge flags',review)
