// Heading-up race display. Project the actual teaching line and both sides
// of the next branch, including the opposite bank beyond a hairpin.
const cyan='#78e9ff',violet='#ef87ff',yellow='#ffda20'
function dot(ctx,x,y,r,color){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
}
export function radar(canvas,f){
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 const w=canvas.width,h=canvas.height
 ctx.clearRect(0,0,w,h)
 const {course:c,p,yaw,index}=f,n=c.gates.length
 const cs=Math.cos(yaw),sn=Math.sin(yaw),x=w*.5,y=h*.705
 const convert=g=>{
   const dx=g.p.x-p.x,dz=g.p.z-p.z
   return [x+(cs*dx-sn*dz)*1.06,y+(sn*dx+cs*dz)*1.06]
 }
 ctx.save()
 ctx.beginPath();ctx.ellipse(x,h*.5,178,154,0,0,Math.PI*2)
 ctx.clip()
 const bg=ctx.createRadialGradient(x,y,12,x,y,224)
 bg.addColorStop(0,'#0611289e');bg.addColorStop(.7,'#03132877');bg.addColorStop(1,'#04132600')
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
 ctx.strokeStyle='#ecfbff42';ctx.lineWidth=1.4;ctx.setLineDash([4,7])
 for(const meters of [75,150]){
    ctx.beginPath();ctx.arc(x,y,meters*1.06,0,Math.PI*2);ctx.stroke()
 }
 const point=j=>c.gates[(j+n)%n]
 const lane=(i,j,color,thick)=>{
   ctx.strokeStyle=color;ctx.lineWidth=thick
   ctx.beginPath();ctx.moveTo(...convert(i));ctx.lineTo(...convert(j));ctx.stroke()
 }
 const lineOffset=f.lap||index>2?-3:-index-1
 ctx.setLineDash([]);ctx.lineCap='round';ctx.lineJoin='round'
 for(let i=lineOffset;i<7;i++){
   const at=(index+i+n)%n
   const a=at===n-1&&!f.lap&&index+i<0?{p:c.start}:point(at)
   lane(a,point(at+1),i< -1?'#e7faff42':i===-1?yellow:'#64dfffbb',i< -1?3:4)
   if(i>=-1){
     const b=c.choices[(at+1)%n][1],q=c.choices[at][1]
     if(q||b){
       ctx.setLineDash([6,5]);lane(q||a,b||point(at+1),violet,3.3);ctx.setLineDash([])
       if(b)dot(ctx,...convert(b),5,violet)
     }
   }
 }
 for(let i=0;i<7;i++){
   const [xx,yy]=convert(point(index+i))
   dot(ctx,xx,yy,i?5:10,i?cyan:yellow)
   if(!i)dot(ctx,xx,yy,4.7,'#17223c')
 }
 ctx.globalCompositeOperation='destination-in'
 const fade=ctx.createRadialGradient(x,h/2,64,x,h/2,171)
 fade.addColorStop(0,'#fff');fade.addColorStop(.64,'#ffffffed');fade.addColorStop(1,'#ffffff00')
 ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);ctx.restore()
 ctx.beginPath();ctx.moveTo(x,y-20);ctx.lineTo(x-13,y+11);ctx.lineTo(x,y+6);ctx.lineTo(x+13,y+11);ctx.closePath()
 ctx.strokeStyle='#061327';ctx.lineWidth=5;ctx.stroke();ctx.fillStyle='#fff';ctx.fill()
}
