(()=>{
'use strict'
const $=s=>document.querySelector(s),field=$('#pitch'),ctx=field.getContext('2d')
const {abs,hypot,sin,cos,PI,min,max,round}=Math
const clip=(x,l,h)=>max(l,min(h,x)),dist=(p,q)=>hypot(q.x-p.x,q.y-p.y)
const W=960,H=550,M=H/2,goal=80,sy=.68
const ivory='#fffbe6',ink='#101833',sun='#ffdd31',sky='#43edff'
const keys=new Set(),stick={x:0,y:0}
let squad,ball,owner,me,receiver,charge=0,lock=0,remaining,score,phase,goalTime,celebrate,shake=0,elapsed=0
let cameraX=W/2,cameraY=M,zoom=1,ac,sound=true,ambience,flash=0
let sparks=[],trail=[],lastSide=0,manual=0
const dir=p=>p.team?-1:1,home=p=>p.team?W:0
const moving=()=>phase==='play'
function music(){
 if(!sound)return
 if(!ac){
  ac=new AudioContext()
  const b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=b.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(.75+.23*sin(i*PI*4/d.length))
  const n=ac.createBufferSource(),bp=ac.createBiquadFilter()
  ambience=ac.createGain();ambience.gain.value=.04
  bp.type='bandpass';bp.frequency.value=740;bp.Q.value=.85
  n.buffer=b;n.loop=true;n.connect(bp).connect(ambience).connect(ac.destination);n.start()
 }
 ac.resume().catch(()=>{})
}
function sfx(a,b,d,v=.12,type='sine',delay=0){
 if(!ac||!sound)return
 const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay
 o.type=type;o.frequency.value=a;o.frequency.exponentialRampToValueAtTime(b,t+d)
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)
}
function whistle(){sfx(1890,2110,.37,.09);sfx(1960,2080,.29,.07,'sine',.04)}
function boot(power){sfx(180,43,.18,.14+power*.22);sfx(650,86,.065,.09,'triangle')}
function setup(team){
 squad=[];receiver=null;charge=lock=manual=0;lastSide=team
 const rows=[[32,0],[203,-104],[203,104],[362,-174],[362,174],[458,0]]
 for(let side=0;side<2;side++)rows.forEach(([x,y],i)=>{
  if(i===5&&side!==team)x=366
  squad.push({team:side,i,x:side?W-x:x,y:M+y,vy:0,vx:0,dx:side?-1:1,dy:0,wait:0,tackle:0,kick:0,step:0,hold:0,save:0,stamina:1,read:.37+Math.random()*.52})
 })
 owner=squad[team*6+5];me=squad[5]
 ball={x:W/2,y:M,z:0,vx:0,vy:0,vz:0}
 sparks=[];trail=[]
}
function reset(){
 score=[0,0];remaining=90;phase='ready';setup(0)
 cameraX=W/2;cameraY=M;zoom=innerWidth>innerHeight?.77:1
 $('#intro').hidden=false;$('#overlay').hidden=true
}
function start(){music();phase='play';$('#intro').hidden=true;whistle()}
function stop(done){
 clearKeys()
 phase=done?'end':'paused'
 if(done){whistle();sfx(1820,1600,.6,.1,'sine',.36)}
 if(ambience)ambience.gain.value=0
 $('#overlay').hidden=false
 $('#panel h1').textContent=!done?'PAUSE':score[0]>score[1]?'VICTOIRE !':score[0]===score[1]?'MATCH NUL':'DÉFAITE'
 $('#result').textContent='AZUR　'+score.join(' – ')+'　RUBIS'
 $('#resume').textContent=done?'REJOUER':'REPRENDRE'
}
let beforePause
function pause(){
 if(phase==='end')return
 MenuSound.pause(phase!=='paused')
 if(phase==='paused'){
  $('#overlay').hidden=true;phase=beforePause
  music();return
 }
 beforePause=phase;stop(false)
}
function direction(){
 let x=stick.x+Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA')||keys.has('KeyQ'))
 let y=stick.y+Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW')||keys.has('KeyZ'))
 const n=hypot(x,y)
 return n>.16?[x/n,y/n]:[0,0]
}
function nearest(team,pt,exclude){
 let best,ds=Infinity
 for(const p of squad)if(p.team===team&&p.i&&p!==exclude){
  const d=dist(p,pt)+p.wait*130
  if(d<ds){ds=d;best=p}
 }
 return best
}
function pick(p,ai){
 let [x,y]=ai?[-1,0]:direction()
 if(!x&&!y)x=dir(p)
 let best,value=-Infinity
 for(const q of squad){
  if(q===p||q.team!==p.team||!q.i)continue
  const dx=q.x-p.x,dy=q.y-p.y,d=max(1,hypot(dx,dy))
  const open=min(140,dist(q,nearest(1-p.team,q)))
  const v=(dx*x+dy*y)/d*245-d*.24+open*(ai?1.32:.24)
  if(v>value){best=q;value=v}
 }
 return best
}
function send(p,target,speed,lift){
 const dx=target.x-ball.x,dy=target.y-ball.y,d=max(1,hypot(dx,dy))
 p.dx=dx/d;p.dy=dy/d;p.kick=.2;p.wait=.29
 owner=null;lastSide=p.team;lock=.075;ball.z=3;ball.vx=p.dx*speed;ball.vy=p.dy*speed;ball.vz=lift
 boot(speed/735);charge=0
}
function pass(p,lob=false){
 const q=pick(p,!!p.team),d=dist(q,p),speed=clip(410+d*.5,430,635)*(lob?.84:1)
 const t=d/speed
 receiver=q
 send(p,{x:q.x+clip(q.vx*t,-42,42),y:q.y+clip(q.vy*t,-45,45)},speed,lob?max(194,t*365):28)
 if(!p.team){me=q;manual=.86}
}
function shoot(p,power){
 const aim=direction()[1]
 const y=p.team?M+(Math.random()-.5)*140:M+clip(aim*69+(aim?0:(p.y<M?46:-46)),-72,72)
 const speed=500+power*324
 const flight=abs(W-home(p)-ball.x)/speed
 receiver=null
 send(p,{x:W-home(p),y},speed,min(102+power*90,flight*340+power*62))
 shake=2+power*3
}
function claim(p){
 if(p.wait>0)return
 if(owner&&owner!==p){owner.wait=.57;owner.kick=.13}
 owner=p;receiver=null;lastSide=p.team;p.hold=0;charge=0;lock=.16
 ball.vx=ball.vy=ball.z=ball.vz=0
 if(!p.team&&p.i){me=p;manual=0}
 if(p.team)manual=0
 if(p.i===0){p.save=.38;boot(.75);shake=3}
 else sfx(118,56,.09,.08)
}
function action(key){
 if(phase==='ready')start()
 if(!moving())return
 if(key==='KeyX'){
  if(me===owner)pass(me)
  else if(owner?.team!==0&&lastSide){me=nearest(0,ball,me);manual=1.5;sfx(540,880,.1)}
 }else if(key==='KeyV'&&owner===me)pass(me,true)
 else if(key==='KeyC'){
  if(me===owner)charge=.001
  else if(owner?.team!==0&&lastSide&&me.wait<=0&&me.tackle<=0){
   const d=max(1,dist(me,ball))
   me.dx=(ball.x-me.x)/d;me.dy=(ball.y-me.y)/d;me.tackle=.24;manual=.55
   sfx(114,40,.22,.11,'triangle')
  }
 }
}
function release(code){
 keys.delete(code)
 if(code==='KeyC'&&charge&&owner===me&&moving())shoot(me,charge)
}
function clearKeys(){
 keys.clear();stick.x=stick.y=charge=0
 $('#stick i').style.transform=''
 document.querySelectorAll('.down').forEach(e=>e.classList.remove('down'))
}
const aliases={Space:'KeyX',ShiftRight:'ShiftLeft'}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.key==='Enter'&&e.target.closest?.('button,a'))return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP'){pause();return}
 if(e.code==='Enter'){e.preventDefault();if(phase==='ready')start();else if(['paused','end'].includes(phase))$('#resume').click();return}
 const k=aliases[e.code]||e.code
 if(!/^(Arrow(Up|Down|Left|Right)|Key[QAZWSDXCV]|ShiftLeft)$/.test(k))return
 keys.add(k);action(k)
})
addEventListener('keyup',e=>release(aliases[e.code]||e.code))
window.addEventListener('blur',()=>{if(moving())pause();else clearKeys()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&moving())pause()})
$('#intro button').onclick=start;$('#pause').onclick=pause
$('#resume').onclick=()=>{if(phase==='end'){reset();start()}else pause()}
$('#audio').onclick=e=>{
 sound=!sound;MenuSound.setMuted(!sound)
 e.currentTarget.setAttribute('aria-pressed',String(sound));e.currentTarget.textContent=sound?'♫':'×'
 if(!sound)ac?.suspend();else music()
}
const joystick=$('#stick')
let pointer
function point(e){
 const b=joystick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
 const radius=b.width*.32,n=max(radius,hypot(x,y))
 stick.x=x/n;stick.y=y/n
 $('#stick i').style.transform='translate('+round(stick.x*radius)+'px,'+round(stick.y*radius)+'px)'
}
joystick.onpointerdown=e=>{
 if(phase==='ready')start()
 joystick.setPointerCapture(e.pointerId);pointer=e.pointerId;point(e)
}
joystick.onpointermove=e=>{if(pointer===e.pointerId)point(e)}
joystick.onlostpointercapture=()=>{pointer=null;stick.x=stick.y=0;$('#stick i').style.transform=''}
for(const b of document.querySelectorAll('#right button')){
 const k=b.dataset.key
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);b.classList.add('down');keys.add(k);action(k)}
 b.onlostpointercapture=()=>{b.classList.remove('down');release(k)}
}
function seek(p,x,y,speed){
 const d=max(1,hypot(x-p.x,y-p.y))
 return [(x-p.x)/d,(y-p.y)/d,min(speed,d*6)]
}
function ai(p,press){
 const sign=dir(p),x=sign>0?ball.x:W-ball.x
 if(!p.i){
  if(owner===p){
   if(p.hold>.56)pass(p)
   return [sign,0,0]
  }
  const threat=ball.vx*sign<-100
  const lead=threat?clip((p.x-ball.x)/ball.vx,0,.25)*p.read:0
  return seek(p,home(p)+sign*clip(x*.22,22,55),M+clip((ball.y-M)*(threat?.9:.56)+ball.vy*lead,-68,68),threat?245:112)
 }
 if(p===owner){
  const danger=nearest(0,p),gap=dist(p,danger)
  if(p.hold>.21&&p.i===5&&x<490&&gap<90)pass(p)
  else if(p.hold>.35&&x>W-238&&abs(p.y-M)<152)shoot(p,.34+Math.random()*.52)
  else if(p.hold>.65&&((gap<59&&p.hold>1.1)||p.hold>2.65))pass(p,gap<41)
  const dodge=gap<84?(danger.y>=p.y?-57:57):0
  return seek(p,p.x-112,M+(p.y-M)*.45+dodge,136)
 }
 if(!owner&&p===receiver)return seek(p,ball.x+ball.vx*.12,ball.y+ball.vy*.12,163)
 if(p.team&&owner?.team===0&&owner.i&&p.wait<=0&&p.tackle<=0&&dist(p,ball)<58&&p.x>ball.x+18&&Math.random()<.028){
  p.tackle=.2
  p.dx=(ball.x-p.x)/dist(p,ball);p.dy=(ball.y-p.y)/dist(p,ball)
 }
 if(p===press&&owner?.team!==p.team){
  const t=owner?.i===0?0:.1
  return seek(p,ball.x+(owner?.vx??ball.vx)*t,ball.y+(owner?.vy??ball.vy)*t,p.team?159:143)
 }
 const attacking=lastSide===p.team
 let tx=x*.54+(attacking?[0,5,5,306,306,375]:[0,-105,-105,92,92,204])[p.i]
 let ty=M+[0,-95,95,-165,165,0][p.i]+(ball.y-M)*.28
 if(!attacking&&p.i<=2){
  const q=squad[(1-p.team)*6+p.i+2]
  ty=ty*.62+q.y*.38
  if(p.team&&((ball.y<M)===(p.i===1))&&x<535){
   tx=x-96
   ty=ball.y+(M-ball.y)*.19
  }
 }
 if(attacking&&p.i>=3&&x>620)ty=M+(ty-M)*.61
 tx=clip(tx,p.i<=2?96:198,885)
 return seek(p,sign>0?tx:W-tx,clip(ty,35,H-35),122)
}
function step(dt){
 if(phase==='goal'){
  goalTime-=dt
  for(const s of sparks){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=172*dt}
  if(goalTime<=0){setup(1-celebrate);phase='play';whistle()}
  return
 }
 if(!moving())return
 remaining=max(0,remaining-dt)
 if(!remaining){stop(true);return}
 lock-=dt;manual-=dt
 if(charge&&owner===me)charge=min(1,charge+dt*1.64)
 const press=[nearest(0,ball),nearest(1,ball)]
 if(owner?.team!==0&&manual<=0&&me.tackle<=0&&dist(me,ball)>dist(press[0],ball)+73)me=press[0]
 if(!owner&&receiver?.team===0)me=receiver
 for(const p of squad){
  p.wait-=dt;p.kick-=dt;p.save-=dt
  if(p===owner)p.hold+=dt
  let dx,dy,speed
  if(p===me){
   [dx,dy]=direction()
   const sprint=keys.has('ShiftLeft')&&p.stamina>.03&&(dx||dy)
   p.stamina=clip(p.stamina+dt*(sprint?-.34:.14),0,1)
   speed=dx||dy?(sprint?202:157)*(owner===p?.94:1)*(charge?.7:1):0
   if(!speed&&!owner&&p===receiver)[dx,dy,speed]=seek(p,ball.x+ball.vx*.08,ball.y+ball.vy*.08,153)
  }else [dx,dy,speed]=ai(p,press[p.team])
  if(p.tackle>0){
   dx=p.dx;dy=p.dy;speed=329;p.tackle-=dt
   if(p.tackle<=0&&owner!==p)p.wait=.31
  }
  if(p.wait>0&&p.kick<=0)speed*=.32
  const k=1-Math.exp(-dt*(p.tackle>0?33:speed?14:19))
  p.vx+=(dx*speed-p.vx)*k;p.vy+=(dy*speed-p.vy)*k
  if(speed>16&&p.kick<=0){p.dx=dx;p.dy=dy}
  p.x=clip(p.x+p.vx*dt,9,W-9);p.y=clip(p.y+p.vy*dt,10,H-10)
  p.step+=hypot(p.vx,p.vy)*dt*.13
 }
 for(let i=0;i<squad.length;i++){
  const p=squad[i]
  for(let j=0;j<i;j++){
   const q=squad[j],d=dist(p,q)
   if(d<22&&d>.01){
    const dx=(p.x-q.x)/d*(22-d)*.5,dy=(p.y-q.y)/d*(22-d)*.5
    p.x=clip(p.x+dx,8,W-8);p.y=clip(p.y+dy,8,H-8);q.x=clip(q.x-dx,8,W-8);q.y=clip(q.y-dy,8,H-8)
   }
  }
 }
 if(owner){
  const d=owner.i?16+2*sin(owner.step):8
  ball.x=clip(owner.x+owner.dx*d,2,W-2);ball.y=clip(owner.y+owner.dy*d,2,H-2)
  ball.z=owner.i?abs(sin(owner.step))*2:13
  if(lock<=0&&owner.i){
   for(const p of squad){
    if(p.team===owner.team||p.wait>0)continue
    const radius=!p.i?24:p.tackle>0?34:p===me?13:14
    if(dist(p,ball)<radius){
     claim(p);break
    }
   }
  }
 }else{
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt
  ball.z+=ball.vz*dt;ball.vz-=720*dt
  if(ball.z<0){ball.z=0;ball.vz=abs(ball.vz)>56?-ball.vz*.42:0}
  const friction=Math.exp(-dt*(ball.z>1?.24:1.04))
  ball.vx*=friction;ball.vy*=friction
  if(ball.y<0||ball.y>H){ball.y=clip(ball.y,0,H);ball.vy*=-.72;boot(.35)}
  if(ball.x<0||ball.x>W){
   if(abs(ball.y-M)<goal-4&&ball.z<54){goalScored(ball.x>W?0:1);return}
   ball.x=clip(ball.x,0,W);ball.vx*=-.69;boot(.55)
  }
  if(lock<=0)for(const p of squad){
   if(p.wait>0||ball.z>(p.i?17:40))continue
   const radius=!p.i?25:p===receiver?23:p.tackle>0?30:14
   if(dist(p,ball)<radius){claim(p);break}
  }
 }
 if(!owner&&hypot(ball.vx,ball.vy)>340)trail.push({...ball})
 if(owner||hypot(ball.vx,ball.vy)<=340||trail.length>11)trail.shift()
}
function goalScored(side){
 score[side]++;phase='goal';goalTime=2;celebrate=side;shake=9;flash=.16;charge=0
 for(let j=0;j<110;j++)sparks.push({x:field.width*(j%2),y:field.height*.7,vx:(1-2*(j%2))*Math.random()*field.width*.66,vy:-Math.random()*370,c:[sky,sun,ivory,'#ff4968'][j%4]})
 ;[523,659,784,1046,784,1046].forEach((n,j)=>sfx(n,n*1.02,.37,.105,'triangle',j*.105))
}
// Fixed stadium layers; dynamic flags, footballers and ball share the same projection.
const turf=document.createElement('canvas'),margin=460,ph=round(H*sy)
turf.width=W+margin*2;turf.height=ph+2*margin
let c=turf.getContext('2d')
const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))}
function ellipse(x,y,w,h,color){
 c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fillStyle=color;c.fill()
}
function line(x,y,a,b,color,width=2){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
function label(t,x,y,size,color){
 c.fillStyle=color;c.font=size+'px bar, sans-serif';c.textAlign='center';c.fillText(t,x,y)
}
function stadium(){
 c=turf.getContext('2d');c.setTransform(1,0,0,1,margin,margin)
 let seed=8465
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const pick=a=>a[~~(rand()*a.length)]
 box(-margin,-margin,turf.width,turf.height,'#1c2151')
 for(let row=0;row<120;row++){
  const y=row*11-margin
  box(-margin,y+8,turf.width,3,'#101937')
  for(let x=-margin;x<W+margin;x+=9){
   if(x>-84&&x<W+84&&y>-50&&y<ph+50)continue
   if((x+margin)%234<21||rand()<.065)continue
   const j=x+rand()*2,k=y+rand()*3
   const shirt=pick([x<480?'#2592fd':'#fc4354',x<480?'#4155c6':'#b42853','#4e4b93','#ffde64','#f7eed1','#2c367c'])
   box(j,k,7,9,ink);box(j+1,k+3,5,5,shirt)
   box(j+2,k-1,4,4,pick(['#ffd890','#c67a6b','#ffad75']));box(j+1,k-2,5,2,ink)
   if(rand()<.34){box(j-1,k+1,2,5,shirt);box(j+6,k+1,2,5,shirt)}
  }
 }
 for(const y of [-167,-68,ph+53,ph+143]){
  box(-margin,y,turf.width,18,'#252654')
  box(-margin,y,turf.width,3,'#9b95c1')
  for(let x=-175;x<W+250;x+=133){
   const col=x<420?'#155dd1':'#dd2246'
   box(x,y+3,115,16,col);box(x,y+17,115,2,ivory)
   label(x<420?'★   ALLEZ AZUR   ★':'★   FORZA RUBIS   ★',x+57,y+15,13,ivory)
  }
 }
 box(-82,-45,W+164,ph+90,'#141632')
 box(-77,-40,W+154,ph+80,'#8077ab')
 box(-73,-36,W+146,ph+72,'#13775b')
 box(-56,-27,W+112,ph+54,'#2ba761')
 for(let x=-60;x<W+60;x+=60)box(x,-23,60,ph+46,x%120?'#35b86b':'#45c876')
 for(let i=0;i<32000;i++)box(rand()*(W+100)-50,rand()*(ph+44)-22,rand()*3+1,1,rand()<.5?'#b8ee7f33':'#00675829')
 for(let x=0;x<W;x+=60)for(let y=0;y<ph;y+=62)if((x/60+y/62)%2)box(x,y,60,62,'#d0ff9920')
 c.save();c.scale(1,sy);c.strokeStyle='#edffdb';c.lineWidth=3
 c.strokeRect(0,0,W,H)
 c.beginPath();c.arc(W/2,M,88,0,PI*2);c.stroke()
 line(W/2,0,W/2,H,'#edffdb',3);ellipse(W/2,M,4,4,ivory)
 for(const x of [0,W]){
  const d=x? -1:1
  c.strokeRect(x,M-170,157*d,340);c.strokeRect(x,M-95,59*d,190)
  ellipse(x+d*106,M,4,4,ivory)
  c.beginPath();c.arc(x+106*d,M,74,(x?PI:0)-.81,(x?PI:0)+.81);c.stroke()
 }
 c.restore()
 for(const x of [0,W])for(const y of [0,ph]){
  line(x,y,x,y-22,ivory);box(x,y-23,12,8,sun);box(x,y-16,9,2,'#ee6d35')
 }
 for(const y of [-46,ph+23]){
  for(let x=-70,i=0;x<W+66;x+=100,i++){
   const col=['#28294b','#285ef7','#ffc52a','#fa3b5f'][i%4]
   box(x,y,99,19,ink);box(x,y,98,16,col)
   label(['PIXEL CLUB','SUPER STRIKE','★ CRASH CLUB','NEON  / /  VICE'][i%4],x+49,y+13,14,i%4===2?ink:ivory)
  }
 }
 // Angular roof shadows, with gaps between the beams.
 c.beginPath();c.moveTo(-80,-25);c.lineTo(W+80,-25);c.lineTo(W+80,92);c.lineTo(-80,10);c.fillStyle='#15305939';c.fill()
 for(let x=-40;x<1100;x+=130)line(x,-26,x+102,34+x*.075,'#11265624',7)
 for(let i=0;i<18;i++){
  const x=70+i*48,y=-10
  ellipse(x,y,8,2,'#11304388');box(x-4,y-8,8,7,'#ffb935');box(x-3,y-13,6,6,'#ed9165')
  box(x-4,y-14,8,3,ink);box(x-3,y-10,6,4,ink);box(x,y-9,3,2,'#79dfee')
 }
 c=ctx
}
function net(x,front){
 const side=x?1:-1,y=(M-goal)*sy,h=goal*2*sy,z=44
 if(!front){
  box(x,y,side*40,h,'#13526488')
  box(x+side*40,y-z,side*2,h+z,ivory)
  for(let a=0;a<h+z;a+=6)line(x+side*41,y+a-z,x+side*33,y+a-z,'#ddffffb0',1)
  for(let a=0;a<h;a+=7)line(x+side*39,y+a-z,x+side*39,y+a,'#ffffffaa',1)
  for(let a=0;a<40;a+=6)line(x+side*a,y-z,x+side*a,y,ivory,1)
  line(x,y-z,x,y,ivory,4)
 }else{
  box(x,y-z,side*40,h,'#c8eeff20')
  for(let a=0;a<h;a+=7)line(x,y+a-z,x+side*40,y+a-z,'#f1ffff94',1)
  for(let a=0;a<=40;a+=7){
   line(x+side*a,y-z,x+side*a,y+h-z,'#ffffff8a',1)
   line(x+side*a,y+h-z,x+side*a,y+h,'#d6eeffaa',1)
  }
  for(let a=0;a<=z;a+=7)line(x,y+h-a,x+side*40,y+h-a,'#ffffffaa',1)
  line(x,y-z,x,y+h-z,ink,6);line(x,y-z,x,y+h-z,ivory,4)
  line(x,y+h-z,x,y+h,ivory,4)
  line(x,y-z,x+side*41,y-z,ivory);line(x,y+h-z,x+side*41,y+h-z,ivory)
 }
}
function runner(p){
 const x=round(p.x),y=round(p.y*sy)
 const kit=p.i?(p.team?['#ea274e','#932042','#ff846e']:['#155af3','#223a9b','#53cfff']):['#ffd932','#d56324','#fff393']
 const skin=['#ffae72','#bb664a','#ffcb88','#e58b60','#aa5441','#ffb46e'][p.i]
 const hair=[ink,'#391f38','#87391f',ink,'#ffb832',ink][p.i]
 const speed=min(1,hypot(p.vx,p.vy)/104),run=sin(p.step)*speed,side=abs(p.dx)>.15?Math.sign(p.dx):dir(p)
 const slide=p.tackle>0||p.save>0
 ellipse(x+4,y,14,4,'#102e4777')
 if(p===me){
  c.strokeStyle=sun;c.lineWidth=1.6;c.beginPath();c.ellipse(x,y,16,6,0,0,PI*2);c.stroke()
 }
 if(p.tackle>0||p.kick>.09){
  for(let i=0;i<6;i++)box(x-side*(8+i*3),y-2-round(4*sin(i*8+elapsed*30)),3,2,i%2?ivory:'#87e778')
 }
 c.save();c.translate(x,y);c.scale(side,1)
 if(slide){c.rotate(-.8);c.translate(-5,0)}
 const stride=p.kick>0?10:round(run*6)
 for(const sign of [-1,1]){
  const u=sign*3,v=u+stride*sign,k=-2-round(max(0,-sign*run)*5)-(p.kick>0&&sign===1?6:0)
  line(u,-15,v,k,ink,7);line(u,-15,v,k,skin,4)
  line((u+v)*.5,-8,v,k,ivory,4);box(v-3,k-1,9,4,ink);box(v,k-1,5,2,p.team?sun:sky)
 }
 const bob=round(abs(run)*2)
 c.translate(0,-bob)
 for(const sign of [-1,1]){
  const u=sign*7,v=sign*9-round(run*5)*sign
  line(u,-23,v,-14,ink,6);line(u,-23,v,-14,skin,4)
  box(v-2,-16,4,4,p.i?skin:ivory)
 }
 box(-8,-18,16,6,ink);box(-6,-17,12,3,p.team?'#2a2440':ivory)
 box(-8,-27,16,12,ink);box(-10,-25,20,6,ink);box(-8,-24,16,4,kit[2])
 box(-6,-26,13,10,kit[1]);box(-4,-25,10,7,kit[0]);box(4,-25,2,5,kit[2]);box(-1,-23,2,5,ivory);box(2,-23,2,5,ivory)
 // Three-tone faces, brows and individual hair silhouettes.
 box(-9,-38,18,12,ink);box(-7,-41,14,17,ink);box(-6,-36,14,9,skin);box(-4,-29,11,3,skin)
 box(-7,-35,3,8,'#9d4342');box(6,-35,2,6,'#ffd392')
 if(p.dy<-.65){box(-8,-37,16,9,hair);box(-7,-30,10,3,hair)}
 else{
  box(-1,-33,3,4,ivory);box(1,-33,2,4,ink);box(6,-33,2,4,ink)
  box(-3,-35,5,2,ink);box(6,-35,2,2,ink);box(3,-28,3,1,ink)
 }
 box(-8,-39,16,4,hair);box(-6,-41,11,4,hair);box(-8,-37,4,5,hair)
 if(p.i%2){box(-10,-42,5,5,hair);box(-3,-44,4,6,hair);box(5,-42,6,5,hair)}
 box(-5,-39,7,2,'#ffffff38');box(-7,-37,3,1,'#ffffff38')
 c.restore()
 if(p===me){
  const u=y-55+round(sin(elapsed*6)*2)
  for(let i=0;i<10;i++)box(x-10+i,u+i,21-2*i,1,ink)
  for(let i=0;i<7;i++)box(x-7+i,u+i+1,15-i*2,1,sun)
  if(charge||p.stamina<.99){
   box(x-17,y+6,34,6,ink);box(x-15,y+8,30*(charge||p.stamina),2,charge>.8?'#ff3e47':charge?sun:sky)
  }
 }
}
function sphere(){
 const x=round(ball.x),y=round(ball.y*sy),v=round(y-5-ball.z*.8)
 ellipse(x+2,y,7,2.7,'#14354aa6')
 for(let i=0;i<trail.length;i++){
  const p=trail[i];c.globalAlpha=.6*i/trail.length;ellipse(p.x,p.y*sy-5-p.z*.8,i*.42,i*.42,ivory)
 }
 c.globalAlpha=1
 ellipse(x,v,7,7,ink);ellipse(x,v,5.7,5.7,ivory)
 box(x-2+round(sin(ball.x*.2)),v-2,4,4,ink);box(x-4,v-5,3,2,ink);box(x+3,v+2,3,2,ink);box(x-5,v+3,3,2,ink)
}
function radar(w,h){
 const sw=124,sh=54,x=(w-sw)/2,y=h-sh-11
 if(phase==='ready'||w<380||h<290||matchMedia('(pointer:coarse)').matches&&w<545)return
 box(x,y,sw,sh,'#0e203bbf');c.strokeStyle='#edffeb99';c.lineWidth=1;c.strokeRect(x,y,sw,sh)
 line(x+sw/2,y,x+sw/2,y+sh,'#ffffff55',1)
 for(const p of squad)box(x+p.x/W*sw-2,y+p.y/H*sh-2,4,4,p===me?sun:p.team?'#ff4860':sky)
 ellipse(x+ball.x/W*sw,y+ball.y/H*sh,2.4,2.4,ivory)
}
function resize(){
 const w=field.clientWidth,h=field.clientHeight
 const scale=max(w/942,h/790,min(w/785,h/494))
 field.width=round(w/scale);field.height=round(h/scale)
}
function draw(dt){
 const w=field.width,h=field.height,portrait=w<h
 const z=phase==='goal'?1.31:(phase==='ready'||phase==='paused'&&beforePause==='ready')&&!portrait?.77:1-clip(hypot(ball.vx,ball.vy)/3800,0,.14)
 zoom+=(z-zoom)*min(1,dt*4)
 const ww=w/zoom,hh=h/zoom
 const follow=portrait?.96:.74
 const aim=ball.x+clip((owner?.vx??ball.vx)*.21,-84,84)
 const tx=ww>=W+220?W/2:clip((aim-W/2)*follow+W/2,ww/2-110,W-ww/2+110)
 const ty=M+(ball.y-M)*(portrait?.32:.58)
 cameraX+=(tx-cameraX)*(1-Math.exp(-dt*7))
 cameraY+=(ty-cameraY)*(1-Math.exp(-dt*6))
 cameraX=clip(cameraX,ball.x-ww*.39,ball.x+ww*.39)
 shake=max(0,shake-18*dt);flash=max(0,flash-dt)
 c.save();c.imageSmoothingEnabled=false
 c.translate(round(w/2+shake*sin(elapsed*92)),round(h*(portrait?.465:.5)+shake*cos(elapsed*104)))
 c.scale(zoom,zoom);c.translate(-round(cameraX),-round(cameraY*sy))
 c.drawImage(turf,-margin,-margin)
 for(let j=0;j<20;j++){
  const x=j*52,y=-60-(j%3)*16
  const k=sin(elapsed*3+j)*5
  line(x,y,x+k,y-28,ivory,2)
  for(let i=0;i<24;i++){
   const oy=y-28+sin(i*.28+elapsed*5)*2
   box(x+k+i,oy,1,14,x<480?'#1572ff':'#fa304b');box(x+k+i,oy+6,1,3,ivory)
  }
 }
 for(const x of [0,W])net(x,false)
 for(const p of [...squad].sort((a,b)=>a.y-b.y))runner(p)
 sphere()
 for(const x of [0,W])net(x,true)
 c.restore()
 if(flash)box(0,0,w,h,'#fff5b74d')
 if(phase==='goal')for(const s of sparks)box(s.x,s.y,4,6,s.c)
 radar(w,h)
 const seconds=Math.ceil(remaining),stamp=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 const set=(s,v)=>{const el=$(s);if(el.textContent!==v)el.textContent=v}
 set('#clock',stamp);set('#board strong',score.join(' – '))
 const defend=owner?.team!==0&&lastSide===1
 set('[data-key=KeyX]',defend?'CHANGER':'PASSE');set('[data-key=KeyC]',defend?'TACLE':'TIR')
 $('#callout').hidden=phase!=='goal'
 if(phase==='goal')set('#callout',celebrate?'BUT RUBIS !':'BUUUUT !')
 $('#controls').hidden=phase!=='ready'
 if(ambience)ambience.gain.setTargetAtTime(phase==='goal'?.48:moving()?.053+.045*abs(ball.x-480)/480:0,ac.currentTime,.15)
}
let previous=performance.now(),acc=0
function frame(now){
 const dt=clip((now-previous)/1000,0,.08);previous=now;acc+=dt;elapsed+=dt
 while(acc>=1/120){step(1/120);acc-=1/120}
 draw(dt);requestAnimationFrame(frame)
}
reset();resize();stadium();document.fonts.ready.then(stadium)
addEventListener('resize',resize)
requestAnimationFrame(frame)
})()
