// Work in metres. Segment the kerbs, paint and stop bars at real
// intersections; crossing a street should not mean clearing a raised line.
export function roadDetails(k){
 const streets=k.streets
 for(const r of streets){
   const {x,z,w,d,path}=r,horiz=w>d,
      min=horiz?x-w/2:z-d/2,max=horiz?x+w/2:z+d/2,axis=horiz?z:x,span=horiz?d:w
   function runs(offset,margin=0,mark=false){
     let pieces=[[min,max]]
     for(const p of streets){
       if(p===r||mark&&p.path&&!path)continue
       const pos=horiz?p.z:p.x,len=horiz?p.d:p.w
       if(Math.abs(axis+offset-pos)>len/2+.249)continue
       const a=horiz?p.x:p.z,b=(horiz?p.w:p.d)*.5
       const u=a-b-margin,v=a+b+margin
       pieces=pieces.flatMap(([l,r])=>{
         if(l>=v||r<=u)return [[l,r]]
         const list=[]
         if(l<u-.15)list.push([l,u])
         if(r>v+.15)list.push([v,r])
         return list
       })
     }
     return pieces
   }
   const stripe=(a,b,offset,t,y,h,col,lit=0)=>{
      if(b<a+.035)return
      const mid=(a+b)*.5
      k.box(horiz?mid:x+offset,y,horiz?z+offset:mid,horiz?b-a:t,h,horiz?t:b-a,col,0,lit)
   }
   for(const s of [-1,1]){
     const off=(span*.5-.121)*s
     for(const [a,b] of runs(off,.013)){
       stripe(a,b,off,path?.247:.322,.076,path?.081:.131,path?0xb4a590:0xb4b6b2)
       if(!path&&b-a>3.71){
         stripe(a+.069,b-.069,off-s*.379,.131,.064,.009,0xe2dfcc)
         stripe(a+.056,b-.056,off-s*.218,.173,.062,.011,0x363d44)
         for(let t=a+7;t+2<b;t+=18.74){
           stripe(t,t+1.014,off-s*.584,.364,.069,.016,0x363637)
           for(let i=1;i<=5;i++)stripe(t+.16*i,t+.16*i+.054,off-s*.584,.36,.079,.011,0x77736b)
         }
       }
     }
   }
   if(path)continue
   for(const [a,b] of runs(0,1.89,true)){
     const wide=span>16.34
     if(b-a<4)continue
     if(wide)for(const s of [-1,1])stripe(a+.423,b-.423,s*.133,.116,.071,.012,0xe3bd63)
     for(let t=a+.26;t<b-1.1;t+=8.81){
       const end=Math.min(t+4.279,b-.27)
       if(wide)for(const s of [-1,1])stripe(t,end,s*span*.225,.101,.073,.011,0xece9db)
       else stripe(t,end,0,.141,.069,.012,0xe8cd8a)
     }
     if(b-a<27||k.id==='tangshan')continue
     for(const s of [-1,1]){
       const t=s===1?b-.262:a+.262
       stripe(t-.109,t+.109,s*span*.235,span*.402,.072,.014,0xe2e2d9)
     }
   }
 }
 streets.length=0
}

export function streetLamp(k,x,z,h,c,vintage){
 const base=0x25313e,full=k.id==='tangshan'||vintage
 k.post(x,h*.5,z,.098,h,0x40444b)
 k.post(x,.468,z,.173,.874,base)
 k.post(x,.142,z,.27,.203,0x474444)
 k.post(x,.921,z,.16,.11,0xb59775)
 k.post(x,h-.115,z,.158,.341,base)
 if(full){
   k.post(x,h,z,.389,.114,base)
   k.post(x,h+.421,z,.278,.719,c,2.64)
   for(const s of [-1,1])for(const t of [-1,1])k.box(x+.243*s,h+.4,z+.237*t,.054,.85,.054,base)
   k.box(x,h+.843,z,.861,.107,.861,base)
   k.stamp('pine','solid',x,h+1.066,z,1.225,.367,1.225,0x413c3a,.78539)
   k.post(x,h+1.221,z,.067,.21,0xb28559)
 }else{
   k.post(x,h+.031,z,.261,.091,base)
   k.post(x,h+.246,z,.237,.347,c,3.13)
   k.post(x,h+.48,z,.407,.166,base)
   k.post(x,h+.582,z,.325,.073,0x676267)
 }
 k.pool(x,z,10,10,c,.412)
 k.glows.push(x,h+(full?.406:.241),z)
}
