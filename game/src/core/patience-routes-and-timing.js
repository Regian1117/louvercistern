export function evaluatePatienceCrossingWindows(s,index){
  const p=s.p
  if(s.screen!=='play'||s.paused||s.freeze>0) return
  if(s.charges[index]===0||s.timers[index]){
    s.message=s.timers[index]?'RECHARGING':'EMPTY'
    s.notice=.65
    return
  }
  if(index===2){
    crankRoof(s)
    s.sounds.push({type:'crank',x:s.crank[0]})
    s.message='ROOF OPEN   /   KEEPER DIVERTED'
    s.notice=1
  }
  if(index===4){
    s.dash=.145
    s.timers[4]=1.45
    s.sounds.push({type:'dash',x:p.x})
  }
  if(index===1||index===3){
    const smoke=index===3
    const x=smoke?p.x:440.5
    const y=smoke?p.y:464
    const life=smoke?3.4:2.2
    if(smoke) s.cloud=[x,y]
    s.timers[index]=life
    s.mist.push({
      x,y,
      w:smoke?104:17,
      h:smoke?104:132,
      life
    })
    s.sounds.push({type:'steam',x})
    s.message=smoke?'SMOKE   /   3.4s':'STEAM   /   2.2s'
    s.notice=.85
  }
  if(index===0||index===5){
    const chime=index===5
    const point=s.aim.slice()
    const radius=chime?340:192
    lureWatch(s,point,radius,index)
    s.echoes.push({
      x:point[0],
      y:point[1],
      r:5,life:1,max:1,chime
    })
    s.marks.push({
      x:point[0],
      y:point[1],
      angle:0,
      stone:true
    })
    s.sounds.push({type:chime?'chime':'pebble',x:point[0]})
    s.message=s.guards.some(g=>g.target===point)?
      'WATCH DIVERTED':'OUT OF EARSHOT'
    s.notice=.95
  }
  s.actions++
  if(s.charges[index]!=null) s.charges[index]--
  if(s.actions===10){
    s.guards[5].range+=66
    s.guards[5].spread+=.15
    s.message='OWL   /   WIDE SWEEP'
    s.notice=2
  }
}
import {crankRoof} from './rolling-louver-shade-shift.js'
import {lureWatch} from './learnable-patrol-schedules.js'

export function nextSafeBeat(s){
  if(s.exposed){
    if(s.charges[3]) return 'F   SMOKE   3.4s'
    return 'SPACE   DASH'
  }
  if(s.alert>.1) return 'WAIT '+(s.alert/(s.lit?.09:.192)).toFixed(1)+'s or Q STEAM (2.2s)'
  if(!s.reset) return 'E   TURN ROOF'
  if(s.taken) return 'EXIT   LOWER RIGHT'
  return 'SEAL   NORTH BAY'
}
