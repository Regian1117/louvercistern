export function renderGrandConservatoryAtlasAndReport(c, s) {
  const gold = '#f4cf7a', jade = '#62e8ca', ink = '#0e2422', white = '#fff3d5'
  const box = (x,y,w,h,fill,line) => {
    c.fillStyle = fill
    c.fillRect(x,y,w,h)
    if (line) {
      c.strokeStyle = line
      c.strokeRect(x+.5,y+.5,w-1,h-1)
    }
  }
  const label = (str,x,y,size,color=gold,width=960) => {
    c.fillStyle = color
    c.font = 'bold '+size+'px system-ui'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(str,x,y,width)
  }
  const glow = (x,y,r,color) => {
    const g = c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,'transparent')
    box(x-r,y-r,r*2,r*2,g)
  }
  c.save()
  c.lineWidth = 1
  box(0,0,1024,640,ink)
  box(10,10,1004,620,ink,gold)
  if (s.screen === 'atlas') {
    label('432 PROVEN RUNS · 1,296 CONTRACTS · 10 WARDEN KINDS · 6 TOOLS',512,43,26)
    s.wings.forEach((name,i)=>{
      const x = 26+i*163, active = Math.floor(s.id%72/12) === i
      box(x,76,157,150,'#193836',active?gold:'#56776b')
      box(x+7,83,143,94,'#151934')
      c.save()
      c.translate(x+78,127)
      c.scale(1,.52)
      c.rotate(Math.PI/4)
      box(-47,-34,94,82,'#080f22')
      box(-47,-46,94,82,'#343956','#918d85')
      box(-45,-23+i*6,90,6,'#4dffbe')
      c.restore()
      for (let j=0;j<4;j++) {
        const u=x+34+j*28, v=120+Math.sin(i+j)*12
        box(u,v,9,24,'#101933')
        box(u-2,v,13,5,'#afa490')
      }
      glow(x+45+i*12,113,40,gold)
      label(name,x+78,195,15,white,143)
      box(x+14,213,129,4,'#0a191e')
      box(x+14,213,129*Math.max(0,Math.min(1,(s.id%72-i*12+1)/12)),4,active?gold:jade)
    })
    label('◆   WARDEN FIELD GUIDE   ◆',512,248,15)
    s.kinds.forEach(([name,tag],i)=>{
      const x=26+i%5*195, y=265+Math.floor(i/5)*117
      const tint='hsl('+(i*37+20)+' 68% 70%)'
      box(x,y,189,111,'#132e31','#47665f')
      c.save()
      c.beginPath()
      c.rect(x+1,y+1,187,72)
      c.clip()
      glow(x+94,y+34,55,tint)
      c.translate(x+94, y+60)
      c.scale(1.12, 1.12)
      const kind=/hound/i.test(name)?4:/owl/i.test(name)?5:i
      poseGlasshouseThief(c,{...s.p,...s.guards[i%s.guards.length],kind,x:0,y:kind%2===0 && kind!==4?7:0,angle:i*.37},s.time,tint)
      c.restore()
      label(name,x+94,y+81,15,white,175)
      label(String(tag).split(/\s+/).slice(0,2).join(' ').toUpperCase(),x+94,y+97,12,tint,173)
    })
    label('◆   TOOL KIT   ◆',512,513,15)
    s.tools.forEach(([name,color,tag],i)=>{
      const x=26+i*163
      box(x,532,157,82,'#142f32',color)
      glow(x+30,570,28,color)
      label(['◆','≋','⚙','♨','➤','♫'][i],x+30,571,28,white)
      label(name,x+102,561,15,color,100)
      label(tag,x+102,586,12,white,100)
    })
  } else {
    label('ESCAPED UNSEEN — GRADE S',375,53,35)
    label('★ ★ ★',824,51,46)
    ;[[s.alarms,'ALARMS'],[s.misses,'NEAR MISSES'],[formatRunTime(s.time),' / PAR '+formatRunTime(s.par)],[s.cranks,'LOUVERS CRANKED']].forEach(([value,title],i)=>{
      const x=72+i*222
      box(x,93,214,77,'#193937','#927f53')
      label(value,x+107,118,29,white,200)
      label(title,x+107,151,14)
    })
    label('◆   ROUTE REPLAY MAP   ◆',512,186,14)
    box(70,200,884,346,'#0b191e',gold)
    c.save()
    c.beginPath()
    c.rect(72,202,880,342)
    c.clip()
    c.translate(72,202)
    c.scale(880/806,342/548)
    renderSunkenCisternDiorama(c,s,true)
    const point=q=>Array.isArray(q)?q:[q.x,q.y]
    const route=(s.trace||[]).map(point)
    const emerald='#4dffbe'
    c.beginPath()
    for(const [x,y] of route) c.lineTo(x,y)
    c.strokeStyle='#003329cc'
    c.lineWidth=9
    c.stroke()
    c.strokeStyle=emerald
    c.lineWidth=4.5
    c.setLineDash([10,6])
    c.stroke()
    c.setLineDash([])
    for(const event of s.events) {
      const [x,y]=point(event)
      if(!Number.isFinite(x+y)) continue
      glow(x,y,23,'#ffdf6b')
      c.beginPath()
      c.arc(x,y,7,0,Math.PI*2)
      c.fillStyle='#ffdf6b'
      c.fill()
    }
    if(route.length) {
      const [sx,sy]=route[0], [x,y]=route.at(-1)
      c.lineWidth=2
      box(sx-30,sy-14,60,28,ink,emerald)
      label('START',sx,sy,16,white,54)
      glow(x,y,30,emerald)
      c.beginPath()
      c.arc(x,y,14,0,Math.PI*2)
      c.lineWidth=4
      c.strokeStyle=emerald
      c.stroke()
      label('EXIT',x,y+30,16,emerald,50)
    }
    c.restore()
    box(160,564,320,52,'#20353e',jade)
    box(544,564,320,52,gold)
    label('PLAY AGAIN',320,590,21,white)
    label('NEXT COURT →',704,590,21,ink)
  }
  c.restore()
}
import { renderSunkenCisternDiorama } from '../art/sunken-cistern-diorama-renderer.js'
import { poseGlasshouseThief } from '../art/warden-and-hound-rigs.js'
import { formatRunTime } from '../dev/shot-director.js'
