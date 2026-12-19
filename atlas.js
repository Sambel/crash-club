// A moving window on the pilot's chart. Store just the explored patches,
// in the same fixed isometric projection as the lagoon.
function createAtlas(canvas,theta){
 const {cos,sin,floor,round,abs,min,max,hypot}=Math
 const C=cos(theta),S=sin(theta),k=1/14,squash=.59
 const east=a=>(a.x*C+a.z*S)*k,south=a=>(a.x*S-a.z*C)*k*squash
 const ctx=canvas.getContext('2d'),chart=document.createElement('canvas'),fog=document.createElement('canvas')
 fog.width=chart.width=160;fog.height=chart.height=104
 const c=chart.getContext('2d'),f=fog.getContext('2d'),mask=f.createImageData(160,104)
 const explored=new Map(),trail=[]
 let seed,clock,X,Y,radius
 function reset(world){
  seed=world;clock=0;X=Y=radius=NaN
  explored.clear();trail.length=0
 }
 // Each square of 32 x 32 chart pixels costs 1 KB. Crossing a patch
 // boundary uses floor (including west and north of the starting island).
 function patch(x,y,create){
  const key=floor(x/32)+','+floor(y/32)
  let a=explored.get(key)
  if(!a&&create)explored.set(key,a=new Uint8Array(1024))
  return a
 }
 function update(p,cells,dt){
  clock-=dt
  if(clock>0||p.y>620||p.mode==='shore')return
  clock=1/15
  const x=round(east(p)),y=round(south(p)),r=round(26+min(15,p.y*.032))
  if(X===x&&Y===y&&radius===r)return
  X=x;Y=y;radius=r
  const last=trail[trail.length-1]
  if(!last||hypot(last.x-x,(last.y-y)/squash)>4){
   trail.push({x,y})
   if(trail.length>15)trail.shift()
  }
  // Fade out at the edge of sight and keep the clearest view seen so far.
  for(let j=Y-52;j<Y+52;j++){
   const h=((j-Y)/squash)**2
   for(let i=X-80;i<X+80;){
    const end=min(X+80,(i|31)+1)
    if(i===end)break
    const a=patch(i,j,h<r*r&&i<X+r&&end>X-r)
    for(;i<end;i++){
     const n=(j&31)*32+(i&31),d=(i-X)**2+h
     if(a&&d<r*r)a[n]=max(a[n],min(255,round((r-Math.sqrt(d))*37)))
     const off=((j-Y+52)*160+i-X+80)*4
     const grid=((i+2*j)&31)===0||((i-2*j)&31)===0
     const shade=grid?11:((Math.imul(i,71)^Math.imul(j,319)^seed)&7)
     mask.data[off]=16+shade
     mask.data[off+1]=35+shade
     mask.data[off+2]=63+shade
     mask.data[off+3]=255-(a?a[n]:0)
    }
   }
  }
  f.putImageData(mask,0,0)
  c.fillStyle='#1478a3';c.fillRect(0,0,160,104)
  for(let j=Y-54;j<Y+54;j+=1)if(j%7===0){
   c.fillStyle='#a6f9fd44'
   for(let i=((j*79+seed-X)%19);i<160;i+=19)c.fillRect(i,j-Y+52,2+(j&1),1)
  }
  for(const a of cells){
   const u=round(east(a))-X,v=round(south(a))-Y
   if(abs(u)>70||abs(v)>46)continue
   c.save();c.translate(80+u,52+v)
   symbol(a)
   c.restore()
  }
  c.drawImage(fog,0,0)
 }
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function symbol({kind,id,size}){
  const cream='#fff7c9',ink='#15365b',red='#ff5a41'
  if(kind==='boat'){
   box(-3,1,7,1,ink);box(-2,2,5,1,red)
   for(let i=0;i<5;i++)box(-2+(i>>1),-i,4-(i>>1),1,cream)
  }else if(kind==='ray'||kind==='whale'){
   box(-3,0,6,2,ink);box(-2,-1,4,1,ink)
   if(kind==='whale'){
    box(3,-1,2,2,ink);box(-2,0,1,1,cream)
    box(-1,-4,1,2,cream);box(-2,-5,3,1,cream)
   }else box(0,-3,1,7,ink)
  }else{
   // Stepped contours hint at the reef, sandbar and tree canopy.
   const colors=['#148baf','#43d4d0','#91f3d9','#ffde87','#25876b','#6cce68']
   const radius=7*size
   for(let l=0;l<(kind==='shoal'?2:6);l++){
    const r=radius*(1.55-l*.21)
    for(let i=-floor(r*.56);i<=r*.56;i++){
     const span=round(Math.sqrt(r*r-i*i*3.1))
     box(round(sin(id+i*.74)*1.3)-span,i-(l>>2),span*2+1,1,colors[l])
    }
   }
   if(kind==='shoal'||size<.74)return
   if(id%3===1){
    box(-2,-7,4,8,ink);box(-1,-7,2,7,cream);box(-1,-5,2,2,red)
    box(-2,-8,4,2,red);box(-1,-7,2,1,cream)
   }else if(id%3===0){
    box(-2,-3,5,4,cream);box(0,-1,1,2,ink)
    box(-3,-4,7,2,red);box(-1,-5,3,1,red)
   }else{
    for(let i=0;i<=6;i++){
     box(-(i>>1),i-6,1+i,1,ink)
     box(-(i>>1),i-6,1+(i>>1),1,i<3?cream:'#819da8')
    }
   }
  }
 }
 const ink='#102342',gold='#ffdc78',cream='#fff9da'
 function shape(color,...pts){
  ctx.fillStyle=color;ctx.beginPath()
  for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1])
  ctx.closePath();ctx.fill()
 }
 function diamond(r,y,color){
  shape(color,0,y-r*squash,r,y,0,y+r*squash,-r,y)
 }
 function draw(p,t){
  if(!Number.isFinite(X))return
  ctx.clearRect(0,0,320,210);ctx.save();ctx.translate(160,105)
  ctx.imageSmoothingEnabled=false
  diamond(154,5,'#0b20456b');diamond(154,0,ink)
  diamond(148,0,'#c7efe4');diamond(144,0,ink)
  diamond(138,0,ink)
  ctx.save();ctx.clip()
  const dx=X-east(p),dy=Y-south(p)
  ctx.drawImage(chart,round(dx*2)-160,round(dy*2)-104,320,208)
  for(let i=0;i<trail.length;i++){
   const a=trail[i]
   ctx.globalAlpha=(i+1)/trail.length*.88;ctx.fillStyle=cream
   ctx.fillRect(round((a.x-X+dx)*2)-2,round((a.y-Y+dy)*2)-2,4,4)
  }
  ctx.restore()
  for(const dir of [-1,1]){
   const x=dir*147,y=dir*87
   shape(gold,x, -4,x+7,0,x,4,x-7,0)
   shape(gold,0,y-4,7,y,0,y+4,-7,y)
  }
  // +z is north. The arrow follows the projected nose, including the
  // foreshortening of a turn towards the horizon.
  const north=149/(S+C)
  ctx.save();ctx.translate(round(S*north),-round(C*north*squash))
  diamond(22,0,ink)
  ctx.fillStyle=gold
  ctx.fillRect(-6,-6,3,13);ctx.fillRect(3,-6,3,13)
  shape(gold,-4,-6,-2,-6,4,3,4,7,2,7,-4,-2)
  ctx.restore()
  ctx.rotate(Math.atan2(sin(theta+p.yaw),cos(theta+p.yaw)*squash))
  const pulse=1+sin(t*2.7)*.035
  ctx.scale(pulse,pulse)
  shape(ink,0,-22,15,16,0,10,-15,16)
  shape(cream,0,-17,11,12,0,7,-11,12)
  shape('#ff4c3b',0,-11,7,8,0,5,-7,8)
  ctx.restore()
 }
 return {reset,update,draw}
}
