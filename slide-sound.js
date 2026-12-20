// The game clock schedules the next few eighth notes. No background timer.
function createSlideSound(){
 let ac,master,water,filter,noise,next,beat,muted=false,paused=false,done=true
 function init(){
  ac=new AudioContext()
  master=ac.createGain()
  master.gain.value=muted?0:.65
  master.connect(ac.destination)
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const loop=ac.createBufferSource()
  loop.buffer=noise;loop.loop=true
  filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=680
  water=ac.createGain();water.gain.value=0
  loop.connect(filter).connect(water).connect(master);loop.start()
 }
 function start(){
  try{
   if(!ac)init()
   ac.resume().catch(()=>{})
   beat=0;next=ac.currentTime+.03;done=paused=false
  }catch{ac=null}
 }
 function pause(value){
  paused=value
  if(ac)(paused?ac.suspend():ac.resume()).catch(()=>{})
 }
 function mute(value){
  muted=value
  if(ac)master.gain.setTargetAtTime(muted?0:.65,ac.currentTime,.012)
 }
 function note(at,f,end,dur,vol,type='sine'){
  const hiss=type==='noise',src=hiss?ac.createBufferSource():ac.createOscillator()
  const g=ac.createGain()
  if(hiss)src.buffer=noise
  else{
   src.type=type;src.frequency.setValueAtTime(f,at)
   src.frequency.exponentialRampToValueAtTime(end,at+dur)
  }
  g.gain.setValueAtTime(.0001,at)
  g.gain.linearRampToValueAtTime(vol,at+.008)
  g.gain.exponentialRampToValueAtTime(.0001,at+dur)
  src.connect(g).connect(master);src.start(at);src.stop(at+dur+.01)
 }
 const chords=[[0,4,7,11],[-3,0,4,7],[-7,-3,0,4],[-5,-1,2,7]]
 const hook=[7,12,16,null,14,12,7,null,9,null,12,16,null,19,16,12,
             5,9,null,12,16,12,9,null,7,11,14,null,19,14,11,null]
 const hz=n=>261.63*2**(n/12)
 function bar(at,i){
  const chord=chords[(i>>3)%4],step=i%8
  if(step%2===0)note(at,155,48,.18,.22)
  if(step%4===2)note(at,0,0,.13,.083,'noise')
  if(step%2)note(at,0,0,.055,.04,'noise')
  if([0,3,4,6].includes(step)){
   const bass=hz(chord[0]-12+(step===6?7:0))
   note(at,bass,bass,.3,.2,'triangle')
  }
  if(step===1||step===5)for(const n of chord)note(at,hz(n),hz(n),.17,.055,'triangle')
  const n=hook[i%32]
  if(n!==null){
   const f=hz(n)
   note(at,f*1.013,f,.28,.112)
   note(at,f*2.02,f*2,.09,.028)
   note(at+.36,f,f,.19,.021)
  }
 }
 function update(speed){
  if(!ac||paused||done)return
  const now=ac.currentTime,v=Math.min(1,Math.max(0,speed/345))
  filter.frequency.setTargetAtTime(420+v*1900,now,.14)
  water.gain.setTargetAtTime(.06+.16*v,now,.085)
  if(next<now)next=now
  while(next<now+.12){bar(next,beat++);next+=.242}
 }
 function event(kind){
  if(!ac||paused)return
  const t=ac.currentTime
  const trill=(tones,length=.065)=>tones.forEach((f,i)=>note(t+i*length,f,f*1.03,.22,.13,'triangle'))
  switch(kind){
   case 'throw':note(t,360,1140,.125,.11);note(t,0,0,.13,.1,'noise');break
   case 'fizz':
    note(t,1050,250,.052,.11,'triangle')
    note(t,310,78,.115,.14)
    note(t+.012,0,0,.28,.17,'noise')
    for(let i=0;i<5;i++)note(t+.045+i*.036,460+79*i,950+155*i,.058,.048)
    break
   case 'lob':note(t,175,820,.22,.15,'triangle');note(t,0,0,.14,.085,'noise');break
   case 'burst':
    note(t,290,51,.23,.27);note(t,0,0,.37,.31,'noise')
    for(let i=0;i<6;i++)note(t+.045*i,260+74*i,730+130*i,.105,.093)
    break
   case 'jump':note(t,250,915,.37,.16,'triangle');break
   case 'pop':note(t,980,148,.14,.24);note(t,0,0,.09,.17,'noise');break
   case 'ball':note(t,290,64,.28,.24,'triangle');break
   case 'turbo':note(t,0,0,.56,.14,'noise');trill([260,392,523,784],.05);break
   case 'star':trill([880,1320]);break
   case 'zone':trill([523,659,784,1047],.095);break
   case 'splash':
    done=true;water.gain.setTargetAtTime(0,t,.09)
    note(t,188,42,.61,.3);note(t,0,0,1.56,.42,'noise')
    for(let i=0;i<11;i++)note(t+.1+i*.054,225+92*(i%4),720+i*52,.12,.072)
    trill([523,659,784,1047,1319,1568],.135)
  }
 }
 return {start,pause,mute,event,update}
}
