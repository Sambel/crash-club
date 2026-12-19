// The same keel stays aligned with the flight path through the entire fold.
function createRocket(c){
 const {sin,cos,hypot,round,max}=Math
 const {oval,path,box}=Lagoon
 return function draw(x,y,width,yaw,pitch,roll,t,morph,boosting){
  const step=round(morph*Aircraft.folds)
  const dx=-sin(yaw)*cos(pitch),dy=cos(yaw)*cos(pitch)*.59+sin(pitch)*.81
  const depth=hypot(dx,dy)
  function plume(){
   if(morph<.2)return
   const power=(morph-.2)*1.25
   const length=(boosting?58:32)+2*sin(t*24)+2*sin(t*13)
   c.save()
   c.translate(x+dx*width*.36,y+dy*width*.36)
   c.rotate(Math.atan2(dy,dx));c.scale(width/89,width/89)
   c.globalAlpha=power
   const glow=c.createRadialGradient(5,0,0,5,0,34)
   glow.addColorStop(0,'#eaffff');glow.addColorStop(.29,'#38faffae');glow.addColorStop(1,'#297bff00')
   oval(c,5,0,34,34,glow)
   const tip=length*power*depth
   for(let j=0;j<3;j++){
    const r=(8-j*2)*power
    path(c,['#469cffac','#52f5ff','#fffde4'][j],0,-r,tip*(.4-j*.09),-r*.76,tip*(1-j*.24),0,tip*(.4-j*.09),r*.76,0,r)
   }
   for(let i=0;i<22;i++){
    const age=(i*.373+t*(boosting?1.46:1.04))%1
    c.globalAlpha=power*(1-age)
    box(c,tip*(.48+age*2.7),sin(i*71)*(4+age*16),i%4?2:4,2,i%3?'#8aefff':'#fff4bf')
   }
   c.restore()
  }
  if(pitch>=0)plume()
  Aircraft.draw(c,3+step,x,y,width,yaw,-pitch,roll)
  if(pitch<0)plume()
 }
}
