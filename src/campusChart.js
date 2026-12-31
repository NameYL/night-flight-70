// This plan is drawn from the live map's street centre lines, footprint
// envelopes and water triangles. Only the visual layer is cached; revisiting
// a campus or changing the window size never reuses an obsolete projection.
const pi=Math.PI,tau=pi*2,ink='#061222',aqua='#6ceaf2'
const cache=new WeakMap()
const axes={
 xipu:[3,-159,432,868],emei:[-22,-109,391,737],east:[88,-139,341,795],tangshan:[39,-59,433,726]
}
const fields={xipu:[-43,-470],east:[0,-360],tangshan:[-248,-24]}
const rails={east:198,tangshan:193,emei:-193}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const path=(g,points,color,width=1)=>{
 g.beginPath()
 points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
 g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
const dot=(g,x,y,r,c)=>{
 g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()
}
const rect=(g,x,y,w,h,c)=>{
 g.fillStyle=c;g.fillRect(x,y,w,h)
}
function plan(k,width,height,res){
 const prev=cache.get(k)
 if(prev?.width===width&&prev.height===height&&prev.res===res)return prev
 const surface=document.createElement('canvas')
 surface.width=Math.round(width*res)
 surface.height=Math.round(height*res)
 const g=surface.getContext('2d')
 g.setTransform(res,0,0,res,0,0)
 const [mx,mz,dx,dz]=axes[k.id]
 const f=Math.min((width-23)/dz,(height-11)/dx)
 const X=z=>width*.5+(mz-z)*f,Y=x=>height*.5+(x-mx)*f
 const pt=p=>[X(p.z),Y(p.x)]
 rect(g,0,0,width,height,'#0b1f2c')
 // Contours in a shallow relief, computed on the same terrain as flight.
 if(k.id==='emei'||k.id==='tangshan'){
   const step=3.5
   for(let x=0;x<width;x+=step)for(let y=0;y<height;y+=step){
     const h=k.grid.ground({x:mx+(y-height*.5)/f,z:mz+(width*.5-x)/f})
     if(h<1)continue
     g.globalAlpha=.22+.57*Math.min(1,h/92)
     rect(g,x,y,step+.5,step+.5,h%16<4?'#3f7b69':'#214d47')
   }
   g.globalAlpha=1
 }
 for(const {x,z,w,d,path:walk} of k.roadPlan){
   rect(g,X(z+d*.5),Y(x-w*.5),Math.max(.56,d*f),Math.max(.56,w*f),walk?'#234355':'#365567')
 }
 const v=k.lakeVertices
 g.beginPath()
 for(let i=0;i<v.length;i+=9){
   g.moveTo(X(v[i+2]),Y(v[i]))
   g.lineTo(X(v[i+5]),Y(v[i+3]))
   g.lineTo(X(v[i+8]),Y(v[i+6]))
   g.closePath()
 }
 g.fillStyle='#156084';g.fill()
 if(k.id==='tangshan'){
   g.beginPath();g.ellipse(X(-247),Y(-13),13.21*f,18.31*f,0,0,tau)
   g.fillStyle='#2e89a5';g.fill()
 }
 for(const [x,y,z,w,h,d,kind] of k.solids){
   const u=X(z),v=Y(x)
   if(u+d*f*.5<0||u-d*f*.5>width||v+w*f*.5<0||v-w*f*.5>height)continue
   if(kind==='tree'){
     dot(g,u,v,f*clamp(.711*h,2.4,5.14),k.id==='tangshan'?'#655536':'#26544e')
     continue
   }
   if(w*d<8.5||kind!=='bridge'&&h<1.38&&y<2.5)continue
   const deck=kind==='bridge',X0=u-d*f*.5,Y0=v-w*f*.5
   rect(g,X0,Y0,d*f,w*f,deck?'#5d7380':y+h*.5>24?'#466575':'#304b5f')
   if(!deck&&d*w>370){
     rect(g,X0,Y0,d*f,.61,'#627e8b')
     rect(g,X0,Y0,.58,w*f,'#526d79')
   }
 }
 if(fields[k.id]){
   const [x,z]=fields[k.id],u=X(z),v=Y(x)
   g.beginPath();g.moveTo(u-40*f,v-43*f)
   g.arc(u+40*f,v,43*f,-pi/2,pi/2);g.arc(u-40*f,v,43*f,pi/2,pi*1.5)
   g.closePath();g.fillStyle='#244e4c';g.fill()
   g.lineWidth=6*f;g.strokeStyle='#906959';g.stroke()
   g.strokeStyle='#50846d';g.lineWidth=.73;g.strokeRect(u-52*f,v-26*f,104*f,52*f)
 }
 if(k.id==='east'){
   dot(g,X(-108),Y(0),13*f,'#319abb')
   g.beginPath();g.arc(X(-108),Y(0),29*f,0,tau);g.lineWidth=6.8*f;g.strokeStyle='#85a6b6';g.stroke()
 }
 if(rails[k.id]){
   const y=Y(rails[k.id])
   const a=k.id==='emei'?X(-263):width,b=k.id==='emei'?X(131):0
   path(g,[[b,y],[a,y]],'#0b1724',4)
   g.setLineDash([2,3]);path(g,[[b,y],[a,y]],'#90abbd',1.48);g.setLineDash([])
 }
 for(let i=-18;i<19;i++){
   rect(g,X(i*100),0,.65,height,'#cbedff17')
   rect(g,0,Y(i*100),width,.65,'#cbedff17')
 }
 const fade=g.createLinearGradient(0,0,width,0)
 for(const [x,c] of [[0,'#061222dc'],[.19,'#06122249'],[.78,'#06122235'],[1,'#061222ce']])fade.addColorStop(x,c)
 rect(g,0,0,width,height,fade)
 const result={width,height,res,surface,X,Y,pt,f}
 cache.set(k,result)
 return result
}
export function campusChart(atlas){
 const {route:c,g:game,spot,root}=atlas
 const k=game.world.campus,canvas=root.querySelector('.campusChart')
 if(!k||!canvas||k.id!==c.id)return
 // A phone's browser bars and bottom inset can vary independently of the
 // CSS aspect ratio. Only use the measured gap above the actual actions.
 const wrap=canvas.parentElement
 const portrait=matchMedia('(max-aspect-ratio:112/100)').matches
 if(portrait){
   const top=root.querySelector('.atlasPanel p').getBoundingClientRect().bottom
   const height=Math.floor(root.querySelector('footer').getBoundingClientRect().top-top-
      root.querySelector('.atlasStops').offsetHeight-38)
   wrap.style.setProperty('--pocketChart',height>=62?'block':'none')
   wrap.style.setProperty('--pocketHeight',Math.max(0,height)+'px')
 }
 const W=canvas.clientWidth,H=canvas.clientHeight
 if(W<75||H<36)return
 const res=clamp(devicePixelRatio,1.75,2.5)
 canvas.width=Math.round(W*res);canvas.height=Math.round(H*res)
 const ctx=canvas.getContext('2d')
 ctx.setTransform(res,0,0,res,0,0)
 const narrow=H<126
 const scale=clamp(W/505,.76,1.52)
 const size=clamp(Math.min(H*.23,48*scale),26,64)
 const h=narrow?H:H-size
 const {surface,pt,X,Y,f}=plan(k,W,h,res)
 ctx.drawImage(surface,0,0,W,h)
 const tone='#'+c.color.toString(16).padStart(6,'0')
 const profile=c.gates,all=c.allGates
 const alt=all.map(g=>g.p.y),max=Math.max(...alt),min=Math.min(...alt)
 const coords=profile.map(g=>pt(g.p)),main=[...coords,coords[0]]
 const text=(msg,x,y,sz,color,align='left')=>{
    ctx.textAlign=align;ctx.textBaseline='middle'
    ctx.font='bold '+(sz*scale)+'px "Avenir Next", "PingFang SC", sans-serif'
    ctx.fillStyle=color;ctx.fillText(msg,x,y)
 }
 const line=(points,col)=>{
   path(ctx,points,'#020b17d0',4.52*scale)
   path(ctx,points,col,2.12*scale)
 }
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,h);ctx.clip()
 ctx.lineCap='round';ctx.lineJoin='round'
 line(main,tone)
 const altY=y=>H-5-(y-min)/(max-min)*(size-13)
 const altX=g=>W*.194+g.progress/c.length*W*.77
 const elevation=g=>[altX(profile[g.i]),altY(g.p.y)]
 const forks=[]
 for(const g of profile){
   const i=g.i,p=coords[i]
   if(c.splits.includes(i))dot(ctx,...p,2.79*scale,'#fff')
   const other=c.choices[i][1]
   if(!other)continue
   const n=c.choices[i+1],b=c.choices[i-1]
   const path=[b[1]||b[0],other,n[1]||n[0]]
   line(path.map(v=>pt(v.p)),'#ec88ff')
   dot(ctx,...pt(other.p),2.49*scale,'#f6c5ff')
   forks.push(path.map(elevation))
 }
 dot(ctx,...coords[0],5*scale,tone)
 dot(ctx,...coords[0],2.7*scale,ink)
 for(const [,p] of c.scenes){
    dot(ctx,X(p[2]),Y(p[0]),3.4*scale,ink)
    dot(ctx,X(p[2]),Y(p[0]),2.1*scale,aqua)
 }
 const [title,p,aim]=spot||['竞速起点',c.start.toArray(),profile[0].p.toArray()]
 const color=spot?aqua:tone
 const u=X(p[2]),v=Y(p[0]),a=Math.atan2(aim[0]-p[0],p[2]-aim[2])
 const bar=100*f
 const left=14*scale,top=u<W*.5&&v>h*.48?23*scale:h-12*scale
 ctx.shadowBlur=3;ctx.shadowColor='#061222'
 text('100 m',left,top-9*scale,10.5,'#c8deef')
 path(ctx,[[left,top-2],[left,top],[left+bar,top],[left+bar,top-2]],'#c0e0f7',1.48)
 text('N  →',W-left,u>=W*.5&&v<h*.52?h-15.5*scale:15.5*scale,12.87,'#e3f7ff','right')
 ctx.save();ctx.translate(u,v);ctx.rotate(a)
 const cone=ctx.createLinearGradient(0,0,52*scale,0)
 cone.addColorStop(0,color+'b0');cone.addColorStop(1,color+'00')
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,53*scale,-.558,.558);ctx.closePath()
 ctx.fillStyle=cone;ctx.fill()
 dot(ctx,0,0,10.31*scale,ink);dot(ctx,0,0,9.167*scale,color)
 ctx.beginPath();ctx.moveTo(6.91*scale,0);ctx.lineTo(-4.43*scale,-5.89*scale)
 ctx.lineTo(-2.14*scale,0);ctx.lineTo(-4.43*scale,5.89*scale);ctx.closePath();ctx.fillStyle=ink;ctx.fill()
 ctx.restore()
 const lh=12.3*scale,dir=u<W*.5?-1:1
 const anchor=dir<0?left:W-left
 const labelY=clamp(v,lh*1.64,h-lh*1.65)
 ctx.font='bold '+12*scale+'px "Avenir Next","PingFang SC", sans-serif'
 const span=ctx.measureText(title).width+14*scale
 const tx=dir<0?anchor:anchor-span
 const join=dir<0?tx+span:tx
 if(Math.abs(join-u)>14*scale&&dir*(join-u)>0){
   const xe=u+12*dir*scale,ye=labelY<h*.5?labelY+2:labelY-2
   path(ctx,[[xe,v],[xe+12*dir*scale,ye],[join,ye]],color,1.11)
   rect(ctx,tx,labelY-lh,span,2*lh,ink+'ec')
   rect(ctx,dir<0?tx:tx+span-2,labelY-lh,2,2*lh,color)
   text(title,tx+.5*span,labelY+.4,12.04,color,'center')
 }
 ctx.restore()
 if(!narrow){
   rect(ctx,0,h,W,size,'#071429')
   rect(ctx,0,h,W,.71,'#426077')
   text(Math.round(min)+'–'+Math.round(max)+' m',14*scale,h+.521*size,12.3,'#bfcee2')
   const altLine=profile.map(elevation)
   altLine.push([W*.964,altY(profile[0].p.y)])
   path(ctx,altLine,tone,1.713*scale)
   ctx.lineTo(W*.964,H);ctx.lineTo(W*.194,H);ctx.closePath();ctx.fillStyle=tone+'27';ctx.fill()
   for(const g of profile)if(c.splits.includes(g.i)){
     const x=altX(g)
     rect(ctx,x,h+4,.72,size-6,'#99b5cc58')
   }
   for(const curve of forks)path(ctx,curve,'#e98bff',1.79*scale)
 }
}
