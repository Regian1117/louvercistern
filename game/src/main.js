
export function bootLouvercisternGame() {
  const registry = getConservatoryMasterRegistry()
  const canvas=document.querySelector('canvas') || document.body.appendChild(document.createElement('canvas'))
  canvas.width=1024
  canvas.height=640
  const c=canvas.getContext('2d'), dt=1/120
  const requested=Number(new URLSearchParams(location.search).get('shot'))
  const shot=[1,2,3,4].includes(requested)?requested:0
  let s=stageCisternClimax(shot,createCisternCourt,0), bus, previous='play', bank=0, last=performance.now()
  let cloud=0, veil=0
  const open = (id) => {
    s=createCisternCourt(id%432,s.sound)
    s.shot=cloud=veil=0
  }
  const wake = () => {
    s.shot=0
    bus ||= wakeGlasshouseAudio()
  }
  const use = (i,point=s.p) => {
    if (s.screen!=='play' || s.charges[i]===0) return
    if (s.charges[i]!=null) s.charges[i]--
    const {x,y}=point
    if (i===2) return crankRoof(s)
    if (i===0 || i===5) lureWatch(s,[x,y],i?360:215,i?'chime':'pebble')
    if (i===1 || i===3) {
      s.mist.push({x,y,w:17,h:132,r:88,life:4,t:4})
      cloud=x
      veil=y
    }
    if (i===4) for(let j=0;j<16;j++) {
      const a=s.p.angle, nx=x+4*(j+1)*Math.cos(a), ny=y+4*(j+1)*Math.sin(a)
      if (!clearFooting(s,nx,ny)) break
      Object.assign(s.p,{x:nx,y:ny})
    }
  }
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase()
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (['tab',' ', 'arrowup','arrowdown','arrowleft','arrowright'].includes(k)) e.preventDefault()
    if (e.repeat) return
    wake()
    s.keys.add(k)
    s.keys.add(e.code)
    if (k==='r') open(s.id)
    if (k==='n') open(s.id+1)
    if (k==='t') open(s.id+72)
    if (k==='m') s.sound=!s.sound
    if (k==='tab') {
      if (s.screen==='atlas') s.screen=previous
      else { previous=s.screen; s.screen='atlas' }
    }
    if (k==='p' && ['paused','play'].includes(s.screen)) s.screen=s.screen==='paused'?'play':'paused'
    const i=['','q','e','f',' ','c'].indexOf(k)
    if (i>0) use(i)
  })
  window.addEventListener('keyup',e=>{s.keys.delete(e.key.toLowerCase()); s.keys.delete(e.code)})
  window.addEventListener('blur',()=>s.keys.clear())
  canvas.addEventListener('pointerdown',e=>{
    wake()
    const b=canvas.getBoundingClientRect(), x=(e.clientX-b.left)*1024/b.width, y=(e.clientY-b.top)*640/b.height
    if (s.screen==='report' && y>=564 && y<=616) {
      if (x>=160 && x<=480) open(s.id)
      if (x>=544 && x<=864) open(s.id+1)
    } else if (s.screen==='atlas' && y>=76 && y<=226 && x>=26 && x<1004) {
      open(Math.floor(s.id/72)*72+Math.floor((x-26)/163)*12)
    } else if (y>=582) use(Math.floor(x*6/1024))
    else use(0,{x,y})
  })
  const step = () => {
    if (s.screen!=='play' || s.shot!==0) return
    if (s.freeze>0) { s.freeze-=dt; return }
    s.time+=dt
    s.clock+=dt
    stepRollingRoofLouverShade(s,dt)
    stepFixed120HzCrouchAssist(s,dt,()=>emitGravelEchoFootstepRipple(s,s.p))
    const {x,y}=s.p
    let hit=false
    for (const g of s.guards) {
      advanceLearnablePatrolSchedule(s,g,dt,event=>{if(bus && s.sound) playPositionalGuardFootstep(bus,event || g)})
      g.cone=castWallClippedVisionCone(s,g)
      if (insidePolygon(g.cone,x,y)) hit=true
    }
    for (const m of s.mist) m.life-=dt
    s.mist=s.mist.filter(m=>m.life>0)
    updateGradedDetectionRecovery(s,dt,hit && !(s.mist.length && Math.hypot(x-cloud,y-veil)<88))
    if (bus && s.sound) drainCourtSounds(bus,s,playStealthSteamAndCrankFoley)
  }
  const frame = (now) => {
    bank+=Math.min(.1,(now-last)/1000)
    last=now
    while(bank>=dt) {step(); bank-=dt}
    if (['atlas','report'].includes(s.screen)) renderGrandConservatoryAtlasAndReport(c,s)
    else renderSunkenCisternDiorama(c,s)
    if (['paused','caught'].includes(s.screen)) {
      c.fillStyle='#0e2422ed'
      c.fillRect(0,278,1024,84)
      c.fillStyle='#f4cf7a'
      c.font='bold 28px system-ui'
      c.textAlign='center'
      c.fillText(s.screen==='paused'?'PAUSED · P TO RESUME':'CAUGHT · R TO RETRY',512,330)
    }
    requestAnimationFrame(frame)
  }
  frame(last)
  document.body.dataset.ready='1'
}
import { castWallClippedVisionCone, insidePolygon, clearFooting } from './core/wall-clipped-vision-cones.js'
import { stepRollingRoofLouverShade, crankRoof } from './core/rolling-louver-shade-shift.js'
import { advanceLearnablePatrolSchedule, lureWatch } from './core/learnable-patrol-schedules.js'
import { updateGradedDetectionRecovery } from './core/graded-detection-recovery.js'
import './core/patience-routes-and-timing.js'
import './core/unseen-route-ghost-solver.js'
import { stepFixed120HzCrouchAssist } from './feel/fixed-120hz-crouch-assist.js'
import './feel/near-miss-alarm-hitstop.js'
import { emitGravelEchoFootstepRipple } from './feel/gravel-echo-footstep-ripples.js'
import { renderSunkenCisternDiorama } from './art/sunken-cistern-diorama-renderer.js'
import { wakeGlasshouseAudio, drainCourtSounds, playPositionalGuardFootstep } from './audio/positional-gravel-footstep-synth.js'
import { playStealthSteamAndCrankFoley } from './audio/stealth-steam-foley-audio.js'
import { createCisternCourt } from './data/cistern-courts.js'
import { stageCisternClimax } from './dev/shot-director.js'
import { renderGrandConservatoryAtlasAndReport } from './screens/atlas-and-ghost-report.js'
bootLouvercisternGame()

import { getConservatoryMasterRegistry } from './steward/conservatory-master-registry.js'
