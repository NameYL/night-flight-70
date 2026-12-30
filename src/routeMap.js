// True plan view. The footprints come from the same spatial hash as the drone.
// Coordinates follow the renderer (metres, positive X east, negative Z north).
const yellow='#ffda26',aqua='#73f3ea',red='#ff6276'
const lim=(n,a,b)=>Math.max(a,Math.min(n,b))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const centre=(a,b)=>({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5})
const streetSigns=[['339',120,-320],['安顺廊桥',0,-95],['九眼桥',0,-520],['双塔',-154,-590],['东岸灯市',400,-320],['北岸',0,-970],['浣花里站',-402,-410],['声波隧道',240,-589]]
export class RouteMap{
 constructor(editor,canvas){
   this.editor=editor;this.canvas=canvas;this.active=new Map()
   this.offX=0;this.offZ=0;this.width=1;this.height=1;this.scale=1
   this.rects=Array.from(new Set([...editor.g.world.grid.cells.values()].flat()))
   this.bind()
 }
 resize(){
   const {canvas}=this
   const {width,height}=canvas.getBoundingClientRect()
   if(width<=2||height<=2)return
   this.width=width;this.height=height
   this.dpr=Math.min(devicePixelRatio,2)
   const x=Math.round(width*this.dpr),y=Math.round(height*this.dpr)
   if(canvas.width!==x||canvas.height!==y){
     canvas.width=x;canvas.height=y
     this.fit()
   }
 }
 fit(){
   const points=this.editor.plan.points,x=points.map(p=>p[0]),z=points.map(p=>p[2])
   const xmin=Math.min(...x),xmax=Math.max(...x),zmin=Math.min(...z),zmax=Math.max(...z)
   this.offX=(xmin+xmax)/2;this.offZ=(zmin+zmax)/2
   this.scale=Math.max(.075,Math.min((this.width-85)/Math.max(80,xmax-xmin),(this.height-72)/Math.max(80,zmax-zmin),4))
   this.draw()
 }
 project(x,z){return {x:this.width*.5+(x-this.offX)*this.scale,y:this.height*.5+(z-this.offZ)*this.scale}}
 unproject({x,y}){return {x:(x-this.width*.5)/this.scale+this.offX,z:(y-this.height*.5)/this.scale+this.offZ}}
 centre(p){
   this.offX=p[0];this.offZ=p[2];this.draw()
 }
 keepVisible(){
   const p=this.editor.current,{x,y}=this.project(p[0],p[2])
   if(x<28||y<30||x>this.width-28||y>this.height-40)this.centre(p)
 }
 zoom(factor,p={x:this.width/2,y:this.height/2}){
   const a=this.unproject(p)
   this.scale=lim(this.scale*factor,.075,7)
   const b=this.unproject(p)
   this.offX+=a.x-b.x;this.offZ+=a.z-b.z
   this.draw()
 }
 offset(e){
   const rect=this.canvas.getBoundingClientRect()
   return {x:e.clientX-rect.x,y:e.clientY-rect.y}
 }
 bind(){
   const {canvas,active,editor:ed}=this
   canvas.addEventListener('pointerdown',e=>{
     if(active.size>=2||e.button>0)return
     const start=this.offset(e)
     canvas.setPointerCapture(e.pointerId)
     active.set(e.pointerId,start)
     if(active.size===2){this.end();return}
     const pts=ed.plan.points
     let hit=-1,best=e.pointerType==='touch'?19:13
     for(let j=0;j<pts.length;j++){
       const d=distance(start,this.project(pts[j][0],pts[j][2]))
       if(d<best){best=d;hit=j}
     }
     this.drag={hit,start}
     if(hit>=0){
       ed.pick(hit,false);this.drag.original=ed.current.slice()
       this.drag.before=ed.snapshot()
     }
   })
   canvas.addEventListener('pointermove',e=>{
     const prev=active.get(e.pointerId),d=this.drag
     if(!prev)return
     const pos=this.offset(e)
     if(active.size>1){
       const other=Array.from(active.values()).find(q=>q!==prev)
       const old=centre(other,prev),now=centre(other,pos)
       this.zoom(distance(other,pos)/Math.max(1,distance(other,prev)),old)
       this.offX-=(now.x-old.x)/this.scale;this.offZ-=(now.y-old.y)/this.scale
       this.draw()
     }else if(d&&d.hit>=0){
       if(distance(pos,d.start)>3||d.moved){
         d.moved=true
         ed.moveTo(d.original[0]+(pos.x-d.start.x)/this.scale,d.original[2]+(pos.y-d.start.y)/this.scale)
       }
     }else{
       this.offX=lim(this.offX-(pos.x-prev.x)/this.scale,-685,685)
       this.offZ=lim(this.offZ-(pos.y-prev.y)/this.scale,-1580,490)
       this.draw()
     }
     active.set(e.pointerId,pos)
   })
   for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
     if(!active.delete(e.pointerId))return
     this.end()
   })
   canvas.addEventListener('wheel',e=>{
     e.preventDefault()
     this.zoom(Math.exp(-e.deltaY*.0024),this.offset(e))
   },{passive:false})
   canvas.ondblclick=()=>this.fit()
 }
 end(){
   if(this.drag?.moved)this.editor.commit(this.drag.before)
   this.drag=null
 }
 draw(){
   const {editor:ed,canvas,width:w,height:h,dpr,scale:s}=this
   if(!dpr||!ed.course)return
   const c=canvas.getContext('2d'),alt=ed.current[1]
   const dark=c.createLinearGradient(0,0,w,h)
   dark.addColorStop(0,'#101c31');dark.addColorStop(1,'#080f22')
   c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle=dark;c.fillRect(0,0,w,h)
   const org=this.project(0,0),rad=51.7*s
   c.fillStyle='#144361';c.fillRect(org.x-rad,0,2*rad,h)
   c.fillStyle='#25546a';c.fillRect(org.x-rad-1,0,1,h);c.fillRect(org.x+rad,0,1,h)
   const step=s>.55?50:s>.23?100:200
   c.fillStyle='#92ddfe16'
   for(let x=org.x%(step*s);x<w;x+=step*s)c.fillRect(x,0,1,h)
   for(let y=org.y%(step*s);y<h;y+=step*s)c.fillRect(0,y,w,1)
   const m=this.unproject({x:0,y:0}),n=this.unproject({x:w,y:h})
   for(const o of this.rects){
     if(o.x0>n.x||o.z0>n.z||o.x1<m.x||o.z1<m.z)continue
     const u=org.x+o.x0*s,v=org.y+o.z0*s
     const a=(o.x1-o.x0)*s,b=(o.z1-o.z0)*s
     if(a+b<3)continue
     const blocked=o.y0-.65<alt&&o.y1+.65>alt
     c.fillStyle=blocked?'#546582b0':'#91b7df1c'
     c.fillRect(u,v,a,b)
     if(a>11&&b>10){
       c.strokeStyle=blocked?'#99b1d35c':'#a4c6f423';c.lineWidth=.8;c.strokeRect(u,v,a,b)
     }
   }
   const text=(label,x,y,color,size=11)=>{
     c.font='650 '+size+'px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle'
     c.fillStyle=color;c.fillText(label,x,y)
   }
   for(const [name,x,z] of streetSigns){
     const a=this.project(x,z)
     if(a.x>25&&a.x<w-25&&a.y>13&&a.y<h-21)text(name,a.x,a.y,'#b3c8e3a8',11)
   }
   const points=ed.plan.points.map(([x,,z])=>this.project(x,z))
   const line=(a,b,color,weight)=>{
     c.strokeStyle=color;c.lineWidth=weight;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
   }
   const dot=(p,r,color)=>{
     c.fillStyle=color;c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fill()
   }
   c.lineJoin='round'
   for(let i=0;i<points.length;i++){
     const a=points.at(i-1),b=points[i],sel=i===ed.index
     const color=ed.problems.has(i)?red:sel?yellow:aqua
     line(a,b,'#071127ee',5);line(a,b,color,sel?3:1.85)
     if(distance(a,b)>34){
       c.save();c.translate((a.x+b.x)*.5,(a.y+b.y)*.5);c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
       c.fillStyle=color;c.beginPath();c.moveTo(-3,-4.2);c.lineTo(5,0);c.lineTo(-3,4.2);c.fill();c.restore()
     }
   }
   const dense=s<.35
   for(let i=0;i<points.length;i++){
     if(i===ed.index)continue
     const p=points[i],r=i&&dense?4:!i?8:6
     const color=ed.problems.has(i)?red:!i?'#fff':ed.rims.has(i)?'#ffb66a':aqua
     dot(p,r+1.4,'#050a19');dot(p,r,color);dot(p,r-2.2,'#071122')
     if(!i)text('1',p.x,p.y,'white',9)
   }
   const select=points[ed.index]
   const col=ed.problems.has(ed.index)?red:yellow
   dot(select,18,col+'42');dot(select,12.6,'#081226');dot(select,11.2,col)
   text(String(ed.index+1),select.x,select.y,'#051632',12)
   const u=[1,2,5,10,20,50,100,200,500].reverse().find(v=>v*s<=Math.min(w*.2,80))||1
   const width=u*s
   c.fillStyle='#061229bc';c.fillRect(6,h-27,width+72,22)
   c.fillStyle='white';c.fillRect(13,h-16,width,1.4);c.fillRect(13,h-20,1,6);c.fillRect(13+width,h-20,1,6)
   text(u+' m',width+42,h-15,'#c3dcea',10)
   text('N ↑',w-24,h-17,'white',12)
 }
}
