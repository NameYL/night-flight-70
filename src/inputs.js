const clamp=x=>Math.max(-1,Math.min(1,x))
const dead=x=>Math.abs(x||0)<.14?0:Math.sign(x)*(Math.abs(x)-.14)/.86
export const defaults={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',west:'KeyQ',east:'KeyE',up:'Space',down:'KeyC',boost:'ShiftLeft',roll:'KeyR',respawn:'KeyF',view:'KeyV',photo:'KeyP',restart:'KeyT',hud:'KeyH'}
export const labels={forward:'前进 / 低头',back:'刹车 / 抬头',left:'左转 / 左滚',right:'右转 / 右滚',west:'左移 / 左偏航',east:'右移 / 右偏航',up:'升高 / 加油',down:'降低 / 减油',boost:'超频',roll:'街机翻滚',respawn:'回到航线',view:'切换视角',photo:'摄影模式',restart:'重新挑战',hud:'隐藏仪表'}
export const short=code=>({ShiftLeft:'L Shift',ShiftRight:'R Shift',ControlLeft:'L Ctrl',ControlRight:'R Ctrl',Space:'空格',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}[code]||code.replace(/Key|Digit/,''))
export class Controls{
 constructor(game){
   this.game=game;this.held=new Set();this.touches={};this.lastPad={};this.mouse=null
   this.reset()
   const g=game,canvas=document.getElementById('view')
   addEventListener('keydown',e=>{
     if(e.metaKey||e.altKey||e.ctrlKey&&e.key!=='Control')return
     if(g.ui.binding){e.preventDefault();g.ui.rebind(e.code);return}
     if(e.code==='Escape'){e.preventDefault();if(!e.repeat)g.back();return}
     if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(e.code))return
     if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return
     if(e.repeat)return
     g.sound.unlock()
     if(g.ui.dialog){
       if(e.code==='Enter'&&document.activeElement===document.body){e.preventDefault();g.ui.primary()}
       return
     }
     if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(e.code))e.preventDefault()
     if(g.mode==='hangar'){g.ui.hangar.key(e.code);return}
     if(g.mode==='menu'){
       if(e.code==='KeyG')g.action('hangar')
       if(e.code==='ArrowUp'||e.code==='KeyW')g.ui.move(-1)
       if(e.code==='ArrowDown'||e.code==='KeyS')g.ui.move(1)
       if(e.code==='Enter'||e.code==='Space')g.ui.go()
       return
     }
     if(g.mode==='replay'&&e.code==='Enter'){g.action('skip');return}
     if(g.mode==='photo'){if(e.code===g.keys.photo)g.action('exitphoto');if(e.code==='Enter')g.action('snap');return}
     this.held.add(e.code)
     if(g.mode==='play'||g.mode==='count'){
       const name=Object.keys(g.keys).find(k=>g.keys[k]===e.code)
       if(['roll','restart','respawn','view','photo','hud'].includes(name))g.action(name)
     }
   })
   addEventListener('keyup',e=>this.held.delete(e.code))
   addEventListener('blur',()=>{this.reset();if(['play','count'].includes(g.mode))g.pause()})
   document.addEventListener('visibilitychange',()=>{if(document.hidden&&['play','count'].includes(g.mode))g.pause()})
   canvas.addEventListener('contextmenu',e=>e.preventDefault())
   addEventListener('pointerdown',e=>{
     if(e.target.closest('button,input,select,.stick,#modal'))return
     if(g.mode==='photo'||g.mode==='play'){
       this.mouse={x:e.clientX,y:e.clientY,id:e.pointerId};e.target.setPointerCapture(e.pointerId)
     }
   })
   addEventListener('pointermove',e=>{
     const m=this.mouse
     if(!m||m.id!==e.pointerId)return
     if(g.mode==='photo'){
       g.photo.angle-=(e.clientX-m.x)*.008
       g.photo.polar=Math.max(.13,Math.min(3,g.photo.polar-(e.clientY-m.y)*.008))
       m.x=e.clientX;m.y=e.clientY
     }else{
       this.mx=clamp((e.clientX-m.x)/126*g.settings.sensitivity)
       this.my=clamp((m.y-e.clientY)/126*g.settings.sensitivity)
     }
   })
   const release=e=>{if(this.mouse?.id===e.pointerId){this.mouse=null;this.mx=this.my=0}}
   addEventListener('pointerup',release);addEventListener('pointercancel',release)
   addEventListener('wheel',e=>{if(g.mode==='photo')g.photo.distance=Math.max(1.4,Math.min(45,g.photo.distance*Math.exp(e.deltaY*.002)))},{passive:true})
   for(const el of document.querySelectorAll('.stick')){
     const stick=el.dataset.stick
     let id=-1
     const move=e=>{
       if(id!==e.pointerId)return
       const r=el.getBoundingClientRect()
       const x=clamp((e.clientX-r.left-r.width/2)/r.width*2.5),y=clamp((r.top+r.height/2-e.clientY)/r.height*2.5)
       el.firstElementChild.style.transform='translate('+x*72+'%,'+(-y*72)+'%)'
       this.touches[stick]=[x,y]
     }
     el.onpointerdown=e=>{if(id!==-1)return;id=e.pointerId;el.setPointerCapture(id);move(e)}
     el.onpointermove=move
     el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(id===e.pointerId){id=-1;el.firstElementChild.style.transform='';delete this.touches[stick]}}
   }
   // Secondary touches may not emit a synthetic click while a stick is held.
   for(const button of document.querySelectorAll('#touch [data-action]')){
     let handled=-Infinity
     button.onpointerdown=e=>{
       if(e.pointerType!=='touch'||g.mode!=='play')return
       e.preventDefault()
       handled=performance.now()
       g.sound.unlock()
       g.action(button.dataset.action)
     }
     button.addEventListener('click',e=>{
       if(e.detail&&performance.now()-handled<800){e.preventDefault();e.stopPropagation()}
     })
   }
   const nitro=document.getElementById('nitro')
   let boosting=-1
   nitro.onpointerdown=e=>{
     if(boosting!==-1)return
     boosting=e.pointerId;nitro.setPointerCapture(boosting);this.nitro=true
   }
   nitro.onpointerup=nitro.onpointercancel=nitro.onlostpointercapture=e=>{
     if(e.pointerId===boosting){this.nitro=false;boosting=-1}
   }
 }
 reset(){this.held.clear();this.mx=this.my=0;this.mouse=null;this.nitro=false;this.touches={}}
 sample(){
   const g=this.game,k=g.keys,pad=navigator.getGamepads?.()?.[0]
   const key=(name,other)=>Number(this.held.has(k[name])||this.held.has(other))
   const [lx,ly]=this.touches.left||[0,0],[rx,ry]=this.touches.right||[0,0]
   const ax=i=>dead(pad?.axes[i]||0)
   const bt=i=>pad?.buttons[i]?.pressed
   if(pad){
     for(const i of [0,1,2,3,9,12,13,14,15]){
       if(bt(i)&&!this.lastPad[i]){
         g.sound.unlock()
         if(i===9||i===1)g.back()
         else if(g.ui.dialog){if(i===0)g.ui.primary();if(i===12||i===13)g.ui.cycle(i===12?-1:1)}
         else if(g.mode==='hangar'){
           if(i===0)g.action('equip')
           if(i===2)g.action('fx')
           if(i>=12)g.ui.hangar.move([-4,4,-1,1][i-12])
         }
         else if(g.mode==='menu'){if(i===3)g.action('hangar');if(i===0)g.ui.go();if(i===12||i===13)g.ui.move(i===12?-1:1)}
         else if(g.mode==='play'){if(i===2)g.action('roll');if(i===3)g.action('view');if(i===0)g.action('respawn')}
         else if(g.mode==='replay'&&i===0)g.action('skip')
       }
       this.lastPad[i]=bt(i)
     }
   }
   const acro=g.flight.acro
   return {forward:clamp(key('forward','ArrowUp')-key('back','ArrowDown')+ry-ax(3)+(acro?this.my:0)),
     turn:clamp(key('right','ArrowRight')-key('left','ArrowLeft')+this.mx+rx+ax(2)),
     lift:clamp(key('up')-key('down')+ly-ax(1)+(acro?0:this.my)),
     side:clamp(key('east')-key('west')+lx+ax(0)),
     boost:!!(key('boost')||bt(7)||this.nitro)}
 }
}
