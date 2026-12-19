(()=>{
const {sin,cos,abs,min,max,hypot,PI,round,floor}=Math
const TAU=PI*2, clamp=(x,a,b)=>max(a,min(b,x))
const X=(x,y)=>.866*(x-y),Y=(x,y,z=0)=>.5*(x+y)-z
const ease=t=>t*t*(3-2*t)
const halfX=390,halfY=302
const jumps=[
  {x:0,y:0,r:66,h:28},{x:-211,y:-144,r:52,h:23},{x:207,y:151,r:55,h:27},
  {x:-191,y:157,r:50,h:20},{x:196,y:-136,r:50,h:22}
]
const motor={accel:192,drag:.29,maxSpeed:282,nitroMax:376,latFactor:.32,latSlide:.09,driftThresh:.56,steerRate:6.5,steerBack:9,headingBase:.38,headingSlide:.4}
// Along each axis the tyres travel freely until they reach the curved lip.
// Match the incoming velocity at the join and the outgoing one at landing.
// Solving both axes also keeps a diagonal jump inside the bowl at a corner.
function bankAxis(start,travel,limit,t){
 const end=start+t*travel
 if(abs(end)<=limit)return end
 const edge=Math.sign(travel)*limit,over=abs(start+travel-edge)
 const f=abs(end-edge)/over,arc=4*f*(1-f)
 const reach=min(56,over/4)
 return edge+Math.sign(travel)*arc*(reach+(over/4-reach)*(1-arc))
}
function wallPose(q,t){
 const arc=sin(PI*t)
 return {
   x:bankAxis(q.x,q.vx*q.duration,halfX,t),
   y:bankAxis(q.y,q.vy*q.duration,halfY,t),
   z:q.z*(1-ease(t))+q.height*arc**2
 }
}
class Arena{
 constructor(){
  this.car={type:'monster',color:'#b8ee22',x:-255,y:0,z:0,a:0,pitch:0,roll:0}
  this.events=[];this.trails=[]
  this.turn=this.slide=this.lateral=this.speed=this.boost=this.cool=this.time=0
  this.score=this.chain=this.window=this.roar=this.shake=this.suspension=0
  this.air=this.loop=this.message=null
  this.reverse=false
 }
 award(name,points){
  this.chain=this.window>0?min(8,this.chain+1):1
  this.window=4.4
  const value=points*this.chain
  this.score+=value
  this.message={name,value,age:0}
  this.shake=.2;this.roar=points>=1000?1:.52
  this.events.push({kind:'land',big:points>=1000,chain:this.chain})
 }
 rideWall(vx,vy,steer,keys){
  const c=this.car,previous=this.air
  const xWall=abs(c.x)-halfX>abs(c.y)-halfY
  const nx=xWall?Math.sign(c.x):0,ny=xWall?0:Math.sign(c.y)
  const normal=vx*nx+vy*ny,along=vy*nx-vx*ny
  c.x=clamp(c.x,-halfX,halfX);c.y=clamp(c.y,-halfY,halfY)
  if(normal<=0)return
  const loop=!previous&&!this.reverse&&normal>136&&abs(along)<normal*.45
  const jump=!!previous||(!this.reverse&&this.speed>105&&normal>32)
  const duration=loop?1.55-normal*.0012:jump?clamp(.4+normal*.0026,.56,1.08):.28
  const side=xWall?c.y:c.x,sideTravel=(xWall?vy:vx)*duration
  const limit=xWall?halfY:halfX
  // Start turning early enough that a second lip just before touchdown
  // cannot rotate the body through a large angle in a single frame.
  const corner=abs(side+sideTravel)>limit?min(.55,(Math.sign(sideTravel)*limit-side)/sideTravel):1
  const spin=Math.sign(along)||steer||1
  const lift=loop?126:jump?min(104,normal*.4):normal*.025
  const q={x:c.x,y:c.y,z:c.z,a:c.a,pitch:c.pitch,roll:c.roll,vx,vy,age:0,duration,
    wall:true,spin,corner,turn:spin*2*Math.atan2(normal,abs(along)),
    height:lift,tilt:min(1,lift/45),
    bank:(ny*cos(c.a)-nx*sin(c.a))*.78,held:new Set(keys),bump:!jump,
    retain:loop?.84:jump?.94:1-.48*normal/hypot(vx,vy)}
  if(loop)this.loop=q
  else{
    // An airborne truck can reach the lip during a trick. Keep its pose
    // and finish the remaining rotation instead of resetting it to ground.
    if(previous?.trick){
      q.trick=previous.trick;q.sign=previous.sign
      const progress=(previous.age/previous.duration-previous.start)/(1-previous.start)
      q.completed=ease(progress)
      const axis=q.trick==='TONNEAU'?'roll':'pitch'
      q[axis]-=q.sign*TAU*q.completed
    }
    this.air=q
  }
  this.events.push({kind:jump?'jump':'bump'})
  if(!jump)this.shake=.11
 }
 step(dt,keys){
  for(let t=min(.15,dt);t>0;t-=1/120)this.tick(min(t,1/120),keys)
 }
 tick(h,keys){
  const c=this.car
  this.time+=h
  this.cool=max(0,this.cool-h);this.boost=max(0,this.boost-h)
  this.shake=max(0,this.shake-h);this.roar=max(0,this.roar-h*.62)
  this.window=max(0,this.window-h);this.suspension=max(0,this.suspension-h)
  if(this.message&&(this.message.age+=h)>1.24)this.message=null
  const gas=keys.has('ArrowUp'),brake=keys.has('ArrowDown'),turbo=keys.has('Space')
  const steer=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
  if(this.loop||this.air){
    const q=this.loop||this.air,t=min(1,(q.age+=h)/q.duration)
    if(q.wall){
      Object.assign(c,wallPose(q,t))
      const yaw=ease(clamp((t-.12)/.76,0,1))
      const corner=q.corner<1?ease(clamp((t-q.corner)/(1-q.corner),0,1)):0
      c.a=q.a+q.turn*yaw+(q.spin*PI-q.turn)*corner
      c.roll=q.roll*(1-t)+(this.loop?q.spin*.46:q.bank*q.tilt)*sin(PI*t)
      c.pitch=q.pitch*(1-t)+(this.loop?TAU*t:.38*q.tilt*sin(TAU*t))
    }else{
      c.x+=q.vx*h;c.y+=q.vy*h
      c.z=(1-t)*q.z+4*q.height*t*(1-t)
      c.roll=q.roll*(1-t)
      c.pitch=q.pitch*(1-t)*cos(PI*t)
    }
    if(!this.loop&&!q.bump){
      // Steering into a bank is not a request for a barrel roll.
      for(const key of q.held)if(!keys.has(key))q.held.delete(key)
      const roll=steer&&!q.held.has(steer>0?'ArrowRight':'ArrowLeft')
      const back=brake&&!q.held.has('ArrowDown')
      const flip=(turbo&&!q.held.has('Space'))||(gas&&t>.19&&!q.held.has('ArrowUp'))
      if(!q.trick&&t<.6&&(roll||back||flip)){
        q.trick=roll?'TONNEAU':back?'BACKFLIP':'FRONTFLIP'
        q.sign=roll?steer:back?1:-1;q.start=t
      }
      if(q.trick){
        const rotation=q.completed!=null?q.completed+(1-q.completed)*ease(t):ease((t-q.start)/(1-q.start))
        const axis=q.trick==='TONNEAU'?'roll':'pitch'
        c[axis]+=q.sign*TAU*rotation
      }
    }
    if(t===1){
      c.z=c.roll=c.pitch=0
      if(q.wall){
        this.speed*=q.retain;this.lateral*=q.retain
        this.turn=0
      }
      if(this.loop)this.award('LOOPING !',2000)
      else if(!q.bump)this.award(q.trick||(q.wall?'SAUT LATÉRAL':'GRAND SAUT'),q.trick?1200:450)
      this.air=this.loop=null
      this.suspension=.34
    }
    if(!q.wall&&(abs(c.x)>halfX||abs(c.y)>halfY))this.rideWall(q.vx,q.vy,steer,keys)
  }else{
    if(turbo&&!this.cool){
      this.cool=2.7;this.boost=.72;this.reverse=false;this.speed=max(230,this.speed)
      this.events.push({kind:'boost'})
    }
    if(this.speed<4)this.reverse=brake&&!gas
    const pedal=this.boost?2.2:this.reverse?(gas?-2.8:brake?.72:-1.1):brake?-2.8:gas?1:-1.05
    ClubPhysics.drive(this,motor,h,steer,1,pedal,false,0)
    if(this.reverse)this.speed=min(115,this.speed)
    const dir=this.reverse?-1:1
    c.a+=this.turn*dir*min(1,this.speed/80)*(2.95-this.speed*.0023)*h
    c.roll=this.turn*this.speed*.00058
    c.pitch=this.boost?.13:this.suspension?-.14*sin(this.suspension*28)*this.suspension/.34:0
    const vx=this.speed*dir*cos(c.a)-this.lateral*.55*sin(c.a)
    const vy=this.speed*dir*sin(c.a)+this.lateral*.55*cos(c.a)
    c.x+=vx*h;c.y+=vy*h
    c.z=0
    for(const j of jumps){
      const dx=c.x-j.x,dy=c.y-j.y,d=hypot(dx,dy)
      if(d>j.r)continue
      c.z=j.h*(1-d/j.r)
      // Resolve the mound slope along both truck axles. Clipping a flank
      // lifts the uphill wheels and produces a lower, banked takeoff.
      const slope=j.h/j.r*min(1,(j.r-d)/14)/max(16,d)
      c.pitch-=slope*(dx*cos(c.a)+dy*sin(c.a))
      c.roll+=slope*(dx*sin(c.a)-dy*cos(c.a))
      const climb=-(dx*vx+dy*vy)/max(1,d)
      if(d<j.r*.68&&climb>42&&this.speed>105&&!this.reverse){
        const strength=.48+.52*min(1,climb/this.speed)
        const duration=min(1.13,.66+this.speed*.0014)*Math.sqrt(strength)
        const held=new Set(keys)
        if(!steer&&climb>this.speed*.85)held.delete('ArrowUp')
        this.air={age:0,duration,z:c.z,vx,vy,pitch:c.pitch,roll:c.roll,held,
          height:(j.h*1.65+this.speed*.12)*strength}
        this.events.push({kind:'jump'})
      }
      break
    }
    if(this.speed>40&&(!this.trails.length||this.time-this.trails.at(-1).time>.033)){
      this.trails.push({x:c.x,y:c.y,a:c.a,time:this.time})
      if(this.trails.length>105)this.trails.shift()
    }
    if(abs(c.x)>halfX||abs(c.y)>halfY)this.rideWall(vx,vy,steer,keys)
  }
 }
}
window.MonsterArena=Arena
if(typeof screenId==='undefined'||screenId!=='monster')return
const $=s=>document.querySelector(s),view=$('#arena'),ctx=view.getContext('2d')
const game=new Arena(),keys=new Set(),touch=matchMedia('(pointer:coarse)').matches
let active=false,muted=false,best=0,started=false
try{best=Number(localStorage.getItem('monsterRecord'))||0}catch{}
const ink='#191635',gold='#ffd94a',pink='#ff443b',mint='#ceff34',white='#fff7d1'
let seed=3049
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function poly(g,col,...points){
 g.fillStyle=col;g.beginPath()
 for(const [x,y,z] of points)g.lineTo(round(X(x,y)),round(Y(x,y,z)))
 g.closePath();g.fill()
}
function flat(g,x,y,w,h,col,z=0){poly(g,col,[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z])}
function rect(g,x,y,w,h,col){g.fillStyle=col;g.fillRect(round(x),round(y),w,h)}
function oval(g,x,y,w,h,col){
 g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);g.fillStyle=col;g.fill()
}
function along(side,u,v,z=0){
 const d=side%2?-1:1
 return side<2?[(halfX+v)*d,u,z]:[u,(halfY+v)*d,z]
}
const bank=document.createElement('canvas'),bg=bank.getContext('2d')
bank.width=2400;bank.height=1670;bg.translate(1200,880)
const fans=[],crowd=[]
function stands(){
 rect(bg,-1200,-880,2400,1670,'#1c1941')
 for(let side=0;side<4;side++){
   const edge=side<2?halfY:halfX
   for(let j=12;j>=0;j--){
     const v=65+j*20,z=side%2?24+j*10:0
     const f=(u,d,h)=>along(side,u,v+d,z+h)
     const w=edge+v
     poly(bg,j%3?'#3b3561':'#675289',f(-w,0,0),f(w,0,0),f(w+20,20,0),f(-w-20,20,0))
     poly(bg,'#211d42',f(-w,0,0),f(w,0,0),f(w,0,-12),f(-w,0,-12))
     for(let i=-w+12;i<w-9;i+=12){
       if(abs(i%218)<20)continue
       const [x,y]=f(i,6,0)
       const u=X(x,y),b=Y(x,y,z)-rand()*3
       const color=[gold,'#14d9c9','#f4505b','#98a5ff',white,'#8b54c8','#f5852e','#394573'][floor(rand()*8)]
       const face=['#ffcc90','#aa6e4f','#e89160','#ffd7b1'][floor(rand()*4)]
       crowd.push({x:u,y:b,color,face,phase:rand()*TAU})
     }
   }
 }
 for(const f of crowd.sort((a,b)=>a.y-b.y)){
   const u=f.x,b=f.y
   rect(bg,u-4,b-9,9,10,ink);rect(bg,u-3,b-8,7,8,f.color)
   rect(bg,u-3,b-14,6,6,f.face);rect(bg,u-3,b-15,6,2,ink)
   rect(bg,u-2,b-11,1,1,ink);rect(bg,u+1,b-11,1,1,ink)
   if(rand()>.77){rect(bg,u-4,b-16,8,3,f.color);rect(bg,u-5,b-14,5,1,f.color)}
   if(rand()>.66)fans.push(f)
 }
 for(let side=0;side<4;side++){
   for(let j=-2;j<=2;j++){
     const [a,b]=along(side,j*154,side%2?150:230)
     const x=X(a,b),y=Y(a,b,side%2?63:0)
     rect(bg,x-3,y-65,6,68,ink)
     rect(bg,x-27,y-80,54,23,ink)
     for(let i=0;i<6;i++)for(let row=0;row<2;row++){
       rect(bg,x-24+i*8,y-78+row*10,7,8,row?'#ffd56d':white)
       rect(bg,x-22+i*8,y-77+row*10,3,6,'#fff')
     }
     oval(bg,x,y-70,35,18,'#fff9ac33')
   }
 }
 // The dirt bed is cached. Tyre tracks and cheering arms are drawn live.
 flat(bg,-halfX-58,-halfY-58,2*halfX+116,2*halfY+116,'#78363b')
 flat(bg,-halfX,-halfY,2*halfX,2*halfY,'#cc7241')
 for(let i=0;i<5800;i++){
   const x=(rand()-.5)*760,y=(rand()-.5)*590
   flat(bg,x,y,2+rand()*11,2+rand()*3,['#e58d4c','#a85138','#d78046','#b7613a'][i%4])
 }
 for(let r=0;r<3;r++)for(let d=-1;d<=1;d+=2){
   bg.beginPath();bg.ellipse(0,0,327+8*d+r*16,177+4*d+r*8,0,0,TAU)
   bg.strokeStyle='#73333a42';bg.lineWidth=4;bg.stroke()
 }
 for(let i=-12;i<=12;i++)for(let j=0;j<3;j++)flat(bg,-295+j*11,i*11,11,11,(i+j)%2?white:ink)
 for(let side=0;side<4;side++){
   const edge=side<2?halfY:halfX
   for(let u=-edge;u<edge;u+=48){
     const end=min(u+48,edge)
     const f=(s,t)=>along(side,s,sin(t*PI/2)*58,52*(1-cos(t*PI/2)))
     for(let j=0;j<8;j++){
       poly(bg,j<3?'#554566':j<5?'#413860':'#2b2a52',f(u,j/8),f(end,j/8),f(end,(j+1)/8),f(u,(j+1)/8))
     }
     if(end-u>35)for(const t of [.09,.39,.69]){
       poly(bg,t<.5?gold:mint,f(u+3,t),f(u+23,t+.1),f(u+43,t),f(u+43,t+.13),f(u+23,t+.23),f(u+3,t+.13))
     }
     poly(bg,u%96>0?pink:white,f(u,.95),f(end,.95),f(end,1),f(u,1))
   }
 }
 for(const j of jumps){
   for(let i=0;i<12;i++){
     const r=j.r*(1-i/12),z=j.h*i/12
     oval(bg,X(j.x,j.y),Y(j.x,j.y,z),r*1.224,r*.707,i===1||i===2?gold:i===6?white:i%2?'#9e4034':'#b95130')
   }
   for(let k=0;k<8;k++){
     const a=k*PI/4
     const p=(u,v)=>[j.x+u*cos(a)-v*sin(a),j.y+u*sin(a)+v*cos(a),j.h*(1-u/j.r)+1]
     poly(bg,gold,p(j.r*.71,-7),p(j.r*.49,0),p(j.r*.71,7),p(j.r*.65,0))
   }
 }
}
stands()
// Motor, tyres, impacts and the crowd share the user's audio gesture.
let sound=null
function makeSound(){
 const ac=new AudioContext(),master=ac.createGain()
 master.connect(ac.destination)
 const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const engine=ac.createOscillator(),rumble=ac.createGain(),low=ac.createBiquadFilter()
 engine.type='sawtooth';low.frequency.value=310;rumble.gain.value=0
 engine.connect(low).connect(rumble).connect(master);engine.start()
 function play(t,len,volume,hz,to,kind='sine',filter=0){
   const src=kind==='noise'?ac.createBufferSource():ac.createOscillator(),gain=ac.createGain()
   if(kind==='noise'){src.buffer=noise;src.loop=true}
   else{src.type=kind;src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(to,t+len)}
   if(filter){
     const f=ac.createBiquadFilter()
     f.type='bandpass';f.frequency.value=filter;f.Q.value=1.5
     src.connect(f).connect(gain)
   }else src.connect(gain)
   gain.gain.setValueAtTime(.0001,t)
   gain.gain.linearRampToValueAtTime(volume,t+min(.08,len*.17))
   gain.gain.exponentialRampToValueAtTime(.0001,t+len)
   gain.connect(master);src.start(t);src.stop(t+len+.02)
 }
 return {
  unlock(){ac.resume()},
  mix(){
    const t=ac.currentTime
    master.gain.setTargetAtTime(muted||!active?0:.62,t,.02)
    engine.frequency.setTargetAtTime(36+game.speed*.21+sin(game.time*21)*2,t,.06)
    rumble.gain.setTargetAtTime(game.air?.04:.105,t,.08)
  },
  hit(event){
    const t=ac.currentTime
    if(event.kind==='jump'||event.kind==='boost'){
      play(t,.64,.31,65,338,'triangle')
      play(t,.55,.42,0,0,'noise',1120);return
    }
    play(t,.41,.69,121,29)
    play(t,.32,.6,0,0,'noise',680)
    if(event.kind!=='land')return
    // Layer a rising vowel chorus over a wash of applause and whistles.
    play(t+.06,1.9,.55,0,0,'noise',1630)
    for(let i=0;i<(event.big?17:6);i++){
      const start=t+.055+Math.random()*.23,f=205+Math.random()*182
      play(start,.47,.045,f,f*1.72,'triangle')
      play(start+.14,.77,.038,f*1.54,f*.85,'sine')
      for(let j=0;j<3;j++)play(start+.18+j*.16,.085,.19,0,0,'noise',1930)
    }
    if(event.big)play(t+.29,.66,.056,1580,2380)
    for(let i=0;i<3;i++)play(t+i*.08,.32,.095,390*1.27**i,410*1.27**i,'square')
  }
 }
}
const particles=[]
const car=game.car
let camX=X(car.x,car.y),camY=Y(car.x,car.y),scale=1
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
function celebrate(event){
 sound?.hit(event)
 if(event.kind!=='land')return
 if(game.score>best){
   best=game.score
   try{localStorage.setItem('monsterRecord',String(best))}catch{}
 }
 for(let i=0;i<(event.big?74:28);i++){
   const a=rand()*TAU,r=rand()*195
   particles.push({x:X(car.x,car.y),y:Y(car.x,car.y),dx:r*cos(a),dy:r*sin(a)*.5-125-rand()*134,
     life:.75+rand()*.65,col:[gold,white,mint,pink,'#24e6f4'][i%5]})
 }
}
function draw(dt){
 const w=view.clientWidth,h=view.clientHeight
 const target=started?.85-game.speed*.00031:1.24
 scale+=(target-scale)*(1-Math.exp(-dt*5))
 const ratio=scale*max(w/960,h/640,min(w/604,h/366))
 const W=round(w/ratio),H=round(h/ratio)
 if(view.width!==W||view.height!==H){view.width=W;view.height=H;ctx.imageSmoothingEnabled=false}
 const wall=game.loop||(game.air?.wall&&game.air)
 const look=game.speed*.14*(game.reverse?-1:1)
 let leadX=cos(car.a)*look,leadY=sin(car.a)*look
 if(wall){
   const t=min(1,wall.age/wall.duration)
   const p=wallPose(wall,min(1,t+.14/wall.duration))
   const blend=ease(clamp((1-t)*wall.duration/.14,0,1))
   leadX+=(p.x-car.x-leadX)*blend
   leadY+=(p.y-car.y-leadY)*blend
 }
 const follow=1-Math.exp(-dt*10)
 camX+=(X(car.x+leadX,car.y+leadY)-camX)*follow
 camY+=(Y(car.x+leadX,car.y+leadY,car.z*.55+24)-camY)*follow
 const shake=reduced?0:game.shake*24
 ctx.save();ctx.translate(round(W/2-camX+sin(game.time*162)*shake),round(H*(started?.52:.405)-camY+cos(game.time*105)*shake))
 ctx.drawImage(bank,-1200,-880)
 for(const f of fans){
   if(abs(f.x-camX)>W/2+15||abs(f.y-camY)>H/2+45)continue
   const bounce=game.roar*(sin(18*game.time+f.phase)*4+5)
   for(const d of [-1,1])rect(ctx,f.x+d*5,f.y-9-bounce*1.4,2,7+bounce,f.color)
   if(bounce>6)rect(ctx,f.x-4,f.y-21-bounce,9,3,white)
   if(bounce>5&&f.phase<.21){
     rect(ctx,f.x-22,f.y-38,44,16,ink);rect(ctx,f.x-21,f.y-37,42,14,white)
     ctx.fillStyle=ink;ctx.font='12px bar';ctx.textAlign='center';ctx.fillText('WOUAH !',f.x,f.y-26)
   }
 }
 for(const s of game.trails){
   const a=game.time-s.time
   if(a>3)continue
   ctx.globalAlpha=(1-a/3)*.52
   for(const d of [-1,1]){
     const x=s.x-d*16*sin(s.a),y=s.y+d*16*cos(s.a)
     oval(ctx,X(x,y),Y(x,y),6,3,'#562d3c')
     if(a<.39)oval(ctx,X(x,y)+sin(s.time*84)*a*23,Y(x,y)-a*61,4+a*15,3+a*8,game.boost?'#ffcd56':'#ffb96e')
   }
 }
 ctx.globalAlpha=1
 if(game.loop){
   const q=game.loop
   for(let j=1;j<=15;j++){
     const t=(q.age-j*.019)/q.duration
     if(t<0)break
     const p=wallPose(q,t)
     ctx.globalAlpha=1-j/16
     rect(ctx,X(p.x,p.y),Y(p.x,p.y,p.z+15),9-j*.42,9-j*.42,j<6?white:j<10?gold:pink)
   }
   ctx.globalAlpha=1
 }
 const x=X(car.x,car.y),y=Y(car.x,car.y)
 ctx.save();ctx.translate(round(x),round(y))
 if(game.boost&&!game.air&&!game.loop){
   for(const d of [-1,1]){
     const a=car.a,u=cos(a),v=sin(a)
     for(let i=0;i<9;i++){
       const t=-19-i*4
       rect(ctx,X(t*u-d*9*v,t*v+d*9*u),Y(t*u-d*9*v,t*v+d*9*u,16+rand()*5),10-i,10-i,i<4?'#faffad':'#ff6a17')
     }
   }
 }
 drawCar(ctx,car)
 ctx.restore()
 for(const b of particles){
   b.x+=b.dx*dt;b.y+=b.dy*dt;b.dy+=390*dt;b.life-=dt
   if(b.life>0)rect(ctx,b.x,b.y,3,5,b.col)
 }
 while(particles.length&&particles[0].life<=0)particles.shift()
 ctx.restore()
 const q=game.message
 $('#trick').hidden=!q||!active
 if(q){
   $('#trick b').textContent=q.name
   $('#trick span').textContent='COMBO ×'+game.chain+' · +'+q.value.toLocaleString('fr-FR')+' PTS'
   $('#trick').style.opacity=String(min(1,(1.24-q.age)*4))
 }
 $('#points').textContent=game.score.toLocaleString('fr-FR')
 $('#streak i').style.width=100*game.window/4.4+'%'
 $('#record').textContent='RECORD  '+best.toLocaleString('fr-FR')+(game.window?'   ·   ×'+game.chain:'')
 const jumping=game.air&&!game.air.bump
 $('#hint').textContent=game.loop?'LOOPING 360°':jumping?'← → Tonneau   ·   ↑ Avant   ·   ↓ Arrière':
   touch?'De face · Looping   /   En biais · Saut latéral':'↑ Gaz   ↓ Frein / recul   ← → Tourner   Espace Turbo   ·   De face, looping · En biais, saut latéral'
 $('#controls [data-code=Space]').textContent=jumping?'FLIP':game.cool?Math.ceil(game.cool)+' s':'TURBO'
}
function toggle(){
 active=!active
 if(started)MenuSound.pause(!active)
 if(active){
   if(!started){car.a=car.pitch=0}
   if(!muted&&window.AudioContext){sound??=makeSound();sound.unlock()}
   started=true
 }
 keys.clear()
 $('#playPanel').hidden=active
 $('#pause').hidden=$('#hint').hidden=$('#controls').hidden=!active
 $('#go').textContent='REPRENDRE'
 $('#playPanel h1').textContent='PAUSE'
 $('#playPanel p').textContent=(touch?'↑ Gaz · ↓ Frein / recul · ← → Tourner · TURBO au sol ou FLIP en vol. ':'↑ Gaz · ↓ Frein / recul · ← → Tourner · Espace Turbo. ')+rampTip
 sound?.mix()
}
const rampTip='Prends le mur de face pour un looping, en biais pour un saut latéral. En vol, appuie sur une flèche pour une figure.'
$('#playPanel p').textContent=(touch?'Touche FLIP en vol pour un salto. ':'↑ Gaz · ↓ Frein / recul · ← → Tourner · Espace Turbo. ')+rampTip
$('#go').onclick=$('#pause').onclick=toggle
$('#audio').onclick=()=>{
 muted=!muted;MenuSound.setMuted(muted)
 $('#audio').textContent=muted?'MUET':'SON'
 $('#audio').setAttribute('aria-pressed',String(!muted))
 if(active&&!muted&&window.AudioContext){sound??=makeSound();sound.unlock()}
 sound?.mix()
}
onkeydown=e=>{
 if(!['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyP','Escape','Enter'].includes(e.code))return
 if(e.code==='Enter'&&e.target.closest?.('button,a'))return
 e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyP'||e.code==='Escape'||e.code==='Enter'){toggle();return}
 if(!active)toggle()
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{if(active)toggle()}
document.querySelectorAll('[data-code]').forEach(btn=>{
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.code);btn.classList.add('active')}
 btn.onlostpointercapture=()=>{keys.delete(btn.dataset.code);btn.classList.remove('active')}
})
let last=performance.now()
function frame(now){
 const dt=clamp((now-last)/1000,0,.06);last=now
 if(active){
   game.step(dt,keys)
   for(const event of game.events.splice(0))celebrate(event)
   sound?.mix()
 }else if(!started){
   car.a=-.22+.25*sin(now*.001);car.pitch=.06*sin(now*.005)
 }
 draw(dt)
 requestAnimationFrame(frame)
}
frame(last)
})()
