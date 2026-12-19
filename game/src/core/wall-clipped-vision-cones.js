export function castWallClippedVisionCone(s,g) {
  const {x,y,a,range,spread}=g
  const stamp=[x,y,a,range,spread,s.obstacleVersion].join('/')
  if(g.stamp===stamp) return g.cone
  const rays=[]
  const edges=[]
  const cross=(x,y,u,v)=>x*v-y*u
  const addCorner=(dx,dy)=>{
    const theta=Math.atan2(dy,dx)-a
    const angle=Math.atan2(Math.sin(theta),Math.cos(theta))
    if(Math.abs(angle)>spread) return
    rays.push(angle-.0001,angle,angle+.0001)
  }
  for(let i=0;i<18;i++){
    rays.push(-spread+2*spread*i/17)
  }
  for(const poly of s.blocks){
    let prev=poly.at(-1)
    for(const point of poly){
      const dx=point[0]-x
      const dy=point[1]-y
      const u=prev[0]-point[0]
      const v=prev[1]-point[1]
      addCorner(dx,dy)
      if(Math.min(dx,dx+u)<=range &&
         Math.max(dx,dx+u)>=-range &&
         Math.min(dy,dy+v)<=range &&
         Math.max(dy,dy+v)>=-range){
        edges.push([dx,dy,u,v,cross(dx,dy,u,v)])
      }
      prev=point
    }
  }
  rays.sort((a,b)=>a-b)
  const cone=[[x,y]]
  for(const angle of rays){
    const rx=Math.cos(a+angle)
    const ry=Math.sin(a+angle)
    let reach=range
    for(const edge of edges){
      const divisor=cross(rx,ry,edge[2],edge[3])
      if(Math.abs(divisor)<1e-9) continue
      const t=edge[4]/divisor
      if(t<0||t>reach) continue
      const f=cross(edge[0],edge[1],rx,ry)/divisor
      if(f>=0&&f<=1) reach=t
    }
    cone.push([x+rx*reach,y+ry*reach])
  }
  g.stamp=stamp
  g.cone=cone
  return cone
}

export function insidePolygon(poly,x,y){
  let inside=false
  let a=poly.at(-1)
  for(const b of poly){
    if((a[1]>y)!==(b[1]>y)){
      const t=(y-a[1])/(b[1]-a[1])
      if(x<a[0]+t*(b[0]-a[0])) inside=!inside
    }
    a=b
  }
  return inside
}

export function clearFooting(s,x,y,r=8){
  if(x<35+r||x>776-r||y<83+r||y>552-r) return false
  for(const shape of [...s.solids,s.water]){
    for(const dx of [-r,r]){
      for(const dy of [-r,r]){
        if(insidePolygon(shape,x+dx,y+dy)) return false
      }
    }
  }
  return true
}
