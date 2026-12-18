// Bundled tracks and an optional browser-local audio file. No network player.
function heatRadio(onChange){
 const panel=document.querySelector('#heatRadio'),status=panel.querySelector('output')
 const file=panel.querySelector('input')
 const buttons=panel.querySelectorAll('button')
 let mode='neon',session,running=false,active=false
 let local,filename,storageNote='',picked=false
 // One private copy per browser. The rest of the game works without storage.
 function trackStore(operation){
  return new Promise((resolve,reject)=>{
   const open=indexedDB.open('crash-club-heat',1)
   open.onupgradeneeded=()=>open.result.createObjectStore('music')
   open.onerror=()=>reject(open.error)
   open.onsuccess=()=>{
    const db=open.result
    try{
     const tx=db.transaction('music','readwrite')
     const request=operation(tx.objectStore('music'))
     tx.oncomplete=()=>resolve(request.result)
     tx.onabort=()=>reject(tx.error)
    }catch(error){reject(error)}
    finally{db.close()}
   }
  })
 }
 function audible(on){
  if(active===on)return
  active=on
  onChange()
 }
 function describe(){
  status.textContent=mode==='local'?filename+storageNote:mode==='club'?'Crash Club · Dernière sortie':'Crash Club · Neon Vice'
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.value===mode)))
 }
 function stop(){
  local?.pause()
  audible(false)
 }
 function play(){
  if(!running||mode!=='local'||!local)return
  const audio=local
  audible(true)
  audio.play().catch(error=>{
   if(audio===local&&running&&error.name!=='AbortError')audible(false)
  })
 }
 function choose(value){
  if(value===mode)return
  if(mode==='local'){
   stop()
   URL.revokeObjectURL(local.src)
   local=null
   trackStore(store=>store.delete('track')).catch(()=>{})
  }
  mode=value
  describe()
 }
 buttons.forEach(b=>b.onclick=()=>{
  picked=true
  if(b.value==='local')file.click()
  else choose(b.value)
 })
 function loadTrack(song,restored){
  // Apply the same limits to restored data and the file picker. Only save
  // after the media decoder has recognized a playable audio container.
  if(!(song instanceof File)||!song.size||song.size>32*1024*1024||
     !/^audio\/[a-z0-9.+-]+$/i.test(song.type)||!document.createElement('audio').canPlayType(song.type)){
   if(restored)trackStore(store=>store.delete('track')).catch(()=>{})
   status.textContent='Audio compatible requis · 32 Mo maximum'
   return
  }
  if(local){stop();URL.revokeObjectURL(local.src)}
  filename=song.name.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,100)
  storageNote=restored?' · Sur cet appareil':''
  const audio=local=new Audio(URL.createObjectURL(song))
  audio.preload='auto';audio.loop=true;audio.volume=.58
  audio.oncanplay=async()=>{
   if(restored||audio!==local)return
   audio.oncanplay=null
   let note
   try{
    await trackStore(store=>store.put(song,'track'))
    note=' · Sur cet appareil'
   }catch{note=' · Pour cette session'}
   if(audio===local){storageNote=note;describe()}
  }
  audio.onplaying=()=>{if(audio===local&&mode==='local'&&running)audible(true);else audio.pause()}
  audio.onpause=()=>{if(audio===local&&mode==='local'&&audio.paused)audible(false)}
  audio.onerror=()=>{
   if(local!==audio)return
   choose('club')
   status.textContent='Fichier illisible · Musique du jeu'
  }
  choose('local');describe()
  if(running)play()
 }
 file.onchange=()=>{
  const song=file.files[0]
  file.value=''
  if(song)loadTrack(song,false)
 }
 trackStore(store=>store.get('track')).then(song=>{
  // A slow storage read must never interrupt a track already playing.
  if(song&&!picked&&!running)loadTrack(song,true)
 }).catch(()=>{})
 function sync(game,enabled,paused){
  const live=game.map==='heat'&&game.state==='drive'
  const run=live&&enabled&&!paused&&!document.hidden
  if(session===game&&running===run&&panel.hidden===!live)return
  panel.hidden=!live
  if(session!==game&&local)local.currentTime=0
  session=game;running=run
  if(run)play()
  else stop()
 }
 describe()
 return {sync,get active(){return active},get track(){return mode==='club'?'midnight':'neon'}}
}
