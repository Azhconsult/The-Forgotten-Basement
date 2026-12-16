const fs=require('node:fs'),path=require('node:path')
const read=p=>fs.readFileSync(p,'utf8')
const root=path.dirname(require.resolve('phaser/package.json'))
if(require('phaser/package.json').version!=='3.90.0')throw Error('Phaser 3.90.0 required')
const assets={}
for(const id of ['human','troll']){
 assets[id]={}
 for(const layer of ['base','cloth'])assets[id][layer]='data:image/png;base64,'+fs.readFileSync(id+'/'+layer+'.png').toString('base64')
}
const scripts=[read(root+'/dist/phaser.min.js'),'const spec='+read('manifest.json')+',assets='+JSON.stringify(assets),read('cache.js'),read('scene.js')]
fs.writeFileSync(process.argv[2]||'PaperDoll-002.html',read('index.html').replace('<!--scripts-->',()=>
 '<!--'+read(root+'/LICENSE.md')+'-->'+scripts.map(s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('')))
