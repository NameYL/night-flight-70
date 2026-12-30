import {Vector3} from 'three'
import {courses,buildCourse} from './courses.js'
import {official} from './pilots.js'

export const climates=['clear','rain','dusk','mist']
export const maxRings=60,minRings=6
export const bounds=[[-637,637],[4,315],[-1520,430],[3,11]]
export const snap=(v,i)=>Math.max(bounds[i][0],Math.min(bounds[i][1],Math.round(v*2)/2))
export const copyPlan=plan=>({...plan,points:plan.points.map(p=>p.slice())})
export const cleanName=s=>Array.from(String(s).normalize('NFKC').replace(/[^\p{L}\p{N} ·—_-]/gu,'')).slice(0,12).join('').trim()||'我的航线'
const label=i=>String(i+1).padStart(2,'0')
const readable=points=>points.map(p=>p.map(snap))
const loop=(x,y,z,w,h,n,weight=0)=>Array.from({length:n},(_,i)=>{
 const a=i/n*2*Math.PI
 return [x+w*Math.cos(a),y+weight*Math.sin(a*2),z-h*Math.sin(a),7]
})
export const blueprints=[
 ['天府环线','dusk',loop(120,192,-320,108,131,12,12)],
 ['江上回旋','clear',[[21,9,62,6],[21,8,5,6],[12,9,-51,6],[0,7,-95,5],[13,8,-156,6],[24,10,-213,6],[21,9,-257,6],[0,6,-286,5],[-28,6,-254,5],[-21,9,-187,6],[-30,7,-141,5],[-33,6,-95,4],[-23,9,-43,6],[-19,8,14,6],[-21,10,70,5],[0,11,96,6]]],
 ['北岸星轨','mist',loop(-82,229,-994,179,142,16,38)],
 ['西岭追风','clear',[[-396,22,-252,6],[-396,20,-320,6],[-395,18,-391,4],[-396,18,-464,5],[-395,18,-544,4],[-396,18,-624,5],[-396,22,-700,5],[-396,24,-789,6],[-396,23,-870,6],[-396,24,-950,6],[-396,29,-1030,6],[-396,34,-1111,6],[-391,33,-1161,5],[-355,31,-1175,7],[-322,35,-1158,6],[-320,39,-1090,6],[-320,38,-986,6],[-320,35,-890,7],[-320,35,-810,6],[-320,36,-730,6],[-320,35,-651,6],[-320,34,-554,6],[-320,35,-462,6],[-320,40,-365,6],[-320,37,-270,6],[-320,32,-195,6],[-352,30,-177,6],[-390,27,-193,6]]],
 ...courses.map(c=>[c.name+'改',c.weather,c.gates.map(g=>[g.p.x,g.p.y,g.p.z,Math.min(g.r,g.p.y-(Math.abs(g.p.x)>51.7?3:0)-.55)])])
].map(([name,weather,points])=>({name,weather,points:readable(points),acro:false}))

// The fragment is a self-contained route, never evaluated as HTML or code.
// 7 bytes/gate at half metre precision plus a short, validated UTF-8 title.
function bad(){throw new Error('航线码无效')}
export function packPlan(plan){
 const {points,weather,acro}=plan,mode=climates.indexOf(weather)
 if(mode<0||!Array.isArray(points)||points.length<minRings||points.length>maxRings||typeof acro!=='boolean')bad()
 const title=new TextEncoder().encode(cleanName(plan.name))
 const bytes=new Uint8Array(4+title.length+7*points.length)
 bytes.set([1,mode+4*Number(acro),title.length,points.length])
 bytes.set(title,4)
 const view=new DataView(bytes.buffer)
 let i=4+title.length
 for(const p of points){
   if(!Array.isArray(p)||p.length!==4||!p.every((v,k)=>Number.isFinite(v)&&v===snap(v,k)))bad()
   for(let k=0;k<3;k++,i+=2)view.setInt16(i,p[k]*2)
   view.setUint8(i++,p[3]*2)
 }
 return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export function unpackPlan(code){
 if(typeof code!=='string'||!/^[-_a-zA-Z0-9]{60,640}$/.test(code))bad()
 const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const [version,mode,length,count]=bytes
 if(version!==1||mode>7||!length||length>48||count<minRings||count>maxRings||bytes.length!==4+length+count*7)bad()
 const name=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(4,4+length))
 if(name!==cleanName(name))bad()
 const view=new DataView(bytes.buffer),points=[]
 for(let j=0,i=length+4;j<count;j++,i+=7){
    const p=[view.getInt16(i)/2,view.getInt16(i+2)/2,view.getInt16(i+4)/2,bytes[i+6]/2]
    if(!p.every((v,k)=>v===snap(v,k)))bad()
    points.push(p)
 }
 const plan={name,points,weather:climates[mode%4],acro:mode>3}
 if(packPlan(plan)!==code)bad()
 return plan
}
export function routeLink(plan,target=0){
 return official+'#run/'+packPlan(plan)+(target?'/'+target:'')
}
export function parseRouteLink(hash){
 const m=/^#run\/([-_a-zA-Z0-9]{60,640})(?:\/(\d{1,7}))?$/.exec(hash)
 if(!m)return null
 try{return {plan:unpackPlan(m[1]),score:Number(m[2]||0)}}catch{return null}
}

// Reuse the race grid. Check not just where the ring is, but where the
// aircraft must fly between successive rings (including start and finish).
const cursor=new Vector3()
export function compilePlan(plan,grid){
 const {points}=plan,n=points.length
 const first=new Vector3(...points[0]),last=new Vector3(...points.at(-1))
 const takeoff=first.clone().lerp(last,Math.min(.68,42/Math.max(.01,first.distanceTo(last))))
 const splits=Array.from({length:4},(_,i)=>Math.floor((i+1)*n/5))
 const course=buildCourse({id:'workshop',custom:true,name:cleanName(plan.name),start:takeoff.toArray(),
   color:0x74f3eb,weather:plan.weather,medals:[6000,22500,51000],splits},points,[],[])
 const problems=new Map(),rims=new Set()
 for(const g of course.gates){
   const i=g.i,prev=course.gates[(i+n-1)%n],a=prev.p,b=g.p
   // Use the angular bisector so unequally spaced gates remain approachable.
   const next=course.gates[(i+1)%n].p
   g.n.subVectors(b,a).setY(0).normalize().add(cursor.subVectors(next,b).setY(0).normalize()).normalize()
   if(g.n.lengthSq()<.5)g.n.set(0,0,-1)
   const hor=Math.hypot(b.x-a.x,b.z-a.z)
   const msg=v=>problems.set(i,'第 '+label(i)+' 环 · '+v)
   if(hor<23)msg('与前环至少相隔 23 米')
   else if(hor>240)msg('距前环超过 240 米')
   else if(Math.abs(a.y-b.y)>hor*.64)msg('与前环高度差过大')
   else if(Math.abs(g.turn)>2.17)msg('转弯过急，请展开弯道')
   else if(!grid.clear(b,1.25))msg('环心靠近障碍物')
   else{
     const steps=Math.ceil(a.distanceTo(b)/1.2)
     for(let j=1;j<steps;j++){
       if(!grid.clear(cursor.lerpVectors(a,b,j/steps),1.02)){
         msg('前方连线穿过建筑，请移开或升高')
         break
       }
     }
   }
   if(problems.has(i))continue
   for(let k=0;k<24;k++){
     const angle=k*Math.PI/12,d=g.r*Math.cos(angle)
     cursor.set(b.x+g.n.z*d,b.y+g.r*Math.sin(angle),b.z-g.n.x*d)
     if(!grid.clear(cursor,.12)){rims.add(i);break}
   }
 }
 return {course,problems,rims}
}
