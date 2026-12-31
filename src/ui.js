import {nearbyLabel} from './atlas.js'
import {flightName,gearFor,gears} from './mode2.js'
import {Vector3,MathUtils} from 'three'
import {Hangar} from './hangar.js'
import {icon} from './icons.js'
import {short,labels,defaults} from './inputs.js'
import {formats} from './flight.js'
import {Journal} from './logUI.js'
import {names,rating,pad,dailyFlight,areaAt,places} from './pilots.js'
import {courseArea} from './courses.js'
import {streams} from './streams.js'
import {pilots} from './rivals.js'
import {radar} from './radar.js'
import {tracks} from './score.js'
export const $=id=>document.getElementById(id)
const vector=new Vector3(),clamp=MathUtils.clamp
const how={clear:'江风轻缓，能见度高',rain:'横风增强，空气阻力增加',dusk:'晚霞映水，暖色逆光',mist:'低空浓雾，阵风扰动'}
const numbers=(n,len=6)=>String(n).padStart(len,'0')
const button=(id,label,primary=false)=>'<button data-action="'+id+'" class="'+(primary?'cta':'secondary')+'">'+label+'</button>'
const input=(id,label,min,max,value,step=1)=>'<label class="opt">'+label+'<input data-opt="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+value+'</output></label>'
const check=(id,label,value)=>'<label class="opt">'+label+'<input data-opt="'+id+'" type="checkbox" '+(value?'checked':'')+'></label>'
const select=(id,label,map,value)=>'<label class="opt">'+label+'<select data-opt="'+id+'">'+Object.entries(map).map(([k,v])=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value}
const html=(id,value)=>{if($(id)._content!==value){$(id)._content=value;$(id).innerHTML=value}}
const reanimate=(el,cls)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
export class UI extends Journal{
 constructor(game){
  super()
  this.g=game;this.selection=0;this.dialog='';this.binding=null;this.tab='graphic'
  document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
  this.hangar=new Hangar(game)
  this.nav=[...document.querySelectorAll('nav button')]
  this.nav.forEach((el,i)=>el.onpointerenter=()=>this.choose(i))
  document.addEventListener('click',e=>{
    const target=e.target.closest('button')
    if(e.target===$('modal')){this.g.back();return}
    if(!target)return
    target.blur()
    const g=this.g
    g.sound.unlock();g.sound.event('click')
    if(target.dataset.bind){
      this.binding=target.dataset.bind;this.settings('keys');return
    }
    if(target.dataset.tab){this.binding=null;this.settings(target.dataset.tab);return}
    if(target.dataset.action)g.action(target.dataset.action)
  })
  $('card').addEventListener('input',e=>{
   const el=e.target,k=el.dataset.opt
   if(!k)return
   const g=this.g,val=el.type==='checkbox'?el.checked:el.tagName==='SELECT'?el.value:Number(el.value)
   if(el.nextElementSibling)el.nextElementSibling.value=val
   g.settings[k]=val;g.apply()
  })
  this.sync()
 }
 sync(){
  const g=this.g,s=g.settings,w=s.weather
  text('outfit',g.world.ship.skin.name)
  const b=g.log.book,today=dailyFlight()
  text('activeRoute',g.course.name)
  text('rank','LV. '+pad(rating(b.xp).level))
  text('countStamps',b.stamps.length+'/'+places.length)
  $('dailyDot').classList.toggle('done',!!(b.daily?.date===today.date&&b.daily.complete))
  $('soundIcon').parentNode.setAttribute('aria-pressed',s.mute||!s.master)
  text('best',numbers(g.record?.score||0))
  html('soundIcon',icon(s.mute||!s.master?'mute':'sound'))
  html('weather','<i>'+icon(({clear:'moon',rain:'rain',dusk:'sun',mist:'mist'})[w])+'</i>'+names[w]+'<i>'+icon('down')+'</i>')
  html('control','<i>'+icon('pad')+'</i>'+flightName(s)+'<i>'+icon('down')+'</i>')
 }
 screen(mode){
  document.body.dataset.screen=mode
  $('atlas').hidden=mode!=='atlas'
  $('ceremony').hidden=mode!=='ceremony'
  $('maker').hidden=mode!=='workshop'
  $('hangar').hidden=mode!=='hangar'
  $('desk').hidden=!this.g.inDesk
  $('photo').hidden=mode!=='photo';$('replay').hidden=mode!=='replay'
  this.close()
 }
 move(d){this.choose((this.selection+d+this.nav.length)%this.nav.length)}
 choose(i){if(i!==this.selection)this.g.sound.event('click');this.selection=i;this.nav.forEach((el,j)=>el.classList.toggle('chosen',i===j))}
 go(){this.g.action(this.nav[this.selection].dataset.action)}
 cycle(d){
   const items=[...$('card').querySelectorAll('button:not(.close),input,select')]
   if(!items.length)return
   this.focusIndex=(this.focusIndex+d+items.length)%items.length
   items[this.focusIndex].focus()
 }
 primary(){if($('card').contains(document.activeElement)&&document.activeElement.matches('button,input')){document.activeElement.click();return}($('card').querySelector('.cta')||$('card').querySelector('.active'))?.click()}
 close(){
  if(this.cardURL){URL.revokeObjectURL(this.cardURL);this.cardURL=null}
  this.dialog='';this.binding=null;$('modal').hidden=true;for(const id of ['home','hangar','desk','maker','versus','atlas'])$(id).inert=false;$('card').innerHTML=''}
 toast(s){text('toast',s);clearTimeout(this.hideToast);this.hideToast=setTimeout(()=>text('toast',''),2150)}
 modal(type,title,en,contents,canClose=true){
  if(this.cardURL){URL.revokeObjectURL(this.cardURL);this.cardURL=null}
  if(type!=='settings')this.binding=null
  this.focusIndex=-1;this.dialog=type;
  if(type==='pause')text('toast','')
  $('card').dataset.kind=type
  $('card').scrollTop=0
  $('modal').hidden=false;for(const id of ['home','hangar','desk','maker','versus','atlas'])$(id).inert=true
  $('card').innerHTML=(canClose?'<button aria-label="关闭" class="close" data-action="back"><i>'+icon('x')+'</i></button>':'')+
   '<div class="eyebrow">'+en+'</div><h1 id="dialogTitle">'+title+'</h1>'+contents
 }
 picker(type){
  const g=this.g
  const choice=(action,label,desc,active)=>'<button class="choice '+(active?'active':'')+'" data-action="'+action+'"><strong>'+label+'</strong><span>'+desc+'</span></button>'
  if(type==='weather'){
   const free=g.mode==='pause'&&g.flight.free,cycle=free&&!!g.flight.clock
   const extra=free?choice('weather-cycle','时光流转','四分钟一轮，天光、雨雾和风场同步变化',cycle):
     '<label class="opt">自由飞行时自动变天<input data-opt="timelapse" type="checkbox" '+(g.settings.timelapse?'checked':'')+'></label>'
   this.modal(type,'天气与时段','ATMOSPHERE','<div class="stack">'+Object.keys(names).map(k=>choice('weather-'+k,names[k],how[k],!cycle&&g.weather===k)).join('')+extra+'</div>')
  }else{
   this.modal(type,'操控模式','FLIGHT CONTROL','<div class="stack">'+choice('stable','美国手 · 航拍','松杆悬停，云台保持水平',g.settings.stable)+choice('arcade','街机','转弯带倾斜，保留惯性',!g.settings.acro&&!g.settings.stable)+choice('acro','专业 Acro','角速度控制 · 允许倒飞 · 积分 ×1.3',g.settings.acro)+'</div><div class="modeGuide"><b>美国手</b><span>'+(g.settings.leftHand&&matchMedia('(any-pointer:coarse)').matches?'左杆　前后与横移<br>右杆　升降与转向':'左杆　升降与转向<br>右杆　前后与横移')+'</span><span>'+short(g.keys.forward)+' / '+short(g.keys.back)+'　前后　'+short(g.keys.left)+' / '+short(g.keys.right)+'　横移<br>'+short(g.keys.west)+' / '+short(g.keys.east)+'　转向　'+short(g.keys.up)+' / '+short(g.keys.down)+'　升降</span></div><p>美国手松杆刹停，定速时后拉退出。点击速度档或按 '+short(g.keys.gear)+' 换档。专业模式松杆保持机身姿态，需要主动回正。</p>')
  }
 }
 streams(){
   const g=this.g
   const options=streams.map(item=>{
     const ok=item.test(g.log.book)
     const color=v=>'#'+v.toString(16).padStart(6,'0')
     const grad='linear-gradient(110deg,'+color(item.glow)+','+color(item.trim)+')'
     const picked=item.id===this.hangar.stream
     return '<button class="streamChoice" data-action="stream-'+item.id+'" aria-pressed="'+picked+'" '+(ok?'':'disabled')+'><i style="background:'+grad+'"></i>'+
       '<b>'+item.name+'</b><small>'+(ok?(picked?'已选择':'试装预览'):item.desc)+'</small></button>'
   }).join('')
   this.modal('streams','飞行光迹','TRAILS　/　'+streams.filter(r=>r.test(g.log.book)).length+' OF '+streams.length,'<div class="stack">'+options+'</div><p>机库预览尾焰配色，切换追尾视角可看到完整光迹。装备后生效，飞行性能不变。</p>')
 }
 rivals(){
   const g=this.g,desk=g.desk
   const active=g.settings.ghost?g.settings.opponent:'none'
   const options=[{id:'personal',name:'个人最佳',desc:'和这条赛道的最高分航迹同场飞行。'},...pilots,{id:'none',name:'单人飞行',desc:'关闭幽灵，专注自己的路线。'}]
   const list=options.map(c=>{
     const rec=c.id==='personal'?g.log.records[desk.course.id]:c.level?g.rivals.run(desk.course,desk.weather,c.id):null
     const tint=c.accent?'#'+c.accent.toString(16):'#7beafa'
     return '<button data-action="pilot-'+c.id+'" class="rivalChoice" style="--color:'+tint+'" aria-pressed="'+(c.id===active)+'">'+
       '<div><b>'+c.name+(c.level?'　/　'+c.level:'')+'</b><small>'+c.desc+'</small></div><strong>'+(rec?pad(rec.score,6):c.id==='personal'?'尚未首航':'')+'</strong></button>'
   }).join('')
   this.modal('rivals','选择对手','GHOST　/　'+desk.course.name+' · '+names[desk.weather],'<div class="stack">'+list+'</div><p>三位虚拟飞手使用和你相同的风场、碰撞与计分规则。幽灵只做对照，飞行中可直接穿过。</p>')
 }
 settings(tab=this.tab){
  this.tab=tab
  const s=this.g.settings
  const tabs='<div class="tabs">'+Object.entries({graphic:'画面',drive:'飞行',audio:'声音',keys:'按键'}).map(([k,v])=>'<button class="'+(k===tab?'active':'')+'" data-tab="'+k+'">'+v+'</button>').join('')+'</div>'
  let out=''
  if(tab==='graphic'){
   out=select('quality','画质',{auto:'自适应',high:'电影',low:'性能'},s.quality)+
   select('fpsTarget','自适应目标',{'60':'60 FPS','120':'120 FPS'},s.fpsTarget)+
   input('fov','视野角度',60,100,s.fov)+check('motion','高速运动模糊',s.motion)+check('gentle','减少晃动与闪光',s.gentle)+check('stats','显示实时帧率',s.stats)+'<p>自适应画质按帧耗时调整渲染分辨率。刷新率、浏览器与设备会影响帧率上限。性能模式会关闭泛光并减少倒影更新。</p>'+button('full','切换全屏')
  }
  if(tab==='audio')out=input('master','主音量',0,100,s.master)+input('music','音乐音量',0,100,s.music)+check('mute','全部静音',s.mute)+
    select('track','竞速配乐',{auto:'跟随赛道',...tracks},s.track)+
    '<p>四首原创电子配乐，随超频、连击和最后十秒冲刺加入新的声部。飞行高度、桥洞和近距离掠过建筑物也会改变声音。</p>'
  if(tab==='drive')out=select('gear','美国手速度档',Object.fromEntries(gears.map(p=>[p.id,p.label+'　'+p.speed+' m/s'])),s.gear)+button('radio-open','手柄与遥控器校准')+check('assist','街机航向微调',s.assist)+check('ghost','显示竞速幽灵',s.ghost)+check('third','默认追尾视角',s.third)+
    check('routeLine','动态引导线',s.routeLine)+check('radar','弯道小地图',s.radar)+check('autoClip','赛后自动精彩回放',s.autoClip)+check('haptics','手机与手柄振动',s.haptics)+
    check('leftHand','触屏左右摇杆互换',s.leftHand)+
    input('acroRate','Acro 角速度 %',35,160,s.acroRate,5)+input('acroAngle','Acro 镜头上倾 °',0,50,s.acroAngle)+
    input('sensitivity','鼠标灵敏度',.4,2.4,s.sensitivity,.1)+input('expo','摇杆曲线',0,.8,s.expo,.05)+input('deadzone','摇杆死区',0,.35,s.deadzone,.01)+
    '<p>曲线越大，摇杆中心附近的操控越细腻。美国手左杆升降和转向，右杆前后和横移。街机左杆平移和升降，右杆转向和前进。</p>'
  if(tab==='keys'){
   const layout=this.g.mode==='pause'?this.g.flight:s
   const keyNames={...labels,...(layout.stable?{left:'向左平移',right:'向右平移',west:'机头左转',east:'机头右转',forward:'前进',back:'后退',up:'上升',down:'下降',roll:'翻滚',flip:'筋斗'}:{})}
   out='<div class="keygrid">'+Object.entries(keyNames).map(([k,v])=>'<button class="'+(this.binding===k?'active':'')+'" data-bind="'+k+'">'+v+'<kbd>'+(this.binding===k?'请按键':short(this.g.keys[k]))+'</kbd></button>').join('')+'</div><p>点击一项再按新键，重复按键会互换。Esc 暂停或返回。</p>'+button('defaults','还原默认按键')
  }
  this.modal('settings','设置','SETTINGS',tabs+out)
 }
 rebind(code){
  if(code!=='Escape'){
   if(!/^(Key[A-Z]|Digit[0-9]|Space|Shift(Left|Right)|Backspace|Comma|Period|Slash|BracketLeft|BracketRight)$/.test(code)){this.toast('请选择字母、数字、Shift、空格或标点键');return}
   const {keys}=this.g,other=Object.keys(keys).find(k=>keys[k]===code)
   if(other)keys[other]=keys[this.binding]
   keys[this.binding]=code;this.g.apply()
  }
  this.binding=null;this.settings('keys')
 }
 pause(){
  const f=this.g.flight
  const seconds=f.free&&f.trail.length?Math.min(70,Math.floor(f.time-f.trail[0][0]+.000001)):0
  const replay=seconds>=7?button('roamReplay','漫游回看 · '+seconds+' 秒'):''
  const extra=f.course.campus?button('atlas-open','返回交大航线')+(f.free?button('weather','天气与时段')+replay:''):f.course.custom?button('make-resume','修改航线'):f.free?button('travel','城市漫游')+button('weather','天气与时段')+replay:f.practice?button('courses','更换练习路段'):''
  this.modal('pause','飞行暂停','PAUSED　 / 　'+(f.free&&!f.course.campus?'自由飞行':f.course.name)+'　·　'+names[f.weather]+(f.clock?' · 流转':''),
   '<div class="stack">'+button('resume','继续飞行',true)+button('restart','重新起飞')+extra+button('photo','摄影模式')+button('school-controls','操作手册')+button('settings','设置')+button('menu','返回主菜单')+'</div>')
 }
 split(){
   const g=this.g,f=g.flight,item=f.splits.at(-1)
   if(f.unlimited||!item)return
   const other=(g.settings.ghost||g.challenge?.trail)&&g.rival?.splits?.find(s=>s.index===item.index)
   const diff=other?item.time-other.time:0
   text('split','S'+pad(f.course.splits.indexOf(item.index)+1)+'　'+item.time.toFixed(2)+' s'+(other?'　'+(diff>=0?'+':'')+diff.toFixed(2)+' s':''))
   $('split').classList.toggle('ahead',!!other&&diff<0)
   reanimate($('split'),'ping')
 }
 notice(name,delta){
   const label=formats[name]||({reset:'航线重置',crash:'碰撞 · 连击中断',warning:'最后十秒 · 积分翻倍',miss:'漏环',go:'起飞',boost:'超频',training:'教学完成'})[name]
   if(!label)return
   $('notice').innerHTML=label+(delta?'<em>+'+delta+'</em>':'')
   reanimate($('notice'),'pop')
 }
 countdown(num){
   text('count',num);reanimate($('count'),'pulse')
 }
 hud(){
   const g=this.g,f=g.flight,t=f.time,keys=g.keys
   const area=f.course.campus?(innerWidth<525?({xipu:'犀浦',emei:'峨眉',east:'东部',tangshan:'唐院'})[f.course.id]:f.course.name)+' · '+nearbyLabel(f):f.course.custom?'工坊 · '+f.course.name:f.free?areaAt(f.p):courseArea(f.course.id,f.index)
   text('sector',area)
   const kite=f.free&&f.kiteZone&&!g.log.book.swallow&&!g.pin
   const dist=f.guidance.p.distanceTo(f.p),pin=kite?f.kitePin:f.free?g.pin:null
   const pinDistance=pin?vector.fromArray(pin.point).distanceTo(f.p):0
   $('hud').classList.toggle('explore',f.free)
   $('hud').classList.toggle('acro',f.acro)
   $('hud').classList.toggle('thumbBoost',f.stable&&!g.settings.leftHand)
   $('hud').classList.toggle('practice',f.practice)
   $('scenic').hidden=!f.free
   if(f.free)html('scenic',f.course.campus?'<i>'+icon('pin')+'</i>交大航线':'<i>'+icon('pin')+'</i>漫游　'+g.log.book.stamps.length+'/'+places.length)
   html('target',f.free?(pin?'<span>'+pin.name+'</span>'+Math.round(pinDistance)+' m':'<span>自由飞行</span>∞'):'<span>下一光环</span>'+numbers(f.index+1,2)+' &nbsp; '+Math.round(dist)+' m')
   const next=f.course.gates[(f.index+1)%f.course.gates.length]
   const anticipate=dist<Math.max(20,f.speed*.61)&&Math.abs(next.turn)>.72&&Math.abs(f.target.turn)<.45
   const turn=anticipate?next.turn:f.target.turn
   const showTurn=!f.free&&(Math.abs(turn)>.45||anticipate)&&dist<Math.max(57,f.speed*2.15)
   const steep=f.guidance.p.y-f.p.y
   const vert=!f.free&&Math.abs(steep)>6&&dist<108
   const lift=steep>0?'↥  拉升':'↧  下降'
   text('turnCue',showTurn?((anticipate?'下个弯 · ':'')+(turn>0?'↰  左转':'↱  右转')+(f.speed>34&&Math.abs(turn)>.62?' · 收油':'')):vert?lift+' '+Math.round(Math.abs(steep))+' m':'')
   const task=g.daily,challenge=g.challenge
   text('mission',g.link.playing?'P'+(g.link.state.index+1)+'　·　'+(g.tickCount>=8400?'等待结算':g.link.state.index?'联飞 / 对手 P1':'联飞 / 对手 P2'):g.kind==='cup'?'锦城杯 '+(g.params.stage+1)+'/4　·　暂列 '+g.cup.live(f.score,t)+'/4':kite?(f.kiteNear?'并飞红燕　'+(f.kiteSeconds||0).toFixed(1)+' / 6 秒':'靠近红燕至 18 m'):f.railZone&&!g.log.book.transit?'列车并飞　'+(f.railSeconds||0).toFixed(1)+' / 6 秒':f.course.custom?(g.params.goal?'好友目标　'+g.params.goal:'第 '+(f.lap+1)+' 圈　·　'+f.course.gates.length+' 环'):f.sky?(f.sky.blend>0?names[f.sky.from]+'  →  '+names[f.sky.to]:'时光流转　'+names[f.weather]):task?task.label+'　'+task.progress(f)+' / '+task.amount:challenge?'挑战　'+challenge.score+' 分':'')
   $('trainer').hidden=!f.practice
   if(f.practice){
     const [undo,rate,demo]=$('trainer').children
     undo.disabled=f.history.length<2
     rate.textContent=g.practiceSpeed+'×'
     demo.hidden=f.acro
     demo.textContent=f.assisted?'接管':'示范'
   }
   $('demoHUD').hidden=!f.assisted
   if(f.assisted){
     const input=g.demoInput
     const turn=input?.turn??0,lift=input?.lift??0
     text('demoHUD','飞行示范　·　'+(Math.abs(turn)>.18?(turn>0?'右转':'左转'):Math.abs(lift)>.19?(lift>0?'拉升':'下降'):'保持航向')+'　·　操作即可接管')
   }
   $('radar').hidden=!g.settings.radar||f.free||!!f.orientationOnly
   if(!$('radar').hidden&&(!this.radarTime||Math.abs(t-this.radarTime)>.04||this.radarFlight!==f)){
     radar($('radar'),f);this.radarTime=t;this.radarFlight=f
   }
   const camAngle=Math.round((f.gimbal||0)*180/Math.PI)
   $('gimbal').hidden=!f.stable||g.third
   if(f.stable&&!g.third){
     text('gimbal','云台 '+(camAngle>0?'+':'')+camAngle+'°')
     $('gimbal').title='俯拍 / 回正　'+short(keys.gimbal)
   }
   const hit=f.lastGate
   text('accuracy',hit&&t-hit.at<1.24?(hit.precise?'靶心　':'偏差　')+hit.d.toFixed(2)+' m':'')
   const ghost=g.world.shadow.root,mark=$('ghostLabel')
   mark.hidden=true
   const sample=g.world.ghostSample
   if(ghost.visible&&sample){
     const pos=vector.copy(ghost.position).applyMatrix4(g.world.cam.matrixWorldInverse)
     if(pos.z< -10&&pos.z> -195){
       pos.applyMatrix4(g.world.cam.projectionMatrix)
       if(Math.abs(pos.x)<.9&&Math.abs(pos.y)<.7){
         mark.style.color='#'+g.world.ghostColor.toString(16).padStart(6,'0');mark.hidden=false;mark.style.left=(50+50*pos.x)+'%';mark.style.top=(50-50*pos.y)+'%'
       }
     }
   }
   text('ghostLabel',g.rival?.rival?.name|| (g.challenge?.trail?'◇ VS':'◇ PB'))
   const delta=f.score-(g.world.ghostScore||0)
   text('delta',sample&&!f.unlimited?(g.rival?.rival?.name?g.rival.rival.name+'  ':g.challenge?.trail?'好友幽灵  ':'个人最佳  ')+(delta>=0?'+':'')+delta:'')
   const left=70-t,remain=f.unlimited?t:Math.max(0,left)
   const centis=Math.ceil(remain*100)
   html('time',f.unlimited?numbers(Math.floor(t/60),2)+':'+numbers(Math.floor(t%60),2):numbers(Math.floor(centis/100),2)+'<small>.'+numbers(centis%100,2)+'</small>')
   $('timeBar').style.setProperty('--value',(f.unlimited?100:Math.max(0,left/70*100))+'%')
   $('clock').classList.toggle('last',f.sprint)
   const gear=$('gear'),touch=g.settings.leftHand
   gear.hidden=!f.stable||g.link.playing
   if(f.stable){
     text('gear',gearFor(f.gear).label+'  ·  '+(g.cruise?'定速':f.holding?'悬停':'换档'))
     gear.title='速度档位　'+short(keys.gear)
   }
   const axis=f.acro?['油门 · 偏航','俯仰 · 横滚']:f.stable?['升降 · 转向','前后 · 横移']:['升降 · 横移','前后 · 转向']
   $('hud').classList.toggle('stabilized',!!f.stable)
   const directions=idx=>f.stable?(idx?'<em>前</em><em>后</em><em>左移</em><em>右移</em>':'<em>升</em><em>降</em><em>左转</em><em>右转</em>'):axis[idx]
   html('stickL',directions(+touch));html('stickR',directions(1-touch))
   const speedBtn=$('speedControl')
   speedBtn.disabled=!!(f.acro||f.assisted)
   speedBtn.setAttribute('aria-pressed',!!g.cruise)
   speedBtn.title='定速飞行　'+short(keys.cruise)
   text('cruiseLamp',g.cruise?'已定速':'定速')
   text('speed',numbers(Math.round(f.speed*3.6),3));text('height',f.p.y.toFixed(1));text('energy',Math.floor(f.energy))
   $('speedBar').style.setProperty('--value',clamp(f.speed/64*100,0,100)+'%')
   $('power').style.setProperty('--value',f.energy+'%')
   text('score',numbers(f.score));text('scoreLabel',f.free?'自由飞行':f.tutorial?'训练积分':f.practice?'分段练习':'飞行积分')
   html('combo',f.combo||f.sprint?'<small>'+f.combo+' 连击</small> &nbsp; ×'+f.mult.toFixed(1):'')
   $('chain').style.transform='scaleX('+clamp(f.timer/4.3,0,1)+')'
   html('pov','<i>'+icon('eye')+'</i>'+(g.third?'追尾':'FPV')+' · '+(f.acro?'ACRO':f.stable?'美国手':'街机'))
   $('level').style.transform='rotate('+f.roll+'rad) translateY('+clamp(f.pitch*60,-34,34)+'px)'
   const cam=g.world.cam,p=(pin?vector.fromArray(pin.point):vector.copy(f.guidance.p)).applyMatrix4(cam.matrixWorldInverse)
   const angle=Math.atan2(p.x,p.y),behind=p.z>0
   p.applyMatrix4(cam.projectionMatrix)
   const arrow=$('arrow')
   arrow.hidden=f.free&&!pin||!!f.orientationOnly||!pin&&!behind&&Math.abs(p.x)<.56&&Math.abs(p.y)<.58
   arrow.classList.toggle('marker',!!pin&&!behind&&Math.abs(p.x)<.78&&Math.abs(p.y)<.55)
   html('arrow','<i>'+icon(arrow.classList.contains('marker')?'pin':'up')+'</i>')
   if(!arrow.hidden){
     const dx=behind?Math.sign(p.x||1)*-.8:clamp(p.x,-.79,.79),dy=behind?0:clamp(p.y,-.55,.55)
     arrow.style.left=(50+dx*50)+'%';arrow.style.top=(50-dy*50)+'%'
     arrow.style.transform='translate(-50%,-50%) rotate('+(arrow.classList.contains('marker')?0:behind?Math.sign(dx)*1.57:angle)+'rad)'
   }
   const help=f.stable?{forward:'前进',left:'横移',west:'转向',up:'上升',down:'下降',gear:'换档'}:f.acro?{forward:'俯仰',left:'横滚',west:'偏航',up:'油门',respawn:'复位'}:{forward:'前进',left:'转向',up:'上升',down:'下降',boost:'超频',roll:'翻滚'}
   if(g.link.playing)delete help.gear
   html('help',!f.tutorial&&((!f.practice&&!f.free&&t<8)||g.mode==='count')?Object.entries(help).map(([k,v])=>'<span><kbd>'+short(keys[k])+(['left','west'].includes(k)?' '+short(keys[k==='left'?'right':'east']):'')+'</kbd>'+v+'</span>').join('')+'<span><kbd>Esc</kbd>暂停</span>':'')
   let lesson=''
   if(f.tutorial){g.school.hud(f);return}
   if(f.practice&&t<6)lesson=short(keys.rewind)+' 回溯 3 秒　 · 　'+short(keys.slower)+' 变速　 · 　'+short(keys.respawn)+' 复位'
   else if(f.free&&t<9&&f.stable)lesson=short(keys.forward)+' / '+short(keys.back)+' 前后　'+short(keys.left)+' / '+short(keys.right)+' 横移　'+short(keys.west)+' / '+short(keys.east)+' 转向　'+short(keys.up)+' / '+short(keys.down)+' 升降'
   else if(f.free&&t<9)lesson=short(keys.photo)+' 摄影模式　·　'+short(keys.view)+' 切换视角　·　'+short(keys.travel)+' 漫游地图'
   else if((f.hit>.1||f.missed>0&&f.p.distanceTo(f.target.p)>128))lesson=short(keys.respawn)+' 回到航线'
   else if(f.sprint)lesson='最后十秒　·　积分 ×2'
   if(matchMedia('(any-pointer:coarse)').matches){
     if(f.practice)lesson=t<6?'点按回溯重练这一段，点按倍速减速':''
     else if(t<9&&f.stable)lesson='左杆'+axis[+touch]+'　右杆'+axis[1-touch]+'　松杆悬停'
     else if(f.free&&t<9)lesson=g.settings.leftHand?'左杆前进和转向，右杆平移和升降':'右杆前进和转向，左杆平移和升降'
     else if(f.hit>.1||f.missed>0&&f.p.distanceTo(f.target.p)>128)lesson='点按复位回到航线'
   }
   if(document.body.dataset.gamepad){
     html('help','')
     if(f.practice&&t<6)lesson='十字键左　回溯 3 秒　·　右　减速'
     else if(t<9&&f.stable)lesson='左杆升降转向　·　右杆前后横移'+(g.link.playing?'':'　·　R3 换档')
     else if(f.free&&t<9)lesson='右摇杆飞行　·　左摇杆升降　·　LB 摄影'
     else if(f.hit>.1)lesson='A　回到航线'
   }
   if(f.free&&!g.third&&f.stable&&t>=9&&t<14)lesson=g.controls.device==='pad'?'LT + 右杆调云台　·　LT + R3 俯拍 / 回正':matchMedia('(any-pointer:coarse)').matches?'上下滑动调云台　·　点云台俯拍或回正':'滚轮调云台　·　'+short(keys.gimbal)+' 俯拍 / 回正'
   if(kite&&f.kiteNear&&(f.speed<=3||f.speed>=28))lesson='保持 11 至 100 km/h 跟随红燕'
   text('lesson',f.assisted?'':lesson)
 }
}
