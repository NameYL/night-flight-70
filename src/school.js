import {icon} from './icons.js'
import {short} from './inputs.js'
import {sceneTile} from './desk.js'
import {save,pad} from './pilots.js'
import {Vector3} from 'three'

const $=id=>document.getElementById(id)
const art=['荷灯初航','左岸捷径','云上翻滚']
const lessons=[
 ['basic',0,'美国手入门','穿环、超频和翻滚','右杆移动，左杆升降和转向，松杆悬停。'],
 ['shortcut',5,'隐藏航道','双紫环，高速穿桥','保持在左岸航线上。穿过两只紫环，入桥速度达到 83 km/h。'],
 ['acro',9,'专业 Acro','推力、偏航与横滚','在 220 米高的空域，用真实角速度控制完成一整圈横滚。']
].map(([id,tile,name,tagline,desc],i)=>({id,tile,name,tagline,desc,title:art[i],i}))
const button=(id,text,cls='secondary')=>'<button data-action="'+id+'" class="'+cls+'">'+text+'</button>'
const ico=k=>'<i>'+icon(k)+'</i>'
const angle=t=>Math.atan2(Math.sin(t),Math.cos(t))
const device=g=>g.controls.device==='pad'?'pad':g.controls.device==='touch'||matchMedia('(any-pointer:coarse)').matches?'touch':'keys'
const stickNames=g=>device(g)==='touch'&&g.settings.leftHand?['右杆','左杆']:['左杆','右杆']
const key=(g,k)=>short(g.keys[k])

export class School {
 constructor(g){this.g=g}
 menu(){
   const g=this.g,learned=g.log.book.learned
   const list=lessons.map(s=>{
      const done=learned.includes(s.id)
      return '<button data-action="school-'+s.id+'" class="lessonPick'+(done?' passed':'')+'"><span>'+sceneTile(s.tile)+'</span><div><small>0'+(s.i+1)+'　/　'+s.name+'</small><b>'+s.title+'</b><small>'+s.tagline+'</small></div>'+ico(done?'check':'next')+'</button>'
   }).join('')
   g.ui.modal('school','飞行学院','FLIGHT SCHOOL　/　'+learned.length+' OF 3',
     '<div class="lessonList">'+list+'</div><p>选一课自由练习，首次完成可得 60 XP。教学不计入竞速场次和个人纪录。</p>'+
     '<div class="btns">'+button('school-controls',ico('pad')+'操作手册')+button('school-scoring',ico('aim')+'计分规则')+'</div>')
 }
 manuals(page){
   const g=this.g,k=a=>key(g,a)
   const [left,right]=page==='touch'&&g.settings.leftHand?['右杆','左杆']:['左杆','右杆']
   const touch=page==='touch',pad=page==='pad'
   const pages={keys:'键鼠',pad:'手柄',touch:'触控',scoring:'得分'}
   const pair=(a,b)=>k(a)+' / '+k(b)
   const items=page==='scoring'?[
     ['穿过光环','基础 140 分，在半径 32% 范围内穿过环心可得 300 分。速度越快，奖励越高。'],
     ['隐藏捷径','紫环基础 520 分。部分岔路需要连续穿紫环才能完成捷径。'],
     ['连续得分','连续动作每次增加 0.2 倍，最高 4 倍。中断超过 4.3 秒、漏环或撞击会断连。'],
     ['贴地与擦楼','超过 68.4 km/h，在地表上方 0.5 至 2.75 米或距楼体不到 2.5 米处持续飞行。'],
     ['穿桥与特技','穿桥环速度超过 82.8 km/h 可加分。一键翻滚和筋斗消耗 12% 能量，完成时速度须超过 43.2 km/h。'],
     ['计分窗口','限时赛开局 4.3 秒内可计一次特技，每次穿环后 4.3 秒内最多计两次。碰撞、漏环或复位后，重新穿环才恢复特技、贴地与擦楼加分。'],
     ['最后十秒','所有得分翻倍，可与连击和专业模式 1.3 倍叠加。']
   ]:touch||pad?[
     ['美国手 FPV 云台',touch?'摇杆外上下滑动':'LT + 右杆上下'],['俯拍 / 回正',touch?'点按云台角度':'LT + 按下右摇杆'],
     ['美国手升降 / 转向',left+'上下 / 左右'],['美国手前后 / 横移',right+'上下 / 左右'],
     ['换档 / 悬停',pad?'按右摇杆 / 松杆':'点按速度档 / 松杆'],
     ['街机前进 / 转向',right+'上下 / 左右'],['街机升降 / 平移',left+'上下 / 左右'],
     ['专业俯仰 / 横滚',right+'上下 / 左右'],['专业油门 / 偏航',left+'上下 / 左右'],
     ['超频 / 航线复位',pad?'RT / A':'按住超频 / 点按复位'],
     ['翻滚 / 筋斗',pad?'X / RB':'点按翻滚 / 筋斗'],
     ['视角 / 摄影',pad?'Y / LB':'点按视角 / 暂停后选摄影'],
     ['定速 / 暂停',pad?'按下左摇杆 / Menu':'点按速度数字 / Ⅱ'],
     ['练习回溯 / 慢速',pad?'十字键左 / 右':'点按回溯 / 倍速']
   ]:[
     ['美国手横移 / 转向',pair('left','right')+'　/　'+pair('west','east')],['美国手换档 / 悬停',k('gear')+' / 松键'],
     ['前进或低头 / 刹车或抬头',pair('forward','back')],['街机转向 / 专业横滚',pair('left','right')],
     ['街机平移 / 专业偏航',pair('west','east')],['升高或加油 / 降低或减油',pair('up','down')],
     ['美国手 FPV 云台','滚轮俯仰 · '+k('gimbal')+' 俯拍 / 回正'],['鼠标按住拖动','左右转向 · 上下升降'],['超频 / 复位',pair('boost','respawn')],
     ['翻滚 / 筋斗',pair('roll','flip')],['视角 / 摄影',pair('view','photo')],
     ['定速 / 暂停',k('cruise')+' / Esc'],['练习回溯 / 慢速',pair('rewind','slower')],
     ['仪表 / 导航图',pair('hud','radar')],['漫游地图 / 重新起飞',pair('travel','restart')]
   ]
   g.ui.modal('manual','飞行手册','PILOT GUIDE',
     '<div class="tabs">'+Object.entries(pages).map(([id,name])=>button('school-'+id,name,page===id?'active':'')).join('')+
     '</div><div class="lessonRows '+(page==='scoring'?'points':'')+'">'+items.map(([name,v])=>'<div><b>'+name+'</b><span>'+v+'</span></div>').join('')+
     '</div><div class="btns">'+button('back',g.mode==='pause'?'返回暂停菜单':'返回飞行学院','cta')+'</div>')
 }
 action(id){
   const g=this.g
   if(id==='menu'){if(g.mode!=='menu')g.action('menu');this.menu();return}
   if(id==='graduate'){
     const acro=this.course.id==='acro'
     if(acro)g.start('practice',{course:'sky',acro:true,weather:'clear',gate:0})
     else g.start('race',{course:'classic',acro:false,stable:true,weather:'clear'})
     return
   }
   if(lessons.some(s=>s.id===id))g.start('training',{lesson:id})
   else this.manuals(id==='controls'?device(g):id)
 }
 setup(f,id){
   this.course=lessons.find(s=>s.id===id)||lessons[0]
   this.phase=0;this.angle=0;this.resetAt=0;this.startY=220;this.startYaw=0
   f.preferSecret=id==='shortcut'
   f.orientationOnly=id==='acro'
   if(f.orientationOnly){
     f.acro=true;f.course={...f.course,start:new Vector3(0,this.startY,70),yaw:0}
     f.respawn(true)
   }else if(f.preferSecret){
     f.checkpoint=f.course.gates[0]
     f.respawn(true)
     // Start on the extension of the two purple gates. There is no
     // automatic yaw on Mode 2, so pointing at just the first is not enough.
     const a=f.course.choices[1][1].p,b=f.course.choices[2][1].p
     f.p.copy(a).lerp(b,-.86);f.p.y=a.y
     f.yaw=Math.atan2(a.x-b.x,a.z-b.z)
     f.q.setFromAxisAngle(new Vector3(0,1,0),f.yaw)
     f.prev.copy(f.p)
   }
   this.resets=f.resets;this.lastTime=0
 }
 tick(f,dt){
   let done=false,advance=this.phase
   if(f.orientationOnly){
      // Integrate the body rate. YXZ Euler angles jump by 180° at vertical pitch.
      if(f.resets!==this.resets){
        this.resets=f.resets;this.angle=0;this.startYaw=f.yaw
      }
      if(f.p.y<115||f.p.y>295||Math.abs(f.p.x)>154||Math.abs(f.p.z-70)>245){
         f.respawn();this.g.ui.toast('已返回训练空域　·　继续当前步骤');return
      }
      if(this.phase===0&&f.p.y>=this.startY+5){advance++;this.startYaw=f.yaw}
      else if(this.phase===1&&Math.abs(angle(f.yaw-this.startYaw))>.55)advance++
      else if(this.phase===2&&f.pitch<-.18)advance++
      else if(this.phase===3){
        this.angle+=f.rate.z*dt
        done=Math.abs(this.angle)>=Math.PI*2-.08
      }
   }else if(f.preferSecret){
      done=f.secrets>=2&&f.bridgeCount>=1
      advance=f.secrets
      if(!done&&(f.index>1+f.secrets||f.secrets===2||f.crashes||f.resets)){
        if(!this.resetAt)this.resetAt=f.time+(f.resets?.01:1.15)
        if(f.time>=this.resetAt){
           this.g.start('training',{lesson:'shortcut'})
           this.g.ui.toast('再试一次　·　从左侧紫环进桥')
           return
        }
      }
   }else{
      if(f.passed>=3&&f.boost)this.g.trainedBoost=true
      advance=!f.passed?0:f.passed<3?1:!this.g.trainedBoost?2:3
      done=advance===3&&f.stunts>0
   }
   if(advance>this.phase){this.phase=advance;this.lastTime=f.time;this.g.sound.event('split')}
   if(done)this.finish()
 }
 finish(){
   const g=this.g,b=g.log.book,c=this.course
   g.log.sync()
   const first=!b.learned.includes(c.id)
   let saved=true
   if(first){b.learned.push(c.id);b.xp+=60;g.log.collect();saved=save('log',b);g.ui.sync()}
   g.sound.event('medal');g.controls.feedback('discover')
   g.set('training')
   const message=[
    '已完成穿环、超频和特技。试试锦江夜航，最后十秒的每个动作都能拿双倍积分。',
    '你已从安顺廊桥左侧高速穿过两只紫环。下一组隐藏捷径在九眼桥附近。',
    '已掌握推力、偏航、俯仰和连续横滚。前往双塔云端，用专业模式练习控制航向与高度。'
   ][c.i]
   g.ui.modal('training',c.title+'　完成','FLIGHT SCHOOL　/　'+pad(c.i+1),
     '<div class="banner">'+sceneTile(c.tile)+'<div><small>'+c.name+'</small><b>'+(first?'+60 XP':'复训通过')+'</b></div></div>'+
     '<p>'+message+(saved?'':' 本机空间不足，本次进度仅在当前页面有效。')+'</p><div class="btns">'+
     button('school-graduate',c.i===2?'Acro 分段练习':'开始美国手竞速','cta')+button('school-menu','选课')+button('menu','主菜单')+'</div>')
 }
 note(f){
    const g=this.g,d=device(g),k=n=>key(g,n)
    const [left,right]=stickNames(g)
    const keys=d==='keys',pad=d==='pad',i=this.phase
    const reset=keys?k('respawn'):pad?'A':'复位'
    if(f.orientationOnly){
      if(i===0)return (keys?'按住 '+k('up'):left+'上推')+' 增加推力，升到 225 米'
      if(i===1)return (keys?'按 '+k('west')+' 或 '+k('east'):left+'左右拨动')+' 偏航约 32°，松开保持姿态'
      if(i===2)return (keys?'轻按 '+k('forward'):right+'轻推向前')+' 低头 11°，松开继续前飞'
      return (keys?'按住 '+k('right'):right+'向右推到底')+' 完成横滚　'+Math.min(360,Math.round(Math.abs(this.angle)*180/Math.PI))+'° / 360°'
    }
    const lost=f.hit>.1||f.p.distanceTo(f.guidance.p)>138
    if(f.preferSecret){
       if(f.gear==='cine')return (keys?'按 '+k('gear'):pad?'按右摇杆':'点按柔和档')+' 切换到标准档，高速穿桥'
       if(this.resetAt)return f.secrets===2?'速度不够，进桥前加速':'保持在左岸，准备重新起飞'
       if(lost)return reset+'　复位后对准紫环'
       return i?'保持左侧，超过 83 km/h 穿过桥下紫环':(keys?'按住 '+k('forward'):right+'上推')+'　对准左岸紫环，沿紫线入桥'
    }
    if(lost)return '偏离航线时，按 '+reset+' 回到上一环'
    if(f.gear==='cine'&&i===3)return (keys?'按 '+k('gear'):pad?'按右摇杆':'点按柔和档')+' 切换到标准档再翻滚'
    if(!i)return (keys?'按住 '+k('forward')+' 前进，'+k('left')+' / '+k('right')+' 横移':right+'上推前进，左右横移')+'，穿过金色光环'
    if(i===1)return (keys?k('up')+' / '+k('down'):left+'上下')+' 调整高度　·　穿过三个金环　'+f.passed+' / 3'
    if(i===2)return '保持前进，同时按住 '+(keys?k('boost'):pad?'RT':'超频')+' 加速'
    return '保持前进，超过 44 km/h 后按 '+(keys?k('roll'):pad?'X':'翻滚')+' 完成翻滚'
 }
 hud(f){
   const c=this.course,n=f.preferSecret?2:4
   $('mission').textContent=c.title+'　'+Math.min(n,this.phase+1)+' / '+n
   if(f.orientationOnly){
      $('target').textContent='训练高度　'+Math.round(f.p.y)+' m'
      $('sector').textContent='锦江 · 空中训练场'
      $('turnCue').textContent='俯仰 '+Math.round(f.pitch*180/Math.PI)+'°　横滚 '+Math.round(f.roll*180/Math.PI)+'°'
   }
   $('lesson').textContent=this.note(f)
 }
}
