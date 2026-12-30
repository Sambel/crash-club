function createOcean(canvas){
 const {sin,cos,hypot,PI,min,max,round,abs,floor}=Math
 const {sea,land,box,oval,line,path,star}=Lagoon
 const {DEPTH:D,clamp,salt}=Sea
 const T=2*PI,ink='#151733',white='#ffffe8',aqua='#98fff3',sun='#ffe74a',red='#ff3e37'
 const c=canvas.getContext('2d',{alpha:false})
 let w=canvas.width,h=canvas.height,portrait,ox,oy,k,t=0,scroll
 const X=x=>ox+x*k,Y=y=>oy+y*k*D
 function resize(){
  const {clientWidth:innerWidth,clientHeight:innerHeight}=canvas
  portrait=innerWidth<=innerHeight
  const n=max(innerWidth/900,innerHeight/660,min(innerWidth/720,innerHeight/412))
  w=canvas.width=round(innerWidth/n);h=canvas.height=round(innerHeight/n)
  c.imageSmoothingEnabled=false
 }
 function ring(x,y,r,width,color){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(x,y,r,r*D,0,0,T);c.stroke()
 }
 function local(x,y,a,s){
  c.save();c.translate(x,y);c.scale(s,s*D);c.rotate(a)
 }
 function surf(x,y,n,id,t,alpha=1){
  for(let i=0;i<2;i++){
   const f=(t*.33+i*.5)%1
   c.globalAlpha=.54*(1-f)*alpha;ring(x,y,(90+f*46)*n,1.3*n,'#b4fff0')
  }
  c.globalAlpha=alpha
  land(c,id,x,y,n,t)
  c.globalAlpha=1
 }
 // Foam samples stay where the propellers passed. The two edges expand
 // across the sea independently, so a change of heading leaves an S curve.
 function trail(arr,clock,kind,transformX,transformY,scale){
  const life=kind?1.18:1.9,beam=[11,7,10,19][kind]*scale
  let last
  for(let j=arr.length-1;j>=0;j--){
   const q=arr[j],f=(clock-q.t)/life
   if(f>=1)break
   const x=transformX(q.x),y=transformY(q.y),cs=cos(q.a),sn=sin(q.a)
   const flow=clamp(q.v/95,.14,1.5)
   const r=beam*(.71+f*3.1*flow)
   const sx=r*cs,sy=r*sn*D
   if(last){
    c.globalAlpha=(1-f)*flow*(kind?.38:.66)
    path(c,'#80f9ff88',x-sx,y-sy,x+sx,y+sy,last.x+last.sx,last.y+last.sy,last.x-last.sx,last.y-last.sy)
    line(c,x,y,last.x,last.y,q.boost?'#f8ffb4':'#dffff8aa',max(1,beam*(1-f)*.87))
    for(const dir of [-1,1]){
     line(c,x+dir*sx,y+dir*sy,last.x+dir*last.sx,last.y+dir*last.sy,'#e3ffff',max(1,beam*(.13+.16*(1-f))))
     for(let i=0;i<(kind?2:6);i++){
      const z=dir*(.21+sin(q.t*423+i*6.79)**2*1.04)
      const off=sin(q.t*525+i*3.71)*beam*.53
      box(c,x+sx*z+sn*off,y+sy*z-cs*off*D,(i%3+1)*scale,scale*(.9+abs(z)),i%2?white:aqua)
     }
    }
   }
   last={x,y,sx,sy}
  }
  c.globalAlpha=1
 }
 function ship(kind,x,y,a,scale,speed,phase,roll=0,pitch=0,flash=0,boost=false){
  const width=[14,9,13,20][kind],len=Fleet.lengths[kind]
  const energy=clamp(speed/100,.18,1.4)
  local(x+scale*.65,y+scale*1.65,a,scale)
  oval(c,0,0,width*1.21,len*.49,'#0424527d')
  oval(c,0,2,width*1.17,len*.39,'#047c94aa')
  for(const s of [-1,1]){
   path(c,'#a5fff4a8',0,-len*.51,s*width*1.12,-len*.17,s*width*1.49,len*.47,s*width*.82,len*.21)
  }
  c.restore()
  const bob=sin(phase*3.1)*.86+sin(phase*4.73)*.51
  Fleet.draw(c,kind,x,y+scale*bob,scale,a,pitch,roll,flash)
  const ca=cos(a),sa=sin(a)
  for(const s of [-1,1]){
   for(let i=0;i<(kind?16:56);i++){
    const f=(phase*1.61+i*.3773)%1
    const l=len*(.48-f*.88)
    const spread=width*s*(.21+sin(f*2.35)+f*energy*(.19+sin(i*4.27)**2*.36))
    const z=sin(f*PI)*energy*(i%9)*.58
    const px=x+(sa*l+ca*spread)*scale,py=y+((-ca*l+sa*spread)*D-z)*scale
    if(-ca*l+sa*spread<1&&f>.12)continue
    c.globalAlpha=(1-f*.74)*energy
    box(c,px,py,(1.2+i%3)*scale,scale*(i%4?.92:1.73),i%4?'#fffef1':aqua)
    if(i%4===0)box(c,px-2*scale,py-2*scale,scale,scale,white)
   }
  }
  c.globalAlpha=1
  if(!kind&&boost){
   for(const side of [-1,1]){
    for(let i=0;i<22;i++){
     const f=(phase*3.4+i*.482)%1,d=-(34+f*38),r=side*(7+f*sin(i*31)*11)
     c.globalAlpha=1-f
     star(c,x+(d*sa+r*ca)*scale,y+((-d*ca+r*sa)*D-5*sin(f*PI))*scale,scale*(2+i%4),i%3?white:sun)
    }
   }
   c.globalAlpha=1
  }
 }
 function gull(x,y,s,phase){
  oval(c,x+3*s,y+32*s,4*s,1.6*s,'#07306c69')
  const wing=sin(phase*6)
  for(const side of [-1,1]){
   line(c,x,y,x+side*5*s,y-(2+2*wing)*s,'#1c3367',2*s)
   line(c,x,y-s,x+side*5*s,y-(3+2*wing)*s,white,2*s)
   line(c,x+side*5*s,y-(3+2*wing)*s,x+side*9*s,y-(1+4*wing)*s,white,1.5*s)
  }
 }
 function ray(x,y,s,a){
  local(x,y,a,s)
  const f=sin(t*3)*3
  line(c,0,3,sin(t*4)*4,32,'#08356f77',2)
  path(c,'#05387880',-5,-11,-19,-2,-25,2+f,-10,3,0,13,9,3,25,2+f,19,-2,5,-11)
  path(c,'#063d7277',0,-9,5,0,0,10,-5,0)
  c.restore()
 }
 function cache(x,y,s,phase,double){
  const f=.5+.5*sin(phase*3)
  ring(x,y,13*s,1,'#e4fffa90')
  oval(c,x,y,10*s,4*s,'#052d60a6')
  c.save();c.translate(round(x),round(y-2*f*s));c.scale(s,s)
  c.rotate(sin(phase*2)*.072)
  const gold=double?'#81fff3':sun
  box(c,-9,-11,18,14,ink);box(c,-7,-13,14,4,ink)
  box(c,-7,-10,14,11,'#aa4126');box(c,-7,-10,14,4,'#ff912a')
  box(c,-6,-11,12,2,gold);box(c,-8,-6,16,2,gold)
  for(const v of [-6,4])box(c,v,-10,2,11,gold)
  box(c,-2,-7,4,5,ink);box(c,-1,-6,2,3,white)
  star(c,0,-18-2*f,3+f*2,gold)
  star(c,0,-18-2*f,2,white)
  c.restore()
 }
 function cover(clock){
  t=clock
  sea(c,w,h,t*32,-t*18,t)
  const span=min(w*(portrait?.94:.61),h*(portrait?.46:.88)),s=span/(portrait?114:117)
  const x=w*(portrait?.49:.716),y=h*(portrait?.574:.586)
  const a=-2.14+.105*sin(t*.71)
  ray(w*.845+sin(t*.6)*20,h*.23,span/193,.6)
  surf(w*(portrait?.05:.07),h*.105,span/254,2,t)
  surf(w*(portrait?.91:.548),h*(portrait?.40:.257),span/(portrait?292:405),1,t)
  surf(w*(portrait?.045:.19),h*(portrait?.75:1.1),span/187,3,t)
  surf(w*(portrait?1.23:.984),h*.926,span/236,0,t)
  flagship(x,y,s,a)
  for(let i=0;i<3;i++)gull(w*(portrait?.34:.69)+span*(i*.096+.06*sin(t*.49)),h*(portrait?.38:.146)+sin(i*3+.4*t)*8+i%2*10,span/301,t+i)
 }
 function jacket(card){
  t=2.7
  const narrow=!card&&w<h*1.6
  const x=w*(card?.5:narrow?.57:.724),y=h*(narrow?.38:.66)
  const s=min(w/114,h/(narrow?142:75))
  sea(c,w,h,34,-28,t)
  surf(x-s*46,y-s*18,s*.19,1,t)
  surf(x+s*53,y+s*21,s*.29,0,t)
  surf(x-s*61,y+s*40,s*.31,3,t)
  if(!card&&w>h*2.35)ship(1,x-s*61,y+s*11,-2.36,s*.51,78,t)
  flagship(x,y,s,-2.12)
 }
 function flagship(x,y,s,a){
  const arr=[]
  for(let i=64;i>=0;i--){
   const d=i*2.85+27,drift=d*.0031
   arr.push({x:x-sin(a+drift)*d*s,y:y+cos(a+drift)*d*s*D,a:a+drift*2,t:t-i*.029,v:113})
  }
  trail(arr,t,0,q=>q,q=>q,s)
  ship(0,x,y,a,s,113,t,.048*sin(t*1.44),-.071)
  const spark=.5+.5*sin(t*3.34)
  star(c,x+sin(a)*38*s,y-cos(a)*38*D*s-11*s,1+spark*4,white)
 }
 function label(msg,x,y,color,size){
  c.font='italic 900 '+round(size)+'px bar,sans-serif';c.textAlign='center'
  c.lineWidth=3.5;c.strokeStyle=ink;c.lineJoin='round';c.strokeText(msg,x,y);c.fillStyle=color;c.fillText(msg,x,y)
 }
 function cannonball(x,y,enemy){
  const radius=k*(enemy?4.7:5.2)
  oval(c,x,y,radius+.8,radius+.8,enemy?'#ff3d30':'#ffb32e')
  oval(c,x,y,radius,radius,'#10112b')
  oval(c,x-radius*.18,y-radius*.18,radius*.68,radius*.63,enemy?'#9b273e':'#565a79')
  box(c,x-radius*.53,y-radius*.53,k*2.15,k*1.77,white)
 }
 function projectile(b){
  const u=b.t/b.life,target=b.target
  function pos(f){
   const bend=4*f*(1-f)*b.bend
   return [X(b.x+(target.x-b.x)*f+cos(b.a)*bend),Y(b.y+(target.y-b.y)*f+sin(b.a)*bend)-k*(13-7*f+sin(PI*f)*25)]
  }
  const [x,y]=pos(u)
  for(let i=3;i>0;i--){
   const f=max(0,u-.034*i/b.life)
   const [px,py]=pos(f)
   c.globalAlpha=1-i*.21;line(c,px,py,x,y,i===1?'#ffae46':white,k*(5-i))
  }
  c.globalAlpha=1
  cannonball(x,y,false)
 }
 function bomb(b,above){
  const f=b.t/b.life,x=X(b.x),y=Y(b.y),r=b.r*k
  if(!above){
   oval(c,x,y,r,r*D,'#fe1b4a57')
   ring(x,y,r,3,ink);ring(x,y,r,1.8,'#ff334d')
   ring(x,y,r*(1-f),1.6,white)
   for(let j=0;j<4;j++){
    const a=PI*.5*j
    line(c,x+cos(a)*(r-5),y+sin(a)*(r-5)*D,x+cos(a)*(r+5),y+sin(a)*(r+5)*D,red,2)
   }
   if(f>.64)label('!',x,y+5,white,20)
   return
  }
  const px=X(b.fromX)*(1-f)+x*f,py=Y(b.fromY)*(1-f)+y*f-k*((1-f)*11+sin(f*PI)*99)
  cannonball(px,py,true)
 }
 // Crash Club's staggered pixel fireballs, with debris falling back into water.
 function blast(x,y,r,u,seed){
  const hot=['#e64121','#ffab1c','#fffbb2'],cool=['#5b343c','#ff5e19','#ffcd37'],smoke=['#383248','#514956','#746579']
  const large=r>57*k
  c.globalAlpha=(1-u)**2
  ring(x,y,r*(1-(1-u)**4)*1.61,1+3*(1-u),white)
  ring(x,y,r*(1-(1-u)**3)*1.21,2,aqua)
  for(let i=0;i<(large?42:19);i++){
   const a=seed+i*2.4,land=.47+.47*(.5+.5*sin(i*31.4+seed)),f=min(1,u/land)
   const d=r*(.72+.93*sin(i*6.92)**2)*f
   const px=x+d*cos(a),py=y+d*D*sin(a)
   if(f<1){
    const z=r*(.36+.7*sin(i*2.17)**2)*4*f*(1-f)+7*(1-f)
    c.globalAlpha=1
    box(c,px,py-z,k*(2+i%3),k*(2+i%4),i%4===0?sun:i%3===0?'#ec6c31':ink)
   }else if(u-land<.125){
    c.globalAlpha=1-(u-land)*8
    ring(px,py,(u-land)*44*k,1,white)
   }
  }
  for(let i=0;i<(large?28:13);i++){
   const f=(u-.135*abs(sin(i*1.37)))/(.73+.25*abs(cos(i*9.1)))
   if(f<=0||f>=1)continue
   const a=seed+i*2.4,d=r*.66*abs(sin(i*5.79))
   const px=round(x+cos(a)*d+f*r*.27),py=round(y+sin(a)*d*.58-f*r*1.5-5*k)
   const radius=r*(.25+.29*abs(cos(i*1.75)))*(1-f)*min(1,f*12)
   const palette=f<.23?hot:f<.42?cool:smoke
   c.globalAlpha=min(1,(1-f)*1.8)
   for(let j=0;j<3;j++){
    const b=round(radius*(1-j*.26)),h=round(b*.63)
    box(c,px-b,py-h,b*2,h*2,palette[j]);box(c,px-h,py-b,h*2,b*2,palette[j])
   }
  }
  if(u<.19){c.globalAlpha=1-u/.19;star(c,x,y-r*.21,r*(1.17-u*3),white)}
 }
 function effect(f){
  const x=X(f.x),y=Y(f.y),u=f.t/f.life,v=1-u,r=(f.size||18)*k,type=f.type
  c.save()
  if(type==='label'){
   c.globalAlpha=min(1,v*3)
   label(f.text,x,y-37-u*32,f.hurt?'#ff634a':sun,21)
  }else if(type==='wreck'){
   c.globalAlpha=min(1,v*2)
   c.beginPath();c.rect(x-81*k,y-98*k,162*k,108*k);c.clip()
   Fleet.draw(c,f.kind,x,y+u*u*64*k,f.k*k,f.a+u*.44,0,0)
  }else if(type==='blast'){
   blast(x,y,r,u,f.seed)
  }else if(type==='wake'||type==='splash'||type==='pickup'){
   c.globalAlpha=v;ring(x,y,r*(1-v**3),2.6*v*k,type==='pickup'?sun:white)
   for(let i=0;i<24;i++){
    const a=i*2.39+f.seed,d=r*(.44+sin(i*3.94)**2*.52)*(1-v*v)
    const px=x+d*cos(a),py=y+d*D*sin(a)-sin(u*PI)*r*(.32+i%5*.19)
    if(type==='pickup')star(c,px,py-12*u,1+3*v,i%2?white:sun)
    else line(c,px,py,px+v*5*cos(a),py+v*(5+i%8),i%4?white:aqua,k*(1+i%3)*v+.6)
   }
  }else{
   const fire=type==='muzzle'
   const cy=y-k*(fire?15:9)
   if(fire){
    c.globalAlpha=v*.73
    for(let i=0;i<6;i++)oval(c,x+sin(i*2.41)*r*u,cy-r*u*(1+cos(i*3.1)*.52),r*u*.55,r*u*.49,i%2?white:'#9fa9ba')
   }
   c.globalAlpha=min(1,v*2.4)
   const size=r*v
   for(let i=0;i<2;i++){
    const a=f.seed+i*2.399
    const px=x+(i?cos(a)*size*.6:0),py=cy+(i?sin(a)*size*.58:0)
    const rad=size*(i?.49:.76)
    oval(c,px,py,rad,rad,'#ff8223');oval(c,px,py,rad*.77,rad*.77,sun)
    star(c,px,py,rad*1.31,white)
   }
   for(let i=0;i<11;i++){
    const a=i*2.39+f.seed,d=r*(.7+sin(i*43)**2)*(1-v**3)
    const px=x+cos(a)*d,py=cy+sin(a)*d*.65-r*sin(u*PI)*.5
    line(c,px,py,px+cos(a)*r*.3*v,py+sin(a)*r*.3*v,i%3?white:i%2?sun:ink,(i%3+1)*v*k)
   }
  }
  c.restore()
 }
 function pointer(o,color){
  const dx=X(o.x)-w/2,dy=Y(o.y)-h/2
  const factor=max(abs(dx)/(w*.5-26),abs(dy)/(h*.5-40))
  if(factor<=1.05)return
  c.save();c.translate(w/2+dx/factor,h/2+dy/factor);c.rotate(Math.atan2(dy,dx))
  path(c,ink,-6,-8,11,0,-6,8,-3,0);path(c,color,-3,-5,7,0,-3,5,-1,0);c.restore()
 }
 function scene(g,clock){
  t=clock
  const p=g.player,cam=g.camera
  k=min(w/(portrait?496:698),h/392)*cam.zoom
  g.view.w=w/k;g.view.h=h/k/D
  const shakes=g.trauma*g.trauma*4.5
  ox=w*.5-k*cam.x+sin(t*154)*shakes;oy=h*.526-k*cam.y*D+cos(t*122)*shakes
  // Integrate camera deltas so a turbo zoom miles from port never scrolls
  // the entire ocean by a fraction of the distance from the origin.
  if(scroll?.cam!==cam)scroll={cam,x:cam.x,y:cam.y,u:ox+146,v:oy+222}
  scroll.u-=(cam.x-scroll.x)*k;scroll.v-=(cam.y-scroll.y)*k*D
  scroll.x=cam.x;scroll.y=cam.y
  sea(c,w,h,scroll.u,scroll.v,t)
  const props=[]
  for(const a of g.land){
   const x=X(a.x),y=Y(a.y)
   if(x< -175*k||x>w+175*k||y< -129*k||y>h+224*k)continue
   props.push(a)
   const seed=salt(a.x,a.y,1)
   const rx=x+cos(seed*T+t*.32)*k*155,ry=y+sin(seed*T+t*.32)*k*88
   if(seed<.48)ray(rx,ry,k*.85,t*.32+seed*T+PI)
   else{
    for(let i=0;i<7;i++)oval(c,rx+sin(i*2.39)*16*k,ry+cos(i*4.3)*10*k,4*k,1.9*k,'#085d916b')
   }
  }
  const fleet=g.enemies.filter(u=>u.hp)
  if(p.hp)fleet.push(p)
  for(const o of fleet){
   if(X(o.x)< -220||X(o.x)>w+220||Y(o.y)< -180||Y(o.y)>h+180)continue
   trail(o.trail,g.time,o.kind,X,Y,k*o.size)
  }
  for(const b of g.bombs)bomb(b,false)
  for(const a of g.items){
   const x=X(a.x),y=Y(a.y)
   if(x> -30&&x<w+30&&y> -30&&y<h+32)cache(x,y,k,t+a.phase,a.value>1)
  }
  for(const f of g.fx)if(f.type==='wreck')effect(f)
  for(const o of [...props,...fleet].sort((a,b)=>a.y-b.y)){
   const x=X(o.x),y=Y(o.y)
   if(o.kind==null){
    const across=clamp((133*o.k-abs(o.x-p.x))/37,0,1)
    const tall=o.id%3===0?170:o.id%3===1?238:323
    const behind=clamp((tall*o.k-(o.y-p.y))/56,0,1)
    surf(x,y,o.k*k,o.id,t,1-.74*across*behind)
   }else{
    if(x< -100||x>w+100||y< -80||y>h+98)continue
    if(o===p&&p.safe>0&&!p.boost&&sin(t*34)>.48)c.globalAlpha=.56
    ship(o.kind,x,y,o.a,k*o.size,hypot(o.vx,o.vy),t+(o.phase||0),o.roll,o.pitch,o.flash,o.boost>0)
    c.globalAlpha=1
    if(o.kind&&o.hp<o.max&&o.kind!==3){
     const n=28*k
     box(c,x-n/2-1,y+17*k,n+2,5,ink);box(c,x-n/2,y+17*k+1,n*o.hp/o.max,3,red)
    }
   }
  }
  for(const s of g.shots)projectile(s)
  for(const b of g.bombs)bomb(b,true)
  for(const f of g.fx)if(f.type!=='wreck')effect(f)
  for(let i=0;i<4;i++){
   const x=((ox*.71+t*17+i*21)%(w+300)+w+300)%(w+300)-100
   const y=((oy*.68+sin(t*.7+i)*8+i%2*13)%(h+240)+h+240)%(h+240)-94
   gull(x,y,k*.86,t+i)
  }
  if(g.boss?.hp)pointer(g.boss,red)
  else if(!g.free){
   let best=null,near=Infinity
   for(const a of g.items){
    const d=Sea.dist(a,p);if(d<near){best=a;near=d}
   }
   if(best&&near<640)pointer(best,sun)
  }
 }
 function bearing(p,x,y){
  const area=canvas.getBoundingClientRect()
  const dx=(x-area.left)*w/area.width-X(p.x),dy=((y-area.top)*h/area.height-Y(p.y))/D
  return hypot(dx,dy)>16?Math.atan2(dx,-dy):null
 }
 return {cover,jacket,scene,bearing,resize}
}
