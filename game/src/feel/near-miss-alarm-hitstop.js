export function triggerNearMissAlarmHitstop(s,alarm){
  if(alarm){
    s.alarms++
    s.alert=.55
    s.recovery=2.4
    s.message='ALARM   '+s.alarms+'/3'
    if(s.alarms>=3) s.screen='report'
  } else {
    s.misses++
    s.message='NEAR MISS   +1'
  }
  s.events.push([s.p.x,s.p.y])
  s.freeze=alarm?.125:.065
  s.flash=alarm?1:.5
  s.notice=1.6
  s.sounds.push({type:alarm?'alarm':'seal',x:s.p.x})
  for(let i=0;i<16;i++){
    const angle=Math.PI*i/8
    s.effects.push({
      x:s.p.x,y:s.p.y,
      angle,alarm,life:.48,
      speed:82+i%4*32
    })
  }
  s.marks.push({x:s.p.x,y:s.p.y,stone:true})
}

export function drawAlarmSparks(c,s){
  c.save()
  if(s.flash>0){
    c.strokeStyle='#ff6849'
    c.globalAlpha=s.flash
    c.lineWidth=14
    c.strokeRect(0,34,806,548)
    c.globalAlpha=1
  }
  for(const a of s.effects){
    if(a.trail) continue
    const dx=Math.cos(a.angle)
    const dy=Math.sin(a.angle)
    const d=20+(.48-a.life)*a.speed
    c.strokeStyle=a.alarm?'#ff6040':'#fff1a8'
    c.lineWidth=3
    c.beginPath()
    c.moveTo(a.x+d*dx,a.y-13+d*dy)
    c.lineTo(a.x+(d+9)*dx,a.y-13+(d+9)*dy)
    c.stroke()
  }
  c.restore()
}

export function paintResetDial(c,s){
  const [x,y]=s.crank
  c.save()
  c.translate(x,y-13)
  c.lineWidth=5
  c.beginPath()
  c.arc(0,0,20,0,Math.PI*2)
  c.fillStyle='#573729'
  c.fill()
  c.strokeStyle='#f3b24d'
  c.stroke()
  c.strokeStyle='#ffe598'
  c.lineWidth=3
  for(let i=0;i<6;i++){
    c.rotate(Math.PI/3)
    c.beginPath()
    c.moveTo(0,0)
    c.lineTo(0,20)
    c.stroke()
  }
  c.beginPath()
  c.strokeStyle='#ff5538'
  c.arc(0,0,26,-1.57,-1.57+s.reset/6*6.28)
  c.stroke()
  c.restore()
}

