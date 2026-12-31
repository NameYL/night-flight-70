import {launch} from './browser.mjs'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {join} from 'node:path'
import {existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const stress=process.argv.includes('--drop')
const out=stress?'.tools/local21/interrupt/':'.tools/local21/'
mkdirSync(out,{recursive:true})
const host=process.env.NF_LAN_ROOT ? join(process.env.NF_LAN_ROOT,'lan.py') : 'lan.py'
const server=spawn('/usr/bin/python3',['-B','-u',host,'--local-test'],{stdio:['ignore','pipe','inherit']})
const clients=[],errors=[]
try{
  const url=(await once(server.stdout,'data'))[0].toString().trim()
  assert.match(url,/^http:\/\/127\.0\.0\.1:/)
  assert.equal((await fetch(new URL('/src/main.js',url))).status,404)
  assert.equal((await fetch(url+'sync',{method:'POST',body:'{}'})).status,403)
  const shot=async(p,id)=>{await p.waitForTimeout(310);return p.screenshot({path:out+id+'.jpg',quality:91,type:'jpeg'})}
  for(let i=0;i<2;i++){
    process.env.NF_PROFILE=(stress?'lanDrop':'lan21test')+i
    const client=await launch(i?{width:844,height:390}:{width:1200,height:720},{hasTouch:!!i,isMobile:!!i})
    clients.push(client)
    const p=client.page;p.setDefaultTimeout(14000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(url+'#qa')
    await p.waitForFunction(i=>window.nf?.link?.state?.index===i,i)
    if(!i){
      assert.equal(await p.locator('#roomURL').textContent(),url)
      await p.waitForTimeout(350)
      await p.locator('.roomInvite svg').screenshot({path:out+'test-lan-qr.png'})
      if(existsSync('.tools/local21/check-room'))execFileSync('.tools/local21/check-room',[out+'test-lan-qr.png',url])
      await shot(p,'test-wait')
    }
  }
  const [a,b]=clients.map(c=>c.page)
  const both=fn=>Promise.all([fn(a),fn(b)])
  const hit=(p,action)=>p.locator('[data-action=net-'+action+']').click()
  await both(p=>p.waitForFunction(()=>nf.link.state.ready.length===2))
  await shot(b,'lobby-touch')
  const full=await fetch(url+'sync',{method:'POST',headers:{Origin:new URL(url).origin,'Content-Type':'application/json'},body:JSON.stringify({token:'x'.repeat(32),act:'join'})})
  assert.equal((await full.json()).error,'full')
  const course=process.argv[2]||'lantern'
  for(let i=0;i<9&&await a.evaluate(()=>nf.link.state.track)!==course;i++){
    const was=await a.evaluate(()=>nf.link.state.track)
    await hit(a,'track')
    await both(p=>p.waitForFunction(was=>nf.link.state.track!==was,was))
  }
  assert.equal(await b.evaluate(()=>nf.link.state.track),course)
  const ready=async()=>{
    await both(p=>hit(p,'ready'))
    await both(p=>p.waitForFunction(()=>nf.mode==='play'))
  }
  // Check that a preference from solo flying does not give an advantage.
  await a.evaluate(()=>{nf.settings.gear='sport'})
  await ready()
  await a.keyboard.press('b');await a.keyboard.press('n')
  assert.deepEqual(await both(p=>p.evaluate(()=>nf.flight.gear)),['normal','normal'])
  await a.keyboard.down('w')
  await a.waitForFunction(()=>nf.flight.passed>0)
  await b.waitForFunction(()=>nf.world.ghostScore>0&&nf.world.shadow.root.visible)
  await a.keyboard.up('w')
  await shot(b,'lan-play')
  await a.keyboard.press('Escape')
  await both(p=>p.waitForFunction(()=>nf.mode==='pause'&&nf.link.state.phase==='hold'))
  const times=await both(p=>p.evaluate(()=>nf.flight.time))
  assert.ok(Math.abs(times[0]-times[1])<.45)
  await shot(a,'lan-hold')
  console.log('Synced pause at',times)
  await ready()
  if(['classic','xipu','east','emei','tangshan'].includes(course)){
    const cdp=await clients[1].ctx.newCDPSession(b)
    const r=await b.locator('[data-stick=right]').boundingBox()
    const fw={id:2,x:r.x+r.width*.5,y:r.y+r.height*.098}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[fw]})
    await a.keyboard.down('w')
    await b.waitForFunction(()=>nf.flight.passed>=1)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await a.waitForFunction(()=>nf.flight.passed>=2&&nf.world.ghostScore>0)
    await a.keyboard.up('w')
    await b.waitForFunction(()=>nf.world.ghostScore>nf.flight.score&&nf.flight.score>0)
    await shot(b,'lan-both')
    console.log('Two-way live scores',await both(p=>p.evaluate(()=>[nf.flight.score,nf.world.ghostScore])))
  }
  await both(p=>p.waitForFunction(()=>nf.flight.time>6))
  console.log('Resumed',await both(p=>p.evaluate(()=>[nf.flight.time,nf.flight.score,nf.world.ghostScore])))
  if(!process.argv.includes('--brief')){
    await both(p=>p.waitForFunction(()=>nf.link.state?.phase==='done',null,{timeout:80000}))
    const result=await both(p=>p.evaluate(()=>[nf.tickCount,nf.flight.time,nf.link.state.scores,nf.flight.trail.length]))
    console.log('Race complete',result)
    assert.deepEqual(result[0],result[1]);assert.equal(result[0][0],8400)
    assert.ok(result[0][2][0]>result[0][2][1])
    await shot(a,'lan-result')
    await ready()
    await both(p=>p.waitForFunction(()=>nf.flight.score===0&&nf.flight.time<4))
    console.log('Rematch OK')
  }
  if(process.argv.includes('--drop')){
    // Simulate a dropped client without a polite goodbye, then rejoin the
    // still-open room from the client's main menu. No external network.
    const first=await b.evaluate(()=>nf.link.state.round)
    let failures=0
    for(const p of [a,b])p.on('requestfailed',request=>{
      if(request.url().endsWith('/sync'))failures++
    })
    await clients[1].ctx.setOffline(true)
    await b.waitForFunction(()=>nf.link.failures>=3)
    await clients[1].ctx.setOffline(false)
    await b.waitForFunction(()=>nf.link.failures===0&&nf.link.playing)
    assert.equal(await b.evaluate(()=>nf.link.state.round),first)
    console.log('Brief outage recovered in the same round')
    failures=0
    const start=Date.now()
    await clients[1].ctx.setOffline(true)
    await b.waitForFunction(()=>!nf.link.active&&nf.mode==='menu')
    await a.waitForFunction(()=>nf.link.state.phase==='wait'&&nf.link.state.ready.length===1)
    const elapsed=(Date.now()-start)/1000
    assert.ok(elapsed>=7.75&&elapsed<12)
    assert.equal(await a.locator('#roomURL').textContent(),url)
    console.log('Seat released without an explicit leave after',elapsed,'s')
    await clients[1].ctx.setOffline(false)
    await b.locator('[data-action=net-join]').click()
    await both(p=>p.waitForFunction(()=>nf.link.state?.ready.length===2))
    await ready()
    assert.deepEqual(await both(p=>p.evaluate(()=>[nf.flight.score,nf.flight.course.id])),[[0,course],[0,course]])
    server.kill()
    await both(p=>p.waitForFunction(()=>!nf.link.active&&nf.mode==='menu'))
    assert.deepEqual(await both(p=>p.evaluate(()=>nf.log.book.races)),[0,0])
    assert.deepEqual(errors,[])
    console.log('Failed requests during long disconnection and host shutdown:',failures)
    assert.ok(failures>0&&failures<45)
    console.log('LAN: interrupted client, fresh round, host shutdown, solo save isolation OK')
  }else{
  await a.evaluate(()=>nf.link.leave())
  await b.waitForFunction(()=>nf.link.state.phase==='wait'&&nf.link.state.index===0)
  await hit(b,'leave')
  assert.deepEqual(await both(p=>p.evaluate(()=>nf.log.book.races)),[0,0])
  assert.deepEqual(errors,[])
  console.log('LAN: complete')
  }
}finally{
  for(const c of clients)await c.ctx.close()
  server.kill()
}
