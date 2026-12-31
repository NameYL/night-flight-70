import {cycleFlight,flightName} from './mode2.js'
import {startClock} from './atmosphere.js'
import {Vector3} from 'three'
import {courses,courseArea} from './courses.js'
import {places,pad,weatherIcons,names,medalNames,medalColors,medalScores} from './pilots.js'
import {byPilot} from './rivals.js'
import {tracks} from './score.js'
import {icon} from './icons.js'

const $=id=>document.getElementById(id)
const drawIcon=key=>'<i>'+icon(key)+'</i>'
export const sceneTile=n=>'<i class="sceneTile" style="--scenePos:'+(n%4)*(100/3)+'% '+Math.floor(n/4)*(100/(Math.ceil((places.length+4)/4)-1))+'%"></i>'
const tint=c=>'#'+c.color.toString(16).padStart(6,'0')
const difficulty=['','入门','进阶','专家']
const weather=Object.keys(names)
const btn=(key,label,cls='',attrs='')=>'<button data-action="desk-'+key+'" class="'+cls+'" '+attrs+'>'+label+'</button>'

// Rotating the plan puts north to the right. For multi-level routes the
// altitude profile retains the distinction between two overlapping choices.
export function routePlot(c,gate=0,inspect=false){
 const row=c.gates,all=c.allGates
 const min=v=>Math.min(...all.map(p=>p.p[v])),max=v=>Math.max(...all.map(p=>p.p[v]))
 const z=min('z'),x=min('x'),y=min('y'),length=max('z')-z,width=max('x')-x,height=max('y')-y
 const f=Math.min(456/length,110/width)
 const point=p=>[246+(z+length/2-p.z)*f,76+(p.x-x-width/2)*f]
 const chart=g=>[17+(row[g.i].progress/c.length)*456,196-(g.p.y-y)*34/height]
 const poly=(pts,style,extras='')=>'<polyline points="'+pts.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')+'" fill="none" stroke="'+style+'" stroke-width="2.8" '+extras+'/>'
 const dot=(v,r,color)=>'<circle cx="'+v[0]+'" cy="'+v[1]+'" r="'+r+'" fill="'+color+'"/>'
 const main=tint(c)
 let html='<svg viewBox="0 0 492 213" class="routePlot" role="img" aria-label="航线俯视图和高度变化">'
 const line=row.map(g=>point(g.p))
 const profile=row.map(chart)
 for(let i=0;i<=11;i++)html+='<path d="M'+(17+i*41)+' 12v188" stroke="#bce8ff16"/>'
 for(const level of [25,75,125,163,196])html+='<path d="M17 '+level+'h456" stroke="#bce8ff16"/>'
 const strip=point({x:0,z}),river=strip[1],bank=51*f
 if(!c.campus&&river>0&&river<145)html+='<path d="M17 '+Math.max(0,river-bank)+'H473V'+Math.min(142,river+bank)+'H17Z" fill="#6ae5ff15"/>'
 html+=poly([...line,line[0]],main)
 html+='<path d="M17 197 L'+profile.map(p=>p.join(' ')).join(' L')+' L473 '+profile[0][1]+' V197Z" fill="'+main+'" fill-opacity=".11"/>'
 html+=poly([...profile,[473,profile[0][1]]],main)
 for(const g of row){
   if(c.splits.includes(g.i))html+=dot(line[g.i],4,'white')
   const other=c.choices[g.i][1]
   if(other){
     const n=c.choices[g.i+1],p=c.choices[g.i-1]
     const branch=[p[1]||p[0],other,n[1]||n[0]]
     html+=poly(branch.map(h=>point(h.p)),'#e978ff')+dot(point(other.p),3.4,'#f98fff')
     html+=poly(branch.map(chart),'#ed85ff')+dot(chart(other),2.8,'#fc94ff')
   }
 }
 const pos=line[gate]
 html+=dot(line[0],6,main)+dot(pos,11,'#ffffff3a')+dot(pos,5.7,'white')+dot(profile[gate],5.1,'white')
 if(inspect)html+='<path d="M'+profile[gate][0]+' 152v51" stroke="white" stroke-dasharray="3 3"/>'
 html+='<g fill="#c5d9ef" font-size="13" font-weight="700" font-family="Arial"><text x="16" y="151">'+Math.round(y)+'–'+Math.round(max('y'))+' M</text><text x="448" y="151">N →</text></g>'
 return html+'</svg>'
}
export class Desk{
  constructor(game){
    this.g=game;this.el=$('desk')
    this.v=new Vector3();this.index=0;this.gate=0;this.inspect=false
    this.el.addEventListener('input',e=>{
      if(e.target.id==='gateScrub')this.aim(+e.target.value)
    })
    this.el.addEventListener('keydown',e=>{
      if(e.target.id==='gateScrub'&&e.code==='Enter'){e.preventDefault();this.action('practice')}
    })
  }
  open(view){
    const g=this.g
    if(!this.el.hidden&&this.travel===(view==='travel'))return
    if(this.el.hidden)this.origin=g.mode
    this.travel=view==='travel'
    this.list=this.travel?places:courses
    const seen=g.log.book.stamps
    const item=this.travel?(places.find(p=>p.id===g.pin?.id)||places.find(p=>!seen.includes(p.id))||places.at(-1)):g.course
    this.weather=this.origin==='pause'?g.flight.weather:g.settings.weather
    this.stable=this.origin==='pause'?g.flight.stable:g.settings.stable
    this.acro=this.origin==='pause'?g.flight.acro:g.settings.acro
    g.set(view);this.select(this.list.indexOf(item),true)
  }
  select(n,keep=false){
    this.at=(n+this.list.length)%this.list.length
    this.course=this.travel?this.g.course:this.list[this.at]
    this.place=this.travel?this.list[this.at]:null
    this.sceneAt=this.g.world.t
    if(!keep&&!this.travel)this.weather=this.course.weather
    this.gate=this.index=0;this.inspect=false
    this.g.world.cine.setWeather(this.weather)
    this.g.sound.setTrack(this.g.musicFor(this.course.id))
    this.render()
  }
  exit(){
    const g=this.g
    if(this.origin==='pause'){
      g.set('pause');g.world.cine.setWeather(g.flight.weather)
      g.sound.setTrack(g.musicFor(g.flight.course.id))
      g.ui.pause()
    }else{g.set('menu');g.apply(false)}
  }
  aim(n){
    const c=this.course
    this.index=this.gate=Math.max(0,Math.min(n,c.gates.length-1))
    $('gateNo').textContent=pad(this.gate+1)+'  /  '+c.gates.length
    $('gateName').textContent=courseArea(c.id,this.gate)
    $('gateScrub').value=this.gate
    $('plot').innerHTML=routePlot(c,this.gate,true)
  }
  apply(){
    const g=this.g
    g.settings.course=this.course.id;g.settings.weather=this.weather;g.settings.acro=this.acro;g.settings.stable=this.stable
    g.apply()
  }
  action(key){
    const g=this.g
    if(key.startsWith('pick')){this.select(+key.slice(4));return}
    switch(key){
     case 'prev':this.select(this.at-1);break
     case 'next':this.select(this.at+1);break
     case 'inspect':this.inspect=!this.inspect;this.index=this.gate=0;this.render();break
     case 'weather':
       this.weather=weather[(weather.indexOf(this.weather)+1)%weather.length]
       g.world.cine.setWeather(this.weather);this.render();break
     case 'control':cycleFlight(this);this.render();break
     case 'save':this.apply();g.set('menu');g.ui.toast('已选择「'+this.course.name+'」');break
     case 'race':this.apply();g.start('race');break
     case 'practice':this.apply();g.start('practice',{gate:this.gate});break
     case 'visit':
       if(this.origin==='pause'&&g.flight.free){
         if(g.flight.weather!==this.weather){
           g.flight.weather=this.weather
           startClock(g.flight,!!g.flight.clock)
         }
         g.flight.acro=this.acro;g.flight.stable=this.stable
         g.resume();g.visit(this.place)
       }else{
         g.start('free',{place:this.place,weather:this.weather,acro:this.acro,stable:this.stable})
       }
       break
     case 'left':this.aim(this.gate-1);break
     case 'right':this.aim(this.gate+1);break
    }
  }
  key(code){
    const d={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1}[code]
    if(d){if(this.inspect)this.aim(this.gate+d);else this.select(this.at+d)}
    if(code==='Enter'||code==='Space')this.action(this.travel?'visit':this.inspect?'practice':'race')
    if(code==='KeyR'&&!this.travel&&!this.inspect)this.g.action('rivals')
    if(code==='KeyW')this.action('weather')
    if(code==='KeyC')this.action('control')
    if(code==='KeyM'&&!this.travel)this.action('save')
    if(code==='KeyP'&&!this.travel)this.action('inspect')
  }
  render(){
    const {g,place,at,course:c,travel,inspect,list}=this
    const stamps=g.log.book.stamps
    const offset=4*Math.floor(at/4)
    const rec=g.log.records[c.id]
    const title=(place||c).name
    const ink=travel?'#ffdb20':tint(c)
    this.el.style.setProperty('--route',ink)
    this.el.classList.toggle('tour',travel)
    this.el.classList.toggle('inspect',inspect)
    const score=rec?.score||0
    let rail=''
    for(let i=offset;i<offset+4;i++){
      const item=list[i],medal=g.log.book.medals[item.id]
      const small=travel?(stamps.includes(item.id)?'已收集':item.area):difficulty[item.level]+'  ·  '+item.gates.length+' 环'
      const right=travel?(stamps.includes(item.id)?drawIcon('check'):''):medal?'<em style="color:'+medalColors[medal]+'">'+drawIcon('medal')+'</em>':''
      rail+=btn('pick'+i,sceneTile(i+(travel?4:0))+'<span class="sceneWords"><b>'+item.name+'</b><small>'+small+'</small></span>'+right,'scenePick','aria-pressed="'+(at===i)+'"')
    }
    const card=travel?'<div class="stampState">'+drawIcon(stamps.includes(place.id)?'check':'pin')+
      (stamps.includes(place.id)?'已收集 · 可再次游览':'尚未收集 · 飞到标记处获得印章')+'</div>':
      '<div id="plot">'+routePlot(c,this.gate,inspect)+'</div>'+
        (inspect?'<div id="scrubBox"><div><b id="gateName"></b><b id="gateNo"></b></div>'+btn('left',drawIcon('prev'),'','aria-label="上一环"')+'<input id="gateScrub" aria-label="练习起始光环" type="range" min="0" max="'+(c.gates.length-1)+'" step="1">'+btn('right',drawIcon('next'),'','aria-label="下一环"')+'</div>':
        '<div class="medals">'+medalScores(c).map((n,j)=>'<span title="'+medalNames[j+1]+'" class="'+(score>=n?'earned':'')+'" style="--medal:'+medalColors[j+1]+'">'+drawIcon('medal')+n+'</span>').join('')+'</div>')
    const meta=travel?place.area+'　·　'+stamps.length+' / '+list.length+' 枚印章':
        difficulty[c.level]+'　·　'+(c.length/1000).toFixed(2)+' 公里　·　'+c.gates.length+' 环　·　'+c.hidden.length+' 隐藏环'
    const opponent=g.settings.ghost?byPilot(g.settings.opponent)?.name||'个人最佳':'关闭'
    const opponentKey=!travel&&!inspect?'<button data-action="rivals" id="rivalPick" title="选择对手  R">'+drawIcon('radar')+'对手　'+opponent+drawIcon('down')+'</button>':''
    const play=travel?btn('visit','前往观景点'+drawIcon('flight'),'cta'):
       btn('inspect',drawIcon(inspect?'back':'aim')+(inspect?'退出练习预览':'分段练习'),'secondary')+
       btn(inspect?'practice':'race',(inspect?'开始练习':'开始竞速')+drawIcon('chevrons'),'cta')
    const tips=inspect?'从选定光环前起飞。无限时，可回溯 3 秒或减速重练。练习成绩不计入纪录。':(place||c).desc||c.brief
    const intro=travel?'CITY TOUR':c.en
    this.el.innerHTML='<header><button data-action="back">'+drawIcon('back')+'返回 <kbd>Esc</kbd></button>'+
      '<span class="deskTag">'+(travel?'城市漫游':'赛道选择')+'</span>'+
      (!travel?btn('save',drawIcon('check')+'设为当前赛道','saveCourse'):'<span class="deskCount">'+pad(at+1)+' / '+list.length+'</span>')+'</header>'+
      '<div id="deskInfo"><div class="deskKicker">'+pad(at+1)+'　/　'+intro+'</div><h2>'+title+'</h2><b class="courseMeta">'+meta+'</b>'+
       '<p>'+tips+'</p>'+card+'</div>'+
      '<div id="deskTools">'+(!travel?'<div class="deskPB">'+drawIcon('cup')+'个人最佳　<b>'+pad(score,6)+'</b></div>':'')+
       '<div class="deskWeather">'+opponentKey+btn('weather',drawIcon(weatherIcons[this.weather])+names[this.weather]+drawIcon('down'))+
       btn('control',drawIcon('pad')+flightName(this)+drawIcon('down'))+'</div>'+
       '<div class="deskRun">'+play+'</div></div>'+
      '<div id="deskRail">'+btn('prev',drawIcon('prev'),'pageBtn','aria-label="上一个"')+rail+btn('next',drawIcon('next'),'pageBtn','aria-label="下一个"')+'</div>'+
      '<div id="deskFoot"><span>'+drawIcon('music')+'赛道配乐　'+tracks[g.musicFor(c.id)]+'</span>'+
      (travel?'<span class="tourPage">'+(1+Math.floor(at/4))+' / '+Math.ceil(list.length/4)+'</span>':'<span class="deskGuide">←  →　选择　　R　对手　　P　练习　　↵　起飞</span>')+'</div>'
    if(inspect)this.aim(this.gate)
  }
}
