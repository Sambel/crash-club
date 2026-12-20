// Splash World. Longitudinal distances are measured along the flume.
const slidePlaces=['Côte d’Azur','Égypte','Alpes suisses','Tokyo','Bali','Mexique','Islande','Brésil']
const slideGates=[215,1100],bombDelay=1.35,bombRadius=100
// Land within the 231 pixels visible ahead of the rider in landscape.
const colaFlight=.72,colaReach=160,fizzDuration=.52
function slideRun(effect){
 const length=1800,finish=length*slidePlaces.length
 const s={d:0,x:0,v:0,speed:162,boost:0,cool:0,score:0,zone:0,objects:[],cans:[],bomb:null,reload:0,flight:0,landed:false,finish,length}
 for(let i=0;i<slidePlaces.length;i++){
  const sign=i%2?-1:1
  const add=(kind,d,x)=>s.objects.push({kind,d:i*length+d,x:x*sign})
  for(let n=0;n<4;n++)add('star',100+n*44,n*15)
  add('ball',390,38);add('turbo',525,-24)
  add('star',650,0);add('star',710,0)
  for(let n=0;n<3;n++)add('star',810+42*n,-18-n*15)
  add('ball',990,-38)
  add('turbo',1220,36)
  for(let n=0;n<3;n++)add('star',1290+45*n,42-16*n)
  // Two beach balls flank a line of stars. A water bomb can clear all five.
  for(const side of [-1,1])add('ball',1540+side*22,side*52)
  for(let n=0;n<3;n++)add('star',1500+40*n,0)
  add('turbo',1690,i%3===0?0:-38)
 }
 function waterBomb(dt,launch){
  s.reload=Math.max(0,s.reload-dt)
  if(launch&&!s.reload&&!s.flight&&s.d<finish-16){
   s.reload=bombDelay
   s.bomb={age:0,x:s.x,d:s.d}
   effect('lob',s)
  }
  const b=s.bomb
  if(!b)return
  b.age+=dt
  const f=Math.min(1,b.age/.43)
  b.d=Math.min(finish,s.d+112*f)
  if(f<1&&s.d<finish)return
  let points=0
  for(const o of s.objects){
   if(o.gone||o.kind==='turbo'||Math.hypot(o.x-b.x,o.d-b.d)>bombRadius)continue
   o.gone=true
   points+=o.kind==='ball'?500:100
  }
  s.score+=points
  s.bomb=null
  effect('burst',b,points)
 }
 function step(dt,axis,fire,bomb){
  if(s.landed)return
  s.v+=(axis*205-s.v)*(1-Math.exp(-dt*12))
  s.x+=s.v*dt
  if(Math.abs(s.x)>64){s.x=Math.sign(s.x)*64;s.v*=-.23}
  if(s.d>=finish){
   s.flight+=dt
   s.d=finish+315*Math.min(1,s.flight/1.65)
   if(s.flight>=1.65){
    s.landed=true
    const points=Math.abs(s.x)<23?3000:1000
    s.score+=points;effect('splash',s,points)
   }
   return
  }
  s.boost=Math.max(0,s.boost-dt)
  s.speed+=((s.boost?410:220+s.zone*12)-s.speed)*(1-Math.exp(-dt*4))
  s.d=Math.min(finish,s.d+s.speed*dt)
  const zone=Math.min(slidePlaces.length-1,Math.floor(s.d/length))
  if(zone!==s.zone){s.zone=zone;effect('zone',s)}
  waterBomb(dt,bomb)
  s.cool-=dt
  if(fire&&s.cool<=0&&s.d<finish){
   s.cans.push({x:s.x,d:s.d,age:0})
   s.cool=.31;effect('throw',s)
  }
  s.cans=s.cans.filter(a=>{
   a.age+=dt
   a.d=Math.min(finish,s.d+colaReach*Math.min(1,a.age/colaFlight))
   const target=s.objects.find(o=>o.kind==='ball'&&!o.gone&&o.d>a.d-15&&o.d<a.d+210&&Math.abs(o.x-a.x)<44)
   if(target){
    a.x+=(target.x-a.x)*dt*10
    if(Math.abs(target.d-a.d)<16&&Math.abs(target.x-a.x)<24){
     target.gone=true;s.score+=500;effect('pop',target,500)
     effect('fizz',target)
     return false
    }
   }
   if(a.age<colaFlight&&a.d<finish)return true
   effect('fizz',a)
   return false
  })
  for(const o of s.objects){
   if(o.gone||Math.abs(s.d-o.d)>14||Math.abs(o.x-s.x)>(o.kind==='star'?23:31))continue
   o.gone=true
   if(o.kind==='turbo')s.boost=1.1
   if(o.kind==='ball'){s.speed=91;s.boost=0;s.v=-Math.sign(o.x)*260}
   const points=o.kind==='star'?100:o.kind==='turbo'?200:0
   s.score+=points;effect(o.kind,o,points)
  }
  if(s.d===finish)effect('jump',s)
 }
 return {s,step}
}

;(()=>{
const $=s=>document.querySelector(s),cv=$('#lagoon'),c=cv.getContext('2d')
const {round,sin,cos,min,max,PI,abs}=Math
const white='#fffde3',ink='#192149',gold='#ffdc29'
const places=slidePlaces
const audio=createSlideSound(),keys=new Set()
const fizz=[]
let w,h,t=0,state='title',run=slideRun(effect),s=run.s,muted=false,burst=[],tag='',timer=0,end=0,flash=0,queued=false,bombQueued=false,ripple=null
function resize(){
 const k=min(innerWidth/326,innerHeight/340)
 cv.width=w=round(innerWidth/k);cv.height=h=round(innerHeight/k)
 c.imageSmoothingEnabled=false
}
resize();addEventListener('resize',resize)
function box(x,y,a,b,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(a),round(b))}
function oval(x,y,a,b,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,PI*2);c.fill()}
function poly(col,...p){c.fillStyle=col;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(round(p[i]),round(p[i+1]));c.closePath();c.fill()}
function text(str,x,y,size,color=white){
 c.font='italic '+size+'px bar,sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=4;c.strokeStyle=ink
 c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y)
}
function effect(kind,o,points){
 audio.event(kind)
 if(kind==='throw'||kind==='lob')return
 if(kind==='fizz'){
  fizz.push({x:o.x,d:o.d,age:0,spin:Math.random()*PI})
  return
 }
 if(kind==='burst'){
  ripple={x:o.x,d:o.d,age:0}
  tag=points?'PLOUF ! +'+points:'PLOUF !';timer=.7
  for(let i=0;i<68;i++){
   const a=i*2.4,speed=85+Math.random()*165
   burst.push({x:o.x,d:o.d,vx:cos(a)*speed,vz:sin(a)*speed,vy:85+Math.random()*130,
    age:0,col:[white,'#23bcff','#baffff','#8162ff',gold][i%5]})
  }
  return
 }
 if(kind==='zone'){flash=.44;tag=places[s.zone];timer=1.1;return}
 const big=kind==='splash'
 if(big)end=0
 tag=({turbo:'TURBO !',jump:'VISE LE CENTRE !',pop:'POP !',ball:'BOÏNG !',splash:'SPLAAASH !'})[kind]||''
 if(points)tag+=(tag?' +':'+')+points
 timer=big?1.5:kind==='jump'?1:.58
 for(let i=0;i<(big?200:17);i++){
  const a=i*2.39,f=Math.random()
  burst.push({x:o.x,d:o.d,vx:cos(a)*(big?260:86)*f,vz:sin(a)*(big?150:60)*f,
   vy:(big?330:125)*(.4+.6*Math.random()),age:0,col:(big?[white,'#8effff','#16cfff']: [gold,white,'#ff4965'])[i%3]})
 }
}
let room=null,visitNext=false
const roomScale=()=>min(w/326,(h-100)/240)
const furniture=[[24,75,66,54],[105,108,38,34],[222,50,73,43],[212,147,65,41],[28,188,23,20]]
function canWalk(x,y){
 return x>=14&&x<=306&&y<=225&&(y>=42||abs(x-160)<18)&&
  !furniture.some(([u,v,a,b])=>x>u-6&&x<u+a+6&&y>v-3&&y<v+b+4)
}
function walkRoom(dt,dx){
 const p=room
 let dy=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyZ')||keys.has('KeyW'))
 if(dx||dy)p.target=null
 if(p.target){
  dx=p.target.x-p.x;dy=p.target.y-p.y
  if(Math.hypot(dx,dy)<2){p.target=null;dx=dy=0}
 }
 const n=max(1,Math.hypot(dx,dy))
 p.dx=dx/n;p.dy=dy/n
 const x=p.x+p.dx*dt*105,y=p.y+p.dy*dt*105
 if(canWalk(x,p.y))p.x=x
 if(canWalk(p.x,y))p.y=y
 for(const a of p.loot)if(!a.taken&&Math.hypot(p.x-a.x,p.y-a.y)<17){
  a.taken=true;s.score+=250;audio.event('star')
 }
 if(p.y<33){
  room=null;flash=.32;keys.clear();audio.event('turbo');s.boost=.66;ui()
 }
}
cv.onpointerdown=e=>{
 if(!room||state!=='live')return
 cv.setPointerCapture(e.pointerId);aim(e)
}
function aim(e){
 const k=roomScale()
 room.target={x:160+(e.clientX/innerWidth-.5)*w/k,y:120+(e.clientY/innerHeight-.5)*h/k}
}
cv.onpointermove=e=>{if(room&&cv.hasPointerCapture(e.pointerId)&&state==='live')aim(e)}
function drawRoom(){
 const p=room,k=roomScale()
 box(0,0,w,h,'#10173ca8')
 c.save();c.translate(round(w/2-160*k),round(h/2-120*k));c.scale(k,k)
 slideRoom(c,s.zone,t)
 for(const a of p.loot)if(!a.taken){
  oval(a.x,a.y,9,3,'#62336c66')
  slideCan(c,a.x,a.y-11+2*sin(4*t+a.x),1.1,.14)
 }
 if(p.target)oval(p.target.x,p.target.y,4,2,white)
 slideWalker(c,p.x,p.y,p.dx,p.dy,t)
 text('↑ SORTIE',160,17+sin(t*5)*2,14,gold)
 c.restore()
}
function ui(){
 const active=state==='live'
 $('#controls').hidden=$('#pause').hidden=!active
 $('#controls').classList.toggle('walking',!!room)
 $('#controls span').textContent=room?'Flèches pour marcher · Sors par la porte du haut':'← → Glisser · ESPACE Cola · B Bombe à eau · ÉCHAP Pause'
 $('#dash').hidden=state==='title'
 $('#panel').hidden=active
 if(!active&&state!=='title'){
  const paused=state==='pause'
  $('h1').innerHTML=paused?'PETITE<b>PAUSE</b>':'MÉGA<b>SPLASH !</b>'
  $('#hint').innerHTML=paused&&room?'Explore la maison avec les flèches. Sors par la porte du haut.':paused?'← → Glisser · Espace pour le cola · B pour une bombe à eau<br>Éclate les ballons et attrape les étoiles !':s.score+' PTS · Record '+record+' PTS<br>'+places.length+' pays traversés !'
  $('#go').textContent=paused?'REPRENDRE':'REJOUER'
 }
}
let record=0
try{record=Number(localStorage.splashBest)||0}catch{}
function go(){
 if(state==='live')return
 if(state==='pause'){audio.pause(false);MenuSound.pause(false)}
 else{room=null;visitNext=false;run=slideRun(effect);s=run.s;t=end=timer=flash=0;burst=[];fizz.length=0;ripple=null;audio.start();MenuSound.play('open')}
 keys.clear();queued=bombQueued=false;state='live';ui()
}
function pause(){
 if(state==='pause'){go();return}
 if(state!=='live')return
 state='pause';keys.clear();audio.pause(true);MenuSound.pause(true);ui()
}
$('#pause').onclick=pause;$('#go').onclick=go
$('#sound').onclick=e=>{muted=!muted;MenuSound.setMuted(muted);audio.mute(muted);e.currentTarget.textContent=muted?'MUET':'SON'}
onkeydown=e=>{
 if(e.code==='Escape'){if(!e.repeat)pause();return}
 if(e.target.closest?.('nav')&&e.code==='Enter')return
 if(['Space','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
 if(state!=='live'){if(!e.repeat&&['Space','Enter'].includes(e.code))go();return}
 if(e.code==='KeyE'&&!e.repeat&&!room)visitNext=!visitNext
 if(e.code==='Space'&&!e.repeat&&!room)queued=true
 if(e.code==='KeyB'&&!e.repeat&&!room)bombQueued=true
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{if(state==='live')pause()}
for(const [id,key] of [['left','ArrowLeft'],['right','ArrowRight'],['up','ArrowUp'],['down','ArrowDown'],['fire','Space'],['bomb','KeyB']]){
 const b=$('#'+id)
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(key);if(key==='Space')queued=true;if(key==='KeyB')bombQueued=true}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>keys.delete(key)
}
$('#enter').onclick=()=>{visitNext=!visitNext;MenuSound.play('toggle',visitNext?1:-1)}
function update(dt){
 if(state==='pause'||state==='done')return
 t+=dt
 if(state==='title')return
 const axis=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA')||keys.has('KeyQ'))
 if(room){walkRoom(dt,axis);return}
 for(const splash of fizz)splash.age+=dt
 while(fizz.length&&fizz[0].age>fizzDuration)fizz.shift()
 const prev=s.d
 run.step(dt,axis,queued||keys.has('Space'),bombQueued||keys.has('KeyB'))
 queued=bombQueued=false
 if(ripple&&(ripple.age+=dt)>.48)ripple=null
 for(const offset of slideGates){
  const gate=s.zone*s.length+offset
  if(prev<gate&&s.d>=gate&&(gate===215||visitNext)){
   room={x:160,y:211,dx:0,dy:0,loot:[{x:67,y:161},{x:184,y:82},{x:279,y:122}]}
   visitNext=false;burst=[];s.bomb=null;s.reload=0;ripple=null;s.v=0;timer=0;audio.event('zone');ui()
  }
 }
 timer-=dt;flash-=dt
 for(const q of burst)q.age+=dt
 burst=burst.filter(q=>q.age<q.vy/180+.08)
 if(s.landed){
  end+=dt
  if(end>1.65){
   state='done';record=max(record,s.score);try{localStorage.splashBest=record}catch{}
   audio.pause(true);ui()
  }
 }
}
function bend(d){
 if(d>=s.finish)return 0
 const f=d%s.length
 const gap=min(abs(f-slideGates[0]),abs(f-slideGates[1]))
 return min(1,w/500)*min(1,max(0,(gap-158)/145))*(92+12*sin(d*.006))*sin(d*2*PI/s.length)
}
function pool(x,y){
 const rx=max(315,w*.59),ry=max(235,h*.5)
 for(const [r,col] of [[22,ink],[18,'#ff9042'],[14,white],[5,'#1174c7'],[0,'#08d1ef'],[-16,'#14baf5'],[-35,'#0e99ed']])oval(x,y,rx+r,ry+r,col)
 for(let i=0;i<230;i++){
  const a=i*3.79,r=Math.sqrt(i/234)
  box(x+cos(a)*r*(rx-18)+sin(i+t*2)*4,y+sin(a)*r*(ry-14),3+i%15,1+i%2,'#acffff88')
 }
 for(let i=0;i<14;i++){
  const a=i*PI/7+t*.055,u=x+cos(a)*rx*.72,v=y+sin(a)*ry*.72
  oval(u,v+3,17,11,'#1266af');oval(u,v,17,11,i%2?gold:'#ff4768');oval(u,v,9,5,'#109bd6');box(u-8,v-8,8,2,white)
 }
 for(const [r,col] of [[71,'#ffffff8a'],[58,'#ff4266'],[43,white],[24,'#ff4266']])oval(x,y,r,r*.66,col)
}
function drawFizz(x,y,age,spin){
 const f=age/fizzDuration,lift=4*f*(1-f),spread=1-(1-f)**3
 const cola='#80283a',caramel='#dd682e',cream='#ffda91'
 c.save()
 c.globalAlpha=min(1,(1-f)*3)
 // A foamy ring on the water, followed by a crown of caramel spray.
 const r=6+spread*37
 for(const [color,width] of [[cream,5],[cola,2]]){
  c.strokeStyle=color;c.lineWidth=width
  c.beginPath();c.ellipse(x,y,r,.52*r,0,0,PI*2);c.stroke()
 }
 if(f<.48){
  for(let i=-2;i<=2;i++){
   const u=x+i*spread*30,v=y-(74-abs(i)*12)*lift
   const width=7*(1-f/.48)
   poly(cola,x-width,y,u-2,v,u+2,v,x+width,y)
   poly(caramel,x-width*.6,y,u,v,x+width*.6,y)
   oval(u,v,width+1,width+2,cream)
   oval(u-1,v-2,width*.75,width,white)
  }
 }
 for(let i=0;i<24;i++){
  const a=spin+i*2.4,d=spread*(25+i%7*6)
  const u=x+cos(a)*d,v=y+sin(a)*d*.55-lift*(13+i%6*7)
  const size=1+(i%3+2)*(1-f)
  if(i%3===0){
   oval(u,v,size+1,size+1,caramel);oval(u,v,size,size,white)
  }else{
   const height=size*(1+abs(1-2*f))
   oval(u,v,size,height,cola);oval(u,v-1,size*.7,height*.7,caramel)
   box(u-1,v-height+1,2,2,cream)
  }
 }
 if(f<.55){
  const size=1-f/.55
  for(let i=0;i<10;i++){
   const a=spin+i*2.4,u=x+cos(a)*spread*24,v=y+sin(a)*spread*15-28*f
   oval(u,v,13*size,9*size,caramel)
   oval(u,v-3,12*size,8*size,i%2?white:cream)
  }
 }
 // Split the actual can sprite along the label and tumble the halves apart.
 for(const side of [-1,1]){
  c.save()
  c.translate(round(x+side*spread*37),round(y-5-lift*(side<0?34:49)))
  c.rotate(side*(.4+f*8));c.beginPath();c.rect(-9,side<0?-13:0,18,13);c.clip()
  slideCan(c,0,0,1.42)
  c.restore()
 }
 c.restore()
}
function render(){
 const title=state==='title',jump=min(1,s.flight/1.65)
 const base=h*(.68-.18*jump),cx=round(w*(title&&w>h?.74:.5)-bend(s.d)*.72)
 const X=d=>round(cx+bend(d)),Y=d=>round(base+s.d-d)
 slideDecor(c,w,h,t,s.zone,s.d*.64)
 const houses=[]
 function house(y,i,front){
  c.save();c.translate(cx,y);c.scale(min(1.38,w/335),1.48)
  slideHouse(c,0,0,1,i,front)
  if(front){
   const f=min(1,max(0,(275-abs(y-base))/126))
   slideRoof(c,0,0,i,f*f*(3-2*f))
  }
  c.restore()
 }
 for(let i=0;i<slidePlaces.length;i++)for(const offset of slideGates){
  const y=Y(offset+s.length*i)
  if(y> -176&&y<h+176){houses.push([y,i]);house(y,i,false)}
 }
 if(Y(s.finish)>-100)pool(cx,Y(s.finish+315))
 const cap=Y(s.finish)
 for(let y=max(0,cap);y<h;y++){
  const d=base+s.d-y,x=X(d)
  const seam=d%64<3&&d>0,alt= Math.floor(d/64)%2
  box(x-88,y,197,1,'#10275366');box(x-98,y,196,1,ink)
  box(x-96,y,192,1,seam?'#972961':alt?'#ff5362':'#ff922e')
  box(x-89,y,178,1,seam?'#ffa878':'#fff3c1')
  box(x-84,y,168,1,'#2053ac');box(x-80,y,160,1,'#058ee1')
  box(x-72,y,144,1,'#20d3f0');box(x-56+sin(d*.05+t*3)*5,y,109,1,'#46e7f2')
  for(const a of [-1,1])box(x+a*(74+sin(d*.11+t*5)*3),y,3,1,'#b3fffd')
 }
 for(let i=0;i<125;i++){
  const y=(i*17.81+s.d+t*(20+i%12))%h
  if(y<cap)continue
  box(X(base+s.d-y)+sin(i*79)*70,y,1+i%3,2+i%13,'#e1ffff99')
 }
 if(cap>=0&&cap<h){box(cx-98,cap,196,6,gold);for(let i=0;i<16;i++)box(cx-96+i*12,cap+6,12,8,i%2?white:ink)}
 for(const [y] of houses){
  box(cx-97,y-133,194,238,'#18256432')
  for(const v of [-134,99])box(cx-97,y+v,194,17,'#12183455')
 }
 for(const o of s.objects){
  const y=Y(o.d),x=X(o.d)+o.x
  if(y< -40||y>h+40||o.gone)continue
  if(o.kind==='turbo'){
   box(x-25,y-23,50,46,'#172a74');box(x-22,y-20,44,40,'#ff7339')
   for(const a of [-6,9])poly(gold,x-18,y+a,x,y+a-12,x+18,y+a,x+18,y+a+8,x,y+a-3,x-18,y+a+8)
  }else if(o.kind==='star'){
   oval(x,y+7,10,4,'#1277be80')
   for(const r of [14,11]){
    const p=[]
    for(let i=0;i<10;i++){const a=i*PI/5+t*1.7,f=i%2?r*.54:r;p.push(x+sin(a)*f,y-cos(a)*f-4)}
    poly(r===14?'#bf5027':gold,...p)
   }
   box(x-3,y-9,4,4,white)
  }else{
   oval(x,y+10,20,10,'#115c9d88');oval(x,y-5,19,19,ink)
   for(let j=0;j<6;j++){
    c.fillStyle=[white,'#ff3956','#ffe237'][j%3];c.beginPath();c.moveTo(x,y-5);c.arc(x,y-5,17,t+j*PI/3,t+(j+1)*PI/3+.02);c.fill()
   }
   oval(x,y-5,4,4,white);box(x-9,y-16,6,3,white)
  }
 }
 for(const a of s.cans){
  const x=X(a.d)+a.x,y=Y(a.d)
  oval(x,y,8,4,'#1551a788');slideCan(c,x,y-10-24*sin(a.age*PI/colaFlight),1.35,a.age*17)
 }
 if(s.bomb){
  const b=s.bomb,f=b.age/.43,x=X(b.d)+b.x,y=Y(b.d),z=sin(f*PI)
  oval(x,y,11-4*z,5-2*z,'#17337e80')
  c.save();c.translate(x,y-15-34*z);c.rotate(f*PI*1.65);c.scale(1+z*.26,1+z*.26)
  poly(ink,-5,-16,5,-16,2,-9,-2,-9)
  box(-3,-15,6,4,'#ff497d')
  oval(0,0,12,13,ink);oval(0,0,10,11,'#3852dc')
  oval(-1,-2,9,8,'#28bfff');oval(-3,-4,6,5,'#61ffff')
  box(-6,-7,4,4,white);box(3,4,4,2,'#79ffff')
  c.restore()
 }
 if(ripple){
  const f=ripple.age/.48,x=X(ripple.d)+ripple.x,y=Y(ripple.d)
  c.save();c.globalAlpha=1-f
  for(const [i,col] of ['#3183ff',white,'#71ffff'].entries()){
   const r=max(1,bombRadius*(1-(1-f)**3)-i*9)
   c.strokeStyle=col;c.lineWidth=7-i;c.beginPath();c.arc(x,y,r,0,2*PI);c.stroke()
  }
  c.restore()
 }
 const x=X(s.d)+s.x,y=round(base)
 // Let the spray rise above roof edges, but keep the rider in front when
 // catching up with a burst at close range.
 const near=q=>abs(Y(q.d)-y)<83&&abs(X(q.d)+q.x-x)<88
 for(const q of fizz)if(near(q))drawFizz(X(q.d)+q.x,Y(q.d),q.age,q.spin)
 if(!s.flight){
  for(let i=0;i<66;i++){
   const f=(t*2+i*.761)%1
   const u=X(s.d-f*96)+s.x+(i%2?1:-1)*(16+f*(12+i%13))-s.v*f*.13
   box(u,y+9+f*96,2+i%4,2+i%6,i%4?'#f4ffffcc':'#a9ffff')
  }
 }
 oval(x,y+11,24-jump*5,10,'#11357277')
 const height=sin(jump*PI)*99
 c.save();c.translate(x,y-height+sin(t*5)*2);c.rotate(jump*PI*2)
 slideRider(c,0,0,(title?1.56:1.13)+height*.006,s.v/205,t,max(0,s.cool/.31,1-(bombDelay-s.reload)/.34),height>0)
 c.restore()
 for(const a of houses)house(...a,true)
 for(const q of fizz)if(!near(q))drawFizz(X(q.d)+q.x,Y(q.d),q.age,q.spin)
 for(const q of burst){
  const f=q.age,z=max(0,f*(q.vy-180*f))
  box(X(q.d)+q.x+q.vx*f,Y(q.d)+q.vz*f-z,4,5+z*.04,q.col)
 }
 if(room)drawRoom()
 $('#bomb').style.setProperty('--ready',(1-s.reload/bombDelay)*100+'%')
 $('#enter').hidden=state!=='live'||!!room||s.d<215||s.d>=s.finish-s.length+slideGates[1]
 $('#enter').textContent=visitNext?'✓ PROCHAINE MAISON':'E · VISITER LA PROCHAINE MAISON'
 if(timer>0){
  if(tag.startsWith('+')&&fizz.length)text(tag,x+(x>w/2?-53:53),y-23-(.58-timer)*30,18,gold)
  else text(tag,w/2,h*.29+(timer%1)*9,s.landed?38:25,gold)
 }
 if(flash>0){c.globalAlpha=flash*1.8;box(0,0,w,h,white);c.globalAlpha=1}
 $('#points').textContent=s.score+' PTS'
 $('#place').textContent=room?'Maison · '+room.loot.filter(a=>a.taken).length+'/3 colas':(s.zone+1)+'/'+places.length+' · '+places[s.zone]
 $('#progress i').style.width=100*min(1,s.d/s.finish)+'%'
}
let last=0,acc=0
function frame(now){
 acc+=min(.1,(now-last)/1000);last=now
 while(acc>=1/90){update(1/90);acc-=1/90}
 if(state==='live')audio.update(room||s.flight?0:s.speed)
 render();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})()
