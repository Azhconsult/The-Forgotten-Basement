const fs=require('node:fs'),path=require('node:path')
const read=p=>fs.readFileSync(p,'utf8')
const root=path.dirname(require.resolve('phaser/package.json'))
if(require('phaser/package.json').version!=='3.90.0')throw Error('Phaser 3.90.0 required')
const assets={shared:{atlas:'data:image/png;base64,'+fs.readFileSync('../paperdoll-003/gear.png').toString('base64')}}
assets.shared.cuts='data:image/png;base64,'+fs.readFileSync('cuts.png').toString('base64')
for(const id of ['human','troll']){
 assets[id]={arms:'data:image/png;base64,'+fs.readFileSync('../paperdoll-003/'+id+'-arms.png').toString('base64')}
 for(const layer of ['base','cloth'])assets[id][layer]='data:image/png;base64,'+fs.readFileSync('../paperdoll-002/'+id+'/'+layer+'.png').toString('base64')
}
const scripts=[read(root+'/dist/phaser.min.js'),'const spec='+read('../paperdoll-002/manifest.json')+',gear='+read('../paperdoll-003/gear.json')+',cuts='+read('cuts.json')+',assets='+JSON.stringify(assets),read('wardrobe.js'),read('cache.js'),read('queue.js'),read('scene.js'),read('benchmark.js')]
fs.writeFileSync(process.argv[2]||'PaperDoll-004.html',read('index.html').replace('<!--scripts-->',()=>
 '<!--'+read(root+'/LICENSE.md')+'-->'+scripts.map(s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('')))
