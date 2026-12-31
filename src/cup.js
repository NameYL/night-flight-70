import {scoreAt} from './flight.js'
import {courses} from './courses.js'
import {pilots} from './rivals.js'
import {read,save,names,pad} from './pilots.js'
import {challengeTabs} from './club.js'
import {sceneTile} from './desk.js'
import {icon} from './icons.js'

export const divisions=['新秀组','精英组','王牌组']
export const rounds=courses.map((course,i)=>({course,weather:['clear','rain','dusk','mist'][i]}))
export const stagePoints=[10,7,4,2]
const entrants=['你',...pilots.map(p=>p.name)]
const tones=['#ffdb20',...pilots.map(p=>'#'+p.accent.toString(16))]
const safeScore=n=>Number.isSafeInteger(n)&&n>=0&&n<=9999999
const correctTier=t=>Number.isInteger(t)&&t>=0&&t<divisions.length
export const validSeason=data=>data&&data.v===1&&correctTier(data.tier)&&Array.isArray(data.results)&&data.results.length<=rounds.length&&
 data.results.every(row=>Array.isArray(row)&&row.length===entrants.length&&row.every(safeScore))
const tally=(a,b)=>b.points-a.points||b.score-a.score
export function standings(results){
 const lines=entrants.map((name,i)=>{
   let points=0,score=0,last=0
   for(const scores of results){
     const ranking=scores.filter(x=>x>scores[i]).length
     last=stagePoints[ranking];points+=last;score+=scores[i]
   }
   return {name,i,score,points,last,color:tones[i]}
 })
 lines.sort(tally)
 for(let i=0;i<lines.length;i++)lines[i].rank=i&&tally(lines[i-1],lines[i])===0?lines[i-1].rank:i+1
 return lines
}
export function stageResult(scores){
 const rank=1+scores.slice(1).filter(x=>x>scores[0]).length
 return {rank,points:stagePoints[rank-1]}
}
const btn=(k,label,cls='secondary')=>'<button data-action="cup-'+k+'" class="'+cls+'">'+label+'</button>'
const ico=k=>'<i>'+icon(k)+'</i>'
const stage=(n,q,live,earned)=>{
 const label=earned?'第 '+stageResult(earned).rank+' 名':live?'下一站':names[q.weather]
 return '<div class="roundCard '+(live?'up':'')+'">'+sceneTile(n)+'<small>'+pad(n+1)+' ・ '+label+'</small><b>'+q.course.name+'</b></div>'
}
const rankGuide=['约 3,000–14,000 分','约 8,000–38,000 分','约 40,000–136,000 分']
export class Cup{
 constructor(g){
   this.g=g
   const data=read('cup')
   this.state=validSeason(data)?data:{v:1,tier:0,results:[]}
   this.people=null
   this.saved=JSON.stringify(data)
   this.started=undefined
 }
 sync(){
   const stored=read('cup'),key=JSON.stringify(stored)
   if(this.saved===key)return false
   if(validSeason(stored))this.state=stored
   this.saved=key
   return true
 }
 persist(){
   const ok=save('cup',this.state)
   if(ok)this.saved=JSON.stringify(this.state)
   return ok
 }
 get n(){return this.state.results.length}
 get done(){return this.n===rounds.length}
 get tier(){return this.state.tier}
 get title(){return '锦城杯 · '+divisions[this.tier]}
 get table(){return standings(this.state.results)}
 get entry(){return this.table.find(row=>!row.i)}
 menu(){
   this.sync()
   const g=this.g,table=this.table,n=this.n,next=rounds[n],over=this.done
   const tier=divisions[this.tier],cupMedals=g.log.book.titles||[]
   const actions=n?(over?btn('present','查看奖杯')+btn('new','新赛季','cta'):btn('go','继续第 '+(n+1)+' 站'+ico('chevrons'),'cta')+btn('new','重新选组')):btn('go','出战锦城杯'+ico('flag'),'cta')
   const cards=rounds.map((q,i)=>stage(i,q,i===n,this.state.results[i])).join('')
   let head='<div class="pickTier">'+divisions.map((name,i)=>btn('tier'+i,(cupMedals.includes(i)?ico('cup'):'')+name,i===this.tier?'selected':'')).join('')+'</div>'
   let summary='<p>连续四站，对阵三名虚拟飞手。每站使用美国手或街机模式，天气固定，按名次获得 10、7、4、2 分。赛季积分相同时比较总得分。</p>'+
     '<p class="divisionNote">本组对手单站得分　'+rankGuide[this.tier]+'<br>赛后保存进度。首次夺冠可解锁冠军光迹。</p>'
   if(n){
      const my=this.entry
      head='<div class="cupLead"><span>'+ico(over?'cup':'flag')+' '+tier+(over?' · 完赛':'　'+n+' / 4 站')+'</span>'+
         '<b>'+(over?'总排名':'暂列')+'　第 '+my.rank+' 名</b></div>'
      summary='<div class="seasonTable"><div><small>排名</small><small>飞手</small><small>累计得分</small><small>上站</small><small>积分</small></div>'+
        table.map(q=>'<div class="'+(q.i?'':'ours')+'"><b>'+pad(q.rank)+'</b><span style="color:'+q.color+'">'+q.name+'</span><span>'+pad(q.score,6)+'</span><span>+'+q.last+'</span><strong>'+q.points+'</strong></div>').join('')+'</div>'
      if(over){
        const best=g.log.book.cupBests?.[this.tier]
        summary+='<p class="divisionNote">'+(my.rank===1?'总冠军　·　「鎏金冠冕」光迹已解锁':'完成四站　·　'+my.points+' 积分')+
          (best?'<br>本组最佳　'+best.points+' 积分　·　'+best.score+' 分':'')+'</p>'
      }
   }
   g.ui.modal('league',over?'锦城杯 · 赛季结算':'锦城杯','GRAND PRIX　/　'+(over?'FINAL':pad(n+1)+' OF 04'),
     challengeTabs('league')+'<div class="cupSetup">'+head+'<div class="cupRoute">'+cards+'</div></div><div class="cupBoard">'+summary+
     (next?'<div class="upNext">'+ico('route')+'下一站　'+next.course.name+'　·　'+names[next.weather]+'　·　70 秒</div>':'')+
     '<div class="btns">'+actions+'</div></div>')
 }
 present(){
   if(!this.done)return
   const g=this.g,standing=this.entry,panel=document.getElementById('ceremony')
   const {rank,points,score}=standing
   g.world.ceremonyAt=g.world.t;g.set('ceremony')
   g.world.cine.setWeather('clear')
   panel.style.setProperty('--trophy',['#ffda33','#cce7ff','#ffad77','#9affef'][rank-1])
   panel.innerHTML='<article><div class="awardTag">'+ico('cup')+this.title+'　/　四站完赛</div>'+
    '<h2>'+['锦城冠军','锦城亚军','锦城季军','全程完赛'][rank-1]+'</h2>'+
    '<span class="awardSubtitle">'+['CHAMPION','SECOND PLACE','THIRD PLACE','FINISHER'][rank-1]+'　 · 　NIGHT FLIGHT 70</span>'+
    '<div class="prize"><span><strong>'+pad(points)+'</strong> 赛季积分</span><span><strong>'+pad(score,6)+'</strong> 总分</span></div>'+
    '<p>'+(rank===1?'「鎏金冠冕」光迹已解锁，可前往机库装备。':'本届总排名第 '+rank+' 名　·　纪念奖杯已送达')+'</p>'+
    '<div class="btns"><button data-action="cupPicture" class="secondary">'+ico('camera')+'保存海报</button>'+btn('standings','赛季积分榜 '+ico('next'),'cta')+'</div></article>'
   g.sound.event(rank===1?'champion':'medal')
   g.controls.feedback('finish')
 }
 action(key){
   const g=this.g
   if(['tier0','tier1','tier2','clear','new','go'].includes(key)&&this.sync()){
     this.menu();g.ui.toast('其他页面有新赛程，已同步')
     return
   }
   if(key.startsWith('tier')){
     const t=Number(key.slice(4))
     if(!this.n&&correctTier(t)){this.state.tier=t;this.menu()}
     return
   }
   if(key==='present'||key==='table'&&this.done){this.present();return}
   if(key==='table'||key==='standings'){g.action('menu');this.menu();return}
   if(key==='new'&&!this.done){
     g.ui.modal('confirmCup','重新选择组别？','GRAND PRIX','<p>已完成 '+this.n+' 站，重新选择会清空本届锦城杯的积分。各赛道个人纪录和已获得的奖励会保留。</p>'+
     '<div class="btns"><button class="cta" data-action="league">继续本届</button>'+btn('clear','重新选择')+'</div>')
     return
   }
   if(key==='new'||key==='clear'){
     this.state.results=[]
     if(!this.persist())g.ui.toast('本机存储不可用')
     this.menu();return
   }
   if(key==='go'){
     if(this.done){this.action('table');return}
     const {course,weather}=rounds[this.n]
     this.started=this.saved
     this.people=pilots.map(p=>g.rivals.run(course,weather,p.id,this.tier))
     g.start('cup',{course:course.id,weather,acro:false,stage:this.n})
   }
 }
 live(score,t){
   const row=Math.max(0,Math.min(1399,Math.floor((t-1/120)*20+1e-6)))
   let place=1
   for(const entry of this.people)if(scoreAt(entry,t,entry.trail[row])>score)place++
   return place
 }
 complete(rec,stage){
   if(this.started!==undefined&&JSON.stringify(read('cup'))!==this.started){
     this.sync()
     return {conflict:true,final:this.done,saved:true,xp:0}
   }
   if(this.n!==stage||this.done||rounds[this.n].course.id!==rec.course)throw Error('杯赛站次与成绩不匹配')
   const scores=[rec.score,...this.people.map(p=>p.score)]
   this.state.results.push(scores)
   const b=this.g.log.book,me=this.entry
   let xp=0
   if(this.done){
     b.cupBests??={}
     const best=b.cupBests[this.tier]
     if(!best||tally(best,me)>0)b.cupBests[this.tier]={score:me.score,points:me.points}
     b.titles??=[]
     if(me.rank===1&&!b.titles.includes(this.tier)){
       b.titles.push(this.tier)
       xp=180*(this.tier+1);b.xp+=xp
     }
     b.cupFinishes=(b.cupFinishes||0)+1
   }
   return {...stageResult(scores),final:this.done,total:me.points,overall:me.rank,xp,saved:this.persist()}
 }
}
