import {World} from './world.js'
import {Flight,STEP} from './flight.js'
import {Sound} from './audio.js'
import {UI,$} from './ui.js'
import {Controls,defaults} from './inputs.js'
const prefs={skin:'classic',weather:'clear',acro:false,quality:'auto',master:70,music:56,mute:false,sensitivity:1,stats:false,assist:true,motion:true,ghost:true,third:false,fov:75}
const read=k=>{try{return JSON.parse(localStorage.getItem('nf70.'+k))}catch{return null}}
const save=(k,v)=>{try{localStorage.setItem('nf70.'+k,JSON.stringify(v));return true}catch{return false}}
const seconds=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')
class Game{
 constructor(){
   this.sound=new Sound()
   this.settings={...prefs,...read('prefs')};this.keys={...defaults,...read('keys')}
   this.record=read('record');this.mode='menu'
   this.third=this.settings.third;this.photo={angle:0,polar:1.16,distance:3.1,fov:55,exposure:1}
   this.world=new World($('view'));this.flight=new Flight(this.world.grid)
   this.ui=new UI(this);this.controls=new Controls(this)
   this.apply(false);this.last=0;this.fps=0;this.samples=[];this.acc=0;this.prevTime=0;this.tickCount=0
   this.ui.screen('menu')
   addEventListener('resize',()=>this.world.cine.resize())
   $('view').addEventListener('webglcontextlost',e=>{e.preventDefault();this.pause();this.ui.toast('图形设备连接中断，请重新打开游戏')})
   this.render=now=>{this.loop(now);requestAnimationFrame(this.render)}
   requestAnimationFrame(this.render)
 }
 apply(persist=true){
  const s=this.settings,c=this.world.cine
  this.sound.setVolume(s.mute?0:s.master/100,s.music/100)
  if(c.grade!==s.quality){c.grade=s.quality;c.scale=1;c.resize();this.prevTime=performance.now()}
  c.setWeather(s.weather);this.flight.assist=s.assist
  this.world.ship.equip(s.skin)
  s.skin=this.world.ship.skin.id
  const saved=!persist||save('prefs',s)
  if(persist)save('keys',this.keys)
  this.ui.sync()
  return saved
 }
 set(mode){
   this.mode=mode;this.ui.screen(mode)
   if(mode!=='play')this.controls.reset()
 }
 start(kind){
   $('toast').textContent=''
   $('hud').classList.remove('clean');this.kind=kind;this.acc=0;this.count=3;this.tickCount=0;this.trainedBoost=false
   const f=this.flight=new Flight(this.world.grid,(k,d,pan)=>{
     this.sound.event(k,pan);this.ui.notice(k,d)
     if(k==='crash'||k==='gate'||k==='perfect'||k==='secret')this.world.fx.burst(f.p,k)
   })
   f.tutorial=kind==='training';f.free=kind==='free';f.acro=this.settings.acro&&!f.tutorial
   f.weather=this.settings.weather;f.assist=this.settings.assist||f.tutorial
   this.third=this.settings.third;this.world.after=0
   $('notice').textContent='';$('count').textContent='';this.ui.hud()
   if(f.tutorial||f.free){this.set('play');this.sound.event('go')}
   else{this.set('count');this.sound.event('tick');this.ui.countdown(3)}
 }
 pause(){
   if(this.mode!=='count'&&this.mode!=='play')return
   $('hud').classList.remove('clean');this.resumeMode=this.mode;this.set('pause');this.ui.pause()
 }
 resume(){
   this.set(this.resumeMode||'play')
   if(this.mode==='count')this.ui.countdown(Math.ceil(this.count))
 }
 back(){
   if(this.mode==='hangar'){this.ui.hangar.leave(false);return}
   if(this.ui.binding){this.ui.rebind('Escape');return}
   if(this.ui.dialog==='settings'&&this.mode==='pause'){this.ui.pause();return}
   if(this.mode==='photo'){this.action('exitphoto');return}
   if(this.mode==='pause')this.resume()
   else if(this.mode==='menu')this.ui.close()
   else if(this.mode==='result'||this.mode==='training')this.action('menu')
   else if(this.mode==='replay')this.action('skip')
   else this.pause()
 }
 action(id){
   const s=this.settings,f=this.flight,ui=this.ui
   if(id.startsWith('weather-')){s.weather=id.slice(8);this.apply();ui.close();return}
   switch(id){
    case 'race':case 'training':case 'free':this.start(id);break
    case 'hangar':ui.hangar.open();break
    case 'fx':ui.hangar.fx(!ui.hangar.boost);break
    case 'equip':ui.hangar.leave(true);break
    case 'mute':s.mute=!s.mute;this.apply();break
    case 'back':this.back();break
    case 'settings':ui.settings();break
    case 'defaults':this.keys={...defaults};ui.binding=null;this.apply();ui.settings('keys');break
    case 'record':ui.records();break
    case 'control':case 'weather':ui.picker(id);break
    case 'acro':case 'arcade':s.acro=id==='acro';this.apply();ui.close();break
    case 'full':
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch(()=>ui.toast('当前浏览器不支持全屏'))
      break
    case 'pause':this.pause();break
    case 'resume':this.resume();break
    case 'restart':this.start(this.kind);break
    case 'respawn':if(this.mode==='play')f.respawn();break
    case 'hud':if(this.mode==='play')$('hud').classList.toggle('clean');break
    case 'view':this.third=!this.third;break
    case 'roll':if(this.mode==='play'){if(f.acro)ui.toast('专业模式请使用横滚杆');else if(f.energy<12)ui.toast('能量不足，翻滚需要 12%');else f.rollTrick(f.rate.y>0?-1:1)}break
    case 'menu':
      this.flight=new Flight(this.world.grid);this.apply(false);this.set('menu');break
    case 'photo':
      if(this.mode!=='pause'&&this.mode!=='play')return
      this.photoFrom=this.mode;this.photo.angle=f.yaw+2.52;this.photo.polar=1.25;this.photo.distance=3.1
      this.set('photo');break
    case 'exitphoto':this.set(this.photoFrom);if(this.mode==='pause')ui.pause();break
    case 'snap':
      this.draw(0)
      $('view').toBlob(blob=>{
        if(!blob){ui.toast('照片生成失败');return}
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='夜航70-'+Date.now()+'.png'
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);ui.toast('已生成无界面照片')
      },'image/png')
      break
    case 'skip':this.endReplay();break
    case 'replay':this.watch(this.summary,false);break
    case 'bestReplay':this.watch(this.record,true);break
    case 'ghostRace':
      s.weather=this.record.weather;s.acro=this.record.acro;s.ghost=true;this.apply();this.start('race');break
   }
 }
 finish(){
   const f=this.flight
   f.time=70
   const {score,passed,precise,secrets,stunts,crashes,maxCombo,trail,marks,weather,acro}=f
   this.summary={skin:this.settings.skin,score,passed,precise,secrets,stunts,crashes,maxCombo,trail,marks,weather,acro,date:new Date().toLocaleDateString('zh-CN')}
   this.newBest=!this.record||score>this.record.score
   if(this.newBest){
     this.record=this.summary
     if(!save('record',this.record))this.ui.toast('本地存储不可用，纪录仅保留至本次关闭')
     this.ui.sync()
   }
   this.sound.event('finish')
   if(f.passed||f.stunts||f.score)this.watch(this.summary,false)
   else this.endReplay()
 }
 watch(rec,best){
   if(best){
     const f=this.flight=new Flight(this.world.grid)
     Object.assign(f,{trail:rec.trail,weather:rec.weather,acro:rec.acro})
     this.world.ship.equip(rec.skin)
     this.world.cine.setWeather(f.weather)
   }
   // Locate the 5 second window with the greatest total award.
   let peak=0,amount=-1
   for(const [t] of rec.marks){
     const points=rec.marks.reduce((sum,m)=>sum+(m[0]>=t-3&&m[0]<=t+2?m[1]:0),0)
     if(points>amount){peak=t;amount=points}
   }
   const from=Math.min(64,Math.max(0,peak-3.4))
   this.replay={from,t:from,to:from+6,best,marks:rec.marks.filter(m=>m[0]>=from)}
   this.set('replay')
 }
 endReplay(){
   if(this.mode==='replay'&&this.replay.best){this.action('menu');this.ui.records();return}
   this.set('result');this.ui.records(true)
 }
 draw(dt){
   const s=this.settings,weather=['menu','hangar'].includes(this.mode)?s.weather:this.flight.weather
   this.world.frame(dt,this.flight,{mode:this.mode,hangar:this.ui.hangar,weather,photo:this.photo,third:this.third,replay:this.replay,ghost:s.ghost,record:this.record,fov:s.fov,motion:s.motion})
 }
 loop(now){
   const raw=this.last?(now-this.last)/1000:0
   this.last=now
   const dt=Math.max(0,Math.min(raw,.16)),input=this.controls.sample()
   const f=this.flight
   if(this.mode==='count'){
     const old=Math.ceil(this.count)
     this.count-=dt
     if(this.count<=0){
       this.set('play');this.ui.countdown('GO');this.sound.event('go')
     }else if(old>Math.ceil(this.count)){this.ui.countdown(Math.ceil(this.count));this.sound.event('tick')}
   }else if(this.mode==='play'){
     this.acc+=dt
     while(this.acc>=STEP){
       f.step(STEP,input);this.acc-=STEP;this.tickCount++
       if(!f.free&&!f.tutorial&&this.tickCount>=8400){this.finish();break}
     }
     if(f.tutorial){
       if(f.passed>=3&&f.boost)this.trainedBoost=true
       if(f.passed>=3&&this.trainedBoost&&f.stunts){
         this.set('training')
         this.ui.modal('training','飞行教学完成','FLIGHT SCHOOL','<p>你已完成穿环、超频和翻滚。贴近水面或楼宇可持续得分，最后十秒全场积分翻倍。若偏离赛道，按复位键返回上一光环。</p><div class="btns"><button data-action="race" class="cta">开始竞速</button><button data-action="menu" class="secondary">返回主菜单</button></div>')
       }
     }
   }else if(this.mode==='replay'){
     const clip=this.replay
     clip.t=Math.min(clip.to,clip.t+dt*.85)
     while(clip.marks.length&&clip.marks[0][0]<clip.t){
       const mark=clip.marks.shift()
       this.sound.event(mark[2])
       if(['perfect','secret','gate'].includes(mark[2]))this.world.fx.burst(this.world.ship.root.position,mark[2])
     }
     $('playbackScore').textContent=String(this.world.movie.score||0).padStart(6,'0')
     $('clip').textContent=seconds(clip.t)+' / 01:10'
     $('progress').value=(clip.t-clip.from)/(clip.to-clip.from)
     if(clip.t>=clip.to)this.endReplay()
   }
   const play=this.mode==='play'
   const ratio=this.lastDraw?now-this.lastDraw:Infinity
   if((!['result','pause','training'].includes(this.mode)&&!['menu','hangar'].includes(this.mode))||ratio>=(['menu','hangar'].includes(this.mode)?14:60)){
     this.draw(dt+(this.unsent||0));this.lastDraw=now;this.unsent=0
   }else this.unsent=(this.unsent||0)+dt
   if(play||this.mode==='count')this.ui.hud()
   const audio=this.mode==='replay'?this.world.movie:this.mode==='hangar'?{throttle:this.ui.hangar.boost?1:.085,boost:this.ui.hangar.boost,speed:0,combo:0}:f
   this.sound.update(dt,{throttle:audio.throttle,boost:audio.boost,speed:audio.speed,combo:audio.combo,left:f.free||f.tutorial?Infinity:70-(this.mode==='replay'?this.replay.t:f.time),mode:this.mode,weather:['menu','hangar'].includes(this.mode)?this.settings.weather:f.weather,pan:Math.sin(-f.roll)})
   this.samples.push(raw*1000)
   if(this.samples.length>=55){
     const ms=this.samples.reduce((s,x)=>s+x,0)/this.samples.length
     this.fps=Math.round(1000/ms)
     const c=this.world.cine
     if(play&&c.grade==='auto'&&now-this.prevTime>2700&&f.time>2){
       const next=Math.min(1,Math.max(.66,c.scale+(ms>20?-.11:ms<16.95?.05:0)))
       if(Math.abs(c.scale-next)>.03){c.scale=next;c.resize();this.prevTime=now}
     }
     this.samples.length=0
   }
   $('perf').textContent=this.settings.stats?this.fps+' FPS  ·  '+$('view').width+' × '+$('view').height:''
 }
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 try{
   const g=new Game()
   if(location.hash==='#qa')window.nf=g
 }catch(e){
   console.error(e)
   $('boot').querySelector('small').textContent='未能初始化场景。请使用支持 WebGL 2 的浏览器并开启硬件加速。'
 }
}))
