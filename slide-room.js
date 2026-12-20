// Walkable cutaway. All collision coordinates refer to the furniture's feet.
function slideRoom(c,zone,t){
 const rooms=slideRoom.rooms??=new Map()
 if(!rooms.has(zone)){
  const cv=document.createElement('canvas')
  cv.width=320;cv.height=240
  paintSlideInterior(cv.getContext('2d'),zone)
  rooms.set(zone,cv)
 }
 c.drawImage(rooms.get(zone),0,0)
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
 // The arrow is above the door, leaving the threshold clear for the player.
 for(let j=0;j<5;j++)box(159-j*2,8+j*2+Math.sin(t*4)*2,2+j*4,2,'#fff686')
 box(157,17+Math.sin(t*4)*2,6,6,'#fff686')
 for(let j=0;j<5;j++){
  const y=(t*12+j*4)%20
  box(235+Math.sin(y*.35+j)*3,49-y,4,3,'#fffde0aa')
 }
 // A ginger kitten perched on the sofa, with a flicking tail.
 for(let i=0;i<7;i++)box(48+i*2,94+Math.sin(i*.65+t*5)*3,3,4,i>4?'#fff5cd':'#ed8731')
 for(const x of [38,49])box(x,84,5,Math.sin(t*3)>.91?1:4,'#251935')
}

function paintSlideInterior(c,zone){
 const [edge,wall,wood,plank,cloth,cushion,accent,view]=[
  ['#1e5082','#fff0bc','#d48650','#ffbd76','#277bcc','#6cdeec','#f64a3b','#48bce7'],
  ['#90412c','#ffc765','#c77143','#f2a953','#14787d','#61d9c5','#d52c51','#ff9951'],
  ['#5b3738','#ebae70','#95513a','#c58252','#b52b48','#f36b51','#28716c','#97d4ff'],
  ['#3b2467','#dc99b9','#77436d','#b16c87','#692e98','#bf72dc','#fe415f','#543396'],
  ['#115f65','#9de1b6','#b4643e','#efab56','#019b85','#76e693','#f84d54','#1acddd'],
  ['#773148','#fff296','#be6a3b','#f4ac52','#01a691','#67f6db','#ec4056','#f38a4a'],
  ['#272254','#b7e7fe','#766594','#9996c6','#3166b6','#76e4ec','#fc5262','#343a89'],
  ['#19575d','#fff286','#bc6240','#f19e59','#039873','#adeb43','#eb395d','#26c3a0']
 ][zone]
 const ink='#221936',cream='#fff5cf',yellow='#ffd459',shadow='#34174240'
 const b=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const block=(x,y,w,h,d,top,face)=>{
  b(x-1,y-1,w+2,h+d+2,ink);b(x,y,w,h+d,face);b(x,y,w,h,top)
  b(x,y,w,1,'#ffffff8c');b(x+w-3,y+1,3,h+d-1,'#33204624')
 }
 const rug=(x,y,w,h,col)=>{
  b(x,y,w,h,col);b(x+2,y+2,w-4,h-4,cream);b(x+4,y+4,w-8,h-8,col)
  for(let i=0;i<w;i+=4){b(x+i,y-2,2,2,cream);b(x+i,y+h,2,2,cream)}
  for(let j=0;j<7;j++){
   const k=Math.abs(j-3)
   b(x+w/2-14+4*k,y+h/2-10+j*3,28-8*k,3,'#fff2c947')
  }
 }
 b(0,0,320,240,ink);b(5,5,310,230,wood)
 for(let row=0;row<20;row++)for(let i=-1;i<10;i++){
  const x=i*36+row%2*18,y=36+row*10
  b(x,y,35,9,plank);b(x,y,35,1,'#ffffff41');b(x+4,y+4,10+row%5,1,'#75395324')
  if((i*3+row)%5===0)b(x,y,35,9,'#ffec982e')
 }
 b(0,0,320,43,wall);b(0,38,320,5,edge);b(0,43,320,5,shadow)
 for(let j=0;j<2;j++){
  const x=j*310
  block(x,0,10,226,11,edge,ink)
  block(j*182,222,138,7,10,edge,ink)
  block(j*182,0,138,4,3,edge,ink)
 }
 // Passing landscape glimpsed through the sash windows.
 for(const x of [42,231]){
  block(x,9,47,24,4,ink,wood)
  b(x+2,11,43,20,view)
  b(x+8,13,6,6,yellow)
  for(let i=0;i<10;i++){
   const h=3+((i*7+zone*3)%11)
   b(x+2+i*4,31-h,5,h,zone===3?ink:zone===2?cream:'#278c97')
   if(zone===3)b(x+3+i*4,32-h,2,2,yellow)
  }
  b(x+21,10,3,22,cream);b(x+2,21,43,2,cream)
  for(const u of [x-5,x+43]){
   b(u,7,9,28,accent);b(u+2,7,2,28,'#ffffff60');b(u,22,9,3,yellow)
  }
  block(x-6,32,59,3,2,cream,wood)
 }
 // Door and runner.
 block(135,0,50,40,4,edge,wood)
 b(139,0,42,41,ink);b(143,2,34,38,'#1799cb')
 for(let i=0;i<8;i++)b(144+(i*7)%23,3+5*i,9,2,'#85fff4')
 b(139,37,42,5,cream)
 rug(141,48,38,19,accent);rug(141,204,38,16,accent)
 for(const x of [117,196]){
  block(x,13,7,12,2,ink,edge);b(x-2,10,11,10,yellow);b(x,12,7,6,cream)
 }
 // Lounge and kitten.
 rug(19,68,124,91,cloth)
 b(25,82,70,51,shadow)
 block(25,72,64,43,13,cloth,edge)
 block(25,59,64,17,14,cushion,cloth)
 for(let j=0;j<2;j++)block(34+24*j,83,23,26,8,cushion,cloth)
 for(const u of [24,80])block(u,76,10,37,11,cloth,edge)
 block(60,77,14,13,3,yellow,wood);b(64,78,3,11,cream)
 block(38,87,16,11,3,'#ef8936',wood)
 block(36,78,18,12,2,'#ffb84e','#f27924')
 for(const u of [36,49]){b(u,74,5,5,ink);b(u+1,75,3,5,'#ff9078')}
 b(43,87,5,3,cream);b(44,86,3,2,accent)
 // Coffee table with a magazine and a mug.
 b(105,119,42,25,shadow)
 for(const x of [108,135])b(x,127,5,15,edge)
 block(105,102,38,29,5,cream,wood)
 b(108,105,14,18,accent);b(109,107,12,5,yellow);b(109,117,10,2,cream)
 b(128,115,8,7,cloth);b(136,116,3,4,cloth);b(129,114,6,3,ink)
 // Kitchen with boiling saucepan, sink, cabinets, tea towel.
 b(222,66,78,31,shadow)
 block(222,46,73,23,24,cream,cloth)
 for(let j=0;j<3;j++){
  const x=224+24*j
  b(x,71,20,19,cushion);b(x+6,73,8,2,edge)
 }
 b(225,49,22,17,ink);b(228,53,16,10,'#97b0cd');b(230,52,12,6,ink)
 b(232,53,8,4,'#56dcff');b(243,55,9,3,ink);b(229,61,14,2,cream)
 b(267,49,24,17,edge);b(269,51,20,13,'#6bcfee');b(275,45,5,10,cream)
 b(249,67,13,17,accent);b(249,79,13,3,cream)
 // Picnic table, dishes and fruit.
 rug(203,138,83,60,accent)
 b(216,158,66,34,shadow)
 for(const x of [215,268])b(x,171,6,17,edge)
 block(212,138,65,37,5,cream,wood)
 for(let i=0;i<8;i++)for(let j=0;j<6;j++)if((i+j)%2)b(212+8*i,138+6*j,8,6,'#ff6962')
 for(const x of [217,257]){
  block(x,149,14,12,2,cream,wood);b(x+3,151,8,6,yellow)
 }
 for(let i=0;i<5;i++)b(238+i%3*5,151+Math.floor(i/3)*6,6,6,[yellow,accent,'#7ec44c'][i%3])
 // Leafy pot by the entrance.
 b(27,203,29,7,shadow);block(30,189,19,6,12,accent,edge);b(33,197,13,3,cream)
 for(let i=0;i<7;i++){
  const x=37+Math.round(Math.sin(i*2.7)*11),y=166+i*3
  b(x-4,y,12,10,'#127553');b(x-3,y-2,10,8,'#5ebf43');b(x-3,y-2,6,3,'#d7f358')
 }
}
