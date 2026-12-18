// Audio assets are embedded by build.py so the game runs offline.
const samples=/*BANK*/{}
function soundtrack(ac){
 const bank={},bus=ac.createGain(),limit=ac.createDynamicsCompressor()
 limit.threshold.value=-14;limit.ratio.value=8;limit.attack.value=.002;limit.release.value=.19
 const output=ac.createGain();output.gain.value=.64
 bus.connect(limit).connect(output).connect(ac.destination)
 const echo=ac.createDelay(),low=ac.createBiquadFilter(),send=ac.createGain()
 echo.delayTime.value=.193;low.frequency.value=1700;send.gain.value=.18
 echo.connect(low).connect(send).connect(bus)
 for(const [name,b64] of Object.entries(samples)){
   const raw=Uint8Array.from(atob(b64),x=>x.charCodeAt(0))
   ac.decodeAudioData(raw.buffer,b=>{bank[name]=b},()=>{})?.catch(()=>{})
 }
 function play(name,level,pitch,pan=0,delay=0){
   if(!bank[name])return
   const s=ac.createBufferSource(),g=ac.createGain(),st=ac.createStereoPanner()
   s.buffer=bank[name];s.playbackRate.value=pitch;g.gain.value=level;st.pan.value=pan
   s.connect(g).connect(st).connect(bus);st.connect(echo)
   s.start(ac.currentTime+delay)
 }
 const filter=ac.createBiquadFilter(),motor=ac.createGain(),tires=ac.createGain()
 filter.connect(motor).connect(bus);tires.connect(bus)
 motor.gain.value=tires.gain.value=0
 const oscs=[1,2.01,3.98,6.03].map((n,i)=>{
   const o=ac.createOscillator(),v=ac.createGain()
   o.type=i<2?'sawtooth':'triangle';v.gain.value=[.43,.31,.16,.12][i]
   o.connect(v).connect(filter);o.start();return o
 })
 const rotor=ac.createGain(),rotorPan=ac.createStereoPanner()
 rotor.gain.value=0;rotor.connect(rotorPan).connect(bus)
 const engine=ac.createOscillator(),chop=ac.createOscillator(),pulse=ac.createGain(),depth=ac.createGain()
 engine.type='triangle';engine.frequency.value=83;chop.frequency.value=12
 depth.gain.value=.5;pulse.gain.value=.5
 chop.connect(depth).connect(pulse.gain);engine.connect(pulse).connect(rotor)
 chop.start();engine.start()
 const sirens=[0,1].map(i=>{
   const main=ac.createOscillator(),gain=ac.createGain(),pan=ac.createStereoPanner()
   main.type=i?'triangle':'sine';gain.gain.value=0
   main.connect(gain).connect(pan).connect(bus);main.start()
   return {main,gain,pan}
 })
 let loop,lastGear=0,lastHit=-1,lastBoom=-1
 const music=ac.createGain()
 music.gain.value=0
 music.connect(ac.destination)
 let track,session,currentSong
 function score(game,t,enabled,song){
   if(game!==session||song!==currentSong){
     currentSong=song
     if(track)track.stop(t)
     track=null;session=game;lastPanic=-1;lastGear=0
   }
   const level=game.state==='drive'?.48:game.state==='crash'?.34:0
   if(enabled&&!track&&bank[song]&&level){
     music.gain.setValueAtTime(level,t)
     track=ac.createBufferSource();track.buffer=bank[song];track.loop=true
     track.connect(music);track.start(t)
   }
   music.gain.setTargetAtTime(enabled?level:0,t,enabled?.14:.025)
 }
 let lastPanic=-1
 const hz=n=>440*2**((n-69)/12)
 function voice(t,hz,len,vol,type='triangle',end=hz,out=bus){
   const o=ac.createOscillator(),v=ac.createGain()
   o.type=type;o.frequency.setValueAtTime(hz,t)
   o.frequency.exponentialRampToValueAtTime(end,t+len*.6)
   v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(vol,t+.006)
   v.gain.exponentialRampToValueAtTime(.0001,t+len)
   o.connect(v).connect(out)
   o.start(t);o.stop(t+len)
 }
 // One cached cash-register strike. A rack of teeth, drawer stop and
 // inharmonic bell partials give it a short attack and a ringing tail.
 let register,lastTill=-1
 function makeRegister(){
   const rate=ac.sampleRate,b=ac.createBuffer(1,Math.ceil(rate*.72),rate)
   const data=b.getChannelData(0)
   function strike(at,duration,level,freq,decay,noise=0){
     let low=0
     for(let i=0,j=Math.round(at*rate);i<duration*rate&&j+i<data.length;i++){
       const t=i/rate,n=Math.random()*2-1
       low+=.35*(n-low)
       const wave=Math.sin(t*freq*2*Math.PI)
       data[j+i]+=level*Math.min(1,t*1700)*Math.exp(-t*decay)*(wave+noise*(n-low))
     }
   }
   strike(0,.1,.32,218,49,1.1)
   for(let i=0;i<5;i++)strike(.009+.014*i,.024,.13,810+131*i,158,1.3)
   strike(.079,.13,.43,148,34,.74)
   for(const [f,v,k] of [[1319,.38,7],[1760,.23,10],[2835,.16,13],[3517,.13,16],[5010,.09,23]]){
     strike(.094,.62,v,f,k)
   }
   for(const [at,f] of [[.192,2637],[.242,2190],[.302,3520]])strike(at,.16,.14,f,30,.24)
   return b
 }
 function cashRegister(amount){
   const t=ac.currentTime,delta=t-lastTill
   if(delta<.07)return
   lastTill=t
   const src=ac.createBufferSource(),gain=ac.createGain()
   src.buffer=register??=makeRegister()
   src.playbackRate.value=delta<.32?1.26:amount>=50?1.12:amount>=25?1.06:1
   gain.gain.value=delta<.32?.34:.69
   src.connect(gain).connect(bus)
   src.start(t+.055,delta<.32?.084:0)
   if(amount>=50)voice(t+.31,2093,.39,.18,'sine',2093)
 }
 // Layered rotor pass and a short, percussive burst with reflected shots.
 function flyby(){
  const t=ac.currentTime
  const p=ac.createStereoPanner()
  p.pan.setValueAtTime(-.8,t);p.pan.linearRampToValueAtTime(.32,t+.42);p.connect(bus)
  for(const f of [73,148,291,438]){
   const o=ac.createOscillator(),v=ac.createGain()
   o.type='triangle';o.frequency.setValueAtTime(f,t)
   o.frequency.exponentialRampToValueAtTime(f*2.7,t+.17)
   o.frequency.exponentialRampToValueAtTime(f*.89,t+.68)
   for(let j=0;j<=32;j++)v.gain.linearRampToValueAtTime((j%2?.09:.022)*Math.sin(j*Math.PI/32),t+j*.022)
   o.connect(v).connect(p);o.start(t);o.stop(t+.71)
  }
 }
 let report
 function droneShot(round){
  if(!report){
   const rate=ac.sampleRate
   report=ac.createBuffer(1,Math.ceil(rate*.32),rate)
   const a=report.getChannelData(0)
   let low=0,phase=0
   for(let i=0;i<a.length;i++){
    const t=i/rate,n=Math.random()*2-1
    low+=.17*(n-low);phase+=Math.PI*2*(65+211*Math.exp(-t*82))/rate
    a[i]=(n-low)*Math.exp(-t*124)*.83+low*Math.exp(-t*19)*1.7+
      .75*Math.sin(phase)*Math.exp(-t*31)+.17*Math.sin(2*Math.PI*1810*t)*Math.exp(-t*93)
   }
  }
  const t=ac.currentTime
  for(const delay of [0,.117]){
   const src=ac.createBufferSource(),gain=ac.createGain(),p=ac.createStereoPanner()
   src.buffer=report;src.playbackRate.value=(delay?.81:1)+.035*(round%3)
   gain.gain.value=delay?.17:.89;p.pan.value=delay?-.43:round%2?.29:.09
   src.connect(gain).connect(p).connect(bus);src.start(t+delay)
  }
  if(round===1||round===5)voice(t+.065,2800,.19,.085,'triangle',860)
 }
 function pickup(kind){
   const t=ac.currentTime
   if(kind==='cash'){
     ;[84,88,91,96].forEach((n,i)=>voice(t+i*.05,hz(n),.24,.17,'sine',hz(n),bus))
     play('bong1',.14,2.1)
   }else{
     voice(t,120,.66,.17,'sawtooth',1320,bus)
     voice(t+.09,230,.59,.22,'triangle',1670,bus)
   }
 }
 function panic(pan){
   if(ac.currentTime-lastPanic<.52)return
   lastPanic=ac.currentTime
   play('yell',.32,.68+Math.random()*.49,pan)
 }
 function update(game,off,musicOn,musicOff=off,song='midnight'){
   score(game,ac.currentTime,musicOn&&!musicOff,song)
   const t=ac.currentTime,driving=game.state==='drive'&&!off,s=game.speed
   const heli=game.heli,fall=heli.phase==='fall'
   rotor.gain.setTargetAtTime(!off&&heli.phase!=='wreck'&&(driving||game.state==='crash')?.09:0,t,.08)
   rotorPan.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,(heli.x-game.player.x)/130)),t,.1)
   engine.frequency.setTargetAtTime(fall?39:83+game.speed*.021,t,.22)
   chop.frequency.setTargetAtTime(fall?5:12,t,.24)
   for(let i=game.patrol.length;i<sirens.length;i++)sirens[i].gain.gain.setTargetAtTime(0,t,.045)
   game.patrol.forEach((car,i)=>{
     const {main,gain,pan}=sirens[i],dx=car.x-game.player.x,dy=car.y-game.player.y
     const near=Math.max(0,1-Math.hypot(dx,dy)/295)
     const active=!off&&!car.hit&&game.state==='drive'
     const sweep=Math.sin(game.chaseTime*(i?13:4.7)+i)
     main.frequency.setTargetAtTime((i?845:770)+sweep*(i?151:244),t,.024)
     gain.gain.setTargetAtTime(active?near*(i?.068:.052)*(game.airborne?.30:1):0,t,.045)
     pan.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,dx/78)),t,.06)
   })
   const sp=game.spec||{gearStep:175,rpmScale:1,filterBase:270}
   const gear=Math.floor(s/sp.gearStep),rpm=(36+(s%sp.gearStep)*.32+gear*9)*sp.rpmScale
   if(gear>lastGear&&driving)play('thud2',.26,game.vehicle==='bus'?.85:game.vehicle==='moto'?1.7:1.3)
   lastGear=gear
   oscs.forEach((o,i)=>o.frequency.setTargetAtTime(rpm*[1,2.01,3.98,6.03][i],t,.045))
   filter.frequency.setTargetAtTime(sp.filterBase+s*1.35*sp.rpmScale,t,.05)
   motor.gain.setTargetAtTime(driving&&!game.airborne?(game.vehicle==='moto'?.18:game.vehicle==='bus'?.28:.24):0,t,.045)
   if(!loop&&bank.skid){
     loop=ac.createBufferSource();loop.buffer=bank.skid;loop.loop=true;loop.connect(tires);loop.start(t)
   }
   tires.gain.setTargetAtTime(driving&&!game.airborne?game.slide*.45:0,t,.05)
   bus.gain.setTargetAtTime(off?0:.92,t,.012)
 }
 function hit(kind,p,pan){
   const t=ac.currentTime,rate=.8+Math.random()*.32
   if(p===2||kind==='fuel'||kind==='barrel'||kind==='collapse'||kind==='tower'||kind==='towerSlam'){
     if(p!==2&&kind!=='tower'&&kind!=='towerSlam'&&t-lastBoom<.105)return
     lastBoom=t
     play('mechanical_explosion',p===2||kind==='tower'||kind==='towerSlam'?.96:.5,rate*(kind==='tower'||kind==='towerSlam'?.58:.8),pan)
     play('crash',p===2||kind==='towerSlam'?.72:.28,rate*.78,pan,.05)
     play('glass_breaking',kind==='tower'||kind==='towerSlam'?.55:.32,rate,-pan,.14)
     crashSound(ac,kind,p,bus)
   }else if(t-lastHit>.09||p>=1.4){
     lastHit=t
     play(kind==='landing'?'thud2':'crash',.65*p,rate,pan)
     play('bong1',.21*p,rate*.71,pan,.025)
     if(p>.5)play('glass_breaking',.39*p,rate*1.1,pan,.06)
     crashSound(ac,kind,p,bus)
   }
 }
 return {update,hit,panic,pickup,cashRegister,flyby,droneShot}
}
