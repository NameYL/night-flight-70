// Velocity control in the horizontal frame of the nose. The simulator
// still integrates mass, gravity, wind, aero drag and contact impulses.
export const gears=[
  {id:'cine',label:'柔和',speed:10,vertical:3.8,yaw:1.03,accel:10,brake:17},
  {id:'normal',label:'标准',speed:26,vertical:8,yaw:1.63,accel:21,brake:42},
  {id:'sport',label:'运动',speed:40,vertical:13,yaw:2.08,accel:29,brake:49}
]
export const gearFor=id=>gears.find(x=>x.id===id)||gears[1]
export const flightName=f=>f.acro?'专业 Acro':f.stable?'美国手':'街机模式'
export function cycleFlight(f){
  const stable=!f.stable&&!f.acro
  f.acro=!!f.stable
  f.stable=stable
}
const bound=(n,m)=>Math.min(m,Math.max(-m,n))
const servo=(current,goal,rate,dt)=>goal+(current-goal)*Math.exp(-rate*dt)
export function velocityMode(f,dt,input,wind,drag,floor){
  const {v,p,rate,mass}=f,gear=gearFor(f.gear)
  // Independent yaw and climb rates. Never steer toward a gate in this mode.
  const yaw=-input.turn*gear.yaw
  rate.y=servo(rate.y,yaw,yaw?10:19,dt)
  f.yaw+=rate.y*dt
  if(Math.abs(f.yaw)>Math.PI)f.yaw-=Math.sign(f.yaw)*Math.PI*2
  const cos=Math.cos(f.yaw),sin=Math.sin(f.yaw)
  const speed=f.boost?Math.max(29,gear.speed+16):gear.speed
  const {forward,side,lift}=input
  const strength=Math.hypot(forward,side)
  const scale=speed/Math.max(1,strength)
  const vx=(side*cos-forward*sin)*scale,vz=(-forward*cos-side*sin)*scale
  const stopping=strength===0
  const damping=stopping?9.4:5.9
  const dx=(vx-v.x)*damping,dz=(vz-v.z)*damping
  const decel=stopping||dx*v.x+dz*v.z<0
  const limit=decel?gear.brake+(f.speed>gear.speed?12:0):gear.accel+(f.boost?12:0)
  const factor=Math.min(1,limit/Math.max(.001,Math.hypot(dx,dz)))
  // Leave light buffeting in translation. Once centered, compensate the
  // entire wind estimate so position holds even during a weather transition.
  const drift=Math.min(1,strength)*.27/mass
  const ax=dx*factor+wind.x*drift,az=dz*factor+wind.z*drift
  // Approach the surface and the ceiling gently. Walls still require the pilot.
  const vy=Math.min(Math.max(0,Math.min(gear.vertical,(336-p.y)*2.3)),
    Math.max(-Math.max(0,(p.y-floor-.72)*2.3),lift*gear.vertical))
  const ay=bound((vy-v.y)*(lift?8:13),lift?24:38)
  wind.set(ax,ay,az).multiplyScalar(mass).addScaledVector(v,drag)
  // Tilt the actual aircraft into acceleration and aerodynamic drag.
  // The gimbal is independent and stays level during sideways movement.
  const x=wind.x/mass,z=wind.z/mass
  const bank=bound(-Math.atan2(x*cos-z*sin,25),.63)
  const pitch=bound(Math.atan2(x*sin+z*cos,25),.57)
  f.bank=servo(f.bank,bank,7.8,dt)
  f.tilt=servo(f.tilt,pitch,7.8,dt)
  f.holding=stopping&&!lift&&!input.turn&&f.speed<.12&&Math.abs(rate.y)<.02
}
