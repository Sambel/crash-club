// The same coral rails as the cliff slides, here seen high above the sea.
// Keep the foam phase tied
// to the original sample indices as the camera reveals more of the course.
function drawSkyFlume(c,project,k,w,h,t,links,ride){
 const {line,oval}=Lagoon
 const {min,max,hypot}=Math
 const pad=58*k
 const extra=ride?.routes[1]?.path,active=ride?.routes[0].path
 const channels=[],junctions=[]
 // Paint the supports first. A pillar from a higher channel should never
 // cut through another stream. Keep the two playable exits in front.
 const paths=links.filter(path=>path!==active)
 if(ride?.arrival)paths.push(ride.arrival)
 if(active)paths.push(active)
 if(extra)paths.push(extra)
 c.save()
 c.lineCap=c.lineJoin='round'
 for(const route of paths){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  const screen=route.map(p=>{
   const [x,y]=project(p.x,p.y,p.z)
   x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y+p.y*.82*k)
   return [x,y]
  })
  if(x1< -pad||x0>w+pad||y1< -pad||y0>h+pad)continue
  // Leave the island ends free and put paired braces under each span.
  let previous=screen[0]
  for(let i=8;i<route.length-7;i+=10){
   const [x,y]=screen[i],p=route[i]
   if(hypot(x-previous[0],y-previous[1])<62*k||hypot(x-screen.at(-1)[0],y-screen.at(-1)[1])<64*k)continue
   previous=screen[i]
   if(x< -pad||x>w+pad||y>h+pad||p.y<28)continue
   const [,base]=project(p.x,0,p.z)
   if(base< -pad)continue
   oval(c,x+3*k,base,16*k,6*k,'#14497966')
   oval(c,x,base,11*k,4*k,'#deffef')
   oval(c,x,base-2*k,8*k,4*k,'#364277')
   line(c,x,y,x,base-4*k,'#292657',12*k)
   line(c,x,y,x,base-5*k,'#6567a4',8*k)
   line(c,x-2*k,y,x-2*k,base-5*k,'#ffb88a',3*k)
   for(const side of [-1,1])line(c,x,y+24*k,x+side*14*k,y+6*k,'#392c69',5*k)
  }
  let first=0,last=screen.length-1
  const outside=([x,y])=>x< -pad||x>w+pad||y< -pad||y>h+pad
  while(first<last&&outside(screen[first]))first++
  if(first===last&&outside(screen[last]))continue
  while(last>first&&outside(screen[last]))last--
  first=max(0,first-1);last=min(screen.length-1,last+1)
  channels.push({route,screen,first,last,outside})
  if(route!==extra&&route!==ride?.arrival&&!outside(screen[0]))junctions.push({route,screen})
 }
 for(const {route,screen,first,last,outside} of channels){
  const fork=ride&&(route===active||route===extra)
  const side=fork?(route===active?ride.main:-ride.main):0
  const trim=side<0?'#62ffd7':'#ffc63d'
  function rail(width,color){
   c.strokeStyle=color;c.lineWidth=max(1,width*k);c.stroke()
  }
  // Canvas paths retain their coordinates when the transform changes.
  // Offset the vertices themselves to expose the underside of the tube.
  function layer(offset){
   c.beginPath()
   for(let i=first;i<=last;i++)c.lineTo(screen[i][0],screen[i][1]+offset*k)
  }
  layer(6);rail(37,'#44204a');rail(33,'#c42a52')
  layer(0);rail(36,fork&&side<0?'#107f97':'#ff4561');rail(31,fork?trim:'#ffcf39');rail(25,'#fff6d2')
  rail(22,'#067ac7')
  layer(1.5);rail(18,'#21d8f8')
  for(let i=first;i<last;i++){
   const [x,y]=screen[i],[u,v]=screen[i+1]
   if(outside(screen[i]))continue
   const a=u-x,b=v-y,len=hypot(a,b)
   if(len<.2)continue
   for(let j=0;j<3;j++){
    const phase=t*5.4+j*.385,f=phase%1
    if(Math.sin((i-Math.floor(phase))*31+j*4)<-.45)continue
    const off=k*(j-1)*5/len
    const sx=x+f*a-b*off,sy=y+f*b+a*off+k
    line(c,sx,sy,sx+a*.35,sy+b*.35,j===1?'#fffde6':'#b8ffff',max(1,1.7*k))
   }
  }
 }
 // Splitter pools cover the old stack of circular tube ends. Open each
 // lip exactly along its channel, leaving an uninterrupted water surface.
 for(const {route,screen} of junctions){
  const [x,y]=screen[0],fork=route===active
  const pool=(dy,rx,ry,col)=>oval(c,x,y+dy*k,rx*k,ry*k,col)
  pool(8,43,30,'#32204a');pool(5,42,30,'#c52b54')
  pool(0,43,30,'#fc4962');pool(-1,40,28,'#ffd250')
  pool(-1,36,25,'#fffada');pool(-1,33,23,'#067ac7')
  for(const ch of channels){
   const outgoing=ch.route[0]===route[0]||ch.route===extra&&fork
   const last=ch.screen.length-1
   const incoming=hypot(ch.screen[last][0]-x,ch.screen[last][1]-y)<.1
   if(!outgoing&&!incoming)continue
   c.beginPath();c.moveTo(x,y)
   for(let j=1;j<=last;j++){
    const [u,v]=ch.screen[outgoing?j:last-j]
    c.lineTo(u,v+1.5*k)
    if(hypot(u-x,v-y)>48*k)break
   }
   c.strokeStyle='#21d8f8';c.lineWidth=18*k;c.stroke()
  }
  pool(1,31,21,'#21d8f8')
  pool(2,23,14,'#41edee')
  for(let i=0;i<13;i++){
   const a=t*1.9+i*2.4,r=(16+i%5*3)*k
   const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r*.58
   line(c,u,v,u-Math.sin(a)*4*k,v+Math.cos(a)*2*k,i%2?'#ffffdd':'#baffff',1.8*k)
  }
  if(!fork)continue
  for(const ch of channels){
   if(ch.route!==active&&ch.route!==extra)continue
   const side=ch.route===active?ride.main:-ride.main
   if(ride.choice&&ride.choice!==side)continue
   const light=side<0?'#62ffd7':'#ffdc45'
   // Two growing, travelling chevrons follow the actual curve.
   for(let j=0;j<2;j++){
    let left=(46+j*17+t*24%16)*k
    for(let i=1;i<ch.screen.length;i++){
     const [a,b]=ch.screen[i-1],[u,v]=ch.screen[i],d=hypot(u-a,v-b)
     if(left>d||!d){left-=d;continue}
     const dx=(u-a)/d,dy=(v-b)/d,px=a+dx*left,py=b+dy*left
     for(const [color,width] of [['#123969',7],[light,4]]){
      for(const sign of [-1,1])line(c,px-4*k*dx+sign*5*k*dy,py-4*k*dy-sign*5*k*dx,px+2*k*dx,py+2*k*dy,color,width*k)
     }
     break
    }
   }
  }
 }
 c.restore()
}
