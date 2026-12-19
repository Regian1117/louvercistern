export function stepRollingRoofLouverShade(s,dt){
  const storm=s.weather==='STORM'
  const period=storm?7:12
  s.gust=period-s.clock%period
  const breeze=Math.sin(s.clock*2)*2
  const wind=storm?Math.max(0,1-s.gust)*28:0
  s.reset=Math.max(0,s.reset-dt)
  const target=s.reset>0?1:0
  const delta=target-s.louver
  const speed=Math.min(1,dt*3)
  s.louver+=delta*speed
  if(Math.abs(delta)<.001) s.louver=target
  const travel=137*s.louver+wind+breeze
  const noon=s.shift===1
  const night=s.shift===2
  const scale=noon?1.38:night?.78:1
  const bias=s.wing*7
  s.lights=[
    [55+travel,135,133*scale],
    [521+travel-bias,135,154*scale],
    [64+travel*.65,294,110*scale],
    [736-travel*.76,322,139*scale],
    [314-travel+bias,493,145*scale],
    [486+travel,511,117*scale]
  ]
  s.lamps=[
    [65,195],[321,181],[567,180],
    [218,371],[591,375],[744,267]
  ]
  for(const [x,y] of s.lamps){
    s.lights.push([x,y+12,62])
  }
  const p=s.p
  s.brightness=illuminationAt(s,p.x,p.y)
  s.lit=s.brightness>.27
  const mist=s.timers[1]>0
  const smoke=s.timers[3]>0
  const version=[mist,smoke,s.cloud].join('|')
  if(s.obstacleVersion!==version){
    s.obstacleVersion=version
    s.blocks=s.solids.slice()
    if(mist) s.blocks.push(s.steam)
    if(smoke) s.blocks.push(s.oct(...s.cloud,53))
  }
  s.concealed=smoke&&s.distance(s.cloud,[p.x,p.y])<48
  if(mist&&p.x>432&&p.x<449&&p.y>398&&p.y<530){
    s.concealed=true
  }
  if(s.concealed) s.lit=false
  s.shiftTime=Math.abs(delta)>.02?
    Math.abs(delta)/3:s.reset||s.gust
}

export function illuminationAt(s,x,y){
  let brightness=0
  for(const [cx,cy,r] of s.lights){
    const d=Math.hypot(x-cx,(y-cy)*1.14)
    if(d>r) continue
    const light=(1-d/r)
    brightness+=light*(1-brightness)
  }
  return brightness
}

export function crankRoof(s){
  if(s.timers[2]>0) return
  s.timers[2]=1.5
  s.reset=6
  s.cranks++
  const keeper=s.guards[0]
  keeper.target=s.crank
  keeper.investigate=6
  keeper.state=3
  keeper.wait=0
  keeper.focus=0
  s.detour=[keeper.x,keeper.y]
}
