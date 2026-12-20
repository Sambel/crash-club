// The water passes between the floor and the rafters of each dollhouse.
// Cache the two pixel layers separately so the rider can pass under both gates.
function slideHouse(c,x,y,k,zone,front){
 const layers=slideHouse.layers??=new Map()
 const key=zone*2+Number(front)
 if(!layers.has(key)){
  const cv=document.createElement('canvas')
  cv.width=352;cv.height=232
  const g=cv.getContext('2d')
  g.translate(176,116)
  paintSlideRoom(g,zone,front)
  layers.set(key,cv)
 }
 c.save()
 c.imageSmoothingEnabled=false
 c.drawImage(layers.get(key),Math.round(x-176*k),Math.round(y-116*k),Math.round(352*k),Math.round(232*k))
 c.restore()
}

function paintSlideRoom(c,zone,front){
 const ink='#222141',cream='#fff5cf',sun='#ffce4d',sky='#6fddeb',shade='#301d534f'
 const [roof,lit,dark,wall,wood,accent]=[
  ['#eb5137','#ff9460','#992c41','#fff2c9','#e7b577','#137bae'],
  ['#158c96','#60d8bf','#185269','#ffda7c','#da925a','#bf354a'],
  ['#90412d','#fff8e9','#512d40','#edb376','#b56b4a','#bf3442'],
  ['#50408c','#8975d2','#292141','#ffb0ac','#b5758b','#e43565'],
  ['#d6812c','#ffe064','#88422f','#a8f3c7','#db9455','#039e8f'],
  ['#ac3442','#ff8854','#723046','#ffd573','#d08141','#01baa1'],
  ['#237288','#95ffff','#184067','#a9d8fa','#958ad1','#fc5b63'],
  ['#258859','#bdeb54','#154757','#ffb632','#f48948','#059794']
 ][zone]
 const b=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const block=(x,y,w,h,top,face,d=4)=>{
  b(x-1,y-1,w+2,h+d+2,ink);b(x,y,w,h+d,face);b(x,y,w,h,top)
  b(x+1,y,w-2,1,'#ffffff77');b(x+w-3,y+1,3,h+d-1,'#24173928')
 }
 function pot(x,y){
  b(x-9,y,23,4,shade)
  block(x-6,y-9,12,4,'#813541','#cc5036',7);b(x-8,y-7,16,3,'#ff9348')
  for(const s of [-1,1]){
   b(x-2,y-21,5,14,'#14634e')
   for(let j=0;j<3;j++){
    const u=x+s*(4+j*3),v=y-23+j*5
    b(u-4,v,8,6,'#158861');b(u-3,v-2,6,4,'#80d741')
   }
  }
  b(x-3,y-26,6,6,'#d7f358');b(x-1,y-25,2,4,cream)
 }
 function windowPane(x,y){
  block(x,y,34,22,ink,wood,2)
  b(x+2,y+2,30,17,zone===3?'#ffc169':sky)
  b(x+3,y+3,28,5,zone===3?'#ff8b65':'#37a4cd')
  for(let i=0;i<5;i++)b(x+6+2*i,y+15-2*i,4,2,'#ffffff80')
  b(x+15,y+1,3,19,ink);b(x,y+9,34,2,ink)
  for(const u of [x-4,x+31]){
   b(u,y,7,21,accent);b(u+2,y,2,21,'#ffffff62');b(u,y+13,7,3,sun)
  }
  block(x-5,y+20,44,2,cream,wood,2)
 }
 if(!front){
  b(-154,-85,322,193,'#16264863');b(-145,-69,320,180,'#1626483d')
  block(-159,-93,318,182,wood,dark,8)
  for(let j=0;j<18;j++){
   const v=-90+j*10
   b(-158,v,316,1,'#8335496b')
   for(let u=-154+j%2*18;u<152;u+=38){
    b(u,v,1,10,'#8335496b');b(u+2,v+2,18,1,'#fffada56')
   }
  }
  for(const side of [-1,1]){
   const u=side*120
   block(u-34,-93,68,31,wall,dark,3)
   windowPane(u-17,-89)
   b(u-34,-58,68,6,shade)
   b(u-26,-26,52,77,accent);b(u-24,-24,48,73,cream);b(u-22,-22,44,69,accent)
   for(let n=-18;n<=18;n+=6){
    b(u+n,-29,3,4,cream);b(u+n,50,3,4,cream)
   }
   for(let n=0;n<8;n++)b(u-16+n*4,11-Math.abs(4-n)*3,4,4+Math.abs(4-n)*6,'#fff1c14d')
  }
  // Sofa, striped cushions, little coffee table and a startled house cat.
  b(-145,0,45,46,shade)
  block(-147,-12,39,48,cream,wood)
  block(-147,-15,11,50,accent,dark,6)
  for(const v of [-10,12])block(-133,v,23,18,wall,wood,2)
  for(const v of [-18,27])block(-147,v,41,7,accent,dark)
  b(-134,-7,11,11,sun);b(-131,-7,3,11,cream)
  block(-136,-49,26,16,cream,dark,5)
  b(-127,-47,8,7,roof);b(-119,-45,3,4,roof);b(-126,-48,6,2,ink)
  c.save();c.translate(21,-18)
  b(-140,60,25,4,shade);b(-141,53,9,4,ink);b(-144,47,4,9,ink)
  block(-135,45,15,12,cream,wood,3)
  for(const x of [-135,-124]){
   b(x,41,4,5,ink);b(x+1,42,2,4,'#f89897');b(x+1,49,3,4,ink)
  }
  b(-129,54,3,2,'#dd5246');b(-111,37,3,8,sun);b(-111,47,3,3,sun)
  c.restore()
  // Kitchen counter, hob, pans, fruit, and checkerboard tablecloth.
  block(120,-52,26,68,cream,accent,7)
  for(const v of [-45,-29]){
   block(124,v,17,11,ink,dark,1);b(127,v+2,11,6,'#7186a1');b(115,v+5,10,3,ink)
  }
  b(123,-9,19,14,ink);b(125,-7,15,10,sky);b(131,-12,4,9,cream)
  block(99,28,41,24,cream,dark,7)
  for(let j=0;j<4;j++)for(let i=j%2;i<6;i+=2)b(101+i*6,28+j*6,6,6,'#fa565c')
  block(113,32,14,9,cream,wood,2);b(115,29,6,7,sun);b(121,31,5,6,'#ee4630');b(122,28,3,3,'#289344')
  pot(103,-30);pot(-146,-36)
  return
 }
 // A cutaway roof on either side keeps the entire chute visible.
 for(const s of [-1,1]){
  const x=s*154
  block(x-6,-95,12,184,lit,dark,6)
  for(let i=0;i<21;i++)b(x-5,-92+i*8,10,2,roof)
  if(zone===2)b(x-5,-91,3,168,'#bde7ff')
  block(s*122-36,61,72,29,wall,dark,6)
  windowPane(s*122-17,65)
  for(const v of [-103,53]){
   const u=s*124-41
   block(u,v,82,13,roof,dark,5)
   for(let i=0;i<10;i++){
    b(u+2+i*8,v+1,6,10,lit);b(u+2+i*8,v+5,6,6,roof)
    b(u+1+i*8,v+10,7,3,dark)
   }
   b(u,v-2,82,3,lit)
   if(zone===2)for(let i=0;i<10;i++)b(u+8*i,v,7,5+(i*7)%6,lit)
  }
 }
 for(const v of [-90,68]){
  b(-92,v+8,184,8,shade)
  block(-97,v-6,194,6,lit,dark,4)
  b(-96,v-3,192,3,roof)
  for(const s of [-1,1]){
   const u=s*90
   block(u-6,v-8,12,13,wall,dark,7)
   b(u-6,v+2,12,2,sun)
   if(zone===3){
    b(s*76-1,v+2,2,7,ink);block(s*76-5,v+8,10,12,'#f34363',ink,2)
    b(s*76-3,v+9,3,10,'#ffbf68')
   }
  }
  if(zone!==3)for(let i=0;i<13;i++){
   const u=-72+i*12,col=[cream,accent,sun][i%3]
   for(let j=0;j<4;j++)b(u-4+j,v+4+j*2,8-j*2,2,col)
  }
 }
}

// Two tiled roof panels peel apart to reveal the room as the duck arrives.
function slideRoof(c,x,y,zone,open){
 if(open>=1)return
 const [dark,tile,light]=[['#993144','#ed5137','#ff9965'],['#185269','#1596a0','#67ddd0'],['#532537','#9c533e','#fffcee'],['#342050','#604497','#b595ed'],['#914028','#ec8933','#ffe077'],['#723046','#ac3442','#ff8854'],['#184067','#237288','#95ffff'],['#154757','#258859','#bdeb54']][zone]
 const edge='#291f43'
 for(const side of [-1,1]){
  c.save();c.translate(x+side*Math.round(open*151),y);c.scale(side,1)
  c.globalAlpha=1-open**3
  const b=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  b(-1,-101,166,178,edge);b(1,-99,162,171,dark)
  for(let i=0;i<12;i++){
   const v=-98+i*14
   b(1,v,161,12,tile)
   for(let j=0;j<10;j++){
    b(j*16+1,v,14,3,light);b(j*16+1,v+4,2,7,dark)
    b(j*16+4,v+10,11,2,dark)
   }
  }
  b(0,-102,6,175,light);b(6,-102,3,175,dark)
  b(65,-37,41,33,edge);b(68,-34,35,27,'#fff2bb')
  b(71,-32,29,23,'#2482bc');b(71,-32,29,14,'#73deff')
  b(84,-33,3,25,'#fff2bb');b(70,-21,31,3,'#fff2bb')
  if(side===1){
   b(108,-92,25,38,edge);b(111,-89,19,32,'#d85c42')
   b(106,-93,29,10,edge);b(108,-92,25,5,'#ffb363')
   b(112,-92,17,3,edge)
  }
  c.restore()
 }
}
