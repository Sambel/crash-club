'use strict'
const Sea=(()=>{
 const {sin,cos,hypot,atan2,exp,PI,min,max,abs,floor}=Math
 const TAU=2*PI,STEP=1/120,DEPTH=.59,DURATION=90
 const clamp=(n,lo,hi)=>max(lo,min(hi,n))
 const ease=(a,b,hz,dt)=>a+(b-a)*(1-exp(-hz*dt))
 const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
 const angle=(a,b)=>atan2(b.x-a.x,a.y-b.y)
 const wrap=a=>atan2(sin(a),cos(a))
 const point=(p,a,r)=>({x:p.x+r*sin(a),y:p.y-r*cos(a)})
 const salt=(x,y,n)=>{let v=Math.imul(x^9371,138763)+Math.imul(y,257941)+n*3851|0;v=Math.imul(v^(v>>>13),0x5bd1e995);return ((v^(v>>>15))>>>0)/4294967296}
 const upgrades=[
  ['DOUBLE SALVE','Un canon de plus à chaque tir.','gun','count',3],
  ['CHAÎNE RAPIDE','Réduit de 24 % le délai entre deux salves.','bolt','rate',4],
  ['BOULETS LOURDS','Chaque boulet inflige 9 dégâts de plus.','ball','power',4],
  ['COQUE BLINDÉE','Ajoute 35 points de coque et en répare 45.','heart','plating',4],
  ['FILET AIMANTÉ','Attire les caisses 90 mètres plus loin.','magnet','pull',3],
  ['TURBO MARIN','Recharge le turbo 1 s plus vite et prolonge la poussée.','boost','turbine',3]
 ]
 const initial=[[-254,-114,1,.92],[42,-342,0,.84],[306,202,2,1.02],[-169,356,3,.75],[-452,161,5,.79],[462,-219,4,.83]]
 function hull(kind,x,y,a=1.03){
  return {x,y,a,kind,speed:0,vx:0,vy:0,r:[21,13,19,40][kind],hp:[100,24,53,1200][kind],
   max:[100,24,53,1200][kind],size:[.98,.93,1,1.43][kind],trail:[],foam:0,flash:0,turn:0,roll:0,pitch:0,dx:0,kickX:0,kickY:0}
 }
 class Voyage{
  constructor(free=false,random=Math.random){
   this.random=random;this.free=free;this.time=0;this.kills=0;this.level=1;this.xp=0;this.need=4
   this.distance=0;this.state='play';this.boss=null;this.spawnIn=1.55;this.serial=0;this.wave=0
   this.player=Object.assign(hull(0,0,0),{speed:66,boost:0,cool:0,safe:0,reload:.35,rudder:0,
    count:1,rate:0,power:0,plating:0,pull:0,turbine:0,ground:0})
   this.view={w:800,h:760};this.camera={x:22,y:-20,zoom:1}
   this.enemies=[];this.items=[];this.shots=[];this.bombs=[];this.fx=[];this.events=[];this.options=[]
   this.trauma=0;this.discovered=new Set();this.visited=new Set()
   this.region()
   if(!free){
    this.drop(126,-74,1);this.drop(-122,82,1);this.drop(241,-142,1)
    this.spawn(1,318,-38);this.spawn(1,-282,185)
   }
  }
  fxAt(type,o,life,fields={}){
   this.fx.push({x:o.x,y:o.y,type,life,t:0,seed:this.random()*9,...fields})
  }
  sound(name,at=this.player,power=1){this.events.push([name,clamp((at.x-this.player.x)/360,-1,1),power])}
  region(){
   const p=this.player,c=floor((p.x+240)/480),r=floor((p.y+240)/480)
   if(this.col===c&&this.row===r)return
   this.col=c;this.row=r;this.isles=[]
   const add=(x,y,kind,size,key)=>this.isles.push({x,y,id:kind,k:size,r:83*size,key})
   initial.forEach(([x,y,id,k],i)=>{if(hypot(p.x-x,p.y-y)<1950)add(x,y,id,k,'port'+i)})
   for(let j=r-4;j<=r+4;j++)for(let i=c-4;i<=c+4;i++){
    const x=i*480+(salt(i,j,7)-.5)*179,y=j*480+(salt(i,j,1)-.5)*186
    if(hypot(x,y)<591||initial.some(([u,v])=>hypot(u-x,v-y)<270))continue
    const key=i+','+j,k=.68+salt(i,j,3)*.51,id=floor(salt(i,j,8)*12)
    if(salt(i,j,9)<.88)add(x,y,id,k,key)
    if(!this.free&&!this.visited.has(key)){
     this.visited.add(key)
     const a=salt(i,j,11)*TAU
     this.drop(x+sin(a)*(k*90+58),y-cos(a)*(k*90+58),1)
    }
   }
   this.land=this.isles.filter(a=>dist(a,p)<2400)
   this.items=this.items.filter(a=>dist(a,p)<2950)
  }
  drop(x,y,value=1){
   // A group sunk together leaves a single, more valuable salvage chest.
   const cluster=this.items.find(a=>a.value<7&&hypot(a.x-x,a.y-y)<86)
   if(cluster){cluster.value+=value;return}
   this.items.push({x,y,value,phase:this.random()*TAU})
  }
  spawn(kind,x,y){
   const u=hull(kind,x,y,0);u.a=angle(u,this.player)
   u.id=++this.serial;u.sign=u.id%2?1:-1;u.fire=1.05+this.random()*.87;u.phase=TAU*this.random()
   if(kind===1&&this.time>46)u.hp=u.max=34
   this.enemies.push(u)
   if(kind===3){this.boss=u;this.sound('horn');this.bombs=[]}
   return u
  }
  incoming(dt){
   if(this.boss)return
   this.spawnIn-=dt
   const late=this.time>=DURATION
   if(!late&&(this.spawnIn>0||this.enemies.length>=34))return
   const p=this.player,f=this.time/DURATION
   for(let i=0;i<16;i++){
    const a=late?p.a+i*.41:(this.serial%3===1?p.a+(this.random()-.5)*1.75:this.serial*2.39996+i*.384+this.random())
    const edge=min((this.view.w*.5+65)/max(.001,abs(sin(a))),(this.view.h*.5+86)/max(.001,abs(cos(a))))
    const dest=point(this.camera,a,late?min(474,edge):edge)
    if(this.land.some(s=>dist(dest,s)<s.r+50))continue
    if(!late)this.wave++
    const cannon=this.time>8&&this.wave%4===0
    const escort=!late&&this.time>15&&cannon
    this.spawn(late?3:cannon?2:1,dest.x,dest.y)
    if(escort){
     for(const side of this.time>52?[-1,1]:[1]){
      const wing=point(dest,a+side*PI/2,63)
      if(!this.land.some(s=>dist(wing,s)<s.r+33))this.spawn(1,wing.x,wing.y)
     }
    }
    this.spawnIn=1.65-1.12*f
    if(late)this.spawnIn=Infinity
    return
   }
  }
  boost(){
   const p=this.player
   if(this.state!=='play'||p.cool>0)return
   p.cool=5-p.turbine;p.boost=.94+p.turbine*.11;p.safe=max(p.safe,p.boost+.17)
   this.sound('boost');this.fxAt('wake',p,.5,{size:41})
  }
  steer(dt,u){
   const p=this.player
   for(const k of ['boost','cool','flash','safe','ground'])p[k]=max(0,p[k]-dt)
   const boosted=p.boost>0
   // The helm, heading and velocity respond separately. During a hard turn
   // the prop still pushes along the hull while the stern slips sideways.
   const dir=u.aim==null?u.turn||0:clamp(wrap(u.aim-p.a)*1.65,-1,1)
   p.rudder=ease(p.rudder,dir,9,dt)
   const wheel=2.33-.56*min(1,p.speed/168)
   p.turn=ease(p.turn,p.rudder*wheel,9.3,dt)
   p.a+=p.turn*dt
   const target=boosted?213:u.gas>0?136:u.gas<0?13:83
   const velocity=target*(1-abs(p.rudder)*.155)
   p.speed=ease(p.speed,velocity,boosted?5.7:u.gas<0?4.7:1.75,dt)
   const grip=boosted?3.15:u.gas<0?6.6:4.7
   p.vx=ease(p.vx,p.speed*sin(p.a),grip,dt)
   p.vy=ease(p.vy,-p.speed*cos(p.a),grip,dt)
   p.roll=ease(p.roll,.03*sin(this.time*2.32)+p.turn*min(.11,p.speed*.001),7,dt)
   p.pitch=ease(p.pitch,-.013-.032*sin(this.time*3.1)-(boosted?.11:0),6,dt)
   this.advance(p,dt)
   this.distance+=hypot(p.vx,p.vy)*dt
   this.region()
   const c=this.camera
   c.x=ease(c.x,p.x+p.vx*.48,5.9,dt);c.y=ease(c.y,p.y+p.vy*.5,5.9,dt)
   c.zoom=ease(c.zoom,1.07-.14*min(1,p.speed/186)-.16*min(1,this.enemies.length/16),2.42,dt)
  }
  advance(o,dt){
   o.x+=(o.vx+o.kickX)*dt;o.y+=(o.vy+o.kickY)*dt
   o.kickX*=exp(-dt*5.8);o.kickY*=exp(-dt*5.8)
   let contact=false
   for(const s of this.land){
    if(abs(o.x-s.x)>s.r+100||abs(o.y-s.y)>s.r+100)continue
    const d=dist(o,s)||1,nx=(o.x-s.x)/d,ny=(o.y-s.y)/d
    const tip=abs(sin(o.a)*nx-cos(o.a)*ny)
    const limit=s.r+o.r*(.64+.96*tip)
    if(!o.kind&&!this.discovered.has(s.key)&&d<limit+85){
     this.discovered.add(s.key)
     if(this.free){this.sound('collect',s);this.fxAt('label',s,1.2,{text:'Île '+this.discovered.size})}
    }
    if(d>=limit)continue
    contact=true
    const dot=o.vx*nx+o.vy*ny
    o.x+=nx*(limit-d+.2);o.y+=ny*(limit-d+.2)
    if(dot<0){
     o.vx-=nx*dot*1.12;o.vy-=ny*dot*1.12
     if(!o.kind&&dot< -42&&!o.ground){
      this.sound('thud');this.trauma=.4;o.ground=.38
      this.fxAt('splash',{x:o.x-nx*o.r,y:o.y-ny*o.r},.7,{size:23})
      o.speed*=.65
     }
     const side=cos(o.a)*nx+sin(o.a)*ny
     o.a+=Math.sign(side||1)*dt*(o.kind?3.8:2.5)
    }
   }
   o.foam-=dt
   if(o.foam<=0){
    o.foam=o.kind?.066:.032
    const tail=point(o,o.a,-[28,17,25,48][o.kind])
    o.trail.push({...tail,a:o.a,t:this.time,v:hypot(o.vx,o.vy),boost:o.boost>0})
    if(o.trail.length>(o.kind?15:58))o.trail.shift()
   }
   return contact
  }
  prepare(u){
   const p=this.player,heavy=u.kind===3,delay=heavy?1.52:1.62
   const x=p.x+p.vx*.89,y=p.y+p.vy*.89
   for(let i=heavy?-1:0;i<=(heavy?1:0);i++){
    this.bombs.push({x:x+cos(p.a)*i*96,y:y+sin(p.a)*i*96,fromX:u.x,fromY:u.y,
     r:heavy?33:28,life:delay,t:0,lead:i===0})
   }
   this.sound('alert',u,heavy?1.35:1);this.fxAt('muzzle',u,.16,{size:heavy?23:18})
  }
  damage(value,from){
   const p=this.player
   if(p.safe>0||!p.hp||this.state!=='play')return
   p.hp=max(0,p.hp-value);p.safe=1.12;p.flash=.14;this.trauma=.91
   this.sound('hurt');this.fxAt('impact',p,.46,{size:31});this.fxAt('label',p,.82,{text:'−'+value,hurt:true})
   const a=angle(from,p)
   p.kickX+=sin(a)*94;p.kickY-=cos(a)*94
   if(!p.hp){this.state='lost';this.sound('sink',p,1.6);this.fxAt('blast',p,1.35,{size:70})}
  }
  hit(u,value,a){
   if(!u.hp||this.state!=='play')return
   u.hp=max(0,u.hp-value);u.flash=.105
   const force=u.kind===3?19:u.kind===2?53:82
   u.kickX+=sin(a)*force;u.kickY-=cos(a)*force
   this.fxAt('impact',u,.27,{size:15})
   if(u.hp)this.sound('hit',u)
   if(u.hp)return
   this.kills++;this.trauma=max(this.trauma,u.kind===3?1:.28)
   this.fxAt('blast',u,.88,{size:u.kind===3?85:u.kind===2?44:31})
   this.fxAt('wreck',u,1.03,{kind:u.kind,a:u.a,k:u.size})
   this.sound('sink',u,u.kind===3?1.7:u.kind===2?1.16:.86)
   if(u.kind===3){
    this.state='won';this.bombs=[];this.sound('win');return
   }
   this.drop(u.x,u.y,u.kind===2?2:1)
  }
  pirates(dt){
   const p=this.player
   for(const u of this.enemies){
    if(!u.hp)continue
    const d=dist(p,u),heavy=u.kind===3,gun=u.kind!==1
    if(d>max(930,hypot(this.view.w,this.view.h)*.92)&&!heavy){u.hp=0;continue}
    const near=gun&&d<(heavy?250:222)
    const aim=angle(u,{x:p.x+p.vx*(gun?.4:.67),y:p.y+p.vy*(gun?.4:.67)})
    const desired=aim+(near?u.sign*(1.51+(201-d)*.005):.09*sin(u.phase+this.time*2))
    const turn=heavy?1.3:gun?2:3.1
    u.a+=clamp(wrap(desired-u.a),-turn*dt,turn*dt)
    const pace=heavy?112:gun?82:83+min(34,this.time*.43)+sin(u.phase)*7
    const closeGap=heavy?clamp((d-238)*.5,0,69):clamp((d-320)*.31,0,75)
    u.speed=ease(u.speed,near?pace*.58:pace+closeGap,3,dt)
    u.vx=sin(u.a)*u.speed;u.vy=-cos(u.a)*u.speed;u.flash=max(0,u.flash-dt)
    this.advance(u,dt)
    if(gun&&(u.fire-=dt)<=0&&d<386){
     this.prepare(u);u.fire=heavy?2.45:4.48
    }
    if(d<p.r+u.r+4){
     const a=angle(p,u)
     if(p.boost>0){
      if(!u.rammed||this.time-u.rammed>1.3){u.rammed=this.time;this.hit(u,heavy?124:100,a);this.trauma=.46}
     }else this.damage(heavy?32:gun?20:14,u)
     const push=heavy?92:214
     u.kickX=sin(a)*push;u.kickY=-cos(a)*push
     u.x=p.x+sin(a)*(p.r+u.r+5);u.y=p.y-cos(a)*(p.r+u.r+5)
    }
   }
   for(let i=0;i<this.enemies.length;i++){
    const u=this.enemies[i]
    for(let j=0;j<i;j++){
     const v=this.enemies[j],r=u.r+v.r+6
     if(abs(u.x-v.x)>r||abs(u.y-v.y)>r)continue
     const d=dist(u,v)||.01
     if(d>=r)continue
     const dx=(u.x-v.x)*(r-d)*.48/d,dy=(u.y-v.y)*(r-d)*.48/d
     u.x+=dx;u.y+=dy;v.x-=dx;v.y-=dy
    }
   }
  }
  fire(dt){
   const p=this.player
   p.reload-=dt
   if(p.reload>0)return
   const targets=this.enemies.filter(u=>u.hp&&dist(u,p)<336).sort((a,b)=>dist(p,a)-dist(p,b))
   if(!targets.length)return
   p.reload=.53*.76**p.rate
   const bow=point(p,p.a,21)
   this.sound('fire',bow,p.count)
   for(let i=0;i<p.count;i++){
    const u=targets[i%targets.length],side=wrap(angle(p,u)-p.a)
    // Fire from the closest gunwale for broadside shots, not across the bridge.
    const muzzle=abs(side)<.95?bow:point(point(p,p.a,cos(side)*22),p.a+PI/2,sin(side)*14)
    const a=angle(muzzle,u),t=clamp(dist(u,muzzle)/530,.09,.63)
    if(!i||u!==targets[0])this.fxAt('muzzle',muzzle,.19,{size:14+2*p.count})
    this.shots.push({x:muzzle.x,y:muzzle.y,target:u,life:t,t:0,bend:(i-(p.count-1)*.5)*22,a,power:16+p.power*9})
    p.kickX-=sin(a)*14;p.kickY+=cos(a)*14
   }
  }
  weapons(dt){
   for(const s of this.shots){
    s.t+=dt
    if(s.t>=s.life)this.hit(s.target,s.power,s.a)
   }
   this.shots=this.shots.filter(s=>s.t<s.life&&s.target.hp)
   for(const s of this.bombs){
    if(s.lead&&s.t<s.life-.5&&s.t+dt>=s.life-.5)this.sound('whistle',s)
    s.t+=dt
    if(s.t<s.life)continue
    // The reticle is the full damage radius. A stern grazing the edge is safe.
    const hit=dist(s,this.player)<s.r&&this.player.safe<=0
    this.fxAt('splash',s,.68,{size:s.r})
    if(hit)this.damage(22,s)
    else this.sound('splash',s)
   }
   this.bombs=this.bombs.filter(s=>s.t<s.life)
  }
  loot(dt){
   const p=this.player
   for(const a of this.items){
    const d=dist(p,a)
    if(d>=118+p.pull*90)continue
    if(d>28){
     const f=min(1,(253+max(0,118+p.pull*90-d)*2.12)*dt/d)
     a.x+=(p.x-a.x)*f;a.y+=(p.y-a.y)*f;continue
    }
    this.xp+=a.value;p.hp=min(p.max,p.hp+3*a.value);a.collected=true
    this.sound('collect');this.fxAt('pickup',a,.51,{size:22})
    if(a.value>1)this.fxAt('label',a,.74,{text:'+'+a.value})
   }
   this.items=this.items.filter(a=>!a.collected)
   if(this.xp>=this.need&&this.state==='play'){
    const pool=upgrades.filter(([, , ,stat,limit])=>p[stat]<limit)
    if(!pool.length){this.xp=0;p.hp=p.max;return}
    this.state='level';this.sound('level')
    this.options=[]
    if(this.level===1)this.options.push(pool.shift())
    while(this.options.length<3&&pool.length)this.options.push(pool.splice(floor(this.random()*pool.length),1)[0])
   }
  }
  choose(i){
   if(this.state!=='level'||!this.options[i])return
   const stat=this.options[i][3],p=this.player
   p[stat]++
   if(stat==='plating'){p.max+=35;p.hp=min(p.max,p.hp+45)}
   this.xp-=this.need;this.need+=2;this.level++;p.safe=max(p.safe,1)
   this.state='play';this.options=[]
  }
  tick(dt,u={}){
   if(this.state!=='play')return
   this.time+=dt;this.trauma=max(0,this.trauma-dt*2.74)
   this.fx=this.fx.filter(f=>(f.t+=dt)<f.life)
   this.steer(dt,u)
   if(this.free)return
   this.incoming(dt);this.pirates(dt)
   if(this.state!=='play')return
   this.enemies=this.enemies.filter(s=>s.hp>0)
   this.fire(dt);this.weapons(dt)
   if(this.state==='play')this.loot(dt)
  }
 }
 return {Voyage,STEP,DEPTH,DURATION,upgrades,angle,wrap,point,dist,salt,clamp}
})()
if(typeof module!=='undefined')module.exports=Sea
