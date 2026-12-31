import {courseById,courses} from './courses.js'
import {names,pad,medalNames} from './pilots.js'
import {skinById} from './skins.js'
import qrSource from '../reports/play-qr.png'

// Capture the selected city and the pilot's own airframe at poster resolution.
// The gameplay framebuffer and equipped livery are restored in the same task.
function cover(g,r,ctx){
 const w=g.world,c=w.cine,course=courseById(r.course),old=c.climate,skin=w.ship.skin.id
 const oldTime=w.t
 try{
   c.resize(1080,782,true);w.ship.equip(r.skin);w.t=4.2;c.setWeather(r.weather)
   w.frame(0,g.flight,{mode:'menu',weather:r.weather,course})
   ctx.drawImage(c.r.domElement,0,0)
 }finally{
   w.t=oldTime;w.ship.equip(skin);c.setWeather(old);c.resize()
   g.draw(0)
 }
}
export async function makePoster(g,rec){
 const paper=document.createElement('canvas')
 paper.width=1080;paper.height=1350
 const ctx=paper.getContext('2d')
 const bg='#060e1c',white='#fff',gold='#ffda20',faint='#c4d5eb',cyan='#74eafa'
 ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1350)
 cover(g,rec,ctx)
 const fade=ctx.createLinearGradient(0,0,0,782)
 for(const [a,b] of [[0,'#040b1fc7'],[.36,'#07102412'],[.56,'#080d2000'],[.92,'#060e1ce6'],[1,bg]])fade.addColorStop(a,b)
 ctx.fillStyle=fade;ctx.fillRect(0,0,1080,782)
 const ink=(text,x,y,size,col=white,weight=750,italics=false,align='left')=>{
    ctx.font=weight+' '+size+'px "Avenir Next",Arial,"PingFang SC","Microsoft YaHei",sans-serif'
    ctx.textAlign=align;ctx.fillStyle=col;ctx.save()
    ctx.translate(x,y);if(italics)ctx.transform(1,0,-.168,1,0,0)
    ctx.fillText(text,0,0);ctx.restore()
 }
 const line=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const c=courseById(rec.course)
 ink('夜航',52,122,72,white,900,true);ink('70',210,122,84,gold,900,true)
 ink('N I G H T   F L I G H T   7 0',61,158,18,white,850)
 ink('CHENGDU     /     '+pad(courses.indexOf(c)+1),1012,94,24,gold,800,false,'right')
 ink(c.name+'    '+names[rec.weather],1012,139,29,white,750,false,'right')
 line(63,578,8,43,gold)
 ink((rec.acro?'专业 ACRO':rec.stable?'美国手':'街机模式')+'    /    '+skinById(rec.skin).name,93,611,29,white,760)
 ink(pad(rec.score,6),43,795,rec.score>=1000000?150:181,gold,900,true)
 ink(medalNames[rec.medal],1012,744,41,white,850,true,'right')
 ink('70 S    /    SCORE',1012,792,23,faint,750,false,'right')
 line(62,838,956,2,'#293953')
 for(const [i,[value,label]] of [[rec.passed,'穿过光环'],[rec.maxCombo,'最高连击'],[rec.secrets,'隐藏光环'],[Math.round(rec.peak*3.6),'极速  KM/H']].entries()){
   const x=64+249*i
   ink(value,x,931,67,white,850,true);ink(label,x,979,25,faint,590)
 }
 line(62,1028,956,2,'#293953')
 ink('能在 70 秒里超过我吗？',59,1131,45,white,820)
 ink(rec.stable?'扫码起飞　/　美国手 · 手机与电脑':'扫码开飞　/　手机 · Windows · Mac',63,1194,28,cyan,680)
 ink('nameyl.github.io/night-flight-70/',63,1255,27,faint,570)
 const qr=new Image();qr.src=qrSource;await qr.decode()
 ctx.imageSmoothingEnabled=false
 line(783,1063,232,232,white);ctx.drawImage(qr,789,1069,220,220)
 const blob=await new Promise(resolve=>paper.toBlob(resolve,'image/png'))
 if(!blob)throw Error('Could not encode PNG')
 return blob
}

// A 3D capture of the actual cup, plus the season table and the play QR.
export async function cupPoster(g){
 const {world:w,cup}=g,renderer=w.cine,standing=cup.entry
 const qr=new Image();qr.src=qrSource;await qr.decode()
 if(g.mode!=='ceremony')return
 const art=document.createElement('canvas');art.width=1600;art.height=1000
 const ctx=art.getContext('2d'),before=w.t
 try{
   renderer.resize(1600,1000,true)
   w.t=w.ceremonyAt+2.7;g.draw(0)
   ctx.drawImage(renderer.r.domElement,0,0)
 }finally{w.t=before;renderer.resize();g.draw(0)}
 const glow=ctx.createLinearGradient(0,0,1000,0)
 glow.addColorStop(0,'#03091afc');glow.addColorStop(.54,'#091226ed');glow.addColorStop(1,'#0e142500')
 ctx.fillStyle=glow;ctx.fillRect(0,0,1600,1000)
 const accent=['#ffdb30','#cce7ff','#ffad70','#80f6ed'][standing.rank-1]
 const type=(s,x,y,pixels,color,bold=800,italic=false)=>{
   ctx.save();ctx.translate(x,y);ctx.transform(1,0,italic?-.118:0,1,0,0)
   ctx.font=bold+' '+pixels+'px Arial, "PingFang SC","Microsoft YaHei",sans-serif'
   ctx.fillStyle=color;ctx.fillText(s,0,0);ctx.restore()
 }
 const white='#f5f8ff',cool='#bfcee5'
 type('夜航 70',88,124,58,white,900,true)
 type('N I G H T    F L I G H T    7 0',370,112,21,accent)
 type(cup.title+'　/　四站总排名',94,222,35,cool)
 type('第 '+standing.rank+' 名',70,414,160,accent,900,true)
 type(standing.points+' 积分',89,502,41,white)
 type(pad(standing.score,6)+' 分',340,502,41,white)
 for(const [i,r] of cup.state.results.entries()){
    type(pad(i+1)+'    '+courses[i].name,98,595+i*61,29,cool,650)
    type(pad(r[0],6),370,595+i*61,31,white,750,true)
    type('P'+(1+r.slice(1).filter(x=>x>r[0]).length),590,595+i*61,31,accent)
 }
 ctx.fillStyle=accent;ctx.fillRect(95,539,560,3)
 type('成都夜景 FPV 穿越机　・　扫码开飞',94,891,32,white)
 type('nameyl.github.io/night-flight-70/',97,946,28,cool,600)
 ctx.fillStyle=white;ctx.fillRect(1354,751,207,207)
 ctx.imageSmoothingEnabled=false
 ctx.drawImage(qr,1360,757,195,195)
 return new Promise(resolve=>art.toBlob(resolve,'image/png'))
}
