// A small offline QR encoder for the one fixed-size local room URL.
// Version 4-L, byte mode, one data block (80 bytes), 20 check bytes, mask 0.
// Never pass an invitation, address or seat token to an online QR service.
function bytes(text){
 const data=new TextEncoder().encode(text)
 if(data.length>78)return null
 const out=[0x40|(data.length>>4)]
 let carry=data.length<<4
 for(const b of data){
   out.push((carry&240)|(b>>4));carry=b<<4
 }
 out.push(carry&240)
 for(let i=0;out.length<80;i++)out.push(i%2?0x11:0xec)
 const mul=(a,b)=>{
   let product=0
   while(b){
     if(b&1)product^=a
     b>>=1;a=(a<<1)^((a&128)?285:0)
   }
   return product
 }
 const poly=[1]
 for(let i=0,a=1;i<20;i++,a=mul(a,2)){
   poly.push(0)
   for(let j=i+1;j>=1;j--)poly[j]^=mul(poly[j-1],a)
 }
 const tail=Array(20).fill(0)
 for(const b of out){
   const f=b^tail.shift()
   tail.push(0)
   for(let i=0;i<20;i++)tail[i]^=mul(poly[i+1],f)
 }
 return out.concat(tail)
}
export function roomCode(url){
 const data=bytes(url)
 if(!data)return ''
 const n=33,m=Array.from({length:n},()=>Array(n).fill(null))
 const dot=(x,y,b)=>{if(m[y]&&x>=0&&x<n)m[y][x]=!!b}
 for(let i=0;i<n;i++){dot(i,6,!(i%2));dot(6,i,!(i%2))}
 for(const [x,y] of [[3,3],[29,3],[3,29]])for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const d=Math.max(Math.abs(i),Math.abs(j));dot(x+i,y+j,d!==2&&d!==4)
 }
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)dot(26+i,26+j,Math.max(Math.abs(i),Math.abs(j))!==1)
 const format=0x77c4
 for(let i=0;i<15;i++){
   const f=(format>>i)&1
   if(i<8)dot(8,i<6?i:i+1,f)
   else dot(i===8?7:14-i,8,f)
   if(i<8)dot(n-1-i,8,f)
   else dot(8,n-15+i,f)
 }
 dot(8,n-8,true)
 let at=0,up=true
 for(let right=n-1;right>=1;right-=2){
   if(right===6)right--
   for(let i=0;i<n;i++){
     const y=up?n-1-i:i
     for(let x=right;x>=right-1;x--){
       if(m[y][x]!==null)continue
       const bit=(data[at>>3]>>(7-(at%8)))&1
       dot(x,y,bit^Number((x+y)%2===0));at++
     }
   }
   up=!up
 }
 let path=''
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y][x])path+='M'+x+' '+y+'h1v1h-1z'
 return '<svg viewBox="-4 -4 41 41" role="img" aria-label="本次局域网房间二维码" shape-rendering="crispEdges"><path fill="white" d="M-4 -4h41v41h-41z"/><path fill="black" d="'+path+'"/></svg>'
}
