import {transferPanel} from './archive.js'
import {challengeTabs} from './club.js'
import {icon} from './icons.js'
import {courseById,courses} from './courses.js'
import {sceneTile,routePlot} from './desk.js'
import {medalOf,medalColors,medalNames,pad,names,rating,dailyFlight,places,badges} from './pilots.js'
import {formats} from './flight.js'
import {skinById} from './skins.js'

const $=id=>document.getElementById(id)
const ico=k=>'<i>'+icon(k)+'</i>'
const btn=(id,label,cls='secondary')=>'<button data-action="'+id+'" class="'+cls+'">'+label+'</button>'
const tabs=(prefix,list,at)=>'<div class="tabs">'+Object.entries(list).map(([k,v])=>btn(prefix+k,v,k===at?'active':'')).join('')+'</div>'
const line=(label,num)=>'<div class="value"><b>'+num+'</b><span>'+label+'</span></div>'
const values=list=>'<div class="values">'+list.map(([a,b])=>line(a,b)).join('')+'</div>'
const notice=(text,icon='check')=>'<div class="noteBar">'+ico(icon)+text+'</div>'
const miniBar=(a,b)=>'<div class="thinBar"><i style="width:'+Math.round(Math.min(1,a/b)*100)+'%"></i></div>'
const tag=(c,weather,acro,stable)=>c.name+'　·　'+names[weather]+'　·　'+(acro?'专业 Acro':stable?'美国手':'街机')
const stageBanner=(c,sub,heading=c.name)=>'<div class="banner">'+(c.campus?'<div class="courseSketch">'+routePlot(c)+'</div>':sceneTile(courses.indexOf(c)))+'<div><small>'+sub+'</small><b>'+heading+'</b></div></div>'
const seconds=t=>Math.floor(t)+'.'+pad(Math.floor(t*100)%100)
const points=n=>(n>=0?'+':'')+n
export class Journal{
 daily(){
   const g=this.g,q=dailyFlight(),d=g.log.book.daily
   const today=d?.date===q.date?d:null
   const c=q.course,done=today?.complete
   this.modal('daily','挑战中心','DAILY　/　'+q.date,challengeTabs('daily')+
     stageBanner(c,(g.settings.stable?'美国手':'街机模式')+'　·　'+names[q.weather]+'　·　70 秒')+
     '<div class="dailyGoal"><b>'+q.goal+'</b><strong>'+(done?'已完成':(today?.progress||0)+' / '+q.amount)+'</strong></div>'+
     miniBar(today?.progress||0,q.amount)+
     '<p>今天最好的单局成绩　<b>'+pad(today?.score||0,6)+'</b><br>每晚零点按成都时间更新。首次达标获得 120 XP，可重复挑战。'+(q.metric==='inverted'?'<br>在光环前提前翻滚，机腹朝上时穿环。':'')+'</p>'+
     '<div class="btns">'+btn('flyDaily',(done?'再飞一次':'接受挑战')+ico('chevrons'),'cta')+'</div>')
 }
 career(tab='log'){
   const g=this.g,b=g.log.book,rank=rating(b.xp)
   let out='<div class="pilotHeader"><div><strong>LV. '+pad(rank.level)+'</strong><b>'+rank.title+'</b></div><small>'+b.xp+' / '+rank.end+' XP</small></div>'+miniBar(b.xp-rank.start,rank.end-rank.start)+
     tabs('log-',{log:'飞行日志',badges:'勋章 '+b.badges.length+'/'+badges.length,places:'印章 '+b.stamps.length+'/'+places.length,transfer:'存档'},tab)
   if(tab==='log'){
     out+=values([['竞速次数',b.races],['累计穿环',b.passed],['每日挑战',b.days+' 天']])
     out+='<div class="league">'+courses.map((c,i)=>{
       const rec=g.log.records[c.id],m=b.medals[c.id]
       return '<div>'+sceneTile(i)+'<b>'+c.name+'</b><small style="color:'+medalColors[m]+'">'+(m?ico('medal')+medalNames[m]:'未获奖牌')+'</small><strong>'+pad(rec?.score||0,6)+'</strong></div>'
     }).join('')+'</div>'
     if(b.history.length){
       out+='<div class="logFoot"><span>最近 '+b.history.length+' 场</span><b>竞速里程　'+(b.distance/1000).toFixed(2)+' km</b></div>'
       const history=[...b.history].reverse(),max=Math.max(1,...history.map(h=>h.score))
       out+='<div class="chart">'+history.map(h=>'<i title="'+courseById(h.course).name+' '+h.score+'" style="height:'+Math.max(5,Math.round(h.score/max*100))+'%"></i>').join('')+'</div>'
     }
     out+='<div class="btns">'+btn('importGhost',ico('upload')+'载入好友幽灵')+btn('courses','选择赛道','cta')+'</div>'
   }
   if(tab==='transfer')out+=transferPanel(g)
   if(tab==='badges'){
     out+='<div class="badgeGrid">'+badges.map(item=>{
       const has=b.badges.includes(item.id)
       return '<div class="'+(has?'got':'')+'">'+ico(item.icon)+'<span><b>'+item.name+'</b><small>'+item.desc+'</small></span>'+(has?ico('check'):'')+'</div>'
     }).join('')+'</div>'
   }
   if(tab==='places'){
     out+='<div class="album">'+places.map(p=>'<div class="'+(b.stamps.includes(p.id)?'got':'')+'">'+sceneTile(p.index+4)+'<b>'+p.name+'</b>'+ico(b.stamps.includes(p.id)?'check':'pin')+'</div>').join('')+'</div>'+
       '<div class="btns">'+btn('travel','城市漫游　收集印章 '+ico('flight'),'cta')+'</div>'
   }
   this.modal('career','飞行档案','PILOT LOG',out)
 }
 invite(rec){
   const c=courseById(rec.course)
   const typ=rec.trail?'好友幽灵':'好友挑战'
   this.modal('invite',typ,'RIVAL　/　70 S',stageBanner(c,tag(c,rec.weather,rec.acro,rec.stable).split('　·　').slice(1).join('　·　'))+
     '<strong class="goalScore">'+pad(rec.score,6)+'</strong>'+
     '<p>用相同条件挑战这次成绩。'+(rec.trail?'导入的飞行只用于回放和同场对照，不会改写你的个人纪录。':'链接只包含目标分数和飞行条件。')+'</p>'+
     '<div class="btns">'+btn('duel','挑战 '+typ,'cta')+(rec.trail?btn('guestReplay','观看回放'):btn('back','稍后再说'))+'</div>')
 }
 share(fallback){
   const r=this.g.display,c=courseById(r.course)
   if(c.campus){
     this.modal('share','分享交大航线','LOCAL FLIGHT　/　70 S',
       stageBanner(c,tag(c,r.weather,r.acro,r.stable),pad(r.score,6)+' 分')+
       '<div class="stack">'+btn('exportGhost',ico('save')+'导出好友航迹 · .nf70','cta')+
       (this.g.clipRoom.supported?btn('movie-share',ico('video')+'导出飞行视频'):'')+'</div>'+
       '<p>把单次航迹发给使用同版本的好友。对方从「飞行档案」载入即可回放或挑战，不需要同时在线。</p>')
     return
   }
   this.modal('share','分享这次飞行','FLIGHT CARD',stageBanner(c,c.name+'　·　'+names[r.weather],pad(r.score,6)+' 分')+
     '<div class="stack">'+btn('poster',ico('camera')+'生成成绩海报','cta')+
     (this.g.clipRoom.supported&&r.trail?.length?btn('movie-share',ico('video')+'导出飞行视频'):'')+(r.stable?'':btn('copyLink',ico('link')+'复制挑战链接'))+btn('exportGhost',ico('save')+'导出幽灵航迹')+'</div>'+
     (fallback?'<textarea id="shareText" readonly aria-label="复制挑战链接"></textarea>':'')+
     '<p>'+(r.stable?'美国手飞行可导出 .nf70 文件，发给使用同版本的好友。':'链接带有赛道、天气、模式与目标分数。')+'好友可在飞行档案载入 .nf70 文件，和你的幽灵一起飞。</p>')
   if(fallback){$('shareText').value=fallback;$('shareText').select()}
 }
 poster(blob){
   this.modal('poster','成绩海报','FLIGHT CARD',
     '<img id="scoreCard" alt="本场成绩海报"><div class="btns">'+btn('postDownload',ico('save')+'保存图片','cta')+btn('back','返回')+'</div>')
   this.cardURL=URL.createObjectURL(blob)
   $('scoreCard').src=this.cardURL
 }
 records(result=false,tab='summary'){
   const g=this.g,rec=result?g.summary:g.record
   if(!rec){
     this.modal('record','个人最佳','PERSONAL BEST',stageBanner(g.course,'等待首航')+
       '<p>完成这条航线的 70 秒竞速后，这里会保存你的最高分、飞行轨迹和全程回放。</p>'+
       '<div class="btns">'+btn('race','开始竞速','cta')+btn('importGhost','载入好友幽灵')+'</div>')
     return
   }
   const c=result&&g.flight.course.custom?g.flight.course:courseById(rec.course),m=medalOf(c,rec.score)
   const reward=result?g.reward:null,previous=reward?.prior
   const title=c.custom?(g.newBest?'工坊航线新纪录':'工坊挑战完成'):result?(g.newBest?'刷新个人最佳':'挑战完成'):'个人最佳'
   const description=tag(c,rec.weather,rec.acro,rec.stable).replaceAll('　·　',' · ')+' · '+skinById(rec.skin).name
   const summary='<div class="flightSummary"><div><strong id="resultValue">'+pad(rec.score,6)+'</strong><small>'+description+'</small></div>'+
     '<div class="winner" style="color:'+medalColors[m]+'">'+ico('medal')+'<b>'+medalNames[m]+'</b></div></div>'
   let achievement=''
   if(result){
     const feedback=[]
     if(c.custom&&g.params.goal)feedback.push((rec.score>g.params.goal?'胜过好友　':'对比好友　')+points(rec.score-g.params.goal))
     if(reward.cup?.conflict)feedback.push('另一个页面已推进杯赛　·　本局只记个人成绩')
     else if(reward.cup)feedback.push('锦城杯第 '+(g.params.stage+1)+' 站　排名 '+reward.cup.rank+'　+'+reward.cup.points+' 积分')
     else if(g.rival?.rival)feedback.push((rec.defeated?'胜过':'对阵')+g.rival.rival.name+' '+points(rec.score-g.rival.score))
     if(g.daily)feedback.push(g.daily.pass(rec)?'每日目标达成':'每日目标　'+g.daily.progress(rec)+' / '+g.daily.amount)
     if(g.challenge)feedback.push((rec.score>g.challenge.score?'挑战成功　':'距目标　')+points(rec.score-g.challenge.score))
     if(previous)feedback.push('对比原纪录 '+points(rec.score-previous.score))
     if(reward.xp)feedback.push('+'+reward.xp+' XP')
     if(reward.trophy)feedback.push('解锁典藏「'+reward.trophy.name+'」')
     if(reward.unlock?.length)feedback.push('解锁光迹「'+reward.unlock[0].name+'」')
     else if(reward.added.length)feedback.push('新获 '+reward.added[0].name+(reward.added.length>1?' 等 '+reward.added.length+' 枚勋章':' 勋章'))
     if(feedback.length)achievement=notice(feedback.join('　·　'),g.newBest?'cup':'flight')
   }else achievement='<div class="recordDate">纪录日期　'+rec.date+'</div>'
   let body=''
   if(tab==='summary'){
     body=values([['成功穿环',rec.passed],['精准穿环',rec.precise],['最高连击',rec.maxCombo],['隐藏光环',rec.secrets],['特技次数',rec.stunts],['碰撞次数',rec.crashes]])+
       '<canvas id="map" width="1000" height="210" aria-label="飞行轨迹"></canvas>'
   }
   if(tab==='detail'){
     const rows=rec.trail
     const total=rec.distance??rows.reduce((d,v,i)=>d+(i?v[8]*.005:0),0)
     const alt=rows.reduce((n,v)=>Math.max(n,v[2]),0)
     body=values([['极速 KM/H',Math.round(rec.peak*3.6)],['里程 KM',(total/1000).toFixed(2)],['最高点 M',Math.round(alt)],['穿环精度',Math.round(100*rec.precise/Math.max(rec.passed,1))+'%'],['最长连续精准',rec.bestStreak??'—'],['漏环',rec.missed??'—']])
     body+='<div class="splitTable"><div><b>分段</b><b>用时</b><b>累计分数</b><b>对比原纪录</b></div>'
     body+=rec.splits.map((s,i)=>{
       const against=previous?.splits.find(v=>v.index===s.index)
       return '<div><b>环 '+pad(s.index+1)+'</b><span>'+seconds(s.time)+' s</span><span>'+s.score+'</span><em>'+(against?points(s.score-against.score):'—')+'</em></div>'
     }).join('')
     body+='</div>'+(rec.splits.length?'':'<p>通过第 '+(c.splits[0]+1)+' 环后会记录首个分段。</p>')
   }
   if(tab==='points'){
     const sums={}
     for(const [,delta,type] of rec.marks)sums[type]=(sums[type]||0)+delta
     body='<div class="breakdown">'+Object.entries(sums).sort((a,b)=>b[1]-a[1]).map(([type,n])=>
       '<div><span>'+formats[type]+'</span>'+miniBar(n,rec.score)+'<b>'+n+'</b></div>').join('')+'</div>'
     if(!rec.marks.length)body='<p>穿过前方的黄色光环开始得分。精准命中内圈可以获得更高分数。</p>'
   }
   const actions=c.campus?btn('restart','再飞一次','cta')+btn('replay','全程回放')+btn('atlas-open','交大航线'):reward?.cup?btn(reward.cup.final?'cup-table':'cup-go',reward.cup.final?'赛季结算':'下一站','cta')+btn('replay','全程回放')+btn(reward.cup.final?'menu':'cup-table',reward.cup.final?'主菜单':'积分榜'):c.custom?btn('restart','再飞一次','cta')+btn('replay','全程回放')+btn('make-resume','回工坊'):result?btn('restart','再飞一次','cta')+btn('replay','全程回放')+btn('menu','主菜单'):
     btn('ghostRace','挑战幽灵','cta')+btn('bestReplay','全程回放')+btn('importGhost','载入幽灵')
   this.modal(result?'result':'record',title,result?'FLIGHT REPORT':'PERSONAL BEST',
     '<div class="sheetMain">'+summary+achievement+'</div><div class="sheetData">'+tabs('stats-',{summary:'本局数据',detail:'飞行分析',points:'得分构成'},tab)+body+'</div>'+
     '<div class="btns resultBtns">' +actions+btn(c.custom?'make-link':'share',ico(c.campus?'save':'link')+'分享')+'</div>',!result)
   if(tab==='summary')this.map(rec.trail)
 }
 map(trail){
   const ctx=$('map').getContext('2d'),w=1000,h=210
   ctx.strokeStyle='#b2d4f11a';ctx.lineWidth=1
   for(let i=0;i<w;i+=36){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,h);ctx.stroke()}
   const a=trail.map(p=>p[3]),b=trail.map(p=>p[1]),z0=Math.min(...a),z1=Math.max(...a),x0=Math.min(...b),x1=Math.max(...b)
   const scale=Math.min(906/Math.max(8,z1-z0),143/Math.max(8,x1-x0))
   const x=p=>w/2+((z1+z0)/2-p[3])*scale,y=p=>h/2+11+(p[1]-(x1+x0)/2)*scale
   ctx.lineWidth=4;ctx.lineCap='round'
   trail.forEach((p,i)=>{
    const prev=trail[i-1]
    if(prev&&Math.abs(prev[3]-p[3])<5&&Math.abs(prev[1]-p[1])<5){
     ctx.beginPath();ctx.moveTo(x(prev),y(prev));ctx.lineTo(x(p),y(p));ctx.strokeStyle=p[11]?'#ffb327':'#55cfff';ctx.stroke()
    }
   })
   for(const i of [0,trail.length-1]){
     const p=trail[i];ctx.beginPath();ctx.fillStyle=i?'#ffdb20':'#fff';ctx.arc(x(p),y(p),8,0,Math.PI*2);ctx.fill()
   }
   ctx.font='bold 21px sans-serif';ctx.fillStyle='#c3d6e9';ctx.fillText('飞行轨迹',18,30)
   ctx.fillStyle='#ffb327';ctx.fillText('━  超频',890,30)
 }
}
