import {stepClock} from './atmosphere.js'
import {Flight} from './flight.js'
import {courseById} from './courses.js'
import {pad} from './pilots.js'
import {bestMoment} from './ghost.js'
import {icon} from './icons.js'

const $=id=>document.getElementById(id)
const shots={director:'运镜',chase:'追尾',fpv:'FPV',orbit:'环绕',side:'侧拍'}
const rates=[.25,.5,1,1.5,2]
const filters=['原色','霓虹','琥珀','银盐','青瓷','褪色胶片']
const clock=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
const svg=k=>'<i>'+icon(k)+'</i>'
export function download(blob,name){
 if(!blob)throw new Error('无法生成下载文件')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),45000)
}
export function photoDefaults(){
 return {angle:0,polar:1.26,distance:3.1,fov:55,exposure:1,hideDrone:false,grid:false,aperture:0,roll:0,filter:0}
}
export class Studio{
 constructor(game){
   this.g=game
   const p=game.photo
   $('lens').oninput=e=>p.fov=+e.target.value
   $('ev').oninput=e=>p.exposure=+e.target.value/100
   $('tilt').oninput=e=>p.roll=+e.target.value*Math.PI/180
   $('aperture').oninput=e=>p.aperture=+e.target.value/100
   $('progress').oninput=e=>this.seek(+e.target.value)
 }
 // Free flight uses a rolling trail, with absolute timestamps. Keep the
 // live flight object untouched while replaying weather, the train and kites.
 roam(){
   const g=this.g,f=g.flight
   if(g.mode!=='pause'||!f.free||!f.trail.length)return
   const finish=f.time,start=Math.max(f.trail[0][0],finish-70)
   if(finish-start<7){g.ui.toast('连续飞行满 7 秒后可以回看');return}
   this.parked={flight:f,after:g.world.after,third:g.third}
   const rec={roam:true,trail:f.trail,marks:[],skin:g.params?.model||g.settings.skin,stream:g.params?.stream||g.settings.stream,weather:f.weather,
     acro:f.acro,stable:f.stable,course:f.course.id,camTilt:f.camTilt,worldAt:g.world.t-f.time,start,finish}
   this.watch(rec,'roam',true)
 }
 syncTime(){
   const {replay:r,flight:f}=this.g
   if(!r.rec.roam)return
   f.time=r.t;stepClock(f)
 }
 watch(rec,source='result',full=false){
   const g=this.g
   if(!rec?.trail?.length)return
   if(source!=='result'){
     g.flight=new Flight(g.world.grid,undefined,rec.course)
     Object.assign(g.flight,{trail:rec.trail,weather:rec.weather,acro:rec.acro,stable:!!rec.stable,camTilt:rec.camTilt??10})
     if(rec.roam){
       const f=this.parked.flight
       Object.assign(g.flight,{free:true,clock:f.clock,sky:f.sky?{...f.sky}:null,metroOffset:f.metroOffset,kiteOffset:f.kiteOffset,station:f.station})
     }
     g.world.ship.equip(rec.skin)
   }
   g.sound.setTrack(g.musicFor(rec.course));g.world.cine.setWeather(rec.weather)
   const start=rec.start??0,finish=rec.finish??70,peak=rec.roam?finish-7:bestMoment(rec.marks),from=full?start:peak
   g.world.fx.reset();g.world.after=0
   g.replay={rec,source,start,finish,from,t:from,to:full?finish:from+7,peak,full,best:source==='record',camera:'director',rate:full?1:.85,paused:false,mark:0}
   g.set('replay')
   this.seek(from)
   this.refresh()
 }
 refresh(){
   const {camera,full,rate,paused,from,to,rec,source}=this.g.replay
   $('clipLabel').textContent=rec.roam?'漫游回看　·　'+(this.g.flight.course.campus?this.g.flight.course.name:'成都'):(full?'全程回放':'精彩回放')+'　·　'+this.g.flight.course.name
   $('skipLabel').textContent=source==='result'&&!full?'跳过':'返回'
   $('playPause').innerHTML=svg(paused?'play':'pause')
   $('playPause').setAttribute('aria-label',paused?'播放':'暂停')
   $('speedReplay').textContent=rate+'×'
   $('shot').innerHTML=svg('camera')+shots[camera]
   $('fullReplay').innerHTML=svg('film')+(rec.roam?(full?'最近 7 秒':'全部片段'):(full?'精彩片段':'全程 70 秒'))
   const input=$('progress')
   input.min=from;input.max=to
   $('ticks').innerHTML=rec.marks.filter(m=>m[0]>from&&m[0]<to&&(m[1]>=850||m[2]==='secret')).map(([t,,type])=>
       '<b style="left:'+(t-from)/(to-from)*100+'%;background:'+(type==='secret'?'#ec89ff':'#8feeff')+'"></b>').join('')
 }
 seek(time){
   const g=this.g,r=g.replay
   if(!r)return
   r.t=Math.min(r.to,Math.max(r.from,time));r.mark=0;this.syncTime()
   while(r.mark<r.rec.marks.length&&r.rec.marks[r.mark][0]<r.t)r.mark++
   g.world.fx.reset()
   const ship=g.world.ship.root
   g.world.playback(g.flight,r,ship.position,ship.quaternion)
   $('progress').value=r.t
   $('clip').textContent=clock(r.t-r.start)+' / '+clock(r.finish-r.start+.001)
 }
 update(dt){
   const g=this.g,r=g.replay
   if(!g.clipRoom.active&&!r.paused&&r.t>=r.to){this.end();return}
   if(!r.paused)r.t=Math.min(r.to,g.clipRoom.session?r.from+g.clipRoom.time():r.t+dt*r.rate)
   this.syncTime()
   const marks=r.rec.marks
   while(!r.paused&&r.mark<marks.length&&marks[r.mark][0]<=r.t){
     const mark=marks[r.mark++]
     g.sound.event(mark[2])
     if(['perfect','secret','gate'].includes(mark[2]))g.world.fx.burst(g.world.ship.root.position,mark[2])
   }
   $('clip').textContent=clock(r.t-r.start)+' / '+clock(r.finish-r.start+.001)
   $('progress').value=r.t
 }
 paintScore(){
   const {world,replay}=this.g
   $('playbackScore').textContent=replay.rec.roam?Math.round((world.movie.speed||0)*3.6)+' km/h':pad(world.movie.score||0,6)
 }
 end(){
   const g=this.g,source=g.replay?.source
   g.replay=null
   if(source==='roam'){
     const {flight,after,third}=this.parked
     this.parked=null;g.flight=flight;g.world.after=after;g.third=third
     g.world.ship.equip(g.params?.model||g.settings.skin)
     g.world.cine.setWeather(flight.weather);g.world.fx.reset();g.world.cameraMode=null
     g.set('pause');g.ui.pause()
     return
   }
   if(source==='campus'){g.atlas.open();return}
   if(source==='versus'){g.duo.scoreboard();return}
   if(source==='guest'){g.action('menu');g.ui.invite(g.guest);return}
   if(source==='record'){g.action('menu');g.ui.records();return}
   g.set('result');g.ui.records(true)
   if(g.newBest)g.sound.event('record')
   else if(g.reward?.added?.length)g.sound.event('medal')
 }
 setLens(reset=false){
   const g=this.g,p=g.photo
   if(reset)Object.assign(p,photoDefaults())
   const yaw=g.photoFrom==='replay'&&Number.isFinite(g.world.movie.yaw)?g.world.movie.yaw:g.flight.yaw
   p.angle=yaw+2.52;p.polar=1.25;p.distance=3.1
   $('lens').value=p.fov;$('ev').value=p.exposure*100
   $('tilt').value=Math.round(p.roll*180/Math.PI);$('aperture').value=p.aperture*100
   this.labels()
 }
 labels(){
   const p=this.g.photo
   $('film').innerHTML=svg('film')+filters[p.filter]
   $('thirds').hidden=!p.grid
   for(const [id,v] of [['hideDrone',!p.hideDrone],['grid',p.grid]])document.querySelector('#photo [data-action="'+id+'"]').setAttribute('aria-pressed',v)
   $('photoTip').textContent=matchMedia('(any-pointer:coarse)').matches?'双指缩放':'拖动环绕 · 滚轮缩放'
 }
 photoAction(id){
   const g=this.g,p=g.photo
   if(id==='photo'&&['play','pause','replay'].includes(g.mode)){
     g.photoFrom=g.mode
     this.setLens()
     g.set('photo')
   }
   if(g.mode!=='photo')return
   switch(id){
    case 'grid':p.grid=!p.grid;break
    case 'hideDrone':p.hideDrone=!p.hideDrone;break
    case 'film':p.filter=(p.filter+1)%filters.length;break
    case 'resetLens':this.setLens(true);break
    case 'exitphoto':
      g.set(g.photoFrom)
      if(g.mode==='pause')g.ui.pause()
      if(g.mode==='replay')this.refresh()
      return
    case 'snap':{
      const cine=g.world.cine,c=$('view')
      const quality=cine.grade,scale=cine.scale
      try{
        cine.grade='high';cine.scale=1;cine.resize()
        g.draw(0)
        const res=c.width+' × '+c.height
        c.toBlob(blob=>{
          if(!blob){g.ui.toast('照片生成失败');return}
          download(blob,'夜航70-'+Date.now()+'.png')
          g.ui.toast('已生成照片　'+res)
        },'image/png')
      }finally{
        cine.grade=quality;cine.scale=scale;cine.resize()
        g.draw(0)
      }
      break
    }
   }
   this.labels()
 }
 replayAction(id){
   const g=this.g,r=g.replay
   if(!r||g.mode!=='replay')return
   switch(id){
    case 'skip':this.end();return
    case 'playPause':if(r.t>=r.to)this.seek(r.from);r.paused=!r.paused;break
    case 'speedReplay':r.rate=rates[(rates.indexOf(r.rate)+1)%rates.length];break
    case 'shot':{
      const keys=Object.keys(shots)
      r.camera=keys[(keys.indexOf(r.camera)+1)%keys.length];break
    }
    case 'fullReplay':
      r.full=!r.full;r.from=r.full?r.start:r.peak;r.to=r.full?r.finish:r.peak+7
      r.rate=r.full?1:.85
      this.refresh();this.seek(r.from);break
    case 'seekBack':this.seek(r.t-2);break
    case 'seekNext':this.seek(r.t+2);break
   }
   this.refresh()
 }
}
