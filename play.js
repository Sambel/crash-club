(()=>{
// The shared site is a standalone game. Keep its controls out of embeds.
if(location.hostname==='sambel.github.io'&&window.top!==window.self){
 document.body.replaceChildren(document.createTextNode('Ouvre Crash Club directement pour jouer.'))
 return
}
const $=s=>document.querySelector(s), canvas=$('canvas'),ctx=canvas.getContext('2d')
const mapCache=Object.create(null)
const paintChoice={}
for(const [id,paints] of Object.entries(ClubPaint)){
 let index=0
 try{index=Number(localStorage.getItem('clubPaint.'+id))}catch{}
 paintChoice[id]=Number.isInteger(index)&&paints[index]?index:0
}
const inCrash=()=>selectedMap!=='heat'&&selectedMap!=='salon'
const paintColor=n=>'#'+n.toString(16).padStart(6,'0')
const circuits=['tokyo','times','miami','highway','docks','mars','nova']
const mapOrder=['heat','salon',...circuits]
let crossing=null
let map=null, selectedMap='heat'
try{const sm=localStorage.crashclubMap;if(mapOrder.includes(sm))selectedMap=sm}catch{}
if(mapOrder.includes(location.hash.slice(1)))selectedMap=location.hash.slice(1)
function newGame(){
 if(selectedMap==='heat')return new Heat(selectedVehicle)
 return selectedMap==='salon'?new SalonRace(selectedVehicle):new Game(selectedVehicle,selectedMap)
}
function loadMap(id){
 if(id==='heat')id='times'
 document.querySelector('main').classList.toggle('salon',id==='salon')
 if(id==='salon'){
  document.body.style.background=MAPS.salon.bg
  $('#shade').style.background='linear-gradient(#19193240,transparent 23%,transparent 72%,#15163099)'
  return
 }
 if(!mapCache[id]){
  // A full background is 54 MB. Retain only the current and previous map.
  for(const key of Object.keys(mapCache))if(mapCache[key].canvas!==map){
    mapCache[key].canvas.width=1
    delete mapCache[key]
  }
  const c=document.createElement('canvas');c.width=4500;c.height=3000
  const bg=c.getContext('2d');bg.translate(3300,940);drawCity(bg,id)
  window.blocks.sort((a,b)=>(a.x+a.y)-(b.x+b.y))
  mapCache[id]={canvas:c,blocks:window.blocks,street:window.street,steamVents:window.steamVents||[]}
 }
 const m=mapCache[id]
 map=m.canvas;window.blocks=m.blocks;window.street=m.street;window.steamVents=m.steamVents
 document.body.style.background=MAPS[id].bg
 $('#shade').style.background=id==='times'
  ?'linear-gradient(#06081a70,transparent 24%,transparent 70%,#06081ab8)'
  :id==='miami'
  ?'linear-gradient(#38144850,transparent 24%,transparent 70%,#220e38a8)'
  :'linear-gradient(#19193235,transparent 23%,transparent 72%,#15163099)'
}
loadMap(selectedMap)
const glyph={C:[15,24,24,24,24,24,15],R:[30,27,27,30,28,30,27],A:[14,27,27,31,27,27,27],S:[15,24,24,14,3,3,30],H:[27,27,27,31,27,27,27],L:[24,24,24,24,24,24,31],U:[27,27,27,27,27,27,14],B:[30,27,27,30,27,27,30]}
let logo='<svg viewBox="-4 -2 39 21"><g transform="skewX(-11)">'
for(const [i,word] of ['CRASH','CLUB'].entries()){
 let path=''
 Array.from(word).forEach((ch,j)=>glyph[ch].forEach((row,y)=>{for(let x=0;x<5;x++)if(row&(16>>x))path+='M'+(x+j*6+i*3)+' '+(y+i*8)+'h1v1h-1z'}))
 logo+='<path d="'+path+'" stroke="#191932" stroke-width="1.8" transform="translate(0 1.2)"/><path d="'+path+'" stroke="#191932" stroke-width="1.6"/><path d="'+path+'" fill="'+(i?'#b53130':'#8c91ad')+'" transform="translate(0 .65)"/><path d="'+path+'" fill="'+(i?'#ff602e':'#fffae5')+'"/>'
}
for(let i=0;i<5;i++)for(let j=0;j<4;j++)logo+='<rect x="'+(27+i*1.35)+'" y="'+(9+j*1.35)+'" width="1.4" height="1.4" fill="'+((i+j)%2?'#191932':'#fffbe5')+'"/>'
$('#brand').innerHTML=logo+'</g></svg>'
let fx,g,paused=false,keys=new Set(),particles=[],shake=0,cx,cy,zoom,mix,ac,muted=false,best=0,previous='',tap=false,selectedVehicle='sport',pickPop=0,lastRank=-1
function savedScore(key){
 try{
  const value=Number(localStorage.getItem(key))
  if(Number.isSafeInteger(value)&&value>=0)return value
 }catch{}
 return 0
}
best=savedScore('crashclub')
const allModels={...HEAT_VEHICLES,...CRASH_VEHICLES}
const vehicleOrder=Object.keys(allModels)
const availableVehicles=()=>Object.keys(selectedMap==='heat'?HEAT_VEHICLES:selectedMap==='salon'?VEHICLES:CRASH_VEHICLES)
const vehicleKey=()=>selectedMap==='heat'?'heatVehicle':selectedMap==='salon'?'salonVehicle':'crashclubVehicle'
function savedVehicle(){
 try{
  const id=localStorage.getItem(vehicleKey())||(selectedMap==='salon'&&localStorage.getItem('crashclubVehicle'))
  if(availableVehicles().includes(id))return id
 }catch{}
 return selectedMap==='heat'?'vault':'sport'
}
selectedVehicle=savedVehicle()
const radio=heatRadio(()=>syncMobileMusic())
function syncRadio(){radio.sync(g,musicOn&&!muted,paused)}
const touchAudio=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
let mobileTrack,trackSession,mediaFailed=false
function ensureAudio(){
 if(!ac){
  if(touchAudio&&navigator.audioSession){
   try{navigator.audioSession.type='playback'}catch{}
  }
  ac=new AudioContext()
  mix=soundtrack(ac)
 }
 if(ac.state!=='running')ac.resume()?.catch(()=>{})
}
// Road maps enter drive one physics step after the launch gesture.
function mobileMusicActive(){
 return g.state==='drive'||g.state==='crash'||(tap&&g.state==='ready')
}
// Start native media synchronously in the touch/click handler. Keep Web Audio
// available for effects and as a fallback if the browser rejects the MP3.
function musicTrack(){return g.map==='heat'?radio.track:'midnight'}
function syncMobileMusic(){
 if(!touchAudio)return
 const song=musicTrack()
 const playing=!radio.active&&!muted&&musicOn&&!paused&&!document.hidden&&mobileMusicActive()
 if(!playing){
  if(mobileTrack&&!mobileTrack.paused)mobileTrack.pause()
  return
 }
 if(trackSession!==g){
  mediaFailed=false;trackSession=g
  if(mobileTrack)mobileTrack.currentTime=0
 }
 if(mediaFailed&&mobileTrack?.dataset.song===song)return
 if(!mobileTrack){
  mobileTrack=new Audio()
  mobileTrack.loop=true
  mobileTrack.setAttribute('playsinline','')
  mobileTrack.onerror=()=>{mediaFailed=true}
 }
 if(mobileTrack.dataset.song!==song){
  mediaFailed=false
  mobileTrack.dataset.song=song
  mobileTrack.src='data:audio/mpeg;base64,'+samples[song]
 }
 if(!mobileTrack.paused)return
 mobileTrack.volume=.58
 // A pageshow can arrive while a previous play() is being aborted.
 // The media element already sets paused=false when it accepts play().
 const attempt=mobileTrack.play()
 Promise.resolve(attempt).catch(e=>{
  if(e.name!=='AbortError'&&mobileTrack.dataset.song===song&&mobileTrack.paused)mediaFailed=true
 })
}
function resumeMobileAudio(){
 if(!touchAudio||!ac||document.hidden)return
 ensureAudio()
 syncMobileMusic()
}
document.addEventListener('touchend',resumeMobileAudio,{passive:true,capture:true})
document.addEventListener('visibilitychange',()=>{
 syncRadio()
 if(!touchAudio||!ac)return
 if(!document.hidden){resumeMobileAudio();return}
 // Animation frames can stop before the mixer gets a chance to fade out.
 mobileTrack?.pause()
 ac.suspend().then(()=>{if(!document.hidden)ensureAudio()}).catch(()=>{})
})
window.addEventListener('pageshow',resumeMobileAudio)
function burstFx(container,color,count=18){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const ring=document.createElement('i');ring.className='shockRing';ring.style.setProperty('--color',color)
 container.append(ring);ring.onanimationend=()=>ring.remove()
 for(let j=0;j<count;j++){
  const bit=document.createElement('i'),a=j*2.4,r=24+Math.random()*46
  bit.className='shard'
  bit.style.cssText='width:'+(4+j%5)+'px;height:6px;--x:'+Math.cos(a)*r+'px;--y:'+Math.sin(a)*r+'px;--spark:'+['#fffbd7','#ffd332',color,'#ff5b22'][j%4]
  container.append(bit);bit.onanimationend=()=>bit.remove()
 }
}
// Low-resolution cartridge art keeps all seven destinations visible without
// allocating the large isometric scene for every unvisited map.
function destination(id){
 const tile=document.createElement('canvas')
 tile.width=80;tile.height=26
 const c=tile.getContext('2d')
 const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
 const disc=(x,y,r,col)=>{for(let v=-r;v<=r;v++){const u=Math.floor(Math.sqrt(r*r-v*v));fill(x-u,y+v,u*2+1,1,col)}}
 const sky={tokyo:'#ffadbc',times:'#252051',miami:'#ef73aa',highway:'#71d4ee',docks:'#ffc888',nova:'#211555',mars:'#fb7440'}
 fill(0,0,80,26,sky[id])
 if(id==='nova'){
   for(let i=0;i<55;i++)fill(i*29%80,i*i%27,1,1,'#b389fd')
   disc(39,12,10,'#b247e4');disc(36,10,7,'#f975fb')
   for(let i=0;i<46;i++)fill(i+16,20-i*.34,2,2,'#83ffff')
 }else if(id==='mars'){
   disc(53,9,7,'#ffe7aa')
   for(let i=0;i<80;i+=3)fill(i,13+Math.sin(i*.27)*4,3,18,'#b04a44')
   fill(0,18,80,8,'#74314a')
   for(const [x,y] of [[4,7],[20,12],[64,9]]){fill(x,y,11,19,'#732b42');fill(x,y,4,19,'#ffb545');fill(x,y,11,2,'#ffc962')}
 }else if(id==='times'||id==='tokyo'){
   disc(40,11,9,id==='times'?'#ffcd81':'#ff5169')
   for(let i=0;i<80;i+=8){
     const y=i*13%17
     fill(i,y,8,26,'#2b2b58');fill(i+1,y+1,5,6,i%16?'#ff439f':'#42dfff')
     for(let v=y+9;v<26;v+=3)fill(i+2,v,4,1,'#ffde81')
   }
   if(id==='tokyo')for(const x of [6,20,68]){fill(x,12,2,15,'#632d51');disc(x,12,7,'#fe679e');disc(x-3,10,5,'#ffb9cf')}
 }else{
   disc(51,11,8,'#fff6ab');fill(0,16,80,10,'#328eb5')
   for(let i=0;i<15;i++)fill(i*17%78,17+i*7%8,5,1,'#86f9e3')
   if(id==='miami'){
     fill(0,23,80,3,'#ffbc71')
     for(const x of [12,26,68]){
       fill(x,8,2,17,'#432354')
       for(let j=-10;j<=10;j++)fill(x+j,5+j*j*.055,3,3,'#253858')
       for(let j=-6;j<=6;j++)fill(x+j,9-j*j*.2,2,3,'#253858')
     }
   }else if(id==='highway'){
     for(const x of [14,60]){
       fill(x,3,4,23,'#d43340')
       for(let j=-22;j<=22;j++)fill(x+j,3+Math.abs(j)*.52,2,1,'#d43340')
     }
     fill(0,14,80,3,'#2d335a')
   }else{
     for(const x of [6,32,63]){fill(x,3,3,15,'#6a4154');fill(x-4,4,20,3,'#b44b40');fill(x+14,6,1,9,'#694054')}
     for(let i=0;i<6;i++)fill(i*9+10,13,8,5,i%2?'#e65342':'#428cca')
     fill(6,18,63,4,'#233c66')
   }
 }
 return tile
}
const mapPills={}
{
 const mp=$('#mapPicker')
 mapOrder.forEach(id=>{
  const m=MAPS[id]
  const btn=document.createElement('button')
  btn.type='button';btn.className='mpill';btn.dataset.map=id
  btn.setAttribute('role','radio');btn.style.setProperty('--mc',m.accent)
  btn.innerHTML='<em>'+m.icon+'</em><span>'+m.name+'<small>'+m.tag+'</small></span><div class="vfx"></div>'
  btn.onclick=()=>selectMap(id,true)
  if(circuits.includes(id))btn.prepend(destination(id))
  mp.append(btn)
  mapPills[id]={btn,fx:btn.querySelector('.vfx'),m}
 })
}
function selectMap(id,withFx=false){
 if(!mapOrder.includes(id))return
 const lastKey=vehicleKey()
 crossing=withFx&&inCrash()&&circuits.includes(id)&&id!==selectedMap&&!matchMedia('(prefers-reduced-motion:reduce)').matches?{old:map,t:0}:null
 selectedMap=id
 const changeGarage=lastKey!==vehicleKey()
 $('main').classList.toggle('garage',inCrash())
 if(inCrash())$('#picker').append($('#mapPicker'))
 else $('#picker').before($('#mapPicker'))
 $('#mapInfo').textContent='CIRCUIT  '+(circuits.indexOf(id)+1)+' / '+circuits.length+'   ·   '+MAPS[id].tag
 $('#mapInfo').style.setProperty('--mc',MAPS[id].accent)
 const controls=$('aside')
 if(id==='heat')$('#resume').before(controls)
 else $('#dial').before(controls)
 if(changeGarage)selectedVehicle=savedVehicle()
 $('#picker').classList.toggle('heatGarage',id==='heat')
 const allowed=availableVehicles()
 for(const key of vehicleOrder){
  const {card,btn}=pickerCards[key]
  card.hidden=!allowed.includes(key)
  card.classList.toggle('selected',key===selectedVehicle)
  btn.setAttribute('aria-pressed',String(key===selectedVehicle))
 }
 try{localStorage.crashclubMap=id}catch{}
 mapOrder.forEach(k=>{
  const c=mapPills[k],on=k===id
  c.btn.hidden=inCrash()?!circuits.includes(k):mapOrder.indexOf(k)>=6
  c.btn.classList.toggle('selected',on)
  c.btn.setAttribute('aria-checked',String(on))
 })
 loadMap(id)
 if(g&&g.state==='ready'&&g.map!==id){
  g=newGame();pickPop=.28
 }
 syncPaint()
 if(withFx){
  ensureAudio()
  const c=mapPills[id]
  burstFx(c.fx,c.m.accent,14)
  const root=({mars:165,docks:247,nova:392,times:520,miami:440})[id]||360
  tone(root,root*2,.24,.13)
  if(crossing){tone(0,0,.37,.075,true);setTimeout(()=>tone(root*1.5,root*3,.21,.08),166)}
 }
}
const pickerCards={}
{
 const picker=$('#models')
 vehicleOrder.forEach(id=>{
  const v=allModels[id]
  const card=document.createElement('div')
  card.className='vcard';card.dataset.vehicle=id
  card.style.setProperty('--vc',v.accent)
  const btn=document.createElement('button')
  btn.type='button';btn.className='vselect'
  const number=Object.keys(CRASH_VEHICLES).indexOf(id)+1||4
  btn.innerHTML='<span class="vkey">'+number+'</span><div class="vstage"><canvas width="104" height="96"></canvas></div><div class="vname">'+v.name+'</div><div class="vbadge">'+v.badge+'</div><div class="vstats">'+[['VIT',v.stats.vit],['PDS',v.stats.poids],['AGIL',v.stats.agil]].map(([k,n])=>'<div class="vrow"><span>'+k+'</span><div class="vtrack"><div class="vfill" data-fill="'+n+'"></div></div></div>').join('')+'</div><div class="vfx"></div>'
  fillStats(btn)
  btn.onclick=()=>selectVehicle(id,true)
  card.append(btn)
  let paint
  if(ClubPaint[id]){
   paint=document.createElement('div')
   paint.className='vpaint'
   paint.setAttribute('role','group')
   for(const step of [-1,1]){
    const arrow=document.createElement('button')
    arrow.type='button'
    arrow.setAttribute('aria-label',(step<0?'Couleur précédente':'Couleur suivante')+' · '+v.name)
    arrow.onclick=()=>cyclePaint(id,step)
    paint.append(arrow)
   }
   card.append(paint)
  }
  picker.append(card)
  const cv=btn.querySelector('canvas'),pctx=cv.getContext('2d')
  pctx.imageSmoothingEnabled=false
  pickerCards[id]={card,btn,paint,cv,pctx,fx:btn.querySelector('.vfx'),v}
 })
}
function fillStats(card){
 for(const el of card.querySelectorAll('[data-fill]'))el.style.width=el.dataset.fill+'%'
}
function selectVehicle(id,withFx=false,center=true){
 if(!availableVehicles().includes(id))return
 selectedVehicle=id
 try{localStorage.setItem(vehicleKey(),id)}catch{}
 vehicleOrder.forEach(k=>{
  const c=pickerCards[k],on=k===id
  c.card.classList.toggle('selected',on)
  c.btn.setAttribute('aria-pressed',String(on))
 })
 if(g&&g.state==='ready'&&g.vehicle!==id){
  g=newGame();pickPop=.38
 }
 syncPaint(center)
 if(withFx){
  ensureAudio()
  const c=pickerCards[id]
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   c.card.animate([{transform:'translateY(-10px) scale(.92)'},{transform:'translateY(-16px) scale(1.16) rotate(-3deg)',offset:.35},{transform:'translateY(-10px) scale(1.08) rotate(-1.5deg)'}],{duration:340})
  }
  burstFx(c.fx,c.v.accent,18)
  if(c.v.lean<0){tone(340,940,.22,.16);setTimeout(()=>tone(620,1280,.18,.14),70)}
  else if(id==='bus'||id==='vault'){tone(82,58,.36,.22);tone(164,158,.24,.15);setTimeout(()=>tone(198,190,.2,.14),120)}
  else{tone(140,340,.24,.18);setTimeout(()=>tone(440,760,.18,.14),60)}
 }
}
for(const [id,d] of [['#modelPrev',-1],['#modelNext',1]]){
 $(id).onclick=()=>{
   const ids=availableVehicles()
   selectVehicle(ids[(ids.indexOf(selectedVehicle)+ids.length+d)%ids.length],true)
 }
}
function syncPaint(center=true){
 const crash=inCrash()
 for(const [id,finishes] of Object.entries(ClubPaint)){
  const {card,paint,v}=pickerCards[id],skin=crash?paintChoice[id]:0
  const finish=finishes[skin]
  card.style.setProperty('--vc',skin?paintColor(finish.body):v.accent)
  paint.hidden=!crash
  if(!crash)continue
  paint.dataset.skin=skin
  paint.style.setProperty('--body',paintColor(finish.body))
  paint.style.setProperty('--trim',paintColor(finish.trim))
  paint.title=v.name+' · '+finish.name+' · '+(skin+1)+' / '+finishes.length
  paint.setAttribute('aria-label',paint.title)
 }
 if(!crash)return
 g.player.skin=paintChoice[selectedVehicle]
 const strip=$('#models'),{card}=pickerCards[selectedVehicle]
 if(center&&strip.scrollWidth>strip.clientWidth)strip.scrollLeft=card.offsetLeft+(card.offsetWidth-strip.clientWidth)/2
}
function cyclePaint(id,step){
 if(g.state!=='ready'||paused||!inCrash())return
 const finishes=ClubPaint[id],index=(paintChoice[id]+step+finishes.length)%finishes.length
 paintChoice[id]=index
 try{localStorage.setItem('clubPaint.'+id,String(index))}catch{}
 // Keep the arrows under the finger when cycling through several finishes.
 if(id!==selectedVehicle)selectVehicle(id,false,false)
 else syncPaint(false)
 pickPop=.28
 burstFx(pickerCards[id].fx,paintColor(finishes[index].body),10)
 ensureAudio()
 tone(460+index*110,950,.15,.1)
}
function drawPicker(now){
 availableVehicles().forEach((id,idx)=>{
  const {pctx,v}=pickerCards[id],on=id===selectedVehicle
  pctx.clearRect(0,0,104,96)
  const angle=id==='vault'?-1.57+now*.0025-Math.sin(now*.0025)*.62:on?now*.0064:now*.0013+idx*2.1
  const z=on?6+Math.sin(now*.013)*3.5:2
  const roll=on&&v.lean<0?Math.sin(now*.0064)*.24:0
  pctx.save();pctx.translate(52,66)
  drawCar(pctx,{type:id,skin:inCrash()?paintChoice[id]:0,color:v.color,a:angle,roll,pitch:on&&v.lean<0?.14:0,z,hit:false,player:true,damage:0})
  pctx.restore()
 })
}
const styleRanks=[
 {grade:'D',  min:0,         word:'DÉMARRAGE',  emoji:'😎', color:'#30ffb2', dark:'#0f7a58'},
 {grade:'C',  min:150_000,   word:'CARNAGE!',   emoji:'😏', color:'#9bff3d', dark:'#4a8510'},
 {grade:'B',  min:400_000,   word:'BRUTAL!',    emoji:'😮', color:'#ffe135', dark:'#c47600'},
 {grade:'A',  min:750_000,   word:'ANARCHIE!',  emoji:'😲', color:'#ff9e24', dark:'#b54000'},
 {grade:'S',  min:1_150_000, word:'SAVAGE!!',   emoji:'🔥', color:'#ff4d2e', dark:'#9c1212'},
 {grade:'SS', min:1_550_000, word:"SMOKIN'!!",  emoji:'😱', color:'#ff2e7a', dark:'#8c0a42'},
 {grade:'SSS',min:2_000_000, word:'STYLISH!!!', emoji:'🤯', color:'#ffdf38', dark:'#c4125e'}
]
const rankEl=$('#rank'),rankGrade=$('#rankGrade'),rankEmoji=$('#rankEmoji'),rankWord=$('#rankWord'),rankFx=$('#rankFx')
function updateRank(score,state){
 let idx=0
 for(let i=styleRanks.length-1;i>=0;i--)if(score>=styleRanks[i].min){idx=i;break}
 const r=styleRanks[idx]
 const heat=g.map==='heat'
 rankEl.classList.toggle('heatRank',heat)
 const show=state==='crash'||(state==='drive'&&(score>0||heat&&g.wave>0))
 rankEl.hidden=!show
 if(!show)return r
 if(idx!==lastRank){
  rankEl.style.setProperty('--rc',r.color)
  rankEl.style.setProperty('--ra',r.dark)
  rankEl.classList.toggle('wide',r.grade.length>=2)
  rankEl.classList.toggle('tripleS',r.grade==='SSS')
  rankGrade.textContent=r.grade
  rankEmoji.textContent=r.emoji
  rankWord.textContent=r.word
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   rankEl.animate([{transform:'scale('+(heat?1.34:2.1)+') rotate(-20deg)'},{transform:'scale(.9) rotate(4deg)',offset:.45},{transform:'scale(1) rotate(-7deg)'}],{duration:440})
  }
  burstFx(rankFx,r.color,r.grade==='SSS'?26:16)
  if(lastRank>=0){
   tone(260+idx*95,520+idx*165,.24,.15)
   if(r.grade==='SSS'){setTimeout(()=>{burstFx(rankFx,'#ff3a86',24);tone(660,1320,.32,.18)},220)}
  }
  lastRank=idx
 }
 return r
}
const cash=n=>n.toLocaleString('fr-FR')+' $'
function tone(f,end,d,vol,noise=false){
 if(!ac||muted)return
 const t=ac.currentTime,v=ac.createGain(),o=noise?ac.createBufferSource():ac.createOscillator()
 if(noise){let b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),a=b.getChannelData(0);for(let i=1;i<a.length;i++)a[i]=a[i-1]*.83+Math.random()*.4-.2;o.buffer=b}
 else{o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)}
 v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d)
}
let payouts=[]
function drawAwards(dt,w,h,W,H){
 const area=$('#payouts')
 for(const a of g.awards.splice(0)){
   if(a.car.building){
     const prior=payouts.find(b=>b.car.building===a.car.building&&b.age<.65)
     if(prior){
       prior.value+=a.value;prior.el.textContent='+'+cash(prior.value)
       continue
     }
   }
   a.el=document.createElement('span')
   a.el.textContent='+'+cash(a.value)
   if(a.bonus)a.el.className='bonus'
   area.append(a.el);payouts.push(a)
 }
 const placed=[],size=Math.max(9,Math.min(15,w*.01)),width=size*9
 payouts=payouts.filter(a=>{
   a.age+=dt
   if(a.age>1.08||g.state==='done'){a.el.remove();return false}
   const c=a.car
   const x=Math.max(5,Math.min(w-width-3,w/2+(.866*(c.x-c.y)-cx)*w/W-width/2))
   let y=h/2+(.5*(c.x+c.y)-cy-c.z-28)*h/H-38*a.age
   if(y<8||y>h-15){a.el.hidden=true;return true}
   a.el.hidden=false
   for(let j=0;j<7&&placed.some(b=>Math.abs(x-b.x)<width&&Math.abs(y-b.y)<size+6);j++)y-=size+7
   y=Math.max(4,y);placed.push({x,y})
   a.el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'
   a.el.style.opacity=Math.min(1,(1.08-a.age)*4)
   return true
 })
}
function reset(){payouts=[];$('#payouts').replaceChildren();rankFx.replaceChildren();lastRank=-1;loadMap(selectedMap);fx=createFX();g=newGame();particles=[];shake=0;cx=cy=zoom=null;previous='';paused=tap=false;keys.clear();$('#modal').hidden=true;$('#modal').classList.remove('paused');$('#best').textContent=cash(best);selectVehicle(selectedVehicle,false);selectMap(selectedMap,false)}
reset()
function action(){
 runAction()
 syncRadio();syncMobileMusic()
}
function runAction(){
 ensureAudio()
 if(g.state==='done'){reset();return}
 if(paused){pause();return}
 if(g.map==='heat'){
  if(g.state==='ready'){g.state='drive';g.sound=mix;g.tone=tone}
  else g.select(4)
  return
 }
 if(g.map==='salon'){
  if(g.state==='ready'){g.state='drive';g.player.z=0;g.tone=tone;g.sound=mix}
  else g.bump()
  return
 }
 tap=true
 if(g.state==='ready'){
  crossing=null
  pickPop=0;g.player.z=0
  if(g.spec.lean<0)tone(180,460,.34,.18)
  else if(selectedVehicle==='bus')tone(44,72,.38,.22)
  else tone(62,95,.34,.19)
 }
}
function pause(){
 if(g.state==='done')return
 paused=!paused;syncRadio();syncMobileMusic();$('#modal').classList.toggle('paused',paused);keys.clear();$('#modal').hidden=!paused;$('h1').textContent='PAUSE'
 if(g.map==='heat')$('#summary').textContent='Rejoins le pont en cinq vagues. Seul le drone (D) peut arrêter les snipers sur les toits.'
 else if(g.map==='salon')$('#summary').textContent='↑ accélérer · ← → piloter · ↓ + virage pour drifter · relâche au bleu pour le turbo · Espace pour éjecter un rival.'
 else {
   const route=g.track?g.track.tip+'. ':g.map==='times'?'Vise la 7ᵉ Avenue à gauche ou Broadway à droite. ':''
   $('#summary').innerHTML=route+'Départ automatique · ↑ accélérer · ↓ freiner · ← → changer de voie.<br>Sors de la bande rouge pour esquiver la patrouille.<br>En vol, ↑ plus loin · ↓ plus court · ← → décaler. Relâche pour garder la cible.'+(g.state==='ready'?'<br>1 à 7 véhicule · C ou flèches sur la fiche pour la couleur · M circuit.':'')
 }
 $('#resume').textContent='REPRENDRE'
}
$('#go').onclick=$('#resume').onclick=action;$('#pause').onclick=$('#heatRoute').onclick=pause
let musicOn=true
$('#music').onclick=()=>{$('#music').setAttribute('aria-pressed',String(musicOn=!musicOn));syncRadio();syncMobileMusic()}
let drag
canvas.onpointerdown=e=>{
 if(g.map==='salon'||!g.airborne)return
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,a:g.player.azimuth,b:g.player.tilt}
}
canvas.onpointermove=e=>{
 if(g.map==='salon'||!drag||!g.airborne)return
 g.player.azimuth=drag.a+(e.clientX-drag.x)*.028
 g.player.tilt=drag.b+(drag.y-e.clientY)*.028
}
canvas.onlostpointercapture=()=>drag=null
$('#sound').onclick=()=>{muted=!muted;$('#waves').style.opacity=muted?.15:1;$('#sound').setAttribute('aria-pressed',String(muted));syncRadio();syncMobileMusic()}
onkeydown=e=>{
 if(arm.open||e.target.closest?.('.siteBtn,#heatRoute,#modal aside button,#heatRadio button')&&['Space','Enter'].includes(e.code))return
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape','KeyR','KeyP'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 if(g.map==='heat'&&g.state==='drive'&&!paused&&e.code==='KeyD'){g.sendDrone();return}
 if(g.map==='heat'&&g.state==='drive'&&!paused&&/^Digit[34]$/.test(e.code)){g.select(+e.code[5]-1);return}
 if(g.state==='ready'&&!paused){
  const choices=availableVehicles()
  if(['ArrowLeft','KeyA','KeyQ'].includes(e.code)){selectVehicle(choices[(choices.indexOf(selectedVehicle)+choices.length-1)%choices.length],true);return}
  if(['ArrowRight','KeyD'].includes(e.code)){selectVehicle(choices[(choices.indexOf(selectedVehicle)+1)%choices.length],true);return}
  if(/^Digit[1-7]$/.test(e.code)){selectVehicle(choices[Number(e.code[5])-1],true);return}
  if(e.code==='KeyC'&&inCrash()){cyclePaint(selectedVehicle,1);return}
  if(e.code==='KeyM'){
    const order=inCrash()?circuits:mapOrder.slice(0,6)
    selectMap(order[(order.indexOf(selectedMap)+1)%order.length],true);return
  }
 }
 if(g.map==='salon'&&g.state==='ready'&&!paused&&['ArrowUp','KeyZ','KeyW'].includes(e.code)){action();keys.add(e.code);return}
 if(e.code==='Space'||(g.map==='salon'&&e.code==='Enter'))action()
 else if(e.code==='KeyR')reset()
 else if(['Escape','KeyP'].includes(e.code))pause()
 else keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();if(!paused&&['drive','crash'].includes(g.state))pause()}
document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onlostpointercapture=()=>keys.delete(b.dataset.key)})
const levels=[
 ['😎','0 $','#30ffb2'],['😮','500 K','#bcff45'],['😲','1 M','#ffdf36'],
 ['😱','1,5 M','#ff7840'],['🤯','2 M $','#ff4989']
]
const dial=$('#dial'),limit=2_000_000
const ticks=levels.map(([face,label,color],i)=>{
 const tick=document.createElement('div')
 tick.className='tick';tick.style.bottom=i*25+'%';tick.style.setProperty('--color',color)
 tick.innerHTML='<em>'+face+'</em><span>'+label+'</span>'
 $('#marks').append(tick)
 return tick
})
function celebrate(tick,i){
 const em=tick.querySelector('em')
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   em.animate([{transform:'scale(.7)'},{transform:'scale(2.6) rotate(-17deg)',offset:.27},{transform:'scale(1.05) rotate(9deg)',offset:.62},{transform:'scale(1.24)'}],{duration:570})
 }
 const burst=()=>{
   if(g.score<i*500000)return
   if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
   const ring=document.createElement('i');ring.className='shockRing'
   em.append(ring);ring.onanimationend=()=>ring.remove()
   for(let j=0;j<20;j++){
     const bit=document.createElement('i'),a=j*2.4,r=22+Math.random()*40
     bit.className='shard'
     bit.style.cssText='width:'+ (4+j%5)+'px;height:6px;--x:'+Math.cos(a)*r+'px;--y:'+Math.sin(a)*r+'px;--spark:'+['#fffbd7','#ffd332',levels[i][2],'#ff5b22'][j%4]
     em.append(bit);bit.onanimationend=()=>bit.remove()
   }
   tone(320+i*125,900+i*240,.28,.16);tone(0,0,.18,.2,true)
 }
 burst()
 if(i===4)setTimeout(burst,250)
}
let displayed=-1,stage=-1
function gauge(value){
 const capped=Math.min(limit,value),index=Math.floor(capped/500000)
 if(displayed!==value){
   dial.style.setProperty('--pct',capped/limit*100+'%')
   dial.style.setProperty('--hot',levels[index][2])
   dial.setAttribute('aria-valuenow',capped)
   dial.setAttribute('aria-valuetext',cash(value))
   displayed=value
 }
 if(index!==stage){
   ticks.forEach((t,i)=>{
     t.classList.toggle('active',i===index)
     if(stage>=0&&i>stage&&i<=index)celebrate(t,i)
   })

   stage=index
 }
 return levels[index][0]
}
$('#raceSOS').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.add('KeyE')}
$('#raceSOS').onlostpointercapture=()=>keys.delete('KeyE')
function raceHud(){
 const ready=g.state==='ready',end=g.state==='done',driving=g.state==='drive'
 const touch=matchMedia('(pointer:coarse)').matches
 const tier=updateRank(g.score,g.state)
 gauge(g.score);$('#score').textContent=cash(g.score)
 dial.classList.toggle('driving',driving);dial.classList.toggle('ready',ready)
 $('main').classList.toggle('racing',driving)
 $('#rotate').hidden=$('#rbWarn').hidden=$('#towerCallout').hidden=true
 $('#brand').hidden=$('#picker').hidden=$('#mapPicker').hidden=!ready
 $('#raceInfo').hidden=$('#racePop').hidden=$('#speed').hidden=$('#touch').hidden=!driving
 $('#actions').hidden=end;$('#go').hidden=false
 $('#label').textContent=ready?'SALON GP':g.player.loop?'LOOP !':g.cool>0?g.cool.toFixed(1)+' S':'BUMP !'
 $('#go').disabled=driving&&(g.cool>0||g.player.loop>0||g.time<0)
 $('#go').style.filter=$('#go').disabled?'grayscale(.85)':''
 $('#tips').innerHTML=ready?'3 TOURS · HORS ÉCRAN = ÉLIMINÉ':touch?'':'<kbd>↑</kbd> Gaz <kbd>←</kbd><kbd>→</kbd> Diriger <kbd>↓</kbd> Drift <kbd>ESPACE</kbd> Bump'
 $('#raceSOS').hidden=!driving||!g.danger
 $('#raceSOS').textContent=g.sos?(touch?'⚠ TURBO SOS !':'⚠ MAJ · TURBO SOS !'):'⚠ RATTRAPE-LES !'
 if(driving){
  $('#speed').style.setProperty('--fill',Math.min(100,g.speed/g.gearing.nitroMax*100)+'%')
  $('#speed').innerHTML='<b>'+Math.round(g.speed*.36)+'</b> KM/H<i></i><small>'+(g.sliding?(g.charge>=.45?'<span class="boostText">RELÂCHE ↓ !</span>':'DRIFT '+Math.round(g.charge/.45*100)+' %'):g.player.boost>0?'NITRO !':g.airborne?'EN VOL':g.gas?'PLEIN GAZ':touch?'MAINTIENS ↑':'↑ ACCÉLÉRER')+'</small>'
  $('#raceInfo').textContent=g.position+'/'+(g.left||6)+' · TOUR '+Math.min(3,g.player.lap+1)+'/3'
  $('#racePop').textContent=g.time<0?Math.ceil(-g.time/.6):g.time<g.until?g.notice:''
 }
 if(end&&previous!=='done'){
  $('#modal').hidden=false;$('h1').textContent=g.player.out?'ÉLIMINÉ !':g.position===1?'VICTOIRE !':g.position+'e / 6'
  $('#summary').style.setProperty('--rc',tier.color)
  $('#summary').innerHTML='<div class="modalRank"><b>'+tier.grade+'</b><span>'+tier.word+'</span><em>'+tier.emoji+'</em></div><br>'+g.spec.name+' · '+g.time.toFixed(2)+' s<br>'+g.kos+' éjection(s) · '+cash(g.score)
  $('#resume').textContent='GARAGE'
  let record=g.score
  try{record=Math.max(record,savedScore('clubSalon'));localStorage.clubSalon=record}catch{}
  $('#best').textContent=cash(record)
 }
 previous=g.state
}
function hud(){
 $('#go').disabled=false;$('#go').style.filter=''
 $('#raceInfo').hidden=$('#racePop').hidden=$('#raceSOS').hidden=true
 $('main').classList.remove('racing')
 const s=g.state,ready=s==='ready',end=s==='done'
 const meter=$('#speed')
 meter.hidden=ready||end
 meter.style.setProperty('--fill',Math.round(Math.min(1,g.speed/g.spec.maxSpeed)*100)+'%')
 const pedal=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'))
 $('#touch').classList.toggle('aiming',!!g.airborne)
 const throttle=pedal<0?'FREINAGE':g.boost?'NITRO !':pedal>0?'PLEIN GAZ':'AUTO'
 const distance=Math.max(0,Math.round((g.player.y-435)/10))
 meter.innerHTML=s==='drive'?'<b>'+Math.round(g.speed*.36)+'</b> KM/H<i></i><small>'+(g.rolling?'TONNEAU !':g.airborne?'↑ PLUS LOIN · ↓ PLUS COURT':throttle+' · '+distance+' M AVANT LE TREMPLIN')+'</small>':'<b>'+g.bursts+'</b><br><small>EXPLOSIONS</small>'
 const tier=gauge(g.score)
 const r=updateRank(g.score,s)
 dial.classList.toggle('driving',s==='drive')
 dial.classList.toggle('ready',ready)
 $('#picker').hidden=!ready;$('#mapPicker').hidden=!ready
 $('#score').textContent=cash(g.score)
 $('#brand').hidden=!ready;$('#touch').hidden=s!=='drive';$('#actions').hidden=end
 $('#go').hidden=!ready&&!g.blast;$('#label').textContent=ready?'FONCER':g.airborne?'EXPLOSER EN VOL':'EXPLOSER'
 const touch=matchMedia('(pointer:coarse)').matches
 const tips=$('#tips')
 $('#rotate').hidden=!g.airborne
 if(ready){
   tips.innerHTML=touch?'Départ auto · GAZ pour accélérer · FREIN pour ralentir':'<kbd>ESPACE</kbd> Foncer <kbd>← →</kbd> Véhicule <kbd>C</kbd> Couleur <kbd>M</kbd> Carte'
 }else if(s==='drive'){
   if(g.airborne)tips.textContent='← → Décaler · ↑ Plus loin · ↓ Plus court'+(touch?' · Glisse pour pivoter':innerWidth<700?'':' · J L Pivoter · I K Cabrer · U O Tonneau')
   else if(g.player.y<1450)tips.textContent=g.track?.tip||(g.map==='times'?'← 7ᵉ Avenue · Broadway →':'Au saut · ↑ Plus loin · ↓ Plus court')
   else tips.innerHTML=touch?'Accélération auto · Maintiens GAZ pour accélérer':'<kbd>← →</kbd> Diriger <kbd>↑</kbd> Accélérer <kbd>↓</kbd> Freiner <kbd>R</kbd> Rejouer'
 }else if(s==='crash'){
   tips.innerHTML=g.timeLeft.toFixed(1)+' S '+(touch?'':(g.blast?'<kbd>ESPACE</kbd> Exploser ':'')+'<kbd>R</kbd> Rejouer')
 }
 if(g.risk>.26)tips.innerHTML='<b class="warning risk">⚠ RELÂCHE LA DIRECTION</b>'
 if(s==='drive'&&g.heli.aim){
   const q=g.heli.aim
   tips.innerHTML=q.lock?'<b class="warning lock">← ESQUIVE ! →</b>':'<b class="warning heli">⚠ HÉLICO EN VISÉE</b>'
 }else if(s==='drive'&&g.roadblocks&&!g.airborne){
   const ahead=g.roadblocks.find(rb=>!rb.broken&&g.player.y>rb.y+30&&(rb.warned||g.player.y-rb.y<warningDistance(g.speed)))
   if(ahead){
     const dir=ahead.x>0?'← RESTE À GAUCHE':'RESTE À DROITE →'
     tips.innerHTML='<b class="warning block">⚠ BARRAGE POLICE · '+dir+'</b>'
   }else if(g.roadblockBanner){
     tips.innerHTML='<b class="warning '+(g.roadblockBanner.good?'clear':'hit')+'">'+g.roadblockBanner.text+'</b>'
   }else if(g.feedback>0)tips.textContent=g.missed?'ESQUIVE ! +'+cash(g.spec.dodgeBonus):'TOUCHÉ ! '+g.strikes+' / 3 · −'+Math.round((1-g.spec.shotSlow)*100)+' %'
 }else if(s==='drive'&&g.feedback>0&&!g.airborne)tips.textContent=g.missed?'ESQUIVE ! +'+cash(g.spec.dodgeBonus):'TOUCHÉ ! '+g.strikes+' / 3 · −'+Math.round((1-g.spec.shotSlow)*100)+' %'
 if(s==='drive'&&g.strikes===2&&!g.heli.aim&&!g.airborne)tips.textContent='DERNIÈRE CHANCE · Esquive la prochaine rafale !'
 if(g.charge){
   tips.innerHTML=g.charge.clear?'<b class="warning clear">GARDE TA LIGNE !</b>':'<b class="warning lock">PATROUILLE · SORS DU ROUGE !</b>'
 }
 if(g.pinned>.12)tips.textContent='INTERCEPTION ! Éloigne-toi du bord'
 const tc=$('#towerCallout')
 if(g.towerBanner&&s==='crash'){
   tc.hidden=false
   tc.innerHTML=(g.towerBanner.icon||'🏢')+' '+g.towerBanner.name+' <b>+'+cash(g.towerBanner.bonus)+'</b>'
 }else tc.hidden=true
 if(end&&previous!==s){
 $('#modal').hidden=false;$('h1').textContent=g.caught?'ARRÊTÉ !':g.score>best?'RECORD !':g.count?'BILAN':'RATÉ !'
 $('#summary').style.setProperty('--rc',r.color)
 $('#summary').innerHTML='<div class="modalRank"><b>'+r.grade+'</b><span>'+r.word+'</span><em>'+r.emoji+'</em></div><br><small class="resultMap">'+g.spec.name+' · '+MAPS[g.map].icon+' '+MAPS[g.map].name+'</small><br>'+g.count+' véhicules touchés<br>'+g.bursts+' explosions en chaîne<br>'+g.broken+' objets détruits'+(g.buildings.length?' · '+g.damagedShops+' bâtiments touchés':'')+(g.collapsedTowers?' · <strong>'+g.collapsedTowers+' tour'+(g.collapsedTowers>1?'s':'')+' effondrée'+(g.collapsedTowers>1?'s':'')+'</strong>':'')+'<br><strong>'+cash(g.score)+'</strong>'
 if(g.caught)$('#summary').textContent=g.strikes>=3?'Trois rafales encaissées ! Change de voie dès que le viseur devient rouge.':'Évite de rester coincé contre le trottoir.'
 else $('#summary').innerHTML+='<br>Patrouilles détruites · '+g.patrol.filter(c=>c.burnt).length+' / 2 · Esquives · '+g.dodges+(g.barriersCleared?' · Barrages · '+g.barriersCleared:'')+(g.heli.phase==='wreck'?'<br>Hélico détruit · +50 000 $':'')
 $('#resume').textContent='REJOUER';if(!g.caught)best=Math.max(best,g.score);$('#best').textContent=cash(best)
 try{localStorage.crashclub=best}catch{}
 tone(330,880,.55,.18)
 }
 previous=s
}

function impact({x,y,z,power:p,kind}){
 if(kind==='lock'||kind==='target'){
   tone(kind==='lock'?1040:570,kind==='lock'?1680:750,.18,.14)
   return
 }
 if(kind==='splash'){
   tone(0,0,.52,.24,true)
   for(let j=0;j<68;j++)particles.push({x:.866*(x-y),y:.5*(x+y),u:Math.sin(j)*165,v:-50-Math.random()*210,t:.36+Math.random()*.32,c:j%2?'#9dfbff':'#fffde8',w:3+j%5})
   return
 }
 if(kind==='patrolWarn'){
   tone(420,930,.24,.14);setTimeout(()=>tone(930,440,.22,.12),220)
   return
 }
 if(kind==='patrolDodge'){
   tone(680,1360,.15,.13);tone(0,0,.2,.08,true)
   return
 }
 if(kind==='roadwarn'){
   tone(820,1180,.11,.15)
   setTimeout(()=>tone(820,1240,.13,.16),135)
   return
 }
 if(kind==='shot'){
   tone(205,46,.12,.19);tone(0,0,.13,.5,true)
   shake=Math.max(shake,2*p)
   for(let j=0;j<8;j++)particles.push({x:.866*(x-y),y:.5*(x+y)-6,u:Math.random()*120-60,v:-Math.random()*110,t:.19,c:j%2?'#ff9b21':'#fff79d',w:2})
   return
 }
 if(kind==='panic'){
   if(!muted)mix?.panic(Math.max(-1,Math.min(1,(.866*(x-y)-cx)/300)))
   return
 }
 if(kind==='nitro'||kind==='cash'){
   if(!muted)mix?.pickup(kind)
   tone(kind==='cash'?560:110,kind==='cash'?1150:520,.42,.18)
   if(kind==='nitro')tone(0,0,.65,.23,true)
   return
 }
 fx.burst({x,y,z,power:p,kind})
 if(!muted)mix?.hit(kind,p,Math.max(-1,Math.min(1,(.866*(x-y)-cx)/300)))

 shake=Math.max(shake,5*p)

 for(let i=0;i<24*p;i++){
 const a=Math.random()*6.28,r=Math.random()*150*p
 particles.push({x:.866*(x-y),y:.5*(x+y),u:r*Math.cos(a),v:r*Math.sin(a)-80,t:.2+Math.random()*.42,c:['#fff9cf','#ffcb32','#ff6329','#35314a'][i%4],w:2+Math.floor(Math.random()*4)})
 }
}
const arm=$('#armory'),shop=Array.from(document.querySelectorAll('#heatShop button'))
shop.forEach((b,i)=>b.onclick=()=>{if(!paused&&g.map==='heat'){g.select(i+2);syncRadio()}})
$('#armClose').onclick=()=>arm.close()
arm.onclick=e=>{if(e.target===arm)arm.close()}
function openArmory(site){
 if(!site||arm.open||g.state!=='drive'||(!g.prep&&!site.level))return
 const offers=g.offers(site),maxed=site.level===3
 $('#armTitle').textContent=site.level?(maxed?'NIVEAU MAX':'AMÉLIORER ?'):'CHOISIS TON RENFORT'
 $('#armCash').textContent='Budget · '+g.money+' $'+(g.prep?'':'　⏸ En pause')
 const cards=$('#armCards')
 cards.replaceChildren()
 for(const offer of offers){
  const {unit,price,level,damage,range}=offer
  const card=document.createElement('button')
  card.className='vcard'
  card.style.setProperty('--vc',unit.color)
  card.disabled=maxed||price>g.money
  const stats=site.level?
   [['DÉGÂTS',damage/36,Math.round(unit.power*(1+.58*(site.level-1))),damage],['PORTÉE',range/165,offer.currentRange,range]]:
   [['CADENCE',.18/unit.delay],['PORTÉE',range/165]]
  const action=maxed?'Niveau maximum':price>g.money?'Il manque '+(price-g.money)+' $':(site.level?'Améliorer':'Appeler')+' · '+price+' $'
  card.innerHTML='<span class="vstage"><canvas width="104" height="96"></canvas></span>'+
   '<span class="vname">'+unit.name.toUpperCase()+'</span><span class="vbadge">'+
   (site.level?'NIV. '+site.level+(maxed?'':' → '+level):unit.role)+'</span>'+
   '<span class="effect">'+unit.description+'</span>'+
   '<span class="vstats">'+stats.map(([label,val,old,next])=>'<span class="vrow">'+label+
    (site.level?'<b>'+old+(maxed?'':' → '+next)+'</b>':'<span class="vtrack"><span class="vfill" data-fill="'+Math.round(val*100)+'"></span></span>')+'</span>').join('')+'</span>'+
   '<span class="buy">'+action+'</span>'
  fillStats(card)
  card.onclick=()=>{g.buy(site,offer);arm.close()}
  cards.append(card)
  const cv=card.querySelector('canvas'),c=cv.getContext('2d')
  cv.unit=unit;c.translate(48,65);c.imageSmoothingEnabled=false
 }
 arm.showModal()
 tone(390,640,.14,.12)
}
function animateArmory(now){
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,t=still?.62:now/1000
 for(const cv of arm.querySelectorAll('canvas')){
  const c=cv.getContext('2d'),unit=cv.unit,cycle=t%2.1
  c.clearRect(-48,-65,104,96)
  const fire=unit.kind==='fire',a=-1.27+.29*Math.sin(t*2.9)
  const angle=unit.kind==='arc'?t*2.8:.35+.23*Math.sin(t*4)
  const kick=still?0:Math.max(0,1-(t%unit.delay)*8)
  const wind=cycle<1.46?Math.max(0,(cycle-1.11)/.35):0
  Crew.paint(c,{unit,x:-1,a,angle,kick,wind,cd:fire&&cycle>=1.46?unit.delay-cycle+1.46:0},t)
  if(fire&&cycle>=1.46){
   const f=(cycle-1.46)/.64
   Crew.bottle(c,25+48*f,-15-28*Math.sin(f*Math.PI),.7+f*6,t)
  }
 }
}
// The DOM button keeps a keyboard target. The painted crew also responds all
// the way to its outer pixels, including raised arms and the satellite dish.
let crewPointer,pressedCrew
function updateCrewHover(){
 if(!crewPointer||g.map!=='heat'||paused||arm.open||g.guiding)return
 const hit=g.crewAt(crewPointer.x,crewPointer.y)
 g.preview=hit
 const cursor=hit?'pointer':''
 if(canvas.style.cursor!==cursor)canvas.style.cursor=cursor
}
canvas.addEventListener('pointermove',e=>{
 if(g.map!=='heat'||e.pointerType==='touch')return
 crewPointer={x:e.offsetX,y:e.offsetY}
 updateCrewHover()
})
canvas.addEventListener('pointerleave',()=>{
 if(crewPointer&&g.map==='heat')g.preview=null
 crewPointer=null;canvas.style.cursor=''
})
canvas.addEventListener('pointerdown',e=>{
 pressedCrew=null
 if(g.map!=='heat'||paused||arm.open||g.guiding||e.button!==0)return
 pressedCrew=g.crewAt(e.offsetX,e.offsetY,e.pointerType!=='mouse')
})
canvas.addEventListener('click',()=>{
 if(!pressedCrew||paused||g.map!=='heat'||!g.sites.includes(pressedCrew))return
 g.preview=null;crewPointer=null;canvas.style.cursor=''
 openArmory(pressedCrew);pressedCrew=null
})
const siteLayer=$('#heatSites')
const siteButtons=Array.from({length:6},(_,i)=>{
 const btn=document.createElement('button')
 btn.className='siteBtn'
 btn.type='button'
 btn.setAttribute('aria-haspopup','dialog')
 btn.innerHTML='<span class="tile"><svg aria-hidden="true" viewBox="0 0 36 31" shape-rendering="crispEdges">'+
  '<path fill="#10142a" d="M1 12h3l4-8h14l4 8h3v11H1zM4 23h6v4H4zm16 0h6v4h-6z"/>'+
  '<path fill="#ffb138" d="M3 14h3l4-8h10l4 8h3v7H3z"/>'+
  '<path fill="#286282" d="M8 14l3-6h8l3 6z"/><path fill="#fff5a9" d="M4 16h6v3H4zm16 0h6v3h-6zM11 8h5l-3 5H9z"/>'+
  '<path fill="#10142a" d="M11 17h8v3h-8z"/>'+
  '<path fill="#10142a" d="M16 11h20v20H16z"/><path class="badge" d="M18 13h16v16H18z"/><path fill="#10142a" d="M24 15h4v4h4v4h-4v4h-4v-4h-4v-4h4z"/></svg></span>'
 const highlight=on=>{
  if(g.map!=='heat')return
  const site=g.sites[i]
  if(on){crewPointer=null;g.preview=site}
  else if(g.preview===site)g.preview=null
  btn.classList.toggle('hot',on)
 }
 btn.onpointerenter=e=>{if(e.pointerType!=='touch')highlight(true)}
 btn.onpointerleave=btn.onblur=()=>highlight(false)
 btn.onfocus=()=>{if(btn.matches(':focus-visible'))highlight(true)}
 btn.onclick=()=>{if(!paused&&g.map==='heat'){highlight(false);openArmory(g.sites[i])}}
 siteLayer.append(btn)
 return btn
})
function syncSites(){
 g.sites.forEach((s,i)=>{
  const btn=siteButtons[i]
  btn.hidden=!g.prep&&!s.level
  if(btn.hidden){btn.classList.remove('hot');return}
  if(btn.x!==s.sx||btn.y!==s.sy){
   btn.x=s.sx;btn.y=s.sy;btn.style.left=s.sx+'px';btn.style.top=s.sy+'px'
  }
  if(btn.level===s.level&&btn.site===s)return
  btn.site=s;btn.level=s.level
  btn.classList.toggle('placed',!!s.level)
  btn.classList.toggle('hot',g.preview===s)
  const action=!s.level?'Appeler un renfort':(s.level===3?'Voir':'Améliorer')+' '+s.unit.name+' niveau '+s.level
  btn.setAttribute('aria-label',action+' · emplacement '+(i+1))
 })
}
const droneCall=$('#droneCall'),droneIcon=droneCall.querySelector('canvas').getContext('2d')
function launchDrone(){
 if(!paused&&g.map==='heat'&&!arm.open)g.sendDrone()
}
droneCall.onpointerenter=e=>{if(e.pointerType==='mouse')launchDrone()}
droneCall.onpointerdown=droneCall.onclick=launchDrone
function pilotDrone(e){
 if(!g.guiding||paused||arm.open||droneCall.contains(e.target)&&e.type==='pointerdown')return
 if(e.target.closest?.('#heatRoute,#modal'))return
 const bounds=canvas.getBoundingClientRect()
 g.guideDrone(e.clientX-bounds.left,e.clientY-bounds.top)
}
window.addEventListener('pointermove',pilotDrone,true)
window.addEventListener('pointerdown',pilotDrone,true)
function routeHud(){
 const crossing=g.escape!==null
 const done=crossing?5:g.wave-(g.prep?0:1)
 const steps=$('#steps')
 if(steps.done!==done){
  steps.done=done
  steps.classList.toggle('arrived',crossing)
  steps.style.setProperty('--route',done*20+'%')
  steps.querySelectorAll('i').forEach((el,i)=>{
   el.className=i<done?'passed':i===done?'here':''
   el.textContent=i<done?'✓':i+1
  })
  $('#dest').textContent=crossing?'PONT ATTEINT !':'GET TO THE BRIDGE'
 }
 $('#heatHud').classList.toggle('piloting',g.guiding)
 droneCall.hidden=!g.aiming
 if(g.aiming){
  const time=Math.ceil(g.droneTime*10)/10
  droneCall.classList.toggle('guiding',g.guiding)
  const label=g.guiding?(touchAudio?'GLISSE SUR LE SNIPER':'VISE LE SNIPER'):'PILOTER LE DRONE'
  const prompt=droneCall.querySelector('strong')
  if(prompt.textContent!==label)prompt.textContent=label
  droneCall.style.setProperty('--remain',time*100/4.5+'%')
  droneCall.querySelector('b').textContent=time.toFixed(1)+' s'
  droneIcon.setTransform(1,0,0,1,36,23);droneIcon.clearRect(-36,-23,72,42)
  drawHeatDrone(droneIcon,g.chaseTime)
 }
 $('#heatSites').hidden=$('#heatShop').hidden=crossing
 $('#heatNote').hidden=g.aiming
}
const wallet=$('#heatStats')
// Only the final value is text. Intermediate digits scroll in a decorative strip.
function rollBudget(from,to,spin){
 const total=wallet.querySelector('b'),end=String(to),start=String(from??0).padStart(end.length,'0')
 total.setAttribute('aria-label','Budget · '+cash(to))
 total.replaceChildren()
 for(let i=0;i<end.length;i++){
  const reel=document.createElement('i'),digit=document.createElement('em')
  digit.textContent=end[i]
  if(spin&&start[i]!==end[i]){
   let steps=(Number(end[i])-Number(start[i])+10)%10
   if(steps<4)steps+=10
   digit.dataset.roll=Array.from({length:steps},(_,n)=>(Number(start[i])+n)%10).join('\n')
   digit.animate([
    {transform:'translateY('+steps*100+'%)',color:'#ffdf49',easing:'cubic-bezier(.15,.55,.3,1)'},
    {transform:'translateY(-8%)',color:'#fffde5',offset:.88},
    {transform:'translateY(0%)'}
   ],{duration:320+i*74})
  }
  reel.append(digit);total.append(reel)
  if((end.length-i-1)%3===0&&i!==end.length-1)total.append(' ')
 }
 total.append(' $')
}
const cashMotion=matchMedia('(prefers-reduced-motion:reduce)')
function collectCoins(a){
 const target=wallet.querySelector('span').getBoundingClientRect()
 const x=target.left+target.width/2,y=target.top+target.height/2
 const dx=x-a.sx,dy=y-a.sy
 const count=a.amount>=25?4:3
 for(let i=0;i<count;i++){
  const coin=document.createElement('i')
  coin.className='cashCoin';coin.setAttribute('aria-hidden','true')
  const at=(u,v,k)=>'translate('+u+'px,'+v+'px) scaleX('+k+')'
  const spread=(i-(count-1)*.5)*15
  $('#heatHud').append(coin)
  const flight=coin.animate([
   {transform:at(a.sx,a.sy,.4),opacity:0},
   {transform:at(a.sx+spread,a.sy-29,1),offset:.18,opacity:1},
   {transform:at(a.sx+spread+dx*.17,a.sy+dy*.17-58,.22),offset:.42},
   {transform:at(a.sx+dx*.59,a.sy+dy*.59-45,1),offset:.73},
   {transform:at(x,y,.5),opacity:1}
  ],{duration:480,delay:i*42,easing:'ease-in'})
  flight.finished.then(()=>coin.remove(),()=>coin.remove())
 }
}
function moneyHud(){
 if(wallet.game!==g||wallet.money!==g.money){
  const cashUp=wallet.game===g&&g.money>wallet.money&&!matchMedia('(prefers-reduced-motion:reduce)').matches
  rollBudget(wallet.money,g.money,cashUp)
  wallet.game=g;wallet.money=g.money
  wallet.querySelector('span').textContent=g.money>=500?'🤑':g.money>=180?'💰':g.money>=80?'💵':'🪙'
  if(cashUp)
   wallet.animate([{filter:'brightness(1.7)'},{transform:'scale(1)',filter:'brightness(1)',offset:.52},
    {transform:'scale(1.12)',filter:'brightness(1.65)',boxShadow:'0 0 22px #ffcd36',offset:.77},
    {transform:'scale(1)',filter:'brightness(1)'}],{duration:735})
 }
 if(wallet.score!==g.score){
  wallet.score=g.score
  wallet.querySelector('small').textContent='🏆 '+g.score.toLocaleString('fr-FR')
 }
 const layer=$('#heatEarn')
 while(layer.childElementCount>g.gains.length)layer.lastChild.remove()
 g.gains.forEach((a,i)=>{
  let el=layer.children[i]
  if(!el){el=document.createElement('span');layer.append(el)}
  if(!a.collected){
   a.collected=true
   if(!cashMotion.matches)collectCoins(a)
  }
  if(el.amount!==a.amount){
   el.amount=a.amount;el.textContent='+'+cash(a.amount)
   el.classList.toggle('big',a.amount>15)
  }
  const t=a.age
  const pop=cashMotion.matches?0:Math.sin(Math.min(1,t*3.8)*Math.PI)
  el.style.transform='translate(-50%,-50%) translate('+a.sx+'px,'+a.sy+'px) rotate(-6deg) scale('+(1+.45*pop)+')'
  el.style.opacity=Math.min(1,(1.15-t)*4)
 })
}
const balloon=$('#crewTalk'),bang=$('#heatBang')
function comicHud(){
 const line=g.speech,hit=g.bang
 const clear=g.prep||g.escape!==null||g.aiming
 balloon.hidden=clear||!line||line.until<=g.chaseTime
 if(!balloon.hidden){
  if(balloon.line!==line){
   balloon.line=line
   balloon.classList.toggle('praise',line.success)
   balloon.firstChild.textContent=line.text
  }
  balloon.style.left=g.speakerX+'px'
  balloon.style.top=g.speakerY+'px'
 }
 bang.hidden=clear||!hit||hit.until<=g.chaseTime||!balloon.hidden
 if(!bang.hidden){
  if(bang.hit!==hit){bang.hit=hit;bang.textContent=hit.text}
  bang.style.left=Math.max(55,Math.min(innerWidth-55,hit.sx))+'px'
  bang.style.top=Math.min(innerHeight*.76,hit.sy)+'px'
 }
}
function heatHud(){
 const ready=g.state==='ready',end=g.state==='done',driving=g.state==='drive'
 const tier=updateRank(g.score,g.state)
 for(const id of ['speed','dial','raceInfo','racePop','raceSOS','touch','rotate','towerCallout','rbWarn'])$('#'+id).hidden=true
 for(const id of ['picker','mapPicker','brand','actions','go'])$('#'+id).hidden=!ready
 $('#go').disabled=false;$('#go').style.filter=''
 $('#label').textContent='HEAT';$('#tips').textContent=g.gunner?g.maxLife+' PV · TIREUR AUTO · 5 VAGUES':'DÉFENDS LE CONVOI · 5 VAGUES'
 $('#heatHud').hidden=!driving
 $('#heatHud').classList.toggle('chasing',driving&&!g.prep)
 if(driving){
  syncSites();routeHud();comicHud()
  $('#heatIncoming').hidden=!g.incoming
  moneyHud()
  const built=g.sites.filter(s=>s.level).length
  const s=g.preview
  const hint=s?(s.level?(s.level===3?s.unit.name+' · Niveau maximum':'Améliorer '+s.unit.name+' · '+s.level*65+' $'):''):
   !built?'Touche + pour ajouter un renfort':
   g.chaseTime<g.hintUntil?g.message:g.prep?(built===1&&g.money>=80?'Ajoute un renfort ou lance la vague':'Touche un véhicule pour l’améliorer'):'Tes équipages attaquent automatiquement'
  const note=$('#heatNote')
  if(g.escape!==null){
   note.textContent=g.escape<1.95?'SOUS LE PONT !':g.escape<3.2?'HORS DE VUE…':'POLICE SEMÉE !'
  }else if(g.sniper||(g.chaseTime<g.hintUntil&&g.message.includes('SNIPER'))){
   note.textContent=g.message
  }else if(s&&!s.level){
   if(!note.firstElementChild)note.innerHTML='Choisis ton équipage · <b class="priceText">à partir de 80 $</b>'
  }else if(note.textContent!==hint)note.textContent=hint
  shop[0].hidden=shop[1].hidden=g.prep
  shop[0].disabled=g.escort>0||g.money<65
  shop[1].disabled=g.emp>0||!g.enemies.length
  shop[0].lastChild.textContent=g.escort>0?Math.ceil(g.escort)+' s':'65 $ · 9 s'
  shop[1].lastChild.textContent=g.emp>0?Math.ceil(g.emp)+' s':'GEL 2 s'
  shop[2].hidden=!g.prep||!built
  shop[2].textContent=(innerWidth<=540?'VAGUE ':'LANCER LA VAGUE ')+(g.wave+1)+' ▶'
 }
 if(end&&previous!=='done'){
  $('#modal').hidden=false;$('h1').textContent=g.life?'ÉVASION !':'INTERCEPTÉ !'
  $('#summary').style.setProperty('--rc',tier.color)
  $('#summary').innerHTML='<div class="modalRank"><b>'+tier.grade+'</b><span>'+tier.word+'</span><em>'+tier.emoji+'</em></div><br>'+g.spec.name+' · '+(g.life?'Pont atteint !':'Vague '+g.wave+'/5')+'<br>'+g.kills+' véhicules neutralisés · '+g.stopped+' interception'+(g.stopped===1?'':'s')+'<br>🏆 '+g.score.toLocaleString('fr-FR')+' PTS'
  $('#resume').textContent='GARAGE'
  let record=g.score
  try{record=Math.max(record,savedScore('clubHeat'));localStorage.clubHeat=record}catch{}
  $('#best').textContent=record.toLocaleString('fr-FR')+' PTS';tone(300,g.life?1100:55,.7,.2)
 }
 previous=g.state
}
function drawFerries(ctx,g,now){
 for(const k of [0,1]){
   const [x,y]=g.ferry(k),d=k?-1:1
   ctx.save();ctx.translate(.866*(x-y),.5*(x+y))
   ctx.transform(.866*d,.5*d,-.866*d,.5*d,0,0)
   for(let j=0;j<20;j++){
     ctx.fillStyle=j%3?'#5cdbdf':'#ccfff9'
     ctx.fillRect(-240-(now*.13+j*23)%156,Math.sin(j*23)*74,20+j,3)
   }
   for(const [w,col] of [[85,'#192843'],[79,'#ee5135'],[73,'#ffd055'],[69,'#506078']]){
     ctx.beginPath();ctx.moveTo(-225,-w);ctx.lineTo(211,-w);ctx.lineTo(246,0);ctx.lineTo(211,w);ctx.lineTo(-225,w);ctx.fillStyle=col;ctx.fill()
   }
   ctx.fillStyle='#ced6cb'
   for(let j=-5;j<=5;j++)for(const r of [-21,21])ctx.fillRect(38*j-10,r,20,2)
   for(const u of [-218,193])for(let v=-57;v<60;v+=15)ctx.fillRect(u,v,16,6)
   ctx.restore()
 }
}
let last=performance.now()
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.06,(now-last)/1000);last=now
 syncRadio()
 if(mobileTrack&&!mobileTrack.paused&&!mobileMusicActive())mobileTrack.pause()
 const nativeMusic=mobileTrack&&!mobileTrack.paused&&!mediaFailed
 mix?.update(g,muted||paused||arm.open,musicOn&&!nativeMusic&&!radio.active,muted||paused||document.hidden,musicTrack())
 if(arm.open){animateArmory(now);return}
 if(paused)return
 if(g.map==='heat'){
  if(g.state==='ready')drawPicker(now)
  if(g.guiding){
   const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
   const dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
   if(dx||dy){
    const d=g.sniper.drone
    d.tx=(d.tx??d.x)+dx*dt*330;d.ty=(d.ty??d.y)+dy*dt*330
   }
  }
  g.step(dt);updateCrewHover();g.draw(ctx,map,dt,now);heatHud()
  return
 }
 $('#heatHud').hidden=true;dial.hidden=false
 if(g.map==='salon'){
  if(g.state==='ready')drawPicker(now)
  g.step(dt,keys);g.draw(dt,now);raceHud()
  return
 }
 if(tap){g.step(0,new Set());keys.add('Space')}
 const flying=g.airborne
 g.step(dt,keys);keys.delete('Space');tap=false
 if(!flying&&g.airborne){tone(250,1100,.55,.13);tone(0,0,.7,.21,true)}
 g.events.splice(0).forEach(impact)
 if(g.state==='ready'){
  if(pickPop>0){pickPop=Math.max(0,pickPop-dt);g.player.z=Math.sin(pickPop/.38*Math.PI)*20}else g.player.z=0
  if(crossing){
    crossing.t=Math.min(1,crossing.t+dt/.74)
    g.player.z=43*Math.sin(Math.PI*crossing.t)
    g.player.roll=.16*Math.sin(2*Math.PI*crossing.t)
    if(crossing.t===1){crossing=null;g.player.roll=0}
  }
  drawPicker(now)
 }
 hud()
 const p=g.player,ready=g.state==='ready',w=canvas.clientWidth,h=canvas.clientHeight,portrait=w<h
 const ratio=Math.max(w/900,h/560,Math.min(w/670,h/395))
 if(g.state==='crash'){
   for(const c of g.cars)if(c.hit){
     const reach=Math.max(Math.abs(.866*(c.x-c.y))/470,Math.abs(.5*(c.x+c.y)-c.z)/275)
     g.spread=Math.max(g.spread,Math.min(1,reach))
   }
 }
 const plaza=g.map==='times'&&p.y<740
 const aiming=g.airborne
 const drive=g.state==='drive'
 const view=roadView(g.speed,p.y,w,h)
 // Hold the view at takeoff when physics limits air speed. Ease back in
 // more slowly after a hit so that braking doesn't hide the next obstacle.
 if(drive&&!g.airborne)g.takeoffScale=view.scale
 const roadScale=g.airborne?Math.min(view.scale,g.takeoffScale??view.scale):view.scale
 const wreckScale=(portrait?.54:.62)-g.spread*(portrait?.19:.20)-(g.collapsedTowers>0?.055:0)
 const target=ready?(portrait?.65:.77):drive?roadScale:wreckScale
 zoom=zoom===null?target:zoom+(target-zoom)*(1-Math.exp(-dt*(target<zoom?6:3)))
 const pixelScale=ratio*zoom
 const W=Math.round(w/pixelScale),H=Math.round(h/pixelScale)
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;ctx.imageSmoothingEnabled=false}
 const px=.866*(p.x-p.y),py=.5*(p.x+p.y)
 const k=1-Math.exp(-dt*9)
 const t=g.airborne?g.flightTime():0
 const ax=g.bridgeJump?p.x+p.vx*t:Math.max(-130,Math.min(g.map==='times'?300:130,p.x+p.vx*t))
 const ay=p.y+p.vy*t
 const markX=.866*(ax-ay),markY=.5*(ax+ay)
 // Limit both projected axes so the car stays clear of the HUD.
 const lead=Math.min(W/.866,H*1.68)*view.lead
 const tx=aiming?(px+markX)*.5:ready?px:drive?px+.866*lead:(plaza?86:0)+Math.max(-130,Math.min(130,px*.13))
 const ty=aiming?(py-p.z+markY)*.5:ready?py+H*(portrait?.27:.235):drive?py-.5*lead:Math.max(-90,Math.min(90,py*.13))
 const travel=drive&&!g.airborne?-p.vy*dt:0
 cx=cx===null?tx:tx+(cx+.866*travel-tx)*(1-k)
 cy=cy===null?ty:ty+(cy-.5*travel-ty)*(1-k)
 drawAwards(dt,w,h,W,H)
 // Live lane-aligned roadblock warning arrow at the exact incoming lane edge!
 const rbWarn=$('#rbWarn')
 const upcoming=g.state==='drive'&&!g.airborne&&g.roadblocks&&g.roadblocks.find(rb=>!rb.broken&&p.y>rb.y+35&&(rb.warned||p.y-rb.y<warningDistance(g.speed)))
 if(upcoming){
   const dist=p.y-upcoming.y
   const sx=u=>w/2+(u-cx)*w/W, sy=v=>h/2+(v-cy)*h/H
   const rx=sx(.866*(upcoming.x-upcoming.y)), ry=sy(.5*(upcoming.x+upcoming.y)-18)
   const ax=sx(.866*(upcoming.x-p.y)), ay=sy(.5*(upcoming.x+p.y)-18)
   const dx=rx-ax, dy=ry-ay
   const padL=portrait?64:92, padR=w-(portrait?138:235), padT=portrait?92:74, padB=h-108
   let tMax=1
   if(dx>1e-3)tMax=Math.min(tMax,(padR-ax)/dx)
   else if(dx<-1e-3)tMax=Math.min(tMax,(padL-ax)/dx)
   if(dy>1e-3)tMax=Math.min(tMax,(padB-ay)/dy)
   else if(dy<-1e-3)tMax=Math.min(tMax,(padT-ay)/dy)
   tMax=Math.max(0,Math.min(1,tMax))
   const ix=Math.max(padL,Math.min(padR,ax+dx*tMax))
   const iy=Math.max(padT,Math.min(padB,ay+dy*tMax))
   const onScreen=tMax>=.99
   rbWarn.hidden=false
   rbWarn.classList.toggle('urgent',dist<560)
   rbWarn.style.transform='translate('+Math.round(ix)+'px,'+Math.round(onScreen?iy-46:iy)+'px)'
   const deg=onScreen?90:Math.round(Math.atan2(dy,dx)*180/Math.PI)
   const arr=rbWarn.querySelector('.rbArrow')
   if(onScreen){
     arr.style.right='auto';arr.style.left='50%';arr.style.top='auto';arr.style.bottom='-24px';arr.style.marginTop='0';arr.style.marginLeft='-15px'
   }else{
     arr.style.left='auto';arr.style.bottom='auto';arr.style.marginLeft='0';arr.style.right='-26px';arr.style.top='50%';arr.style.marginTop='-15px'
   }
   arr.style.transform='rotate('+deg+'deg)'
   rbWarn.querySelector('.rbTitle').textContent=upcoming.x>0?'BARRAGE · ← GAUCHE':'BARRAGE · DROITE →'
   rbWarn.querySelector('.rbDist').textContent=Math.max(5,Math.round(dist/10))+' M'
 }else{
   rbWarn.hidden=true
 }
 shake*=Math.exp(-dt*10)
 ctx.save();ctx.translate(Math.round(W/2-cx+shake*(Math.random()-.5)),Math.round(H/2-cy+shake*(Math.random()-.5)))
 function terrain(scene){
 // Clip adjacent isometric sections at a fixed world Y.
 const centerY=cy-cx/1.732
 for(let i=0;i<=4;i++){
   const start=i?820+1818*i:-1500,end=i===4?14000:2638+1818*i
   if(centerY+H/2+W/3<start||centerY-H/2-W/3>end)continue
   ctx.save();ctx.beginPath()
   for(const [x,y] of [[-1600,start],[1600,start],[1600,end+2],[-1600,end+2]])ctx.lineTo(.866*(x-y),.5*(x+y))
   ctx.closePath();ctx.clip()
   ctx.drawImage(scene,-3300-Math.round(.866*1818*i),-940+909*i)
   ctx.restore()
 }
 }
 terrain(map)
 if(crossing){
   // A stepped diamond opens from the tyres. The old terrain drops away
   // behind its luminous edge while the model stays at the same screen point.
   const t=crossing.t, r=(1-(1-t)**2)*(W*.57+H*1.6),cell=12
   ctx.save();ctx.beginPath()
   ctx.rect(cx-W/2-2,cy-H/2-2,W+4,H+4)
   ctx.moveTo(px-r,py)
   for(let i=0;i<2;i++){
     const d=i?-1:1
     for(let j=0;j<=2*r;j+=cell){
       const x=px+d*(j-r),y=py+d*(r-Math.abs(j-r))*.55
       ctx.lineTo(x,y);ctx.lineTo(x+cell*d,y)
     }
   }
   ctx.closePath();ctx.clip('evenodd')
   ctx.translate(0,Math.round(155*t*t))
   terrain(crossing.old)
   ctx.restore()
   ctx.save();ctx.globalAlpha=1-t*t
   for(let j=-r;j<=r;j+=cell)for(const d of [-1,1]){
     const y=py+d*(r-Math.abs(j))*.55
     ctx.fillStyle=MAPS[g.map].accent;ctx.fillRect(px+j,y-6,cell,13)
     ctx.fillStyle='#fffbd6';ctx.fillRect(px+j,y-2,cell,5)
     ctx.fillRect(px+j,y-17-12*Math.sin(j),4,4)
   }
   ctx.restore()
 }
 if(g.map==='docks'&&p.y<1600)drawFerries(ctx,g,now)
 // Distant cabs on Seventh Avenue pass behind One Times Square.
 const behindTower=c=>c.avenue&&!c.hit&&c.x<37&&c.y< -192
 if(plaza)for(const c of g.cars)if(behindTower(c)){
   ctx.save();ctx.translate(Math.round(.866*(c.x-c.y)),Math.round(.5*(c.x+c.y)))
   drawCar(ctx,c);ctx.restore()
 }
 for(const b of g.buildings){
   const x=Math.round(.866*(b.x-b.y)),y=Math.round(.5*(b.x+b.y))
   if(Math.abs(x-cx)>W/2+240||Math.abs(y-cy)>H/2+420)continue
   const sp=shopSprite(b)
   if(b.collapsing){
     const f=Math.min(1,b.collapseT/b.collapseDur)
     const jit=(Math.random()-.5)*(8+f*10)
     ctx.save()
     ctx.translate(x+jit,y)
     // Clip at street level so the lower stories dramatically crush/pancake into the billowing dust!
     ctx.beginPath();ctx.rect(-360,-520,720,575);ctx.clip()
     ctx.rotate(b.lean)
     ctx.translate(0,b.sink)
     ctx.drawImage(sp,-b.ox,-b.oy)
     ctx.restore()
     // Fiery core & electric neon billboard sparks erupting at the fracture base!
     ctx.save()
     ctx.fillStyle=f<.5?'#ff7024bb':'#5a566ecc'
     ctx.beginPath();ctx.ellipse(x,y+8,48+f*64,22+f*28,0,0,7);ctx.fill()
     ctx.fillStyle='#ffe868cc'
     ctx.beginPath();ctx.ellipse(x,y+4,26+f*28,12+f*14,0,0,7);ctx.fill()
     for(let s=0;s<6;s++){
       const sx=x+(Math.random()-.5)*110,sy=y-Math.random()*b.h*(1-f*.5)
       ctx.fillStyle=s%2?'#6ef4ff':'#ff4ca0'
       ctx.fillRect(Math.round(sx),Math.round(sy),5,5)
     }
     ctx.restore()
   }else{
     ctx.drawImage(sp,x-b.ox,y-b.oy)
   }
 }
 fx.ground(ctx,g.cars)
 // Live rising NYC manhole steam plumes on Times Square!
 if(g.map==='times'&&window.steamVents){
   for(const v of window.steamVents){
     const vx=.866*(v.x-v.y),vy=.5*(v.x+v.y)
     if(Math.abs(vx-cx)>W/2+60||Math.abs(vy-cy)>H/2+80)continue
     for(let j=0;j<4;j++){
       const phase=((now*.00085+j*.25+(v.x+v.y)*.003)%1)
       ctx.fillStyle='rgba(205,235,255,'+((1-phase)*.28)+')'
       const r=5+phase*16
       ctx.fillRect(Math.round(vx-r*.5+Math.sin(phase*6+j)*8),Math.round(vy-phase*46-r*.5),Math.round(r),Math.round(r*.75))
     }
   }
 }
 if(g.roadblocks)for(const rb of g.roadblocks)drawRoadblockGround(ctx,rb,g,now)
 for(const wave of g.waves){
   const f=Math.min(1,wave.r/wave.radius)
   ctx.save();ctx.translate(.866*(wave.x-wave.y),.5*(wave.x+wave.y));ctx.scale(1.225,.707)
   ctx.globalAlpha=(1-f**3)*wave.power
   for(let j=0;j<3;j++){
     ctx.strokeStyle=['#ef4a24','#ffae23','#fff9c9'][j]
     ctx.lineWidth=(17-5*j)*(1-f*.65)*wave.power
     ctx.beginPath();ctx.arc(0,0,wave.r*(.82+j*.09),0,Math.PI*2);ctx.stroke()
   }
   ctx.restore()
 }
 drawPatrolLane(ctx,g)
 drawPickups(ctx,g,now)
 drawHeli(ctx,g,now,true)
 if(ready){
 ctx.save();ctx.translate(px,py);ctx.transform(.866,-.5,.866,.5,0,0)
 for(let i=0;i<3;i++){ctx.fillStyle='#ffdf48';ctx.globalAlpha=.6+.4*Math.sin(now/200-i);let x=34+i*14;ctx.beginPath();ctx.moveTo(x,-11);ctx.lineTo(x+8,0);ctx.lineTo(x,11);ctx.lineTo(x+7,11);ctx.lineTo(x+15,0);ctx.lineTo(x+7,-11);ctx.fill()}
 ctx.restore()
 }
 for(let c of [...g.cars,...g.props,...g.people,...(g.roadblocks||[])].sort((a,b)=>a.x+a.y+(a.z||0)-b.x-b.y-(b.z||0))){
 let x=.866*(c.x-c.y),y=.5*(c.x+c.y)
 if(Math.abs(x-cx)>W/2+120||Math.abs(y-cy)>H/2+140+(c.z||0))continue
 if(plaza&&behindTower(c))continue
 if(c.halfW){drawRoadblock(ctx,c,g,now);continue}
 if(c.axis){ctx.save();ctx.translate(Math.round(x),Math.round(y));drawWalker(ctx,c,now);ctx.restore();continue}
 if(c.sprite){
   if(!c.broken)ctx.drawImage(c.sprite,Math.round(x)-(c.ox||54),Math.round(y)-(c.oy||66))
   else {ctx.fillStyle='#443945';ctx.fillRect(x-6,y-2,12,5);ctx.fillStyle='#907674';ctx.fillRect(x-4,y-4,8,4)}
   continue
 }
 ctx.save();ctx.translate(Math.round(x),Math.round(y))
 if(c.cruise&&!c.hit&&Math.abs(c.vx)>80){
   // Short trailing highlights keep both flows legible during slow motion.
   const dir=Math.sign(c.vx)
   ctx.save();ctx.transform(.866*dir,.5*dir,-.866,.5,0,-6)
   ctx.fillStyle='#ffe2a872'
   for(const side of [-8,8])ctx.fillRect(-c.l,side,-Math.abs(c.vx)*.082,1.8)
   ctx.restore()
 }
 if(c.player&&g.boost&&g.state==='drive'){
   ctx.transform(.866,-.5,.866,.5,0,-5)
   const jets=g.spec.lean<0?[-1]:c.type==='bus'?[-10,8]:[-8,6]
   const tail=g.spec.lean<0?-36:c.type==='bus'?-58:-2*c.l
   for(let d of jets){
     ctx.fillStyle=g.spec.lean<0?'#ff2e97':'#05aaff';ctx.fillRect(tail-now%8,d-2,27+now%8,7)
     ctx.fillStyle='#acffff';ctx.fillRect(tail+8,d,18,3)
   }
   ctx.restore();ctx.save();ctx.translate(Math.round(x),Math.round(y))
 }
 if(c.launched&&c.z>22&&c.vz>80){
   const r=Math.min(.09,c.z/c.vz)
   ctx.strokeStyle='#ffecac88';ctx.lineWidth=1.5
   for(const i of [-6,6]){
     ctx.beginPath();ctx.moveTo(i,-c.z);ctx.lineTo(i-.866*(c.vx-c.vy)*r,-c.z+(c.vz-.5*(c.vx+c.vy))*r);ctx.stroke()
   }
 }
 if(c.avenue&&!c.hit)ctx.globalAlpha=Math.min(1,(Broadway.mouth-c.y)/58)
 drawCar(ctx,c)
 if(c.player&&drive&&g.braking&&!g.airborne&&!g.rolling){
   const u=c.c-c.s,v=c.c+c.s
   for(const side of g.spec.lean<0?[0]:[-8,8]){
     const x=Math.round(.866*(-(c.l-1)*u-side*v))
     const y=Math.round(.5*(-(c.l-1)*v+side*u)-c.z-(side?7:12))
     ctx.fillStyle='#ff102955';ctx.fillRect(x-7,y-5,14,10)
     ctx.fillStyle='#ff2835';ctx.fillRect(x-4,y-3,8,6)
     ctx.fillStyle='#ffec9d';ctx.fillRect(x-2,y-1,4,2)
   }
 }
 ctx.restore()
 }
 drawHeli(ctx,g,now,false)
 if(g.airborne&&g.heli.phase==='fall'&&p.z>=g.heli.z-14){
   ctx.save();ctx.translate(Math.round(px),Math.round(py));drawCar(ctx,p);ctx.restore()
 }
 // A fixed-size chevron keeps even a bike legible at maximum zoom-out.
 if(aiming||drive&&!g.airborne&&zoom<.61){
     ctx.save();ctx.translate(px,py-p.z-(g.vehicle==='bus'?51:39))
     if(!aiming){
       const marker=Math.max(1,13/(24*pixelScale))
       ctx.scale(marker,marker)
       ctx.globalAlpha=Math.min(1,(.61-zoom)*10)
     }
     for(const [color,y] of [['#171933',3],['#ffdf48',0]]){
       ctx.fillStyle=color;ctx.beginPath()
       ctx.moveTo(-12,y-8);ctx.lineTo(0,y);ctx.lineTo(12,y-8)
       ctx.lineTo(12,y-2);ctx.lineTo(0,y+6);ctx.lineTo(-12,y-2);ctx.fill()
     }
     ctx.restore()
 }
 if(g.airborne){
   const landing={...p,x:ax,y:ay,z:0}
   const linedUp=g.cars.some(c=>{
     if(c.player||c.side||c.hit)return false
     const dest=g.forecast(c,t)
     return Math.abs(dest.x-ax)<75&&ClubPhysics.contact(landing,{...c,...dest})
   })
   const color=!linedUp?'#89edff':'#ffdf48'
   ctx.save();ctx.translate(markX,markY);ctx.scale(1,.58)
   ctx.fillStyle=!linedUp?'#2cdcff33':'#ff45284d'
   ctx.beginPath();ctx.arc(0,0,29,0,7);ctx.fill()
   ctx.strokeStyle='#151932dc';ctx.lineWidth=7;ctx.stroke()
   ctx.strokeStyle=color;ctx.lineWidth=linedUp?5:3
   if(!linedUp)ctx.setLineDash([6,4])
   ctx.stroke()
   ctx.fillStyle='#fff9dc';ctx.fillRect(-10,-2,20,4);ctx.fillRect(-2,-10,4,20)
   ctx.restore()
 }
 if(ready){
 ctx.save();ctx.translate(Math.round(px),Math.round(py-36+Math.sin(now/230)*2))
 ctx.fillStyle='#191932';ctx.beginPath();ctx.moveTo(-10,-8);ctx.lineTo(10,-8);ctx.lineTo(0,2);ctx.fill()
 ctx.fillStyle='#ffdf49';ctx.beginPath();ctx.moveTo(-7,-7);ctx.lineTo(7,-7);ctx.lineTo(0,0);ctx.fill()
 ctx.restore()
 }
 if(g.state==='drive'&&!g.airborne&&!g.rolling){
   if(p.drifting){
     for(let i=0;i<2;i++)particles.push({x:px-15,y:py+10,u:-75-Math.random()*80,v:0,t:.15+Math.random()*.15,c:i?'#cdd3e49c':'#f2ede695',w:4+Math.random()*7})
   }
   const intensity=Math.max(0,(g.speed-500)/760)
   ctx.save();ctx.translate(cx,cy)
   ctx.strokeStyle='rgba(255,249,210,'+(.48*intensity)+')'
   for(let i=0;i<38;i++){
     const x=((i*193-now*.95)%(W*1.2)+W*1.2)%(W*1.2)-W*.6,y=((i*67-x*.58+H*2)%H)-H*.5
     if(Math.abs(x)<W*.37&&Math.abs(y)<H*.37)continue
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+66*intensity,y-38*intensity);ctx.stroke()
   }
   ctx.restore()
 }
 fx.draw(ctx,dt)
 particles=particles.filter(b=>{b.t-=dt;b.x+=b.u*dt;b.y+=b.v*dt;b.v+=340*dt;ctx.fillStyle=b.c;ctx.fillRect(Math.round(b.x),Math.round(b.y),b.w,b.w);return b.t>0})
 ctx.restore()
}
requestAnimationFrame(frame)
})()
