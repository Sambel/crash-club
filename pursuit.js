// Size the visible road in world units. The isometric road runs up and
// right, so a narrow screen needs extra distance along its short axis.
function roadView(speed,y,w,h){
  const narrow=Math.max(0,Math.min(1,(1.28-w/h)/.82))
  const pace=Math.max(0,Math.min(1,(speed-80)/1540))
  const approach=Math.max(0,Math.min(1,(1660-y)/1110))
  const reveal=approach*approach*(3-2*approach)
  const scale=.86/(1+pace*(1.05+.81*narrow))
  const wide=.51-.16*narrow
  return {
    scale:scale+Math.min(0,wide-scale)*reveal,
    lead:.09+.15*pace+.045*reveal
  }
}
function warningDistance(speed){
  return Math.max(1460,speed*1.52)
}

function setupPursuit(g){
  g.strikes=g.dodges=g.hits=g.feedback=0
  g.roadblockBanner=null
  g.roadblocks=[
    {x:72,  y:7350, halfW:54, broken:false, passed:false, warned:false, shots:0, nextShot:0, flash:-9, aimX:72, aimY:7350, cx:72, cy:7350, cz:0, cvx:0, cvy:0, cvz:0, ca:Math.PI*.16, cspin:0},
    {x:-72, y:4750, halfW:54, broken:false, passed:false, warned:false, shots:0, nextShot:0, flash:-9, aimX:-72, aimY:4750, cx:-72, cy:4750, cz:0, cvx:0, cvy:0, cvz:0, ca:-Math.PI*.16, cspin:0},
    {x:68,  y:2150, halfW:54, broken:false, passed:false, warned:false, shots:0, nextShot:0, flash:-9, aimX:68, aimY:2150, cx:68, cy:2150, cz:0, cvx:0, cvy:0, cvz:0, ca:Math.PI*.14, cspin:0}
  ]
  g.heli={wait:1.55,x:-26,y:10327,z:85,vz:0,turn:0,phase:'hunt',rotor:0}
  g.pickups=[[24,2750,1],[-70,2300,g.map==='miami'?1:0],[70,1850,1],[-24,1320,g.map==='miami'?1:0],[24,800,0]].map(([x,y,n])=>({x,y,z:13,n}))
  for(let i=0;i<10;i++)g.pickups.push({x:[24,-70,70,-24,24,110,-70][i%7],y:10022-i*715,z:13,n:g.map==='miami'?i%2===0:i%3===0})
  g.boost=0
  g.people=[]
  if(g.map==='highway'||g.track)return
  for(let side of [-1,1]){
    for(let i=0;i<142;i++)g.people.push({x:side*(156+i%3*11),y:(g.map==='times'?282:184)+i*88,axis:'y',i})
    if(g.map==='times'){
      // West pavement and café tables on the pedestrian island.
      for(let i=0;i<(side<0?12:6);i++)g.people.push({x:side<0?-178+i%3*9:61+i%2*28,
        y:side<0?115-49*i:97-i*28,axis:'y',i})
      continue
    }
    for(let i=0;i<12;i++){
      g.people.push({x:side*(179+56*i),y:i%2?174:-163,axis:'x',i})
      g.people.push({x:side*(155+i%3*10),y:-179-57*i,axis:'y',i})
    }
  }
}
function downHeli(g){
  const a=g.heli
  if(a.phase!=='hunt')return
  a.phase='fall';a.vz=52
  a.vx=(a.x>0?-1:1)*85;a.vy=-152
  g.events.push({x:a.x,y:a.y,power:.8,kind:'wall'})
}
function pursuitStep(g,h){
  const a=g.heli,p=g.player
  updateGunner(g,h)
  updateRoadblocks(g,h)
  if(g.roadblockBanner&&(g.roadblockBanner.age+=h)>1.15)g.roadblockBanner=null
  if(g.towerBanner&&(g.towerBanner.age+=h)>2.2)g.towerBanner=null
  g.boost=Math.max(0,g.boost-h)
  if(g.state==='drive')for(const b of g.pickups){
    if(b.taken||Math.abs(p.y-b.y)>p.l+6||Math.abs(p.x-b.x)>p.w+14)continue
    if(b.n&&g.braking)continue
    b.taken=true
    if(b.n){g.boost=.86;g.speed=Math.min(g.spec.nitroMax,g.speed+g.spec.nitroAdd)}
    else g.award(b,15000,true)
    g.events.push({kind:b.n?'nitro':'cash'})
  }
  if(a.phase!=='wreck')a.rotor+=h*(a.phase==='hunt'?24:13)
  if(a.phase==='hunt'){
    const approach=Math.min(1,Math.max(0,(850-p.y)/500))
    a.x+=((p.x*.42-60+22*Math.sin(g.chaseTime*2))*(1-approach)-12*approach-a.x)*h*5
    a.y+=(Math.max(136,p.y+22)-a.y)*h*9+ (p.y>136?p.vy*h:0)
    a.z+=(104-approach*50+4*Math.sin(g.chaseTime*3)-a.z)*h*6
    if(g.state==='crash')a.z+=h*60
    if(g.airborne||g.state==='crash'){
      for(const c of g.cars)if((c.player||c.hit)&&Math.abs(c.z+10-a.z)<22&&Math.hypot(a.x-c.x,a.y-c.y)<33){
        downHeli(g);c.spin+=5;break
      }
    }
  }else if(a.phase==='fall'){
    a.turn+=h*10;a.vz-=340*h;a.z+=a.vz*h;a.x+=a.vx*h;a.y+=a.vy*h
    if(a.z<0){
      a.phase='wreck';a.z=0
      if(g.state==='drive'){g.state='crash';g.airborne=false;p.hit=true;p.vy*=.35;p.pitch=0}
      g.shock(a.x,a.y,230);g.award(a,50000,true);g.bursts++
      g.events.push({x:a.x,y:a.y,power:2,kind:'heli'})
      g.wave(a,189,.84)
      for(const o of g.props)if(!o.broken&&Math.hypot(o.x-a.x,o.y-a.y)<164)g.breakProp(o)
    }
  }
  for(const person of g.people){
    if(person.flee)person.panic+=h
    if(person.hit){person.age+=h;continue}
    const alert=()=>{
      if(person.flee)return
      person.flee=true;person.panic=0
      g.events.push({kind:'panic',x:person.x,y:person.y})
    }
    if(!person.flee&&g.state==='drive'&&p.y<480&&p.y>person.y&&p.y-person.y<260&&Math.abs(person.x-p.x)<193)alert()
    const k=person.axis
    person[k]+=h*(person.flee?Math.sign(person[k])*54:Math.sin(g.chaseTime*1.1+person.i)*9)
    if(g.state!=='crash'||Math.abs(person[k])>540)continue
    for(const c of g.cars){
      if(!c.hit||Math.abs(c.x-person.x)>160||Math.abs(c.y-person.y)>160)continue
      if(Math.hypot(person.x-c.x-.22*c.vx,person.y-c.y-.22*c.vy)<93)alert()
      if(c.z>17)continue
      const x=person.x-c.x,y=person.y-c.y
      if(Math.abs(x*c.c+y*c.s)<c.l+2&&Math.abs(y*c.c-x*c.s)<c.w+2&&Math.hypot(c.vx,c.vy)>35){
        alert();person.hit=true;person.age=0;break
      }
    }
  }
}
function drawWalker(ctx,b,t){
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const dark='#22243d',skin=['#f5ba88','#a96748','#ffd4af'][b.i%3]
  if(b.flee&&b.panic<.85){
    const f=b.panic/.85
    if(!b.hit&&f<.67){
      const y=-43-Math.round(4*Math.sin(f*7))
      rect(-6,y,12,16,dark);rect(-5,y+1,10,14,'#ffec61')
      rect(-1,y+3,3,6,'#ad2030');rect(-1,y+11,3,2,'#ad2030')
    }
    for(let i=-1;i<=1;i++){
      ctx.save()
      ctx.translate(i*f*38,-22-44*Math.sin(f*Math.PI)+18*f)
      ctx.rotate(i*.53+f*(i||.4)*7)
      ctx.scale(1,Math.max(.35,Math.abs(Math.cos(f*9+i))))
      ctx.globalAlpha=Math.min(1,5*(1-f))
      rect(-7,-4,14,9,'#103a33');rect(-6,-3,12,7,'#29ac5e')
      rect(-5,-2,10,3,'#9bff95');rect(-1,-4,3,8,'#ffce46')
      ctx.restore()
    }
  }
  if(b.hit){
    for(let j=0;j<20;j++){
      const r=Math.min(1,b.age*5)*(4+j*.61)
      rect(Math.round(Math.sin(j*4)*r),Math.round(Math.cos(j*4)*r*.58),j<8?4:2,2,j%2?'#981934':'#cd2135')
    }
    rect(-7,-3,14,4,dark);rect(5,-4,4,4,skin);return
  }
  const stride=Math.round(2*Math.sin(t*(b.flee?.022:.007)+b.i))
  rect(-4,-1,10,3,'#22223d55')
  rect(-3+stride,-7,3,7,dark);rect(1-stride,-7,3,7,dark)
  rect(-4,-15,8,9,dark);rect(-3,-14,6,7,['#fd8c37','#37ded8','#f55182','#fff6c1','#5b78f4'][b.i%5])
  rect(-5,-12+stride,2,5,skin);rect(3,-12-stride,2,5,skin)
  rect(-3,-20,6,6,skin);rect(-4,-21,7,3,dark);rect(-4,-19,2,4,dark)
}
function drawPickups(ctx,g,t){
  for(const b of g.pickups){
    if(b.taken)continue
    ctx.save();ctx.translate(Math.round(.866*(b.x-b.y)),Math.round(.5*(b.x+b.y)))
    ctx.fillStyle='#19203f88';ctx.beginPath();ctx.ellipse(0,0,15,6,0,0,7);ctx.fill()
    ctx.translate(0,-16+Math.round(3*Math.sin(t*.005)))
    for(const [r,c] of [[15,'#152044'],[13,b.n?'#54fffe':'#ffce36'],[10,b.n?'#1675b7':'#ce6817']]){
      ctx.fillStyle=c;ctx.beginPath()
      for(let j=0;j<8;j++)ctx.lineTo(Math.round(r*Math.cos(.393+j*.7854)),Math.round(r*Math.sin(.393+j*.7854)))
      ctx.fill()
    }
    ctx.fillStyle='#fffee6'
    if(b.n){ctx.beginPath();for(const [x,y] of [[0,-9],[-6,1],[0,1],[-3,9],[7,-2],[1,-2],[5,-9]])ctx.lineTo(x,y);ctx.fill()}
    else {ctx.font='13px pixel';ctx.textAlign='center';ctx.fillText('$',1,7)}
    ctx.restore()
  }
}
function drawHeli(ctx,g,t,ground){
  const a=g.heli,p=g.player,live=a.phase==='hunt',wreck=a.phase==='wreck'
  const x=Math.round(.866*(a.x-a.y)),y=Math.round(.5*(a.x+a.y))
  ctx.save();ctx.translate(x,y)
  const ink='#161d38',white='#fffbe7',blue='#2a67cd'
  function oval(x,y,w,h,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fill()}
  if(ground){
    oval(0,0,30,13,'#14152a55')
    if(live){
      const dx=.866*(p.x-p.y)-x,dy=.5*(p.x+p.y)-y
      oval(dx,dy,37,18,'#fffabc48')
      ctx.fillStyle='#fff9ab22';ctx.beginPath();ctx.moveTo(16,-a.z);ctx.lineTo(dx-34,dy);ctx.lineTo(dx+34,dy);ctx.fill()
    }
    ctx.restore();return
  }
  ctx.translate(0,-a.z-(live?3*Math.sin(t*.004):0))
  const angle=-Math.PI/4+a.turn
  const proj=(u,v,z)=>[Math.round(1.225*(u*Math.cos(angle)-v*Math.sin(angle))),Math.round(.707*(u*Math.sin(angle)+v*Math.cos(angle))-z)]
  function line(u,v,z,U,V,Z,w,c){
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...proj(u,v,z));ctx.lineTo(...proj(U,V,Z));ctx.stroke()
  }
  if(!wreck){
    for(const side of [-1,1]){
      line(-16,side*10,-13,17,side*10,-13,3,ink)
      for(const i of [-10,10])line(i,side*7,-5,i,side*10,-13,2,ink)
    }
    line(-8,0,3,-50,0,10,7,ink);line(-8,0,5,-50,0,12,3,white)
    line(-50,0,10,-54,0,23,6,blue);line(-50,0,10,-54,0,23,2,white)
    const q=Math.sin(a.rotor*2)*9,r=Math.cos(a.rotor*2)*9
    line(-51-q,2,13-r,-51+q,2,13+r,3,ink)
  }
  for(let z=-9;z<=12;z++){
    const s=Math.sqrt(1-((z-1)/11)**2)
    for(let j=0;j<100;j++){
      const u=Math.cos(.06283*j)*23*s,v=Math.sin(.06283*j)*12*s
      if(u*Math.sin(angle)+v*Math.cos(angle)<0 && z<9)continue
      let col=z<-5?ink:z<0?blue:z<8?white:'#b4cde1'
      if(z>0&&z<10&&u> -10&&Math.abs(u-5)>1.3&&Math.abs(v)>1.2)col=z>6?'#72cce1':z>4?'#335f88':ink
      if(z===-1&&u>-11&&u<1)col=0===j%3?white:blue
      if(wreck)col=z>7?'#515168':'#27253b'
      ctx.fillStyle=col;ctx.fillRect(...proj(u,v,z),3,3)
    }
  }
  if(!wreck){
    line(-10,0,11,4,0,11,7,ink);line(-3,0,12,-3,0,19,3,ink)
    const [rx,ry]=proj(-3,0,19)
    oval(rx,ry,55,31,'#afdcf22a')
    for(let i=0;i<4;i++){
      const b=a.rotor+i*Math.PI/2
      const blade=(r,c,w)=>{ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx+Math.cos(b)*r,ry+Math.sin(b)*r*.56);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
      blade(55,'#ffcc42',3);blade(51,ink,3)
    }
    oval(rx,ry,4,3,white)
    const [lx,ly]=proj(-11,2,13)
    oval(lx,ly,5,3,t%280<140?'#ff2637':'#138bff');oval(lx,ly,2,1,white)
  }
  if(live)drawGunner(ctx,g,t,x,y)
  if(!live)for(let i=0;i<10;i++){
    let f=(t*.0016+i*.1)%1
    ctx.fillStyle=f<.24?'#ff681c':'#3e3647';ctx.globalAlpha=1-f
    ctx.fillRect(-6-20*f,-14-65*f,9+10*f,10+10*f)
  }
  ctx.restore()
}

// The reticle follows the road longitudinally, but commits to one lane before firing.
function updateGunner(g,h){
  const a=g.heli,p=g.player
  if(g.state!=='drive'||a.phase!=='hunt'||p.y<860||g.rolling){
    a.aim=null
    return
  }
  g.feedback=Math.max(0,g.feedback-h)
  if(!a.aim){
    const nearBlock=g.roadblocks&&g.roadblocks.some(r=>!r.broken&&p.y>r.y-40&&p.y-r.y<960)
    if(g.charge||nearBlock||p.y<2600||(a.wait-=h)>0)return
    a.aim={x:p.x,age:0,rounds:0,hit:false}
    g.events.push({kind:'target'})
  }
  const q=a.aim
  q.age+=h
  if(q.age<.84){q.x+=(p.x-q.x)*h*17;return}
  if(!q.lock){q.lock=true;q.x=p.x;g.events.push({kind:'lock'})}
  if(q.age<1.53)return
  if(q.rounds<6&&q.age>=1.53+q.rounds*.077){
    const x=q.x+[-7,5,-2,7,-4,1][q.rounds++]
    const hit=Math.abs(p.x-x)<g.spec.hitWidth
    q.flash=g.chaseTime;q.end=x
    g.events.push({kind:'shot',x,y:p.y,power:hit?.48:.16})
    if(hit&&!q.hit){
      q.hit=true;g.speed*=g.spec.shotSlow;g.boost=0;g.hits++;g.strikes++
      crumple(p,135,x,p.y+6,16)
    }
  }
  if(q.age>2.02){
    g.feedback=.76;g.missed=!q.hit
    if(!q.hit){g.strikes=0;g.dodges++;g.award(p,g.spec.dodgeBonus,true)}
    if(g.strikes>=3){g.caught=true;g.state='done';g.blast=false}
    a.aim=null;a.wait=1.48
  }
}
function drawGunner(ctx,g,t,x,y){
  const a=g.heli,q=a.aim,p=g.player
  const dx=.866*((q?q.x:p.x)-p.y)-x,dy=.5*((q?q.x:p.x)+p.y)-y+a.z+3*Math.sin(t*.004)-8
  const flash=q&&g.chaseTime-q.flash<.052
  const rect=(u,v,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(u,v,w,h)}
  const dark='#121933'
  ctx.save()
  ctx.translate(8,5)
  rect(-7,-8,13,16,dark);rect(-5,-6,9,13,'#34436b')
  rect(-3,4,4,9,dark);rect(4,4,4,8,dark)
  rect(-4,-4,12,12,dark);rect(-2,-3,8,7,'#40578a')
  rect(-4,-12,12,10,dark);rect(-2,-14,8,3,dark)
  rect(-3,-11,10,3,'#2755a2');rect(3,-11,3,2,'#ffde65')
  rect(-1,-7,9,3,'#86d8ff');rect(1,-4,6,2,'#efa86e')
  ctx.rotate(Math.atan2(dy-5,dx-8))
  rect(0,-3,14,6,dark);rect(7,2,4,6,dark);rect(14,-1,8,3,dark)
  rect(5,-2,8,1,'#8596ad');rect(1,1,4,3,'#efaa75');rect(11,1,4,3,'#efaa75')
  if(flash){rect(20,-3,9,7,'#ff8b23');rect(22,-1,12,3,'#fff747');rect(23,-5,3,10,'#fff9b4')}
  ctx.restore()
  if(!q)return
  const color=q.lock?'#ff3e32':'#ffe752'
  ctx.save()
  ctx.beginPath();ctx.moveTo(8,5);ctx.lineTo(dx,dy)
  ctx.strokeStyle=flash?'#fff589':q.lock?'#ff4444b0':'#ffe97688';ctx.lineWidth=flash?2:1
  if(!flash)ctx.setLineDash([4,4])
  ctx.stroke();ctx.setLineDash([])
  ctx.translate(dx,dy)
  const radius=q.lock?23:37-14*q.age/.84
  ctx.fillStyle=q.lock?'#ff281626':'#ffe24111'
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill()
  for(let i=0;i<4;i++){
    ctx.rotate(Math.PI/2)
    ctx.beginPath();ctx.arc(0,0,radius,-.53,.53)
    ctx.moveTo(radius-6,0);ctx.lineTo(radius+6,0)
    ctx.strokeStyle=dark;ctx.lineWidth=4;ctx.stroke()
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()
  }
  rect(-2,-2,4,4,color)
  ctx.restore()
}

// Staggered police roadblocks: always leave a wide clear lane, fire warning bursts down
// the blocked corridor, and shatter dramatically if plowed through (especially with the Bus!).
function updateRoadblocks(g,h){
  const p=g.player
  if(!g.roadblocks)return
  for(const rb of g.roadblocks){
    if(rb.broken){
      rb.cx+=rb.cvx*h;rb.cy+=rb.cvy*h;rb.ca+=rb.cspin*h
      rb.cvx*=Math.exp(-h*1.4);rb.cvy*=Math.exp(-h*1.4);rb.cspin*=Math.exp(-h*1.8)
      rb.cvz-=560*h;rb.cz=Math.max(0,rb.cz+rb.cvz*h)
      if(!rb.cz&&rb.cvz<-50)rb.cvz*=-.28
      continue
    }
    if(g.state!=='drive')continue
    const dist=p.y-rb.y
    if(!rb.warned&&dist>60&&dist<warningDistance(g.speed)){
      rb.warned=true
      g.events.push({kind:'roadwarn',x:rb.x,y:rb.y})
    }
    // Police behind the barricade open fire straight down the blocked lane as you approach!
    if(dist>75&&dist<690&&rb.shots<4){
      rb.nextShot-=h
      if(rb.nextShot<=0){
        rb.nextShot=.23
        const sx=rb.x+[-22,18,-8,14][rb.shots++%4]
        const hit=Math.abs(p.x-rb.x)<rb.halfW-5&&Math.abs(p.x-sx)<28&&p.z<18
        rb.flash=g.chaseTime;rb.aimX=sx;rb.aimY=p.y
        g.events.push({kind:'shot',x:sx,y:hit?p.y:rb.y+Math.min(dist,260),power:hit?.46:.14})
        if(hit){
          g.speed*=g.vehicle==='bus'?.95:.89
          crumple(p,85,sx,p.y-10,10)
        }
      }
    }
    // Physical collision with the police barricade & cruiser
    if(Math.abs(dist)<28&&Math.abs(p.x-rb.x)<rb.halfW+p.w*.6&&p.z<20){
      rb.broken=true
      rb.cx=rb.x;rb.cy=rb.y;rb.cz=5
      rb.cvx=(rb.x>0?1:-1)*185;rb.cvy=-Math.max(280,g.speed*.62);rb.cvz=165;rb.cspin=11
      g.events.push({x:rb.x,y:rb.y,power:1.2,kind:'wall'})
      if(g.vehicle==='bus'){
        g.speed*=.91;g.barriersCleared++;g.award(rb,30000,true)
        g.roadblockBanner={text:'BARRAGE DÉFONCÉ ! +30 000 $',age:0,good:true}
      }else{
        g.speed*=.72;g.boost=0;crumple(p,210,rb.x,rb.y,10)
        g.roadblockBanner={text:'BARRAGE PERCUTÉ ! −28 %',age:0,good:false}
      }
    }else if(!rb.passed&&dist<-46){
      rb.passed=true;g.barriersCleared++;g.award(p,20000,true)
      g.roadblockBanner={text:'BARRAGE ESQUIVÉ ! +20 000 $',age:0,good:true}
    }
  }
}

function drawRoadblockGround(ctx,rb,g,t){
  if(rb.broken)return
  const dist=g.player.y-rb.y
  if(dist<-120||(!rb.warned&&dist>warningDistance(g.speed)+100))return
  const X=(x,y)=>Math.round(.866*(x-y)),Y=(x,y)=>Math.round(.5*(x+y))
  // Glowing red danger zone strip stretching ahead of the blocked lane + flashing open-lane chevrons!
  const pulse=.36+.22*Math.sin(t*.018)
  ctx.save()
  ctx.fillStyle='rgba(255,32,68,'+(pulse*.52)+')'
  ctx.beginPath()
  for(const [x,y] of [[rb.x-rb.halfW,rb.y],[rb.x+rb.halfW,rb.y],[rb.x+rb.halfW,rb.y+360],[rb.x-rb.halfW,rb.y+360]])
    ctx.lineTo(X(x,y),Y(x,y))
  ctx.closePath();ctx.fill()
  // Dashed red boundary lines marking the exact blocked corridor width
  ctx.strokeStyle=t%240<120?'#ff3b58':'#ffdf48'
  ctx.lineWidth=3;ctx.setLineDash([12,10])
  for(const edge of [rb.x-rb.halfW,rb.x+rb.halfW]){
    ctx.beginPath();ctx.moveTo(X(edge,rb.y),Y(edge,rb.y));ctx.lineTo(X(edge,rb.y+420),Y(edge,rb.y+420));ctx.stroke()
  }
  ctx.setLineDash([])
  // Bright green/gold escape chevrons on the OPEN side of the highway!
  const safeX=rb.x>0?-64:64
  ctx.fillStyle=t%280<140?'#30ffb2':'#ffdf48'
  for(let k=0;k<3;k++){
    const cy=rb.y+75+k*74
    ctx.beginPath()
    for(const [dx,dy] of [[0,-22],[24,5],[13,5],[0,-10],[-13,5],[-24,5]])
      ctx.lineTo(X(safeX+dx,cy+dy),Y(safeX+dx,cy+dy))
    ctx.closePath();ctx.fill()
  }
  ctx.restore()
}

function drawRoadblock(ctx,rb,g,t){
  const X=(x,y)=>Math.round(.866*(x-y)),Y=(x,y)=>Math.round(.5*(x+y))
  const rect=(u,v,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(u,v,w,h)}
  if(rb.broken){
    // Flying smashed police cruiser + scattered cones!
    ctx.save();ctx.translate(X(rb.cx,rb.cy),Y(rb.cx,rb.cy))
    drawCar(ctx,{type:'police',color:'#202941',a:rb.ca,roll:rb.ca*.8,pitch:.2,z:rb.cz,hit:true,damage:2,side:1,burnt:false})
    ctx.restore()
    return
  }
  // Striped yellow/black POLICE sawhorse barricades across the blocked corridor
  for(const off of [-34,0,34]){
    const bx=X(rb.x+off,rb.y+12),by=Y(rb.x+off,rb.y+12)
    ctx.save();ctx.translate(bx,by)
    rect(-12,-14,24,14,'#14182e')
    for(let s=0;s<4;s++)rect(-10+s*5,-12,4,6,s%2?'#ffdf36':'#14182e')
    rect(-10,-5,3,6,'#677694');rect(7,-5,3,6,'#677694')
    // Orange glowing traffic cone next to barricade
    rect(11,-5,6,5,'#ff6624');rect(12,-8,4,3,'#fffbe6');rect(13,-10,2,2,'#ff6624')
    ctx.restore()
  }
  // Parked angled police cruiser behind barricades (with active red/blue lightbars!)
  ctx.save();ctx.translate(X(rb.x,rb.y-8),Y(rb.x,rb.y-8))
  drawCar(ctx,{type:'police',color:'#202941',a:rb.ca,roll:0,pitch:0,z:0,hit:false,damage:0,side:1})
  ctx.restore()
  // Two crouched police officers behind the cruiser firing rifles down the lane!
  const firing=g.chaseTime-rb.flash<.075
  for(const ox of [-24,24]){
    const px=X(rb.x+ox,rb.y+6),py=Y(rb.x+ox,rb.y+6)
    ctx.save();ctx.translate(px,py)
    rect(-5,-14,10,14,'#14182e');rect(-4,-13,8,10,'#27498c')
    rect(-3,-19,6,6,'#f2b382');rect(-4,-21,8,3,'#1e3e7a');rect(-1,-20,2,1,'#ffde59')
    // Rifle pointing down-left toward oncoming player (+y)
    rect(-12,-10,10,3,'#14182e');rect(-11,-9,8,1,'#8fa3bf')
    if(firing){
      rect(-18,-13,7,7,'#ff8c24');rect(-17,-12,5,5,'#fff75e')
    }
    ctx.restore()
  }
  if(firing){
    const fx=X(rb.x,rb.y+6),fy=Y(rb.x,rb.y+6)-10
    const tx=X(rb.aimX,rb.aimY),ty=Y(rb.aimX,rb.aimY)-6
    ctx.save()
    ctx.strokeStyle='#fff48a';ctx.lineWidth=2
    ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(tx,ty);ctx.stroke()
    ctx.restore()
  }
}

// Both the painted lane and the cruiser use the position at the siren.
function drawPatrolLane(ctx,g){
  const q=g.charge
  if(!q)return
  const p=g.player,half=p.w+q.car.w
  const color=q.age<.68?'#ff8b40':'#ff354c'
  ctx.save()
  ctx.translate(.866*(q.x-p.y),.5*(q.x+p.y))
  ctx.transform(.866,-.5,.866,.5,0,0)
  ctx.fillStyle='#ff16394d';ctx.fillRect(-120,-half,220,half*2)
  ctx.fillStyle=color
  for(const d of [-1,1])ctx.fillRect(-120,d*half-2,220,4)
  for(let i=0;i<5;i++){
    const x=-114+i*43+(q.age*115)%43
    ctx.beginPath();ctx.moveTo(x,-12);ctx.lineTo(x+10,0);ctx.lineTo(x,12)
    ctx.lineWidth=5;ctx.strokeStyle=color;ctx.stroke()
  }
  // Point to open asphalt. Hide the hints once the player is clear.
  if(!q.clear)for(const d of [-1,1]){
    if(Math.abs(q.x+d*50)>128)continue
    ctx.save();ctx.translate(6,d*(half+20));ctx.scale(1,d)
    ctx.beginPath();ctx.moveTo(-14,-6);ctx.lineTo(0,6);ctx.lineTo(14,-6)
    ctx.strokeStyle='#101735';ctx.lineWidth=14;ctx.stroke()
    ctx.strokeStyle='#52ffca';ctx.lineWidth=8;ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}
