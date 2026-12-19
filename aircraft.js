// Original voxel models. Local -Y is the nose, +Z is up.
const Aircraft=['arcade','sky'].includes(screenId)&&(()=>{
 const {createVolume,rotZXY,createStage,drawVolumeInverse,applyOutlines,makeLight}=Ply
 const rgb=n=>[n>>16,(n>>8)&255,n&255]
 const navy=rgb(0x192039),metal=rgb(0x526387),gold=rgb(0xffb524),lemon=rgb(0xffeb64),white=rgb(0xfff1cc),red=rgb(0xf53436),cyan=rgb(0x58faff)
 function plane(enemy,floats){
  const v=createVolume(89,65,41),body=enemy?rgb(0x393259):red,trim=enemy?rgb(0xff3262):white
  const b=(x,y,z,X,Y,Z,col)=>v.fillBox(44+x,32+y,14+z,44+X,32+Y,14+Z,col)
  // Tapered fuselage, engine cowling, tail and rudder.
  for(let y=-26;y<=29;y++){
   const r=y<-23?5:7-Math.max(0,y+6)*.136
   for(let z=-7;z<=7;z++)for(let x=-7;x<=7;x++){
    if(x*x+z*z>r*r)continue
    let color=y<-21?navy:y<-18?gold:y>=15&&y<=18?trim:body
    if(z===1&&y>-15)color=gold
    if(y>=-2&&y<=7&&Math.abs(x)<4&&z>2)color=navy
    v.set(44+x,32+y,14+z,color)
   }
  }
  for(const s of [-1,1]){
   for(let x=3;x<=43;x++){
    const edge=Math.max(0,x-39),sweep=Math.floor(x*(enemy?.37:.072))
    const color=x>39?body:x>=36||x>=29&&x<=31?trim:body
    for(const z of enemy?[0]:[-4,10]){
     const y=-15+sweep+(z<0?4:0)
     b(s*x,y+edge,z,s*x,y+13-edge,z+1,color)
     b(s*x,y+edge,z+1,s*x,y+edge+1,z+1,enemy?trim:gold)
     if(x<40)b(s*x,y+12,z,s*x,y+13,z,navy)
    }
    if(x<=15)b(x*s,20+(x>>2),0,x*s,29,1,x>11?trim:body)
   }
   if(!enemy)for(const x of [11,33])for(const y of [-10,-2])b(s*x,y,-4,s*x,y+1,10,navy)
   b(16*s,-18,-3,16*s,-5,-2,navy)
   if(floats){
    // Twin pontoons, with a raised bow and an ivory stripe at the waterline.
    const x=14*s
    for(const y of [-10,9])b(x,y,-10,x,y+1,-4,metal)
    for(let y=-23;y<=18;y++){
     const tip=Math.max(0,-y-17,y-13),r=tip>=4?1:tip>1?2:3,lift=Math.max(0,-y-16)>>1
     b(x-r,y,-14+lift,x+r,y,-10+lift,navy)
     b(x-r,y,-12+lift,x+r,y,-10+lift,white)
     b(x-r+1,y,-10+lift,x+r-1,y,-10+lift,y< -14?gold:red)
    }
   }else{
    b(10*s,-10,-9,10*s,-7,-4,metal)
    b(10*s,-12,-12,10*s,-6,-8,navy)
    b(10*s,-10,-11,10*s,-8,-9,gold)
   }
   for(let z=1;z<13;z++)b(s*(enemy?9:0),16+z, z,s*(enemy?9:0),30,z,z===8||z===9?trim:body)
  }
  b(-1,21,2,1,29,6,body)
  b(-3,-5,6,3,-2,10,cyan);b(-2,-4,10,2,-2,11,white)
  b(-4,1,5,4,8,11,navy);b(-3,1,9,3,7,12,enemy?metal:rgb(0x7d3630))
  b(-3,2,12,3,6,12,enemy?trim:gold)
  b(-2,-29,-2,2,-27,2,gold)
  return v.build({normals:true,pivot:[44,32,14]})
 }
 // Reverse the same sequence on re-entry. Keep one intermediate volume in
 // memory. The smaller 2D views share the normal aircraft sprite cache.
 const folds=20
 let lastFold,folded
 function orbiter(step){
  if(lastFold===step)return folded
  const f=step/folds,{round,max,min,abs,sqrt}=Math
  const mix=(a,b)=>round(a+(b-a)*f)
  const span=mix(43,26),nose=mix(28,42),tail=mix(29,35)
  const v=createVolume(89,86,39)
  const b=(x,y,z,X,Y,Z,col)=>v.fillBox(44+x,43+y,14+z,44+X,43+Y,14+Z,col)

  // The pontoons slide aft, the upper wing lowers and locks to the lower
  // wing. The cream bands and gold leading edges stay on the folding tips.
  for(const s of [-1,1]){
   for(let x=3;x<=span;x++){
    const u=x/span,edge=max(0,x-span+4)
    const color=u>.92?red:u>.82||u>.66&&u<.74?white:red
    for(const upper of [false,true]){
     const z=upper?mix(10,0):mix(-4,-2)
     const y=mix((upper?-15:-11)+u*3,-11+37*u)+edge
     const end=mix((upper?-2:2)+u*3,19+19*u)-edge
     b(s*x,y,z,s*x,end,z+1,color)
     b(s*x,y,z+1,s*x,y+1,z+1,gold)
     b(s*x,end-1,z,s*x,end,z,navy)
     if(upper&&f<.85&&(x===round(span*.76)||x===round(span*.26)))
      for(const j of [y+4,end-2])b(s*x,j,mix(-4,-2),s*x,j,z,navy)
    }
    if(x<=15)b(x*s,20+(x>>2),0,x*s,29,1,x>11?white:red)
   }
   const x=mix(14,13)*s,z=mix(-12,0)
   for(const y of [-10,9])b(x,y+mix(0,14),z,x,y+mix(0,14)+1,-3,metal)
   for(let y=-23;y<=18;y++){
    const r=min(3,24+y,19-y),h=z+round((1-f)*max(0,-y-16)/2),j=y+mix(0,16)
    b(x-r,j,h-2,x+r,j,h,navy)
    b(x-r,j,h,x+r,j,h+2,white)
    b(x-r+1,j,h+2,x+r-1,j,h+2,y< -14?gold:red)
   }
  }
  for(let z=1;z<=mix(12,21);z++)
   b(-1,mix(16,6)+z,z,1,mix(30,35),z,z>mix(10,17)?gold:z>mix(7,13)?white:red)

  // Rounded nose cone, brass collar and a flared nozzle.
  for(let y=-nose;y<=tail;y++){
   const base=y<-23?5:7-max(0,y+6)*.136
   const radius=min(13,sqrt((y+nose+1)*6),15-max(0,y-7)*.36)
   const r=base*(1-f)+f*(y>25?6+(y-25)*.37:radius)
   let color=y< -21?navy:y< -18?gold:y>=15&&y<=18?white:red
   if(f>.18)color=y< -21?red:y< -18?gold:y<9?white:y<21?red:y<25?gold:y<29?navy:y<33?metal:navy
   for(let z=-Math.floor(r);z<=r;z++){
    const x=Math.floor(sqrt(r*r-z*z))
    b(-x,y,z,x,y,z,z===1&&y>-16&&y<20?gold:color)
    if(y===tail&&f>.45&&abs(z)<r-2)b(-x+2,y,z,x-2,y,z,cyan)
   }
  }
  // Bubble canopy with a dark gasket and a small sun glint.
  const glass=rgb(0x1571b9)
  for(let y=-9;y<=9;y++)for(let x=-7;x<=7;x++){
   const d=(y/10)**2+(x/8)**2
   if(d>=1)continue
   const z=mix(6,11),top=z+round(sqrt(1-d)*6),j=y+mix(2,-5)
   const u=round(x*(.58+.42*f))
   b(u,j,z-3,u,j,top,d>.73?navy:y< -3?cyan:glass)
   if(x>=-4&&x<=-2&&y>=-6&&y<0)b(u,j,top,u,j,top,white)
  }
  folded=v.build({normals:true,pivot:[44,43,14]})
  lastFold=step
  return folded
 }
 function flagship(){
  const v=createVolume(163,49,71)
  for(let x=-69;x<=69;x++){
   const radius=22*Math.sqrt(1-(x/70)**2)
   for(let z=-22;z<=22;z++)for(let y=-22;y<=22;y++){
    if(y*y+z*z>radius*radius)continue
    const stripe=Math.round(12*Math.atan2(z,y)/Math.PI)
    let col=stripe%2?rgb(0x494065):rgb(0x625781)
    if(z>7)col=stripe%2?rgb(0x9389ab):rgb(0xb3a7b3)
    if(z< -6)col=rgb(0x312c50)
    if(Math.abs(x)%26<2)col=navy
    if(Math.abs(x)>39&&Math.abs(x)<50||Math.abs(x)<=7)col=red
    if(Math.abs(x)===39||Math.abs(x)===50)col=gold
    if(Math.abs(x)<10&&Math.abs(z)<9)col=navy
    if(Math.abs(z)<6&&Math.abs(x)<7&&Math.abs(x)+Math.abs(z)<10)col=white
    if((z===0||z===1||z===-1)&&Math.abs(x)>1&&Math.abs(x)<5)col=navy
    v.set(x+81,y+24,z+42,col)
   }
  }
  v.fillBox(54,18,14,109,30,22,navy).fillBox(64,19,10,100,29,17,metal)
  for(let x=68;x<99;x+=4)v.fillBox(x,18,14,x+1,30,15,lemon)
  for(const x of [18,144]){
   v.fillBox(x-8,23,26,x+8,25,61,red).fillBox(x-9,24,54,x+9,25,56,white)
   v.fillBox(x-8,6,40,x+8,42,42,red)
  }
  for(const x of [38,81,124]){
   v.fillBox(x-2,20,7,x+2,28,30,navy)
   v.fillBox(x-6,16,5,x+6,32,14,navy)
   v.fillBox(x-4,15,6,x+4,33,13,gold)
   v.fillBox(x-3,14,7,x+3,34,12,red)
  }
  return v.build({normals:true,pivot:[81,24,42]})
 }
 // Hang glider for Free Flight: a striped delta sail on its keel, a king post,
 // the triangular control bar and the pilot lying in a harness below.
 function glider(){
  const v=createVolume(89,65,41)
  const b=(x,y,z,X,Y,Z,col)=>v.fillBox(44+x,32+y,14+z,44+X,32+Y,14+Z,col)
  const sky=rgb(0x3fb8ff)
  for(const s of [-1,1])for(let x=0;x<=43;x++){
   const tip=Math.max(0,x-39)
   const front=Math.round(-24+x*.6+tip*.8),back=Math.round(11-x*.09-tip*.9)
   // Spanwise panels, with a thin cream seam between the colours.
   const color=x<6?white:x<16?red:x<18?white:x<29?gold:x<31?white:x<40?sky:red
   const z=6-(x>>4)
   b(s*x,front,z,s*x,back,z+1,color)
   b(s*x,front,z+1,s*x,front+1,z+1,navy)
   b(s*x,back,z,s*x,back,z,navy)
  }
  b(0,-25,4,0,12,5,navy)
  b(0,-3,8,0,-2,13,metal);b(0,-3,14,0,-2,14,lemon)
  // Control bar: two down tubes from the hang point to the base bar.
  for(let i=0;i<=14;i++){
   const f=i/14,x=Math.round(11*f),y=Math.round(-4-7*f),z=Math.round(4-15*f)
   for(const s of [-1,1])b(s*x,y,z,s*x,y,z,metal)
  }
  b(-11,-11,-11,11,-11,-11,navy);b(-9,-11,-10,9,-11,-10,metal)
  b(0,-1,-3,0,0,3,navy)
  // Pilot in a prone harness: gold helmet forward, cocoon trailing behind.
  for(let y=-6;y<=11;y++){
   const r=y<-2?2:y>7?1:2
   b(-r,y,-7,r,y,-4,y>=1&&y<=2?red:navy)
   if(y>-3&&y<7)b(-1,y,-3,1,y,-3,rgb(0x2a7bc0))
  }
  b(-2,-11,-7,2,-7,-3,gold);b(-1,-12,-6,1,-12,-4,navy);b(-1,-11,-3,1,-9,-2,lemon)
  for(const s of [-1,1])b(s*3,-9,-8,s*3,-6,-6,rgb(0xf7914b))
  return v.build({normals:true,pivot:[44,32,14]})
 }
 const GLIDER='deltaplane'
 let gliderModel
 const models=[],cache=new Map()
 const stage=createStage(192,192),light=makeLight([-.45,.2,.86],.32,{ambient:1.04})
 function sprite(kind,yaw,pitch,roll){
  const n=kind===1?12:32
  const q=[yaw,pitch,roll].map(a=>Math.round(a*n/Math.PI)%(n*2))
  const key=kind+'_'+q.join('_')
  if(cache.has(key))return cache.get(key)
  const v=kind===GLIDER?(gliderModel??=glider()):kind>3?orbiter(kind-3):(models[kind]??=(kind===2?flagship():plane(kind===1,kind===3)))
  const M=rotZXY(...q.map(a=>a*Math.PI/n)),[x,y,z]=v.pivot
  const offset=i=>-M[i]*x-M[i+1]*y-M[i+2]*z
  // Free Flight craft use the steeper camera of the floatplane.
  const steep=kind===GLIDER||kind>=3
  stage.clear(0)
  drawVolumeInverse(stage,v,{M,bx:offset(0),by:offset(3),bz:offset(6),partId:1,sliceSpread:1},
    {originX:96,originY:96,squash:steep?.59:.32,lift:steep?.81:.96,light})
  applyOutlines(stage,{outlineCol:0xff321626,creaseDepth:6})
  const cv=document.createElement('canvas'),s=kind===2?192:110
  cv.width=cv.height=s
  cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(stage.buf32.buffer),192,192),s/2-96,s/2-96)
  if(cache.size>=240)cache.delete(cache.keys().next().value)
  cache.set(key,cv)
  return cv
 }
 function draw(c,kind,x,y,width,yaw=0,pitch=0,roll=0){
  const cv=sprite(kind,yaw,pitch,roll)
  const size=Math.round(width*cv.width/(kind===2?154:89))
  c.drawImage(cv,Math.round(x-size/2),Math.round(y-size/2),size,size)
 }
 return {draw,sprite,folds,GLIDER}
})()
