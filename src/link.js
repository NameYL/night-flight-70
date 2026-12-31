import {roomCode} from './roomCode.js'
import {courseById} from './courses.js'
import {names,pad} from './pilots.js'
import {icon} from './icons.js'

const $=id=>document.getElementById(id)
const button=(act,label,primary=false)=>'<button data-action="net-'+act+'" class="'+(primary?'cta':'secondary')+'">'+label+'</button>'
const tracks=['classic','lantern','sky','undertow','xipu','emei','east','tangshan']
const endpoint=location.protocol==='http:'&&/^\/nf70\/[A-Za-z0-9_-]{24}\/$/.test(location.pathname)
const clock=()=>performance.now()/1000
// One outstanding request at a time. Only the room clock and opponent
// pose travel over the LAN; physics and input never wait on the network.
export class LinkRace{
 constructor(game){
   this.g=game
   this.active=false;this.playing=false;this.epoch=0
   addEventListener('pagehide',()=>this.close())
   if(endpoint)queueMicrotask(()=>this.open())
 }
 action(action){
   if(action==='join'){this.open();return}
   if(action==='leave'){this.leave();return}
   if(!this.active||!this.state)return
   if(action==='ready'){
     if(this.g.gpuLost||document.hidden)return
     this.pending={act:this.state.ready[this.state.index]?'cancel':'ready'}
   }
   if(action==='track'){
     this.pending={act:'track',track:tracks[(tracks.indexOf(this.state.track)+1)%tracks.length]}
   }
   this.wake()
 }
 open(){
   if(this.active||this.g.mode!=='menu')return
   if(!endpoint){
     this.g.ui.modal('netHelp','好友联飞','TWO PILOTS　/　LOCAL NETWORK',
       '<div class="netIntro"><b>01　电脑开房</b><p>解压桌面版，双击「局域网联飞.command」。Windows 用同名 .bat。房主需 Python 3.9+。</p>'+
       '<b>02　手机或电脑加入</b><p>连接同一个可信 Wi-Fi，两人扫码或打开开房窗口里的地址。第一位进入的飞手选赛道。</p>'+
       '<b>03　一起起飞</b><p>两人准备后统一倒计时，70 秒比拼积分。房间使用美国手，能穿过对方。关闭开房窗口即可结束分享。</p>'+
       '<b>异地好友</b><p>结算时点「分享」导出 .nf70 文件。朋友可用同版本载入航迹，随时和你比赛。</p></div>'+
       '<div class="btns"><button class="secondary" data-action="importGhost">载入好友幽灵</button>'+button('leave','知道了',true)+'</div>')
     return
   }
   this.epoch++
   this.token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
   this.active=true;this.failures=0;this.pending={act:'join'};this.state=null;this.key='';this.last=clock()
   this.g.ui.modal('net','正在进入房间','PRIVATE RACE','<p>正在连接本地房主…</p>'+button('leave','退出'))
   this.poll()
 }
 wake(){
   if(!this.active||this.busy)return
   clearTimeout(this.timer);this.poll()
 }
 close(){
   if(!this.active)return
   this.active=this.busy=this.playing=false
   clearTimeout(this.timer);this.epoch++
   this.rival=null;this.pending=null
   fetch('sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:this.token,act:'leave'}),keepalive:true}).catch(()=>{})
 }
 leave(reason){
   this.close()
   this.g.action('menu')
   if(reason)this.g.ui.toast(reason)
 }
 pause(){
   if(!this.playing||this.pending?.act==='pause')return
   this.pending={act:'pause'}
   this.g.controls.reset();this.g.cruise=false;this.wake()
 }
 async poll(){
   const g=this.g,epoch=this.epoch,at=clock()
   this.busy=true
   const command=this.pending
   const packet={token:this.token,round:this.state?.round,...command}
   if(this.playing){
     const f=g.flight
     packet.pose=[Math.min(70,g.tickCount/120),...f.p.toArray(),...f.q.toArray(),f.score]
   }
   const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),1800)
   let result
   try{
     const response=await fetch('sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(packet),signal:abort.signal})
     if(!response.ok)throw Error()
     result=await response.json()
   }catch{
     if(this.epoch===epoch&&clock()-this.last>5)this.leave('房间连接中断，已退回主菜单')
   }finally{clearTimeout(timeout)}
   if(this.epoch!==epoch)return
   this.busy=false
   if(result){
     if(result.error){this.leave(result.error==='full'?'房间已有两名飞手':'连接已超时，请重新进入');return}
     if(command===this.pending)this.pending=null
     if(this.failures>=3)g.ui.toast('已重新连接')
     this.failures=0
     this.last=clock()
     this.receive(result,(this.last-at)*.5)
   }else{
     this.failures++
     if(this.failures===3)g.ui.toast('网络不稳定，正在重连…')
   }
   // Do not poll at racing speed when the host is gone. A brief outage
   // still uses the existing seat and match clock when a response arrives.
   const retry=Math.min(830,120*2**Math.min(3,this.failures-1),Math.max(30,(this.last+5-clock())*1000))
   const delay=this.failures?retry:this.pending?24:this.playing?55:320
   if(this.active)this.timer=setTimeout(()=>this.poll(),delay)
 }
 receive(state,delay){
   const g=this.g,old=this.state
   this.state=state
   if(state.phase==='go'){
     const entering=!this.playing
     if(entering){
       this.playing=true
       if(!old||old.round!==state.round){
         this.rival={live:true,trail:[],score:0,rival:{name:'P'+(2-state.index),accent:0x70faff}}
         const course=courseById(state.track)
         g.start('link',{course:course.id,weather:course.weather,acro:false,stable:true})
         g.flight.gear='normal';g.rival=this.rival
       }else{
         g.acc=0;g.count=3;g.set('count');g.ui.countdown(3)
       }
       this.key=''
     }
     const origin=clock()-state.elapsed-Math.min(.18,delay)
     if(entering)this.start=origin
     else if(delay<.15)this.start+=(origin-this.start)*.12
     const pose=state.peer
     if(pose){
       const trail=this.rival.trail
       this.rival.score=pose[8]
       if(!trail.length||pose[0]>trail.at(-1)[0]){
         trail.push([...pose.slice(0,8),0,pose[8]])
         if(trail.length>32)trail.shift()
       }
     }
     if(entering&&(document.hidden||g.gpuLost))this.pause()
     return
   }
   if(this.playing){
     this.playing=false;this.pending=null;g.controls.reset();g.cruise=false
     if(state.phase==='wait'){g.action('menu');g.ui.toast('对方已退出，本局取消')}
     else{
       g.set('pause')
       if(state.phase==='done')g.sound.event('finish')
     }
   }
   this.show()
 }
 show(){
   const {index,phase,ready,track,scores}=this.state
   const key=[phase,index,ready,track,scores].join(':')
   if(this.key===key)return
   this.key=key
   const done=phase==='done',hold=phase==='hold',c=courseById(track)
   const local=ready[index],other=1-index
   const title=done?(scores[index]===scores[other]?'平分秋色':scores[index]>scores[other]?'本局获胜':'对手胜出'):hold?'双方已暂停':'局域网联飞'
   const both=[0,1].map(i=>'<div class="'+(index===i?'mine':'')+'"><small>P'+(i+1)+(index===i?'　你':'　对手')+'</small><b>'+
    (ready[i]===undefined?'等待加入':done||hold?pad(scores[i],6):ready[i]?'已准备':'已入座')+'</b><em>'+(ready[i]?'●　准备就绪':ready[i]===undefined?'同一 Wi-Fi':'○　未准备')+'</em></div>').join('')
   const invitation=ready[other]===undefined?location.origin+location.pathname:''
   const prompt=hold?'双方确认后倒计时，继续本局。':done?'再次准备即可重赛。双方的成绩只在本房间显示。':ready[other]===undefined?'请朋友用手机相机扫码，或在另一台电脑上打开以下地址。房间仅限同一个可信 Wi-Fi。':'双方准备后同步起飞。对手为实时幻影，可直接穿过。'
   this.g.ui.modal('net',title,'LOCAL LINK　 / 　P'+(index+1)+'　 ·　美国手',
      '<div class="netTrack"><i>'+icon('route')+'</i><b>'+c.name+'</b>　'+names[c.weather]+'　·　70 秒</div>'+
      '<div class="netPair">'+both+'</div>'+
      (invitation?'<div class="roomInvite">'+roomCode(invitation)+'<div><p>'+prompt+'</p><code id="roomURL"></code></div></div>':'<p>'+prompt+'</p>')+
      '<div class="btns">'+
      (index===0&&!hold?button('track','换赛道'):'')+button('ready',local?'取消准备':hold?'准备继续':done?'再来一局':'准备',true)+button('leave','离开')+'</div>')
   if(invitation)$('roomURL').textContent=invitation
 }
 step(input){
   const g=this.g,now=clock(),time=now-this.start
   if(g.mode==='count'){
     const old=Math.ceil(g.count)
     g.count=Math.min(3,this.state.at-time)
     if(g.count<=0){g.set('play');g.ui.countdown('GO');g.sound.event('go')}
     else if(old!==Math.ceil(g.count)){g.ui.countdown(Math.ceil(g.count));g.sound.event('tick')}
   }
   if(g.mode==='play'&&g.tickCount<8400){
     const target=Math.max(0,Math.min(8400,Math.floor(time*120)))
     const ticks=Math.min(36,Math.max(0,target-g.tickCount))
     g.simulate(ticks/120,input)
   }
 }
}
