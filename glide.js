// The archipelago is generated in world coordinates. Returning to a cell
// restores its coast, while wind, wildlife and the tide keep moving.
function createFlight(c,project,theta){
 const {sin,cos,hypot,min,max,abs,PI,floor,round}=Math
 const {sea,land,box,path,oval,star,line}=Lagoon
 const clamp=(a,b,d)=>max(b,min(a,d))
 const GLIDER=Aircraft.GLIDER
 const ease=(a,b,f)=>a+(b-a)*(1-Math.exp(-f))
 const white='#fffde4',foam='#b8ffff',deep='#145887'
 const sky=[],spray=[]
 let cells=[],cx,cz,drops=0,wind=0,flock,worldSeed,harbour
 // Independent streams keep an island identical whichever way we approach it.
 function stream(i,j){
  let n=worldSeed^Math.imul(i,2311571)^Math.imul(j,4372289)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  n^=n>>>16
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 }
 function anchorage(){
  const rand=stream(0,0),side=rand()<.5?1:-1,first=floor(rand()*3)
  const port=[]
  function island(x,z,size,type){
   port.push({x:x*side,z,size,id:type+3*floor(rand()*4),kind:'land'})
  }
  // Two headlands frame a clear water runway with a buoy in reach.
  island(-210-rand()*29,53+rand()*65,1.04+rand()*.16,first)
  island(213+rand()*49,78+rand()*96,.92+rand()*.38,(first+1)%3)
  island(-157-rand()*88,373+rand()*72,.65+rand()*.35,(first+2)%3)
  island(190+rand()*136,505+rand()*160,1+rand()*.47,floor(rand()*3))
  if(rand()<.74)island(-320+rand()*132,715+rand()*55,.8+rand()*.55,floor(rand()*3))
  for(const d of [-1,1])if(rand()<.86)island(d*(170+rand()*120),-225-rand()*80,.72+rand()*.58,floor(rand()*3))
  for(const [x,z,kind] of [[45,775,'whale'],[75,308,'boat'],[-63,180,'ray']]){
   port.push({x:(x+rand()*54-27)*side,z:z+rand()*64-32,id:0,size:.8+rand()*.48,kind})
  }
  // A warm shoal in the channel lets a new pilot discover lift by flying straight.
  port.push({x:-side*(10+rand()*22),z:512+rand()*48,id:first,size:.68,kind:'shoal'})
  return port
 }
 const dolphins=createDolphins(c,project,theta,stream)
 function region(p){
  let x=floor(p.x/460),z=floor(p.z/460)
  if(x===cx&&z===cz)return
  cx=x;cz=z
  cells=[]
  for(let i=cx-3;i<=cx+3;i++)for(let j=cz-3;j<=cz+3;j++){
   if((i===0||i===-1)&&j>=-1&&j<=1)continue
   const rand=stream(i,j)
   const x=(i+.28+.44*rand())*460,z=(j+.28+.44*rand())*460
   // Long chains of volcanic islands taper into open water and coral banks.
   const ridge=.5+.25*sin(i*.91+j*.53+worldSeed%373)+.25*cos(j*1.17-i*.43+worldSeed%103)
   const size=.68+.45*ridge+rand()*.42,id=floor(rand()*12)
   const kind=rand()<.26+.65*ridge?'land':['boat','ray','whale','shoal'][floor(rand()*4)]
   cells.push({x,z,size,id,kind})
   if(kind==='land'&&rand()<.46){
    const a=rand()*PI*2,r=132*size+38
    cells.push({x:x+cos(a)*r,z:z+sin(a)*r,size:size*.47,id:(id+7)%12,kind:rand()<.6?'land':'shoal'})
   }
  }
  if(abs(cx)<4&&abs(cz)<5)cells.push(...harbour)
  dolphins.region(cx,cz,cells)
  cells.sort((a,b)=>(a.x-b.x)*sin(theta)-(a.z-b.z)*cos(theta))
 }
 // Distance to the navigable edge of a reef, allowing for the wing tips.
 const reefRadius=a=>107*a.size+25
 const clearance=(a,x,z)=>hypot(a.x-x,a.z-z)-reefRadius(a)
 function nearest(p){
  let dist=Infinity,closest=null
  for(const a of cells)if(a.kind==='land'){
   const d=clearance(a,p.x,p.z)
   if(d<dist){dist=d;closest=a}
  }
  p.islandDistance=dist
  p.nearIsland=dist<155?closest:null
 }
 // Returns false when the hang glider has no beach within reach.
 function action(p){
  if(p.craft===GLIDER){
   if(p.mode==='landing'){p.mode='air';p.berth=null}
   else if(p.mode==='air'){
    if(!p.nearIsland)return false
    const a=p.nearIsland,toward=Math.atan2(a.x-p.x,a.z-p.z)
    p.berth=a;p.mode='landing'
    // Circle the island in the direction closest to the current heading.
    p.circle=cos(toward+PI/2-p.yaw)>=cos(toward-PI/2-p.yaw)?1:-1
   }
   return true
  }
  if(p.mode==='air'){
   p.mode='landing';p.spin=0;p.boosting=false;p.throttleLock=true
  }else if(p.mode==='landing'){
   p.mode='air';p.alt=max(32,p.y)
  }else if(p.mode==='water'){
   if(p.nearIsland){
    p.berth=p.nearIsland;p.mode='mooring'
   }else takeoff(p)
  }
 }
 function takeoff(p){
  p.mode='takeoff';p.runway=0;p.alt=47
 }
 function taxi(p,u,dt,t){
  const mooring=p.mode==='mooring'
  if(mooring){
   const a=p.berth,heading=Math.atan2(a.x-p.x,a.z-p.z)
   const delta=heading-p.yaw
   p.yaw+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*5))
   p.speed=ease(p.speed,clamp(clearance(a,p.x,p.z)*1.8,14,86),dt*4)
   p.drift=heading
  }else{
   p.dx=ease(p.dx,u.x,dt*6)
   p.yaw+=dt*1.65*p.dx
   p.drift=ease(p.drift,p.yaw,dt*4)
   p.speed=ease(p.speed,u.y>0?u.y*47:0,dt*(u.y<0?5:1.55))
  }
  p.vx=p.speed*sin(p.drift);p.vz=p.speed*cos(p.drift)
  p.x+=dt*p.vx;p.z+=dt*p.vz
  for(const a of cells)if(a.kind==='land'){
   const d=clearance(a,p.x,p.z)
   if(d>=0)continue
   const dir=Math.atan2(p.x-a.x,p.z-a.z)
   p.x-=sin(dir)*d;p.z-=cos(dir)*d
   p.speed*=.9
  }
  nearest(p)
  p.y=ease(p.y,12.5+sin(t*2.7)*.98+sin(t*4.8)*.35,dt*10)
  p.pitch=ease(p.pitch,.044*sin(t*2.4)+.028,dt*5)
  p.bank=ease(p.bank,.055*sin(t*2)+p.dx*.065,dt*5)
  p.skim=clamp(p.speed/23,0,1)
  if(mooring&&(clearance(p.berth,p.x,p.z)<10||p.moorTime>3)){
   p.mode='docked';p.speed=p.skim=0
   sky.length=spray.length=0
  }
  p.moorTime=mooring?p.moorTime+dt:0
 }
 function start(p,seed,craft='hydravion'){
  worldSeed=seed;cx=cz=undefined
  harbour=anchorage()
  Object.assign(p,{mode:'air',craft,space:0,morph:0,propeller:0,speed:67,y:20,alt:20,vx:0,vz:67,turn:0,drift:0,pitch:0,lookX:0,lookZ:80,zoom:1,skim:.9,bank:0,moorTime:0,lift:0,climbing:false})
  // The hang glider is launched from the headland, with height to spare.
  if(craft===GLIDER)Object.assign(p,{speed:46,vz:46,y:150,alt:150,skim:0})
  sky.length=spray.length=0;drops=wind=0;flock=null
  region(p);nearest(p)
 }
 function update(p,u,dt,t){
  region(p)
  if(!u.turbo)p.throttleLock=false
  if(p.craft===GLIDER)soar(p,u,dt,t)
  else{
   if(p.mode==='water'&&u.turbo&&!p.throttleLock)takeoff(p)
   if(p.mode==='water'||p.mode==='mooring')taxi(p,u,dt,t)
   else fly(p,u,dt,t)
  }
  const afloat=p.mode==='water'||p.mode==='mooring'
  const sn=sin(p.drift),cs=cos(p.drift),speed=p.speed/86
  const lead=afloat?min(58,p.speed*1.5):83
  const a=afloat&&p.nearIsland
  p.lookX=ease(p.lookX,a?(a.x-p.x)*.31:sn*lead,dt*2.8)
  p.lookZ=ease(p.lookZ,a?(a.z-p.z)*.31:cs*lead,dt*2.8)
  p.zoom=ease(p.zoom,afloat?1.24:max(.62,1.08-(p.speed-65)*.00145-(p.y-16)*.00089),dt*2.1)
  wind+=dt*p.speed
  drops=max(-.01,drops-dt)
  if(drops<=0&&p.speed>3&&p.y<800){
   drops+=.035
   const roll=p.bank+(p.spin?p.roll*2*PI*(1-p.spin/.58):0)
   const tip=43*cos(roll),x=p.x,z=p.z,y=p.y
   sky.push({x,z,y,t,sn,cs,side:sin(roll),tip,skim:p.skim,power:clamp(speed,.6,1.75),roll:p.spin})
   if(p.skim>0)for(const dir of [-1,1]){
    const sprayHeight=p.skim*(1+.47*dir*sin(roll))*speed
    for(let i=0;i<5;i++){
     const v=dir*(14+Math.random()*38)*sprayHeight,a=dir*(8+Math.random()*11)
     spray.push({x:x+a*cs,z:z-a*sn,y:1,vx:cs*v-sn*12,vz:-sn*v-cs*12,vy:(17+Math.random()*47)*sprayHeight,t})
    }
   }
  }
  while(sky.length&&t-sky[0].t>2.65)sky.shift()
  for(let i=spray.length-1;i>=0;i--){
   const o=spray[i]
   o.x+=o.vx*dt;o.z+=o.vz*dt;o.y+=o.vy*dt;o.vy-=164*dt
   if(o.y<0)spray.splice(i,1)
  }
 }
 // Height of the canopy below the craft and a little ahead of it.
 function relief(p,floorY){
  let aheadY=floorY
  for(const a of cells)if(a.kind==='land'){
   const d=hypot(a.x-p.x,a.z-p.z)/a.size
   if(d<305){
    const high=(a.id%3===0?55:a.id%3===1?116:139)*a.size
    const n=clamp((151-d)/94,0,1)
    floorY=max(floorY,high*n*n*(3-2*n))
    const ahead=hypot(a.x-p.x-p.vx*.57,a.z-p.z-p.vz*.57)/a.size
    const f=clamp((178-ahead)/116,0,1)
    aheadY=max(aheadY,high*f*f*(3-2*f))
   }
  }
  return [floorY,aheadY]
 }
 // Warm air rises over the islands and, more gently, over the sandbanks.
 // The column weakens near the cloud base, which caps the hang glider.
 const ceiling=300,sink=7
 const thermalRadius=a=>a.kind==='land'?max(116,177*a.size):max(118,130*a.size)
 const thermalPower=(a,t)=>(a.kind==='land'?30:24)*(.89+.11*sin(t*.4+a.id+a.x*.02))
 const headroom=y=>clamp((ceiling-y)/70,0,1)
 function lift(p,t){
  let up=0
  for(const a of cells)if(a.kind==='land'||a.kind==='shoal'){
   const d2=((a.x-p.x)**2+(a.z-p.z)**2)/thermalRadius(a)**2
   if(d2<1)up=max(up,(1-d2)*thermalPower(a,t))
  }
  return up*headroom(p.y)
 }
 // Wisps and sunlit flecks drift upwards through the usable core. Their
 // bases start above the trees and their tips dissolve at cloud level.
 function thermals(p,t,k,w,h){
  if(p.craft!==GLIDER||p.mode!=='air')return
  for(const a of cells)if(a.kind==='land'||a.kind==='shoal'){
   const [x,y]=project(a.x,0,a.z),radius=thermalRadius(a),pad=radius*k
   if(x< -pad||x>w+pad||y< -pad||y>h+pad+ceiling*k)continue
   const base=a.kind==='shoal'?5:[29,68,106][a.id%3]*a.size
   const span=ceiling-base,phase=a.x*.051+a.z*.024
   const strength=thermalPower(a,t)/30
   const inside=clamp(1-hypot(a.x-p.x,a.z-p.z)/radius,0,1)
   const light=(.65+.35*strength)*(.83+.28*inside)*(.62+.38*headroom(p.y))
   // A narrow spiral stays readable against the sparkling water. Keep
   // the last segment pale and tapered instead of drawing a solid column.
   const reach=radius*.27
   const trace=(u,lane)=>{
    const f=phase+u*7.1+lane*.18
    const r=reach*(.8+.32*u)+lane*4
    return project(a.x+r*cos(f),base+span*u,a.z+r*sin(f))
   }
   for(let i=0;i<3;i++){
    const age=(t*(a.kind==='land'?.216:.185)+i/3+abs(phase))%1
    const alpha=light*sin(age*PI)**.65
    for(let lane=0;lane<2;lane++){
     let [u,v]=trace(age,lane)
     for(let n=1;n<=12;n++){
      const f=age-n*.022
      if(f<0||lane&&n>8)break
      const [sx,sy]=trace(f,lane)
      const taper=sin(n*PI/13)
      c.globalAlpha=alpha*taper*(lane?.42:.76)
      line(c,u,v,sx,sy,lane?foam:'#fffde8',max(1,(lane?k:max(1.7,k*2.5))*taper))
      u=sx;v=sy
     }
    }
    for(let j=0;j<4;j++){
     const f=(age+j*.086)%1,[px,py]=trace(f,j-1)
     const flutter=cos(t*3+phase+j*5+i)
     c.globalAlpha=light*sin(f*PI)
     if(j===0){
      // A tiny turning leaf caught in the rising air.
      const tip=5*flutter*k
      path(c,'#f8ae43',px,py,px+tip,py-5*k,px+3*k,py)
      line(c,px,py,px+tip,py-5*k,'#fff8a0',max(1,1.8*k))
     }else line(c,px,py,px+flutter*3*k,py+2*k,white,max(1,2*k))
    }
   }
  }
  c.globalAlpha=1
 }
 // Hang glider: no engine, no boost. Pulling up trades speed for height,
 // diving buys it back, and the thermals do the rest. To land, the pilot
 // spirals down around the island and touches down on its beach.
 function soar(p,u,dt,t){
  const landing=p.mode==='landing',launch=p.mode==='takeoff'
  const before=p.y
  let steer=u.x
  if(landing){
   const a=p.berth,centre=Math.atan2(a.x-p.x,a.z-p.z)
   const reach=clearance(a,p.x,p.z)
   // Spiral out of the hills and tighten the circle as we lose altitude.
   // Lead the turn slightly to account for the wing's steering lag.
   const target=6+clamp((p.y-22)*.65,0,66)
   const lead=.76*p.speed/(reefRadius(a)+target)
   const heading=centre+p.circle*(PI/2-lead-clamp((reach-target)/56,-1.3,1.3))
   const delta=heading-p.yaw
   steer=clamp(Math.atan2(sin(delta),cos(delta))*1.6,-1,1)
   if(reach>=0&&reach<14&&p.islandDistance>=0&&p.y<22){
    p.mode='docked';p.speed=p.turn=p.dx=p.dy=0;p.lift=0;p.climbing=false
    sky.length=spray.length=0
    return
   }
  }
  p.dx=ease(p.dx,steer,dt*(landing?3:5))
  p.dy=ease(p.dy,landing?-.5:launch?.3:u.y,dt*4)
  p.turn=ease(p.turn,p.dx*1.1,dt*5)
  p.bank=ease(p.bank,p.dx*.82+.03*sin(t*1.9),dt*5)
  p.yaw+=p.turn*dt
  p.drift=ease(p.drift,p.yaw,dt*5)
  p.boosting=false
  const target=landing?34:launch?44:clamp(47-15*p.dy,33,64)
  p.speed=ease(p.speed,target,dt*(p.dy<0?1.1:.8))
  const sn=sin(p.drift),cs=cos(p.drift)
  p.vx=p.speed*sn;p.vz=p.speed*cs
  p.x+=dt*p.vx;p.z+=dt*p.vz
  nearest(p)
  p.lift=landing?0:lift(p,t)
  const energy=clamp((p.speed-33)/16,0,1)
  let rise=p.lift-sink+(p.dy<0?p.dy*34:p.dy*26*energy)
  if(launch){
   // A short run off the dune into the sea breeze.
   p.runway+=dt;rise=max(rise,38*(1-p.runway/1.6))
   if(p.runway>=1.6)p.mode='air'
  }
  if(landing)rise=-30
  const [floorY,aheadY]=relief(p,12.5)
  p.alt=clamp(p.alt+rise*dt,max(16,floorY),ceiling)
  const altitude=landing?max(p.alt,floorY):max(p.alt,aheadY,floorY)
  p.y=max(floorY,ease(p.y,altitude,dt*(altitude>p.y?4:5)))
  p.pitch=ease(p.pitch,clamp((p.y-before)/dt/87,-1,1)*.35+.015*sin(t*2.3),dt*5)
  p.climbing=!landing&&!launch&&p.lift>sink&&rise>0&&p.y>before
  p.skim=0
 }
 function fly(p,u,dt,t){
  const landing=p.mode==='landing',launch=p.mode==='takeoff'
  const speed=p.speed/86
  p.dx=ease(p.dx,landing?u.x*.48:u.x,dt*7.7)
  p.dy=ease(p.dy,landing?-1:launch?.5:u.y,dt*6.8)
  p.turn=ease(p.turn,p.dx*(1.76-.55*p.space)/(.72+.28*speed),dt*8)
  p.bank=ease(p.bank,p.dx*(launch?.28:1.02-.26*p.space)+.027*sin(t*2.7),dt*9.5)
  p.yaw+=p.turn*dt
  p.drift=ease(p.drift,p.yaw,dt*(u.turbo?4.6:6.7))
  const sn=sin(p.drift),cs=cos(p.drift)
  p.boosting=!landing&&!!u.turbo
  const thrust=u.turbo?155:u.coast?39:76
  const cruise=max(29,thrust-22*p.dy-11*abs(p.dx))
  const approach=p.y>68?102:p.islandDistance<25?72:34
  p.speed=ease(p.speed,landing?approach:launch?103:cruise,dt*(landing?2.8:u.turbo?2.45:1.75))
  p.vx=p.speed*sn;p.vz=p.speed*cs
  p.x+=dt*p.vx;p.z+=dt*p.vz
  nearest(p)
  if(launch){
   p.runway+=dt
   p.alt=12.5+min(1,p.runway**2)*42
   if(p.runway>=1){p.mode='air';p.alt=55}
  }else if(landing)p.alt=max(12.5,min(p.y,p.alt)-dt*(p.y>95?132+44*p.space:51))
  else p.alt=clamp(p.alt+dt*p.dy*(76+speed*18+24*p.space),16,1212)
  // Follow the canopy. An approach over land continues until both floats clear the reef.
  const [floorY,aheadY]=relief(p,landing||launch?12.5:16)
  const altitude=max(p.alt,aheadY,floorY),before=p.y
  p.y=max(floorY,ease(p.y,altitude,dt*(altitude>p.y?5:3.6)))
  // Altitude drives both directions of the transition. Reversing mid-fold
  // keeps the camera, wings and sound in step, even during auto-descent.
  const orbit=clamp((p.y-520)/660,0,1),fold=clamp((p.y-600)/320,0,1)
  p.space=orbit*orbit*(3-2*orbit)
  p.morph=fold*fold*(3-2*fold)
  const pitch=clamp((p.y-before)/dt/87,-1,1)
  p.pitch=ease(p.pitch,pitch*.47+.019*sin(t*3.1),dt*7)
  p.skim=clamp((43-p.y)/27,0,1)
  if(landing&&p.y<15&&p.islandDistance>=0){
   p.mode='water';p.pitch=.095;p.turn=0;p.dx=p.dy=0;p.moorTime=0
   for(let i=0;i<56;i++){
    const side=(i%2?1:-1),v=side*(15+Math.random()*45)
    spray.push({x:p.x+14*cs*side,z:p.z-14*sn*side,y:2,vx:cs*v-sn*12,vz:-sn*v-cs*12,vy:16+Math.random()*42,t})
   }
  }
 }
 function wake(t,k){
  for(const dir of [-1,1]){
   let last=null
   for(const o of sky){
    if(!o.skim){last=null;continue}
    const age=t-o.t,d=dir*(5+age*(25+o.power*6)+o.skim*6)
    const n=dir*(6+age*7)
    const [x,y]=project(o.x+d*o.cs,0,o.z-d*o.sn)
    const [u,v]=project(o.x+(d-n)*o.cs,0,o.z-(d-n)*o.sn)
    if(last){
     const alpha=(1-age/2.65)*o.skim
     c.globalAlpha=alpha*.63
     path(c,'#7df6e9',x,y,u,v,last.u,last.v,last.x,last.y)
     c.globalAlpha=alpha
     line(c,x,y,last.x,last.y,white,k*(2+o.power*1.3))
     const f=sin(o.t*297)*.54+.7
     box(c,x+(u-x)*f,y+(v-y)*f,2+f*4,k*2,foam)
     if(age>.18&&age<1.6){
      line(c,x+(x-u)*.55,y+(y-v)*.55,last.x+(x-u)*.56,last.y+(y-v)*.55,foam,k)
     }
    }
    last={x,y,u,v}
   }
  }
  c.globalAlpha=1
 }
 function vapour(p,t,k){
  for(const dir of [-1,1]){
   let last=null
   for(const o of sky){
    const age=t-o.t
    const high=clamp((o.y-160)/215,0,1),life=1.16+1.48*high
    if(age>life||o.y<16){last=null;continue}
    const d=dir*o.tip
    const [x,y]=project(o.x+o.cs*d,o.y+7-dir*o.side*39+age*3,o.z-o.sn*d)
    if(last){
     const trail=clamp((1-age/life)**1.4*(o.roll?1:.17+.74*high+.32*abs(o.side)+.27*(o.power-.6)),0,1)
     if(high>.1){
      c.globalAlpha=trail*.23*high
      line(c,x,y,...last,'#acccff',k*(5+age*7))
     }
     c.globalAlpha=trail
     line(c,x,y,...last,white,k*(o.roll?3:1.45+high*(1.6+age)))
    }
    last=[x,y]
   }
  }
  for(const o of spray){
   const [x,y]=project(o.x,o.y,o.z),[u,v]=project(o.x-o.vx*.04,o.y-o.vy*.04,o.z-o.vz*.04)
   c.globalAlpha=clamp(1.2-(t-o.t)*1.3,.1,1)
   line(c,x,y,u,v,o.vy>0?white:foam,1.7*k)
   if(o.vy<-18)box(c,x+3,y+1,k,k,white)
  }
  c.globalAlpha=1
 }
 // Small sailboat: hull, sails, flag and crew come from its own draw.
 function boat(t,l){
  oval(c,2,3,28,8,'#1145836b')
  for(let i=0;i<18;i++)box(c,-21-i*1.6,6+sin(i+2*t)*i*.25,6,1,foam)
  c.translate(0,1.6*sin(t*2+l.phase))
  path(c,'#381e42',-22,0,26,-6,16,5,-11,10)
  path(c,l.hull,-21,0,24,-6,16,1,-10,7)
  line(c,-21,0,24,-6,l.trim,1)
  line(c,0,0,0,-49,deep,2)
  path(c,l.sail,-3,-48,-3,-5,-22,-1,-17,-23)
  path(c,l.sail2,2,-38,22,-9,2,-6)
  if(l.stripe)path(c,l.trim===white?'#f94739':l.trim,-18,-20,-3,-24,-3,-17,-20,-13)
  path(c,l.flag,1,-48,14,-46+sin(t*3),1,-42)
  crew(l,-14,-1,t)
  for(let i=0;i<7;i++)box(c,-19+i*7,8-i+sin(t*4+i),4,1,white)
 }
 // Seated sailors and fishermen: shirt, skin and one of three hats.
 function crew(l,x,y,t){
  for(let i=0;i<l.crew;i++){
   const u=x+i*9,nod=round(sin(t*1.3+i*2+l.phase)*.6)
   box(c,u,y-8,6,8,i?l.shirt2:l.shirt)
   box(c,u+1,y-12+nod,4,4,l.skin)
   if(l.hat===0)path(c,'#ffd46a',u-2,y-11+nod,u+8,y-11+nod,u+5,y-14+nod,u+1,y-14+nod)
   else if(l.hat===1){box(c,u,y-14+nod,6,3,l.shirt2);box(c,u+5,y-12+nod,3,1,l.shirt2)}
   else box(c,u,y-13+nod,6,2,'#e8473d')
  }
 }
 const hulls=['#ef4a3c','#2f74c0','#2e9e6a','#f2b53a','#f4efe0','#a86b3c','#26406e','#e86f2c','#3fb8c7']
 const trims=[white,'#ffd46a','#1d2a4a','#ff8a3d','#7be0c3']
 const sails=[white,'#fff1cc','#f2843a','#f94739','#ffe294','#7fd0ff','#e8d3ff']
 const shirts=['#2e6aa8','#e04848','#f2b53a','#3a9a5c','#f4efe0','#8a5bd1','#1d2a4a']
 const skins=['#f7b27a','#d98a56','#a8643a','#ffd0a8','#7a4a2c']
 const looks=new WeakMap()
 // Every boat draws its own type, colours, crew, gear, route and speed from
 // its position, so a boat keeps its look when you fly back to it, but no two
 // look alike. Only half of the boat spots have a boat at all.
 function traits(a){
  let n=(worldSeed^Math.imul(floor(a.x*7),73856093)^Math.imul(floor(a.z*7),19349663))>>>0
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0
  const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const pick=list=>list[floor(r()*list.length)]
  const type=pick([0,1,2,2,3,3])
  return {show:r()<.5,type,dir:r()<.5?1:-1,radius:type===2?5+r()*7:35+r()*30,
   speed:[9,13,1.2,7][type]*(.75+r()*.5),size:.8+r()*.35,phase:r()*7,
   hull:pick(hulls),trim:pick(trims),sail:pick(sails),sail2:pick(sails),stripe:r()<.5,
   crew:r()<.3?2:1,hat:floor(r()*3),shirt:pick(shirts),shirt2:pick(shirts),skin:pick(skins),
   gear:floor(r()*4),gull:r()<.3,flag:pick(['#ff4538','#ffd84a','#3f8dff',white])}
 }
 function ray(t){
  for(let i=0;i<3;i++){
   c.save();c.translate(-32*i,25*sin(t*.4+i*3)+9*i);c.scale(1-i*.22,1-i*.22)
   const n=sin(t*2+i)*6
   path(c,'#11589393',-22,13,-8,1,-23,-10+n,1,-7,14,-8,9,3,13,16+n,-6,5)
   line(c,-5,3,-27,15,'#14589791',2)
   c.restore()
  }
 }
 function birds(p,t,k){
  // Separate flight paths in the same patch of sky. Birds peel away on approach.
  const cycle=t%17
  if(!flock||flock.pass!==floor(t/17)){
   const sn=sin(p.drift),cs=cos(p.drift)
   flock={pass:floor(t/17),x:p.x-sn*210,z:p.z-cs*210,sn,cs,speed:p.speed+49}
  }
  if(cycle>12)return
  for(let j=0;j<7;j++){
   const off=j%2===0?1:-1
   const d=off*(48+j*16+15*sin(j+t*.83)+max(0,cycle-7)**2*6)
   const z=cycle*flock.speed-11*j
   const x=flock.x+d*flock.cs+z*flock.sn,v=flock.z-d*flock.sn+z*flock.cs
   const [u,y]=project(x,36+sin(t*.6+j)*13,v),[a,b]=project(x,0,v)
   oval(c,a,b,6*k,1.8*k,'#17407969')
   c.save();c.translate(u,y);c.scale(k,k)
   const beat=sin(t*7+j)*4
   for(const s of [-1,1]){
    line(c,0,0,5*s,-3+beat*.4,white,2)
    line(c,5*s,-3+beat*.4,10*s,beat,white,2)
    box(c,10*s,beat,2,1,deep)
   }
   c.restore()
  }
 }
 function whale(t){
  const dive=clamp(.65+sin(t*.72)*.62,.25,1)
  c.save();c.rotate(-.43);c.globalAlpha=dive
  path(c,'#135388',-39,0,-61,-20,-50,-3,-61,14)
  path(c,'#135388',-47,-2,-18,-11,2,-15,29,-11,44,-4,45,2,38,10,8,15,-18,9,-45,2)
  path(c,'#3989af',-38,-1,1,-14,30,-9,43,-3,31,-1,0,2)
  path(c,'#94dfec',-2,12,25,11,45,1,39,9,10,15)
  path(c,deep,-12,6,9,11,-22,27,-16,16)
  box(c,30,1,3,2,'#192943')
  c.restore()
  if(dive>.68)for(let i=0;i<14;i++){
   const j=(i*.39+t*.85)%1
   c.globalAlpha=clamp(3*(dive-.68)*(1-j),0,1)
   box(c,-36-j*34,-4+sin(i*7)*(13+j*3)+j*12,8,1,foam)
  }
  c.globalAlpha=1
  const age=(t+1.65)%8.72
  if(age>1.8)return
  for(let i=0;i<32;i++){
   const u=clamp(age-i*.022,0,1)
   c.globalAlpha=(1-u)*.94
   const x=18+u*u*32*sin(i*2.37),y=-11-4*u*(1-u)*(31+24*sin(i*7)**2)
   line(c,x,y,x-u*3,y+5,white,1.5)
  }
  c.globalAlpha=1
 }
 // Boats follow a slow loop around their own patch of open water. Under way,
 // they leave a widening wake; a fishing boat also trails its net floats.
 function vessel(a,t,k){
  if(!looks.has(a))looks.set(a,traits(a))
  const l=looks.get(a)
  if(!l.show)return
  const {type,radius,dir}=l,angle=t*dir*l.speed/radius+l.phase
  const spot=f=>[a.x+radius*cos(f),a.z+radius*sin(f)]
  const behind=d=>spot(angle-dir*d/radius)
  if(type!==2){
   for(const side of [-1,1]){
    let last=null
    for(let j=0;j<18;j++){
     const [bx,bz]=behind(j*3.2),f=angle-dir*j*3.2/radius,off=side*(2.5+j*1.15)
     const [x,y]=project(bx+cos(f)*off,0,bz+sin(f)*off)
     if(last){
      c.globalAlpha=(1-j/18)*.8
      line(c,x,y,last[0],last[1],j%3?foam:white,max(1,k*(1.7-j*.06)))
     }
     last=[x,y]
    }
   }
   c.globalAlpha=1
  }
  if(type===3)for(let j=4;j<11;j++){
   const [bx,bz]=behind(j*4.5),[x,y]=project(bx,0,bz)
   box(c,x-k,y-k+sin(t*3+j)*k*.6,max(2,2*k),max(1,k*1.4),j%2?l.flag:white)
  }
  const [bx,bz]=spot(angle),[x,y]=project(bx,0,bz)
  const [ahead]=project(bx-dir*sin(angle),0,bz+dir*cos(angle))
  const s=k*l.size
  c.save();c.translate(x,y);c.scale(s*(ahead<x?-1:1),s)
  if(type===0)boat(t,l)
  else if(type===1)outrigger(t,l)
  else if(type===2)skiff(t,l)
  else trawler(t,l)
  c.restore()
 }
 // Outrigger canoe under a crab-claw sail, a paddler at the stern.
 function outrigger(t,l){
  oval(c,0,4,31,7,'#1145836b')
  c.translate(0,1.2*sin(t*2.3+l.phase))
  path(c,'#2d1b2e',-17,-8,17,-10,14,-6,-15,-5)
  path(c,'#d9a066',-16,-8,16,-10,14,-8,-15,-7)
  for(const x of [-7,7])line(c,x,-7,x,1,'#6b3d2e',2)
  path(c,'#2d1b2e',-27,0,31,-4,23,6,-19,6)
  path(c,'#c4683a',-26,0,30,-4,23,3,-19,4)
  line(c,-25,0,29,-4,l.trim===white?'#ffcf7a':l.trim,1)
  const flap=sin(t*1.4+l.phase)
  path(c,'#3a1f2a',7,-2,-19,-40,-5,-35+flap,5,-51)
  path(c,l.sail===white?'#f2843a':l.sail,6,-4,-16,-38,-5,-34+flap,4,-47)
  path(c,l.sail2,6,-4,-9,-36,-5,-34+flap,0,-42)
  line(c,7,-2,-20,-41,'#5a3324',1);line(c,7,-2,5,-52,'#5a3324',1)
  crew(l,-19,-3,t)
  line(c,-14,-6,-7+2*sin(t*2.6+l.phase),6,'#6b3d2e',2)
 }
 // Fishing skiff at anchor, with its own fisherman, gear and sometimes a gull.
 function skiff(t,l){
  for(let i=0;i<2;i++){
   const f=(t*.35+i/2+l.phase)%1
   c.globalAlpha=(1-f)*.8;c.strokeStyle=foam;c.lineWidth=1
   c.beginPath();c.ellipse(0,4,16+f*26,5+f*8,0,0,2*PI);c.stroke()
  }
  c.globalAlpha=1
  oval(c,0,4,17,4,'#1145836b')
  const bob=sin(t*3.1+l.phase)
  if(l.gear===1)for(let i=0;i<6;i++)box(c,18+i*5,6+sin(i*1.7)*3+sin(t*2+i)*.6,2,2,i%2?l.flag:white)
  else if(l.gear===2){line(c,30,6+bob,30,-6+bob,deep,1);path(c,l.flag,30,-6+bob,36,-4+bob,30,-2+bob);oval(c,30,6+bob,3,2,l.flag)}
  else{box(c,27,5+bob,3,2,'#ff4538');box(c,27,4+bob,3,1,white)}
  c.translate(0,1.3*sin(t*1.7+l.phase))
  path(c,'#2b1c33',-16,-3,16,-5,12,5,-12,5)
  path(c,l.hull,-15,-3,15,-5,12,1,-12,2)
  line(c,-15,-3,15,-5,l.trim,1)
  crew(l,-6,-3,t)
  if(l.gear===0||l.gear===3){
   line(c,1,-11,23,-27,'#5a3a2a',1)
   c.globalAlpha=.6;line(c,23,-27,28,4+bob,white,1);c.globalAlpha=1
  }
  if(l.gear===3){
   line(c,13,-4,13,-20,deep,1);box(c,11,-24,5,5,'#2b1c33')
   const glow=dusk(t)
   box(c,12,-23,3,3,'#ffd86a');c.globalAlpha=glow*.45;oval(c,13,-21,9,7,'#ffe9a0');c.globalAlpha=1
  }
  if(l.gull)gull(-13,-6,t,l.phase)
 }
 // Small fishing boat with a wheelhouse, under way with its net out.
 function trawler(t,l){
  oval(c,0,4,30,7,'#1145836b')
  for(let i=0;i<9;i++)box(c,-26-i*2,4+sin(i*2+t*5)*1.5,4,1,foam)
  c.translate(0,1.4*sin(t*1.9+l.phase))
  path(c,'#2b1c33',-25,-4,27,-8,19,6,-20,6)
  path(c,l.hull,-24,-4,26,-8,19,2,-19,3)
  line(c,-24,-4,26,-8,l.trim,2)
  box(c,-6,-19,14,13,'#2b1c33');box(c,-5,-18,12,11,white)
  box(c,-3,-16,4,4,'#5bc0f2');box(c,2,-16,4,4,'#5bc0f2')
  box(c,-1,-15,3,3,l.skin)
  box(c,-7,-21,16,3,l.trim===white?'#f94739':l.trim)
  line(c,14,-8,14,-32,deep,1);line(c,14,-30,-20,-6,deep,1)
  path(c,l.flag,14,-32,23,-30+sin(t*4),14,-27)
  box(c,-27,-7,3,8,'#2b1c33')
  if(l.gull)gull(20,-9,t,l.phase)
 }
 // A gull perched on the gunwale, bobbing its head.
 function gull(x,y,t,phase){
  const peck=sin(t*2.2+phase)>.85?1:0
  box(c,x,y-4,6,4,white);box(c,x+1,y-3,4,1,'#b9c3d6')
  box(c,x+5,y-6+peck,3,3,white);box(c,x+8,y-5+peck,2,1,'#ffb02e')
  box(c,x-2,y-4,2,2,'#2b2f45')
 }
 // Sea turtles graze the sandbanks and the reef edges, surfacing to breathe.
 function turtles(a,t,k){
  const land=a.kind==='land'
  for(let i=0;i<(land?1:2);i++){
   const dir=i?-1:1,r=(land?128:52)*a.size,f=t*.045*dir+a.id*2.1+i*PI
   const x=a.x+r*cos(f),z=a.z+r*sin(f)
   const [sx,sy]=project(x,0,z),[u,v]=project(x-sin(f)*dir,0,z+cos(f)*dir)
   const breath=clamp(sin(((t*.11+i*.5+a.id*.13)%1)*PI*2)*3,0,1)
   c.save();c.translate(sx,sy);c.rotate(Math.atan2(v-sy,u-sx));c.scale(k,k*.8)
   c.globalAlpha=.4+.6*breath
   const paddle=sin(t*2.2+i*2)*2
   for(const s of [-1,1]){
    path(c,'#2f6d4c',2,s*4,-2+paddle,s*11,5+paddle,s*9)
    path(c,'#2f6d4c',-5,s*3,-9-paddle,s*7,-6,s*2)
   }
   oval(c,0,0,8,6,'#1f4a3a');oval(c,0,0,7,5,'#4f8f52')
   box(c,-3,-2,3,2,'#8cc56a');box(c,1,-3,3,2,'#8cc56a');box(c,-1,1,3,2,'#8cc56a')
   oval(c,10,0,3,2.4,'#5d9a5e');box(c,11,-1,1,1,'#16263a')
   c.restore()
   if(breath>.95){
    c.globalAlpha=.7;c.strokeStyle=foam;c.lineWidth=1
    c.beginPath();c.ellipse(sx,sy,12*k,4*k,0,0,2*PI);c.stroke()
   }
   c.globalAlpha=1
  }
 }
 // Frigatebirds circle in the thermals: the pilot's best clue to rising air.
 // Birds above the craft are drawn after it, the others with the sea.
 function soarers(p,t,k,w,h,over){
  for(const a of cells)if(a.kind==='land'||a.kind==='shoal'){
   const land=a.kind==='land'
   for(let i=0;i<(land?2:1);i++){
    const dir=(a.id+i)%2?1:-1,r=(26+i*21)*a.size,f=t*(.42-i*.08)*dir+i*2.4+a.id
    const y=(land?140:95)+i*46+10*sin(t*.3+i)
    if(y>p.y!==over)continue
    const x=a.x+r*cos(f),z=a.z+r*sin(f),[sx,sy]=project(x,y,z)
    if(sx<-40||sx>w+40||sy<-40||sy>h+40)continue
    const [u,v]=project(x-sin(f)*dir,y,z+cos(f)*dir)
    c.save();c.translate(sx,sy);c.rotate(Math.atan2(v-sy,u-sx));c.scale(k*.7,k*.7)
    path(c,'#1b2544',6,0,1,-2,-3,-8,-1,-16,-6,-8,-7,-1,-11,0,-7,1,-6,8,-1,16,-3,8,1,2)
    line(c,-10,0,-15,-2,'#1b2544',1);line(c,-10,0,-15,2,'#1b2544',1)
    box(c,3,0,2,1,'#ff5a4e')
    c.restore()
   }
  }
 }
 const clouds=createCumulus(c,project)
 const dusk=t=>(.5-.5*cos(t*.047))**1.65
 function world(p,t,k,w,h,ox,oy){
  const light=dusk(t)
  c.save();c.scale(k,k)
  sea(c,w/k,h/k,ox/k,oy/k,t)
  c.restore()
  for(const a of cells){
   let [x,y]=project(a.x,0,a.z)
   if(x<-255*k||x>w+255*k||y<-120*k||y>h+325*k)continue
   if(a.kind==='land'||a.kind==='shoal'){
    const s=k*a.size
    for(let i=0;i<4;i++)oval(c,x,y,(172-i*13)*s,(98-i*8)*s,'#40f7cf35')
    for(let i=0;i<62;i++){
     const b=i*7.13,r=(94+sin(i*11)*33)*s
     oval(c,x+cos(b)*r,y+sin(b)*r*.58,(4+i%8)*s,4*s,i%3?'#1abcaa63':'#fff89555')
    }
   }
   if(a.kind==='boat')vessel(a,t,k)
   else if(a.kind==='ray'||a.kind==='whale'){
    c.save();c.translate(x+sin(t*.13)*54*k,y+cos(t*.13)*26*k);c.scale(k*a.size,k*a.size)
    if(a.kind==='whale')whale(t)
    else ray(t)
    c.restore()
   }
   if(a.kind==='shoal'||a.kind==='land'&&a.id%2===0)turtles(a,t,k)
  }
  dolphins.draw(t,k,w,h)
  // Sun path breaks into bright horizontal flecks on the wave crests.
  for(let i=0;i<310;i++){
   const y=(i*173.72+oy)%(h+5),v=y<0?y+h:y
   const m=sin(i*129.5+t*2.7),f=sin(42*i+t*.1)
   const x=w*(.77+.11*sin(t*.17))-v*.49+w*.21*f*f*f
   if(m<0)continue
   c.globalAlpha=m*.88
   if(m>.985)star(c,x,v,2+i%4)
   else box(c,x,v,2+7*m+light*10,1,light>.6?'#ffeb9e':white)
  }
  c.globalAlpha=1
  wake(t,k)
  for(const o of cells)if(o.kind==='land'){
   const [x,y]=project(o.x,0,o.z),s=k*o.size
   if(x<-160*s||x>w+160*s||y<-95*s||y>h+220*s)continue
   for(let j=0;j<3;j++){
    const f=(t*.21+j/3)%1
    c.globalAlpha=(1-f)*.94;c.strokeStyle=foam;c.lineWidth=s*1.5
    c.beginPath();c.ellipse(x,y,(86+f*48)*s,(48+f*25)*s,0,0,PI*2);c.stroke()
   }
   c.globalAlpha=1;land(c,o.id,x,y,s,t)
  }
  if(p.mode==='water'&&p.nearIsland){
   const a=p.nearIsland,dir=Math.atan2(p.x-a.x,p.z-a.z),r=98*a.size
   const [x,y]=project(a.x+r*sin(dir),0,a.z+r*cos(dir))
   c.save();c.translate(x,y+sin(t*3)*1.4*k);c.scale(k,k)
   oval(c,0,2,12,2,foam);oval(c,0,0,7,3,'#9f2543')
   box(c,-5,-5,10,5,'#ff4538');box(c,-5,-4,10,2,white)
   line(c,0,-5,0,-25,deep,2)
   path(c,'#ff4034',0,-25,14,-22+sin(t*6)*2,0,-16)
   star(c,0,-25,2+1.5*cos(t*4));c.restore()
  }
  birds(p,t,k)
  thermals(p,t,k,w,h)
  soarers(p,t,k,w,h,false)
  clouds.below(p,t,k,w,h,ox,oy)
  vapour(p,t,k)
 }
 function glow(p,t,w,h){
  const fade=max(0,1-p.space/.4),light=dusk(t)*fade
  c.globalAlpha=fade
  // Light through scattered clouds, warm glaze towards dusk.
  const g=c.createLinearGradient(0,h,w,0)
  g.addColorStop(0,'#1d237b3b');g.addColorStop(.42,'#4e4fff00')
  g.addColorStop(.77,'#ffe79713');g.addColorStop(1,'#ffec9566')
  box(c,0,0,w,h,g)
  if(light>.002){
   c.globalAlpha=light
   const sun=c.createLinearGradient(0,h,w,0)
   sun.addColorStop(0,'#40177382');sun.addColorStop(.5,'#ff567b49');sun.addColorStop(1,'#ffba3888')
   box(c,0,0,w,h,sun);c.globalAlpha=1
  }
  c.globalAlpha=1
  if(p.speed>95){
   const a=p.drift+theta
   c.globalAlpha=fade*clamp((p.speed-95)/130,0,.62)
   for(let i=0;i<23;i++){
    const x=(i*313.5-wind*sin(a)+40000*w)%w,y=(i*71.8+wind*cos(a)*.59+40000*h)%h
    if(abs(x-w*.5)>w*.36||abs(y-h*.5)>h*.36)line(c,x,y,x+sin(a)*36,y-cos(a)*21,white)
   }
   c.globalAlpha=1
  }
 }
 return {start,region,update,action,world,glow,dolphins,above:clouds.above,
  soarers:(p,t,k,w,h)=>soarers(p,t,k,w,h,true),get cells(){return cells}}
}

// Wind and spray share a noise source, with separate envelopes. A soft
// electric piano and its delayed echoes only sound during free flight.
function createAmbience(ac,master,noise){
 const n=ac.createBufferSource()
 n.buffer=noise;n.loop=true;n.start()
 function band(hz){
  const filter=ac.createBiquadFilter(),gain=ac.createGain()
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.63
  gain.gain.value=0;n.connect(filter).connect(gain).connect(master)
  return gain.gain
 }
 const air=band(540),surf=band(4700),wash=band(1350),breeze=band(235)
 const pulse=.374,music=ac.createGain(),mix=ac.createGain(),delay=ac.createDelay(),echo=ac.createGain(),feedback=ac.createGain()
 mix.gain.value=0;mix.connect(master)
 music.connect(mix);delay.delayTime.value=pulse*1.5;echo.gain.value=.29;feedback.gain.value=.42
 music.connect(delay).connect(echo).connect(mix)
 delay.connect(feedback).connect(delay)
 function chime(midi,at,level,length,soft){
  const freq=440*2**((midi-69)/12)
  for(const [ratio,strength] of [[1,1],[2.002,.25],[3,.08]]){
   const o=ac.createOscillator(),v=ac.createGain()
   o.frequency.value=freq*ratio
   v.gain.setValueAtTime(0,at)
   v.gain.linearRampToValueAtTime(level*strength,at+(soft?.86:.023))
   v.gain.exponentialRampToValueAtTime(.0001,at+length)
   o.connect(v).connect(music)
   o.start(at);o.stop(at+length)
  }
 }
 // Each float touches the water separately. A short low slap opens into spray.
 function splash(now){
  for(const [offset,hz,level,tail] of [[0,360,.51,.46],[.065,710,.26,.56],[.12,3400,.14,1.34]]){
   const f=ac.createBiquadFilter(),v=ac.createGain(),at=now+offset
   f.type='lowpass';f.frequency.setValueAtTime(hz,at)
   f.frequency.exponentialRampToValueAtTime(hz*.31,at+tail)
   v.gain.setValueAtTime(0,at)
   v.gain.linearRampToValueAtTime(level,at+tail*.08)
   v.gain.exponentialRampToValueAtTime(.0001,at+tail)
   const spray=ac.createBufferSource()
   spray.buffer=noise;spray.loop=true
   spray.connect(f).connect(v).connect(master)
   spray.start(at);spray.stop(at+tail)
  }
 }
 function gull(at,hz,duration){
  const o=ac.createOscillator(),v=ac.createGain()
  o.type='triangle'
  o.frequency.setValueAtTime(hz*.72,at)
  for(const [f,k] of [[.18,1],[.31,.96],[.44,1.01],[.81,.68],[1,.54]]){
   o.frequency.exponentialRampToValueAtTime(hz*k,at+duration*f)
  }
  v.gain.setValueAtTime(0,at)
  v.gain.linearRampToValueAtTime(.027,at+duration*.22)
  v.gain.exponentialRampToValueAtTime(.0001,at+duration)
  o.connect(v).connect(master);o.start(at);o.stop(at+duration)
 }
 const chords=[[38,57,61,64,69,76],[45,56,59,61,68,73],[42,57,61,64,69,71],[40,56,59,62,66,71],[35,54,57,62,66,73],[38,54,57,61,69,76],[45,56,61,64,71,73],[40,57,59,64,68,71]]
 function beep(at,hz){
  const o=ac.createOscillator(),v=ac.createGain()
  o.frequency.value=hz
  v.gain.setValueAtTime(0,at)
  v.gain.linearRampToValueAtTime(.016,at+.012)
  v.gain.exponentialRampToValueAtTime(.0001,at+.11)
  o.connect(v).connect(master);o.start(at);o.stop(at+.12)
 }
 let beat=0,next=ac.currentTime+.05,nextMix=0,nextGull=3,nextVario=0,previous,above=false,inOrbit=false
 function update(p,t,enabled){
  const now=ac.currentTime
  if(p.mode==='water'&&previous==='landing')splash(now)
  previous=p.mode
  if(now<nextMix)return
  nextMix=now+.04
  const shore=p.mode==='shore',floating=p.mode==='water'||p.mode==='mooring'
  const high=Math.min(1,Math.max(0,(p.y-155)/220))
  const swell=(.5+.5*Math.sin(t*1.22+.52*Math.sin(t*.61)))**2
  const coast=shore?1:floating?.68:0
  const skim=shore?0:p.skim
  const atmosphere=1-p.morph
  // Without an engine the hang glider is all wind on the sail.
  const sail=p.craft===Aircraft.GLIDER&&!coast?.035:0
  air.setTargetAtTime(atmosphere*(coast?.018:.045+sail+.14*(p.speed/165)**2+.07*Math.abs(p.dx)),now,.12)
  // Variometer: soft beeps, quicker and higher as the thermal strengthens.
  if(sail&&p.mode==='air'&&p.climbing&&now>nextVario){
   if(enabled)beep(now,620+p.lift*16)
   nextVario=now+.66-p.lift*.013
  }
  breeze.setTargetAtTime(.15*high*atmosphere*(.82+.18*Math.sin(t*.91))+.07*coast,now,.45)
  surf.setTargetAtTime(.085*skim*p.speed/105*(1+.18*Math.sin(t*7))+.043*coast*swell,now,.13)
  wash.setTargetAtTime(coast?coast*(.053+.114*swell):.06*skim,now,.22)
  mix.gain.setTargetAtTime(enabled?1-coast*.24:0,now,.07)
  if(t>nextGull&&(shore||p.nearIsland&&p.y<45)){
   const hz=860+Math.random()*165
   gull(now,hz,.54)
   if(Math.random()<.54)gull(now+.64,hz*.92,.39)
   nextGull=t+13+Math.random()*16
  }
  // Two altitude thresholds prevent repeated accents at the cloud boundary.
  if(p.y<192)above=false
  if(!above&&p.y>270){
   above=true
   const chord=chords[Math.floor(Math.max(0,beat-1)/12)%8]
   if(enabled)for(let j=0;j<3;j++)chime(chord[3+j]+12,now+pulse*.5*j,.038,3.8,false)
  }
  if(p.y<700)inOrbit=false
  if(!inOrbit&&p.y>920){
   inOrbit=true
   const chord=chords[Math.floor(beat/12)%8]
   if(enabled)for(let j=0;j<4;j++)chime(chord[2+j]+12,now+pulse*j,.032,5,true)
  }
  if(next<now)next=now+.01
  while(next<now+.12){
   const chord=chords[Math.floor(beat/12)%8],i=beat%12
   if(enabled&&!i)for(let j=0;j<4;j++)chime(chord[j],next+.038*j,j?.068:.14,7,true)
   const melody=[4,-1,2,3,-1,5,-1,-1,4,3,-1,-1][i]
   if(enabled&&melody>=0&&(!shore||i!==5)){
    chime(chord[melody]+(beat%96>47&&i===5?12:0),next,.083-.038*p.morph,2.64+2*p.morph,p.morph>.5)
   }
   if(enabled&&p.morph>.1&&i===6)chime(chord[0]+12,next,.069*p.morph,6,true)
   next+=pulse;beat++
  }
 }
 return {update}
}
