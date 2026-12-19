export function poseGlasshouseThief(c,g,time,shade){
  const hero=g.kind===undefined
  const kind=g.kind
  const side=Math.cos(g.angle)<0?-1:1
  const bob=Math.sin(time*4+g.x)*1.4
  const ink='#142133',cream='#fff0c0',gold='#ffbf51'
  const coat=hero?'#11c5ae':shade
  c.save()
  c.translate(g.x,g.y)
  c.scale(side,1)
  c.lineJoin='round'
  c.lineCap='round'
  const oval = (x,y,w,h,color,a=0,line=2) => {
    c.beginPath()
    c.ellipse(x,y,w,h,a,0,6.284)
    c.fillStyle=color
    c.fill()
    if(line){
      c.strokeStyle=ink
      c.lineWidth=line
      c.stroke()
    }
  }
  const limb = (points,color,width) => {
    c.beginPath()
    for(const [x,y] of points) c.lineTo(x,y)
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke()
  }
  oval(0,2,23,8,'#07132985',0,0)
  oval(1,0,15,5,'#071329a1',0,0)
  if(kind===4){
    limb([[-14,-13],[-26,-17],[-29,-25+bob]],ink,6)
    limb([[-19,-16],[-28,-22]],gold,2)
    for(const x of [-16,-9,8,15]) limb([[x,-12],[x+bob,-1]],ink,5)
    oval(-3,-15,18,10,'#a95e38',.13)
    oval(-6,-18,13,6,'#492e2e')
    limb([[8,-22],[5,-9]],gold,4)
    oval(15,-13,10,9,'#d68542')
    oval(12,-18,5,9,'#442f32',.47)
    oval(23,-7,8,5,cream)
    oval(29,-8,4,3,ink)
    oval(20,-14,2,2,gold,0,0)
  }else if(kind===5){
    limb([[-17,-35],[0,-22],[17,-35]],ink,7)
    oval(0,-13,14,17,'#b58345')
    for(const sign of [-1,1]){
      oval(sign*15,-14,6,14,'#324a60',sign*-.36)
      oval(sign*8,-24,10,10,gold)
      oval(sign*8,-24,7,7,'#57edff')
      oval(sign*8,-22,3,4,ink)
    }
    limb([[-3,-16],[0,-11],[3,-16]],cream,3)
  }else{
    c.translate(0,bob+(g.sneak?5:0))
    const stride=Math.sin(g.step*.32)*3
    oval(-8,-3+stride,7,4,ink)
    oval(9,-3-stride,7,4,ink)
    limb([[-6,-23],[-22,-18],[-30,-24+bob]],ink,7)
    limb([[-6,-23],[-22,-18],[-30,-24+bob]],coat,4)
    oval(0,-15,15,14,hero?'#087777':'#374055')
    oval(-10,-17,7,10,coat,.4)
    limb([[-9,-8],[10,-11]],gold,3)
    oval(0,-31,16,15,coat)
    oval(4,-29,12,10,hero?ink:'#d89668')
    for(const x of [1,10]){
      oval(x,-30,2.7,4,hero?'#befff2':cream,0,0)
      if(!hero) oval(x+1,-29,1.4,2,ink,0,0)
    }
    if(hero){
      limb([[-13,-35],[-8,-42],[1,-45],[10,-40]],'#afffe2',2.5)
      limb([[-5,-22],[7,-20],[15,-25]],coat,5)
      oval(-10,-44,5,10,'#8adb75',-.7)
    }else{
      oval(-1,-41,14,9,'#273248')
      oval(2,-37,19,4,coat)
      limb([[-11,-44],[10,-44]],gold,2)
      oval(3,-43,3,4,gold)
      if(kind%2===0) oval(-10,-51,4,9,coat,-.58)
      if(kind===1||kind===7) oval(-15,-30,6,10,'#914531')
      if(kind===2||kind===9) limb([[0,-23],[6,-16],[11,-24]],ink,5)
      limb([[18,-32],[18,-4]],ink,4)
      oval(18,-33,5,6,coat)
      oval(18,-34,2,3,cream,0,0)
    }
    oval(13,-16,5,5,'#f2b67e')
    if(hero&&g.seal) orchid(c,21,-23,.76)
  }
  c.restore()
}

export function orchid(c,x,y,scale){
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  const light=c.createRadialGradient(0,0,1,0,0,36)
  light.addColorStop(0,'#ffb730ed')
  light.addColorStop(1,'#ffb73000')
  c.fillStyle=light
  c.fillRect(-36,-36,72,72)
  for(let i=0;i<5;i++){
    c.rotate(1.25664)
    c.beginPath()
    c.ellipse(0,-8,5,10,0,0,6.284)
    c.fillStyle='#ffcd43'
    c.fill()
    c.lineWidth=2
    c.strokeStyle='#fff4ab'
    c.stroke()
  }
  c.fillStyle='#a75328'
  c.beginPath()
  c.arc(0,0,4,0,6.284)
  c.fill()
  c.restore()
}
