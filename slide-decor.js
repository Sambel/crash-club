// The scenery scrolls in two layers. Paint each repeating strip once at
// native resolution, leaving only spray, snow and glints to animate.
function slideDecor(c,w,h,t,zone,scroll){
 const {round,floor,sin,cos}=Math
 const width=768,height=816
 const cache=slideDecor.tiles??=[]
 if(!cache[zone]){
  let seed=873+zone*91
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function tile(){
   const cv=document.createElement('canvas')
   cv.width=width;cv.height=height
   return cv
  }
  const sea=tile(),props=tile(),cream='#fff5cb',ink='#21315c'
  let g=sea.getContext('2d')
  function rect(col,x,y,w,h){g.fillStyle=col;g.fillRect(round(x),round(y),round(w),round(h))}
  function shape(col,...points){
   g.beginPath()
   for(let i=0;i<points.length;i+=2)g.lineTo(round(points[i]),round(points[i+1]))
   g.closePath();g.fillStyle=col;g.fill()
  }
  function oval(col,x,y,a,b){
   g.fillStyle=col;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()
  }
  function palm(x,y){
   oval('#3023604a',x+6,y,14,4)
   for(let j=0;j<7;j++){
    rect('#844353',x-j*.5,y-4*j-5,4,6)
    rect('#fcac54',x-j*.5,y-4*j-5,2,4)
   }
   x-=3;y-=29
   for(let i=0;i<7;i++){
    const a=6.28*i/7,b=cos(a)*21,d=sin(a)*14
    shape('#10655d',x,y,x+b*.57-4,y+d*.6-5,x+b,y+d+3,x+b*.65+3,y+d*.62)
    shape(i%2?'#8fd535':'#4cbb43',x,y-2,x+b*.55-3,y+d*.5-7,x+b,y+d,x+b*.65+2,y+d*.5-3)
   }
   rect('#d5f73f',x-3,y-5,6,3)
  }
  function villa(x,y,i){
   const red=i%3?'#e95441':'#057dcc',sun=i%3?'#ff9953':'#59dfe9'
   shape('#8140596b',x-21,y,x,y+11,x+36,y+3,x+14,y-11)
   shape('#fff5d5',x-20,y-23,x+1,y-14,x+1,y+10,x-20,y+1)
   shape('#98b5d7',x,y-14,x+21,y-24,x+21,y,x,y+10)
   rect(ink,x-13,y-12,7,17);rect(red,x-12,y-10,4,14)
   for(let j=0;j<2;j++){
    rect('#eef6ef',x+4+j*9,y-12-j*4,7,10)
    rect('#255498',x+5+j*9,y-11-j*4,5,7)
   }
   shape('#8c3d56',x-25,y-24,x,y-37,x+25,y-24,x,y-11)
   shape(sun,x-25,y-26,x,y-39,x+25,y-26,x,y-13)
   shape(red,x-25,y-26,x-7,y-42,x+15,y-32,x,y-13)
   shape(cream,x-7,y-42,x+15,y-32,x+16,y-30,x-8,y-40)
   rect('#dddfd1',x-12,y-41,5,9);rect(cream,x-13,y-43,7,3)
  }
  function island(resort,n){
   for(const [a,b,col] of [[103,51,'#48ffda64'],[88,44,'#72fce3a8'],[78,39,'#dbfff9'],[74,36,'#e79560'],[74,34,'#ffe7a0']])oval(col,0,a<76?-4:0,a,b)
   for(let i=0;i<45;i++)rect('#fffcd1',rand()*112-56,rand()*37-20,rand()*4+1,1)
   for(let i=0;i<10;i++)rect(i%2?'#864661':'#aa6654',36+i*4,14+i*2,5,11)
   if(resort){
    for(let i=0;i<3;i++){
     const x=i*31-37,y=5+sin(i*4)*9
     oval('#a357644d',x+4,y,14,7)
     rect(ink,x,y-14,2,14)
     for(let j=0;j<8;j++){
      const a=j*Math.PI/4,b=a+Math.PI/4
      shape(j%2?cream:i%2?'#0084c2':'#ff3964',x,y-20,x+14*cos(a),y-13+7*sin(a),x+14*cos(b),y-13+7*sin(b))
     }
     rect(cream,x-1,y-22,3,3);rect('#fff8e4',x+5,y+5,9,13);rect('#ff8c44',x+5,y+7,9,2)
    }
   }else{
    oval('#96d854',-4,-10,61,23)
    villa(-24,-15,n);villa(14,-22,n+2);villa(2,7,n+1)
    if(n%2){
     for(let j=0;j<5;j++)rect(j%2?'#f54749':cream,38+j,5-j*9,17-2*j,10)
     rect(ink,38,-42,17,5);rect('#ffe668',40,-52,13,10)
     shape('#ff5047',36,-52,46,-64,57,-52)
    }
   }
   palm(-48,3);palm(-32,16);palm(50,-10)
  }
  function peak(snow){
   shape('#6e355f49',-61,0,0,34,112,3,66,-20)
   shape(snow?'#718ed1':'#cd6540',-72,0,0,-94,72,0,0,34)
   shape(snow?'#bfebff':'#ffbc53',-72,0,0,-94,0,34)
   if(snow){
    shape('#ffffff',-46,-34,0,-94,42,-39,18,-55,23,-29,5,-45,-5,-15,-16,-46,-22,-34,-23,-50)
    shape('#e0f7ff',-60,-3,-23,-43,-35,-6,-32,-20)
    shape('#5368ae',4,24,16,-24,24,-10,21,-14,34,12)
   }else{
    shape('#fff389',-13,-77,0,-94,13,-77,0,-71)
    for(let j=0;j<7;j++){
     const a=j*7+23,b=-94+a*1.3
     shape('#ffe47c',-a,b,0,b+a*.46,0,b+a*.46+2,-a,b+2)
     shape('#a94743',a,b,0,b+a*.46,0,b+a*.46+2,a,b+2)
    }
    rect('#854149',-15,9,9,13)
   }
  }
  function pine(x,y){
   oval('#574f9850',x+6,y,11,4);rect(ink,x-2,y-14,4,14)
   for(let j=0;j<3;j++){
    const a=11-j*2,b=y-4-j*8
    shape('#25547b',x-a,b,x,b-18,x+a,b,x,b+3)
    shape('#fffefa',x-a,b-4,x,b-18,x+a,b-4,x,b)
   }
  }
  function canyon(){
   oval('#bd524c5c',8,9,71,26)
   for(let j=0;j<3;j++){
    const x=(j-1)*32,y=j===1?-71:-36-rand()*12,r=j===1?19:13
    shape('#973f4a',x-r-9,3,x-r,y,x+r,y,x+r+8,4,x,15)
    shape('#df5c37',x-r-9,3,x-r,y,x+2,y+5,x-3,13)
    for(let i=1;i<4;i++)rect(i===2?'#b33340':'#ff9643',x-r-2,y*i/4,r+4,4)
    shape('#ffcb68',x-r,y,x,y-7,x+r,y,x+2,y+6)
   }
   for(const x of [-55,23,48]){
    const y=12+rand()*12
    oval('#84375466',x+2,y,10,3)
    rect('#147761',x-3,y-30,7,30);rect('#92d848',x-3,y-29,3,28)
    for(const d of [-1,1]){
     rect('#0f795b',x+9*d-2,y-19,5,11);rect('#158c5f',x+Math.min(0,d*9),y-13,11,5)
     rect('#aff252',x+9*d-2,y-18,2,7)
    }
    rect('#fc3962',x-1,y-33,5,5)
   }
  }
  function volcano(){
   oval('#87fff3',0,8,78,32);oval('#4464a6',0,8,74,29)
   shape('#202357',-68,7,-22,-71,21,-71,70,7,0,31)
   shape('#665ba0',-68,7,-22,-71,0,-61,-9,24)
   shape('#a6deff',-66,7,-25,-63,-41,-13,-42,-23)
   for(const d of [-1,1]){
    shape('#fa3c47',d*12,-70,d*25,-38,d*19,-24,d*40,1,d*10,-24,d*17,-39,0,-68)
    shape('#ffb949',d*10,-70,d*23,-38,d*16,-24,d*19,-40)
   }
   oval('#182043',0,-70,23,9);oval('#ff4048',0,-70,20,7);oval('#ffe567',0,-70,14,4)
   for(let i=0;i<13;i++)rect(i%2?'#ff8b38':'#ffff9a',rand()*35-18,-75-rand()*23,3,4)
   for(const x of [-41,-30,42,19])pine(x,14)
  }
  function rainforest(){
   oval('#aeffe3',0,3,84,38);oval('#f6d673',0,2,79,35)
   oval('#127366',0,-3,75,32)
   for(let i=0;i<19;i++){
    const x=rand()*110-55,y=i*2-29,r=10+rand()*10
    rect('#754044',x-3,y-29,6,31)
    oval('#07505a',x,y-24,r,r);oval('#12a45b',x,y-28,r,r-2)
    oval(i%2?'#a1de49':'#65d33d',x-4,y-32,r*.75,r*.64)
    rect('#d4ef6a',x-9,y-37,6,3)
   }
   palm(-46,14);palm(36,18)
   for(let i=0;i<6;i++)oval('#fb5882',-28+i*10,12+sin(i)*5,3,3)
  }
  function tower(x,y,n){
   const z=42+floor(rand()*91),top=y-z
   shape('#563994',x-26,top,x,top+12,x,y+12,x-26,y)
   shape('#32316d',x,top+12,x+26,top,x+26,y,x,y+12)
   for(let j=1;j<z-7;j+=8)for(let k=-3;k<3;k++){
    const u=x+k*8,v=top+j+12-Math.abs(k+.5)*4
    rect(rand()<.4?'#ffb673':'#9074bc',u,v,5,3)
   }
   shape('#ff967c',x-26,top,x,top-12,x+26,top,x,top+12)
   rect('#662c73',x-9,top-11,13,12);rect('#ffcf95',x-9,top-11,13,3)
   rect(ink,x-1,top-29,2,19);rect('#ff5a72',x-2,top-30,4,4)
   rect(ink,x+7,top+7,15,37);rect(n%2?'#ff398e':'#05c5d4',x+9,top+9,11,33)
   for(let j=0;j<3;j++){rect(cream,x+11,top+13+j*9,7,2);rect(cream,x+14,top+11+j*9,2,7)}
  }
  rect(['#158cd3','#f4984e','#9bc2f4','#34205c','#0cbbc2','#f8b35e','#294483','#12999b'][zone],0,0,width,height)
  for(let i=0;i<45;i++){
   const x=rand()*width,y=rand()*height
   oval(['#49ffc232','#ffe36a57','#ffffff56','#ff6f8540','#4ffff755','#fff38c65','#59eee852','#75fdbe53'][zone],x,y,65+rand()*120,12+rand()*44)
  }
  for(let j=0;j<1600;j++)rect(j%3?'#fffad643':'#26367d1e',rand()*width,rand()*height,rand()*19+1,1+rand())
  if(zone===3)for(let j=-4;j<12;j++){
   const y=102*j
   shape('#9b4e86',0,y,width,y+384,width,y+401,0,y+17)
   for(let i=0;i<90;i++)rect('#ffd291',i*9,y+i*4.5+8,4,2)
  }
  g=props.getContext('2d')
  for(let j=-1;j<6;j++)for(let i=-1;i<4;i++){
   const a=(i+4)%4,b=(j+5)%5,n=b*4+a
   seed=Math.imul(n+4139,0x632be5ab) ^ Math.imul(n*n+78,0x36d1e871)
   const x=i*192+78+rand()*66,y=j*height/5+85+rand()*49
   g.save();g.translate(round(x),round(y))
   const size=.72+rand()*.36
   g.scale(size,size)
   if(zone===5)canyon()
   else if(zone===6)volcano()
   else if(zone===7)rainforest()
   else if(zone===0||zone===4){
    if(n%3===0){
     oval('#2042936b',0,0,21,6)
     shape(ink,-18,-3,19,-3,10,3,-8,3);rect(cream,-16,-4,32,3)
     rect(ink,0,-32,2,29);shape(cream,-16,-7,-1,-31,-1,-7);shape('#ff6347',3,-28,14,-7,3,-7)
    }else island(zone===4,n)
   }else if(zone===3){
    tower(-29,0,n);tower(24,22,n+1);if(n%3)tower(-16,66,n)
   }else{
    if(n%3)peak(zone===2)
    else if(zone===1){oval('#ffdb82',0,0,60,26);oval('#37c9c4',0,0,48,20)}
    else villa(0,0,n)
    for(let k=0;k<6;k++)(zone===2?pine:palm)(rand()*136-68,24+rand()*38)
   }
   g.restore()
  }
  cache[zone]=[sea,props]
 }
 c.save();c.imageSmoothingEnabled=false
 for(let layer=0;layer<2;layer++){
  const y=round(scroll*(layer?.58:.29))%height
  for(let u=-Math.ceil(w/width);u<=Math.ceil(w/width);u++){
   const x=round(w/2-width/2)+u*width
   if(x>=w||x+width<=0)continue
   for(let v=y>0?y-height:y;v<h;v+=height)c.drawImage(cache[zone][layer],x,v)
  }
 }
 for(let i=0;i<76;i++){
  const snow=zone===2||zone===6,f=sin(t*3+i*27)
  if(!snow&&f<.45)continue
  const x=round((i*137.1+(snow?sin(t+i)*10:0))%w),y=round((i*71.37+scroll*.4+(snow?t*22:0))%h)
  c.fillStyle=snow?'#ffffffcc':zone===3?'#ffbc70':'#fffeddad'
  c.fillRect(x-2,y,5,1)
  if(f>.92||snow)c.fillRect(x,y-2,1,5)
 }
 c.restore()
}
