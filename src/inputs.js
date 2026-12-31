import {Radio,rawThrottle} from './radio.js'
const limit=(v,min,max)=>Math.max(min,Math.min(max,v))
const clamp=v=>limit(v,-1,1)
const byId=id=>document.getElementById(id)
const idleStick=[0,0]
export const defaults={
 forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',west:'KeyQ',east:'KeyE',up:'Space',down:'KeyC',
 boost:'ShiftLeft',roll:'KeyR',respawn:'KeyF',view:'KeyV',photo:'KeyP',restart:'KeyT',hud:'KeyH',
 flip:'KeyX',rewind:'Backspace',slower:'KeyZ',radar:'KeyB',travel:'KeyM',demo:'KeyY',cruise:'KeyL',gear:'KeyN',gimbal:'KeyI'
}
export const labels={
 forward:'前进 / 低头',back:'刹车 / 抬头',left:'左转 / 左滚',right:'右转 / 右滚',west:'左移 / 左偏航',east:'右移 / 右偏航',
 up:'升高 / 加油',down:'降低 / 减油',boost:'超频',roll:'街机翻滚',flip:'街机筋斗',respawn:'回到航线',view:'切换视角',photo:'摄影模式',
 restart:'重新挑战',hud:'隐藏仪表',radar:'导航图',travel:'自由飞行选景',rewind:'练习回溯 3 秒',slower:'练习减速',demo:'示范 / 接管',cruise:'定速飞行',gear:'美国手速度档',gimbal:'云台俯拍 / 回正'
}
export const short=code=>({ShiftLeft:'L Shift',ShiftRight:'R Shift',ControlLeft:'L Ctrl',ControlRight:'R Ctrl',Space:'空格',Backspace:'退格',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}[code]||code.replace(/Key|Digit/,''))

// A custom v1 binding might already use X, M, etc. Keep existing assignments
// and give any displaced new action a key freed by the player.
export function mergeKeys(saved){
 const keys={...defaults},used=new Set(),pending=[]
 for(const name of Object.keys(keys)){
   const code=saved?.[name]
   if(typeof code==='string'&&/^(Key[A-Z]|Digit[0-9]|Space|Shift(Left|Right)|Backspace|Comma|Period|Slash|BracketLeft|BracketRight)$/.test(code)&&!used.has(code)){
     keys[name]=code;used.add(code)
   }else pending.push(name)
 }
 for(const name of pending)if(!used.has(keys[name]))used.add(keys[name])
 else keys[name]=null
 const spare=Object.values(defaults).filter(code=>!used.has(code))
 for(const name of pending)if(!keys[name])keys[name]=spare.shift()
 return keys
}

const quick=new Set(['roll','restart','respawn','view','photo','hud'])
const inFlight=new Set(['flip','rewind','slower','radar','travel','demo','cruise','gear','gimbal'])
const homeKeys={KeyK:'atlas-open',KeyG:'hangar',KeyM:'courses',KeyJ:'career',KeyU:'make-list'}
const replayKeys={KeyE:'movie-open',Space:'playPause',KeyV:'shot',KeyP:'photo',ArrowLeft:'seekBack',ArrowRight:'seekNext',Enter:'skip'}
const padActions={
 menu:{2:'courses',3:'hangar',4:'weather',5:'control',8:'record',9:'settings',10:'mute',11:'atlas-open',14:'career',15:'travel'},
 play:{11:'gear',0:'respawn',2:'roll',3:'view',4:'photo',5:'flip',8:'hud',10:'cruise',12:'radar',13:'travel',14:'rewind',15:'slower'},
 replay:{0:'skip',8:'movie-open',2:'playPause',3:'shot',4:'speedReplay',5:'photo',12:'fullReplay',13:'speedReplay',14:'seekBack',15:'seekNext'},
 photo:{0:'snap',2:'film',3:'grid',4:'hideDrone',5:'resetLens'},
 hangar:{0:'equip',2:'fx',8:'streams'}
}
const deskKeys={8:'KeyR',0:'Enter',2:'KeyP',3:'KeyM',4:'KeyW',5:'KeyC',12:'ArrowLeft',13:'ArrowRight',14:'ArrowLeft',15:'ArrowRight'}
const pulses={
 gate:[32,.3,.08],perfect:[52,.6,.22],secret:[85,.7,.41],boost:[65,.36,.45],
 crash:[185,.85,1],roll:[56,.5,.16],flip:[72,.6,.25],rewind:[90,.35,.54],
 discover:[94,.64,.24],warning:[85,.48,.35],finish:[132,.65,.55]
}
const pressed=(pad,i)=>!!pad.buttons[i]?.pressed
const trigger=(pad,i)=>pad.buttons[i]?.value??Number(pressed(pad,i))
const curve=(x,expo)=>x+expo*(x*x*x-x)

// Use DOM events for both keyboard and controller so UI labels and persisted
// options follow exactly the same path as a pointer edit.
function adjust(el,d,steps=1){
 if(!el||el.disabled)return false
 if(el.tagName==='SELECT'){
   const n=el.options.length
   if(!n)return false
   for(let i=1;i<=n;i++){
     const next=(el.selectedIndex+d*i+2*n)%n
     if(!el.options[next].disabled){el.selectedIndex=next;break}
   }
 }else if(el.type==='range'){
   if(d>0)el.stepUp(steps)
   else el.stepDown(steps)
 }else if(el.type==='checkbox'){
   if(el.checked!==(d>0))el.click()
   return true
 }else return false
 el.dispatchEvent(new Event('input',{bubbles:true}))
 el.dispatchEvent(new Event('change',{bubbles:true}))
 return true
}

export class Controls{
 constructor(game){
   this.game=game;this.radio=new Radio(game)
   this.held=new Set();this.lastPad={};this.pad=null
   this.sticks=[...document.querySelectorAll('.stick')]
   this.fingers=new Map();this.device='keyboard';this.nextPulse=0
   this.reset()
   addEventListener('keydown',e=>this.keydown(e))
   addEventListener('keyup',e=>{this.held.delete(e.code);game.duo.keys.delete(e.code)})
   const suspend=()=>{
     this.suspended=true;this.reset()
     if(['play','count'].includes(game.mode))game.pause()
   }
   addEventListener('blur',suspend)
   addEventListener('focus',()=>this.suspended=false)
   document.addEventListener('visibilitychange',()=>{
     if(document.hidden)suspend()
     else this.suspended=false
   })
   this.bindPointers()
 }
 reset(){
   this.held.clear();this.mx=this.my=0;this.mouse=null;this.padLens=false
   this.nitro=false;this.boostId=null;this.touches={};this.owners={}
   this.fingers.clear()
   for(const stick of this.sticks)stick.firstElementChild.style.transform=''
   // Keep button edges through screen changes; holding A must never confirm twice.
   this.repeatDir=0;this.lensIndex=-1
 }
 use(device){
   if(this.device===device)return
   this.device=device
   if(device==='pad')document.body.dataset.gamepad='1'
   else delete document.body.dataset.gamepad
 }
 keydown(e){
   if(e.defaultPrevented||e.isComposing||e.metaKey||e.altKey||e.ctrlKey&&e.key!=='Control')return
   if(this.game.gpuLost){e.preventDefault();return}
   const g=this.game,ui=g.ui,code=e.code
   this.use('keyboard')
   if(g.duo.active&&g.mode!=='pause'){g.duo.key(e);return}
   if(ui.binding){e.preventDefault();if(!e.repeat)ui.rebind(code);return}
   if(code==='Escape'){e.preventDefault();if(!e.repeat)g.back();return}
   if(e.target.tagName==='BUTTON'&&(code==='Enter'||code==='Space'))return
   if(e.target.tagName==='SELECT'||e.target.tagName==='TEXTAREA'||e.target.isContentEditable)return
   if(e.target.tagName==='INPUT'){
     if(g.mode==='workshop'&&e.target.type==='range'){
       if(!code.startsWith('Arrow')){
         if(['Space','Enter','Backspace'].includes(code))e.preventDefault()
         if(!e.repeat)g.workshop.key(code,e.shiftKey)
       }
       return
     }
     if(e.target.id==='gateScrub'){
       if(['KeyP','KeyM','KeyC','KeyW','Space'].includes(code)){
         e.preventDefault()
         if(!e.repeat)g.desk.key(code)
       }
       return
     }
     if(e.target.type!=='range'||!['photo','replay'].includes(g.mode))return
   }
   if(!e.repeat)g.sound.unlock()
   if(ui.dialog){
     if(code==='Enter'&&document.activeElement===document.body){e.preventDefault();if(!e.repeat)ui.primary()}
     if(code==='ArrowDown'||code==='ArrowUp'){e.preventDefault();this.dialog(code==='ArrowDown'?13:12)}
     return
   }
   if(['Space','Backspace','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)){
     if(g.mode==='photo'&&e.target.type==='range'&&code.startsWith('Arrow'))return
     e.preventDefault()
   }
   if(g.mode==='workshop'){
     if(!e.repeat||code.startsWith('Arrow')||['KeyW','KeyS','KeyA','KeyD'].includes(code))g.workshop.key(code,e.shiftKey)
     return
   }
   if(e.repeat)return
   switch(g.mode){
    case 'ceremony':
     if(code==='Enter'||code==='Space')g.action('cup-standings')
     if(code==='KeyP')g.action('cupPicture')
     break
    case 'hangar':ui.hangar.key(code);break
    case 'atlas':g.atlas.key(code);break
    case 'travel':case 'courses':g.desk.key(code);break
    case 'menu':
     if(homeKeys[code])g.action(homeKeys[code])
     if(code==='ArrowUp'||code==='KeyW')ui.move(-1)
     if(code==='ArrowDown'||code==='KeyS')ui.move(1)
     if(code==='Enter'||code==='Space')ui.go()
     break
    case 'replay':if(replayKeys[code])g.action(replayKeys[code]);break
    case 'photo':
     if(code===g.keys.photo||code==='KeyP'&&g.photoFrom==='replay')g.action('exitphoto')
     else if(code==='Enter')g.action('snap')
     break
    case 'count':case 'play':{
     this.held.add(code)
     const name=Object.keys(g.keys).find(k=>g.keys[k]===code)
     if(quick.has(name)||g.mode==='play'&&inFlight.has(name))g.action(name)
     break
    }
   }
 }
 orbit(dx,dy){
   const p=this.game.photo
   p.angle-=dx;p.polar=limit(p.polar-dy,.13,3)
 }
 zoom(factor){
   const p=this.game.photo
   p.distance=limit(p.distance*factor,1.4,45)
 }
 bindPointers(){
   const g=this.game
   const device=e=>e.pointerType==='touch'?'touch':'mouse'
   byId('view').addEventListener('contextmenu',e=>e.preventDefault())
   addEventListener('pointerdown',e=>{
     this.use(device(e))
     if(e.target.closest('button,input,select,label,.stick,#modal,#versus'))return
     if(g.mode==='photo'&&this.fingers.size<2){
       this.fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
     }else if(g.mode==='play'&&!this.mouse){
       this.mouse={x:e.clientX,y:e.clientY,id:e.pointerId,
         view:e.pointerType==='touch'&&g.flight.stable&&!g.third,pitch:g.flight.gimbal}
     }else return
     e.target.setPointerCapture(e.pointerId)
   },true)
   addEventListener('pointermove',e=>{
     const point=this.fingers.get(e.pointerId),m=this.mouse
     if(point&&g.mode==='photo'){
       this.use(device(e))
       if(this.fingers.size===1)this.orbit((e.clientX-point.x)*.008,(e.clientY-point.y)*.008)
       else{
         const [a,b]=this.fingers.values(),other=a===point?b:a
         const prev=Math.hypot(point.x-other.x,point.y-other.y)
         const next=Math.hypot(e.clientX-other.x,e.clientY-other.y)
         if(prev>1&&next>1)this.zoom(prev/next)
       }
       point.x=e.clientX;point.y=e.clientY
     }else if(m?.id===e.pointerId&&g.mode==='play'){
       this.use(device(e))
       this.mx=clamp((e.clientX-m.x)/126*g.settings.sensitivity)
       if(m.view){
         g.flight.gimbal=limit(m.pitch+(m.y-e.clientY)*.0063,-Math.PI/2,.57)
         this.mx=0  // Swiping the gimbal must never redirect the aircraft.
       }else this.my=clamp((m.y-e.clientY)/126*g.settings.sensitivity)
     }
   })
   const release=e=>{
     this.fingers.delete(e.pointerId)
     if(this.mouse?.id===e.pointerId){this.mouse=null;this.mx=this.my=0}
   }
   for(const name of ['pointerup','pointercancel','lostpointercapture'])addEventListener(name,release)
   addEventListener('wheel',e=>{
     if(g.mode==='photo'){this.use('mouse');this.zoom(Math.exp(e.deltaY*.002))}
     else if(g.mode==='play'&&g.flight.stable&&!g.third&&!g.duo.active)g.flight.gimbal=limit(g.flight.gimbal-e.deltaY*(e.deltaMode ? .047 : .0021),-Math.PI/2,.57)
   },{passive:true})
   addEventListener('dblclick',e=>{
     if(g.mode==='play'&&g.flight.stable&&!g.third&&e.target.closest('#view,#touch')&&!e.target.closest('button,.stick'))g.flight.gimbal=0
   })
   for(const el of this.sticks){
     const stick=el.dataset.stick
     const move=e=>{
       if(this.owners[stick]!==e.pointerId)return
       this.use(device(e))
       const r=el.getBoundingClientRect()
       const x=clamp((e.clientX-r.left-r.width/2)/r.width*2.5),y=clamp((r.top+r.height/2-e.clientY)/r.height*2.5)
       const stable=g.flight.stable,rad=stable?Math.max(1,Math.hypot(x,y)):1
       // A straight thumb movement should not feed small accidental yaw.
       const xx=stable&&Math.abs(x)<.14*Math.abs(y)?0:x
       const yy=stable&&Math.abs(y)<.14*Math.abs(x)?0:y
       el.firstElementChild.style.transform='translate('+xx/rad*72+'%,'+(-yy/rad*72)+'%)'
       this.touches[stick]=[xx,yy]
     }
     el.onpointerdown=e=>{
       if(this.owners[stick]!=null)return
       this.owners[stick]=e.pointerId;el.setPointerCapture(e.pointerId);move(e)
     }
     el.onpointermove=move
     el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
       if(this.owners[stick]!==e.pointerId)return
       el.firstElementChild.style.transform='';delete this.owners[stick];delete this.touches[stick]
     }
   }
   // Secondary touches need an immediate action even while both sticks are down.
   // Chrome may retarget the generated click to a newly opened sheet when
   // a touch changes screens. Track the contact at document capture, before
   // the modal backdrop or another button can act on the very same tap.
   const handled=new Map(),flightTouches=new Set()
   const claimed=e=>handled.set(e.pointerId,{time:performance.now(),x:e.clientX,y:e.clientY})
   // A stick can be held across the finish line. Swallow the resulting
   // synthetic click even if the browser retargets it to the new results.
   addEventListener('pointerup',e=>{
     if(flightTouches.delete(e.pointerId))claimed(e)
   },true)
   addEventListener('pointercancel',e=>flightTouches.delete(e.pointerId),true)
   addEventListener('pointerdown',e=>{
     handled.delete(e.pointerId);flightTouches.delete(e.pointerId)
     if(e.pointerType==='touch'&&['play','count'].includes(g.mode)&&e.target.closest('.stick,#nitro,#view,#hud,[data-press]'))flightTouches.add(e.pointerId)
     // WebKit dispatches a synthetic click as mouse id 1 even for touch
     // id 0. A *real* mouse press at the same spot starts a new gesture.
     for(const [id,v] of handled)if(performance.now()-v.time>1500||
       (e.pointerType==='mouse'&&Math.hypot(v.x-e.clientX,v.y-e.clientY)<=25))handled.delete(id)
   },true)
   addEventListener('click',e=>{
     if(!e.detail||!handled.size)return
     for(const [id,v] of handled){
       const byId=e.pointerType==='touch'&&e.pointerId>=0
       if(byId?e.pointerId!==id:performance.now()-v.time>650||Math.hypot(v.x-e.clientX,v.y-e.clientY)>25)continue
       handled.delete(id)
       e.preventDefault();e.stopImmediatePropagation()
       return
     }
   },true)
   for(const button of document.querySelectorAll('#hud button[data-action]')){
     button.onpointerdown=e=>{
       if(e.pointerType!=='touch'||!['play','count'].includes(g.mode))return
       e.preventDefault()
       claimed(e)
       g.sound.unlock();g.action(button.dataset.action)
     }
   }
   const nitro=byId('nitro')
   nitro.onpointerdown=e=>{
     if(this.boostId!=null)return
     this.boostId=e.pointerId;nitro.setPointerCapture(this.boostId);this.nitro=true
   }
   nitro.onpointerup=nitro.onpointercancel=nitro.onlostpointercapture=e=>{
     if(e.pointerId===this.boostId){this.nitro=false;this.boostId=null}
   }
 }
 dialog(i){
   const ui=this.game.ui,card=byId('card')
   if(ui.binding)return
   const active=card.contains(document.activeElement)?document.activeElement:null
   const d=i===4||i===12||i===14?-1:1
   if(i===0){
     if(active?.type==='range'||active?.tagName==='SELECT')adjust(active,1)
     else ui.primary()
     return
   }
   if(i===4||i===5){
     const tabs=[...card.querySelectorAll('.tabs button:not(:disabled)')]
     if(tabs.length){
       const j=tabs.findIndex(el=>el.matches('.active,[aria-pressed="true"],[aria-selected="true"]'))
       tabs[(j+d+tabs.length)%tabs.length].click()
       card.querySelector('.tabs .active')?.focus()
     }
     return
   }
   if(i<12)return
   if(i>=14&&adjust(active,d))return
   // Re-read after each change: settings, records and log tabs rebuild the card.
   const items=[...card.querySelectorAll('button:not(.close),input:not([type=hidden]),select')]
     .filter(el=>!el.disabled&&el.getClientRects().length)
   if(!items.length)return
   let index=items.indexOf(active)
   if(index<0&&d<0)index=0
   ui.focusIndex=(index+d+items.length)%items.length
   items[ui.focusIndex].focus()
 }
 lens(i){
   const inputs=[...byId('lensPanel').querySelectorAll('input[type=range]')]
   if(!inputs.length)return
   let j=inputs.indexOf(document.activeElement)
   if(j<0)j=this.lensIndex
   if(i===12||i===13){
     if(j<0&&i===12)j=0
     j=(j+(i===12?-1:1)+inputs.length)%inputs.length
   }
   this.lensIndex=Math.max(j,0)
   const el=inputs[this.lensIndex]
   el.focus()
   if(i>=14)adjust(el,i===14?-1:1)
 }
 button(i){
   const g=this.game,ui=g.ui,mode=g.mode
   g.sound.unlock()
   if(i===1||i===9&&(mode!=='menu'||ui.dialog)){g.back();return}
   if(ui.dialog){this.dialog(i);return}
   if(mode==='ceremony'){
     if(!i)g.action('cup-standings')
     if(i===2)g.action('cupPicture')
     return
   }
   if(mode==='workshop'){g.workshop.controller(i);return}
   if(mode==='atlas'){
     const code=({0:'Enter',2:'Space',3:'KeyR',4:'KeyW',5:'KeyC',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'})[i]
     if(code)g.atlas.key(code)
     return
   }
   if(mode==='travel'||mode==='courses'){
     if(deskKeys[i])g.desk.key(deskKeys[i])
     return
   }
   if(mode==='menu'){
     if(i===0)ui.go()
     if(i===12||i===13)ui.move(i===12?-1:1)
   }else if(mode==='photo'&&i>=12)this.lens(i)
   else if(mode==='hangar'){
     const h=ui.hangar
     if(i>=12)h.move([-4,4,-1,1][i-12])
     if(i===4||i===5){
       const n=byId('collection').childElementCount
       if(n)h.category((h.filter+(i===4?-1:1)+n)%n)
     }
     if(i===3)h.center()
   }
   if(mode==='play'&&i===11&&this.padLens){g.action('gimbal');return}
   const action=mode==='play'&&g.flight.practice&&i===13?'demo':padActions[mode]?.[i]
   if(action)g.action(action)
 }
 readPad(){
   // A disconnected controller leaves a hole. Prefer a controller actually
   // being operated. Locked-down frames may throw when polling the API.
   try{
     const pads=navigator.getGamepads?.()
     if(!pads)return null
     let best=null,weight=-1
     for(const p of pads){
       if(!p||p.connected===false)continue
       const value=p.buttons.some(b=>b?.pressed)?2:p.axes.some(v=>Math.abs(v)>.2)?1:0
       if(value>weight||value===weight&&p.index===this.pad?.index){best=p;weight=value}
     }
     return best
   }catch{return null}
 }
 poll(pad,x,y,rx,ry){
   const g=this.game,mode=g.mode,now=performance.now()
   const dt=Math.min(.05,Math.max(0,(now-(this.padTime??now-16))/1000))
   this.padTime=now
   if(pad?.index!==this.pad?.index||Boolean(pad)!==Boolean(this.pad)){
     this.lastPad={};this.repeatDir=0;this.stickBlocked=false
     if(this.pad&&this.device==='pad'&&['count','play'].includes(g.mode)){
       g.pause();g.ui.toast('手柄断开　·　已自动暂停')
     }
   }
   this.pad=pad;this.padLens=false
   if(!pad)return
   const dialog=g.ui.dialog,navigation=dialog||!['play','count'].includes(mode)
   const mapping=this.radio.profile
   if(!mapping.switches||dialog==='radio'&&(this.radio.wizard||this.radio.learn)){
     if(['play','count'].includes(mode)&&Math.max(Math.abs(x),Math.abs(y),Math.abs(rx),Math.abs(ry))>.04)this.use('pad')
     this.lastPad={};return
   }
   this.padLens=!navigation&&mode==='play'&&g.flight.stable&&!g.third&&pad.mapping==='standard'&&trigger(pad,6)>.38
   if(this.padLens)g.flight.gimbal=limit(g.flight.gimbal-ry*dt*1.41,-Math.PI/2,.57)
   const tx=trigger(pad,7)-trigger(pad,6)
   // A deep flight expo shouldn't force a full deflection to browse menus.
   const stickNav=dialog!=='radio'&&pad.mapping==='standard'&&!mapping.linear
   const navX=stickNav?pad.axes[0]||0:0,navY=stickNav?pad.axes[1]||0:0
   const size=Math.max(Math.abs(navX),Math.abs(navY))
   if(size<.35)this.stickBlocked=false
   else if(!navigation)this.stickBlocked=true
   let dir=0
   if(navigation&&!this.stickBlocked&&size>(this.repeatDir ? .43 : .6)){
     dir=Math.abs(navX)>Math.abs(navY)?(navX<0?14:15):(navY<0?12:13)
   }
   if(Math.max(Math.abs(x),Math.abs(y),Math.abs(rx),Math.abs(ry),Math.abs(tx))>.04)this.use('pad')
   let event=-1
   for(let i=0;i<16;i++){
     const down=pressed(pad,i)||(dir!==0&&i===dir)
     if(down){
       if(i>=12)dir=i
       if(!this.lastPad[i]){
         this.use('pad')
         if(i!==6&&i!==7&&(event<0||i===1||i===9))event=i
       }
     }
     this.lastPad[i]=down
   }
   const repeatable=navigation&&(dialog||(mode==='replay'?dir>=14:mode!=='menu'||dir<14))
   if(dir!==this.repeatDir||dialog!==this.lastDialog||mode!==this.lastMode){
     this.lastDialog=dialog;this.lastMode=mode;this.repeatDir=dir
     this.repeatAt=event===dir?now+370:Infinity
   }else if(repeatable&&dir&&now>=this.repeatAt){
     if(event<0)event=dir
     this.repeatAt=now+(document.activeElement?.type==='range'?55:140)
   }
   if(event>=0)this.button(event)
   if(g.mode!==mode||g.ui.dialog!==dialog)return
   if(dialog){
     // The badges and score breakdown pages contain long non-interactive lists.
     if(stickNav&&Math.abs(ry)>.05)byId('card').scrollTop+=ry*dt*900
   }else if(mode==='workshop'){
     if(Math.max(Math.abs(rx),Math.abs(ry),Math.abs(tx))>.55&&now>=(this.editAt||0)){
        if(Math.abs(tx)>.55)g.workshop.chart.zoom(tx>0?1.16:1/1.16)
        else if(Math.abs(rx)>Math.abs(ry))g.workshop.nudge(3,Math.sign(rx)*.5)
        else g.workshop.nudge(1,-Math.sign(ry))
        this.editAt=now+120
     }
   }else if(mode==='photo'){
     this.orbit(rx*dt*2.4,ry*dt*1.8);this.zoom(Math.exp(-tx*dt*1.8))
   }else if(mode==='hangar'){
     const h=g.ui.hangar
     h.yaw+=rx*dt*2.7;h.tilt=limit(h.tilt+ry*dt*1.8,-1.1,1.49)
     h.zoom=limit(h.zoom*Math.exp(tx*dt),.78,1.32)
   }
 }
 feedback(type){
   const pulse=pulses[type],now=performance.now()
   if(this.game.settings.haptics===false||this.suspended||document.hidden||!pulse)return
   if(now<this.nextPulse&&(type!=='crash'||this.lastPulse==='crash'))return
   const [duration,weakMagnitude,strongMagnitude]=pulse
   try{
     if(this.device==='pad'){
       const motor=this.pad?.vibrationActuator||this.pad?.hapticActuators?.[0]
       if(!motor)return
       const request=motor.playEffect?
         motor.playEffect('dual-rumble',{startDelay:0,duration,weakMagnitude,strongMagnitude}):
         motor.pulse?.(Math.max(weakMagnitude,strongMagnitude),duration)
       request?.catch?.(()=>{})
     }else if(this.device==='touch'&&/Android/i.test(navigator.userAgent)){
       navigator.vibrate?.(Math.max(12,Math.round(duration*.55)))
     }else return
   }catch{/* Optional actuators can disconnect between polling and playback. */}
   this.lastPulse=type;this.nextPulse=now+Math.max(duration,85)
 }
 sample(){
   const g=this.game,k=g.keys,s=g.settings
   if(g.duo.active&&g.mode!=='pause'){
     g.duo.sample()
     return g.duo.inputs[0]
   }
   const pad=this.suspended?null:this.readPad()
   const mapped=this.radio.axes(pad)
   const dz=limit(s.deadzone??.14,0,.9),expo=limit(s.expo||0,0,.8)
   const axis=i=>{
     const v=mapped?.[i]||0
     return Math.abs(v)<=dz?0:curve(Math.sign(v)*(Math.abs(v)-dz)/(1-dz),expo)
   }
   const x=axis(0),y=axis(1),u=axis(2),v=axis(3)
   this.poll(pad,x,y,u,v)
   const key=(name,other)=>Number(this.held.has(k[name])||this.held.has(other))
   const [lx,ly]=this.touches[s.leftHand?'right':'left']||idleStick,[rx,ry]=this.touches[s.leftHand?'left':'right']||idleStick
   const thumb=v=>Math.abs(v)<.075?0:curve(Math.sign(v)*(Math.abs(v)-.075)/.925,expo)
   const acro=g.flight.acro
   if(g.flight.stable&&!acro){
     // Mode 2: left stick turns the aircraft and changes altitude, right
     // stick translates in a level frame. Mouse drag acts as a left stick.
     const stick=v=>curve(thumb(v),.25)
     return {
       forward:clamp(key('forward','ArrowUp')-key('back','ArrowDown')+stick(ry)-(this.padLens?0:v)),
       side:clamp(key('right','ArrowRight')-key('left','ArrowLeft')+stick(rx)+(this.padLens?0:u)),
       lift:clamp(key('up')-key('down')+stick(ly)-y+this.my),
       turn:clamp(key('east')-key('west')+stick(lx)+x+this.mx),
       boost:!!(key('boost')||pad&&this.radio.profile.switches&&pressed(pad,7)||this.nitro)
     }
   }
   const lift=pad&&acro&&this.radio.profile.linear?rawThrottle(-mapped[1],9.81*g.flight.mass):-y
   return {forward:clamp(key('forward','ArrowUp')-key('back','ArrowDown')+thumb(ry)-v+(acro?this.my:0)),
     turn:clamp(key('right','ArrowRight')-key('left','ArrowLeft')+this.mx+thumb(rx)+u),
     lift:clamp(key('up')-key('down')+thumb(ly)+lift+(acro?0:this.my)),
     side:clamp(key('east')-key('west')+thumb(lx)+x),
     boost:!!(key('boost')||pad&&this.radio.profile.switches&&pressed(pad,7)||this.nitro)}
 }
}
