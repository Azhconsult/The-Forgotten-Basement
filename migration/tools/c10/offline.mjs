// Reuse the already delivered Phaser/level bundle without uploading an
// executable to public Actions artifacts. Pinned to the previous RC only.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {races,count} from '../../src/c10/roster.js'
import {execSync} from 'node:child_process'
const read=p=>fs.readFileSync(p,'utf8')
const sha256=s=>createHash('sha256').update(s).digest('hex')
const [input,output]=process.argv.slice(2)
const base=read(input)
if(sha256(base)!=='f1bd582019dc0929c78d06279fc7ea09600a0f5069fedb3468e6ef1c03537f64')throw Error('Requires the original 0.9.7-rc.2 offline bundle')
const sha=process.env.BUILD_SHA||execSync('git rev-parse HEAD').toString().trim()
if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Missing build hash')
const js=p=>read('migration/src/'+p+'.js').replace(/^import .*$/gm,'').replace(/^export \{.*$/gm,'').replace(/^export /gm,'')
const scoped=(code,out)=>'(()=>{\n'+code+'\nreturn '+out+'\n})()'
const actor=scoped(js('c09/actor'),'actorKit')
const kin=scoped(js('c10/kin'),'kindred')
const dir='migration/art/c10/atlas/kin.'
const url='data:image/png;base64,'+fs.readFileSync(dir+'png','base64')
const game=scoped(`const actorKit=Ba,defaultLook=Ys,heads=$a,parts=wr,Glide=Ji,elevation=Mr,Motion=ti,release=Ls,stamp=ut,blade=jn,kindred=${kin},kinMap=${read(dir+'json')},selectBoss=qr\n`+js('c09/game').slice(js('c09/game').indexOf('const direction=')),'gameHeroes')
const chooser=scoped('const races=zu,opponent=yi,clips=Ja\n'+js('c09/chooser'),'installChooser')
let s=base
function one(from,to){
 const at=s.indexOf(from)
 if(at<0||s.indexOf(from,at+from.length)!==-1)throw Error('unexpected RC2 boundary '+from.slice(0,30))
 s=s.slice(0,at)+to+s.slice(at+from.length)
}
function chunk(start,end,value){
 const i=s.indexOf(start),j=s.indexOf(end,i)
 if(i<0||j<=i)throw Error('bundle markers')
 one(s.slice(i,j),value)
}
chunk('<style>','</style>',read('migration/index.html').match(/<style>[\s\S]*?(?=<\/style>)/)[0])
chunk('function Ba(O,j,b){','const $a={','const Ba='+actor+';')
chunk('function xu(O,j,b,Z){','function pu(O){','const xu='+game+',Pu='+chooser+';')
one('const hu={c09skin:', 'const hu={c10kin:"'+url+'",c09skin:')
one('O.model<10','O.model<'+count)
one('||j<0||j>9||!Number.isInteger(b)','||j<0||j>='+count+'||!Number.isInteger(b)')
one('?"Тролль":"Тролль · вернуться"','?"Классический тролль":"Классический тролль · вернуться"')
s=s.replaceAll(JSON.stringify(races.slice(0,5)),JSON.stringify(races)).replaceAll('0.9.7-rc.2',JSON.parse(read('package.json')).version).replaceAll('ac5db07bb3f3efe8509ed7ef1097e498e9a69bd5',sha)
fs.writeFileSync(output,s)
console.log(sha256(s))
