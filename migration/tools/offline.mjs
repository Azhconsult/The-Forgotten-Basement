import fs from 'node:fs'
let s=fs.readFileSync('dist/index.html','utf8')
// Keep each atlas cacheable on the private host. Embed the very same bytes
// for file://, where relative URLs in the inline module resolve from the page.
s=s.replace(/<script type="module"[^>]+src="\.\/([^"]+)"><\/script>/,(_,path)=>{
 let code=fs.readFileSync('dist/'+path,'utf8')
 for(const name of fs.readdirSync('dist/assets').filter(n=>n.endsWith('.png'))){
  const uri='data:image/png;base64,'+fs.readFileSync('dist/assets/'+name).toString('base64')
  if(!code.includes(name))throw Error('Missing local URL '+name)
  code=code.replaceAll(name,uri)
 }
 return '<script type="module">'+code.replace(/<\/script/gi,'<\\/script')+'</script>'
})
if(/(?:src|href)="\.\//.test(s.replace(/<script type="module">[\s\S]*?<\/script>/g,''))) throw Error('external asset')
fs.writeFileSync('dist/Forgotten.html',s)
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'))
const {execSync}=await import('node:child_process')
const sha=process.env.BUILD_SHA||execSync('git rev-parse HEAD').toString().trim()
const {createHash}=await import('node:crypto')
fs.writeFileSync('dist/build.json',JSON.stringify({sha,version:pkg.version,channel:'technical',approved:null,sha256:createHash('sha256').update(s).digest('hex')},null,2))
if(process.env.GUARDIAN_DEMO==='1'){
 const demo=s.replace('<html lang="ru">','<html lang="ru" data-guardian-demo>')
 if(demo===s)throw Error('Missing demo root')
 fs.writeFileSync('dist/Guardian.html',demo)
 fs.writeFileSync('dist/Prison.html',demo.replace('data-guardian-demo','data-prison-demo'))
}
// The same Phaser entry point, with the two-floor route selected on first load.
fs.writeFileSync('dist/Casemates.html',s.replace('<html lang="ru">','<html lang="ru" data-casemates data-loading>'))
