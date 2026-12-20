// Insert newly explored cliff summits into the shortest detour in the ring.
// Freeze the itinerary during a ride so every gate stays in place.
function createCliffTour(theta){
 const {hypot,sin,cos,PI,max,min,ceil,abs}=Math
 const stops=[],seen=new Set()
 let links=[],previous
 const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
 const key=a=>a.x+','+a.z
 function deck(a){
  const [offset,top]=Lagoon.slideDeck(a.id)
  return {x:a.x+offset*a.size*cos(theta),z:a.z+offset*a.size*sin(theta),y:-top*a.size/.82}
 }
 // The camera is fixed. Ease each outlet towards its side of the screen
 // and bring the incoming channel into the basin vertically. Convert those
 // curves back to world coordinates for motion, spray and the mini-map.
 const C=cos(theta),S=sin(theta)
 const horizontal=(a,b)=>(b.x-a.x)*C+(b.z-a.z)*S
 function span(a,b,side){
  const u=deck(a),v=deck(b),dx=horizontal(u,v)
  const dy=((v.x-u.x)*S-(v.z-u.z)*C)*.59-(v.y-u.y)*.82
  const length=max(1,hypot(dx,dy)),count=max(40,ceil(distance(u,v)/10)),path=[]
  const start=side||Math.sign(dx)||1,end=Math.sign(dy)||1
  // Keep the first chevrons clear of the pool even when the destination
  // is behind the rider. The rest of the curve can bend back around it.
  const gate=min(.35,106/length),tail=min(.28,82/length)
  const bend=min(53,length*.09),lift=dx*start<0?max(0,148-abs(dy))*.8:0
  const smooth=f=>f*f*(3-2*f)
  let d=0
  for(let i=0;i<=count;i++){
   const f=i/count,exit=min(1,f/gate),entry=min(1,(1-f)/tail)
   const q=smooth(max(0,min(1,(f-gate*.68)/(1-gate*.68-tail*.64))))
   const r=bend*sin(2*PI*q)*sin(PI*q)**2
   const across=start*78*sin(exit*PI/2)*(1-q)+dx*q+dy*r/length
   const down=dy*q+end*(44*smooth(exit)*(1-q)-38*sin(entry*PI/2)*q+lift*sin(PI*q))-dx*r/length
   const y=u.y+(v.y-u.y)*f+sin(PI*f)*(25*sin(4*PI*f)-min(38,u.y*.4,v.y*.4))
   const depth=(down+(y-u.y)*.82)/.59
   const x=u.x+across*C+depth*S,z=u.z+across*S-depth*C
   const last=path[i-1]
   if(last)d+=hypot(x-last.x,y-last.y,z-last.z)
   path.push({x,y,z,d})
  }
  return path
 }
 function explore(cells){
  if(previous===cells)return
  previous=cells
  for(const a of cells){
   if(a.kind!=='land'||a.id%3!==2||seen.has(key(a)))continue
   seen.add(key(a))
   let pos=0,cost=Infinity
   for(let i=0;i<stops.length;i++){
    const u=stops[i],v=stops[(i+1)%stops.length]
    const extra=distance(u,a)+distance(a,v)-distance(u,v)
    if(extra<cost){pos=i+1;cost=extra}
   }
   stops.splice(pos,0,a)
   if(stops.length===1)continue
   links[pos-1]=span(stops[pos-1],a)
   links.splice(pos,0,span(a,stops[(pos+1)%stops.length]))
  }
 }
 // Only expose the extra channel of the current junction. Drawing every
 // possible shortcut over the whole archipelago hides the islands below.
 function junction(ride,previous){
  const i=ride.index,n=stops.length,here=stops[i],next=(i+1)%n
  const main=links[i],side=Math.sign(horizontal(main[0],main.at(-1)))||1
  let target=-1,best=Infinity
  for(let j=0;j<n;j++){
   if(j===i||j===next||j===previous&&n>3||j===(i+n-1)%n&&n>4)continue
   const h=horizontal(main[0],deck(stops[j])),d=distance(here,stops[j])
   const cost=d+max(0,100+h*side)*2.1+(ride.visited.has(j)?520:0)
   if(cost<best){best=cost;target=j}
  }
  ride.main=side
  ride.routes=[{index:next,path:main,side}]
  if(target!==-1)ride.routes.push({index:target,path:span(here,stops[target],-side),side:-side})
  ride.wait=target===-1?0:1
  ride.choice=0
  ride.metres=0;ride.next=1
 }
 function start(a){
  const index=stops.findIndex(b=>key(b)===key(a))
  if(index<0||!links.length)return null
  const ride={index,count:0,visited:new Set([index]),speed:0}
  junction(ride,-1)
  return ride
 }
 function choose(ride,side){
  if(!ride.wait||!side)return false
  ride.choice=Math.sign(side)
  ride.wait=0
  return true
 }
 function advance(ride,p,dt,turbo){
  if(ride.wait)ride.wait=turbo?0:max(0,ride.wait-dt/3.5)
  const route=ride.routes[ride.choice===-ride.main?1:0],path=route.path
  if(ride.wait){
   const u=path[0]
   p.x=u.x;p.y=u.y;p.z=u.z;p.speed=ride.speed=0
  }else{
   if(!ride.choice)ride.choice=ride.main
   ride.speed+=((turbo?440:244)-ride.speed)*(1-Math.exp(-dt*3.4))
   ride.metres+=ride.speed*dt
   while(ride.next<path.length-1&&path[ride.next].d<ride.metres)ride.next++
   const a=path[ride.next-1],b=path[ride.next],f=min(1,(ride.metres-a.d)/(b.d-a.d))
   for(const k of ['x','y','z'])p[k]=a[k]+(b[k]-a[k])*f
   p.yaw=p.drift=Math.atan2(b.x-a.x,b.z-a.z)
   p.speed=ride.speed
  }
  p.skim=1;p.zoom=turbo?.84:1.04
  if(ride.metres<path.at(-1).d)return null
  const previous=ride.index
  ride.index=route.index;ride.count++;ride.visited.add(ride.index)
  ride.arrival=route.path===links[previous]?null:route.path
  if(ride.count<stops.length)junction(ride,previous)
  return stops[ride.index]
 }
 function nearest(p){
  return stops.reduce((best,a)=>distance(a,p)<distance(best,p)?a:best)
 }
 return {explore,start,choose,advance,nearest,get links(){return links}}
}
