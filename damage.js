// Each building owns a 3D lattice of masonry. Tall skyscrapers can also suffer
// catastrophic structural collapse when their lower floors give way.
const N=14, FLOORS=7, STRIDE=N*N
function masonry(b){
  const floors=b.floors||FLOORS
  return {
    ...b, sw:b.sw||360, sh:b.sh||306, ox:b.ox||180, oy:b.oy||204,
    floors, dx:b.w/N, dy:b.d/N, dz:b.h/floors,
    loss:new Uint8Array(STRIDE*floors), removed:0, baseLoss:0,
    collapsing:false, collapsed:false, collapseT:0, collapseDur:1.45,
    lean:0, leanDir:1, sink:0, fallX:b.x, fallY:b.y, nextDust:0, dominoDepth:0
  }
}
function triggerCollapse(g,b,ix,iy,depth=0){
  if(b.collapsing||b.collapsed||!b.tall||(g.collapsedTowers||0)>=6)return
  b.collapsing=true;b.collapseT=0;b.nextDust=0;b.dominoDepth=depth
  // Topple toward the main intersection / Broadway!
  const tx=-b.x,ty=-b.y,td=Math.max(1,Math.hypot(tx,ty))
  const ux=tx/td,uy=ty/td
  b.fallX=b.x+ux*Math.min(125,b.h*.56)
  b.fallY=b.y+uy*Math.min(125,b.h*.56)
  // Screen X of fall direction determines lean rotation sign (+ = clockwise / right, - = CCW / left)
  const screenDx=.866*(ux-uy)
  b.leanDir=screenDx>=0?1:-1
  g.collapsedTowers=(g.collapsedTowers||0)+1
  const bonus=b.gasStation?300000:b.landmark?250000:150000
  g.award({x:b.x,y:b.y,z:b.h*.55,building:b},bonus,true)
  g.events.push({x:b.x,y:b.y,z:b.h*.3,power:2,kind:'tower'})
  if(g.state==='crash')g.timeLeft=Math.max(g.timeLeft,3.2)
  g.towerBanner={name:b.gasStation?'STATION-ESSENCE EXPLOSÉE !':b.landmark?'ONE TIMES SQUARE EFFONDRÉE !':'TOUR EFFONDRÉE !',age:0,bonus,icon:b.gasStation?'⛽':'🏢'}
}
function stepCollapses(g,h){
  for(const b of g.buildings){
    if(!b.collapsing)continue
    b.collapseT+=h
    const f=Math.min(1,b.collapseT/b.collapseDur)
    b.lean=b.leanDir*(f*f*1.22)
    b.sink=(f*f*f)*b.h*.58
    if(b.collapseT>=b.nextDust){
      b.nextDust=b.collapseT+.14
      const sx=b.x+(b.fallX-b.x)*f*.6,sy=b.y+(b.fallY-b.y)*f*.6
      g.events.push({x:sx,y:sy,z:Math.max(12,b.h*(1-f)*.5),power:.85+f*.5,kind:'collapse'})
    }
    if(f>=1){
      b.collapsing=false;b.collapsed=true;b.dirty=true
      g.events.push({x:b.fallX,y:b.fallY,z:12,power:2,kind:'towerSlam'})
      g.wave({x:b.fallX,y:b.fallY,z:10},245,1.08)
      for(const o of g.props)if(!o.broken&&Math.hypot(o.x-b.fallX,o.y-b.fallY)<185)g.breakProp(o)
      // Domino impact into adjacent skyscrapers (1 crisp domino hop so focal towers collapse dramatically!)
      if(b.dominoDepth<1){
        for(const other of g.buildings){
          if(other===b||other.collapsing||other.collapsed)continue
          const d=Math.hypot(other.x-b.fallX,other.y-b.fallY)
          if(d<220){
            strikeShop(g,other,b.fallX,b.fallY,24,380*(1-d/250),b.dominoDepth+1)
          }
        }
      }
    }
  }
}
function strikeShop(g,b,x,y,z,energy,depth=0){
  if(b.collapsing||b.collapsed)return
  const u=x-b.x+b.w/2,v=y-b.y+b.d/2
  const radius=Math.min(68,12+energy*.11)
  let changed=0,broken=0,baseBroken=0
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    const d2=((i+.5)*b.dx-u)**2+((j+.5)*b.dy-v)**2
    if(d2>radius*radius)continue
    let gap=0
    for(let k=0;k<b.floors;k++){
      const n=i+N*j+k*STRIDE
      if(b.loss[n]===255){gap++;continue}
      const force=1-Math.sqrt(d2+((k+.5)*b.dz-z)**2*.62)/radius
      const amount=gap>=3?255:Math.round(force*(135+energy*1.68)*(.88+((n*17)%19)*.014))
      if(amount<10)continue
      changed++
      b.loss[n]=Math.min(255,b.loss[n]+amount)
      if(b.loss[n]===255){gap++;broken++;if(k<3)baseBroken++}
    }
  }
  if(!changed)return
  b.dirty=true
  if(!b.touched){b.touched=true;g.damagedShops++}
  b.removed+=broken
  b.baseLoss+=baseBroken
  const point={x,y,z,building:b}
  const value=broken*100+Math.ceil((changed-broken)/6)*50
  if(value)g.award(point,value,true)
  g.events.push({x,y,z,power:Math.min(1.1,.28+energy/480),kind:'wall'})
  if(broken>=8)g.falls.push({x,y,z,delay:.19,force:Math.min(1,broken/65)})
  // If enough structural base is blown out of a tall skyscraper, bring the whole tower down!
  if(b.tall&&(b.baseLoss>=22||b.removed>=44)){
    triggerCollapse(g,b,x,y,depth)
  }
}
function wallContact(g,b,c){
  if(b.collapsed||c.z>b.h)return
  const u=c.x-b.x+b.w/2,v=c.y-b.y+b.d/2
  if(u< -36||v< -36||u>b.w+36||v>b.d+36)return
  let best=null
  for(let s=-1;s<=1;s+=.5){
    const x=u+c.c*s*(c.l-c.w),y=v+c.s*s*(c.l-c.w)
    for(let i=Math.max(0,Math.floor((x-c.w)/b.dx));i<=Math.min(N-1,Math.floor((x+c.w)/b.dx));i++)
    for(let j=Math.max(0,Math.floor((y-c.w)/b.dy));j<=Math.min(N-1,Math.floor((y+c.w)/b.dy));j++){
      const dx=Math.max(i*b.dx,Math.min(x,(i+1)*b.dx))-x,dy=Math.max(j*b.dy,Math.min(y,(j+1)*b.dy))-y
      const d=Math.hypot(dx,dy)
      if(d>=c.w||best&&best.d<=d)continue
      for(let k=Math.floor(c.z/b.dz);k<Math.min(b.floors,(c.z+17)/b.dz);k++){
        if(b.loss[i+j*N+k*STRIDE]===255)continue
        const speed=Math.hypot(c.vx,c.vy)||1
        best={d,nx:d?dx/d:c.vx/speed,ny:d?dy/d:c.vy/speed,x:x+dx+b.x-b.w/2,y:y+dy+b.y-b.d/2,z:(k+.5)*b.dz}
        break
      }
    }
  }
  if(!best)return
  const {nx,ny,x,y,z,d}=best,impact=c.vx*nx+c.vy*ny
  c.x-=nx*(c.w-d);c.y-=ny*(c.w-d)
  if(impact<=0)return
  if(impact>33){
    strikeShop(g,b,x,y,z,impact*c.mass)
    g.damage(c,impact*.85,x,y,z)
  }
  c.vx-=1.38*impact*nx;c.vy-=1.38*impact*ny
}
function renderRubble(b){
  const c=b.damaged||document.createElement('canvas')
  c.width=b.sw;c.height=b.sh;b.damaged=c
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,b.sw,b.sh)
  const ox=b.ox,oy=b.oy
  const X=(u,v)=>Math.round(ox+.866*(u-v)),Y=(u,v,z=0)=>Math.round(oy+.5*(u+v)-z)
  // Dark charred crater base
  ctx.fillStyle='#141729d8'
  ctx.beginPath()
  for(const [u,v] of [[-b.w*.58,-b.d*.58],[b.w*.58,-b.d*.58],[b.w*.58,b.d*.58],[-b.w*.58,b.d*.58]])ctx.lineTo(X(u,v),Y(u,v))
  ctx.closePath();ctx.fill()
  // Jagged concrete slabs, exposed steel rebar & shattered neon billboard chunks!
  const cols=['#434b63','#5f677d','#2c3248','#82899e',b.pop||'#ff2e7a','#ffe047','#00e5ff']
  for(let i=0;i<54;i++){
    const a=(i*137.5)%360*Math.PI/180,r=(i%9)/9
    const u=Math.cos(a)*b.w*.46*r,v=Math.sin(a)*b.d*.46*r
    const h=Math.round((1-r)*26+(i*7)%12)
    const w=8+(i*5)%14
    const col=cols[i%11===0?4:i%13===0?5:i%17===0?6:i%4]
    ctx.fillStyle='#14172b'
    ctx.fillRect(X(u,v)-w/2-1,Y(u,v,h)-1,w+2,h+5)
    ctx.fillStyle=col
    ctx.fillRect(X(u,v)-w/2,Y(u,v,h),w,Math.max(4,h*.65))
  }
  return c
}
function shopSprite(b){
  if(b.collapsed){
    if(!b.dirty&&b.damaged)return b.damaged
    b.dirty=false
    return renderRubble(b)
  }
  if(!b.touched)return b.render()
  if(!b.dirty)return b.damaged
  b.dirty=false
  const sw=b.sw,sh=b.sh,ox=b.ox,oy=b.oy
  if(!b.damaged){
    b.damaged=document.createElement('canvas');b.damaged.width=sw;b.damaged.height=sh
  }
  const ctx=b.damaged.getContext('2d')
  ctx.clearRect(0,0,sw,sh);ctx.drawImage(b.render(),0,0)
  const im=ctx.getImageData(0,0,sw,sh),rgba=new Uint32Array(im.data.buffer)
  for(let py=0;py<sh-10;py++)for(let px=18;px<sw-18;px++){
    const u=py-oy+(px-ox)/1.732+b.w/2,v=py-oy-(px-ox)/1.732+b.d/2
    let z=Math.min(b.h-.01,b.w-u-.01,b.d-v-.01)
    if(z<0||u+z<0||v+z<0)continue
    let i=Math.floor((u+z)/b.dx),j=Math.floor((v+z)/b.dy),k=Math.floor(z/b.dz)
    if(i<0||i>=N||j<0||j>=N||k<0||k>=b.floors)continue
    const n=px+sw*py,loss=b.loss[i+j*N+k*STRIDE]
    if(!loss)continue
    const noise=(px*17+py*23+(px*py)%31)%29
    if(loss<255){
      if(noise<loss/27||((px+py*2+Math.floor(py/4))%17===0&&loss>48))rgba[n]=0xff453849
      continue
    }
    const start=z
    let top=false
    while(z>=0&&i>=0&&j>=0&&k>=0&&k<b.floors&&b.loss[i+j*N+k*STRIDE]===255){
      const next=Math.max(k*b.dz,i*b.dx-u,j*b.dy-v)
      top=next===k*b.dz
      z=next-.01;i=Math.floor((u+z)/b.dx);j=Math.floor((v+z)/b.dy);k=Math.floor(z/b.dz)
    }
    const edge=start-z<3,open=z<0||i<0||j<0||k<0
    if(open&&z>=0){rgba[n]=0;continue}
    const floorBand=z>=0&&z%b.dz<1.6
    const brick=((px>>2)*7+(py>>2)*13)%19
    if(open||top){
      const rock=[0xff5b5261,0xff867275,0xff524451,0xff9f9398,0xff78665f,0xffb4a694]
      rgba[n]=rock[brick%rock.length];continue
    }
    const l=(floorBand?95:38)+brick+(edge?30:0)
    rgba[n]=0xff000000|((l+2)<<16)|((l-6)<<8)|(l+9)
  }
  ctx.putImageData(im,0,0)
  return b.damaged
}

// Store crushed panels in vehicle space. Rotation and rolling never move a dent.
function crumple(c,power,x,y,z){
  if(power<30)return
  const dx=x-c.x,dy=y-c.y
  let u=dx*c.c+dy*c.s,v=dy*c.c-dx*c.s
  const norm=Math.max(1,Math.abs(u)/c.l,Math.abs(v)/c.w)
  u/=norm;v/=norm
  const cr=Math.cos(c.roll),sr=Math.sin(c.roll)
  const dz=Math.max(-10,Math.min(10,z-c.z-9))
  const cp=Math.cos(c.pitch||0),sp=Math.sin(c.pitch||0)
  const h=dz*cp-u*sp
  u=u*cp+dz*sp
  const height=Math.max(0,Math.min(29,Math.round(9+h*cr-v*sr)))
  v=v*cr+h*sr
  const radius=Math.min(21,5+power*.036)
  if(!c.dents)c.dents=new Uint8Array(33*15*16)
  let dirty=false
  for(let i=0;i<33;i++)for(let j=0;j<15;j++){
    const d=(i*2-32-u)**2+(j*2-14-v)**2
    if(d>=radius*radius)continue
    for(let k=0;k<16;k++){
      const n=i+33*j+495*k
      const pressure=1-Math.sqrt(d+((k*2-height)*.83)**2)/radius
      if(pressure<=0||c.dents[n]===15)continue
      const amount=Math.round(pressure*(2+power*.055))
      if(!amount)continue
      c.dents[n]=Math.min(15,c.dents[n]+amount);dirty=true
    }
  }
  if(dirty){c.revision=(c.revision||0)+1;c.hotspot={u,v}}
}
