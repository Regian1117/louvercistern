export function renderSunkenCisternDiorama(c,s,replay=false) {
  const cache=carveSunkenGalleries(s), gold='#f4cf7a', mint='#65f2be', cyan='#76eaff'
  const cream='#fff3dc', dark='#0d1524', red='#ff6373', noon=s.sky==='NOON'||s.shot===2
  const [cx,cy]=s.crank,[ex,ey]=s.exit, p=s.p, pct=Math.round(s.alert*100)
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
  const box = (x,y,w,h,color) => {
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  const type = (str,x,y,size,color,width,align='center') => {
    c.font='bold '+size+'px "Segoe UI",sans-serif'
    c.textAlign=align
    c.textBaseline='middle'
    c.fillStyle=color
    c.fillText(str,x,y,width)
  }
  const badge = (str,x,y,w,h,bg,fg,size=12) => {
    c.beginPath()
    c.roundRect(x,y,w,h,5)
    c.fillStyle=bg
    c.fill()
    type(str,x+w/2,y+h/2,size,fg,w-8)
  }
  const line = (points,color,width=1) => {
    c.beginPath()
    for(const [x,y] of points) c.lineTo(x,y)
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke()
  }
  const ring = (x,y,r,color,width=1,fill) => {
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    if(fill) {c.fillStyle=fill;c.fill()}
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke()
  }
  let glowSprite=renderSunkenCisternDiorama._glow
  if(!glowSprite) {
    glowSprite=document.createElement('canvas')
    glowSprite.width=glowSprite.height=160
    const ctx=glowSprite.getContext('2d')
    const gradient=ctx.createRadialGradient(80,80,0,80,80,80)
    gradient.addColorStop(0,'#ffb84d')
    gradient.addColorStop(.32,'#ffaf42cf')
    gradient.addColorStop(1,'#ff922900')
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,160,160)
    renderSunkenCisternDiorama._glow=glowSprite
  }
  const light = (x,y,r) => {
    c.drawImage(glowSprite,x-r,y-r,r*2,r*2)
  }
  c.save()
  if(!replay) {
    c.translate(0,34)
    c.scale(1,548/582)
  }
  c.beginPath()
  c.rect(0,0,806,582)
  c.clip()
  c.drawImage(cache.floor,0,0)
  box(0,0,806,582,noon?'#0f162a66':'#0f162ab0')
  const drift=65*Math.sin(Number.isFinite(s.louver)?s.louver:s.time)
  for(const base of [75,464]) {
    c.save()
    c.transform(1,0,.34,1,base+drift,0)
    box(0,0,122,582,noon?'#ffc45c69':'#ffb84d4d')
    for(const edge of [0,122]) {
      box(edge-2,0,4,582,'#101629bd')
      box(edge+2,0,1,582,'#ffdf98cc')
      const span=edge?-16:16
      for(let y=0;y<600;y+=32)
        line([[edge,y],[edge+span,y-5]],'#101629bc',1.5)
    }
    c.restore()
  }
  c.save()
  c.globalCompositeOperation='screen'
  for(const [x,y] of [[122,110],[438,142],[715,85],[253,368],[603,395],[80,528]]) {
    light(x+drift,y,noon?218:148)
  }
  c.restore()
  if(!replay) {
    for(const g of s.guards) {
      const route=g.route.map(q=>Array.isArray(q)?q:[q.x,q.y]).filter(([x,y])=>Number.isFinite(x+y))
      if(!route.length) continue
      c.setLineDash([2,6])
      line([...route,route[0]],'#fff1bd88',1.5)
      c.setLineDash([])
      route.forEach(([x,y],i)=>{
        ring(x,y,7,'#e2cf9588',1,'#111e32cf')
        type(i+1,x,y,10,cream,12)
      })
    }
    drawFootprints(c,s)
    drawSoundWaves(c,s)
    const h=s.guards[3]
    if(h) for(let i=0;i<3;i++) ring(h.x,h.y,15+i*11+(s.time*18)%11,cyan+'91',1.5)
  }
  for(const g of s.guards) {
    g.angle=g.a
    const vertices=castWallClippedVisionCone(s,g)
    const color=g.kind===5?'#8bdcff':s.colors[g.state]||cyan
    c.beginPath()
    c.moveTo(g.x,g.y)
    for(const [x,y] of vertices) c.lineTo(x,y)
    c.closePath()
    c.fillStyle=color+'68'
    c.fill()
    c.strokeStyle=color
    c.lineWidth=2
    c.stroke()
  }
  c.drawImage(cache.stone,0,0)
  if(replay) {c.restore();return}
  line([[212,209],[267,209]],'#ff8a2688',6)
  line([[212,209],[267,209]],gold,2)
  for(const x of [212,267]) ring(x,209,4,gold,2,'#84401b')
  for(const [x,y] of s.relics) {
    light(x,y,27)
    type('♛',x,y-4,21,gold,23)
    line([[x,y],[x,y+8]],gold,3)
    line([[x-6,y+8],[x+6,y+8]],gold,3)
  }
  if(!s.taken) orchid(c,s.seal[0],s.seal[1],1.25)
  const lead=s.guards[0]
  if(s.reset>0 && lead) {
    const path=[[lead.x,lead.y],[cx,cy]]
    line(path,'#9f1637',7)
    c.setLineDash([10,6])
    line(path,gold,3)
    c.setLineDash([])
    c.save()
    c.translate(cx,cy)
    c.rotate(Math.atan2(cy-lead.y,cx-lead.x))
    for(const d of [24,39]) line([[-d-8,-7],[-d,0],[-d-8,7]],gold,4)
    c.restore()
  }
  light(cx,cy,40)
  ring(cx,cy,16,gold,4,'#56321e')
  for(let i=0;i<6;i++) line([[cx,cy],[cx+15*Math.cos(i*Math.PI/3),cy+15*Math.sin(i*Math.PI/3)]],gold,2)
  ring(cx,cy,5,'#fff6bb',2,'#c98226')
  ring(ex,ey,28,mint+'66',6,'#17ef9e35')
  c.beginPath()
  c.moveTo(ex-19,ey+15)
  c.arc(ex,ey-5,19,Math.PI,2*Math.PI)
  c.lineTo(ex+19,ey+15)
  c.strokeStyle=mint
  c.lineWidth=4
  c.stroke()
  badge('EXIT',clamp(ex-21,1,763),clamp(ey-7,1,562),42,18,'#073c32',mint)
  for(const g of [...s.guards,p].sort((a,b)=>a.y-b.y)) {
    c.save()
    poseGlasshouseThief(c,g,s.time,s.colors[g.state]||mint)
    c.restore()
  }
  raiseMistCurtain(c,s)
  drawAlarmSparks(c,s)
  if(s.weather==='STORM') for(let i=0;i<160;i++) {
    const x=(i*137+806-(s.time*95)%806)%806,y=(i*83+s.time*310)%582
    line([[x,y],[x-3,y+9]],'#cdefff57')
  }
  badge('HIDDEN',clamp(p.x-30,2,744),clamp(p.y+18,44,561),60,19,'#06433c',mint,11)
  const echo=s.echoes.findLast(e=>!e.chime && e.r>2)
  if(echo) {
    const h=s.guards[3] || echo
    badge('FOOTSTEPS',h.x-34,h.y+42,68,15,dark,'#6cfff2',10)
  }
  if(s.reset>0 && lead) {
    const bx=clamp(lead.x-10,230,610),by=clamp(lead.y-54,48,520)
    line([[bx+12,by+23],[bx+10,by+34],[bx+23,by+22]],cream,5)
    badge('Who cranked the louver?',bx,by,180,27,cream,dark,13)
    badge('RESET '+s.reset.toFixed(1)+'s',clamp(cx-46,2,712),clamp(cy+22,50,557),92,23,'#811a32',gold)
  }
  c.restore()
  c.save()
  if(s.shot===2) badge('NEAR MISS! ALARM 1/3 · RECOVERING 2.4s',8,39,790,44,'#ae1234',cream,26)
  else badge(s.weather+' · LOUVER SHIFT 2.1s · GUST 1.0s',10,42,284,25,'#091626e8',cream,13)
  box(0,0,1024,34,dark)
  type('LOUVERCISTERN: crank roof louvers to sweep safe shadow & bait wardens off route',10,17,14,gold,543,'left')
  const status=s.alarms?'ALARM '+s.alarms+'/3':'GHOST'
  type('WING '+(s.wing+1)+' · COURT '+(s.court+1)+' /432 · '+s.sky+' '+s.weather+' · '+formatRunTime(s.time)+' · '+status,1014,17,13,cream,445,'right')
  box(806,34,218,548,'#101929')
  box(806,34,1,548,gold)
  const row=(txt,y,color=cream,size=13)=>type(txt,820,y,size,color,192,'left')
  const states=['QUIET','WARY','SEARCH','ALARM']
  const active=s.shot===2?3:s.shot===1?1:Math.max(pct?1:0,...s.guards.map(g=>g.state||0))
  row('ALERT & RECOVERY',46,cream,12)
  row(s.shot===2?'ALARM 1/3':active===3?status:states[active]+' · '+pct+'%',65,gold,19)
  states.forEach((name,i)=>badge(name,819+i*49,79,47,19,i===active?gold:'#293b53',i===active?dark:cream,10))
  for(let i=0;i<16;i++) {
    const on=i<Math.ceil(s.alert*16)
    box(820+i*12,106,10,9,on?'#ffc154':'#35445b')
  }
  row('Stay in louver shade — drains 2.5s',129,cream,12)
  badge(s.lit?'LIGHT: EXPOSED':'LIGHT: IN SHADOW',819,141,193,21,'#193637',s.lit?gold:mint,13)
  badge(s.noisy?'FOOTFALL: AUDIBLE':'FOOTFALL: SILENT',819,165,193,21,'#173249',cyan,13)
  box(820,193,191,1,'#405064')
  row('THE WATCH · '+s.guards.length,212,gold,15)
  const gap=Math.min(30,180/Math.max(1,s.guards.length))
  s.guards.forEach((g,i)=>{
    const y=239+i*gap,color=g.kind===5?'#8bdcff':s.colors[g.state]||cyan
    const state=i===0&&s.reset>0?'CRANKING '+s.reset.toFixed(1)+'s':
      g.state===3?'ALARM':g.state===2?'SEARCHING':g.state===1?'WARY '+pct+'%':
      g.kind===5?'SWEEPING':/brier|hound/i.test(g.name)?'HOUND · SCENT':'PATROL'
    ring(825,y,4,color,1,color)
    type(g.name,836,y,13,cream,69,'left')
    type(state,1012,y,12,color,103,'right')
  })
  box(820,411,191,1,'#405064')
  row("TONIGHT'S HEIST",432,gold,15)
  row((s.taken?'✓':'□')+'  Seal Stolen',459,s.taken?mint:cream,14)
  row('□  Reach EXIT unseen',483,cream,14)
  row('Relics '+s.loot+'/2 · Alarms '+s.alarms+'/3 · Near Miss '+s.misses,511,cream,12)
  badge('NEXT: WAIT 2.5s or Q STEAM (2.2s)',819,534,193,32,'#20374a',cyan)
  box(0,582,1024,58,'#0b1220')
  s.tools.forEach(([name,color],i)=>{
    const x=5+i*133
    badge((i+1)+'  '+name.toUpperCase()+(s.charges[i]==null?'':'×'+s.charges[i]),x,585,128,30,'#1b293d',color,14)
    box(x+5,613,118,2,color)
  })
  ;['TAB ATLAS','M AUDIO','P PAUSE'].forEach((txt,i)=>badge(txt,804+i*73,585,69,30,'#243047',cream,11))
  type('72 COURTS × 3 SHIFTS × 2 MODES = 432 PROVEN UNSEEN · 10 WARDEN KINDS · 6 TOOLS · 1,296 CONTRACTS',512,629,14,gold,1000)
  c.restore()
}
import { carveSunkenGalleries } from './offscreen-cistern-cache.js'
import { poseGlasshouseThief, orchid } from './warden-and-hound-rigs.js'
import { castWallClippedVisionCone } from '../core/wall-clipped-vision-cones.js'
import { drawFootprints } from '../feel/fixed-120hz-crouch-assist.js'
import { raiseMistCurtain, drawSoundWaves } from '../feel/gravel-echo-footstep-ripples.js'
import { paintResetDial, drawAlarmSparks } from '../feel/near-miss-alarm-hitstop.js'
import { formatRunTime } from '../dev/shot-director.js'
