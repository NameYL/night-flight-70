// Run after npm run build. Only loopback hosts, a private temporary profile
// and copies of the release HTML are used. No existing browser data is touched.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {writeWebApp} from './webapp.mjs'

const root=resolve('.tools/offline')
mkdirSync(root,{recursive:true})
const run=mkdtempSync(join(root,'test-'))
const source=readFileSync(process.argv[2]||'game/NightFlight70.html','utf8')
assert(source.includes('manifest.webmanifest'),'Rebuild the standalone game with enableOffline() first')
const stats={htmlBytes:Buffer.byteLength(source),timingsMs:{}}
const scope='/night-flight-70/'
const prefix='nf70:'+scope+':'
const types={'index.html':'text/html; charset=utf-8','sw.js':'text/javascript',
 'manifest.webmanifest':'application/manifest+json','nf70-192.png':'image/png',
 'nf70-512.png':'image/png','nf70-maskable.png':'image/png','apple-touch-icon.png':'image/png'}
const clock=()=>Math.round(performance.now())
function release(id){
 const dir=join(run,id)
 const text=id==='A'?source:source.replace('</head>','<meta name="nf-test-version" content="'+id+'"></head>')
 writeWebApp(dir,text)
 writeFileSync(join(dir,'index.html'),text)
 return Object.fromEntries(Object.keys(types).map(file=>[file,readFileSync(join(dir,file))]))
}
const started=clock(),A=release('A')
stats.timingsMs.assets=clock()-started
const B=release('B')
stats.shellBytes=Object.values(A).reduce((sum,f)=>sum+f.length,0)-A['sw.js'].length
const expected=['index.html','manifest.webmanifest','nf70-192.png','nf70-512.png','nf70-maskable.png','apple-touch-icon.png'].sort()
const iconSizes={'nf70-192.png':192,'nf70-512.png':512,'nf70-maskable.png':512,'apple-touch-icon.png':180}
const manifest=JSON.parse(A['manifest.webmanifest'].toString())
assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./')
assert.equal(manifest.display,'standalone')
assert.equal(manifest.icons.find(i=>i.purpose==='maskable')?.sizes,'512x512')
assert.notDeepEqual(A['sw.js'],B['sw.js'])

let files=A,down=false,maintenance=false
const server=createServer((req,res)=>{
 if(down){req.socket.destroy();return}
 const {pathname}=new URL(req.url,'http://127.0.0.1')
 if(pathname==='/sibling/'||pathname===scope+'probe.txt'||pathname==='/probe.txt'){
   res.writeHead(200,{'Content-Type':pathname==='/sibling/'?types['index.html']:'text/plain','Cache-Control':'no-store'})
   res.end(pathname==='/sibling/'?A['index.html']:'outside');return
 }
 const file=pathname.slice(scope.length)||'index.html'
 if(!pathname.startsWith(scope)||!Object.hasOwn(types,file)){res.writeHead(404);res.end();return}
 if(maintenance&&file==='index.html'){res.writeHead(503);res.end('maintenance');return}
 res.writeHead(200,{'Content-Type':types[file],'Cache-Control':'no-store'})
 res.end(files[file])
})
await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
const origin='http://127.0.0.1:'+server.address().port,app=origin+scope
let ctx,page
const errors=[],unexpected=[]
const open=async offline=>{
 process.env.TMPDIR=run
 ctx=await chromium.launchPersistentContext(join(run,'profile'),{
   executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   headless:true,viewport:{width:960,height:600},serviceWorkers:'allow',downloadsPath:run,
   env:{...process.env,TMPDIR:run,HOME:run},
   args:['--enable-gpu','--use-angle=metal','--disable-crash-reporter','--disable-crashpad',
     '--no-first-run','--disable-sync','--disable-background-networking','--disable-component-update',
     '--no-default-browser-check','--disable-default-apps','--no-pings','--disable-domain-reliability',
     '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--mute-audio']
 })
 await ctx.setOffline(offline)
 page=ctx.pages()[0]||await ctx.newPage()
 page.setDefaultTimeout(15000)
 page.on('pageerror',e=>errors.push(e.message))
 ctx.on('request',r=>{
   if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)unexpected.push(r.url())
 })
}
async function play(url,timing,version='A'){
 const before=clock()
 const target=url+'#qa',opts={waitUntil:'domcontentloaded'}
 const response=await (page.url()===target?page.reload(opts):page.goto(target,opts))
 await page.waitForFunction(()=>window.nf?.mode==='menu')
 stats.timingsMs[timing]=clock()-before
 assert.equal(await page.evaluate(()=>document.querySelector('meta[name="nf-test-version"]')?.content||'A'),version)
 return response
}
async function ready(){
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
 assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.ready).scope),app)
}
async function poll(test,arg){
 const deadline=clock()+14000
 while(!await page.evaluate(test,arg)){
   if(clock()>deadline)throw Error('Timed out waiting for installation. Cache keys: '+await page.evaluate(()=>caches.keys()))
   await page.waitForTimeout(55)
 }
}
async function snapshot(){
 await poll(async prefix=>{
   const entries=(await caches.keys()).filter(k=>k.startsWith(prefix))
   if(entries.length!==1)return false
   const cache=await caches.open(entries[0])
   return (await cache.keys()).length===6
 },prefix)
 const info=await page.evaluate(async prefix=>{
   const name=(await caches.keys()).find(k=>k.startsWith(prefix))
   const cache=await caches.open(name)
   return {name,files:(await cache.keys()).map(req=>new URL(req.url).pathname.split('/').pop()).sort()}
 },prefix)
 assert.deepEqual(info.files,expected)
 return info.name
}
async function offline(value){
 down=value
 await ctx.setOffline(value)
}
try{
 await open(false)
 const local=[]
 const capture=r=>{if(/^https?:/.test(r.url()))local.push(r.url())}
 page.on('request',capture)
 await play(pathToFileURL(join(run,'A','index.html')).href,'file')
 assert.equal(await page.locator('link[rel="manifest"],link[rel="apple-touch-icon"]').count(),0)
 page.off('request',capture)
 assert.deepEqual(local,[])
 await play(origin+'/sibling/','sibling')
 assert.equal(await page.locator('link[rel="manifest"]').count(),0)
 assert.equal(await page.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length),0)
 console.log('PASS standalone file has no HTTP requests, sibling path unregistered')
 const before=clock()
 const first=await play(app,'firstMenu')
 assert(!first.fromServiceWorker())
 await ready()
 const original=await snapshot()
 stats.timingsMs.firstInstall=clock()-before
 assert.equal(await page.locator('link[rel="manifest"]').evaluate(el=>el.href),app+'manifest.webmanifest')
 assert.equal(await page.locator('link[rel="apple-touch-icon"]').evaluate(el=>el.href),app+'apple-touch-icon.png')
 const cdp=await ctx.newCDPSession(page)
 const install=await cdp.send('Page.getAppManifest')
 assert.equal(install.url,app+'manifest.webmanifest')
 assert.deepEqual(install.errors.filter(item=>item.critical),[])
 stats.installability=(await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.map(e=>e.errorId)
 assert.deepEqual(stats.installability,[])
 await page.evaluate(async()=>{
   localStorage.setItem('nf-offline-test','stay')
   await caches.open('nf70:other-app')
 })
 for(const url of [app+'probe.txt',origin+'/probe.txt']){
   const seen=page.waitForResponse(url)
   assert.equal(await page.evaluate(url=>fetch(url).then(r=>r.text()),url),'outside')
   assert(!(await seen).fromServiceWorker())
 }
 console.log('PASS fresh installation, manifest, six assets, unrelated requests bypass worker')
 maintenance=true
 assert((await play(app+'index.html?from=retry','maintenance')).fromServiceWorker())
 maintenance=false
 await ctx.close()
 down=true
 await open(true)
 assert((await play(app,'offlineCold')).fromServiceWorker())
 await ready()
 assert.equal(await snapshot(),original)
 const decoded=await page.evaluate(async names=>Promise.all(names.map(async name=>{
   const image=new Image();image.src=name;await image.decode()
   return [name,image.naturalWidth,image.naturalHeight]
 })),Object.keys(iconSizes))
 for(const [name,w,h] of decoded){assert.equal(w,iconSizes[name]);assert.equal(h,w)}
 assert((await play(app+'index.html?from=install','offlineIndex')).fromServiceWorker())
 console.log('PASS maintenance fallback, offline browser restart, icon decoding and offline index navigation')
 await offline(false)
 await page.evaluate(name=>caches.delete(name),original)
 await play(app,'repair')
 assert.equal(await snapshot(),original)
 // New worker but old CDN HTML. Integrity checks must prevent a mixed release.
 files={...B,'index.html':A['index.html']}
 const failed=await page.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready
   const candidate=new Promise(resolve=>reg.addEventListener('updatefound',()=>{
     const w=reg.installing
     w.addEventListener('statechange',()=>{
       if(['activated','redundant'].includes(w.state))resolve(w.state)
     })
   },{once:true}))
   await reg.update()
   return Promise.race([candidate,new Promise(ok=>setTimeout(()=>ok('timeout'),8000))])
 })
 assert.equal(failed,'redundant')
 await offline(true)
 assert((await play(app,'partialDeploy')).fromServiceWorker())
 console.log('PASS cache loss repaired, incomplete deployment rejected, previous release still playable')
 await page.evaluate(()=>{window.keepRun=true;nf.action('free')})
 await page.waitForFunction(()=>nf.mode==='play'&&nf.flight.time>.1)
 const updateAt=clock()
 files=B
 await offline(false)
 await poll(async original=>!(await caches.keys()).includes(original),original)
 const next=await snapshot()
 assert.notEqual(next,original)
 stats.timingsMs.update=clock()-updateAt
 assert(await page.evaluate(()=>keepRun&&nf.mode==='play'&&!document.querySelector('meta[name="nf-test-version"]')))
 assert(await page.evaluate(async()=>localStorage.getItem('nf-offline-test')==='stay'&&await caches.has('nf70:other-app')))
 await offline(true)
 assert((await play(app,'offlineUpdated','B')).fromServiceWorker())
 assert.equal(await snapshot(),next)
 console.log('PASS automatic reconnect update did not reload the flight, offline relaunch uses B and keeps storage')
 await offline(false)
 await page.evaluate(async name=>{
   const reg=await navigator.serviceWorker.ready
   await reg.unregister()
   await caches.delete(name)
 },next)
 await page.goto('about:blank')
 await play(app,'resetInstall','B')
 await ready()
 assert.equal(await snapshot(),next)
 await offline(true)
 assert((await play(app,'resetOffline','B')).fromServiceWorker())
 assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[])
 console.log('PASS reset and reinstall, offline launch, no page errors or external requests')
 writeFileSync(join(root,'result.json'),JSON.stringify(stats,null,2)+'\n')
 console.log(JSON.stringify(stats))
}finally{
 if(ctx)await ctx.close()
 server.closeAllConnections()
 await new Promise(resolve=>server.close(resolve))
}
