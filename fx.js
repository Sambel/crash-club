// Short synthesized transients over a filtered, longer pressure wave.
function crashSound(ac,kind,p,bus){
  const t=ac.currentTime,blast=p===2
  function layer(start,len,frequency,end,gain,noise=false,Q=.8){
    const at=t+start,v=ac.createGain()
    const src=noise?ac.createBufferSource():ac.createOscillator()
    let node=src
    if(noise){
      const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*len),ac.sampleRate),a=b.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
      src.buffer=b
      node=ac.createBiquadFilter();node.type='lowpass';node.Q.value=Q;src.connect(node)
    }
    node.frequency.setValueAtTime(frequency,at)
    node.frequency.exponentialRampToValueAtTime(end,at+len*.76)
    v.gain.setValueAtTime(.0001,at)
    v.gain.linearRampToValueAtTime(gain,at+.003)
    v.gain.exponentialRampToValueAtTime(.0001,at+len)
    node.connect(v).connect(bus)
    src.start(at);src.stop(at+len)
  }
  if(kind==='tower'||kind==='towerSlam'){
    // Hollywood steel-groan + colossal concrete crash + glass avalanche!
    layer(0,.22,12000,450,.85,true)
    layer(.01,1.35,115,24,.78)
    layer(.04,2.4,1800,72,1.25,true,1.8)
    layer(.12,2.6,64,22,.52)
    for(let i=0;i<8;i++)layer(.10+i*.15,.85,950,95,.36/(1+i*.22),true,1.5)
    for(let i=0;i<18;i++)layer(.12+Math.random()*1.6,.16,7800,1200,.14,true)
  }else if(blast){
    layer(0,.14,15000,600,.75,true)
    layer(.012,.72,155,32,.64)
    layer(.035,1.9,2200,90,1.2,true,2)
    layer(.12,2.1,79,31,.38)
    for(let i=0;i<6;i++)layer(.12+i*.115,.79,1100,120,.35/(1+i*.25),true,1.6)
    for(let i=0;i<15;i++)layer(.17+Math.random()*1.25,.12,8500,1100,.11,true)
  }else if(kind==='fuel'||kind==='barrel'||kind==='collapse'){
    layer(0,.49,135,39,.32)
    layer(.01,.95,4500,95,.64,true,1.7)
    layer(.045,1.22,72,29,.22)
  }else{
    const wood=kind==='tree'||kind==='pink',heavy=kind==='landing'||kind==='wall'
    layer(0,.31,heavy?105:178,44,.16*p)
    layer(0,.32,wood?1800:5300,260,.44*p,true,1.7)
    if(!heavy&&!wood){
      layer(.025,.28,730+Math.random()*250,325,.052*p)
      for(let j=0;j<4;j++){
        const f=2100+Math.random()*3700
        layer(.025+j*.034,.13,f,f*.85,.025*p)
      }
    }
  }
}
function createFX(){
  const bits=[],clouds=[],marks=[]
  const rnd=Math.random
  const palettes={tower:['#2b334f','#7c88a8','#ff267e','#00e5ff','#ffe047','#d4e6f5'],towerSlam:['#3e445c','#9ba3b8','#ff5524','#ffdf38','#00e5ff','#fff7d6'],collapse:['#514658','#978482','#dcc2a7','#c5ebf1'],tree:['#85513b','#71bf42','#b6ec5b'],pink:['#ffacc0','#ffe2cb','#ae6352'],barrel:['#e84223','#fff5dc','#ff9622'],kiosk:['#e63f44','#ffdf32','#6be9fa'],wall:['#dbccc0','#fffadc','#986c60']}
  function burst({x,y,z=8,power:p,kind}){
    const X=.866*(x-y),Y=.5*(x+y),big=p===2
    const colors=palettes[kind]||['#25263b','#a1b3c2','#99e7ff','#f2fdff']
    const mega=kind==='tower'||kind==='towerSlam'
    if(big||mega||kind==='barrel'||kind==='fuel'){
      const size=mega?1.55:kind==='collapse'?1.2:big?1:kind==='fuel'?.51:.32
      marks.push({x:X,y:Y,r:80*size})
      for(let i=0;i<(mega?62:kind==='collapse'?28:big?49:12);i++){
        const a=i*2.4,r=rnd()*68*size
        clouds.push({x:X+Math.cos(a)*r,y:Y+Math.sin(a)*r*.58,t:-rnd()*.22,r:(18+rnd()*30)*size,life:.75+rnd()*.85})
      }
    }
    for(let i=0;i<(mega?115:kind==='collapse'?80:big?85:kind?22:8);i++){
      const a=rnd()*6.28,s=(55+rnd()*175)*p
      bits.push({x:X,y:Y,z,u:s*Math.cos(a),v:s*.58*Math.sin(a),w:60+rnd()*175*p,c:colors[i%colors.length],r:2+Math.floor(rnd()*(mega?11:kind==='collapse'?10:kind?5:3)),t:2.2+rnd()})
    }
  }
  const tracks=[]
  function ground(ctx,cars){
    for(const c of cars){
      if((!c.hit&&!c.drifting)||c.z>1||Math.hypot(c.vx,c.vy)<35){c.track=null;continue}
      const x=.866*(c.x-c.y),y=.5*(c.x+c.y)
      if(!c.track){c.track={x,y};continue}
      if(Math.hypot(x-c.track.x,y-c.track.y)<3)continue
      const dx=7*(c.c+c.s),dy=4*(c.c-c.s)
      for(const d of c.type==='moto'?[0]:[-1,1])tracks.push([c.track.x+d*dx,c.track.y+d*dy,x+d*dx,y+d*dy])
      c.track={x,y}
    }
    ctx.strokeStyle='#1d1b315e';ctx.lineWidth=2;ctx.beginPath()
    for(const [x,y,a,b] of tracks){ctx.moveTo(x,y);ctx.lineTo(a,b)}
    ctx.stroke()
    for(const m of marks){
      ctx.fillStyle='#211e307d';ctx.beginPath();ctx.ellipse(m.x,m.y,m.r,m.r*.58,0,0,7);ctx.fill()
    }
    for(const b of bits)if(b.z<=0){ctx.fillStyle=b.c;ctx.fillRect(b.x,b.y,b.r,2)}
  }
  function draw(ctx,dt){
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i]
      b.t-=dt
      if(b.t<=0){bits.splice(i,1);continue}
      b.x+=b.u*dt;b.y+=b.v*dt;b.z+=b.w*dt;b.w-=520*dt
      if(b.z<0){b.z=0;b.u*=.55;b.v*=.55;b.w=b.w<-75?-b.w*.35:0}
      if(b.z>0){ctx.fillStyle=b.c;ctx.fillRect(Math.round(b.x),Math.round(b.y-b.z),b.r,b.r+1)}
    }
    for(let i=clouds.length-1;i>=0;i--){
      const b=clouds[i],f=(b.t+=dt)/b.life
      if(f>=1){clouds.splice(i,1);continue}
      if(f<0)continue
      const x=Math.round(b.x),y=Math.round(b.y-f*100),r=Math.ceil(b.r*(1-f)*Math.min(1,f*12))
      ctx.globalAlpha=Math.min(1,(1-f)*1.8)
      for(let j=0;j<3;j++){
        ctx.fillStyle=(f<.23?['#e64121','#ffab1c','#fffbb2']:f<.42?['#5b343c','#ff5e19','#ffcd37']:['#383248','#514956','#746579'])[j]
        const d=Math.round(r*(1-j*.26))
        ctx.fillRect(x-d,y-d*.6,d*2,d*1.2)
        ctx.fillRect(x-d*.63,y-d,d*1.26,d*2)
      }
    }
    ctx.globalAlpha=1
  }
  return {burst,ground,draw}
}
