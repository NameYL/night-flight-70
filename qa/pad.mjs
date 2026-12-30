// Controller integration against the built offline game. The only state fixture
// is a history entry from the game's own 70 s opponent simulation.
import {chromium} from 'playwright-core'
import {mkdirSync,mkdtempSync,writeFileSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const root=resolve('.tools/pad')
mkdirSync(root,{recursive:true})
const run=mkdtempSync(join(root,'test-'))
process.env.TMPDIR=run
const ctx=await chromium.launchPersistentContext(join(run,'profile'),{
 executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 headless:true,viewport:{width:1280,height:800},deviceScaleFactor:1,acceptDownloads:true,downloadsPath:run,
 env:{...process.env,TMPDIR:run,HOME:run},
 args:['--enable-gpu','--use-angle=metal','--disable-crash-reporter','--disable-crashpad','--no-first-run',
   '--disable-sync','--disable-background-networking','--disable-component-update','--no-default-browser-check',
   '--disable-default-apps','--no-pings','--disable-domain-reliability','--host-resolver-rules=MAP * ~NOTFOUND','--mute-audio']
})
const page=ctx.pages()[0]||await ctx.newPage()
const errors=[],requests=[]
const summary={checks:[],presses:0}
const pass=label=>{summary.checks.push(label);console.log('PASS',label)}
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
page.setDefaultTimeout(9000)
const A=0,B=1,X=2,Y=3,LB=4,RB=5,RT=7,VIEW=8,START=9,UP=12,DOWN=13,LEFT=14,RIGHT=15
const get=fn=>page.evaluate(fn)
const wait=fn=>page.waitForFunction(fn)
const mode=async value=>assert.equal(await get(()=>nf.mode),value)
const dialog=async value=>assert.equal(await get(()=>nf.ui.dialog),value)
const snap=label=>page.screenshot({path:join(run,label+'.jpg'),quality:88})
async function press(...indices){
 summary.presses+=indices.length
 await page.evaluate(async indices=>{
   for(const i of indices){
     setButton(i,true)
     await frame()
     setButton(i,false)
     await frame()
   }
 },indices)
}
async function focus(selector,direction=DOWN){
 const match=()=>page.evaluate(selector=>document.activeElement.matches('#card '+selector),selector)
 for(let i=0;i<36;i++){
   if(await match())return
   await press(direction)
 }
 throw Error('Unreachable control '+selector)
}
async function choose(selector,direction=DOWN){
 await focus(selector,direction)
 await press(A)
}
async function home(){
 await press(START);await dialog('pause')
 await choose('[data-action="menu"]',UP)
 await mode('menu');await dialog('')
}
try{
 await ctx.setOffline(true)
 await page.addInitScript(()=>{
   window.frame=()=>new Promise(requestAnimationFrame)
   window.effects=[]
   window.pad={index:1,connected:true,mapping:'standard',axes:[0,0,0,0],
     buttons:Array.from({length:17},()=>({pressed:false,value:0,touched:false})),
     vibrationActuator:{playEffect:async(kind,opts)=>{effects.push([kind,opts.duration]);return 'complete'}}}
   window.setButton=(i,down)=>Object.assign(pad.buttons[i],{pressed:down,touched:down,value:Number(down)})
   // Use a sparse second slot to catch regressions when slot 0 disconnects.
   navigator.getGamepads=()=>[null,pad,null,null]
 })
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await wait(()=>window.nf?.mode==='menu')
 await press(UP);assert.equal(await get(()=>nf.ui.selection),3)
 await press(DOWN);assert.equal(await get(()=>nf.ui.selection),0)
 await press(LEFT);await dialog('career')
 await press(RB);assert.equal(await get(()=>document.querySelector('#card .tabs .active').dataset.action),'log-badges')
 await press(B)
 await press(DOWN,DOWN,A);await dialog('daily')
 await press(B,UP,UP)
 await press(LB);await dialog('weather');await press(B)
 await press(RB);await dialog('control');await press(B)
 pass('menu wrap, logbook tabs, daily, weather and flight control dialogs')

 await press(START);await dialog('settings')
 await focus('[data-opt="quality"]')
 await press(RIGHT);assert.equal(await get(()=>nf.settings.quality),'high')
 await press(LEFT);assert.equal(await get(()=>nf.settings.quality),'auto')
 await focus('[data-opt="fov"]')
 await press(RIGHT);assert.equal(await get(()=>nf.settings.fov),76)
 await press(LEFT,RB);assert.equal(await get(()=>nf.ui.tab),'drive')
 await focus('[data-opt="haptics"]',UP);await press(A)
 assert.equal(await get(()=>nf.settings.haptics),false)
 await press(A);assert.equal(await get(()=>nf.settings.haptics),true)
 await focus('[data-opt="expo"]');await press(RIGHT)
 assert.equal(await get(()=>nf.settings.expo),.05)
 await press(LEFT,RB,RB);assert.equal(await get(()=>nf.ui.tab),'keys')
 await choose('[data-bind="roll"]');assert.equal(await get(()=>nf.ui.binding),'roll')
 await press(B);assert.equal(await get(()=>nf.ui.binding),null)
 await choose('[data-bind="roll"]')
 // The binding being assigned is a keyboard shortcut, not a pad button.
 await page.keyboard.press('x')
 assert.deepEqual(await get(()=>[nf.keys.roll,nf.keys.flip]),['KeyX','KeyR'])
 await press(B);await dialog('')
 await page.reload()
 await wait(()=>window.nf?.mode==='menu')
 assert.deepEqual(await get(()=>[nf.keys.roll,nf.keys.flip]),['KeyX','KeyR'])
 await press(START,LB);await choose('[data-action="defaults"]',UP)
 assert.deepEqual(await get(()=>[nf.keys.roll,nf.keys.flip]),['KeyR','KeyX'])
 await press(B)
 pass('settings dropdown, slider, checkbox, binding cancel, keyboard swap, persistence and restore')

 await press(Y);await mode('hangar')
 await press(LB);assert.equal(await get(()=>nf.ui.hangar.filter),4)
 await press(DOWN,RIGHT);assert.equal(await get(()=>nf.ui.hangar.selected),19)
 const limited=await get(()=>nf.world.ship.skin.id)
 await press(A);await mode('play')
 assert.deepEqual(await get(()=>[nf.params.showcase,nf.third,nf.world.ship.skin.id,nf.settings.skin]),[true,true,limited,'classic'])
 await home();await press(Y)
 await press(RB);assert.equal(await get(()=>nf.ui.hangar.filter),1)
 await press(RIGHT);assert.equal(await get(()=>nf.world.ship.skin.id),'koi')
 await press(X);assert(await get(()=>nf.ui.hangar.boost))
 await press(VIEW);await dialog('streams')
 assert.deepEqual(await get(()=>[...document.querySelectorAll('#card [data-action^="stream-"]:enabled')].map(b=>b.dataset.action)),['stream-stock','stream-glacier'])
 await press(UP);assert.equal(await get(()=>document.activeElement.dataset.action),'stream-glacier')
 await press(A);await dialog('')
 assert.deepEqual(await get(()=>[nf.ui.hangar.stream,nf.settings.stream]),['glacier','stock'])
 await snap('hangar')
 await press(A);await mode('menu')
 assert.deepEqual(await get(()=>[nf.settings.skin,nf.settings.stream]),['koi','glacier'])
 await press(Y,VIEW,B,RIGHT,B);await mode('menu')
 assert.equal(await get(()=>nf.world.ship.skin.id),'koi')
 pass('hangar category wrap, preview boost, locked trails skipped, trial, equip and cancel')

 await press(RIGHT);await mode('travel')
 const weather=await get(()=>nf.desk.weather)
 await press(RIGHT,RIGHT,RIGHT,RIGHT,LB,RB)
 assert.equal(await get(()=>nf.desk.at),4);assert.notEqual(await get(()=>nf.desk.weather),weather)
 assert(await get(()=>nf.desk.acro))
 await press(RB)
 const pin=await get(()=>nf.desk.place.id)
 await press(A);await mode('play')
 assert.equal(await get(()=>nf.flight.home.id),pin)
 await press(DOWN);await mode('travel')
 await press(RIGHT,A);await mode('play')
 assert.notEqual(await get(()=>nf.flight.home.id),pin)
 await press(Y);assert(await get(()=>nf.third))
 await press(UP);assert.equal(await get(()=>nf.settings.radar),false)
 await press(UP,VIEW);assert(await get(()=>document.querySelector('#hud').classList.contains('clean')))
 await press(VIEW);assert(!await get(()=>document.querySelector('#hud').classList.contains('clean')))
 await page.evaluate(i=>{pad.axes[3]=-1;setButton(i,true)},RT)
 await wait(()=>nf.flight.boost&&nf.world.cine.scene.getObjectByName('光迹 · 时序轨道')?.visible)
 assert(await get(()=>nf.flight.speed>7))
 assert(await get(()=>effects.some(([type,ms])=>type==='dual-rumble'&&ms===65)))
 await snap('free')
 await page.evaluate(i=>{pad.axes[3]=0;setButton(i,false)},RT)
 await press(A);assert.equal(await get(()=>nf.flight.resets),1)
 await press(B);await mode('pause')
 const frozen=await get(()=>nf.flight.time)
 await choose('[data-action="settings"]');await dialog('settings')
 await press(B);await dialog('pause')
 assert.equal(await get(()=>nf.flight.time),frozen)
 await press(B);await mode('play')
 await home()
 pass('tour pages, move between locations, view, radar, HUD, thrust, rendered stream, rumble, reset, pause and resume')

 await press(X);await mode('courses')
 await press(RIGHT)
 const alternate=await get(()=>nf.desk.course.id)
 await press(Y);await mode('menu');assert.equal(await get(()=>nf.course.id),alternate)
 await press(X,LEFT,X,RIGHT,RIGHT)
 assert.deepEqual(await get(()=>[nf.desk.inspect,nf.desk.gate]),[true,2])
 await press(A);await mode('play')
 assert.deepEqual(await get(()=>[nf.flight.practice,nf.flight.startIndex]),[true,2])
 await press(DOWN);await wait(()=>nf.flight.assisted&&!!nf.demoInput)
 await wait(()=>nf.flight.time>3.2)
 const before=await get(()=>nf.flight.time)
 await press(LEFT)
 const rewound=before-await get(()=>nf.flight.time)
 assert(rewound>2.5&&rewound<3.25,'rewind delta '+rewound)
 await press(RIGHT);assert.equal(await get(()=>nf.practiceSpeed),.65)
 await press(RIGHT,RIGHT);assert.equal(await get(()=>nf.practiceSpeed),1)
 await get(()=>pad.axes[2]=.85)
 await wait(()=>!nf.flight.assisted)
 await get(()=>pad.axes[2]=0)
 await press(A,X);assert.equal(await get(()=>nf.flight.trickAxis),'roll')
 await wait(()=>!nf.flight.trick)
 await press(RB);assert.equal(await get(()=>nf.flight.trickAxis),'flip')
 await home()
 pass('save course, practice gate, demonstration, rewind, slow motion, stick takeover, roll and flip')

 await press(X,VIEW);await dialog('rivals')
 await choose('[data-action="pilot-none"]',UP);assert(!await get(()=>nf.settings.ghost))
 for(const id of ['bamboo','falcon','carp']){
   await press(VIEW);await dialog('rivals')
   await choose('[data-action="pilot-'+id+'"]')
   assert.deepEqual(await get(()=>[nf.settings.opponent,nf.settings.ghost]),[id,true])
 }
 await press(A);await mode('count')
 assert.equal(await get(()=>nf.rival.rival.id),'carp')
 await press(START);await mode('pause')
 await press(START);await mode('count')
 await wait(()=>nf.mode==='play'&&nf.world.shadow.root.visible&&nf.world.ghostSample)
 assert.equal(await get(()=>document.getElementById('ghostLabel').textContent),'锦鲤')
 summary.ghost=await get(()=>({pilot:nf.rival.rival.id,score:nf.rival.score,samples:nf.rival.trail.length}))
 assert(summary.ghost.score>0&&summary.ghost.samples>600)
 await snap('rival')
 await get(()=>{const {rival,...flight}=nf.rival;nf.record=flight})
 await home()
 pass('single-player toggle, all opponent tiers, countdown pause, visible opponent and live reference score')

 await press(VIEW);await dialog('record')
 await press(RB);assert.equal(await get(()=>document.querySelector('#card .tabs .active').dataset.action),'stats-detail')
 await choose('[data-action="bestReplay"]');await mode('replay')
 await press(X);assert(await get(()=>nf.replay.paused))
 const time=await get(()=>nf.replay.t)
 await press(RIGHT);assert(Math.abs(await get(()=>nf.replay.t)-time-2)<.01)
 await press(LEFT);assert(Math.abs(await get(()=>nf.replay.t)-time)<.01)
 await press(Y,LB)
 assert.deepEqual(await get(()=>[nf.replay.camera,nf.replay.rate]),['chase',1.5])
 await press(UP);assert(!await get(()=>nf.replay.full))
 await press(UP);assert(await get(()=>nf.replay.full))
 await press(RB);await mode('photo')
 const angle=await get(()=>nf.photo.angle)
 await page.evaluate(async i=>{
   pad.axes[2]=.9;setButton(i,true)
   for(let j=0;j<7;j++)await frame()
   pad.axes[2]=0;setButton(i,false)
 },RT)
 assert(await get(()=>nf.photo.distance)<3.1&&await get(()=>nf.photo.angle)<angle)
 await press(X,Y,LB,DOWN,RIGHT)
 assert.deepEqual(await get(()=>[nf.photo.filter,nf.photo.grid,nf.photo.hideDrone,nf.photo.fov]),[1,true,true,56])
 await snap('photo')
 await press(RB);assert.deepEqual(await get(()=>[nf.photo.filter,nf.photo.fov,nf.photo.hideDrone]),[0,55,false])
 const shot=page.waitForEvent('download')
 await press(A)
 const download=await shot
 await download.saveAs(join(run,'photo.png'))
 assert(statSync(join(run,'photo.png')).size>10000)
 await press(B);await mode('replay');assert(await get(()=>nf.replay.paused))
 await press(A);await dialog('record')
 await choose('[data-action="ghostRace"]');await mode('count')
 assert(await get(()=>nf.rival===nf.record&&!nf.rival.rival))
 await home()
 pass('history, replay controls, photography, orbit, lens, saved PNG, replay return and personal ghost challenge')
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 summary.rumbleEvents=await get(()=>effects.length)
 writeFileSync(join(root,'result.json'),JSON.stringify(summary,null,2)+'\n')
 console.log(JSON.stringify(summary))
}catch(error){
 await snap('failure').catch(()=>{})
 console.error('Controller state',await get(()=>({mode:window.nf?.mode,dialog:window.nf?.ui.dialog,focus:document.activeElement?.outerHTML.slice(0,120)})).catch(()=>null),errors)
 throw error
}finally{await ctx.close()}
