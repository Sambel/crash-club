// Orthographic lagoon. The sea repeats in world space, not screen space.
const Lagoon=['arcade','sky','sea'].includes(screenId)&&(()=>{
 const {sin,cos,PI,round,max,min}=Math,T=2*PI
 const ink='#182044',cream='#fff4c8',foam='#cefff2'
 let seed=421
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function tile(w,h){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv
 }
 const water=tile(900,620),ctx=water.getContext('2d')
 function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
 function oval(c,x,y,w,h,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,T);c.fill()
 }
 function path(c,col,...a){
  c.beginPath()
  for(let i=0;i<a.length;i+=2)c.lineTo(round(a[i]),round(a[i+1]))
  c.closePath();c.fillStyle=col;c.fill()
 }
 function line(c,x,y,u,v,col,size=1){
  c.lineWidth=size;c.strokeStyle=col;c.beginPath();c.moveTo(round(x),round(y));c.lineTo(round(u),round(v));c.stroke()
 }
 function star(c,x,y,n,col=cream){
  box(c,x-n,y,n*2+1,1,col);box(c,x,y-n,1,n*2+1,col)
  if(n>2)box(c,x-1,y-1,3,3,col)
 }
 function makeSea(){
  const data=ctx.createImageData(900,620)
  const palette=['#11479e','#115db6','#086fc3','#0488ce','#079fd3','#08b7d1','#15ced3','#37dece','#67efcf'].map(s=>parseInt(s.slice(1),16))
  for(let j=0;j<620;j+=2)for(let i=0;i<900;i+=2){
   const u=T*i/900,v=T*j/620
   const bright=3+1.65*sin(u+v+.6*cos(3*u-v))+1.35*cos(2*v-u+.42*sin(4*v))+1.1*cos(u*3+v*2)+r()*.2+.22*sin(14*u+cos(v*12))*cos(17*v+3*sin(u*5))
   const k=palette[min(8,max(0,Math.floor(bright)))]
   for(const a of [0,4,3600,3604]){
    const n=(j*900+i)*4+a;data.data[n]=k>>16;data.data[n+1]=(k>>8)&255;data.data[n+2]=k&255;data.data[n+3]=255
   }
  }
  ctx.putImageData(data,0,0)
  for(let i=0;i<3350;i++){
   const x=r()*900,y=r()*620,w=2+r()**3*29
   const col=r()<.5?'#1656a530':'#9affff3d'
   box(ctx,x,y,w,1,col)
   if(w>12){box(ctx,x+3,y-2,w*.68,2,col);box(ctx,x+w-2,y+2,6,1,col)}
  }
  for(let i=0;i<350;i++){
   const x=r()*900,y=r()*620
   box(ctx,x,y,2+r()*8,1,'#aeffff88');box(ctx,x-4,y+1,4,1,'#a8ffe666')
  }
 }
 makeSea()
 function sea(c,w,h,u,v,t){
  const dx=round((u%900+900)%900),dy=round((v%620+620)%620)
  for(let x=dx-900;x<w;x+=900)for(let y=dy-620;y<h;y+=620)c.drawImage(water,x,y)
  const grad=c.createLinearGradient(w*.3,0,w,h*.62)
  grad.addColorStop(0,'#fffa8a00');grad.addColorStop(.58,'#bfffff24');grad.addColorStop(.74,'#cfffff56');grad.addColorStop(1,'#f4fcbb00')
  box(c,0,0,w,h,grad)
  for(let i=0;i<460;i++){
   const x=((i*241.17+dx+t*2)%900),y=((i*i*31.63+i*13+dy+t*3)%620)
   if(x>w||y>h)continue
   const lum=sin(t*3+i*37)
   if(lum<.24)continue
   const bright=Math.abs(x+.64*y-w*.98)<w*.19
   const col=bright?'#fdffcf':'#a0fffe99'
   if(lum>.966&&bright)star(c,x,y,2+i%3)
   else box(c,x,y,2+lum*(bright?8:4),1,col)
  }
 }
 function palm(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k)
  oval(c,4,1,13,3,'#49315860')
  line(c,0,0,4,-21,ink,5);line(c,-1,0,3,-21,'#b8592e',3)
  for(let j=0;j<4;j++)box(c,j-1,-3-j*5,3,2,'#ffbf63')
  c.translate(4,-22)
  for(let i=0;i<7;i++){
   const angle=i*T/7,dx=cos(angle)*19,dy=sin(angle)*11
   path(c,'#154b46',-2,2,dx*.54,dy*.54-7,dx,dy-1,dx,dy+5,dx*.55,dy*.55+1)
   path(c,i%2?'#22ae56':'#8de248',-2,0,dx*.52,dy*.52-8,dx,dy,dx*.56,dy*.55-3)
  }
  box(c,-3,-5,6,4,'#bdd941')
  c.restore()
 }
 function house(c,x,y,col){
  path(c,'#71404a',x-11,y-5,x,y-11,x+13,y-5,x+13,y+3,x,y+9,x-11,y+3)
  path(c,cream,x-11,y-6,x,y-2,x,y+8,x-11,y+3)
  path(c,'#ed9966',x,y-2,x+13,y-7,x+13,y+2,x,y+8)
  box(c,x-7,y,4,5,ink);box(c,x+3,y,4,3,'#29526c')
  path(c,col,x-14,y-6,x-5,y-17,x+5,y-19,x+14,y-7,x,y)
  path(c,'#ffac67',x-14,y-6,x-5,y-17,x+5,y-19,x-1,y-9)
  line(c,x,y,x+14,y-7,'#ad3d32',2)
 }
 function beacon(c,x,y){
  c.save();c.translate(x,y)
  oval(c,5,2,27,8,'#20184060')
  for(let j=0;j<5;j++){
   const a=15-j,b=a-1,v=-j*13
   path(c,j%2?'#f2363d':cream,-a,v,-b,v-14,b,v-14,a,v,0,v+3)
   path(c,j%2?'#b8233f':'#c79597',4,v+2,4,v-14,b,v-14,a,v)
   box(c,-4,v-9,4,6,ink)
  }
  oval(c,0,-66,17,5,ink);box(c,-10,-82,21,15,ink)
  box(c,-7,-80,14,10,'#ffa324');box(c,-6,-80,7,9,'#fffdae');box(c,0,-80,2,10,ink)
  path(c,ink,-15,-81,0,-94,15,-81);path(c,'#ff3e37',-13,-82,-1,-93,12,-82)
  box(c,-1,-101,2,10,ink);box(c,-1,-101,14,6,'#fa2938')
  star(c,-7,-76,5)
  c.restore()
 }
 function island(kind,index){
  const cv=tile(300,290),c=cv.getContext('2d')
  c.translate(150,205)
  const cliff=kind===2,high=cliff?62+r()*46:6
  const rim=Array.from({length:22},(_,j)=>{
   const a=T*j/22,k=.83+r()*.24
   return [cos(a)*k,sin(a)*k*.54]
  })
  const land=(size,y,col)=>path(c,col,...rim.flatMap(([a,b])=>[a*size,b*size-y]))
  land(127,0,'#4de2c79e');land(108,0,'#64f8dbbd')
  land(94,0,foam);land(89,0,'#dea063');land(88,4,'#ffe690')
  for(let i=0;i<85;i++){
   const a=r()*T,x=cos(a),y=sin(a)*.54
   const d=93+28*r()
   box(c,x*d,y*d,2+r()*9,1,foam)
  }
  if(cliff){
   const col=['#7b344c','#9e3f47','#c5553f','#ec783f','#ff9650']
   for(let j=0;j<11;j++){
    const [x,y]=rim[j],[u,v]=rim[j+1]
    const n=j<4?0:j<8?2:3
    path(c,col[n+j%2],x*78,y*78,u*78,v*78,u*60,v*60-high,x*60,y*60-high)
    for(let i=0;i<4;i++){
     const f=i*.21
     line(c,x*75+f*(u-x)*75,y*75-8,x*65+f*(u-x)*65,y*65-high*r(),col[n],3)
    }
   }
   land(63,high-7,'#753841');land(65,high-4,'#236445')
  }
  land(cliff?66:76,high,'#45994c');land(cliff?63:70,high+5,'#99db46')
  for(let i=0;i<32;i++){
   const x=r()*100-50,y=(r()-.5)*36-high
   oval(c,x,y,6,3,'#449848');oval(c,x-1,y-2,5,2,'#b3e347')
  }
  if(kind===1)beacon(c,3,-high)
  if(kind===0){
   for(const x of [-23,1,25])house(c,x,-high+r()*9,'#fe4936')
   for(let i=0;i<15;i++)box(c,45+i*4,15+i*2,9,5,i%2?'#895037':'#b97843')
   for(let i=0;i<4;i++)box(c,52+i*12,19+i*6,4,7,ink)
  }
  for(let i=0;i<6;i++)palm(c,(i%2?-1:1)*(27+r()*31),(r()-.5)*30-high,.55+r()*.57)
  if(cliff){
   if(screenId==='sea')cv.fall=high
   else cv.slide=waterslide(c,high)
  }
  return cv
 }
 // A twisting open flume, from the summit deck to the lagoon. Sample by
 // distance so the animated foam keeps moving smoothly through both bends.
 function waterslide(c,high){
  const points=[],deck=-round(high)-4
  let length=0
  for(let i=0;i<=100;i++){
   const f=i/100,x=-26*cos(f*T*1.25),y=deck+(44-deck)*f
   if(i)length+=Math.hypot(x-points[i-1].x,y-points[i-1].y)
   points.push({x,y,length})
  }
  for(const i of [25,39,71]){
   const {x,y}=points[i]
   line(c,x,y,x,32,'#613246',5)
   line(c,x-1,y,x-1,31,'#ffc471',2)
  }
  oval(c,0,45,33,12,foam);oval(c,0,45,30,10,'#09adcf')
  oval(c,0,45,24,7,'#4ef3ed')
  box(c,-41,deck-3,30,9,ink);box(c,-41,deck-8,30,10,'#ffb939')
  for(let i=0;i<5;i++)box(c,-40+i*6,deck-7,4,8,'#ffe390')
  line(c,-38,deck,-38,deck-26,ink,2)
  path(c,'#ff3455',-37,deck-26,-19,deck-21,-37,deck-17)
  c.save();c.lineJoin='round';c.lineCap='round'
  function rail(offset,width,col){
   c.beginPath()
   for(const p of points)c.lineTo(p.x,p.y+offset)
   c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  rail(6,23,'#4c173e68');rail(3,22,ink);rail(3,19,'#cf2856')
  rail(0,20,'#ff4561');rail(-1,17,'#ffcf39');rail(-1,13,'#fff6d2')
  rail(-1,11,'#1088d7');rail(0,9,'#21d8f8')
  c.restore()
  const samples=[]
  for(let j=1,d=0;d<length;d++){
   while(points[j].length<d)j++
   const a=points[j-1],b=points[j],u=(d-a.length)/(b.length-a.length)
   samples.push([round(a.x+(b.x-a.x)*u),round(a.y+(b.y-a.y)*u)])
  }
  return samples
 }
 const isles=Array.from({length:12},(_,i)=>island(i%3,i))
 function land(c,index,x,y,k,t=0){
  const cv=isles[index%12]
  c.drawImage(cv,round(x-150*k),round(y-205*k),round(300*k),round(290*k))
  if(cv.fall){
   c.save();c.translate(round(x),round(y));c.scale(k,k)
   const top=30-cv.fall
   path(c,'#247793',-14,top,9,top,16,40,-18,40)
   path(c,'#58e2ec',-11,top-3,8,top-3,14,40,-16,40)
   for(let i=0;i<32;i++){
    const f=(t*1.14+i*.328)%1,a=top+f*(41-top)
    const xx=((i*43)%19-10)*(1+f*.42)
    box(c,xx,a,1+i%3,min(42-a,5+f*26),i%4?foam:'#98fcff')
   }
   oval(c,-1,42,30,8,'#26c6db')
   for(let i=0;i<43;i++){
    const f=(t*1.47+.393*i)%1
    box(c,sin(2.4*i)*(12+f*19),40+4*sin(7*i)+4*f-4*f*(1-f)*(5+i%9),2+i%4,3,i%4?foam:cream)
   }
   c.restore()
  }else if(cv.slide){
   const route=cv.slide
   c.save();c.translate(round(x),round(y));c.scale(k,k)
   for(let i=0;i<21;i++){
    const d=Math.floor((t*75+i*17.24)%route.length)
    const [u,v]=route[d],[a,b]=route[min(d+4,route.length-1)]
    const n=i%5-2
    line(c,u+n,v,a+n,b,i%3?foam:cream,i%3?1:2)
   }
   for(let j=0;j<20;j++){
    const f=(t*1.52+j*.381)%1
    const u=(j%2?1:-1)*(2+f*(9+j%10))
    box(c,u,45-4*f*(1-f)*(4+j%9)+f*5,3,2,j%2?cream:foam)
   }
   c.restore()
  }
 }
 function cover(c,w,h,card){
  const t=2
  sea(c,w,h,0,0,t)
  const x=card?w*.5:w*(w<h*1.6?.58:.705),y=h*(w<h*1.6?.35:.49)
  land(c,1,x-h*.57,y-h*.09,h/280)
  land(c,2,x+h*.8,y+h*.51,h/200)
  land(c,0,x-h*.16,h*1.12,h/215)
  for(const s of [-1,1])line(c,x-h*.81+s*h*.24,y+h*.68+s*h*.12,x+s*h*.24,y+s*h*.12,'#dcffff99',2)
  Aircraft.draw(c,0,x,y,min(w*.78,h*1.18),.92,-.27,-.32)
  if(!card)Aircraft.draw(c,1,x+h*.53,y-h*.31,h*.28,.86,-.25,.25)
 }
 return {slideDeck:id=>isles[id%12].slide[0],sea,land,cover,star,box,oval,line,path,palm,beacon,house}
})()
