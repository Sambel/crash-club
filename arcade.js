(()=>{
const $=s=>document.querySelector(s)
const games=[
 ['sky','SKY','BANDITS','COMBAT AÉRIEN  ·  LAGON','Sky Bandits'],
 ['foot','SUPER','STRIKE','FOOTBALL  ·  6 CONTRE 6','Super Strike'],
 ['heat','CRASH CLUB','HEAT','DÉFENSE  ·  5 VAGUES','HEAT'],
 ['miami','CRASH','CLUB','CASCADES  ·  7 CIRCUITS','Crash Club'],
 ['salon','SALON','GP','SURVIE  ·  6 PILOTES','Salon GP'],
 ['pocket','POCKET','GP','COURSE  ·  3 TOURS','Pocket GP'],
 ['raid','ROBO','RAID','TIR  ·  6 ÉTAGES','Robo Raid'],
 ['monster','MONSTER','TRUCK','FREESTYLE  ·  ARÈNE','Monster Truck'],
 ['slide','SPLASH','WORLD','TOBOGGAN  ·  8 PAYS','Splash World'],
 ['sea','SEA','BANDITS','SURVIE NAVALE  ·  LAGON CORAIL','Sea Bandits']
]
const ink='#14132e',white='#fffbe7',gold='#ffd433',pink='#ff3864'
let ctx,seed
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function poly(c,...p){
 ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
 ctx.closePath();ctx.fillStyle=c;ctx.fill()
}
function oval(x,y,w,h,c){for(let j=-h;j<=h;j++){const a=Math.round(w*Math.sqrt(1-(j/h)**2));rect(x-a,y+j,2*a+1,1,c)}}
function shine(x,y,n=3){rect(x-n,y,n*2+1,1,white);rect(x,y-n,1,n*2+1,white);rect(x-1,y-1,3,3,white)}
function ball(x,y,z){
 ctx.save();ctx.translate(x,y);ctx.scale(z,z)
 oval(0,0,18,18,ink);oval(0,0,16,16,'#a4a1db');oval(-1,-3,15,13,white)
 poly(ink,-8,-4,-1,-8,5,-3,3,4,-5,4)
 poly(ink,-13,-10,-6,-15,-6,-12,-12,-8)
 poly(ink,4,-15,11,-12,13,-8,8,-9)
 poly(ink,10,1,16,-2,15,7,10,10,8,7)
 poly(ink,-17,-3,-12,1,-12,6,-16,7)
 poly(ink,-8,11,-2,11,2,16,-8,15)
 for(const [a,b,c,d] of [[-12,-9,-6,-3],[9,-10,3,-4],[9,6,2,2],[-4,3,-5,12],[-12,3,-6,0]]){
  ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()
 }
 ctx.restore()
}
// Hand-drawn striker, in local pixel coordinates. Rear leg, torso, face, near boot.
function striker(){
 const skin='#ffae68',lit='#ffdb90',shadow='#cf5543',mid='#ee784a',blue='#1871fa',deep='#2533a4',aqua='#60ecff'
 // flying back leg and studs
 poly(ink,59,79,79,88,97,96,113,88,120,87,127,99,124,104,108,109,91,117,82,117,60,106,46,99)
 poly(shadow,57,90,74,89,91,99,84,112,59,101)
 poly(skin,67,91,76,92,90,99,86,104,75,102)
 poly(blue,94,99,111,92,116,102,92,114,86,113)
 poly(aqua,96,99,109,94,109,97,94,104)
 poly(white,89,108,95,98,98,99,92,111)
 poly(gold,111,92,117,89,124,98,114,102)
 rect(117,96,5,3,'#ec6925')
 // back arm and hand
 poly(ink,68,57,83,56,95,66,103,63,109,65,112,69,110,76,104,80,95,78,83,76,69,68)
 poly(shadow,81,60,96,70,102,65,108,68,107,74,102,76,91,74,81,72)
 poly(lit,83,62,95,68,102,65,107,67,102,70,96,71)
 poly(deep,69,56,80,55,92,62,85,76,69,72)
 poly(blue,72,56,82,56,91,62,86,67,75,63)
 poly(white,89,61,92,63,85,76,82,74)
 // jersey, folded shoulder and left fist
 poly(ink,31,58,47,51,70,50,82,61,75,86,59,100,29,87,35,75,23,70,19,75,12,76,6,71,7,62,16,59,23,61)
 poly(shadow,10,64,16,62,23,64,31,60,34,69,22,67,16,73,10,70)
 poly(lit,10,64,16,62,23,64,28,61,27,65,19,67,15,65,10,67)
 poly(deep,27,62,47,54,67,53,78,63,73,85,56,94,33,86,42,73,34,74)
 poly(blue,29,62,46,54,64,56,75,66,65,82,44,86,54,79,40,81,45,68,38,70,40,62)
 poly(aqua,29,62,43,55,49,56,38,61,34,66)
 poly(white,26,63,30,61,35,72,31,70)
 poly(white,45,54,68,53,62,65,54,63)
 poly(shadow,50,54,67,53,61,62,56,60)
 for(const [x,y,w,h] of [[52,68,3,10],[50,69,2,2],[57,68,8,2],[57,76,8,2],[57,70,2,6],[63,70,2,6]])rect(x,y,w,h,white)
 // shorts
 poly(ink,32,81,55,89,74,82,85,94,74,107,58,103,43,111,22,96)
 poly('#433e89',35,85,54,92,71,86,80,94,73,102,57,98,42,106,29,94)
 poly('#292556',54,92,70,87,72,92,64,94,68,99,52,97,40,104)
 poly(white,74,88,81,94,74,104,71,102,78,94)
 // huge windswept hair, ears and jaw
 poly(ink,29,38,20,34,28,31,15,22,28,22,19,9,38,15,33,4,50,10,57,1,62,8,80,5,76,11,92,13,88,19,98,24,91,29,94,35,88,39,86,50,80,57,65,61,45,56,38,51,32,50,27,45)
 poly('#34305f',27,17,45,22,40,12,52,16,57,7,60,14,76,9,71,16,87,16,81,20,92,24,81,25,72,21,59,24,49,21,40,28,25,25,34,24)
 poly('#65589d',29,18,44,20,37,22,48,20,44,15,53,18,57,10,59,17,68,14,65,18,78,17,73,20,53,20,48,23,38,24)
 poly(shadow,32,39,39,39,44,45,47,33,58,32,69,26,76,32,81,28,86,36,84,49,78,55,64,58,48,53,40,48,34,48,30,44)
 poly(skin,47,42,54,33,66,31,69,27,76,34,81,29,85,36,83,48,77,54,63,54,50,50)
 poly(lit,52,42,60,35,64,35,67,43,76,46,81,39,82,48,76,52,63,52,53,48)
 rect(33,40,6,4,skin);rect(36,43,4,3,mid)
 // game face
 poly(white,54,37,66,40,66,46,58,45,54,42)
 poly(white,75,39,84,35,82,44,76,45)
 rect(61,38,5,8,ink);rect(78,37,4,7,ink);rect(62,40,2,2,white);rect(79,39,2,2,white)
 poly(ink,50,32,60,35,68,39,67,42,55,37)
 poly(ink,74,39,86,31,85,35,75,42)
 rect(71,44,3,2,shadow);rect(66,49,10,2,ink);rect(75,48,3,2,ink)
 // raised knee, shin, sock and foreshortened shoe
 poly(ink,32,84,47,81,58,83,67,91,81,83,96,73,109,74,117,82,113,93,96,101,70,115,53,111,42,105,30,98)
 poly(shadow,37,87,51,84,58,86,67,95,78,90,84,102,68,111,56,108,44,102,33,95)
 poly(skin,37,88,52,85,59,89,66,94,61,102,49,100,36,94)
 poly(lit,40,88,53,85,59,89,50,88,43,91)
 poly(deep,64,94,96,76,103,91,70,110,62,106)
 poly(blue,65,94,95,77,98,86,70,103,63,102)
 poly(aqua,65,94,91,79,91,83,67,97)
 poly(white,68,92,73,89,81,104,76,107)
 poly(white,75,88,77,87,85,102,83,103)
 poly(ink,91,77,101,67,113,65,123,71,124,80,119,87,109,91,100,98,94,96,88,87)
 poly('#e65924',93,79,103,70,113,68,120,72,121,79,116,85,100,94,92,88)
 poly(gold,93,77,105,69,114,69,120,73,115,79,97,88,92,84)
 poly(white,95,76,106,69,114,69,107,72,98,79)
 for(let i=0;i<3;i++){rect(96+4*i,80-i*2,3,4,ink);rect(103+i*6,91-i*3,3,3,ink)}
}
function skyline(night){
 for(let layer=0;layer<2;layer++){
  for(let x=-270;x<350;){
   const w=4+~~(r()*15),y=51+layer*11+~~(r()*29),c=night?['#403388','#202056'][layer]:['#aa578a','#643f88'][layer]
   rect(x,y,w,106-y,c);rect(x+3,y-3,w/2,4,c);rect(x+4,y-8,1,8,c)
   for(let j=2;j<w-1;j+=3)for(let k=y+2;k<90;k+=5)if(r()<.5)rect(x+j,k,2,2,r()<.5?'#ffcd75':'#ee7294')
   x+=w+1
  }
 }
}
function stadium(){
 const sky=ctx.createLinearGradient(0,0,0,86)
 ;['#4946b1','#bf64bb','#ff8986','#ffc467','#fff2ac'].forEach((c,i)=>sky.addColorStop(i/4,c))
 rect(-300,-100,750,300,sky)
 oval(101,58,31,31,'#ffec93')
 for(let j=0;j<68;j++){
  const x=r()*520-240,y=r()*65,w=6+r()*32
  rect(x,y,w,2,'#ffaca2');rect(x+4,y-2,w*.6,2,'#ff8b9b')
  rect(x-6,y+2,w,1,'#ffdf9a')
 }
 skyline(false)
 for(let i=-275;i<320;i+=100){
  const y=22+r()*24
  rect(i,y,4,58,ink);rect(i-9,y,23,14,'#5d4075')
  for(let a=-7;a<13;a+=4)for(let b=2;b<12;b+=4)rect(i+a,y+b,3,3,white)
  shine(i-2,Math.round(y+3),5)
 }
 for(let x=-280;x<322;x++){
  const y=86-~~(Math.abs(x-55)*.155)
  rect(x,y,1,124-y,'#272254');rect(x,y,1,2,'#ffbb7d');rect(x,y+5,1,2,'#a55495')
  for(let j=0;j<12;j++)rect(x,y+9+r()*(104-y),1+r()*2,2,['#ffac69','#663f9b','#fa6c82','#30295e','#b577b5','#ffe6ab'][~~(r()*6)])
 }
 rect(-300,111,670,8,'#202354')
 for(let x=-290;x<350;x+=27){rect(x,112,25,5,Math.abs(x%2)?'#3285d3':'#ec3861');rect(x+3,114,16,1,white)}
 rect(-300,119,680,120,'#26c982')
 for(let x=-270;x<310;x+=44)poly('#36dc86',x,119,x+20,119,x*1.6+33,225,x*1.6,225)
 rect(-300,125,670,2,'#d4ffba')
 for(let i=0;i<700;i++)rect(r()*550-240,120+r()*39,1+r()*5,1,r()<.5?'#1fa673':'#80ef74')
 oval(61,134,52,4,'#277378')
 for(let i=0;i<70;i++){
  const x=r()*420-200,y=r()*130
  poly([pink,white,gold,aquaBlue][i%4],x,y,x+2,y-1,x+1,y+3,x-1,y+4)
 }
}
const aquaBlue='#40eafd'
function car(type,color,x,y,a,scale,side=0){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
 drawCar(ctx,{type,color,a,player:type==='vault',roll:0,side})
 ctx.restore()
}
function driving(id){
 const city=id<3
 rect(-300,-100,720,360,['','#422776','#ff936e','#ffbb64','#34b8cc'][id])
 if(city){
  oval(106,25,21,21,'#ffd472');skyline(id===1)
  poly('#323055',-330,48,360,87,360,202,-330,200)
  for(let x=-250;x<320;x+=41)rect(x,91+x*.06,21,3,white)
  for(let i=0;i<65;i++)rect(r()*500-260,r()*93+55,8+r()*27,1,i%3===0?'#ffa543':'#634777')
  if(id===1){
   car('police','#28335c',135,68,-3.3,1.3,1)
   car('police','#28335c',-42,81,-3.32,1.65,-1)
   for(let k=0;k<22;k++){const x=76+r()*65,y=48+r()*75;rect(x,y,9,5,ink);rect(x+1,y+1,7,3,'#32da78');rect(x+4,y+1,2,3,white)}
   car('vault','#788699',52,104,-2.84,2.06)
  }else{
   for(let z=0;z<80;z++){
    const x=r()*85+60,y=115-r()*100
    oval(x,y,2+~~(r()*12),2+~~(r()*10),['#f82d45','#ff6726','#ffb416','#fff45e'][~~(r()*4)])
   }
   car('sport','#ff2939',44,105,-2.77,2.33)
  }
 }else{
  for(let x=-285;x<320;x+=28){
   rect(x,0,3,152,'#35234632')
   rect(x+1,r()*110,26,2,'#35234632')
   for(let k=0;k<3;k++){
    const y=5+r()*40
    rect(x,y,21,19,ink);rect(x+2,y+2,17,15,[gold,pink,'#3673eb','#2adec9'][~~(r()*4)])
   }
  }
  if(id===4){
   // Desktop racer on the bedroom cutting mat.
   for(let x=-270;x<320;x+=14)rect(x,49,1,105,'#d7f0ff52')
   for(let y=52;y<180;y+=14)rect(-270,y,600,1,'#d7f0ff52')
   ctx.save();ctx.translate(98,45);ctx.rotate(.31)
   for(const [w,h,col] of [[43,22,ink],[40,19,'#9b93bf'],[40,14,white]]){
    oval(-w*.6,0,h,h,col);oval(w*.6,0,h,h,col);rect(-w*.6,-h,w*1.2,h*2,col)
   }
   rect(-31,-3,17,6,ink);rect(-26,-8,6,16,ink)
   for(let i=0;i<4;i++){const x=23+9*Math.sin(i*1.57),y=8*Math.cos(i*1.57);oval(x,y,5,5,ink);oval(x,y,3,3,[aquaBlue,pink,gold,'#9045dc'][i])}
   ctx.restore()
   car('sport','#ffca21',46,122,2.26,2.37)
   return
  }
  ctx.save();ctx.rotate(-.27)
  for(let i=0;i<3;i++)rect(-360,58+4*i,740,81-8*i,[ink,white,id===3?'#fb612f':'#474161'][i])
  for(let x=-320;x<350;x+=34)rect(x,97,18,2,white)
  ctx.restore()
  car('sport',id===3?'#fe3c54':'#fcbf22',76,84,2.72,1.92)
  car('sport',id===3?'#25ecdf':'#257af6',13,126,2.73,2)
  for(let i=0;i<7;i++)for(let j=0;j<3;j++)rect(108+i*6,10+j*6+(i>3?3:0),6,6,(i+j)%2?white:ink)
 }
}
function paint(canvas,id,card=false){
 const ratio=canvas.clientWidth/canvas.clientHeight,narrow=ratio<1.6
 const H=card?132:narrow?197:147,W=Math.round(H*ratio)
 canvas.width=W;canvas.height=H
 ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;seed=829
 if(id===0){Lagoon.cover(ctx,W,H,card);return}
 if(games[id][0]==='sea'){createOcean(canvas).jacket(card);return}
 if(id===8){
  slideDecor(ctx,W,H,0,0,80)
  const x=W*(card?.5:narrow?.55:.73)
  for(let y=0;y<H;y++){
   const u=x+35*Math.sin((y-H*.5)/42)
   rect(u-47,y,94,1,ink);rect(u-45,y,90,1,y%34<17?pink:gold)
   rect(u-39,y,78,1,white);rect(u-36,y,72,1,'#0898db');rect(u-27,y,54,1,'#27e4f1')
  }
  slideRider(ctx,x,H*.49,card?1.9:2.55,-.58,1,.8,false)
  slideCan(ctx,x+44,27,1.52,.48);shine(x-45,38);return
 }
 if(id===7){
   rect(0,0,W,H,'#211943')
   for(let j=0;j<6;j++)for(let i=0;i<W;i+=6){
     const y=j*8+9
     rect(i,y,4,6,[pink,'#a497ff',gold,'#2bc6af',white][Math.floor(r()*5)])
     rect(i+1,y-3,3,3,'#ffb17a')
   }
   rect(0,55,W,18,'#44457a')
   for(let x=0;x<W;x+=20)poly(gold,x,71,x+10,58,x+20,71,x+14,71,x+10,66,x+6,71)
   rect(0,73,W,H,'#c16439')
   const u=Math.round(W*(card?.5:narrow?.53:.73))
   for(let i=0;i<126;i++)rect(r()*W,75+r()*H*.6,5,1,'#ffab60')
   for(let i=0;i<26;i++)oval(u-32+r()*89,102+r()*29,4+r()*12,6,r()<.5?'#ff8b21':gold)
   ctx.save();ctx.translate(u,95);ctx.scale(1.82,1.82)
   drawCar(ctx,{type:'monster',color:'#b8ee22',a:2.73,pitch:.43,roll:0,noShadow:true})
   ctx.restore();return
 }
 if(id===6){Robots.cover(ctx,W,H,card);return}
 id--
 ctx.translate(Math.round(W*(card?.5:narrow?.58:.71)-63),card?-3:0)
 if(narrow&&!card&&id){rect(-330,128,760,85,'#252044')}
 if(narrow&&!card&&!id){ctx.translate(-1,4);ctx.scale(.93,.93)}
 if(id)driving(id)
 else{
  stadium()
  if(card){ctx.translate(-9,2);ctx.scale(1.09,1.09)}
  striker()
  poly('#ffed87',69,70,144,42,141,61);poly(white,91,65,133,44,131,55)
  ball(142,46,1.22);shine(124,29,5);shine(158,65,4)
 }
}
let selected=0
const boxes=games.map((game,i)=>{
 const btn=document.createElement('button')
 btn.className='box'
 btn.innerHTML='<span class="cover"><canvas></canvas></span><span class="spine"></span>'
 btn.lastChild.textContent=game[4]
 btn.onclick=()=>{
  if(i===selected){$('#play').click();return}
  select(i)
  if($('#show').getBoundingClientRect().top<0)$('#show').scrollIntoView({block:'start',behavior:'smooth'})
 }
 $('#library').append(btn);return btn
})
function select(i,step=i-selected){
 if(step)MenuSound.play('game',step)
 selected=i
 const [hash,a,b,tag]=games[i]
 $('#bill h1 span').textContent=a;$('#bill h1 span+span').textContent=b
 $('.kicker span').textContent=tag;$('.kicker b').hidden=hash!=='sea'
 $('#play').href='#'+hash
 boxes.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 paint($('#scene'),i)
}
function showSound(){
 $('#waves').style.opacity=MenuSound.enabled?1:.15
 $('#sfx').setAttribute('aria-pressed',String(MenuSound.enabled))
}
showSound()
$('#sfx').onclick=()=>{MenuSound.toggle();showSound()}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=async()=>{
 const exit=!!document.fullscreenElement
 try{
  if(exit)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
  MenuSound.play('toggle',exit?-1:1)
 }catch{MenuSound.play('error')}
}
onkeydown=e=>{
 if(['ArrowRight','ArrowLeft'].includes(e.code)){
  const step=e.code==='ArrowRight'?1:-1
  e.preventDefault();select((selected+step+games.length)%games.length,step)
  boxes[selected].focus({preventScroll:true})
 }else if(e.key==='Enter'&&e.target===document.body)$('#play').click()
}
select(0)
const resize=new ResizeObserver(()=>{paint($('#scene'),selected);boxes.forEach((b,i)=>paint(b.querySelector('canvas'),i,true))})
resize.observe($('#show'));resize.observe($('#library'))
})()
