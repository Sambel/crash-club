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
 const models=[],cache=new Map()
 const stage=createStage(192,192),light=makeLight([-.45,.2,.86],.32,{ambient:1.04})
 function sprite(kind,yaw,pitch,roll){
  const n=kind===1?12:32
  const q=[yaw,pitch,roll].map(a=>Math.round(a*n/Math.PI)%(n*2))
  const key=kind+'_'+q.join('_')
  if(cache.has(key))return cache.get(key)
  const v=models[kind]??=(kind===2?flagship():plane(kind===1,kind===3))
  const M=rotZXY(...q.map(a=>a*Math.PI/n)),[x,y,z]=v.pivot
  const offset=i=>-M[i]*x-M[i+1]*y-M[i+2]*z
  stage.clear(0)
  drawVolumeInverse(stage,v,{M,bx:offset(0),by:offset(3),bz:offset(6),partId:1,sliceSpread:1},
    {originX:96,originY:96,squash:kind===3?.59:.32,lift:kind===3?.81:.96,light})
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
 return {draw,sprite}
})()
