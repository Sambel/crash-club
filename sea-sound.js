// The game decodes only its own sounds, and shares the arcade's explosion sample.
function createSeaMixer(){
 const files=/*SEA_BANK*/{}
 files.explosion=samples.mechanical_explosion
 let ac,out,fx,music,engine,motor,foam,sea,noise,muted=false,musicOn=true,mode='home'
 let musicLevel=.53,effectsLevel=.83
 const bank={},last={}
 const random=(a,b)=>a+(b-a)*Math.random()
 function gain(parent,level){
  const g=ac.createGain();g.gain.value=level;g.connect(parent);return g
 }
 function source(buffer){
  const o=ac.createBufferSource();o.buffer=buffer;return o
 }
 function fade(param,value,tau=.035){
  param.setTargetAtTime(value,ac.currentTime,tau)
 }
 function updateMix(){
  if(!ac)return
  fade(out.gain,muted?0:.91,.012)
  fade(fx.gain,effectsLevel)
  const level=mode==='play'?1:mode==='level'?.48:0
  fade(music.gain,musicOn?musicLevel*level:0,.085)
 }
 async function load(name){
  const data=Uint8Array.from(atob(files[name]),c=>c.charCodeAt(0))
  const buffer=bank[name]=await ac.decodeAudioData(data.buffer)
  if(name!=='corail'&&name!=='embruns')return
  const loop=source(buffer)
  loop.loop=true;loop.connect(name==='corail'?music:sea);loop.start()
 }
 function start(){
  if(muted||!window.AudioContext)return
  if(ac){if(ac.state==='suspended')ac.resume();return}
  ac=new AudioContext({latencyHint:'interactive'})
  const limiter=ac.createDynamicsCompressor()
  limiter.threshold.value=-10;limiter.knee.value=9;limiter.ratio.value=7
  limiter.attack.value=.003;limiter.release.value=.16;limiter.connect(ac.destination)
  out=gain(limiter,.91);fx=gain(out,effectsLevel);music=gain(out,0)
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=random(-1,1)
  motor=gain(fx,0)
  engine=ac.createOscillator()
  engine.setPeriodicWave(ac.createPeriodicWave(new Float32Array(9),new Float32Array([0,.66,.42,.13,.29,.05,.08,.04,.031])))
  engine.connect(motor);engine.start()
  foam=gain(fx,0);sea=ac.createBiquadFilter();sea.type='lowpass';sea.Q.value=.15;sea.connect(foam)
  for(const name of Object.keys(files))load(name).catch(()=>console.warn('Son indisponible',name))
  updateMix()
 }
 function state(next){
  mode=next;updateMix()
  if(ac&&mode!=='play'){fade(motor.gain,0,.065);fade(foam.gain,0,.11)}
 }
 function moving(p,t){
  if(!ac)return
  const v=Math.hypot(p.vx,p.vy),swing=Math.abs(p.turn)
  const rev=35+v*.345+Math.sin(31*t)*1.3+Math.sin(t*5)*1.4
  fade(engine.frequency,rev,.069);fade(motor.gain,.022+v*.00019,.075)
  fade(sea.frequency,1800+v*22+swing*760,.14)
  fade(foam.gain,.29+v*.0023+swing*.12,.096)
 }
 function cue(type,pan=0,power=1){
  if(!ac||muted)return
  const now=ac.currentTime
  // Clustered hits and a broadside share the same transient.
  const gap={hit:.052,sink:.092,splash:.125,alert:.18,whistle:.24,collect:.066,fire:.072}[type]
  const interval=now-last[type]
  if(gap&&power<1.6&&interval<gap)return
  last[type]=now
  const bus=ac.createStereoPanner()
  bus.pan.value=pan*.8;bus.connect(fx)
  const sound=(from,to,d,g,wave='sine',delay=0,q=.8)=>{
   const at=now+delay,vol=gain(bus,0),z=wave==='noise'?source(noise):ac.createOscillator()
   let pitch
   if(wave==='noise'){
    const f=ac.createBiquadFilter();f.type='lowpass';f.Q.value=q;pitch=f.frequency
    z.connect(f);f.connect(vol)
   }else{z.type=wave;pitch=z.frequency;z.connect(vol)}
   pitch.setValueAtTime(from,at);pitch.exponentialRampToValueAtTime(to,at+d*.8)
   vol.gain.setValueAtTime(0,at);vol.gain.linearRampToValueAtTime(g,at+.004)
   vol.gain.exponentialRampToValueAtTime(.0001,at+d)
   z.start(at);z.stop(at+d+.01)
  }
  const play=(name,volume,rate=1,delay=0,limit=Infinity)=>{
   if(!bank[name])return
   const z=source(bank[name]),at=now+delay,vol=gain(bus,volume)
   const life=Math.min(limit,z.buffer.duration/rate)
   z.playbackRate.value=rate;z.connect(vol)
   vol.gain.setValueAtTime(volume,at+life*.59)
   vol.gain.exponentialRampToValueAtTime(.0001,at+life)
   z.start(at);z.stop(at+life+.012)
  }
  switch(type){
   case 'horn':
    for(const v of [146,217])sound(v*.87,v,1.58,.15,'triangle')
    break
   case 'thud':
    play('coque',.66,random(.74,.97));play('gerbe',.42,1.13,.065)
    sound(123,36,.37,.31)
    break
   case 'fire':{
    // Let the first report ring out, then leave room for impacts and music.
    const level=interval<.55?.46+interval*.79:1
    const rate=random(1.06,1.29)-.055*(power-1)
    play('canon',.51*level,rate,0,.46*level);play('recul',.41*level,rate*.84,.054)
    sound(141,40,.34,.30*level)
    sound(1710,410,.26,.073*level,'noise',.041,4.4)
    if(power>1)play('canon',.18*level,rate*1.14,.043,.31)
    break
   }
   case 'alert':
    play('canon',.54*power,random(.78,.89)/power,0,.85)
    sound(132,38,.51,.28);sound(480,380,.21,.076,'triangle',.11)
    break
   case 'whistle':{
    // One descending whistle for all three shots of a flagship salvo.
    const z=source(noise),f=ac.createBiquadFilter(),v=gain(bus,0)
    f.type='bandpass';f.Q.value=17
    f.frequency.setValueAtTime(1880,now);f.frequency.exponentialRampToValueAtTime(495,now+.5)
    v.gain.setValueAtTime(0,now);v.gain.linearRampToValueAtTime(.89,now+.39)
    v.gain.linearRampToValueAtTime(0,now+.5)
    z.connect(f).connect(v);z.start();z.stop(now+.51)
    break
   }
   case 'hit':
    play(Math.random()<.54?'fer':'bois',.65,random(.78,1.05))
    sound(199,55,.23,.26);sound(1710,410,.25,.23,'noise')
    break
   case 'sink':{
    // Crash Club's mechanical blast, backed by pressure waves and falling debris.
    const rate=random(.85,1.05)/Math.sqrt(power),level=Math.sqrt(power)*(interval<.36&&power<1.4?.68:1)
    play('explosion',.63*level,rate);play('coque',.51*level,rate*.88,.04)
    play('gerbe',.65*level,random(.79,1.08),.19)
    sound(155,32,.74,.46*level,'sine',.012)
    sound(2200,90,1.29,.74*level,'noise',.035,2)
    sound(79,31,1.49,.31*level,'sine',.12)
    for(let i=0;i<4;i++)sound(1100,120,.58,.23/(1+i*.25),'noise',.11+i*.106,1.6)
    if(power>1.3)play('explosion',.52,.62,.27)
    break
   }
   case 'hurt':
    play('coque',.83,.72);play('fer',.49,.78,.032)
    sound(92,36,.59,.46);sound(247,82,.33,.13,'triangle',.1)
    break
   case 'splash':
    play('gerbe',.91,random(.81,1.12));sound(226,49,.31,.25)
    break
   case 'boost':
    sound(87,301,.72,.24,'triangle');sound(520,3960,.84,.59,'noise')
    play('gerbe',.61,1.27)
    break
   case 'collect':
    sound(880,880,.19,.12);sound(1323,1319,.31,.14,'sine',.077)
    break
   case 'level':case 'win':
    for(const [i,n] of [392,494,587,784,988].entries())sound(n,n,.51,.15,'triangle',i*.083)
    break
  }
 }
 function toggle(){muted=!muted;if(!muted)start();updateMix();return !muted}
 function toggleMusic(){musicOn=!musicOn;updateMix();return musicOn}
 function volume(tracks,effects){musicLevel=tracks;effectsLevel=effects;updateMix()}
 return {start,moving,cue,toggle,toggleMusic,volume,state}
}
