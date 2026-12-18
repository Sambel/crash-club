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
// La cour (étage 2) et le toit (étage 5) sont en plein air : `sky` remplace le plafond par le
// ciel du crépuscule ou de la nuit.
const MOODS=[{fog:[44,16,82],acc:P.pink},{fog:[236,128,104],acc:P.gold,sky:'dusk'},{fog:[86,24,26],acc:P.orange},
 {fog:[8,46,40],acc:P.mint},{fog:[26,24,70],acc:P.cobalt,sky:'night'},{fog:[10,44,70],acc:P.mint}]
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
let TEX,FLOOR,LIFTFLOOR,CEIL,LAMP,ASPHALT,GRASS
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
 // Conteneur rouge : nervures verticales, rivets et pochoir.
 container:texture((box,put)=>{
  box(0,0,32,32,0xc8323c)
  for(let x=1;x<32;x+=4){box(x,0,2,32,0xe5505a);box(x+2,0,1,32,0x8e1f2e)}
  box(0,0,32,2,0x5c1426);box(0,30,32,2,0x5c1426);box(0,15,32,1,0x8e1f2e)
  bevel(box,6,9,20,9,P.ink,P.ink,0x5c1426);box(8,11,4,5,P.white);box(14,11,4,5,P.white);box(20,11,4,5,P.gold)
  for(const x of [2,29])for(const y of [3,27])box(x,y,1,2,P.pale)
 }),
 // Conteneur turquoise, pour varier les piles.
 container2:texture((box,put)=>{
  box(0,0,32,32,P.teal)
  for(let x=1;x<32;x+=4){box(x,0,2,32,0x2fb7c4);box(x+2,0,1,32,0x125e70)}
  box(0,0,32,2,0x0d3b52);box(0,30,32,2,0x0d3b52)
  box(4,22,24,3,P.gold);for(let x=4;x<28;x+=4)box(x,22,2,3,P.ink)
 }),
 // Façade de briques : fenêtres allumées et enseigne néon (pixels lumineux dans la brume).
 brick:texture((box,put)=>{
  box(0,0,32,32,0x8a3b3b)
  for(let y=0;y<32;y+=4){box(0,y,32,1,0x5a2430);for(let x=(y>>2&1)*4;x<32;x+=8)box(x,y,1,4,0x5a2430)}
  for(const x of [3,19]){bevel(box,x,4,10,9,P.ink,P.ink,0x5a2430);box(x+1,5,8,7,(x>10)?P.gold:0xffd98a,1);box(x+5,5,1,7,P.ink);box(x+1,8,8,1,P.ink)}
  box(2,19,28,6,P.ink);box(3,20,26,4,P.plum);for(let x=5;x<28;x+=3)box(x,21,2,2,P.pink,1)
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
// Asphalte de la cour : grain, fissures et marquage jaune ; herbe folle sur les cases « , ».
ASPHALT=texture((box,put)=>{
 for(let y=0;y<32;y++)for(let x=0;x<32;x++)put(x,y,(x*7+y*13)%11<2?0x4a4560:(x*5+y*3)%7===0?0x34304a:0x3e3a55)
 box(0,15,32,2,P.gold);box(12,15,8,2,0x3e3a55)
 for(let i=0;i<7;i++)put(4+i,24+(i&1),0x262238)
})
GRASS=texture((box,put)=>{
 for(let y=0;y<32;y++)for(let x=0;x<32;x++)put(x,y,(x*3+y*7)%5===0?0x6fbf3a:(x+y*5)%9<2?0x2f6b2a:0x47923a)
 for(const [x,y] of [[5,6],[20,11],[11,24],[26,27]]){put(x,y,P.white);put(x+1,y,P.gold)}
})
CEIL=texture((box)=>{bevel(box,0,0,32,32,P.deep,0x24224f,0x100e28);box(15,0,2,32,0x100e28)})
LAMP=texture((box)=>{bevel(box,0,0,32,32,P.deep,0x24224f,0x100e28);bevel(box,6,6,20,20,P.steel,P.plate,P.ink);box(8,8,16,16,P.pale,1);box(8,8,16,4,P.white,1);box(8,23,16,1,ACC,1)})
}
const SKY_W=1024,SKY_H=160,SKY_V=1.2
let SKY=null
const SKYS={}
// Bandes de couleur du bas vers le haut, séparées par un tramage en damier d'une ligne.
const SKY_LOOK={
 dusk:{bands:[[.035,0xffd27a],[.075,0xffa76a],[.125,0xff7a8c],[.2,0xd9579b],[.32,0x9a4bab],[.5,0x5a3c94],[9,0x2b2a6b]],
  cloud:[0xffc3cf,0xb565b8],stars:.55,ridge:0x4a2a5e,lit:.45},
 night:{bands:[[.04,0x3d3f8f],[.09,0x2f2f75],[.17,0x25235f],[.3,0x1b1a4c],[9,0x101030]],
  cloud:[0x3a3478,0x241f55],stars:.12,ridge:0x161433,lit:.2},
}
const hash2=(a,b)=>(Math.imul(a*374761393+b*668265263,1274126177)>>>0)/4294967296
function buildSky(mode){
 const sky=new Uint32Array(SKY_W*SKY_H),look=SKY_LOOK[mode],SKY_BANDS=look.bands,night=mode==='night'
 const sunU=.13,sunV=night?.3:.1,sunR=night?.05:.085
 // Silhouette de l'usine à l'horizon : blocs, cheminées et réservoirs, fenêtres allumées.
 const ridge=new Float32Array(SKY_W),lit=new Uint8Array(SKY_W)
 for(let x=0;x<SKY_W;x++){
  const block=floor(x/14),r=hash2(block,7)
  let h=.018+r*.05
  if(r>.82&&x%14>5&&x%14<9)h=.16+hash2(block,3)*.06
  else if(r<.12)h=.07+.03*Math.sqrt(max(0,1-((x%14-7)/7)**2))
  ridge[x]=h;lit[x]=r>.3&&r<.75?1:0
 }
 for(let y=0;y<SKY_H;y++)for(let x=0;x<SKY_W;x++){
  const v=(y+.5)/SKY_H*SKY_V
  let i=0;while(v>SKY_BANDS[i][0])i++
  // Tramage : sur la ligne qui précède une limite, un pixel sur deux prend la bande suivante.
  if(i<SKY_BANDS.length-1&&SKY_BANDS[i][0]-v<SKY_V/SKY_H&&(x+y)&1)i++
  let col=SKY_BANDS[i][1]
  // Nuages étirés : rose clair dessus, violet dessous.
  const cy=floor(v*28),cl=hash2(floor(x/(40+cy%5*9)),cy)
  if(v>.2&&v<.46&&cl>.86)col=look.cloud[(v*28)%1<.5?0:1]
  // Étoiles dans le haut du ciel.
  if(v>look.stars&&hash2(x,y)>(night?.992:.996))col=P.white
  // Soleil couchant rayé de bandes horizontales.
  const du=((x/SKY_W-sunU+1.5)%1-.5)*TAU,dv=v-sunV,d=Math.hypot(du,dv)
  if(d<sunR*1.35&&d>=sunR)col=((col&0xfefefe)>>>1)+(night?0x202040:0x7f6040)
  // La nuit, une lune pâle et cratérisée remplace le soleil rayé.
  if(night&&d<sunR)col=hash2(floor(du*90),floor(dv*90))>.8?0xb9c0e0:0xe8ecff
  else if(d<sunR&&!(dv<0&&floor(-dv*170)%3===0))col=dv>.02?0xfff1a0:dv>-.03?0xffc04a:0xff6f6f
  if(v<ridge[x]){
   col=look.ridge
   if((lit[x]||night)&&x%3===1&&floor(v*90)%3===1&&hash2(x,floor(v*90))>look.lit)col=P.gold
  }
  sky[y*SKY_W+x]=abgr(col)
 }
 return sky
}
const WALLS={'#':'panel','=':'neon','%':'screen','&':'pipes','@':'hazard','|':'lift','C':'container','Q':'container2','B':'brick'}

// ---------- Étages ----------
// Murs : # panneau, = néon, % écrans, & tuyaux, @ danger, | ascenseur. D porte, K porte à carte,
// E plancher de l'ascenseur (sortie). Entités : P départ, d drone, w sentinelle, m sentinelle
// chromée, G gardien, h soin, c carte, s surcharge, b baril, x caisse (cassable, contient du
// butin), v bouche d'aération (des drones en sortent quand l'alarme se déclenche).
// Armes posées : f canon à confettis, r lance-pétards, z zappeur, o lanceur de scies, g canon
// glaçant. Ennemis de renfort : k kamikaze, u robot à bouclier.
// Dehors : C conteneur rouge, Q conteneur turquoise, B façade de briques, « , » herbe.
// Boss, porteurs de la carte : F contremaître, T mortier, S fondeur, H frelon, G gardien.
const LEVELS=[
 {name:'L’ATELIER',par:100,map:[
 '########################',
 '#P.....#.....=.....#####',
 '#...f..#..d..=..h..#...#',
 '#..x...D.....=.....D...#',
 '#......#..b.....w..#...#',
 '###D####.....=.....##D##',
 '#......####.===.####...#',
 '#..d...=.........=.....#',
 '#......D....F....D..b..#',
 '#..h...=.........=.....#',
 '#......####...####..k..#',
 '####K###..#...#..###D###',
 '#EEEE|....#.s.#.......v#',
 '#EEEE|.w..D...D..d..h..#',
 '#EEEE|..v.#...#........#',
 '########################']},
 {name:'LA COUR',par:120,map:[
 'BBBBBBBBBBBBBBBBBBBBBBBBBBBB',
 'Q,,,,.....b.......,,,,,,,,,Q',
 'Q,P,...........x.......d..,Q',
 'Q,,,..CCC....w....QQQ.....,Q',
 'Q,....CCC.........QQQ..h...Q',
 'Q..o..........b............Q',
 'Q.....x...QQQQ....CC...u...Q',
 'Q..d......QQQQ....CC.......Q',
 'Q,,,..........k.........x..Q',
 'Q,,,,,..CC.........r.......Q',
 'Q,,,,,..CC....w.......QQQ..Q',
 'Q,,,,,........T..b....QQQ..Q',
 'Q.....v.....s........d.....Q',
 'Q..w.....QQQ.....CCC.....h.Q',
 'Q.......vQQQ.....CCC.......Q',
 'QBBBBBBBBBBBBBBBBBBBBKBBBBBQ',
 'QBBBBBBBBBBBBBBBBBBB|EEE|BBQ',
 'QQQQQQQQQQQQQQQQQQQQQQQQQQQQ']},
 {name:'LA FONDERIE',par:140,map:[
 '##########################',
 '#P..&.....&......@.......#',
 '#...&..d..&..m...@...h...#',
 '#...D.....D......D.......#',
 '#...&.....&..b...@...w...#',
 '#####.....&&&&D&&@&&D&&&&#',
 '#h..&....u.........&..k..#',
 '#.r.&...x.....x....&..d..#',
 '#...D.......S......D.....#',
 '#...&..m.....w.....&..s..#',
 '#&&D&&&&&&...&&&&&&&&&&D&#',
 '#..o....@.....@..........#',
 '#..d....@..b..@....m..k..#',
 '#.......D.....D..........#',
 '#.....v.@.....@..v.....d.#',
 '#@@@@@@@@@K@@@@@@@@@@@@@@#',
 '##########EEEE############',
 '##########################']},
 {name:'LES SERVEURS',par:150,map:[
 '##########################',
 '#P.......#...........h...#',
 '#..z.....#..%%..%%..%%...#',
 '#........D..%%..%%..%%.m.#',
 '#..d.....#...............#',
 '#........#..u.....d...k..#',
 '####D#####..%%..%%..%%...#',
 '#........#..%%..%%..%%...#',
 '#..m..b..D.......s.......#',
 '#........#..k.......u....#',
 '#..x.....###D#####D#######',
 '#..c.....#.....=.....=...#',
 '#........#..w..=..m..=.v.#',
 '#..v.....D.....D.....D...#',
 '#........#..g..=..d..=...#',
 '######K###################',
 '#####|EEEE|###############',
 '##########################']},
 {name:'LE TOIT',par:150,map:[
 'BBBBBBBBBBBBBBBBBBBBBBBBBBBB',
 'B.P.........v..............B',
 'B......&&.......@@......d..B',
 'B..o...&&..........x.......B',
 'B..............k...........B',
 'B...@@......d.........&&...B',
 'B...@@................&&.h.B',
 'B.........b.....H..........B',
 'B..................b.......B',
 'B..&&..s.....@@.......u....B',
 'B..&&........@@............B',
 'B.......w...........&&..r..B',
 'B....v..............&&.....B',
 'B.h.........k.........w..v.B',
 'BBBBBBBBBBB@@@K@@@BBBBBBBBBB',
 'BBBBBBBBBBB@|EEE|@BBBBBBBBBB',
 'BBBBBBBBBBBBBBBBBBBBBBBBBBBB']},
 {name:'LE CŒUR',par:170,map:[
 '########################',
 '#P...%.........%.......#',
 '#..z.%..d...w..%...h...#',
 '#....D.........D.......#',
 '#....%...b.....%.k.m...#',
 '#%%D%%%%%%.%%%%%%%%%D%%#',
 '#..g...................#',
 '#..x....=......=....x..#',
 '#...u..............u...#',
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
let W=0,H=0,F=1,baseF=1,fovK=1,img,buf,zbuf,horizon,viewY=0
// Caméra : hauteur de l'œil (0,5 au sol, plus en saut), inclinaison verticale `pitch` en pixels
// (positive vers le haut) et à-coup de recul `kick` qui fait sauter la vue à chaque tir.
let eye=.5,pitch=0,kick=0
function resize(){
 const portrait=innerWidth<innerHeight
 const k=portrait?max(innerWidth/240,innerHeight/420):max(innerWidth/480,innerHeight/270)
 view.width=W=max(120,round(innerWidth/k));view.height=H=max(120,round(innerHeight/k))
 // Focale : environ 85° de champ en paysage ; en portrait on garde des murs lisibles.
 baseF=F=min(H*.98,W*.74)
 img=c.createImageData(W,H);buf=new Uint32Array(img.data.buffer);zbuf=new Float32Array(W)
 c.imageSmoothingEnabled=false
}
resize();addEventListener('resize',resize)

// ---------- Son : synthèse WebAudio, rien ne démarre avant un geste du joueur ----------
let ac,master,noise,musicGain,boomBuf,sound=true
function initSound(){
 if(!sound)return
 if(ac){ac.resume().catch(()=>{});return}
 ac=new AudioContext()
 const comp=ac.createDynamicsCompressor()
 master=ac.createGain();master.gain.value=.6;master.connect(comp).connect(ac.destination)
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
 const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1
 musicGain=ac.createGain();musicGain.gain.value=.5;musicGain.connect(master)
 // Vraie détonation de la banque de sons, superposée à la synthèse pour les grosses explosions.
 const raw=Uint8Array.from(atob(samples.mechanical_explosion),x=>x.charCodeAt(0))
 ac.decodeAudioData(raw.buffer).then(b=>{boomBuf=b}).catch(e=>console.warn('Robo Raid : explosion non décodée',e))
}
function sample(b,rate,level){
 if(!b||!ac||!sound||ac.state!=='running')return
 const s=ac.createBufferSource(),g=ac.createGain()
 s.buffer=b;s.playbackRate.value=rate;g.gain.value=level;s.connect(g).connect(master);s.start()
}
// ---------- Musique : séquenceur chiptune à 132 BPM ----------
// La mineur, grille La–Fa–Do–Sol sur quatre mesures. En exploration : basse pompée, arpège et
// charleston. Dès qu'un robot chasse le joueur, la grosse caisse, la claque et la mélodie
// entrent, toujours au début d'une mesure pour rester en rythme.
const STEP=60/132/4,CHORDS=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]
const LEAD=[
 76,0,76,79,0,76,74,0,72,0,74,0,76,0,0,0,
 77,0,77,76,0,74,72,0,74,0,72,0,69,0,0,0,
 72,0,72,74,0,76,79,0,81,0,79,0,76,0,0,0,
 74,0,74,76,0,74,71,0,74,0,76,0,79,0,0,0]
const mtof=m=>440*2**((m-69)/12)
let seqT=0,seqI=0,fightBar=false,fightWanted=false
function tone(f,t,d,level,type){
 const o=ac.createOscillator(),g=ac.createGain()
 o.type=type;o.frequency.setValueAtTime(f,t)
 g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(g).connect(musicGain);o.start(t);o.stop(t+d+.02)
}
function drum(kind,t,level=1){
 const g=ac.createGain()
 if(kind==='kick'){
  const o=ac.createOscillator();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(40,t+.16)
  g.gain.setValueAtTime(.55*level,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g);o.start(t);o.stop(t+.22)
 }else{
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),d=kind==='clap'?.13:.035
  n.buffer=noise;f.type=kind==='clap'?'bandpass':'highpass';f.frequency.value=kind==='clap'?1500:7000
  g.gain.setValueAtTime((kind==='clap'?.3:.08)*level,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
  n.connect(f).connect(g);n.start(t,random()*.5);n.stop(t+d+.02)
 }
 g.connect(musicGain)
}
function sequence(){
 if(!ac||!sound||ac.state!=='running'||!musicGain)return
 const now=ac.currentTime
 if(seqT<now-.1)seqT=now+.03
 while(seqT<now+.12){
  const i=seqI%64,s=i%16,ch=CHORDS[i>>4],t=seqT
  if(s===0)fightBar=fightWanted
  if(s%4===0&&(fightBar||s%8===0))drum('kick',t)
  if(fightBar&&(s===4||s===12))drum('clap',t)
  if(s%2===0)drum('hat',t,fightBar?1.4:.8)
  if(s%2===0)tone(mtof(ch[0]-24+(s%4===2?12:0)),t,STEP*1.7,.09,'square')
  tone(mtof(ch[s%3]+12+(s>=8&&s%3===0?12:0)),t,STEP*.9,.028,'square')
  if(fightBar&&LEAD[i]){tone(mtof(LEAD[i]),t,STEP*1.9,.05,'square');tone(mtof(LEAD[i])*1.005,t+STEP*.5,STEP*1.4,.018,'triangle')}
  seqT+=STEP;seqI++
 }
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
 boom:k=>{note(150,30,.55,.45*k);note(4200,90,.8,.9*k,'noise');note(90,25,.6,.3*k,'triangle',.06);if(k>=.9)sample(boomBuf,.85+random()*.3,min(1,.45*k))},
 confetti:()=>{note(210,55,.22,.32,'square');note(5200,700,.18,.45,'noise');[1320,1760,2090].forEach((f,i)=>note(f,f*1.2,.06,.05,'triangle',.02+i*.03))},
 launch:()=>{note(260,80,.2,.32,'square');note(800,180,.15,.25,'noise');note(1500,2600,.32,.035,'sine',.05)},
 bounce:()=>note(420,880,.07,.09,'triangle'),
 zapp:()=>{note(170+random()*90,70,.07,.06,'sawtooth');note(2600,1300,.05,.035,'square')},
 bolt:n=>{const f=880*2**(min(n,12)/12);note(f,f,.05,.06,'square');note(f*1.5,f*1.5,.07,.05,'square',.04)},
 arm:()=>[523,659,784,1047].forEach((f,i)=>note(f,f,.09,.09,'square',i*.05)),
 empty:()=>{note(300,180,.07,.08,'square');note(240,150,.07,.08,'square',.09)},
 crate:()=>{note(900,120,.22,.35,'noise');note(170,60,.18,.22,'square')},
 jump:()=>{note(300,620,.12,.1,'square');note(900,1400,.08,.04,'triangle')},
 land:()=>{note(140,60,.12,.22,'triangle');note(700,200,.1,.12,'noise')},
 fuse:()=>{for(let i=0;i<3;i++)note(1800,1800,.05,.07,'square',i*.11)},
 block:()=>{note(1900,900,.12,.12,'square');note(3800,2000,.08,.06,'triangle');note(6000,2500,.06,.06,'noise')},
 saw:()=>{note(500,1500,.25,.08,'sawtooth');note(3000,5000,.2,.05,'noise')},
 catch:()=>{note(700,1000,.06,.08,'square');note(1400,1400,.05,.05,'triangle',.05)},
 freeze:()=>{note(2600,900,.25,.08,'triangle');[1568,2093,2637].forEach((f,i)=>note(f,f,.08,.04,'sine',.03+i*.04))},
 windup:()=>{note(160,520,.55,.12,'sawtooth');note(80,240,.55,.1,'square')},
 spit:()=>note(900+random()*300,300,.06,.05,'noise'),
 pick:()=>[660,880,1320].forEach((f,i)=>note(f,f*1.01,.09,.1,'square',i*.06)),
 door:()=>note(380,900,.3,.06,'noise'),
 hurt:()=>{note(220,70,.22,.2,'sawtooth');note(900,200,.15,.2,'noise')},
 over:()=>{for(let i=0;i<3;i++)note(330,160,.11,.09,'square',i*.12)},
 dash:()=>note(1400,260,.2,.18,'noise'),
 dodge:()=>{note(900,1800,.12,.08,'triangle');note(1350,2700,.12,.05,'triangle',.05)},
 alarm:()=>{for(let i=0;i<4;i++){note(660,880,.22,.08,'square',i*.45);note(880,660,.22,.08,'square',i*.45+.22)}},
}

// ---------- Armes spéciales ----------
// Ramassées au sol, dans les caisses ou sur les robots détruits. On les utilise jusqu'à la
// dernière munition, puis on revient au blaster, infini mais limité par sa chaleur. Une arme
// spéciale ne chauffe pas et tire même pendant la surchauffe du blaster.
const ARMS={
 confetti:{name:'CONFETTIS',ammo:14,rate:.42,col:'#ffc531',glow:'#ffd433'},
 petard:{name:'PÉTARDS',ammo:8,rate:.5,col:'#ff8a1f',glow:'#ff8a1f'},
 zappeur:{name:'ZAPPEUR',ammo:70,rate:.08,col:'#54fff4',glow:'#54fff4'},
 scie:{name:'SCIES',ammo:10,rate:.55,col:'#c9cfe8',glow:'#fff6dc'},
 glace:{name:'GLAÇANT',ammo:16,rate:.32,col:'#46c8ff',glow:'#46c8ff'},
}
const ARM_KEYS=Object.keys(ARMS)
// ---------- Boss ----------
// Chaque boss porte la carte d'accès de son étage et la lâche en explosant. Lettres de carte :
// F contremaître, T mortier, S fondeur, H frelon, G gardien.
const BOSS={
 foreman:{name:'LE CONTREMAÎTRE',hp:40,pts:1500,bolts:16,r:.45},
 mortar:{name:'LE MORTIER',hp:50,pts:1800,bolts:18,r:.55},
 smelter:{name:'LE FONDEUR',hp:55,pts:2000,bolts:20,r:.5},
 hornet:{name:'LE FRELON',hp:40,pts:2200,bolts:20,r:.5},
 guardian:{name:'LE GARDIEN',hp:70,pts:2500,bolts:24,r:.55},
}
const BOSS_LETTERS='FTSHG'
// Les dégâts reçus augmentent de 10 % à chaque étage : le dernier frappe 50 % plus fort.
const harm=n=>round(n*(1+level*.1))
// ---------- État ----------
let state='title',L,grid,cols,rows,doors,ents,shots,parts,pops,vents,flow,flowT=0,fx=[],pshots=[],arcs=[],waves=[],lobs=[],slamTold=false,assist=null,assistY=0,hurtDir=0,hurtDirT=0,freeze=0,boltRun=0,boltT=0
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
 if(MOODS[n].sky)SKY=SKYS[MOODS[n].sky]??=buildSky(MOODS[n].sky)
 grid=L.map.map(r=>r.split(''));doors=new Map();ents=[];shots=[];parts=[];pops=[];vents=[];blockers=new Set();fx=[];pshots=[];arcs=[];waves=[];lobs=[];slamTold=false
 alarmAt=0;bossOn=false;flow=new Int16Array(cols*rows)
 const kinds={d:'drone',w:'walker',m:'chrome',G:'guardian',k:'kamikaze',u:'shield',F:'foreman',T:'mortar',S:'smelter',H:'hornet'}
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const ch=grid[y][x],cx=x+.5,cy=y+.5
  if(ch==='D'||ch==='K')doors.set(y*cols+x,{x,y,open:0,hold:0,key:ch==='K'})
  if(WALLS[ch]||ch==='D'||ch==='K'||ch==='E'||ch==='.'||ch===',')continue
  grid[y][x]='.'
  if(ch==='P')p={x:cx,y:cy,a:0,hp:100,heat:0,lock:0,fireT:0,dash:0,dashCd:0,dx:1,dy:0,vx:0,vy:0,z:0,vz:0,inv:0,surge:0,card:false,weapon:null,ammo:0,shots:0,hits:0,taken:0,bob:0,moving:0}
  else if(kinds[ch])ents.push(robot(kinds[ch],cx,cy))
  else if(ch==='h'||ch==='c'||ch==='s')ents.push({kind:{h:'heal',c:'card',s:'surge'}[ch],pick:true,x:cx,y:cy,z:0,spin:random()*TAU})
  else if('frzog'.includes(ch))ents.push(armPickup({f:'confetti',r:'petard',z:'zappeur',o:'scie',g:'glace'}[ch],cx,cy))
  else if(ch==='b'){ents.push({kind:'barrel',x:cx,y:cy,z:0,hp:2,flash:0,prop:true});blockers.add(y*cols+x)}
  else if(ch==='x'){ents.push({kind:'crate',x:cx,y:cy,z:0,hp:8,flash:0,prop:true,a:random()<.5?0:PI/4});blockers.add(y*cols+x)}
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
 const boss=BOSS[kind],hp=boss?boss.hp:{drone:2,walker:6,chrome:6,kamikaze:2,shield:8}[kind]
 return {kind,x,y,z:kind==='drone'?.42:kind==='hornet'?1.15:0,a:random()*TAU,hp,max:hp,awake:false,cool:1+random(),t:0,state:'walk',flash:0,anim:random()*9,
  vx:0,vy:0,jolt:0,side:random()<.5?-1:1,dying:-1,phase:0,robot:true,boss:!!boss,r:boss?boss.r:.28}
}
// Prérendu des angles pour éviter les saccades au premier regard sur un robot.
function prewarm(){
 const kinds=new Set(ents.filter(e=>e.robot).map(e=>e.kind))
 if(bossFloor()||vents.length)kinds.add('drone')
 if(ents.some(e=>e.kind==='mortar'))kinds.add('kamikaze')
 for(const k of kinds)for(let q=0;q<16;q++)for(let f=0;f<3;f++)Robots.sprite(k,q*TAU/16,f)
}
// Étage à boss : la carte vient du boss, la ramasser ne déclenche pas l'alarme.
const bossFloor=()=>L.map.some(r=>[...BOSS_LETTERS].some(ch=>r.includes(ch)))
const armPickup=(arm,x,y)=>({kind:'g'+arm,arm,pick:true,x,y,z:0,spin:random()*TAU})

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
 // Glissade : la focale s'élargit un instant, la vue semble accélérer.
 F=baseF*fovK;eye=.5+p.z
 const camZ=eye,sh=shake>0?(random()-.5)*shake*6:0
 horizon=H/2+pitch+sh+(p.moving&&p.z<=0?sin(p.bob)*1.6:0)+recoil*2+kick
 viewY=horizon-pitch
 const dx=cos(p.a),dy=sin(p.a),rx=-dy,ry=dx,outdoor=!!MOODS[level].sky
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
   const cx=floor(wx),cy=floor(wy),ch=cell(cx,cy),t=ch==='E'?LIFTFLOOR:!outdoor?FLOOR:ch===','?GRASS:ASPHALT
   buf[y*W+x]=t[bandOf(rd)][(floor((wy-cy)*32)&31)*32+(floor((wx-cx)*32)&31)]
  }
  if(outdoor){
   // Ciel : la colonne suit la direction du rayon, la ligne la hauteur au-dessus de l'horizon.
   const u=floor(((atan2(r.rdy,r.rdx)/TAU)%1+1)%1*SKY_W)
   for(let y=0;y<y0;y++)buf[y*W+x]=SKY[clip(floor((horizon-y)/F/SKY_V*SKY_H),0,SKY_H-1)*SKY_W+u]
   continue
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
 for(const s of [...shots,...lobs]){const pr=project(s.x,s.y,dx,dy);if(pr)list.push([pr[1],1,s,pr[0]])}
 for(const s of pshots){const pr=project(s.x,s.y,dx,dy);if(pr)list.push([pr[1],s.saw?0:1,s,pr[0]])}
 for(const o of fx){const pr=project(o.x,o.y,dx,dy);if(pr)list.push([pr[1],4,o,pr[0]])}
 assist=null
 for(const q of parts){const pr=project(q.x,q.y,dx,dy);if(pr)list.push([pr[1],2,q,pr[0]])}
 for(const group of [bolts,rings])for(const q of group){
  const pr=project(q.x,q.y,dx,dy);if(pr)list.push([pr[1],3,q,pr[0]])
 }
 list.sort((a,b)=>b[0]-a[0])
 const ax=W>>1,ay=round(viewY),R=touch?7:3
 for(const [depth,type,o,sx] of list){
  if(type===1){orb(o,sx,depth);continue}
  if(type===2){particle(o,sx,depth);continue}
  if(type===3){plasmaSprite(o,sx,depth);continue}
  if(type===4){fireCloud(o,sx,depth);continue}
  const e=o
  // Aide à la visée : écart horizontal du robot visible le plus proche du centre de l'écran.
  if(e.robot&&e.dying<0&&depth<zbuf[clip(round(sx),0,W-1)]&&(assist===null||abs(sx-(W>>1))<abs(assist))){
   assist=sx-(W>>1);assistY=horizon+(eye-(e.z+.45))*F/depth-viewY
  }
  let s
  const rel=wrap((e.a??0)-atan2(p.y-e.y,p.x-e.x))
  if(e.robot){
   const f=e.kind==='drone'||e.kind==='hornet'?floor(e.anim*14)%2:e.state==='aim'?2:e.moving?floor(e.anim*5)%2:0
   const spread=e.dying>.06?1.16:1
   s=Robots.sprite(e.kind,rel,f,.3,spread)
  }else if(e.pick)s=Robots.sprite(e.kind,e.spin,0)
  else s=Robots.sprite(e.kind,e.kind==='crate'?rel:0,0)
  const k=F/(depth*Robots.VOX),gy=horizon+(eye-(e.z+(e.pick?.12+sin(e.spin*2)*.05:0)))*F/depth
  const jolt=e.jolt||0
  const ky=k*(1-jolt*.12),invY=1/ky
  const left=sx-s.ax*k,top=gy-s.ay*ky-jolt*k*4.8
  const c0=max(0,ceil(left)),c1=min(W-1,ceil(left+s.w*k)-1)
  if(c0>c1)continue
  const band=bandOf(depth),kk=BAND[band],gk=glowK(kk),white=e.flash>0||e.dying>=0&&floor(e.dying*30)%2,cold=e.frozen>0
  const r0=max(0,ceil(top)),r1=min(H-1,ceil(top+s.h*ky)-1),inv=1/k
  for(let x=c0;x<=c1;x++){
   if(depth>=zbuf[x])continue
   const u=floor((x-left)*inv),near=abs(x-ax)<=R
   for(let y=r0;y<=r1;y++){
    const i=floor((y-top)*invY)*s.w+u,px=s.data[i]
    if(!px)continue
    const glow=s.emi[i]
    // Laisser les contours et les points faibles lisibles pendant l'impact ; un robot gelé
    // prend une teinte de givre.
    const lit=shade(px,glow?gk:kk)
    buf[y*W+x]=white&&!glow&&px!==0xff2f1717?0xffb0b0b0+((px&0xfcfcfc)>>>2):cold?ice(lit):lit
    // Le sprite le plus proche sous le viseur gagne. Cibles : robots vivants, barils et
    // caisses (qui protègent ce qui est derrière tant qu'elles tiennent) ; un robot en train
    // d'exploser arrête le tir (cible nulle) ; les bonus flottants ne bloquent rien.
    if(near&&abs(y-ay)<=R&&!e.pick){
     const t=e.robot?(e.dying<0?e:null):e
     const d2=(x-ax)**2+(y-ay)**2,crit=!!glow&&!!e.robot&&!!t
     if(d2===0||!aim.exact&&d2<=aim.d2){
      aim.e=t;aim.crit=crit;aim.d2=d2;aim.exact=d2===0;aim.depth=depth
     }
    }
   }
  }
  // Barre de vie au-dessus d'un robot touché, pendant 3 s après le dernier coup (le gardien
  // a la sienne en haut de l'écran).
  if(e.robot&&e.dying<0&&!e.boss&&e.hpT>time&&depth<zbuf[clip(round(sx),0,W-1)]){
   const bw=max(8,round(s.w*k*.42)),bx=round(sx-bw/2),by=round(top+s.h*k*.08)-4,f=round((bw-2)*e.hp/e.max)
   const fill=abgr(e.hp/e.max>.5?P.mint:e.hp/e.max>.25?P.gold:P.red)
   for(let x=max(0,bx);x<min(W,bx+bw);x++)for(let y=max(0,by);y<min(H,by+4);y++)
    buf[y*W+x]=x===bx||x===bx+bw-1||y===by||y===by+3?0xff301717:x-bx-1<f?fill:0xff5a2b28
  }
 }
}
// Les projectiles et leurs éclats passent par le même tri et le même tampon de
// profondeur que les robots. Une traînée reste dans la pièce quand on pivote.
function plasmaSprite(o,sx,depth){
 const cy=horizon+(eye-o.z)*F/depth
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
 const r=max(1.5,s.r*F/depth),cy=horizon+(eye-s.z)*F/depth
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
// Boule de feu : disques de couleur par paliers (blanc, or, orange, rouge, prune) qui
// refroidissent avec le temps, bord tramé, puis onde de choc elliptique au sol.
const FIRE=[P.white,P.gold,P.orange,P.red,P.plum].map(abgr)
// Teinte de glace d'un robot gelé : moitié couleur, moitié bleu givre.
const ice=c=>(0xff000000|((c>>16&255)+255>>1)<<16|((c>>8&255)+232>>1)<<8|((c&255)+168>>1))>>>0
const hash=(a,b,seed)=>(Math.imul(a*73856093^b*19349663,seed|1)>>>0)%97/97
function fireCloud(o,sx,depth){
 if(o.t<0)return
 const k=o.t/o.life,R=o.r*(.35+.65*min(1,k*3))*(1-max(0,k-.55)*1.7)
 const r=R*F/depth,cy=horizon+(eye-o.z)*F/depth
 if(r>=1){
  const x0=max(0,floor(sx-r)),x1=min(W-1,ceil(sx+r)),y0=max(0,floor(cy-r)),y1=min(H-1,ceil(cy+r)),cs=max(2,round(r/4))
  for(let x=x0;x<=x1;x++){
   if(depth>=zbuf[x])continue
   for(let y=y0;y<=y1;y++){
    // Bruit fixe propre à chaque bouffée : contour en bosses (dix secteurs) et taches de
    // couleur en gros blocs proportionnels au rayon, pour rester lisible en pixel art.
    const d=hypot(x-sx,y-cy)/r,sec=floor((atan2(y-cy,x-sx)+PI)/TAU*10)
    if(d>1-hash(sec,0,o.seed)*.3)continue
    const n=hash(floor(x/cs),floor(y/cs),o.seed)
    buf[y*W+x]=FIRE[min(4,floor((d*.7+n*.25+k*1.1)*4))]
   }
  }
 }
 if(k>.7)return
 const rr=o.r*1.7*min(1,k*1.7)*F/depth,fy=horizon+eye*F/depth,ry=max(1,rr*.28),col=abgr(k<.35?P.gold:P.pink)
 for(let x=max(0,floor(sx-rr));x<=min(W-1,ceil(sx+rr));x++){
  if(depth>=zbuf[x])continue
  const t=(x-sx)/rr,h=ry*Math.sqrt(max(0,1-t*t))
  for(const y of [round(fy-h),round(fy+h)])if(y>=0&&y<H)buf[y*W+x]=col
 }
}
function particle(q,sx,depth){
 if(depth<.4)return
 if(q.streak){
  // Traits courts dans le sens du rebond, même quand la caméra tourne.
  const k=F/depth,sy=horizon+(eye-q.z)*k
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
 const s=clip(round(q.size*F/depth),1,q.chunk?12:6),cy=round(horizon+(eye-q.z)*F/depth-s/2),x0=round(sx-s/2)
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
  const y=horizon+(eye-q.z)*F/pr[1]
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
 Robots.draw(c,p.weapon||'blaster',0,0,scale,2.84,p.weapon?(muzzle>0?1:0):gf,.62)
 c.restore()
 // Éclairs du zappeur : ligne brisée de la bouche du canon à chaque robot de la chaîne.
 for(const a of arcs){
  let x0=mx,y0=my
  for(const pt of a.pts){
   const pr=project(pt[0],pt[1],dx,dy);if(!pr)break
   const x1=pr[0],y1=horizon+(eye-pt[2])*F/pr[1],pts=[[x0,y0]],j=a.ice?0:6
   for(let i=1;i<6;i++){const t=i/6;pts.push([x0+(x1-x0)*t+(random()-.5)*j,y0+(y1-y0)*t+(random()-.5)*j])}
   pts.push([x1,y1])
   for(const [w,col] of a.ice?[[4,'#46c8ff'],[2,'#fff6dc']]:[[3,'#54fff4'],[1,'#fff6dc']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
   x0=x1;y0=y1
  }
 }
 if(muzzle>0){
  const r=round((4+9*muzzle/.055)*scale),color=p.weapon?ARMS[p.weapon].glow:charged?'#ffb028':'#42fffc'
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
 const cx=W>>1,cy=round(viewY)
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
 // Chevron rouge au bord de l'écran, du côté d'où vient le dernier coup reçu.
 if(hurtDirT>0){
  const rel=wrap(hurtDir-p.a),hx=W/2+sin(rel)*W*.4,hy=H/2-cos(rel)*H*.38,ux=sin(rel),uy=-cos(rel)
  c.fillStyle=`rgba(255,48,73,${min(1,hurtDirT)})`;c.beginPath()
  c.moveTo(hx+ux*9,hy+uy*9);c.lineTo(hx-uy*7,hy+ux*7);c.lineTo(hx+uy*7,hy-ux*7);c.fill()
 }
 // Voile de dégâts et alerte de vie basse.
 const low=p.hp<30&&state==='live'?(.16+.1*sin(time*8)):0,a=max(hurt*.42,low)
 if(a>0){const g=c.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*.95);g.addColorStop(0,'#ff304900');g.addColorStop(1,`rgba(255,48,73,${a})`);c.fillStyle=g;c.fillRect(0,0,W,H)}
 if(flash>0){c.fillStyle=`rgba(255,246,220,${flash*.5})`;c.fillRect(0,0,W,H)}
 if(p.surge>0){c.strokeStyle=`rgba(255,212,51,${.3+.2*sin(time*12)})`;c.lineWidth=2;c.strokeRect(1,1,W-2,H-2)}
}

// ---------- Simulation ----------
const keys=new Set(),stick={x:0,y:0,id:null,ox:0,oy:0},look={id:null,x:0,y:0}
let fireHeld=false,turnDelta=0,padOld=[]
const padIn={str:0,fwd:0,turn:0,pitch:0,fire:false,dash:false,active:false}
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
function damage(e,amount,crit,hot,quiet=false){
 if(e.kind==='barrel'){e.hp-=amount;e.flash=.08;if(e.hp<=0)explode(e);return}
 if(e.kind==='crate'){
  e.hp-=amount;e.flash=.06;burst(e.x,e.y,.5,3,[abgr(P.gold),abgr(P.pale)],1.6,.03,true,.25)
  if(e.hp<=0)breakCrate(e);else if(!quiet)sfx.hit()
  return
 }
 if(e.dying>=0)return
 e.flash=.033;wake(e);e.hpT=time+3
 // Le robot recule sous le choc (le gardien encaisse, le bouclier presque).
 if(amount>0&&!e.boss){const a=atan2(e.y-p.y,e.x-p.x),k=min(.22,.05*amount)*(e.kind==='shield'?.3:1);slide(e,cos(a)*k,sin(a)*k,e.r)}
 // Un robot gelé est fragile : il encaisse le double.
 if(e.frozen>0&&amount>0)amount*=2
 if(amount<=0){sfx.ping();popup(e.x,e.y,e.z+.8,'PING','#c9cfe8');burst(e.x,e.y,e.z+.5,4,[abgr(P.white),abgr(P.pale)],2,.03,true,.3);return}
 e.hp-=amount
 if(!quiet)sfx.hit()
 if(crit){
  sfx.crit()
  if(time-(e.lastCrit??-1)>.38){popup(e.x,e.y,e.z+.9,'CRITIQUE','#ffd433');e.lastCrit=time}
 }
 if(e.boss)$('#boss i').style.width=max(0,e.hp/e.max*100)+'%'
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
 const base=e.boss?BOSS[e.kind].pts:{drone:100,walker:200,chrome:300,kamikaze:150,shield:350}[e.kind]
 combo=time-lastKill<2.8?combo+1:1;lastKill=time
 const mult=min(combo,8),pts=round(base*mult*(e.critKill?1.5:1))
 score+=pts
 popup(e.x,e.y,e.z+.6,'+'+pts,e.critKill?'#ffd433':'#54fff4')
 const stats=$('#stats')
 delete stats.dataset.pay;void stats.offsetWidth;stats.dataset.pay='yes'
 sfx.streak(mult)
 if(combo>1)tell(combo===2?'DOUBLÉ !':combo===3?'TRIPLÉ !':'SÉRIE ×'+mult,1,true)
 const big=e.boss
 energyRing(e.x,e.y,e.z+.36,big?1.12:.52,e.critKill||e.hotKill,big?.34:.22)
 fireball(e,big?.98:.47)
 shatter(e,big)
 burst(e.x,e.y,e.z+.4,big?30:10,[abgr(P.gold),abgr(P.white),abgr(P.pink)],big?4:2.6,.05,true,.5)
 sfx.boom(big?1.4:.7);shake=max(shake,big?1:.45);flash=max(flash,big?.9:.25)
 const i=ents.indexOf(e);if(i>=0)ents.splice(i,1)
 // Butin : boulons à chaque robot, et parfois une arme spéciale.
 if(e.kind==='kamikaze')blast(e.x,e.y,.1,1.8,6,1.2,true)
 dropBolts(e.x,e.y,big?BOSS[e.kind].bolts:{drone:3,walker:5,chrome:7,kamikaze:2,shield:8}[e.kind])
 if(big||random()<{drone:.08,walker:.25,chrome:.35,kamikaze:.05,shield:.45}[e.kind])ents.push(armPickup(big?'zappeur':ARM_KEYS[floor(random()*3)],e.x+.2,e.y))
 if(big){
  bossOn=false;$('#boss').hidden=true
  ents.push({kind:'card',pick:true,x:e.x,y:e.y,z:0,spin:0})
  tell(BOSS[e.kind].name.slice(BOSS[e.kind].name.indexOf(' ')+1)+' DÉTRUIT !',2.2)
 }
}
// Spectacle d'une explosion : boule de feu, onde de choc, débris, braises, fumée, son,
// secousse, éclair blanc et micro-arrêt sur image proportionnels à sa force k.
function boomFx(x,y,z,r,k,debris){
 // Trois à cinq bouffées décalées dans l'espace et le temps forment un nuage irrégulier.
 const n=k>1.5?5:k>.8?4:3
 for(let i=0;i<n;i++){
  const a=random()*TAU,o=i?r*.28*random():0
  fx.push({x:x+cos(a)*o,y:y+sin(a)*o,z:z+.15+(i?random()*.35*r:0),t:-i*.05,life:.4+.14*k,r:r*(i?.32+random()*.18:.55),seed:random()*1e9|0})
 }
 burst(x,y,z+.25,round(26*k),debris||[abgr(P.red),abgr(P.orange),abgr(P.gold),abgr(P.ink)],3.6*k,.07,false,1.3)
 burst(x,y,z+.35,round(16*k),[abgr(P.white),abgr(P.gold),abgr(P.orange)],3*k,.055,true,.5)
 for(let i=0;i<round(9*k);i++){
  const a=random()*TAU,s=.4+random()*.8
  parts.push({x:x+cos(a)*.2,y:y+sin(a)*.2,z:z+.3,vx:cos(a)*s,vy:sin(a)*s,vz:.6+random()*.6,g:-.05,col:abgr(random()<.5?P.plum:P.steel),size:.13,life:1+random()*.8,glow:false})
 }
 sfx.boom(k);shake=max(shake,.5*k);flash=max(flash,.28*k);freeze=max(freeze,.035*k)
}
// Explosion qui blesse : robots, caisses et barils dans le rayon (dégâts décroissants avec
// la distance) ; le joueur seulement si `hurtsPlayer` (barils, pas ses propres pétards).
function blast(x,y,z,r,dmg,k,hurtsPlayer,playerDmg=30){
 boomFx(x,y,z,r,k)
 for(const e of [...ents]){
  const d=hypot(e.x-x,e.y-y);if(d>=r)continue
  if(e.kind==='barrel')e.fuse??=.12
  else if(e.kind==='crate')damage(e,dmg,false,false,true)
  else if(e.robot&&e.dying<0)damage(e,max(1,round(dmg*(1-d/r*.5))),false,false,true)
 }
 if(hurtsPlayer){const d=hypot(p.x-x,p.y-y);if(d<r*.85)hurtPlayer(round(playerDmg*(1-d/(r*.95))),x,y)}
 wakeNoise(x,y,7)
}
function explode(b){
 if(b.gone)return
 const i=ents.indexOf(b);if(i<0)return
 fireball(b,.68)
 energyRing(b.x,b.y,.41,.8,true,.29)
 b.gone=true;ents.splice(i,1);blockers.delete(floor(b.y)*cols+floor(b.x))
 blast(b.x,b.y,.1,1.9,6,1.1,true)
}
// Caisse brisée : éclats de métal et son contenu (arme surtout, parfois soin ou surcharge).
function breakCrate(e){
 const i=ents.indexOf(e);if(i<0)return
 ents.splice(i,1);blockers.delete(floor(e.y)*cols+floor(e.x))
 burst(e.x,e.y,.4,26,[abgr(P.gold),abgr(P.pale),abgr(P.ink),abgr(P.white)],2.8,.07,false,1.2);sfx.crate();shake=max(shake,.25)
 const r=random()
 ents.push(r<.6?armPickup(ARM_KEYS[floor(random()*3)],e.x,e.y):{kind:r<.85?'heal':'surge',pick:true,x:e.x,y:e.y,z:0,spin:0})
 dropBolts(e.x,e.y,4)
}
// Boulons : jaillissent, rebondissent, puis filent vers le joueur quand il passe près.
function dropBolts(x,y,n){
 for(let i=0;i<n;i++){
  const a=random()*TAU,s=1+random()*2
  ents.push({kind:'bolt',bolt:true,pick:true,x,y,z:.3,vx:cos(a)*s,vy:sin(a)*s,vz:2+random()*2,spin:random()*TAU,age:0})
 }
}
// Le robot à bouclier arrête tout tir direct venu de devant (cône de 130°) : il faut le
// contourner, viser son cœur dans le dos ou le faire sauter (explosions et scies passent).
function guarded(e){return e.kind==='shield'&&e.dying<0&&abs(wrap(e.a-atan2(p.y-e.y,p.x-e.x)))<1.15}
function parry(e){
 sfx.block();e.flash=.05;e.hpT=time+3;wake(e)
 popup(e.x,e.y,.9,'BLOQUÉ','#c9cfe8');burst(e.x,e.y,.5,5,[abgr(P.white),abgr(P.gold)],2.4,.03,true,.25)
}
// Les robots proches qui ont une ligne de vue sur un bruit (tir, explosion) se réveillent.
function wakeNoise(x,y,r){for(const e of ents)if(e.robot&&!e.awake&&hypot(e.x-x,e.y-y)<r&&los(e.x,e.y,x,y))wake(e)}
// Drones sortant des bouches d'aération, sauf de celles à moins de 3 cases du joueur.
function ventDrones(n){
 for(const v of vents.filter(v=>hypot(v.x-p.x,v.y-p.y)>=3).slice(0,n))ents.push(Object.assign(robot('drone',v.x,v.y),{awake:true}))
}
function wake(e){
 if(!e.robot||e.awake)return
 e.awake=true;e.cool=.6+random()*.8
 if(e.boss&&!bossOn){
  bossOn=true;$('#boss').hidden=false;$('#boss').firstChild.nodeValue=BOSS[e.kind].name.slice(BOSS[e.kind].name.indexOf(' ')+1)
  $('#boss i').style.width=e.hp/e.max*100+'%';tell(BOSS[e.kind].name+' SE RÉVEILLE',2)
 }
}
function hurtPlayer(n,fx,fy){
 if(p.inv>0||state!=='live'||n<=0)return
 // Coordonnée latérale de l’attaque dans le repère du pilote (portrait), et direction
 // exacte pour le chevron rouge au bord de l’écran.
 const side=(fy-p.y)*cos(p.a)-(fx-p.x)*sin(p.a)
 hitSide=abs(side)<.08?0:Math.sign(side)
 hurtDir=atan2(fy-p.y,fx-p.x);hurtDirT=1
 n=harm(n);p.hp-=n;p.taken+=n;hurt=1;shake=max(shake,.5);sfx.hurt()
 if(p.hp<=0){p.hp=0;finish('over')}
}
function fire(e,speed,dmg,col,r=.09,spread=0){
 const a=atan2(p.y-e.y,p.x-e.x)+spread,ox=e.x+cos(a)*.35,oy=e.y+sin(a)*.35
 const z=e.kind==='drone'?e.z+.18:e.boss?e.z+.6:.5,t=max(.2,hypot(p.x-ox,p.y-oy)/speed)
 shots.push({x:ox,y:oy,z,vz:(.5-z)/t,vx:cos(a)*speed,vy:sin(a)*speed,dmg,col,r,life:6,near:false})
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
 // Un robot gelé reste figé et fume de givre.
 if(e.frozen>0){
  e.frozen-=dt;e.moving=false
  if(random()<dt*6)burst(e.x,e.y,(e.z||0)+.5,1,[abgr(P.white),abgr(P.pale)],.6,.03,true,.4)
  return
 }
 // Un court arrêt du robot laisse lire le choc, sans bloquer la caméra.
 if(e.jolt>.72)return
 const dx=p.x-e.x,dy=p.y-e.y,d=hypot(dx,dy)
 const see=d<13&&los(e.x,e.y,p.x,p.y)
 if(!e.awake){
  if(see&&d<(e.boss?8:9))wake(e)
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
 }else if(e.kind==='kamikaze'){
  // Mèche allumée à moins d'une case : 0,4 s de clignotement, puis explosion qui blesse tout
  // le monde, robots compris. Le détruire avant le fait exploser aussi.
  if(e.state==='fuse'){e.t-=dt;e.flash=floor(e.t*20)%2?.05:0;if(e.t<=0){e.dying=0;e.critKill=false}}
  else{
   moveTo(e,see?[p.x,p.y]:flowDir(e),3.1,dt)
   if(d<1){e.state='fuse';e.t=.4;sfx.fuse()}
  }
 }else if(e.kind==='foreman'){
  // Le contremaître fonce, lève son marteau 0,7 s puis frappe le sol. L'onde de choc court au
  // ras du sol et ne touche qu'un joueur posé : il faut sauter par-dessus. En colère, il
  // frappe deux fois de suite et marche plus vite.
  const angry=e.hp<e.max*.5
  if(e.state==='aim'){e.t-=dt;if(e.t<=0){slam(e,angry);e.state='walk';e.cool=angry?1.7:2.5}}
  else if(see&&d<5.5&&e.cool<=0){e.state='aim';e.t=.7;sfx.windup()}
  else moveTo(e,see?[p.x,p.y]:flowDir(e),angry?1.8:1.35,dt)
 }else if(e.kind==='mortar'){
  // Le mortier garde ses distances et tire en cloche : un cercle rouge marque chaque point
  // d'impact au sol 1,2 s à l'avance. À mi-vie, il largue deux kamikazes.
  if(e.hp<e.max*.5&&e.phase===0){
   e.phase=1;tell('KAMIKAZES !',1.4)
   for(const s of [-1,1])if(!solidAt(e.x+s*.7,e.y))ents.push(Object.assign(robot('kamikaze',e.x+s*.7,e.y),{awake:true}))
  }
  if(e.state==='aim'){e.t-=dt;if(e.t<=0){lob(e,e.phase?4:3);e.state='walk';e.cool=e.phase?2.1:2.9}}
  else if(see&&e.cool<=0){e.state='aim';e.t=.5}
  else if(see&&d<4)moveTo(e,[e.x-dx/d,e.y-dy/d],.9,dt)
  else if(!see||d>8)moveTo(e,see?[p.x,p.y]:flowDir(e),.9,dt)
 }else if(e.kind==='smelter'){
  // Le fondeur balaie la salle d'un jet de métal en fusion, d'un côté à l'autre : il faut se
  // mettre à couvert ou glisser à travers. En furie, le balayage est plus large et plus serré.
  const fury=e.hp<e.max*.4
  if(e.state==='aim'){
   e.t-=dt;e.sweepT-=dt
   if(e.sweepT<=0){e.sweepT=fury?.05:.07;fire(e,5.2,7,P.orange,.08,(1-e.t/e.T-.5)*e.arc*e.dir);sfx.spit()}
   if(e.t<=0){e.state='walk';e.cool=fury?1.4:2.2}
  }else if(see&&d<8&&e.cool<=0){e.state='aim';e.T=e.t=fury?1.4:1.8;e.sweepT=0;e.arc=fury?1.8:1.4;e.dir=random()<.5?-1:1;sfx.windup()}
  else if(!see||d>3.5)moveTo(e,see?[p.x,p.y]:flowDir(e),1,dt)
 }else if(e.kind==='hornet'){
  // Le frelon vole haut : il faut lever la visée. Il tourne autour du joueur et tire des
  // rafales de trois. À mi-vie, il appelle un essaim de drones et accélère.
  e.z=1.15+sin(e.anim*2.2)*.12
  if(e.hp<e.max*.5&&e.phase===0){e.phase=1;tell('ESSAIM !',1.4);ventDrones(3)}
  if(random()<dt*.4)e.side*=-1
  const orbit=face+PI/2*e.side,back=d<3.5?1:d>6.5?-1:0
  moveTo(e,see?[e.x+cos(orbit)-cos(face)*back,e.y+sin(orbit)-sin(face)*back]:flowDir(e),e.phase?2.6:2,dt)
  if(e.state==='aim'){
   e.sweepT-=dt
   if(e.sweepT<=0&&e.burst>0){e.burst--;e.sweepT=.13;fire(e,7.5,7,P.mint,.07);sfx.zap()}
   if(e.burst<=0){e.state='walk';e.cool=e.phase?1.1:1.6}
  }else if(see&&e.cool<=0){e.state='aim';e.burst=3;e.sweepT=.25}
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
 // Le robot à bouclier pivote lentement : une glissade sur le côté découvre son dos.
 e.a=e.a+wrap(face-e.a)*min(1,dt*(e.kind==='shield'?1.3:6))
}
// Coup de marteau : poussière, secousse et une onde (deux en colère) qui s'élargit au sol.
function slam(e,angry){
 sfx.boom(.9);shake=max(shake,.7)
 burst(e.x,e.y,.05,16,[abgr(P.pale),abgr(P.gold),abgr(P.plate)],3,.06,false,.7)
 for(let i=0;i<(angry?2:1);i++)waves.push({x:e.x,y:e.y,r:.4,delay:i*.45,max:angry?8:6.5,speed:4.6,dmg:14,hit:false})
 if(!slamTold){slamTold=true;tell('SAUTE !',1.2)}
}
// L'onde ne blesse qu'un joueur au sol, à découvert depuis le point d'impact.
function updateWaves(dt){
 for(const w of waves){
  if(w.delay>0){w.delay-=dt;continue}
  w.r+=w.speed*dt
  const n=round(w.r*7)
  for(let i=0;i<n;i++){
   const a=i*TAU/n+random()*.2,x=w.x+cos(a)*w.r,y=w.y+sin(a)*w.r
   if(!solidAt(x,y))parts.push({x,y,z:.04,vx:0,vy:0,vz:.8,col:abgr(i%3?P.gold:P.white),size:.045,life:.09,glow:true})
  }
  const d=hypot(p.x-w.x,p.y-w.y)
  if(!w.hit&&abs(d-w.r)<.35&&p.z<.12&&los(w.x,w.y,p.x,p.y)){w.hit=true;hurtPlayer(w.dmg,w.x,w.y)}
 }
 waves=waves.filter(w=>w.r<w.max)
}
// Salve en cloche : le premier obus vise le joueur, les autres tombent autour.
function lob(e,n){
 sfx.launch()
 for(let i=0;i<n;i++){
  const a=random()*TAU,k=i?.9+random()*.9:0,tx=p.x+cos(a)*k,ty=p.y+sin(a)*k
  if(solidAt(tx,ty))continue
  lobs.push({x:e.x,y:e.y,z:.8,x0:e.x,y0:e.y,tx,ty,t:0,T:1.2+i*.12,r:.13,col:P.orange})
 }
}
function updateLobs(dt){
 for(const o of lobs){
  o.t+=dt
  const k=min(1,o.t/o.T)
  o.x=o.x0+(o.tx-o.x0)*k;o.y=o.y0+(o.ty-o.y0)*k;o.z=.8*(1-k)+4.2*k*(1-k)+.1*k
  // Cible au sol : anneau rouge qui se resserre jusqu'à l'impact.
  const R=.55*(1-k)+.25
  for(let i=0;i<10;i++){const a=i*TAU/10+time*2;parts.push({x:o.tx+cos(a)*R,y:o.ty+sin(a)*R,z:.03,vx:0,vy:0,vz:0,col:abgr(P.red),size:.04,life:.05,glow:true})}
  if(k>=1){o.done=true;blast(o.tx,o.ty,.1,1.3,6,.9,true,16)}
 }
 lobs=lobs.filter(o=>!o.done)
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
 const gy=H+scale*(touch&&H>W?-12:3)+(p.moving&&p.z<=0?abs(sin(p.bob*.5))*3:0)-recoil*scale*1.6-p.vz*2
 const mx=gx+scale*(-22*cos(tilt)+49*sin(tilt))
 const my=gy-scale*(22*sin(tilt)+49*cos(tilt))
 return {gx,gy,scale,tilt,mx,my}
}
// Douille éjectée à droite de l'arme : elle saute, retombe et rebondit au sol.
function shell(col){
 const a=p.a,rx=-sin(a),ry=cos(a)
 parts.push({x:p.x+cos(a)*.3+rx*.16,y:p.y+sin(a)*.3+ry*.16,z:eye-.18,vx:rx*(1.2+random())+cos(a)*.3,vy:ry*(1.2+random())+sin(a)*.3,vz:1.6+random(),col:abgr(col),size:.022,life:.9,glow:false})
}
// Premier robot, baril ou caisse touché par un rayon partant du joueur, avant le mur.
function rayHit(a){
 const dx=cos(a),dy=sin(a)
 let best=null,bd=castColumn(W/2,p.x,p.y,dx,dy,0,0).dist
 for(const e of ents){
  if(!(e.robot&&e.dying<0||e.kind==='barrel'||e.kind==='crate'))continue
  const ox=e.x-p.x,oy=e.y-p.y,t=ox*dx+oy*dy
  if(t>0&&t<bd&&abs(oy*dx-ox*dy)<(e.robot?e.r+.1:.36)){best=e;bd=t}
 }
 return {e:best,d:bd}
}
const PARTY=[P.pink,P.mint,P.gold,P.cobalt,P.white,0x3fe08a].map(abgr)
// Canon à confettis : neuf plombs en éventail ; chaque plomb touche le premier obstacle.
// Les armes spéciales entament le chrome (à moitié) sans viser ses parties lumineuses.
function confettiShot(){
 sfx.confetti()
 const hits=new Map()
 for(let i=0;i<9;i++){
  const a=p.a+(i-4)*.035+(random()-.5)*.03,h=rayHit(a)
  if(h.e)hits.set(h.e,(hits.get(h.e)||0)+1)
  for(let s=.8;s<min(h.d,7);s+=.9+random())parts.push({x:p.x+cos(a)*s,y:p.y+sin(a)*s,z:.45+(random()-.5)*.2,vx:random()-.5,vy:random()-.5,vz:random()*1.5,g:.12,col:PARTY[floor(random()*6)],size:.035,life:.6+random()*.6,glow:true})
 }
 if(hits.size)p.hits++
 for(const [e,n] of hits){if(guarded(e))parry(e);else damage(e,e.kind==='chrome'?ceil(n/2):n,false,false)}
}
// Lance-pétards : bombe en cloche qui rebondit sur le sol et les murs, explose au contact
// d'un robot, après cinq rebonds ou au bout de 2,4 s. Elle ne blesse pas le joueur.
function launchPetard(){
 sfx.launch()
 pshots.push({x:p.x+cos(p.a)*.3,y:p.y+sin(p.a)*.3,z:.4,vx:cos(p.a)*6.5,vy:sin(p.a)*6.5,vz:1.6,life:2.4,bounce:0,r:.1,col:P.orange})
}
function updatePetards(dt){
 for(const b of pshots){
  if(b.saw){updateSaw(b,dt);continue}
  b.life-=dt;b.vz-=6*dt;b.z+=b.vz*dt
  if(b.z<.06){b.z=.06;b.vz=abs(b.vz)*.62;b.bounce++;sfx.bounce()}
  if(solidAt(b.x+b.vx*dt,b.y)){b.vx*=-.8;b.bounce++;sfx.bounce()}else b.x+=b.vx*dt
  if(solidAt(b.x,b.y+b.vy*dt)){b.vy*=-.8;b.bounce++;sfx.bounce()}else b.y+=b.vy*dt
  parts.push({x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:.4,g:0,col:abgr(random()<.5?P.gold:P.white),size:.03,life:.22,glow:true})
  const hit=ents.some(e=>e.robot&&e.dying<0&&hypot(e.x-b.x,e.y-b.y)<e.r+.2)
  if(hit||b.life<=0||b.bounce>5){b.life=0;blast(b.x,b.y,b.z,2.1,7,1.3,false)}
 }
 pshots=pshots.filter(b=>b.life>0)
}
// Zappeur : décharge continue sur la cible, qui rebondit sur trois robots proches au plus.
function zapShot(){
 sfx.zapp()
 const h=rayHit(p.a),t=aim.e&&ents.includes(aim.e)?aim.e:h.e
 if(!t){const d=min(h.d,8)-.1;arcs.push({pts:[[p.x+cos(p.a)*d,p.y+sin(p.a)*d,.5]],life:.06});return}
 if(guarded(t)){parry(t);arcs.push({pts:[[t.x,t.y,.45]],life:.06});return}
 const chain=[t]
 for(let cur=t,j=0;j<3&&t.robot;j++){
  let next=null,nd=3.4
  for(const e of ents)if(e.robot&&e.dying<0&&!chain.includes(e)){const d=hypot(e.x-cur.x,e.y-cur.y);if(d<nd&&los(cur.x,cur.y,e.x,e.y)){nd=d;next=e}}
  if(!next)break
  chain.push(next);cur=next
 }
 p.hits++
 for(const e of chain){damage(e,1,false,false,true);burst(e.x,e.y,(e.z||0)+.45,2,[abgr(P.mint),abgr(P.white)],1.5,.03,true,.2)}
 arcs.push({pts:chain.map(e=>[e.x,e.y,(e.z||0)+.45]),life:.07})
}
// Lanceur de scies : la scie file six cases, revient au joueur, et entaille chaque robot,
// caisse ou baril qu'elle traverse, une fois à l'aller et une fois au retour. Elle ignore
// les boucliers. Un mur la renvoie plus tôt ; au retour, elle traverse tout.
function throwSaw(){
 sfx.saw()
 pshots.push({saw:true,kind:'saw',pick:true,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.3,vx:cos(p.a)*9,vy:sin(p.a)*9,t:0,out:true,hit:new Set(),life:5,spin:0})
}
function updateSaw(b,dt){
 b.t+=dt;b.spin+=dt*30
 if(b.out&&(b.t>.66||solidAt(b.x+b.vx*dt,b.y+b.vy*dt))){b.out=false;b.hit.clear();sfx.bounce()}
 if(!b.out){
  const d=hypot(p.x-b.x,p.y-b.y)
  if(d<.45){b.life=0;sfx.catch();return}
  b.vx=(p.x-b.x)/d*10;b.vy=(p.y-b.y)/d*10
 }
 b.x+=b.vx*dt;b.y+=b.vy*dt
 if(random()<dt*30)parts.push({x:b.x,y:b.y,z:b.z,vx:(random()-.5)*2,vy:(random()-.5)*2,vz:1,col:abgr(random()<.5?P.gold:P.white),size:.025,life:.25,glow:true})
 for(const e of [...ents]){
  if(b.hit.has(e)||!(e.robot&&e.dying<0||e.kind==='crate'||e.kind==='barrel'))continue
  if(hypot(e.x-b.x,e.y-b.y)<(e.robot?e.r+.2:.45)){b.hit.add(e);damage(e,3,false,false);burst(e.x,e.y,.45,6,[abgr(P.white),abgr(P.gold)],2.6,.03,true,.3)}
 }
}
// Canon glaçant : rayon qui gèle la cible 2,5 s (immobile, muette et fragile).
function freezeShot(){
 sfx.freeze()
 const h=rayHit(p.a),t=aim.e&&ents.includes(aim.e)?aim.e:h.e
 const end=t?[t.x,t.y,(t.z||0)+.45]:[p.x+cos(p.a)*(min(h.d,9)-.1),p.y+sin(p.a)*(min(h.d,9)-.1),.5]
 arcs.push({pts:[end],life:.1,ice:true})
 if(!t)return
 if(guarded(t))return parry(t)
 p.hits++
 if(t.robot){if(!(t.frozen>0))popup(t.x,t.y,(t.z||0)+.9,'GELÉ','#46c8ff');t.frozen=2.5}
 damage(t,1,false,false,true)
 burst(t.x,t.y,(t.z||0)+.45,6,[abgr(P.white),abgr(0x46c8ff)],2,.035,true,.4)
}
function shoot(){
 if(p.weapon){
  const w=ARMS[p.weapon]
  p.fireT=w.rate;p.shots++;muzzle=.07;kickTime=p.weapon==='zappeur'?.12:0;charged=false
  kick+={confetti:6,petard:7,zappeur:.6+random(),scie:3,glace:2}[p.weapon];flash=max(flash,.05)
  if(p.weapon!=='zappeur')shell(p.weapon==='petard'?P.orange:p.weapon==='confetti'?P.pink:P.pale)
  wakeNoise(p.x,p.y,6)
  ;({confetti:confettiShot,petard:launchPetard,zappeur:zapShot,scie:throwSaw,glace:freezeShot})[p.weapon]()
  if(--p.ammo<=0){p.weapon=null;tell('RETOUR AU BLASTER',1.2);sfx.empty()}
  return
 }
 const hot=p.surge>0||p.heat>=60&&p.heat<=92
 p.fireT=p.surge>0?.085:.14;p.shots++
 if(p.surge<=0)p.heat+=7
 if(p.heat>=100){p.heat=100;p.lock=1.35;tell('SURCHAUFFE',1.1);sfx.over()}
 charged=hot;muzzle=.055;kickTime=0;recoil=hot?.78:.6;sfx.shot(hot)
 kick+=hot?3:2.2;shell(hot?P.gold:P.amber)
 for(const e of ents)if(e.robot&&!e.awake&&hypot(e.x-p.x,e.y-p.y)<6&&los(e.x,e.y,p.x,p.y))wake(e)

 // On garde le pixel réellement visé au départ, même si le joueur tourne
 // pendant le bref trajet. La profondeur inclut les caisses et les épaves.
 const target=aim.e,d=max(.15,aim.depth-.035),dx=cos(aim.angle),dy=sin(aim.angle)
 const crit=target?.robot&&(aim.crit||p.surge>0&&target.kind!=='chrome')
 const damage=target?.kind==='chrome'&&!aim.crit?0:(hot?2:1)*(crit?3:1)
 const {mx,my}=blasterPose(),near=min(.52,d*.7),offset=(mx-W/2)*near/F
 const x=aim.x+dx*near-dy*offset,y=aim.y+dy*near+dx*offset,z=eye-(my-horizon)*near/F
 const tz=eye-(viewY-horizon)*d/F
 bolts.push({x,y,z,x0:x,y0:y,z0:z,tx:aim.x+dx*d,ty:aim.y+dy*d,tz,dx,dy,
  target,damage,crit,hot,size:hot?.072:.054,spawn:time,age:0,duration:clip(.047+d*.010,.055,.17)})
}
function strike(b){
 const {tx:x,ty:y,hot,crit,target:e}=b
 const hit=e&&ents.includes(e)&&(!e.robot||e.dying<0)
 const solid=hit&&b.damage>0
 const strong=solid&&(hot||crit)
 // Naissance légèrement devant la surface, y compris contre une caisse.
 const ix=x-b.dx*.04,iy=y-b.dy*.04
 energyRing(ix,iy,b.tz,strong?.33:solid?.23:.15,hot||crit,strong?.17:.12)
 const count=strong?15:solid?10:6
 for(let i=0;i<count;i++){
  const a=(i+random())*TAU/count,speed=(strong?5:3.6)*(.4+.6*random())
  const side=cos(a)*speed,back=.45+random()*1.7
  parts.push({x:ix,y:iy,z:b.tz,vx:-b.dx*back-b.dy*side,vy:-b.dy*back+b.dx*side,vz:sin(a)*speed,
   col:abgr(hot||crit?P.gold:P.mint),size:.03,glow:true,streak:i%3!==0,life:.08+.13*random()})
 }
 if(!hit){sfx.splash(hot);return}
 // Le robot à bouclier arrête le plasma venu de face.
 if(guarded(e)){parry(e);return}
 if(solid){
  p.hits++
  if(e.robot){
   confirmTime=strong?.145:.095;confirmGold=crit
   const force=(e.boss?.38:e.kind==='drone'?3.6:1.55)*(strong?1.55:1)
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
  b.x=b.x0+(b.tx-b.x0)*t;b.y=b.y0+(b.ty-b.y0)*t;b.z=b.z0+(b.tz-b.z0)*t
  parts.push({x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:0,col:abgr(b.hot?P.gold:P.mint),size:.026,glow:true,life:.045})
 }
 bolts=bolts.filter(b=>b.age<b.duration)
}
function step(dt){
 time+=dt
 hurt=max(0,hurt-dt*1.6);flash=max(0,flash-dt*2.5);muzzle-=dt;shake=max(0,shake-dt*1.8);confirmTime=max(0,confirmTime-dt)
 kickTime+=dt
 recoil=kickTime<.23?(charged?1.55:1.2)*Math.exp(-18*kickTime)*sin(34*kickTime+.52):0
 kick*=Math.exp(-dt*13);hurtDirT-=dt*1.3
 for(const q of pops){q.life-=dt;q.z+=dt*.5}
 pops=pops.filter(q=>q.life>0)
 for(const q of parts){
  q.life-=dt;q.vz-=9*(q.g??1)*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt
  if(q.g!==undefined){q.vx*=1-2*dt;q.vy*=1-2*dt}
  if(solidAt(q.x,q.y)){q.x-=q.vx*dt;q.y-=q.vy*dt;q.vx*=-.4;q.vy*=-.4}
  if(q.z<0){q.z=0;q.vz*=-.35;q.vx*=.6;q.vy*=.6}
 }
 parts=parts.filter(q=>q.life>0)
 if(parts.length>700)parts.splice(0,parts.length-700)
 for(const o of fx)o.t+=dt
 fx=fx.filter(o=>o.t<o.life)
 for(const a of arcs)a.life-=dt
 arcs=arcs.filter(a=>a.life>0)
 updatePetards(dt)
 for(const d of doors.values()){
  const near=hypot(p.x-d.x-.5,p.y-d.y-.5)<1.6&&(!d.key||p.card)||!d.key&&ents.some(e=>e.robot&&e.awake&&hypot(e.x-d.x-.5,e.y-d.y-.5)<1.2)
  if(near)d.hold=1.2;else d.hold-=dt
  const target=d.hold>0?1:0,occupied=floor(p.x)===d.x&&floor(p.y)===d.y
  if(target&&d.open===0)sfx.door()
  if(target||!occupied&&!ents.some(e=>e.robot&&floor(e.x)===d.x&&floor(e.y)===d.y))d.open=clip(d.open+(target?2.4:-1.8)*dt,0,1)
  if(d.key&&!p.card&&hypot(p.x-d.x-.5,p.y-d.y-.5)<1.3&&notice<time)tell('IL FAUT LA CARTE D’ACCÈS',1.2)
 }
 if(state==='title'){p.a+=dt*.18;fightWanted=false;return}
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
 const padDash=padIn.dash
 p.a+=turn*2.6*dt+turnDelta;turnDelta=0
 const firing=fireHeld||keys.has('KeyF')||padIn.fire
 // Aide à la visée au doigt et à la manette (jamais à la souris) : le viseur glisse vers le
 // robot visible le plus proche du centre, plus franchement pendant le tir.
 if((touch||padIn.active)&&assist!==null&&!aim.e&&abs(assist)<W*.09){
  p.a+=clip(assist/F,-.5,.5)*dt*(firing?7:3)
  if(abs(assistY)<H*.14)pitch=clip(pitch-assistY*dt*(firing?6:2.5),-H*.4,H*.4)
 }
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
 // Vitesse lissée : départ et arrêt en un quinzième de seconde au sol, plus mous en l'air.
 const grip=min(1,dt*(p.z>0?5:16))
 p.vx+=(mx*3.4-p.vx)*grip;p.vy+=(my*3.4-p.vy)*grip
 let vx=p.vx,vy=p.vy
 if(p.dash>0){p.dash-=dt;vx=p.dx*10;vy=p.dy*10}
 fovK+=((p.dash>0?.88:1)-fovK)*min(1,dt*14)
 p.moving=slide(p,vx*dt,vy*dt,.22)&&hypot(vx,vy)>.5
 if(p.moving)p.bob+=dt*hypot(vx,vy)*2.6
 // Saut depuis le sol (Espace, bouton SAUT, A) ; atterrissage : poussière, à-coup et son.
 if(keys.has('Jump')&&p.z<=0&&p.vz<=0){keys.delete('Jump');p.vz=2.7;sfx.jump()}
 if(p.z>0||p.vz>0){
  p.vz-=9.5*dt;p.z+=p.vz*dt
  if(p.z<=0){
   if(p.vz<-2){shake=max(shake,.15);kick+=3;sfx.land();burst(p.x,p.y,.02,8,[abgr(P.pale),abgr(P.plate)],1.3,.04,false,.45)}
   p.z=0;p.vz=0
  }
 }
 // Visée verticale à la manette (stick droit).
 pitch=clip(pitch-padIn.pitch*H*1.1*dt,-H*.4,H*.4)
 // Chaleur : refroidissement dès qu'on relâche, verrouillage complet en surchauffe.
 p.fireT-=dt
 if(p.lock>0){p.lock-=dt;p.heat=max(0,p.heat-48*dt);if(p.lock<=0)p.heat=min(p.heat,45)}
 else if(p.fireT<-.08)p.heat=max(0,p.heat-40*dt)
 if(firing&&p.fireT<=0&&(p.weapon||p.lock<=0))shoot()
 flowT-=dt;if(flowT<=0){buildFlow();flowT=.35}
 for(const e of [...ents]){
  if(e.robot)updateRobot(e,dt)
  else if(e.pick){
   e.spin+=dt*2.4
   if(e.bolt){
    e.age+=dt
    const d=hypot(p.x-e.x,p.y-e.y)
    if(d<2.8&&e.age>.4){const s=min(d,(2+7/(d+.3))*dt);e.x+=(p.x-e.x)/d*s;e.y+=(p.y-e.y)/d*s;e.z+=(.25-e.z)*min(1,dt*6)}
    else{
     e.vz-=9*dt;e.z+=e.vz*dt
     if(e.z<0){e.z=0;e.vz*=-.45;e.vx*=.6;e.vy*=.6}
     if(!solidAt(e.x+e.vx*dt,e.y))e.x+=e.vx*dt;else e.vx*=-.5
     if(!solidAt(e.x,e.y+e.vy*dt))e.y+=e.vy*dt;else e.vy*=-.5
    }
   }
   if(hypot(e.x-p.x,e.y-p.y)<.5&&(!e.bolt||e.age>.4)){
    if(e.kind==='heal'&&p.hp>=100)continue
    ents.splice(ents.indexOf(e),1)
    if(e.bolt){
     boltRun=time-boltT<.8?boltRun+1:0;boltT=time;score+=10;sfx.bolt(boltRun)
     burst(e.x,e.y,.3,2,[abgr(P.gold),abgr(P.white)],1,.03,true,.2)
     continue
    }
    if(e.arm){
     const w=ARMS[e.arm]
     if(p.weapon===e.arm)p.ammo=min(p.ammo+w.ammo,w.ammo*2);else{p.weapon=e.arm;p.ammo=w.ammo}
     p.fireT=0;sfx.arm();tell(w.name+' !',1.3);popup(e.x,e.y,.6,'+'+w.ammo,w.col)
     continue
    }
    sfx.pick()
    if(e.kind==='heal'){healUntil=levelTime+.85;p.hp=min(100,p.hp+35);popup(e.x,e.y,.6,'+35 VIE','#54fff4')}
    else if(e.kind==='surge'){p.surge=8;p.heat=0;tell('SURCHARGE !',1.4)}
    else{
     p.card=true;$('#card').hidden=false;tell('CARTE D’ACCÈS',1.4)
     if(vents.length&&!bossFloor()){alarmAt=levelTime+.9;sfx.alarm()
      ventDrones(vents.length)}
    }
   }
  }else{
   if(e.flash>0)e.flash-=dt
   if(e.fuse!==undefined&&(e.fuse-=dt)<=0)explode(e)
  }
 }
 tickPlasma(dt)
 updateWaves(dt);updateLobs(dt)
 for(const s of shots){
  s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z=max(.15,s.z+s.vz*dt)
  if(solidAt(s.x,s.y)){s.life=0;burst(s.x-s.vx*dt,s.y-s.vy*dt,s.z,6,[abgr(s.col),abgr(P.white)],1.5,.04,true,.3);continue}
  const d=hypot(s.x-p.x,s.y-p.y)
  if(d<.6&&p.inv>0&&!s.near){s.near=true;score+=25;popup(p.x+cos(p.a)*.8,p.y+sin(p.a)*.8,.7,'ESQUIVE +25','#54fff4');sfx.dodge()}
  if(d<.3&&p.inv<=0){s.life=0;hurtPlayer(s.dmg,p.x-s.vx,p.y-s.vy);burst(s.x,s.y,s.z,6,[abgr(s.col)],1.5,.04,true,.3)}
 }
 shots=shots.filter(s=>s.life>0)
 fightWanted=ents.some(e=>e.robot&&e.awake&&e.dying<0)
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
 const goal=p.card?exitTile:ents.find(e=>e.kind==='card'||e.boss)
 if(goal){
  marker(goal.x,goal.y,.88,gold,4);marker(goal.x,goal.y,.28,dark,4)
 }
 if(full)$('#plan b').textContent=p.card?'REJOINS L’ASCENSEUR':goal?.boss?'BATS '+BOSS[goal.kind].name:'TROUVE LA CARTE D’ACCÈS'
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
 const arm=p.weapon&&ARMS[p.weapon]
 $('#arm').hidden=!arm
 if(arm){setText('#arm',arm.name+' · '+p.ammo);$('#arm').style.color=arm.col}
 const left=ents.filter(e=>e.robot).length
 setText('#floor',`ÉTAGE ${level+1} · ${L.name} · ${left?left+' ROBOT'+(left>1?'S':''):'SECTEUR NETTOYÉ'}`)
 if(notice&&time>notice){$('#call').textContent='';delete $('#call').dataset.combo;notice=0}
}
function begin(n=level,keep=false){
 initSound()
 level=n;pitch=kick=0;fovK=1;if(!keep){score=n===0?0:floorScore}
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
 const acc=p.shots?min(1,p.hits/p.shots):0,t=round(levelTime)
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
 if(musicGain)musicGain.gain.value=sound?.5:0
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
 // Espace saute (une impulsion par appui) ; F tire, comme le clic.
 if(e.code==='Space'){if(!e.repeat)keys.add('Jump');return}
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
let drag=null,dragY=0
view.addEventListener('pointerdown',e=>{
 if(state!=='live')return
 if(e.pointerType==='touch'){
  if(e.clientX<innerWidth*.45&&stick.id===null){stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;const s=$('#stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px'}
  else if(look.id===null){look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY}
  view.setPointerCapture(e.pointerId);return
 }
 if(!touch&&document.pointerLockElement!==view&&lockMisses<2&&view.requestPointerLock){lockPointer();return}
 drag=e.clientX;dragY=e.clientY;fireHeld=true
})
view.addEventListener('pointermove',e=>{
 if(e.pointerId===stick.id){
  const ox=e.clientX-stick.ox,oy=e.clientY-stick.oy,m=hypot(ox,oy),r=50,k=m>r?r/m:1
  stick.x=ox*k/r;stick.y=oy*k/r
  $('#stick i').style.translate=`${ox*k}px ${oy*k}px`
 }else if(e.pointerId===look.id){
  turnDelta+=(e.clientX-look.x)*.0085;pitch=clip(pitch-(e.clientY-look.y)*H/innerHeight*1.2,-H*.4,H*.4)
  look.x=e.clientX;look.y=e.clientY
 }
 else if(document.pointerLockElement===view){turnDelta+=e.movementX*.0026;pitch=clip(pitch-e.movementY*H/innerHeight*1.1,-H*.4,H*.4)}
 else if(drag!==null&&e.buttons){turnDelta+=(e.clientX-drag)*.006;pitch=clip(pitch-(e.clientY-dragY)*H/innerHeight,-H*.4,H*.4);drag=e.clientX;dragY=e.clientY}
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
holdBtn($('#jump'),()=>keys.add('Jump'),()=>{})

// Manette, lue à chaque image quel que soit l'état : Start met en pause ou reprend ;
// A ou Start lance la partie depuis le titre et valide le bilan (étage suivant, réessayer).
function readPad(){
 const pad=[...(navigator.getGamepads?.()||[])].find(Boolean)
 padIn.active=!!pad
 if(!pad){padIn.str=padIn.fwd=padIn.turn=padIn.pitch=0;padIn.fire=padIn.dash=false;padOld=[];return}
 const dz=v=>abs(v)<.18?0:v,b=i=>!!pad.buttons[i]?.pressed,edge=i=>b(i)&&!padOld[i]
 padIn.str=dz(pad.axes[0]??0);padIn.fwd=-dz(pad.axes[1]??0);padIn.turn=dz(pad.axes[2]??0)*1.2
 // Manette : gâchette droite ou RB pour tirer, A pour sauter, gâchette gauche, LB ou B pour glisser.
 padIn.pitch=dz(pad.axes[3]??0)
 padIn.fire=b(7)||b(5);padIn.dash=b(6)||b(4)||b(1)
 if(edge(0)&&state==='live')keys.add('Jump')
 if((edge(9)||edge(8))&&(state==='live'||state==='paused'))pause()
 else if(edge(0)||edge(9)){if(state==='title')begin(0);else if(state!=='live')$('#again').click()}
 padOld=pad.buttons.map(x=>x.pressed)
}

// ---------- Boucle ----------
load(0)
let last=performance.now()
function frame(now){
 let dt=min(.05,(now-last)/1000);last=now
 // Micro-arrêt sur image après une explosion : le temps ralentit quelques centièmes.
 if(freeze>0){freeze-=dt;dt*=.2}
 readPad()
 sequence()
 if(state==='live'||state==='title')step(dt)
 render()
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})()
