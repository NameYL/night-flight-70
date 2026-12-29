import {Vector3,MathUtils} from 'three'
import {Hangar} from './hangar.js'
import {icon} from './icons.js'
import {short,labels,defaults} from './inputs.js'
import {formats} from './flight.js'
export const $=id=>document.getElementById(id)
const vector=new Vector3(),clamp=MathUtils.clamp
const names={clear:'晴夜',rain:'雨夜',dusk:'黄昏',mist:'晨雾'}
const how={clear:'江风轻缓，能见度高',rain:'横风增强，空气阻力增加',dusk:'晚霞映水，暖色逆光',mist:'低空浓雾，阵风扰动'}
const numbers=(n,len=6)=>String(n).padStart(len,'0')
const button=(id,label,primary=false)=>'<button data-action="'+id+'" class="'+(primary?'cta':'secondary')+'">'+label+'</button>'
const input=(id,label,min,max,value,step=1)=>'<label class="opt">'+label+'<input data-opt="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+value+'</output></label>'
const check=(id,label,value)=>'<label class="opt">'+label+'<input data-opt="'+id+'" type="checkbox" '+(value?'checked':'')+'></label>'
const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value}
const html=(id,value)=>{if($(id)._content!==value){$(id)._content=value;$(id).innerHTML=value}}
const reanimate=(el,cls)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
export class UI{
 constructor(game){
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
  $('lens').oninput=e=>game.photo.fov=+e.target.value
  $('ev').oninput=e=>game.photo.exposure=+e.target.value/100
  this.sync()
 }
 sync(){
  const g=this.g,s=g.settings,w=s.weather
  text('outfit',g.world.ship.skin.name)
  text('best',numbers(g.record?.score||0))
  html('soundIcon',icon(s.mute||!s.master?'mute':'sound'))
  html('weather','<i>'+icon(({clear:'moon',rain:'rain',dusk:'sun',mist:'mist'})[w])+'</i>'+names[w]+'<i>'+icon('down')+'</i>')
  html('control','<i>'+icon('pad')+'</i>'+(s.acro?'专业 Acro':'街机模式')+'<i>'+icon('down')+'</i>')
 }
 screen(mode){
  document.body.dataset.screen=mode
  $('hangar').hidden=mode!=='hangar'
  $('photo').hidden=mode!=='photo';$('replay').hidden=mode!=='replay'
  this.close()
 }
 move(d){this.choose((this.selection+d+3)%3)}
 choose(i){if(i!==this.selection)this.g.sound.event('click');this.selection=i;this.nav.forEach((el,j)=>el.classList.toggle('chosen',i===j))}
 go(){this.g.action(this.nav[this.selection].dataset.action)}
 cycle(d){
   const items=[...$('card').querySelectorAll('button:not(.close),input,select')]
   if(!items.length)return
   this.focusIndex=(this.focusIndex+d+items.length)%items.length
   items[this.focusIndex].focus()
 }
 primary(){if($('card').contains(document.activeElement)&&document.activeElement.matches('button,input')){document.activeElement.click();return}($('card').querySelector('.cta')||$('card').querySelector('.active'))?.click()}
 close(){this.dialog='';this.binding=null;$('modal').hidden=true;$('home').inert=false;$('card').innerHTML=''}
 toast(s){text('toast',s);clearTimeout(this.hideToast);this.hideToast=setTimeout(()=>text('toast',''),2150)}
 modal(type,title,en,contents,canClose=true){
  this.focusIndex=-1;this.dialog=type;$('modal').hidden=false;$('home').inert=true
  $('card').innerHTML=(canClose?'<button aria-label="关闭" class="close" data-action="back"><i>'+icon('x')+'</i></button>':'')+
   '<div class="eyebrow">'+en+'</div><h1>'+title+'</h1>'+contents
 }
 picker(type){
  const g=this.g
  const choice=(action,label,desc,active)=>'<button class="choice '+(active?'active':'')+'" data-action="'+action+'"><strong>'+label+'</strong><span>'+desc+'</span></button>'
  if(type==='weather'){
   this.modal(type,'天气与时段','ATMOSPHERE','<div class="stack">'+Object.keys(names).map(k=>choice('weather-'+k,names[k],how[k],g.settings.weather===k)).join('')+'</div>')
  }else{
   this.modal(type,'操控模式','FLIGHT CONTROL','<div class="stack">'+choice('arcade','街机','自动回正 · 辅助悬停',!g.settings.acro)+choice('acro','专业 Acro','角速度控制 · 允许倒飞 · 积分 ×1.3',g.settings.acro)+'</div><p>专业模式下，W / S 控制俯仰，A / D 控制横滚，Q / E 控制偏航。空格增加推力，C 减小推力。松开摇杆会保持当前姿态。</p>')
  }
 }
 settings(tab=this.tab){
  this.tab=tab
  const s=this.g.settings
  const tabs='<div class="tabs">'+Object.entries({graphic:'画面',drive:'飞行',audio:'声音',keys:'按键'}).map(([k,v])=>'<button class="'+(k===tab?'active':'')+'" data-tab="'+k+'">'+v+'</button>').join('')+'</div>'
  let out=''
  if(tab==='graphic'){
   out='<label class="opt">画质<select data-opt="quality">'+Object.entries({auto:'自适应',high:'电影',low:'性能'}).map(([k,v])=>'<option value="'+k+'" '+(s.quality===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
   input('fov','视野角度',60,100,s.fov)+check('motion','高速运动模糊',s.motion)+check('stats','显示实时帧率',s.stats)+'<p>自适应画质随帧耗时调节分辨率。电影画质提高像素上限。性能模式关闭泛光，降低倒影更新频率。</p>'+button('full','切换全屏')
  }
  if(tab==='audio')out=input('master','主音量',0,100,s.master)+input('music','音乐音量',0,100,s.music)+check('mute','全部静音',s.mute)+'<p>原创曲目《锦江余像》 · 137 BPM<br>连击和最后十秒会引入新的鼓组与合成器声部。</p>'
  if(tab==='drive')out=check('assist','街机航向微调',s.assist)+check('ghost','挑战个人最佳幽灵',s.ghost)+check('third','默认追尾视角',s.third)+input('sensitivity','鼠标灵敏度',.4,2.4,s.sensitivity,.1)+'<p>街机模式下按住鼠标左键拖动可转向和升降。手柄左摇杆控制平移和升降，右摇杆控制转向和前进。专业模式采用双摇杆 Mode 2 布局。</p>'
  if(tab==='keys'){
   out='<div class="keygrid">'+Object.entries(labels).map(([k,v])=>'<button class="'+(this.binding===k?'active':'')+'" data-bind="'+k+'">'+v+'<kbd>'+(this.binding===k?'请按键':short(this.g.keys[k]))+'</kbd></button>').join('')+'</div><p>点击一项再按新键，重复按键会互换。Esc 暂停或返回。</p>'+button('defaults','还原默认按键')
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
  this.modal('pause','飞行暂停','PAUSED  /  '+names[f.weather],'<div class="stack">'+button('resume','继续飞行',true)+button('restart','重新起飞')+button('photo','摄影模式')+button('settings','设置')+button('menu','返回主菜单')+'</div>')
 }
 records(result=false){
  const g=this.g,rec=result?g.summary:g.record
  if(!rec){this.modal('record','个人最佳','PERSONAL BEST','<p>还没有飞行纪录。完成一次 70 秒竞速后，这里将保存你的成绩、航迹和精彩回放。</p>'+button('race','开始竞速',true));return}
  const items={'成功穿环':rec.passed,'精准穿环':rec.precise,'最高连击':rec.maxCombo,'隐藏光环':rec.secrets,'特技次数':rec.stunts,'碰撞次数':rec.crashes}
  const stats=Object.entries(items).map(([k,v])=>'<div><b>'+v+'</b>'+k+'</div>').join('')
  const desc=names[rec.weather]+' · '+(rec.acro?'专业 Acro':'街机模式')+' · '+rec.date
  const actions=result?button('restart','再飞一次',true)+button('replay','精彩回放')+button('menu','主菜单'):button('ghostRace','挑战幽灵',true)+button('bestReplay','精彩回放')
  this.modal(result?'result':'record',result?(g.newBest?'刷新个人最佳':'挑战完成'):'个人最佳',result?'FLIGHT REPORT':'PERSONAL BEST','<strong id="resultValue">'+numbers(rec.score)+'</strong><div class="stats">'+stats+'</div><canvas id="map" width="980" height="260"></canvas><p>'+desc+'</p><div class="btns">'+actions+'</div>',!result)
  this.map(rec.trail)
 }
 map(trail){
   const c=$('map').getContext('2d'),w=980,h=260
   c.strokeStyle='#b2d4f111';c.lineWidth=1
   for(let i=0;i<w;i+=40){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke()}
   const a=trail.map(p=>p[3]),b=trail.map(p=>p[1]),z0=Math.min(...a),z1=Math.max(...a),x0=Math.min(...b),x1=Math.max(...b)
   const scale=Math.min(880/Math.max(8,z1-z0),185/Math.max(8,x1-x0))
   const x=p=>w/2+((z1+z0)/2-p[3])*scale,y=p=>h/2+(p[1]-(x1+x0)/2)*scale
   c.lineWidth=4;c.lineCap='round'
   trail.forEach((p,i)=>{
    const prev=trail[i-1]
    if(prev&&Math.abs(prev[3]-p[3])<5&&Math.abs(prev[1]-p[1])<5){
     c.beginPath();c.moveTo(x(prev),y(prev));c.lineTo(x(p),y(p));c.strokeStyle=p[11]?'#ff9c27':'#55cfff';c.stroke()
    }
    if(!i||i===trail.length-1){c.beginPath();c.fillStyle=i?'#ffdb20':'#fff';c.arc(x(p),y(p),8,0,Math.PI*2);c.fill()}
   })
   c.font='bold 20px sans-serif';c.fillStyle='#aabbce';c.fillText('飞行轨迹',18,29)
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
   const area=f.p.x< -92?'天府街区':f.p.z< -740?'锦江 · 斜拉桥':f.p.z< -307?'锦江 · 九眼桥':'锦江 · 安顺廊桥'
   text('sector',area)
   $('hud').classList.toggle('explore',f.free)
   $('hud').classList.toggle('acro',f.acro)
   html('target',f.free?'<span>自由飞行</span>∞':'<span>下一光环</span>'+numbers(f.index+1,2)+' &nbsp; '+Math.round(f.guidance.p.distanceTo(f.p))+' m')
   const curved=[17,21,37,42].includes(f.index)
   const dist=f.target.p.distanceTo(f.p)
   const showTurn=!f.free&&curved&&dist<Math.max(46,f.speed*1.85)
   text('turnCue',showTurn?(f.speed>33?'↰  左转 · 松开油门':'↰  左转'):'')
   const ghost=g.world.shadow.root,mark=$('ghostLabel')
   mark.hidden=true
   const sample=g.world.ghostSample
   if(ghost.visible&&sample){
     const pos=vector.copy(ghost.position).applyMatrix4(g.world.cam.matrixWorldInverse)
     if(pos.z< -4&&pos.z> -195){
       pos.applyMatrix4(g.world.cam.projectionMatrix)
       if(Math.abs(pos.x)<.9&&Math.abs(pos.y)<.7){
         mark.hidden=false;mark.style.left=(50+50*pos.x)+'%';mark.style.top=(50-50*pos.y)+'%'
       }
     }
   }
   const delta=f.score-(sample?.[9]||0)
   text('delta',sample&&!f.free&&!f.tutorial?'个人最佳  '+(delta>=0?'+':'')+delta:'')
   const left=70-t,remain=f.free||f.tutorial?t:Math.max(0,left)
   const centis=Math.ceil(remain*100)
   html('time',f.free||f.tutorial?numbers(Math.floor(t/60),2)+':'+numbers(Math.floor(t%60),2):numbers(Math.floor(centis/100),2)+'<small>.'+numbers(centis%100,2)+'</small>')
   $('timeBar').style.setProperty('--value',(f.free||f.tutorial?100:Math.max(0,left/70*100))+'%')
   $('clock').classList.toggle('last',f.sprint)
   text('speed',numbers(Math.round(f.speed*3.6),3));text('height',f.p.y.toFixed(1));text('energy',Math.floor(f.energy))
   $('speedBar').style.setProperty('--value',clamp(f.speed/64*100,0,100)+'%')
   $('power').style.setProperty('--value',f.energy+'%')
   text('score',numbers(f.score));text('scoreLabel',f.free?'自由飞行':f.tutorial?'训练积分':'飞行积分')
   html('combo',f.combo||f.sprint?'<small>'+f.combo+' 连击</small> &nbsp; ×'+f.mult.toFixed(1):'')
   $('chain').style.transform='scaleX('+clamp(f.timer/4.3,0,1)+')'
   html('pov','<i>'+icon('eye')+'</i>'+(g.third?'追尾':'FPV')+' · '+(f.acro?'ACRO':'街机'))
   $('level').style.transform='rotate('+f.roll+'rad) translateY('+clamp(f.pitch*60,-34,34)+'px)'
   const cam=g.world.cam,p=vector.copy(f.guidance.p).applyMatrix4(cam.matrixWorldInverse)
   const angle=Math.atan2(p.x,p.y),behind=p.z>0
   p.applyMatrix4(cam.projectionMatrix)
   const arrow=$('arrow')
   arrow.hidden=f.free||(!behind&&Math.abs(p.x)<.56&&Math.abs(p.y)<.58)
   if(!arrow.hidden){
     const dx=behind?Math.sign(p.x||1)*-.8:clamp(p.x,-.79,.79),dy=behind?0:clamp(p.y,-.55,.55)
     arrow.style.left=(50+dx*50)+'%';arrow.style.top=(50-dy*50)+'%'
     arrow.style.transform='translate(-50%,-50%) rotate('+(behind?Math.sign(dx)*1.57:angle)+'rad)'
   }
   const help=f.acro?{forward:'俯仰',left:'横滚',west:'偏航',up:'油门',respawn:'复位'}:{forward:'前进',left:'转向',up:'上升',down:'下降',boost:'超频',roll:'翻滚'}
   html('help',t<8||g.mode==='count'?Object.entries(help).map(([k,v])=>'<span><kbd>'+short(keys[k])+(['left','west'].includes(k)?' '+short(keys[k==='left'?'right':'east']):'')+'</kbd>'+v+'</span>').join('')+'<span><kbd>Esc</kbd>暂停</span>':'')
   let lesson=''
   if(f.tutorial){
     const k=n=>short(keys[n])
     if(!f.passed)lesson='01 / 04　按住 '+k('forward')+' 前进，穿过黄色光环。'+k('left')+'、'+k('right')+' 修正航向。'
     else if(f.passed<3)lesson='02 / 04　用 '+k('up')+' 和 '+k('down')+' 调高度，穿过三个光环。紫色环通往隐藏航道。'
     else if(!g.trainedBoost)lesson='03 / 04　按住 '+k('boost')+' 消耗能量超频。精准穿环可补充能量。'
     else if(!f.stunts)lesson='04 / 04　速度超过 44 km/h 后按 '+k('roll')+' 完成一次翻滚。'
   }else if(f.free&&t<9)lesson=short(keys.photo)+' 摄影模式　·　'+short(keys.view)+' 切换视角　·　'+short(keys.hud)+' 隐藏仪表'
   else if((f.hit>.1||f.missed>0&&f.p.distanceTo(f.target.p)>128))lesson=short(keys.respawn)+' 回到航线'
   else if(f.sprint)lesson='最后十秒　·　积分 ×2'
   if(matchMedia('(any-pointer:coarse)').matches){
     if(f.tutorial)lesson=!f.passed?'右摇杆向上飞行，穿过黄色光环':f.passed<3?'左摇杆调整高度，通过三个光环':!g.trainedBoost?'按住超频按钮加速':'高速飞行时按翻滚'
     else if(f.free&&t<9)lesson='右杆前进和转向，左杆平移和升降'
     else if(f.hit>.1||f.missed>0&&f.p.distanceTo(f.target.p)>128)lesson='点按复位回到航线'
   }
   text('lesson',lesson)
 }
}
