// Robo Raid : modèles voxel originaux, rendus par Ply2D comme les avions d'aircraft.js.
// Repère local : −Y est l'avant du robot, +Z le haut. Le pivot est posé au sol, au centre :
// une rotation autour de Z garde donc les pieds sur le point d'ancrage du sprite.
// 50 voxels valent une unité de carte (la hauteur d'un mur) : toutes les tailles sont relatives.
const Robots=['arcade','raid'].includes(screenId)&&(()=>{
 const {createVolume,rotZXY,createStage,drawVolumeInverse,applyOutlines,makeLight}=Ply
 const rgb=n=>[n>>16,(n>>8)&255,n&255]
 const ink=rgb(0x17172f),navy=rgb(0x232650),steel=rgb(0x4b5684),plate=rgb(0x7c86b4),pale=rgb(0xc9cfe8),
  violet=rgb(0x5a3f8c),plum=rgb(0x3a2a62),gold=rgb(0xffc531),amber=rgb(0xf08a24),red=rgb(0xff3049),
  pink=rgb(0xff4f9a),mint=rgb(0x54fff4),cyan=rgb(0x46c8ff),white=rgb(0xfff6dc),green=rgb(0x3fe08a),
  magenta=rgb(0xe8388f),berry=rgb(0x8e2470),cobalt=rgb(0x1f6bf2),sky=rgb(0x5aa8ff),orange=rgb(0xff8a1f),teal=rgb(0x1d8a9a)
 const VOX=50
 // Coque chromée : couleurs éclaircies vers l'acier, le reflet vient du matériau Ply2D.
 const mirror=col=>col.map((x,i)=>Math.round(x*.35+[196,206,232][i]*.65))
 // Chaque fabrique renvoie un volume construit pour une image d'animation donnée.
 function drone(frame){
  const v=createVolume(33,33,33),c=16
  v.fillSphere(c,c,15,10,magenta)
  for(let x=0;x<33;x++)for(let y=0;y<33;y++)for(let z=19;z<26;z++)if(v.get(x,y,z))v.set(x,y,z,berry)
  // Ceinture dorée et ailettes latérales.
  for(let a=0;a<64;a++){const t=a/64*Math.PI*2;v.set(c+Math.cos(t)*10.4,c+Math.sin(t)*10.4,14,gold).set(c+Math.cos(t)*10.4,c+Math.sin(t)*10.4,15,amber)}
  for(const s of [-1,1]){v.fillBox(c+s*10,c-3,12,c+s*14,c+3,17,steel);v.fillBox(c+s*14,c-4,11,c+s*15,c+4,18,ink)}
  // Grand œil lumineux à l'avant.
  v.fillSphere(c,c-8,15,5,pale)
  v.fillSphere(c,c-10,15,3,mint,0,true)
  v.fillBox(c-1,c-14,14,c,c-13,15,white,0,true)
  // Rotor : la pale tourne d'une image à l'autre.
  v.fillCylinder(c,c,26,28,2,ink)
  const k=frame%2
  for(let i=-9;i<=9;i++)v.set(c+(k?i:i*.7),c+(k?0:i*.7),29,plate)
  // Petit propulseur sous la coque.
  v.fillCylinder(c,c,3,6,3,ink);v.fillCylinder(c,c,1,3,2,cyan,0,true)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // chrome : variante miroir de l'étage 2, sa coque (matériau chrome) renvoie les tirs.
 function walker(frame,chrome=false){
  const v=createVolume(37,33,49),c=18,d=16,m=chrome?2:0
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,d+y,z,c+X,d+Y,Z,e||!chrome?col:mirror(col),e?0:m,e)
  // Jambes : la marche alterne l'avancée des pieds ; l'image 2 est la pose de tir.
  const step=frame===1?4:frame===2?0:-4
  for(const s of [-1,1]){
   const o=frame===2?0:s*step
   b(s*4-2,o-2,5,s*4+2,o+2,17,pale)
   b(s*4-3,o-3,9,s*4+3,o+3,11,ink)
   b(s*4-3,o-6,0,s*4+3,o+3,4,navy);b(s*4-3,o-6,4,s*4+3,o-5,5,gold)
  }
  // Bassin, buste blindé et bandes de danger.
  b(-8,-4,17,8,4,21,ink)
  b(-10,-7,21,10,7,37,cobalt)
  b(-9,-8,23,9,-8,35,sky)
  for(let z=24;z<34;z+=4)b(-9,-9,z,9,-9,z+1,gold)
  b(-3,-9,26,3,-9,31,red,true)
  // Épaules, bras gauche et canon droit qui recule au tir.
  b(-14,-5,31,-10,5,37,gold);b(10,-5,31,14,5,37,gold)
  b(-14,-3,21,-11,3,31,plate);b(-15,-4,18,-11,1,22,ink)
  const kick=frame===2?2:0
  b(11,-4+kick,23,15,4,31,plate)
  b(12,-15+kick,25,14,-4+kick,29,ink)
  b(11,-16+kick,24,15,-15+kick,30,steel)
  b(12,-17+kick,26,14,-17+kick,28,frame===2?white:mint,true)
  // Tête : visière rose lumineuse et antenne.
  b(-6,-5,37,6,5,45,cobalt)
  b(-5,-6,39,5,-6,42,pink,true)
  b(-6,-6,43,6,-5,45,white)
  b(4,0,45,5,1,48,ink);v.set(c+4,d,48,gold,0,true)
  return v.build({normals:true,pivot:[c,d,0]})
 }
 function guardian(frame){
  const v=createVolume(61,53,57),c=30,d=26
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,d+y,z,c+X,d+Y,Z,col,0,e)
  // Chenilles : les crampons défilent d'une image à l'autre.
  for(const s of [-1,1]){
   b(s*17-6,-22,0,s*17+6,22,11,ink)
   b(s*17-5,-21,2,s*17+5,21,10,steel)
   for(let y=-22+(frame%2)*3;y<22;y+=6)b(s*17-6,y,0,s*17+6,y+1,1,plate)
   b(s*17-6,-23,4,s*17+6,-23,8,gold)
  }
  // Châssis et tourelle.
  b(-14,-16,11,14,16,17,navy)
  b(-12,-12,17,12,12,37,orange)
  b(-13,-13,19,13,-13,35,amber)
  for(let x=-12;x<12;x+=6)b(x,-14,19,x+2,-14,23,ink)
  b(-8,-14,26,8,-14,33,ink);b(-6,-15,28,6,-15,31,red,true)
  // Dôme et bandeau de capteurs.
  for(let z=0;z<12;z++){const r=11-z*.75;v.fillCylinder(c,d,37+z,37+z,r,z<3?navy:orange)}
  for(let a=-4;a<=4;a++)v.set(c+a*1.6,d-11+Math.abs(a)*.35,41,a%2?pink:white,0,true)
  // Deux canons doubles, la bouche s'allume en image de tir.
  for(const s of [-1,1]){
   b(s*13,-6,25,s*20,6,35,cobalt)
   b(s*14,-24,27,s*16,-6,29,ink);b(s*18,-24,30,s*20,-6,32,ink)
   const glow=frame===2?white:amber
   b(s*14,-25,27,s*16,-25,29,glow,true);b(s*18,-25,30,s*20,-25,32,glow,true)
   b(s*13,-4,35,s*20,4,37,gold)
  }
  return v.build({normals:true,pivot:[c,d,0]})
 }
 function pickup(kind){
  const v=createVolume(21,21,25),c=10
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,c+y,z,c+X,c+Y,Z,col,0,e)
  if(kind==='heal'){
   b(-7,-7,4,7,7,18,white);b(-7,-7,4,7,7,5,pale)
   b(-2,-8,7,2,8,15,red,true);b(-6,-8,9,6,8,13,red,true)
   b(-8,-2,7,8,2,15,red,true);b(-8,-6,9,8,6,13,red,true)
  }else if(kind==='card'){
   b(-6,-1,3,6,1,21,cyan);b(-5,-2,15,5,-2,19,white,true)
   b(-5,-2,5,-1,-2,9,gold);b(1,-2,6,4,-2,7,ink);b(-6,2,3,6,2,21,ink)
  }else{
   // Surcharge : un éclair doré.
   const bolt=[[2,24],[-5,13],[0,13],[-3,2],[5,15],[0,15]]
   for(let z=2;z<=24;z++){
    const t=(24-z)/22,x=Math.round(z>13?2-(24-z)*.64:-3+(13-z)*-.73)
    b(x-2,-2,z,x+2,2,z,t%0.5<.25?gold:amber,true)
   }
   b(-5,-2,12,4,2,15,gold,true)
   void bolt
  }
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Coffre au trésor : bois prune cerclé d'or, couvercle bombé, serrure lumineuse sur la face.
 function chest(){
  const v=createVolume(33,25,27),c=16
  v.fillBox(1,2,0,31,22,14,plum).fillBox(0,1,0,32,23,1,ink)
  for(let z=15;z<=22;z++){const w=Math.round(Math.sqrt(Math.max(0,49-(z-15)**2))*1.4);v.fillBox(1,12-Math.min(10,w),z,31,12+Math.min(10,w),z,berry)}
  for(const x of [3,15,16,28])v.fillBox(x,1,0,x+1,23,22,gold)
  v.fillBox(1,1,13,31,23,15,gold)
  v.fillBox(13,0,7,19,0,13,ink).fillBox(14,0,8,18,0,12,gold,0,true).fillBox(15,0,9,17,0,10,white,0,true)
  return v.build({normals:true,pivot:[c,12,0]})
 }
 function crate(){
  const v=createVolume(31,31,31),c=15
  v.fillBox(0,0,0,30,30,27,steel)
  v.fillBox(2,-1,2,28,31,25,navy).fillBox(-1,2,2,31,28,25,navy)
  for(const z of [0,27])v.fillBox(0,0,z,30,30,z,ink)
  for(let i=0;i<30;i+=6){v.fillBox(i,-1,12,i+2,31,15,gold);v.fillBox(-1,i,12,31,i+2,15,gold)}
  v.fillBox(4,4,28,26,26,30,plate)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 function barrel(){
  const v=createVolume(25,25,33),c=12
  v.fillCylinder(c,c,0,30,10,red)
  for(const z of [0,1,14,15,29,30])v.fillCylinder(c,c,z,z,10.5,ink)
  v.fillCylinder(c,c,31,32,7,ink)
  for(let z=6;z<11;z++)v.set(c,c-10,z,gold,0,true).set(c+1,c-10,z,gold,0,true)
  for(let z=20;z<25;z++)v.set(c-1,c-10,z,white).set(c,c-10,z,white)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Arme du joueur. Images : 0 froide, 1 départ du tir, 2 zone brûlante, 3 surchauffe.
 // Les cellules de chaleur du dessus changent de couleur avec la jauge, à la vue du joueur.
 function blaster(frame){
  const v=createVolume(27,65,27),c=13
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  const cell=[cyan,cyan,gold,red][frame]
  // Poignée et pontet.
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  // Carrosserie magenta, ventre marine, flancs à bandes dorées.
  b(-6,24,7,6,62,16,magenta);b(-6,24,7,6,62,8,navy)
  b(-7,30,10,-7,56,13,gold);b(7,30,10,7,56,13,gold)
  b(-7,58,9,7,62,16,berry)
  // Rail de chaleur : six cellules lumineuses.
  b(-4,26,17,4,56,18,steel)
  for(let y=28;y<56;y+=5)b(-3,y,19,3,y+2,20,cell,true)
  // Canon, bague dorée et bouche.
  b(-3,4,9,3,24,14,ink);b(-4,12,8,4,15,15,gold);b(-4,3,8,4,5,15,steel)
  b(-2,2,10,2,2,13,frame===1?white:frame===3?red:mint,true)
  // Viseur arrière.
  b(-1,54,17,1,58,22,ink);v.set(c,56,22,pink,0,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Kamikaze : boule orange à mèche qui roule vers le joueur. Image 1 : mèche allumée.
 function kamikaze(frame){
  const v=createVolume(27,27,27),c=13
  v.fillSphere(c,c,12,10,orange).fillCylinder(c,c,11,13,10.5,ink)
  for(const s of [-1,1])v.fillBox(c+s*9-1,c-4,0,c+s*9+1,c+4,6,ink)
  v.fillBox(c-3,c-11,13,c+3,c-9,17,ink).fillBox(c-2,c-11,14,c+2,c-11,16,red,0,true)
  for(const [x,y] of [[-6,-6],[6,-6],[-7,3],[7,3]])v.fillBox(c+x,c+y,18,c+x,c+y,19,gold)
  v.fillBox(c-1,c-1,22,c+1,c+1,24,steel).fillBox(c,c,25,c,c,26,frame?white:gold,0,true)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Robot à bouclier : grand pavois d'acier à l'avant, sans aucun point faible de face ;
 // son cœur rose lumineux est dans le dos. Images : marche A, marche B, tir.
 function shield(frame){
  const v=createVolume(37,35,49),c=18,d=17
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,d+y,z,c+X,d+Y,Z,col,0,e)
  const step=frame===1?4:frame===2?0:-4
  for(const s of [-1,1]){
   const o=frame===2?0:s*step
   b(s*4-2,o-2,5,s*4+2,o+2,17,pale);b(s*4-3,o-6,0,s*4+3,o+3,4,navy)
  }
  b(-8,-4,17,8,4,21,ink);b(-10,-6,21,10,7,37,green);b(-9,7,23,9,7,35,teal)
  b(-6,-5,37,6,5,44,green);b(-5,5,39,5,5,42,pink,true)
  // Cœur d'énergie dans le dos : le seul point faible.
  b(-4,8,25,4,9,33,ink);b(-3,9,26,3,9,32,pink,true)
  // Pavois : plaque d'acier cerclée d'or, croisillon sombre, meurtrière éteinte.
  b(-14,-13,3,14,-11,41,steel);b(-14,-14,3,14,-14,4,gold);b(-14,-14,40,14,-14,41,gold)
  b(-14,-14,3,-13,-14,41,gold);b(13,-14,3,14,-14,41,gold)
  b(-1,-14,6,1,-14,38,ink);b(-12,-14,21,12,-14,23,ink);b(-5,-14,30,5,-14,32,navy)
  const kick=frame===2?2:0
  b(12,-10+kick,25,14,-4+kick,29,ink);b(12,-11+kick,26,14,-11+kick,28,frame===2?white:navy,frame===2)
  return v.build({normals:true,pivot:[c,d,0]})
 }
 // Scie lancée par le lanceur de scies : disque d'acier denté à moyeu doré.
 function saw(){
  const v=createVolume(25,25,7),c=12
  v.fillCylinder(c,c,2,4,9,pale).fillCylinder(c,c,1,5,3,gold).fillCylinder(c,c,1,5,1.5,ink)
  for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.round(Math.cos(a)*11),y=Math.round(Math.sin(a)*11);v.fillBox(c+x,c+y,2,c+x,c+y,4,i%2?mint:white,0,true)}
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Armes spéciales, vues de dos avec le même pivot que le blaster. Images : 0 repos, 1 tir.
 // Canon à confettis : tambour à pastilles de couleur et double canon évasé.
 function confetti(frame){
  const v=createVolume(31,65,29),c=15
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-7,28,7,7,62,15,gold);b(-7,28,7,7,62,8,amber);b(-8,58,8,8,62,15,amber)
  v.fillCylinder(c,42,15,22,7,violet).fillCylinder(c,42,23,23,5,ink)
  const dots=[pink,mint,gold,cyan,green,white]
  for(let i=0;i<12;i++){const a=i*Math.PI/6;v.fillBox(c+Math.round(Math.cos(a)*7),42+Math.round(Math.sin(a)*7),17,c+Math.round(Math.cos(a)*7),42+Math.round(Math.sin(a)*7),20,dots[i%6],0,true)}
  b(-6,6,9,-1,28,13,ink);b(1,6,9,6,28,13,ink);b(-6,12,8,6,15,14,pink)
  b(-8,1,6,8,5,16,pink);b(-6,1,8,6,1,14,frame?white:berry,!!frame)
  b(-1,54,15,1,58,19,ink);v.set(c,56,19,mint,0,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Lance-pétards : gros tube orange cerclé de rose, la bombe dépasse avant le tir.
 function petard(frame){
  const v=createVolume(31,65,31),c=15
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-7,8,7,7,62,19,orange);b(-7,8,7,7,62,9,amber);b(-7,8,18,7,62,19,gold)
  for(let y=12;y<60;y+=10)b(-8,y,6,8,y+2,20,pink)
  b(-8,4,6,8,8,20,ink);b(-5,3,9,5,3,17,frame?white:navy,!!frame)
  if(!frame){v.fillSphere(c,4,13,5,ink);b(0,-3,17,0,0,20,gold,true)}
  b(-3,58,20,3,62,24,ink);v.set(c,60,24,gold,0,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Zappeur : corps violet, bobines menthe lumineuses et trois pointes de décharge.
 function zappeur(frame){
  const v=createVolume(29,65,29),c=14
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-6,30,7,6,62,15,violet);b(-6,30,7,6,62,8,plum);b(-7,36,10,7,56,12,cyan)
  b(-1,4,10,1,30,12,white,true)
  for(let y=8;y<30;y+=5)b(-5,y,7,5,y+2,15,mint,true)
  const tip=frame?white:mint
  b(-6,0,10,-4,6,11,steel);b(4,0,10,6,6,11,steel);b(-1,0,16,1,6,18,steel)
  b(-6,0,10,-4,0,11,tip,true);b(4,0,10,6,0,11,tip,true);b(-1,0,16,1,0,18,tip,true)
  b(-1,54,15,1,58,20,ink);v.set(c,56,20,pink,0,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Lanceur de scies : corps sarcelle, scie posée à plat sur le dessus, prête à partir.
 function scie(frame){
  const v=createVolume(33,65,29),c=16
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-6,20,7,6,62,15,teal);b(-6,20,7,6,62,8,navy);b(-7,26,13,7,58,15,mint)
  b(-4,4,8,4,20,13,steel);b(-5,2,7,5,4,14,ink)
  if(!frame){v.fillCylinder(c,14,16,18,11,pale).fillCylinder(c,14,16,18,3,gold)
   for(let i=0;i<12;i++){const a=i*Math.PI/6;v.fillBox(c+Math.round(Math.cos(a)*12),14+Math.round(Math.sin(a)*12),16,c+Math.round(Math.cos(a)*12),14+Math.round(Math.sin(a)*12),18,white,0,true)}}
  else b(-5,1,8,5,1,13,white,true)
  b(-1,54,15,1,58,20,ink);v.set(c,56,20,gold,0,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Canon glaçant : corps blanc givré, cristaux cyan lumineux et large buse.
 function glace(frame){
  const v=createVolume(31,65,31),c=15
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-7,24,7,7,62,16,white);b(-7,24,7,7,62,8,pale);b(-8,40,10,8,46,13,cyan)
  for(const [x,y,h] of [[-4,30,6],[3,36,8],[-1,50,5],[4,54,4]])b(x,y,17,x+1,y+1,17+h,cyan,true)
  b(-5,6,8,5,24,15,sky);b(-8,1,6,8,6,17,pale);b(-6,1,8,6,1,15,frame?white:cyan,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Armes posées au sol : petites répliques lisibles de loin, parties lumineuses incluses.
 function weaponIcon(kind){
  const v=createVolume(25,25,23),c=12
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,c+y,z,c+X,c+Y,Z,col,0,e)
  b(-6,-6,0,6,6,1,ink);b(-5,-5,1,5,5,1,{confetti:gold,petard:orange,zappeur:violet,scie:teal,glace:cyan,disco:pink,bulles:sky,ricochet:green,trounoir:violet}[kind],true)
  if(kind==='confetti'){
   b(-3,-4,6,3,8,11,gold);b(-4,-10,5,4,-8,12,pink);b(-2,-8,7,2,-4,10,ink)
   v.fillCylinder(c,c+2,11,15,4,violet);for(const [x,y,col] of [[3,2,pink],[-3,2,mint],[0,5,gold],[0,-1,cyan]])b(x,y,13,x,y,15,col,true)
  }else if(kind==='petard'){
   b(-4,-10,5,4,8,13,orange);for(const y of [-6,0,6])b(-5,y,4,5,y+1,14,pink)
   v.fillSphere(c,c-11,9,4,ink);b(0,-13,13,0,-11,16,gold,true)
  }else if(kind==='scie'){
   b(-3,-4,6,3,8,10,teal);v.fillCylinder(c,c-4,11,12,7,pale).fillCylinder(c,c-4,11,12,2,gold)
   for(let i=0;i<8;i++){const a=i*Math.PI/4;b(Math.round(Math.cos(a)*8),-4+Math.round(Math.sin(a)*8),11,Math.round(Math.cos(a)*8),-4+Math.round(Math.sin(a)*8),12,white,true)}
  }else if(kind==='glace'){
   b(-3,-4,6,3,8,12,white);b(-4,-11,6,4,-8,13,pale);b(-3,-12,7,3,-12,12,cyan,true)
   for(const [x,y] of [[-2,0],[2,4]])b(x,y,13,x,y,17,cyan,true)
  }else if(kind==='disco'){
   b(-3,-2,6,3,8,10,violet);v.fillSphere(c,c-5,12,5,pale)
   for(const [x,y,z,col] of [[-3,-7,12,pink],[3,-5,13,mint],[0,-9,11,gold],[2,-3,15,white]])b(x,y,z,x,y,z,col,true)
  }else if(kind==='bulles'){
   b(-3,-4,6,3,8,10,sky);v.fillSphere(c,c-9,10,4,cyan);v.fillSphere(c+3,c+3,14,3,cyan);b(-1,-11,11,0,-10,12,white,true)
  }else if(kind==='trounoir'){
   v.fillSphere(c,c-2,10,5,ink);for(let a=0;a<12;a++){const t=a*Math.PI/6;b(Math.round(Math.cos(t)*7),-2+Math.round(Math.sin(t)*7),10,Math.round(Math.cos(t)*7),-2+Math.round(Math.sin(t)*7),11,a%2?magenta:violet,true)}
  }else if(kind==='ricochet'){
   b(-2,-10,6,2,8,10,green);b(-3,-4,10,3,4,11,gold);for(const y of [-6,0,5])b(-1,y,11,1,y+1,13,mint,true);b(-2,-12,7,2,-11,9,white,true)
  }else{
   b(-3,-2,6,3,8,11,violet);b(-1,-11,8,1,-2,9,white,true)
   for(const y of [-9,-6,-3])b(-3,y,6,3,y+1,11,mint,true)
   b(-4,-12,8,-3,-10,9,mint,true);b(3,-12,8,4,-10,9,mint,true)
  }
  b(-1,6,2,1,8,6,plum)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Boulon doré lâché par les robots détruits.
 function bolt(){
  const v=createVolume(13,13,11),c=6
  v.fillCylinder(c,c,2,7,5,gold).fillCylinder(c,c,2,7,2,ink).fillCylinder(c,c,8,8,4,white,0,true)
  for(const [x,y] of [[5,0],[-5,0],[0,5],[0,-5]])v.fillBox(c+x,c+y,2,c+x,c+y,7,amber)
  return v.build({normals:true,pivot:[c,c,0]})
 }


 // ---------- Deuxième vague d'armes, de bonus et d'ennemis ----------
 // Lance-disco : canon violet à boule à facettes posée sur le dessus (elle part au tir).
 function disco(frame){
  const v=createVolume(31,65,33),c=15
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-6,22,7,6,62,15,violet);b(-6,22,7,6,62,8,plum);b(-7,30,11,7,56,13,pink)
  b(-4,4,8,4,22,14,ink);b(-5,2,7,5,4,15,gold)
  if(!frame){
   v.fillSphere(c,13,22,7,pale)
   for(let i=0;i<16;i++){const a=i*Math.PI/8,x=Math.round(Math.cos(a)*7),y=Math.round(Math.sin(a)*7);b(x,13+y,21,x,13+y,23,[pink,mint,gold,white][i%4],true)}
  }else b(-4,1,9,4,1,13,white,true)
  b(-1,54,15,1,58,20,ink);v.set(c,56,20,mint,0,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Canon à bulles : réservoir transparent bleu ciel, embout rose en forme d'anneau.
 function bulles(frame){
  const v=createVolume(31,65,31),c=15
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-6,26,7,6,62,14,sky);b(-6,26,7,6,62,8,cobalt)
  v.fillCylinder(c,40,14,22,6,cyan).fillCylinder(c,40,23,23,4,white)
  for(const [x,y] of [[-2,38],[2,43],[0,40]])b(x,y,17,x,y,20,white,true)
  b(-3,8,8,3,26,13,cobalt)
  for(let i=0;i<12;i++){const a=i*Math.PI/6;b(Math.round(Math.cos(a)*5),4,10+Math.round(Math.sin(a)*5),Math.round(Math.cos(a)*5),7,10+Math.round(Math.sin(a)*5),frame?white:pink,!!frame)}
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Laser ricochet : long canon vert à prismes, lentille qui s'allume au tir.
 function ricochet(frame){
  const v=createVolume(29,65,29),c=14
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-5,24,7,5,62,15,green);b(-5,24,7,5,62,8,teal);b(-6,30,15,6,50,16,gold)
  for(const y of [32,40,48])b(-2,y,17,2,y+3,20,mint,true)
  b(-2,2,9,2,24,13,ink);b(-3,6,8,3,8,14,gold);b(-3,0,9,3,1,13,frame?white:green,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Lance-trou-noir : arme de récompense des hordes. Anneaux violets autour d'un cœur noir.
 function trounoir(frame){
  const v=createVolume(33,65,33),c=16
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-7,24,7,7,62,16,ink);b(-7,24,7,7,62,8,plum);b(-8,28,16,8,58,17,violet)
  for(const y of [8,16,24])v.fillCylinder(c,y,8,8,9,frame?white:violet,0,true)
  for(let y=4;y<26;y++)v.fillBox(c-3,y,9,c+3,y,15,y%4?ink:berry)
  v.fillSphere(c,2,12,4,ink);b(-1,0,11,1,0,13,frame?white:magenta,true)
  b(-1,54,17,1,58,22,ink);v.set(c,56,22,magenta,0,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // ---------- Armes, lot 1 : armes en main et projectiles ----------
 // Lance-tartes : plateau rose à ressort, une tarte posée dessus prête à partir.
 function tarte(frame){
  const v=createVolume(33,65,31),c=16
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-6,24,7,6,62,14,pink);b(-6,24,7,6,62,8,berry);b(-7,30,10,7,54,12,white)
  for(let y=8;y<24;y+=3)b(-2,y,10,2,y+1,12,steel)
  if(!frame){v.fillCylinder(c,10,13,15,9,amber).fillCylinder(c,10,16,18,8,white);for(const [x,y] of [[-3,8],[3,12],[0,6]])b(x,y,19,x,y,20,red,true)}
  else b(-6,2,11,6,4,13,white,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 function pie(){
  const v=createVolume(21,21,9),c=10
  v.fillCylinder(c,c,0,3,9,amber).fillCylinder(c,c,1,3,8,orange).fillCylinder(c,c,4,6,8,white).fillCylinder(c,c,7,7,5,white)
  for(const [x,y] of [[-3,-2],[3,2],[0,4],[2,-4]])v.fillBox(c+x,c+y,7,c+x,c+y,8,red,0,true)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Boule de bowling : canon court à rampe, la boule violette posée dans la gorge.
 function bowling(frame){
  const v=createVolume(37,65,37),c=18
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-9,20,7,9,62,12,navy);b(-10,20,12,-8,62,20,gold);b(8,20,12,10,62,20,gold)
  if(!frame)v.fillSphere(c,20,20,9,violet).fillBox(c-2,12,24,c-1,12,25,ink).fillBox(c+2,12,24,c+3,12,25,ink).fillBox(c,12,20,c+1,12,21,ink)
  else b(-8,18,12,8,20,13,white,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 function bowl(){
  const v=createVolume(21,21,21),c=10
  v.fillSphere(c,c,c,9.5,violet)
  for(const [x,z] of [[-2,15],[2,15],[0,12]])v.fillBox(c+x,c-10,z,c+x+1,c-8,z+1,ink)
  v.fillBox(c-6,c-6,4,c-5,c-5,5,magenta,0,true)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Pop-corn : seau rayé rouge et blanc fixé sur un canon, débordant de grains.
 function popcorn(frame){
  const v=createVolume(33,65,37),c=16
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-5,6,8,5,62,14,red);b(-5,6,8,5,62,9,berry)
  for(let z=15;z<29;z++){const r=6+(z-15)*.3;for(let a=0;a<20;a++){const t=a*Math.PI/10;v.set(c+Math.cos(t)*r,40+Math.sin(t)*r,z,(a>>1)%2?red:white)}}
  for(let i=0;i<26;i++){const t=i*2.4,r=(i%7)*1.2;v.fillSphere(c+Math.cos(t)*r,40+Math.sin(t)*r,30+(i%3),1.6,i%4?white:pale)}
  b(-3,2,9,3,6,13,ink);b(-2,1,10,2,1,12,frame?white:gold,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Feux d'artifice : tube de lancement étoilé, la fusée rouge dépasse de la bouche.
 function feux(frame){
  const v=createVolume(31,65,31),c=15
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-6,6,8,6,62,19,cobalt);b(-6,6,8,6,62,9,navy)
  for(const [x,y] of [[-6,20],[6,34],[-6,48],[6,14]])b(x,y,13,x,y+2,15,gold,true)
  if(!frame){b(-2,-4,11,2,8,16,red);b(-1,-7,12,1,-5,15,white);b(-3,8,10,3,10,17,gold)}
  else b(-5,4,10,5,5,17,white,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Canards-mines : distributeur jaune à bec orange, un canard prêt à tomber.
 function canard(frame){
  const v=createVolume(33,65,33),c=16
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-7,18,7,7,62,16,gold);b(-7,18,7,7,62,8,amber);b(-8,24,16,8,56,17,orange)
  if(!frame){v.fillSphere(c,14,22,6,gold).fillSphere(c,9,28,4,gold);b(-1,4,27,1,6,28,orange);b(-3,8,30,-3,8,30,ink);b(3,8,30,3,8,30,ink)}
  else b(-5,16,10,5,17,15,white,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Petits modèles posés au sol : seau de pop-corn et fusée.
 function popbucket(){
  const v=createVolume(17,17,21),c=8
  for(let z=0;z<13;z++){const r=4+z*.25;for(let a=0;a<24;a++){const t=a*Math.PI/12;v.set(c+Math.cos(t)*r,c+Math.sin(t)*r,z,(a>>1)%2?red:white)}}
  v.fillCylinder(c,c,0,1,4,red)
  for(let i=0;i<14;i++){const t=i*2.4,r=(i%5)*1.1;v.fillSphere(c+Math.cos(t)*r,c+Math.sin(t)*r,14+(i%3),1.5,i%4?white:pale)}
  return v.build({normals:true,pivot:[c,c,0]})
 }
 function rocket(){
  const v=createVolume(13,13,29),c=6
  v.fillCylinder(c,c,4,20,3,red).fillCylinder(c,c,21,24,2,white).fillCylinder(c,c,25,26,1,gold,0,true)
  for(const [x,y] of [[-4,0],[4,0],[0,-4],[0,4]])v.fillBox(c+Math.min(0,x),c+Math.min(0,y),2,c+Math.max(0,x),c+Math.max(0,y),8,cobalt)
  v.fillCylinder(c,c,0,3,1,gold,0,true)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 function duck(){
  const v=createVolume(19,23,19),c=9
  v.fillSphere(c,13,6,7,gold).fillSphere(c,6,12,5,gold)
  v.fillBox(c-2,0,11,c+2,2,12,orange).fillBox(c-3,4,14,c-3,4,14,ink).fillBox(c+3,4,14,c+3,4,14,ink)
  v.fillBox(c-8,12,6,c-7,16,9,amber).fillBox(c+7,12,6,c+8,16,9,amber)
  v.fillBox(c,17,2,c,17,2,red,0,true)
  return v.build({normals:true,pivot:[c,13,0]})
 }
 // ---------- Armes, lot 2 ----------
 // Base commune : poignée, corps et canon aux couleurs de l'arme ; `deco` ajoute le détail.
 function gun(body,belly,muzzle,frame,deco){
  const v=createVolume(33,65,33),c=16
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-2,46,0,2,54,7,plum);b(-2,40,4,2,41,7,ink)
  b(-6,24,7,6,62,15,body);b(-6,24,7,6,62,8,belly)
  deco(b,v,c)
  b(-3,1,9,3,1,13,frame?white:muzzle,true)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 const tornade=f=>gun(sky,cobalt,white,f,(b,v,c)=>{for(let y=4;y<24;y+=2){const r=2+(24-y)*.18;v.fillCylinder(c,y,8,14,r,y%4?white:sky)}b(-7,30,15,7,40,17,white,true)})
 const retrecit=f=>gun(teal,navy,mint,f,(b,v,c)=>{b(-2,6,10,2,24,12,ink);for(const y of [8,14,20])v.fillCylinder(c,y,9,13,4,mint,0,true);b(-7,34,15,7,38,19,mint,true)})
 const gravite=f=>gun(violet,plum,magenta,f,(b,v,c)=>{b(-3,4,9,3,24,13,ink);v.fillSphere(c,40,19,5,ink);v.fillSphere(c,40,19,3,magenta,0,true);for(const y of [8,16])b(-5,y,8,5,y+1,14,violet,true)})
 const sonique=f=>gun(pale,steel,sky,f,(b,v,c)=>{for(let y=1;y<24;y++){const r=2+(24-y)*.3;v.fillCylinder(c,y,11-Math.round(r),11+Math.round(r),r,y%5?pale:sky)}b(-6,44,15,6,46,20,gold)})
 const glu=f=>gun(green,teal,green,f,(b,v,c)=>{b(-2,4,9,2,24,13,teal);v.fillCylinder(c,40,15,26,6,green).fillCylinder(c,40,27,27,4,white);for(const [x,z] of [[-3,20],[2,23]])b(x,36,z,x,36,z,white,true)})
 // Lot 3.
 const piratage=f=>gun(green,ink,green,f,(b,v,c)=>{b(-1,2,10,1,24,12,steel);b(-5,30,15,5,44,17,ink);for(const [x,y] of [[-3,32],[0,36],[3,40],[-2,42]])b(x,y,18,x,y,18,green,true);b(-2,-3,10,2,2,12,green,true)})
 const flammes=f=>gun(orange,red,gold,f,(b,v,c)=>{b(-3,4,8,3,24,14,ink);v.fillCylinder(c,46,15,26,5,red).fillCylinder(c,46,27,28,3,steel);b(-4,2,7,4,4,15,steel);if(!f)b(-1,0,9,1,1,11,orange,true)})
 const boomerang=f=>gun(teal,navy,green,f,(b,v,c)=>{b(-3,6,9,3,24,13,ink);if(!f){for(let i=0;i<10;i++){b(-10+i,8+i,15,-9+i,9+i,17,green,true);b(9-i,8+i,15,10-i,9+i,17,green,true)}}})
 const meteores=f=>gun(navy,plum,orange,f,(b,v,c)=>{b(-4,4,8,4,24,15,ink);v.fillSphere(c,36,21,6,orange);v.fillSphere(c,36,21,4,gold,0,true);for(const y of [10,16])b(-5,y,8,5,y+1,15,red)})
 // Lot 4.
 const boulons=f=>gun(gold,amber,white,f,(b,v,c)=>{b(-3,4,9,3,24,13,ink);v.fillCylinder(c,40,15,24,6,steel);for(let i=0;i<6;i++)v.fillCylinder(c-3+(i%3)*3,37+(i>>1)%2*5,25,27,1.5,gold)})
 const aimant=f=>gun(red,berry,white,f,(b,v,c)=>{for(let a=0;a<=10;a++){const t=Math.PI*a/10;b(Math.round(Math.cos(t)*7)-1,2+Math.round(Math.sin(t)*7),8,Math.round(Math.cos(t)*7)+1,4+Math.round(Math.sin(t)*7),14,red)}b(-8,0,8,-6,3,14,white,true);b(6,0,8,8,3,14,white,true)})
 const grappe=f=>gun(orange,amber,gold,f,(b,v,c)=>{b(-7,6,8,7,24,18,orange);for(const [x,z] of [[-4,20],[0,22],[4,20]])v.fillSphere(c+x,6,z,3,ink);b(0,2,24,0,4,27,gold,true)})
 const ballons=f=>gun(sky,cobalt,white,f,(b,v,c)=>{b(-2,4,9,2,24,13,cobalt);if(!f)v.fillSphere(c,8,19,6,cobalt).fillSphere(c,8,19,5,sky);b(-1,6,24,1,7,26,white,true)})
 const ventouses=f=>gun(pink,berry,red,f,(b,v,c)=>{b(-12,26,12,12,28,14,plum);b(-1,4,11,1,30,12,steel);if(!f)v.fillCylinder(c,3,9,14,3,red);b(-12,26,14,-11,28,15,white,true);b(11,26,14,12,28,15,white,true)})
 // Clé à molette géante : longue tige d'acier, mâchoire ouverte au bout.
 function cle(frame){
  const v=createVolume(31,65,31),c=15
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,y,z,c+X,Y,Z,col,0,e)
  b(-3,44,0,3,62,8,red);b(-3,44,8,3,62,8,berry)
  b(-2,10,3,2,44,7,pale);b(-2,10,7,2,44,7,white)
  b(-8,0,1,-3,10,9,steel);b(3,0,1,8,10,9,steel);b(-3,6,1,3,10,9,steel)
  b(-2,20,8,2,24,9,gold,!!frame)
  return v.build({normals:true,pivot:[c,62,0]})
 }
 // Icône au sol commune aux armes du lot 2 : plaque colorée et petite réplique.
 function icon(body,accent){
  const v=createVolume(25,25,15),c=12
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,c+y,z,c+X,c+Y,Z,col,0,e)
  b(-6,-6,0,6,6,1,ink);b(-5,-5,1,5,5,1,accent,true)
  b(-3,-6,4,3,8,9,body);b(-1,-11,5,1,-6,8,ink);b(-1,-12,6,1,-12,7,accent,true);b(-1,6,2,1,8,6,plum)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Boule disco lancée : sphère à facettes, une couleur par facette selon l'image.
 function discoball(frame){
  const v=createVolume(19,19,19),c=9
  v.fillSphere(c,c,c,8,pale)
  for(let z=1;z<18;z+=3)for(let a=0;a<16;a++){const t=a*Math.PI/8+frame*.2,r=Math.sqrt(Math.max(0,64-(z-c)**2));v.set(c+Math.cos(t)*r,c+Math.sin(t)*r,z,[pink,mint,gold,white,cyan][(a+z+frame)%5],0,true)}
  v.fillBox(c,c,17,c,c,18,ink)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Bonus : bulle-bouclier, triple tir, turbo, sablier, aimant, pluie de pièces.
 function bonus(kind){
  const v=createVolume(23,23,27),c=11
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,c+y,z,c+X,c+Y,Z,col,0,e)
  if(kind==='bubble'){
   v.fillSphere(c,c,13,10,cyan);v.fillSphere(c,c,13,8,sky)
   b(-4,-10,16,-1,-10,19,white,true);b(-6,-9,12,-5,-9,14,white,true)
  }else if(kind==='triple'){
   for(const x of [-6,0,6]){b(x-1,-1,3,x+1,1,20,gold,true);b(x-2,-2,20,x+2,2,23,white,true)}
   b(-8,-2,2,8,2,4,ink)
  }else if(kind==='turbo'){
   for(const z of [4,11,18]){for(let i=0;i<6;i++){b(-6+i,-2,z+i,-5+i,2,z+i,green,true);b(5-i,-2,z+i,6-i,2,z+i,green,true)}}
  }else if(kind==='slow'){
   b(-7,-7,1,7,7,3,gold);b(-7,-7,23,7,7,25,gold)
   for(let z=4;z<23;z++){const r=Math.round(1+Math.abs(z-13)*.55);b(-r,-r,z,r,r,z,z<13?amber:pale,z<13)}
   for(const [x,y] of [[-7,-7],[7,-7],[-7,7],[7,7]])b(x,y,3,x,y,23,plum)
  }else if(kind==='magnet'){
   for(let a=0;a<=12;a++){const t=Math.PI*a/12,x=Math.round(Math.cos(t)*7),z=Math.round(4+Math.sin(t)*7);b(x-2,-2,z+8,x+2,2,z+10,red)}
   b(-9,-2,2,-5,2,12,red);b(5,-2,2,9,2,12,red);b(-9,-2,1,-5,2,3,white,true);b(5,-2,1,9,2,3,white,true)
  }else{
   for(const [x,y,z] of [[0,0,2],[0,0,6],[0,0,10],[-6,3,2],[6,-3,2],[5,4,6]])v.fillCylinder(c+x,c+y,z,z+3,4.5,gold).fillCylinder(c+x,c+y,z+3,z+3,2.5,amber,0,true)
  }
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Sauteur : corps rond vert pomme monté sur un gros ressort, œil unique doré.
 // Images : repos, ressort tassé (il va bondir), ressort détendu (en l'air).
 function jumper(frame){
  const v=createVolume(31,31,47),c=15
  const h=frame===1?8:frame===2?20:13
  for(let z=0;z<h;z++){const t=z/h*Math.PI*6;v.fillBox(c+Math.round(Math.cos(t)*5)-1,c+Math.round(Math.sin(t)*5)-1,z,c+Math.round(Math.cos(t)*5)+1,c+Math.round(Math.sin(t)*5)+1,z,z%4<2?pale:steel)}
  v.fillCylinder(c,c,0,1,7,ink)
  v.fillSphere(c,c,h+11,11,green)
  for(let z=h+3;z<h+7;z++)v.fillCylinder(c,c,z,z,11.2,teal)
  v.fillSphere(c,c-9,h+13,4,white);v.fillSphere(c,c-11,h+13,2,gold,0,true)
  for(const s of [-1,1])v.fillBox(c+s*10,c-2,h+16,c+s*12,c+2,h+20,ink)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Tourelle : socle vissé au sol et tête qui tourne ; l'émetteur rouge est le point faible.
 function turret(frame){
  const v=createVolume(33,33,37),c=16
  v.fillCylinder(c,c,0,4,13,ink).fillCylinder(c,c,1,3,12,steel)
  for(let a=0;a<8;a++){const t=a*Math.PI/4;v.fillBox(c+Math.round(Math.cos(t)*10),c+Math.round(Math.sin(t)*10),4,c+Math.round(Math.cos(t)*10),c+Math.round(Math.sin(t)*10),5,gold)}
  v.fillCylinder(c,c,5,18,6,navy)
  v.fillSphere(c,c,24,9,plate);v.fillBox(c-9,c-1,20,c+9,c+1,22,gold)
  v.fillBox(c-3,c-14,22,c+3,c-6,27,ink);v.fillBox(c-2,c-15,23,c+2,c-15,26,frame?white:red,0,true)
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // Puce : mini-robot insecte, pattes fines et dos rose lumineux (fragile, rapide, en nuée).
 function flea(frame){
  const v=createVolume(19,19,13),c=9
  v.fillSphere(c,c,6,5,magenta);v.fillBox(c-3,c-3,9,c+3,c+3,10,pink,0,true)
  v.fillBox(c-1,c-7,6,c+1,c-5,7,ink);v.set(c,c-7,7,mint,0,true)
  for(const s of [-1,1])for(const y of [-3,0,3]){const o=frame&&y?Math.sign(y):0;v.fillBox(c+s*5,c+y+o,1,c+s*7,c+y+o,4,ink)}
  return v.build({normals:true,pivot:[c,c,0]})
 }
 // ---------- Boss ----------
 // Le contremaître (étage 1) : ouvrier trapu à casque de chantier et marteau géant. Sa
 // lampe frontale et son voyant de poitrine sont ses points faibles. Images : marche A,
 // marche B, marteau levé (il va frapper le sol).
 function foreman(frame){
  const v=createVolume(49,45,61),c=24,d=22
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,d+y,z,c+X,d+Y,Z,col,0,e)
  const step=frame===1?4:frame===2?0:-4
  for(const s of [-1,1]){
   const o=frame===2?0:s*step
   b(s*7-4,o-4,0,s*7+4,o+5,6,ink);b(s*7-4,o-6,0,s*7+4,o-5,3,gold)
   b(s*7-3,o-3,6,s*7+3,o+3,18,steel)
  }
  // Ventre orange à bandes de danger, voyant de poitrine lumineux.
  b(-13,-9,18,13,9,40,orange);b(-12,-10,20,12,-10,38,amber)
  for(let x=-12;x<12;x+=6)b(x,-11,20,x+2,-11,24,ink)
  b(-4,-11,29,4,-11,35,ink);b(-3,-12,30,3,-12,34,mint,true)
  // Tête sous le casque : visière sombre, casque doré à lampe frontale.
  b(-7,-7,40,7,7,47,navy);b(-6,-8,42,6,-8,45,ink);b(-5,-8,43,5,-8,44,pink,true)
  for(let z=0;z<7;z++)v.fillCylinder(c,d,47+z,47+z,10-z*1.2,gold)
  b(-11,-11,47,11,11,48,amber)
  b(-2,-11,49,2,-9,52,ink);b(-1,-12,50,1,-12,51,white,true)
  // Bras gauche en pince, bras droit au marteau (levé pour frapper en image 2).
  b(-18,-5,24,-13,5,38,steel);b(-19,-9,20,-14,-3,25,ink)
  if(frame===2){
   b(13,-5,34,18,5,52,steel);b(14,-3,52,17,3,58,ink)
   b(9,-8,54,22,8,60,red);b(9,-9,56,22,-9,58,gold)
  }else{
   b(13,-5,24,18,5,38,steel);b(14,-14,22,17,-5,25,ink)
   b(9,-22,14,22,-14,26,red);b(9,-23,18,22,-23,22,gold)
  }
  return v.build({normals:true,pivot:[c,d,0]})
 }
 // Le mortier (la cour) : char trapu à chenilles turquoise, gros tube pointé vers le ciel.
 // La bouche du tube et l'œil de visée sont ses points faibles. Images : chenilles A, B, tir.
 function mortar(frame){
  const v=createVolume(57,57,49),c=28,d=28
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,d+y,z,c+X,d+Y,Z,col,0,e)
  for(const s of [-1,1]){
   b(s*16-6,-20,0,s*16+6,20,10,ink);b(s*16-5,-19,2,s*16+5,19,9,teal)
   for(let y=-20+(frame%2)*3;y<20;y+=6)b(s*16-6,y,0,s*16+6,y+1,1,plate)
  }
  b(-13,-16,10,13,16,16,navy);b(-11,-13,16,11,13,26,teal);b(-12,-14,18,12,-14,24,gold)
  for(let x=-10;x<10;x+=5)b(x,-15,18,x+2,-15,24,ink)
  // Œil de visée rose sur la caisse, tube incliné vers l'avant et le haut.
  b(-9,-15,20,-5,-15,24,pink,true)
  for(let i=0;i<16;i++){const y=-4-i*.9,z=24+i;v.fillCylinder(c,d+Math.round(y),z,z+1,5.4,i>13?ink:i%5===0?gold:steel)}
  v.fillCylinder(c,d-19,40,41,3.6,frame===2?white:orange,0,true)
  // Caisses de munitions sur le dos.
  b(-10,6,26,-2,13,32,amber);b(2,6,26,10,13,32,amber);b(-10,6,32,10,13,33,ink)
  return v.build({normals:true,pivot:[c,d,0]})
 }
 // Le fondeur (la fonderie) : fourneau ventru à deux buses, cheminée fumante. Sa fenêtre de
 // fusion et le haut de sa cheminée brillent : ce sont ses points faibles.
 function smelter(frame){
  const v=createVolume(53,49,61),c=26,d=24
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,d+y,z,c+X,d+Y,Z,col,0,e)
  const bob=frame===1?1:0
  for(const s of [-1,1]){b(s*9-5,-6,0,s*9+5,8,8,ink);b(s*9-4,-7,2,s*9+4,-7,6,gold)}
  for(let z=0;z<26;z++){const r=13+Math.sin(z/26*Math.PI)*5;v.fillCylinder(c,d,8+z+bob,8+z+bob,r,z%8===0?ink:z<4?navy:plum)}
  // Fenêtre de métal en fusion, à l'avant.
  b(-7,-18,14+bob,7,-15,26+bob,ink);b(-6,-19,15+bob,6,-19,25+bob,frame===2?white:orange,true)
  b(-4,-19,17+bob,4,-19,23+bob,gold,true)
  // Buses latérales, plus chaudes au tir.
  for(const s of [-1,1]){
   b(s*16,-6,22+bob,s*22,6,28+bob,steel);b(s*17,-16,23+bob,s*21,-6,27+bob,ink)
   b(s*17,-17,23+bob,s*21,-17,27+bob,frame===2?white:red,true)
  }
  // Dôme et cheminée.
  for(let z=0;z<6;z++)v.fillCylinder(c,d,34+z+bob,34+z+bob,14-z*2,steel)
  v.fillCylinder(c,d+4,40+bob,56+bob,4,ink);v.fillCylinder(c,d+4,56+bob,58+bob,4.5,orange,0,true)
  return v.build({normals:true,pivot:[c,d,0]})
 }
 // Le frelon (le toit) : drone de combat rayé jaune et noir à quatre rotors. Il vole haut :
 // son grand œil rose et son dard lumineux sont ses points faibles.
 function hornet(frame){
  const v=createVolume(61,49,33),c=30,d=24
  const b=(x,y,z,X,Y,Z,col,e=false)=>v.fillBox(c+x,d+y,z,c+X,d+Y,Z,col,0,e)
  // Corps en fuseau couché le long de Y, rayé tous les quatre voxels.
  for(let y=-12;y<=14;y++){
   const r=8-Math.abs(y-1)*.32,R=Math.ceil(r)
   for(let z=-R;z<=R;z++)for(let x=-R;x<=R;x++)if(x*x+z*z<=r*r)v.set(c+x,d+y,14+z,Math.floor((y+12)/4)%2?ink:gold)
  }
  b(-6,-16,10,6,-12,18,navy);v.fillSphere(c,d-15,14,4,pink,0,true);b(-1,-20,13,1,-19,15,white,0,true)
  // Dard sous la queue.
  b(-1,14,6,1,20,8,steel);b(0,21,6,0,22,7,frame?white:mint,true)
  // Bras et rotors : les pales tournent d'une image à l'autre.
  for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
   b(sx>0?6:-19,sy*9-1,16,sx>0?19:-6,sy*9+1,17,steel)
   const rx=c+sx*21,ry=d+sy*9
   v.fillCylinder(rx,ry,15,18,2.5,ink)
   for(let i=-8;i<=8;i++)v.set(rx+(frame?i:i*.7),ry+(frame?0:i*.7),19,plate)
  }
  b(-3,-6,22,3,4,24,gold)
  return v.build({normals:true,pivot:[c,d,0]})
 }
 const makers={boulons,aimant,grappe,ballons,ventouses,
  gboulons:()=>icon(gold,amber),gaimant:()=>icon(red,white),ggrappe:()=>icon(orange,gold),gballons:()=>icon(sky,cobalt),gventouses:()=>icon(pink,red),
  piratage,cle,flammes,boomerang,meteores,
  gpiratage:()=>icon(green,green),gcle:()=>icon(pale,gold),gflammes:()=>icon(orange,red),gboomerang:()=>icon(teal,green),gmeteores:()=>icon(navy,orange),
  tornade,retrecit,gravite,sonique,glu,
  gtornade:()=>icon(sky,white),gretrecit:()=>icon(teal,mint),ggravite:()=>icon(violet,magenta),gsonique:()=>icon(pale,sky),gglu:()=>icon(green,green),
  tarte,pie,bowling,bowl,popcorn,feux,canard,duck,
  gtarte:pie,gbowling:bowl,gpopcorn:popbucket,gfeux:rocket,gcanard:duck,
  chest,disco,bulles,ricochet,trounoir,gtrounoir:()=>weaponIcon('trounoir'),discoball,jumper,turret,flea,
  bubble:()=>bonus('bubble'),triple:()=>bonus('triple'),turbo:()=>bonus('turbo'),slow:()=>bonus('slow'),magnet:()=>bonus('magnet'),coins:()=>bonus('coins'),
  gdisco:()=>weaponIcon('disco'),gbulles:()=>weaponIcon('bulles'),gricochet:()=>weaponIcon('ricochet'),
  drone,walker,chrome:f=>walker(f,true),guardian,foreman,mortar,smelter,hornet,kamikaze,shield,saw,crate,barrel,blaster,confetti,petard,zappeur,scie,glace,bolt,
  heal:()=>pickup('heal'),card:()=>pickup('card'),surge:()=>pickup('surge'),
  gconfetti:()=>weaponIcon('confetti'),gpetard:()=>weaponIcon('petard'),gzappeur:()=>weaponIcon('zappeur'),
  gscie:()=>weaponIcon('scie'),gglace:()=>weaponIcon('glace')}
 const frames={boulons:2,aimant:2,grappe:2,ballons:2,ventouses:2,piratage:2,cle:2,flammes:2,boomerang:2,meteores:2,tornade:2,retrecit:2,gravite:2,sonique:2,glu:2,tarte:2,bowling:2,popcorn:2,feux:2,canard:2,trounoir:2,disco:2,bulles:2,ricochet:2,discoball:4,jumper:3,turret:2,flea:2,drone:2,walker:3,chrome:3,guardian:3,foreman:3,mortar:3,smelter:3,hornet:2,kamikaze:2,shield:3,blaster:4,confetti:2,petard:2,zappeur:2,scie:2,glace:2}
 const size={boulons:120,aimant:120,grappe:120,ballons:120,ventouses:120,gboulons:64,gaimant:64,ggrappe:64,gballons:64,gventouses:64,piratage:120,cle:120,flammes:120,boomerang:120,meteores:120,gpiratage:64,gcle:64,gflammes:64,gboomerang:64,gmeteores:64,tornade:120,retrecit:120,gravite:120,sonique:120,glu:120,gtornade:64,gretrecit:64,ggravite:64,gsonique:64,gglu:64,tarte:120,bowling:120,popcorn:120,feux:120,canard:120,pie:48,bowl:44,duck:44,
  gtarte:64,gbowling:64,gpopcorn:48,gfeux:56,gcanard:64,chest:96,trounoir:120,gtrounoir:64,disco:120,bulles:120,ricochet:120,discoball:48,jumper:96,turret:88,flea:44,
  bubble:64,triple:64,turbo:64,slow:64,magnet:64,coins:64,gdisco:64,gbulles:64,gricochet:64,
  drone:80,walker:96,chrome:96,guardian:128,foreman:124,mortar:128,smelter:124,hornet:128,crate:80,barrel:72,heal:64,card:64,surge:64,blaster:120,
  confetti:120,petard:120,zappeur:120,scie:120,glace:120,gconfetti:64,gpetard:64,gzappeur:64,gscie:64,gglace:64,bolt:32,
  kamikaze:64,shield:100,saw:56}
 const models=new Map(),cache=new Map(),stages=new Map()
 const light=makeLight([-.45,-.55,.75],.3,{ambient:1.04})
 const DIRS=16
 // Sprite d'un modèle vu sous l'angle `yaw` (0 : le robot regarde la caméra).
 // Renvoie {w,h,data,emi,ax,ay} : pixels ABGR, masque des voxels lumineux (zones critiques)
 // et ancre au sol (ax, ay). Les angles sont quantifiés ; `spread` > 1 écarte les tranches
 // (vue éclatée de Ply2D) pour l'explosion d'un robot détruit.
 function sprite(kind,yaw=0,frame=0,view=.3,spread=1){
  const n=frames[kind]||1,f=frame%n
  const q=((Math.round(yaw*DIRS/(2*Math.PI))%DIRS)+DIRS)%DIRS
  const key=kind+f+'_'+q+'_'+view+'_'+spread
  let s=cache.get(key)
  if(s)return s
  const id=kind+f
  if(!models.has(id))models.set(id,makers[kind](f))
  const vol=models.get(id),S=size[kind]
  let stage=stages.get(S)
  if(!stage)stages.set(S,stage=createStage(S,S))
  const M=rotZXY(Math.PI+q*2*Math.PI/DIRS,0,0),[x,y,z]=vol.pivot
  const off=i=>-M[i]*x-M[i+1]*y-M[i+2]*z
  stage.clear(0)
  const ay=S-6
  drawVolumeInverse(stage,vol,{M,bx:off(0),by:off(3),bz:off(6),partId:1,sliceSpread:spread,spreadZ0:off(6)},
   {originX:S/2,originY:ay,squash:view,lift:.97,light})
  applyOutlines(stage,{outlineCol:0xff2f1717,creaseDepth:5})
  s={w:S,h:S,data:new Uint32Array(stage.buf32),emi:new Uint8Array(stage.emiBuf),ax:S/2,ay}
  if(cache.size>=420)cache.delete(cache.keys().next().value)
  cache.set(key,s)
  return s
 }
 function canvas(s){
  if(s.cv)return s.cv
  const cv=s.cv=document.createElement('canvas')
  cv.width=s.w;cv.height=s.h
  cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(s.data.buffer),s.w,s.h),0,0)
  return cv
 }
 // Dessin direct dans un contexte 2D (jaquette du menu, écran titre).
 function draw(ctx,kind,x,y,scale,yaw=0,frame=0,view=.3){
  const s=sprite(kind,yaw,frame,view)
  ctx.drawImage(canvas(s),Math.round(x-s.ax*scale),Math.round(y-s.ay*scale),Math.round(s.w*scale),Math.round(s.h*scale))
 }
 // Jaquette du menu de l'arcade : couloir néon en perspective, robots voxel et arme.
 function cover(ctx,W,H,card){
  const quad=(col,...pts)=>{ctx.beginPath();for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);ctx.closePath();ctx.fillStyle=col;ctx.fill()}
  const vx=Math.round(W*(card?.47:.64)),vy=Math.round(H*.45),bw=H*.5,bh=H*.4
  const L=vx-bw/2,R=vx+bw/2,T=vy-bh/2,B=vy+bh/2
  // Plafond, murs violets, sol en damier indigo.
  quad('#2a1d5c',0,0,W,0,R,T,L,T)
  quad('#5a3f8c',0,0,L,T,L,B,0,H);quad('#4a3380',W,0,R,T,R,B,W,H)
  quad('#33296e',0,H,W,H,R,B,L,B)
  for(let k=0;k<7;k++){const t0=(k/7)**2,t1=((k+1)/7)**2
   for(let i=-7;i<7;i++){if((i+k)&1)continue
    const ya=B+(H-B)*t0,yb=B+(H-B)*t1,xa=(t)=>vx+i*(bw/7+(W/3.5-bw/7)*t),xb=(t)=>vx+(i+1)*(bw/7+(W/3.5-bw/7)*t)
    quad('#43399a',xa(t0),ya,xb(t0),ya,xb(t1),yb,xa(t1),yb)}}
  // Néons : rose à mi-hauteur, menthe au ras du sol, sur les deux murs.
  const rail=(col,y0,y1,w)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(0,y0);ctx.lineTo(L,y1);ctx.moveTo(R,y1);ctx.lineTo(W,y0);ctx.stroke()}
  rail('#ff4f9a',H*.36,vy-bh*.08,3);rail('#ff9ccc',H*.36,vy-bh*.08,1)
  rail('#54fff4',H*.9,B-2,2)
  // Dalles lumineuses du plafond.
  for(const [t,w] of [[.05,.5],[.42,.34],[.7,.24]]){const y=T*t,hw=W*w/2*(1-t*.6)
   quad('#fff6dc',vx-hw,y,vx+hw,y,vx+hw*.86,y+H*.035,vx-hw*.86,y+H*.035)}
  // Fond : porte d'ascenseur dorée, lumière menthe.
  quad('#ffc531',L,T,R,T,R,B,L,B);quad('#17172f',L+3,T+3,R-3,T+3,R-3,B,L+3,B)
  quad('#1d8a9a',vx-bw*.3,T+6,vx+bw*.3,T+6,vx+bw*.3,B,vx-bw*.3,B)
  for(let k=0;k<3;k++){const y=T+8+k*bh*.22;quad('#54fff4',vx,y,vx+bw*.12,y+bh*.12,vx+bw*.06,y+bh*.12,vx,y+bh*.06,vx-bw*.06,y+bh*.12,vx-bw*.12,y+bh*.12)}
  // Robots : chromée au fond, sentinelle au premier plan, drone en vol.
  draw(ctx,'chrome',vx+bw*.18,B,H/200,.3,0)
  draw(ctx,'walker',vx-bw*.42,B+H*.24,H/104,-.35,2)
  draw(ctx,'drone',vx+bw*.95,vy-H*.06,H/96,.6,1)
  // Tir ennemi rose qui fonce vers le joueur.
  const ox=vx-bw*.02,oy=vy+H*.1,r=H*.05
  for(const [col,k] of [['#17172f',1],['#ff4f9a',.82],['#fff6dc',.4]]){ctx.fillStyle=col;ctx.beginPath();ctx.arc(ox,oy,r*k,0,7);ctx.fill()}
  // Arme et éclair de tir doré.
  const gx=W*(card?.86:.86),gy=H+5,gs=H/(card?105:118)
  draw(ctx,'blaster',gx,gy,gs,2.84,2,.62)
  const fx=gx-22*gs,fy=gy-50*gs,g=ctx.createRadialGradient(fx,fy,0,fx,fy,22*gs)
  g.addColorStop(0,'#fffbe0');g.addColorStop(.4,'#ffd433');g.addColorStop(1,'#ff4f9a00')
  ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(fx-22*gs,fy-22*gs,44*gs,44*gs);ctx.globalCompositeOperation='source-over'
 }
 return {sprite,draw,cover,VOX}
})()
