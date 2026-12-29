import {skins,series,skinById,hex} from './skins.js'
import {icon} from './icons.js'
const byId=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
export class Hangar{
 constructor(game){
  this.g=game
  this.selected=0
  this.filter=0
  this.fingers=new Map()
  const distance=()=>{const [a,b]=this.fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  const box=byId('turntable')
  box.onpointerdown=e=>{
   this.fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   box.setPointerCapture(e.pointerId)
  }
  box.onpointermove=e=>{
   const point=this.fingers.get(e.pointerId)
   if(!point)return
   if(this.fingers.size===1){
     this.yaw+=(e.clientX-point.x)*.011
     this.tilt=clamp(this.tilt+(e.clientY-point.y)*.01,-1.1,1.49)
   }
   const before=this.fingers.size===2?distance():0
   Object.assign(point,{x:e.clientX,y:e.clientY})
   if(before>1)this.zoom=clamp(this.zoom*distance()/before,.78,1.32)
  }
  box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>this.fingers.delete(e.pointerId)
  box.onwheel=e=>this.zoom=clamp(this.zoom*Math.exp(-e.deltaY*.001),.78,1.32)
  box.ondblclick=()=>this.center()
  byId('hangar').addEventListener('click',e=>{
   const el=e.target.closest('button')
   if(!el)return
   if(el.dataset.livery)this.preview(+el.dataset.livery)
   if(el.dataset.series)this.category(+el.dataset.series)
  })
 }
 center(){this.yaw=2.43;this.tilt=.32;this.zoom=1}
 open(){
  this.center()
  this.boost=false
  this.selected=skinById(this.g.settings.skin).index
  this.g.set('hangar')
  this.category(0)
 }
 category(filter){
  this.filter=filter
  this.list=skins.filter(s=>!filter||s.group===filter)
  byId('collection').innerHTML=['全部',...series.slice(1)].map((name,i)=>
    '<button data-series="'+i+'" aria-pressed="'+(i===filter)+'">'+name+'</button>').join('')
  byId('airframes').innerHTML=this.list.map(s=>{
   const pos=(s.index%4)*100/3+'% '+Math.floor(s.index/4)*100/3+'%'
   const worn=s.id===this.g.settings.skin
   return '<button data-livery="'+s.index+'" style="--paint:'+hex(s.primary)+';--pos:'+pos+'" aria-label="'+s.name+(worn?'，已装备':'')+'">'+
     '<span></span><b>'+s.name+'</b>'+(worn?'<i>'+icon('check')+'</i>':'')+'</button>'
  }).join('')
  this.preview(this.list.find(s=>s.index===this.selected)?.index??this.list[0].index)
 }
 preview(index){
  this.selected=index
  const s=skins[index],worn=s.id===this.g.settings.skin
  this.g.world.ship.equip(s.id)
  byId('hangar').style.setProperty('--accent',hex(s.glow))
  byId('airframes').querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.livery===index)))
  byId('lvNo').textContent=pad(index+1)
  byId('lvName').textContent=s.name
  byId('lvEn').textContent=s.en
  byId('lvKind').textContent=series[s.group]
  byId('lvDesc').textContent=s.desc
  byId('mount').innerHTML=(worn?'已装备 · 返回':'装备并返回')+'<i>'+icon(worn?'check':'chevrons')+'</i>'
  this.fx(this.boost)
 }
 fx(v){this.boost=v;byId('showFx').setAttribute('aria-pressed',String(v))}
 move(d){
  const n=this.list.length,at=this.list.findIndex(s=>s.index===this.selected)
  const row=Math.floor(at/4),rows=Math.ceil(n/4)
  const next=Math.abs(d)===4?Math.min(n-1,((row+Math.sign(d)+rows)%rows)*4+at%4):(at+d+n)%n
  this.preview(this.list[next].index)
  this.g.sound.event('click')
 }
 leave(save){
  this.fingers.clear()
  const g=this.g,s=skins[this.selected]
  if(save){
   g.settings.skin=s.id
   g.sound.event('perfect')
   if(g.apply())g.ui.toast('已装备「'+s.name+'」')
   else g.ui.toast('本地存储不可用，涂装仅保留至本次关闭')
  }else g.world.ship.equip(g.settings.skin)
  g.set('menu')
 }
 key(code){
  const d={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1,KeyW:-4,KeyS:4,KeyA:-1,KeyD:1}[code]
  if(d)this.move(d)
  if(code==='Space')this.fx(!this.boost)
  if(code==='Enter')this.leave(true)
  if(code==='KeyG')this.leave(false)
 }
}
