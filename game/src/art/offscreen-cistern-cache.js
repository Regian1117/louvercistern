export function carveSunkenGalleries(s){
  const key=[s.court,s.shift,s.weather].join('/')
  if(s.cache?.key===key) return s.cache
  let seed=12345+s.court
  const roll=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const layer=()=>Object.assign(document.createElement('canvas'),{width:806,height:582})
  const floor=layer(),stone=layer()
  let c=floor.getContext('2d')
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const poly=(points,color,line,width=1)=>{
    c.beginPath()
    for(const pt of points)c.lineTo(...pt)
    c.closePath()
    c.fillStyle=color;c.fill()
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
  }
  const disk=(x,y,w,h,color,a=0)=>{
    c.beginPath();c.ellipse(x,y,w,h,a,0,6.284);c.fillStyle=color;c.fill()
  }
  const noon=s.shift===1
  box(0,0,806,582,noon?'#67544a':'#11192d')
  for(let j=0;j<19;j++){
    const y=j*31
    for(let i=-1;i<17;i++){
      const x=52*i+26*(j%2)
      const v=roll()*8|0
      poly([[x,y],[x+51,y],[x+49,y+30],[x-2,y+30]],
        noon?'hsl(34 25% '+(49+v)+'%)':'hsl(223 40% '+(16+v*.65)+'%)')
      box(x,y+1,50,1,'#c7d8ff13')
    }
  }
  for(let i=0;i<2400;i++)box(roll()*806,roll()*582,1+roll()*4,1,roll()<.5?'#060a1e53':'#fff2ca24')
  const [gx,gy,gw,gh]=s.gravel
  box(gx,gy,gw,gh,'#b9ab92')
  for(let i=0;i<1450;i++)disk(gx+roll()*gw,gy+roll()*gh,roll()*3,1.5,roll()<.5?'#fff3cd88':'#392f3e55',roll())
  c.font='bold 11px Arial';c.fillStyle='#493e3c';c.fillText('2× GRAVEL',gx+5,gy+gh-5)
  const wx=s.water[0][0],wy=s.water[0][1],ww=s.water[2][0]-wx,wh=s.water[2][1]-wy
  box(wx-13,wy-12,ww+26,wh+26,'#101629')
  const tile=(ww+24)/10
  for(let i=0;i<10;i++)for(const y of [wy-11,wy+wh+1]){
    box(wx-12+i*tile,y,tile-1,11,'#788299');box(wx-12+i*tile,y,tile-1,2,'#bcc8cd')
  }
  for(const x of [wx-12,wx+ww])box(x,wy,11,wh+1,'#6e7e8c')
  const pool=c.createLinearGradient(0,wy-1,0,wy+wh+2)
  pool.addColorStop(0,'#05243a');pool.addColorStop(.5,'#078b98');pool.addColorStop(1,'#43e2cd')
  box(wx,wy,ww,wh,pool)
  for(let i=0;i<130;i++)box(wx+2+roll()*(ww-18),wy+5+roll()*(wh-7),roll()*15,1,'#a4ffff77')
  for(let i=0;i<19;i++){
    const x=wx+11+roll()*(ww-26),y=wy+12+roll()*(wh-20)
    disk(x,y+2,9,6,'#075363');disk(x,y,9,5,'#61b878')
    if(i%3===0)disk(x,y-3,4,3,'#ffb6cb')
  }
  c=stone.getContext('2d')
  const masonry = (x,y,w,h) => {
    poly([[x,y],[x+w,y],[x+w-18,y+23],[x-16,y+23]],'#040b21a6')
    box(x,y-h,w,h,'#101729')
    for(let j=0;j<2;j++)for(let i=0;i<w;i+=29){
      const a=Math.min(28,w-i)
      box(x+i,y-h+j*h/2,a,h/2-1,j?'#30384b':'#414b60')
      box(x+i,y-h+j*h/2,a,2,'#535c6f')
    }
    box(x-2,y-h-15,w+4,19,'#192239')
    for(let i=0;i<w;i+=32){
      const a=Math.min(31,w-i)
      box(x+i,y-h-15,a,15,'#738099')
      box(x+i,y-h-14,a,2,'#afb4b9')
      box(x+i,y-h-3,a,3,'#47516b')
    }
    box(x,y-h+3,w,1,'#cda567')
  }
  masonry(0,87,806,44)
  for(let x=0;x<806;x+=80){
    c.beginPath();c.arc(x+40,68,30,Math.PI,2*Math.PI);c.lineTo(x+70,86);c.lineTo(x+10,86);c.closePath()
    c.fillStyle=noon?'#ffe0a2':'#336175';c.fill()
    c.strokeStyle='#101c2b';c.lineWidth=5;c.stroke()
    c.save();c.clip()
    for(let i=-3;i<=3;i++){
      box(x+39+i*10,35,2,55,'#112230')
      c.beginPath();c.moveTo(x+40,70);c.lineTo(x+40+i*16,37);c.lineWidth=1.5;c.stroke()
    }
    box(x,68,80,3,'#162233');c.restore()
  }
  for(let y=113;y<590;y+=44)for(const x of [0,774]) masonry(x,y,32,29)
  masonry(0,595,806,27)
  for(const w of s.walls)masonry(...w[3],w[1][0]-w[0][0],25)
  for(const [x,y] of s.pillars){
    poly([[x-24,y],[x+24,y],[x-15,y+49],[x-61,y+42]],'#060d2399')
    for(const [r,z,h] of [[29,0,10],[23,10,35],[28,45,10],[31,55,6]]){
      const top=s.oct(x,y-z-h,r)
      for(let i=0;i<8;i++){
        const [a,b]=top[i],[u,v]=top[(i+1)%8]
        poly([[a,b],[u,v],[u,v+h],[a,b+h]],['#777685','#aaa599','#797888','#54596b'][i%4],'#30394d')
      }
      poly(top,'#b4b0a6','#ebd6a3',1.6)
    }
    poly(s.oct(x,y-61,22),'#777984','#51536a',2)
    poly(s.oct(x,y-61,16),'#999994','#e4c593')
    poly(s.oct(x,y-61,7),'#d5bd84')
  }
  for(const [x,y] of [[53,132],[62,241],[154,242],[320,229],[541,227],[729,225],[206,408],[572,403],[60,417],[750,374],[351,558],[692,554],[32,550]]){
    disk(x,y,39,13,'#06142599')
    disk(x,y-7,33,13,'#384156');disk(x,y-12,34,12,'#b7a787');disk(x,y-13,30,10,'#152d36')
    for(let i=0;i<42;i++){
      const a=roll()*3.14,b=x+roll()*51-25,d=y-15-roll()*14
      disk(b,d,5,15,['#064245','#086453','#20926b','#48ab72','#7db96a'][i%5],a)
      disk(b,d,1,11,'#c8ed9d66',a)
      if(i>34){disk(b,d-6,4,4,i%2?'#ff88ad':'#ffe9ac');disk(b,d-7,1.7,2,'#fff5b1')}
    }
  }
  return s.cache={key,floor,stone}
}
