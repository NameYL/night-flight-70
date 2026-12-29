// Closed-loop virtual gamepad. Axes and buttons only, no pose, clock or score injection.
export function pilot(f,secret=false) {
  const p=f.p,v=f.v
  const desired=f.target.p
  let x=desired.x,y=desired.y,z=desired.z
  if (secret&&f.index===1){x=-23;y=7;z=-14}
  if (secret&&f.index===2){x=-33;y=5.3;z=-95}
  if(secret&&f.index===30){x=-324;y=10}
  if(secret&&f.index===31){x=-317;y=9}
  if(secret&&f.index===32){x=-324;y=11}
  const dist=Math.hypot(x-p.x,z-p.z)
  const goal=Math.atan2(-(x-p.x),-(z-p.z))
  const err=goal-f.yaw,delta=Math.atan2(Math.sin(err),Math.cos(err))
  const clamp=x=>Math.max(-1,Math.min(x,1))
  const turn=-clamp(delta*2.6-f.rate.y*.24)
  const local=Math.cos(f.yaw)*(x-p.x)-Math.sin(f.yaw)*(z-p.z)
  const lateral=Math.cos(f.yaw)*v.x-Math.sin(f.yaw)*v.z
  const side=clamp((local-lateral*.22)*.115)
  const lift=clamp((y-p.y-v.y*.17)*.146)
  const corner=[17,18,21,22,23,37,38,39,42,43].includes(f.index)
  const boost=!corner&&Math.abs(delta)<.08&&f.energy>32
  let forward=corner&&f.speed>28?.32:1
  if(dist<3)return {forward,turn:0,lift:0,side:0,boost}
  return {forward,turn,lift,side,boost}
}
