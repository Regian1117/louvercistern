export function stageCisternClimax(shot,open,id=0){
  const s=open(shot===2?83:shot?3:id)
  Object.assign(s,{
    shot,marks:[],effects:[],mist:[],echoes:[],events:[],
    sounds:[],actions:0,notice:0,recovery:0,dash:0,aim:[572,311]
  })
  s.p.angle=0
  if(!shot) return s
  s.time=36
  s.clock=6
  s.taken=true
  s.relics.pop()
  s.loot=1
  s.misses=3
  s.cranks=4
  s.louver=1
  s.reset=4.2
  s.alert=.48
  s.p.x=350
  s.p.y=319
  s.p.sneak=true
  s.guardName='Maren'
  s.guards[0].state=3
  s.guards[1].state=1
  s.guards[1].range=140
  s.guards[2].state=2
  s.timers[1]=2.2
  s.mist.push({x:440.5,y:464,w:17,h:132,life:2.2})
  s.echoes.push({x:639,y:318,r:53,life:.8,max:1})
  s.trace=[[54,530],[122,479],[132,384],[320,385],[350,319],[382,264],
    [389,170],[457,97],[736,118],[656,167],[653,265],[507,278],
    [480,364],[487,467],[556,522],[744,506]]
  s.events=[[132,384],[382,264],[487,467]]
  if(shot===2){
    s.weather='CLEAR'
    s.alarms=1
    s.recovery=2.4
    s.reset=0
    s.louver=0
    s.guards[0].state=2
    s.guards[0].a=1.9
    s.guards[3].state=3
    s.mist=[]
    s.timers[1]=0
    s.echoes=[{x:225,y:284,r:83,life:.9,max:1,chime:true}]
  }
  if(shot===3) s.screen='atlas'
  if(shot===4){
    s.screen='report'
    s.p.x=744
    s.p.y=506
  }
  return s
}

export function formatRunTime(seconds){
  const digits=n=>String(Math.floor(n)).padStart(2,'0')
  return digits(seconds/60)+':'+digits(seconds%60)
}

export function scoreContracts(s){
  return [
    s.taken&&s.alarms===0,
    s.loot===2,
    s.time<=s.par&&s.taken
  ]
}
