import {defineConfig} from 'vite'
import {execSync} from 'node:child_process'
import pkg from './package.json' with {type:'json'}
const sha=process.env.BUILD_SHA||execSync('git rev-parse HEAD').toString().trim()
export default defineConfig({root:'migration',base:'./',define:{__VERSION__:JSON.stringify(pkg.version),__SHA__:JSON.stringify(sha)},
  server:{fs:{allow:[process.cwd()]}},build:{reportCompressedSize:false,outDir:'../dist',emptyOutDir:true,assetsInlineLimit:10000000,modulePreload:false}})
