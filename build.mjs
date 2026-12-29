import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
mkdirSync('game',{recursive:true})
const js=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:['chrome105','safari16'],minify:true,legalComments:'inline',write:false})
const sprites='data:image/webp;base64,'+read('src/liveries.webp').toString('base64')
const body=read('src/index.html','utf8').replace('/*CSS*/',()=>read('src/ui.css','utf8').replace('/*SPRITES*/',sprites)).replace('/*BUNDLE*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
write('game/NightFlight70.html',body)
write('game/THREE-LICENSE.txt',read('node_modules/three/LICENSE'))
console.log('NightFlight70 standalone',Math.round(Buffer.byteLength(body)/1024)+' KiB')
