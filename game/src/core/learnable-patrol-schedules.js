export function advanceLearnablePatrolSchedule(s,g,dt,footstep){
  const {kind,route}=g
  const turn=(angle,rate)=>{
    const diff=angle-g.a
    const shortest=Math.atan2(Math.sin(diff),Math.cos(diff))
    const limit=rate*dt
    g.a+=Math.max(-limit,Math.min(limit,shortest))
  }
  if(kind===5){
    g.a=2.34+.55*Math.sin(s.clock*1.2)
    return
  }
  g.investigate=Math.max(0,g.investigate-dt)
  if(kind===4&&s.trail.length){
    const scent=s.trail.find(t=>
      Math.hypot(g.x-t[0],g.y-t[1])<119)
    if(scent){
      g.target=scent
      g.investigate=.8
      g.wait=0
    }
  }
  if(g.wait>0){
    g.wait-=dt
    g.a+=Math.sin(s.clock*4+kind)*dt
    return
  }
  const distracted=g.investigate>0
  const point=distracted?g.target:route[g.stop]
  const dx=point[0]-g.x
  const dy=point[1]-g.y
  const d=Math.hypot(dx,dy)
  if(d<3){
    if(!distracted){
      g.stop=(g.stop+1)%route.length
      g.wait=kind===1?1.4:.7
    }else{
      g.wait=.25
    }
    return
  }
  turn(Math.atan2(dy,dx),kind===8?1:3)
  const speed=(kind===7?58:kind===4?45:32)
  const move=speed*(distracted?1.38:1)*dt
  const mx=dx/d*move
  const my=dy/d*move
  const before=[g.x,g.y]
  if(clearFooting(s,g.x+mx,g.y,6)) g.x+=mx
  if(clearFooting(s,g.x,g.y+my,6)) g.y+=my
  const walked=s.distance(before,[g.x,g.y])
  if(walked<move*.08){
    if(!distracted){
      g.stop=(g.stop+1)%route.length
      g.wait=.45
    }
    return
  }
  g.step+=walked
  if(g.step>=24){
    g.step-=24
    footstep(g)
  }
}

export function lureWatch(s,point,radius,type){
  for(const g of s.guards){
    if(g.kind===5||(!g.kind&&s.reset)) continue
    const extra=g.kind===9&&type===5?180:0
    const dist=s.distance([g.x,g.y],point)
    if(dist>radius+extra) continue
    g.target=point
    g.wait=0
    g.investigate=type===5?5:3
    g.state=2
  }
}

import {clearFooting} from './wall-clipped-vision-cones.js'
