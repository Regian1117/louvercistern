export function createCisternCourt(index=0, sound=true) {
  const id=(index+432)%432
  const court=id%72
  const wing=Math.floor(court/12)
  const shift=Math.floor(id/72)%3
  const hard=id>=216
  const offset=(court%4-3)*9
  const bend=(Math.floor(court/4)%3)*14
  const wings=['Fern','Lotus','Palm','Myrtle','Iris','Laurel']
  const kinds=[
    ['Keeper','Resets crank'],['Sentry','Wide gaze'],
    ['Guard','Hunts echoes'],['Watcher','Gravel ear'],
    ['Hound','Tracks scent'],['Glass-Owl','Fixed sweep'],
    ['Lamplighter','Long gaze'],['Runner','Fast patrol'],
    ['Archivist','Slow turn'],['Bellman','Hears chimes']
  ]
  const tools=[
    ['Pebble','#9ad9ff','Throw lure'],
    ['Steam','#65f4ec','Block sight'],
    ['Crank','#ffce69','Shift shade'],
    ['Smoke','#d2afff','Hide here'],
    ['Dash','#99efa9','Burst ahead'],
    ['Chime','#ff987d','Call watch']
  ]
  const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
  const oct=(x,y,r)=>Array.from({length:8},(_,i)=>{
    const a=(i+.5)*Math.PI/4
    return [x+r*Math.cos(a),y+r*Math.sin(a)]
  })
  const alt=wing%2===1 || shift===1
  const walls=alt?[
    rect(76,218,170,30),rect(560,218,170,30),
    rect(306,174,30,102),rect(470,174,30,102),
    rect(76,406,170,30),rect(560,406,170,30)
  ]:[
    rect(28,226,152+offset,31),rect(269,208+bend,105,32),
    rect(496,208,132+offset,33),rect(687,219,92,30),
    rect(159,393,129,31),rect(518,398-bend,128,32)
  ]
  const pillars=alt?[[80,366],[230,316],[380,266],[530,216],[680,166]]:
    [[112,158],[408+offset,310],[664,155],[319,475],[663,465]]
  const solids=walls.concat(pillars.map(([x,y])=>oct(x,y,26)))
  const water=alt?rect(460,318,226,52):rect(71,310,226,52)
  const steam=rect(432,398,17,132)
  const gravel=alt?[72,118,198,72]:[531,275,210,78]
  const crank=alt?[548,168]:[237,165]
  const seal=[736,118+wing*11]
  const exit=[744,506]
  const relics=[[84,474],[468,126]]
  const guard=(kind,x,y,a,route)=>({
    kind,name:['Gideon','Maren','Corvo','Pippa','Brier','Glass-Owl',
      'Lucan','Vera','Oswin','Lark'][kind],
    x,y,a,route,stop:1,wait:.4,phase:kind,
    state:0,focus:0,memory:0,investigate:0,step:0,
    range:[121,152,148,116,71,166,174,125,137,119][kind]+(hard?18:0),
    spread:[.45,.57,.48,.48,.35,.22,.36,.43,.52,.48][kind]
  })
  const guards=[
    guard(0,343,144,3,[[343,144],[530,144],[530,104],[343,104]]),
    guard(1,518,328,3.23,[[518,328],[505,375],[363,373],[466,330]]),
    guard(2,519,478,Math.PI,[[519,478],[599,478],[599,532],[366,532]]),
    guard(3,639,318,-.26,[[557,298],[710,298],[710,338],[557,338]]),
    guard(4,147,112,.45,[[147,112],[202,117],[201,190],[150,185]]),
    guard(5,765,403,2.05,[])
  ]
  if(wing) guards.push(guard(6+(wing-1)%4,213,474,0,
    [[213,474],[261,488],[260,534],[115,534]]))
  return {
    marks:[],effects:[],mist:[],echoes:[],events:[],sounds:[],
    actions:0,notice:0,recovery:0,dash:0,aim:[572,311],
    id,court,wing,wings,shift,hard,kinds,tools,guards,solids,walls,pillars,
    water,steam,gravel,crank,seal,exit,relics,oct,rect,
    weather:['CLEAR','HAZE','RAIN','STORM'][court%4],
    sky:['DUSK','NOON','NIGHT'][shift],
    p:{x:54,y:530,vx:0,vy:0,dx:1,dy:0,step:0},
    wire:[212,209,267,209],keys:new Set(),sound,
    screen:'play',time:0,clock:0,alert:0,alarms:0,misses:0,
    loot:0,taken:false,charges:[3,2,null,2,null,2],
    timers:[0,0,0,0,0,0],ripples:[],trail:[],trace:[[54,530]],
    colors:['#69e4ff','#ffd25e','#ff8a47','#ff465e'],
    cranks:0,louver:0,reset:0,cool:0,freeze:0,flash:0,
    par:52+wing*3,lit:false,noisy:false,blocks:solids.slice(),
    distance:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  }
}
