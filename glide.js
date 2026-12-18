// The archipelago is generated in world coordinates. Returning to a cell
// restores its coast, while wind, wildlife and the tide keep moving.
function createFlight(c,project,theta){
 const {sin,cos,hypot,min,max,abs,PI,floor}=Math
 const {sea,land,box,path,oval,star,line}=Lagoon
 const clamp=(a,b,d)=>max(b,min(a,d))
 const ease=(a,b,f)=>a+(b-a)*(1-Math.exp(-f))
 const white='#fffde4',foam='#b8ffff',deep='#145887'
 const sky=[],spray=[]
 let cells=[],cx,cz,drops=0,light=0,wind=0,flock
 function region(p){
  let x=floor(p.x/460),z=floor(p.z/460)
  if(x===cx&&z===cz)return
  cx=x;cz=z
  cells=[]
  for(let i=cx-3;i<=cx+3;i++)for(let j=cz-3;j<=cz+3;j++){
   let seed=(Math.imul(i,2311571)^Math.imul(j,4372289)^45116)>>>0
   function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
   const x=(i+.18+.64*rand())*460,z=(j+.17+.66*rand())*460
   const size=.75+rand()*.84,id=floor(rand()*12),k=rand()
   if((i===0||i===-1)&&j>=-1&&j<=1)continue
   cells.push({x,z,size,id,kind:k<.62?'land':k<.75?'boat':k<.83?'ray':k<.92?'whale':'shoal'})
   if(k<.34)cells.push({x:x-92*size,z:z+122*size,size:size*.53,id:(id+7)%12,kind:'land'})
  }
  if(abs(cx)<4&&abs(cz)<5){
   for(const [x,z,id,size] of [[-226,80,1,1.14],[236,120,5,1.22],[-169,390,0,.81],[273,570,11,1.36],[-340,680,8,1.51],[-230,-268,3,.8],[220,-245,2,1.25]]){
    cells.push({x,z,id,size,kind:'land'})
   }
   cells.push({x:64,z:777,id:0,size:1.04,kind:'whale'},{x:92,z:295,id:0,size:1,kind:'boat'},{x:-72,z:175,size:1,id:0,kind:'ray'})
  }
  cells.sort((a,b)=>(a.x-b.x)*sin(theta)-(a.z-b.z)*cos(theta))
 }
 function start(p){
  Object.assign(p,{speed:67,y:13,alt:13,vx:0,vz:67,turn:0,drift:0,pitch:0,lookX:0,lookZ:80,zoom:1,skim:.9,bank:0})
  sky.length=spray.length=0;drops=wind=0;flock=null
  region(p)
 }
 function update(p,u,dt,t){
  region(p)
  // Bank first. The nose rotates into the turn, then momentum follows it.
  p.dx=ease(p.dx,u.x,dt*7.7)
  p.dy=ease(p.dy,u.y,dt*6.8)
  const speed=p.speed/86
  p.turn=ease(p.turn,p.dx*1.76/(.72+.28*speed),dt*8)
  p.bank=ease(p.bank,p.dx*1.02+.027*sin(t*2.7),dt*9.5)
  p.yaw+=p.turn*dt
  p.drift=ease(p.drift,p.yaw,dt*(u.turbo?4.6:6.7))
  const sn=sin(p.drift),cs=cos(p.drift)
  p.boosting=!!u.turbo
  const thrust=u.turbo?155:u.coast?39:76
  p.speed=ease(p.speed,max(29,thrust-22*p.dy-11*abs(p.dx)),dt*(u.turbo?2.45:1.75))
  p.vx=p.speed*sn;p.vz=p.speed*cs
  p.x+=dt*p.vx;p.z+=dt*p.vz
  p.alt=clamp(p.alt+dt*p.dy*(65+speed*14),8,189)
  // A soft updraft clears the canopy, even if a dive is held.
  let floorY=8,aheadY=8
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
  const altitude=max(p.alt,aheadY,floorY)
  const before=p.y
  p.y=max(floorY,ease(p.y,altitude,dt*(altitude>p.y?5:3.6)))
  const pitch=clamp((p.y-before)/dt/87,-1,1)
  p.pitch=ease(p.pitch,pitch*.47+.019*sin(t*3.1),dt*7)
  p.skim=clamp((40-p.y)/28,0,1)
  p.lookX=ease(p.lookX,sn*83,dt*2.8)
  p.lookZ=ease(p.lookZ,cs*83,dt*2.8)
  p.zoom=ease(p.zoom,1.08-(p.speed-65)*.00165-(p.y-8)*.00183,dt*2.1)
  wind+=dt*p.speed
  light=(.5-.5*cos(t*.047))**1.65
  drops-=dt
  if(drops<=0){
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
    if(age>1.16)continue
    const d=dir*o.tip
    const [x,y]=project(o.x+o.cs*d,o.y+7-dir*o.side*39+age*3,o.z-o.sn*d)
    if(last){
     c.globalAlpha=clamp((1-age/1.16)**1.4*(o.roll?1:.17+.32*abs(o.side)+.27*(o.power-.6)),0,1)
     line(c,x,y,...last,white,k*(o.roll?3:1.45))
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
 function clouds(p,t,k,w,h,ox,oy){
  const amount=clamp((p.y-76)/105,0,1)
  if(!amount)return
  // Cumulus drift at their own speed and pass underneath the high wing.
  const stepX=620*k,stepY=465*k
  const u=(ox+t*5*k)%stepX,v=(oy-t*2*k)%stepY
  for(let x=u-stepX;x<w+stepX;x+=stepX)for(let y=v-stepY;y<h+stepY;y+=stepY){
   if(x<-154*k||x>w+154*k||y<-120*k||y>h+110*k)continue
   c.save();c.translate(x,y);c.scale(k,k)
   c.globalAlpha=amount*.16
   oval(c,25,76,108,27,'#233c92')
   for(let j=0;j<3;j++){
    c.globalAlpha=amount*(.51+j*.16)
    const col=['#c5dafa','#fff4dc','#fffdf4'][j]
    for(let i=0;i<12;i++){
     const a=i/11*2-1,r=20+27*(1-a*a)+sin(i*74)*7
     oval(c,a*95,6*sin(i*71)-j*8,r-j*3,r*.61-j*2,col)
    }
   }
   c.restore()
  }
 }
 function world(p,t,k,w,h,ox,oy){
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
    c.save();c.translate(x+sin(t*.13)*54*k,y+cos(t*.13)*26*k);c.scale(k,k)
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
  birds(p,t,k)
  clouds(p,t,k,w,h,ox,oy)
  vapour(p,t,k)
 }
 function glow(p,t,w,h){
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
  if(p.speed>95){
   const a=p.drift+theta
   c.globalAlpha=clamp((p.speed-95)/130,0,.62)
   for(let i=0;i<23;i++){
    const x=(i*313.5-wind*sin(a)+40000*w)%w,y=(i*71.8+wind*cos(a)*.59+40000*h)%h
    if(abs(x-w*.5)>w*.36||abs(y-h*.5)>h*.36)line(c,x,y,x+sin(a)*36,y-cos(a)*21,white)
   }
   c.globalAlpha=1
  }
 }
 return {start,update,world,glow}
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
 const air=band(540),surf=band(4700),wash=band(1350)
 const music=ac.createGain(),delay=ac.createDelay(),echo=ac.createGain(),feedback=ac.createGain()
 music.connect(master);delay.delayTime.value=.56;echo.gain.value=.29;feedback.gain.value=.42
 music.connect(delay).connect(echo).connect(master)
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
 const chords=[[38,57,61,64,69,76],[45,56,59,61,68,73],[42,57,61,64,69,71],[40,56,59,62,66,71],[35,54,57,62,66,73],[38,54,57,61,69,76],[45,56,61,64,71,73],[40,57,59,64,68,71]]
 let beat=0,next=ac.currentTime+.05
 function update(p,t,enabled){
  const now=ac.currentTime
  air.setTargetAtTime(.045+.14*(p.speed/165)**2+.07*Math.abs(p.dx),now,.09)
  surf.setTargetAtTime(.085*p.skim*p.speed/105*(1+.18*Math.sin(t*7)),now,.13)
  wash.setTargetAtTime(.06*p.skim,now,.18)
  music.gain.setTargetAtTime(enabled?1:0,now,.07)
  if(next<now)next=now+.01
  while(next<now+.12){
   const chord=chords[Math.floor(beat/12)%8],i=beat%12
   if(!i)for(let j=0;j<4;j++)chime(chord[j],next+.038*j,j?.068:.14,7,true)
   const melody=[4,-1,2,3,-1,5,-1,-1,4,3,-1,-1][i]
   if(melody>=0)chime(chord[melody]+(beat%96>47&&i===5?12:0),next,.083,2.64,false)
   next+=.374;beat++
  }
 }
 return {update}
}
