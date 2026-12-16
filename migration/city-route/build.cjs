const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const read=f=>fs.readFileSync(f,'utf8'),png=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64')
const art='../art/',pd='../../experiments/paperdoll-',old=pd+'004/'
const root=path.dirname(require.resolve('phaser/package.json'))
if(require('phaser/package.json').version!=='3.90.0')throw Error('Use Phaser 3.90.0')
const assets={shared:{atlas:png(pd+'003/gear.png'),cuts:png(old+'cuts.png')},
city:{mount:png(art+'CITY-POLISH-001/mount-atlas.png'),station:png(art+'workshop/atlas.png'),forge:png(art+'ANIM-002/atlas.png')}}
for(let i=0;i<3;i++)assets.city['land'+i]=png(art+'ART-002.1/atlases/atlas-0'+i+'.png')
for(const id of ['human','troll'])assets[id]={arms:png(pd+'003/'+id+'-arms.png'),base:png(pd+'002/'+id+'/base.png'),cloth:png(pd+'002/'+id+'/cloth.png')}
const bundle=esbuild.buildSync({entryPoints:['route.ts'],platform:'browser',format:'iife',bundle:true,write:false,define:{'import.meta.url':'"file:///city/"'}}).outputFiles[0].text
const data='const spec='+read(pd+'002/manifest.json')+',gear='+read(pd+'003/gear.json')+',cuts='+read(old+'cuts.json')+',assets='+JSON.stringify(assets)
const scripts=[read(root+'/dist/phaser.min.js'),data,read(old+'wardrobe.js'),read(old+'cache.js'),bundle]
fs.writeFileSync(process.argv[2]||'TFB-City-005.html',read('index.html').replace('<!--game-->',()=>
 '<!--'+read(root+'/LICENSE.md')+'-->'+scripts.map(s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('')))
