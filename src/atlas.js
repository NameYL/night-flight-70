import {campuses} from './courses.js'
import {icon} from './icons.js'
import {flightName,cycleFlight} from './mode2.js'
import {campusChart} from './campusChart.js'
import {names,weatherIcons,pad,save,read,hydrated,campusSlot} from './pilots.js'

const $=id=>document.getElementById(id)
const ico=key=>'<i>'+icon(key)+'</i>'
const btn=(action,title,style='',extra='')=>'<button data-action="atlas-'+action+'" class="'+style+'" '+extra+'>'+title+'</button>'
const tabs=['犀浦','峨眉','东部','唐山']
const weathers=Object.keys(names)
const slot=c=>campusSlot(c.id)
const tint=c=>'#'+c.color.toString(16)
export class Atlas{
 constructor(g){
   this.g=g;this.root=$('atlas')
   this.records={}
   this.resize=new ResizeObserver(()=>{if(g.mode==='atlas')campusChart(this)})
   this.resize.observe(this.root)
   this.route=campuses.find(c=>c.id===read('campusLast'))||campuses[0]
 }
 best(c){
   const stored=hydrated(read(slot(c)),c.id)
   const prev=this.records[c.id]
   if(stored&&(!prev||prev.score<stored.score))this.records[c.id]=stored
   return this.records[c.id]
 }
 finish(rec){
   const g=this.g,c=g.flight.course
   const prior=this.best(c),best=!prior||rec.score>prior.score
   if(best)this.records[c.id]=rec
   g.reward={prior,best,saved:!best||save(slot(c),rec),added:[],xp:0}
   g.newBest=best
   if(!g.reward.saved)g.ui.toast('本机空间不足，本次成绩仅保留至关闭')
   g.sound.event('finish')
   if(g.settings.autoClip&&rec.score)g.studio.watch(rec)
   else g.studio.end()
 }
 // Local photo album links only preselect the matching flight start.
 // Never interrupt active flights, challenges, dialogs or LAN rooms.
 preview(hash){
   const match=/^#campus\/([a-z]+)\/([1-9][0-9]?)$/.exec(hash)
   const g=this.g
   if(!match||g.mode!=='menu'||g.ui.dialog||g.link?.active)return false
   const c=campuses.find(v=>v.id===match[1])
   const i=Number(match[2])-1
   if(!c?.scenes[i])return false
   this.open(c,i)
   return true
 }
 open(preset=null,point=-1){
   const g=this.g,c=preset||(g.flight.course.campus?g.flight.course:this.route)
   this.stable=g.flight.course.campus?g.flight.stable:g.settings.stable
   this.acro=g.flight.course.campus?g.flight.acro:g.settings.acro
   g.replay=null;g.pin=null;g.rival=null
   g.set('atlas')
   this.select(c,!preset&&g.flight.course.campus?g.flight.weather:c.weather,point)
 }
 select(c,climate=c.weather,point=-1){
   const g=this.g
   this.route=c;this.weather=climate;this.point=point
   if(point>=0)this.pickedAt=g.world.t
   this.personal=this.best(c)
   g.world.useMap(c)
   g.world.cine.setWeather(climate);g.sound.setTrack(g.musicFor(c.id))
   this.render()
 }
 get spot(){return this.route.scenes[this.point]}
 render(){
   const c=this.route,s=this.spot,idx=campuses.indexOf(c)
   this.root.style.setProperty('--tone',tint(c))
   this.root.innerHTML=
   '<header>'+btn('exit',ico('back')+'返回主菜单')+'<div><strong>西南交通大学　 /　</strong>交大航线</div>'+(this.personal?btn('export',ico('save')+'导出最佳航迹','atlasExport'):'<span>0'+(idx+1)+'　—　04</span>')+'</header>'+
   '<div class="atlasPanel"><div class="atlasTabs">'+campuses.map((v,i)=>btn('pick'+i,tabs[i],'','aria-pressed="'+(i===idx)+'"')).join('')+'</div>'+
   '<div class="atlasKicker">'+c.area+'　 ·　 '+c.en+'</div>'+
   '<h1>'+c.name+'</h1><div class="atlasInfo"><b>'+c.theme+'</b>　'+(c.length/1000).toFixed(2)+' km　 /　'+c.gates.length+' 环　 /　'+['','入门','进阶','挑战'][c.level]+'</div>'+
   '<p>'+c.brief+'</p><div class="atlasPlot"><canvas class="campusChart" role="img" aria-label="'+c.name+'俯视图、主线、支线和高度曲线，北向右，'+(s?s[0]:'竞速起点')+'已定位"></canvas></div>'+
   '<div class="atlasStops"><span>自由飞行起点</span>'+c.scenes.map(([name],j)=>btn('point'+j,name,'','aria-pressed="'+(j===this.point)+'"')).join('')+'</div></div>'+
   '<div class="atlasCaption">'+ico('pin')+(s?s[0]:c.theme)+'<small>　 /　艺术重构</small></div>'+
   '<footer><div class="atlasOptions">'+btn('weather',ico(weatherIcons[this.weather])+names[this.weather]+ico('down'))+
     btn('mode',ico('pad')+flightName(this)+ico('down'))+'</div>'+
   '<div class="atlasActions">'+(this.personal?btn('watch',ico('play')+'最佳 '+pad(this.personal.score,6),'atlasPB'):'')+
     btn('race',ico('flag')+'70 秒竞速','secondary')+btn('free','自由飞行'+ico('chevrons'),'cta')+'</div></footer>'
   campusChart(this)
 }
 launch(kind){
   const {g,route,spot,weather,acro,stable}=this
   save('campusLast',route.id)
   g.start(kind,{course:route.id,weather,acro,stable,spot:kind==='free'?spot:null})
 }
 action(key){
   const g=this.g
   if(key==='open'){this.open();return}
   if(g.mode!=='atlas')return
   if(key==='exit'){g.action('menu');return}
   if(key==='export'){g.exportGhost(this.personal);return}
   if(key.startsWith('pick')){this.select(campuses[+key.slice(4)]);return}
   if(key.startsWith('point')){
     const i=+key.slice(5)
     this.point=i===this.point?-1:i;this.pickedAt=g.world.t
   }else if(key==='mode')cycleFlight(this)
   else if(key==='weather'){
     this.weather=weathers[(weathers.indexOf(this.weather)+1)%weathers.length]
     g.world.cine.setWeather(this.weather)
   }else if(key==='watch'&&this.personal){g.studio.watch(this.personal,'campus',true);return}
   else if(key==='free'||key==='race'){this.launch(key);return}
   this.render()
 }
 key(code){
   if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code)){
     const dir=['ArrowLeft','KeyA'].includes(code)?-1:1
     this.select(campuses[(campuses.indexOf(this.route)+dir+campuses.length)%campuses.length])
   }else if(['ArrowUp','ArrowDown'].includes(code)){
     const n=this.route.scenes.length
     this.point=this.point===-1?(code==='ArrowDown'?0:n-1):(this.point+(code==='ArrowDown'?1:-1)+n)%n
     this.pickedAt=this.g.world.t
     this.render()
   }else{
     const key={Enter:'free',Space:'race',KeyW:'weather',KeyC:'mode',KeyR:'watch'}[code]
     if(key)this.action(key)
   }
 }
}
export function nearbyLabel(f){
 const a=f.course.scenes,p=f.p
 let near=null,d=Infinity
 for(const [name,from,to] of a){
   const v=Math.hypot(p.x-to[0],p.z-to[2])
   if(v<d){d=v;near=name}
 }
 return d<86?near:f.course.theme
}
