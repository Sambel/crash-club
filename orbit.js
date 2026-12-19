// The globe, its weather and the star field share the flight's random seed.
// Prepare the expensive noise in strips while the pilot is still in the lagoon.
function createOrbit(c){
 const {sin,PI,abs,sqrt,round,floor,min,max}=Math
 const clamp=x=>max(0,min(1,x))
 const fade=x=>x*x*(3-2*x)
 const smooth=x=>fade(clamp(x))
 const mix=(a,b,t)=>a+(b-a)*t
 const size=240,W=512,H=256
 function tile(w,h){
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=h
  return cv
 }
 const globe=tile(size,size),sky=tile(360,256)
 const g=globe.getContext('2d'),s=sky.getContext('2d')
 const disc=g.createImageData(size,size),stars=s.createImageData(sky.width,sky.height)
 const noise=new Float32Array(65536),ground=new Uint8Array(W*H),weather=new Uint8Array(W*H)
 const uv=new Uint32Array(size*size),light=new Uint16Array(size*size)
 const palette=[],constellation=[]
 let row,seed
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function reset(world){
  row=0;seed=world
  for(let i=0;i<noise.length;i++)noise[i]=rand()
  constellation.length=0
  for(let j=0;j<68;j++)constellation.push({x:rand(),y:rand(),phase:rand()*PI*2})
 }
 // Wrap longitude to keep both coasts and cloud belts continuous.
 function value(x,y,period=256){
  const i=floor(x),j=floor(y)&255,u=fade(x-i),v=fade(y-floor(y))
  const a=i&(period-1),b=(i+1)&(period-1),r=j*256,q=((j+1)&255)*256
  return mix(mix(noise[r+a],noise[r+b],u),mix(noise[q+a],noise[q+b],u),v)
 }
 function surface(y){
  for(let x=0;x<W;x++){
   const k=y*W+x,u=x/W,v=y/W
   const warp=value(u*8,v*8,8)-.5
   const land=.45*value(10+u*8,v*8+warp,8)+.24*value(u*16,v*16,16)+
    .16*value(u*32,v*32,32)+.09*value(u*64,v*64,64)+.06*value(u*128,v*128,128)
   const shelf=land+.035*sin(y*.11+warp*5)
   ground[k]=shelf<.31?0:shelf<.43?1:shelf<.505?2:shelf<.539?3:
    shelf<.561?4:shelf<.575?5:shelf<.612?6:shelf<.657?7:shelf<.71?8:9
   // Bend the cloud bands around a series of low-pressure centres.
   const a=u*16+warp*1.1,b=v*26+1.35*sin(4*PI*u+v*13)+warp*3
   const d=value(a,b+62,16)*.41+value(a*2,b*2,32)*.27+value(a*4,b*4,64)*.18+value(a*8,b*8,128)*.14
   weather[k]=d<.566?0:d<.598?10:d<.66?11:12
  }
 }
 function nebula(y){
  for(let x=0;x<sky.width;x++){
   const a=x/sky.width,b=y/sky.height,k=(x+y*sky.width)*4
   const r=value(a*9,b*6)
   const cloud=.5*r+.26*value(a*23,b*18)+.16*value(a*58,b*41)+.08*value(a*120,b*94)
   const milky=clamp(1-abs(b+a*.8-.78+r*.2)*2.65)
   const glow=floor(16*milky*milky*cloud)/16
   const blue=value(2*a,3*b+42)
   const point=rand()<.006+glow*.022?rand()**3*190:0
   stars.data[k]=8+glow*(129-104*blue)+point
   stars.data[k+1]=11+glow*(25+55*blue)+point
   stars.data[k+2]=36+glow*134+21*blue+point
   stars.data[k+3]=255
  }
 }
 // Precompute the sphere projection and a small set of cel-shaded palettes.
 const colors=[0x11348f,0x125ac1,0x0d88d4,0x1ac6d5,0x83efda,0xffe491,0x8ed770,
  0x46aa6e,0x247668,0x87ae88,0x86c8f2,0xd0eeff,0xfffff3]
 for(let j=0;j<40;j++)for(let i=0;i<16;i++){
  const sun=j/39,day=smooth((sun-.32)*3.3),edge=i/15
  const rim=edge*(.55+.45*sun),gold=smooth((sun-.78)*5)*edge
  const table=new Uint8ClampedArray(colors.length*3)
  for(let n=0;n<colors.length;n++){
   const rgb=colors[n],r=rgb>>16,b=rgb&255,v=rgb>>8&255
   const direct=day*(.55+.52*sun)
   table[n*3]=mix(mix(12+r*.13,r*direct,day),53,rim)+gold*224+45*edge**5
   table[n*3+1]=mix(mix(16+v*.12,v*direct,day),214,rim)+gold*74
   table[n*3+2]=mix(mix(60+b*.26,b*(.6+.4*sun),day),255,rim)
  }
  palette.push(table)
 }
 function projection(y){
  const v=(y+.5)*2/size-1
  for(let x=0;x<size;x++){
   const k=x+y*size,u=(x+.5)*2/size-1,q=1-u*u-v*v
   if(q<0)continue
   const z=sqrt(q),east=.88*u-.475*v,north=.475*u+.88*v
   const lon=round(W*(.5+Math.atan2(east,z)/(2*PI)))
   const lat=round((H-1)*(.5+Math.asin(north)/PI))
   uv[k]=lat*W+lon
   const sun=clamp(.5+.5*(.68*u-.64*v+.34*z))
   light[k]=round(sun*39)*16+round(15*(1-z)**3)
   disc.data[k*4+3]=255
  }
 }
 function prepare(){
  surface(row);nebula(row)
  if(row<size)projection(row)
  if(++row===H)s.putImageData(stars,0,0)
 }
 function spin(t,phase){
  const wind=phase+t*1.18+13
  const a=floor(phase),b=floor(wind),oceanMix=phase-a,cloudMix=wind-b
  const data=disc.data
  for(let k=0;k<uv.length;k++){
   const off=k*4
   if(!data[off+3])continue
   const coord=uv[k],base=coord&~511,col=palette[light[k]]
   const cloud=weather[base+((coord+b)&511)],next=weather[base+((coord+b+1)&511)]
   const from=3*ground[base+((coord+a)&511)],to=3*ground[base+((coord+a+1)&511)]
   // Blend across the moving meridian only. Preserve the pixel grid as the
   // globe shrinks, even when its rotation is a fraction of a texel per frame.
   for(let j=0;j<3;j++){
    const ocean=mix(col[from+j],col[to+j],oceanMix)
    data[off+j]=cloud||next?mix(cloud?col[3*cloud+j]:ocean,next?col[3*next+j]:ocean,cloudMix):ocean
   }
  }
  g.putImageData(disc,0,0)
 }
 function draw(p,t,w,h,amount){
  if(row<H){
   for(let i=0;i<3&&row<H;i++)prepare()
   if(amount>0)while(row<H)prepare()
  }
  if(amount<=0)return
  const alpha=smooth(amount/.39),unit=min(w,h)
  const rx=p.z*.64+p.x*.77,ry=p.x*.64-p.z*.77
  const cx=w*.5+unit*.055*amount,cy=h*.55+unit*.05*(1-amount)
  const r=unit*.383/(.085+.915*amount)
  c.save()
  c.imageSmoothingEnabled=false
  const starAlpha=smooth((amount-.19)/.2)
  c.globalAlpha=starAlpha
  const zoom=max(w/sky.width,h/sky.height)
  c.drawImage(sky,round((w-sky.width*zoom)/2),round((h-sky.height*zoom)/2),round(sky.width*zoom),round(sky.height*zoom))
  for(const star of constellation){
   const x=round(((star.x-rx*.008/w)%1+1)%1*w),y=round(((star.y-ry*.008/h)%1+1)%1*h)
   const twinkle=.5+.5*sin(star.phase*9+t*1.28)
   c.globalAlpha=starAlpha*(.33+.67*twinkle)
   c.fillStyle=star.phase>4?'#ffecc5':'#b8e3ff'
   c.fillRect(x,y,1,1)
   if(star.phase>5.15&&twinkle>.48){
    const len=twinkle>.96?3:1
    c.fillRect(x-len,y,len*2+1,1);c.fillRect(x,y-len,1,len*2+1)
   }
  }
  c.globalAlpha=alpha
  const glow=c.createRadialGradient(cx,cy,r*.97,cx,cy,r*1.45)
  glow.addColorStop(0,'#efffff');glow.addColorStop(.09,'#44eaff')
  glow.addColorStop(.17,'#107affad');glow.addColorStop(.39,'#6c5eff45');glow.addColorStop(1,'#612bf000')
  c.fillStyle=glow;c.fillRect(0,0,w,h)
  spin(t,p.z*.046+p.x*.019+t*.67)
  c.drawImage(globe,round(cx-r),round(cy-r),round(2*r),round(2*r))
  const x=cx+r*.727,y=cy-r*.685
  const sun=c.createRadialGradient(x,y,0,x,y,r*.85)
  sun.addColorStop(0,'#fffff6');sun.addColorStop(.09,'#fff0c1f5')
  sun.addColorStop(.19,'#ffb9608c');sun.addColorStop(.49,'#ff97602b');sun.addColorStop(1,'#ff8b6100')
  c.fillStyle=sun;c.fillRect(0,0,w,h)
  c.fillStyle='#fff9e9';c.globalAlpha=alpha*.62
  const beam=r*(.19+.03*sin(t*1.4))
  c.fillRect(round(x-beam),round(y),round(beam*2),1)
  c.fillRect(round(x),round(y-beam*.4),1,round(beam*.8))
  c.restore()
 }
 return {reset,draw}
}
