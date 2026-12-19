// The archipelago is generated in world coordinates. Returning to a cell
// restores its coast, while wind, wildlife and the tide keep moving.
function createFlight(c,project,theta){
 const {sin,cos,hypot,min,max,abs,PI,floor}=Math
 const {sea,land,box,path,oval,star,line}=Lagoon
 const clamp=(a,b,d)=>max(b,min(a,d))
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
  return port
 }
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
  cells.sort((a,b)=>(a.x-b.x)*sin(theta)-(a.z-b.z)*cos(theta))
 }
 // Distance to the navigable edge of a reef, allowing for the wing tips.
 const clearance=(a,x,z)=>hypot(a.x-x,a.z-z)-(107*a.size+25)
 function nearest(p){
  let dist=Infinity,closest=null
  for(const a of cells)if(a.kind==='land'){
   const d=clearance(a,p.x,p.z)
   if(d<dist){dist=d;closest=a}
  }
  p.islandDistance=dist
  p.nearIsland=dist<155?closest:null
 }
 function action(p){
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
 function start(p,seed){
  worldSeed=seed;cx=cz=undefined
  harbour=anchorage()
  Object.assign(p,{mode:'air',space:0,morph:0,propeller:0,speed:67,y:20,alt:20,vx:0,vz:67,turn:0,drift:0,pitch:0,lookX:0,lookZ:80,zoom:1,skim:.9,bank:0,moorTime:0})
  sky.length=spray.length=0;drops=wind=0;flock=null
  region(p);nearest(p)
 }
 function update(p,u,dt,t){
  region(p)
  if(!u.turbo)p.throttleLock=false
  if(p.mode==='water'&&u.turbo&&!p.throttleLock)takeoff(p)
  if(p.mode==='water'||p.mode==='mooring')taxi(p,u,dt,t)
  else fly(p,u,dt,t)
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
  let floorY=landing||launch?12.5:16,aheadY=floorY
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
 function boat(t){
  const y=1.6*sin(t*2)
  oval(c,2,3,28,8,'#1145836b')
  for(let i=0;i<18;i++)box(c,-21-i*1.6,6+sin(i+2*t)*i*.25,6,1,foam)
  c.translate(0,y)
  path(c,'#381e42',-22,0,26,-6,16,5,-11,10)
  path(c,'#df562e',-21,0,24,-6,16,1,-10,7)
  line(c,0,0,0,-49,deep,2)
  path(c,white,-3,-48,-3,-5,-22,-1,-17,-23)
  path(c,'#ffe294',2,-38,22,-9,2,-6)
  path(c,'#f94739',-18,-20,-3,-24,-3,-17,-20,-13)
  path(c,'#fa6331',1,-48,14,-46+sin(t*3),1,-42)
  for(let i=0;i<7;i++)box(c,-19+i*7,8-i+sin(t*4+i),4,1,white)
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
   if(a.kind==='ray'||a.kind==='boat'||a.kind==='whale'){
    c.save();c.translate(x+sin(t*.13)*54*k,y+cos(t*.13)*26*k);c.scale(k*a.size,k*a.size)
    if(a.kind==='boat')boat(t)
    else if(a.kind==='whale')whale(t)
    else ray(t)
    c.restore()
   }
  }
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
 return {start,update,action,world,glow,above:clouds.above,get cells(){return cells}}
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
 let beat=0,next=ac.currentTime+.05,nextMix=0,nextGull=3,previous,above=false,inOrbit=false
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
  air.setTargetAtTime(atmosphere*(coast?.018:.045+.14*(p.speed/165)**2+.07*Math.abs(p.dx)),now,.12)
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
