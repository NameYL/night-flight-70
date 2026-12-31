import {formats} from './flight.js'
import {courseById,courses} from './courses.js'

export const names={clear:'晴夜',rain:'雨夜',dusk:'黄昏',mist:'晨雾'}
export const weatherIcons={clear:'moon',rain:'rain',dusk:'sun',mist:'mist'}
export const timeNames=['凌晨','晨曦','白昼','午后','黄昏','夜晚']
export const medalNames=['未获奖牌','铜牌','银牌','金牌','凌云']
export const medalColors=['#95a7ba','#ffad78','#c8deee','#ffdb20','#6ef3ff']
export const medalScores=c=>[...c.medals,Math.round(c.medals[2]*1.72/1000)*1000]
export const medalOf=(course,score)=>medalScores(course).filter(n=>score>=n).length
export const official='https://nameyl.github.io/night-flight-70/'
export const pad=(n,len=2)=>String(n).padStart(len,'0')
export const stampDate=(ms=Date.now())=>new Date(ms+8*3600000).toISOString().slice(0,10)
export function read(k){try{return JSON.parse(localStorage.getItem('nf70.'+k))}catch{return null}}
export function save(k,v){try{localStorage.setItem('nf70.'+k,JSON.stringify(v));return true}catch{return false}}
export const slot=id=>id==='classic'?'record':'record.'+id
export const campusSlot=id=>'campus.'+id

// All stage challenges are evaluated with the same rules, local clock in Chengdu time.
// No account, name, clock data, telemetry or scores are uploaded.
const goals=[
 ['precise',8,'精准穿环','次'],['secrets',3,'穿过隐藏环','次'],['maxCombo',12,'达到连击','连'],
 ['score',12000,'飞行积分','分'],['passed',18,'穿过光环','次'],['stunts',4,'完成特技','次'],
 ['bestStreak',4,'连续精准穿环','次'],['inverted',1,'倒飞穿环','次']
]
export function dailyFlight(ms=Date.now()){
 const day=Math.floor((ms+28800000)/86400000),seed=Math.floor(day/4)
 const course=courses[(day+Math.floor(seed/5))%4]
 const weather=Object.keys(names)[(day+seed+3)%4]
 const [metric,amount,label,unit]=goals[(day+Math.floor(day/8)*3)%goals.length]
 return {date:stampDate(ms),course,weather,metric,amount,label,unit,
    progress:run=>Math.min(amount,Math.floor(run[metric]||0)),
    goal:label+' '+amount+' '+unit,pass:run=>(run[metric]||0)>=amount}
}
const rankNames=['新晋飞手','江岸逐风者','霓虹领航员','破晓飞手','穿云王牌','蓉城夜行者','天府领航官','星河巡航长','云端宗师','夜航传奇']
export function rating(xp){
 const level=Math.floor(Math.sqrt(Math.max(0,xp)/55))+1
 const start=(level-1)**2*55,end=level**2*55
 return {level,start,end,portion:(xp-start)/(end-start),title:rankNames[Math.min(rankNames.length-1,level-1)]}
}
export const badges=[
 ['academy','凌空结业','完成飞行学院的三门课程','book',(_,b)=>b.learned?.length===3],
 ['first','首航','完成一场 70 秒竞速','flag',r=>r.score>0],
 ['clean','一气呵成','无碰撞、无复位地穿过 20 个光环','check',r=>r.passed>=20&&!r.crashes&&!r.resets],
 ['sniper','分毫不差','连续 6 次精准穿环','aim',r=>r.bestStreak>=6],
 ['speed','破风','时速达到 200 公里','bolt',r=>r.peak*3.6>=200],
 ['under','一江三桥','一场内高速穿桥 3 次','bridge',r=>r.bridgeCount>=3],
 ['water','点水','超低空飞行累计 3 秒','wave',r=>r.lowTime>=3],
 ['edge','咫尺','贴楼飞行累计 1 秒','blocks',r=>r.skimTime>=1],
 ['secret','霓虹暗道','一场穿过 5 个隐藏环','route',r=>r.secrets>=5],
 ['chain','势如破竹','单场达到 30 连击','bolt',r=>r.maxCombo>=30],
 ['fly','天旋地转','一场完成 6 次特技','orbit',r=>r.stunts>=6],
 ['mirror','乾坤倒转','倒飞穿过光环','flip',r=>r.inverted>0],
 ['acro','自由之翼','专业模式穿过 8 个光环','flight',r=>r.acro&&r.passed>=8],
 ['storm','听雨','雨夜取得一枚银牌或更高','rain',r=>r.weather==='rain'&&r.medal>=2],
 ['lap','绕城一周','无漏环完成一整圈','route',r=>r.lap>=1&&r.cleanLap],
 ['king','四境之王','四条航线都取得金牌或更高','cup',(_,b)=>courses.every(c=>b.medals[c.id]>=3)],
 ['daily','今日抵达','完成今日挑战','sun',(_,b)=>b.days>0],
 ['transit','追光列车','自由飞行时跟随行驶的列车并飞 6 秒','route',(_,b)=>!!b.transit],
 ['collector','蓉城向导','收集全部 20 枚成都印章','pin',(_,b)=>b.stamps.length>=places.length],
 ['swallow','燕子归来','西岭纸鸢，跟随红燕飞行 6 秒','flight',(_,b)=>!!b.swallow],
 ['travel','成都来信','在自由飞行中收集 12 枚印章','pin',(_,b)=>b.stamps.length>=12],
 ['bamboo','初露锋芒','竞速击败新锐飞手青竹','flight',r=>r.defeated==='bamboo'],
 ['carp','跃过龙门','竞速击败精英飞手锦鲤','wave',r=>r.defeated==='carp'],
 ['falcon','夜空霸主','竞速击败王牌飞手夜隼','bolt',r=>r.defeated==='falcon'],
 ['finisher','穿城而过','完成一届四站锦城杯','flag',(_,b)=>b.cupFinishes>0],
 ['crowned','锦城冠军','赢得任意组别锦城杯总冠军','cup',(_,b)=>b.titles?.length>0],
 ['triple','三冠飞手','锦城杯三个组别全部夺冠','medal',(_,b)=>b.titles?.length>=3],
 ['master','凌云之上','任一赛道达到凌云等级','medal',r=>r.medal>=4]
].map(([id,name,desc,icon,test])=>({id,name,desc,icon,test}))

export const places=[
 ['anshun','廊桥灯火','安顺廊桥','飞到桥前，抬头看层层挑檐，低头看另一座桥。',[0,13,-24],0,90],
 ['nine','九眼流光','九眼桥','贴着水面，从连环石拱下看锦江夜色。',[0,7,-510],0,93],
 ['pylon','银色琴弦','锦江北岸','桥塔间的斜索，在夜空下如同一把竖琴。',[0,28,-923],0,90],
 ['twin','天府之门','天府双塔','在两块弧形屏幕正中，看云层沿玻璃幕墙移动。',[-154,111,-459],0,90],
 ['tower','摘星台','339 电视塔','与橙色观景舱平视，沿塔身绕行一周。',[0,141,-320],-Math.PI/2,64],
 ['cloud','群山之上','云端观景台','高楼之外，远山的雪线隐在云端。',[0,232,180],0,85],
 ['market','初入锦市','东岸灯市','从牌楼下进入长街，留意两旁的灯笼和匾额。',[400,24,112],0,92],
 ['dragon','龙游花街','灯龙长街','看一条金龙从檐下探头，追逐一颗宝珠。',[400,34,-244],0,94],
 ['flower','一城芙蓉','花灯长廊','花影交错，穿过一盏又一盏盛放的灯。',[400,24,-704],0,86],
 ['tunnel','声波回廊','城东高架','越过流动的车灯，在亮起的光带间加速。',[240,24,-620],Math.PI,102],
 ['sunset','日落天际','西岸长街','试着切换黄昏，从高处看整座城亮起。',[-320,182,-231],-Math.PI/2,93],
 ['pier','锦江茶舟','东岸水榭','压低高度，沿着橙色灯火飞向泊在岸边的茶舟。',[23,6,11],-1.03,66],
 ['metro','浣花里站','70 西岭线','沿站台右侧向北，跟随行驶的列车并飞六秒，点亮专属光迹。',[-395.8,17.6,-358],0,84],
 ['return','回望锦城','锦江南望','转身向南，从一整座城市的灯海中找出三座桥。',[0,98,-834],Math.PI,88],
 ['longstreet','西街天井','玻璃连廊','顺着玻璃廊桥之间的光带，穿过西岸的楼宇峡谷。',[-320,10,-478],Math.PI,85],
 ['watch','沿江听雨','锦江步道','沿着河岸的树影飞，试试在雨夜找一把望江的伞。',[58,5.8,11],0,70],
 ['lamp','人间灯火','灯市老街','顺着屋檐下的灯笼，寻找提灯夜行的身影。',[407,5.8,-55],Math.PI,62],
 ['station','末班月台','浣花里月台','沿站台上方慢行，听车门打开，和夜归的人一起等车。',[-405.7,18.3,-376],0,56],
 ['kites','西岭纸鸢','雪山风筝会','追随红燕，靠近到 18 米内，以 11 至 100 km/h 并飞 6 秒解锁光迹。',[-493,218,-1263],.096,102],
 ['show','锦江星阵','无人机编队秀','在此悬停片刻，看星光变成成都的夜空来信。',[0,182,-880],0,98]
].map(([id,name,area,desc,point,yaw,distance],index)=>({
 id,name,area,desc,point,yaw,index,at:[point[0]+Math.sin(yaw)*distance,point[1],point[2]+Math.cos(yaw)*distance]
}))
export function viewpoint(place,portrait=false){
 if(portrait&&place.id==='kites')return {...place,point:[-483,218,-1155],at:[-473.2,218,-1053.5]}
 if(!portrait||place.id!=='show')return place
 return {...place,point:[0,182,-775],at:[0,182,-674]}
}
export function areaAt(p){
 if(p.x< -370&&p.z< -1110&&p.y>120)return '西岭 · 纸鸢节'
 if(Math.abs(p.x+403)<22&&p.y<51)return '70 西岭线 · 浣花里'
 if(p.y>162)return p.z< -735?'锦江 · 星阵':'天府 · 云海'
 if(Math.abs(p.x-400)<47&&p.z<115&&p.z> -1110)return '东岸 · 芙蓉灯市'
 if(Math.abs(p.x-240)<23&&p.z<-470&&p.z> -696)return '城东 · 声波隧道'
 if(Math.hypot(p.x-120,p.z+320)<100)return '339 电视塔'
 if(Math.hypot(p.x+154,p.z+590)<112)return '天府双塔'
 if(p.x< -92)return '天府 · 西岸'
 if(p.x>92)return '锦江 · 东岸'
 return p.z< -740?'锦江 · 斜拉桥':p.z< -307?'锦江 · 九眼桥':'锦江 · 安顺廊桥'
}

export function report(f,skin){
 const rec={skin,camTilt:f.camTilt,course:f.course.id,date:stampDate(),medal:medalOf(f.course,f.score)}
 for(const k of ['score','passed','precise','secrets','stunts','crashes','maxCombo','trail','marks','weather','acro','stable','peak','distance','bestStreak','missed','bridgeCount','resets','lap','lowTime','skimTime','inverted','splits','cleanLap'])rec[k]=f[k]
 return rec
}
const validInt=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
const natural=(n,limit=1e11)=>validInt(n,limit)?n:0
const dictionary=o=>o&&typeof o==='object'&&!Array.isArray(o)
const validDate=v=>typeof v==='string'&&/^[0-9年月日.\/-]{1,16}$/.test(v)?v:''
const validWeather=w=>typeof w==='string'&&Object.hasOwn(names,w)?w:'clear'
function validPath(rec,course){
 const {trail,marks}=rec
 if(!validInt(rec.score,9999999)||!Array.isArray(trail)||trail.length!==1400||!Array.isArray(marks)||marks.length>450)return false
 let prior=0
 for(let i=0;i<trail.length;i++){
    const row=trail[i]
    if(!Array.isArray(row)||![13,17].includes(row.length)||!row.every(Number.isFinite))return false
    const [t,x,y,z,qx,qy,qz,qw,speed,score,combo,charge,gate,branch=0,last=-1,battery=100,tilt=0]=row
    if(Math.abs(t-(i*.05+1/120))>.002||Math.abs(x)>661||y<0||y>341||z< -1551||z>466||
       Math.abs(Math.hypot(qx,qy,qz,qw)-1)>.005||!validInt(speed,781)||!validInt(score,rec.score)||score<prior||
       !validInt(combo,10000)||!validInt(charge,1)||!validInt(gate,course.gates.length-1)||
       !validInt(branch,1)||!validInt(last+1,course.gates.length)||!validInt(battery,100)||Math.abs(tilt)>2)return false
    prior=score
 }
 let t0=0
 for(const mark of marks){
   if(!Array.isArray(mark)||mark.length!==5)return false
   const [t,points,type,combo,index]=mark
   if(!Number.isFinite(t)||t<t0||t>70.001||typeof type!=='string'||!Object.hasOwn(formats,type)||
      !validInt(points,rec.score)||!validInt(combo,10000)||!validInt(index,course.gates.length-1))return false
   t0=t
 }
 return true
}
export function hydrated(rec,id){
 if(!dictionary(rec))return null
 const course=courseById(id)
 const candidate={score:rec.score,trail:rec.trail,marks:rec.marks??[]}
 if(!validPath(candidate,course))return null
 const splits=Array.isArray(rec.splits)?rec.splits.filter(v=>dictionary(v)&&course.splits.includes(v.index)&&Number.isFinite(v.time)&&v.time>0&&v.time<70.001&&validInt(v.score,rec.score)).slice(0,course.splits.length).map(({index,time,score})=>({index,time,score})):[]
 const word=(s,fallback)=>typeof s==='string'&&/^[a-z0-9]{1,24}$/.test(s)?s:fallback
 const safe={...candidate,splits,camTilt:validInt(rec.camTilt,50)?rec.camTilt:10,course:course.id,medal:medalOf(course,rec.score),weather:validWeather(rec.weather),
    skin:word(rec.skin,'classic'),stream:word(rec.stream,'stock'),date:validDate(rec.date),acro:rec.acro===true,stable:rec.acro!==true&&rec.stable===true,cleanLap:rec.cleanLap===true,
    peak:Number.isFinite(rec.peak)&&rec.peak>=0&&rec.peak<=79?rec.peak:Math.max(...rec.trail.map(s=>s[8]*.1))}
 for(const k of ['distance','lowTime','skimTime'])if(Number.isFinite(rec[k])&&rec[k]>=0&&rec[k]<=5600)safe[k]=rec[k]
 for(const k of ['passed','precise','secrets','stunts','crashes','maxCombo','missed','bridgeCount','inverted','resets','lap'])safe[k]=natural(rec[k],10000)
 if(validInt(rec.bestStreak,10000))safe.bestStreak=rec.bestStreak
 return safe
}
const unique=(list,allowed)=>[...new Set(Array.isArray(list)?list.filter(v=>allowed.includes(v)):[])]
const counters=['xp','races','distance','passed','days','cupFinishes']
export function cleanBook(data){
 const raw=dictionary(data)?data:{}
 const b={badges:unique(raw.badges,badges.map(d=>d.id)),stamps:unique(raw.stamps,places.map(p=>p.id)),
   learned:unique(raw.learned,['basic','shortcut','acro']),medals:{},history:[],titles:unique(raw.titles,[0,1,2]),transit:raw.transit===true,swallow:raw.swallow===true,cupBests:{},daily:null}
 for(const key of counters)b[key]=natural(raw[key])
 for(const stage of courses)b.medals[stage.id]=natural(raw.medals?.[stage.id],4)
 for(const tier of [0,1,2]){
   const record=raw.cupBests?.[tier]
   if(validInt(record?.points,40)&&validInt(record.score,40000000))b.cupBests[tier]={points:record.points,score:record.score}
 }
 if(Array.isArray(raw.history))for(const r of raw.history.slice(0,16)){
   if(dictionary(r)&&courses.some(c=>r.course===c.id)&&validInt(r.score,9999999)){
     b.history.push({course:r.course,score:r.score,weather:validWeather(r.weather),date:validDate(r.date)})
   }
 }
 const daily=raw.daily
 if(dictionary(daily)&&typeof daily.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(daily.date)){
    b.daily={date:daily.date,score:natural(daily.score,9999999),progress:natural(daily.progress,9999999),complete:daily.complete===true}
 }
 return b
}
export function mergeProgress(current,other){
 const a=cleanBook(current),b=cleanBook(other)
 for(const k of ['badges','stamps','titles','learned'])a[k]=[...new Set([...a[k],...b[k]])]
 for(const c of courses)a.medals[c.id]=Math.max(a.medals[c.id],b.medals[c.id])
 for(const k of counters)a[k]=Math.max(a[k],b[k])
 a.transit||=b.transit;a.swallow||=b.swallow
 for(const [i,entry] of Object.entries(b.cupBests)){
   const prior=a.cupBests[i]
   if(!prior||entry.points>prior.points||entry.points===prior.points&&entry.score>prior.score)a.cupBests[i]=entry
 }
 if(b.daily&&(!a.daily||b.daily.date>a.daily.date))a.daily=b.daily
 else if(b.daily&&a.daily.date===b.daily.date){
   a.daily.complete||=b.daily.complete
   for(const k of ['score','progress'])a.daily[k]=Math.max(a.daily[k],b.daily[k])
 }
 if(b.races>=natural(current.races)&&b.history.length)a.history=b.history
 return a
}
export class Logbook{
 constructor(){
   const prev=read('log')
   this.book=cleanBook(prev);this.records={}
   const b=this.book
   for(const c of courses){
      const rec=hydrated(read(slot(c.id)),c.id)
      this.records[c.id]=rec
      b.medals[c.id]=Math.max(b.medals[c.id],rec?.medal||0)
      if(rec&&!prev){
        this.collect(rec);b.races++;b.xp+=rec.score>0?55+rec.medal*25:0
        b.passed+=rec.passed||0
      }
   }
 }
 // Other open game tabs can finish a flight while this one is paused.
 // Re-read before awarding a one-time achievement or replacing a replay.
 sync(id){
   const latest=read('log')
   if(latest)Object.assign(this.book,mergeProgress(this.book,latest))
   if(!id)return
   const rec=hydrated(read(slot(id)),id)
   if(rec&&(!this.records[id]||rec.score>this.records[id].score)){
     this.records[id]=rec
     this.book.medals[id]=Math.max(this.book.medals[id],rec.medal)
   }
 }
 collect(rec={}){
   const b=this.book,added=[]
   for(const item of badges)if(!b.badges.includes(item.id)&&item.test(rec,b)){
     b.badges.push(item.id);added.push(item)
   }
   return added
 }
 stamp(id){
   this.sync()
   const b=this.book
   if(!places.some(p=>p.id===id)||b.stamps.includes(id))return
   b.stamps.push(id);b.xp+=40
   const added=this.collect()
   return {added,saved:save('log',b)}
 }
 complete(rec,task){
   this.sync(rec.course)
   const b=this.book,id=rec.course,prior=this.records[id]
   const best=rec.score>0&&(!prior||rec.score>prior.score)
   let stored=true
   if(best){
     this.records[id]=rec;b.medals[id]=Math.max(b.medals[id],rec.medal)
     stored=save(slot(id),rec)
   }
   let firstDaily=false
   if(task&&(!b.daily||b.daily.date<=task.date)){
     const day=b.daily?.date===task.date?b.daily:{date:task.date,score:0,progress:0,complete:false}
     firstDaily=task.pass(rec)&&!day.complete
     if(firstDaily){day.complete=true;b.days++}
     day.progress=Math.max(day.progress,task.progress(rec))
     day.score=Math.max(day.score,rec.score);b.daily=day
   }
   b.passed+=rec.passed;b.distance+=Math.round(rec.distance||0);b.races++
   const added=this.collect(rec)
   const xp=rec.score>0?Math.min(rec.passed,60)+rec.medal*14+added.length*20+(firstDaily?120:0)+Math.min(20,rec.stunts*2):0
   b.xp+=xp
   b.history.unshift({course:id,score:rec.score,date:rec.date,weather:rec.weather})
   b.history.length=Math.min(16,b.history.length)
   return {best,xp,added,firstDaily,prior,saved:save('log',b)&&stored}
 }
}
