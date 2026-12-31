import {Vector3} from 'three'
import {icon} from './icons.js'
import {names,weatherIcons,read,save,pad} from './pilots.js'
import {RouteMap} from './routeMap.js'
import {challengeTabs} from './club.js'
import {blueprints,cleanName,climates,copyPlan,compilePlan,snap,packPlan,unpackPlan,routeLink,maxRings,minRings} from './blueprint.js'

const $=id=>document.getElementById(id)
const ico=k=>'<i>'+icon(k)+'</i>'
const btn=(id,label,cls='',title='')=>'<button data-action="make-'+id+'" class="'+cls+'"'+(title?' aria-label="'+title+'" title="'+title+'"':'')+'>'+label+'</button>'
const fmt=n=>String(n).padStart(2,'0')
const hasCode=code=>{try{return !!unpackPlan(code)}catch{return false}}
const description=p=>p.points.length+' 环　·　'+names[p.weather]+'　·　'+(p.acro?'专业':'辅助')
const brief=(p,score=0)=>'<span><b>'+cleanName(p.name)+'</b><small>'+description(p)+'</small></span>'+(score?'<em>'+pad(score,6)+'</em>':'')+ico('next')
const titleRow=(text)=>'<div class="makerKicker">'+text+'</div>'
const maxPlans=12

function setup(){
 const adjust=(id,title,key,lo,hi)=>'<label class="slideLine"><span>'+title+'</span><input type="range" step=".5" id="gate'+id+'" aria-label="'+title+'" min="'+lo+'" max="'+hi+'"><output id="read'+id+'"></output></label>'
 return '<header>'+btn('exit',ico('back')+'工坊')+'<input type="text" id="draftName" aria-label="航线名称" autocomplete="off" spellcheck="false" maxlength="24"><span id="routeLength"></span><div>'+
   btn('undo','↶','','撤销')+btn('redo','↷','','重做')+btn('help','?','','编辑说明')+'</div></header>'+
   '<div id="routePanel"><canvas id="editorMap" aria-label="航线平面图，拖动光环编辑位置"></canvas><div class="chartTools">'+
      btn('fit',ico('aim'),'','整条航线')+btn('in','+','','放大')+btn('out','−','','缩小')+'</div></div>'+
   '<div id="gateView">'+btn('switch','三维预览','swapMap')+btn('weather','晴夜')+btn('control','街机')+'</div>'+
   '<div id="buildConsole"><div id="gateIndex">'+btn('prev',ico('prev'),'','上一环')+
     '<b id="gateLabel"></b>'+btn('next',ico('next'),'','下一环')+'<div>'+btn('add','＋ 插入')+btn('remove','删环')+'</div></div>'+
   adjust('Height','高度','y',4,315)+adjust('Radius','半径','r',3,11)+
   '<button id="gateIssue" data-action="make-error"></button><div id="composeActions">'+
   btn('save',ico('save')+'保存')+btn('link',ico('link')+'分享')+btn('race','起飞　70 s'+ico('chevrons'),'cta')+'</div></div>'
}

export class Workshop{
 constructor(g){
   this.g=g
   this.refreshStorage()
   addEventListener('storage',e=>{
     if(['nf70.routes','nf70.localRuns'].includes(e.key)){
       this.refreshStorage()
       if(g.ui?.dialog==='worklist')this.list()
       if(g.ui?.dialog==='erasePlan'){g.ui.close();this.list()}
     }
   })
   this.v=new Vector3();this.inspect=true
   this.el=$('maker');this.el.innerHTML=setup()
   this.chart=new RouteMap(this,$('editorMap'))
   // Keep an in-progress edit on reload, without sharing mutable state
   // between two open workbenches. Favourites remain in localStorage.
   try{
     const draft=JSON.parse(sessionStorage.getItem('nf70.draft'))
     if(draft&&hasCode(draft.code)){
       this.plan=unpackPlan(draft.code);this.original=hasCode(draft.original)?draft.original:null
       this.index=Number.isInteger(draft.index)&&draft.index>=0&&draft.index<this.plan.points.length?draft.index:0
       this.inviteCode=hasCode(draft.invite)?draft.invite:null
       this.targetScore=Number.isSafeInteger(draft.goal)&&draft.goal>0&&draft.goal<1e7?draft.goal:0
       this.past=[];this.future=[]
     }
   }catch{/* Session storage may be disabled in a private webview. */}
   addEventListener('pagehide',()=>{if(g.mode==='workshop'){name.blur();this.keepDraft()}})
   this.runs=new Map()
   const name=$('draftName')
   name.onfocus=()=>{this.editing=this.snapshot()}
   name.onblur=()=>{
     if(!this.editing)return
     const initial=this.editing;this.editing=null
     this.plan.name=cleanName(name.value)
     name.value=this.plan.name
     this.update();this.commit(initial)
   }
   name.onkeydown=e=>{if(e.key==='Enter')name.blur()}
   for(const [tag,index] of [['Height',1],['Radius',3]]){
     const el=$('gate'+tag)
     el.oninput=()=>{
       if(!this.slider)this.slider=this.snapshot()
       this.current[index]=snap(+el.value,index);this.update()
     }
     el.onchange=()=>{
       if(this.slider)this.commit(this.slider)
       this.slider=null
     }
   }
   addEventListener('resize',()=>{if(g.mode==='workshop')this.chart.resize()})
 }
 refreshStorage(){
   const routes=read('routes'),records=read('localRuns')
   this.codes=Array.isArray(routes)?routes.slice(0,maxPlans).filter(hasCode):[]
   this.scores=Array.isArray(records)?records.slice(0,48).filter(row=>Array.isArray(row)&&hasCode(row[0])&&Number.isSafeInteger(row[1])&&row[1]>=0&&row[1]<1e7):[]
 }
 get current(){return this.plan.points[this.index]}
 get gate(){return this.index}
 get code(){return packPlan(this.plan)}
 get target(){return this.inviteCode===this.code?this.targetScore:0}
 best(code){return this.scores.find(r=>r[0]===code)?.[1]||0}
 list(){
   const rows=this.codes.map((code,j)=>{
     const item=unpackPlan(code)
     return '<div>'+btn('saved'+j,brief(item,this.best(code)))+btn('drop'+j,ico('x'),'erase','删除航线')+'</div>'
   }).join('')
   const draft=this.plan?btn('resume',ico('route')+'继续编辑「'+cleanName(this.plan.name)+'」','secondary'):''
   const entries=blueprints.map((p,i)=>btn('sample'+i,'<strong>'+fmt(i+1)+'</strong>'+brief(p))).join('')
   this.g.ui.modal('worklist','航线工坊','COURSE BUILDER',challengeTabs('make-list')+
    '<p>从样板开始，拖动光环就能改线。编辑完成后发一个链接，朋友打开就能飞。</p>'+
    (draft?'<div class="btns">'+draft+'</div>':'')+
    (rows?titleRow('本机收藏　'+this.codes.length+' / '+maxPlans)+'<div class="routeShelf">'+rows+'</div>':'')+
    titleRow('样板航线')+'<div class="samples">'+entries+'</div>')
 }
 keepDraft(){
   if(!this.plan)return
   const data={code:this.code,original:this.original,index:this.index,invite:this.inviteCode,goal:this.targetScore}
   try{sessionStorage.setItem('nf70.draft',JSON.stringify(data))}catch{}
 }
 enter(p,score=0,confirmed=false){
   const g=this.g
   if(g.mode==='workshop')$('draftName').blur()
   const code=packPlan(p)
   if(!confirmed&&this.plan&&this.code!==code&&this.code!==this.original&&!this.codes.includes(this.code)){
     this.pending={p,score,list:g.ui.dialog==='worklist'}
     g.ui.modal('replacePlan','切换航线？','COURSE BUILDER',
       '<p>「'+this.plan.name+'」还有未收藏的改动。打开「'+cleanName(p.name)+'」会替换这份草稿。</p>'+
       '<div class="btns">'+btn('cancel','保留草稿','cta')+btn('replace','打开新航线','secondary')+'</div>')
     return
   }
   this.pending=null;this.original=code
   this.plan=copyPlan(p)
   this.inviteCode=score?this.code:null;this.targetScore=score
   this.index=0;this.past=[];this.future=[]
   this.g.set('workshop')
   this.show();this.keepDraft()
 }
 show(){
   this.el.classList.remove('fullPreview')
   this.g.world.fx.reset();this.g.world.cine.setWeather(this.plan.weather)
   this.g.sound.setTrack(this.g.musicFor('classic'))
   this.update()
   this.chart.resize();this.chart.fit()
 }
 exit(){
   this.g.action('menu');this.list()
 }
 restore(){
   this.g.action('menu')
   this.g.set('workshop');this.show()
 }
 snapshot(){return {plan:copyPlan(this.plan),index:this.index}}
 commit(s){
   if(!s||packPlan(s.plan)===this.code)return
   this.past.push(s);if(this.past.length>60)this.past.shift()
   this.future.length=0;this.controls();this.keepDraft()
 }
 change(fn){
   const before=this.snapshot()
   fn();this.commit(before);this.update()
 }
 revert(from,to){
   if(!from.length)return
   to.push(this.snapshot())
   const {plan,index}=from.pop()
   this.index=index;this.plan=plan
   this.g.world.cine.setWeather(plan.weather)
   this.update();this.chart.keepVisible();this.keepDraft()
 }
 pick(i,center=true){
   this.index=(i+this.plan.points.length)%this.plan.points.length
   this.labels();this.chart.draw()
   if(center)this.chart.keepVisible()
 }
 moveTo(x,z){
   this.current[0]=snap(x,0);this.current[2]=snap(z,2)
   this.update()
 }
 controls(){
   const blocked=this.problems?.size
   const states={undo:!this.past.length,redo:!this.future.length,add:this.plan.points.length>=maxRings,remove:this.plan.points.length<=minRings,race:blocked,link:blocked,save:blocked}
   for(const [k,v] of Object.entries(states))this.button(k).disabled=!!v
 }
 button(k){return this.el.querySelector('[data-action="make-'+k+'"]')}
 update(){
   const {course,problems,rims}=compilePlan(this.plan,this.g.world.grid)
   this.course=course;this.problems=problems;this.rims=rims
   this.controls();this.labels()
   this.chart.draw()
 }
 labels(){
   const {index,current:p,plan,course,problems}=this
   $('draftName').value=plan.name
   $('routeLength').textContent=(course.length/1000).toFixed(2)+' km'
   this.button('weather').innerHTML=ico(weatherIcons[plan.weather])+names[plan.weather]
   this.button('control').innerHTML=ico('pad')+(plan.acro?'Acro':this.g.settings.stable?'美国手':'街机')
   this.button('switch').textContent=this.el.classList.contains('fullPreview')?'回到地图':'三维预览'
   $('gateLabel').innerHTML=fmt(index+1)+' <small>/ '+fmt(plan.points.length)+'</small>'
   for(const [id,k] of [['Height',1],['Radius',3]]){
     $('gate'+id).value=p[k];$('read'+id).textContent=p[k]+' m'
   }
   const info=$('gateIssue'),warning=problems.get(index)||problems.values().next().value
   const personal=this.best(this.code)
   info.className=warning?'bad':this.rims.has(index)?'caution':''
   info.textContent=warning|| (this.rims.has(index)?'环边接近障碍　·　留意净空':
     this.target?'好友目标　'+this.target+' 分':personal?'本机最佳　'+personal+' 分':'路径畅通　·　拖动光环改线')
 }
 action(key){
   const g=this.g,ui=g.ui
   if(key.startsWith('sample')){this.enter(blueprints[+key.slice(6)]);return}
   if(key.startsWith('saved')){this.enter(unpackPlan(this.codes[+key.slice(5)]));return}
   if(key.startsWith('drop')){
     const i=+key.slice(4),name=unpackPlan(this.codes[i]).name
     ui.modal('erasePlan','移除这条航线？','COURSE BUILDER','<p>「'+name+'」将从本机收藏移除。已发出的分享链接仍能使用。</p>'+
        '<div class="btns">'+btn('list','取消','cta')+btn('erase'+i,'移除','secondary')+'</div>')
     return
   }
   if(key.startsWith('erase')){
     this.codes.splice(+key.slice(5),1)
     if(!save('routes',this.codes))ui.toast('本机空间不足，修改未保存')
     this.list();return
   }
   const i=this.index,p=this.plan
   switch(key){
    case 'cancel':{
      const fromList=this.pending?.list
      this.pending=null
      if(fromList)this.list()
      else ui.close()
      break
    }
    case 'replace':if(this.pending)this.enter(this.pending.p,this.pending.score,true);break
    case 'list':this.list();break
    case 'exit':case 'back':g.back();break
    case 'resume':this.restore();break
    case 'fit':this.chart.fit();break
    case 'in':case 'out':this.chart.zoom(key==='in'?1.5:1/1.5);this.chart.keepVisible();break
    case 'prev':case 'next':this.pick(i+(key==='prev'?-1:1));break
    case 'switch':this.el.classList.toggle('fullPreview');this.labels();break
    case 'weather':this.change(()=>p.weather=climates[(climates.indexOf(p.weather)+1)%climates.length]);g.world.cine.setWeather(p.weather);break
    case 'control':this.change(()=>p.acro=!p.acro);break
    case 'undo':this.revert(this.past,this.future);break
    case 'redo':this.revert(this.future,this.past);break
    case 'add':
      if(p.points.length>=maxRings)break
      this.change(()=>{
        const right=p.points[(i+1)%p.points.length]
        const inserted=this.current.map((v,j)=>snap((v+right[j])*.5,j))
        p.points.splice(i+1,0,inserted);this.index++
      })
      this.chart.keepVisible();break
    case 'remove':
      if(p.points.length<=minRings)break
      this.change(()=>{p.points.splice(i,1);this.index%=p.points.length})
      this.chart.keepVisible();break
    case 'error':
      if(this.problems.size)this.pick(this.problems.keys().next().value)
      else this.chart.centre(this.current)
      break
    case 'help':
      ui.modal('courseHelp','设计航线','COURSE BUILDER',
       '<p>点名称可以改名。地图上拖动圆点移动光环，拖动空地平移。滚轮或双指缩放，双击显示整条航线。数字 1 是起点，箭头表示飞行方向。</p>'+
       '<p>每圈 6 到 60 环，相邻光环水平相距 23 至 240 米。亮色建筑在当前环的高度挡路。点红字定位问题环，调整高度或位置后再起飞。</p>'+
       '<p>键盘用 Q / E 选环，方向键移动，按住 Shift 加大步幅。W / S 调高度，A / D 调半径，Z / Y 撤销或重做。工坊成绩和正式赛道分开保存。</p>'+
       '<div class="btns">'+btn('back','回到编辑','cta')+'</div>');break
    case 'save':
      if(this.problems.size)break
      this.refreshStorage()
      if(this.codes.includes(this.code)){ui.toast('这条航线已在本机收藏中');break}
      if(this.codes.length>=maxPlans){ui.toast('已存满 12 条航线，请先移除一条');break}
      this.codes.unshift(this.code)
      ui.toast(save('routes',this.codes)?'已收藏「'+p.name+'」':'存储不可用，仅在本次打开时保留')
      break
    case 'link':if(!this.problems.size)this.share(g.mode==='result'?g.summary.score:0);break
    case 'copy':this.copy();break
    case 'race':if(!this.problems.size)g.start('custom',{route:this.course,weather:p.weather,acro:p.acro,code:this.code,goal:this.target});break
   }
 }
 nudge(j,delta){
   this.change(()=>{this.current[j]=snap(this.current[j]+delta,j)})
   this.chart.keepVisible()
 }
 key(code,large=false){
   const command={KeyQ:'prev',KeyE:'next',KeyZ:'undo',KeyY:'redo',Insert:'add',Delete:'remove',Backspace:'remove',KeyF:'fit',Enter:'race',Space:'switch',KeyL:'link',KeyC:'control',KeyT:'weather'}
   if(command[code])this.action(command[code])
   const move={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[2,-1],ArrowDown:[2,1],KeyW:[1,1],KeyS:[1,-1],KeyA:[3,-.5],KeyD:[3,.5]}[code]
   if(move)this.nudge(move[0],move[1]*(large?5:1))
 }
 controller(i){
   const action={0:'race',2:'add',3:'remove',4:'prev',5:'next',8:'save',10:'undo',11:'link'}[i]
   if(action)this.action(action)
   if(i>=12&&i<=15)this.key(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'][i-12])
 }
 share(score){
   this.link=routeLink(this.plan,score)
   this.g.ui.modal('routeShare','分享航线','FLY TOGETHER','<p>「'+this.plan.name+'」　'+description(this.plan)+(score?'<br>挑战我的 '+score+' 分':'')+'</p>'+
    '<textarea id="shareText" readonly aria-label="航线分享链接"></textarea><p>复制到群里，好友打开就能试飞和改编。链接包含名称、环位与比赛条件，不会上传存档。</p>'+
    '<div class="btns">'+btn('copy',ico('link')+'复制链接','cta')+btn('back','返回','secondary')+'</div>')
   $('shareText').value=this.link
 }
 async copy(){
   const el=$('shareText')
   if(!el||this.g.ui.dialog!=='routeShare')return
   try{await navigator.clipboard.writeText(this.link);if(el.isConnected)this.g.ui.toast('已复制航线链接')}
   catch{if(el.isConnected){el.select();this.g.ui.toast('请复制选中的航线链接')}}
 }
 complete(rec,code){
   this.refreshStorage()
   const old=this.best(code),best=rec.score>old
   let saved=true
   if(best){
     this.scores=this.scores.filter(r=>r[0]!==code)
     this.scores.unshift([code,rec.score])
     // Keep saved routes and a small rolling window of unsaved experiments.
     if(this.scores.length>48){
       const k=this.scores.map(r=>this.codes.includes(r[0])).lastIndexOf(false)
       this.scores.splice(k,1)
     }
     saved=save('localRuns',this.scores)
     if(this.runs.size>=4)this.runs.delete(this.runs.keys().next().value)
     this.runs.set(code,rec)
   }
   return {best,saved,prior:old?{score:old,splits:[]}:null,added:[],xp:0}
 }
}
