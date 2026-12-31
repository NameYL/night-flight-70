import {courses,campuses} from './courses.js'
import {official,names,hydrated} from './pilots.js'

// A link only carries the target and flight conditions. A .nf70 file contains
// the trajectory. Imported laps never replace a personal best or grant XP.
export const ghostLimit=512*1024
const scores=['score','passed','precise','secrets','stunts','crashes','maxCombo','missed','inverted','bridgeCount','bestStreak','resets','lap']
// Only the original city rules are available at the public URL.
const layoutFor=c=>c?.campus?c.id+'-1':undefined
export function challengeLink(rec){
 if(rec.stable||!courses.some(c=>c.id===rec.course))return ''
 return official+'#fly/'+rec.course+'/'+rec.weather+'/'+(rec.acro?'acro':'arcade')+'/'+rec.score
}
export function challengeFrom(hash){
 const values=/^#fly\/([a-z]+)\/([a-z]+)\/(acro|arcade)\/(\d{1,7})$/.exec(hash)
 if(!values)return
 const [,course,weather,style,n]=values
 if(!courses.some(c=>c.id===course)||!Object.hasOwn(names,weather))return
 return {course,weather,acro:style==='acro',stable:false,score:Number(n)}
}
export function packGhost(rec){
 const data={format:'nf70',version:2,layout:layoutFor(campuses.find(c=>c.id===rec.course))}
 data.stable=!!rec.stable
 data.camTilt=rec.camTilt??10
 for(const k of [...scores,'course','skin','stream','weather','acro','trail','marks'])data[k]=rec[k]??0
 return JSON.stringify(data)
}
const validInt=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max
const invalid=()=>{throw new Error('航迹文件不完整，或数据格式无法识别')}
export function unpackGhost(text){
 if(!text||text.length>ghostLimit)invalid()
 let src
 try{src=JSON.parse(text)}catch{invalid()}
 if(src?.format!=='nf70'||src.version!==2)invalid()
 const course=courses.find(c=>c.id===src.course)||campuses.find(c=>c.id===src.course)
 if(src.layout!==layoutFor(course)||src.stable!==undefined&&(typeof src.stable!=='boolean'||src.stable&&src.acro))invalid()
 if(!course||!Object.hasOwn(names,src.weather)||typeof src.weather!=='string'||typeof src.acro!=='boolean')invalid()
 if(typeof src.skin!=='string'||!/^[a-z0-9]{1,24}$/.test(src.skin))invalid()
 const {trail,marks,weather,acro,skin}=src
 if(!Array.isArray(trail)||trail.length!==1400||!Array.isArray(marks)||marks.length>450)invalid()
 const stream=typeof src.stream==='string'&&/^[a-z]{1,16}$/.test(src.stream)?src.stream:'stock'
 const rec={weather,acro,stable:src.stable===true,skin,stream,trail,marks,camTilt:src.camTilt,date:''}
 for(const k of scores){
    if(!validInt(src[k],k==='score'?9999999:10000))invalid()
    rec[k]=src[k]
 }
 const clean=hydrated(rec,course.id)
 if(!clean)invalid()
 return clean
}

export function bestMoment(marks){
 // Weighted sliding window, O(n). Center the clip on a sustained scoring run
 // with a slight preference for unusual opportunities and time for the exit.
 let left=0,sum=0,best=-1,peak=0
 const weight=([,delta,type])=>delta+(['flip','inverted','secret','bridge'].includes(type)?450:0)
 for(let i=0;i<marks.length;i++){
   sum+=weight(marks[i])
   while(marks[i][0]-marks[left][0]>4.9)sum-=weight(marks[left++])
   if(sum>best){best=sum;peak=(marks[left][0]+marks[i][0])*.5}
 }
 return Math.min(63,Math.max(0,peak-3.85))
}
