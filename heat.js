(()=>{
MAPS.heat={id:'heat',name:'HEAT',icon:'🚨',tag:'DÉFENSE',bg:'#12162b',accent:'#ff4577'}
const {sin,cos,hypot,min,max,round,PI}=Math
const cyan='#32f6e1',gold='#ffdc47',ink='#161a35',pink='#ff4265'
const xy=(x,y)=>[.866*(x-y),.5*(x+y)]
const units=[
 {kind:'burst',name:'Rafale',body:'muscle',paint:'#ffac1e',color:gold,price:80,range:145,power:9,delay:.18,
  role:'DRIVE-BY',description:'Un tireur à la fenêtre<br>arrose une cible.'},
 {kind:'arc',name:'Arc',body:'relay',paint:'#1787cb',color:cyan,price:100,range:135,power:16,delay:.79,
  role:'GEL DE ZONE',description:'La parabole du van<br>gèle les patrouilles.'},
 {kind:'fire',name:'Molotov',body:'wagon',paint:'#f13a27',color:'#ff8854',price:90,range:110,power:24,delay:1.35,
  role:'INCENDIE',description:'À courte portée, le feu<br>reste au sol 2 s.'},
 {kind:'pump',name:'Pompe',body:'pickup',paint:'#9854ec',color:'#d99aff',price:110,range:100,power:32,delay:.78,
  role:'REPOUSSE',description:'À bout portant, repousse<br>les voitures proches.'}
]
// Single-target fire has the longest reach. Persistent fire covers one lane.
const mergeTime=1.08
const attackRange=(unit,level)=>unit.range+10*(level-1)
// HP are scaled to the number of hits a level-one Rafale can land (9 per hit).
// Introduce one new threat at a time, keeping the original 60 vehicles.
const waves=[
 {count:6, patrol:36},
 {count:9, patrol:54, fast:36},
 {count:12,patrol:72, fast:45, armor:108},
 {count:15,patrol:103,fast:70, armor:155},
 {count:18,patrol:143,fast:92, armor:205,boss:740}
]
const vault={id:'vault',name:'FOURGON',badge:'BLINDÉ · TIREUR',color:'#727f90',accent:'#8bff89',
 stats:{vit:55,poids:98,agil:38},gearStep:190,rpmScale:.74,filterBase:205}
window.HEAT_VEHICLES={...VEHICLES,vault}

// Quadcopter shared by the call button and the intercept animation.
window.drawHeatDrone=function(ctx,t){
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h))}
 for(const d of [-1,1])for(const side of [-1,1]){
  const x=side*20-d*3,y=d*9-4
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x,y)
  ctx.strokeStyle=ink;ctx.lineWidth=7;ctx.stroke()
  ctx.strokeStyle='#647595';ctx.lineWidth=3;ctx.stroke()
  box(x-5,y-3,10,10,ink);box(x-3,y-2,6,6,'#465679')
  box(x-3,y+1,6,2,d<0?'#ff643c':cyan)
  ctx.beginPath();ctx.ellipse(x,y-5,12,3,0,0,PI*2)
  ctx.fillStyle='#98edff60';ctx.fill()
  const w=4+8*Math.abs(cos(t*42+d*side))
  box(x-w-1,y-6,2*w+2,3,ink);box(x-w,y-5,2*w,1,'#ceffff')
  box(x-2,y-7,4,3,gold)
 }
 box(-14,-8,28,17,ink);box(-10,-13,20,24,ink)
 box(-11,-7,22,10,'#52668e');box(-8,-11,16,6,'#ccf4ef')
 box(-9,-5,18,4,'#98aacc');box(-4,-11,8,7,'#3e516b')
 box(-13,-3,26,6,ink);box(-9,-2,18,3,cyan);box(-5,-2,7,2,'white')
 for(const d of [-1,1]){
  box(d*10-3,4,6,10,ink);box(d*10-2,4,4,6,gold)
  box(d*10-2,7,4,2,'#ac4f2e')
 }
 box(-6,4,12,11,ink);box(-4,6,8,7,'#126788');box(-3,6,6,5,cyan);box(-2,6,3,3,'white')
}

class Heat{
 constructor(vehicle){
  this.map='heat';this.vehicle=vehicle;this.spec=HEAT_VEHICLES[vehicle]
  this.player={x:0,y:0,a:-PI/2,type:vehicle,color:this.spec.color,player:true,roll:0}
  this.state='ready';this.heli={x:0,phase:'wreck'};this.patrol=[]
  this.speed=this.slide=this.chaseTime=this.wave=this.score=this.kills=this.timer=this.escort=this.emp=this.shake=0
  this.gunner=vehicle==='vault'?{x:0,y:36,cd:0,round:0,kick:0}:null
  this.life=this.maxLife=this.gunner?165:vehicle==='bus'?135:vehicle==='moto'?85:100
  this.tracks=[];this.sparks=[];this.wrecks=[];this.rings=[]
  this.flare=this.slowmo=this.hitDelay=0;this.lastKill=-5
  this.bills=[];this.nextBill=0;this.bundle=3
  this.roofs=(window.blocks||[]).filter(b=>b.x>200&&b.x<360&&!b.tall)
  this.distance=0;this.roadSpeed=95;this.sniper=null;this.stopped=0;this.escape=null
  this.gains=[];this.money=190;this.prep=true;this.enemies=[];this.shots=[];this.fires=[];this.fx=createFX()
  this.sites=[44,189,334].flatMap(y=>[-108,108].map(x=>({x,y,lane:x,row:y,level:0,cd:0})))
  this.message='Choisis un emplacement';this.hintUntil=0
  this.frerotShown=false
 }
 note(text){this.message=text;this.hintUntil=this.chaseTime+2.2}
 speak(text,success=false){
  if(!success&&(!this.gunner||this.chaseTime<(this.quietUntil||0)))return
  this.speech={text,success,until:this.chaseTime+(success?1.55:1.75)}
  this.quietUntil=this.chaseTime+3.6
 }
 select(i){
  if(this.state!=='drive'||this.escape!==null)return
  if(i===4){
   if(!this.prep)return
   if(!this.sites.some(s=>s.level)){this.note('Appelle un équipage avant de lancer la vague');this.onRefusal?.();return}
   if(!this.preview?.level)this.preview=null
   this.prep=false;this.wave++;this.left=waves[this.wave-1].count;this.timer=0
   this.roofsLeft=this.wave===1?0:this.wave<4?1:2
   this.nextRoof=this.chaseTime+.65
   this.speak(['ACCÉLÈRE !','DU GAZ !','ILS REVIENNENT !','TIENS BON !','FONCE AU PONT !'][this.wave-1])
   this.note(this.wave===5?'DERNIÈRE VAGUE !':'VAGUE '+this.wave+' / 5');this.tone(220,990,.38,.2)
   return
  }
  if(this.prep)return
  if(i===2&&this.escort<=0){
   if(this.money<65){this.note('Escorte • 65 $ nécessaires');this.onRefusal?.();return}
   this.money-=65;this.escort=9;this.support={lane:55,row:105,unit:units[0],level:2,cd:0,joined:this.chaseTime};this.note('Escorte • 9 secondes');this.sound?.pickup('nitro')
  }
  if(i===3&&this.emp<=0&&this.enemies.length){
   this.emp=14;this.pulse=.55
   for(const c of this.enemies){c.freeze=2.2;c.hp-=30}
   this.tone(1240,50,.6,.3);this.note('IEM • police immobilisée')
  }
 }
 offers(site){
  return (site.level?[site.unit]:units).map(unit=>{
   const level=min(3,site.level+1)
   const price=site.level?site.level*65:unit.price
   return {unit,level,price,damage:round(unit.power*(1+.58*(level-1))),range:attackRange(unit,level),currentRange:attackRange(unit,site.level||1)}
  })
 }
 buy(site,offer){
  if(this.state!=='drive'||site.level===3||site.level+1!==offer.level||this.money<offer.price)return
  this.money-=offer.price
  if(!site.level){site.joined=this.chaseTime;site.entering=true}
  site.unit=offer.unit;site.level=offer.level;site.flash=site.entering?mergeTime+.65:1.2
  this.note(site.unit.name+(site.entering?' • renfort appelé':' • niveau '+site.level))
  return true
 }
 spawn(){
  const wave=waves[this.wave-1],n=wave.count-this.left--
  const boss=!!wave.boss&&this.left===0
  const tank=boss||!!wave.armor&&n%4===2,fast=!tank&&!!wave.fast&&n%3===1
  const hp=boss?wave.boss:tank?wave.armor:fast?wave.fast:wave.patrol
  this.enemies.push({x:[-53,0,53,0,53,-53][n%6],y:443,hp,max:hp,boss,tank,fast,
    seed:n*3.7,home:[-53,0,53,0,53,-53][n%6],vx:0,vy:0,reaction:fast?.12:.5+n%3*.42,dodge:0,hitFlash:0,
    v:boss?65:tank?64:fast?120:84,side:n%2?1:-1,type:tank?'van':'police',color:tank?'#353e60':'#192841',a:-PI/2,roll:0,freeze:0,slow:0})
  this.timer=1.29-this.wave*.145
 }
 pilot(c,h){
  c.freeze-=h;c.slow-=h;c.dodge-=h;c.reaction-=h;c.hitFlash-=h
  const grip=c.freeze>0?0:c.slow>0?.64:1
  let goal=c.dodge>0?c.escape:c.home+sin(this.chaseTime*2.35+c.seed)*24
  let pace=c.v*(1+.1*sin(this.chaseTime*3+c.seed))
  for(const other of this.enemies){
   if(other===c||other.hp<=0)continue
   const gap=c.y-other.y
   if(gap>0&&gap<66&&Math.abs(c.x-other.x)<31){
    goal=other.x>0?other.x-50:other.x+50
    if(gap<46)pace*=.55
   }
  }
  if(c.y<92)goal*=max(0,(c.y-30)/62)
  const cap=c.dodge>0?210:c.tank?46:79
  c.vx+=(max(-cap,min(cap,(goal-c.x)*5))-c.vx)*(1-Math.exp(-h*(c.dodge>0?19:7)))
  c.x=max(-79,min(79,c.x+h*c.vx*grip))
  c.vy=-pace*grip*(this.vehicle==='moto'?.89:this.gunner?1.12:this.vehicle==='bus'?1.09:1)
  c.y+=h*c.vy
  c.a+=(-PI/2+Math.atan2(c.vx,pace)*.64-c.a)*(1-Math.exp(-h*10))
  c.roll=-c.vx*.0014
 }
 driveCrew(s,dt){
  const t=this.chaseTime,side=Math.sign(s.lane),p=min(1,(t-s.joined)/mergeTime)
  if(s.entering&&p>=1){s.x=s.lane;s.y=s.row;s.a=-PI/2}
  s.entering=p<1
  if(s.entering){
   // Run up the open middle lane before sliding out to the selected flank.
   const smooth=u=>{u=min(1,max(0,u));return u*u*(3-2*u)}
   const drift=sin(PI*smooth((p-.25)/.49)),catchTurn=sin(PI*smooth((p-.61)/.39))
   const slip=smooth((p-.32)/.45)
   s.entryY??=max(s.row+300,this.entryY||730)
   s.x=side*18+(s.lane-side*18)*slip+side*10*catchTurn
   s.y=s.row+(s.entryY-s.row)*(1-p)**2-11*catchTurn
   s.a=-PI/2+side*(drift*.99-catchTurn*.44)
   this.slide=max(this.slide,.76*drift+.31*catchTurn)
   if(p>.28&&p<.9&&t>=(s.nextTrack||0)){
    s.nextTrack=t+.027
    const u=cos(s.a),v=sin(s.a)
    for(const d of [-1,1]){
     const mark={x:s.x-16*u-11*d*v,y:s.y-16*v+11*d*u,age:0,d}
     const prev=d<0?s.lt:s.rt
     if(prev)this.tracks.push({x0:prev.x,y0:prev.y+this.roadSpeed*(t-prev.t),mark})
     mark.t=t
     if(d<0)s.lt=mark;else s.rt=mark
    }
   }
   return
  }
  // Ease away from a nearby cruiser, then steer back into formation.
  const phase=t*2.7+s.row*.039+side
  const gap=this.enemies.reduce((d,c)=>c.hp>0?min(d,hypot(c.x-s.lane,c.y-s.row)):d,220)
  const alert=max(0,1-gap/220),weave=this.prep?0:1
  const offset=weave*(5*sin(phase)+alert*(side*10+12*sin(phase*1.77)))
  const pace=weave*(7*sin(phase*.75)+alert*16*cos(phase*1.31))
  const dx=s.lane+offset-s.x
  const ease=1-Math.exp(-dt*8)
  s.x+=dx*ease;s.y+=(s.row+pace-s.y)*ease
  s.a+=(-PI/2+max(-.32,min(.32,dx*.038))-s.a)*ease
 }
 drawTracks(ctx){
  if(!this.tracks.length)return
  ctx.save()
  ctx.lineWidth=4;ctx.lineCap='round'
  for(const {x0,y0,mark,scroll=0} of this.tracks){
   const f=mark.age/.58
   const [x,y]=xy(mark.x,mark.y+scroll),[u,v]=xy(x0,y0+scroll)
   ctx.globalAlpha=(1-f)*.78;ctx.strokeStyle='#100e24'
   ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.stroke()
   const r=3+8*f
   ctx.globalAlpha=.52*(1-f)**2;ctx.fillStyle=mark.d<0?'#aaaacd':'#fff0cc'
   ctx.fillRect(round(x-r+mark.d*f*12),round(y-r-f*27),round(r*2),round(r*1.7))
  }
  ctx.restore()
 }
 fire(s,h,escort=false){
  if(s.entering)return
  s.cd-=h;s.flash=max(0,(s.flash||0)-h);s.kick=max(0,(s.kick||0)-h*10)
  const rear=s===this.gunner,u=rear?units[0]:s.unit
  const level=rear?1:s.level,arc=u.kind==='arc',fire=u.kind==='fire',pump=u.kind==='pump'
  const range=rear?150:escort?170:attackRange(u,level)
  const c=this.enemies.find(c=>c.hp>0&&hypot(c.x-s.x,c.y-s.y)<range)
  if(!c){s.wind=0;return}
  const distance=hypot(c.x-s.x,c.y-s.y)
  const life=fire?.4+distance/880:arc?.31+distance/1150:.083+distance/2300
  let x=c.x+c.vx*life*.68,y=c.y+c.vy*life
  if(fire){
   x=max(-75,min(75,x));y=max(30,y)
   if(s.cd>0)return
   s.wind=min(1,(s.wind||0)+h/.29)
   if(s.wind<1)return
   s.wind=0
  }
  const [dx,dy]=xy(x-s.x,y-s.y)
  const [px,py]=rear||arc?[0,-34]:Crew.seat(s)
  const a=Math.atan2(dy-10-py,dx-px)
  s.angle??=a
  const delta=a-s.angle
  s.angle+=Math.atan2(sin(delta),cos(delta))*min(1,h*24)
  if(s.cd>0)return
  s.angle=a;s.cd=rear?(++s.round%3===0?1.04:.095):u.delay;s.kick=1
  const [sx,sy]=xy(s.x,s.y),[mx,my]=rear?[-55,-1]:Crew.muzzle(s)
  this.shots.push({sx:rear?mx:sx+mx,sy:rear?my:sy+my,x,y,life,t:0,arc,fire,pump,
   power:rear?7:u.power*(1+.58*(level-1))})
  if(!c.tank&&c.reaction<=0&&c.slow<=0&&c.freeze<=0){
   c.escape=c.x>0?max(-69,c.x-88):min(69,c.x+88)
   c.dodge=.43;c.reaction=c.fast?1.55:2.7
  }
  if(fire)this.tone(620,130,.32,.1)
  else if(pump){this.tone(145,36,.26,.29);this.tone(0,0,.15,.46,true);this.shake=max(this.shake,2)}
  else if(this.clickDelay<=0){this.tone(arc?1550:205,arc?340:46,arc?.29:.085,.13);this.tone(0,0,.052,.28,true);this.clickDelay=.055}
 }
 ignite(b){
  this.fires.push({x:b.x,y:b.y,t:0,power:b.power})
  this.burst(b.x,b.y,false,21)
  this.shake=max(this.shake,3.8)
  this.tone(0,0,.35,.47,true);this.tone(215,39,.32,.25)
  this.tone(1770,450,.14,.12)
  for(const c of this.enemies){
   if(hypot(c.x-b.x,c.y-b.y)>66)continue
   c.hp-=b.power;c.hitFlash=.11
  }
 }
 burn(dt){
  for(const patch of this.fires){
   patch.t+=dt;patch.y+=this.roadSpeed*dt
   for(const c of this.enemies){
    if(hypot(c.x-patch.x,c.y-patch.y)>64)continue
    c.burn=1.3;c.heat=max(c.heat||0,patch.power*.88)
   }
  }
  this.fires=this.fires.filter(f=>f.t<2&&f.y<790)
  for(const c of this.enemies)if(c.burn>0){
   c.hp-=c.heat*min(dt,c.burn);c.burn-=dt
   if(c.burn<=0)c.heat=0
  }
 }
 burst(x,y,ice,count){
  const [u,v]=xy(x,y)
  for(let i=0;i<count;i++){
   const a=Math.random()*6.28,r=55+Math.random()*180
   this.sparks.push({x:u,y:v-10,vx:r*cos(a),vy:r*sin(a)*.64-70,t:.16+Math.random()*.25,col:i%3===0?'white':ice?cyan:i%2?gold:'#ff611a'})
  }
 }
 resolve(b){
  if(b.fire){this.ignite(b);return}
  let struck=false
  for(const c of this.enemies){
   if(c.hp<=0)continue
   const d=hypot(c.x-b.x,c.y-b.y)
   if(d>(b.arc?49:b.pump?38:16))continue
   c.hp-=b.power;c.hitFlash=.075;struck=true
   if(b.arc){c.freeze=.18;c.slow=1.01}
   else if(b.pump){c.y+=c.tank?8:29;c.vx+=(c.x>b.x?1:-1)*95}
   else c.vx+=(c.x>b.x?1:-1)*19
   this.burst(c.x,c.y,b.arc,b.arc?13:b.pump?17:9)
   if(!b.arc&&!b.pump)break
  }
  if(b.arc)this.rings.push({x:b.x,y:b.y,ice:true,t:0,r:52})
  if(!struck)this.burst(b.x,b.y,b.arc,4)
  else if(this.hitDelay<=0){
   this.hitDelay=.085;this.tone(b.arc?1780:780,b.arc?760:120,.105,.115)
   this.shake=max(this.shake,b.arc?2:1.2)
  }
 }
 wreck(c){
  this.burst(c.x,c.y,false,28)
  this.rings.push({x:c.x,y:c.y,t:0,r:c.tank?154:112,hit:new Set()})
  this.wrecks.push({...c,side:0,hit:true,damage:2,t:0,dir:c.x>=0?1:-1})
  this.fx.burst({x:c.x,y:c.y,z:10,power:2,kind:'fuel'})
  this.sound?.hit('fuel',2,c.x/110)
  this.shake=c.tank?10:6;this.flare=.14
  if(c.tank||this.chaseTime-this.lastKill<.6)this.slowmo=.28
  if(c.hp<=0&&(c.tank||this.chaseTime-this.lastKill<.5)&&this.chaseTime>=(this.nextBang||0)){
   const [x,y]=xy(c.x,c.y)
   this.bang={x,y,until:this.chaseTime+.55,text:c.tank?'BOUM !':'BAM !'}
   this.nextBang=this.chaseTime+3.2
  }
  this.lastKill=this.chaseTime
 }
 effects(h){
  this.flare=max(0,this.flare-h);this.hitDelay-=h
  this.sparks=this.sparks.filter(p=>{p.x+=h*p.vx;p.y+=h*p.vy;p.vy+=h*490;return (p.t-=h)>0})
  this.wrecks=this.wrecks.filter(c=>{
   c.t+=h;c.x+=h*c.dir*143;c.y+=h*130;c.roll+=h*12;c.a+=h*c.dir*7
   c.z=max(0,c.t*(.76-c.t)*(c.tank?680:490))
   if(c.t<.76)return true
   this.fx.burst({x:c.x,y:c.y,z:2,power:1,kind:'fuel'});this.burst(c.x,c.y,false,12)
   return false
  })
  this.rings=this.rings.filter(b=>{
   b.t+=h
   if(!b.ice)for(const c of this.enemies){
    const d=hypot(c.x-b.x,c.y-b.y)
    if(b.hit.has(c)||d>b.r*min(1,b.t/.26))continue
    b.hit.add(c);c.hp-=34*(1-d/b.r);c.vx+=Math.sign(c.x-b.x)*122;c.y+=6
   }
   return b.t<.34
  })
 }
 earn(amount,source){
  this.money+=amount
  this.sound?.cashRegister?.(amount)
  const [x,y]=xy(source.x,source.y)
  const gain={amount,x,y:y-(source.z||0)-27,age:0}
  // Keep simultaneous rewards from a chain explosion on separate rows.
  for(const other of this.gains)if(Math.abs(other.x-x)<94&&Math.abs(other.y-gain.y)<37)gain.y=other.y-37
  this.gains.push(gain)
 }
 get aiming(){return this.sniper?.phase==='aim'}
 get guiding(){return this.aiming&&!!this.sniper.drone}
 get droneTime(){return this.aiming?max(0,4.5-this.sniper.t):0}
 sendDrone(){
  if(!this.aiming||this.guiding||this.state!=='drive')return
  const s=this.sniper
  s.drone={x:-140,y:145,fly:0,bank:0}
  s.t=min(s.t,2.2)
  this.preview=null
  this.sound?.flyby?.()
  this.tone(185,680,.24,.14)
 }
 guideDrone(px,py){
  if(!this.guiding||!this.view)return
  const {ox,oy,zx,zy}=this.view
  const d=this.sniper.drone
  d.tx=px/zx-ox;d.ty=py/zy-oy
 }
 flyDrone(s,dt){
  const d=s.drone
  d.fly+=dt
  const [x,y]=xy(s.x,s.y),ty=y-s.z-16
  const u=(d.tx??-80)-d.x,v=(d.ty??64)-d.y
  const f=min(1,dt*18,dt*830/max(1,hypot(u,v)))
  d.x+=u*f;d.y+=v*f;d.bank+=(max(-.36,min(.36,u*.006))-d.bank)*min(1,dt*12)
  // The reticle uses a finger-sized radius on small screens.
  if(d.tx===undefined||hypot(d.x-x,d.y-ty)>this.lockRadius||hypot(d.tx-x,d.ty-ty)>this.lockRadius+12)return
  s.phase='intercept';s.t=0;s.round=0
  d.x0=d.x;d.y0=d.y
  this.note('CIBLE VERROUILLÉE !')
  this.tone(880,1550,.115,.15)
 }
 watchRoofs(dt){
  const s=this.sniper
  if(!s){
   if(!this.roofsLeft||this.chaseTime<this.nextRoof||(!this.left&&!this.enemies.length))return
   // Pick a real low-rise on the near curb as it enters the shot.
   const base=4456-this.distance
   const roof=this.roofs.find(b=>b.y-base>=138&&b.y-base<166)
   if(!roof)return
   this.roofsLeft--
   this.sniper={phase:'aim',t:0,x:roof.x+7,y:roof.y-base,z:roof.h+1}
   this.tone(1050,480,.25,.25)
   return
  }
  s.t+=dt;s.y+=this.roadSpeed*dt
  if(s.phase==='aim'){
   if(s.drone)this.flyDrone(s,dt)
   if(s.phase!=='aim')return
   if(Math.floor(s.t*3)!==Math.floor((s.t-dt)*3))this.tone(680+270*s.t,720+270*s.t,.08,.14)
   if(s.t>=4.5){
    s.phase='hit';s.t=0
    this.life=max(0,this.life-10);this.shake=6;this.flare=.16
    this.burst(0,0,false,22)
    this.tone(0,0,.24,.8,true);this.tone(280,40,.35,.36)
    this.note('TIR DE SNIPER · −10 PV')
   }
  }else if(s.phase==='intercept'){
   if(s.round<6&&s.t>=.2+s.round*.087){
    this.sound?.droneShot?.(s.round)
    this.shake=max(this.shake,1.9);s.round++
   }
   if(s.t<.74)return
   this.slowmo=max(this.slowmo,.19);this.flare=max(this.flare,.12);this.shake=max(5,this.shake)
   this.sound?.hit('crash',.78,.28)
   s.phase='clear';s.t=0
   this.stopped++;this.score+=25000;this.earn(25,s);this.speak('GOOD JOB !',true)
   this.tone(1250,95,.2,.26)
   this.note('SNIPER NEUTRALISÉ · +25 000 PTS')
  }else if((s.phase==='clear'&&s.t>.85)||(s.phase==='hit'&&s.t>.38)){
   this.sniper=null;this.nextRoof=this.chaseTime+.65
  }
 }
 startEscape(){
  this.escape=0;this.escort=0;this.slide=0;this.tracks=[];this.shots=[];this.preview=null
  this.patrol=[-1,1].map((side,i)=>({x:side*48,y:290+i*55,type:'police',side,a:-PI/2,roll:0,color:ink}))
  this.tone(340,1180,.6,.22)
 }
 passBridge(dt){
  this.escape+=dt
  const t=this.escape
  this.patrol.forEach((c,i)=>{
   c.y=170+i*42+max(0,1.65-t)*106+max(0,t-2.25)*175
   c.a=-PI/2+c.side*.34*min(1,max(0,(t-1.6)*2))
  })
  if(t>=2.25&&t-dt<2.25)this.sound?.pickup('cash')
  if(t>=4.8){this.patrol=[];this.state='done'}
 }
 step(dt){
  this.slowmo=max(0,this.slowmo-dt)
  if(this.slowmo>0)dt*=.45
  this.effects(dt)
  this.gains=this.gains.filter(a=>(a.age+=dt)<1.15)
  const crossing=this.escape!==null
  this.speed=crossing?720:this.prep?235:810+this.wave*60
  // Slow the camera pan during the sight lock to keep the roof in frame.
  const roofSpeed=this.aiming&&(this.guiding||this.sniper.t>2.8)?18:54
  this.roadSpeed=this.state==='ready'?95:crossing?175:this.sniper?roofSpeed:this.speed*.32
  this.distance=(this.distance+dt*this.roadSpeed)%1818
  if(this.state!=='drive')return
  this.chaseTime+=dt;this.shake*=Math.exp(-dt*12)
  if(crossing){this.passBridge(dt);return}
  this.pulse=max(0,(this.pulse||0)-dt)
  this.slide=0
  for(const segment of this.tracks){
   segment.mark.age+=dt;segment.scroll=(segment.scroll||0)+dt*this.roadSpeed
  }
  this.tracks=this.tracks.filter(({mark})=>mark.age<.58)
  for(const s of this.sites)if(s.level)this.driveCrew(s,dt)
  if(this.escort>0)this.driveCrew(this.support,dt)
  for(const c of this.enemies)this.pilot(c,dt)
  this.shots=this.shots.filter(b=>{
   if((b.t+=dt)<b.life)return true
   this.resolve(b);return false
  })
  if(this.prep){for(const s of this.sites)s.flash=max(0,(s.flash||0)-dt);return}
  this.burn(dt)
  this.watchRoofs(dt)
  this.timer-=dt
  this.escort-=dt;this.emp-=dt;this.clickDelay=(this.clickDelay||0)-dt
  if(this.left&&this.timer<=0)this.spawn()
  this.enemies.sort((a,b)=>a.y-b.y)
  for(const s of this.sites)if(s.level)this.fire(s,dt)
  if(this.gunner)this.fire(this.gunner,dt)
  if(this.escort>0)this.fire(this.support,dt,true)
  this.enemies=this.enemies.filter(c=>{
   if(c.y>23&&c.hp>0)return true
   const killed=c.hp<=0
   if(killed){
    this.earn(c.boss?65:c.tank?26:15,c)
    this.score+=c.boss?300000:c.tank?55000:30000
    this.kills++
    if(!this.frerotShown&&!this.sniper&&this.chaseTime>=(this.quietUntil||0)&&Math.random()<.005){
     this.frerotShown=true
     this.speak('aberrant frérot',true)
    }
   }
   else{this.speak('ÇA CHAUFFE !');this.life=max(0,this.life-(c.boss?65:c.tank?30:18));this.note('IMPACT ! Blindage '+this.life);this.shake=7}
   this.wreck(c)
   return false
  })
  this.patrol=this.enemies.slice(0,2)
  if(!this.life){this.sniper=null;this.state='done'}
  else if(!this.left&&!this.enemies.length&&!this.wrecks.length&&!this.sniper){
   this.fires=[];this.shots=[]
   for(const s of this.sites){s.wind=0;s.kick=0;s.cd=0}
   this.score+=50000
   if(this.wave===5)this.startEscape()
   else{this.money+=55;this.prep=true;this.note('Vague repoussée ! +55 $');this.sound?.cashRegister?.(55)}
  }
 }
 // Bill coordinates are relative to the convoy. Drag brings them up to road
 // speed while the slipstream lifts them and the paper rolls about its long axis.
 drawLoot(ctx,dt,roadSpeed){
  const rand=Math.random
  this.nextBill-=dt
  if(this.nextBill<=0&&this.state!=='done'){
   const rear=this.gunner?38:this.vehicle==='bus'?32:this.vehicle==='moto'?16:21
   this.bills.push({x:this.gunner?(rand()<.5?-10:10):rand()*8-4,y:rear,z:this.gunner?22:this.vehicle==='bus'?20:10,
    vx:rand()*46-23,vy:32+rand()*18,vz:55+rand()*38,
    phase:rand()*6.28,turn:(rand()<.5?-1:1)*(2+rand()*3),age:0})
   if(--this.bundle<=0){this.nextBill=.66+rand()*.63;this.bundle=2+Math.floor(rand()*3)}
   else this.nextBill=.12+rand()*.09
  }
  this.bills=this.bills.filter(b=>{
   b.age+=dt
   const t=b.age,flutter=b.phase+t*b.turn*2.7
   b.vy+=(roadSpeed-b.vy)*(1-Math.exp(-dt*2.2))
   b.y+=b.vy*dt
   if(b.z>0){
    b.vx+=(sin(b.phase+5*t)*110-1.6*b.vx)*dt
    b.x+=b.vx*dt
    b.vz+=(-99+sin(flutter)*40-.95*b.vz)*dt
    b.z=max(0,b.z+b.vz*dt)
   }
   const [x,y]=xy(b.x,b.y)
   ctx.save()
   ctx.globalAlpha=min(1,max(0,(2.05-t)*2.5))
   ctx.fillStyle='#0c112455'
   ctx.fillRect(round(x)-5,round(y),11,3)
   ctx.translate(round(x),round(y-b.z))
   ctx.rotate(b.z?b.turn*t+sin(flutter)*.28:-.52)
   const face=b.z?cos(flutter):.6
   ctx.scale(1.13,1.18*max(.24,Math.abs(face)))
   // Three paper folds catch the light out of phase.
   for(let j=-1;j<=1;j++){
    const dy=b.z?round(1.6*sin(flutter+j*1.3)):0
    ctx.fillStyle='#0b493d';ctx.fillRect(5*j-3,dy-4,6,9)
    ctx.fillStyle=face>0?'#ddffa5':'#84eb95';ctx.fillRect(5*j-2,dy-3,5,7)
    ctx.fillStyle='#1b8c5c';ctx.fillRect(5*j-1,dy-2,3,5)
    ctx.fillStyle='#e2ffba';ctx.fillRect(5*j,dy-1,1,3)
   }
   ctx.restore()
   return t<2.05
  })
 }
 get incoming(){return this.state==='drive'&&(this.prep||this.left>0||this.enemies.some(c=>c.y>348))}
 drawApproach(ctx,cornerX,cornerY){
  const t=this.chaseTime
  // The striped end follows the road. Fade the tail into the viewport corner.
  const [x0,y0]=xy(0,110+348*.76)
  let dx=cornerX-x0,dy=cornerY-y0
  // On tall or ultrawide screens the corner is off the road. Keep the
  // markings in the lane and carry only the soft glow to the corner.
  if(Math.abs(dx*.5+dy*.866)>24){
   const reach=min(-dx/.866,dy/.5)
   dx=-.866*reach;dy=.5*reach
   const glow=ctx.createRadialGradient(cornerX,cornerY,0,cornerX,cornerY,235)
   glow.addColorStop(0,'rgba(255,24,52,.16)')
   glow.addColorStop(1,'rgba(255,24,52,0)')
   ctx.save();ctx.fillStyle=glow;ctx.fillRect(cornerX,cornerY-235,235,235);ctx.restore()
  }
  const mid=min(.45,94/hypot(dx,dy))
  const fade=(color,alpha)=>{
   const g=ctx.createLinearGradient(0,0,0,1)
   g.addColorStop(0,'rgba('+color+','+alpha+')')
   g.addColorStop(mid,'rgba('+color+','+alpha*.67+')')
   g.addColorStop(1,'rgba('+color+',0)')
   return g
  }
  ctx.save()
  ctx.transform(.866*.86,.5*.86,dx,dy,x0,y0)
  ctx.fillStyle=fade('237,0,33',.55+.08*sin(t*5))
  ctx.fillRect(-97,0,194,1)
  const red=fade('255,21,53',.95),rim=fade('255,218,208',.9)
  for(const x of [-101,94]){
   ctx.fillStyle=red;ctx.fillRect(x-4,0,15,1)
   ctx.fillStyle=rim;ctx.fillRect(x,0,7,1)
  }
  ctx.restore()
  ctx.save()
  ctx.transform(.866,.5,-.866,.5,0,0)
  ctx.translate(0,110)
  ctx.scale(.86,.76)
  ctx.fillStyle='#ff2034';ctx.fillRect(-104,338,208,14)
  ctx.fillStyle='#ffecad'
  for(let x=-101;x<94;x+=18){
   ctx.beginPath();ctx.moveTo(x,351);ctx.lineTo(x+7,339);ctx.lineTo(x+16,339);ctx.lineTo(x+9,351);ctx.fill()
  }
  for(const x of [-60,0,60])for(let i=0;i<3;i++){
   const y=374+i*57
   ctx.globalAlpha=1-i*.28
   ctx.beginPath();ctx.moveTo(x-23,y+17);ctx.lineTo(x,y);ctx.lineTo(x+23,y+17)
   ctx.lineWidth=16;ctx.strokeStyle='#ae082b';ctx.stroke()
   ctx.lineWidth=9;ctx.strokeStyle=2-Math.floor(t*5)%3===i?'#fff5b4':'#ff9979';ctx.stroke()
  }
  ctx.restore()
 }
 drawRoof(ctx,box,line,text){
  const s=this.sniper,t=s.t,[x,ground]=xy(s.x,s.y),y=ground-s.z
  const clear=s.phase==='clear',hit=s.phase==='hit',lock=s.phase==='aim'
  const angle=Math.atan2(-y+4,-x+9)
  const beam=(ax,ay,bx,by,color)=>{
   line(ax,ay,bx,by,color+'55',9);line(ax,ay,bx,by,color,4);line(ax,ay,bx,by,'white',1.3)
  }
  ctx.save()
  ctx.translate(round(x),round(y))
  if(!clear){
   // Kneeling marksman, armored vest, visor and scoped rifle.
   ctx.fillStyle='#0a0c2277';ctx.beginPath();ctx.ellipse(2,0,23,9,0,0,2*PI);ctx.fill()
   const steel='#536681',rim='#8ca1b9',hot='#ff253f'
   box(-14,-9,29,9,ink);box(-12,-7,9,4,steel);box(5,-7,8,4,steel)
   box(-11,-22,23,16,ink);box(-8,-20,17,11,steel)
   box(-6,-18,12,6,ink);box(-5,-16,10,2,gold)
   for(const d of [-1,1]){
    box(d*12-4,-23,8,14,ink);box(d*12-3,-21,6,6,rim)
    box(d*12-3,-19,6,3,hot)
   }
   box(-11,-35,22,14,ink);box(-8,-39,16,5,ink)
   box(-9,-34,18,8,steel);box(-7,-37,14,6,steel);box(-6,-36,10,2,rim)
   box(-12,-30,24,7,ink);box(-9,-29,17,4,hot);box(-7,-29,6,2,'#fff6b8')
   ctx.save();ctx.translate(-9,-18);ctx.rotate(angle)
   box(-8,-4,33,9,ink);box(20,-2,25,5,ink);box(39,-4,9,8,ink)
   box(1,-2,21,3,steel);box(24,-1,15,1,rim);box(8,3,6,7,ink)
   box(8,-10,17,7,ink);box(9,-9,11,3,steel);box(21,-9,3,5,hot)
   box(16,2,7,5,'#eeaa7d');box(44,-3,3,6,hot)
   if(!hit||t<.12){
    const glow=hit?11:4+2*sin(17*t)
    box(48-glow,-2,glow*2,4,hot);box(46,-glow,4,glow*2,hot);box(46,-2,4,4,'white')
   }
   ctx.restore()
   box(-28,6,56,14,ink);text('SNIPER',0,17,'#ff7382',8)
  }else{
   for(let j=0;j<20;j++){
    const r=15+100*t,sz=max(1,10-t*18)
    box(cos(j*2.7)*r,-18+sin(j*2.7)*r+85*t*t,sz,sz,j%2?cyan:gold)
   }
  }
  ctx.restore()
  const mx=x-9+48*cos(angle),my=y-18+48*sin(angle)
  if(lock){
   const radius=18+10*this.droneTime
   line(mx,my,0,-14,'#ff113b66',6);line(mx,my,0,-14,'#ff243c',2)
   ctx.beginPath();ctx.arc(0,-14,radius,0,PI*2)
   ctx.strokeStyle='#ff1539';ctx.lineWidth=3;ctx.stroke()
   for(let j=0;j<4;j++){
    const a=PI*j/2
    line((radius-7)*cos(a),-14+(radius-7)*sin(a),(radius+5)*cos(a),-14+(radius+5)*sin(a),'#fff4bf',3)
   }
   box(-3,-17,6,6,'#ff1539')
   if(s.drone){
    const d=s.drone,r=this.lockRadius
    const a=Math.atan2(y-16-d.y,x-d.x)
    ctx.save();ctx.translate(x,y-16)
    ctx.lineWidth=4;ctx.strokeStyle=cyan
    for(let i=0;i<4;i++){
     const v=i*PI/2+t*1.6
     ctx.beginPath();ctx.arc(0,0,r,v,v+1.05);ctx.stroke()
    }
    ctx.restore()
    const size=.87+.44*max(0,1-d.fly*3)
    for(let j=40;j<hypot(x-d.x,y-16-d.y)-r;j+=14)
     box(d.x+cos(a)*j-2,d.y+sin(a)*j-2,4,4,cyan)
    ctx.save();ctx.translate(d.x,d.y+2*sin(17*t));ctx.rotate(d.bank)
    ctx.scale(size,size);drawHeatDrone(ctx,this.chaseTime);ctx.restore()
   }
  }else if(hit){
   if(t<.16)beam(mx,my,0,-14,'#ff4126')
  }else{
   const d=s.drone,f=clear?1:1-(1-min(1,t/.23))**3,out=clear?min(1,t/.64):0
   const age=clear?.74+t:t
   const dx=d.x0+(x-113-d.x0)*f+235*out*out
   const dy=d.y0+(y-91-d.y0)*f-29*sin(PI*f)-175*out
   const a=Math.atan2(y-18-dy,x-dx)
   ctx.save();ctx.translate(dx,dy);ctx.globalAlpha=1-out
   ctx.rotate(-.27*(1-f)+out*.38)
   drawHeatDrone(ctx,this.chaseTime)
   ctx.restore()
   for(let j=0;j<6;j++){
    const dt=age-.2-j*.087
    if(dt<0||dt>.26)continue
    const side=j%2?1:-1
    const sx=dx+side*10+cos(a)*6,sy=dy+12+sin(a)*6
    const tx=x+side*(13-j*2),ty=y-18+sin(j*3.7)*10
    const u=tx-sx,v=ty-sy,head=min(1,dt/.07),tail=min(1,max(0,dt/.07-.54))
    if(dt<.062){
     const n=1-dt/.062
     box(sx-13*n,sy-3,26*n,6,'#ff7128');box(sx-3,sy-12*n,6,24*n,gold)
     box(sx-4,sy-4,8,8,'#fff')
    }
    if(tail<1)beam(sx+u*tail,sy+v*tail,sx+u*head,sy+v*head,'#ffae22')
    if(dt>.065){
     const p=(dt-.065)/.195
     for(let i=0;i<7;i++){
      const b=j+i*2.4,r=p*(23+i*5)
      line(tx+r*cos(b),ty+r*sin(b)+p*p*12,tx+r*.61*cos(b),ty+r*.61*sin(b)+p*p*12,i%2?gold:'#fff5cc',3*(1-p))
     }
    }
   }
  }
 }
 drawBridge(ctx,box,line,text,draw){
  const t=this.escape,center=-332+175*t
  const back=center-105,front=center+105
  // Project the shadow and deck in the same isometric plane as the city.
  const plane=z=>{ctx.save();ctx.transform(.866,.5,-.866,.5,0,-z)}
  plane(0)
  box(-1200,back+16,2400,240,'#0e112bb0')
  ctx.restore()
  // Concrete piers, amber reflectors and the fascia facing the chase.
  for(const x of [-173,173]){
   const [u,v]=xy(x,front-14)
   box(u-20,v-93,40,94,ink);box(u-17,v-83,21,80,'#596580');box(u+4,v-83,13,80,'#374360')
   for(let j=0;j<3;j++)box(u-19,v-13-j*11,38,5,gold)
  }
  ctx.save()
  const [u,v]=xy(0,front)
  ctx.transform(.866,.5,0,1,u,v)
  box(-1200,-82,2400,24,ink);box(-1200,-81,2400,16,'#286380')
  for(let i=-960;i<960;i+=48)box(i,-80,4,14,'#5e93a3')
  for(let i=-144;i<=144;i+=32)box(i,-65,17,4,'#ffb545')
  ctx.restore()
  plane(84)
  box(-1200,back,2400,210,ink)
  box(-1200,back+7,2400,196,'#30364a')
  for(const d of [-1,1]){
   box(-1200,center+d*91,2400,3,'#eaedea')
   box(-1200,center+d*4,2400,2,'#ffb73c')
   for(let x=-990;x<990;x+=50)box(x,center+46*d,26,2,'#bbc7d7')
  }
  ctx.restore()
  const rail=(y)=>{
   const [a,b]=xy(0,y)
   ctx.save();ctx.transform(.866,.5,0,1,a,b-84)
   box(-1200,-6,2400,8,'#0f2039');box(-1200,-9,2400,4,'#53b8c2')
   for(let k=-13;k<=13;k++){
    const x=k*80
    line(x,-8,x+40,-44,ink,10);line(x+40,-44,x+80,-8,ink,10)
    line(x,-8,x+40,-44,'#4e9faa',5);line(x+40,-44,x+80,-8,'#28748e',5)
    box(x-6,-49,12,44,ink);box(x-3,-48,6,40,'#4d9ba4')
    if(k%2===0){box(x-4,-56,8,7,'#ff1e52');box(x-2,-56,4,3,'white')}
   }
   box(-1200,-49,2400,8,ink);box(-1200,-49,2400,3,'#83e3db')
   ctx.restore()
  }
  rail(back)
  for(const d of [-1,1])for(let i=0;i<6;i++){
   const x=d*((i*214+t*180)%1284-642)
   draw({type:i%2?'taxi':'sport',x,y:center+d*(i%2?25:68),z:84,roll:0,a:d===1?0:PI,color:i%3?'#f54764':'#61cbff'})
  }
  rail(front)
  ctx.save();ctx.transform(.866,.5,0,1,u,v-84)
  box(-89,-51,178,42,ink);box(-86,-48,172,36,'#e5fff7');box(-83,-45,166,30,'#087663')
  text('NORTH BRIDGE',0,-24,'#f1ffee',12)
  ctx.restore()
  if(t>1.96&&t<3.45)for(const car of this.patrol){
   const [x,y]=xy(car.x,car.y)
   box(x-11,y-51,22,22,ink);text('?',x,y-32,gold,16)
  }
 }
 drawFires(ctx,box){
  for(const f of this.fires){
   const [x,y]=xy(f.x,f.y),k=min(1,(2-f.t)*2,.5+f.t*5)
   ctx.save();ctx.translate(x,y);ctx.scale(k,k)
   for(let j=0;j<3;j++){
    ctx.fillStyle=['#e3181355','#ff531c77','#ffa21a99'][j]
    ctx.beginPath();ctx.ellipse(0,0,78-j*13,45-j*8,0,0,PI*2);ctx.fill()
   }
   for(let j=0;j<22;j++){
    const a=2.4*j,r=Math.sqrt(j/22)
    const u=69*cos(a)*r,v=39*sin(a)*r
    Crew.flame(ctx,u,v,this.chaseTime+j,1.15+.6*sin(8*f.t+j))
    box(u,v-(f.t*72+j*27)%50,3,3,gold)
   }
   ctx.restore()
  }
 }
 crewAt(x,y,touch=false){
  if(this.escape!==null||this.state!=='drive')return
  return this.sites.findLast(s=>s.level&&Crew.hit(s,x,y,touch))
 }
 draw(ctx,map,dt,now){
  if(this.slowmo>0)dt*=.45
  const cv=ctx.canvas,w=cv.clientWidth,h=cv.clientHeight
  const z=min(w/670,h/(this.state!=='ready'&&h<=520?535:480)),W=round(w/z),H=round(h/z)
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;ctx.imageSmoothingEnabled=false}
  const ready=this.state==='ready',portrait=w<h
  const crossing=this.escape!==null,pan=min(1,(this.escape||0)/1.2)
  const ox=W*.5+(ready?(portrait?72:105):151-86*pan)
  // Keep the highest crew member below the cinematic bars.
  const convoyY=max(107+H*.055,H*.5-87-max(0,min(47,150-h*.18))/z)
  const oy=ready?H*(h<=530?.315:portrait?.35:.37):convoyY*(1-pan)+(H*.5-15)*pan
  this.view={ox,oy,zx:w/W,zy:h/H}
  this.lockRadius=max(34,26*W/w)
  this.speakerX=(ox-(this.gunner?34:0))*w/W
  this.speakerY=(oy-48)*h/H
  if(this.bang){
   this.bang.sx=(ox+this.bang.x+52)*w/W
   this.bang.sy=(oy+this.bang.y+18)*h/H
  }
  this.entryY=min((ox+94)/.866,2*(H-oy+88))
  for(const g of this.gains){
   g.sx=max(42,min(w-42,(g.x+ox)*z))
   g.sy=max(24,(g.y+oy)*z-54*Math.sqrt(g.age))
  }
  const roadSpeed=this.roadSpeed
  const base=4456-this.distance
  const originX=ox+sin(now*.154)*this.shake,originY=oy+cos(now*.109)*this.shake*.62
  ctx.save();ctx.translate(originX,originY)
  if(ready){const scale=portrait?2.45:1.65;ctx.scale(scale,scale)}
  ctx.save();ctx.translate(.866*base,-.5*base)
  for(let i=0;i<4;i++){
   const sy=820+1818*i
   ctx.save();ctx.beginPath()
   for(const [x,y] of [[-1700,sy],[1700,sy],[1700,sy+1820],[-1700,sy+1820]])ctx.lineTo(...xy(x,y))
   ctx.closePath();ctx.clip();ctx.drawImage(map,-3300-.866*1818*i,-940+909*i);ctx.restore()
  }
  for(const b of window.blocks){
   if(Math.abs(b.y-base)>1120)continue
   const [x,y]=xy(b.x,b.y);ctx.drawImage(shopSprite(b),x-(b.ox||180),y-(b.oy||204))
  }
  for(const b of street){
   if(Math.abs(b.y-base)>900)continue
   const [x,y]=xy(b.x,b.y);ctx.drawImage(b.sprite,x-b.ox,y-b.oy)
  }
  ctx.restore()
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(round(x),round(y),w,h)}
  const line=(x,y,u,v,col,size)=>{ctx.strokeStyle=col;ctx.lineWidth=size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
  const text=(s,x,y,color,size=9)=>{ctx.fillStyle=color;ctx.font=size+'px pixel';ctx.textAlign='center';ctx.fillText(s,x,y)}
  const draw=c=>{
   const [x,y]=xy(c.x,c.y)
   ctx.save();ctx.translate(x,y);drawCar(ctx,c)
   if(c.hp&&!c.hit){
    if(c.freeze>0||c.slow>0){
     ctx.globalAlpha=c.freeze>0?.68:.33
     box(-21,-22,42,27,'#5be9ff');box(-15,-29,30,7,'#a8feff')
     ctx.globalAlpha=1
     for(let i=-2;i<=2;i++)box(i*8,-23+Math.abs(i)*3,4,7,'#ddffff')
    }
    if(c.burn>0){
     for(let j=0;j<4;j++)Crew.flame(ctx,-17+j*8,2-j*4,this.chaseTime+j,1.35)
    }
    if(c.hitFlash>0){ctx.globalAlpha=c.hitFlash*6;box(-17,-18,34,18,'white');ctx.globalAlpha=1}
    box(-18,-35,36,6,ink);box(-17,-34,34*c.hp/c.max,4,c.freeze>0||c.slow>0?cyan:c.tank?gold:pink)
    if(c.boss)text('BOSS',0,-39,gold)
   }
   ctx.restore()
  }
  if(this.incoming)this.drawApproach(ctx,-originX,H-originY)
  this.drawTracks(ctx)
  if(this.preview&&!ready){
   const s=this.preview,[x,y]=xy(s.x,s.y)
   ctx.save();ctx.translate(x,y)
   for(const offer of this.offers(s)){
    const r=s.level?offer.currentRange:offer.range
    ctx.beginPath();ctx.ellipse(0,0,r*1.225,r*.707,0,0,PI*2)
    ctx.fillStyle=offer.unit.color+'16';ctx.fill()
    ctx.strokeStyle=offer.unit.color;ctx.lineWidth=2;ctx.setLineDash([7,5]);ctx.stroke()
   }
   ctx.restore()
  }
  this.drawFires(ctx,box)
  const demo=ready?[114,178,250].map((y,i)=>({x:i*50-50,y,type:'police',side:1,a:-PI/2,roll:0,color:ink})):this.enemies
  if(crossing)this.patrol.forEach(draw)
  demo.forEach(draw)
  if(ready&&this.gunner&&now%2300<330){
   const f=(now%2300)%110/110
   const x=-60-f*73,y=2+f*18
   line(x+13,y-3,x,y,'#ff760c',3)
   line(x+11,y-3,x,y,'#fff6b8',1.5)
  }
  // Keep the rear crew readable at the wider combat zoom.
  ctx.save()
  const zoom=this.gunner?(ready?1.25:1.16):1
  ctx.scale(zoom,zoom)
  draw(this.player)
  if(!crossing)this.drawLoot(ctx,dt,roadSpeed/zoom)
  if(this.gunner&&(this.gunner.kick>.3||ready&&now%2300<330&&(now%2300)%110<55)){
   box(-56,-1,11,5,'#ff912a');box(-53,-4,5,11,gold);box(-53,0,7,3,'white')
  }
  ctx.restore()
  if(crossing){
   this.drawBridge(ctx,box,line,text,draw)
   ctx.restore()
   return
  }
  if(!ready){
   const hp=this.life/this.maxLife,barY=this.gunner?30:this.vehicle==='bus'?27:22
   box(-37,barY,74,10,ink)
   box(-35,barY+2,70,6,'#70263e')
   box(-35,barY+2,round(70*hp),6,hp>.5?'#22ef99':hp>.25?gold:'#ff314d')
   box(-35,barY+2,round(70*hp),2,'#ffffff77')
   for(let i=1;i<5;i++)box(-35+i*14,barY+2,1,6,ink)
  }
  if(this.prep){
   const labelY=this.gunner?-47*zoom:-41
   box(-39,labelY-13,78,17,ink);text('PROTÈGE',0,labelY,gold,10)
  }
  const drawCrew=(s,escort=false)=>{
   const [x,ground]=xy(s.x,s.y)
   const left=round(originX+x),top=round(originY+ground)
   s.scaleX=w/W;s.scaleY=h/H
   s.left=(left-Crew.X)*s.scaleX;s.top=(top-Crew.Y)*s.scaleY
   s.sx=left*s.scaleX;s.sy=(top-(s.level?12:0))*s.scaleY
   if(!s.level)return
   const hover=!escort&&this.preview===s
   ctx.save();ctx.translate(left-originX,top-originY)
   if(s.flash>0&&!s.entering&&!escort&&!hover){
    const r=attackRange(s.unit,s.level)
    ctx.beginPath();ctx.ellipse(0,0,r*1.225,r*.707,0,0,PI*2);ctx.fillStyle=s.unit.color+'26';ctx.fill();ctx.strokeStyle=s.unit.color;ctx.lineWidth=2;ctx.stroke()
   }
   Crew.draw(ctx,s,this.chaseTime,hover)
   if(!escort&&!s.entering){
    s.upgrade=s.level<3&&this.money>=s.level*65
    if(s.upgrade){box(-40,1,18,18,ink);box(-38,3,14,14,gold);text('↑',-31,15,ink,10)}
    for(let j=0;j<s.level;j++)box(j*9-s.level*4.5,17,7,5,s.unit.color)
    if(hover){
     const label=s.level===3?'NIV. MAX':'↑ '+s.level*65+' $'
     box(-39,24,78,18,ink);text(label,0,37,s.upgrade?gold:'white',10)
    }
   }
   ctx.restore()
  }
  for(const s of this.sites)if(s!==this.preview||!s.level)drawCrew(s)
  if(this.escort>0)drawCrew(this.support,true)
  for(const b of this.shots){
   const f=b.t/b.life,[u,v]=xy(b.x,b.y)
   const x=b.sx+(u-b.sx)*f,y=b.sy+(v-10-b.sy)*f
   if(b.fire){
    const lift=4*f*(1-f)*75
    box(x-6,y+9,12,4,'#0e122c77')
    Crew.bottle(ctx,x,y-lift,f*2*PI,this.chaseTime)
   }else if(b.pump){
    const dx=u-b.sx,dy=v-10-b.sy,len=max(1,hypot(dx,dy))
    for(let j=-2;j<=2;j++){
     const off=j*10*f
     line(x-dx*.29-dy/len*off,y-dy*.29+dx/len*off,x-dy/len*off,y+dx/len*off,'#ffd3ff',2)
    }
   }else if(b.arc){
    line(b.sx,b.sy,x,y,'#2cbafe',2)
    box(x-6,y-6,12,12,cyan);box(x-3,y-3,6,6,'white')
    ctx.strokeStyle=cyan;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(u,v,60,35,0,0,7);ctx.stroke()
   }else{
    const t=max(0,f-.24),tx=b.sx+(u-b.sx)*t,ty=b.sy+(v-10-b.sy)*t
    line(tx,ty,x,y,'#ff6926',4);line(tx,ty,x,y,'#ffffb3',2)
   }
  }
  for(const b of this.rings){
   const [x,y]=xy(b.x,b.y),r=b.r*min(1,b.t/.26)
   ctx.globalAlpha=1-b.t/.34;ctx.beginPath();ctx.ellipse(x,y,r*1.225,r*.707,0,0,7)
   ctx.strokeStyle=b.ice?cyan:'#ffdf77';ctx.lineWidth=7*(1-b.t/.34);ctx.stroke()
   ctx.fillStyle=b.ice?'#6cffff47':'#ff922438';ctx.fill()
  }
  ctx.globalAlpha=1
  if(this.pulse){ctx.strokeStyle=cyan;ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,(.55-this.pulse)*970,0,7);ctx.stroke()}
  this.fx.draw(ctx,dt)
  for(const c of this.wrecks)draw(c)
  for(const p of this.sparks)line(p.x,p.y,p.x-p.vx*.044,p.y-p.vy*.044,p.col,2.4)
  if(this.sniper)this.drawRoof(ctx,box,line,text)
  if(this.preview?.level)drawCrew(this.preview)
  ctx.restore()
  if(this.flare>0){ctx.globalAlpha=this.flare;box(0,0,W,H,'#fff2a1');ctx.globalAlpha=1}
 }
}
window.Heat=Heat
})()
