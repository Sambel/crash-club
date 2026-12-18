// Sunlit cloud banks. Their coordinates follow the same projected world grid
// as the sea, so a turn takes us back through the same patch of vapour.
function createCumulus(c,project){
 const {round,floor,ceil,max,min,sin,cos,sqrt,abs,imul}=Math
 const smooth=(x,a,b)=>{
  const t=min(1,max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
 }
 const W=248,H=154,sprites=[]
 // Build a bumpy relief from overlapping lobes. Read its slope towards the
 // sun to get clean bands of shade, and a warm rim on the lit silhouette.
 function cloud(id){
  const cv=document.createElement('canvas')
  cv.width=W;cv.height=H
  const g=cv.getContext('2d'),image=g.createImageData(W,H)
  const heights=new Float32Array(W*H)
  let seed=41289+id*71537
  const rand=()=>(seed=imul(1664525,seed)+1013904223>>>0)/4294967296
  function lobe(x,y,r,aspect,z){
   const b=r*aspect
   for(let j=max(1,floor(y-b));j<=min(H-2,ceil(y+b));j++){
    const ny=(j-y)/b,span=r*sqrt(max(0,1-ny*ny))
    for(let i=max(1,ceil(x-span));i<=min(W-2,floor(x+span));i++){
     const n=j*W+i,h=z+sqrt(max(0,span*span-(i-x)*(i-x)))
     const d=max(0,5-abs(heights[n]-h))
     heights[n]=max(heights[n],h)+d*d*.05
    }
   }
  }
  const peak=86+rand()*70,high=16+rand()*38
  for(let i=0;i<11;i++){
   const x=32+18*i,r=18+rand()*11+10*(1-abs(i-5)/5)
   lobe(x,102+rand()*11,r,.65+rand()*.16,3+rand()*6)
  }
  for(let i=0;i<7;i++){
   const a=i/6,r=22+rand()*13
   lobe(peak-54+108*a,94-(1-abs(2*a-1))*high*.62,r,.88,11+rand()*16)
  }
  lobe(peak,103-high,32+rand()*10,.84+rand()*.16,15)
  if(id%3!==0){
   const side=peak<124?1:-1
   lobe(peak+side*49,63+rand()*21,25+rand()*12,.89,21)
   lobe(peak-side*29,87-high*.65,23,.85,19)
  }
  for(let i=0;i<7;i++){
   const a=rand()*3.14
   lobe(peak+cos(a)*32,103-high-sin(a)*33,9+rand()*11,.9,11)
  }
  for(let i=0;i<34;i++){
   const x=24+rand()*200,y=94+rand()*33,r=5+rand()*12
   lobe(x,y,r,.72,rand()*17)
  }
  const ramp=[0x899bdc,0xa0b9ee,0xbfd9fc,0xdbeefe,0xf5fbfe,0xfffcde,0xffefb4]
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const i=y*W+x,h=heights[i]
   if(!h)continue
   const facing=(heights[i-1]-heights[i+1])*.36+(heights[i+W]-heights[i-W])*.52
   const light=(104-y)*.036+(x-120)*.005+facing*.58
   const edge=!heights[i-W]||!heights[i+1]
   const rgb=ramp[edge&&light>0?6:light< -1.6?0:light<-.68?1:light<.06?2:light<.75?3:light<2.1?4:5]
   const j=i*4
   image.data[j]=rgb>>16;image.data[j+1]=rgb>>8&255;image.data[j+2]=rgb&255;image.data[j+3]=255
  }
  g.putImageData(image,0,0)
  return cv
 }
 // A different spacing, current and altitude for each deck. Local patches
 // cross from in front of the plane to behind it as the pilot climbs.
 function layer(p,t,k,w,h,ox,oy,level,spacing,depth,size,opacity,over){
  const ratio=1+(level-p.y)*.00057
  const s=k*ratio
  const u=w*.5+(ox-w*.5)*ratio+t*(5+level*.02)*s
  const v=h*.5+(oy-h*.5)*ratio-(level*.82+t*1.6)*s
  const x0=floor(-u/(spacing*s)),x1=ceil((w-u)/(spacing*s))
  const y0=floor(-v/(depth*s)),y1=ceil((h-v)/(depth*s))+1
  for(let j=y0-1;j<=y1;j++)for(let i=x0-1;i<=x1;i++){
   let hash=imul(i,174763)^imul(j,396361)^imul(level,73939)
   hash=imul(hash^(hash>>>16),0x45d9f3b)
   hash^=hash>>>16
   if((hash&7)===0)continue
   const a=(hash>>>8&255)/255,b=(hash>>>16&255)/255
   const top=level+(a-.5)*68
   const x=u+(i+.06+.88*b)*spacing*s
   const y=v+((j+.16+.68*((hash>>>24)/255))*depth+level-top+sin(t*.35+i)*6)*s
   const r=size*(.72+a*.65)*s
   const rise=r*(.54+.46*((hash>>>1&255)/255))
   if(x< -124*r||x>w+124*r||y< -60*rise||y>h+94*rise)continue
   const behind=smooth(p.y,top-66,top+42)
   const strength=opacity*(over?(1-behind)*.39:behind)
   if(strength<.005)continue
   c.globalAlpha=strength
   c.drawImage(sprites[hash>>>4&7],round(x-124*r),round(y-94*rise),round(W*r),round(H*rise))
  }
 }
 function below(p,t,k,w,h,ox,oy){
  // Spread the one-time sprite work across early frames, well below cloud base.
  if(sprites.length<8)sprites.push(cloud(sprites.length))
  const lift=smooth(p.y,116,270)
  if(!lift)return
  while(sprites.length<8)sprites.push(cloud(sprites.length))
  const high=smooth(p.y,240,470)
  c.save()
  const sky=c.createLinearGradient(0,0,w*.35,h)
  sky.addColorStop(0,'#9cc9fa');sky.addColorStop(.58,'#6fb9ed');sky.addColorStop(1,'#597ad4')
  c.globalAlpha=lift*(.29+.36*high)
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  layer(p,t,k,w,h,ox,oy,157,299,148,.87,lift*.51,false)
  layer(p,t,k,w,h,ox,oy,255,506,247,2.18,lift,false)
  layer(p,t,k,w,h,ox,oy,343,557,312,1.51,lift,false)
  c.restore()
 }
 function above(p,t,k,w,h,ox,oy){
  const lift=smooth(p.y,116,270)
  if(!lift)return
  c.save()
  layer(p,t,k,w,h,ox,oy,255,506,247,2.18,lift,true)
  layer(p,t,k,w,h,ox,oy,343,557,312,1.51,lift,true)
  const mist=lift*(1-smooth(p.y,306,400))
  if(mist){
   const [x,y]=project(p.x,p.y,p.z)
   // Little ice crystals catch the sun at the edge of a bank. Follow the
   // nearby air mass rather than sticking highlights to the screen.
   const spacing=117*k,u=ox+11*t*k,v=oy-2*t*k
   for(let i=floor(-u/spacing);i*spacing+u<w;i++)for(let j=floor(-v/spacing);j*spacing+v<h;j++){
    const shine=sin(t*1.9+i*17+j*4.3)
    if(shine<.66)continue
    const a=u+(i+.5+.45*sin(i*13.4+j*9))*spacing
    const b=v+(j+.5+.45*cos(i*24+j*7.6))*spacing
    c.globalAlpha=mist*(shine-.66)*2
    if(shine>.98)Lagoon.star(c,a,b,2,'#fffada')
    else Lagoon.box(c,a,b,2,1,'#fffada')
   }
   const veil=c.createRadialGradient(x,y,0,x,y,max(w,h)*.54)
   veil.addColorStop(0,'#fffefa00');veil.addColorStop(.6,'#edffff42');veil.addColorStop(1,'#fff4e998')
   c.globalAlpha=mist*(.82+.18*sin(t*1.3));c.fillStyle=veil;c.fillRect(0,0,w,h)
  }
  c.restore()
 }
 return {below,above}
}
