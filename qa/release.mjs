import {writeFileSync} from 'node:fs'
export async function run({test,ctx,page,key,click,mode,wait,snap,bench,assert}){
  const measure=async()=>{
   const audio=await page.evaluate(async()=>{
     const s=nf.sound,c=s.ctx,an=c.createAnalyser()
     an.fftSize=2048;s.output.connect(an)
     const v=new Float32Array(an.fftSize)
     let max=0,energy=0
     for(let j=0;j<30;j++){
       await new Promise(requestAnimationFrame)
       an.getFloatTimeDomainData(v)
       for(const x of v){max=Math.max(Math.abs(x),max);energy+=x*x}
     }
     s.output.disconnect(an)
     return {sampleRate:c.sampleRate,rms:Math.sqrt(energy/(v.length*30)),peak:max}
   })
   console.log('audio bus',audio);return audio
  }
  await page.evaluate(()=>{nf.record=null;nf.ui.sync()})
  await snap('menu')
  await click('race');await page.keyboard.down('w');await mode('play')
  await wait(700);await bench('Retina · auto',180)
  await snap('auto')
  const race=await measure();assert(race.rms>.001)
  await page.keyboard.up('w');await key('Escape');await click('settings')
  await page.locator('[data-opt=quality]').selectOption('high');await key('Escape');await click('restart')
  await page.keyboard.down('w');await mode('play');await wait(450)
  await bench('Retina · high',150);await snap('high')
  await page.keyboard.up('w');await key('Escape');await click('settings')
  await page.locator('[data-opt=quality]').selectOption('low');await key('Escape');await click('restart')
  await page.keyboard.down('w');await mode('play');await wait(450)
  await bench('Retina · low',150);await snap('low')
  await page.keyboard.up('w');await key('Escape');await click('settings')
  await page.locator('[data-opt=quality]').selectOption('auto')
  await key('Escape');await click('menu');await click('mute');await wait(300)
  const muted=await measure();assert(muted.rms<.0001);await click('mute')
  writeFileSync((process.env.NF_REPORT_DIR||'reports')+'/'+test+'-audio.json',JSON.stringify({race,muted},null,2))
  await click('free');await key('v')
  await page.mouse.move(630,570);await page.mouse.down();await page.mouse.move(710,500,{steps:18});await wait(600);await page.mouse.up()
  assert(await page.evaluate(()=>nf.flight.p.y>9&&Math.abs(nf.flight.yaw)>.3))
  await key('h');await wait(400);await snap('scenic')
  await key('Escape');await click('menu')
  await click('free');await page.keyboard.down('Space');await wait(3300);await page.keyboard.up('Space')
  await key('h');await page.waitForFunction(()=>nf.flight.time>9.45)
  await snap('festival');await key('Escape');await click('menu')
  const cdp=await ctx.newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
  await page.setViewportSize({width:844,height:390});await click('free');await wait(350)
  const bounds=await page.locator('[data-stick=right]').boundingBox()
  if(bounds){
    const point={x:bounds.x+bounds.width*.5,y:bounds.y+bounds.height*.12,id:0}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await wait(900);await snap('touch')
    const speed=await page.evaluate(()=>nf.flight.speed)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    console.log('touch speed',speed);assert(speed>9)
    await click('respawn')
    assert(await page.evaluate(()=>nf.flight.p.z>119))
  }else throw Error('Touch sticks missing')
  await click('pause');await click('menu')
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:false})
  await page.setViewportSize({width:1440,height:900})
  await click('free')
  await page.evaluate(()=>{
    window.simPad={index:0,id:'Test',connected:true,mapping:'standard',buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0,0,0]}
    navigator.getGamepads=()=>[window.simPad]
  })
  const padButton=async i=>{
   await page.evaluate(i=>{simPad.buttons[i].pressed=true},i);await wait(110)
   await page.evaluate(i=>{simPad.buttons[i].pressed=false},i);await wait(110)
  }
  await padButton(9);await mode('pause')
  for(let i=0,n=await page.locator('#card .stack button').count();i<n;i++)await padButton(13)
  await padButton(0);await mode('menu')
  console.log('controller pause menu confirmed')
}
