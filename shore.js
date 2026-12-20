// Escales du vol libre. Les distances sont mesurées au sol, la caméra seule
// comprime l'axe vertical. Les bords de la plage servent aussi aux collisions.
function createShore(c,note){
 const {sin,cos,hypot,atan2,PI,min,max,round,floor}=Math
 const {sea,box,oval,line,path,palm,beacon,house,star}=Lagoon
 const ink='#192341',sand='#ffe397',cream='#fff5cf',surf='#b4fff0',red='#f43f46'
 const squish=.57,tau=2*PI
 const memories=new Map(),pilot={}
 let land,phase,type,name,items,shells,marks,track,spark,seed,step,foot,cameraX,cameraY,craft
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const rim=a=>218+13*cos(3*a+phase)+11*sin(5*a-phase)+6*sin(9*a+phase)
 const pier=(x,y)=>({u:x*.6+y*.8,v:x*.8-y*.6})
 const pierEnd={x:143,y:191},wing={x:38,y:176}
 const sharks=createSharks(c,note)
 let boarding,ride,tube
 const near=()=>hypot(pilot.x-boarding.x,pilot.y-boarding.y)<49
 function enter(island,flying){
  // The floatplane waits at the end of the jetty, the hang glider on the sand.
  craft=flying===Aircraft.GLIDER?Aircraft.GLIDER:3
  boarding=craft===Aircraft.GLIDER?wing:pierEnd
  ride=null
  type=island.id%3
  const key=island.x+','+island.z
  seed=(Math.imul(floor(island.x),7411)^Math.imul(floor(island.z),69491)^island.id)>>>0
  phase=rand()*tau
  sharks.enter(rim)
  name=['Port Corail','Le phare des Alizés','Le toboggan de Jade','Port des Brumes',
   'Le phare des Brumes','Le toboggan des Brumes','Port du Couchant','Le phare du Couchant',
   'Le toboggan du Couchant','Port des Perles','Le phare des Perles','Le toboggan des Perles'][island.id]
  marks=memories.get(key)||new Set()
  memories.set(key,marks)
  items=[];track=[];spark=[];step=foot=0
  Object.assign(pilot,{x:boarding.x-(craft===Aircraft.GLIDER?42:0),y:boarding.y,vx:0,vy:0,face:1,walk:0,pace:0})
  cameraX=pilot.x*.69;cameraY=pilot.y*.58
  shells=[.46,2.95,4.92].map((a,i)=>{
   a+=.12*sin(phase+i*3)
   const d=rim(a)-20
   return {kind:'shell',x:d*cos(a),y:d*sin(a),i}
  })
  const add=(kind,x,y,r,k=1)=>items.push({kind,x,y,r,k})
  if(type===0){
   add('cabin',-78,-42,27,2.1);add('cabin',0,-93,31,2.55);add('cabin',82,-46,27,2)
  }else if(type===1)add('beacon',0,-30,29,1.52)
  else add('slide',0,0,0)
  for(const [x,y] of [[-142,-66],[-99,-123],[-56,-145],[93,-121],[138,-56],[137,11],[-121,45],[-94,92],[-35,111],[81,94]]){
   add('palm',(type===2&&x===-35?-68:x)+rand()*12,y+rand()*14,8,1.35+rand()*.82)
  }
  for(const [x,y] of [[-162,57],[-146,81],[4,-175],[147,70],[-92,-98],[64,39],[-50,60]])add('rock',x,y,9,.8+rand()*.64)
  for(let i=0;i<32;i++){
   const a=rand()*tau,d=90+rand()*64
   add('bush',cos(a)*d,sin(a)*d,0,.54+rand()*.8)
  }
  add('sign',59,131,5)
  for(let i=0;i<4;i++)add('crab',0,0,0,i)
  land=document.createElement('canvas');land.width=660;land.height=400
  const g=land.getContext('2d')
  g.translate(330,200)
  shape(g,29,0,'#52fff260');shape(g,15,0,'#79eedfd9')
  shape(g,6,0,surf);shape(g,2,0,'#e19752');shape(g,-1,-3,'#ffb96a');shape(g,-6,-3,sand)
  shape(g,-45,-4,'#e7b160');shape(g,-48,-7,'#3a9952');shape(g,-52,-9,'#a5dd4e')
  for(let i=0;i<920;i++){
   const a=rand()*tau,d=rand()*rim(a),x=d*cos(a),y=d*sin(a)*squish-7
   if(d<rim(a)-63){
    const col=['#7bca46','#bae957','#e3ef78'][i%3]
    box(g,x,y,2+rand()*5,2,col)
    if(i%7===0){line(g,x,y,x-2,y-3,'#439547');line(g,x,y,x+2,y-4,'#58af46')}
    if(i%11===0){box(g,x-1,y-6,3,3,i%2?red:cream);box(g,x,y-5,1,1,'#ffb728')}
   }else if(d>rim(a)-45)box(g,x,y,rand()*4+1,1,i%2?'#ffc271':cream)
  }
  // Une allée sablée relie le village au ponton.
  for(let j=0;j<2;j++)for(let i=0;i<57;i++){
   const y=148-i*3
   oval(g,y*.58+sin(i*.1)*13,y*squish-8,20+3*sin(i*.27)-j*3,11-j*2,j?'#f8d781':'#c8d858')
  }
  for(let i=0;i<64;i++){
   const y=130-rand()*133
   box(g,y*.58+sin((148-y)/30)*12+rand()*25-12,y*squish-8,3,1,i%2?'#e7b160':cream)
  }
 }
 function shape(g,delta,dy,col){
  g.beginPath()
  for(let i=0;i<84;i++){
   const a=tau*i/84,d=rim(a)+delta
   g.lineTo(round(cos(a)*d),round(sin(a)*d*squish+dy))
  }
  g.closePath()
  if(col){g.fillStyle=col;g.fill()}
  else g.stroke()
 }
 function allowed(x,y){
  const {u,v}=pier(x,y)
  if(hypot(x,y)>rim(atan2(y,x))-6&&!(u>151&&u<276&&Math.abs(v)<17))return false
  if(type===2&&x>-77&&x<70&&y<0&&y>-113)return false
  return !items.some(o=>o.r&&hypot(x-o.x,y-o.y)<o.r+3)
 }
 function update(u,dt,t){
  sharks.update(pilot,dt,t)
  const p=pilot,len=max(1,hypot(u.x,u.y)),s=(u.turbo?134:79)/len,k=1-Math.exp(-dt*15)
  if(ride){
   const prev=ride.age
   ride.age+=dt
   if(prev<1&&ride.age>=1)note(940,240,1.35,.055,'triangle')
   if(prev<2.5&&ride.age>=2.5){
    p.x=16;p.y=72
    note(1450,90,.52,.2,'noise');note(198,495,.26,.12,'sine')
   }
   if(ride.age>=3.2)ride=null
   const follow=1-Math.exp(-dt*5)
   cameraX+=(0-cameraX)*follow
   cameraY+=((ride&&ride.age<2?-71:30)-cameraY)*follow
   return
  }
  p.vx+=(u.x*s-p.vx)*k;p.vy+=(-u.y*s-p.vy)*k
  const ox=p.x,oy=p.y
  const {u:along,v:side}=pier(p.x,p.y)
  if(along>174&&Math.abs(side)<20){
   // La rambarde guide les déplacements près du bord, même avec une seule flèche.
   const advance=min(276,along+(p.vx*.6+p.vy*.8)*dt)
   const across=max(-16,min(16,side+(p.vx*.8-p.vy*.6)*dt))
   p.x=advance*.6+across*.8;p.y=advance*.8-across*.6
  }else{
   if(allowed(p.x+p.vx*dt,p.y))p.x+=p.vx*dt
   if(allowed(p.x,p.y+p.vy*dt))p.y+=p.vy*dt
  }
  if(type===2&&hypot(p.x+68,p.y-12)<17){
   ride={age:0,x:p.x,y:p.y*squish}
   p.vx=p.vy=p.pace=0;p.face=1
   for(let j=0;j<4;j++)note(360+j*96,450+j*96,.11,.08,'sine',j*.18)
  }
  const delta=hypot(p.x-ox,p.y-oy)
  p.pace=min(1,delta/dt/43)
  if(Math.abs(p.vx)>6)p.face=Math.sign(p.vx)
  p.walk+=delta*.23;step+=delta
  if(step>=14){
   step-=14;foot=1-foot
   const wood=pier(p.x,p.y).u>178
   if(wood)note(136+foot*20,59,.106,.08,'triangle')
   else{
    note(1200+foot*250,180,.12,.038,'noise')
    track.push({x:p.x+(foot?2:-2),y:p.y,t})
   }
  }
  while(track.length&&t-track[0].t>2.6)track.shift()
  for(const o of shells)if(!marks.has(o.i)&&hypot(o.x-p.x,o.y-p.y)<17){
   marks.add(o.i)
   const f=[523.25,659.25,784][marks.size-1]
   for(const [i,n] of (marks.size===3?[1,1.25,1.5,2]:[1,1.5]).entries())note(n*f,n*f,1,.13,'sine',i*.155)
   spark.push({x:o.x,y:o.y,t})
  }
  spark=spark.filter(a=>t-a.t<1.6)
  const follow=1-Math.exp(-dt*4.5)
  cameraX+=(p.x*.69+p.vx*.12-cameraX)*follow
  cameraY+=(p.y*.58+p.vy*.14-cameraY)*follow
 }
 function jetty(t){
  // Marches en diagonale, pieux, cordages et reflets du flotteur.
  for(let i=0;i<16;i++){
   const x=99+i*4.8,y=(132+i*6.4)*squish-7
   path(c,'#723d39',x-17,y+7,x+17,y-8,x+22,y-1,x-12,y+16)
   path(c,i%2?'#d87e44':'#e39150',x-17,y+7,x+17,y-8,x+21,y-5,x-13,y+10)
   line(c,x-17,y+7,x+17,y-8,'#ffbf6b')
   if(i%4===3)for(const d of [-1,1]){
    const a=x+d*17,b=y-d*7
    box(c,a-3,b-9,6,18,ink);box(c,a-2,b-9,3,16,'#a85e3b');oval(c,a,b-9,3,2,sand)
    box(c,a-3,b-6,6,2,cream)
   }
  }
  if(craft===Aircraft.GLIDER){
   // Resting on the sand beside the jetty, the wing stirring in the breeze.
   const y=wing.y*squish
   oval(c,wing.x,y,44,8,'#a8564050')
   Aircraft.draw(c,craft,wing.x,y-12,104,2.62,.18,.04*sin(t*1.1))
   return
  }
  oval(c,100,159,68,18,'#1139666e')
  for(let i=0;i<15;i++)box(c,64+i*5,170+sin(i*13+t*3)*6,11,1,surf)
  const y=146+sin(t*2)*2
  Aircraft.draw(c,3,102,y,118,2.28,.01,.03*sin(t*1.6))
 }
 function drawPilot(t){
  const p=pilot,leg=round(sin(p.walk)*p.pace*2),wind=round(2*sin(t*5))
  oval(c,1,0,10,3,'#48233e60')
  c.scale(-p.face,1)
  for(const d of [-1,1]){
   const y=-6+d*leg
   box(c,d*3-2,y,5,6,ink);box(c,d*3-2,y,3,3,'#266597');box(c,d*3-3,y+4,5,2,ink)
  }
  c.translate(0,-Math.abs(leg)-round(sin(t*3)*.65))
  path(c,'#a22141',1,-14,11,-14,22,-17+wind,18,-11+wind,9,-9,2,-10)
  line(c,7,-13,20,-16+wind,red,3)
  box(c,-7,-14,14,10,ink);box(c,-5,-14,10,8,'#9b5134')
  box(c,-5,-13,4,6,'#ed9246');box(c,-6,-7,11,2,ink);box(c,-2,-7,3,2,'#ffda48')
  for(const d of [-1,1]){
   box(c,d*7-2,-13+d*leg,5,7,ink);box(c,d*7-1,-12+d*leg,3,4,'#f7914b')
  }
  box(c,-7,-16,15,4,ink);box(c,-6,-15,14,3,red)
  // Casque de cuir, grosses lunettes turquoise et cache-oreilles.
  box(c,-9,-28,18,13,ink);box(c,-7,-30,14,3,ink)
  box(c,-8,-27,16,11,'#aa4930');box(c,-6,-29,12,4,'#e07e35')
  box(c,-3,-29,4,5,'#ffbd50');box(c,-8,-25,16,4,ink)
  if(p.vy>-12||Math.abs(p.vx)>Math.abs(p.vy)*.8){
   box(c,-9,-22,13,6,'#ffbb6e');box(c,-8,-20,2,2,ink);box(c,-2,-20,2,2,ink)
   for(const x of [-10,-3]){
    box(c,x,-27,7,6,ink);box(c,x+1,-26,5,4,'#2cbcf2');box(c,x+1,-26,3,2,surf)
   }
   box(c,-10,-18,3,2,'#ff8560');box(c,0,-18,3,2,'#ff8560')
  }else box(c,-4,-23,8,6,'#c86437')
  box(c,5,-23,6,8,ink);box(c,6,-22,4,5,'#ffd44a')
 }
 // The rider, water streaks and rails share this path in projected pixels.
 function chute(f){
  return [-68*(1-f)+12*f+76*sin(2*PI*f)*sin(PI*f)**.57+34*sin(PI*f),-95+111*f]
 }
 function slide(t){
  if(!tube){
   tube=document.createElement('canvas');tube.width=216;tube.height=148
   const g=tube.getContext('2d')
   g.translate(108,118);g.lineJoin=g.lineCap='round'
   for(const [dy,width,color] of [[6,30,ink],[5,28,'#b52e58'],[0,28,'#ff4561'],[-1,23,'#ffcf39'],[-2,18,cream],[-2,15,'#139ae6'],[-3,11,'#21d8f8']]){
    g.beginPath()
    for(let i=0;i<=100;i++){
     const [x,y]=chute(i/100)
     g.lineTo(round(x),round(y)+dy)
    }
    g.strokeStyle=color;g.lineWidth=width;g.stroke()
   }
  }
  oval(c,0,-13,85,29,'#25374b55')
  for(const [x,y] of [[-69,-94],[9,-81],[58,-64],[-29,-15]]){
   box(c,x-4,y,9,5-y,ink);box(c,x-3,y,6,3-y,'#cf6443');box(c,x-3,y,2,3-y,sand)
  }
  for(const d of [-1,1])line(c,-68+10*d,7,-68+10*d,-96,ink,4)
  for(let i=0;i<14;i++)line(c,-78,5-i*7,-58,5-i*7,sand,3)
  box(c,-80,-117,3,24,ink);path(c,red,-77,-117,-52,-112+sin(t*5)*2,-77,-106)
  oval(c,16,34,41,20,'#a46744');oval(c,16,31,42,19,cream)
  oval(c,16,31,38,16,'#097cbe');oval(c,16,33,36,13,'#27dfed')
  for(let j=0;j<9;j++)box(c,-10+j*6,33+sin(j*3+t*4)*6,6,2,surf)
  c.drawImage(tube,-108,-118)
  for(let j=0;j<13;j++){
   const f=(t*.68+j/13)%1,[x,y]=chute(f),[a,b]=chute(min(1,f+.023))
   line(c,x,y-3,a,b-3,surf,2)
  }
  for(let j=0;j<7;j++)oval(c,11+j*2,22+sin(j+t*8)*3,5,3,surf)
  if(!ride){
   const y=1+3*sin(t*4)
   oval(c,-68,9,17,7,'#fff4799c')
   for(const dy of [0,-7]){
    line(c,-75,y+dy,-68,y+dy-5,cream,3);line(c,-68,y+dy-5,-61,y+dy,cream,3)
   }
  }
 }
 function ridePilot(t){
  const age=ride.age
  let x,y
  if(age<1){
   x=ride.x+(-68-ride.x)*min(1,age*4)
   y=ride.y-(ride.y+95)*age
  }else if(age<2.25){
   const f=((age-1)/1.25)**1.35,point=chute(f)
   x=point[0];y=point[1]-3
   pilot.face=chute(min(1,f+.01))[0]>x?1:-1
  }else{
   const f=min(1,(age-2.25)*4)
   x=12+4*f;y=13+28*f-17*sin(f*PI)
  }
  c.save();c.translate(round(x),round(y))
  if(age>=1&&age<2.5){
   oval(c,0,0,16,6,'#ff6c30');oval(c,0,-2,16,5,'#ffcf39')
  }
  drawPilot(t);c.restore()
  if(age>=2.5){
   const f=(age-2.5)/.7
   c.globalAlpha=1-f
   for(let j=0;j<24;j++){
    const a=j*2.4
    oval(c,x+cos(a)*42*f,y+sin(a)*17*f-(28+j%5*7)*4*f*(1-f),3,4,j%2?surf:cream)
   }
   c.globalAlpha=1
  }
 }
 function prop(o,t){
  const k=o.k
  if(o.kind==='pilot'){drawPilot(t);return}
  if(o.kind==='crab'){
   oval(c,0,1,7,2,'#73354b48')
   for(const d of [-1,1]){
    box(c,d*4,-1,2,3,ink);box(c,d*6,-6+sin(t*5+k),3,3,red);box(c,d*2,-6,2,2,ink)
   }
   box(c,-4,-4,9,5,'#dc3443');box(c,-3,-4,7,2,'#ff9348')
   return
  }
  if(o.kind==='shell'){
   oval(c,0,0,7,2,'#b07540')
   c.translate(0,-8+sin(t*3+o.i)*1.5)
   for(let j=-2;j<=2;j++){
    line(c,0,3,j*3,Math.abs(j)*2-6,ink,5)
    line(c,0,2,j*3,Math.abs(j)*2-6,j%2?'#ff785f':cream,3)
   }
   box(c,-4,3,9,2,red);star(c,7,-6,round(3+sin(t*4)*2))
   return
  }
  c.scale(k,k)
  switch(o.kind){
   case 'palm':palm(c,sin(t*1.7+o.x)*.5,0,1);break
   case 'cabin':
    oval(c,2,2,17,6,'#273b5459');house(c,0,0,'#ff403b')
    box(c,-8,-1,5,1,cream);box(c,3,0,3,2,'#52d0f0')
    for(let i=0;i<3;i++)line(c,-10+i*2,-9,-6+i*2,-15,'#ed6332')
    break
   case 'beacon':
    beacon(c,0,0)
    star(c,-6,-76,4+sin(t*3)*3,cream)
    break
   case 'slide':slide(t);break
   case 'sign':
    box(c,-2,-18,4,19,ink);box(c,-1,-17,2,17,'#975639')
    path(c,ink,-11,-20,7,-20,15,-14,7,-8,-11,-8)
    path(c,cream,-10,-19,7,-19,13,-14,7,-9,-10,-9)
    line(c,-6,-14,6,-14,red,2);line(c,-2,-17,2,-12,red,2)
    break
   case 'rock':
    oval(c,1,0,12,4,'#53203550')
    path(c,'#61507a',-10,0,-6,-10,5,-12,11,-2,6,2,-4,3)
    path(c,'#b99994',-10,0,-6,-10,4,-12,6,-7,-5,-3)
    break
   case 'bush':
    for(let i=-1;i<2;i++){
     oval(c,i*6,-3,8,5,'#247849');oval(c,i*6,-6,7,4,'#52bd47')
     box(c,i*6,-8,4,2,'#c9ef5e');box(c,i*6+3,-5,2,2,'#fff291')
    }
    break
  }
 }
 function draw(w,h,t,cola){
  const scale=min(w/310,h/302,1.6),x=round(w*.5-cameraX*scale),y=round(h*.51-cameraY*squish*scale)
  sea(c,w,h,x,y,t)
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.drawImage(land,-330,-200)
  for(let i=0;i<3;i++){
   const f=(t*.21+i/3)%1
   c.strokeStyle=surf;c.globalAlpha=(1-f)*.94;c.lineWidth=2-f;shape(c,2+f*43,0)
  }
  c.globalAlpha=1
  for(const a of track){
   c.globalAlpha=.42*(1-(t-a.t)/2.6)
   oval(c,a.x,a.y*squish-6,2,1.3,'#a85640')
  }
  c.globalAlpha=1
  sharks.draw(t)
  jetty(t)
  for(const o of items)if(o.kind==='crab'){
   const a=o.k*1.58+.24*sin(t*.4+o.k)
   o.x=cos(a)*(rim(a)-15);o.y=sin(a)*(rim(a)-15)
  }
  const visible=[...items,...shells.filter(o=>!marks.has(o.i))]
  if(!ride)visible.push({kind:'pilot',x:pilot.x,y:pilot.y})
  visible.sort((a,b)=>a.y-b.y)
  for(const o of visible){
   c.save();c.translate(round(o.x),round(o.y*squish)-7)
   const d=o.y-pilot.y
   const radius=o.kind==='palm'?33:o.kind==='bush'?14:o.r
   if(o.kind==='slide'&&!ride&&d>0&&Math.abs(pilot.x)<93)c.globalAlpha=.35
   if(radius&&d>0&&d<262&&Math.abs(o.x-pilot.x)<radius+15){
    c.globalAlpha=min(1,.2+.8*(Math.abs(o.x-pilot.x)/(radius+15))**2)
   }
   prop(o,t)
   c.restore()
  }
  if(!ride){
   sharks.overlay(pilot,t)
   cola?.draw(c,(x,y,z)=>[x,z*squish-y],1)
  }
  if(ride){c.save();c.translate(0,-7);ridePilot(t);c.restore()}
  for(const a of spark){
   const f=(t-a.t)/1.6
   c.globalAlpha=1-f
   for(let j=0;j<14;j++)star(c,a.x+cos(7*j)*f*41,a.y*squish-20+sin(7*j)*f*27-f*41,2,cream)
  }
  c.globalAlpha=1
  // Petits papillons au-dessus des fleurs, pétales en suspension.
  for(let i=0;i<35;i++){
   const a=i*4.77+t*.08,d=91+81*sin(i*123+t*.21)
   const x=d*cos(a),y=d*sin(a)*squish-28
   if(i%5===0){
    const w=2+sin(t*13+i)
    for(const dir of [-1,1])box(c,x+dir*w-1,y,w,3,i%2?'#ff6b54':cream)
   }else if(cos(i+t)>.1)box(c,x,y,2,2,cream)
  }
  c.restore()
  // Point back to the parked aircraft when it leaves the view.
  const dockX=x+boarding.x*scale,dockY=y+boarding.y*squish*scale
  if(dockX<18||dockY<21||dockX>w-18||dockY>h-21){
   const dx=dockX-w*.5,dy=dockY-h*.5
   const f=min(w*.41/max(1,Math.abs(dx)),h*.37/max(1,Math.abs(dy)))
   c.save();c.translate(round(w*.5+dx*f),round(h*.5+dy*f))
   oval(c,0,0,14,14,'#142444bf')
   c.save();c.rotate(atan2(dy,dx));path(c,cream,12,-4,19,0,12,4);c.restore()
   Aircraft.draw(c,craft,0,0,23,.64,.04,-.17)
   c.restore()
  }
 }
 function leaveSlide(){
  ride=null
  Object.assign(pilot,{x:16,y:72,vx:0,vy:0,walk:0,pace:0})
  cameraX=pilot.x*.69;cameraY=pilot.y*.58
 }
 return {enter,update,draw,leaveSlide,toss:cola=>cola.fromBeach(pilot,rim),descend(){ride={age:1,x:-68,y:-95}},get summit(){return ride&&ride.age>=1},strike:()=>!ride&&sharks.strike(pilot),get armed(){return sharks.armed},get sliding(){return !!ride},get near(){return near()},get name(){return name},
  get hint(){
   if(ride)return ride.age<1?'En haut !':ride.age<2.5?'Youhou !':'Splash !'
   if(type===2&&hypot(pilot.x+68,pilot.y-12)<115)return 'Toboggan · rejoins les flèches'
   if(sharks.armed||hypot(pilot.x-85,pilot.y-156)<90)return sharks.hint+' · '+marks.size+'/3'
   return marks.size===3?'Mélodie des coquillages  ♪':('Coquillages  '+marks.size+' / 3')}}
}
