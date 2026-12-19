export function emitGravelEchoFootstepRipple(s,p){
  const [x,y,w,h]=s.gravel
  const gravel=p.x>x&&p.x<x+w&&p.y>y&&p.y<y+h
  const hero=p===s.p
  const quiet=p.sneak||s.dash&&hero
  if(hero||gravel||Math.hypot(p.x-s.p.x,p.y-s.p.y)<135){
    s.sounds.push({
      x:p.x,
      type:gravel?'gravel':'step',
      quiet:quiet||!hero
    })
  }
  if(quiet) return
  if(gravel){
    s.echoes.push({x:p.x,y:p.y,r:3,life:.68,max:.68})
  }
  if(!hero) return
  for(const g of s.guards){
    if(g.kind===5||(!g.kind&&s.reset)) continue
    const radius=gravel?(g.kind===3?211:118):g.kind===4?102:32
    if(Math.hypot(g.x-p.x,g.y-p.y)>radius) continue
    g.target=[p.x,p.y]
    g.state=2
    g.investigate=1.8
    g.wait=0
  }
}

export function drawSoundWaves(c,s){
  c.save()
  for(const e of s.echoes){
    c.strokeStyle=e.chime?'#ffe879':'#6cfff2'
    c.lineWidth=2.5
    c.globalAlpha=e.life/e.max
    for(let i=0;i<3;i++){
      const r=e.r-i*12
      if(r<2) continue
      c.beginPath()
      c.ellipse(e.x,e.y,r,r*.68,0,0,Math.PI*2)
      c.stroke()
    }
  }
  c.restore()
}

export function raiseMistCurtain(c,s){
  c.save()
  for(const m of s.mist){
    const left=m.x-m.w/2
    const top=m.y-m.h/2
    const wash=c.createLinearGradient(left,0,left+m.w,0)
    wash.addColorStop(0,'#baffffcb')
    wash.addColorStop(.52,'#3ce7ea8a')
    wash.addColorStop(1,'#90faff20')
    c.globalAlpha=Math.min(1,m.life*3)
    c.fillStyle=wash
    c.fillRect(left,top,m.w,m.h)
    for(let i=0;i<31;i++){
      const x=left+(i*31%m.w)
      const rise=(i*17+s.clock*58)%m.h
      const y=top+m.h-rise
      c.fillStyle='#d6fffe55'
      c.beginPath()
      c.arc(x,y,3+i%9,0,Math.PI*2)
      c.fill()
    }
    c.strokeStyle='#deffff'
    c.lineWidth=2
    c.beginPath()
    c.moveTo(left,top)
    c.lineTo(left,top+m.h)
    c.stroke()
  }
  c.restore()
}

