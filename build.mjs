import {writeWebApp} from './qa/webapp.mjs'
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
mkdirSync('game',{recursive:true})
mkdirSync('docs',{recursive:true})
const js=await build({entryPoints:['src/main.js'],bundle:true,loader:{'.png':'dataurl'},format:'iife',target:['chrome105','safari16'],minify:true,legalComments:'inline',write:false})
const sprites='data:image/webp;base64,'+read('src/liveries.webp').toString('base64')
const cities='data:image/webp;base64,'+read('src/cityCards.webp').toString('base64')
const styles=['ui','screens','flightDeck','workshop','versus'].map(file=>read('src/'+file+'.css','utf8')).join('\n')
const body=read('src/index.html','utf8').replace('/*CSS*/',()=>styles.replace('/*SPRITES*/',sprites).replace('/*CITIES*/',cities)).replace('/*BUNDLE*/',()=>js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
write('game/NightFlight70.html',body)
const license=read('node_modules/three/LICENSE')
write('game/THREE-LICENSE.txt',license)
// GitHub Pages serves the same self-contained game without a redirect or extra asset requests.
write('docs/index.html',body)
write('docs/THREE-LICENSE.txt',license)
write('docs/.nojekyll','')
writeWebApp('docs',body)
console.log('NightFlight70 standalone',Math.round(Buffer.byteLength(body)/1024)+' KiB')
