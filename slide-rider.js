// The beak peeks past the right shoulder. Draw the far lip, swimmer and
// near lip separately so the swimmer can bank inside the tube.
function slideRider(c,x,y,scale=1,lean=0,t=0,throwing=0,air=false){
 const {round,sin,sqrt}=Math
 const ink='#242044',gold='#ffb016',sun='#ffe636',light='#fff9ab',orange='#f37322'
 const peach='#ffb675',tan='#d96a46',blue='#1162ce',aqua='#42eeff'
 const b=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),w,h)}
 function oval(x,y,rx,ry,col,start=-ry){
  c.fillStyle=col
  for(let i=start;i<=ry;i++){
   const r=round(rx*sqrt(1-(i/(ry+.35))**2))
   c.fillRect(round(x)-r,round(y)+i,r*2+1,1)
  }
 }
 c.save()
 c.translate(round(x),round(y));c.scale(scale,scale)
 c.translate(0,round(sin(t*7)*.7))
 const shift=round(lean*3)
 oval(0,6,20,13,ink)
 oval(0,6,19,12,orange)
 oval(0,4,19,12,gold)
 oval(0,2,19,11,ink)
 oval(0,2,18,10,sun)
 oval(-1,1,16,9,light)
 oval(0,2,15,9,sun)
 oval(0,2,12,7,orange)
 oval(0,3,11,6,ink)
 // Feet bouncing above the far rim.
 for(const s of [-1,1]){
  const h=round((air?3:1.6)*sin(t*9+s*1.6))
  const u=s*8-shift
  b(u-2,-10+h,5,12,ink);b(u-1,-9+h,3,10,tan)
  b(u-2,-12+h,6,6,ink);b(u-1,-11+h,4,4,peach)
  b(u-1,-11+h,3,1,'#ffdea3')
 }
 // Flexible duck neck, glossy cheek, eye and two-tone bill.
 c.save();c.translate(10+shift,round(sin(t*6)*.8))
 b(-4,-13,10,10,ink);b(-3,-13,8,11,gold);b(-3,-11,5,9,sun)
 b(4,-16,8,5,ink);b(5,-15,6,3,orange);b(6,-15,5,1,'#ffbe3c')
 oval(0,-14,7,7,ink);oval(0,-14,6,6,gold);oval(0,-15,6,5,sun)
 b(-3,-19,5,1,light);b(-4,-18,2,2,light)
 b(3,-16,2,3,ink);b(3,-16,1,1,'white');b(2,-12,3,1,'#ff9055')
 c.restore()
 // Rashguard with a white lightning bolt.
 b(shift-6,-3,13,12,ink);b(shift-5,-2,11,11,blue)
 b(shift-5,-2,2,8,'#2cb5ff');b(shift+4,-1,2,9,'#243589')
 b(shift,-1,3,2,'white');b(shift-2,1,4,2,'white');b(shift,3,2,2,'white')
 b(shift-1,5,2,1,'white')
 for(const s of [-1,1]){
  const lift=s===1?throwing:0
  const elbow=round(2+s*lean*3-(air?5:0)-lift*5)
  const hand=round(elbow-3+sin(t*8+s)*2-(air?4:0)-lift*8)
  const tip=round(19-lift*4)
  // Two articulated segments with a continuous ink edge.
  for(const border of [true,false]){
   const r=border?2:1
   for(let i=0;i<=14;i++){
    const f=i/7
    const px=shift+s*(f<1?5+7*f:12+(tip-12)*(f-1))
    const py=f<1?elbow*f:elbow+(hand-elbow)*(f-1)
    b(px-r,py-r,2*r+1,2*r+1,border?ink:i<4?blue:tan)
    if(!border)b(px-1,py-1,3,2,i<4?aqua:peach)
   }
  }
  b(shift+s*tip-2,hand-3,5,6,ink);b(shift+s*tip-1,hand-2,3,4,peach)
  b(shift+s*tip-1,hand-2,3,1,'#ffe0ae')
 }
 c.save();c.translate(shift,round(sin(t*8)*.6))
 oval(0,-7,8,8,ink);oval(0,-7,7,7,tan)
 for(const s of [-1,1]){b(s*7-1,-7,3,5,ink);b(s*7,-6,1,3,peach)}
 oval(0,-9,7,7,ink)
 b(-6,-16,8,9,'#633245');b(-4,-17,5,3,ink);b(-2,-18,2,3,ink)
 b(3,-16,4,6,ink);b(6,-15,2,2,ink)
 b(-5,-14,6,3,'#a24a3b');b(-3,-15,3,2,'#de7545');b(2,-14,2,2,'#9b453c')
 b(-7,-8,15,4,ink);b(-7,-7,15,2,'#279fcf');b(-4,-7,6,1,aqua)
 for(const s of [-1,1]){
  b(s*8-1,-10,3,5,ink);b(s*8,-9,1,3,aqua)
 }
 b(2,-8,3,3,'#ffed93');b(3,-7,1,1,ink)
 c.restore()
 oval(0,2,19,11,ink,6)
 oval(0,2,18,10,sun,6)
 b(-10,9,6,2,light);b(-3,10,5,1,light);b(11,9,3,1,gold)
 b(-13,13,3,2,orange);b(11,13,3,2,orange)
 c.restore()
}

function slideCan(c,x,y,scale=1,angle=0){
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(scale,scale)
 const b=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 b(-4,-8,8,16,'#251935');b(-5,-6,10,12,'#251935')
 b(-4,-5,8,10,'#b20f38');b(-4,-5,6,10,'#f52837');b(-3,-5,1,10,'#ff7770')
 b(-3,-7,6,2,'#cff6ff');b(0,-7,2,1,'#49507c');b(-3,5,6,2,'#87aacc');b(-3,5,4,1,'white')
 b(-4,1,2,2,'white');b(-2,0,3,2,'white');b(1,-1,2,2,'white');b(3,-2,1,2,'white')
 c.restore()
}

// On foot after the splash. The feet stay planted at the collision point.
function slideWalker(c,x,y,dx,dy,t){
 const ink='#242044',tan='#da7047',skin='#ffba75',blue='#1162ce',cyan='#42eeff'
 const step=Math.round(Math.sin(t*15)*Math.min(1,Math.hypot(dx,dy))*2)
 const away=dy<-.2,turn=Math.abs(dx)>.2?1:0
 const b=(u,v,w,h,col)=>{c.fillStyle=col;c.fillRect(u,v,w,h)}
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(dx<0?-1:1,1)
 b(-7,-1,15,2,'#19234155')
 for(const d of [-1,1]){
  const lift=Math.max(0,step*d)
  b(d*3-2,-7-lift,5,7,ink);b(d*3-1,-5-lift,3,4,skin)
  b(d*3-1,-2-lift,3+turn,1,tan)
 }
 c.translate(0,-Math.abs(step>>1))
 b(-5,-15,11,10,ink);b(-4,-14,9,7,blue);b(-4,-14,2,6,'#2cb5ff')
 b(-4,-8,9,2,'#223489');b(0,-13,2,2,'white');b(-1,-11,2,2,'white')
 for(const d of [-1,1]){
  b(d*6-2,-13-d*step,5,7,ink);b(d*6-1,-12-d*step,3,2,cyan)
  b(d*6-1,-10-d*step,3,3,skin)
 }
 c.translate(turn,0)
 b(-6,-24,13,10,ink);b(-5,-26,11,13,ink);b(-3,-27,4,2,ink)
 b(-5,-23,10,5,'#67334a');b(-4,-24,6,2,'#aa4e3b');b(-2,-25,3,2,'#ed8047')
 b(-7,-20,15,4,ink);b(-6,-19,13,2,cyan)
 if(away){
  b(-5,-17,11,2,'#4e273c');b(0,-20,3,3,'#ffde57');b(1,-19,1,1,ink)
 }else{
  b(-4,-17,9,3,skin);b(1,-15,2,1,ink)
  for(const d of [-1,1]){
   const u=d*3+turn
   b(u-3,-21,7,6,ink);b(u-2,-20,5,4,'#1494e3');b(u-2,-20,4,2,cyan)
   b(u-2,-20,1,1,'white');b(u+turn,-19,1,3,ink)
  }
 }
 c.restore()
}
