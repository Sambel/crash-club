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
  magenta=rgb(0xe8388f),berry=rgb(0x8e2470),cobalt=rgb(0x1f6bf2),sky=rgb(0x5aa8ff),orange=rgb(0xff8a1f)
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
 const makers={drone,walker,chrome:f=>walker(f,true),guardian,crate,barrel,blaster,heal:()=>pickup('heal'),card:()=>pickup('card'),surge:()=>pickup('surge')}
 const frames={drone:2,walker:3,chrome:3,guardian:3,blaster:4}
 const size={drone:80,walker:96,chrome:96,guardian:128,crate:80,barrel:72,heal:64,card:64,surge:64,blaster:120}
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
