// The lagoon and the beach have different cameras. Both use a fixed launch
// and landing point in their own world, so steering never drags a can along.
function createSkyCola(note){
 const {sin,cos,hypot,atan2,PI,min,max}=Math
 const shots=[]
 let cooldown=0,side=1
 function reset(){
  shots.length=0;cooldown=0;side=1
 }
 function launch(x,y,z,tx,tz,duration){
  const spin=side
  side=-side;cooldown=.38
  shots.push({x,y,z,tx,tz,age:0,duration,spin})
  note(1380,740,.072,.052,'triangle')
  note(4400,1100,.15,.11,'noise')
  note(570,1010,.12,.04,'sine',.04)
 }
 function fromBeach(p,rim){
  if(cooldown>0)return
  // Cast outward, keeping the splash clear of the end of the pier.
  let a=atan2(p.y,p.x)+side*.32
  if(a>.75&&a<1.5)a=p.x>90&&side<0?.65:1.55
  const d=rim(a)+55
  launch(p.x+8*p.face,23,p.y,d*cos(a),d*sin(a),.8)
 }
 function fromCraft(p,cells){
  if(cooldown>0)return
  const riding=p.mode==='flume',height=max(10,p.y+5)
  const duration=riding?.59:min(1.48,.67+height*.004)
  const ahead=duration*p.speed+22,fx=sin(p.drift),fz=cos(p.drift)
  const cx=p.x+fx*ahead,cz=p.z+fz*ahead
  // Try the preferred side, then fan out around the projected flight path.
  // Never play a water impact on top of a beach or a cliff.
  for(const radius of [92,140,196,265,350,460]){
   for(let j=0;j<16;j++){
    const a=p.drift+side*(PI/2+(j%2?-1:1)*Math.ceil(j/2)*PI/8)
    const x=cx+sin(a)*radius,z=cz+cos(a)*radius
    if(cells.some(o=>o.kind==='land'&&hypot(x-o.x,z-o.z)<105*o.size+17))continue
    launch(p.x+fz*side*10,height,p.z-fx*side*10,x,z,duration)
    return
   }
  }
 }
 function update(dt){
  cooldown=max(0,cooldown-dt)
  for(const q of shots){
   const before=q.age
   q.age+=dt
   if(before<q.duration&&q.age>=q.duration){
    note(250,59,.19,.15,'sine')
    note(1900,240,.29,.19,'noise')
    note(420,930,.095,.07,'sine',.055)
    note(620,1140,.085,.043,'sine',.16)
   }
  }
  while(shots.length&&shots[0].age>shots[0].duration+.85)shots.shift()
 }
 function position(q,f){
  return [q.x+(q.tx-q.x)*f,(1-f)*(q.y+(q.y+120)*f),q.z+(q.tz-q.z)*f]
 }
 function draw(c,project,k){
  if(!shots.length)return
  const {box,oval,line}=Lagoon
  const size=max(.8,k)
  c.save()
  for(const q of shots){
   const age=q.age-q.duration
   if(age<0){
    const f=q.age/q.duration
    const [x,y,z]=position(q,f),[u,v]=project(x,y,z)
    if(y<55){
     const [a,b]=project(x,0,z)
     oval(c,a,b,7*k,2.4*k,'#11386766')
    }
    for(let i=1;i<=5;i++){
     if(q.age<i*.027)break
     const [a,b]=project(...position(q,f-i*.027/q.duration))
     box(c,a,b,size*2,size*2,i%2?'#fffbd7':'#afffff')
    }
    slideCan(c,u,v,size*(1.15+.37*sin(PI*f)),q.spin*(f*PI*3.5-.48))
    continue
   }
   const [u,v]=project(q.tx,0,q.tz)
   c.globalAlpha=max(0,1-age/.85)
   for(let j=0;j<2;j++){
    const r=(5+age*(j?26:44))*k
    c.beginPath();c.ellipse(u,v,r,r*.49,0,0,2*PI)
    c.strokeStyle=j?'#72fffa':'#ffffef';c.lineWidth=max(1,(2.3-age*2)*k);c.stroke()
   }
   for(let j=0;j<20;j++){
    const f=age/(.33+.055*(j%6))
    if(f>=1)continue
    const a=2.4*j,r=(5+f*(12+j%5*4))*k
    const x=u+cos(a)*r,b=v+.5*sin(a)*r
    const y=b-4*f*(1-f)*(12+j%7*4)*k
    line(c,x,y,x-(x-u)*.12,y+(b-y)*.34,j%2?'#70faff':'#f8ffff',2.4*size)
    box(c,x,y-2*size,2*size,2*size,'#fffdea')
   }
   c.globalAlpha=1
  }
  c.restore()
 }
 return {reset,fromBeach,fromCraft,update,draw,get ready(){return !cooldown}}
}
