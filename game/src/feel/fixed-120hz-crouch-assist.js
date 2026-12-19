export function stepFixed120HzCrouchAssist(s,dt,foot){
  const p=s.p,k=s.keys
  const held=(a,b)=>Number(k.has(a)||k.has(b))
  let x=held('d','arrowright')-held('a','arrowleft')
  let y=held('s','arrowdown')-held('w','arrowup')
  const length=Math.hypot(x,y)
  p.sneak=k.has('shift')
  if(length){
    x/=length
    y/=length
    p.angle=Math.atan2(y,x)
  }
  if(s.dash>0){
    x=Math.cos(p.angle)
    y=Math.sin(p.angle)
  }
  const speed=s.dash?470:p.sneak?65:129
  const beforeX=p.x,beforeY=p.y
  const clear=(a,b)=>clearFooting(s,a,b)
  const nextX=p.x+x*dt*speed
  const nextY=p.y+y*dt*speed
  if(clear(nextX,p.y)) p.x=nextX
  if(clear(p.x,nextY)) p.y=nextY
  const travel=Math.hypot(p.x-beforeX,p.y-beforeY)
  p.moving=travel>.01
  p.step+=travel
  if(p.step>=17){
    p.step-=17
    foot(s,p)
    s.marks.push({x:p.x,y:p.y,angle:p.angle})
    if(s.marks.length>120) s.marks.shift()
  }
  if(s.dash&&travel){
    s.effects.push({x:p.x,y:p.y,life:.13,trail:true})
  }
  s.cool=Math.max(0,s.cool-dt)
  s.dash=Math.max(0,s.dash-dt)
  s.notice=Math.max(0,s.notice-dt)
  s.clock+=dt
  s.time+=dt
  s.flash=Math.max(0,s.flash-dt*2)
  s.timers=s.timers.map(v=>Math.max(0,v-dt))
  if(s.distance(s.trace.at(-1),[p.x,p.y])>6){
    s.trace.push([p.x,p.y])
    s.trail.push([p.x,p.y,s.clock])
  }
  while(s.trail.length&&s.clock-s.trail[0][2]>5) s.trail.shift()
  for(const list of [s.mist,s.echoes,s.effects]){
    for(let i=list.length-1;i>=0;i--){
      const a=list[i]
      a.life-=dt
      if(a.r) a.r+=dt*105
      if(a.life<=0) list.splice(i,1)
    }
  }
}
import {clearFooting} from '../core/wall-clipped-vision-cones.js'

export function drawFootprints(c,s){
  c.save()
  for(const mark of s.marks){
    c.beginPath()
    c.ellipse(mark.x,mark.y,mark.stone?5:4,2,mark.angle,0,Math.PI*2)
    c.fillStyle=mark.stone?'#ffdd95':'#94d6c15a'
    c.fill()
  }
  for(const trail of s.effects){
    if(!trail.trail) continue
    c.globalAlpha=trail.life*2
    c.fillStyle='#5effef'
    c.beginPath()
    c.ellipse(trail.x,trail.y-10,12,17,0,0,Math.PI*2)
    c.fill()
  }
  c.restore()
}

