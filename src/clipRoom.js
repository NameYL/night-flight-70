import {icon} from './icons.js'
import {pad,names,areaAt} from './pilots.js'
import {download} from './studio.js'

// All rendering and encoding happens on the device. Only the replay framebuffer
// and our own Web Audio mix enter the stream. No screen, camera or microphone API.
const $=id=>document.getElementById(id)
const replayMinutes=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
const ico=k=>'<i>'+icon(k)+'</i>'
const btn=(id,txt,cls='secondary')=>'<button data-action="movie-'+id+'" class="'+cls+'">'+txt+'</button>'
const selector=(id,label,items,value)=>'<label>'+label+'<select id="movie-'+id+'">'+Object.entries(items).map(([k,v])=>'<option value="'+k+'" '+(k==value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
const variants=audio=>[
 'video/mp4;codecs=avc1.4D4028'+(audio?',mp4a.40.2':''),
 'video/mp4;codecs=avc1.42E01F'+(audio?',mp4a.40.2':''),
 'video/mp4','video/webm;codecs=vp9'+(audio?',opus':''),
 'video/webm;codecs=vp8'+(audio?',opus':''),'video/webm'
].filter(type=>!MediaRecorder.isTypeSupported||MediaRecorder.isTypeSupported(type))

export function dimensions(ratio,res){
 const short=res===1080?1080:720,long=short*16/9
 return ratio==='tall'?[short,long]:ratio==='square'?[short,short]:[long,short]
}
export function interval(r,segment){
 const start=r.start??0,end=r.finish??70,span=Math.min(end-start,({short:7,around:7,extended:15,race:70}[segment]||7))
 const center=segment==='around'?r.t:r.peak+3.5
 const from=Math.max(start,Math.min(end-span,center-span/2))
 return [from,from+span]
}

// One constant-size surface keeps the encoded stream stable across rotation
// changes. Text is drawn from game data instead of screen-capturing DOM.
function composite(room){
 const {g,canvas,ctx:c}=room,frame=g.world.movie,r=g.replay
 const {width:w,height:h}=canvas,s=Math.min(w,h)/720
 c.drawImage($('view'),0,0,w,h)
 if(room.opts.overlay==='none')return
 const W=w/s,H=h/s,west=39,east=W-39,top=W<H?65:36,bottom=H-(W<H?87:39)
 const gold='#ffdb20',white='#fff',ice='#cef8ff'
 c.save();c.scale(s,s)
 const fade=c.createLinearGradient(0,0,0,H)
 for(const [u,v] of [[0,'#040817ce'],[.23,'#04081700'],[.73,'#03081700'],[1,'#030817c9']])fade.addColorStop(u,v)
 c.fillStyle=fade;c.fillRect(0,0,W,H)
 const label=(x,y,value,size,color,align='left',skew=false,max=320)=>{
    c.save()
    c.translate(x,y)
    if(skew)c.transform(1,0,-.17,1,0,0)
    c.textAlign=align;c.fillStyle=color;c.shadowColor='#020918b0';c.shadowBlur=5*s
    c.font=(skew?'900 ':'700 ')+size+'px "Avenir Next", Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
    c.fillText(value,0,0,max);c.restore()
 }
 label(west,top+42,'夜航',44,white,'left',true,91)
 label(west+94,top+42,'70',52,gold,'left',true)
 label(west+4,top+65,'N I G H T   F L I G H T',15,white)
 const course=g.flight.course
 const location=course.campus?(course.id==='tangshan'?'唐 山':course.id==='emei'?'峨 眉':'成 都'):'成 都'
 label(east,top+28,r.rec.roam&&!course.campus?areaAt(frame.p):course.name,27,white,'right',false,Math.min(380,W-292))
 label(east,top+60,location+'   /   '+names[g.flight.weather],18,ice,'right')
 const kmh=Math.round(frame.speed*3.6)
 label(west-3,bottom-12,pad(kmh,3),58,white,'left',true,113)
 label(west+125,bottom-11,'KM/H',20,ice,'left',true)
 label(east,bottom-53,r.rec.roam?'飞行高度  /  M':(frame.combo>=2?frame.combo+' 连击    /    ':'')+'飞行得分',18,gold,'right')
 label(east,bottom-10,r.rec.roam?frame.p.y.toFixed(1):pad(frame.score||0,6),44,white,'right',true)
 c.fillStyle='#c8eeff47';c.fillRect(west,bottom+4,188,4)
 c.fillStyle=frame.boost?gold:'#7ff2ff'
 c.fillRect(west,bottom+4,188*Math.min(1,kmh/250),4)
 c.restore()
}

export class ClipRoom{
 constructor(game){
   this.g=game
   this.supported=!!(globalThis.MediaRecorder&&HTMLCanvasElement.prototype.captureStream)
   $('exportClip').hidden=!this.supported
   const background=()=>{if(this.session)this.cancel('录制已取消，请在前台完成导出')}
   addEventListener('blur',background)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)background()})
   $('view').addEventListener('webglcontextlost',background)
   addEventListener('pagehide',background)
 }
 action(id){
   if(id==='open')this.open()
   else if(id==='share'){
     const {g}=this
     const source=g.mode==='result'?'result':'record'
     if(!g.display?.trail?.length)return
     g.studio.watch(g.display,source,true)
     this.open()
   }
   else if(id==='start')this.start()
   else if(id==='save'&&this.blob)download(this.blob,this.filename)
   else if(id==='send'&&this.shareFile)navigator.share({files:[this.shareFile]}).catch(e=>{if(e.name!=='AbortError')this.g.ui.toast('分享未完成，可以先保存视频')})
   else if(id==='redo'){this.clearMovie();this.panel()}
   else if(id==='cancel')this.cancel()
 }
 open(){
   const {g}=this
   if(!g.replay||g.mode!=='replay'||this.active)return
   if(!this.supported){g.ui.toast('当前浏览器暂不支持视频导出');return}
   this.saved={...g.replay};this.active=true
   this.opts={ratio:innerWidth<innerHeight?'tall':'wide',segment:'short',res:'720',camera:this.saved.camera,overlay:'score',audio:g.sound.master?'mix':'silent'}
   this.canvas=document.createElement('canvas')
   this.ctx=this.canvas.getContext('2d',{alpha:false})
   $('replay').inert=true
   this.panel()
 }
 panel(){
   const {g,opts:o}=this
   g.replay.paused=true
   const span=Math.floor(this.saved.finish-this.saved.start+.001)
   const fields=[
    ['segment','片段',this.saved.rec.roam?{short:'最近 7 秒',around:'当前位置 · 7 秒',...(span>15?{extended:'最近 15 秒'}:{}),race:'全部 · '+span+' 秒'}:{short:'自动精选 · 7 秒',around:'当前位置 · 7 秒',extended:'高光延展 · 15 秒',race:'完整竞速 · 70 秒'}],
    ['camera','运镜',{director:'自动导播',fpv:'FPV 视角',chase:'第三人称',orbit:'环绕镜头',side:'跟随侧拍'}],
    ['ratio','画幅',{wide:'横屏 16∶9',tall:'竖屏 9∶16',square:'方形 1∶1'}],
    ['res','清晰度',{'720':'高清 720p','1080':'全高清 1080p'}],
    ['overlay','画面',{score:this.saved.rec.roam?'速度与高度':'速度与得分',none:'纯画面'}],
    ['audio','声音',g.sound.master&&g.sound.ctx?{mix:'游戏原声',silent:'静音'}:{silent:'静音'}]
   ]
   if(!g.sound.master||!g.sound.ctx)o.audio='silent'
   g.ui.modal('movie','导出视频','FLIGHT STUDIO',
     '<div class="movieGrid"><div class="movieStage" id="movieStage"></div><div class="movieFields">'+
     fields.map(([id,name,values])=>selector(id,name,values,o[id])).join('')+
     '</div></div><p id="movieDetails"></p><div class="btns">'+btn('start',ico('video')+'开始录制','cta')+btn('cancel','返回回放')+'</div>')
   $('movieStage').append(this.canvas)
   for(const [id] of fields)$('movie-'+id).onchange=e=>{
      o[id]=e.target.value
      this.preview()
   }
   this.preview()
 }
 get size(){return dimensions(this.opts.ratio,Number(this.opts.res))}
 preview(){
   const {g,canvas,opts:o,saved}=this
   const [w,h]=this.size,[from,to]=interval(saved,o.segment)
   const [type]=variants(o.audio==='mix')
   $('movieDetails').textContent=[replayMinutes(from-saved.start)+' – '+replayMinutes(to-saved.start+.001),w+' × '+h,'30 FPS',type?.startsWith('video/mp4')?'MP4':'WebM'].join('　·　')+'　·　约 '+Math.ceil(((o.res==='1080'?12000000:6800000)+(o.audio==='mix'?160000:0))*(to-from)/8/1048576)+' MB。录制需 '+Math.round(to-from)+' 秒，请保持在前台。'
   try{
     canvas.width=w;canvas.height=h
     Object.assign(g.replay,{camera:o.camera,from,to,full:to-from>8,rate:1,paused:true})
     g.world.cine.resize(w,h,true)
     g.studio.seek(o.segment==='around'?saved.t:from)
     g.draw(0);composite(this)
   }catch{this.cancel('无法预览，请稍后重试')}
   finally{g.world.cine.resize()}
 }
 start(){
   const {g,opts:o,canvas}=this
   if(!this.active||this.session||this.blob||g.ui.dialog!=='movie')return
   const s=this.session={parts:[],lastFrame:-1,frames:0}
   try{
     const audio=g.sound
     audio.unlock()
     const [w,h]=this.size
     g.world.cine.resize(w,h,true)
     g.studio.seek(g.replay.from)
     g.draw(0);composite(this)
     s.stream=canvas.captureStream(30)
     if(o.audio==='mix'&&audio.master&&audio.ctx?.createMediaStreamDestination){
       const c=audio.ctx,bus=s.bus=c.createGain(),destination=s.audio=c.createMediaStreamDestination()
       bus.gain.value=0
       audio.output.connect(bus);bus.connect(destination)
       for(const track of destination.stream.getAudioTracks())s.stream.addTrack(track)
     }
     for(const mimeType of variants(!!s.bus)){
       try{
         s.recorder=new MediaRecorder(s.stream,{mimeType,videoBitsPerSecond:o.res==='1080'?12000000:6800000,audioBitsPerSecond:160000})
         s.type=mimeType
         break
       }catch{}
     }
     if(!s.recorder)throw Error()
     s.recorder.ondataavailable=e=>{if(this.session===s&&e.data.size)s.parts.push(e.data)}
     s.recorder.onerror=()=>{if(this.session===s)this.cancel('编码失败，请换用其他浏览器')}
     s.recorder.onstop=()=>{if(this.session===s)this.finish(s)}
     $('encodeStage').append(canvas)
     g.ui.close();$('replay').hidden=true;$('encoding').hidden=false
     $('encodeProgress').value=0;$('encodeStatus').textContent='准备录制'
     s.recorder.start(1000)
     s.start=performance.now()
     s.duration=g.replay.to-g.replay.from
     if(s.bus){
        const at=audio.ctx.currentTime
        s.bus.gain.setValueAtTime(0,at).linearRampToValueAtTime(1,at+.12)
          .setValueAtTime(1,at+s.duration-.24).linearRampToValueAtTime(0,at+s.duration)
     }
     g.replay.paused=false
     s.timer=setTimeout(()=>{if(this.session===s)this.cancel('编码超时，请降低清晰度重试')},(s.duration+12)*1000)
   }catch{this.cancel('此浏览器无法录制，试试降低清晰度或静音')}
 }
 // The recorder follows wall time, so sample the replay on the same clock
 // even when one GPU frame takes longer than the physics catch-up budget.
 time(){return Math.max(0,(performance.now()-this.session.start)/1000)}
 frame(){
   const s=this.session
   if(!s||s.stopping)return
   try{
     const r=this.g.replay,t=r.t-r.from,frame=Math.floor(t*30)
     if(frame!==s.lastFrame){
       composite(this);s.lastFrame=frame;s.frames++
       $('encodeProgress').value=t/s.duration
       $('encodeStatus').textContent='录制中　'+t.toFixed(1)+' / '+Math.round(s.duration)+' 秒'
     }
     if(r.t>=r.to){
       s.stopping=true;r.paused=true;$('encodeStatus').textContent='正在封装视频'
       s.recorder.stop()
     }
   }catch{this.cancel('视频录制中断，未保存不完整文件')}
 }
 detach(s){
   this.session=null;clearTimeout(s.timer)
   if(s.recorder){
     s.recorder.ondataavailable=s.recorder.onstop=s.recorder.onerror=null
     if(s.recorder.state!=='inactive')try{s.recorder.stop()}catch{}
   }
   if(s.bus){this.g.sound.output.disconnect(s.bus);s.bus.disconnect()}
   for(const track of s.stream?.getTracks()||[])track.stop()
   for(const track of s.audio?.stream.getTracks()||[])track.stop()
   $('encoding').hidden=true;$('replay').hidden=false
   this.canvas.remove()
   this.g.world.cine.resize()
 }
 finish(s){
   const g=this.g
   if(!s.stopping||!s.parts.length||s.frames<3){this.cancel('视频未录制完成');return}
   const mp4=s.type.startsWith('video/mp4'),ext=mp4?'mp4':'webm'
   this.blob=new Blob(s.parts,{type:mp4?'video/mp4':'video/webm'})
   this.filename='夜航70-'+(g.replay.rec.roam?(g.flight.course.campus?g.flight.course.name+'-':'')+'漫游-'+Date.now():g.flight.course.name+'-'+g.replay.rec.score)+'.'+ext
   this.detach(s)
   if(g.sound.ctx){
     g.sound.output.gain.setTargetAtTime(0,g.sound.ctx.currentTime,.025)
     this.ducked=true
   }
   try{
     const file=new File([this.blob],this.filename,{type:this.blob.type})
     if(navigator.share&&navigator.canShare?.({files:[file]}))this.shareFile=file
   }catch{}
   const info=this.size.join(' × ')+'　·　'+ext.toUpperCase()+'　·　'+(this.blob.size/1048576).toFixed(1)+' MB'
   g.ui.modal('movieResult','视频已生成','FLIGHT STUDIO',
    '<video id="moviePreview" playsinline controls loop preload="metadata"></video><p>'+info+'</p><div class="btns">'+
    btn('save',ico('save')+'保存视频','cta')+(this.shareFile?btn('send','分享'):'')+btn('redo','重新剪辑')+btn('cancel','返回')+'</div>')
   this.url=URL.createObjectURL(this.blob)
   $('moviePreview').src=this.url
 }
 clearMovie(){
   const vid=$('moviePreview')
   if(vid){vid.pause();vid.removeAttribute('src');vid.load()}
   if(this.url)URL.revokeObjectURL(this.url)
   if(this.ducked){
      const a=this.g.sound
      a.setVolume(a.master,a.music);this.ducked=false
   }
   this.blob=this.url=this.shareFile=null
 }
 cancel(reason){
   const {g}=this
   if(!this.active)return
   if(this.session)this.detach(this.session)
   this.clearMovie()
   g.ui.close();$('replay').inert=false;$('replay').hidden=false
   g.replay=this.saved
   g.studio.seek(this.saved.t);g.studio.refresh()
   this.active=false;this.canvas=this.ctx=this.saved=null
   if(reason)g.ui.toast(reason)
 }
}
