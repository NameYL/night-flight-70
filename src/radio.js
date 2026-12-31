import {read,save} from './pilots.js'

const $=id=>document.getElementById(id)
const channelLabels=mode=>mode.stable?['机头转向','升降','左右平移','前后移动']:
  mode.acro?['偏航','油门','横滚','俯仰']:['左右平移','升降','机头转向','前进刹车']
const prompts=['左杆向右','左杆向上','右杆向右','右杆向上']
const clamp=x=>Math.max(-1,Math.min(1,Number.isFinite(x)?x:0))
const idOf=p=>p?[p.mapping||'raw',p.axes.length,String(p.id||'').slice(0,110)].join('|'):''
const copy=p=>({...p,map:p.map.map(ch=>({...ch}))})
const btn=(id,label,c='secondary')=>'<button data-action="radio-'+id+'" class="'+c+'">'+label+'</button>'
const channel=i=>({axis:i,flip:false,min:-1,mid:0,max:1})
export const defaultRadio=(pad={})=>({id:idOf(pad?.axes?pad:null),map:[0,1,2,3].map(channel),switches:pad?.mapping==='standard',linear:false})
export function validRadio(p,n=16){
 return !!(p&&typeof p.id==='string'&&p.id.length<=156&&typeof p.switches==='boolean'&&typeof p.linear==='boolean'&&
    Array.isArray(p.map)&&p.map.length===4&&p.map.every(c=>c&&Number.isSafeInteger(c.axis)&&c.axis>=0&&c.axis<Math.min(16,n)&&
       typeof c.flip==='boolean'&&[c.min,c.mid,c.max].every(Number.isFinite)&&c.min>=-1&&c.max<=1&&
       c.mid-c.min>.16&&c.max-c.mid>.16)&&new Set(p.map.map(c=>c.axis)).size===4)
}
// Piecewise-linear travel, centred on the actual neutral position. Keep the
// conventional gamepad signs so the rest of the controls remain device-neutral.
export function radioAxes(raw,profile,out=[0,0,0,0]){
 for(let i=0;i<4;i++){
   const c=profile.map[i]
   const x=clamp(raw[c.axis])-c.mid
   out[i]=clamp(x/(x>=0?c.max-c.mid:c.mid-c.min))*(c.flip?-1:1)
 }
 return out
}
// Raw linear throttle spans 0 to the same maximum available to all other
// pilots. This remaps the stick, not the drone's actual thrust envelope.
export function rawThrottle(value,weight){
 const force=(1+clamp(value))*.5*(weight+26)
 return (force-weight)/(force>weight?26:9)
}
const limits=raw=>Array.from(raw).slice(0,16).map(clamp)

export class Radio {
 constructor(g){
   this.g=g
   const store=read('radios')
   this.profiles=Array.isArray(store)?store.filter(v=>validRadio(v)).slice(0,8):[]
   this.output=[0,0,0,0];this.index=-1
 }
 bind(pad){
   const key=idOf(pad)
   if(key!==this.key||this.index!==pad?.index){
      this.key=key;this.index=pad?.index
      this.profile=pad&&(this.profiles.find(d=>d.id===key&&validRadio(d,pad.axes.length))||defaultRadio(pad))
      if(this.g.ui?.dialog==='radio')this.open(pad)
   }
 }
 open(pad=this.g.controls.pad){
   const g=this.g
   this.wizard=null;this.learn=null
   this.key=idOf(pad);this.index=pad?.index
   this.profile=pad&&(this.profiles.find(d=>d.id===this.key&&validRadio(d,pad.axes.length))||defaultRadio(pad))
   this.edit=this.profile&&copy(this.profile)
   if(!pad||pad.axes.length<4){
      g.ui.modal('radio','手柄与遥控器','INPUT MONITOR',
        '<p>请连接手柄或支持 USB 游戏杆模式的遥控器，再按一下按键或推动摇杆。需要浏览器能够读取至少四个模拟通道。</p><div class="btns">'+btn('close','返回设置','cta')+'</div>')
      return
   }
   this.render(pad)
 }
 render(pad=this.g.controls.pad){
   const {g,edit:p}=this
   if(!pad||!p)return
   const options=Array.from({length:Math.min(pad.axes.length,16)},(_,i)=>'<option value="'+i+'">CH '+String(i+1).padStart(2,'0')+'</option>').join('')
   const field=(title,id,checked)=>'<label class="radioToggle">'+title+'<input type="checkbox" id="rc-'+id+'" '+(checked?'checked':'')+'></label>'
   const rows=channelLabels(g.mode==='pause'?g.flight:g.settings).map((name,i)=>'<div><b>'+name+'</b><select aria-label="'+name+'通道" id="rc-channel'+i+'">'+options+'</select>'+
      field('反向','flip'+i,p.map[i].flip)+'<output id="rc-value'+i+'"></output></div>').join('')
   g.ui.modal('radio','手柄与遥控器','INPUT MONITOR　/　'+pad.axes.length+' CH',
     '<div class="radioSource" id="radioSource"></div><div class="radioGrid"><div class="radioMap">'+rows+'</div>'+
     '<div class="radios">'+['左杆','右杆'].map((s,i)=>'<div><div class="gimbal"><b id="gimbal'+i+'"></b></div>'+s+'</div>').join('')+'</div></div>'+
     '<div class="rcToggles">'+field('使用手柄按键','buttons',p.switches)+field('Acro 线性油门','linear',p.linear)+'</div>'+
     '<p id="radioHint" role="status"></p><div id="radioSteps" class="btns">'+btn('auto','识别摇杆')+btn('range','校准行程')+btn('default','恢复默认')+'</div>'+
     '<div class="btns">'+btn('save','保存配置','cta')+btn('close','取消')+'</div>')
   $('radioSource').textContent=String(pad.id||'已连接控制器').slice(0,110)
   for(const [i,c] of p.map.entries()){
      const ch=$('rc-channel'+i)
      ch.value=c.axis
      ch.onchange=()=>{
        const j=p.map.findIndex(v=>v.axis===+ch.value)
        if(j>=0&&j!==i){
           const v=p.map[j];p.map[j]=c;p.map[i]=v
        }else p.map[i]=channel(+ch.value)
        this.render()
      }
      $('rc-flip'+i).onchange=e=>c.flip=e.target.checked
   }
   $('rc-buttons').onchange=e=>p.switches=e.target.checked
   $('rc-linear').onchange=e=>{p.linear=e.target.checked;this.info()}
   this.info()
 }
 info(msg){
   const hint=$('radioHint')
   if(!hint)return
   hint.textContent=msg||(this.edit.linear?'线性油门仅在 Acro 下生效，最低点停桨，悬停油门约 24%。起飞前先把油门拉到底。':'将两只摇杆都置于中位，再按识别或校准。默认油门在机身水平时居中悬停。设置只保存在本机。')
 }
 lock(on){
   for(const el of document.querySelectorAll('#card :is(.radioGrid,.rcToggles) :is(select,input),#card [data-action=radio-save],#card [data-action=radio-default]'))el.disabled=on
   for(const k of ['auto','range']){
     const el=$('card').querySelector('[data-action=radio-'+k+']')
     el.disabled=on&&!!this.wizard!==(k==='auto')
     el.textContent=on&&!el.disabled?(k==='auto'?'取消识别':'完成校准'):k==='auto'?'识别摇杆':'校准行程'
   }
 }
 action(id){
   const g=this.g,pad=g.controls.pad
   if(id==='close'){this.wizard=this.learn=this.edit=null;g.ui.settings('drive');return}
   if(id==='open'||!this.edit||!pad||this.key!==idOf(pad)){this.open(pad);return}
   if(id==='save'){
     if(!validRadio(this.edit,pad.axes.length)){this.info('通道或行程无效，请重试。');return}
     this.profile=copy(this.edit)
     this.profiles=[this.profile,...this.profiles.filter(p=>p.id!==this.key)].slice(0,8)
     this.action('close')
     g.ui.toast(save('radios',this.profiles)?'已保存当前控制器的配置':'配置仅在本次打开时有效')
   }
   if(id==='default'){this.edit=defaultRadio(pad);this.render();return}
   if(id==='auto'){
     if(this.wizard){this.wizard=null;this.lock(false);this.info();return}
     this.wizard={mid:limits(pad.axes),map:[],next:0,settle:0}
     this.lock(true);this.info('01 / 04　'+prompts[0]+'，推到底再松回中位')
   }
   if(id==='range'){
     if(!this.learn){
       const center=limits(pad.axes)
       this.learn=center.map(v=>({mid:v,min:v,max:v}))
       this.lock(true);this.info('两只摇杆分别沿外圈转两周，经过全部端点后按「完成校准」。')
     }else{
       const model=copy(this.edit)
       for(const c of model.map)Object.assign(c,this.learn[c.axis])
       this.learn=null;this.lock(false)
       if(validRadio(model,pad.axes.length)){this.edit=model;this.render();this.info('行程已采样。检查摇杆方向，再保存配置。')}
       else this.info('未读到完整行程。请让四路回到中位后重新校准，推到每个端点。')
     }
   }
 }
 scan(raw,now){
   const w=this.wizard,i=w.map.length
   if(w.returning){
     const last=w.map[i-1].axis
     if(Math.abs(raw[last]-w.mid[last])>.16){w.settle=0;return}
     if(!w.settle)w.settle=now
     if(now-w.settle<160)return
     if(i===4){
       this.wizard=null
       const model={...this.edit,map:w.map}
       this.lock(false)
       if(validRadio(model,raw.length)){this.edit=model;this.render();this.info('四路已识别。试推摇杆检查方向，可继续校准行程。')}
       else this.info('中心位置偏离过大，请将两只摇杆移回中位重试。')
       return
     }
     w.returning=false;w.settle=0
     this.info('0'+(i+1)+' / 04　'+prompts[i]+'，推到底再松回中位')
     return
   }
   let amp=.46,at=-1
   for(let j=0;j<raw.length;j++){
     const delta=Math.abs(raw[j]-w.mid[j])
     if(delta>amp&&!w.map.some(m=>m.axis===j)){amp=delta;at=j}
   }
   if(at<0){w.candidate=-1;return}
   if(w.candidate!==at){w.candidate=at;w.since=now;return}
   if(now-w.since<90)return
   const sign=i%2?-1:1
   w.map.push({...channel(at),mid:w.mid[at],flip:(raw[at]-w.mid[at])*sign<0})
   w.returning=true
   this.info('已识别 CH '+(at+1)+'　·　松回中位')
 }
 axes(pad){
   this.bind(pad)
   if(!pad)return null
   if(this.g.ui.dialog==='radio'&&this.edit&&pad.axes.length>=4){
     const now=performance.now(),raw=limits(pad.axes)
     if(this.learn)this.learn.forEach((c,j)=>{c.min=Math.min(c.min,raw[j]);c.max=Math.max(c.max,raw[j])})
     if(this.wizard)this.scan(raw,now)
     const out=radioAxes(raw,this.edit,this.output)
     for(let i=0;i<4;i++)$('rc-value'+i).textContent=Math.round(out[i]*(i%2?-100:100))+'%'
     for(let i=0;i<2;i++)$('gimbal'+i).style.transform='translate('+out[i*2]*302+'%,'+out[i*2+1]*302+'%)'
     return out
   }
   return radioAxes(pad.axes,this.profile,this.output)
 }
}
