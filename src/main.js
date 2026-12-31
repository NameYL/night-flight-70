import {Atlas} from './atlas.js'
import {LinkRace} from './link.js'
import {gears,gearFor} from './mode2.js'
import {Versus} from './versus.js'
import {releaseGraphics} from './context.js'
import {School} from './school.js'
import {ClipRoom} from './clipRoom.js'
import {Transfer} from './archive.js'
import {excursion} from './skyRide.js'
import {Cup} from './cup.js'
import {Workshop} from './workshop.js'
import {parseRouteLink} from './blueprint.js'
import {startClock} from './atmosphere.js'
import {enableOffline} from './launchpad.js'
import {streamFor,streams} from './streams.js'
import {Rivals,tutor,byPilot} from './rivals.js'
import {World} from './world.js'
import {Flight,STEP} from './flight.js'
import {Sound,tracks} from './audio.js'
import {UI,$} from './ui.js'
import {Controls,defaults,mergeKeys} from './inputs.js'
import {Desk} from './desk.js'
import {Studio,photoDefaults,download} from './studio.js'
import {Logbook,save,read,report,dailyFlight,names,places,viewpoint} from './pilots.js'
import {courseById,courses} from './courses.js'
import {skins,skinById} from './skins.js'
import {unpackGhost,challengeFrom,ghostLimit,packGhost,challengeLink} from './ghost.js'
import {cupPoster,makePoster} from './poster.js'

const prefs={skin:'classic',stream:'stock',course:'classic',weather:'clear',acro:false,stable:true,gear:'normal',quality:'auto',
  leftHand:false,acroRate:100,acroAngle:10,master:70,music:56,track:'auto',mute:false,sensitivity:1,expo:0,deadzone:.14,haptics:true,
  stats:false,assist:true,motion:true,opponent:'personal',ghost:true,third:false,fov:75,radar:true,routeLine:true,
  timelapse:false,gentle:matchMedia('(prefers-reduced-motion: reduce)').matches,autoClip:true,fpsTarget:'60'}
const menuViews=['menu','hangar','ceremony'],desks=['courses','travel']
const flashKeys=['gate','perfect','secret','crash']
const practiceSpeeds=[1,.65,.35]
function initPrefs(){
 const saved=read('prefs')
 const s={...prefs,...saved}
 for(const k of Object.keys(prefs)){
   if(typeof s[k]!==typeof prefs[k])s[k]=prefs[k]
 }
 for(const [k,min,max] of [['acroRate',35,160],['acroAngle',0,50],['fov',60,100],['master',0,100],['music',0,100],['expo',0,.8],['deadzone',0,.35],['sensitivity',.4,2.4]]){
   if(!Number.isFinite(s[k])||s[k]<min||s[k]>max)s[k]=prefs[k]
 }
 s.gear=gearFor(s.gear).id
 // The first local launch adopts the new scheme, preserving the pilot's
 // old Acro gains, bindings, flight history and subsequent mode selections.
 if(saved?.stable===undefined)s.acro=false
 if(s.acro)s.stable=false
 if(!['60','120'].includes(s.fpsTarget))s.fpsTarget='60'
 if(!byPilot(s.opponent))s.opponent='personal'
 if(!Object.hasOwn(names,s.weather))s.weather='clear'
 if(!['auto','high','low'].includes(s.quality))s.quality='auto'
 if(!Object.hasOwn(tracks,s.track))s.track='auto'
 s.course=courses.find(c=>c.id===s.course)?.id||'classic'
 return s
}

class Game{
 constructor(){
   this.sound=new Sound()
   this.settings=initPrefs();this.keys=mergeKeys(read('keys'))
   this.log=new Logbook();this.settings.stream=streamFor(this.settings.stream,this.log.book).id;this.mode='menu';this.kind='race'
   const model=skinById(this.settings.skin)
   if(model.group===4&&!this.log.book.medals[courses[model.index-16].id])this.settings.skin='classic'
   this.third=this.settings.third;this.photo=photoDefaults()
   this.world=new World($('view'));this.flight=new Flight(this.world.grid,undefined,this.course.id)
   this.rivals=new Rivals(this.world.grid)
   this.duo=new Versus(this);this.school=new School(this);this.transfer=new Transfer(this);this.workshop=new Workshop(this);this.cup=new Cup(this)
   this.atlas=new Atlas(this);this.studio=new Studio(this);this.desk=new Desk(this)
   this.ui=new UI(this);this.controls=new Controls(this);this.clipRoom=new ClipRoom(this)
   this.apply(false);this.last=0;this.fps=0;this.samples=[];this.acc=0;this.prevTime=0;this.tickCount=0
   this.ui.screen('menu');this.link=new LinkRace(this)
   addEventListener('resize',()=>{if(!this.clipRoom.session)this.world.cine.resize()})
   $('view').addEventListener('webglcontextlost',e=>{
     e.preventDefault();this.gpuLost=true;this.pause()
     this.controls.reset()
     releaseGraphics(this.world)
     $('reconnecting').hidden=false
   })
   $('view').addEventListener('webglcontextrestored',()=>{
     this.world.cine.resize();this.last=0;this.samples.length=0;this.lastDraw=0
     this.gpuLost=false;$('reconnecting').hidden=true;this.ui.toast('画面已恢复')
   })
   $('ghostFile').onchange=e=>this.importGhost(e.target)
   const openLink=()=>{
     const hash=location.hash
     this.invitation=null
     if(hash.startsWith('#campus/')){this.atlas.preview(hash);return}
     if(!/^#(run|fly)\//.test(hash))return
     const route=parseRouteLink(hash),rival=challengeFrom(hash)
     if(!route&&!rival){this.ui.toast('邀请链接不完整，请重新复制');return}
     this.invitation={route,rival}
     if(!this.openInvitation())this.ui.toast('已收到邀请，回到主菜单后查看')
   }
   addEventListener('storage',e=>{
     if(e.key==='nf70.log'||e.key?.startsWith('nf70.record')){
       const id=e.key==='nf70.log'?null:e.key.split('.')[2]||'classic'
       if(!id||courses.some(c=>c.id===id))this.log.sync(id)
       if(this.mode==='menu')this.ui.sync()
     }
   })
   addEventListener('hashchange',openLink);openLink()
   this.render=now=>{this.loop(now);requestAnimationFrame(this.render)}
   requestAnimationFrame(this.render)
 }
 openInvitation(){
   const {route,rival}=this.invitation
   if(this.link?.active)return false
   if(this.mode!=='menu'&&!(route&&this.mode==='workshop'))return false
   if(this.ui.dialog&&!['invite','worklist'].includes(this.ui.dialog))return false
   this.invitation=null
   if(rival){this.guest=rival;this.ui.invite(rival)}
   else this.workshop.enter(route.plan,route.score)
   return true
 }
 get course(){return courseById(this.settings.course)}
 get record(){return this.log.records[this.course.id]}
 set record(rec){this.log.records[this.course.id]=rec}
 musicFor(id){return this.settings.track==='auto'?(courseById(id).music||id):this.settings.track}
 get inDesk(){return desks.includes(this.mode)}
 get weather(){return this.mode==='atlas'?this.atlas.weather:this.mode==='workshop'?this.workshop.plan.weather:this.inDesk?this.desk.weather:menuViews.includes(this.mode)?this.settings.weather:this.flight.weather}
 apply(persist=true){
  const s=this.settings,c=this.world.cine
  this.sound.setVolume(s.mute?0:s.master/100,s.music/100)
  this.sound.setTrack(this.musicFor(menuViews.includes(this.mode)?this.course.id:this.flight.course.id))
  if(c.grade!==s.quality){c.grade=s.quality;c.scale=1;c.resize();this.prevTime=performance.now()}
  c.setWeather(this.weather);this.flight.assist=s.assist||this.flight.tutorial
  this.flight.rateScale=s.acroRate*.01
  this.flight.camTilt=s.acroAngle;this.flight.gear=this.link?.playing?'normal':s.gear
  s.skin=skinById(s.skin).id
  this.world.ship.equip(this.flight.free&&this.params?.model||this.replay?.rec.skin||s.skin)
  document.body.classList.toggle('gentle',s.gentle)
  const saved=!persist||save('prefs',s)
  if(persist)save('keys',this.keys)
  this.ui.sync()
  return saved
 }
 set(mode){
   this.mode=mode;this.ui.screen(mode)
   if(mode!=='play')this.controls.reset()
 }
 start(kind,params={}){
   $('toast').textContent='';$('hud').classList.remove('clean')
   this.cruise=false;this.kind=kind;this.params=params;this.acc=0;this.count=3;this.tickCount=0;this.trainedBoost=false
   this.replay=null;this.pin=null;this.practiceSpeed=1
   this.daily=kind==='daily'?(params.daily||dailyFlight()):null
   this.challenge=kind==='duel'?params.guest:null
   const preset=this.challenge||this.daily||params
   const id=kind==='training'?'classic':this.daily?.course.id||preset.course||this.course.id
   const cpu=kind==='race'&&!params.personal&&this.settings.ghost&&byPilot(this.settings.opponent)
   const course=courseById(id)
   this.world.useMap(course)
   this.rival=kind==='link'?null:this.challenge?(this.challenge.trail?this.challenge:null):course.campus?(kind==='race'&&this.settings.ghost?this.atlas.best(course):null):kind==='cup'?this.cup.people[2]:kind==='custom'?this.workshop.runs.get(params.code)||null:cpu?this.rivals.run(courseById(id),params.weather||this.settings.weather,cpu.id):this.settings.ghost?this.log.records[id]:null
   this.demoInput=null
   const f=this.flight=new Flight(this.world.grid,(k,d,pan)=>{
     this.sound.event(k,pan);this.ui.notice(k,d)
     if(flashKeys.includes(k))this.world.fx.burst(f.p,k)
     if(k==='split')this.ui.split()
     this.controls.feedback?.(k)
   },id,params.route)
   f.tutorial=kind==='training';f.free=kind==='free';f.practice=kind==='practice'
   f.acro=!f.tutorial&&!this.daily&&(preset.acro??this.settings.acro)
   f.stable=!f.acro&&(f.tutorial?params.lesson!=='acro':preset.stable??this.settings.stable)
   f.gear=this.settings.gear
   f.weather=f.tutorial?'clear':preset.weather||this.settings.weather
   f.assist=this.settings.assist||f.tutorial
   f.rateScale=this.settings.acroRate*.01;f.camTilt=this.settings.acroAngle
   if(f.tutorial)this.school.setup(f,params.lesson)
   startClock(f,f.free&&(params.timelapse??this.settings.timelapse))
   this.third=params.showcase||this.settings.third;this.world.after=0;this.world.cameraMode=null
   this.world.fx.reset();this.world.cine.setWeather(f.weather)
   this.world.ship.equip(f.free&&params.model||this.settings.skin)
   this.sound.setTrack(this.musicFor(f.course.id))
   this.world.shadow.root.visible=false;this.world.ghostSample=null
   for(const key of ['notice','count','split','accuracy'])$(key).textContent=''
   if(f.practice){f.assisted=!!params.demo&&!f.acro;f.practiceAt(params.gate)}
   if(params.place)this.visit(params.place)
   if(params.spot&&f.free&&course.campus){
     const [name,at,target]=params.spot
     f.station=course.scenes[4]===params.spot
     f.relocate({at,yaw:Math.atan2(at[0]-target[0],at[2]-target[2]),
       gimbal:Math.atan2(target[1]-at[1],Math.hypot(at[0]-target[0],at[2]-target[2]))})
     this.ui.toast('起飞点　·　'+name)
   }
   this.ui.hud()
   if(f.unlimited){this.set('play');this.sound.event('go')}
   else{this.set('count');this.sound.event('tick');this.ui.countdown(3)}
 }
 visit(place){
   this.pin=place=viewpoint(place,innerWidth<innerHeight)
   const f=this.flight
   if(!f.free)return
   this.params={...this.params,place,acro:f.acro,stable:f.stable,weather:f.weather}
   f.metroOffset=place.id==='metro'||place.id==='station'?-f.time:0;f.railSeconds=0;f.railZone=false
   f.kiteOffset=place.id==='kites'?-f.time:0;f.kiteSeconds=0;f.kiteZone=false
   f.relocate(place);this.world.after=0;this.world.cameraMode=null
   this.world.cine.setWeather(f.weather);this.world.fx.reset()
   this.sound.setTrack(this.musicFor(f.course.id))
   this.ui.toast('飞往「'+place.name+'」')
 }
 discover(){
   const f=this.flight,b=this.log.book
   for(const place of places){
     const [x,y,z]=this.pin?.id===place.id?this.pin.point:place.point
     if((x-f.p.x)**2+(y-f.p.y)**2+(z-f.p.z)**2>(place.id==='station'?25:169))continue
     if(this.pin?.id===place.id)this.pin=null
     if(b.stamps.includes(place.id))continue
     const change=this.log.stamp(place.id)
     if(!change)continue
     this.sound.event('discover');this.controls.feedback?.('discover')
     this.ui.toast('印章　'+place.name+'　'+b.stamps.length+' / '+places.length+(change.saved?'　+40 XP':'　仅本次有效'))
     this.ui.sync()
   }
 }
 pause(){
   if(this.mode!=='count'&&this.mode!=='play')return
   if(this.link.playing){this.link.pause();return}
   $('hud').classList.remove('clean')
   this.cruise=false;this.resumeMode=this.mode;this.set('pause');if(this.duo.active)this.duo.pause();else this.ui.pause()
 }
 resume(){
   if(this.duo.active)this.duo.portSetup(true)
   this.set(this.resumeMode||'play')
   if(this.mode==='count')this.ui.countdown(Math.ceil(this.count))
 }
 back(){
   if(this.gpuLost)return
   if(this.clipRoom.active){this.clipRoom.cancel();return}
   const ui=this.ui
   if(this.mode==='atlas'){this.action('menu');return}
   if(ui.dialog==='net'||ui.dialog==='netHelp'){this.link.leave();return}
   if(ui.dialog==='radio'){this.controls.radio.action('close');return}
   if(ui.dialog==='manual'&&this.mode==='menu'){this.school.menu();return}
   if(ui.dialog==='replacePlan'){this.workshop.action('cancel');return}
   if(this.mode==='vsResult'){this.action('menu');return}
   if(this.mode==='ceremony'){this.cup.action('standings');return}
   if(this.mode==='workshop'){if(ui.dialog)ui.close();else this.workshop.exit();return}
   if(ui.dialog==='transfer'){this.transfer.pending=null;ui.career('transfer');return}
   if(ui.dialog==='confirmCup'){this.cup.menu();return}
   if(ui.dialog==='erasePlan'){this.workshop.list();return}
   if(ui.dialog==='routeShare'){ui.records(true);return}
   if(this.mode==='hangar'){if(ui.dialog)ui.close();else ui.hangar.leave(false);return}
   if(ui.binding){ui.rebind('Escape');return}
   if(this.inDesk){
     if(ui.dialog){ui.close();return}
     if(this.desk.inspect)this.desk.action('inspect')
     else this.desk.exit()
     return
   }
   if(this.mode==='photo'){this.action('exitphoto');return}
   if(this.mode==='replay'){this.action('skip');return}
   if(ui.dialog==='share'||ui.dialog==='poster'){ui.records(this.mode==='result');return}
   if(this.mode==='pause'){
     if(ui.dialog!=='pause')ui.pause()
     else this.resume()
   }else if(this.mode==='menu')ui.close()
   else if(this.mode==='result'&&this.kind==='cup')this.cup.action('table')
   else if(this.mode==='result'&&this.kind==='custom')this.workshop.restore()
   else if(this.mode==='result'||this.mode==='training')this.action('menu')
   else this.pause()
 }
 action(id){
   if(this.gpuLost)return
   if(id.startsWith('atlas-')){this.atlas.action(id.slice(6));return}
   if(id.startsWith('net-')){this.link.action(id.slice(4));return}
   if(this.link.playing&&['photo','restart','travel','demo','gear'].includes(id))return
   if(id.startsWith('movie-')){this.clipRoom.action(id.slice(6));return}
   if(this.clipRoom.active){
     if(id==='back'||id==='skip')this.clipRoom.cancel()
     return
   }
   const s=this.settings,f=this.flight,ui=this.ui
   if(id==='vs-resume'){this.resume();return}
   if(id.startsWith('vs-')){this.duo.action(id.slice(3));return}
   if(id.startsWith('radio-')){this.controls.radio.action(id.slice(6));return}
   if(id.startsWith('school-')){this.school.action(id.slice(7));return}
   if(id.startsWith('archive-')){this.transfer.action(id.slice(8));return}
   if(id.startsWith('cup-')){this.cup.action(id.slice(4));return}
   if(id.startsWith('make-')){this.workshop.action(id.slice(5));return}
   if(id.startsWith('stream-')){
      const item=streamFor(id.slice(7),this.log.book)
      ui.hangar.selectStream(item.id);ui.close();return
   }
   if(id.startsWith('pilot-')){
     s.opponent=id.slice(6)
     s.ghost=s.opponent!=='none'
     if(!s.ghost)s.opponent='personal'
     save('prefs',s);ui.close();this.desk.render();return
   }
   if(id.startsWith('desk-')){this.desk.action(id.slice(5));return}
   if(id.startsWith('weather-')){
     const w=id.slice(8)
     if(this.mode==='pause'&&f.free){
       if(w!=='cycle')f.weather=w
       this.params.weather=f.weather;this.params.timelapse=w==='cycle'
       f.trail.length=0;startClock(f,this.params.timelapse)
       this.world.cine.setWeather(f.weather);ui.pause()
     }
     else{s.weather=w;this.apply();ui.close()}
     return
   }
   if(id.startsWith('log-')){ui.career(id.slice(4));return}
   if(id.startsWith('stats-')){ui.records(this.mode==='result',id.slice(6));return}
   switch(id){
    case 'race':case 'free':this.start(id);break
    case 'training':this.school.menu();break
    case 'gimbal':
      if(this.mode==='play'&&f.stable&&!this.third){
        f.gimbal=Math.abs(f.gimbal)>.009?0:-Math.PI/2
        ui.toast(f.gimbal?'云台俯拍　·　再按一次回正':'云台已回正')
      }
      break
    case 'gear':
      if(this.mode==='play'&&f.stable&&!f.assisted){
        const index=gears.indexOf(gearFor(f.gear))
        s.gear=f.gear=gears[(index+1)%gears.length].id
        save('prefs',s)
        ui.toast(gearFor(f.gear).label+'档　·　'+gearFor(f.gear).speed+' m/s')
      }
      break
    case 'cruise':
      if(this.mode==='play'&&!f.acro&&!f.assisted){
        this.cruise=!this.cruise
        ui.toast(this.cruise?'定速开启　·　后拉或刹车退出':'已退出定速')
      }
      break
    case 'daily':ui.daily();break
    case 'league':this.cup.menu();break
    case 'cupPicture':
      cupPoster(this).then(image=>{
        if(!image||this.mode!=='ceremony')return
        download(image,'锦城杯-'+this.cup.entry.score+'.png')
        ui.toast('已生成赛季海报')
      }).catch(()=>ui.toast('无法保存图片，请稍后再试'))
      break
    case 'flyDaily':this.start('daily',{daily:dailyFlight()});break
    case 'duel':this.start('duel',{guest:this.guest});break
    case 'guestReplay':this.world.useMap(courseById(this.guest.course));this.studio.watch(this.guest,'guest',true);break
    case 'career':ui.career();break
    case 'courses':this.desk.open('courses');break
    case 'travel':
      if(this.mode==='play'&&!f.free)return
      if(f.free&&f.course.campus){this.atlas.open();return}
      if(this.mode==='play')this.pause()
      this.desk.open('travel');break
    case 'hangar':ui.hangar.open();break
    case 'streams':ui.streams();break
    case 'fx':ui.hangar.fx(!ui.hangar.boost);break
    case 'equip':ui.hangar.leave(true);break
    case 'mute':s.mute=!s.mute;this.apply();break
    case 'back':this.back();break
    case 'settings':ui.settings();break
    case 'defaults':this.keys={...defaults};ui.binding=null;this.apply();ui.settings('keys');break
    case 'record':ui.records();break
    case 'rivals':ui.rivals();break
    case 'demo':
      if(!f.practice||f.acro||this.mode!=='play')return
      if(f.assisted)this.takeOver()
      else this.start('practice',{gate:f.index,demo:true})
      break
    case 'control':case 'weather':ui.picker(id);break
    case 'stable':case 'acro':case 'arcade':s.acro=id==='acro';s.stable=id==='stable';this.apply();ui.close();break
    case 'full':
      if(!document.fullscreenElement&&!document.documentElement.requestFullscreen){ui.toast('当前浏览器不支持全屏');break}
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>ui.toast('当前浏览器不支持全屏'))
      break
    case 'pause':this.pause();break
    case 'resume':this.resume();break
    case 'restart':this.start(this.kind,this.kind==='daily'?{daily:dailyFlight()}:this.params);break
    case 'respawn':if(this.mode==='play'){this.cruise=false;f.respawn();this.world.cameraMode=null}break
    case 'hud':if(this.mode==='play')$('hud').classList.toggle('clean');break
    case 'radar':s.radar=!s.radar;this.apply();break
    case 'view':this.third=!this.third;this.world.cameraMode=null;break
    case 'flip':case 'roll':
      if(this.mode==='play'){
        if(f.assisted)this.takeOver()
        if(f.acro)ui.toast('专业模式请使用姿态杆完成特技')
        else if(f.energy<12)ui.toast('能量不足，特技需要 12%')
        else if(f.tutorial&&f.speed<12)ui.toast('先前进加速，超过 44 km/h 再试')
        else f.rollTrick(id==='roll'&&f.rate.y>0?-1:1,id)
      }
      break
    case 'rewind':
      if(this.mode==='play'&&f.practice&&f.rewind()){
        this.world.fx.reset();this.world.after=0;this.acc=0;this.world.cameraMode=null
        $('split').textContent='';$('notice').textContent='';ui.toast('已回溯　'+f.time.toFixed(1)+' 秒')
      }
      break
    case 'slower':
      if(f.practice)this.practiceSpeed=practiceSpeeds[(practiceSpeeds.indexOf(this.practiceSpeed)+1)%practiceSpeeds.length]
      break
    case 'menu':
      this.duo.stop();this.world.useMap(null)
      this.flight=new Flight(this.world.grid,undefined,this.course.id);this.world.fx.reset()
      this.replay=null;this.pin=null;this.daily=this.challenge=null;this.set('menu');this.apply(false);break
    case 'photo':case 'exitphoto':case 'snap':case 'film':case 'grid':case 'hideDrone':case 'resetLens':
      this.studio.photoAction(id);break
    case 'skip':case 'playPause':case 'speedReplay':case 'shot':case 'fullReplay':case 'seekBack':case 'seekNext':
      this.studio.replayAction(id);break
    case 'roamReplay':this.studio.roam();break
    case 'replay':this.studio.watch(this.summary,'result',true);break
    case 'bestReplay':this.studio.watch(this.record,'record',true);break
    case 'ghostRace':
      s.weather=this.record.weather;s.acro=!!this.record.acro;s.stable=!!this.record.stable;s.ghost=true;this.apply();this.start('race',{personal:true});break
    case 'share':ui.share();break
    case 'poster':this.poster();break
    case 'postDownload':download(this.cardImage,'夜航70-'+this.display.score+'.png');ui.toast('已生成飞行海报');break
    case 'copyLink':this.copyLink();break
    case 'importGhost':$('ghostFile').click();break
    case 'exportGhost':this.exportGhost(this.display);break
   }
 }
 exportGhost(rec){
   if(!rec?.trail?.length)return
   download(new Blob([packGhost(rec)],{type:'application/json'}),'NF70-'+rec.course+'-'+rec.score+'.nf70')
   this.ui.toast('已生成好友航迹 · 在飞行档案载入 .nf70')
 }
 get display(){return this.mode==='result'?this.summary:this.record}
 async importGhost(input){
   const origin=$('card').firstElementChild
   const file=input.files?.[0];input.value=''
   if(!file||this.mode!=='menu')return
   try{
      if(file.size>ghostLimit)throw Error()
      const ghost=unpackGhost(await file.text())
      if(this.mode!=='menu'||origin&&!origin.isConnected)return
      this.guest=ghost;this.ui.invite(ghost)
   }catch{this.ui.toast('无法载入，需选择有效的夜航 70 航迹文件')}
 }
 async copyLink(){
   const r=this.display,origin=$('card').firstElementChild
   if(!r||!challengeLink(r)||this.ui.dialog!=='share')return
   const current=()=>origin?.isConnected&&r===this.display&&this.ui.dialog==='share'
   const link='《夜航 70》'+courseById(r.course).name+' · '+names[r.weather]+'，我飞了 '+r.score+' 分。来挑战我的 70 秒！ '+challengeLink(r)
   try{await navigator.clipboard.writeText(link);if(current())this.ui.toast('已复制挑战链接')}
   catch{if(current())this.ui.share(link)}
 }
 async poster(){
   const r=this.display
   if(!r)return
   try{
     const blob=await makePoster(this,r)
     if(r!==this.display||this.ui.dialog!=='share')return
     this.cardImage=blob;this.ui.poster(blob)
   }catch(e){console.error(e);this.ui.toast('海报生成失败，请稍后再试')}
 }
 finish(){
   const f=this.flight
   f.time=70;this.summary=report(f,this.settings.skin)
   if(f.course.campus){this.summary.stream=this.settings.stream;this.atlas.finish(this.summary);return}
   if(this.kind!=='cup'&&this.rival?.rival&&this.summary.score>this.rival.score)this.summary.defeated=this.rival.rival.id
   this.summary.stream=this.settings.stream
   if(!f.course.custom)this.log.sync()
   const locked=streams.filter(r=>!r.test(this.log.book))
   const standing=this.kind==='cup'?this.cup.complete(this.summary,this.params.stage):null
   this.reward=f.course.custom?this.workshop.complete(this.summary,this.params.code):this.log.complete(this.summary,this.daily)
   if(standing){
     this.reward.cup=standing
     this.reward.xp+=standing.xp
     this.reward.saved=this.reward.saved&&standing.saved
   }
   this.reward.unlock=locked.filter(r=>r.test(this.log.book))
   if(!f.course.custom&&this.summary.medal&&!this.reward.prior?.medal)this.reward.trophy=skins[16+courses.indexOf(f.course)]
   this.newBest=this.reward.best
   if(!this.reward.saved)this.ui.toast('本地存储不可用，纪录仅保留至本次关闭')
   this.ui.sync();this.sound.event('finish')
   if(this.settings.autoClip&&(f.passed||f.stunts||f.score))this.studio.watch(this.summary)
   else this.studio.end()
 }
 draw(dt){
   if(this.duo.active){this.duo.draw(dt);return}
   const s=this.settings
   this.world.frame(dt,this.flight,{mode:this.mode,atlas:this.atlas,award:this.mode==='ceremony'?this.cup.entry.rank:0,hangar:this.ui.hangar,desk:this.mode==='workshop'?this.workshop:this.desk,course:this.course,
    routeLine:s.routeLine,stream:this.flight.free&&this.params?.stream||s.stream,gentle:s.gentle,weather:this.weather,photo:this.photo,replayPhoto:this.photoFrom==='replay',
    third:this.third,replay:this.replay,ghost:this.link.playing||s.ghost||!!this.challenge?.trail,record:this.rival,pack:this.kind==='cup'&&this.cup.people,fov:s.fov,motion:s.motion})
   if(this.mode==='replay')this.studio.paintScore()
 }
 takeOver(){
    this.flight.assisted=false
    this.params.demo=false;this.demoInput=null
    this.ui.toast('已接管　·　分段练习')
 }
 simulate(dt,input){
   const f=this.flight
   if(f.assisted&&(Math.max(Math.abs(input.turn),Math.abs(input.lift),Math.abs(input.forward),Math.abs(input.side))>.22||input.boost))this.takeOver()
   if(this.cruise){
     if(input.forward<-.12||f.acro||f.assisted||f.hit>.25)this.cruise=false
     else input={...input,forward:f.stable?1:Math.max(input.forward,Math.min(.96,Math.max(.08,.49+(29-f.speed)*.072)))}
   }
   this.acc+=dt*(f.practice?this.practiceSpeed:1)
   while(this.acc>=STEP){
     if(f.assisted)this.demoInput=input=tutor(f)
     f.step(STEP,input);this.acc-=STEP;this.tickCount++
     if(!f.unlimited&&this.tickCount>=8400){
       f.time=70
       if(!this.link.playing)this.finish()
       return
     }
   }
   if(f.free&&!f.course.campus){
     this.discover()
     excursion(this,dt)
   }
   if(f.tutorial)this.school.tick(f,dt)
 }
 loop(now){
   if(this.gpuLost)return
   if(this.invitation)this.openInvitation()
   const raw=this.last?(now-this.last)/1000:0
   this.last=now
   const dt=Math.max(0,Math.min(raw,.16)),input=this.controls.sample()
   const f=this.flight
   if(this.ui.dialog==='vsLobby')this.duo.scanLobby()
   if(this.link.playing)this.link.step(input)
   else if(this.duo.active)this.duo.step(dt)
   else if(this.mode==='count'){
     const old=Math.ceil(this.count)
     this.count-=dt
     if(this.count<=0){this.set('play');this.ui.countdown('GO');this.sound.event('go')}
     else if(old>Math.ceil(this.count)){this.ui.countdown(Math.ceil(this.count));this.sound.event('tick')}
   }else if(this.mode==='play')this.simulate(dt,input)
   else if(this.mode==='replay')this.studio.update(dt)
   const play=this.mode==='play',s=this.settings
   const still=['result','pause','training','vsResult'].includes(this.mode)||this.clipRoom.active&&!this.clipRoom.session
   const cadence=still?60:menuViews.includes(this.mode)||this.inDesk||this.mode==='workshop'?14:0
   if(!this.lastDraw||now-this.lastDraw>=cadence||this.lastMode!==this.mode){
     this.draw(dt+(this.unsent||0));this.clipRoom.frame();this.lastDraw=now;this.unsent=0;this.lastMode=this.mode
   }else this.unsent=(this.unsent||0)+dt
   if(play||this.mode==='count'){if(this.duo.active)this.duo.hud();else this.ui.hud()}
   const audio=this.duo.active?this.duo.audio():this.mode==='replay'?this.world.movie:this.mode==='hangar'?{throttle:this.ui.hangar.boost?1:.085,boost:this.ui.hangar.boost,speed:0,combo:0}:f
   this.sound.update(dt,{throttle:audio.throttle,boost:audio.boost,speed:audio.speed,combo:audio.combo,
     left:f.unlimited?Infinity:70-(this.mode==='replay'?this.replay.t:f.time),mode:this.mode,weather:this.weather,rain:f.free&&!this.inDesk?f.sky?.rain:undefined,pan:Math.sin(-f.roll),
     rail:this.world.railSound,height:audio.altitude,proximity:audio.proximity,tunnel:audio.tunnel,paused:!!this.replay?.paused,
     campus:this.world.campus?.id},this.world.cam)
   if(this.mode==='menu'&&now-(this.lastDay||0)>30000){this.lastDay=now;this.ui.sync()}
   this.samples.push(raw*1000)
   if(this.samples.length>=55){
     const ms=this.samples.reduce((s,x)=>s+x,0)/this.samples.length
     this.fps=Math.round(1000/ms)
     const c=this.world.cine
     if(play&&c.grade==='auto'&&now-this.prevTime>2700&&f.time>2){
       const hz=s.fpsTarget==='120'&&Math.min(...this.samples)<12?120:60
       const next=Math.min(1,Math.max(.62,c.scale+(ms>1200/hz?-.1:ms<1020/hz?.04:0)))
       if(Math.abs(c.scale-next)>.03){c.scale=next;c.resize();this.prevTime=now}
     }
     this.samples.length=0
   }
   $('perf').textContent=s.stats?this.fps+' FPS  ·  '+$('view').width+' × '+$('view').height:''
 }
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 try{
   const g=new Game()
   enableOffline()
   if(location.hash==='#qa')window.nf=g
 }catch(e){
   console.error(e)
   $('boot').querySelector('small').textContent='未能初始化场景。请使用支持 WebGL 2 的浏览器并开启硬件加速。'
 }
}))
