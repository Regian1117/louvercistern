export function verifyUnseenGhostEscapeRoute(s){
  const start=[s.p.x,s.p.y]
  const goals=s.taken?[s.exit]:[s.seal,s.exit]
  const safe=(x,y)=>{
    if(!clearFooting(s,x,y,10)) return false
    for(const guard of s.guards){
      if(Math.hypot(x-guard.x,y-guard.y)<20) return false
      if(insidePolygon(guard.cone,x,y)) return false
    }
    return true
  }
  const path=[start]
  for(const goal of goals){
    const [x,y]=path.at(-1)
    const queue=[{x,y}]
    const seen=new Set()
    const step=10
    const offsets=[[step,0],[0,-step],[0,step],[-step,0]]
    let end
    for(let cursor=0;cursor<queue.length;cursor++){
      const node=queue[cursor]
      if(s.distance([node.x,node.y],goal)<21){
        end=node
        break
      }
      for(const [dx,dy] of offsets){
        const x=node.x+dx,y=node.y+dy
        const key=Math.round(y)*1024+Math.round(x)
        if(seen.has(key)) continue
        seen.add(key)
        if(!safe(x,y)) continue
        queue.push({x,y,prev:node})
      }
    }
    if(!end) return []
    const segment=[]
    for(let q=end;q.prev;q=q.prev){
      segment.push([q.x,q.y])
    }
    path.push(...segment.reverse())
  }
  return path
}
import {clearFooting,insidePolygon} from './wall-clipped-vision-cones.js'

export function traceEscapeRoute(c,route,ghost=false){
  if(route.length<2) return
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  c.beginPath()
  for(const [x,y] of route) c.lineTo(x,y)
  if(ghost){
    c.strokeStyle='#102b32'
    c.lineWidth=13
    c.stroke()
    c.strokeStyle='#39ffbb'
    c.lineWidth=7
    c.stroke()
    c.strokeStyle='#fffec2'
    c.lineWidth=2
    c.stroke()
  }else{
    c.strokeStyle='#92ffdaaa'
    c.lineWidth=3
    c.setLineDash([1,8])
    c.stroke()
  }
  c.setLineDash([])
  if(ghost){
    for(const [x,y] of route.filter((_,i)=>i%Math.ceil(route.length/6)===0)){
      c.fillStyle='#ffe08a'
      c.beginPath()
      c.arc(x,y,7,0,Math.PI*2)
      c.fill()
      c.strokeStyle='#18232F'
      c.stroke()
    }
  }
  c.restore()
}

