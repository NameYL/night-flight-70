// Build a local, in-engine flight demonstration. The recording uses the
// WebGL framebuffer and our game mix only. No screen or microphone capture.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'
import {readdirSync,readFileSync,mkdirSync,statSync,writeFileSync} from 'node:fs'
import {unpackGhost} from '../src/ghost.js'
const campus=process.argv.includes('--campus')
const out=campus?'.tools/art22/film/':'.tools/local21/preview/'
mkdirSync(out,{recursive:true})
const runs={}
for(const file of readdirSync('本地试玩/示范航迹').filter(n=>n.endsWith('.nf70'))){
 const r=unpackGhost(readFileSync('本地试玩/示范航迹/'+file,'utf8'))
 runs[r.course]=r
}
process.env.NF_PROFILE='localFilmNF'
const {page,ctx}=await launch({width:1600,height:900},{offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(25000)
try{
 await page.goto(pathToFileURL(resolve('game/NightFlight70.html')).href+'#qa')
 await page.waitForFunction(()=>window.nf?.world.cine.frames>5)
 await page.evaluate(()=>localStorage.clear());await page.reload()
 await page.waitForFunction(()=>window.nf?.world.cine.frames>5)
 await page.keyboard.press('k')
 await page.waitForFunction(()=>nf.sound.ctx?.state==='running')
 await page.keyboard.press('Escape')
 const output=page.waitForEvent('download',{timeout:137000})
 const data=await page.evaluate(async({runs,campus})=>{
   const g=nf,canvas=document.createElement('canvas'),W=1600,H=900
   canvas.width=W;canvas.height=H
   const c=canvas.getContext('2d',{alpha:false})
   const raw=document.getElementById('view')
   const sound=g.sound,audio=sound.ctx,bus=audio.createGain(),dest=audio.createMediaStreamDestination()
   g.settings.track='classic';g.settings.music=83;g.settings.quality='high';g.settings.motion=false
   g.settings.fov=70;g.settings.third=false;g.apply(false)
   const report=[],gold='#ffdb22',white='#ffffff',ice='#b9ebff'
   // The campus cut is exactly one challenge long. The two continuous
   // passes use centre-return stick commands and the normal physics tick.
   const seq=campus?[
     [3.5,'xipu',5,'知行路'],
     [17.5,'xipu',5,'六食堂'],
     [5.25,'xipu',0,'犀浦南门'],
     [5.25,'xipu',3,'犀湖与图书馆'],
     [10.5,'emei',5,'月亮门'],
     [5.25,'emei','fpv','试验隧道',28.61],
     [5.25,'east',1,'校园之心'],
     [5.25,'east','chase','云端连廊',11.63],
     [3.5,'tangshan',0,'唐院铁门'],
     [3.5,'tangshan',1,'东西讲堂'],
     [5.25,'tangshan',4,'唐院号']
   ]:[
     [3.5,null,null,''],
     [7,'xipu',0,'犀浦南门'],
     [5.25,'xipu',3,'犀湖与图书馆'],
     [3.5,'emei',0,'东门牌坊'],
     [7,'emei','fpv','穿过试验隧道',28.61],
     [5.25,'east',1,'校园之心'],
     [5.25,'east','chase','云端连廊',11.63],
     [3.5,'tangshan',0,'唐院铁门'],
     [3.5,'tangshan',1,'东西讲堂'],
     [5.25,'tangshan',4,'旧时汽笛']
   ]
   const shot=i=>campus?[0,10,1,2,11,4,5,6,7,8,9][i]:i
   const total=seq.reduce((n,s)=>n+s[0],0)
   const sectors={xipu:['01','犀浦校区','#ffca68'],emei:['02','峨眉校区','#8df3d2'],east:['03','东部（国际）校区','#8adaff'],tangshan:['04','唐山铁道学院','#ffbb87']}
   const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),ease=n=>clamp(n)**2*(3-2*clamp(n))
   const profile=(t,from,to,fade=.5)=>ease((t-from)/fade)*ease((to-t)/fade)
   const text=(value,x,y,sz=18,paint=white,align='left',skew=false,weight=700)=>{
     c.save()
     c.translate(x,y);if(skew)c.transform(1,0,-.15,1,0,0)
     c.font=weight+' '+sz+'px "Avenir Next", "PingFang SC", Arial, sans-serif'
     c.textAlign=align;c.fillStyle=paint;c.shadowColor='#01071898';c.shadowBlur=7
     c.fillText(value,0,0);c.restore()
   }
   const rect=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
   const circle=(x,y,r,fill,line)=>{
     c.beginPath();c.arc(x,y,r,0,Math.PI*2)
     c.fillStyle=fill;c.fill()
     if(line){c.lineWidth=1.65;c.strokeStyle=line;c.stroke()}
   }
   const stick=(x,y,a,b,label)=>{
     circle(x,y,45,'#06101a87','#d2e5f49d')
     rect(x-34,y-1,68,2,'#c9eafd48');rect(x-1,y-34,2,68,'#c9eafd48')
     circle(x+a*32,y-b*32,10,Math.hypot(a,b)>.05?gold:white)
     text(label,x,y+73,17,ice,'center',false,650)
   }
   const shade=c.createLinearGradient(0,0,0,H)
   for(const [u,v] of [[0,'#020717bf'],[.22,'#05162c00'],[.65,'#04132200'],[1,'#030817ea']])shade.addColorStop(u,v)
   const titleFade=c.createLinearGradient(0,0,W,0)
   titleFade.addColorStop(0,'#020a1ee8');titleFade.addColorStop(.61,'#020a1e00')
   const pilot={side:0,lift:0,turn:0,forward:0,boost:false}
   let idx=-1,origin=0,base=0,t=0,scene,frames=0,ended=false,prev=-100
   const original=g.draw.bind(g)
   const act=s=>{
     scene=s
     const [,id,point,title,offset]=s
     Object.assign(pilot,{side:0,lift:0,turn:0,forward:0})
     if(id){
       const r=runs[id]
       g.start('free',{course:id,weather:campus&&idx===0?'rain':r.weather,stable:true,acro:false,timelapse:false})
       const f=g.flight
       if(typeof point==='string'){
         g.studio.watch(r,'guest',true)
         g.replay.camera=point;g.studio.seek(offset)
       }else{
         const [name,at,toward]=f.course.scenes[point]
         f.station=point===4
         f.relocate({at,yaw:Math.atan2(at[0]-toward[0],at[2]-toward[2]),gimbal:Math.atan2(toward[1]-at[1],Math.hypot(at[0]-toward[0],at[2]-toward[2]))})
         if(shot(idx)===3)f.gimbal=.008
         if(campus&&idx===0){
           f.relocate({at:[193,5.5,-78],yaw:Math.atan2(16,-34),gimbal:.089})
         }
       }
     }
     report.push({idx,title,frames:0,start:Math.round(performance.now()-base)/1000,speed:0,crashes:0})
   }
   g.controls.sample=()=>{
     if(ended||!base)return pilot
     const now=(performance.now()-base)/1000
     if(idx<0||now-origin>=scene[0]){
       if(idx>=0)origin+=scene[0]
       if(idx+1<seq.length)act(seq[++idx])
       else{ended=true;return pilot}
     }
     t=now-origin
     const f=g.flight,p=pilot,k=shot(idx)
     if(campus&&idx===0){
       p.forward=-.14*profile(t,-1,3.9,.7)
       p.side=.087*profile(t,-.8,3.75,.51)
       p.turn=-.027
     }
     if(k===10){
       p.forward=f.p.z<79.68?.435*ease((t-.09)/.59):0
       f.gimbal=.055-.141*ease((t-1)/2.9)+.172*ease((t-7.74)/2.72)-.103*ease((t-12.4)/2.1)
     }
     if(k===11){
       p.forward=f.p.z> -438?.49*ease(t/.37):0
       f.gimbal=-.043+.105*ease((t-2.16)/3.1)+.067*ease((t-7.5)/1.45)
     }
     if(k===1){
       p.forward=.98*profile(t,.14,3.04,.27)
       p.side=.53*profile(t,4.48,6.33,.32)
       p.turn=-.096*profile(t,4.56,6.42,.35)
       p.lift=.48*profile(t,4.48,6.13,.4)
     }
     if(k===2){
       p.side=.51*profile(t,-.35,5.2,.68)
       p.turn=-.058*profile(t,-.3,5.2,.7)
       p.lift=.64*profile(t,-.35,4.4,.6)
       f.gimbal=-.013-.148*ease(t/4.4)
     }
     if(k===3||k===7)p.forward=.93*profile(t,-.38,3.98,.46)
     if(k===5){
       p.forward=.45*profile(t,-.5,5.35,.58)
       p.lift=.66*profile(t,-.42,4.56,.56)
       f.gimbal=-.23-1.04*ease(t/5.02)
     }
     if(k===8){
       p.side=.31*profile(t,-.38,3.78)
       p.turn=-.087*profile(t,.05,3.52)
       p.lift=.25
     }
     if(k===9){
       const speed=.41*profile(t,-.5,5.5,.49)
       p.forward=-Math.cos(f.yaw)*speed
       p.side=-Math.sin(f.yaw)*speed
       p.turn=-.069*profile(t,-.35,5.2,.55)
       p.lift=.063
     }
     return p
   }
   g.draw=dt=>{
     original(dt)
     const stamp=performance.now()
     if(!base||ended||idx<0||stamp-prev<23)return
     prev=stamp
     c.drawImage(raw,0,0,W,H)
     const [len,id,point,title]=scene,k=shot(idx)
     const live=typeof point==='number',entry=report[idx],f=live?g.flight:g.world.movie
     entry.frames++;frames++
     if(campus){
       entry.crashes=Math.max(entry.crashes,g.flight.crashes)
       if(live){entry.end=g.flight.p.toArray();entry.resets=g.flight.resets}
     }
     if(idx===0){
       rect(0,0,W,H,titleFade)
       c.save()
       c.globalAlpha=ease(t/.74)
       const L=98-26*ease(t/.94)
       rect(L,263,47,5,gold)
       text(campus?'交大航线    /    从六食堂起飞':'西南交通大学    /    四地飞行',L,318,23,ice)
       text('夜航',L-10,461,130,white,'left',true,900)
       text('70',L+269,463,158,gold,'left',true,950)
       text('N I G H T   F L I G H T      /      7 0',L+5,516,23)
       text(campus?'四地飞行     ·     70 秒实机取景':'本地试玩版     ·     游戏实录',L+4,602,23,white,'left',false,550)
       c.restore()
     }else{
       const m=sectors[id],tint=m[2],spd=Math.round(f.speed*3.6)
       entry.speed=Math.max(entry.speed,spd);entry.crashes=Math.max(entry.crashes,g.flight.crashes)
       rect(0,0,W,H,shade)
       rect(58,52,5,49,tint)
       text('夜航',81,87,35,white,'left',true,900);text('70',158,87,45,gold,'left',true,900)
       text('交 大 航 线     /     '+m[0],229,85,19,white)
       text(live?'美国手    /    机内视角':point==='chase'?'竞速回放    /    追尾视角':'竞速回放    /    机内视角',W-60,84,21,ice,'right')
       text(m[1],59,720,24,tint,'left',false,650)
       const chapter=k===10?(f.p.z<5?'六食堂':'八教连廊'):k===11?(f.p.z> -347?'月亮门':f.p.z> -399?'林间索桥':'听风阁'):title
       text(chapter,55,785,52,white,'left',false,850)
       const suffix=k===10?(f.p.z< -45?'从知行路起飞，右杆向前':f.p.z<3?'穿过一楼大厅，保持高度':f.p.z<60?'出后门，对准八号教学楼':'飞出连廊，松杆悬停'):
         k===11?(f.p.z> -349?'保持起飞高度，穿入圆门':f.p.z> -399?'沿索桥飞过山谷':'峨眉山麓    /    想象航线'):
         k===1?(t<.26?'松杆悬停':t<3?'右杆前推，保持高度':t<4.43?(g.flight.holding?'悬停':'松杆，自动刹停'):'横移、上升，同时转动机头'):
         k===2?'沿着湖岸横移，向下调节云台':k===3?'晨雾中的东门':k===4?'压低高度，穿过连续光环':
         k===5?'向上拉升，云台转向脚下':k===6?'跟随示范航迹穿过连廊':
         k===7?'唐院旧影    /    艺术重构':k===8?'掠过红砖讲堂与银杏树':t<3?'与蒸汽列车同行':'音乐    /    锦江余像'
       text(suffix,59,831,23,white,'left',false,540)
       text(String(spd).padStart(3,'0'),W-125,776,57,white,'right',true,900)
       text('km/h',W-60,775,21,ice,'right')
       text((live?'高度   '+f.altitude.toFixed(1)+' m':'积分   '+String(f.score).padStart(6,'0')),W-60,825,23,tint,'right')
       if(k===1||k===2||k===5||k===10||k===11){
         stick(W/2-73,759,pilot.turn,pilot.lift,'升降 · 转向')
         stick(W/2+73,759,pilot.side,pilot.forward,'前后 · 横移')
       }
       rect(0,H-5,W,5,'#121b2a');rect(0,H-5,W*(origin+t)/total,5,tint)
     }
     const fade=idx===0?.45:.14,tail=idx===seq.length-1?.68:.16
     const alpha=1-ease(Math.min(t/fade,(len-t)/tail))
     if(alpha>0){c.save();c.globalAlpha=alpha;rect(0,0,W,H,'#040810');c.restore()}
   }
   const stream=canvas.captureStream(30)
   sound.output.connect(bus);bus.connect(dest)
   for(const t of dest.stream.getAudioTracks())stream.addTrack(t)
   const type=['video/mp4;codecs=avc1.4D4028,mp4a.40.2','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
   if(!type)throw Error('MP4 unavailable')
   const recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:9600000,audioBitsPerSecond:160000})
   const parts=[]
   const saved=new Promise((ok,no)=>{
     recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
     recorder.onstop=ok;recorder.onerror=no
   })
   bus.gain.value=0
   const at=audio.currentTime
   bus.gain.setValueAtTime(0,at).linearRampToValueAtTime(1,at+.56).setValueAtTime(1,at+total-1.3).linearRampToValueAtTime(0,at+total-.07)
   recorder.start(1000);base=performance.now()
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
   while(!ended&&performance.now()-base<(total+2)*1000)await wait(30)
   recorder.stop();await saved
   for(const track of stream.getTracks())track.stop()
   sound.output.disconnect(bus);bus.disconnect()
   const blob=new Blob(parts,{type:'video/mp4'})
   const a=document.createElement('a')
   a.download='local-flight.mp4';a.href=URL.createObjectURL(blob);a.click()
   return {total,report,frames,ended,type,bytes:blob.size}
 },{runs,campus})
 const file=out+'local-flight.mp4'
 await (await output).saveAs(file)
 assert.ok(data.ended&&statSync(file).size>5000000)
 console.log(JSON.stringify(data))
 assert.ok(data.report.every(s=>s.frames>=65&&s.crashes===0))
 if(campus){
   assert.equal(data.total,70)
   assert.ok(data.report[1].end[2]>80&&data.report[1].end[2]<94)
   assert.ok(data.report[4].end[2]<-438)
   assert.ok(data.report.every(shot=>!shot.resets))
 }
 assert.deepEqual(errors,[])
 writeFileSync(out+'take.json',JSON.stringify(data,null,2))
}finally{await ctx.close()}
