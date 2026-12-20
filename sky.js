(()=>{
'use strict'
const $=s=>document.querySelector(s),field=$('#sky'),c=field.getContext('2d',{alpha:false})
const {min,max,abs,round,cos,sin,atan2,hypot,PI}=Math,TAU=2*PI
const clip=(x,l,h)=>max(l,min(h,x)),turn=a=>atan2(sin(a),cos(a)),ease=(x,y,n)=>x+(y-x)*(1-Math.exp(-n))
const white='#fffbe0',ink='#17172f',sun='#ffda32',red='#ff3049',mint='#54fff4'
let seed=21
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const keys=new Set(),stick={x:0,y:0},cursor={active:false},touch=matchMedia('(pointer:coarse)').matches
const end=3840,bay=4550
let tour,ride,returning=false
let freeFlight=false,ambient,musicOn=true
let state='title',p,health,score,combo,chain,kills,rings,phase,elapsed=0,time,slow,shake,flash,notice,winTime,streak
let foes=[],gates=[],bullets=[],fx=[],traces=[],popups=[],pods=[],salvo,boss,nearest
let w,h,portrait,boats=[],splashes=[],falling=[],wreckTime=0
let best=0
try{const n=Number(localStorage.skyRecord);if(Number.isSafeInteger(n)&&n>0)best=n}catch{}
// Free Flight craft. Mission always flies the biplane.
const GLIDER=Aircraft.GLIDER
const crafts=[['hydravion','HYDRAVION'],[GLIDER,'DELTAPLANE']]
let craft=crafts[0][0]
try{if(crafts.some(([id])=>id===localStorage.skyCraft))craft=localStorage.skyCraft}catch{}
const gliding=()=>freeFlight&&p.craft===GLIDER
function showCraft(){
 $('#craft b').textContent=crafts.find(([id])=>id===craft)[1]
 $('#craft').setAttribute('aria-label','Changer d’appareil pour le vol libre · '+$('#craft b').textContent)
 $('#tip').textContent=craft===GLIDER?'Suis les filets d’air et tourne pour monter':'Monte jusqu’aux étoiles · Amerris pour visiter les îles'
}
function pickCraft(step){
 if(state!=='title')return
 const i=crafts.findIndex(([id])=>id===craft)
 craft=crafts[(i+step+crafts.length)%crafts.length][0]
 try{localStorage.skyCraft=craft}catch{}
 showCraft();showBindings();MenuSound.play('vehicle',step)
}
const num=n=>String(n).padStart(6,'0')
$('#best').textContent=best?'RECORD · '+num(best):''
function resize(){
 portrait=innerWidth<innerHeight
 const k=max(innerWidth/810,innerHeight/620,min(innerWidth/580,innerHeight/340))
 field.width=w=round(innerWidth/k);field.height=h=round(innerHeight/k)
 c.imageSmoothingEnabled=false
}
resize();addEventListener('resize',resize)
// Synthesized motor, wind, guns and radio cues. No audio until user input.
let ac,master,rotor,hum,noise,track,motor,sound=true
function initSound(){
 if(!sound)return
 if(ac){ac.resume().catch(()=>{});return}
 ac=new AudioContext()
 const comp=ac.createDynamicsCompressor()
 master=ac.createGain();master.gain.value=.63;master.connect(comp).connect(ac.destination)
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
 const buf=noise.getChannelData(0)
 for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
 rotor=ac.createOscillator();rotor.type='sawtooth'
 hum=ac.createBiquadFilter();hum.frequency.value=245
 motor=ac.createGain();motor.gain.value=gliding()?0:.17
 rotor.connect(hum).connect(motor).connect(master);rotor.start()
 if(freeFlight){ambient=createAmbience(ac,master,noise);return}
 const raw=Uint8Array.from(atob(samples.neon),x=>x.charCodeAt(0))
 ac.decodeAudioData(raw.buffer).then(b=>{
  track=ac.createBufferSource();track.buffer=b;track.loop=true
  const gain=ac.createGain();gain.gain.value=.53;track.connect(gain).connect(master);track.start()
 }).catch(()=>{})
}
function note(a,b,d,level=.15,type='sine',delay=0){
 if(!ac||!sound||ac.state==='suspended')return
 const t=ac.currentTime+delay,g=ac.createGain(),o=type==='noise'?ac.createBufferSource():ac.createOscillator()
 let freq
 if(type==='noise'){
  const filter=ac.createBiquadFilter();filter.type='lowpass';o.buffer=noise;o.connect(filter).connect(g);freq=filter.frequency
 }else{o.type=type;o.connect(g);freq=o.frequency}
 freq.setValueAtTime(a,t);freq.exponentialRampToValueAtTime(b,t+d)
 g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
 g.connect(master);o.start(t);o.stop(t+d)
}
function boom(power){
 note(140,32,.48,.41*power);note(4600,130,.86,.92*power,'noise')
 note(93,26,.64,.34*power,'triangle',.07)
}
function tell(msg,d=1.6){$('#call').textContent=msg;notice=time+d}
function fresh(){
 p={x:0,y:56,z:0,yaw:0,dx:0,dy:0,bank:0,speed:82,boost:1,boosting:false,spin:0,cd:0,gun:0,safe:0,roll:1}
 score=combo=chain=kills=rings=time=shake=flash=slow=winTime=notice=streak=wreckTime=0
 nearest=null;splashes=[];falling=[]
 boats=Array.from({length:7},(_,i)=>({x:(i%2?1:-1)*86,z:640+480*i,y:3,side:i%2?1:-1}))
 health=100;phase=0;salvo=1.3
 boss={x:0,y:99,z:bay}
 pods=[-1,0,1].map((s,i)=>({s,i,x:s*82,z:bay,y:39,hp:14,big:true,hot:0}))
 foes=[];gates=[];fx=[];bullets=[];traces=[];popups=[]
 for(let i=0;i<15;i++)gates.push({x:[0,28,58,18,-55,-28,43,66,8,-53,-31,39,13,-50,0][i],y:[56,72,49,32,55,83,56,39,69,34,65,84,59,37,63][i],z:210+232*i})
 for(let i=0;i<7;i++)for(let j=0;j<2+(i%3===2);j++){
  const side=j%2?1:-1
  foes.push({x:side*54,y:64,z:490+i*505+j*72,side,hp:3,seed:i*7+j*3,fire:.8+j*.5,hot:0})
 }
}
function begin(free=freeFlight){
 freeFlight=free
 fresh()
 if(free){
  const world=Math.floor(Math.random()*4294967296)
  cola.reset()
  tour=createCliffTour(theta);ride=null;returning=false
  glide.start(p,world,craft);tour.explore(glide.cells);atlas.reset(world);orbit.reset(world)
  lastMode='';fade=0;announceAt=-10
  const names=['des Alizés','du Soleil pâle','des Perles','des Brumes','du Couchant','de Jade','des Lucioles','des Hirondelles']
  announce('Archipel '+names[world%names.length],'VOL LIBRE')
 }
 $('#flight').classList.toggle('explore',free)
 $('#music').hidden=!free
 initSound();state='live';cursor.active=false
 $('#opening').hidden=$('#report').hidden=$('#back').hidden=true
 $('#hud').hidden=$('#pause').hidden=false
 showBindings()
 if(free){MenuSound.play('open');return}
 tell('TRAVERSE LES ANNEAUX !',2.2);note(260,1040,.36,.19,'triangle')
}
function finish(win){
 state=win?'won':'lost'
 best=max(best,score)
 try{localStorage.skyRecord=best}catch{}
 $('#report h2').textContent=win?'CIEL LIBÉRÉ !':'AVION ABATTU'
 $('#report p').textContent=num(score)+' PTS  ·  '+kills+' avions  ·  '+rings+'/15 anneaux  ·  Record '+num(best)
 $('#again').textContent='REJOUER'
 $('#report').hidden=false;$('#hud').hidden=$('#pause').hidden=true
 ac?.suspend()
}
function pauseHelp(){
 if(!freeFlight)return 'Espace pour le turbo, Maj ou clic pour tirer, R pour esquiver. Les anneaux réparent la coque.'
 const toss=' C, RB ou COLA pour lancer une canette dans la mer.'
 if(ride||p.mode==='shore'&&shore.sliding)return 'Aux bassins, choisis ta direction avec ← →, le stick ou les deux flèches à l’écran. Sans choix, la bouée suit la flèche soulignée. Espace ou RT pour accélérer. E, Y ou SORTIR pour rejoindre immédiatement la plage la plus proche.'+toss
 if(p.mode==='shore')return 'Suis les flèches ou appuie sur T pour le toboggan géant. Ramasse le maillet et frappe près des requins avec R, B ou TAPER. Reviens '+(gliding()?'à ton aile':'au ponton')+' pour embarquer avec E, Y ou le bouton à l’écran.'+toss
 if(gliding())return 'Tourne dans les filets d’air au-dessus des îles pour monter. Le variomètre bipe quand tu montes. ↑ pour cabrer, ↓ pour piquer. Près d’une île, E ou Y pour te poser.'+toss
 return 'Maintiens ↑ au-delà des nuages pour rejoindre l’orbite. ↓ pour descendre, E ou Y pour amerrir puis accoster. Sur l’eau, avance avec ↑ et décolle avec Espace ou RT. En vol, Espace active le turbo et Maj permet de planer.'+toss
}
function pause(){
 if(state==='live'||state==='paused')MenuSound.pause(state==='live')
 if(state==='paused'){
  state='live';$('#report').hidden=true
  if(sound)initSound()
 }else if(state==='live'){
  state='paused';keys.clear();stick.x=stick.y=0;cursor.active=false
  $('#report h2').textContent='PAUSE'
  $('#report p').textContent=pauseHelp()
  $('#again').textContent='REPRENDRE';$('#report').hidden=false
  ac?.suspend()
 }
}
$('#launch').onclick=()=>begin(true)
$('#beach').onclick=()=>{
 begin(true)
 const a=tour.nearest(p)
 dockAt(a)
 shore.enter(a,p.craft);announce(shore.name,'ESCALE');showBindings()
}
function dockAt(a){
 const angle=atan2(-a.x,-a.z),r=107*a.size+34
 Object.assign(p,{mode:'shore',berth:a,x:a.x+r*sin(angle),z:a.z+r*cos(angle),speed:0,y:16,alt:16,skim:0,zoom:1})
 glide.region(p)
}
$('#craft').onclick=()=>pickCraft(1)
showCraft()
$('#combat').onclick=()=>begin(false)
$('#music').onclick=e=>{
 musicOn=!musicOn;MenuSound.play('toggle',musicOn?1:-1);e.currentTarget.textContent=musicOn?'♫':'♫ ×'
 e.currentTarget.setAttribute('aria-pressed',String(musicOn))
}
$('#again').onclick=()=>state==='paused'?pause():begin()
$('#pause').onclick=pause
$('#menu').onclick=()=>location.reload()
$('#sound').onclick=e=>{
 sound=!sound;MenuSound.setMuted(!sound);e.currentTarget.textContent=sound?'SON':'MUET';e.currentTarget.setAttribute('aria-pressed',String(sound))
 if(!sound)ac?.suspend();else if(state==='live')initSound()
}
function roll(){
 if(state==='live'&&freeFlight&&p.mode==='shore'){if(!fade)shore.strike();return}
 if(state!=='live'||p.cd>0||freeFlight&&p.mode!=='air'||gliding())return
 p.roll=p.dx<0?-1:1;p.spin=.58;p.cd=1.45;p.safe=max(.62,p.safe)
 note(6800,300,.56,.45,'noise');note(195,680,.48,.1,'triangle')
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(gamepadUsed){gamepadUsed=false;showBindings()}
 if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 if(e.code==='Space'&&state==='title'&&e.target.id==='craft'){pickCraft(1);return}
 if(e.code==='Space'&&state==='title'&&e.target.id==='beach'){$('#beach').click();return}
 if(e.code==='Space'&&state==='title'&&e.target.id==='combat'){begin(false);return}
 if(e.code==='Escape'||e.code==='KeyP'){pause();return}
 if((e.code==='Space'||e.code==='Enter')&&state!=='live'&&!e.target.closest?.('a,#sound,#music,#pause,#combat,#beach,#craft')){
  e.preventDefault()
  if(state==='paused')pause();else begin(state==='title'||freeFlight)
 }
 if(e.code==='KeyC'){if(state==='title')pickCraft(1);else tossCola()}
 if(e.code==='KeyE')visitAction()
 if(e.code==='KeyT')startTour()
 if(ride&&['KeyA','KeyQ','ArrowLeft'].includes(e.code))chooseFork(-1)
 if(ride&&['KeyD','ArrowRight'].includes(e.code))chooseFork(1)
 if(e.code==='KeyR')roll()
 if(/^Arrow|^Key[WAZQSD]/.test(e.code))cursor.active=false
 keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();if(state==='live')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='live')pause()})
field.onpointermove=e=>{
 if(e.pointerType!=='mouse'||state!=='live'||freeFlight&&!e.buttons)return
 cursor.active=true;cursor.x=clip((e.clientX/innerWidth-.5)*3,-1,1);cursor.y=clip((.5-e.clientY/innerHeight)*3,-1,1)
}
field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);keys.add('Mouse')}
field.onlostpointercapture=()=>{keys.delete('Mouse');if(freeFlight)cursor.active=false}
const joy=$('#stick')
let held
function moveJoy(e){
 const b=joy.getBoundingClientRect(),r=b.width*.33,x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,n=max(r,hypot(x,y))
 stick.x=x/n;stick.y=-y/n;cursor.active=false
 $('#stick i').style.transform='translate('+round(stick.x*r)+'px,'+round(-stick.y*r)+'px)'
}
joy.onpointerdown=e=>{held=e.pointerId;joy.setPointerCapture(held);moveJoy(e)}
joy.onpointermove=e=>{if(held===e.pointerId)moveJoy(e)}
joy.onlostpointercapture=()=>{held=null;stick.x=stick.y=0;$('#stick i').style.transform=''}
const cola=createSkyCola(note),colaButton=$('#cola')
slideCan($('#cola canvas').getContext('2d'),9,12,1.22,.25)
function tossCola(){
 if(!freeFlight||state!=='live'||fade||!cola.ready)return
 if(p.mode==='shore'){
  if(!shore.sliding)shore.toss(cola)
 }else if(p.y<380&&p.mode!=='docked')cola.fromCraft(p,glide.cells)
}
colaButton.onpointerdown=e=>{
 colaButton.setPointerCapture(e.pointerId);keys.add('Cola');tossCola()
}
colaButton.onlostpointercapture=()=>keys.delete('Cola')
colaButton.onclick=e=>{if(!e.detail)tossCola()}
$('#roll').onpointerdown=roll
$('#boost').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.add('Boost')}
$('#boost').onlostpointercapture=()=>keys.delete('Boost')
$('#coast').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.add('Glide')}
$('#coast').onlostpointercapture=()=>keys.delete('Glide')
let oldRoll=false,oldStart=false,oldFire=false,gamepadUsed=false
const oldPick={}
const bindings=$('#bindings')
function showBindings(){
 const title=state==='title',action=title?'Planer / Tirer':freeFlight?'Planer':'Tirer'
 let labels=gamepadUsed
  ? [['STICK','Piloter'],['RT','Turbo'],['A',action],['B','Tonneau'],['START','Pause']]
  : [['← →','Virer'],['↑ ↓','Altitude'],['ESPACE','Turbo'],['MAJ',action],['R','Tonneau'],['ÉCHAP','Pause']]
 if(title?craft===GLIDER:gliding()&&p.mode!=='shore'){
  labels=gamepadUsed?[['STICK','Piloter'],['Y','Se poser'],['START','Pause']]:[['← →','Virer'],['↑ ↓','Cabrer · Piquer'],['E','Se poser'],['ÉCHAP','Pause']]
 }else if(freeFlight&&!title){
  if(p.mode==='shore')labels=gamepadUsed?[['STICK','Marcher'],['RT','Courir'],['B','Taper'],['Y','Embarquer'],['START','Pause']]:[['FLÈCHES','Marcher'],['ESPACE','Courir'],['R','Taper'],['E','Embarquer'],['ÉCHAP','Pause']]
  else if(p.mode==='water'||p.mode==='mooring')labels=gamepadUsed?[['STICK','Naviguer'],['RT','Décoller'],['Y','Escale'],['START','Pause']]:[['← →','Virer'],['↑ ↓','Naviguer'],['ESPACE','Décoller'],['ÉCHAP','Pause']]
 }
 if(ride)labels=gamepadUsed?[['STICK','Chemin'],['RT','Turbo'],['Y','Sortir'],['START','Pause']]:[['← →','Chemin'],['ESPACE','Turbo'],['E','Sortir'],['ÉCHAP','Pause']]
 if(!title&&freeFlight)labels.splice(-1,0,[gamepadUsed?'RB':'C','Cola'])
 if(title)labels.unshift(gamepadUsed?['CROIX','Appareil']:['C','Appareil'])
 const panel=title?$('#help'):bindings
 panel.replaceChildren()
 for(const [key,label] of labels){
  const row=document.createElement('span'),cap=document.createElement('kbd')
  if(label==='Cola'){row.className='cola';row.onclick=tossCola;row.title='Lancer une canette dans la mer'}
  cap.textContent=key;row.append(cap,label);panel.append(row)
 }
}
showBindings()
function controls(){
 let pad
 try{pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{}
 const pressed=i=>pad?.buttons[i]?.pressed
 const axis=i=>abs(pad?.axes[i]||0)>.16?pad.axes[i]:0
 if(!pad&&gamepadUsed){gamepadUsed=false;showBindings()}
 if(pad&&(axis(0)||axis(1)||pressed(0)||pressed(1)||pressed(3)||pressed(5)||pressed(7)||pressed(9)||pressed(14)||pressed(15))){
  cursor.active=false
  if(!gamepadUsed){
   gamepadUsed=true
   showBindings()
  }
 }
 if(pressed(3)&&!oldVisit)visitAction()
 oldVisit=pressed(3)
 if(pressed(1)&&!oldRoll)roll()
 if(pressed(9)&&!oldStart){if(state==='paused'||state==='live')pause();else begin(state==='title'||freeFlight)}
 else if(pressed(0)&&!oldFire&&state!=='live'&&state!=='paused')begin(state==='title'||freeFlight)
 for(const [button,step] of [[14,-1],[15,1]]){
  if(pressed(button)&&!oldPick[button])pickCraft(step)
  oldPick[button]=pressed(button)
 }
 oldRoll=pressed(1);oldStart=pressed(9);oldFire=pressed(0)
 const has=(...ids)=>ids.some(id=>keys.has(id))?1:0
 const x=cursor.active&&!ride?cursor.x:stick.x+axis(0)+(ride?(pressed(15)?1:0)-(pressed(14)?1:0):0)+has('ArrowRight','KeyD')-has('ArrowLeft','KeyA','KeyQ')
 const y=cursor.active?cursor.y:stick.y-axis(1)+has('ArrowUp','KeyW','KeyZ')-has('ArrowDown','KeyS')
 const turbo=has('Space','Boost')||pressed(7)||pressed(2)
 const action=has('ShiftLeft','ShiftRight')||pressed(0)
 const coast=action||has('Glide'),shoot=action||has('Mouse')||touch||innerWidth<=690||pressed(5)
 const toss=has('KeyC','Cola')||pressed(5)
 if(state==='live'&&!touch&&innerWidth>690){
  const held=gamepadUsed?[x||y,turbo,action,p.spin]:[x,y,turbo,freeFlight?coast:shoot,p.spin]
  const active=ride?[x,turbo,false]:freeFlight&&p.mode==='shore'?[x||y,turbo,false,false]:
   gliding()?(gamepadUsed?[x||y,false,false]:[x,y,false,false]):
   freeFlight&&p.mode==='water'&&!gamepadUsed?[x,y,turbo,false]:held
  if(freeFlight)active[bindings.children.length-2]=toss
  Array.from(bindings.children).forEach((el,i)=>el.classList.toggle('held',!!active[i]))
 }
 return {x:clip(x,-1,1),y:clip(y,-1,1),coast,shoot,turbo,toss}
}
function award(a,obj){
 combo=chain>0?min(8,combo+1):1;chain=4.2
 score+=a*combo
 popups.push({...obj,t:1.04,label:'+'+(a*combo)})
}
function burst(o,size,n){
 for(let i=0;i<n;i++){
  const a=Math.random()*TAU,r=(.3+Math.random())*size
  fx.push({x:o.x,y:o.y,z:o.z,vx:cos(a)*r*3,vy:(Math.random()-.33)*size*5,vz:sin(a)*r*3,
   life:.18+Math.random()*.55,t:0,r:r*(i%3?.29:.85),smoke:i%3===0})
 }
}
function hurt(n){
 if(p.safe>0||phase===2||wreckTime)return
 health=max(0,health-n);p.safe=1.15;chain=0;combo=0;shake=9;flash=.27;boom(.67)
 if(!health){burst(p,14,35);wreckTime=.9;bullets=[];tell('ABATTU !')}
}
function hostile(o,delay){
 const dx=p.x-o.x,dy=p.y-o.y,dz=p.z-o.z
 bullets.push({x:o.x,y:o.y,z:o.z,vx:dx/delay+sin(p.yaw)*p.speed,vy:dy/delay,vz:dz/delay+cos(p.yaw)*p.speed,t:0,life:delay+.35})
 note(510,130,.22,.055,'sawtooth')
}
function target(){
 let best=null,metric=Infinity
 for(const o of (phase?pods:foes)){
  if(o.hp<=0)continue
  const x=o.x-p.x,z=o.z-p.z,depth=x*sin(p.yaw)+z*cos(p.yaw)
  if(depth<5||depth>(portrait?265:355))continue
  const dx=x*cos(p.yaw)-z*sin(p.yaw)-p.dx*depth*.18,dy=o.y-p.y-p.dy*depth*.14
  const d=hypot(dx,dy),reach=(o.big?32:21)+depth*(touch?.139:.113)
  if(d<reach&&d+depth*.045<metric){best=o;metric=d+depth*.045}
 }
 return best
}
function shoot(){
 p.gun=.096
 const o=nearest,range=350
 const endPoint=o||{x:p.x+(sin(p.yaw)+cos(p.yaw)*p.dx*.18)*range,y:p.y+p.dy*.14*range,z:p.z+(cos(p.yaw)-sin(p.yaw)*p.dx*.18)*range}
 for(const s of [-1,1])traces.push({x:p.x+s*5*cos(p.yaw),y:p.y,z:p.z-s*5*sin(p.yaw),end:{...endPoint},t:0})
 note(276,58,.103,.15,'triangle');note(5200,740,.084,.26,'noise')
 if(!o)return
 o.hot=.12;o.hp--;burst(o,4,5);note(680,150,.13,.092)
 if(o.hp)return
 burst(o,o.big?26:14,46);boom(1);shake=o.big?7:4;slow=.095
 award(o.big?2500:500,o)
 if(o.big){
  if(pods.every(q=>q.hp===0)){
   phase=2;winTime=2.6;score+=health*100;bullets=[];tell('LE CIEL EST À TOI !',3)
   for(let i=0;i<5;i++)note(350*2**(i/4),660*2**(i/4),.45,.17,'triangle',i*.11)
  }else tell('MOTEUR DÉTRUIT !')
 }else{
  kills++
  falling.push({...o,t:0,smoke:0})
 }
}
function step(dt,u){
 if(state!=='live')return
 if(slow>0){slow-=dt;dt*=.35}
 time+=dt;p.cd-=dt;p.safe-=dt;p.spin=max(0,p.spin-dt);p.gun-=dt;chain-=dt
 shake=max(0,shake-21*dt);flash=max(0,flash-dt)
 if(freeFlight){
  const onBeach=p.mode==='shore'
  updateTrip(u,dt)
  if(onBeach!==(p.mode==='shore'))cola.reset()
  cola.update(dt)
  if(u.toss)tossCola()
  if(p.mode!=='shore')p.propeller=(p.propeller+dt*(p.mode==='water'?11+p.speed*.4:p.boosting?68:48))%TAU
  if(ac&&sound){
   rotor.frequency.setTargetAtTime(34+p.speed*.31+1.5*sin(time*26),ac.currentTime,.046)
   hum.frequency.setTargetAtTime(95+p.speed*1.14,ac.currentTime,.082)
   motor.gain.setTargetAtTime(p.mode==='shore'||ride||p.craft===GLIDER?0:p.mode==='water'?.054:p.y>285?.105*(1-p.morph):.16,ac.currentTime,.22)
   ambient?.update(p,time,musicOn)
  }
  $('#roll').style.opacity=p.cd>0?.48:1
  return
 }
 if(wreckTime>0){
  wreckTime-=dt
  p.y=max(0,p.y-dt*130);p.z+=p.speed*.5*dt;p.bank+=dt*6
  if(wreckTime<.42&&!splashes.some(a=>a.wreck)){
   splashes.push({x:p.x,z:p.z,t:0,wreck:true});boom(1.2)
  }
  if(wreckTime<=0){finish(false);return}
 }else if(phase===2){
  winTime-=dt
  if(Math.floor(winTime*10)!==Math.floor((winTime+dt)*10)){
   burst({x:boss.x+(Math.random()-.5)*235,y:boss.y+Math.random()*45,z:bay},23,22);boom(.74);shake=5
  }
  boss.y-=18*dt
  if(winTime<=0){finish(true);return}
 }else{
  p.boosting=!!u.turbo&&p.boost>.015
  p.boost=clip(p.boost+dt*(p.boosting?-.32:u.turbo?0:.15),0,1)
  p.speed=ease(p.speed,(phase?56:82)*(p.boosting?1.67:1),dt*4)
  p.dx=ease(p.dx,u.x,dt*7);p.dy=ease(p.dy,u.y,dt*7)
  p.y=clip(p.y+p.dy*66*dt,9,119)
  if(!phase){
   p.x=clip(p.x+p.dx*99*dt,-106,106);p.z+=p.speed*dt
   p.bank=ease(p.bank,p.dx*.95,dt*7)
   if(p.z>=end){
    phase=1;foes=[];bullets=[];boats=[];health=min(100,health+24)
    tell('VOL LIBRE · VISE LES 3 MOTEURS !',3)
    note(146,577,.7,.21,'sawtooth')
   }
  }else{
   const dx=boss.x-p.x,dz=bay-p.z,d=hypot(dx,dz)
   const delta=turn(atan2(dx,dz)-p.yaw)
   // Assist the return after a fly-by, with manual yaw anywhere inside the bay.
   const auto=d>610||abs(p.dx)<.09&&abs(delta)>.62
   const yaw=auto?clip(delta*1.6,-1.7,1.7):p.dx*1.87
   p.bank=ease(p.bank,yaw*.65,dt*6)
   p.yaw=turn(p.yaw+yaw*dt);p.x+=sin(p.yaw)*p.speed*dt;p.z+=cos(p.yaw)*p.speed*dt
   if(abs(dx)<135&&abs(dz)<42&&p.y>60){hurt(17);p.y=38}
   boss.x=sin(time*.34)*40;boss.y=104+8*sin(time*.8)
   for(const q of pods){q.x=boss.x+q.s*84;q.y=boss.y-60;q.hot-=dt}
   salvo-=dt
   if(salvo<=0){
    for(const o of pods)if(o.hp)hostile(o,1.48)
    salvo=3.15
   }
  }
  for(const g of gates)if(!g.passed&&g.z<=p.z){
   g.passed=true
   if(hypot(g.x-p.x,g.y-p.y)<23){
    award(250,g);rings++;health=min(100,health+9);p.boost=min(1,p.boost+.28);streak=.33
    note(825,1230,.21);note(1260,1880,.24,.15,'sine',.075)
   }
  }
  for(const o of foes){
   if(!o.hp||o.z-p.z>610||o.z<p.z-30)continue
   o.hot-=dt;o.z+=23*dt;o.x=o.side*39+35*sin(time*.9+o.seed);o.y=60+27*cos(time*1.06+o.seed)
   o.fire-=dt
   if(o.fire<0&&o.z-p.z<305&&o.z-p.z>110){hostile(o,1.26);o.fire=3.2}
   if(hypot(o.x-p.x,o.z-p.z,o.y-p.y)<13){o.hp=0;burst(o,16,29);hurt(15)}
  }
  for(const b of bullets){
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.t+=dt
   if(hypot(b.x-p.x,b.z-p.z,b.y-p.y)<13){b.t=b.life;hurt(12)}
  }
  bullets=bullets.filter(b=>b.t<b.life)
  if(wreckTime)return
  if(!phase)for(const boat of boats){
   if(boat.z-p.z>460||boat.z<p.z-140)continue
   boat.z-=15*dt
   if(boat.z-p.z<208&&!boat.shot){
    boat.shot={x:p.x,z:p.z+p.speed*1.52,t:1.52}
    note(430,1040,.26,.17,'square')
   }
   const a=boat.shot
   if(a&&a.t>0){
    a.t-=dt
    if(a.t<=0){
     splashes.push({x:a.x,z:a.z,t:0})
     note(5700,260,.81,.76,'noise')
     if(hypot(a.x-p.x,a.z-p.z)<31&&p.spin<=0)hurt(16)
     else{award(150,p);tell('ESQUIVE !',.7)}
    }
   }
  }
  nearest=target()
  if(u.shoot&&p.gun<=0)shoot()
 }
 falling=falling.filter(o=>{
  o.t+=dt;o.y-=(25+165*o.t)*dt;o.z+=43*dt;o.x+=o.side*26*dt
  o.smoke-=dt
  if(o.smoke<=0){burst(o,6,3);o.smoke=.045}
  if(o.y>0)return true
  splashes.push({x:o.x,z:o.z,t:0})
  note(3300,190,.48,.42,'noise')
  return false
 })
 splashes=splashes.filter(a=>(a.t+=dt)<1.07)
 streak=max(0,streak-dt)
 fx=fx.filter(a=>{
  a.t+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vy-=32*dt
  return a.t<a.life
 })
 traces=traces.filter(a=>(a.t+=dt)<.105)
 popups=popups.filter(a=>(a.t-=dt)>0)
 if(ac){rotor.frequency.value=49+p.speed*.29+sin(time*39)*2;hum.frequency.value=210+p.speed*1.6}
}
// Fixed isometric basis. The camera follows the ship, with more room ahead.
const {sea,land,star,box,oval,line,path}=Lagoon
const theta=.69,C=cos(theta),S=sin(theta)
let scale,ox,oy
const project=(x,y,z)=>[ox+(x*C+z*S)*scale,oy+((x*S-z*C)*.59-y*.82)*scale]
const at=o=>project(o.x,o.y,o.z)
const glide=createFlight(c,project,theta)
const shore=createShore(c,note)
const chart=$('#atlas'),atlas=createAtlas(chart,theta)
const orbit=createOrbit(c),rocket=createRocket(c)
// The same action follows the pilot from the clouds to the jetty and back.
let oldVisit=false,lastMode='',announceAt=-10,fade=0
const visit=$('#visit')
function announce(title,detail){
 announceAt=time
 $('#arrival').replaceChildren()
 const small=document.createElement('strong')
 small.textContent=detail
 $('#arrival').append(small,title)
}
function startTour(){
 if(state!=='live'||!freeFlight||p.mode!=='shore'||p.berth.id%3!==2||fade||returning)return
 ride=tour.start(p.berth)
 if(!ride)return
 cola.reset()
 p.mode='flume';p.lookX=p.lookZ=0;p.space=0;p.boosting=false
 tour.advance(ride,p,0,false)
 announceAt=-10
 note(280,980,.48,.12,'triangle')
}
$('#giant').onclick=startTour
function chooseFork(side){
 if(state!=='live'||!ride||!tour.choose(ride,side))return
 note(side<0?610:810,1220,.18,.11,'triangle')
 note(2800,470,.28,.09,'noise')
}
const fork=$('#fork'),leftFork=$('#leftFork'),rightFork=$('#rightFork')
leftFork.onclick=()=>chooseFork(-1)
rightFork.onclick=()=>chooseFork(1)
function rideStep(dt,u){
 if(ride.wait&&abs(u.x)>.48)chooseFork(u.x)
 const a=tour.advance(ride,p,dt,u.turbo)
 glide.region(p);atlas.update(p,glide.cells,dt)
 if(!a)return
 note(540,1250,.28,.13,'triangle')
 if(ride.count===tour.links.length)endTour(a,true)
}
function endTour(a,descend=false){
 const same=p.berth.x===a.x&&p.berth.z===a.z
 dockAt(a)
 ride=null;returning=descend;cola.reset()
 if(!same)shore.enter(a,p.craft)
 if(descend)shore.descend()
 else{
  shore.leaveSlide()
  note(850,140,.32,.12,'noise')
 }
 announce(descend?'Splash !':shore.name,descend?shore.name:'RETOUR À LA PLAGE')
}
function visitAction(){
 if(!freeFlight||state!=='live'||fade>0)return
 cursor.active=false
 if(ride){endTour(tour.nearest(p));return}
 if(p.mode==='shore'&&shore.sliding){endTour(p.berth);return}
 if(p.mode==='shore'){
  if(!shore.near){announce(p.craft===GLIDER?'Retrouve ton aile':'Retrouve le ponton',p.craft===GLIDER?'RETOUR AU DELTAPLANE':'RETOUR AU BIPLAN');return}
  fade=1
 }else if(glide.action(p)===false)announce('Approche-toi d’une île','POUR TE POSER')
 else if(p.craft===GLIDER&&p.mode==='landing')announce('Descente en spirale','PLAGE EN VUE')
}
visit.onclick=visitAction
function updateTrip(u,dt){
 const prev=p.mode
 if(fade>0){
  const before=fade
  fade=max(0,fade-dt*1.15)
  if(before>.5&&fade<=.5){
   if(p.mode==='docked'){
    p.mode='shore';shore.enter(p.berth,p.craft);announce(shore.name,'ESCALE')
   }else if(p.craft===GLIDER){
    // Launch from the beach, facing out to sea.
    const a=p.berth
    p.yaw=p.drift=Math.atan2(p.x-a.x,p.z-a.z)
    Object.assign(p,{mode:'takeoff',runway:0,speed:30,dx:0,dy:0,turn:0,lookX:0,lookZ:0,berth:null,moorTime:0})
    p.alt=p.y
    announce('Face au vent','ENVOL')
   }else{
    p.throttleLock=true
    p.mode='water';p.yaw=p.drift=Math.atan2(p.x-p.berth.x,p.z-p.berth.z)
    p.speed=p.dx=p.dy=p.turn=p.lookX=p.lookZ=0
    p.berth=null;p.moorTime=0
    announce('Prêt à repartir','DÉCOLLAGE · '+(gamepadUsed?'RT':touch||innerWidth<=690?'BOUTON DÉCOLLER':'ESPACE'))
   }
  }
 }
 if(p.mode==='shore'){
  if(!fade){
   shore.update(u,dt,time)
   if(!shore.sliding)returning=false
   if(shore.summit&&!returning)startTour()
  }
 }else if(ride){
  rideStep(dt,u)
 }else if(p.mode!=='docked'){
  glide.update(p,u,dt,time);tour.explore(glide.cells)
  atlas.update(p,glide.cells,dt)
  if(p.mode==='docked'){
   fade=1;announceAt=-10
  }else if(p.mode==='water'&&prev==='landing'){
   announce('Au fil de l’eau',p.nearIsland?'ÎLE EN VUE':'LAGON')
  }else if(p.mode==='takeoff'&&prev==='water'){
   note(1400,320,.82,.22,'noise')
   announceAt=-10
  }else if(p.mode==='air'&&p.y>378&&!p.high){
   p.high=true;announce('Au-dessus des nuages','↑  CONTINUE VERS LES ÉTOILES')
  }else if(p.mode==='air'&&p.y>1152&&!p.inOrbit){
   p.inOrbit=true;announce('En apesanteur','ORBITE')
  }else if(p.inOrbit&&p.y<725){
   p.inOrbit=false;announce('Retour vers le lagon','ATMOSPHÈRE')
  }
  if(p.y<220)p.high=false
 }
 if(p.mode!==lastMode){
  lastMode=p.mode;showBindings()
  $('#coast').hidden=$('#roll').hidden=p.mode!=='air'||p.craft===GLIDER
  $('#boost').hidden=!ride&&(['landing','mooring','docked'].includes(p.mode)||p.craft===GLIDER&&p.mode!=='shore')
  $('#roll').textContent=p.mode==='shore'?'TAPER':'TONNEAU'
  $('#boost').textContent=p.mode==='water'?'DÉCOLLER':p.mode==='shore'?'COURIR':'TURBO'
 }
}
function travelHud(){
 const walk=p.mode==='shore',water=p.mode==='water',air=p.mode==='air'
 const sliding=!!ride||walk&&shore.sliding
 const choosing=!!ride?.wait
 if(choosing&&fork.hidden){
  for(const branch of ride.routes){
   const id=branch.side<0?'#leftFork':'#rightFork'
   const metres=round(branch.path.at(-1).d)
   $(id+' span').textContent=metres+' m'
   $(id).setAttribute('aria-label',(branch.side<0?'Gauche, ':'Droite, ')+metres+' mètres')
  }
 }
 fork.hidden=!choosing
 if(choosing){
  leftFork.style.setProperty('--wait',ride.main<0?ride.wait:0)
  rightFork.style.setProperty('--wait',ride.main>0?ride.wait:0)
 }
 colaButton.hidden=fade>0||p.y>=380||walk&&shore.sliding||p.mode==='docked'
 visit.classList.toggle('exit',sliding)
 $('#giant').hidden=!walk||shore.sliding||p.berth.id%3!==2||fade>0
 if(walk)$('#roll').hidden=!shore.armed||shore.sliding
 const docking=p.mode==='mooring'||p.mode==='docked'
 const band=p.y>=1152?'En orbite':p.y>=960?'Haute atmosphère':p.y>=710?'Stratosphère':p.y>=378?'Plein ciel':p.y>200?'Dans les nuages':p.y>45?'Les alizés':'Au ras des vagues'
 const title=ride?'Toboggan géant':walk?shore.name:water?'Sur le lagon':p.mode==='landing'?'Approche':p.mode==='takeoff'?'Décollage':docking?(gliding()?'Sur la plage':'Vers le ponton'):band
 // The upper atmosphere uses compressed distances, leaving low flight 1:1.
 const metres=max(0,p.y-12)+118800*(max(0,p.y-512)/700)**2
 const altitude=metres<1000?round(metres)+' M':(metres/1000).toFixed(1).replace('.',',')+' KM'
 const glider=p.craft===GLIDER,rising=glider&&air&&p.climbing
 const detail=ride?'ÉTAPE '+(ride.count+1)+' / '+tour.links.length:walk?shore.hint:water?(p.nearIsland?'ÎLE EN VUE':'↑ NAVIGUER'):docking?'ESCALE':rising?altitude+'  ·  ASCENDANCE':altitude
 const label=sliding?'SORTIR':air&&glider?'SE POSER':air?(p.y>605?'REDESCENDRE':'AMERRIR'):p.mode==='landing'?'ANNULER':water?p.nearIsland?'ACCOSTER':'DÉCOLLER':'EMBARQUER'
 const text=(id,v)=>{const el=$(id);if(el.textContent!==v)el.textContent=v}
 text('#region',title);text('#height',detail)
 $('#logbook b').style.height=(walk||water?100:Math.max(8,round(p.y/1212*100)))+'%'
 chart.hidden=walk||p.y>=620
 if(!chart.hidden){
  chart.style.opacity=String(clip((620-p.y)/175,0,1)*.92)
  atlas.draw(p,time)
 }
 visit.hidden=fade>0||docking||p.mode==='takeoff'||walk&&!sliding&&!shore.near
 visit.classList.toggle('ready',walk||(water||glider&&air)&&!!p.nearIsland)
 text('#visit span',label);text('#visit kbd',gamepadUsed?'Y':'E')
 const age=time-announceAt
 $('#arrival').style.opacity=String(clip(min(age*3,(2.75-age)*1.6),0,1))
 if(fade>0){
  c.save();c.globalAlpha=Math.sin(fade*PI);box(c,0,0,w,h,'#fff4d8');c.restore()
 }
}

function camera(){
 if(freeFlight){
  scale=min(h/375,w/448)*p.zoom*(portrait?1+.24*clip((p.y-150)/270,0,1):1)
  if(ride){
   ox=w*.5-(p.x*C+p.z*S)*scale
   oy=h*.5-((p.x*S-p.z*C)*.59-p.y*.82)*scale
   return
  }
  const lead=(portrait?.52:1)*(1-.46*p.space)
  const ax=p.x+lead*p.lookX,az=p.z+lead*p.lookZ
  ox=w*.5-(ax*C+az*S)*scale
  oy=h*.51-((ax*S-az*C)*.59-p.y*(.49+.29*clip((p.y-95)/245,0,1)+.04*p.space))*scale
  return
 }
 const free=phase!==0
 const span=portrait?min(h*.66,w*1.1):min(h,w*.67)
 scale=span/(free?512:385)*clip(1.13-p.speed*.0016,.91,1.04)
 const lead=free?125:portrait?100:154
 const ax=p.x+(free?lead*sin(p.yaw):-p.x*.36)
 const az=p.z+lead*cos(p.yaw)
 ox=round(w*.5-(ax*C+az*S)*scale+shake*(Math.random()-.5))
 oy=round(h*(portrait?.465:.5)-((ax*S-az*C)*.59-47)*scale+shake*(Math.random()-.5))
}
const islands=[]
for(let j=-2;j<23;j++){
 for(const s of [-1,1]){
  const size=.68+rand()*.63
  islands.push({x:s*(143+size*69+rand()*43),z:175*j+(s>0?65:0)+rand()*46,size,id:Math.floor(rand()*12)})
  islands.push({x:s*(445+rand()*130),z:210*j+rand()*80,size:1.55,id:Math.floor(rand()*12)})
 }
}
for(let i=0;i<34;i++){
 const a=i/34*TAU
 islands.push({x:cos(a)*750,z:bay+sin(a)*750,size:1.4,id:i%12})
 if(i%4===0)islands.push({x:cos(a)*417,z:bay+sin(a)*382,size:.82,id:i%12})
}
islands.sort((a,b)=>(a.x-b.x)*S-(a.z-b.z)*C)
function island(o){
 const [x,y]=at({...o,y:0}),k=o.size*scale
 if(x<-155*k||x>w+155*k||y<-64*k||y>h+220*k)return
 for(let j=0;j<2;j++){
  const n=1+(time*.3+j/2)%1*.37
  c.globalAlpha=(1.37-n)*.63
  c.strokeStyle='#cffff9';c.lineWidth=1.5*k
  c.beginPath();c.ellipse(x,y,102*k*n,52*k*n,0,0,TAU);c.stroke()
 }
 c.globalAlpha=1
 land(c,o.id,x,y,k,time)
}
function gate(o){
 const [x,y]=at(o),a=o.z-p.z,bright=a<230
 if(a<0||x>w+40||y<-30)return
 const rx=21*scale,ry=23*scale
 const [u,v]=project(o.x,0,o.z)
 oval(c,u,v,rx*.97,ry*.25,'#16588755')
 line(c,u,v,x,y+ry,'#ffffbe70',1)
 c.save();c.translate(x,y);c.rotate(.36)
 for(const [color,size] of [[ink,6],[bright?'#ffd03c':'#ffc03c',4],['#fff4af',1]]){
  c.strokeStyle=color;c.lineWidth=max(1,size*scale)
  c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.stroke()
 }
 for(let i=0;i<4;i++){
  const z=time*1.4+i*PI*.5
  star(c,rx*cos(z),ry*sin(z),bright?3:2)
 }
 c.restore()
 if(bright){
  const good=hypot(o.x-p.x,o.y-p.y)<23
  const [tx,ty]=project(p.x,p.y,o.z)
  const [px,py]=at(p)
  for(let i=1;i<9;i++)box(c,px+(tx-px)*i/9,py+(ty-py)*i/9,2,2,good?white:'#ffffffaa')
  if(!good)line(c,tx,ty,x,y,'#fffada8c',1)
  oval(c,tx,ty,4,4,ink);star(c,tx,ty,3,good?mint:sun)
 }
}
function shadow(o,width,kind,yaw,roll){
 if(freeFlight&&o.y>=300)return
 const [x,y]=project(o.x,0,o.z)
 c.save();c.globalAlpha=.28
 // A compressed mirror image with broken scanlines, followed by a cast shadow.
 const cv=Aircraft.sprite(kind,yaw,kind===3||kind===GLIDER?p.pitch:-.27,roll)
 const s=width*cv.width/(kind===2?154:89)
 c.globalAlpha=freeFlight?max(0,.27-.0012*o.y):.18
 for(let i=0;i<cv.height;i+=5){
  const d=sin(i*1.2+time*5)*3
  c.drawImage(cv,0,i,cv.width,3,x-s*.5+d,y+(cv.height*.5-i)*s/cv.height*.58,s,max(1,s/cv.height*2))
 }
 c.globalAlpha=freeFlight?.46-.00145*o.y:.38;c.translate(x+o.y*.36*scale,y+o.y*.14*scale)
 c.scale(1,.59);c.rotate(yaw)
 if(kind===2)oval(c,0,0,width*.52,width*.15,'#152652')
 else{
  c.scale(width/88*(freeFlight?max(.14,abs(cos(roll))):1),width/88)
  if(kind===GLIDER)path(c,'#102347',0,-25,44,3,41,8,0,11,-41,8,-44,3)
  else path(c,'#102347',-7,-28,7,-28,7,-12,44,-10,44,2,6,2,3,22,14,24,14,29,-14,29,-14,24,-3,22,-6,2,-44,2,-44,-10,-7,-12)
 }
 c.restore()
}
function wake(o){
 const a=theta+p.yaw,u=sin(a),v=-cos(a)*.59
 const [x,y]=project(o.x,0,o.z)
 if(o.y<34||p.boosting){
  for(const s of [-1,1])for(let i=0;i<46;i++){
   const k=(time*101+i*79.307)%83
   const spread=s*(6+k*.32+sin(i*31.6)*k*.2)
   const xx=x+scale*(cos(a)*spread-k*u),yy=y+scale*(sin(a)*spread*.59-k*v-abs(sin(i))*k*.1)
   c.globalAlpha=1-k/85
   line(c,xx,yy,xx-u*5,yy-v*5,i%3?white:mint,1+i%2)
  }
  c.globalAlpha=1
 }
}
function plane(o,enemy){
 const [x,y]=at(o),s=enemy?54:83
 const yaw=theta+(enemy?cos(time*.9+o.seed)*.52:phase?p.yaw:p.dx*.48)
 const roll=enemy?sin(time*1.16+o.seed)*.43:p.bank+(p.spin?p.roll*TAU*(1-p.spin/.58):0)
 const pitch=-.29-(enemy?.09*cos(time+o.seed):p.dy*.22)
 const size=s*scale
 if(x<-size||x>w+size||y<-size||y>h+size)return
 if(!enemy)wake(o)
 // Two wing-tip vapour trails, red on the enemy flights.
 const a=theta+(enemy?0:p.yaw),u=sin(a),v=-cos(a)*.59
 for(const sign of [-1,1]){
  const d=size*.46*sign
  const xx=x+d*cos(yaw)*cos(roll),yy=y+d*(sin(yaw)*.59*cos(roll)+sin(roll)*.78)
  for(let j=1;j<=6;j++){
   c.globalAlpha=(7-j)*(enemy?.06:p.boosting?.16:.085)
   const k=(enemy?7:p.boosting?19:11)*scale
   line(c,xx-(j-1)*k*u,yy-(j-1)*k*v,xx-j*k*u,yy-j*k*v,enemy?'#ffeece':white,p.boosting?2:1)
  }
 }
 c.globalAlpha=1
 // Prop disc, cockpit, wing paint and the rudder rotate as a single airframe.
 const prop=size*.307
 c.save();c.translate(x+sin(yaw)*prop,y-cos(yaw)*prop*.56)
 c.rotate(yaw*.62);oval(c,0,0,size*.14,size*.13,'#fff9e355')
 const angle=time*52
 line(c,cos(angle)*prop*.52,sin(angle)*prop*.48,-cos(angle)*prop*.52,-sin(angle)*prop*.48,white,1)
 c.restore()
 if(!enemy&&p.safe>0&&p.spin===0&&Math.floor(time*15)%2)c.globalAlpha=.42
 Aircraft.draw(c,enemy?1:0,x,y,size,yaw,pitch,roll)
 c.globalAlpha=1
 if(enemy){
  if(o.hot>0)star(c,x,y,6)
  if(o.hp===1)oval(c,x-10,y+9,4,4,'#35254599')
  path(c,ink,x-5,y-size*.5-5,x+5,y-size*.5-5,x,y-size*.5+2)
  path(c,red,x-3,y-size*.5-4,x+3,y-size*.5-4,x,y-size*.5)
 }else if(p.gun>.055){
  for(const s of [-1,1])star(c,x+size*(sin(yaw)*.26+s*cos(yaw)*.18),y+size*(-cos(yaw)*.17+s*sin(yaw)*.1),4,sun)
 }
}
function bossDraw(){
 const [x,y]=at(boss)
 Aircraft.draw(c,2,x,y,301*scale,theta,-.27,phase===2?2.6-winTime:0)
 if(phase===2)return
 for(const o of pods){
  const [u,v]=at(o)
  if(!o.hp){
   oval(c,u,v,10,9,ink)
   for(let j=0;j<5;j++)oval(c,u+sin(j)*5,v-(time*31+j*6)%30,3+j*.75,3+j*.75,j%2?'#383359cc':'#5b496988')
  }else{
   const pulse=sin(time*8)*2
   oval(c,u,v,13+pulse,13+pulse,'#ff334d70')
   oval(c,u,v,10,10,ink);oval(c,u,v,8,8,red);star(c,u,v,4,o.hot>0?white:sun)
   box(c,u-14,v+13,28,5,ink);box(c,u-13,v+14,26*o.hp/14,3,sun)
  }
 }
}
function guide(o,color){
 const [x,y]=at(o)
 if(x>15&&x<w-15&&y>20&&y<h-15)return
 const dx=x-w/2,dy=y-h/2,ratio=min((w/2-24)/abs(dx),(h/2-42)/abs(dy))
 c.save();c.translate(w/2+dx*ratio,h/2+dy*ratio);c.rotate(atan2(dy,dx))
 path(c,ink,11,0,-8,-10,-5,0,-8,10);path(c,color,7,0,-5,-6,-2,0,-5,6)
 c.restore()
}
function patrol(o){
 const [x,y]=at(o)
 if(x<-95||x>w+95||y<-60||y>h+70)return
 c.save();c.translate(x,y);c.scale(scale,scale)
 for(let j=0;j<70;j++){
  const t=(time*32+j*5.87)%60,side=j%2?1:-1
  c.globalAlpha=1-t/60
  box(c,t*.63+side*(8+t*.22),-t*.45+side*5+4*sin(j*51),2+j%7,2,j%2?white:mint)
 }
 c.globalAlpha=1
 oval(c,0,2,23,9,'#0c4e7a99')
 path(c,ink,-24,14,-13,-2,7,-14,20,-7,18,1,-9,15)
 path(c,'#635a82',-21,11,-12,-1,7,-12,18,-7,12,-2,-7,10)
 path(c,red,-19,12,16,-6,16,-2,-9,13)
 box(c,-6,-12,16,11,ink);box(c,-5,-11,13,6,'#a4a7b3');box(c,-3,-10,10,2,ink)
 line(c,5,-11,5,-22,ink,2);box(c,5,-22,10,5,red)
 oval(c,-9,3,7,5,ink);line(c,-8,2,-17*o.side,-3,ink,3)
 c.restore()
 const a=o.shot
 if(!a||a.t<=0)return
 const [u,v]=project(a.x,0,a.z),t=1-a.t/1.52
 const radius=scale*31
 c.strokeStyle=red;c.lineWidth=2
 c.beginPath();c.ellipse(u,v,radius,radius*.59,0,0,TAU);c.stroke()
 c.fillStyle='#ff303958';c.fill()
 c.strokeStyle=white;c.beginPath();c.ellipse(u,v,radius*(1-t),radius*.59*(1-t),0,0,TAU);c.stroke()
 const q=x+(u-x)*t,j=y+(v-y)*t-sin(t*PI)*scale*70
 oval(c,q,j,5,5,ink);star(c,q,j,3,red)
}
function plume(a){
 const [x,y]=project(a.x,0,a.z)
 c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha=1-a.t**2
 for(let j=0;j<3;j++){
  const r=9+a.t*72+j*4
  c.strokeStyle='#dffff8';c.lineWidth=2
  c.beginPath();c.ellipse(0,0,r,r*.59,0,0,TAU);c.stroke()
 }
 for(let i=0;i<42;i++){
  const d=cos(i*13.72)*a.t*48,v=sin(i*1.37)*a.t*30
  const z=max(0,a.t*(1-a.t)*(175+106*sin(i*7.26)))
  line(c,d*.7,v*.7-z*.64,d,v-z,i%2?mint:white,2+i%4)
  box(c,d,v-z-7,3,4,white)
 }
 c.restore()
}
function fighting(){
 for(const b of bullets){
  const [x,y]=at(b)
  const [u,v]=project(b.x-b.vx*.052,b.y,b.z-b.vz*.052)
  line(c,x,y,u,v,'#ff2839',5);line(c,x,y,u,v,sun,2)
  oval(c,x,y,7,7,'#ff273d70');star(c,x,y,4,white)
 }
 for(const a of traces){
  const [x,y]=at(a),[u,v]=at(a.end),k=a.t/.105
  const j=min(1,k+.43)
  line(c,x+(u-x)*k,y+(v-y)*k,x+(u-x)*j,y+(v-y)*j,'#ff9322',3)
  line(c,x+(u-x)*k,y+(v-y)*k,x+(u-x)*j,y+(v-y)*j,white,1.5)
 }
 for(const o of fx){
  const [x,y]=at(o),k=o.t/o.life,r=max(1,o.r*(1-k)*scale)
  c.globalAlpha=1-k**3
  if(o.smoke){
   const col=k<.2?white:k<.44?sun:k<.6?'#ff6431':'#4a3552'
   oval(c,x,y,r+2,r+2,k<.45?'#ff6c30':ink);oval(c,x,y-r*.2,r,r,col)
  }else box(c,x,y,r*1.5,r,k<.4?white:sun)
 }
 c.globalAlpha=1
 if(nearest?.hp>0){
  const [x,y]=at(nearest),d=16+sin(time*9)*2
  for(const a of [-1,1])for(const b of [-1,1]){
   for(const k of [3,1.6]){
    const col=k===3?ink:mint
    line(c,x+a*d,y+b*d,x+a*(d-7),y+b*d,col,k)
    line(c,x+a*d,y+b*d,x+a*d,y+b*(d-7),col,k)
   }
  }
 }
 if(phase===1){
  guide(boss,sun)
  if(salvo<.62){
   const [x,y]=at(p)
   c.strokeStyle=red;c.lineWidth=2;c.beginPath();c.arc(x,y,22+salvo*29,0,TAU);c.stroke()
  }
 }else if(!phase){
  const g=gates.find(a=>!a.passed);if(g)guide(g,sun)
 }
 c.textAlign='center';c.font='italic 20px bar';c.lineWidth=4
 for(const a of popups){
  const [x,y]=at(a),j=y-22-29*(1-a.t)
  c.strokeStyle=ink;c.strokeText(a.label,x,j);c.fillStyle=sun;c.fillText(a.label,x,j)
 }
 if(p.boosting||streak>0)for(let i=0;i<18;i++){
  const x=(i*173+time*642)%w,y=(i*73+time*346)%h
  if(abs(x-w/2)>w*.37||abs(y-h/2)>h*.36)line(c,x,y,x+41,y-26,'#d7ffff88',1)
 }
 if(flash>0)box(c,0,0,w,h,'rgba(255,60,70,'+flash+')')
}
function hud(){
 const set=(sel,s)=>{if($(sel).textContent!==s)$(sel).textContent=s}
 set('#score',num(score));set('#series',chain>0&&combo>=2?'×'+combo:'')
 $('#armor i').style.width=health+'%';$('#armor i').style.background=health<30?red:mint
 $('#fuel i').style.width=p.boost*100+'%'
 set('#speedo b',String(round(p.speed*3.6)))
 const left=pods.filter(o=>o.hp).length
 set('#task span',phase?'ZEPPELIN · '+(3-left)+' / 3 MOTEURS':'RÉCIF CORAIL   ·   '+rings+' / 15')
 $('#route i').style.width=(phase?pods.reduce((a,b)=>a+b.hp,0)/42:p.z/end)*100+'%'
 $('#route i').style.background=phase?red:sun
 const danger=boats.some(({shot:a})=>a?.t>0&&a.t<.58&&p.safe<a.t&&hypot(a.x-p.x,a.z-p.z-p.speed*a.t)<31)
 if(danger){set('#call','⚠ TONNEAU !');notice=time}
 else if(time>notice)set('#call',phase===1&&salvo<.62?'⚠ ESQUIVE !':'')
 $('#roll').style.opacity=p.cd>0?.48:1
}
function title(){
 const x=w*(portrait?.52:.7),y=h*(portrait?.51:.51)+sin(elapsed*1.8)*4,span=min(w*.76,h*.87)
 sea(c,w,h,-elapsed*18,elapsed*12,elapsed)
 land(c,0,x-span*.89,y+span*.57,span/193)
 land(c,2,x+span*.61,y+span*.63,span/219)
 land(c,1,x-span*.54,y-span*.18,span/302)
 land(c,4,x+span*.58,y-span*.46,span/365)
 const a=.87+.1*sin(elapsed*.73),r=-.33+.18*sin(elapsed*1.43)
 for(const s of [-1,1]){
  const dx=span*.43*s*cos(a),dy=span*.43*s*(sin(a)*.56+sin(r)*.81)
  for(let i=0;i<27;i++){
   const j=(i+elapsed*18)%27
   c.globalAlpha=(1-j/27)*.73
   line(c,x+dx-j*span*.031,y+dy+j*span*.021,x+dx-(j+1)*span*.031,y+dy+(j+1)*span*.021,white,2)
  }
 }
 c.globalAlpha=1
 Aircraft.draw(c,1,x+span*.26,y-span*.39+sin(elapsed)*4,span*.22,1.03,-.19,.47)
 if(craft===GLIDER){
  Aircraft.draw(c,GLIDER,x,y,span*.95,a,-.31,r)
 }else{
  c.save();c.translate(x+sin(a)*span*.31,y-cos(a)*span*.19);c.rotate(.57)
  oval(c,0,0,span*.13,span*.16,'#fffad888')
  line(c,cos(elapsed*45)*span*.12,sin(elapsed*45)*span*.16,-cos(elapsed*45)*span*.12,-sin(elapsed*45)*span*.16,white,2)
  c.restore()
  Aircraft.draw(c,0,x,y,span,a,-.31,r)
 }
 star(c,x+span*.32,y+span*.03,3+round(sin(elapsed*3)*2))
}
function sail(){
 if(p.mode==='shore'){
  shore.draw(w,h,time,cola);glide.glow(p,time,w,h);travelHud();return
 }
 if(p.space<.4)glide.world(p,time,scale,w,h,ox,oy)
 if(p.y<500){
  drawSkyFlume(c,project,scale,w,h,time,tour.links,ride)
  cola.draw(c,project,scale)
  if(ride){
   const [x,y]=at(p)
   if(!ride.wait)for(let j=0;j<20;j++){
    const f=(time*2+j*.37)%1
    box(c,x+cos(j*7)*22*f*scale,y+7*scale-36*f*(1-f)*scale,2,3,white)
   }
   slideRider(c,x,y-(6+sin(time*5)*1.6)*scale,.82*scale,sin(time*4)*.36,time,0,false)
   glide.glow(p,time,w,h);travelHud();return
  }
 }
 orbit.draw(p,time,w,h,p.space)
 const yaw=theta+p.yaw,roll=p.bank+(p.spin?p.roll*TAU*(1-p.spin/.58):0)
 const size=93*scale*(1+.43*p.morph)
 if(p.craft===GLIDER){
  shadow(p,size,GLIDER,yaw,roll)
  const [x,y]=at(p)
  Aircraft.draw(c,GLIDER,x,y,size,yaw,-p.pitch,roll)
  glide.soarers(p,time,scale,w,h)
  glide.above(p,time,scale,w,h,ox,oy)
  glide.glow(p,time,w,h)
  travelHud()
  return
 }
 if(p.y<25){
  const [u,v]=project(p.x,0,p.z)
  c.save();c.translate(u,v);c.scale(scale,scale*.59);c.rotate(yaw)
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const f=(time*.53+i/3)%1
   c.globalAlpha=(1-f)*clip((25-p.y)/13,0,1)*.84
   c.lineWidth=1.25;c.strokeStyle='#e2ffff';c.beginPath()
   c.ellipse(side*14,f*min(30,p.speed),5+17*f,21+15*f,0,0,TAU);c.stroke()
  }
  c.restore()
 }
 shadow(p,size,3,yaw,roll)
 const [x,y]=at(p)
 if(p.morph<.2){
  const u=x+sin(yaw)*size*.32*cos(p.pitch)
  const v=y-size*.32*(cos(yaw)*.59*cos(p.pitch)+.81*sin(p.pitch))
  c.save();c.translate(u,v);c.rotate(yaw*.62);c.globalAlpha=1-5*p.morph
  oval(c,0,0,size*.14,size*.13,'#fff9e355')
  const angle=p.propeller
  line(c,cos(angle)*size*.14,sin(angle)*size*.13,-cos(angle)*size*.14,-sin(angle)*size*.13,white,1)
  c.restore()
 }
 rocket(x,y,size,yaw,p.pitch,roll,time,p.morph,p.boosting)
 if(p.space<.4)glide.soarers(p,time,scale,w,h)
 if(p.y<450)glide.above(p,time,scale,w,h,ox,oy)
 if(p.space<.4)glide.glow(p,time,w,h)
 travelHud()
}
function render(){
 camera()
 if(freeFlight){sail();return}
 sea(c,w,h,ox,oy,time)
 const flying=foes.filter(o=>o.hp&&o.z>p.z-110&&o.z<p.z+610)
 const objects=[...flying,p]
 if(phase||p.z>3400)objects.push(boss)
 for(const o of objects)shadow(o,(o===boss?301:o===p?83:54)*scale,o===boss?2:o===p?0:1,theta+(o===p?p.yaw:0),o===p?p.bank:0)
 for(const o of islands)island(o)
 for(const boat of boats)patrol(boat)
 for(const a of splashes)plume(a)
 for(const o of falling){
  const [x,y]=at(o)
  Aircraft.draw(c,1,x,y,54*scale,theta+o.t*o.side,.65*o.t,o.side*o.t*7)
 }
 for(const o of gates)if(!o.passed&&o.z-p.z<560)gate(o)
 objects.sort((a,b)=>at(a)[1]-at(b)[1])
 for(const o of objects)if(o===boss)bossDraw();else plane(o,o!==p)
 fighting();hud()
}
fresh()
let last=performance.now(),acc=0
function frame(now){
 const dt=clip((now-last)/1000,0,.085);last=now;elapsed+=dt
 const input=controls()
 if(state==='title')title()
 if(state==='live'){
  acc+=dt
  while(acc>=1/90){step(1/90,input);acc-=1/90}
  render()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})()
