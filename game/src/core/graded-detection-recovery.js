export function updateGradedDetectionRecovery(s,dt,hit){
  const p=s.p
  let danger=0
  s.recovery=Math.max(0,s.recovery-dt)
  for(const g of s.guards){
    const d=Math.hypot(g.x-p.x,g.y-p.y)
    const scent=g.kind===4&&d<43&&p.moving&&!p.sneak
    const beam=insidePolygon(g.cone,p.x,p.y)
    const visible=beam&&(s.lit||!p.sneak||d<49||g.kind===5)
    if(!s.recovery&&!s.concealed&&(visible||scent||d<18)){
      const strength=(s.lit?1.35:.65)*(p.sneak?.68:1)*(s.hard?1.45:1)
      danger=Math.max(danger,d<18?2.2:strength)
      s.guardName=g.name
      g.focus=2.5
      if(!g.investigate) g.state=s.alert>.65?2:1
      if(s.alert>.65&&g.kind!==5&&(g.kind||!s.reset)){
        g.target=[p.x,p.y]
        g.investigate=2
        g.wait=0
      }
    }else{
      g.focus=Math.max(0,g.focus-dt)
      if(!g.investigate) g.state=g.focus?1:0
    }
  }
  const [x,y,end]=s.wire
  if(p.x>=x&&p.x<=end&&Math.abs(p.y-y)<4&&!s.tripped){
    s.tripped=true
    s.alert=Math.max(s.alert,.7)
    s.sounds.push({type:'chime',x:p.x})
    lureWatch(s,[p.x,p.y],320,5)
    s.close=true
  }
  const previous=s.alert
  s.alert=Math.max(0,Math.min(1,s.alert+dt*(danger||-(s.lit?.09:.192))))
  s.exposed=danger>0
  if(previous<.45&&s.alert>=.45) s.close=true
  if(s.close&&s.alert<.25){
    s.close=false
    hit(s,false)
  }
  if(s.alert>=1){
    s.close=false
    hit(s,true)
  }
  const here=[p.x,p.y]
  if(!s.taken&&s.distance(here,s.seal)<26){
    s.taken=true
    s.sounds.push({type:'seal',x:p.x})
    s.message='SEAL STOLEN   /   REACH EXIT'
    s.notice=2
  }
  s.relics=s.relics.filter(r=>{
    if(s.distance(here,r)>23) return true
    s.sounds.push({type:'seal',x:r[0]})
    s.message='RELIC   +1'
    s.loot++
    s.notice=1
    return false
  })
  if(s.taken&&s.distance(here,s.exit)<30&&s.alarms<3){
    s.screen='report'
    s.sounds.push({type:'seal',x:p.x})
  }
}
import {insidePolygon} from './wall-clipped-vision-cones.js'
import {lureWatch} from './learnable-patrol-schedules.js'

export function recoveryHint(s){
  if(s.exposed) return 'Break sight or release smoke'
  if(s.recovery) return 'Cooling '+s.recovery.toFixed(1)+'s'
  if(s.alert) return 'Stay in shade — '+(s.guardName||'Watch')+' forgets you in '+(s.alert/(s.lit?.09:.192)).toFixed(1)+'s'
  if(s.taken) return 'Return to the emerald arch'
  return 'Take the golden orchid in the north-east'
}
