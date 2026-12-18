// Robo Raid : tir à la première personne en pixel art.
// Le décor est un lancer de rayons sur grille (murs texturés, sol et plafond projetés) dessiné
// dans un tampon basse résolution ; les robots sont des modèles voxel Ply2D (robots.js) vus
// sous l'angle réel qui les sépare du joueur. Tout est synthétisé : aucune image externe.
(()=>{
'use strict'
const $=s=>document.querySelector(s),view=$('#view'),c=view.getContext('2d',{alpha:false})
const {min,max,abs,floor,ceil,round,cos,sin,atan2,hypot,PI,random}=Math,TAU=2*PI
const clip=(x,l,h)=>max(l,min(h,x)),wrap=a=>atan2(sin(a),cos(a))
const touch=matchMedia('(pointer:coarse)').matches
// Palette commune à Pixel Club. Les couleurs sont stockées en ABGR pour l'ImageData.
const P={ink:0x17172f,navy:0x232650,steel:0x4b5684,plate:0x7c86b4,pale:0xc9cfe8,pink:0xff4f9a,mint:0x54fff4,
 gold:0xffc531,amber:0xf08a24,violet:0x5a3f8c,plum:0x3a2a62,red:0xff3049,cobalt:0x1f6bf2,white:0xfff6dc,
 orange:0xff8a1f,teal:0x1d8a9a,floor:0x2a2d5c,deep:0x1b1940}
const abgr=n=>(0xff000000|(n&255)<<16|(n&0xff00)|(n>>16&255))>>>0
// Brume et néon d'accent propres à chaque étage (r,g,b de la brume, couleur d'accent).
const MOODS=[{fog:[44,16,82],acc:P.pink},{fog:[86,24,26],acc:P.orange},{fog:[10,44,70],acc:P.mint}]
let FOG=MOODS[0].fog,ACC=MOODS[0].acc
// Brume par paliers, comme l'éclairage de Ply2D : la distance choisit une bande, jamais un dégradé.
const BAND=[1,.84,.69,.55,.43,.33,.25]
const bandOf=d=>d<2?0:d<3.2?1:d<4.6?2:d<6.2?3:d<8?4:d<10.5?5:6
function shade(px,k){
 const r=px&255,g=px>>8&255,b=px>>16&255,q=1-k
 return (0xff000000|(b*k+FOG[2]*q)<<16|(g*k+FOG[1]*q)<<8|(r*k+FOG[0]*q))>>>0
}
// Les pixels lumineux (néons, écrans, yeux) traversent la brume : ils ne perdent qu'un tiers.
const glowK=k=>1-(1-k)*.3

// ---------- Textures 32×32 générées pixel par pixel ----------
function texture(paint){
 const px=new Uint32Array(1024),emi=new Uint8Array(1024)
 const put=(x,y,col,e=0)=>{if(x>=0&&x<32&&y>=0&&y<32){px[y*32+x]=abgr(col);emi[y*32+x]=e}}
 const box=(x,y,w,h,col,e=0)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,col,e)}
 paint(box,put)
 return BAND.map(k=>px.map((p,i)=>shade(p,emi[i]?glowK(k):k)))
}
const bevel=(box,x,y,w,h,base,lit,dark)=>{box(x,y,w,h,base);box(x,y,w,1,lit);box(x,y,1,h,lit);box(x,y+h-1,w,1,dark);box(x+w-1,y,1,h,dark)}
const keyDoor=on=>texture((box,put)=>{
 for(let y=0;y<32;y++)for(let x=0;x<32;x++)put(x,y,(x+y>>2)&1?P.red:P.ink)
 bevel(box,8,6,16,20,P.steel,P.pale,P.ink);bevel(box,10,8,12,8,P.ink,P.ink,P.navy)
 box(12,10,8,4,on?P.mint:P.red,1);box(11,19,10,3,P.navy);box(12,20,8,1,on?P.mint:P.red,1)
})
let TEX,FLOOR,LIFTFLOOR,CEIL,LAMP
function buildTextures(){
TEX={
 panel:texture((box,put)=>{
  bevel(box,0,0,32,16,P.navy,P.plate,P.ink);bevel(box,0,16,32,16,P.navy,P.steel,P.ink)
  box(0,15,32,2,P.ink);box(0,15,32,1,ACC,1)
  for(const [x,y] of [[3,3],[27,3],[3,11],[27,11],[3,20],[27,20],[3,27],[27,27]])box(x,y,2,2,P.gold)
  bevel(box,9,4,14,8,P.ink,P.ink,P.steel);for(let i=10;i<22;i+=2)box(i,5,1,6,P.steel)
  box(13,22,6,4,P.ink);box(14,23,2,2,P.mint,1);box(17,23,1,2,P.red,1)
 }),
 neon:texture((box)=>{
  box(0,0,32,32,P.plum)
  for(const y of [0,13,26])bevel(box,0,y,32,6,P.violet,P.plate,P.ink)
  for(const y of [7,20]){box(0,y,32,4,P.ink);box(0,y+1,32,2,P.pink,1);box(0,y+1,32,1,P.white,1)}
  box(15,0,2,32,P.ink)
 }),
 screen:texture((box,put)=>{
  box(0,0,32,32,P.ink);bevel(box,2,3,28,20,P.steel,P.plate,P.ink)
  box(4,5,24,16,P.teal,1)
  for(let y=5;y<21;y+=2)box(4,y,24,1,0x23b5b5,1)
  for(let i=0;i<9;i++)box(6+i*2,17-((i*7)%9),1,(i*7)%9+2,P.mint,1)
  box(20,7,6,1,P.white,1);box(20,9,4,1,P.white,1);box(20,11,5,1,P.white,1)
  for(const [x,col] of [[5,P.red],[9,P.gold],[13,P.mint]])box(x,26,2,2,col,1)
  bevel(box,18,25,10,4,P.navy,P.steel,P.ink)
 }),
 pipes:texture((box)=>{
  box(0,0,32,32,P.plum)
  for(const x of [2,12,22]){box(x,0,8,32,P.amber);box(x+1,0,3,32,P.gold);box(x+6,0,2,32,0xa34b17);box(x+2,0,1,32,P.white)}
  for(const y of [5,24]){box(0,y,32,3,P.ink);for(const x of [2,12,22])box(x-1,y,10,3,P.steel)}
 }),
 hazard:texture((box,put)=>{
  bevel(box,0,0,32,20,P.steel,P.pale,P.ink);bevel(box,4,4,24,10,P.navy,P.ink,P.plate)
  box(6,6,20,2,P.orange,1);box(6,10,12,2,P.orange,1)
  for(let y=20;y<32;y++)for(let x=0;x<32;x++)put(x,y,(x+y>>2)&1?P.gold:P.ink)
 }),
 lift:texture((box,put)=>{
  bevel(box,0,0,32,32,P.gold,P.white,P.amber);bevel(box,3,3,26,26,P.ink,P.ink,P.navy)
  for(let i=0;i<3;i++)for(let k=0;k<5;k++){put(16-k,9+i*6+k,P.mint,1);put(15+k,9+i*6+k,P.mint,1)}
 }),
 door:texture((box)=>{
  bevel(box,0,0,32,32,P.cobalt,0x5aa8ff,P.ink);box(15,0,2,32,P.ink)
  box(0,3,32,2,P.gold);box(0,27,32,2,P.gold)
  bevel(box,8,8,16,7,P.ink,P.ink,P.navy);box(9,9,14,5,P.mint,1);box(9,9,14,1,P.white,1)
  box(12,18,8,4,P.navy);box(13,19,6,2,P.gold)
 }),
 locked:null,unlocked:null,
}
TEX.locked=keyDoor(false);TEX.unlocked=keyDoor(true)
FLOOR=texture((box,put)=>{
 for(const [x,y,col] of [[0,0,P.floor],[16,0,0x25285a],[0,16,0x25285a],[16,16,P.floor]])bevel(box,x,y,16,16,col,0x3a3f78,P.deep)
 box(7,7,2,2,0x3a3f78);box(23,23,2,2,0x3a3f78)
})
LIFTFLOOR=texture((box,put)=>{
 for(let y=0;y<32;y++)for(let x=0;x<32;x++)put(x,y,(x>>3)+(y>>3)&1?P.gold:P.amber)
 for(let k=0;k<8;k++){put(16-k,10+k,P.white,1);put(15+k,10+k,P.white,1)}
})
CEIL=texture((box)=>{bevel(box,0,0,32,32,P.deep,0x24224f,0x100e28);box(15,0,2,32,0x100e28)})
LAMP=texture((box)=>{bevel(box,0,0,32,32,P.deep,0x24224f,0x100e28);bevel(box,6,6,20,20,P.steel,P.plate,P.ink);box(8,8,16,16,P.pale,1);box(8,8,16,4,P.white,1);box(8,23,16,1,ACC,1)})
}
const WALLS={'#':'panel','=':'neon','%':'screen','&':'pipes','@':'hazard','|':'lift'}

// ---------- Étages ----------
// Murs : # panneau, = néon, % écrans, & tuyaux, @ danger, | ascenseur. D porte, K porte à carte,
// E plancher de l'ascenseur (sortie). Entités : P départ, d drone, w sentinelle, m sentinelle
// chromée, G gardien, h soin, c carte, s surcharge, b baril, x caisse, v bouche d'aération
// (des drones en sortent quand l'alarme se déclenche).
const LEVELS=[
 {name:'L’ATELIER',par:100,map:[
 '########################',
 '#P.....#.....=.....#####',
 '#......#..d..=..h..#...#',
 '#..x...D.....=.....D.c.#',
 '#......#..b.....w..#...#',
 '###D####.....=.....##D##',
 '#......####.===.####...#',
 '#..d...=.........=.....#',
 '#......D....w....D..b..#',
 '#..h...=.........=.....#',
 '#......####...####.....#',
 '####K###..#...#..###D###',
 '#EEEE|....#.s.#.......v#',
 '#EEEE|.w..D...D..d..h..#',
 '#EEEE|..v.#...#........#',
 '########################']},
 {name:'LA FONDERIE',par:140,map:[
 '##########################',
 '#P..&.....&......@.......#',
 '#...&..d..&..m...@...h...#',
 '#...D.....D......D.......#',
 '#...&.....&..b...@...w...#',
 '#####.....&&&&D&&@&&D&&&&#',
 '#h..&..............&.....#',
 '#...&...x.....x....&..d..#',
 '#...D..............D.....#',
 '#...&..m.....w.....&..s..#',
 '#&&D&&&&&&...&&&&&&&&&&D&#',
 '#.......@.....@..........#',
 '#..d....@..b..@....m.....#',
 '#.......D.....D..........#',
 '#..c..v.@.....@..v.....d.#',
 '#@@@@@@@@@K@@@@@@@@@@@@@@#',
 '##########EEEE############',
 '##########################']},
 {name:'LE CŒUR',par:170,map:[
 '########################',
 '#P...%.........%.......#',
 '#....%..d...w..%...h...#',
 '#....D.........D.......#',
 '#....%...b.....%...m...#',
 '#%%D%%%%%%.%%%%%%%%%D%%#',
 '#......................#',
 '#..x....=......=....x..#',
 '#......................#',
 '#...b.......G.......b..#',
 '#......................#',
 '#..x....=......=....x..#',
 '#.h..................h.#',
 '#......................#',
 '#..v................v..#',
 '#%%%%%%%%%%K%%%%%%%%%%%#',
 '##########EEE###########',
 '########################']},
]

// ---------- Rendu ----------
let W=0,H=0,F=1,img,buf,zbuf,horizon
function resize(){
 const portrait=innerWidth<innerHeight
 const k=portrait?max(innerWidth/240,innerHeight/420):max(innerWidth/480,innerHeight/270)
 view.width=W=max(120,round(innerWidth/k));view.height=H=max(120,round(innerHeight/k))
 // Focale : environ 85° de champ en paysage ; en portrait on garde des murs lisibles.
 F=min(H*.98,W*.74)
 img=c.createImageData(W,H);buf=new Uint32Array(img.data.buffer);zbuf=new Float32Array(W)
 c.imageSmoothingEnabled=false
}
resize();addEventListener('resize',resize)

// ---------- Son : synthèse WebAudio, rien ne démarre avant un geste du joueur ----------
let ac,master,noise,music,musicGain,sound=true
function initSound(){
 if(!sound)return
 if(ac){ac.resume().catch(()=>{});return}
 ac=new AudioContext()
 const comp=ac.createDynamicsCompressor()
 master=ac.createGain();master.gain.value=.6;master.connect(comp).connect(ac.destination)
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
 const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1
 const raw=Uint8Array.from(atob(samples.neon),x=>x.charCodeAt(0))
 ac.decodeAudioData(raw.buffer).then(b=>{
  music=ac.createBufferSource();music.buffer=b;music.loop=true
  musicGain=ac.createGain();musicGain.gain.value=.36;music.connect(musicGain).connect(master);music.start()
 }).catch(()=>{})
}
function note(a,b,d,level=.15,type='sine',delay=0){
 if(!ac||!sound||ac.state!=='running')return
 const t=ac.currentTime+delay,g=ac.createGain(),o=type==='noise'?ac.createBufferSource():ac.createOscillator()
 let freq
 if(type==='noise'){const f=ac.createBiquadFilter();f.type='lowpass';o.buffer=noise;o.connect(f).connect(g);freq=f.frequency}
 else{o.type=type;o.connect(g);freq=o.frequency}
 freq.setValueAtTime(a,t);freq.exponentialRampToValueAtTime(b,t+d)
 g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
 g.connect(master);o.start(t);o.stop(t+d+.02)
}
const sfx={
 shot:hot=>{
  note(hot?185:148,42,.13,hot?.32:.23,'triangle')
  note(hot?1760:1240,hot?280:180,.115,.115,'sawtooth')
  note(6000,680,.052,.18,'noise')
  note(hot?820:590,hot?1530:930,.07,.058,'sine',.018)
 },
 splash:hot=>{note(4100,400,.115,.09,'noise');note(hot?340:235,78,.085,.09,'triangle')},
 hit:()=>{note(210,44,.145,.32);note(5200,310,.105,.28,'noise');note(1070,660,.075,.09,'square')},
 crit:()=>{note(1500,1480,.1,.12);note(2250,2200,.14,.09,'sine',.04)},
 ping:()=>{note(2600,1900,.09,.1,'square');note(5000,3000,.04,.05,'noise')},
 zap:()=>note(1200,500,.1,.08,'square'),
 orb:()=>note(420,880,.28,.1,'triangle'),
 streak:n=>{
  const pitch=[392,494,587,784,988,1175,1319,1568][n-1]
  note(pitch,pitch*.995,.14,.12,'triangle',.065)
  note(pitch*1.5,pitch*1.48,.21,.08,'sine',.118)
  if(n>=3)note(pitch*2,pitch*2,.2,.05,'sine',.18)
 },
 boom:k=>{note(150,30,.55,.45*k);note(4200,90,.8,.9*k,'noise');note(90,25,.6,.3*k,'triangle',.06)},
 pick:()=>[660,880,1320].forEach((f,i)=>note(f,f*1.01,.09,.1,'square',i*.06)),
 door:()=>note(380,900,.3,.06,'noise'),
 hurt:()=>{note(220,70,.22,.2,'sawtooth');note(900,200,.15,.2,'noise')},
 over:()=>{for(let i=0;i<3;i++)note(330,160,.11,.09,'square',i*.12)},
 dash:()=>note(1400,260,.2,.18,'noise'),
 dodge:()=>{note(900,1800,.12,.08,'triangle');note(1350,2700,.12,.05,'triangle',.05)},
 alarm:()=>{for(let i=0;i<4;i++){note(660,880,.22,.08,'square',i*.45);note(880,660,.22,.08,'square',i*.45+.22)}},
}

// ---------- État ----------
let state='title',L,grid,cols,rows,doors,ents,shots,parts,pops,vents,flow,flowT=0
let p,score=0,floorScore=0,level=0,combo=0,lastKill=-9,time=0,levelTime=0,shake=0,hurt=0,flash=0,muzzle=0,recoil=0
let bolts=[],rings=[],kickTime=1,charged=false,confirmTime=0,confirmGold=false
let alarmAt=0,bossOn=false,notice=0,best=0,aim={e:null,crit:false,d2:1e9,exact:false},wallHit=0
try{const n=Number(localStorage.raidRecord);if(Number.isSafeInteger(n)&&n>0)best=n}catch{}
const num=n=>String(n).padStart(6,'0')
$('#best').textContent=best?'RECORD · '+num(best):''
const SOLID=1,DOOR=2,KEY=3
const cell=(x,y)=>x<0||y<0||x>=cols||y>=rows?'#':grid[y][x]
function solidAt(x,y){
 const ch=cell(floor(x),floor(y))
 if(WALLS[ch])return true
 if(ch==='D'||ch==='K')return doors.get(floor(y)*cols+floor(x)).open<.8
 return blockers.has(floor(y)*cols+floor(x))
}
let blockers=new Set()
function load(n){
 L=LEVELS[n];rows=L.map.length;cols=L.map[0].length
 ;({fog:FOG,acc:ACC}=MOODS[n]);buildTextures()
 grid=L.map.map(r=>r.split(''));doors=new Map();ents=[];shots=[];parts=[];pops=[];vents=[];blockers=new Set()
 alarmAt=0;bossOn=false;flow=new Int16Array(cols*rows)
 const kinds={d:'drone',w:'walker',m:'chrome',G:'guardian'}
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const ch=grid[y][x],cx=x+.5,cy=y+.5
  if(ch==='D'||ch==='K')doors.set(y*cols+x,{x,y,open:0,hold:0,key:ch==='K'})
  if(WALLS[ch]||ch==='D'||ch==='K'||ch==='E'||ch==='.')continue
  grid[y][x]='.'
  if(ch==='P')p={x:cx,y:cy,a:0,hp:100,heat:0,lock:0,fireT:0,dash:0,dashCd:0,dx:1,dy:0,inv:0,surge:0,card:false,shots:0,hits:0,taken:0,bob:0,moving:0}
  else if(kinds[ch])ents.push(robot(kinds[ch],cx,cy))
  else if(ch==='h'||ch==='c'||ch==='s')ents.push({kind:{h:'heal',c:'card',s:'surge'}[ch],pick:true,x:cx,y:cy,z:0,spin:random()*TAU})
  else if(ch==='b'){ents.push({kind:'barrel',x:cx,y:cy,z:0,hp:2,flash:0,prop:true});blockers.add(y*cols+x)}
  else if(ch==='x'){ents.push({kind:'crate',x:cx,y:cy,z:0,prop:true,a:random()<.5?0:PI/4});blockers.add(y*cols+x)}
  else if(ch==='v')vents.push({x:cx,y:cy})
 }
 // Orienter le départ vers la case ouverte la plus proche.
 for(const a of [0,PI/2,PI,-PI/2])if(!solidAt(p.x+cos(a)*.9,p.y+sin(a)*.9)){p.a=a;break}
 bolts=[];rings=[];kickTime=1;muzzle=recoil=confirmTime=0
 delete $('#stats').dataset.pay
 levelTime=0;combo=0;lastKill=-9;healUntil=0;hurt=shake=flash=0
 resetPlan()
 prewarm()
}
function robot(kind,x,y){
 const hp={drone:2,walker:6,chrome:6,guardian:70}[kind]
 return {kind,x,y,z:kind==='drone'?.42:0,a:random()*TAU,hp,max:hp,awake:false,cool:1+random(),t:0,state:'walk',flash:0,anim:random()*9,
  vx:0,vy:0,jolt:0,side:random()<.5?-1:1,dying:-1,phase:0,robot:true,r:kind==='guardian'?.55:.28}
}
// Prérendu des angles pour éviter les saccades au premier regard sur un robot.
function prewarm(){
 const kinds=new Set(ents.filter(e=>e.robot).map(e=>e.kind))
 if(L===LEVELS[2]||vents.length)kinds.add('drone')
 for(const k of kinds)for(let q=0;q<16;q++)for(let f=0;f<3;f++)Robots.sprite(k,q*TAU/16,f)
}

// ---------- Lancer de rayons ----------
function castColumn(x,px,py,dx,dy,rx,ry){
 const cam=(x-W/2)/F,rdx=dx+rx*cam,rdy=dy+ry*cam
 let mx=floor(px),my=floor(py)
 const ddx=abs(1/rdx),ddy=abs(1/rdy),sx=rdx<0?-1:1,sy=rdy<0?-1:1
 let sdx=(rdx<0?px-mx:mx+1-px)*ddx,sdy=(rdy<0?py-my:my+1-py)*ddy
 let side=0,dist=30,tex=null,u=0
 for(let i=0;i<64;i++){
  if(sdx<sdy){sdx+=ddx;mx+=sx;side=0}else{sdy+=ddy;my+=sy;side=1}
  const ch=cell(mx,my)
  if(WALLS[ch]){
   dist=side?sdy-ddy:sdx-ddx
   const w=side?px+dist*rdx:py+dist*rdy
   u=w-floor(w);if(side===0&&rdx>0||side===1&&rdy<0)u=1-u
   tex=TEX[WALLS[ch]];break
  }
  if(ch==='D'||ch==='K'){
   // Porte coulissante plantée au milieu de sa case.
   const half=side?sdy-ddy*.5:sdx-ddx*.5
   if(half>(side?sdx:sdy))continue
   const w=side?px+half*rdx:py+half*rdy,fr=w-floor(w),d=doors.get(my*cols+mx)
   if(fr<d.open)continue
   dist=half;u=fr-d.open
   tex=ch==='K'?(p.card?TEX.unlocked:TEX.locked):TEX.door;break
  }
 }
 return {dist,tex,u,side,rdx,rdy}
}
function render(){
 const camZ=.5,sh=shake>0?(random()-.5)*shake*6:0
 horizon=H/2+sh+(p.moving?sin(p.bob)*1.6:0)+recoil*2
 const dx=cos(p.a),dy=sin(p.a),rx=-dy,ry=dx
 for(let x=0;x<W;x++){
  const r=castColumn(x,p.x,p.y,dx,dy,rx,ry),d=max(.05,r.dist)
  zbuf[x]=d
  const top=horizon-(1-camZ)*F/d,bot=horizon+camZ*F/d,span=bot-top
  const y0=max(0,floor(top)),y1=min(H,floor(bot))
  if(r.tex){
   const b=min(6,bandOf(d)+r.side),tb=r.tex[b],tu=min(31,floor(r.u*32))
   for(let y=y0;y<y1;y++)buf[y*W+x]=tb[min(31,floor((y-top)/span*32))*32+tu]
  }
  // Sol et plafond : chaque pixel retrouve sa position sur la carte.
  for(let y=y1;y<H;y++){
   const rd=camZ*F/(y-horizon+.5),wx=p.x+r.rdx*rd,wy=p.y+r.rdy*rd
   const cx=floor(wx),cy=floor(wy),t=cell(cx,cy)==='E'?LIFTFLOOR:FLOOR
   buf[y*W+x]=t[bandOf(rd)][(floor((wy-cy)*32)&31)*32+(floor((wx-cx)*32)&31)]
  }
  for(let y=0;y<y0;y++){
   const rd=(1-camZ)*F/(horizon-y+.5),wx=p.x+r.rdx*rd,wy=p.y+r.rdy*rd
   const cx=floor(wx),cy=floor(wy),t=(cx+cy*3)%4===0?LAMP:CEIL
   buf[y*W+x]=t[bandOf(rd)][(floor((wy-cy)*32)&31)*32+(floor((wx-cx)*32)&31)]
  }
 }
 wallHit=zbuf[W>>1]
 drawSprites(dx,dy)
 c.putImageData(img,0,0)
 overlay()
}
// Projection d'un point du monde : renvoie [x écran, profondeur, échelle].
function project(x,y,dx,dy){
 const ox=x-p.x,oy=y-p.y,depth=ox*dx+oy*dy
 if(depth<.12)return null
 const lat=-ox*dy+oy*dx
 return [W/2+lat/depth*F,depth]
}
function drawSprites(dx,dy){
 aim={x:p.x,y:p.y,angle:p.a,depth:wallHit,e:null,crit:false,d2:1e9,exact:false}
 const list=[]
 for(const e of ents){
  const pr=project(e.x,e.y,dx,dy);if(!pr)continue
  list.push([pr[1],0,e,pr[0]])
 }
 for(const s of shots){const pr=project(s.x,s.y,dx,dy);if(pr)list.push([pr[1],1,s,pr[0]])}
 for(const q of parts){const pr=project(q.x,q.y,dx,dy);if(pr)list.push([pr[1],2,q,pr[0]])}
 for(const group of [bolts,rings])for(const q of group){
  const pr=project(q.x,q.y,dx,dy);if(pr)list.push([pr[1],3,q,pr[0]])
 }
 list.sort((a,b)=>b[0]-a[0])
 const ax=W>>1,ay=round(horizon),R=touch?7:3
 for(const [depth,type,o,sx] of list){
  if(type===1){orb(o,sx,depth);continue}
  if(type===2){particle(o,sx,depth);continue}
  if(type===3){plasmaSprite(o,sx,depth);continue}
  const e=o
  let s
  const rel=wrap((e.a??0)-atan2(p.y-e.y,p.x-e.x))
  if(e.robot){
   const f=e.kind==='drone'?floor(e.anim*14)%2:e.state==='aim'?2:e.moving?floor(e.anim*5)%2:0
   const spread=e.dying>.06?1.16:1
   s=Robots.sprite(e.kind,rel,f,.3,spread)
  }else if(e.pick)s=Robots.sprite(e.kind,e.spin,0)
  else s=Robots.sprite(e.kind,e.kind==='crate'?rel:0,0)
  const k=F/(depth*Robots.VOX),gy=horizon+(.5-(e.z+(e.pick?.12+sin(e.spin*2)*.05:0)))*F/depth
  const jolt=e.jolt||0
  const ky=k*(1-jolt*.12),invY=1/ky
  const left=sx-s.ax*k,top=gy-s.ay*ky-jolt*k*4.8
  const c0=max(0,ceil(left)),c1=min(W-1,ceil(left+s.w*k)-1)
  if(c0>c1)continue
  const band=bandOf(depth),kk=BAND[band],gk=glowK(kk),white=e.flash>0||e.dying>=0&&floor(e.dying*30)%2
  const r0=max(0,ceil(top)),r1=min(H-1,ceil(top+s.h*ky)-1),inv=1/k
  for(let x=c0;x<=c1;x++){
   if(depth>=zbuf[x])continue
   const u=floor((x-left)*inv),near=abs(x-ax)<=R
   for(let y=r0;y<=r1;y++){
    const i=floor((y-top)*invY)*s.w+u,px=s.data[i]
    if(!px)continue
    const glow=s.emi[i]
    // Laisser les contours et les points faibles lisibles pendant l'impact.
    buf[y*W+x]=white&&!glow&&px!==0xff2f1717?
     0xffb0b0b0+((px&0xfcfcfc)>>>2):shade(px,glow?gk:kk)
    // Le sprite le plus proche sous le viseur gagne. Cibles : robots vivants et barils ;
    // une caisse ou un robot en train d'exploser arrête le tir (cible nulle) ; les bonus
    // flottants ne bloquent rien.
    if(near&&abs(y-ay)<=R&&!e.pick){
     const t=e.robot?(e.dying<0?e:null):e.kind==='barrel'?e:null
     const d2=(x-ax)**2+(y-ay)**2,crit=!!glow&&!!t
     if(d2===0||!aim.exact&&d2<=aim.d2){
      aim.e=t;aim.crit=crit;aim.d2=d2;aim.exact=d2===0;aim.depth=depth
     }
    }
   }
  }
 }
}
// Les projectiles et leurs éclats passent par le même tri et le même tampon de
// profondeur que les robots. Une traînée reste dans la pièce quand on pivote.
function plasmaSprite(o,sx,depth){
 const cy=horizon+(.5-o.z)*F/depth
 const t=o.age/o.duration,ring=o.ring
 const r=ring?clip(o.size*(.18+.82*(1-(1-t)**3))*F/depth,3,H*.24)
             :clip(o.size*F/depth,2.4,H*.052)
 const edge=ceil(r*1.65),x0=max(0,floor(sx-edge)),x1=min(W-1,ceil(sx+edge))
 const y0=max(0,floor(cy-edge)),y1=min(H-1,ceil(cy+edge))
 const core=abgr(P.white),light=abgr(o.hot?P.gold:P.mint),rim=abgr(o.hot?P.orange:P.cobalt)
 for(let x=x0;x<=x1;x++){
  if(depth>=zbuf[x])continue
  const dx=(x-sx)/r
  for(let y=y0;y<=y1;y++){
   const dy=(y-cy)/r,d=dx*dx+dy*dy
   if(d>2.65)continue
   const i=y*W+x
   if(o.flame){
    const f=d/(1-t)
    if(f<1)buf[i]=f+t*1.55<.55?core:f+t*1.3<.95?light:f+t<1.38?rim:abgr(P.red)
   }else if(ring){
    // Le cœur s'efface en premier pour dégager le point faible.
    if(d<1&&d>.56+.44*t){
     if(t>.42&&abs(dx*dy)<(t-.42)*.88)continue
     buf[i]=d>.88?rim:t<.32?core:light
    }
    else if(t<.42&&d<1-t*2.35)buf[i]=d<.26?core:light
    else if(t<.35&&min(abs(dx),abs(dy))<.06*(1-t))buf[i]=light
    else continue
   }else if(d<=1){
    buf[i]=d<.34?core:d<.73?light:rim
   }else{
    const v=buf[i],k=(2.65-d)*.5
    buf[i]=0xff000000|min(255,(v&255)+k*(o.hot?150:20))|
      min(255,((v>>8)&255)+k*(o.hot?65:120))<<8|min(255,((v>>16)&255)+k*(o.hot?16:160))<<16
   }
  }
 }
}
function energyRing(x,y,z,size,hot,duration){
 rings.push({x,y,z,size,hot,duration,age:0,ring:true})
}
function orb(s,sx,depth){
 const r=max(1.5,s.r*F/depth),cy=horizon+(.5-s.z)*F/depth
 const x0=max(0,floor(sx-r)),x1=min(W-1,ceil(sx+r)),y0=max(0,floor(cy-r)),y1=min(H-1,ceil(cy+r))
 const core=abgr(P.white),ring=abgr(s.col),rim=abgr(P.ink)
 for(let x=x0;x<=x1;x++){
  if(depth>=zbuf[x])continue
  for(let y=y0;y<=y1;y++){
   const d=hypot(x-sx,y-cy)/r
   if(d<=1)buf[y*W+x]=d<.45?core:d<.85?ring:rim
  }
 }
}
function particle(q,sx,depth){
 if(depth<.4)return
 if(q.streak){
  // Traits courts dans le sens du rebond, même quand la caméra tourne.
  const k=F/depth,sy=horizon+(.5-q.z)*k
  const dx=(-q.vx*sin(p.a)+q.vy*cos(p.a))*k*.031,dy=-q.vz*k*.031
  const steps=clip(ceil(max(abs(dx),abs(dy))),1,16)
  for(let i=0;i<steps;i++){
   const x=round(sx-dx*i/steps),y=round(sy-dy*i/steps)
   if(x<0||x>=W||y<0||y>=H||depth>=zbuf[x])continue
   const j=y*W+x
   buf[j]=i<3?abgr(P.white):q.col
   if(i<steps*.6&&y+1<H)buf[j+W]=q.col
  }
  return
 }
 const s=clip(round(q.size*F/depth),1,q.chunk?12:6),cy=round(horizon+(.5-q.z)*F/depth-s/2),x0=round(sx-s/2)
 const col=q.glow?q.col:shade(q.col,BAND[bandOf(depth)])
 for(let x=max(0,x0);x<min(W,x0+s);x++){
  if(depth>=zbuf[x])continue
  for(let y=max(0,cy);y<min(H,cy+s);y++){
   if(!q.chunk||s<4)buf[y*W+x]=col
   else if(y===cy+s-1||x===x0)buf[y*W+x]=abgr(P.ink)
   else if(y===cy)buf[y*W+x]=0xff606060+((col&0xfefefe)>>>1)
   else buf[y*W+x]=col
  }
 }
}
// Arme, viseur, éclairs et textes flottants : dessinés par-dessus l'image projetée.
function overlay(){
 const dx=cos(p.a),dy=sin(p.a)
 for(const q of pops){
  const pr=project(q.x,q.y,dx,dy);if(!pr||pr[1]>=zbuf[clip(round(pr[0]),0,W-1)]+.5)continue
  const y=horizon+(.5-q.z)*F/pr[1]
  c.font='8px pix';c.textAlign='center';c.fillStyle='#17172f';c.fillText(q.text,round(pr[0])+1,round(y)+1)
  c.fillStyle=q.col;c.fillText(q.text,round(pr[0]),round(y))
 }
 // Recul amorti autour de la poignée, sans dévier la visée.
 const {gx,gy,scale,tilt,mx,my}=blasterPose()
 const gf=muzzle>0?1:p.lock>0?3:p.surge>0||p.heat>=60&&p.heat<=92?2:0
 c.save();c.translate(round(gx),round(gy));c.rotate(tilt)
 // Gant et manche du pilote. Le poignet reste ancré pendant la remontée.
 c.save();c.scale(scale,scale)
 const sleeve=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 sleeve(-9,-12,18,14,'#110f29');sleeve(-7,-8,19,15,'#110f29')
 sleeve(-5,0,20,30,'#110f29');sleeve(-3,0,16,30,'#414979')
 sleeve(-7,-10,14,10,'#414979');sleeve(-5,-5,15,9,'#292752')
 sleeve(-8,-10,3,7,'#808bc1');sleeve(-7,-4,3,4,'#586eac')
 sleeve(-4,4,16,3,'#1085ad');sleeve(-4,4,11,2,charged?'#ffcd49':'#54fff4')
 sleeve(6,7,5,22,'#292752');sleeve(-3,8,2,19,'#6676b2')
 c.restore()
 Robots.draw(c,'blaster',0,0,scale,2.84,gf,.62)
 c.restore()
 if(muzzle>0){
  const r=round((4+9*muzzle/.055)*scale),color=charged?'#ffb028':'#42fffc'
  const g=c.createRadialGradient(mx,my,0,mx,my,r*1.6)
  g.addColorStop(0,'#fffbe0');g.addColorStop(.24,color);g.addColorStop(1,color+'00')
  c.save();c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(mx-2*r,my-2*r,r*4,r*4);c.restore()
  c.fillStyle='#fffee6'
  for(let i=0;i<5;i++){
   const a=i*TAU/5+p.shots*2
   for(let j=1;j<=6;j++){
    const w=7-j
    c.fillRect(round(mx+cos(a)*j*r/6-w/2),round(my+sin(a)*j*r/6-w/2),w,w)
   }
  }
 }
 // Viseur : rose sur un robot, doré et en crochets sur un point faible.
 const cx=W>>1,cy=round(horizon)
 const col=aim.e?(aim.crit?'#ffd433':'#ff4f9a'):'#fff6dc',gap=(aim.e?3:2)+round(recoil*2)
 c.fillStyle='#17172f'
 for(const [x,y,w,h] of [[cx-gap-4,cy,4,1],[cx+gap+1,cy,4,1],[cx,cy-gap-4,1,4],[cx,cy+gap+1,1,4]])c.fillRect(x-1,y-1,w+2,h+2)
 c.fillStyle=col
 for(const [x,y,w,h] of [[cx-gap-4,cy,4,1],[cx+gap+1,cy,4,1],[cx,cy-gap-4,1,4],[cx,cy+gap+1,1,4]])c.fillRect(x,y,w,h)
 if(aim.crit){for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){c.fillRect(cx+sx*8-(sx<0?0:2),cy+sy*8-(sy<0?0:0),3,1);c.fillRect(cx+sx*8-(sx<0?0:0),cy+sy*8-(sy<0?0:2),1,3)}}
 if(confirmTime>0){
  const r=6+round(confirmTime*31)
  c.fillStyle=confirmGold?'#ffdc47':'#eaffff'
  for(const x of [-1,1])for(const y of [-1,1])for(let i=0;i<4;i++)c.fillRect(cx+x*(r+i)-1,cy+y*(r+i)-1,2,2)
 }
 // Voile de dégâts et alerte de vie basse.
 const low=p.hp<30&&state==='live'?(.16+.1*sin(time*8)):0,a=max(hurt*.42,low)
 if(a>0){const g=c.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*.95);g.addColorStop(0,'#ff304900');g.addColorStop(1,`rgba(255,48,73,${a})`);c.fillStyle=g;c.fillRect(0,0,W,H)}
 if(flash>0){c.fillStyle=`rgba(255,246,220,${flash*.5})`;c.fillRect(0,0,W,H)}
 if(p.surge>0){c.strokeStyle=`rgba(255,212,51,${.3+.2*sin(time*12)})`;c.lineWidth=2;c.strokeRect(1,1,W-2,H-2)}
}

// ---------- Simulation ----------
const keys=new Set(),stick={x:0,y:0,id:null,ox:0,oy:0},look={id:null,x:0}
let fireHeld=false,turnDelta=0,padOld=[]
const padIn={str:0,fwd:0,turn:0,fire:false,dash:false}
function los(ax,ay,bx,by){
 const d=hypot(bx-ax,by-ay),n=ceil(d/.18)
 for(let i=1;i<n;i++){const t=i/n;if(solidAt(ax+(bx-ax)*t,ay+(by-ay)*t))return false}
 return true
}
function blocked(x,y,r){return solidAt(x-r,y-r)||solidAt(x+r,y-r)||solidAt(x-r,y+r)||solidAt(x+r,y+r)}
function slide(o,dx,dy,r){
 let moved=false
 if(!blocked(o.x+dx,o.y,r)){o.x+=dx;moved=true}
 if(!blocked(o.x,o.y+dy,r)){o.y+=dy;moved=true}
 return moved
}
// Carte des distances au joueur : les robots descendent ce gradient pour contourner les murs.
function buildFlow(){
 flow.fill(-1)
 const q=[floor(p.y)*cols+floor(p.x)];flow[q[0]]=0
 for(let h=0;h<q.length;h++){
  const i=q[h],x=i%cols,y=(i/cols)|0
  for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+ox,ny=y+oy,j=ny*cols+nx,ch=cell(nx,ny)
   if(flow[j]>=0||WALLS[ch]||blockers.has(j)||ch==='K'&&!p.card)continue
   flow[j]=flow[i]+1;q.push(j)
  }
 }
}
function flowDir(e){
 const x=floor(e.x),y=floor(e.y),here=flow[y*cols+x]
 let best=null,bd=here<0?1e9:here
 for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const v=flow[(y+oy)*cols+x+ox]
  if(v>=0&&v<bd){bd=v;best=[x+ox+.5,y+oy+.5]}
 }
 return best
}
function tell(msg,d=1.4,combo=false){
 const el=$('#call')
 el.textContent=msg;notice=time+d
 delete el.dataset.combo
 if(combo){void el.offsetWidth;el.dataset.combo='yes'}
}
function popup(x,y,z,text,col='#ffd433'){pops.push({x,y,z,text,col,life:1})}
function burst(x,y,z,n,cols,speed=3,size=.06,glow=false,life=1.4){
 for(let i=0;i<n;i++){
  const a=random()*TAU,s=speed*(.3+random()*.7)
  parts.push({x,y,z,vx:cos(a)*s,vy:sin(a)*s,vz:1+random()*speed,col:cols[floor(random()*cols.length)],size:size*(.6+random()*.8),life:life*(.6+random()*.6),glow})
 }
}
// Prélever des éclats sur la silhouette vue par le joueur, avec leur couleur,
// leur hauteur et la direction du dernier choc.
function shatter(e,big){
 const a=atan2(e.y-p.y,e.x-p.x),dx=cos(a),dy=sin(a)
 const sprite=Robots.sprite(e.kind,e.a-a-PI,0)
 const stride=big?6:e.kind==='drone'?4:5
 for(let y=1;y<sprite.h;y+=stride)for(let x=1;x<sprite.w;x+=stride){
  const i=y*sprite.w+x,col=sprite.data[i]
  if(!col||col===0xff2f1717)continue
  const side=(x-sprite.ax)/Robots.VOX,z=(sprite.ay-y)/Robots.VOX
  const across=side*6+random()*2-1,along=random()*4-2
  parts.push({x:e.x-dy*side,y:e.y+dx*side,z:max(.04,e.z+z),
   vx:dx*along-dy*across+e.vx,vy:dy*along+dx*across+e.vy,vz:random()*2.2+z*2-.55,
   size:(big?.105:.085)*(.62+random()*.78),life:.58+random()*.64,col,glow:sprite.emi[i],chunk:true})
 }
}
function damage(e,amount,crit,hot){
 if(e.kind==='barrel'){e.hp-=amount;e.flash=.08;if(e.hp<=0)explode(e);return}
 if(e.dying>=0)return
 e.flash=.033;wake(e)
 if(amount<=0){sfx.ping();popup(e.x,e.y,e.z+.8,'PING','#c9cfe8');burst(e.x,e.y,e.z+.5,4,[abgr(P.white),abgr(P.pale)],2,.03,true,.3);return}
 e.hp-=amount
 sfx.hit()
 if(crit){
  sfx.crit()
  if(time-(e.lastCrit??-1)>.38){popup(e.x,e.y,e.z+.9,'CRITIQUE','#ffd433');e.lastCrit=time}
 }
 if(e.kind==='guardian')$('#boss i').style.width=max(0,e.hp/e.max*100)+'%'
 if(e.hp<=0){e.dying=0;e.critKill=crit;e.hotKill=hot}
}
// Petites gerbes de feu décalées en profondeur autour de la coque.
function fireball(e,radius){
 const count=radius>.6?10:6,dx=cos(p.a),dy=sin(p.a)
 for(let i=0;i<count;i++){
  const a=i*TAU/count,side=cos(a)*radius*.56
  const depth=radius*(.18+random()*.21)
  rings.push({x:e.x-dx*depth-dy*side,y:e.y-dy*depth+dx*side,
   z:e.z+.38+sin(a)*radius*.48,size:radius*(.28+random()*.24),
   hot:true,flame:true,ring:true,duration:.16+random()*.14,age:0})
 }
}
function kill(e){
 const base={drone:100,walker:200,chrome:300,guardian:2500}[e.kind]
 combo=time-lastKill<2.8?combo+1:1;lastKill=time
 const mult=min(combo,8),pts=round(base*mult*(e.critKill?1.5:1))
 score+=pts
 popup(e.x,e.y,e.z+.6,'+'+pts,e.critKill?'#ffd433':'#54fff4')
 const stats=$('#stats')
 delete stats.dataset.pay;void stats.offsetWidth;stats.dataset.pay='yes'
 sfx.streak(mult)
 if(combo>1)tell(combo===2?'DOUBLÉ !':combo===3?'TRIPLÉ !':'SÉRIE ×'+mult,1,true)
 const big=e.kind==='guardian'
 energyRing(e.x,e.y,e.z+.36,big?1.12:.52,e.critKill||e.hotKill,big?.34:.22)
 fireball(e,big?.98:.47)
 shatter(e,big)
 burst(e.x,e.y,e.z+.4,big?30:10,[abgr(P.gold),abgr(P.white),abgr(P.pink)],big?4:2.6,.05,true,.5)
 sfx.boom(big?1.4:.7);shake=max(shake,big?1:.45);flash=max(flash,big?.9:.25)
 const i=ents.indexOf(e);if(i>=0)ents.splice(i,1)
 if(big){
  bossOn=false;$('#boss').hidden=true
  ents.push({kind:'card',pick:true,x:e.x,y:e.y,z:0,spin:0})
  tell('GARDIEN DÉTRUIT !',2.2)
 }
}
function explode(b){
 if(b.gone)return
 const i=ents.indexOf(b);if(i<0)return
 fireball(b,.68)
 energyRing(b.x,b.y,.41,.8,true,.29)
 b.gone=true;ents.splice(i,1);blockers.delete(floor(b.y)*cols+floor(b.x))
 burst(b.x,b.y,.3,40,[abgr(P.red),abgr(P.orange),abgr(P.gold),abgr(P.ink)],4,.07,false,1.3)
 burst(b.x,b.y,.4,18,[abgr(P.white),abgr(P.gold)],3,.06,true,.45)
 sfx.boom(1);shake=max(shake,.8);flash=max(flash,.4)
 for(const e of [...ents]){
  const d=hypot(e.x-b.x,e.y-b.y)
  if(d<1.9&&e!==b){
   if(e.kind==='barrel')e.fuse??=.12;else if(e.robot){
    e.vx=(e.x-b.x)*2;e.vy=(e.y-b.y)*2;e.jolt=1
    damage(e,6,false,false)
   }
  }
 }
 const d=hypot(p.x-b.x,p.y-b.y)
 if(d<1.6)hurtPlayer(round(30*(1-d/1.8)),b.x,b.y)
}
// Drones sortant des bouches d'aération, sauf de celles à moins de 3 cases du joueur.
function ventDrones(n){
 for(const v of vents.filter(v=>hypot(v.x-p.x,v.y-p.y)>=3).slice(0,n))ents.push(Object.assign(robot('drone',v.x,v.y),{awake:true}))
}
function wake(e){
 if(!e.robot||e.awake)return
 e.awake=true;e.cool=.6+random()*.8
 if(e.kind==='guardian'&&!bossOn){bossOn=true;$('#boss').hidden=false;tell('LE GARDIEN SE RÉVEILLE',2)}
}
function hurtPlayer(n,fx,fy){
 if(p.inv>0||state!=='live'||n<=0)return
 // Coordonnée latérale de l’attaque dans le repère du pilote.
 const side=(fy-p.y)*cos(p.a)-(fx-p.x)*sin(p.a)
 hitSide=abs(side)<.08?0:Math.sign(side)
 p.hp-=n;p.taken+=n;hurt=1;shake=max(shake,.5);sfx.hurt()
 if(p.hp<=0){p.hp=0;finish('over')}
}
function fire(e,speed,dmg,col,r=.09,spread=0){
 const a=atan2(p.y-e.y,p.x-e.x)+spread,ox=e.x+cos(a)*.35,oy=e.y+sin(a)*.35
 shots.push({x:ox,y:oy,z:e.kind==='drone'?e.z+.18:e.kind==='guardian'?.6:.5,vx:cos(a)*speed,vy:sin(a)*speed,dmg,col,r,life:6,near:false})
}
function updateRobot(e,dt){
 e.anim+=dt;e.flash-=dt
 if(e.jolt>0){
  // Intégrer la décroissance de l'impulsion même à faible cadence.
  const decay=Math.exp(-13*dt),k=(1-decay)/13
  slide(e,e.vx*k,e.vy*k,e.kind==='drone'?.2:e.r)
  e.vx*=decay;e.vy*=decay;e.jolt=max(0,e.jolt-dt*6)
 }
 if(e.dying>=0){e.dying+=dt;if(e.dying>.12)kill(e);return}
 // Un court arrêt du robot laisse lire le choc, sans bloquer la caméra.
 if(e.jolt>.72)return
 const dx=p.x-e.x,dy=p.y-e.y,d=hypot(dx,dy)
 const see=d<13&&los(e.x,e.y,p.x,p.y)
 if(!e.awake){
  if(see&&d<(e.kind==='guardian'?8:9))wake(e)
  e.moving=false;if(e.kind==='drone')e.z=.42+sin(e.anim*3)*.04
  return
 }
 const face=atan2(dy,dx)
 e.cool-=dt;e.moving=false
 let goal=null
 if(e.kind==='drone'){
  e.z=.42+sin(e.anim*3)*.05
  if(random()<dt*.6)e.side*=-1
  if(see&&d<4.2){const a=face+PI/2*e.side;goal=[e.x+cos(a)-cos(face)*(d<2.4?1:0),e.y+sin(a)-sin(face)*(d<2.4?1:0)]}
  else goal=flowDir(e)
  if(see&&e.cool<=0){
   if(e.state!=='aim'){e.state='aim';e.t=.3}
  }
  if(e.state==='aim'){e.t-=dt;if(e.t<=0){fire(e,7,6,P.mint,.06);sfx.zap();e.state='walk';e.cool=1.2+random()*.6}}
  moveTo(e,goal,2.3,dt)
 }else if(e.kind==='guardian'){
  const angry=e.hp<e.max*.5,fury=e.hp<e.max*.25
  if(angry&&e.phase===0){e.phase=1;tell('RENFORTS !',1.5);ventDrones(2)}
  if(e.state==='aim'){e.t-=dt;if(e.t<=0){
   const n=fury?7:5
   for(let i=0;i<n;i++)fire(e,4.2,10,P.orange,.12,(i-(n-1)/2)*.16)
   sfx.orb();sfx.orb();e.state='walk';e.cool=fury?1.5:2.3
  }}else{
   if(see&&e.cool<=0){e.state='aim';e.t=.7}
   if(d>4.5)moveTo(e,see?[p.x,p.y]:flowDir(e),.75,dt)
  }
 }else{
  // Sentinelles : approche, arrêt, visée lumineuse puis tir lent esquivable.
  if(e.state==='aim'){e.t-=dt;if(e.t<=0){fire(e,4.6,12,e.kind==='chrome'?P.mint:P.pink,.1);sfx.orb();e.state='walk';e.cool=1.7+random()*.7}}
  else{
   if(see&&d<7&&e.cool<=0){e.state='aim';e.t=e.kind==='chrome'?.5:.6}
   else if(!see||d>4.2)moveTo(e,see?[p.x,p.y]:flowDir(e),e.kind==='chrome'?1.3:1.15,dt)
  }
 }
 e.a=e.a+wrap(face-e.a)*min(1,dt*6)
}
function moveTo(e,goal,speed,dt){
 if(!goal)return
 const gx=goal[0]-e.x,gy=goal[1]-e.y,g=hypot(gx,gy)
 if(g<.05)return
 // Écartement entre robots pour éviter les empilements.
 let sx=0,sy=0
 for(const o of ents)if(o!==e&&o.robot){const ox=e.x-o.x,oy=e.y-o.y,od=hypot(ox,oy);if(od<.6&&od>0){sx+=ox/od*(.6-od);sy+=oy/od*(.6-od)}}
 const vx=gx/g*speed+sx*3,vy=gy/g*speed+sy*3
 e.moving=slide(e,vx*dt,vy*dt,e.kind==='drone'?.2:e.r)
}
// La bouche du canon sert à la fois au flash et au départ de la boule.
function blasterPose(){
 const scale=min(H/115,W/106),tilt=recoil*.19
 const grip=touch?(H>W?.54:.68):.76
 const gx=W*grip+(p.moving?cos(p.bob*.5)*3:0)+recoil*scale*3
 const gy=H+scale*(touch&&H>W?-12:3)+(p.moving?abs(sin(p.bob*.5))*3:0)-recoil*scale*1.6
 const mx=gx+scale*(-22*cos(tilt)+49*sin(tilt))
 const my=gy-scale*(22*sin(tilt)+49*cos(tilt))
 return {gx,gy,scale,tilt,mx,my}
}
function shoot(){
 const hot=p.surge>0||p.heat>=60&&p.heat<=92
 p.fireT=p.surge>0?.085:.14;p.shots++
 if(p.surge<=0)p.heat+=7
 if(p.heat>=100){p.heat=100;p.lock=1.35;tell('SURCHAUFFE',1.1);sfx.over()}
 charged=hot;muzzle=.055;kickTime=0;recoil=hot?.78:.6;sfx.shot(hot)
 for(const e of ents)if(e.robot&&!e.awake&&hypot(e.x-p.x,e.y-p.y)<6&&los(e.x,e.y,p.x,p.y))wake(e)

 // On garde le pixel réellement visé au départ, même si le joueur tourne
 // pendant le bref trajet. La profondeur inclut les caisses et les épaves.
 const target=aim.e,d=max(.15,aim.depth-.035),dx=cos(aim.angle),dy=sin(aim.angle)
 const crit=target?.robot&&(aim.crit||p.surge>0&&target.kind!=='chrome')
 const damage=target?.kind==='chrome'&&!aim.crit?0:(hot?2:1)*(crit?3:1)
 const {mx,my}=blasterPose(),near=min(.52,d*.7),offset=(mx-W/2)*near/F
 const x=aim.x+dx*near-dy*offset,y=aim.y+dy*near+dx*offset,z=.5-(my-horizon)*near/F
 bolts.push({x,y,z,x0:x,y0:y,z0:z,tx:aim.x+dx*d,ty:aim.y+dy*d,dx,dy,
  target,damage,crit,hot,size:hot?.072:.054,spawn:time,age:0,duration:clip(.047+d*.010,.055,.17)})
}
function strike(b){
 const {tx:x,ty:y,hot,crit,target:e}=b
 const hit=e&&ents.includes(e)&&(!e.robot||e.dying<0)
 const solid=hit&&b.damage>0
 const strong=solid&&(hot||crit)
 // Naissance légèrement devant la surface, y compris contre une caisse.
 const ix=x-b.dx*.04,iy=y-b.dy*.04
 energyRing(ix,iy,.5,strong?.33:solid?.23:.15,hot||crit,strong?.17:.12)
 const count=strong?15:solid?10:6
 for(let i=0;i<count;i++){
  const a=(i+random())*TAU/count,speed=(strong?5:3.6)*(.4+.6*random())
  const side=cos(a)*speed,back=.45+random()*1.7
  parts.push({x:ix,y:iy,z:.5,vx:-b.dx*back-b.dy*side,vy:-b.dy*back+b.dx*side,vz:sin(a)*speed,
   col:abgr(hot||crit?P.gold:P.mint),size:.03,glow:true,streak:i%3!==0,life:.08+.13*random()})
 }
 if(!hit){sfx.splash(hot);return}
 if(solid){
  p.hits++
  if(e.robot){
   confirmTime=strong?.145:.095;confirmGold=crit
   const force=(e.kind==='guardian'?.38:e.kind==='drone'?3.6:1.55)*(strong?1.55:1)
   e.vx=b.dx*force;e.vy=b.dy*force
   e.jolt=min(1,force*.5)
   shake=max(shake,strong?.32:.14)
  }
 }
 damage(e,b.damage,crit,hot)
}
function tickPlasma(dt){
 for(const r of rings){r.age+=dt;if(r.flame)r.z+=dt*.78}
 rings=rings.filter(r=>r.age<r.duration)
 for(const b of bolts){
  if(b.spawn===time)continue
  b.age+=dt
  if(b.age>=b.duration){strike(b);continue}
  // L'accélération donne au noyau le temps de sortir du canon au premier plan.
  const t=(b.age/b.duration)**2
  b.x=b.x0+(b.tx-b.x0)*t;b.y=b.y0+(b.ty-b.y0)*t;b.z=b.z0+(.5-b.z0)*t
  parts.push({x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:0,col:abgr(b.hot?P.gold:P.mint),size:.026,glow:true,life:.045})
 }
 bolts=bolts.filter(b=>b.age<b.duration)
}
function step(dt){
 time+=dt
 hurt=max(0,hurt-dt*1.6);flash=max(0,flash-dt*2.5);muzzle-=dt;shake=max(0,shake-dt*1.8);confirmTime=max(0,confirmTime-dt)
 kickTime+=dt
 recoil=kickTime<.23?(charged?1.55:1.2)*Math.exp(-18*kickTime)*sin(34*kickTime+.52):0
 for(const q of pops){q.life-=dt;q.z+=dt*.5}
 pops=pops.filter(q=>q.life>0)
 for(const q of parts){
  q.life-=dt;q.vz-=9*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt
  if(solidAt(q.x,q.y)){q.x-=q.vx*dt;q.y-=q.vy*dt;q.vx*=-.4;q.vy*=-.4}
  if(q.z<0){q.z=0;q.vz*=-.35;q.vx*=.6;q.vy*=.6}
 }
 parts=parts.filter(q=>q.life>0)
 if(parts.length>500)parts.splice(0,parts.length-500)
 for(const d of doors.values()){
  const near=hypot(p.x-d.x-.5,p.y-d.y-.5)<1.6&&(!d.key||p.card)||!d.key&&ents.some(e=>e.robot&&e.awake&&hypot(e.x-d.x-.5,e.y-d.y-.5)<1.2)
  if(near)d.hold=1.2;else d.hold-=dt
  const target=d.hold>0?1:0,occupied=floor(p.x)===d.x&&floor(p.y)===d.y
  if(target&&d.open===0)sfx.door()
  if(target||!occupied&&!ents.some(e=>e.robot&&floor(e.x)===d.x&&floor(e.y)===d.y))d.open=clip(d.open+(target?2.4:-1.8)*dt,0,1)
  if(d.key&&!p.card&&hypot(p.x-d.x-.5,p.y-d.y-.5)<1.3&&notice<time)tell('IL FAUT LA CARTE D’ACCÈS',1.2)
 }
 if(state==='title'){p.a+=dt*.18;return}
 levelTime+=dt
 if(alarmAt&&levelTime>=alarmAt){alarmAt=0;tell('ALARME ! FILE À L’ASCENSEUR',2)}
 // Entrées : clavier, manette, joystick et glisser tactiles.
 let fwd=0,str=0,turn=0
 if(keys.has('KeyW')||keys.has('ArrowUp'))fwd++
 if(keys.has('KeyS')||keys.has('ArrowDown'))fwd--
 if(keys.has('KeyA'))str--
 if(keys.has('KeyD'))str++
 if(keys.has('ArrowLeft'))turn--
 if(keys.has('ArrowRight'))turn++
 fwd-=stick.y;str+=stick.x
 str+=padIn.str;fwd+=padIn.fwd;turn+=padIn.turn
 const padFire=padIn.fire,padDash=padIn.dash
 p.a+=turn*2.6*dt+turnDelta;turnDelta=0
 const len=hypot(fwd,str)
 if(len>1){fwd/=len;str/=len}
 const dx=cos(p.a),dy=sin(p.a),mx=dx*fwd-dy*str,my=dy*fwd+dx*str
 p.dashCd-=dt;p.inv-=dt;p.surge=max(0,p.surge-dt)
 if((keys.has('ShiftLeft')||keys.has('ShiftRight')||padDash||keys.has('Dash'))&&p.dashCd<=0){
  keys.delete('Dash')
  const m=hypot(mx,my)
  p.dx=m>.1?mx/m:dx;p.dy=m>.1?my/m:dy;p.dash=.2;p.dashCd=.85;p.inv=.3;sfx.dash()
  burst(p.x-p.dx*.3,p.y-p.dy*.3,.05,8,[abgr(P.pale),abgr(P.plate)],1.2,.05,false,.5)
 }
 let vx=mx*3.4,vy=my*3.4
 if(p.dash>0){p.dash-=dt;vx=p.dx*10;vy=p.dy*10}
 p.moving=slide(p,vx*dt,vy*dt,.22)&&hypot(vx,vy)>.5
 if(p.moving)p.bob+=dt*hypot(vx,vy)*2.6
 // Chaleur : refroidissement dès qu'on relâche, verrouillage complet en surchauffe.
 p.fireT-=dt
 if(p.lock>0){p.lock-=dt;p.heat=max(0,p.heat-48*dt);if(p.lock<=0)p.heat=min(p.heat,45)}
 else if(p.fireT<-.08)p.heat=max(0,p.heat-40*dt)
 if((fireHeld||keys.has('Space')||padFire)&&p.fireT<=0&&p.lock<=0)shoot()
 flowT-=dt;if(flowT<=0){buildFlow();flowT=.35}
 for(const e of [...ents]){
  if(e.robot)updateRobot(e,dt)
  else if(e.pick){
   e.spin+=dt*2.4
   if(hypot(e.x-p.x,e.y-p.y)<.5){
    if(e.kind==='heal'&&p.hp>=100)continue
    ents.splice(ents.indexOf(e),1);sfx.pick()
    if(e.kind==='heal'){healUntil=levelTime+.85;p.hp=min(100,p.hp+35);popup(e.x,e.y,.6,'+35 VIE','#54fff4')}
    else if(e.kind==='surge'){p.surge=8;p.heat=0;tell('SURCHARGE !',1.4)}
    else{
     p.card=true;$('#card').hidden=false;tell('CARTE D’ACCÈS',1.4)
     if(vents.length&&L!==LEVELS[2]){alarmAt=levelTime+.9;sfx.alarm()
      ventDrones(vents.length)}
    }
   }
  }else{
   if(e.flash>0)e.flash-=dt
   if(e.fuse!==undefined&&(e.fuse-=dt)<=0)explode(e)
  }
 }
 tickPlasma(dt)
 for(const s of shots){
  s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt
  if(solidAt(s.x,s.y)){s.life=0;burst(s.x-s.vx*dt,s.y-s.vy*dt,s.z,6,[abgr(s.col),abgr(P.white)],1.5,.04,true,.3);continue}
  const d=hypot(s.x-p.x,s.y-p.y)
  if(d<.6&&p.inv>0&&!s.near){s.near=true;score+=25;popup(p.x+cos(p.a)*.8,p.y+sin(p.a)*.8,.7,'ESQUIVE +25','#54fff4');sfx.dodge()}
  if(d<.3&&p.inv<=0){s.life=0;hurtPlayer(s.dmg,p.x-s.vx,p.y-s.vy);burst(s.x,s.y,s.z,6,[abgr(s.col)],1.5,.04,true,.3)}
 }
 shots=shots.filter(s=>s.life>0)
 if(cell(floor(p.x),floor(p.y))==='E'&&state==='live')finish('clear')
 hud()
}

// ---------- Interface ----------
// Portrait du pilote, dessiné à sa résolution native. Ne repeindre qu’au changement d’expression.
const face=$('#face'),fc=face.getContext('2d')
let lastPose='',hitSide=0,healUntil=0
function portrait(){
 const hit=hurt>.14,low=p.hp<30,worn=p.hp<=65
 const grin=!hit&&(levelTime<healUntil||time-lastKill<.82)
 const look=hit?hitSide:grin?0:levelTime%5<.65?-1:levelTime%5<1.3?1:0
 const blink=levelTime%3.2>3.09&&!hit&&!grin
 const pose=hit?'impact':grin?'sourire':low?'critique':worn?'blessé':'alerte'
 const key=[pose,look,blink,worn,low,hurt>.68].join()
 if(key===lastPose)return
 lastPose=key
 face.dataset.pose=pose
 face.setAttribute('aria-label','Pilote · '+pose)
 const ink='#16132e',shade='#9b4151',tan='#ec8154',skin='#ffb96f',light='#ffe49d',white='#fffae7',mint='#55fff2'
 const box=(x,y,w,h,col)=>{fc.fillStyle=col;fc.fillRect(x,y,w,h)}
 box(0,0,32,32,hit?'#f33152':low?'#981d4c':'#254577')
 for(let i=0;i<32;i+=4)box(0,i,32,2,hit?'#ff8744':low?'#be2c50':'#29659a')
 fc.save()
 if(hit)fc.translate(hurt>.68?-hitSide*2:0,hurt>.68?2:1)
 // Blouson, mâchoire et lumière sur le nez.
 box(5,28,22,6,ink);box(2,30,28,4,ink);box(4,31,24,2,mint)
 box(5,8,22,16,ink);box(7,22,18,5,ink);box(10,26,12,3,ink);box(13,28,6,2,ink)
 box(7,10,18,13,shade);box(9,21,14,5,shade);box(11,25,10,2,shade)
 box(8,11,16,11,tan);box(10,18,12,7,tan);box(12,24,8,2,tan)
 box(9,12,13,9,skin);box(11,20,10,4,skin);box(13,24,5,1,skin)
 box(15,18,2,2,light);box(16,20,2,1,shade)
 // Mèche rousse, bandeau et oreillettes.
 const colors={x:ink,r:'#ae3438',o:'#f65b2d',y:'#ffac38',w:'#ffeb8c',b:'#187895',t:mint}
 const hair=[
 '           xxxx      xxx',
 '     xxx  xyoyyxxxxxxoyx',
 '      xyxxoyyyyoyyyyyyyx  xx',
 '    xxoyyyywwyyyyyyyyyoxxxox',
 '   xroyywwyyyyyyoooooyyyyyox',
 '  xroyyyyyyyyoooooooyyyyyoxx',
 '  xroyyooooooyooooyyooooxx',
 ' xroooooyyooyoooyoooorrrox',
 ' xrrrooyoorooorroorrrrrrrx',
 ' xrrrroorrroorrrrxxxxxxxrx',
 ' xxxxxxxxxxxxxxxxxxxxxxxrx',
 ' xtttttttttttttttttbbbbbbx',
 ' xbbbbbbbbbbbbbbbbbbbbbbbx',
 ' xxxxxxxxxxxxxxxxxxxxxxxxx']
 hair.forEach((row,y)=>{for(let i=0;i<row.length;i++)if(colors[row[i]])box(i+2,y,1,1,colors[row[i]])})
 for(const x of [2,24]){
  box(x,13,6,10,ink);box(x+1,14,4,8,'#177e97');box(x+1,14,3,5,mint);box(x+1,14,2,2,white)
 }
 fc.translate(look,0)
 for(const x of [9,18]){
  const shut=blink||hit&&((x===9&&hitSide<=0)||(x===18&&hitSide>=0))
  box(x,14,5,1,ink);box(x===9?x+2:x,15,3,1,ink)
  if(shut){box(x,17,5,1,ink);box(x===9?x:x+3,16,2,1,ink)}
  else{
   box(x,16,5,3,white);box(x+2+look,16,2,3,ink)
   box(x,19,5,1,worn?'#a23c4b':tan)
  }
 }
 if(worn){box(8,20,5,2,white);box(9,20,2,2,'#eeaa94');box(7,11,3,1,ink)}
 if(low){box(20,19,3,2,'#ae3852');box(21,21,1,2,shade);box(19,20,1,1,shade)}
 if(hit||grin){
  box(12,22,8,3,ink);box(13,22,6,hit?1:2,white)
  if(hit){box(12,24,8,2,ink);box(14,25,4,1,'#ff4960')}
  else{box(11,21,2,1,ink);box(19,21,2,1,ink)}
 }else{
  box(13,22,6,1,ink);box(18,low?23:21,2,1,ink)
  if(low)box(12,23,2,1,ink)
 }
 fc.restore()
 if(hurt>.68)box(0,0,32,32,'#ff644338')
 face.style.borderColor=hit?'#fff5b0':low?'#ff385b':grin?'#ffce32':'#151730'
}

// Plan orienté au nord. Le tracé reste lisible dans les zones non visitées.
const radar=$('#radar canvas'),plan=$('#plan canvas')
let explored,mapTime=0,exitTile
function resetPlan(){
 explored=new Uint8Array(cols*rows)
 mapTime=0;exitTile=null
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  if(grid[y][x]==='E'&&!exitTile)exitTile={x:x+.5,y:y+.5}
 }
 for(const canvas of [radar,plan]){
  const size=canvas===radar?8:24
  canvas.width=cols*size;canvas.height=rows*size
 }
}
function drawPlan(full){
 const canvas=full?plan:radar,g=canvas.getContext('2d'),u=canvas.width/cols
 const gold='#ffdc47',mint='#54fff4',pink='#ff497e',dark='#10132b'
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const marker=(x,y,r,color,sides)=>{
  g.beginPath()
  for(let i=0;i<sides;i++){const a=i*TAU/sides;g.lineTo(x+r*cos(a),y+r*sin(a))}
  g.closePath();g.strokeStyle=dark;g.lineWidth=.25;g.stroke();g.fillStyle=color;g.fill()
 }
 g.save();g.scale(u,u)
 rect(0,0,cols,rows,dark)
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const i=y*cols+x,ch=grid[y][x]
  if(WALLS[ch])continue
  if(!explored[i]&&hypot(p.x-x-.5,p.y-y-.5)<7&&los(p.x,p.y,x+.5,y+.5))explored[i]=1
  rect(x,y,1,1,ch==='E'?(p.card?gold:'#84602e'):explored[i]?'#5572a2':'#242e54')
  const door=doors.get(i)
  if(door&&door.open<.8){
   const col=door.key?(p.card?gold:'#ff4962'):'#a0b6d9'
   if(WALLS[cell(x,y-1)])rect(x+.3,y,.4,1,col)
   else rect(x,y+.3,1,.4,col)
  }
 }
 for(const e of ents){
  if(e.robot&&e.awake&&e.dying<0&&los(p.x,p.y,e.x,e.y))marker(e.x,e.y,.45,pink,10)
  if(!explored[floor(e.y)*cols+floor(e.x)])continue
  if(e.kind==='crate'||e.kind==='barrel')rect(e.x-.4,e.y-.4,.8,.8,'#2b3759')
  if(e.kind==='heal'){
   rect(e.x-.42,e.y-.12,.84,.24,'#aeff98');rect(e.x-.12,e.y-.42,.24,.84,'#aeff98')
  }
 }
 const goal=p.card?exitTile:ents.find(e=>e.kind==='card'||e.kind==='guardian')
 if(goal){
  marker(goal.x,goal.y,.88,gold,4);marker(goal.x,goal.y,.28,dark,4)
 }
 if(full)$('#plan b').textContent=p.card?'REJOINS L’ASCENSEUR':goal?.kind==='guardian'?'BATS LE GARDIEN':'TROUVE LA CARTE D’ACCÈS'
 g.translate(p.x,p.y);g.rotate(p.a)
 g.fillStyle='#54fff432';g.beginPath();g.moveTo(0,0);g.arc(0,0,3.3,-.68,.68);g.fill()
 g.beginPath();g.moveTo(1.19,0);g.lineTo(-.8,-.81);g.lineTo(-.48,0);g.lineTo(-.8,.81);g.closePath()
 g.strokeStyle=dark;g.lineWidth=.42;g.stroke();g.fillStyle=mint;g.fill()
 g.restore()
}

const hudCache={}
function setText(id,v){if(hudCache[id]!==v){hudCache[id]=v;$(id).textContent=v}}
function hud(){
 portrait()
 if(levelTime>=mapTime){drawPlan(false);mapTime=levelTime+.075}
 setText('#score',num(score))
 setText('#series',combo>1&&time-lastKill<2.8?'×'+min(combo,8):'')
 $('#life i').style.width=p.hp+'%'
 $('#life i').style.background=p.hp<30?'#ff3658':p.hp<=65?'#ffad38':''
 $('#heat i').style.width=(p.surge>0?100:p.heat)+'%'
 const hot=p.surge>0||p.heat>=60&&p.heat<=92
 $('#heat').className='bar'+(p.lock>0?' over':hot?' hot':'')
 const left=ents.filter(e=>e.robot).length
 setText('#floor',`ÉTAGE ${level+1} · ${L.name} · ${left?left+' ROBOT'+(left>1?'S':''):'SECTEUR NETTOYÉ'}`)
 if(notice&&time>notice){$('#call').textContent='';delete $('#call').dataset.combo;notice=0}
}
function begin(n=level,keep=false){
 initSound()
 level=n;if(!keep){score=n===0?0:floorScore}
 floorScore=score
 load(level)
 state='live'
 $('#opening').hidden=$('#report').hidden=$('#back').hidden=true
 $('#hud').hidden=$('#pause').hidden=false
 $('#card').hidden=true;$('#boss').hidden=true;$('#boss i').style.width='100%'
 tell(`ÉTAGE ${level+1} · ${L.name}`,2)
 hud()
 render()
 lockPointer()
}
function finish(kind){
 if(state!=='live')return
 state=kind;keys.clear();fireHeld=false;stick.x=stick.y=0
 document.exitPointerLock?.()
 $('#hud').hidden=$('#pause').hidden=true;$('#report').hidden=$('#back').hidden=false
 const acc=p.shots?p.hits/p.shots:0,t=round(levelTime)
 if(kind==='clear'){
  const stars=[levelTime<=L.par,acc>=.55,p.taken<=30]
  const bonus=stars.filter(Boolean).length*500+max(0,round((L.par-levelTime)*10))
  score+=bonus
  const last=level===LEVELS.length-1
  $('#report h2').textContent=last?'USINE LIBÉRÉE !':'ÉTAGE '+(level+1)+' TERMINÉ'
  $('#stars').innerHTML=stars.map(s=>s?'★':'<s>★</s>').join('')
  $('#report p').innerHTML=`Temps ${t} s (objectif ${L.par} s) · Précision ${round(acc*100)} % · Dégâts subis ${p.taken}<br>Bonus ${bonus} · Score <b>${num(score)}</b>`
  $('#again').textContent=last?'REJOUER':'ÉTAGE SUIVANT'
  $('#again').onclick=()=>last?begin(0):begin(level+1,true)
  record()
 }else{
  $('#report h2').textContent='HORS SERVICE'
  $('#stars').innerHTML=''
  $('#report p').innerHTML=`Les robots t’ont eu à l’étage ${level+1}.<br>Score ${num(score)} · Précision ${round(acc*100)} %`
  $('#again').textContent='RÉESSAYER L’ÉTAGE'
  $('#again').onclick=()=>begin(level)
  record()
 }
}
function record(){
 if(score>best){best=score;try{localStorage.raidRecord=String(best)}catch{}
  $('#best').textContent='RECORD · '+num(best)}
}
let pausedAt=0
// Capture de la souris. Si le navigateur la refuse deux fois de suite (cadre qui l'interdit),
// le clic redevient un tir direct et la visée se fait en glissant.
let lockMisses=0
function lockPointer(){if(!touch&&document.pointerLockElement!==view)view.requestPointerLock?.()?.catch?.(()=>{})}
document.addEventListener('pointerlockerror',()=>lockMisses++)
function pause(){
 if(state==='paused'){
  $('#plan').hidden=true;$('#stars').hidden=false
  state='live';$('#report').hidden=$('#back').hidden=true;$('#hud').hidden=$('#pause').hidden=false
  ac?.resume().catch(()=>{});lockPointer();return
 }
 if(state!=='live')return
 state='paused';pausedAt=performance.now();keys.clear();fireHeld=false;stick.x=stick.y=0;stick.id=look.id=null;$('#stick').hidden=true
 drag=null;turnDelta=0;$('#stick i').style.translate=''
 document.exitPointerLock?.()
 ac?.suspend().catch(()=>{})
 $('#hud').hidden=$('#pause').hidden=true;$('#report').hidden=$('#back').hidden=false
 $('#report h2').textContent='PAUSE'
 $('#plan').hidden=false;$('#stars').hidden=true
 drawPlan(true)
 $('#report p').textContent=`Étage ${level+1} · ${L.name} · Score ${num(score)}`
 $('#again').textContent='REPRENDRE';$('#again').onclick=pause
}
function toTitle(){
 $('#plan').hidden=true;$('#stars').hidden=false
 record();state='title';load(0);score=0
 $('#report').hidden=$('#hud').hidden=$('#pause').hidden=true;$('#opening').hidden=$('#back').hidden=false
}
$('#menu').onclick=toTitle
$('#go').onclick=()=>begin(0)
$('#pause').onclick=pause
$('#radar').onclick=pause
$('#sound').onclick=()=>{
 sound=!sound;$('#sound').setAttribute('aria-pressed',sound);$('#sound').style.opacity=sound?1:.5
 if(musicGain)musicGain.gain.value=sound?.36:0
 if(sound)initSound()
}
addEventListener('keydown',e=>{
 // Échap peut arriver juste après la pause déclenchée par la libération du pointeur :
 // on ne relance pas la partie dans la foulée.
 if(e.key?.toLowerCase()==='m'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
  if(!e.repeat&&(state==='live'||state==='paused'))pause()
  return
 }
 if(e.code==='Escape'||e.code==='KeyP'){if(state==='live'||state==='paused'&&performance.now()-pausedAt>350){e.preventDefault();pause()}return}
 if(state!=='live'){
  if((e.code==='Enter'||e.code==='Space')&&!e.target.closest?.('a,button')){e.preventDefault();state==='title'?begin(0):$('#again').click()}
  return
 }
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();if(state==='live')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='live')pause()})
// Le navigateur libère le pointeur sur Échap sans transmettre la touche : on met en pause,
// sinon le joueur ne pourrait plus atteindre les boutons.
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===view)lockMisses=0
 else if(state==='live'&&!touch)pause()
})
// Souris : viseur verrouillé quand le navigateur l'autorise, sinon glisser pour tourner.
let drag=null
view.addEventListener('pointerdown',e=>{
 if(state!=='live')return
 if(e.pointerType==='touch'){
  if(e.clientX<innerWidth*.45&&stick.id===null){stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;const s=$('#stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px'}
  else if(look.id===null){look.id=e.pointerId;look.x=e.clientX}
  view.setPointerCapture(e.pointerId);return
 }
 if(!touch&&document.pointerLockElement!==view&&lockMisses<2&&view.requestPointerLock){lockPointer();return}
 drag=e.clientX;fireHeld=true
})
view.addEventListener('pointermove',e=>{
 if(e.pointerId===stick.id){
  const ox=e.clientX-stick.ox,oy=e.clientY-stick.oy,m=hypot(ox,oy),r=50,k=m>r?r/m:1
  stick.x=ox*k/r;stick.y=oy*k/r
  $('#stick i').style.translate=`${ox*k}px ${oy*k}px`
 }else if(e.pointerId===look.id){turnDelta+=(e.clientX-look.x)*.0085;look.x=e.clientX}
 else if(document.pointerLockElement===view)turnDelta+=e.movementX*.0026
 else if(drag!==null&&e.buttons){turnDelta+=(e.clientX-drag)*.006;drag=e.clientX}
})
const release=e=>{
 if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;$('#stick').hidden=true;$('#stick i').style.translate=''}
 else if(e.pointerId===look.id)look.id=null
 else if(e.pointerType!=='touch'){fireHeld=false;drag=null}
}
view.addEventListener('pointerup',release);view.addEventListener('pointercancel',release)
const holdBtn=(el,on,off)=>{el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);on()};el.onpointerup=el.onpointercancel=off}
holdBtn($('#fire'),()=>{fireHeld=true},()=>{fireHeld=false})
holdBtn($('#dash'),()=>keys.add('Dash'),()=>{})

// Manette, lue à chaque image quel que soit l'état : Start met en pause ou reprend ;
// A ou Start lance la partie depuis le titre et valide le bilan (étage suivant, réessayer).
function readPad(){
 const pad=[...(navigator.getGamepads?.()||[])].find(Boolean)
 if(!pad){padIn.str=padIn.fwd=padIn.turn=0;padIn.fire=padIn.dash=false;padOld=[];return}
 const dz=v=>abs(v)<.18?0:v,b=i=>!!pad.buttons[i]?.pressed,edge=i=>b(i)&&!padOld[i]
 padIn.str=dz(pad.axes[0]??0);padIn.fwd=-dz(pad.axes[1]??0);padIn.turn=dz(pad.axes[2]??0)*1.2
 padIn.fire=b(7)||b(0);padIn.dash=b(6)||b(1)
 if((edge(9)||edge(8))&&(state==='live'||state==='paused'))pause()
 else if(edge(0)||edge(9)){if(state==='title')begin(0);else if(state!=='live')$('#again').click()}
 padOld=pad.buttons.map(x=>x.pressed)
}

// ---------- Boucle ----------
load(0)
let last=performance.now()
function frame(now){
 const dt=min(.05,(now-last)/1000);last=now
 readPad()
 if(state==='live'||state==='title')step(dt)
 render()
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})()
