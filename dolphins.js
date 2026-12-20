// A route belongs to a patch of ocean. Only the island seed and the flight
// clock determine who swims past, even when the pilot is exploring on foot.
function createDolphins(c,project,theta,stream){
 const {sin,cos,PI,abs,max,min,round,floor,atan2}=Math,tau=2*PI
 const {line,box,oval}=Lagoon
 let pods=[],sprite
 function point(route,angle,lane){
  const u=(route.rx+lane)*cos(angle),v=(route.rz+lane)*sin(angle)+9*sin(angle*2)
  return [route.x+route.cs*u-route.sn*v,route.z+route.sn*u+route.cs*v]
 }
 function clear(route,land){
  // Reserve room for the outside swimmers, their flukes and the bends
  // between samples. Discard a route if any part crosses a beach.
  for(let n=0;n<32;n++){
   const [x,z]=point(route,n*tau/32,0)
   for(const a of land)if((x-a.x)**2+(z-a.z)**2<(103*a.size+58)**2)return false
  }
  return true
 }
 function region(cx,cz,cells){
  const land=cells.filter(a=>a.kind==='land')
  pods=[]
  for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
   const home=i===0&&j===0,r=stream(i+713,j-117)
   if(!home&&(r()>.57||i===0&&j===1))continue
   // Look for channels between islands. A shorter crossing in the inlet
   // gives both aircraft a chance to see their first pod on departure.
   const x=i*460,z=home?242:j*460
   const nearby=land.filter(a=>abs(a.x-x)<490&&abs(a.z-z)<490)
   for(let n=0;n<5;n++){
    const angle=home?.56-n*.24:r()*PI
    const route={x:x+(home?0:r()*132-66),z:z+(home?0:r()*132-66),
     rx:home?101-12*n:118+r()*47,rz:home?58-n*5:74+r()*29,cs:cos(angle),sn:sin(angle)}
    if(!clear(route,nearby))continue
    const dir=r()<.5?1:-1,count=home?3:2+floor(r()*3)
    const phase=home?-dir*2.15:r()*tau,speed=(30+r()*8)/route.rx
    const members=[]
    for(let m=0;m<count;m++){
     members.push({lane:[0,-22,21,4][m],lag:[0,57,104,161][m]+r()*9,
      size:m===0?1:m===count-1?.69+r()*.13:.87+r()*.12,
      beat:r()*tau,period:5.4+2.7*r(),delay:(home?1.64:5*r())+m*.76})
    }
    pods.push({...route,dir,phase,speed,members})
    break
   }
  }
 }
 function swim(route,d,t){
  const f=route.speed*t-d.lag/route.rx+.045*sin(t*.82+d.beat)
  const angle=route.phase+route.dir*f
  const lane=d.lane+4*sin(t*.72+d.beat)
  const [x,z]=point(route,angle,lane)
  return {x,z}
 }
 function jump(d,t){
  // Alternate a high breach with a quieter roll. Continue the arc below
  // the surface, then ease into a shallow dive before the next approach.
  const cycle=round((t-d.delay)/d.period),age=t-d.delay-cycle*d.period
  const high=cycle%3!==1,half=high?.88:.63,peak=high?16:4
  const h=peak*(1-(age/half)**2)
  const depth=12+3*sin(t*1.7+d.beat)
  const height=h>0?h:depth*(Math.exp(h/depth)-1)
  return {age,half,height,pitch:Math.atan(-2*peak*age/(half*half*36))*Math.exp(min(0,h)/depth)}
 }
 // Foam is anchored to the point where the body crossed the waterline.
 function splash(route,d,t,age,k,impact){
  if(age<0||age>1.45)return
  const {x,z}=swim(route,d,t-age),[u,v]=project(x,0,z)
  const r=(5+age*17)*k*d.size
  c.globalAlpha=(1-age/1.45)**2*(impact?.88:.59)
  c.lineWidth=max(1,k*1.3);c.strokeStyle='#e3fff8'
  for(let i=0;i<3;i++){
   const a=i*2.1+d.beat+age*.5
   c.beginPath();c.ellipse(u,v,r,r*.52,0,a,a+1.6);c.stroke()
  }
  for(let i=0;i<13;i++){
   const life=(impact?.68:.49)*(.72+.28*sin(i*7)),f=age/life
   if(f>=1)continue
   const a=i*2.4+d.beat,distance=k*(3+f*(10+i%6*2))
   const rise=4*f*(1-f)*life*(12+i%5*4)*k
   box(c,u+distance*cos(a),v+distance*sin(a)*.55-rise,max(1,k*1.5),max(1,k*2),i%2?'#ffffff':'#abfff7')
  }
  c.globalAlpha=1
 }
 function draw(t,k,w,h){
  const visible=[]
  for(const route of pods){
   const [x,y]=project(route.x,0,route.z),pad=260*k
   if(x<-pad||x>w+pad||y<-pad||y>h+pad)continue
   for(const d of route.members){
    const pos=swim(route,d,t),[u,v]=project(pos.x,0,pos.z)
    if(u< -100*k||u>w+100*k||v< -90*k||v>h+90*k)continue
    const {age,half,height,pitch}=jump(d,t)
    const ahead=swim(route,d,t+.045)
    const yaw=theta+atan2(ahead.x-pos.x,ahead.z-pos.z)
    const scale=k*d.size
    if(height>0){
     c.save();c.translate(u,v);c.rotate(atan2(-.59*cos(yaw),sin(yaw)))
     oval(c,0,0,15*scale,3.8*scale,'#123d7561');c.restore()
    }
    splash(route,d,t,age+half,k,false)
    splash(route,d,t,age-half,k,true)
    visible.push({u,v,scale,yaw,pitch,height,d})
   }
  }
  if(!visible.length)return
  sprite??=createDolphinSprite()
  visible.sort((a,b)=>a.v-b.v)
  for(const {u,v,scale,yaw,pitch,height,d} of visible){
   const flex=min(1,max(0,(height+6)/11))
   const tail=(1-flex)*4*sin(t*6+d.beat)+flex*(-3+sin(t*4+d.beat))
   const image=sprite(yaw,pitch,tail,height/d.size)
   const side=round(64*scale)
   c.drawImage(image,round(u-side/2),round(v-height*.82*k-side/2),side,side)
   if(abs(height+5)<5){
    c.globalAlpha=.72*(1-abs(height+5)/5)
    const sn=sin(yaw),cs=cos(yaw)
    for(const dir of [-1,1]){
     const x=u+dir*cs*4*scale,y=v+dir*sn*2.36*scale
     line(c,x,y,x+(dir*cs*4-sn*12)*scale,y+(dir*sn*4+cs*12)*.59*scale,'#dcfff6',max(1,scale))
    }
    c.globalAlpha=1
   }
  }
 }
 return {region,draw,swim,get pods(){return pods}}
}

// Same voxel lighting and orthographic view as the aircraft. Local -Y is
// the nose. Only the tail stock flexes, with a pair of horizontal flukes.
function createDolphinSprite(){
 const {createVolume,rotZXY,createStage,drawVolumeInverse,applyOutlines,makeLight}=Ply
 const {abs,round,max,min}=Math
 const ink=[16,32,63],back=[51,93,154],side=[92,162,210],belly=[224,251,249],silver=[141,212,234]
 const models=new Map()
 function model(bend){
  const v=createVolume(25,49,29)
  const put=(x,y,z,col)=>v.set(12+x,24+y,13+z,col)
  // Spine stations: length, half-width, half-height, centre height.
  const rings=[[-22,1,1,-1],[-17,2,1,-1],[-16,3,3,0],[-13,4,4,0],
   [-7,5,5,1],[0,5,5,1],[7,3,4,0],[14,1.5,2,-2],[18,1,1,-3]]
  const arch=y=>round(bend*(max(0,y)/18)**2)
  for(let i=1;i<rings.length;i++){
   const [start,w,h,z0]=rings[i-1],[end,W,H,z1]=rings[i]
   for(let y=start;y<=end;y++){
    const f=(y-start)/(end-start),rx=w+(W-w)*f,rz=h+(H-h)*f,mid=z0+(z1-z0)*f
    for(let x=-5;x<=5;x++)for(let z=-6;z<=6;z++){
     const a=(z-mid)/rz
     if((x/rx)**2+a*a>1.05)continue
     const col=a<-.31?belly:a<.04?silver:a<.52?side:back
     put(x,y,z+arch(y),col)
    }
   }
  }
  for(const s of [-1,1]){
   // Eye, mouth, pectoral fin and forked tail.
   for(let y=-13;y<-11;y++)for(let z=0;z<=1;z++)put(4*s,y,z,ink)
   for(let y=-21;y<-14;y++)put(s*(y< -18?1:2),y,-1,ink)
   for(let j=0;j<=7;j++){
    for(let y=-9+j;y<=-4+round(.45*j);y++)put(s*(j+3),y,-1-round(.48*j),back)
   }
   for(let j=0;j<=9;j++){
    const z=-3+bend+round(.18*j)
    for(let y=16+round(j*j*.067);y<=20+round(.44*j);y++)put(s*j,y,z,y===16?side:back)
   }
  }
  // Swept dorsal fin and a sunlit ridge on the melon.
  for(let j=0;j<7;j++)for(let y=-3+round(j*.85);y<=4+round(j*j*.07);y++)put(0,y,5+j,back)
  for(let y=-12;y<=-7;y++)put(-1,y,round(5+(y+12)/5),silver)
  return v.build({normals:true,pivot:[12,24,13]})
 }
 const stage=createStage(64,64),light=makeLight([-.5,.2,.9],.59,{ambient:1.04})
 const cv=document.createElement('canvas');cv.width=cv.height=64
 const g=cv.getContext('2d'),image=g.createImageData(64,64)
 const pixels=new Uint32Array(image.data.buffer)
 return (yaw,pitch,tail,height)=>{
  const bend=round(tail)
  if(!models.has(bend))models.set(bend,model(bend))
  const v=models.get(bend),M=rotZXY(yaw,-pitch,0)
  const offset=i=>-M[i]*12-M[i+1]*24-M[i+2]*13
  stage.clear(0)
  drawVolumeInverse(stage,v,{M,bx:offset(0),by:offset(3),bz:offset(6)},
   {originX:32,originY:32,squash:.59,lift:.81,light})
  applyOutlines(stage,{outlineCol:0xff492511})
  pixels.set(stage.buf32)
  // Invert the camera projection per pixel. The nose breaks the surface
  // first on ascent, while the tail still shows through the blue water.
  for(let i=0;i<pixels.length;i++)if(pixels[i]){
   const y=(i>>6)-32
   const z=height+.59*stage.zBuf[i]-.81*y
   if(!stage.idBuf[i]){
    // Use the nearest filled pixel for the outline at the waterline.
    const depth=max(stage.zBuf[i-1],stage.zBuf[i+1],stage.zBuf[i-64],stage.zBuf[i+64])
    if(height+.59*depth-.81*y<0)pixels[i]=0
   }else if(z<0){
    const alpha=round(max(30,165+z*8))
    pixels[i]=(alpha<<24)|0x73380c
   }else if(z<.9)pixels[i]=0xffedfff1
  }
  g.putImageData(image,0,0)
  return cv
 }
}
