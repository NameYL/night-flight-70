// Closed loop virtual sticks only. No direct changes to position, time or score.
export function routePilot(f,branch='main'){
  const c=f.course,p=f.p,v=f.v
  const at=i=>{
    const n=(i+c.gates.length)%c.gates.length
    const secret=branch==='purple'||(Array.isArray(branch)&&branch.includes(n))
    return c.choices[n][+secret]||c.gates[n]
  }
  const a=at(f.index).p,b=at(f.index+1).p
  const dx=a.x-p.x,dz=a.z-p.z
  const dist=Math.hypot(dx,dz)
  const angle=Math.atan2(-dx,-dz)
  const turnTo=Math.atan2(a.x-b.x,a.z-b.z)
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
  const clamp=x=>Math.max(-1,Math.min(x,1))
  const bend=Math.max(Math.abs(at(f.index).turn||0),Math.abs(wrap(turnTo-angle)))
  const lead=Math.max(0,Math.min(.93,(Math.min(f.speed*.68,19)-dist)/Math.max(11,Math.min(f.speed*.68,19))))
  const goal=angle+lead*wrap(turnTo-angle)
  const err=wrap(goal-f.yaw)
  const turn=-clamp(err*3.65-f.rate.y*.31)
  const local=Math.cos(f.yaw)*dx-Math.sin(f.yaw)*dz
  const lateral=Math.cos(f.yaw)*v.x-Math.sin(f.yaw)*v.z
  const side=clamp((local-lateral*.22)*.147+Math.sin(wrap(f.yaw-turnTo))*lead*.67)
  const lift=clamp((a.y-p.y-v.y*.16)*.162)
  const corner=bend>.68||Math.abs(err)>.48
  const boost=!corner&&Math.abs(err)<.145&&f.energy>31
  const maxVel=bend>1.08?25:bend>.75?31:38
  let forward=corner&&f.speed>maxVel?.27:1
  if(dist<1.3)return {forward,turn:0,lift:0,side:0,boost}
  return {forward,turn,lift,side,boost}
}
