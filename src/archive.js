// A portable career. Hardware settings, key bindings, pending cup rounds,
// and other tabs' unsaved drafts deliberately stay on the current device.
import {courses,campuses} from './courses.js'
import {cleanBook,mergeProgress,slot,campusSlot,hydrated,stampDate} from './pilots.js'
import {unpackPlan} from './blueprint.js'
import {download} from './studio.js'
import {icon} from './icons.js'
export const profileLimit=3*1024*1024
const bad=()=>{throw Error('存档不完整或版本无法识别')}
const safeItem=a=>a&&typeof a==='object'&&!Array.isArray(a)
const joinScores=(a,b)=>{
 const m=new Map(a)
 for(const [code,score] of b)m.set(code,Math.max(m.get(code)||0,score))
 return [...m]
}
const union=(a,b)=>[...new Set([...a,...b])]
const keyCount=records=>Object.values(records).filter(Boolean).length
const allStages=[...courses,...campuses]
const bestFor=(g,c)=>c.campus?g.atlas?.best(c):g.log.records[c.id]
export function makeArchive(g){
 const {log,workshop}=g
 for(const c of courses)log.sync(c.id)
 const records={}
 for(const c of allStages){
   const best=bestFor(g,c)
   if(best)records[c.id]=hydrated(best,c.id)
 }
 return JSON.stringify({format:'NF70-CAREER',version:1,book:cleanBook(log.book),records,routes:workshop.codes,scores:workshop.scores})
}
export function parseArchive(text){
 if(typeof text!=='string'||text.length>profileLimit)bad()
 const src=JSON.parse(text)
 if(src?.format!=='NF70-CAREER'||src.version!==1||!safeItem(src.book)||!safeItem(src.records)||
    !Array.isArray(src.routes)||src.routes.length>12||!Array.isArray(src.scores)||src.scores.length>48)bad()
 const records={},book=cleanBook(src.book)
 for(const c of allStages){
   const raw=src.records[c.id]
   if(raw==null)continue
   const replay=hydrated(raw,c.id)
   if(!replay||raw.course!==c.id)bad()
   records[c.id]=replay
   if(!c.campus)book.medals[c.id]=Math.max(book.medals[c.id],replay.medal)
 }
 for(const code of src.routes)unpackPlan(code)
 for(const row of src.scores){
   if(!Array.isArray(row)||row.length!==2||!Number.isSafeInteger(row[1])||row[1]<0||row[1]>9999999)bad()
   unpackPlan(row[0])
 }
 return {book,records,routes:src.routes,scores:src.scores}
}
export function combined(g,backup){
 const {log,workshop}=g
 for(const c of courses)log.sync(c.id)
 const changes={},routes=union(workshop.codes,backup.routes).slice(0,12)
 for(const c of allStages){
   const incoming=backup.records[c.id],mine=bestFor(g,c)
   if(incoming&&(!mine||incoming.score>mine.score))changes[c.id]=incoming
 }
 const scores=joinScores(workshop.scores,backup.scores)
 scores.sort((a,b)=>Number(routes.includes(b[0]))-Number(routes.includes(a[0])))
 return {changes,book:mergeProgress(log.book,backup.book),routes,scores:scores.slice(0,48)}
}
export function applyArchive(g,data){
 const {changes,book,routes,scores}=combined(g,data)
 const isCampus=id=>campuses.some(c=>c.id===id)
 const writes=[...Object.entries(changes).map(([id,rec])=>[isCampus(id)?campusSlot(id):slot(id),rec]),['routes',routes],['localRuns',scores],['log',book]]
 const journal=[]
 try{
   for(const [key,value] of writes){
     const full='nf70.'+key
     const before=localStorage.getItem(full),after=JSON.stringify(value)
     if(before===after)continue
     localStorage.setItem(full,after)
     journal.push({full,before,after})
   }
 }catch{
   // Roll back writes in reverse order on quota failures. Leave another
   // tab's later edits alone, even if the import was interrupted.
   for(const {full,before,after} of journal.reverse())try{
      if(localStorage.getItem(full)!==after)continue
      if(before===null)localStorage.removeItem(full)
      else localStorage.setItem(full,before)
   }catch{}
   return false
 }
 for(const [id,rec] of Object.entries(changes)){
   if(isCampus(id)){if(g.atlas)g.atlas.records[id]=rec}
   else g.log.records[id]=rec
 }
 Object.assign(g.log.book,book)
 g.workshop.codes=routes;g.workshop.scores=scores
 return true
}

const button=(id,key,label,cls)=>'<button data-action="archive-'+id+'" class="'+cls+'"><i>'+icon(key)+'</i>'+label+'</button>'
export function transferPanel(g){
 return '<div class="noteBar">'+allStages.filter(c=>bestFor(g,c)).length+' 条个人最佳航迹　·　'+g.workshop.codes.length+' 条工坊收藏</div>'+
    '<p>把飞行档案下载为文件，传到另一台设备，再从这里导入。文件含城市和交大航线的个人最佳和回放、勋章、印章、解锁进度、工坊收藏及得分。</p>'+
    '<div class="stack">'+button('out','save','导出我的存档','cta')+button('in','upload','导入本地存档','secondary')+'</div>'+
    '<p>存档仅放在你的设备上。比赛中的杯赛进度、设备设置、按键和未收藏的草稿留在本机。和好友约赛请使用成绩分享或幽灵文件。</p>'
}
export class Transfer{
 constructor(g){
   this.g=g;this.input=document.getElementById('careerFile')
   this.input.onchange=()=>this.receive()
 }
 action(key){
   const g=this.g
   if(g.mode!=='menu')return
   if(key==='in')this.input.click()
   if(key==='out'){
     const payload=makeArchive(g)
     download(new Blob([payload],{type:'application/json'}),'NightFlight70-'+stampDate()+'.nfprofile')
     g.ui.toast('已生成飞行存档　'+Math.ceil(payload.length/1024)+' KB')
   }
   if(key==='apply'&&this.pending&&g.ui.dialog==='transfer'){
     const ok=applyArchive(g,this.pending)
     g.ui.toast(ok?'存档已合并':'无法写入，请检查本地存储空间')
     this.pending=null
     g.ui.sync();g.ui.career('transfer')
   }
 }
 async receive(){
   const file=this.input.files?.[0],g=this.g
   this.input.value=''
   const prior=document.getElementById('card').firstElementChild
   if(!file||g.mode!=='menu')return
   try{
     if(file.size>profileLimit)bad()
     const data=parseArchive(await file.text())
     if(g.mode!=='menu'||!prior?.isConnected)return
     const mix=combined(g,data),upgrade=keyCount(mix.changes)
     const added=mix.routes.length-g.workshop.codes.length
     const extra=data.routes.some(code=>!mix.routes.includes(code))
     this.pending=data
     g.ui.modal('transfer','合并飞行档案','IMPORT　/　LOCAL PROFILE',
       '<div class="noteBar">新增或提升 '+upgrade+' 条个人最佳　·　新增 '+added+' 条收藏</div>'+
       '<p>合并后将保留 '+mix.book.xp+' XP、'+mix.book.badges.length+' 枚勋章与 '+mix.book.stamps.length+' 枚印章。每条航线保留较高成绩，累计数据取较大值，重复导入不会叠加经验。</p>'+
       (extra?'<p>本机收藏上限为 12 条，已有收藏优先，超出部分将跳过。</p>':'')+
       '<div class="btns">'+button('apply','check','确认合并','cta')+'<button class="secondary" data-action="back">取消</button></div>')
   }catch{if(prior?.isConnected)g.ui.toast('无法读取，请选择有效的 .nfprofile 存档')}
 }
}
