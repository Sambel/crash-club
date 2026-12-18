(()=>{
MAPS.salon={id:'salon',name:'SALON GP',icon:'🏁',tag:'SURVIE · 6 PILOTES',bg:'#392039',accent:'#38ffd6'}
let circuit
function buildTrack(){
const g=document.querySelector('main>canvas').getContext('2d')
const {sin,cos,atan2,hypot,PI,abs,min,max,round}=Math, clamp=(n,a,b)=>max(a,min(b,n)),angle=a=>atan2(sin(a),cos(a))
const ink='#262039',cream='#fff4d4',gold='#ffdc39',red='#ff484f',mint='#27edd0',blue='#469afa'
const nodes=[[700,1080],[1170,1080],[1470,920],[1780,950],[1990,760],[1870,530],[1930,240],[1700,135],[1420,260],[1320,590],[1090,650],[875,380],[645,150],[260,195],[145,485],[435,665],[270,965],[440,1080]]
// Sample the closed spline at roughly equal intervals for lap timing and steering.
const line=[],N=nodes.length
for(let i=0;i<N;i++)for(let j=0;j<320;j++){
 const t=j/320,[a,b,c,d]=[-1,0,1,2].map(k=>nodes[(i+k+N)%N])
 const [x,y]=[0,1].map(k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k]))))
 const last=line.at(-1)
 if(!last||hypot(x-last.x,y-last.y)>=5)line.push({x,y})
}
const L=line.length,at=i=>line[(round(i)%L+L)%L]
line.forEach((p,i)=>{const a=at(i-3),b=at(i+3);p.dir=atan2(b.y-a.y,b.x-a.x)})
function offset(i,d=0){const p=at(i);return{x:p.x-sin(p.dir)*d,y:p.y+cos(p.dir)*d}}
const floor=document.createElement('canvas'),f=floor.getContext('2d')
floor.width=3200;floor.height=2300;f.translate(500,500)
function rect(x,y,w,h,c,r=0){f.fillStyle=c;f.beginPath();f.roundRect(x,y,w,h,r);f.fill()}
function disk(x,y,r,c){f.fillStyle=c;f.beginPath();f.arc(x,y,r,0,2*PI);f.fill()}
function place(x,y,a,fn){f.save();f.translate(x,y);f.rotate(a);fn();f.restore()}
function box(x,y,w,h,z,c,s,r=5){rect(x-3,y-z-3,w+6,h+z+6,ink,r);rect(x,y-z,w,h+z,s,r);rect(x,y-z,w,h,c,r);rect(x+4,y-z+2,w-8,3,'#ffffff60')}
function cyl(x,y,r,z,c,s){disk(x,y,r+3,ink);rect(x-r-3,y-z,2*r+6,z,ink);disk(x,y,r,s);rect(x-r,y-z,2*r,z,s);disk(x,y-z,r+3,ink);disk(x,y-z,r,c)}
let seed=231
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
for(let j=-9;j<30;j++)for(let i=-3;i<10;i++){
 const x=i*336+(j%2)*168,y=j*64
 rect(x,y,336,64,'#ac654c');rect(x+2,y+2,333,61,['#efa865','#f7b76f','#efa466','#f6ae66'][rand()*4|0]);rect(x+3,y+3,330,3,'#ffd28b')
 for(let n=0;n<16;n++)rect(x+rand()*248,y+8+rand()*52,8+rand()*75,2,rand()<.5?'#b4593925':'#ffe6a735')
}
for(let x=1240;x<2700;x+=90)for(let y=-500;y<829;y+=90){
 rect(x,y,90,90,'#709eae');rect(x+2,y+2,86,86,((x-1240+y+500)/90)%2?'#bde6da':'#f9f0cf',5)
}
for(let i=-300;i<870;i+=12)for(const y of [65,759])rect(i,y,6,40,cream)
for(const [d,c] of [[0,'#733759'],[7,'#d33e68'],[19,'#ffb165'],[25,'#94365c'],[32,'#e55275']])rect(-300+d,90+d,1170-2*d,684-2*d,c,16)
for(let x=-250;x<840;x+=60)for(let y=150;y<740;y+=60)place(x,y,.785,()=>{rect(-12,-12,24,24,'#ff987b');rect(-7,-7,14,14,'#de436e')})
function brick(x,y,a,c,s){place(x,y,a,()=>{box(-43,-22,86,44,18,c,s);for(let i=-30;i<=30;i+=20)for(let j of [-11,9])cyl(i,j-18,6,4,c,s)})}
function mug(x,y){
 disk(x+14,y+10,65,'#56234055');cyl(x+57,y-30,26,10,cream,'#b3a5bf');disk(x+57,y-40,13,ink)
 cyl(x,y,54,51,cream,'#d1c6ce');disk(x,y-51,45,'#9b5335');disk(x,y-48,41,'#572a31')
 disk(x-15,y-68,7,'#bf8052');disk(x-3,y-74,3,'#bf8052')
 for(let i of [-16,16])disk(x+i,y+22,5,ink)
 rect(x-7,y+30,14,5,ink,2)
}
function cookie(x,y){cyl(x,y,35,7,'#ffbf59','#ae5538');for(let j=0;j<10;j++)disk(x+cos(j*4)*j*3,y-7+sin(j*4)*j*3,5,'#743734')}
function pad(x,y,a){place(x,y,a,()=>{
 for(let i of [-66,66])cyl(i,0,57,15,cream,'#9689ab')
 box(-69,-56,138,99,15,cream,'#9689ab',12);rect(-90,-22,54,18,ink);rect(-72,-40,18,54,ink)
 for(let i=0;i<4;i++)cyl(65+22*cos(i*PI/2),-10+22*sin(i*PI/2),10,5,[red,blue,mint,gold][i],ink)
 for(let i of [-20,4])rect(i,1,16,6,'#675673',3)
})}
function book(x,y,a,c){place(x,y,a,()=>{box(-92,-59,184,125,23,c,cream);rect(-81,-81,7,122,ink);rect(-59,-60,125,28,cream);for(let j=0;j<3;j++)rect(-50,-53+j*6,85-j*12,3,ink);disk(35,0,23,gold)})}
function plant(x,y){cyl(x,y,59,39,'#754239','#dd6646');for(let i=0;i<12;i++)place(x,y-40,i*2.4,()=>{rect(-17,0,34,100-i*5,ink,17);rect(-14,1,28,96-i*5,['#54bd6f','#9dde4f','#25a570'][i%3],14);rect(-5,5,4,73-i*4,'#d6fb7a')})}
pad(734,865,-.22);brick(540,916,.3,blue,'#3441a5');brick(578,820,-.3,gold,'#e38121')
mug(1040,873);cookie(933,884);cookie(1163,829);book(879,1326,.13,blue);book(901,1316,-.09,red)
brick(645,1280,-.3,mint,'#178b97');brick(553,1308,.22,red,'#b73354');plant(1245,1340)
plant(1610,676);mug(1640,456);cookie(1540,497);cookie(1730,390);book(1110,222,.28,blue);plant(1010,38)
pad(523,421,.24);brick(360,435,-.13,red,'#bd3347');brick(624,540,-.45,mint,'#178b97');plant(113,756)
book(-104,490,-.2,gold);plant(2115,492);mug(1780,1190);cookie(1620,1170)
for(let i=0;i<18;i++)brick(i*130,-70,rand(),[mint,red,gold,blue][i%4],'#77405a')
const track=new Path2D()
line.forEach(p=>track.lineTo(p.x,p.y));track.closePath()
function stroke(w,c,d=[]){f.lineJoin='round';f.setLineDash(d);f.lineWidth=w;f.strokeStyle=c;f.stroke(track)}
f.save();f.translate(5,11);stroke(253,'#50224165');f.restore()
stroke(250,ink);stroke(242,cream);stroke(242,red,[26,26]);stroke(217,ink);stroke(210,'#454761');stroke(191,'#535571');stroke(2,'#acabc0',[17,19])
for(let i=0;i<18000;i++){const p=offset(rand()*L,rand()*200-100);rect(p.x,p.y,2+rand()*4,2,'#25244127')}
for(let i=0;i<3;i++)for(let j=-8;j<8;j++)rect(700+i*13,1080+j*13,13,13,(i+j)%2?ink:cream)
for(let i=45;i<L-30;i+=46){const p=at(i);place(p.x,p.y,p.dir,()=>{for(let j=-4;j<=4;j++)rect(-abs(j)*3,j*4,7,5,'#fffada89')})}
const pads=[.065,.29,.51,.735,.88].map((r,i)=>{let k=round(r*L),p=offset(k,i%2?47:-47)
 place(p.x,p.y,at(k).dir,()=>{rect(-38,-27,76,54,ink,6);rect(-35,-24,70,48,'#1685ba',4)
 for(let j=-4;j<=4;j++)for(let t of [-13,9])rect(t+5-abs(j)*3,j*4,10,5,mint)})
 return p})
const loopStart=28,loopEnd=63,hoop=line.findIndex(p=>p.x<545&&p.y<250)
function strip(start,end){
 for(let i=start;i<=end;i++){
 const p=at(i);place(p.x,p.y,p.dir,()=>{rect(-5,-105,11,210,'#fe7021');for(const j of [-98,94])rect(-5,j,11,5,gold)
 if(i%6===0)rect(-3,-90,2,180,'#de5121')})
 }}
strip(loopStart-9,loopEnd+9);strip(hoop-22,hoop-10)
for(let i=hoop-22;i<hoop-9;i+=4){const p=at(i);place(p.x,p.y,p.dir,()=>{for(let j=-10;j<=10;j++)rect(-abs(j)*1.5,j*7,8,7,gold)})}
const Y=.72
function pose(c){
 if(!c.loop)return c
 const t=c.loop,a=t*2*PI,p=offset(loopStart+(loopEnd-loopStart)*t,c.lane)
 return {...p,x:p.x+132*sin(a),z:115*(1-cos(a)),a:0,spin:-a}
}
function finishLine(me,ready){
 g.save();g.translate(720,1080*Y)
 function bar(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 for(const side of [-1,1]){
 const y=side*88
 bar(-12,y-3,24,7,ink);bar(-4,y-42,8,42,ink);bar(-2,y-40,3,38,cream)
 bar(-3,y-47,39,26,ink)
 for(let j=0;j<5;j++)for(let k=0;k<3;k++)bar(j*7,y-45+k*7,7,7,(j+k)%2?ink:cream)
 }
 if(ready) {g.restore();return}
 bar(-64,-136,127,33,ink);bar(-60,-132,119,25,gold)
 g.textAlign='center';g.fillStyle=ink;g.font='12px p'
 g.fillText(me.i<0?'DÉPART':me.lap>=2&&me.i>L*2.5?'ARRIVÉE':'TOUR '+min(me.lap+1,3)+'/3',0,-113)
 g.restore()
}
function ring(front){
 const p=at(hoop)
 g.save();g.translate(p.x,p.y*Y-82);g.scale(.48,1)
 for(const [w,c] of [[17,ink],[11,'#ff553c'],[4,gold]]){
 g.beginPath();g.arc(0,0,66,front?0:PI,front?PI:2*PI);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 g.restore()
}
function looping(front){
 for(let i=0;i<100;i++){
 const a=pose({loop:(i+.001)/100,lane:0}),b=pose({loop:(i+1)/100,lane:0})
 const y=a.y*Y-a.z,v=b.y*Y-b.z
 if(!front){
 g.fillStyle=i%5?'#ff8b23':'#fc7025';g.beginPath();g.moveTo(a.x,y-69);g.lineTo(b.x,v-69);g.lineTo(b.x,v+69);g.lineTo(a.x,y+69);g.fill()
 }
 }
 const d=front?69:-69
 g.beginPath()
 for(let j=0;j<=100;j++){const p=pose({loop:max(.00001,j/100),lane:0});g.lineTo(p.x,p.y*Y-p.z+d)}
 for(const [w,c] of [[14,ink],[10,'#fa5021'],[4,gold]]){
 g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.strokeStyle=c;g.stroke()}
}

return {g,at,offset,line,L,loopStart,loopEnd,hoop,pose,looping,ring,finishLine,floor,pads}
}
const {sin,cos,hypot,abs,min,max,round,PI,atan2,sign}=Math
const clamp=(n,a,b)=>max(a,min(b,n)),angle=a=>atan2(sin(a),cos(a))
const Y=.72,colors=['#ff323f','#28efcd','#ffdc39','#a980ff','#ff72bf','#469afa']
const {car,contact,separate,drive}=ClubPhysics
// Circuit distances follow the spline. Interpolate between samples even at low speed.
function road(i,lane){
 const k=Math.floor(i),t=i-k,a=circuit.at(k),b=circuit.at(k+1),dir=a.dir+angle(b.dir-a.dir)*t
 return {x:a.x+(b.x-a.x)*t-sin(dir)*lane,y:a.y+(b.y-a.y)*t+cos(dir)*lane,dir}
}
function placeCar(c){
 const p=road(c.i,c.lane)
 c.x=p.x;c.y=p.y;c.dir=p.dir;c.a=p.dir+c.heading;c.c=cos(c.a);c.s=sin(c.a)
}
// Project circuit coordinates into the original isometric particle and skid renderer.
function project(c){
 return {x:c.y*Y+c.x/1.732,y:c.y*Y-c.x/1.732,z:c.z}
}
class SalonRace {
 constructor(vehicle){
  circuit??=buildTrack()
  this.state='ready';this.map='salon';this.spec=VEHICLES[vehicle];this.vehicle=vehicle
  this.heli={phase:'wreck',x:0};this.patrol=[];this.fx=createFX()
  this.time=-1.8;this.lapStart=0;this.score=this.speed=this.slide=this.kos=this.hold=this.shake=this.alarm=this.danger=0
  this.acc=0;this.notice='';this.until=-2;this.position=6;this.sos=true;this.cool=0;this.dash=0;this.previous=new Set()
  this.cam={x:690,y:1080*Y,z:1}
  this.cars=colors.map((color,id)=>{
   const type=id===0?vehicle:id===3?'van':id===5?'police':'sport',spec=VEHICLES[type]||VEHICLES.bus
   const c=car(0,0,0,type,color,0,!id,id?(id===3?1.8:1.28):spec.mass)
   Object.assign(c,{id,spec,home:id%2?-40:40,lane:id%2?-40:40,i:-7-12*Math.floor((5-id)/2),lap:0,
    turn:0,slide:0,lateral:0,speed:spec.startSpeed,heading:0,boost:0,kick:0,stun:0,wall:0,edge:0,risk:0,trail:{}})
   if(type==='police'){c.side=1;c.color='#202941'}
   placeCar(c);return c
  })
  this.player=this.cars[0]
  this.charge=0;this.sliding=false;this.smoke=[];this.yaw=0
  this.gearing={...this.spec,maxSpeed:this.spec.maxSpeed*1.14,nitroMax:this.spec.nitroMax*1.32}
  this.props=[.16,.33,.46,.61,.8,.939].map((r,j)=>{
   const i=r*circuit.L,lane=j%2?70:-70
   return {...road(i,lane),i,lane,broken:false}
  })
  this.stars=Array.from({length:16},(_,j)=>{const i=round((j+.95)*circuit.L/16);return {...road(i,55*sin(j*4)),lap:-1,i}}).filter(s=>abs(s.i-circuit.hoop)>24&&s.i>78&&s.i<circuit.L-15)
 }
 pop(label,n=0,d=.72,priority=0){
  this.score+=n
  if(this.until>this.time&&priority<this.priority)return
  this.notice=label+(n?' +'+Math.round(n/1000)+' K':'');this.until=this.time+d;this.priority=priority
 }
 impact(c,p,kind){
  this.fx.burst({...project(c),power:p,kind});this.sound?.hit(kind,p,clamp((c.x-this.player.x)/240,-1,1))
  this.shake=max(this.shake,p*2.7)
 }
 bump(){
  const p=this.player
  if(this.cool>0||p.loop||p.z>10||this.time<0)return
  // A short lunge toward a nearby car. Only physical contact delivers the blow.
  let aim=null,dist=112
  for(const c of this.cars){
   if(c.out||c.player||c.loop||c.z>10||c.i<p.i-6)continue
   const d=hypot(c.x-p.x,c.y-p.y)
   if(d<dist){dist=d;aim=c}
  }
  this.cool=1.35;this.dash=.24
  p.kick=aim?clamp((aim.lane-p.lane)*7,-520,520):p.turn*350
  p.speed=min(this.gearing.nitroMax,p.speed+240)
  this.tone(100,480,.18,.16)
 }
 move(c,h,keys){
  const {at,L,loopStart,loopEnd,hoop,pads}=circuit,sp=c.spec,bot=!c.player
  c.boost-=h;c.stun-=h;c.wall-=h
  if(c.loop){
   if(!bot&&(keys.has('ArrowUp')||keys.has('KeyW')||keys.has('KeyZ'))&&c.speed<this.gearing.maxSpeed)
    c.speed=min(this.gearing.maxSpeed,c.speed+h*sp.accel*3)
   c.loop+=h*clamp(c.speed/860,.9,1.52)
   c.i=Math.floor(c.i/L)*L+loopStart+(loopEnd-loopStart)*min(1,c.loop)
   if(c.loop>=1){c.loop=0;placeCar(c);if(!bot)this.pop('LOOPING !',75000)}
   return
  }
  const old=c.i,idx=(old%L+L)%L,bend=angle(at(old+10).dir-at(old-3).dir)
  const brake=!bot&&(keys.has('ArrowDown')||keys.has('KeyS'))
  const steer=bot?clamp((c.home*.72+sin(this.time*2+c.id)*29-c.lane)/40+bend*.55,-1,1):
   Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA')||keys.has('KeyQ'))
  if(bot){
   c.heading=drive(c,sp,h*(c.speed<900?6.6:1),steer,c.speed<900?.44:2.7)
   const cap=this.gearing.maxSpeed*(.81+.027*c.id)+clamp((this.player.i-c.i)*2,-120,140)+(c.boost>0?155:0)
   if(c.speed>860&&c.stun<=0)c.speed+=h*805
   c.speed=min(cap,c.speed);c.drifting=c.slide>.26&&c.z<1
  }else{
   this.gas=keys.has('ArrowUp')||keys.has('KeyW')||keys.has('KeyZ')
   const drift=brake&&c.speed>490&&c.z<1&&(steer!==0||this.sliding)
   const cruise=sp.maxSpeed*.52
   // Throttle, tyre grip and steering run on independent time scales.
   const throttle=c.boost>0?4:this.gas?(c.speed<700?3.9:2.65):c.speed<cruise?2.45:-1.45
   const heading=drive(c,this.gearing,h*1.38,steer,1.8,drift?.18:brake?-4.6:throttle,drift)
   if(drift){
    this.yaw+=(steer*1.18-this.yaw)*(1-Math.exp(-h*7))
    this.charge=min(1,this.charge+h*abs(this.yaw)*1.65)
    if(this.charge>=.45&&!this.chimed){this.chimed=true;this.tone(650,1250,.19,.14)}
   }else{
    if(this.sliding&&this.charge>=.45&&!brake){
     const full=this.charge>=.93
     c.speed=max(c.speed,this.gearing.nitroMax*(full?1:.87))
     c.boost=full?1.12:.64;this.sound?.pickup('nitro')
     this.pop(full?'SUPER DRIFT !':'DRIFT !',full?100000:50000,.78,1)
    }
    this.charge=0;this.chimed=false
    this.yaw*=Math.exp(-h*11)
   }
   this.sliding=drift
   c.heading=drift?this.yaw:heading*.68+this.yaw*.65
   c.drifting=drift||abs(this.yaw)>.2
   if(c.drifting&&this.time>=(this.nextPuff||0)){
    this.nextPuff=this.time+.028
    this.smoke.push({x:c.x-c.c*c.l,y:c.y-c.s*c.l,born:this.time,hot:this.charge>=.45})
   }
  }
  c.roll=c.turn*sp.lean;c.pitch=sp.wheelie&&(c.boost>0||c.speed<550)?sp.wheelie:0
  const forward=Math.sqrt(max(0,c.speed**2-c.lateral**2))*.362
  const lateral=c.lateral*(c.drifting&&!bot?.34:.49)+c.kick-clamp(bend,-.85,.85)*forward*(this.sliding&&!bot?.22:.46)
  c.vx=cos(c.dir)*forward-sin(c.dir)*lateral;c.vy=sin(c.dir)*forward+cos(c.dir)*lateral
  c.lane+=lateral*h;c.kick*=Math.exp(-h*(c.stun>0?3.5:6))
  if(abs(c.lane)>94){
   if(c.stun>0){this.eject(c);return}
   const side=sign(c.lane);c.lane=side*92
   if(c.wall<=0){
    c.speed*=bot?.79:sp.id==='moto'?.6:.77;c.wall=.28;c.kick=-side*105;c.lateral=0
    if(!bot){this.charge=0;c.boost=0;this.impact(c,.35,'landing')}
   }
  }
  c.i+=h*forward/5.45*clamp(1+bend*c.lane/100,.72,1.22)
  placeCar(c)
  if(idx<loopStart&&idx+c.i-old>=loopStart){c.loop=.001;c.lane=clamp(c.lane,-78,78);c.kick=c.turn=c.lateral=c.slide=0;if(!bot){this.charge=this.yaw=0;this.sliding=false}return}
  const jump=(c.i%L+L)%L-hoop
  if(jump>=-10&&jump<10){
   c.z=82*cos(jump*PI/20);c.pitch=-jump*.028
   if(jump>=0&&c.ringLap!==c.lap){
    c.ringLap=c.lap
    if(abs(c.lane)<47){c.boost=.75;c.speed=bot?sp.nitroMax:this.gearing.nitroMax;if(!bot){this.pop('PLEIN CENTRE !',150000);this.sound?.pickup('nitro')}}
   }
  }else if(c.z){c.z=0;if(!bot)this.impact(c,.48,'landing')}
  if(c.boost<0&&pads.some(s=>hypot(s.x-c.x,s.y-c.y)<33)){
   c.boost=.88;c.speed=bot?sp.nitroMax:this.gearing.nitroMax
   if(!bot){this.pop('NITRO',25000);this.sound?.pickup('nitro')}
  }
  if(!bot){
   for(const block of this.props){
    if(block.broken||abs(idx-block.i)>6||abs(c.lane-block.lane)>26)continue
    block.broken=true
    const smash=c.boost>0||this.dash>0||c.type==='bus'||c.drifting
    if(smash){
     this.pop('BRIQUES !',75000);this.impact(block,.85,'barrel')
     this.blast(block,145)
    }else{
     c.speed*=.73;c.kick=-sign(block.lane)*115
     this.impact(block,.55,'wall')
    }
   }
   for(const s of this.stars)if(s.lap!==c.lap&&hypot(s.x-c.x,s.y-c.y)<29){
    s.lap=c.lap;this.cool=max(0,this.cool-.6);this.pop('★',50000);this.sound?.pickup('cash')
   }
  }
  if(c.i>=(c.lap+1)*L){
   c.lap++
   if(!bot){
    this.pop((c.lap===2?'DERNIER TOUR':'TOUR 2')+' · '+(this.time-this.lapStart).toFixed(2)+' s',100000,1.3,2)
    this.lapStart=this.time;this.jingle(c.lap)
   }
  }
 }
 collide(a,b){
  const hit=contact(a,b)
  if(!hit)return
  const {nx,ny}=hit,{speed,wa,wb}=separate(a,b,hit)
  const side=sign(b.lane-a.lane)||sign(b.lane)||1
  const lateral=-nx*sin(a.dir)+ny*cos(a.dir)
  for(const [c,factor] of [[a,-wa],[b,wb]]){
   c.lane+=factor*hit.depth*lateral
   c.i+=factor*hit.depth*(nx*cos(c.dir)+ny*sin(c.dir))/5.45
  }
  const attack=a.player&&this.dash>0,hard=a.player&&speed>155&&(a.drifting||a.boost>0||a.type==='bus')
  if((attack||hard)&&b.stun<=0){
   this.dash=0;this.hold=.044
   const impulse=(attack?475:300)+min(190,max(0,speed)*.65)
   b.kick=side*impulse*(.54+wb);b.stun=.38;b.speed*=.74
   a.kick=-side*wa*135;a.speed*=.97
   crumple(b,impulse,a.x,a.y,9)
   this.impact(b,1.4,'crash');this.pop('BUMP !',50000,.48,1)
  }else if(speed>0){
   const impulse=speed*1.35
   a.kick-=lateral*impulse*wa;b.kick+=lateral*impulse*wb
   if(a.player&&speed>92&&a.wall<=0){a.wall=.1;this.impact(a,.46,'landing')}
  }
 }
 blast(source,radius){
  for(const other of this.cars){
   if(other.out||other.player||other.loop||other.z>10)continue
   const d=hypot(other.x-source.x,other.y-source.y)
   if(d>=radius)continue
   const side=sign(other.lane-source.lane)||1
   other.kick+=side*(1-d/radius)*540
   other.stun=.29
  }
 }
 eject(c){
  c.out=true;c.flight=.54;c.hit=true;c.spin=sign(c.lane)*14;c.vx=cos(c.dir)*175-sin(c.dir)*sign(c.lane)*98;c.vy=sin(c.dir)*175+cos(c.dir)*sign(c.lane)*98
  this.kos++;this.cool=0;this.player.boost=.58;this.player.speed=this.gearing.nitroMax
  this.pop('ÉJECTION !',300000,.96,3);this.tone(240,1100,.29,.2)
 }
 jingle(lap){
  const notes=[[523,659,784],[659,784,1047,1319],[523,659,784,1047,784,1047,1568]][lap-1]
  notes.forEach((v,i)=>setTimeout(()=>this.tone(v,v,.26,.18),i*100))
 }
 chase(pack,h){
  const {g,pose,at}=circuit,{width:w,height:y}=g.canvas,base=min(w/600,y/355),portrait=w<y
  const points=pack.map(c=>{const p=pose(c);return {x:p.x,y:p.y*Y-p.z}})
  const head=points[0],lead=pack[0],r=min(1,max(lead.speed,this.player.speed)/1760),next=at(lead.i+round(39*r))
  const ax=lead.loop?0:(next.x-lead.x)*.69,ay=lead.loop?0:(next.y-lead.y)*Y*.69
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
  const l=min(...xs),t=min(...ys),right=max(...xs),bottom=max(...ys)
  const near=base*(portrait?1.22:1)*(1.04-.4*r)
  const far=base*(portrait?.78:.6)*(1+.09*min(2,lead.lap))
  const desired=clamp(min(w*.77/(right-l+60),y*.68/(bottom-t+65)),min(near,far),near)
  const cam=this.cam
  cam.z+=(desired/base-cam.z)*(1-Math.exp(-h*6))
  const z=cam.z*base,hw=w*.5/z,hh=y*.5/z
  const cx=clamp((l+right)/2+ax,head.x-hw*.32,head.x+hw*.32)
  const cy=clamp((t+bottom)/2+ay,head.y-hh*.35,head.y+hh*.35)
  const ease=1-Math.exp(-h*10)
  cam.x+=(cx-cam.x)*ease;cam.y+=(cy-cam.y)*ease
  this.danger=0;this.alarm-=h
  for(let j=pack.length-1;j>0;j--){
   const c=pack[j],p=points[j],edge=max(abs(p.x-cam.x)/hw,abs(p.y-cam.y)/hh)
   const risk=lead.i-c.i>22&&!c.loop&&edge>.72
   c.risk=risk?c.risk+h:0
   c.edge=risk&&edge>1?c.edge+h:max(0,c.edge-h*3)
   if(c.player&&risk){
    this.danger=1
    if(this.alarm<=0){this.tone(550,830,.09,.16);this.alarm=clamp(1-edge,.11,.34)}
   }
   if(c.edge>.27&&c.risk>.63){
    c.out=true
    if(c.player){this.position=j+1;this.finish();return}
    this.impact(c,.75,'crash');this.pop('HORS JEU !',75000);pack.splice(j,1)
   }
  }
 }
 finish(){
  if(this.state!=='drive')return
  this.state='done';this.score+=(6-this.position)*50000
  if(this.position===1)this.jingle(3)
  else this.tone(360,65,.65,.25)
 }
 step(dt,keys){
  if(this.state!=='drive')return
  if(this.hold>0){this.hold-=dt;return}
  if(keys.has('Space')&&!this.previous.has('Space'))this.bump()
  const p=this.player
  if(this.danger&&this.sos&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('KeyE'))){
   this.sos=false;p.boost=1.6;p.speed=this.gearing.nitroMax;p.edge=p.risk=0;this.sound?.pickup('nitro')
  }
  this.previous=new Set(keys)
  this.acc+=dt
  const h=1/120
  while(this.acc>=h&&this.state==='drive'&&this.hold<=0){
   this.acc-=h;this.time+=h
   if(this.time<0){
    const n=Math.ceil(-this.time/.6)
    if(this.n!==n){this.n=n;this.tone(390,390,.15,.15)}
    continue
   }
   if(this.time<h){this.pop('GO !');this.tone(880,880,.33,.2)}
   this.cool=max(0,this.cool-h);this.dash-=h;this.shake*=Math.exp(-h*14)
   for(const c of this.cars){
    if(c.flight>0){
     c.flight-=h;c.x+=c.vx*h;c.y+=c.vy*h;c.a+=c.spin*h;c.roll+=h*13;c.z=max(0,c.flight*(.54-c.flight)*920)
     if(c.flight<=0){this.impact(c,2,'fuel');this.blast(c,175)}
    }else if(!c.out)this.move(c,h,keys)
   }
   const pack=this.cars.filter(c=>!c.out)
   for(const a of pack)for(const b of pack)if(a.id<b.id&&!a.loop&&!b.loop)this.collide(a,b)
   pack.sort((a,b)=>b.i-a.i)
   this.position=pack.indexOf(p)+1;this.left=pack.length
   this.chase(pack,h)
   this.left=pack.length
   for(const c of pack)if(!c.player&&!c.passed&&p.i>c.i+3){c.passed=true;this.pop('DOUBLÉ !',25000)}
   if(pack[0].lap>=3||pack.length===1&&!this.cars.some(c=>c.flight>0))this.finish()
  }
  this.airborne=p.z>0||!!p.loop;this.slide=p.slide;this.speed=p.speed
 }
 draw(dt,now){
  const {g,pose,looping,ring,finishLine,floor}=circuit,canvas=g.canvas
  const size=max(1,min(innerWidth/560,innerHeight/340))
  const w=round(innerWidth/size),h=round(innerHeight/size)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;g.imageSmoothingEnabled=false}
  const ready=this.state==='ready',cam=this.cam,p=pose(this.player)
  const zoom=min(w/600,h/355)*cam.z*(ready&&w<h?1.26:1)
  g.save()
  const shake=matchMedia('(prefers-reduced-motion:reduce)').matches?0:this.shake
  g.translate(w/2+shake*sin(now*.11),h*(ready?(w<h?.42:.355):.5)+shake*cos(now*.13))
  g.scale(zoom,zoom);g.translate(-cam.x,-cam.y)
  g.fillStyle='#dd9259';g.fillRect(cam.x-w/zoom,cam.y-h/zoom,2*w/zoom,2*h/zoom)
  g.drawImage(floor,-500,-500*Y,floor.width,floor.height*Y)
  const showLoop=abs(cam.x-950)<w/zoom/2+250&&cam.y+h/zoom/2>448
  if(showLoop)looping(false)
  ring(false)
  const racers=this.cars.filter(c=>!c.out||c.flight>0)
  this.fx.ground(g,racers.map(c=>Object.assign(c.trail,project(c),{type:c.type,c:cos(c.a-PI/4),s:sin(c.a-PI/4),drifting:c.drifting&&!c.loop,vx:c.vx,vy:c.vy})))
  this.smoke=this.smoke.filter(bit=>this.time-bit.born<.38)
  for(const bit of this.smoke){
   const t=(this.time-bit.born)/.38,r=4+9*t
   g.globalAlpha=.78*(1-t);g.fillStyle=bit.hot?'#32ffff':'#e0deee'
   g.fillRect(bit.x-r,bit.y*Y-16*t-r,2*r,r*1.6)
  }
  g.globalAlpha=1
  for(const b of this.props)if(!b.broken){
   g.save();g.translate(b.x,b.y*Y);g.scale(1,Y);g.rotate(b.dir)
   g.fillStyle='#191932';g.fillRect(-18,-24,36,48)
   g.fillStyle='#c02f35';g.fillRect(-15,-21,30,42)
   g.fillStyle='#ff6342';g.fillRect(-15,-21,30,35)
   for(const x of [-11,2])for(const y of [-17,0]){
    g.fillStyle='#ab3031';g.fillRect(x,y,10,12)
    g.fillStyle='#ffe66d';g.fillRect(x,y-2,10,9)
   }
   g.restore()
  }
  for(const s of this.stars)if(s.lap!==this.player.lap){
   g.save();g.translate(s.x,s.y*Y-10+sin(now*.005+s.i)*4);g.scale(.8+.2*sin(now*.005+s.i),1)
   g.beginPath();for(let j=0;j<10;j++){const a=j*PI/5,R=j%2?7:15;g.lineTo(sin(a)*R,-cos(a)*R)}
   g.closePath();g.lineWidth=4;g.strokeStyle='#191932';g.stroke();g.fillStyle='#ffdf38';g.fill();g.restore()
  }
  for(const c of racers.sort((a,b)=>a.y-b.y)){
   const car=pose(c)
   g.save();g.translate(car.x,car.y*Y)
   if(c.loop){g.translate(0,-car.z);g.rotate(car.spin)}
   if(c.boost>0||c.player&&this.dash>0){
    g.save();g.scale(1,Y);g.rotate(car.a)
    for(const i of [-6,6]){
     g.fillStyle='#31dfff';g.fillRect(-c.l-26-10*sin(now*.08),i-3,36,6)
     g.fillStyle='#fff9ce';g.fillRect(-c.l-16,i-2,24,4)
    }
    g.restore()
   }
   g.scale(.86,1.05)
   drawCar(g,{...c,a:car.a-PI/4,z:c.loop?0:c.z})
   g.restore()
  }
  ring(true);finishLine(this.player,ready)
  if(showLoop)looping(true)
  this.fx.draw(g,dt)
  if(!this.player.out){
   g.save();g.translate(p.x,p.y*Y-p.z-40+sin(now*.006)*2)
   g.fillStyle='#191932';g.fillRect(-19,-18,38,16);g.fillStyle='#ffdf38';g.font='10px pixel';g.textAlign='center';g.fillText('TOI',0,-5)
   g.beginPath();g.moveTo(-7,1);g.lineTo(7,1);g.lineTo(0,9);g.fill();g.restore()
  }
  g.restore()
  if(!ready&&this.player.speed>1130&&!this.player.loop){
   const speed=clamp((this.player.speed-1130)/660,0,1)
   g.save();g.strokeStyle=this.player.boost>0?'#99ffff':'#fffbe8';g.globalAlpha=.54*speed
   g.lineWidth=1.5;g.beginPath()
   for(let j=0;j<28;j++){
    const a=2.4*j,k=.9+((now*.0018+j*.373)%1)*.52
    const x=w*.5*cos(a),y=h*.5*sin(a)
    g.moveTo(w/2+x*k,h/2+y*k);g.lineTo(w/2+x*(k+speed*.22),h/2+y*(k+speed*.22))
   }
   g.stroke();g.restore()
  }
  if(!ready){
   const portrait=w<h,scale=portrait?.041:.055
   g.save();g.translate(portrait||matchMedia("(pointer:coarse)").matches?w/2-1050*scale:14,h-(portrait?132:70));g.scale(scale,scale)
   g.beginPath();for(const q of circuit.line)g.lineTo(q.x,q.y*.76);g.closePath()
   g.strokeStyle='#191932de';g.lineWidth=87;g.stroke()
   g.strokeStyle='#fff5cb';g.lineWidth=28;g.stroke()
   for(const c of racers.filter(c=>!c.out).sort((a,b)=>b.id-a.id)){
    const q=circuit.at(c.i)
    g.beginPath();g.arc(q.x,q.y*.76,c.player?80:50,0,PI*2)
    g.fillStyle=c.player?'#ff3e37':colors[c.id];g.fill()
    g.strokeStyle=c.player?'white':'#191932';g.lineWidth=21;g.stroke()
   }
   g.restore()
  }
  if(this.danger){g.strokeStyle='#ff2447ae';g.lineWidth=15+8*sin(now*.023);g.strokeRect(0,0,w,h)}
 }
}
window.SalonRace=SalonRace
})()
