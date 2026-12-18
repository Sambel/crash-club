// HEAT escorts. The card, the car on the road and its hit mask use one sprite.
window.Crew=(()=>{
 const {sin,cos,PI,round,max,min}=Math
 const ink='#11162e',metal='#61748b',white='#fffee1',cyan='#39ffec',skin='#ffba80'
 const W=136,H=124,X=68,Y=88
 function box(c,x,y,w,h,col){
  c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))
 }
 function oval(c,x,y,w,h,col){
  c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fillStyle=col;c.fill()
 }
 function limb(c,x,y,u,v,width,col){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=col;c.stroke()
 }
 function flame(c,x,y,t,k=1){
  const h=12+3*sin(t*24+x),d=sin(t*16+y)*3
  c.save();c.translate(round(x),round(y));c.scale(k,k)
  box(c,-5,-h*.65,10,h*.65,'#ef3221');box(c,d-3,-h,5,h*.6,'#ff6321')
  box(c,-3,-h*.62,7,h*.6,'#ffae14');box(c,-2,-h*.39,4,h*.39,'#fff9aa')
  box(c,d,-h-4,2,2,'#ffdd39');c.restore()
 }
 function bottle(c,x,y,a,t){
  c.save();c.translate(round(x),round(y));c.rotate(a)
  box(c,-5,-6,10,15,ink);box(c,-3,-13,6,9,ink)
  box(c,-3,-5,6,12,'#12ac62');box(c,-1,-11,2,7,'#98f784')
  box(c,-3,-2,6,5,'#ffead2');box(c,-2,-4,1,6,'#ccff9d')
  box(c,-2,-14,5,4,'#ffce4d')
  c.translate(0,-14);c.rotate(-a);flame(c,0,1,t);c.restore()
 }
 function dish(c,a,kick){
  for(let i=0;i<5;i++)oval(c,0,3-i,12,6,i===4?metal:ink)
  oval(c,0,-2,10,5,cyan);oval(c,0,-3,8,4,ink)
  box(c,-4,-17,8,17,ink);box(c,-2,-17,3,14,white)
  c.save();c.translate(0,-16);c.rotate(-.53+.24*sin(a))
  for(let i=0;i<10;i++)oval(c,0,9-i,8+i,7,i===9?ink:i<3?ink:'#128cc5')
  oval(c,0,-1,18,8,ink);oval(c,0,-2,16,7,cyan);oval(c,0,-2,13,5,'#128cc5');oval(c,0,-1,10,3,'#163c83')
  for(const j of [-1,1])limb(c,12*j,-2,0,-13,1.6,white)
  box(c,-2,-14,4,13,cyan);oval(c,0,-14,5+kick*4,5+kick*4,cyan);oval(c,0,-14,3,3,'white')
  c.restore()
 }
 // Position in the same isometric projection as the car, at the inboard window.
 function seat(s){
  const d=s.x<0?1:-1,a=round((s.a??-PI/2)*32/PI)*PI/32,u=cos(a)-sin(a),v=cos(a)+sin(a)
  return [round(.866*(-4*u-18*d*v)),round(.5*(-4*v+18*d*u))-(s.unit.kind==='pump'?25:s.unit.kind==='fire'?23:21)]
 }
 function hand(f){
  return [12-15*sin(f*PI)+4*f,-9-8*sin(f*PI)+6*f]
 }
 function muzzle(s){
  if(s.unit.kind==='arc')return [-14,-57]
  const [x,y]=seat(s)
  if(s.unit.kind==='fire'){
   const [u,v]=hand(1)
   return [x+u*(s.x<0?1:-1),y+v]
  }
  const len=s.unit.kind==='pump'?31:26
  return [x+len*cos(s.angle),y+len*sin(s.angle)]
 }
 function passenger(c,s,t){
  const {kind}=s.unit,fire=kind==='fire',pump=kind==='pump',d=s.x<0?1:-1
  const [x,y]=seat(s),kick=s.kick||0
  const a=s.angle??(d===1?.32:2.86)
  c.save();c.translate(x,y)
  // The head and shoulders are part of the car sprite. The arms aim freely.
  if(fire){
   c.scale(d,1)
   const f=s.wind||0,follow=max(0,1-(s.unit.delay-s.cd)/.28)
   const [u,v]=hand(f)
   const endX=follow?12+5*follow:u,endY=follow?7-10*follow:v
   const elbowX=follow?9:10-8*sin(f*PI),elbowY=follow?4:3-8*sin(f*PI)
   for(const [w,col] of [[8,ink],[5,'#ff7136']]){
    limb(c,3,0,elbowX,elbowY,w,col);limb(c,elbowX,elbowY,endX,endY,w,col)
   }
   if(s.cd<.63)bottle(c,endX,endY,.25-.87*sin(f*PI)+.55*f,t)
   box(c,endX-3,endY-2,6,5,skin)
  }else{
   const dx=cos(a),dy=sin(a)
   const elbow=[6*dx-5*dy,6*dy+5*dx+3]
   for(const [w,col] of [[7,ink],[4,pump?'#8556b6':'#505e80']]){
    limb(c,0,0,...elbow,w,col);limb(c,...elbow,14*dx,14*dy,w,col)
   }
   c.rotate(a);if(dx<0)c.scale(1,-1)
   c.translate(-3*kick,0)
   const len=pump?31:26
   box(c,-5,-3,24,7,ink);box(c,4,-2,13,2,metal)
   box(c,15,-2,len-14,4,ink);box(c,18,-2,len-19,1,'#c7daef')
   box(c,7,3,4,7,ink);box(c,2,2,5,5,skin)
   box(c,13,1,6,5,skin);box(c,13,0,7,2,pump?'#b24b31':metal)
   if(pump){box(c,11,-1,12,4,'#843b23');box(c,11,-1,12,1,'#ff9947');box(c,22,-3,8,2,metal)}
   box(c,len-3,-3,4,6,ink)
   if(kick>.25){
    box(c,len,-4,14*kick,8,'#ff6324');box(c,len,-2,20*kick,4,'#fff99f')
    box(c,len+3,-7*kick,4,14*kick,white)
   }
  }
  c.restore()
 }
 function paint(c,s,t){
  drawCar(c,{type:s.unit.body,a:s.a??-PI/2,color:s.unit.paint,roll:0,noShadow:true,passenger:s.unit.kind==='arc'?0:s.x<0?1:-1})
  if(s.unit.kind==='arc'){
   c.save();c.translate(-7,-27);dish(c,s.angle??t,s.kick||0);c.restore()
  }else passenger(c,s,t)
 }
 function layer(){
  const cv=document.createElement('canvas');cv.width=W;cv.height=H
  const c=cv.getContext('2d',{willReadFrequently:true})
  c.imageSmoothingEnabled=false
  return c
 }
 let border
 function draw(c,s,t,hover){
  s.highlighted=hover
  const p=s.sprite??=layer()
  p.setTransform(1,0,0,1,X,Y);p.clearRect(-X,-Y,W,H)
  paint(p,s,t)
  oval(c,1,2,29,12,'#070d2477')
  if(hover){
   border??=layer()
   border.clearRect(0,0,W,H);border.drawImage(p.canvas,0,0)
   border.globalCompositeOperation='source-in';box(border,0,0,W,H,'#fff599');border.globalCompositeOperation='source-over'
   for(let j=0;j<8;j++)c.drawImage(border.canvas,round(-X+3*cos(j*PI/4)),round(-Y+3*sin(j*PI/4)))
  }
  c.drawImage(p.canvas,-X,-Y)
 }
 // Alpha test the exact animated frame, excluding the oval road shadow.
 function hit(s,x,y,touch){
  if(!s.sprite)return false
  const u=Math.floor((x-s.left)/s.scaleX),v=Math.floor((y-s.top)/s.scaleY)
  if(touch&&Math.abs(x-s.sx)<23&&Math.abs(y-s.sy)<23)return true
  if(u<0||u>=W||v<0||v>=H)return false
  if(s.highlighted&&u>=X-39&&u<X+39&&v>=Y+19&&v<Y+42)return true
  if(s.upgrade&&u>=X-40&&u<X-22&&v>=Y+1&&v<Y+19)return true
  return s.sprite.getImageData(u,v,1,1).data[3]>0
 }
 return {draw,paint,hit,muzzle,seat,bottle,flame,X,Y}
})()
