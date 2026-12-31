// Cut pedestrian paths at every intersection before submitting their
// instanced rectangles. Adjacent pieces share boundaries and the same
// world-space paving texture, avoiding flicker in low oblique approaches.
const plots=new WeakMap()
export function pave(k,x,z,w,d,tint=0xa18b71,priority=1,material='pave'){
 if(!plots.has(k))plots.set(k,[])
 plots.get(k).push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,tint,priority,material})
}
export function reserve(k,x,z,w,d){
 pave(k,x,z,w,d,0,100,null)
}
function cut([x0,x1,z0,z1],mask,pieces){
 const a=Math.max(x0,mask.x0),b=Math.min(x1,mask.x1)
 const c=Math.max(z0,mask.z0),d=Math.min(z1,mask.z1)
 if(a>=b||c>=d){pieces.push([x0,x1,z0,z1]);return}
 if(c-z0>.0001)pieces.push([x0,x1,z0,c])
 if(z1-d>.0001)pieces.push([x0,x1,d,z1])
 if(a-x0>.0001)pieces.push([x0,a,c,d])
 if(x1-b>.0001)pieces.push([b,x1,c,d])
}
export function finishPaths(k){
 for(const [x,y,z,w,h,d,kind] of k.solids){
   if(kind==='building'&&w>=5&&d>=4&&y-h*.5<.02)reserve(k,x,z,w,d)
 }
 const all=(plots.get(k)||[]).sort((a,b)=>b.priority-a.priority)
 for(let i=0;i<all.length;i++){
   const p=all[i]
   if(!p.material)continue
   let parts=[[p.x0,p.x1,p.z0,p.z1]]
   for(let j=0;j<i&&parts.length;j++){
     const mask=all[j]
     if(p.x0>=mask.x1||p.x1<=mask.x0||p.z0>=mask.z1||p.z1<=mask.z0)continue
     const remainder=[]
     for(const fragment of parts)cut(fragment,mask,remainder)
     parts=remainder
   }
   for(const [a,b,c,d] of parts){
     k.stamp('box',p.material,(a+b)*.5,-.067,(c+d)*.5,b-a,.242,d-c,p.tint)
   }
 }
 plots.delete(k)
}
