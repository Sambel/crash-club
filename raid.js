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
let TEX,FLOOR,LIFTFLOOR,CEIL,LAMP,ASPHALT,GRASS,PAD,BELT,ACID,ALERT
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
 // Mur fissuré : panneau barré de lézardes dont la lueur dorée trahit un passage.
 cracked:texture((box,put)=>{
  bevel(box,0,0,32,16,P.navy,P.plate,P.ink);bevel(box,0,16,32,16,P.navy,P.steel,P.ink)
  for(const [x,y,dx,dy,n] of [[6,2,1,1,9],[15,6,-1,1,8],[16,14,1,1,10],[24,4,-1,1,7],[9,20,1,1,8],[22,22,1,-1,6]])
   for(let i=0;i<n;i++){put(x+i*dx,y+i*dy,P.ink);put(x+i*dx+1,y+i*dy,i%3?P.amber:P.gold,1)}
  box(13,13,6,6,P.ink);box(14,14,4,4,P.gold,1)
 }),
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
// Tremplin : plaque menthe à chevrons lumineux. Tapis : chevrons dorés qui défilent vers l'est
// (miroir pour l'ouest). Acide : vert lumineux à bulles. Dalle d'alerte : rayures et « ! » rouge.
PAD=texture((box,put)=>{bevel(box,2,2,28,28,P.teal,P.mint,P.ink);for(const y of [8,15,22])for(let i=0;i<6;i++){put(10+i,y+i,P.white,1);put(21-i,y+i,P.white,1)}})
BELT=texture((box,put)=>{box(0,0,32,32,P.ink);box(0,2,32,28,0x2e2c48);for(const x of [2,18])for(let i=0;i<8;i++){put(x+i,8+i,P.gold,1);put(x+i,23-i,P.gold,1)};box(0,0,32,2,P.steel);box(0,30,32,2,P.steel)})
ACID=texture((box,put)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)put(x,y,(x*3+y*5)%7<2?0xb8ff6a:0x4fd63a,1);for(const [x,y] of [[6,5],[20,12],[11,24],[26,26]]){box(x,y,3,3,P.white,1)}})
ALERT=texture((box,put)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++)put(x,y,(x+y>>2)&1?P.red:P.ink);bevel(box,9,5,14,22,P.ink,P.red,P.ink);box(14,8,4,11,P.gold,1);box(14,21,4,4,P.gold,1)})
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
// Sols spéciaux, praticables : herbe, tremplin, tapis roulants vers l'est et l'ouest, acide,
// dalle d'alerte de horde.
const FLOORS=",^<>~!"
const WALLS={'X':'cracked','#':'panel','=':'neon','%':'screen','&':'pipes','@':'hazard','|':'lift','C':'container','Q':'container2','B':'brick'}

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
 {name:'L’ATELIER',par:160,map:[
 '##################################',
 '#.......#..............#.........#',
 '#..p....#....d.....w...#..W....1.#',
 '#.......D.>>>>>>>>>>>..D.........#',
 '#.4.h...#.........i....#.....?...#',
 '#.......#..............#.........#',
 '#..w....########D#######.........#',
 '#.......#..............#####D#####',
 '#...d...#..............#..d......#',
 '#.......#...==.2..==...#.........#',
 '#.......#...==....==...#.........#',
 '#.......#.......F......D.........#',
 '####D####..............#.....w...#',
 '#.......D....d.........#.......b.#',
 '#.......#..............#.........#',
 '#.......####D#############K####X##',
 '#.......#..x....x...x.v#EEEEE|...#',
 '#...h...#..............#EEEEE|.?.#',
 '#.......D......!.......#EEEEE|.3.#',
 '#.......#..x.....x..k..#EEEEE|...#',
 '####P####..............#EEEEE|...#',
 '##################################']},
 {name:'LA COUR',par:180,map:[
 'QBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBQ',
 'Q,,,,,,.......,,,,,,........BEEEEEEQ',
 'Q,,,,,,....d..,,,,,,......x.BEEEEEEQ',
 'Q,,,,,,.J.............CCC...BEEEEEEQ',
 'Q.........6.QQ........CCC...BEEEEEEQ',
 'Q.....CCC...QQ..............BBBKBBBQ',
 'Q.....CCC...QQ.......j.....$.....h.Q',
 'Q.........e.QQ....T.............u..Q',
 'Q...w...................QQ...CCC...Q',
 'Q.....^........CC.......QQ...CCC.5.Q',
 'Q.......QQQQ...CC.......QQ.........Q',
 'Q...n...QQQQ.......CCC..QQ.........Q',
 'Q,,,,,........w...............,,,,,Q',
 'Q,,,,,......,,,,,,,,.......j..,,,,,Q',
 'Q,,h,,......,,,,,,,,^.........,,,,,Q',
 'Q,,,,,......,,,,,,,,..........,,,,,Q',
 'QBBBBDBBBBBBBBBBBDBBBBBBBBBBBBDBBBBQ',
 'Q.........B.............B..........Q',
 'Q..h......B........7.x..B....m.b...Q',
 'Q......b..D.............D......BXBBQ',
 'Q.........B......!......B.....B....Q',
 'Q.........B..x........v.B..k..B.3?.Q',
 'QBBBBPBBBBB.............B.....B....Q',
 'QBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBQ']},
 {name:'LA FONDERIE',par:200,map:[
 '&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&',
 '&........&................&........&',
 '&......y.&..q....N........&......h.&',
 '&..d.....D................D...w....&',
 '&........&.9..........q...&......8.&',
 '&........&....h...........&........&',
 '&........&&&&&&&&D&&&&&&&&&....v...&',
 '&.....w..&................&........&',
 '&........&..............m.&........&',
 '&........&..~~~~..S.......&......u.&',
 '&&&&D&&&&&.d~~~~......0...D........&',
 '&........&..~~~~..........&..t.....&',
 '&........&.......^..~~~~..&.......a&',
 '&........&..........~~~~..&&&&&&K&&&',
 '&......p.D..........~~~~..&@@@@@E@@&',
 '&.h......&...<<<<<<<<<....&@@@EEEEE&',
 '&........&.w..............&@@@EEEEE&',
 '&........&..............k.&@@@EEEEE&',
 '&..x.....&&&&&D&&&&&&&&&&&&@@@EEEEE&',
 '&........&................&..@EEEEE&',
 '&........D..x.......!..v..X.?@EEEEE&',
 '&........&...............b&.l@EEEEE&',
 '&&&&&P&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&',
 '&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&&']},
 {name:'LES SERVEURS',par:210,map:[
 '####################################',
 '#.......#...........qq.....#.......#',
 '#.i...h.#....t..........b..#.I...v.#',
 '#.......#..%%..%%..%%..%%..#...c...#',
 '#.......D..%%..%%..%%..%%..#.......#',
 '#.......#..%%..%%..%%..%%..D.......#',
 '#.......#..%%..%%..%%..%%..#..U....#',
 '####P#D##........m.........#.......#',
 '#...#...#.j......d.........#.v...M.#',
 '#.......#..%%..%%..%%..%%..#.......#',
 '#.......#..%%..%%..%%..%%..####D####',
 '#.......#..%%..%%..%%..%%..#.......#',
 '#..w....D..%%..%%..%%..%%..#.....y.#',
 '#.......#..%%..%%..%%..%%..D..w....#',
 '#.n...h.#............u...t.#.......#',
 '#.......#.x...d............#.......#',
 '####D############D##########....!..#',
 '#...........b.............##.......#',
 '#...<<<<<<<<<<<<<<<<<<....D......A.#',
 '###K###X####################.......#',
 '#EEEE|...###################.....k.#',
 '#EEEE|a?.###################.x.v...#',
 '#EEEE|...###################.......#',
 '####################################']},
 {name:'LE TOIT',par:210,map:[
 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
 'B..........e.................B....B.BB',
 'B.h...........&&&............B.L..X.?B',
 'B...@@...d............d......B...bB.*B',
 'B.V.@@..........n........@@@.B....B.BB',
 'B........................@@@.BBBDBBBBB',
 'B.........&&&........................B',
 'B.........&&&......H.................B',
 'B.............O...........x.....@@...B',
 'B..N.....^.......====...j.......@@...B',
 'B................====.........w......B',
 'B...........j....====................B',
 'B.....&&.........====..^...&&&.....h.B',
 'B.....&&...................&&&.......B',
 'B.....&&.....@@...................u..B',
 'B.k..........@@.......@@......^......B',
 'B.......x.......w...b........3....qq.B',
 'B....................................B',
 'BBBBBBDBBBBBBBBBBBKBBBBBBBBBBBBDBBBBBB',
 'B............BEEEEEEEEEE|B...........B',
 'B..h.........BEEEEEEEEEE|B....!......B',
 'B........p...BEEEEEEEEEE|B.v.....R.v.B',
 'B....BPB.....BEEEEEEEEEE|B...........B',
 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB']},
 {name:'LE CŒUR',par:240,map:[
 '%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%',
 '%....................................%',
 '%.Y.....W.....i.........y...u........%',
 '%..................................h.%',
 '%.3.%%%%%%%%%%%%%%.%%%%%%%%%%%%%%%...%',
 '%...%%%%%%%%%%%%%%.%%%%%%%%%%%%%%%.Z.%',
 '%...%%%%%%%%%%%%%%D%%%%%%%%%%%%%%%...%',
 '%...%%%%%....................%%%%%.d.%',
 '%.d.%EE%%.......+.....x......%%%%%...%',
 '%...KEE%%...==....G.....==...%%%%%...%',
 '%...%EE%%...==..........==...%%%%%...%',
 '%...%||%%........====........%%%%%...%',
 '%.......D..j.....====.....j..D.......%',
 '%...%%%%%........====........%%%%%...%',
 '%...%%%%%........====........%%%%%.w.%',
 '%.k.%%%%%...==..........==...%%%%%...%',
 '%...%%%%%...==..........==...%%..%...%',
 '%...%%%%%.l....x...........h.%%?*X...%',
 '%...%%%%%....................%%p.%...%',
 '%...%%%%%%%%%%%%%%D%%%%%%%%%%%%%%%...%',
 '%.h.%%%%%%%%%%%%%%.%%%%%%%%%%%%%%%.b.%',
 '%...%%%%%%%%%%%%%%.%%%%%%%%%%%%%%%...%',
 '%.-..................................%',
 '%.....qq..t..v......!......t..q......%',
 '%.......................v............%',
 '%%%%%%%%%%%%%%%%%%P%%%%%%%%%%%%%%%%%%%',
 '%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%']},
]

// ---------- Rendu ----------
let W=0,H=0,F=1,baseF=1,fovK=1,img,buf,zbuf,horizon,viewY=0
// Caméra : hauteur de l'œil (0,5 au sol, plus en saut), inclinaison verticale `pitch` en pixels
// (positive vers le haut) et à-coup de recul `kick` qui fait sauter la vue à chaque tir.
let eye=.5,pitch=0,kick=0
const RECOIL=1.35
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
 slowmo:()=>{note(900,120,.9,.12,'sawtooth');note(220,55,1,.15,'triangle')},
 tick:()=>note(2400,2400,.03,.05,'square'),
 ram:()=>{note(160,60,.18,.3,'square');note(3000,600,.1,.2,'noise')},
 spring:()=>{note(220,880,.18,.12,'square');note(440,1760,.12,.05,'triangle',.04)},
 sizzle:()=>note(5000,1500,.18,.1,'noise'),
 laser:()=>{note(1600,1500,.5,.06,'sawtooth');note(800,820,.5,.05,'square')},
 bite:()=>{note(1200,400,.06,.12,'square');note(4000,1000,.04,.08,'noise')},
 disco:()=>[523,659,784].forEach((f,i)=>note(f,f,.08,.05,'square',i*.05)),
 bubble:()=>{note(300,900,.18,.1,'sine');note(600,1400,.12,.05,'sine',.05)},
 pop:()=>{note(1400,300,.08,.14,'square');note(6000,2000,.05,.08,'noise')},
 ricochet:()=>{note(2600,800,.14,.1,'sawtooth');note(5000,3000,.06,.05,'square')},
 hole:()=>{note(90,40,.6,.25,'sawtooth');note(400,60,.5,.1,'triangle')},
 whoosh:()=>note(200,2400,.5,.12,'noise'),
 treasure:()=>[523,659,784,1047,1319].forEach((f,i)=>note(f,f,.14,.09,'square',i*.07)),
 splat:()=>{note(320,60,.25,.22,'noise');note(180,70,.18,.12,'sine')},
 bowl:()=>{note(95,70,1,.16,'triangle');note(60,45,1,.12,'sine')},
 pins:()=>{for(let i=0;i<5;i++)note(1700-i*170,900-i*90,.07,.07,'square',i*.03);note(4000,1200,.15,.12,'noise')},
 corn:()=>note(1700+random()*500,600,.04,.05,'square'),
 whistle:()=>note(700,2600,.55,.06,'sine'),
 crackle:()=>{for(let i=0;i<4;i++)note(5000,2500,.03,.08,'noise',i*.04)},
 quack:()=>{note(720,520,.12,.12,'sawtooth');note(560,380,.1,.1,'square',.12)},
 squash:()=>{note(220,40,.2,.25,'square');note(3000,400,.12,.15,'noise')},
 shrink:()=>{note(1800,300,.3,.08,'sine');note(2400,600,.25,.05,'square',.05)},
 sonic:()=>{note(70,30,.5,.4,'sine');note(140,60,.4,.2,'square');note(2000,200,.3,.1,'noise')},
 blob:()=>{note(260,120,.14,.14,'sine');note(500,200,.08,.06,'square',.04)},
 hack:()=>{for(let i=0;i<5;i++)note(400+i*300,800+i*300,.05,.06,'square',i*.04)},
 swing:()=>note(300,1200,.12,.08,'noise'),
 clang:()=>{note(900,880,.25,.14,'square');note(2200,2100,.2,.08,'triangle');note(140,90,.15,.2,'sine')},
 flame:()=>note(900,300,.12,.06,'noise'),
 rumble:()=>{note(60,40,1,.25,'sawtooth');note(90,50,.8,.15,'triangle')},
 tink:()=>note(2600+random()*600,1800,.05,.06,'triangle'),
 magnet:()=>{note(110,110,1.5,.12,'sawtooth');note(220,180,1.5,.05,'square')},
 splash:()=>{note(1200,200,.3,.2,'noise');note(400,150,.2,.08,'sine')},
 twang:()=>{note(180,90,.25,.15,'triangle');note(900,300,.08,.08,'square')},
 thup:()=>note(500,140,.1,.12,'sine'),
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
 confetti:{name:'CONFETTIS',ammo:14,rate:.42,col:'#ffc531',glow:'#ffd433',tip:'Gerbe de confettis qui explosent'},
 petard:{name:'PÉTARDS',ammo:8,rate:.5,col:'#ff8a1f',glow:'#ff8a1f',tip:'Rebondit puis explose'},
 zappeur:{name:'ZAPPEUR',ammo:70,rate:.08,col:'#54fff4',glow:'#54fff4',tip:'Éclair qui saute de robot en robot'},
 scie:{name:'SCIES',ammo:10,rate:.55,col:'#c9cfe8',glow:'#fff6dc',tip:'Lame qui transperce et rebondit'},
 glace:{name:'GLAÇANT',ammo:16,rate:.32,col:'#46c8ff',glow:'#46c8ff',tip:'Gèle le robot sur place'},
 disco:{name:'BOULE DISCO',ammo:4,rate:.9,col:'#ff4f9a',glow:'#ff4f9a',tip:'Les robots dansent au lieu de tirer'},
 bulles:{name:'BULLES',ammo:12,rate:.42,col:'#5aa8ff',glow:'#9fdcff',tip:'Enferme un robot qui s’écrase en tombant'},
 ricochet:{name:'RICOCHET',ammo:24,rate:.24,col:'#3fe08a',glow:'#3fe08a',tip:'Laser qui rebondit trois fois'},
 trounoir:{name:'TROU NOIR',ammo:3,rate:1.1,col:'#b06bff',glow:'#b06bff',rare:true,tip:'Aspire tout, puis implose'},
 // Lot 1. `letter` : symbole de la carte qui pose l'arme au sol.
 tarte:{name:'LANCE-TARTES',ammo:10,rate:.55,col:'#ff9ec4',glow:'#ffd0e4',letter:'1',tip:'Aveugle le robot : il ne tire plus'},
 bowling:{name:'BOULE DE BOWLING',ammo:5,rate:.9,col:'#b06bff',glow:'#b06bff',letter:'2',tip:'Renverse tout sur sa ligne'},
 popcorn:{name:'POP-CORN',ammo:60,rate:.07,col:'#ffe9a0',glow:'#fff6dc',letter:'4',tip:'Grains qui éclatent comme des pétards'},
 feux:{name:'FEUX D’ARTIFICE',ammo:8,rate:.7,col:'#ff3049',glow:'#ffd433',letter:'5',tip:'Fusée, gerbe et étincelles'},
 canard:{name:'CANARDS-MINES',ammo:6,rate:.6,col:'#ffc531',glow:'#ffc531',letter:'6',tip:'Explose au passage d’un robot'},
 // Lot 2.
 tornade:{name:'TORNADE',ammo:4,rate:1,col:'#9fdcff',glow:'#9fdcff',letter:'7',tip:'Aspire, fait tourner, projette'},
 retrecit:{name:'RÉTRÉCISSEUR',ammo:5,rate:.45,col:'#54fff4',glow:'#54fff4',letter:'8',tip:'Rétrécit le robot : écrase-le en marchant dessus'},
 gravite:{name:'FUSIL À GRAVITÉ',ammo:6,rate:.8,col:'#b06bff',glow:'#b06bff',letter:'9',tip:'Soulève les robots, ils retombent lourdement'},
 sonique:{name:'CANON SONIQUE',ammo:10,rate:.6,col:'#9fdcff',glow:'#fff6dc',letter:'0',tip:'Repousse et détruit les tirs ennemis'},
 glu:{name:'PISTOLET À GLU',ammo:14,rate:.35,col:'#7dff4a',glow:'#7dff4a',letter:'A',tip:'Englue : le robot rampe'},
 // Lot 3.
 piratage:{name:'FLÉCHETTES PIRATES',ammo:5,rate:.8,col:'#3fe08a',glow:'#3fe08a',letter:'I',tip:'Le robot change de camp 8 s'},
 cle:{name:'CLÉ À MOLETTE',ammo:20,rate:.45,col:'#c9cfe8',glow:'#ffd433',letter:'M',tip:'Corps à corps : assomme et renverse'},
 flammes:{name:'LANCE-FLAMMES',ammo:120,rate:.05,col:'#f08a24',glow:'#ff3049',letter:'L',tip:'Met le feu aux robots'},
 boomerang:{name:'BOOMERANG LASER',ammo:6,rate:.9,col:'#3fe08a',glow:'#3fe08a',letter:'O',tip:'Va chercher sa cible et revient'},
 meteores:{name:'PLUIE DE MÉTÉORES',ammo:4,rate:1.2,col:'#f08a24',glow:'#ff3049',letter:'R',tip:'Vise une zone : cinq météores tombent'},
 // Lot 4.
 boulons:{name:'CANON À BOULONS',ammo:40,rate:.16,col:'#ffc531',glow:'#ffd433',letter:'V',tip:'Rafale de boulons qui ricochent'},
 aimant:{name:'AIMANT BROYEUR',ammo:4,rate:1.2,col:'#ff3049',glow:'#ff3049',letter:'Y',tip:'Attire les robots et les broie ensemble'},
 grappe:{name:'BOMBES À GRAPPE',ammo:5,rate:.9,col:'#f08a24',glow:'#ffd433',letter:'Z',tip:'Éclate en cinq petites bombes'},
 ballons:{name:'BALLONS D’EAU',ammo:12,rate:.5,col:'#5aa8ff',glow:'#9fdcff',letter:'+',tip:'Mouille : l’électricité fait double dégât'},
 ventouses:{name:'ARBALÈTE À VENTOUSES',ammo:8,rate:.6,col:'#ff4f9a',glow:'#ff4f9a',letter:'-',tip:'Se colle, clignote, explose'},
}
// Les armes « rares » ne se trouvent pas au hasard : le lance-trou-noir récompense une horde.
const ARM_KEYS=Object.keys(ARMS).filter(k=>!ARMS[k].rare)
// Symbole de carte → arme : les premières armes ont une lettre, les suivantes un chiffre.
const ARM_LETTER=Object.assign({f:'confetti',r:'petard',z:'zappeur',o:'scie',g:'glace',i:'disco',e:'bulles',y:'ricochet','*':'trounoir'},
 Object.fromEntries(Object.entries(ARMS).filter(([,w])=>w.letter).map(([k,w])=>[w.letter,k])))
// Bonus à durée (en secondes) ; la bulle compte des coups. Lettres de carte : p bulle,
// 3 triple tir, n turbo, l sablier, a aimant, $ pluie de pièces.
const BONUS={
 bubble:{name:'BULLE-BOUCLIER',key:'shield',col:'#9fdcff'},
 triple:{name:'TRIPLE TIR',key:'triple',time:10,col:'#ffd433'},
 turbo:{name:'TURBO',key:'turbo',time:8,col:'#3fe08a'},
 slow:{name:'SABLIER',key:'slow',time:5,col:'#f08a24'},
 magnet:{name:'AIMANT',key:'magnet',time:6,col:'#ff3049'},
 coins:{name:'PIÈCES ×2',key:'double',time:10,col:'#ffc531'},
}
const BONUS_KEYS=Object.keys(BONUS),BONUS_LETTERS={p:'bubble','3':'triple',n:'turbo',l:'slow',a:'magnet',$:'coins'}
// ---------- Hordes ----------
// Une dalle d'alerte « ! » déclenche trois vagues, plus fortes à chaque étage. Chaque vague sort
// des bouches d'aération, ou de cases libres à distance si l'étage n'en a pas. La horde vaincue
// lâche le lance-trou-noir, une arme exceptionnelle à trois munitions.
const HORDES=[
 [['q','q','q','q'],['q','q','d','d'],['w','q','q','q','d']],
 [['q','q','d','d'],['j','q','q','w'],['j','w','d','q','q','q']],
 [['d','d','q','q','k'],['w','j','q','q','k'],['u','w','j','q','q','q']],
 [['m','q','q','d','d'],['u','j','q','q','k'],['m','u','j','d','q','q','q']],
 [['j','j','q','q','d'],['j','w','d','d','q','q'],['u','j','j','k','q','q','q']],
 [['m','u','q','q','d'],['m','j','j','k','q','q'],['m','u','j','j','d','q','q','q']],
]
function spawnPoints(n){
 // Uniquement des cases que le joueur peut atteindre (champ `flow` à jour) : un robot né
 // derrière un mur fissuré intact ne pourrait jamais rejoindre le joueur et bloquerait la horde.
 buildFlow()
 const out=[],free=[],reach=(x,y)=>flow[floor(y)*cols+floor(x)]>=0
 for(const v of vents)if(hypot(v.x-p.x,v.y-p.y)>=3&&reach(v.x,v.y))free.push([v.x,v.y])
 if(free.length<2)for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const d=flow[y*cols+x]
  if(grid[y][x]==='.'&&d>=4&&d<=12&&!blockers.has(y*cols+x))free.push([x+.5,y+.5])
 }
 // Recoin étroit : toute case atteignable à deux pas au moins, pour ne jamais rester sans point.
 if(!free.length)for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(grid[y][x]==='.'&&flow[y*cols+x]>=2&&!blockers.has(y*cols+x))free.push([x+.5,y+.5])
 for(let i=0;i<n&&free.length;i++)out.push(free[floor(random()*free.length)])
 return out
}
function startHorde(){
 horde={wave:0,waves:HORDES[min(level,HORDES.length-1)],t:.8,over:false}
 sfx.alarm();tell('HORDE !',1.6);shake=max(shake,.4)
}
function updateHorde(dt){
 if(!horde||horde.over)return
 const alive=ents.some(e=>e.robot&&e.horde)
 if(alive)return
 if(horde.wave>=horde.waves.length){
  horde.over=true;slowmo(1.2,.3);tell('HORDE VAINCUE !',2.2);sfx.arm();unlock('horde')
  const a=p.a,x=p.x+cos(a)*1.2,y=p.y+sin(a)*1.2
  ents.push(armPickup('trounoir',solidAt(x,y)?p.x:x,solidAt(x,y)?p.y:y))
  dropBolts(p.x+cos(a)*.8,p.y+sin(a)*.8,12)
  return
 }
 horde.t-=dt
 if(horde.t>0)return
 const list=horde.waves[horde.wave++],at=spawnPoints(list.length)
 list.forEach((k,i)=>{const [x,y]=at[i%at.length];ents.push(Object.assign(robot({q:'flea',d:'drone',w:'walker',j:'jumper',k:'kamikaze',u:'shield',m:'chrome'}[k],x+(random()-.5)*.3,y+(random()-.5)*.3),{awake:true,horde:true}))})
 tell('HORDE · VAGUE '+horde.wave+'/'+horde.waves.length,1.6);horde.t=1.2
}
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
// Mini-boss : un par étage, version géante et dorée d'un robot connu, avec la barre de vie du
// haut et un trésor à la clé. `base` fournit le comportement, `scale` la taille à l'écran.
const MINI={
 W:{base:'walker',name:'SENTINELLE BLINDÉE',hp:30,r:.45,scale:1.6,pts:800},
 J:{base:'jumper',name:'SAUTEUR COLOSSE',hp:26,r:.45,scale:1.65,pts:800},
 N:{base:'flea',name:'MÈRE DES PUCES',hp:22,r:.4,scale:3.2,pts:900},
 U:{base:'shield',name:'BOUCLIER GÉANT',hp:36,r:.45,scale:1.55,pts:1000},
}
const BOSS_LETTERS='FTSHG'
// Les dégâts reçus augmentent de 10 % à chaque étage : le dernier frappe 50 % plus fort.
const harm=n=>round(n*(1+level*.1))
// ---------- État ----------
let state='title',L,grid,cols,rows,doors,ents,shots,parts,pops,vents,flow,flowT=0,fx=[],pshots=[],arcs=[],waves=[],lobs=[],holes=[],slamTold=false,horde=null,cine=0,cineK=1,acidT=0,dashId=0,assist=null,assistY=0,hurtDir=0,hurtDirT=0,freeze=0,boltRun=0,boltT=0
let p,score=0,floorScore=0,level=0,combo=0,lastKill=-9,time=0,levelTime=0,shake=0,hurt=0,flash=0,muzzle=0,recoil=0
let bolts=[],rings=[],kickTime=1,charged=false,confirmTime=0,confirmGold=false
let alarmAt=0,bar=null,notice=0,best=0,aim={e:null,crit:false,d2:1e9,exact:false},wallHit=0
try{const n=Number(localStorage.raidRecord);if(Number.isSafeInteger(n)&&n>0)best=n}catch{}
// Records par étage (meilleur temps, en secondes) et succès, gardés dans ce navigateur. Clés
// nouvelles : `raidRecord` (meilleur score) reste inchangé pour les records déjà enregistrés.
// Une valeur illisible ou inattendue est ignorée, jamais propagée.
const SUCCES={strike:'Strike',broyeur:'Broyeur',ecraseur:'Écraseur',horde:'Horde vaincue',tresor:'Chasseur de trésor',
 secret:'Passage secret',miniboss:'Mini-boss abattu',boss:'Boss abattu',legendaire:'Combo légendaire'}
const succes=new Set(),floorBest=[]
try{for(const k of JSON.parse(localStorage.raidSucces||'[]'))if(Object.hasOwn(SUCCES,k))succes.add(k)}catch{}
try{const a=JSON.parse(localStorage.raidEtages||'[]');if(Array.isArray(a))a.forEach((t,i)=>{if(Number.isSafeInteger(t)&&t>0)floorBest[i]=t})}catch{}
function unlock(k){
 if(succes.has(k))return
 succes.add(k);try{localStorage.raidSucces=JSON.stringify([...succes])}catch{}
 showTip('SUCCÈS DÉBLOQUÉ : '+SUCCES[k]+' ('+succes.size+'/'+Object.keys(SUCCES).length+')')
}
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
 grid=L.map.map(r=>r.split(''));doors=new Map();ents=[];shots=[];parts=[];pops=[];vents=[];blockers=new Set();fx=[];pshots=[];arcs=[];waves=[];lobs=[];holes=[];slamTold=false;horde=null;cine=0;acidT=0
 alarmAt=0;bar=null;flow=new Int16Array(cols*rows)
 const kinds={j:'jumper',t:'turret',q:'flea',d:'drone',w:'walker',m:'chrome',G:'guardian',k:'kamikaze',u:'shield',F:'foreman',T:'mortar',S:'smelter',H:'hornet'}
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const ch=grid[y][x],cx=x+.5,cy=y+.5
  if(ch==='D'||ch==='K')doors.set(y*cols+x,{x,y,open:0,hold:0,key:ch==='K'})
  if(WALLS[ch]||ch==='D'||ch==='K'||ch==='E'||ch==='.'||FLOORS.includes(ch))continue
  grid[y][x]='.'
  if(ch==='P')p={x:cx,y:cy,a:0,hp:100,heat:0,lock:0,fireT:0,dash:0,dashCd:0,dx:1,dy:0,vx:0,vy:0,z:0,vz:0,inv:0,surge:0,shield:0,triple:0,turbo:0,slow:0,magnet:0,double:0,fling:0,fdx:0,fdy:0,card:false,weapon:null,ammo:0,shots:0,hits:0,taken:0,bob:0,moving:0}
  else if(kinds[ch])ents.push(robot(kinds[ch],cx,cy))
  else if(MINI[ch]){const m=MINI[ch];ents.push(Object.assign(robot(m.base,cx,cy),{mini:ch,hp:m.hp,max:m.hp,r:m.r,scale:m.scale}))}
  else if(ch==='h'||ch==='c'||ch==='s')ents.push({kind:{h:'heal',c:'card',s:'surge'}[ch],pick:true,x:cx,y:cy,z:0,spin:random()*TAU})
  else if(ARM_LETTER[ch])ents.push(armPickup(ARM_LETTER[ch],cx,cy))
  else if(BONUS_LETTERS[ch])ents.push({kind:BONUS_LETTERS[ch],pick:true,x:cx,y:cy,z:0,spin:random()*TAU})
  else if(ch==='b'){ents.push({kind:'barrel',x:cx,y:cy,z:0,hp:2,flash:0,prop:true});blockers.add(y*cols+x)}
  else if(ch==='?'){ents.push({kind:'chest',x:cx,y:cy,z:0,hp:6,flash:0,prop:true,a:PI/2});blockers.add(y*cols+x)}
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
 const boss=BOSS[kind],hp=boss?boss.hp:{drone:2,walker:6,chrome:6,kamikaze:2,shield:8,jumper:5,turret:8,flea:1}[kind]
 return {kind,x,y,z:kind==='drone'?.42:kind==='hornet'?1.15:0,a:random()*TAU,hp,max:hp,awake:false,cool:1+random(),t:0,state:'walk',flash:0,anim:random()*9,
  vx:0,vy:0,jolt:0,side:random()<.5?-1:1,dying:-1,phase:0,robot:true,boss:!!boss,r:boss?boss.r:kind==='flea'?.15:.28}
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
   const cx=floor(wx),cy=floor(wy),ch=cell(cx,cy)
   const t=ch==='E'?LIFTFLOOR:ch==='^'?PAD:ch==='<'||ch==='>'?BELT:ch==='~'?ACID:ch==='!'?ALERT:!outdoor?FLOOR:ch===','?GRASS:ASPHALT
   // Les tapis défilent ; l'acide ondule.
   let u=wx-cx
   if(ch==='>')u=(u-time*1.7)%1+1;else if(ch==='<')u=(1-u-time*1.7)%1+1;else if(ch==='~')u+=sin(time*2+wy*3)*.05
   buf[y*W+x]=t[bandOf(rd)][(floor((wy-cy)*32)&31)*32+(floor(u*32)&31)]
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
 for(const s of pshots){const pr=project(s.x,s.y,dx,dy);if(pr)list.push([pr[1],s.saw||s.kind?0:s.bubble?6:1,s,pr[0]])}
 for(const o of fx){const pr=project(o.x,o.y,dx,dy);if(pr)list.push([pr[1],4,o,pr[0]])}
 for(const o of holes){const pr=project(o.x,o.y,dx,dy);if(pr)list.push([pr[1],5,o,pr[0]])}
 // Bulle autour d'un robot enfermé : dessinée juste devant lui.
 for(const e of ents)if(e.robot&&e.bubbled>0){const pr=project(e.x,e.y,dx,dy);if(pr)list.push([pr[1]-.02,6,{r:.55,z:e.z+.5,wob:e.bubbled},pr[0]])}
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
  if(type===5){holeSprite(o,sx,depth);continue}
  if(type===6){bubbleSprite(o,sx,depth);continue}
  const e=o
  // Aide à la visée : écart horizontal du robot visible le plus proche du centre de l'écran.
  if(e.robot&&e.dying<0&&!(e.ally>0)&&depth<zbuf[clip(round(sx),0,W-1)]&&(assist===null||abs(sx-(W>>1))<abs(assist))){
   assist=sx-(W>>1);assistY=horizon+(eye-(e.z+.45))*F/depth-viewY
  }
  let s
  const rel=wrap((e.a??0)-atan2(p.y-e.y,p.x-e.x))
  if(e.robot){
   const f=e.pose!==undefined?e.pose:e.kind==='drone'||e.kind==='hornet'||e.kind==='flea'?floor(e.anim*14)%2:e.state==='aim'?2:e.moving?floor(e.anim*5)%2:0
   const spread=e.dying>.06?1.16:1
   s=Robots.sprite(e.kind,rel,f,.3,spread)
  }else if(e.pick)s=Robots.sprite(e.kind,e.spin,0)
  else s=Robots.sprite(e.kind,e.kind==='crate'||e.kind==='chest'?rel:0,0)
  const k=F/(depth*Robots.VOX)*(e.scale||1),gy=horizon+(eye-(e.z+(e.pick?.12+sin(e.spin*2)*.05:0)))*F/depth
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
     const t=e.robot?(e.dying<0&&!(e.ally>0)?e:null):e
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
function holeSprite(o,sx,depth){
 const r=(o.open?.55+sin(time*20)*.03:.16)*F/depth,cy=horizon+(eye-.55)*F/depth
 const x0=max(0,floor(sx-r*1.4)),x1=min(W-1,ceil(sx+r*1.4)),y0=max(0,floor(cy-r*1.4)),y1=min(H-1,ceil(cy+r*1.4))
 const rim=abgr(0xb06bff),hot=abgr(P.pink),core=abgr(0x07051a)
 for(let x=x0;x<=x1;x++){
  if(depth>=zbuf[x])continue
  for(let y=y0;y<=y1;y++){
   const d=hypot(x-sx,y-cy)/r,a=atan2(y-cy,x-sx)+time*6
   if(d<.8)buf[y*W+x]=core
   else if(d<1.05)buf[y*W+x]=(floor(a*3)&1)?rim:hot
   else if(d<1.4&&(floor(a*5+d*8)&3)===0)buf[y*W+x]=rim
  }
 }
}
// Bulle : contour bleu ciel, intérieur tramé une case sur deux (on voit au travers), reflet blanc.
// Elle ondule légèrement.
function bubbleSprite(o,sx,depth){
 const r=max(2,o.r*F/depth),cy=horizon+(eye-o.z)*F/depth,wob=1+sin(time*9+(o.wob||0))*.05
 const x0=max(0,floor(sx-r*1.1)),x1=min(W-1,ceil(sx+r*1.1)),y0=max(0,floor(cy-r*1.1)),y1=min(H-1,ceil(cy+r*1.1))
 const edge=abgr(0x9fdcff),fill=abgr(0x5aa8ff),shine=abgr(P.white)
 for(let x=x0;x<=x1;x++){
  if(depth>=zbuf[x])continue
  for(let y=y0;y<=y1;y++){
   const ux=(x-sx)/(r*wob),uy=(y-cy)/(r/wob),d=hypot(ux,uy)
   if(d>1)continue
   if(d>.86)buf[y*W+x]=edge
   else if(hypot(ux+.38,uy+.38)<.17)buf[y*W+x]=shine
   else if(((x+y)&1)===0&&d>.5)buf[y*W+x]=fill
  }
 }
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
  if(a.from){const pr=project(a.from[0],a.from[1],dx,dy);if(!pr)continue;x0=pr[0];y0=horizon+(eye-a.from[2])*F/pr[1]}
  for(const pt of a.pts){
   const pr=project(pt[0],pt[1],dx,dy);if(!pr)break
   const x1=pr[0],y1=horizon+(eye-pt[2])*F/pr[1],pts=[[x0,y0]],j=a.ice||a.laser||a.col?0:6
   for(let i=1;i<6;i++){const t=i/6;pts.push([x0+(x1-x0)*t+(random()-.5)*j,y0+(y1-y0)*t+(random()-.5)*j])}
   pts.push([x1,y1])
   const hex=a.col!==undefined?'#'+a.col.toString(16).padStart(6,'0'):null
   for(const [w,col] of a.laser?[[3,'#ff3049'],[1,'#fff6dc']]:hex?[[3,hex],[1,'#fff6dc']]:a.ice?[[4,'#46c8ff'],[2,'#fff6dc']]:[[3,'#54fff4'],[1,'#fff6dc']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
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
 // Sablier : voile bleu et bord d'horloge. Turbo : traits de vitesse. Bulle : liseré bleu ciel.
 if(p.slow>0){c.fillStyle='rgba(70,120,255,.14)';c.fillRect(0,0,W,H);c.strokeStyle='#9fdcff';c.lineWidth=2;c.strokeRect(2,2,W-4,H-4)}
 if(p.turbo>0&&p.moving)for(let i=0;i<10;i++){const y=(i*37+time*400)%H,s=i%2?1:-1;c.fillStyle='rgba(63,224,138,.55)';c.fillRect(s>0?0:W-18,y,18,1)}
 if(p.shield>0){c.strokeStyle=`rgba(159,220,255,${.45+.2*sin(time*6)})`;c.lineWidth=3;c.beginPath();c.ellipse(W/2,H/2,W*.47,H*.47,0,0,TAU);c.stroke()}
 // Ralenti cinématique : bandes noires en haut et en bas, couleurs plus chaudes.
 if(cine>0){const b=round(H*.07*min(1,cine*4));c.fillStyle='rgba(255,90,160,.1)';c.fillRect(0,0,W,H);c.fillStyle='#07051a';c.fillRect(0,0,W,b);c.fillRect(0,H-b,W,b)}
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
function slowmo(d,k=.3){if(d>cine){cine=d;cineK=k}}
function tell(msg,d=1.4,combo=false){
 const el=$('#call')
 el.textContent=msg;notice=time+d
 delete el.dataset.combo
 if(combo){void el.offsetWidth;el.dataset.combo='yes'}
}
// Ligne d'aide sous l'annonce, 2,6 s.
let tipUntil=0
function showTip(t){$('#tip').textContent=t;tipUntil=time+2.6}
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
 if(e.kind==='crate'||e.kind==='chest'){
  e.hp-=amount;e.flash=.06;burst(e.x,e.y,.5,3,[abgr(P.gold),abgr(P.pale)],1.6,.03,true,.25)
  if(e.hp<=0)(e.kind==='chest'?openChest:breakCrate)(e);else if(!quiet)sfx.hit()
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
 if(e===bar)$('#boss i').style.width=max(0,e.hp/e.max*100)+'%'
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
 const base=e.boss?BOSS[e.kind].pts:{drone:100,walker:200,chrome:300,kamikaze:150,shield:350,jumper:250,turret:300,flea:40}[e.kind]
 combo=time-lastKill<2.8?combo+1:1;lastKill=time
 const mult=min(combo,8),pts=round(base*mult*(e.critKill?1.5:1)*(p.double>0?2:1))
 score+=pts
 popup(e.x,e.y,e.z+.6,'+'+pts,e.critKill?'#ffd433':'#54fff4')
 const stats=$('#stats')
 delete stats.dataset.pay;void stats.offsetWidth;stats.dataset.pay='yes'
 sfx.streak(mult)
 // Paliers de combo ; à quatre puis à sept destructions en série, le temps ralentit.
 if(combo>1)tell(combo===2?'DOUBLÉ !':combo===3?'TRIPLÉ !':combo===4?'CARNAGE !':combo<7?'DÉCHAÎNÉ ×'+mult:'LÉGENDAIRE ×'+mult,1,true)
 if(combo>=7)unlock('legendaire')
 if(combo===4||combo===7){slowmo(1.5);sfx.slowmo()}
 const big=e.boss
 energyRing(e.x,e.y,e.z+.36,big?1.12:.52,e.critKill||e.hotKill,big?.34:.22)
 fireball(e,big?.98:.47)
 shatter(e,big)
 burst(e.x,e.y,e.z+.4,big?30:10,[abgr(P.gold),abgr(P.white),abgr(P.pink)],big?4:2.6,.05,true,.5)
 sfx.boom(big?1.4:.7);shake=max(shake,big?1:.45);flash=max(flash,big?.9:.25)
 const i=ents.indexOf(e);if(i>=0)ents.splice(i,1)
 if(!horde&&!ents.some(o=>o.robot))slowmo(1.2,.3)
 // Butin : boulons à chaque robot, et parfois une arme spéciale.
 // Un kamikaze piraté a déjà sauté sans blesser le joueur (fin du piratage) : pas de seconde explosion.
 if(e.kind==='kamikaze'&&!e.hacked)blast(e.x,e.y,.1,1.8,6,1.2,true)
 dropBolts(e.x,e.y,big?BOSS[e.kind].bolts:{drone:3,walker:5,chrome:7,kamikaze:2,shield:8,jumper:5,turret:6,flea:1}[e.kind])
 // Une seule arme lâchée par les robots traîne au sol à la fois : tant qu'elle n'est pas
 // ramassée, les robots suivants n'en lâchent pas d'autre (les boss lâchent toujours la leur).
 const armRoll=random()<{drone:.08,walker:.25,chrome:.35,kamikaze:.05,shield:.45,jumper:.3,turret:.4,flea:.02}[e.kind]
 if(big)ents.push(armPickup('zappeur',e.x+.2,e.y))
 else if(armRoll){if(!ents.some(o=>o.dropped))ents.push({...armPickup(ARM_KEYS[floor(random()*ARM_KEYS.length)],e.x+.2,e.y),dropped:true})}
 else if(random()<{drone:.06,walker:.12,chrome:.15,kamikaze:.05,shield:.2,jumper:.15,turret:.2,flea:.03}[e.kind])ents.push({kind:BONUS_KEYS[floor(random()*BONUS_KEYS.length)],pick:true,x:e.x-.2,y:e.y,z:0,spin:0})
 if(e.mini){
  score+=MINI[e.mini].pts;popup(e.x,e.y,1.4,'+'+MINI[e.mini].pts,'#ffd433')
  tell(MINI[e.mini].name+' DÉTRUITE !',2.2);slowmo(1.2,.3);treasure(e.x,e.y);unlock('miniboss')
 }
 if(e===bar)passBar()
 if(big){
  ents.push({kind:'card',pick:true,x:e.x,y:e.y,z:0,spin:0})
  tell(BOSS[e.kind].name.slice(BOSS[e.kind].name.indexOf(' ')+1)+' DÉTRUIT !',2.2);unlock('boss')
  slowmo(1.6,.25)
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
 openCracks(x,y,r)
 for(const e of [...ents]){
  const d=hypot(e.x-x,e.y-y);if(d>=r)continue
  if(e.kind==='barrel')e.fuse??=.12
  else if(e.kind==='crate'||e.kind==='chest')damage(e,dmg,false,false,true)
  else if(e.robot&&e.dying<0&&!(e.ally>0))damage(e,max(1,round(dmg*(1-d/r*.5))),false,false,true)
 }
 if(hurtsPlayer){const d=hypot(p.x-x,p.y-y);if(d<r*.85)hurtPlayer(round(playerDmg*(1-d/(r*.95))),x,y)}
 wakeNoise(x,y,7)
}
// Murs fissurés (X) à portée d'une explosion : ils s'effondrent et révèlent un passage secret.
function openCracks(x,y,r){
 for(let j=floor(y-r);j<=floor(y+r);j++)for(let i=floor(x-r);i<=floor(x+r);i++){
  if(cell(i,j)!=='X'||hypot(i+.5-x,j+.5-y)>r+.5)continue
  grid[j][i]='.';flowT=0;score+=150
  burst(i+.5,j+.5,.5,40,[abgr(P.navy),abgr(P.plate),abgr(P.gold),abgr(P.ink)],3.2,.08,false,1.4)
  popup(i+.5,j+.5,.9,'+150','#ffd433');tell('PASSAGE SECRET !',1.8);sfx.crate();unlock('secret')
 }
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
 // Caisse : arme (45 %), bonus (30 %), soin ou surcharge.
 ents.push(r<.45?armPickup(ARM_KEYS[floor(random()*ARM_KEYS.length)],e.x,e.y):{kind:r<.75?BONUS_KEYS[floor(random()*BONUS_KEYS.length)]:r<.9?'heal':'surge',pick:true,x:e.x,y:e.y,z:0,spin:0})
 dropBolts(e.x,e.y,4)
}
// Trésor (coffre ouvert ou mini-boss vaincu) : une arme rare, deux bonus et une gerbe de boulons.
// Le lance-trou-noir sort une fois sur quatre.
function treasure(x,y){
 const arm=random()<.25?'trounoir':ARM_KEYS[floor(random()*ARM_KEYS.length)]
 ents.push(armPickup(arm,x,y))
 for(const s of [-1,1])ents.push({kind:BONUS_KEYS[floor(random()*BONUS_KEYS.length)],pick:true,x:x+s*.35,y:y+.25,z:0,spin:random()*TAU})
 dropBolts(x,y,15);sfx.treasure();tell('TRÉSOR !',1.8,true);score+=300;popup(x,y,1,'+300','#ffd433')
}
function openChest(e){
 const i=ents.indexOf(e);if(i<0)return
 ents.splice(i,1);blockers.delete(floor(e.y)*cols+floor(e.x))
 burst(e.x,e.y,.5,34,[abgr(P.gold),abgr(P.amber),abgr(P.white),abgr(P.plum)],3,.06,true,1)
 shake=max(shake,.3);treasure(e.x,e.y);unlock('tresor')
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
 if(e.mini){tell(MINI[e.mini].name+' !',2);if(!bar)showBar(e)}
 // Le boss prend toujours la barre, même si un mini-boss l'occupait déjà.
 if(e.boss){tell(BOSS[e.kind].name+' SE RÉVEILLE',2);if(!bar?.boss)showBar(e)}
}
// Barre de vie en haut de l'écran : un seul propriétaire (`bar`), le boss avant le mini-boss.
// Seul le propriétaire la fait bouger ; à sa mort, elle passe au boss ou mini-boss encore éveillé.
function showBar(e){
 bar=e;$('#boss').hidden=false
 $('#boss').firstChild.nodeValue=e.boss?BOSS[e.kind].name.slice(BOSS[e.kind].name.indexOf(' ')+1):MINI[e.mini].name
 $('#boss i').style.width=max(0,e.hp/e.max*100)+'%'
}
function passBar(){
 const next=ents.find(o=>o.boss&&o.awake&&o.dying<0)||ents.find(o=>o.mini&&o.awake&&o.dying<0)
 if(next)showBar(next);else{bar=null;$('#boss').hidden=true}
}
function hurtPlayer(n,fx,fy){
 if(p.inv>0||state!=='live'||n<=0)return
 // La bulle-bouclier encaisse un coup entier, trois fois.
 if(p.shield>0){
  p.shield--;sfx.block();shake=max(shake,.2)
  burst(p.x+cos(p.a)*.4,p.y+sin(p.a)*.4,.5,10,[abgr(0x9fdcff),abgr(P.white)],2,.04,true,.4)
  popup(p.x+cos(p.a)*.7,p.y+sin(p.a)*.7,.8,p.shield?'BULLE ×'+p.shield:'BULLE CREVÉE','#9fdcff')
  return
 }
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
 if(e.mini&&random()<dt*14){const a=random()*TAU;parts.push({x:e.x+cos(a)*e.r,y:e.y+sin(a)*e.r,z:(e.z||0)+random()*e.scale*.7,vx:0,vy:0,vz:.8,g:0,col:abgr(random()<.6?P.gold:P.white),size:.035,life:.5,glow:true})}
 if(e.jolt>0){
  // Intégrer la décroissance de l'impulsion même à faible cadence.
  const decay=Math.exp(-13*dt),k=(1-decay)/13
  slide(e,e.vx*k,e.vy*k,e.kind==='drone'?.2:e.r)
  e.vx*=decay;e.vy*=decay;e.jolt=max(0,e.jolt-dt*6)
 }
 if(e.dying>=0){e.dying+=dt;if(e.dying>.12)kill(e);return}
 // Un saut interrompu (choc, bulle, piratage, gravité, disco, tarte, étourdissement, gel) est
 // abandonné : sans cela le bond reprendrait plus tard depuis son point de départ. En l'air, le
 // sauteur retombe d'où il est, sans dégât de chute ; bulle et gravité gèrent déjà la hauteur.
 if(e.state==='hop'&&(e.jolt>0||e.bubbled>0||e.ally>0||e.float>0||e.dance>0||e.blind>0||e.stun>0||e.frozen>0)){
  e.state='walk';e.pose=0;e.cool=1
  if(e.z>0&&e.fall===undefined&&!(e.bubbled>0)&&!(e.float>0)){e.fall=0;e.fallDmg=0}
 }
 // Bulle : le robot monte, impuissant, puis s'écrase quand elle éclate (6 dégâts).
 if(e.bubbled>0){
  e.bubbled-=dt;e.z+=(1.25-e.z)*min(1,dt*2.2);e.moving=false;e.a+=dt*1.5
  for(let i=0;i<3;i++){const a=random()*TAU;parts.push({x:e.x+cos(a)*.45,y:e.y+sin(a)*.45,z:e.z+.2+random()*.6,vx:0,vy:0,vz:0,g:0,col:abgr(random()<.5?0x9fdcff:P.white),size:.03,life:.06,glow:true})}
  if(e.bubbled<=0){e.fall=0;sfx.pop();burst(e.x,e.y,e.z+.5,12,[abgr(0x9fdcff),abgr(P.white)],2.5,.04,true,.4)}
  return
 }
 if(e.fall!==undefined){
  const ground=e.kind==='drone'?.42:0
  e.fall-=9*dt;e.z+=e.fall*dt
  if(e.z<=ground){e.z=ground;delete e.fall;shake=max(shake,.3);burst(e.x,e.y,.05,10,[abgr(P.pale),abgr(P.plate)],2,.05,false,.5);if((e.fallDmg??6)>0)damage(e,e.fallDmg??6,false,false);delete e.fallDmg}
  return
 }
 // Mouillé : gouttes ; voir zapWet pour le court-circuit.
 if(e.wet>0){e.wet-=dt;if(random()<dt*5)parts.push({x:e.x+(random()-.5)*.4,y:e.y+(random()-.5)*.4,z:(e.z||0)+.8,vx:0,vy:0,vz:-1,col:abgr(0x5aa8ff),size:.035,life:.5,glow:false})}
 // En feu : 1 dégât par demi-seconde tant que la brûlure dure.
 if(e.burnT>0){
  e.burnT-=dt;e.burnTick=(e.burnTick??.5)-dt
  if(random()<dt*12)parts.push({x:e.x+(random()-.5)*.4,y:e.y+(random()-.5)*.4,z:(e.z||0)+.3+random()*.6,vx:0,vy:0,vz:1.2,g:0,col:abgr(random()<.5?P.orange:P.gold),size:.045,life:.35,glow:true})
  if(e.burnTick<=0){e.burnTick=.5;damage(e,1,false,false,true);if(e.dying>=0)return}
 }
 // Piraté : 8 s dans le camp du joueur. Il traque le robot ennemi le plus proche et le foudroie
 // (2 dégâts toutes les 0,8 s), puis surchauffe et explose (sans blesser le joueur).
 if(e.ally>0){
  e.ally-=dt;e.zap=(e.zap??0)-dt
  if(random()<dt*6)parts.push({x:e.x,y:e.y,z:(e.z||0)+1,vx:0,vy:0,vz:.6,g:0,col:abgr(0x3fe08a),size:.04,life:.5,glow:true})
  let t=null,best=9
  for(const o of ents)if(o!==e&&o.robot&&o.dying<0&&!(o.ally>0)){const dd=hypot(o.x-e.x,o.y-e.y);if(dd<best&&los(e.x,e.y,o.x,o.y)){best=dd;t=o}}
  if(t){
   e.a=atan2(t.y-e.y,t.x-e.x)
   if(best>2.5)moveTo(e,[t.x,t.y],1.4,dt)
   if(best<5&&e.zap<=0){e.zap=.8;sfx.zap();wake(t);damage(t,zapWet(t,2),false,false,true);arcs.push({from:[e.x,e.y,(e.z||0)+.6],pts:[[t.x,t.y,(t.z||0)+.5]],life:.12,col:0x3fe08a})}
  }
  if(e.ally<=0){blast(e.x,e.y,.4,1.8,6,1,false);damage(e,99,false,false,true)}
  return
 }
 // Gravité : le robot flotte, impuissant, puis retombe lourdement (8 dégâts).
 if(e.float>0){
  e.float-=dt;e.z+=(1.4-e.z)*min(1,dt*3);e.a+=dt*2
  if(random()<dt*10)parts.push({x:e.x+(random()-.5)*.6,y:e.y+(random()-.5)*.6,z:e.z,vx:0,vy:0,vz:-.6,g:0,col:abgr(0xb06bff),size:.035,life:.4,glow:true})
  if(e.float<=0){e.fall=0;e.fallDmg=8}
  return
 }
 // Rétréci : minuscule pendant 6 s ; le joueur qui lui marche dessus l'écrase.
 if(e.shrink>0){
  e.shrink-=dt
  if(hypot(p.x-e.x,p.y-e.y)<e.r+.3&&p.z<.2){tell('ÉCRASÉ !',1.2,true);unlock('ecraseur');sfx.squash();burst(e.x,e.y,.05,16,[abgr(P.steel),abgr(P.pale),abgr(P.mint)],2.4,.04,false,.6);damage(e,99,false,false);return}
  if(e.shrink<=0){e.scale=e.scale0;e.r=e.r0}
 }
 // Englué : 5 s au ralenti, tir deux fois moins souvent (voir moveTo et le refroidissement).
 if(e.glue>0){e.glue-=dt;if(random()<dt*4)parts.push({x:e.x,y:e.y,z:.05,vx:0,vy:0,vz:0,g:0,col:abgr(0x7dff4a),size:.05,life:.8,glow:true})}
 // Disco : le robot ébloui danse sur place, sans tirer.
 if(e.dance>0){
  e.dance-=dt;e.a+=dt*9;e.moving=true;e.anim+=dt*2
  if(random()<dt*5)parts.push({x:e.x,y:e.y,z:e.z+1,vx:random()-.5,vy:random()-.5,vz:1.4,col:abgr([P.pink,P.mint,P.gold][floor(random()*3)]),size:.04,life:.6,glow:true})
  return
 }
 // Aveuglé par une tarte : il titube au hasard sans tirer, la crème coule.
 if(e.blind>0){
  e.blind-=dt;e.a+=sin(e.anim*3)*dt*3
  moveTo(e,[e.x+cos(e.a),e.y+sin(e.a)],.45,dt)
  if(random()<dt*6)parts.push({x:e.x,y:e.y,z:e.z+.8,vx:0,vy:0,vz:-.3,col:abgr(random()<.6?P.white:0xff9ec4),size:.045,life:.6,glow:false})
  return
 }
 // Sonné par un dash : étoiles autour de la tête.
 if(e.stun>0){
  e.stun-=dt;e.moving=false
  if(random()<dt*8){const a=time*6;parts.push({x:e.x+cos(a)*.3,y:e.y+sin(a)*.3,z:e.z+.95,vx:0,vy:0,vz:0,g:0,col:abgr(P.gold),size:.04,life:.12,glow:true})}
  return
 }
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
 e.cool-=dt*(e.glue>0?.5:1);e.moving=false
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
 }else if(e.kind==='jumper'){
  // Sauteur : il se tasse sur son ressort 0,5 s, bondit vers le joueur en cloche et écrase le
  // sol à l'atterrissage (petite onde de choc). En l'air, il faut lever la visée.
  if(e.state==='hop'){
   e.t+=dt;const k=min(1,e.t/.8)
   e.x=e.hx+(e.tx-e.hx)*k;e.y=e.hy+(e.ty-e.hy)*k;e.z=4*1.3*k*(1-k);e.pose=2
   if(k>=1){e.z=0;e.state='walk';e.cool=1.4+random();e.pose=0;sfx.land();shake=max(shake,.3)
    waves.push({x:e.x,y:e.y,r:.3,delay:0,max:e.mini?3.6:2.4,speed:4,dmg:e.mini?15:9,hit:false})}
  }else if(e.state==='aim'){e.t-=dt;e.pose=1;if(e.t<=0){
   // Point d'atterrissage : vers le joueur, au plus à quatre cases, sur une case libre.
   const k=min(1,4/d)*.85;let tx=e.x+dx*k,ty=e.y+dy*k
   if(solidAt(tx,ty)){tx=e.x;ty=e.y}
   e.state='hop';e.t=0;e.hx=e.x;e.hy=e.y;e.tx=tx;e.ty=ty;sfx.spring()
  }}else{
   e.pose=0
   if(see&&d<6&&e.cool<=0){e.state='aim';e.t=.5}
   else moveTo(e,see?[p.x,p.y]:flowDir(e),.9,dt)
  }
 }else if(e.kind==='turret'){
  // Tourelle : immobile, elle balaie la salle d'un laser rasant pendant 3 s, puis se recharge
  // 1,5 s en clignotant. Le laser passe sous un joueur qui saute.
  e.dir??=random()<.5?-1:1
  e.pose=e.state==='aim'?1:0
  if(e.state==='aim'){
   e.t-=dt;e.beam+=dt*1.5*e.dir
   const bx=cos(e.beam),by=sin(e.beam),len=castColumn(W/2,e.x,e.y,bx,by,0,0).dist
   arcs.push({from:[e.x,e.y,.22],pts:[[e.x+bx*len,e.y+by*len,.22]],life:.001,laser:true})
   const ox=p.x-e.x,oy=p.y-e.y,along=ox*bx+oy*by,side=abs(oy*bx-ox*by)
   if(along>0&&along<len&&side<.28&&p.z<.25&&e.burn<=0){e.burn=.6;hurtPlayer(10,e.x,e.y)}
   e.burn-=dt
   if(e.t<=0){e.state='walk';e.cool=1.5}
  }else{
   if(see&&e.cool<=0){e.state='aim';e.t=3;e.beam=face-e.dir*.9;e.burn=0;sfx.laser()}
   else if(e.cool<.5)e.flash=floor(e.cool*12)%2?.05:0
  }
  // La tête suit le laser pendant le balayage, sinon elle se tourne vers le joueur.
  e.a=e.state==='aim'?e.beam:e.a+wrap(face-e.a)*min(1,dt*2)
  return
 }else if(e.kind==='flea'){
  // Mère des puces : elle reste à distance et pond deux puces toutes les 3 s (huit au plus).
  if(e.mini){
   e.z=.05;e.lay=(e.lay??1.5)-dt
   if(see&&e.lay<=0&&ents.filter(o=>o.kind==='flea'&&!o.mini).length<8){
    e.lay=3;sfx.spit()
    for(const s of [-1,1])ents.push(Object.assign(robot('flea',e.x+s*.3,e.y),{awake:true}))
   }
   if(d<3)moveTo(e,[e.x-dx,e.y-dy],1.2,dt);else if(!see||d>6)moveTo(e,see?[p.x,p.y]:flowDir(e),1.2,dt)
   return
  }
  // Puce : file droit sur le joueur, mord et rebondit en arrière. Un seul point de vie.
  // À moins de 1,6 case, elle bondit à hauteur du visage : on peut la tirer sans baisser la vue.
  e.z+=((d<1.6?.38+abs(sin(e.anim*8))*.14:.05+abs(sin(e.anim*12))*.06)-e.z)*min(1,dt*10)
  if(e.cool<=0&&d<.45){hurtPlayer(4,e.x,e.y);e.cool=.8;e.vx=-dx/d*4;e.vy=-dy/d*4;e.jolt=.6;sfx.bite()}
  else moveTo(e,see?[p.x,p.y]:flowDir(e),3.6,dt)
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
  if(e.state==='aim'){e.t-=dt;if(e.t<=0){fire(e,e.mini?5.6:4.6,e.mini?16:12,e.kind==='chrome'?P.mint:e.mini?P.gold:P.pink,e.mini?.14:.1);sfx.orb();e.state='walk';e.cool=(1.7+random()*.7)*(e.mini?.5:1)}}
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
 if(e.kind==='turret')return
 if(e.glue>0)speed*=.2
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
  if(!(e.robot&&e.dying<0&&!(e.ally>0)||e.kind==='barrel'||e.kind==='crate'||e.kind==='chest'))continue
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
  if(b.disco){updateDisco(b,dt);continue}
  if(b.pie){updatePie(b,dt);continue}
  if(b.bowl){updateBowl(b,dt);continue}
  if(b.corn){updateCorn(b,dt);continue}
  if(b.rocket||b.spark){updateRocket(b,dt);continue}
  if(b.duck){updateDuck(b,dt);continue}
  if(b.tornado){updateTornado(b,dt);continue}
  if(b.boomer){updateBoomerang(b,dt);continue}
  if(b.boltShot){updateBoltShot(b,dt);continue}
  if(b.magnet){updateMagnet(b,dt);continue}
  if(b.balloon){updateBalloon(b,dt);continue}
  if(b.cup){updateCup(b,dt);continue}
  if(b.meteor||b.mark){updateMeteor(b,dt);continue}
  if(b.glue||b.puddle){updateGlue(b,dt);continue}
  if(b.bubble){updateBubble(b,dt);continue}
  b.life-=dt;b.vz-=6*dt;b.z+=b.vz*dt
  if(b.z<.06){b.z=.06;b.vz=abs(b.vz)*.62;b.bounce++;sfx.bounce()}
  if(solidAt(b.x+b.vx*dt,b.y)){b.vx*=-.8;b.bounce++;sfx.bounce()}else b.x+=b.vx*dt
  if(solidAt(b.x,b.y+b.vy*dt)){b.vy*=-.8;b.bounce++;sfx.bounce()}else b.y+=b.vy*dt
  parts.push({x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:.4,g:0,col:abgr(random()<.5?P.gold:P.white),size:.03,life:.22,glow:true})
  const hit=ents.some(e=>e.robot&&e.dying<0&&hypot(e.x-b.x,e.y-b.y)<e.r+.2)
  if(hit||b.life<=0||b.bounce>5){
   b.life=0
   if(b.cluster){
    blast(b.x,b.y,b.z,1.4,4,.8,false)
    for(let i=0;i<5;i++){const a=i*TAU/5+random()*.4;pshots.push({x:b.x,y:b.y,z:b.z+.2,vx:cos(a)*3,vy:sin(a)*3,vz:2.2,life:1.2,bounce:3,r:.07,col:P.gold})}
   }else blast(b.x,b.y,b.z,b.col===P.gold?1.5:2.1,b.col===P.gold?5:7,b.col===P.gold?.8:1.3,false)
  }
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
  for(const e of ents)if(foe(e)&&!chain.includes(e)){const d=hypot(e.x-cur.x,e.y-cur.y);if(d<nd&&los(cur.x,cur.y,e.x,e.y)){nd=d;next=e}}
  if(!next)break
  chain.push(next);cur=next
 }
 p.hits++
 // Chaque maillon mouillé prend double dose ; la décharge vers les autres robots mouillés part
 // une seule fois par tir, du premier maillon mouillé.
 const wet=chain.find(e=>e.wet>0)
 for(const e of chain){damage(e,wetDmg(e,1),false,false,true);burst(e.x,e.y,(e.z||0)+.45,2,[abgr(P.mint),abgr(P.white)],1.5,.03,true,.2)}
 arcs.push({pts:chain.map(e=>[e.x,e.y,(e.z||0)+.45]),life:.07})
 if(wet)zapWet(wet,1,chain)
}
// Cibles des armes spéciales : un robot vivant et hostile (un robot piraté combat pour le joueur).
const foe=e=>e.robot&&e.dying<0&&!(e.ally>0)
// Les armes qui roulent ou marchent au sol (boule, canard, grains) passent sous un robot volant haut.
const low=e=>(e.z||0)<.8
// Boule disco : lancée à quatre cases, elle s'arrête en l'air et tourne 4 s. Ses faisceaux
// éblouissent les robots en vue à moins de 4,5 cases : ils dansent sur place et perdent un
// point de vie toutes les demi-secondes. Les boss résistent à la danse mais pas aux dégâts.
function throwDisco(){
 sfx.launch()
 pshots.push({disco:true,kind:'discoball',pick:true,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.6,vx:cos(p.a)*6,vy:sin(p.a)*6,t:0,life:5,spin:0,beat:0})
}
function updateDisco(b,dt){
 b.t+=dt;b.spin+=dt*4
 if(b.t<.65&&!solidAt(b.x+b.vx*dt,b.y+b.vy*dt)){b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=(1-b.z)*dt*3}
 else b.z=1+sin(b.t*3)*.05
 b.beat-=dt
 if(b.t>.65&&b.beat<=0){
  b.beat=.5;sfx.disco()
  for(const e of ents)if(foe(e)&&hypot(e.x-b.x,e.y-b.y)<4.5&&los(b.x,b.y,e.x,e.y)){
   if(!e.boss)e.dance=.6
   arcs.push({from:[b.x,b.y,b.z],pts:[[e.x,e.y,(e.z||0)+.5]],life:.12,col:[P.pink,P.mint,P.gold][floor(random()*3)]})
   damage(e,1,false,false,true)
  }
 }
 if(b.t>4.6){b.life=0;burst(b.x,b.y,b.z,30,PARTY,3,.04,true,.8);sfx.pop()}
}
// Canon à bulles : une bulle lente qui enferme le premier robot touché. Il monte, impuissant,
// puis s'écrase (6 dégâts). Un boss fait éclater la bulle et prend 3 dégâts.
function bubbleShot(){
 sfx.bubble()
 pshots.push({bubble:true,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.5,vx:cos(p.a)*5,vy:sin(p.a)*5,life:2.2,r:.16,col:0x9fdcff})
}
function updateBubble(b,dt){
 b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z=.5+sin(b.life*9)*.04
 if(solidAt(b.x,b.y)){b.life=0;sfx.pop();burst(b.x,b.y,.5,8,[abgr(0x9fdcff)],1.5,.03,true,.3);return}
 const e=ents.find(e=>foe(e)&&!(e.bubbled>0)&&!(e.float>0)&&e.fall===undefined&&hypot(e.x-b.x,e.y-b.y)<e.r+.2)
 if(!e)return
 b.life=0;wake(e);p.hits++
 if(e.boss){sfx.pop();damage(e,3,false,false);return}
 e.bubbled=2.2;e.state='walk';popup(e.x,e.y,1.6,'BULLE !','#9fdcff')
}
// Laser ricochet : rayon instantané qui rebondit trois fois sur les murs et traverse les
// robots (2 dégâts chacun, une fois par tir). Un bouclier de face le renvoie comme un mur.
function ricochetShot(){
 sfx.ricochet()
 let x=p.x,y=p.y,a=p.a,hit=new Set(),pts=[]
 for(let bounce=0;bounce<4;bounce++){
  let dx=cos(a),dy=sin(a),d=0,reflect=null
  while(d<16){
   d+=.05;const nx=x+dx*.05,ny=y+dy*.05
   if(solidAt(nx,ny)){reflect=solidAt(nx,y)?'x':'y';break}
   x=nx;y=ny
   for(const e of ents)if(foe(e)&&!hit.has(e)&&hypot(e.x-x,e.y-y)<e.r){
    hit.add(e)
    if(guarded(e)&&abs(wrap(e.a-atan2(y-e.y,x-e.x)))<1.15){parry(e);reflect='back';break}
    damage(e,2,false,false);p.hits++
   }
   if(reflect)break
  }
  pts.push([x,y,.5])
  if(!reflect)break
  burst(x,y,.5,4,[abgr(0x3fe08a),abgr(P.white)],1.4,.03,true,.25)
  a=reflect==='x'?PI-a:reflect==='y'?-a:a+PI
 }
 arcs.push({pts,life:.09,col:0x3fe08a})
}
// Lance-trou-noir : la sphère file cinq cases puis s'ouvre 2,5 s. Elle aspire robots, boulons
// et débris, ronge ce qui est au centre (1 dégât par demi-seconde), puis implose (14 dégâts, sans
// blesser le joueur). L'implosion fait l'essentiel des dégâts.
function launchHole(){
 sfx.hole()
 holes.push({x:p.x+cos(p.a)*.5,y:p.y+sin(p.a)*.5,vx:cos(p.a)*7,vy:sin(p.a)*7,t:0,open:false,bite:0})
}
function updateHoles(dt){
 for(const h of holes){
  h.t+=dt
  if(!h.open){
   if(h.t<.7&&!solidAt(h.x+h.vx*dt,h.y+h.vy*dt)){h.x+=h.vx*dt;h.y+=h.vy*dt}
   else{h.open=true;h.t=0;sfx.whoosh()}
   continue
  }
  for(const e of ents){
   const d=hypot(h.x-e.x,h.y-e.y);if(d>5||d<.05)continue
   if(foe(e)){slide(e,(h.x-e.x)/d*min(d,2.4*dt*(e.boss?.3:1)),(h.y-e.y)/d*min(d,2.4*dt*(e.boss?.3:1)),e.r);e.stun=max(e.stun||0,.1)}
   else if(e.bolt){e.x+=(h.x-e.x)*dt*2;e.y+=(h.y-e.y)*dt*2}
  }
  for(let i=0;i<4;i++){const a=random()*TAU,r=1.5+random()*2.5;parts.push({x:h.x+cos(a)*r,y:h.y+sin(a)*r,z:.2+random()*.8,vx:-cos(a)*r*1.6+sin(a)*2,vy:-sin(a)*r*1.6-cos(a)*2,vz:0,g:0,col:abgr(random()<.5?0xb06bff:P.pink),size:.035,life:.55,glow:true})}
  h.bite-=dt
  if(h.bite<=0){h.bite=.5;for(const e of [...ents])if(foe(e)&&hypot(h.x-e.x,h.y-e.y)<1)damage(e,1,false,false,true)}
  if(h.t>2.5){h.done=true;blast(h.x,h.y,.5,2.6,14,1.6,false);slowmo(.5,.3);flash=max(flash,.6)}
 }
 holes=holes.filter(h=>!h.done)
}
// ---------- Armes, lot 1 ----------
// Lance-tartes : tarte à la crème lancée en cloche. Le robot touché prend 2 dégâts et reste
// aveuglé 4 s (1,2 s pour un boss) : il titube sans tirer.
function throwPie(){
 sfx.whoosh()
 pshots.push({pie:true,kind:'pie',pick:true,spin:p.a,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.5,vx:cos(p.a)*7,vy:sin(p.a)*7,vz:.9,life:1.8})
}
function splat(x,y,z){
 sfx.splat();burst(x,y,z,22,[abgr(P.white),abgr(0xff9ec4),abgr(0xffd0e4),abgr(0xc8834a)],2.4,.05,false,.8)
}
function updatePie(b,dt){
 b.life-=dt;b.vz-=4*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.spin+=dt*4
 const e=ents.find(e=>foe(e)&&hypot(e.x-b.x,e.y-b.y)<e.r+.2)
 if(e){
  b.life=0;splat(b.x,b.y,b.z);wake(e);p.hits++
  e.blind=e.boss?1.2:4;damage(e,2,false,false);popup(e.x,e.y,e.z+1.1,'AVEUGLÉ !','#ffd0e4')
 }else if(solidAt(b.x,b.y)||b.z<.05||b.life<=0){b.life=0;splat(b.x-b.vx*dt,b.y-b.vy*dt,max(.05,b.z))}
}
// Boule de bowling : elle roule droit, renverse et blesse tout ce qu'elle traverse (6 dégâts),
// rebondit une fois sur un mur puis s'arrête au second. Trois robots d'un coup : STRIKE !
function rollBowl(){
 sfx.bowl()
 pshots.push({bowl:true,kind:'bowl',pick:true,spin:0,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:0,vx:cos(p.a)*6.5,vy:sin(p.a)*6.5,life:5,hit:new Set(),walls:0})
}
function updateBowl(b,dt){
 b.life-=dt;b.spin+=dt*12
 const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt
 if(solidAt(nx,ny)){
  if(++b.walls>1){b.life=0;burst(b.x,b.y,.2,14,[abgr(P.violet),abgr(P.white)],2,.05,false,.6);sfx.crate();return}
  if(solidAt(nx,b.y))b.vx*=-1;else b.vy*=-1
  sfx.land();shake=max(shake,.15)
 }else{b.x=nx;b.y=ny}
 if(random()<dt*20)parts.push({x:b.x,y:b.y,z:.03,vx:0,vy:0,vz:.2,col:abgr(P.steel),size:.03,life:.3,glow:false})
 for(const e of ents){
  if(!foe(e)||!low(e)||b.hit.has(e)||hypot(e.x-b.x,e.y-b.y)>e.r+.25)continue
  b.hit.add(e);wake(e);p.hits++
  const s=random()<.5?1:-1,sp=hypot(b.vx,b.vy)
  e.vx=-b.vy/sp*5*s+b.vx*.3;e.vy=b.vx/sp*5*s+b.vy*.3;e.jolt=1
  damage(e,6,false,false);sfx.pins();shake=max(shake,.25)
  if(b.hit.size===3){tell('STRIKE !',1.6,true);unlock('strike');score+=500;popup(e.x,e.y,1.2,'STRIKE +500','#ffd433')}
 }
}
// Pop-corn : rafale de grains qui sautillent puis éclatent en petits pétards (1 dégât autour).
function popcornShot(){
 const a=p.a+(random()-.5)*.14
 pshots.push({corn:true,x:p.x+cos(a)*.4,y:p.y+sin(a)*.4,z:.42,vx:cos(a)*8,vy:sin(a)*8,vz:.5+random()*.6,life:.45+random()*.2,r:.045,col:0xffe9a0})
}
function updateCorn(b,dt){
 b.life-=dt;b.vz-=7*dt;b.z+=b.vz*dt
 if(b.z<.05){b.z=.05;b.vz=abs(b.vz)*.5}
 const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt
 const hit=ents.some(e=>foe(e)&&low(e)&&hypot(e.x-nx,e.y-ny)<e.r+.1)
 if(solidAt(nx,ny)||hit||b.life<=0){
  b.life=0;sfx.corn()
  burst(b.x,b.y,b.z+.05,6,[abgr(P.white),abgr(0xffe9a0),abgr(P.gold)],1.8,.045,false,.5)
  for(const e of [...ents])if(foe(e)&&hypot(e.x-b.x,e.y-b.y)<e.r+.5)damage(e,1,false,false,true)
  return
 }
 b.x=nx;b.y=ny
}
// Feux d'artifice : la fusée siffle tout droit, explose en gerbe (7 dégâts au centre) et lâche six
// étincelles qui éclatent chacune un peu plus loin (2 dégâts).
function launchRocket(){
 sfx.whistle()
 pshots.push({rocket:true,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.5,vx:cos(p.a)*9,vy:sin(p.a)*9,life:1.4,r:.08,col:P.red})
}
function updateRocket(b,dt){
 b.life-=dt
 const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt
 parts.push({x:b.x,y:b.y,z:b.z,vx:(random()-.5)*.5,vy:(random()-.5)*.5,vz:0,g:.3,col:abgr(b.spark?b.col:random()<.5?P.gold:P.white),size:.035,life:.35,glow:true})
 const hit=ents.some(e=>foe(e)&&hypot(e.x-nx,e.y-ny)<e.r+.15)
 if(!(solidAt(nx,ny)||hit||b.life<=0)){b.x=nx;b.y=ny;return}
 b.life=0
 if(b.spark){
  sfx.crackle();burst(b.x,b.y,b.z,12,[abgr(b.col),abgr(P.white)],2.6,.04,true,.5)
  for(const e of [...ents])if(foe(e)&&hypot(e.x-b.x,e.y-b.y)<.9)damage(e,2,false,false,true)
  return
 }
 blast(b.x,b.y,b.z,2.2,7,1.1,false)
 burst(b.x,b.y,b.z+.3,40,PARTY,4,.05,true,1)
 for(let i=0;i<6;i++){const a=i*TAU/6+random()*.3;pshots.push({spark:true,x:b.x-b.vx*dt,y:b.y-b.vy*dt,z:b.z+.2,vx:cos(a)*4,vy:sin(a)*4,life:.3+random()*.25,r:.05,col:[P.pink,P.mint,P.gold,P.cobalt,P.white,0x3fe08a][i]})}
}
// Canards-mines : le canard en caoutchouc posé au sol se dandine droit devant (demi-tour aux
// murs) et cancane. Un robot à moins de 1,3 case le fait exploser (8 dégâts). Trois au plus :
// le quatrième fait sauter le plus ancien.
function dropDuck(){
 const ducks=pshots.filter(b=>b.duck)
 if(ducks.length>=3)ducks[0].life=0,duckBoom(ducks[0])
 sfx.quack()
 pshots.push({duck:true,kind:'duck',pick:true,spin:p.a,x:p.x+cos(p.a)*.6,y:p.y+sin(p.a)*.6,z:0,a:p.a,life:20,arm:.6,talk:1})
}
function duckBoom(b){blast(b.x,b.y,.2,1.9,8,1,false);burst(b.x,b.y,.4,16,[abgr(P.gold),abgr(P.orange),abgr(P.white)],3,.05,false,.8)}
function updateDuck(b,dt){
 b.life-=dt;b.arm-=dt;b.talk-=dt
 const nx=b.x+cos(b.a)*.9*dt,ny=b.y+sin(b.a)*.9*dt
 if(solidAt(nx,ny))b.a+=PI;else{b.x=nx;b.y=ny}
 b.spin=b.a+sin(time*10)*.25
 if(b.talk<=0){b.talk=1.2+random()*1.4;sfx.quack()}
 const near=ents.some(e=>foe(e)&&low(e)&&hypot(e.x-b.x,e.y-b.y)<1.3)
 if(b.life<=0||b.arm<=0&&near){b.life=0;sfx.quack();duckBoom(b)}
}
// ---------- Armes, lot 2 ----------
// Rayon instantané d'une arme spéciale : cible touchée (robot) et point d'impact, plus le trait.
function beam(col){
 const h=rayHit(p.a),d=max(.15,h.d-.05),x=p.x+cos(p.a)*d,y=p.y+sin(p.a)*d
 arcs.push({pts:[[x,y,.5]],life:.1,col})
 return {e:h.e?.robot&&h.e.dying<0?h.e:null,x,y}
}
// Tornade : un tourbillon avance lentement 3 s, aspire les robots proches et les fait tourner
// (1 dégât par demi-seconde), puis les projette au loin (3 dégâts). Les boss n'y entrent pas.
function launchTornado(){
 sfx.whoosh()
 pshots.push({tornado:true,x:p.x+cos(p.a)*.8,y:p.y+sin(p.a)*.8,vx:cos(p.a)*2.4,vy:sin(p.a)*2.4,t:0,life:3,tick:0,caught:new Set()})
}
function updateTornado(b,dt){
 b.t+=dt;b.life-=dt;b.tick-=dt
 if(!solidAt(b.x+b.vx*dt,b.y+b.vy*dt)){b.x+=b.vx*dt;b.y+=b.vy*dt}else{b.vx*=-1;b.vy*=-1}
 for(let i=0;i<5;i++){const a=b.t*9+i*1.26,z=i*.28,r=.25+z*.45;parts.push({x:b.x+cos(a)*r,y:b.y+sin(a)*r,z,vx:-sin(a)*2,vy:cos(a)*2,vz:.4,g:0,col:abgr(i%2?0x9fdcff:P.white),size:.04,life:.25,glow:i%2===0})}
 if(b.t%0.6<dt)sfx.whoosh()
 for(const e of ents)if(foe(e)&&!e.boss&&!e.mini&&hypot(e.x-b.x,e.y-b.y)<1.3){
  if(!b.caught.has(e)){b.caught.add(e);wake(e);p.hits++}
 }
 let i=0
 for(const e of b.caught){
  if(e.dying>=0)continue
  const a=b.t*7+i++*2.1,tx=b.x+cos(a)*.55,ty=b.y+sin(a)*.55
  if(!solidAt(tx,ty)){e.x=tx;e.y=ty}
  e.z=.3+abs(sin(b.t*3+i))*.4;e.stun=max(e.stun||0,.15);e.a+=dt*12
 }
 if(b.tick<=0){b.tick=.5;for(const e of b.caught)if(e.dying<0)damage(e,1,false,false,true)}
 if(b.life<=0){
  for(const e of b.caught)if(e.dying<0){const a=atan2(e.y-b.y,e.x-b.x);e.vx=cos(a)*8;e.vy=sin(a)*8;e.jolt=1;e.z=e.kind==='drone'?.42:0;damage(e,3,false,false)}
  burst(b.x,b.y,.5,24,[abgr(0x9fdcff),abgr(P.white)],4,.04,true,.5)
 }
}
// Rétrécisseur : le rayon réduit le robot au tiers de sa taille pendant 6 s ; on l'écrase en
// marchant dessus. Un boss ou un mini-boss ne rétrécit pas et prend 3 dégâts.
function shrinkShot(){
 sfx.shrink()
 const {e}=beam(0x54fff4)
 if(!e)return
 wake(e);p.hits++
 if(e.boss||e.mini){damage(e,3,false,false);return}
 if(!(e.shrink>0)){e.scale0=e.scale||1;e.r0=e.r}
 e.shrink=6;e.scale=e.scale0*.38;e.r=e.r0*.5
 popup(e.x,e.y,.6,'RÉTRÉCI !','#54fff4');burst(e.x,e.y,.4,14,[abgr(P.mint),abgr(P.white)],2,.04,true,.4)
}
// Fusil à gravité : le tir ouvre un puits d'antigravité au point d'impact. Tous les robots à
// moins de 2 cases s'envolent 1,6 s puis retombent (8 dégâts). Les boss résistent (2 dégâts).
function gravityShot(){
 sfx.hole()
 const {x,y}=beam(0xb06bff)
 burst(x,y,.4,30,[abgr(0xb06bff),abgr(P.pink),abgr(P.white)],3,.05,true,.6)
 for(const e of ents){
  if(!foe(e)||hypot(e.x-x,e.y-y)>2)continue
  wake(e);p.hits++
  if(e.boss||e.mini){damage(e,2,false,false);continue}
  if(!(e.float>0)&&!(e.bubbled>0)&&e.fall===undefined)e.float=1.6
 }
}
// Canon sonique : une onde en cône (4 cases, 60°) repousse violemment les robots (3 dégâts),
// les étourdit et pulvérise les tirs ennemis qu'elle traverse.
function sonicShot(){
 sfx.sonic();shake=max(shake,.35)
 for(let i=0;i<40;i++){const a=p.a+(random()-.5)*1.05,s=6+random()*3;parts.push({x:p.x+cos(a)*.4,y:p.y+sin(a)*.4,z:.3+random()*.5,vx:cos(a)*s,vy:sin(a)*s,vz:0,g:0,col:abgr(i%3?0x9fdcff:P.white),size:.04,life:.45,glow:true})}
 const inCone=(x,y,r)=>{const d=hypot(x-p.x,y-p.y);return d<r&&abs(wrap(atan2(y-p.y,x-p.x)-p.a))<.55}
 for(const e of ents)if(foe(e)&&inCone(e.x,e.y,4)&&los(p.x,p.y,e.x,e.y)){
  const a=atan2(e.y-p.y,e.x-p.x),k=e.boss||e.mini?.25:1
  e.vx=cos(a)*9*k;e.vy=sin(a)*9*k;e.jolt=1;e.stun=max(e.stun||0,.5*k);wake(e);p.hits++
  damage(e,3,false,false)
 }
 for(const s of shots)if(inCone(s.x,s.y,4.5)){s.life=0;burst(s.x,s.y,s.z,6,[abgr(s.col),abgr(P.white)],1.5,.04,true,.3)}
}
// Pistolet à glu : boulette verte collante. Le robot touché est englué 5 s (très lent, tire deux
// fois moins). Ratée, la boulette laisse une flaque qui englue ceux qui passent dessus.
function glueShot(){
 sfx.blob()
 pshots.push({glue:true,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.45,vx:cos(p.a)*7,vy:sin(p.a)*7,vz:.4,life:1.6,r:.08,col:0x7dff4a})
}
function updateGlue(b,dt){
 b.life-=dt
 if(b.puddle){
  for(const e of ents)if(foe(e)&&hypot(e.x-b.x,e.y-b.y)<.75)e.glue=max(e.glue||0,2)
  return
 }
 b.vz-=3*dt;b.z=max(.04,b.z+b.vz*dt)
 const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt
 const e=ents.find(e=>foe(e)&&hypot(e.x-nx,e.y-ny)<e.r+.15)
 if(e){
  b.life=0;wake(e);p.hits++;e.glue=e.boss?2:5;damage(e,1,false,false);sfx.splat()
  popup(e.x,e.y,e.z+1,'ENGLUÉ !','#7dff4a');burst(b.x,b.y,b.z,14,[abgr(0x7dff4a),abgr(0x3fa02a)],1.6,.05,false,.6)
  return
 }
 if(solidAt(nx,ny)||b.z<=.05||b.life<=0){
  b.life=0;sfx.splat();burst(b.x,b.y,.05,10,[abgr(0x7dff4a)],1.2,.05,false,.5)
  pshots.push({puddle:true,x:b.x-b.vx*dt,y:b.y-b.vy*dt,z:.02,life:5,r:.3,col:0x3fa02a})
  return
 }
 b.x=nx;b.y=ny
}
// ---------- Armes, lot 3 ----------
// Fléchettes pirates : la fléchette touchée fait passer le robot dans le camp du joueur 8 s.
// Un boss résiste (3 dégâts).
function hackShot(){
 sfx.hack()
 const {e}=beam(0x3fe08a)
 if(!e)return
 p.hits++
 if(e.boss||e.mini){damage(e,3,false,false);return}
 wake(e);e.ally=8;e.hacked=true;e.state='walk';e.zap=.4
 popup(e.x,e.y,(e.z||0)+1.1,'PIRATÉ !','#3fe08a');burst(e.x,e.y,.6,16,[abgr(0x3fe08a),abgr(P.white)],2,.04,true,.4)
}
// Clé à molette géante : coup au corps à corps (portée 1,4 case) qui assomme et renverse
// (5 dégâts). Elle s'use : 20 coups.
function wrenchSwing(){
 sfx.swing()
 let hit=false
 for(const e of ents){
  if(!foe(e))continue
  const d=hypot(e.x-p.x,e.y-p.y),a=atan2(e.y-p.y,e.x-p.x)
  if(d>1.4+e.r||abs(wrap(a-p.a))>.7)continue
  hit=true;wake(e);p.hits++
  const k=e.boss?.2:1;e.vx=cos(a)*7*k;e.vy=sin(a)*7*k;e.jolt=1;e.stun=max(e.stun||0,.6*k)
  damage(e,5,false,false);sfx.clang();shake=max(shake,.35);freeze=max(freeze,.05)
  popup(e.x,e.y,(e.z||0)+1,'BONK !','#ffd433');burst(e.x,e.y,.6,12,[abgr(P.gold),abgr(P.white)],2.5,.04,true,.3)
 }
 if(!hit){const x=p.x+cos(p.a)*.9,y=p.y+sin(p.a)*.9;if(solidAt(x,y)){sfx.clang();burst(x-cos(p.a)*.2,y-sin(p.a)*.2,.5,8,[abgr(P.gold),abgr(P.white)],2,.03,true,.25)}}
}
// Lance-flammes : jet continu de flammes (3 cases, cône étroit). Les robots touchés brûlent
// 2 s (1 dégât par demi-seconde) ; le jet prolonge la brûlure.
function flameShot(){
 for(let i=0;i<4;i++){const a=p.a+(random()-.5)*.35,s=5+random()*2;parts.push({x:p.x+cos(a)*.5,y:p.y+sin(a)*.5,z:.38,vx:cos(a)*s,vy:sin(a)*s,vz:.5,g:-.2,col:abgr([P.white,P.gold,P.orange,P.red][i]),size:.06+random()*.04,life:.5,glow:true})}
 if(random()<.3)sfx.flame()
 for(const e of ents){
  if(!foe(e))continue
  const d=hypot(e.x-p.x,e.y-p.y),a=atan2(e.y-p.y,e.x-p.x)
  if(d>3+e.r||abs(wrap(a-p.a))>.3||!los(p.x,p.y,e.x,e.y))continue
  if(!(e.burnT>0))p.hits++
  wake(e);e.burnT=2
 }
}
// Boomerang laser à tête chercheuse : il file vers le robot le plus proche devant soi,
// le traverse, puis revient au joueur en touchant encore au retour (3 dégâts par passage).
function throwBoomerang(){
 sfx.ricochet()
 pshots.push({boomer:true,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.5,a:p.a,t:0,back:false,hit:new Set(),r:.1,col:0x3fe08a,life:4})
}
function updateBoomerang(b,dt){
 b.t+=dt;b.life-=dt
 let goal=null
 if(!b.back){
  let best=7
  for(const e of ents)if(foe(e)&&!b.hit.has(e)){const d=hypot(e.x-b.x,e.y-b.y),a=atan2(e.y-b.y,e.x-b.x);if(d<best&&abs(wrap(a-b.a))<1.4){best=d;goal=[e.x,e.y]}}
  if(b.t>1.1){b.back=true;b.hit.clear();sfx.ricochet()}
 }else goal=[p.x,p.y]
 if(goal){const want=atan2(goal[1]-b.y,goal[0]-b.x);b.a+=clip(wrap(want-b.a),-6*dt,6*dt)}
 const sp=b.back?8:7,nx=b.x+cos(b.a)*sp*dt,ny=b.y+sin(b.a)*sp*dt
 if(solidAt(nx,ny)){if(!b.back){b.back=true;b.hit.clear()}else{b.life=0;return}}else{b.x=nx;b.y=ny}
 parts.push({x:b.x,y:b.y,z:b.z,vx:0,vy:0,vz:0,g:0,col:abgr(b.t%.1<.05?0x3fe08a:P.white),size:.04,life:.25,glow:true})
 for(const e of ents)if(foe(e)&&!b.hit.has(e)&&hypot(e.x-b.x,e.y-b.y)<e.r+.25){
  b.hit.add(e);wake(e);p.hits++;damage(e,zapWet(e,3),false,false);sfx.zap()
 }
 if(b.back&&hypot(p.x-b.x,p.y-b.y)<.5||b.life<=0)b.life=0
}
// Pluie de météores : un cercle rouge marque la zone visée (8 cases au plus) ; 0,6 s plus tard,
// cinq météores y tombent en 1,2 s (4 dégâts chacun, rayon 1,3, sans blesser le joueur).
function callMeteors(){
 sfx.rumble()
 const h=rayHit(p.a),d=min(8,max(1.5,h.d-.3)),x=p.x+cos(p.a)*d,y=p.y+sin(p.a)*d
 pshots.push({mark:true,x,y,z:.02,t:0,life:1.9,r:.02,col:P.red,left:5,next:.6})
}
function updateMeteor(b,dt){
 if(b.mark){
  b.t+=dt;b.life-=dt;b.next-=dt
  if(random()<dt*30){const a=random()*TAU;parts.push({x:b.x+cos(a)*1.5,y:b.y+sin(a)*1.5,z:.03,vx:0,vy:0,vz:0,g:0,col:abgr(P.red),size:.05,life:.2,glow:true})}
  if(b.next<=0&&b.left>0){
   b.left--;b.next=.24
   // Motif fixe : le centre puis une croix à 0,9 case. Avec un rayon d'explosion de 1,3, les
   // cinq impacts couvrent tout le cercle marqué ; un impact dans un mur tombe au centre.
   const k=4-b.left,a=(k-1)*TAU/4,r=k?.9:0
   let x=b.x+cos(a)*r,y=b.y+sin(a)*r
   if(solidAt(x,y)){x=b.x;y=b.y}
   pshots.push({meteor:true,x,y,z:4,vz:-9,r:.12,col:P.orange,life:2});sfx.whistle()
  }
  return
 }
 b.z+=b.vz*dt
 for(let i=0;i<2;i++)parts.push({x:b.x+(random()-.5)*.2,y:b.y+(random()-.5)*.2,z:b.z+.2,vx:0,vy:0,vz:1,g:0,col:abgr(random()<.5?P.orange:P.gold),size:.07,life:.4,glow:true})
 if(b.z<=.1){b.life=0;blast(b.x,b.y,.1,1.3,4,.8,false)}
}
// ---------- Armes, lot 4 ----------
// Canon à boulons : rafale de boulons dorés qui ricochent deux fois sur les murs (2 dégâts).
// Chaque robot qu'ils détruisent lâche deux boulons de plus.
function boltShot(){
 const a=p.a+(random()-.5)*.05
 pshots.push({boltShot:true,x:p.x+cos(a)*.4,y:p.y+sin(a)*.4,z:.45,vx:cos(a)*11,vy:sin(a)*11,life:1.2,bounces:2,r:.06,col:P.gold})
}
function updateBoltShot(b,dt){
 b.life-=dt
 const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt
 if(solidAt(nx,ny)){
  if(b.bounces--<=0){b.life=0;return}
  if(solidAt(nx,b.y))b.vx*=-1;else b.vy*=-1
  sfx.tink();burst(b.x,b.y,b.z,4,[abgr(P.gold),abgr(P.white)],1.4,.03,true,.2);return
 }
 b.x=nx;b.y=ny
 const e=ents.find(e=>foe(e)&&hypot(e.x-b.x,e.y-b.y)<e.r+.1)
 if(e){b.life=0;wake(e);p.hits++;damage(e,2,false,false);sfx.tink();if(e.dying>=0)dropBolts(e.x,e.y,2)}
}
// Aimant broyeur : un électroaimant rouge se pose à 3 cases et attire pendant 1,5 s tous les
// robots à moins de 5 cases ; quand il coupe, ceux qui se sont entrechoqués prennent 4 dégâts
// par voisin écrasé contre eux (et 3 de base).
function crushMagnet(){
 sfx.magnet()
 const h=rayHit(p.a),d=min(3,max(1,h.d-.4))
 pshots.push({magnet:true,x:p.x+cos(p.a)*d,y:p.y+sin(p.a)*d,z:.5,t:0,life:1.5,r:.14,col:P.red,pulled:new Set()})
}
function updateMagnet(b,dt){
 b.t+=dt;b.life-=dt
 if(random()<dt*40){const a=random()*TAU,r=1+random()*3;parts.push({x:b.x+cos(a)*r,y:b.y+sin(a)*r,z:.2+random()*.6,vx:-cos(a)*r*2,vy:-sin(a)*r*2,vz:0,g:0,col:abgr(random()<.5?P.red:P.white),size:.03,life:.4,glow:true})}
 for(const e of ents){
  if(!foe(e)||e.boss)continue
  const d=hypot(b.x-e.x,b.y-e.y);if(d>5)continue
  if(!b.pulled.has(e)){b.pulled.add(e);wake(e)}
  if(d>.4)slide(e,(b.x-e.x)/d*min(d-.35,4*dt),(b.y-e.y)/d*min(d-.35,4*dt),e.r)
  e.stun=max(e.stun||0,.15)
 }
 if(b.life<=0){
  sfx.squash();shake=max(shake,.4)
  const near=[...b.pulled].filter(e=>e.dying<0&&hypot(e.x-b.x,e.y-b.y)<1.3)
  for(const e of near){p.hits++;damage(e,3+4*(near.length-1),false,false)}
  burst(b.x,b.y,.5,30,[abgr(P.red),abgr(P.steel),abgr(P.white)],3,.05,false,.7)
  if(near.length>=2)tell('BROYÉS ×'+near.length,1.4,true)
  if(near.length>=3)unlock('broyeur')
 }
}
// Bombes à grappe : lancé comme un pétard, il éclate en cinq bombes qui rebondissent et sautent
// chacune un peu plus loin.
function launchCluster(){
 sfx.launch()
 pshots.push({cluster:true,x:p.x+cos(p.a)*.3,y:p.y+sin(p.a)*.3,z:.4,vx:cos(p.a)*6,vy:sin(p.a)*6,vz:1.8,life:1.2,bounce:4,r:.12,col:P.orange})
}
// Ballons d'eau : le ballon éclate en gerbe (1,5 case) et mouille les robots 6 s. Un robot
// mouillé court-circuite : il reste sonné 1 s, et tout choc électrique (zappeur, rayon, fléchette,
// boomerang) lui fait double dégât et saute vers les autres robots mouillés.
function throwBalloon(){
 sfx.whoosh()
 pshots.push({balloon:true,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.5,vx:cos(p.a)*6.5,vy:sin(p.a)*6.5,vz:1.2,life:1.6,r:.11,col:0x5aa8ff})
}
function updateBalloon(b,dt){
 b.life-=dt;b.vz-=5*dt;b.z+=b.vz*dt
 const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt
 const hit=ents.some(e=>foe(e)&&hypot(e.x-nx,e.y-ny)<e.r+.15)
 if(!(solidAt(nx,ny)||hit||b.z<.05||b.life<=0)){b.x=nx;b.y=ny;return}
 b.life=0;sfx.splash()
 burst(b.x,b.y,max(.1,b.z),28,[abgr(0x5aa8ff),abgr(0x9fdcff),abgr(P.white)],3,.045,false,.6)
 for(const e of ents)if(foe(e)&&hypot(e.x-b.x,e.y-b.y)<1.5){
  wake(e);p.hits++;e.wet=6;e.stun=max(e.stun||0,e.boss?.3:1)
  damage(e,1,false,false,true);sfx.zap();popup(e.x,e.y,(e.z||0)+1,'COURT-CIRCUIT !','#9fdcff')
  arcs.push({from:[e.x,e.y,(e.z||0)+.4],pts:[[e.x+(random()-.5)*.6,e.y+(random()-.5)*.6,(e.z||0)+1.1]],life:.15,col:0x9fdcff})
 }
}
// Choc électrique sur un robot mouillé : dégâts doublés et arc vers chaque autre robot mouillé
// à moins de 4 cases (qui prend les mêmes dégâts).
// Un robot mouillé prend double dose de toute décharge électrique.
const wetDmg=(e,d)=>e.wet>0?d*2:d
// `skip` : robots déjà touchés par le même tir (la chaîne du zappeur), qui ne reprennent rien.
function zapWet(e,dmg,skip=[]){
 if(!(e.wet>0))return dmg
 for(const o of ents)if(o!==e&&!skip.includes(o)&&o.robot&&o.dying<0&&!(o.ally>0)&&o.wet>0&&hypot(o.x-e.x,o.y-e.y)<4&&los(e.x,e.y,o.x,o.y)){
  arcs.push({from:[e.x,e.y,(e.z||0)+.5],pts:[[o.x,o.y,(o.z||0)+.5]],life:.12,col:0x9fdcff});damage(o,dmg*2,false,false,true)
 }
 return wetDmg(e,dmg)
}
// Arbalète à ventouses : la ventouse se colle au robot (ou au mur), clignote 1,2 s puis explose
// (7 dégâts, rayon 1,6, sans blesser le joueur).
function shootCup(){
 sfx.twang()
 pshots.push({cup:true,x:p.x+cos(p.a)*.4,y:p.y+sin(p.a)*.4,z:.5,vx:cos(p.a)*10,vy:sin(p.a)*10,life:1.4,r:.07,col:P.pink,on:null,fuse:0})
}
function updateCup(b,dt){
 if(b.fuse>0){
  b.fuse-=dt
  if(b.on&&b.on.dying<0){b.x=b.on.x;b.y=b.on.y}
  b.col=floor(b.fuse*10)%2?P.white:P.pink
  if(floor(b.fuse*10)!==floor((b.fuse+dt)*10))sfx.tick()
  if(b.fuse<=0){b.life=0;blast(b.x,b.y,b.z,1.6,7,.9,false)}
  return
 }
 b.life-=dt
 const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt
 const e=ents.find(e=>foe(e)&&hypot(e.x-nx,e.y-ny)<e.r+.1)
 if(e){b.on=e;b.fuse=1.2;b.life=9;wake(e);p.hits++;sfx.thup();popup(e.x,e.y,(e.z||0)+1,'COLLÉ !','#ff4f9a');return}
 if(solidAt(nx,ny)){b.fuse=1.2;b.life=9;sfx.thup();return}
 if(b.life<=0){b.fuse=.01;b.life=9;return}
 b.x=nx;b.y=ny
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
  if(b.hit.has(e)||!(e.robot&&e.dying<0||e.kind==='crate'||e.kind==='chest'||e.kind==='barrel'))continue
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
  // Recul : la vue saute à chaque tir, d'autant plus fort que l'arme est lourde.
  kick+=RECOIL*{confetti:6,petard:7,zappeur:.6+random(),scie:3,glace:2,disco:3,bulles:1.5,ricochet:2.5,trounoir:9,tarte:3,bowling:8,popcorn:.8,feux:5,canard:1,tornade:4,retrecit:2,gravite:4,sonique:10,glu:2,piratage:1.5,cle:7,flammes:.3,boomerang:3,meteores:5,boulons:1.6,aimant:4,grappe:6,ballons:1.5,ventouses:2.5}[p.weapon];flash=max(flash,.05)
  if(p.weapon!=='zappeur')shell(p.weapon==='petard'?P.orange:p.weapon==='confetti'?P.pink:P.pale)
  wakeNoise(p.x,p.y,6)
  ;({confetti:confettiShot,petard:launchPetard,zappeur:zapShot,scie:throwSaw,glace:freezeShot,disco:throwDisco,bulles:bubbleShot,ricochet:ricochetShot,trounoir:launchHole,tarte:throwPie,bowling:rollBowl,popcorn:popcornShot,feux:launchRocket,canard:dropDuck,tornade:launchTornado,retrecit:shrinkShot,gravite:gravityShot,sonique:sonicShot,glu:glueShot,piratage:hackShot,cle:wrenchSwing,flammes:flameShot,boomerang:throwBoomerang,meteores:callMeteors,boulons:boltShot,aimant:crushMagnet,grappe:launchCluster,ballons:throwBalloon,ventouses:shootCup})[p.weapon]()
  if(--p.ammo<=0){p.weapon=null;tell('RETOUR AU BLASTER',1.2);sfx.empty()}
  return
 }
 const hot=p.surge>0||p.heat>=60&&p.heat<=92
 p.fireT=p.surge>0?.085:.14;p.shots++
 if(p.surge<=0)p.heat+=7
 if(p.heat>=100){p.heat=100;p.lock=1.35;tell('SURCHAUFFE',1.1);sfx.over()}
 charged=hot;muzzle=.055;kickTime=0;recoil=hot?.78:.6;sfx.shot(hot)
 kick+=RECOIL*(hot?3:2.2);shell(hot?P.gold:P.amber)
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
 if(p.triple>0)for(const s of [-1,1]){
  const a=aim.angle+s*.18,h=rayHit(a),sd=max(.15,h.d-.035),sx=cos(a),sy=sin(a)
  const t=h.e,sc=t?.robot&&p.surge>0&&t.kind!=='chrome',dm=t?.kind==='chrome'?0:(hot?2:1)*(sc?3:1)
  bolts.push({x,y,z,x0:x,y0:y,z0:z,tx:aim.x+sx*sd,ty:aim.y+sy*sd,tz,dx:sx,dy:sy,
   target:t,damage:dm,crit:sc,hot,size:.05,spawn:time,age:0,duration:clip(.047+sd*.010,.055,.17)})
 }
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
 recoil=kickTime<.23?RECOIL*(charged?1.55:1.2)*Math.exp(-18*kickTime)*sin(34*kickTime+.52):0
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
 // « Fire » : impulsion d'un appui bref (F, clic, bouton TIR), valable pour cette image même si
 // la touche est déjà relâchée ; sans elle, une tape entre deux images ne tirerait pas.
 const firing=fireHeld||keys.has('KeyF')||keys.has('Fire')||padIn.fire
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
 for(const k of ['triple','turbo','slow','magnet','double'])p[k]=max(0,p[k]-dt)
 if(p.slow>0&&floor(p.slow*2)!==floor((p.slow+dt)*2))sfx.tick()
 if((keys.has('ShiftLeft')||keys.has('ShiftRight')||padDash||keys.has('Dash'))&&p.dashCd<=0){
  keys.delete('Dash')
  const m=hypot(mx,my)
  p.dx=m>.1?mx/m:dx;p.dy=m>.1?my/m:dy;p.dash=.2;p.dashCd=p.turbo>0?.42:.85;p.inv=.3;sfx.dash();dashId++
  // Dash aérien : la glissade en plein saut garde l'altitude un instant.
  if(p.z>0){p.vz=max(p.vz,.8);popup(p.x+p.dx,p.y+p.dy,.9,'DASH AÉRIEN','#9fdcff')}
  burst(p.x-p.dx*.3,p.y-p.dy*.3,.05,8,[abgr(P.pale),abgr(P.plate)],1.2,.05,false,.5)
 }
 // Vitesse lissée : départ et arrêt en un quinzième de seconde au sol, plus mous en l'air.
 const grip=min(1,dt*(p.z>0?5:16))
 const top=p.turbo>0?5.6:3.4
 p.vx+=(mx*top-p.vx)*grip;p.vy+=(my*top-p.vy)*grip
 let vx=p.vx,vy=p.vy
 if(p.dash>0){
  p.dash-=dt;vx=p.dx*10;vy=p.dy*10
  // Un robot percuté pendant la glissade est projeté et sonné ; le joueur ne prend rien.
  for(const e of ents)if(e.robot&&e.dying<0&&e.rammed!==dashId&&!e.boss&&!e.mini&&hypot(e.x-p.x,e.y-p.y)<e.r+.4){
   e.rammed=dashId;e.vx=p.dx*7;e.vy=p.dy*7;e.jolt=1;e.stun=1.2;wake(e)
   damage(e,2,false,false);shake=max(shake,.35);sfx.ram();popup(e.x,e.y,e.z+.9,'SONNÉ','#ffd433')
  }
 }
 // Tremplin : grand bond vers l'avant. Tapis roulant : on est entraîné tant qu'on y pose le pied.
 if(p.fling>0){p.fling-=dt;vx=p.fdx*6;vy=p.fdy*6}
 const under=cell(floor(p.x),floor(p.y))
 if(p.z<=0&&under==='^'&&p.fling<=0){
  const m=hypot(p.vx,p.vy)>.3?hypot(p.vx,p.vy):1
  p.fdx=hypot(p.vx,p.vy)>.3?p.vx/m:dx;p.fdy=hypot(p.vx,p.vy)>.3?p.vy/m:dy
  p.vz=2.95;p.fling=.55;sfx.spring();burst(p.x,p.y,.05,10,[abgr(P.mint),abgr(P.white)],2,.04,true,.4)
 }
 if(p.z<=0&&(under==='<'||under==='>'))vx+=under==='>'?1.7:-1.7
 // Acide : brûle le joueur qui marche dedans (pas celui qui le survole en sautant).
 acidT-=dt
 if(p.z<=0&&under==='~'&&acidT<=0){acidT=.4;hurtPlayer(6,p.x,p.y+.01);sfx.sizzle();burst(p.x,p.y,.05,6,[abgr(0x7dff4a),abgr(P.white)],1.2,.04,true,.4)}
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
 keys.delete('Fire')
 flowT-=dt;if(flowT<=0){buildFlow();flowT=.35}
 const wdt=p.slow>0?dt*.35:dt
 for(const e of [...ents]){
  if(e.robot)updateRobot(e,wdt)
  else if(e.pick){
   e.spin+=dt*2.4
   if(e.bolt){
    e.age+=dt
    const d=hypot(p.x-e.x,p.y-e.y)
    if((d<2.8||p.magnet>0&&d<14)&&e.age>.4){const s=min(d,(2+7/(d+.3))*dt);e.x+=(p.x-e.x)/d*s;e.y+=(p.y-e.y)/d*s;e.z+=(.25-e.z)*min(1,dt*6)}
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
     boltRun=time-boltT<.8?boltRun+1:0;boltT=time;score+=p.double>0?20:10;sfx.bolt(boltRun)
     burst(e.x,e.y,.3,2,[abgr(P.gold),abgr(P.white)],1,.03,true,.2)
     continue
    }
    if(e.arm){
     const w=ARMS[e.arm]
     // Nouvelle arme : son effet en une ligne sous le nom ; une recharge n'affiche que le nom.
     if(p.weapon===e.arm)p.ammo=min(p.ammo+w.ammo,w.ammo*2);else{p.weapon=e.arm;p.ammo=w.ammo;showTip(w.tip)}
     p.fireT=0;sfx.arm();tell(w.name+' !',1.3);popup(e.x,e.y,.6,'+'+w.ammo,w.col)
     continue
    }
    sfx.pick()
    if(e.kind==='heal'){healUntil=levelTime+.85;p.hp=min(100,p.hp+35);popup(e.x,e.y,.6,'+35 VIE','#54fff4')}
    else if(e.kind==='surge'){p.surge=8;p.heat=0;tell('SURCHARGE !',1.4)}
    else if(BONUS[e.kind]){
     const b=BONUS[e.kind]
     if(e.kind==='bubble')p.shield=3;else p[b.key]=b.time
     tell(b.name+' !',1.4);popup(e.x,e.y,.6,b.name,b.col)
     if(e.kind==='slow')sfx.slowmo()
    }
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
 updateWaves(wdt);updateLobs(wdt);updateHoles(dt);updateHorde(dt)
 for(const s of shots){
  s.life-=wdt;s.x+=s.vx*wdt;s.y+=s.vy*wdt;s.z=max(.15,s.z+s.vz*wdt)
  if(solidAt(s.x,s.y)){s.life=0;burst(s.x-s.vx*wdt,s.y-s.vy*wdt,s.z,6,[abgr(s.col),abgr(P.white)],1.5,.04,true,.3);continue}
  const d=hypot(s.x-p.x,s.y-p.y)
  if(d<.6&&p.inv>0&&!s.near){s.near=true;score+=25;popup(p.x+cos(p.a)*.8,p.y+sin(p.a)*.8,.7,'ESQUIVE +25','#54fff4');sfx.dodge();slowmo(.3,.4)}
  if(d<.3&&p.inv<=0){s.life=0;hurtPlayer(s.dmg,p.x-s.vx,p.y-s.vy);burst(s.x,s.y,s.z,6,[abgr(s.col)],1.5,.04,true,.3)}
 }
 shots=shots.filter(s=>s.life>0)
 if(under==='!'&&!horde&&state==='live')startHorde()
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
  if(e.kind==='crate'||e.kind==='chest'||e.kind==='barrel')rect(e.x-.4,e.y-.4,.8,.8,'#2b3759')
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
 // Bonus actifs : nom et secondes restantes (coups restants pour la bulle).
 const buffs=BONUS_KEYS.filter(k=>p[BONUS[k].key]>0).map(k=>k==='bubble'?'BULLE ×'+p.shield:BONUS[k].name+' '+ceil(p[BONUS[k].key]))
 setText('#buffs',buffs.join(' · '))
 const left=ents.filter(e=>e.robot).length
 setText('#floor',`ÉTAGE ${level+1} · ${L.name} · ${left?left+' ROBOT'+(left>1?'S':''):'SECTEUR NETTOYÉ'}`)
 if(tipUntil&&time>tipUntil){$('#tip').textContent='';tipUntil=0}
 if(notice&&time>notice){$('#call').textContent='';delete $('#call').dataset.combo;notice=0}
}
function begin(n=level,keep=false){
 initSound()
 level=n;pitch=kick=0;fovK=1;if(!keep){score=n===0?0:floorScore}
 $('#tip').textContent='';tipUntil=0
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
  // Record de l'étage : meilleur temps d'une partie terminée, en secondes entières.
  const prev=floorBest[level],rec=prev===undefined||t<prev
  if(rec){floorBest[level]=max(1,t);try{localStorage.raidEtages=JSON.stringify(floorBest.map(v=>v??0))}catch{}}
  $('#report p').innerHTML=`Temps ${t} s (objectif ${L.par} s) · Précision ${round(acc*100)} % · Dégâts subis ${p.taken}<br>Bonus ${bonus} · Score <b>${num(score)}</b>`
   +`<br>${rec?'<b>NOUVEAU RECORD DE L’ÉTAGE !</b>':'Record de l’étage '+prev+' s'} · Succès ${succes.size}/${Object.keys(SUCCES).length}`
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
 if(state==='live'||state==='paused')MenuSound.pause(state==='live')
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
 MenuSound.play('back')
 $('#plan').hidden=true;$('#stars').hidden=false
 record();state='title';load(0);score=0
 $('#report').hidden=$('#hud').hidden=$('#pause').hidden=true;$('#opening').hidden=$('#back').hidden=false
}
$('#menu').onclick=toTitle
$('#go').onclick=()=>begin(0)
$('#pause').onclick=pause
$('#radar').onclick=pause
$('#sound').onclick=()=>{
 sound=!sound;MenuSound.setMuted(!sound);$('#sound').setAttribute('aria-pressed',sound);$('#sound').style.opacity=sound?1:.5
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
 // Une tape brève sur Maj, relâchée avant l'image suivante, doit quand même glisser : l'appui
 // laisse une impulsion « Dash », consommée par la glissade (comme Espace pour le saut).
 if((e.code==='ShiftLeft'||e.code==='ShiftRight')&&!e.repeat)keys.add('Dash')
 if(e.code==='KeyF'&&!e.repeat)keys.add('Fire')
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
 drag=e.clientX;dragY=e.clientY;fireHeld=true;keys.add('Fire')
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
holdBtn($('#fire'),()=>{fireHeld=true;keys.add('Fire')},()=>{fireHeld=false})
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
 // Ralenti cinématique : il dure en temps réel, le jeu tourne à `cineK` de sa vitesse.
 if(cine>0){cine-=dt;dt*=cineK}
 readPad()
 sequence()
 if(state==='live'||state==='title')step(dt)
 render()
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})()
