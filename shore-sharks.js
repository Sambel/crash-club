// Playful reef sharks. Polar motion follows the very same coastline the
// pilot walks on. Only the drawing compresses distances along the Y axis.
function createSharks(c,note){
 const {sin,cos,hypot,atan2,PI,min,max,abs,round}=Math
 const {oval,path,line,box,star}=Lagoon
 const ink='#192341',white='#fffee3',foam='#aaffff',gold='#ffd541'
 const mallet={x:85,y:156},range=61,jetty=atan2(.8,.6)
 const wrap=a=>atan2(sin(a),cos(a))
 let school=[],rim,armed,hits,swing,pickup,angle,near,impact
 function enter(coast=()=>218){
  rim=coast;armed=false;hits=swing=pickup=angle=0;near=impact=null
  school=Array.from({length:5},(_,i)=>({
   a:1.26+i*PI*.4,dir:i%2?1:-1,offset:23,kick:0,flight:0,phase:i*4.3,
   x:0,y:0,face:i%2?-1:1
  }))
  for(const s of school)place(s)
 }
 function place(s){
  const r=rim(s.a)+s.offset+s.kick
  s.x=r*cos(s.a);s.y=r*sin(s.a)
 }
 function closest(p){
  let target=null,best=range
  for(const s of school){
   if(s.flight>0)continue
   const d=hypot(s.x-p.x,s.y-p.y)
   if(d<best){best=d;target=s}
  }
  return target
 }
 function update(p,dt,t){
  swing=max(0,swing-dt);pickup=max(0,pickup-dt)
  if(impact){
   impact.age+=dt
   if(impact.age>1.18)impact=null
  }
  if(!armed&&hypot(p.x-mallet.x,p.y-mallet.y)<19){
   armed=true;pickup=.8
   for(const [i,f] of [392,523,784].entries())note(f,f*1.1,.19,.12,'triangle',i*.085)
  }
  const a=atan2(p.y,p.x),shore=armed&&hypot(p.x,p.y)>rim(a)-65
  for(const s of school){
   const prev=s.x,delta=wrap(a-s.a)
   const curious=shore&&abs(delta)<.84&&s.flight===0
   if(s.flight>0){
    s.flight=max(0,s.flight-dt*.72)
    s.kick=105*sin((1-s.flight)*PI*.70)
    s.a+=s.dir*.23*dt
    if(!s.flight)note(700,90,.32,.11,'noise')
   }else if(curious){
    // Leave the boardwalk clear. Pause beside it within striking distance.
    const side=wrap(a-jetty)
    const target=abs(side)<.16?jetty+(wrap(s.a-jetty)<0?-.16:.16):a
    s.a+=max(-.48,min(.48,wrap(target-s.a)*2.8))*dt
   }else s.a+=s.dir*dt*(.24+.04*sin(t+s.phase))
   if(!s.flight)s.kick*=Math.exp(-dt*1.6)
   const bob=sin(t*2.5+s.phase)
   s.offset+=((curious?16+3*bob:31+10*bob)-s.offset)*(1-Math.exp(-dt*3))
   place(s)
   if(abs(s.x-prev)>dt*4)s.face=s.x>prev?1:-1
  }
  near=armed?closest(p):null
 }
 function strike(p){
  if(!armed||swing>0)return false
  const s=closest(p)
  angle=s?atan2((s.y-p.y)*.57+14,s.x-p.x):p.face===1?0:PI
  swing=.34
  note(850,190,.13,.06,'noise')
  if(!s)return false
  near=null;hits++
  impact={x:s.x,y:s.y*.57,age:0}
  s.flight=1;s.dir*=-1
  note(380,89,.18,.22,'triangle')
  note(1150,210,.31,.16,'noise')
  note(580,1160,.25,.12,'sine',.055)
  return true
 }
 function draw(t){
  for(const s of school){
   const x=s.x,y=s.y*.57,f=s.flight,leap=max(0,sin((1-f)*PI*1.65))
   const tail=sin(t*9+s.phase)*3
   oval(c,x,y,18,5,'#11457265')
   if(s===near){
    oval(c,x,y,21,6,'#ffe46575')
    star(c,x,y-24+sin(t*6)*2,4,gold)
   }
   c.save();c.translate(round(x),round(y-3-leap*41))
   c.scale(s.face,1)
   if(leap>0)c.rotate((1-f)*PI*3.3)
   path(c,ink,-10,0,-20,-7+tail,-18,0,-21,6+tail,-11,3)
   path(c,'#599bd7',-12,1,-18,-4+tail,-16,1,-18,4+tail)
   path(c,ink,-7,-3,-9,-14,-4,-12,4,-4)
   path(c,'#4084c0',-6,-4,-7,-12,-4,-10,2,-4)
   oval(c,1,0,15,7,ink);oval(c,1,0,14,6,'#4e89cf')
   oval(c,3,-2,11,4,'#80c9f1')
   oval(c,4,3,11,3,white)
   box(c,7,-4,4,4,ink);box(c,8,-4,1,1,'white')
   line(c,9,1,15,1,ink);box(c,11,2,2,1,white)
   path(c,ink,1,0,-7,0,-10,7,-4,5)
   path(c,'#3763aa',-2,1,-6,1,-8,5)
   if(!leap){
    line(c,-21,3,17,3,foam,2)
    line(c,-14,5,7,5,white)
    for(let i=0;i<4;i++)box(c,-15-i*4,2+sin(t*6+i)*3,3,1,foam)
   }
   c.restore()
   if(f>0&&f<.39){
    const u=f/.39
    for(let i=0;i<9;i++)box(c,x+(i-4)*6*(1-u),y-abs(sin(i*3.7))*sin(u*PI)*18,3,3,foam)
   }
  }
 }
 function hammer(x,y,a,k){
  c.save();c.translate(round(x),round(y));c.rotate(a);c.scale(k,k)
  box(c,-2,-3,21,6,ink);box(c,-1,-2,18,4,'#28bfff');box(c,0,-2,14,1,foam)
  box(c,12,-10,13,20,ink);box(c,13,-9,11,18,'#df294c')
  box(c,13,-8,8,15,'#ff6846');box(c,14,-7,2,12,'#ffc081')
  for(const end of [-9,6]){
   box(c,11,end-1,15,5,ink);box(c,12,end,13,3,gold);box(c,13,end,7,1,white)
  }
  star(c,19,0,3,white);c.restore()
 }
 function overlay(p,t){
  if(!armed){
   const x=mallet.x,y=mallet.y*.57
   oval(c,x,y-5,13,4,'#7c3d3f60')
   hammer(x-4,y-8+2*sin(t*4),-1.27,1)
   star(c,x+12,y-31,3+sin(t*5)*2,white)
   return
  }
  const x=p.x,y=p.y*.57-17,f=swing/.34
  const dir=f?Math.sign(cos(angle))||1:p.face
  const progress=sin((1-f)**.55*PI)
  const rest=dir>0?-.95:-PI+.95
  const a=rest+wrap(angle-rest)*progress
  const reach=impact?min(48,hypot(impact.x-x,impact.y-y)):24
  hammer(x+dir*7+cos(a)*(reach-17)*progress,y+sin(a)*(reach-17)*progress,a,.8+.36*progress)
  if(pickup>0)for(let i=0;i<8;i++){
   const r=(1-pickup)*26
   star(c,x+cos(i*PI/4)*r,y-8+sin(i*PI/4)*r,3*pickup,gold)
  }
  if(!impact)return
  const u=impact.age
  c.save();c.translate(impact.x,impact.y)
  for(let i=0;i<17;i++){
   const q=u*(1.3+(i%4)*.3)
   if(q<1){
    const px=cos(i*2.4)*q*37,py=sin(i*2.4)*q*15-4*q*(1-q)*(12+i%5*5)
    if(i%4===0)star(c,px,py,4*(1-q),gold)
    else box(c,px,py,3,4,i%2?white:foam)
   }
  }
  c.globalAlpha=min(1,(1.18-u)*3)
  c.translate(0,-22-min(1,u*2)*22);c.rotate(-.16)
  c.font='italic 18px bar';c.textAlign='center';c.lineWidth=3
  c.strokeStyle=ink;c.strokeText('POUF !',0,0);c.fillStyle=gold;c.fillText('POUF !',0,0)
  c.restore()
 }
 return {enter,update,draw,overlay,strike,get armed(){return armed},
  get hint(){return !armed?'Ramasse le maillet':impact?'Plouf ! ×'+hits:near?'À portée !':'Approche du bord'}}
}
