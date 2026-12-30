// The same projection and lighting convention as Pixel Club's floatplane.
// The bow points along -Y. One voxel represents one pixel at scale 1.
const Fleet=['arcade','sea'].includes(screenId)&&(()=>{
 const {createVolume,rotZXY,createStage,drawVolumeInverse,applyOutlines,makeLight}=Ply
 const rgb=n=>[n>>16,n>>8&255,n&255]
 const [ink,steel,blue,glass,sun,gold,red,berry,ivory,wood,black,plum,mint,white]=
  [0x182043,0x596494,0x087bb5,0x34eafb,0xffed68,0xffab22,0xff3332,0xbc1639,0xfff6d5,0xd77b47,0x19172f,0x3f3860,0x92fff7,0xffffff].map(rgb)
 const lengths=[78,47,63,92]
 function model(kind){
  const hero=kind===0,boss=kind===3,raider=kind===1
  const H=[14,9,13,20][kind],bow=[42,26,34,48][kind],aft=lengths[kind]-bow
  const v=createVolume(2*H+11,bow+aft+12,65),cx=H+5,cy=bow+5
  const b=(x,y,z,X,Y,Z,col)=>v.fillBox(cx+x,cy+y,z,cx+X,cy+Y,Z,col)
  const point=(x,y,z,col)=>v.set(cx+x,cy+y,z,col)
  const body=hero?red:raider?plum:boss?ink:steel,trim=hero?ivory:boss?gold:red
  const deck=hero?ivory:raider?berry:plum,h=hero?10:boss?13:raider?6:9
  // Flared bow, chine, painted waterline, gunwale and a planked deck.
  for(let y=-bow;y<=aft;y++){
   const f=(y+bow)/lengths[kind],lift=Math.round(Math.max(0,1-f*4)*4)
   const r=Math.max(1,Math.round(H*Math.min(1,.09+3.62*f-3.48*f*f+f*.79,1-(Math.max(0,f-.74)**2)*3)))
   for(let z=0;z<=h+lift;z++){
    const w=Math.max(0,r-Math.floor((1-z/(h+lift))*(4+lift)))
    const stripe=hero&&((y+Math.floor(z/2)>-22&&y+Math.floor(z/2)<-17)||y>aft-8&&y<aft-4)
    let paint=z<2?ink:z===2?gold:z<5?trim:stripe?ivory:body
    if(z===h+lift-1)paint=hero?berry:ink
    b(-w,y,z,w,y,z,paint)
   }
   if(r>2)b(-r+2,y,h+lift,r-2,y,h+lift,hero&&f<.23?red:deck)
   if(hero&&f>.71&&r>4)b(-r+3,y,h+lift,r-3,y,h+lift,y%4===0?wood:gold)
   if(hero&&r>6&&f>.26&&f<.72)b(-r+4,y,h,r-4,y,h,berry)
  }
  function gun(y,z,r,dual){
   for(let j=-r;j<=r;j++){
    const x=Math.floor(Math.sqrt(r*r-j*j))
    b(-x,y+j,z,x,y+j,z+2,ink)
    if(x>0)b(1-x,y+j,z+3,x-1,y+j,z+4,hero?steel:berry)
   }
   for(const x of dual?[-2,2]:[0]){
    b(x-1,y-2*r-4,z+3,x+1,y-1,z+5,black)
    b(x-1,y-2*r-4,z+4,x+1,y-2*r-2,z+5,hero?gold:red)
    b(x,y-2*r-1,z+5,x,y-4,z+5,steel)
   }
   b(-2,y-2,z+5,2,y+2,z+5,hero?red:trim)
  }
  function ring(x,y,z){
   for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){
    const d=j*j+k*k
    if(d>=5&&d<=17)b(x,y+j,z+k,x+Math.sign(x),y+j,z+k,Math.abs(j)===Math.abs(k)||!j||!k?ivory:red)
   }
  }
  if(hero){
   // Bridge, panoramic wraparound windscreen, roof with a racing stripe.
   b(-10,-11,11,10,14,16,ivory);b(-10,-11,16,10,14,17,red)
   b(-9,-9,18,9,12,25,ink)
   for(const s of [-1,1]){
    b(s,-9,19,7*s,-9,23,blue);b(2*s,-9,21,7*s,-9,23,glass)
    b(6*s,-9,22,7*s,-9,23,white)
    for(const y of [-7,1,7]){
     b(s*9,y,19,s*9,y+3,23,blue);b(s*9,y,21,s*9,y+3,23,glass)
     point(s*9,y,22,white)
    }
    b(s,12,19,7*s,12,23,blue);b(s,12,21,6*s,12,23,mint)
    for(const y of [-12,13])b(12*s,y,11,12*s,y,16,ink)
    b(12*s,-12,16,12*s,13,16,gold)
    ring(13*s,6,13)
    for(const y of [23,29])b(12*s,y,10,12*s,y,13,ink)
    b(12*s,23,13,12*s,29,13,ivory)
    for(const y of [-17,18,24])b(13*s,y,6,13*s,y+1,7,ink)
   }
   b(-11,-11,25,11,14,26,ivory);b(-10,-11,27,10,13,28,red)
   b(-10,-6,28,10,-3,28,white);b(-10,-2,28,10,-2,28,gold)
   b(-4,1,29,4,5,29,berry);b(-3,1,30,3,4,30,sun)
   // Brass whistle, paired exhausts and a long pennant.
   b(-1,9,29,0,9,46,ink);b(-4,8,35,3,9,35,ivory);b(-1,9,46,0,9,47,sun)
   for(let i=0;i<18;i++){
    const z=45-Math.round(Math.sin(i*.32)*1.6)
    b(0,10+i,z-7+Math.floor(i*.38),0,10+i,z,i<5?gold:red)
   }
   for(let s of [-1,1]){
    b(5*s,17,11,8*s,21,22,ink);b(5*s,17,17,8*s,21,20,red);b(5*s,17,21,8*s,21,21,gold)
    b(s*4,32,8,s*8,37,11,ink);b(s*4,32,11,s*8,36,12,steel)
   }
   gun(-22,12,6,true)
   b(-2,-39,14,2,-33,14,gold)
  }else if(raider){
   b(-5,-10,7,5,-2,8,ink);b(-6,-3,9,6,1,12,red)
   b(-5,-3,10,5,-3,11,sun);b(-4,1,8,4,9,10,black)
   b(-3,4,11,3,7,14,ink);b(-2,3,11,2,3,12,red)
   for(const s of [-1,1]){
    b(s*5,10,7,s*7,20,9,ink);b(s*5,10,10,s*7,14,10,gold)
    b(s*7,-13,7,s*7,-3,8,trim)
    b(s*4,-18,8,s*4,-12,9,ink)
   }
   b(-1,-26,11,1,-17,11,ivory)
  }else{
   const w=boss?12:8
   b(-w,-7,h,w,14,h+9,body);b(-w,-7,h+6,w,14,h+9,black)
   for(let s of [-1,1]){
    b(s,-7,h+7,(w-2)*s,-7,h+8,red)
    for(let i=-5;i<13;i+=6)b(w*s,i,h+7,w*s,i+2,h+8,gold)
    b((w-3)*s,16,h,(w+1)*s,21,h+15,ink)
    b((w-3)*s,16,h+11,(w+1)*s,21,h+13,trim)
    for(let j=-1;j<3;j++)b(s*(H-1),j*7,h-4,s*(H+2),j*7+2,h-2,ink)
   }
   b(-w-1,-9,h+10,w+1,15,h+11,trim)
   b(-w,-8,h+12,w,14,h+12,ink)
   const skull=['001111100','011111110','111111111','100111001','100111001','111101111','001111100','001010100']
   const k=boss?2:1
   skull.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v==='1')b((i-4)*k,(j-3)*k,h+13,(i-3)*k-1,(j-2)*k-1,h+13,ivory)
   }))
   b(0,13,h+13,0,13,h+30,black);b(0,14,h+23,0,26,h+30,red)
   b(0,15,h+26,0,26,h+27,ink)
   gun(boss?-25:-18,h+1,boss?9:6,true)
   if(boss){
    gun(31,h+1,7,true)
    for(let s of [-1,1])b(s*16,-11,h,s*16,18,h+2,gold)
   }
  }
  return v.build({normals:true,pivot:[cx,cy,1]})
 }
 const models=[],cache=new Map(),stage=createStage(144,144)
 const light=makeLight([-.52,.18,.84],.5,{ambient:1.04})
 function frame(kind,yaw,pitch=0,roll=0){
  const n=kind===0?120:kind===3?64:48
  const q=(Math.round(yaw*n/Math.PI/2)%n+n)%n
  const p=kind?0:Math.round(pitch*18),r=kind?0:Math.round(roll*15)
  const key=kind+'_'+q+'_'+p+'_'+r
  if(cache.has(key))return cache.get(key)
  const v=models[kind]??=model(kind)
  const M=rotZXY(q*2*Math.PI/n,p/18,r/15),[x,y,z]=v.pivot
  const bias=i=>-M[i]*x-M[i+1]*y-M[i+2]*z
  stage.clear(0)
  drawVolumeInverse(stage,v,{M,bx:bias(0),by:bias(3),bz:bias(6)},
   {originX:72,originY:72,squash:.59,lift:.81,light})
  applyOutlines(stage,{outlineCol:0xff321626,creaseDepth:6})
  const cv=document.createElement('canvas');cv.width=128;cv.height=124
  cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(stage.buf32.buffer),144,144),-8,-2)
  if(cache.size>=410)cache.delete(cache.keys().next().value)
  cache.set(key,cv)
  return cv
 }
 function draw(c,kind,x,y,k,yaw,pitch,roll,flash=0){
  const cv=frame(kind,yaw,pitch,roll)
  const paint=()=>c.drawImage(cv,Math.round(x-k*64),Math.round(y-k*70),Math.round(128*k),Math.round(124*k))
  paint()
  if(flash>0){c.save();c.globalAlpha=Math.min(.85,flash*9);c.globalCompositeOperation='lighter';paint();c.restore()}
 }
 return {draw,frame,lengths}
})()
