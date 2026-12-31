import {cycleFlight,flightName} from './mode2.js'
import {Vector3} from 'three'
import {STEP,Flight,formats} from './flight.js'
import {courses} from './courses.js'
import {icon} from './icons.js'
import {report,names,pad} from './pilots.js'
import {challengeTabs} from './club.js'
import {sceneTile} from './desk.js'
import {radar} from './radar.js'

const $=id=>document.getElementById(id)
const ico=k=>'<i>'+icon(k)+'</i>'
const btn=(id,label,cls='secondary',extra='')=>'<button class="'+cls+'" data-action="vs-'+id+'" '+extra+'>'+label+'</button>'
const codes=[
 ['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','Space','KeyC','ShiftLeft','KeyR','KeyF','KeyV','KeyX'],
 ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyJ','KeyL','KeyI','KeyK','ShiftRight','KeyO','KeyU','KeyP','KeyY']
]
const acts=['roll','reset','view','flip']
const colors=[0xffce2f,0x5be5ff]
const clamps=v=>Math.max(-1,Math.min(1,v))
const padKeys={0:'reset',2:'roll',3:'view',5:'flip',9:'pause'}
const empty=()=>({forward:0,lift:0,side:0,turn:0,boost:false})
const temp=new Vector3()
const touchId=(i,key)=>'duo-'+i+'-'+key
function monitor(i){
 const id=key=>touchId(i,key)
 const button=(action,label)=>'<button data-duo="'+i+'" data-press="'+action+'">'+label+'</button>'
 const stick=n=>'<div role="img" aria-label="玩家'+(i+1)+' '+(n?'右':'左')+'摇杆" class="localStick" data-duo="'+i+'" data-press="'+n+'"><b></b></div>'
 return '<div class="subView player'+i+'">'+
  '<div class="duoLeft"><strong>P'+(i+1)+'</strong><div id="'+id('goal')+'"></div><canvas id="'+id('radar')+'" width="384" height="330"></canvas></div>'+
  '<div class="duoRight"><span id="'+id('score')+'"></span><b id="'+id('delta')+'"></b></div>'+
  '<div class="duoMid"><i></i></div><div class="duoPointer" id="'+id('arrow')+'">'+ico('up')+'</div>'+
  '<div class="duoAward" id="'+id('award')+'"></div>'+
  '<div class="duoSpeed"><b id="'+id('speed')+'"></b> KM/H <span id="'+id('alt')+'"></span></div>'+
  '<div class="duoCharge"><b id="'+id('combo')+'"></b><div><i id="'+id('power')+'"></i></div></div>'+
  '<div class="localPad">'+stick(0)+button('reset','复位')+button('view','视角')+button('roll','翻滚')+button('boost','超频')+stick(1)+'</div>'+
  '<div class="dualCount" id="'+id('count')+'"></div></div>'
}
export class Versus{
 constructor(g){
   this.g=g;this.active=false
   this.stage=$('versus')
   this.stage.innerHTML=monitor(0)+monitor(1)+'<button id="bothPause" data-action="pause" aria-label="双人暂停"><b id="pairClock"></b>'+ico('pause')+'</button>'
   this.contacts=new Map()
   this.keys=new Set()
   this.bindTouch()
 }
 lobby(keep=false){
   const g=this.g
   if(g.mode!=='menu')g.action('menu')
   if(!keep||!this.pick){
     this.pick=g.course;this.weather=g.settings.weather;this.acro=g.settings.acro;this.stable=g.settings.stable
     this.views=[g.settings.third,g.settings.third]
   }
   const title=this.pick.name,stages=courses.map((c,i)=>btn('pick'+i,sceneTile(i)+'<b>'+c.name+'</b>','duoPick','aria-pressed="'+(this.pick===c)+'"')).join('')
   const sticks=this.stable?'左杆　升降 / 转向<br>右杆　前后 / 横移':this.acro?'左杆　油门 / 偏航<br>右杆　俯仰 / 横滚':'左杆　升降 / 平移<br>右杆　前进 / 转向'
   const mobile=matchMedia('(any-pointer:coarse)').matches
   const panels=[0,1].map(i=>
     '<div class="duoSlot player'+i+'"><b>P'+(i+1)+' <span id="port'+i+'">键盘</span></b>'+btn('view'+i,ico('eye')+(this.views[i]?'追尾':'FPV'),'duoLens')+
     '<div class="duoBindings" id="bindings'+i+'"></div></div>').join('')
   const lateral=this.stable?'平移':'转向',heading=this.stable?'转向':'平移'
   this.bindings=[
     [this.acro?'W S　俯仰　·　A D　横滚<br>空格 C　油门　·　Q E　偏航<br>左 Shift　超频<br>F　复位　·　V　视角':'W S　前后　·　A D　'+lateral+'<br>空格 C　升降　·　Q E　'+heading+'<br>左 Shift　超频　·　R　翻滚<br>F　复位　·　V　视角　·　X　筋斗',
      this.acro?'↑ ↓　俯仰　·　← →　横滚<br>I K　油门　·　J L　偏航<br>右 Shift　超频<br>U　复位　·　P　视角':'↑ ↓　前后　·　← →　'+lateral+'<br>I K　升降　·　J L　'+heading+'<br>右 Shift　超频　·　O　翻滚<br>U　复位　·　P　视角　·　Y　筋斗'],
     sticks+'<br>按住超频加速<br>点按复位回到上一环',
     sticks+'<br>RT　超频　·　A　复位<br>Y　视角　·　Menu　暂停'
   ]
   g.ui.modal('vsLobby','双人分屏','LOCAL VERSUS　/　70 S',challengeTabs('vs-lobby')+
     '<div class="duoList">'+stages+'</div><div class="duoRow">'+panels+'</div>'+
     '<p>两位飞手同时起飞，积分高者获胜。'+(mobile?'横屏左右分区，竖屏上下分区。':'可共用键盘，单只标准手柄分配给 P2，两只按连接顺序分配。')+'双人赛不影响个人档案。</p>'+
     '<div class="btns">'+btn('weather',names[this.weather])+btn('acro',flightName(this))+btn('start',ico('flag')+'开始对战','cta','aria-label="'+title+' 开始对战"')+'</div>')
   this.scanLobby(true)
 }
 devices(){
   try{return Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false&&p.mapping==='standard'&&p.axes.length>=4).slice(0,2)}catch{return []}
 }
 scanLobby(force=false){
   const now=performance.now()
   if(!force&&this.scanAt&&now-this.scanAt<450)return
   this.scanAt=now
   const n=this.devices().length
   const mobile=matchMedia('(any-pointer:coarse)').matches
   if(!force&&n===this.portsSeen&&mobile===this.coarse)return
   this.portsSeen=n;this.coarse=mobile
   for(let i=0;i<2;i++)if($('port'+i)){
      $('port'+i).textContent=n>1-i?'手柄 '+(n===1?1:i+1):mobile?'触控':'键盘'
      $('bindings'+i).innerHTML=n>1-i?this.bindings[2]:mobile?this.bindings[1]:this.bindings[0][i]
   }
 }
 action(key){
   const g=this.g
   if(key.startsWith('pick')){
     this.pick=courses[+key.at(-1)];this.weather=this.pick.weather;this.lobby(true)
   }else if(key.startsWith('view')){
      const i=+key.at(-1)
      this.views[i]=!this.views[i];this.lobby(true)
   }else if(key==='lobby')this.lobby()
   else if(key==='select')this.lobby(true)
   else if(key==='weather'){
      const a=Object.keys(names)
      this.weather=a[(a.indexOf(this.weather)+1)%a.length];this.lobby(true)
   }else if(key==='acro'){cycleFlight(this);this.lobby(true)}
   else if(key==='start'){this.wins=[0,0];this.start()}
   else if(key==='again')this.start()
   else if(key==='exit')g.action('menu')
   else if(key.startsWith('replay')){
     const rec=this.results[+key.at(-1)]
     g.studio.watch(rec,'versus',true)
   }
 }
 start(){
   const g=this.g,w=g.world,s=g.settings
   this.active=true;this.acc=0;this.ticks=0;this.count=3;this.nt=3;this.lastRadar=-1
   this.inputs=[empty(),empty()];this.ports=[];this.prevButtons=[{},{}];this.effects=[{},{}]
   this.cameras=this.views.map(third=>({third,head:0,cameraMode:null,after:0}))
   this.pair=[0,1].map(i=>{
     const f=new Flight(w.grid,(k,v)=>this.event(i,k,v),this.pick.id)
     f.weather=this.weather;f.assist=s.assist;f.acro=this.acro;f.stable=this.stable;f.gear=s.gear
     f.camTilt=s.acroAngle;f.rateScale=s.acroRate*.01
     f.rival={accent:colors[i]}
     return f
   })
   this.portSetup()
   this.reset()
   g.kind='versus';g.flight=this.pair[0];g.replay=null;g.daily=g.challenge=g.rival=null
   g.tickCount=0;g.cruise=false;g.newBest=false
   w.ship.equip(s.skin);w.fx.reset();w.spray.reset();w.secondSpray?.reset()
   w.cine.setWeather(this.weather)
   w.cine.split=true;w.cine.resize()
   g.sound.setTrack(g.musicFor(this.pick.id))
   this.stage.hidden=false;this.stage.classList.toggle('isAcro',this.acro);document.body.classList.add('dual')
   $('toast').textContent=''
   for(let i=0;i<2;i++)$(touchId(i,'award')).textContent=''
   g.set('count')
   g.sound.event('tick')
   this.hud()
 }
 reset(){
   this.keys.clear();this.contacts.clear()
   this.stage.querySelectorAll('.localStick b').forEach(b=>b.style.transform='')
   this.stage.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))
 }
 stop(){
   if(!this.active)return
   const g=this.g
   this.active=false;this.stage.hidden=true;this.reset()
   document.body.classList.remove('dual')
   g.world.cine.split=false;g.world.cine.resize()
   g.world.secondSpray?.reset()
   g.world.cameraMode=null
 }
 portSetup(resuming=false){
   const controllers=this.devices()
   // A pad plugged in second may have a lower OS index. Pausing cannot
   // exchange the two pilots' controls when the same pads are connected.
   if(!resuming||controllers.length!==this.ports.filter(v=>v!=null).length||controllers.some(p=>!this.ports.includes(p.index)))
     this.ports=controllers.length===2?controllers.map(p=>p.index):[null,controllers[0]?.index??null]
   this.prevButtons=this.ports.map(idx=>{
     const p=controllers.find(p=>p.index===idx)
     return Object.fromEntries(Object.keys(padKeys).map(k=>[k,!!p?.buttons[k]?.pressed]))
   })
 }
 pause(){
   this.reset()
   const g=this.g
   g.ui.modal('pause','双人暂停','LOCAL VERSUS　/　'+this.pick.name,
     '<div class="stack">'+btn('resume','继续对战','cta')+btn('again','本局重开')+btn('select','选择赛道')+btn('exit','返回主菜单')+'</div>')
 }
 key(e){
   if(e.code==='Escape'||e.code==='Enter'){if(!e.repeat)this.g.pause();return}
   if(e.metaKey||e.altKey||e.ctrlKey)return
   for(let i=0;i<2;i++){
     const j=codes[i].indexOf(e.code)
     if(j<0)continue
     e.preventDefault()
     this.keys.add(e.code)
     if(j>=9&&!e.repeat)this.press(i,acts[j-9])
   }
 }
 press(i,action){
   const g=this.g
   if(action==='pause'){
      // The same Start press must not also resume on the menu poll.
      // While flying, the shared menu poller is bypassed. Seed it with
      // the actual device so it won't clear the edge on a hot plug.
      g.controls.pad=this.devices().find(p=>p.index===this.ports[i])
      g.controls.lastPad=Array.from(g.controls.pad?.buttons||[],b=>!!b?.pressed)
      g.controls.stickBlocked=true
      g.pause();return
   }
   if(!this.active||g.mode!=='play')return
   const f=this.pair[i]
   if(action==='roll'||action==='flip'){
      if(!f.acro)f.rollTrick(f.rate.y>0?-1:1,action)
   }else if(action==='reset'){f.respawn();this.cameras[i].cameraMode=null}
   else if(action==='view'){const c=this.cameras[i];c.third=!c.third;c.cameraMode=null}
 }
 bindTouch(){
   const stage=this.stage,contacts=this.contacts
   const move=e=>{
     const v=contacts.get(e.pointerId)
     if(!v||v.stick<0)return
     const b=v.el.getBoundingClientRect()
     v.x=clamps((e.clientX-b.x-b.width*.5)*2.5/b.width)
     v.y=clamps((b.y+b.height*.5-e.clientY)*2.5/b.height)
     v.el.firstChild.style.transform='translate('+v.x*71+'%,'+(-v.y)*71+'%)'
   }
   stage.addEventListener('pointerdown',e=>{
     const el=e.target.closest('[data-press]')
     if(!el||!this.active)return
     e.preventDefault();el.setPointerCapture(e.pointerId)
     const i=+el.dataset.duo,k=el.dataset.press
     const stick=k==='0'?0:k==='1'?1:-1
     contacts.set(e.pointerId,{el,i,k,stick,x:0,y:0});el.classList.add('held')
     if(stick>=0)move(e)
     else if(k!=='boost')this.press(i,k)
   })
   stage.addEventListener('pointermove',move)
   const release=e=>{
     const v=contacts.get(e.pointerId)
     if(v){
       v.el.classList.remove('held')
       if(v.stick>=0)v.el.firstChild.style.transform=''
       contacts.delete(e.pointerId)
     }
   }
   for(const type of ['pointercancel','pointerup','lostpointercapture'])stage.addEventListener(type,release)
 }
 sample(){
   const devices=this.devices(),g=this.g
   const lost=this.ports.some(index=>index!==null&&!devices.some(p=>p.index===index))
   if(lost){
      this.portSetup();g.pause();g.ui.toast('手柄断开　·　双人赛已暂停')
      return
   }
   for(const p of devices)if(!this.ports.includes(p.index)){
     const i=this.ports[1]===null?1:0
     this.ports[i]=p.index;this.prevButtons[i]={}
   }
   for(let i=0;i<2;i++){
     const keys=codes[i],down=k=>+this.keys.has(keys[k])
     let side=down(5)-down(4),lift=down(6)-down(7),turn=down(3)-down(2),forward=down(0)-down(1),boost=!!down(8)
     const pad=devices.find(p=>p.index===this.ports[i])
     if(pad){
       const pressed=k=>!!pad.buttons[k]?.pressed,dead=g.settings.deadzone
       const axis=j=>{
          const v=pad.axes[j]||0
          const value=Math.abs(v)<=dead?0:Math.sign(v)*(Math.abs(v)-dead)/(1-dead)
          return value+g.settings.expo*(value*value*value-value)
       }
       side+=axis(0);lift-=axis(1);turn+=axis(2);forward-=axis(3);boost||=pressed(7)
       for(const k in padKeys){
          const held=pressed(k)
          if(held&&!this.prevButtons[i][k])this.press(i,padKeys[k])
          this.prevButtons[i][k]=held
          if(g.mode==='pause')return
       }
     }
     for(const v of this.contacts.values())if(v.i===i){
        if(v.stick===0){side+=v.x;lift+=v.y}
        if(v.stick===1){turn+=v.x;forward+=v.y}
        if(v.k==='boost')boost=true
     }
     if(this.stable)[side,turn]=[turn,side]
     Object.assign(this.inputs[i],{side:clamps(side),lift:clamps(lift),turn:clamps(turn),forward:clamps(forward),boost})
   }
 }
 event(i,k,v){
   const g=this.g,f=this.pair[i]
   g.sound.event(k,i?.65:-.65)
   if(['gate','secret','perfect','crash'].includes(k))g.world.fx.burst(f.p,k)
   const label=formats[k]||({crash:'碰撞',miss:'漏环',reset:'复位',warning:'最后十秒  ×2',boost:'超频'})[k]
   if(!label)return
   this.effects[i]={until:f.time+(k==='warning'?1.3:.92)}
   const el=$(touchId(i,'award'))
   el.textContent=label+(v?'  +'+v:'')
   el.classList.toggle('error',k==='miss'||k==='crash')
 }
 step(dt){
   const g=this.g
   if(g.mode==='count'){
     this.count-=dt
     if(this.count<=0){g.set('play');g.sound.event('go')}
     else if(Math.ceil(this.count)!==this.nt){this.nt=Math.ceil(this.count);g.sound.event('tick')}
   }else if(g.mode==='play'){
     this.acc+=dt
     while(this.acc>=STEP){
        this.pair[0].step(STEP,this.inputs[0]);this.pair[1].step(STEP,this.inputs[1])
        this.acc-=STEP;g.tickCount=++this.ticks
        if(this.ticks>=8400){this.finish();return}
     }
   }
 }
 // The scene and render targets are shared. The camera springs and water
 // history are independent, and the world clock advances once per pair.
 draw(dt){
   const g=this.g,w=g.world,c=w.cine,s=g.settings
   for(let i=0;i<2;i++){
     const state=this.cameras[i]
     w.after=state.after;w.cameraMode=state.cameraMode;w.head=state.head;c.player=i
     w.frame(dt,this.pair[i],{mode:g.mode,second:i===1,course:this.pick,routeLine:s.routeLine,
       weather:this.weather,stream:i?'glacier':'stock',gentle:s.gentle,ghost:true,record:this.pair[1-i],
       motion:s.motion,fov:s.fov,third:state.third})
     state.after=w.after;state.cameraMode=w.cameraMode;state.head=w.head
     this.pointer(i,w.cam)
   }
 }
 pointer(i,cam){
   const el=$(touchId(i,'arrow')),f=this.pair[i]
   const p=temp.copy(f.guidance.p).applyMatrix4(cam.matrixWorldInverse)
   const behind=p.z>=0,angle=Math.atan2(p.x,p.y),sign=Math.sign(p.x||1)
   p.applyMatrix4(cam.projectionMatrix)
   el.hidden=!behind&&Math.abs(p.x)<.63&&Math.abs(p.y)<.57
   if(el.hidden)return
   const dx=behind?sign*.78:clamps(p.x)*.78,dy=behind?0:clamps(p.y)*.51
   el.style.left=(50+dx*50)+'%';el.style.top=(50-dy*50)+'%'
   el.style.transform='translate(-50%,-50%) rotate('+(behind?sign*Math.PI*.5:angle)+'rad)'
 }
 hud(){
   const g=this.g,t=this.pair[0].time,sec=Math.max(0,70-t)
   $('pairClock').textContent=sec.toFixed(2).padStart(5,'0')
   this.stage.classList.toggle('sprint',sec<=10)
   const map=g.settings.radar&&Math.abs(t-this.lastRadar)>.055
   if(map)this.lastRadar=t
   for(let i=0;i<2;i++){
     const f=this.pair[i],delta=f.score-this.pair[1-i].score
     const el=k=>$(touchId(i,k))
     const put=(key,value)=>{const node=el(key);if(node.textContent!==value)node.textContent=value}
     put('score',pad(f.score,6))
     put('delta',delta===0?'平分':(delta>0?'+':'')+delta)
     put('goal',pad(f.index+1)+'  /  '+Math.round(f.p.distanceTo(f.guidance.p))+' m')
     put('combo',f.combo?f.combo+' 连击  ×'+f.mult.toFixed(1):'超频  '+Math.floor(f.energy)+'%')
     put('speed',pad(Math.round(f.speed*3.6),3))
     put('alt',f.p.y.toFixed(1)+' m')
     el('power').style.transform='scaleX('+f.energy*.01+')'
     put('count',g.mode==='count'?String(Math.ceil(this.count)):t<.6?'GO':'')
     el('award').hidden=!(t<this.effects[i].until)
     el('radar').hidden=!g.settings.radar
     if(map)radar(el('radar'),f)
   }
 }
 audio(){
   const [a,b]=this.pair
   return {throttle:(a.throttle+b.throttle)*.5,boost:a.boost||b.boost,speed:(a.speed+b.speed)*.5,combo:Math.max(a.combo,b.combo),
      altitude:Math.min(a.altitude,b.altitude),tunnel:Math.max(a.tunnel,b.tunnel),proximity:Math.max(a.proximity,b.proximity)}
 }
 finish(){
   const g=this.g
   this.results=this.pair.map((f,i)=>{
      f.time=70
      return {...report(f,g.settings.skin),stream:i?'glacier':'stock'}
   })
   const d=this.results[0].score-this.results[1].score
   this.winner=d===0?-1:d>0?0:1
   if(this.winner>=0)this.wins[this.winner]++
   this.stop()
   this.scoreboard()
   g.sound.event(this.winner<0?'finish':'champion')
 }
 scoreboard(){
   const g=this.g
   g.flight=this.pair[0];g.replay=null;g.world.ship.equip(g.settings.skin)
   g.set('vsResult')
   const blocks=this.results.map((r,i)=>{
      const crown=i===this.winner
      return '<div class="duoSlot player'+i+(crown?' vict':'')+'"><b>P'+(i+1)+'　'+(crown?ico('cup')+'本局胜者':'')+'</b><strong>'+pad(r.score,6)+'</strong>'+
       '<div class="duoBindings">精准穿环　'+r.precise+' / '+r.passed+'<br>最高连击　'+r.maxCombo+'<br>极速　'+Math.round(r.peak*3.6)+' km/h<br>特技　'+r.stunts+'　·　碰撞　'+r.crashes+'</div>'+
       (r.score?btn('replay'+i,ico('film')+'观看回放'):'')+'</div>'
   }).join('')
   const headline=this.winner<0?'平分秋色':'P'+(this.winner+1)+'　胜出'
   g.ui.modal('vsResult',headline,'LOCAL VERSUS　/　'+this.pick.name+'　·　'+names[this.weather],
     '<div class="duoRow">'+blocks+'</div><div class="duoStreak">本轮胜场　<b>'+this.wins[0]+'　∶　'+this.wins[1]+'</b></div>'+
     '<div class="btns">'+btn('again','再战一局','cta')+btn('select','选择赛道')+btn('exit','主菜单')+'</div>',false)
 }
}
