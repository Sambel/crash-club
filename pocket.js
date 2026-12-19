'use strict'
const $=s=>document.querySelector(s), view=$('#view'),g=view.getContext('2d'),mini=$('#map').getContext('2d')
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
const colors=[red,mint,gold,'#a980ff','#ff72bf',blue],keys=new Set(),music=new Audio('Derniere-Sortie.mp3')
music.loop=true;music.volume=.42
let ac,cars,me,time,mode,score,paused=false,muted=false,cam,flash=0,particles=[],stars,rank,record=0
try{record=+localStorage.pocketBest||0}catch{}
function beep(freq,d=.12,delay=0){if(!ac||muted)return
 const o=ac.createOscillator(),v=ac.createGain();const start=ac.currentTime+delay;o.type='triangle';o.frequency.value=freq;v.gain.setValueAtTime(.24,start);v.gain.exponentialRampToValueAtTime(.001,start+d)
 o.connect(v).connect(ac.destination);o.start(start);o.stop(start+d)}
function jingle(lap){
 const notes=[[523,659,784],[659,784,1047,1319],[523,659,784,1047,784,1047,1568]][lap-1]
 notes.forEach((v,i)=>{beep(v,i===notes.length-1?.62:.22,i*.11);beep(v/2,.22,i*.11)})
}
let lapStart,lapText,lapUntil
function menu(title,sub,label){
 $('header').hidden=$('footer').hidden=$('#veil').hidden=!title
 $('#title').innerHTML=title;$('#sub').textContent=sub;$('#go').textContent=label
 $('#pause').hidden=mode!=='race';$('#reset').hidden=mode==='menu';$('#hud').hidden=mode!=='race'
}
function init(){
 mode='menu';paused=false;keys.clear();lapStart=lapUntil=0;lapText='';time=-2.4;score=0;rank=6;particles=[];flash=0;$('#pop').textContent=''
 cars=colors.map((color,id)=>{let i=-7-12*Math.floor((5-id)/2),lane=id%2?-44:44
 return {...offset(i,lane),id,color,i,lane,a:at(i).dir,v:0,turn:0,boost:0,loop:0,z:0,slide:0,lap:0,passed:false,out:false,edge:0,riskTime:0}})
 me=cars[0];cam={x:660,y:1080,z:1};danger=0;alarm=0;elims=0;leader=me;rescue=true;lastRisk=-10
 stars=Array.from({length:14},(_,j)=>{let i=round((j+.95)*L/14);return {...offset(i,55*sin(j*4)),lap:-1,i}}).filter(s=>abs(s.i-hoop)>24&&s.i>78&&s.i<L-15)
 menu('POCKET <em>GP</em>','SALON • 3 TOURS • HORS ÉCRAN = ÉLIMINÉ','DÉPART ▶')
}
function start(){
 if(mode==='race'&&!paused)return
 if(mode==='finish')init()
 ac??=new AudioContext();ac.resume();if(!muted)music.play().catch(()=>{})
 if(paused&&window.MenuSound)MenuSound.pause(false)
 else beep(540)
 paused=false;mode='race';menu('','','')
}
function saveMe(){
 if(!rescue||mode!=='race'||paused||time-lastRisk>.5)return
 rescue=false;me.boost=1.65;me.v=395;me.edge=-.6;me.a=at(me.i).dir
 pop('TURBO SOS !');[330,440,660,880].forEach((v,i)=>beep(v,.18,.07*i))
}
$('#warning').onpointerdown=saveMe
function pause(){if(mode!=='race')return
 if(paused)return start()
 window.MenuSound?.pause(true)
 paused=true;keys.clear();music.pause();menu('PAUSE','GRAND PRIX DU SALON','REPRENDRE ▶')}
$('#pause').onclick=pause;$('#go').onclick=start;$('#reset').onclick=()=>{init();start()}
$('#sound').onclick=()=>{muted=!muted;window.MenuSound?.setMuted(muted);music.muted=muted;$('#sound').textContent=muted?'♫ OFF':'♫ ON'}
onkeydown=e=>{
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(!e.repeat){
 if(['Escape','KeyP'].includes(e.code))pause()
 else if(e.code==='KeyR'){init();start()}
 else if(e.code==='ShiftLeft'||e.code==='ShiftRight')saveMe()
 else if(['Enter','Space','ArrowUp','KeyW','KeyZ'].includes(e.code)&&(mode!=='race'||paused))start()
 }
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();if(!paused&&mode==='race')pause()}
for(const b of document.querySelectorAll('nav button')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.key)
}
function pop(msg,t=.75){flash=t;$('#pop').textContent=msg}
function award(msg,n){score+=n;pop(msg+' +'+n);beep(850+n*.45,.23)
 for(let i=0;i<20;i++)particles.push({x:me.x,y:me.y,z:me.z,vx:rand()*220-110,vy:rand()*220-110,t:.55,c:colors[i%6]})}
function progress(c){return c.loop?c.i+(loopEnd-loopStart)*c.loop:c.i}
function move(c,dt){
 const bot=c.id>0,idx=(c.i%L+L)%L,p=at(c.i),held=(...codes)=>codes.some(k=>keys.has(k))
 c.boost-=dt
 if(c.loop){
 c.loop+=dt*.78;c.v=max(c.v,220)
 if(c.loop>=1){c.loop=0;c.i+=loopEnd-loopStart;Object.assign(c,offset(c.i,c.side));c.a=at(c.i).dir;if(!bot)award('LOOPING !',1000)}
 return
 }
 const drift=!bot&&held('Space')&&c.v>120
 let aim=offset(c.i+13,bot?c.lane*.77+sin(time+c.id)*14:0)
 const target=atan2(aim.y-c.y,aim.x-c.x),bend=angle(at(c.i+22).dir-p.dir)
 let steer=bot?clamp(angle(target-c.a)*3,-1,1):Number(held('ArrowRight','KeyD'))-Number(held('ArrowLeft','KeyA','KeyQ'))
 c.turn+=(steer-c.turn)*(1-Math.exp(-dt*13))
 let maxV=bot?252+c.id*6-min(85,abs(bend)*85)+clamp((me.i-c.i)*.4,-30,18):310
 if(c.boost>0)maxV+=75
 const brake=!bot&&held('ArrowDown','KeyS'),gas=bot||held('ArrowUp','KeyZ','KeyW')
 c.v=clamp(c.v+dt*(brake?-450:gas?(c.v<maxV?230:-120):-95),0,400)
 const turnRate=bot?4.8:drift?3.9:3.05
 c.a+=dt*c.turn*turnRate*min(1,c.v/60)
 if(!bot&&!steer&&c.v>10)c.a+=angle(target-c.a)*(1-Math.exp(-dt*1.22))
 c.slide+=(c.turn*(drift?.56:.11)-c.slide)*(1-Math.exp(-dt*(drift?5:10)))
 c.x+=cos(c.a-c.slide)*c.v*dt;c.y+=sin(c.a-c.slide)*c.v*dt
 let best=Infinity,k=c.i
 for(let j=c.i-6;j<=c.i+6;j++){const q=at(j),d=hypot(q.x-c.x,q.y-c.y);if(d<best){best=d;k=j}}
 const q=at(k),side=cos(q.dir)*(c.y-q.y)-sin(q.dir)*(c.x-q.x)
 if(abs(side)>90){Object.assign(c,offset(k,Math.sign(side)*89));c.a+=angle(q.dir-c.a)*.36;c.v*=.83;if(!bot)c.boost=0}
 const old=c.i;c.i=k
 if(idx<loopStart&&k>old&&idx+k-old>=loopStart){c.loop=.001;c.side=clamp(side,-72,72);c.i=old+loopStart-idx;return}
 const h=(k%L+L)%L-hoop
 if(h>=-10&&h<=10&&c.jump){c.z=82*cos(h*PI/20)
 if(h>=0&&!c.scored){c.scored=true;if(!bot&&abs(side)<50){award('PLEIN CENTRE !',1500);c.boost=.8}}}
 else {c.z=0;c.jump=false}
 if(idx<hoop-10&&h>=-10&&h<0&&c.v>135){c.jump=true;c.scored=false}
 if(c.boost<-.4&&pads.some(s=>hypot(s.x-c.x,s.y-c.y)<33)){c.boost=.9;if(!bot)award('TURBO',250)}
 if(!bot){
 if(drift&&abs(c.turn)>.4)score+=dt*180
 for(const s of stars)if(s.lap!==c.lap&&hypot(s.x-c.x,s.y-c.y)<29){s.lap=c.lap;award('★',500)}
 }
 if(k>=(c.lap+1)*L){c.lap++;if(!bot){
   lapText=(time-lapStart).toFixed(2)+' s';lapStart=time;lapUntil=time+2.25;jingle(c.lap)
   if(c.lap<3)score+=1000
  }}
}
function tick(dt){
 if(paused||mode!=='race')return
 time+=dt
 if(time<0){const n=Math.ceil(-time/.8);if($('#pop').textContent!==String(n)){pop(n,.8);beep(390)}return}
 if(time<dt){pop('GO !');beep(880,.4)}
 if((flash-=dt)<=0)$('#pop').textContent=''
 for(const c of cars)if(!c.out)move(c,dt)
 for(const a of cars)for(const b of cars)if(!a.out&&!b.out&&a.id<b.id&&!a.loop&&!b.loop&&abs(a.z-b.z)<18){
 const dx=a.x-b.x,dy=a.y-b.y,d=hypot(dx,dy)
 if(d<34&&d>.001){const push=(34-d)*.5/d;a.x+=dx*push;a.y+=dy*push;b.x-=dx*push;b.y-=dy*push}
 }
 const pack=cars.filter(c=>!c.out).sort((a,b)=>progress(b)-progress(a))
 leader=pack[0];rank=pack.indexOf(me)+1
 chase(pack,dt)
 if(mode==='finish')return
 for(const c of cars.slice(1))if(!c.out&&!c.passed&&progress(me)>progress(c)+3){c.passed=true;award('DOUBLÉ !',300)}
 particles=particles.filter(p=>(p.t-=dt)>0)
 if(leader.lap>=3||elims===5)endRace(rank===1?'VICTOIRE !':rank+'ᵉ / 6')
}
let danger,alarm,elims,leader,rescue,lastRisk
function endRace(title){
 mode='finish';score=Math.floor(score)+(6-rank)*800;record=max(score,record)
 try{localStorage.pocketBest=record}catch{}
 music.pause();if(me.out){[440,330,220,110].forEach((v,i)=>beep(v,.4,i*.13))}
 else if(me.lap!==3)jingle(3)
 $('#pop').textContent='';$('#warning').hidden=true
 menu(title,rank+' / 6 • '+score+' PTS • '+time.toFixed(1)+' S • RECORD '+record,'REJOUER ▶')
}
// Shared camera. Use the same projected positions and viewport for framing and knockouts.
function chase(pack,dt){
 const w=view.width,h=view.height,base=min(w/600,h/355),portrait=w<h
 const points=pack.map(c=>{const p=pose(c);return {x:p.x,y:p.y*Y-p.z}})
 const head=points[0],r=min(1,leader.v/320),next=at(leader.i+round(24*r))
 const ax=leader.loop?0:(next.x-leader.x)*.58,ay=leader.loop?0:(next.y-leader.y)*Y*.58
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y)
 const l=min(...xs),t=min(...ys),right=max(...xs),bottom=max(...ys)
 const near=base*(portrait?1.18:1)*(1.02-.25*r)
 const far=base*(portrait?.81:.66)*(1+.12*min(2,leader.lap))
 const desired=max(min(near,far),min(near,w*.78/(right-l+60),h*.70/(bottom-t+65)))
 cam.z+=(desired/base-cam.z)*(1-Math.exp(-dt*5))
 const z=cam.z*base,hw=w*.5/z,hh=h*.5/z
 // Leader must always have at least a third of the screen ahead.
 const cx=clamp((l+right)/2+ax,head.x-hw*.26,head.x+hw*.26)
 const cy=clamp((t+bottom)/2+ay,head.y-hh*.28,head.y+hh*.28)
 const ease=1-Math.exp(-dt*8)
 cam.x+=(cx-cam.x)*ease;cam.y+=(cy/Y-cam.y)*ease
 danger=0;alarm-=dt
 for(let j=pack.length-1;j>0;j--){
  const c=pack[j],p=points[j],dx=(p.x-cam.x)/hw,dy=(p.y-cam.y*Y)/hh
  const edge=max(abs(dx),abs(dy)),behind=progress(leader)-progress(c)
  const risk=behind>22&&!c.loop&&edge>.72
  c.riskTime=risk?c.riskTime+dt:0
  c.edge=risk&&edge>1?c.edge+dt:c.edge<0?min(0,c.edge+dt):max(0,c.edge-dt*3)
  if(c===me&&risk){
   danger=clamp((edge-.72)/.28,0,1);lastRisk=time
   if(alarm<=0){beep(350+danger*370,.085);alarm=.41-.30*danger}
  }
  if(c.edge>.30&&c.riskTime>.72){
   c.out=true;elims++
   if(c===me){rank=7-elims;endRace('ÉLIMINÉ !');return}
   score+=750;pop('OUT ! +750');beep(165,.28)
  }
 }
}
const Y=.72
function pose(c){
 if(!c.loop)return c
 const t=c.loop,a=t*2*PI,p=offset(loopStart+(loopEnd-loopStart)*t,c.side)
 return {...p,x:p.x+132*sin(a),z:115*(1-cos(a)),a:0,spin:-a}
}
function finishLine(){
 g.save();g.translate(720,1080*Y)
 function bar(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 for(const side of [-1,1]){
 const y=side*88
 bar(-12,y-3,24,7,ink);bar(-4,y-42,8,42,ink);bar(-2,y-40,3,38,cream)
 bar(-3,y-47,39,26,ink)
 for(let j=0;j<5;j++)for(let k=0;k<3;k++)bar(j*7,y-45+k*7,7,7,(j+k)%2?ink:cream)
 }
 if(mode==='menu') {g.restore();return}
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
 const a=pose({loop:(i+.001)/100,side:0}),b=pose({loop:(i+1)/100,side:0})
 const y=a.y*Y-a.z,v=b.y*Y-b.z
 if(!front){
 g.fillStyle=i%5?'#ff8b23':'#fc7025';g.beginPath();g.moveTo(a.x,y-69);g.lineTo(b.x,v-69);g.lineTo(b.x,v+69);g.lineTo(a.x,y+69);g.fill()
 }
 }
 const d=front?69:-69
 g.beginPath()
 for(let j=0;j<=100;j++){const p=pose({loop:max(.00001,j/100),side:0});g.lineTo(p.x,p.y*Y-p.z+d)}
 for(const [w,c] of [[14,ink],[10,'#fa5021'],[4,gold]]){
 g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.strokeStyle=c;g.stroke()}
}
function resize(){const s=max(1,min(innerWidth/490,innerHeight/310));view.width=innerWidth/s;view.height=innerHeight/s;g.imageSmoothingEnabled=false}
onresize=resize;resize()
function render(dt,now){
 const w=view.width,h=view.height,player=pose(me),moving=mode!=='menu',r=min(1,me.v/330)
 const scale=min(w/600,h/355)
 const zoom=scale*cam.z*(!moving&&w<h?1.28:1)
 g.save();g.fillStyle='#bc7755';g.fillRect(0,0,w,h)
 g.translate(w/2,h*(moving?.5:.56));g.scale(zoom,zoom);g.translate(-cam.x,-cam.y*Y)
 for(const y of [-1,0,1])for(const x of [-1,0,1]){
 const X=-500+x*floor.width,B=(-500+y*floor.height)*Y
 if(X<cam.x+w/zoom&&X+floor.width>cam.x-w/zoom&&B<cam.y*Y+h/zoom&&B+floor.height*Y>cam.y*Y-h/zoom)
 {
 if(!x&&!y)g.drawImage(floor,X,B,floor.width,floor.height*Y)
 else for(let j=0;j<2300;j+=320)g.drawImage(floor,0,0,3200,min(320,2300-j),X,B+j*Y,3200,min(320,2300-j)*Y)
 }
 }
 if(abs(cam.x-950)<650&&cam.y>410)looping(false)
 ring(false)
 for(const s of stars)if(s.lap!==me.lap){
 g.save();g.translate(s.x,s.y*Y-12+sin(now*5+s.i)*4);g.scale(.8+.2*sin(now*5+s.i),1)
 g.beginPath();for(let j=0;j<10;j++){let a=j*PI/5,R=j%2?7:15;g.lineTo(sin(a)*R,-cos(a)*R)}
 g.closePath();g.lineWidth=4;g.strokeStyle=ink;g.stroke();g.fillStyle=gold;g.fill();g.fillStyle=cream;g.fillRect(-3,-6,4,5);g.restore()}
 for(const c of cars.filter(c=>!c.out).sort((a,b)=>a.y-b.y)){
 const p=pose(c)
 g.save();g.translate(p.x,p.y*Y-p.z)
 if(c.loop)g.rotate(p.spin)
 if(c.boost>0||abs(c.slide)>.25){
 g.save();g.scale(1,Y);g.rotate(p.a);for(let i of [-8,8]){g.fillStyle=c.boost>0?mint:'#eeeeff90';g.fillRect(-28-rand()*29,i-3,35,6)}g.restore()}
 g.scale(.86,1.05);drawCar(g,{type:c.id===3?'van':'sport',player:!c.id,color:c.color,a:p.a-PI/4,roll:0})
 g.restore()
 }
 ring(true);finishLine()
 if(abs(cam.x-950)<650&&cam.y>410)looping(true)
 g.save();g.translate(player.x,player.y*Y-player.z-39+sin(now*6)*2)
 g.fillStyle=ink;g.fillRect(-19,-18,38,16);g.fillStyle=gold;g.font='10px p';g.textAlign='center';g.fillText('TOI',0,-5)
 g.beginPath();g.moveTo(-7,1);g.lineTo(7,1);g.lineTo(0,9);g.fill();g.restore()
 for(const p of particles){const t=.55-p.t;g.fillStyle=p.c;g.fillRect(p.x+p.vx*t,p.y*Y-p.z+p.vy*t-180*t+300*t*t,5,5)}
 g.restore()
 $('#warning').hidden=!moving||(!danger&&(!rescue||time-lastRisk>.5))||paused||mode==='finish'
 $('#warning').textContent=rescue?(matchMedia('(pointer:coarse)').matches?'⚠ TOUCHE ICI • TURBO SOS':'⚠ MAJ • TURBO SOS'):'⚠ RATTRAPE-LES !'
 if(!moving)return
 if(danger&&mode==='race'&&!paused){
   const pulse=.5+.5*sin(now*(11+danger*16))
   g.strokeStyle='rgba(255,32,55,'+(.35+.6*pulse)+')';g.lineWidth=6+danger*(10+14*pulse);g.strokeRect(0,0,w,h)
 }
 if(mode==='race'&&time>0&&time<lapUntil)$('#pop').textContent=(me.lap===2?'DERNIER TOUR':'TOUR 2')+' • '+lapText
 $('#pos').innerHTML=rank+(rank===1?'er':'e')+ '/' +(6-elims)+'<small>TOUR '+min(3,me.lap+1)+' / 3 · '+max(0,time-lapStart).toFixed(1)+' s</small>'
 $('#pts').innerHTML=Math.floor(score).toLocaleString('fr-FR')+'<small>POINTS</small>'
 $('#speed').innerHTML=round(me.v*.39)+'<small>KM/H</small>'
 mini.setTransform(.075,0,0,.075,1,1);mini.clearRect(-20,-20,2200,1300)
 mini.lineWidth=94;mini.strokeStyle=ink;mini.stroke(track);mini.lineWidth=32;mini.strokeStyle=cream;mini.stroke(track)
 for(const c of cars.filter(c=>!c.out).reverse()){mini.beginPath();mini.arc(c.x,c.y,c.id?42:66,0,PI*2);mini.fillStyle=c.color;mini.fill();mini.lineWidth=16;mini.strokeStyle=c.id?ink:cream;mini.stroke()}
}
init()
let last=performance.now(),acc=0
function frame(now){
 const dt=min(.08,(now-last)/1000);last=now;acc+=dt
 while(acc>=1/120){tick(1/120);acc-=1/120}
 render(dt,now/1000);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
