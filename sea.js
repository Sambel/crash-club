(()=>{
 'use strict'
 const $=s=>document.querySelector(s)
 const Ocean=createOcean($('#water')),Mixer=createSeaMixer()
 Ocean.resize()
 const keys=new Set(),mobile=matchMedia('(pointer:coarse), (max-width:530px)').matches
 let game=null,paused=false,pointer=null,elapsed=0,previous=performance.now(),acc=0,ui='home',endClock=0
 const text=(s,t)=>{const a=$(s);if(a.textContent!==String(t))a.textContent=t}
 const bar=(s,v)=>{const a=$(s+' i'),f='scaleX('+Sea.clamp(v,0,1).toFixed(3)+')';if(a.style.transform!==f)a.style.transform=f}
 const clock=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0')
 const clear=()=>{keys.clear();pointer=null;acc=0}
 const icons={
  gun:['     1111111','    13333221','   133321111','  133321 11 ',' 1111111111 ','14444444441 ','11223332211 ','  1444441   ','  1111111   '],
  bolt:['      11111 ','     14441  ','    14441   ','   14441111 ','  14444441  ','  1114411   ','    141     ','   141      ','  11        '],
  ball:['     444 4  ','    11 44   ','  11111   4 ',' 1333221    ','133211121   ','132111111   ','121111111   ',' 1111111    ','  11111     '],
  heart:['  111 111   ',' 155515551  ','15335555551 ','15355555551 ','15555555551 ',' 155555551  ','  1555551   ','   15551    ','    151     '],
  magnet:[' 1111  1111 ',' 1331  1331 ',' 1331  1331 ',' 1551  1551 ',' 1551  1551 ',' 1551111551 ','  15555551  ','   155551   ','    1111    '],
  boost:[' 11   11    ',' 141  141   ',' 1441 1441  ','  1441 1441 ','   1441 1441','  1441 1441 ',' 1441 1441  ',' 141  141   ',' 11   11    ']
 }
 function showOptions(){
  const target=$('#pick');target.replaceChildren()
  game.options.forEach(([title,desc,icon],i)=>{
   const el=document.createElement('button')
   el.innerHTML='<canvas aria-hidden="true" width="12" height="9"></canvas><b>'+title+'</b><span>'+desc+'</span><kbd>'+(i+1)+'</kbd>'
   const ctx=el.firstChild.getContext('2d')
   icons[icon].forEach((row,y)=>[...row].forEach((ch,x)=>{
    if(ch===' ')return
    ctx.fillStyle=['','#0d1533','#6378a7','#fffbdc','#ffda32','#ff4839'][+ch];ctx.fillRect(x,y,1,1)
   }))
   el.onclick=()=>choose(i)
   target.appendChild(el)
  })
 }
 function show(state){
  ui=state
  const menu=state==='home',play=state==='play',level=state==='level',pause=state==='pause'
  $('#home').hidden=!menu;$('#hud').hidden=menu
  $('#pause').hidden=!play;$('#sheet').hidden=menu||play||state==='outro'
  Mixer.state(state)
  if(!play)clear()
  if($('#sheet').hidden)return
  const won=state==='won'
  $('#row').hidden=level;$('#pick').hidden=!level;$('#mix').hidden=!pause
  text('#kicker',level?'NIVEAU '+(game.level+1):pause?game.free?'BALADE LIBRE':'SURVIE NAVALE':'LAGON CORAIL')
  text('#heading',level?'BUTIN !':pause?'PAUSE':won?'VICTOIRE !':'NAUFRAGE !')
  if(level){
   text('#subtitle','Choisis une amélioration pour ton navire.')
   showOptions()
  }else if(pause){
   const help=mobile?'Garde le doigt sur le cap à suivre. Appuie sur Turbo pour foncer.':'Q / D pour virer, Z / S pour accélérer ou freiner. Les flèches fonctionnent aussi. Espace lance le turbo.'
   text('#subtitle',help+'\n'+(game.free?'Explore les îles du lagon à ton rythme.':'Les canons tirent seuls. Récupère les caisses et vire au sifflement pour sortir du cercle rouge. L’amiral arrive après 90 secondes.'))
  }else{
   let record=game.kills
   try{
    record=Math.max(record,Number(localStorage.getItem('sea-bandits-best-v1'))||0)
    localStorage.setItem('sea-bandits-best-v1',String(record))
   }catch{}
   text('#subtitle',clock(game.time)+' en mer · '+game.kills+' navire'+(game.kills>1?'s coulés':' coulé')+'\nNiveau '+game.level+' · Record de prises '+record)
  }
  text('#again',pause?'REPRENDRE':'REJOUER')
 }
 function begin(free=false){
  clear();paused=false;endClock=0;previous=performance.now()
  game=new Sea.Voyage(free);Mixer.start();MenuSound.play('launch')
  $('#hull').hidden=free;$('#xp').hidden=free
  show('play');Ocean.scene(game,elapsed);hud()
 }
 function home(){
  game=null;paused=false;show('home');MenuSound.play('back');Ocean.cover(elapsed)
 }
 function pause(){
  if(!game||game.state!=='play')return
  paused=!paused;previous=performance.now();show(paused?'pause':'play');MenuSound.pause(paused)
 }
 function choose(i){
  if(ui!=='level'||!game.options[i])return
  game.choose(i);MenuSound.play('confirm');previous=performance.now();show('play');hud()
 }
 function hud(){
  const p=game.player,free=game.free,boss=game.boss
  const count=free?game.discovered.size:game.kills
  text('#score',count);text('#sunk',' '+(free?'ÎLE':'COULÉ')+(count>1?'S':''))
  text('#level','NIV. '+game.level);text('#haul',game.xp+'/'+game.need)
  bar('#hull',p.hp/p.max);bar('#xp',game.xp/game.need)
  $('#hull i').style.background=p.hp<32?'#ff4c42':'var(--mint)'
  text('#clock',free?(game.distance/1000).toFixed(1).replace('.',',')+' KM':boss?'AMIRAL':clock(Math.ceil(Math.max(0,Sea.DURATION-game.time))))
  text('#objective',free?'BALADE LIBRE':boss?'LE BRÛLE-MER':'AVANT L’AMIRAL')
  $('#boss').hidden=!boss;if(boss)bar('#boss',boss.hp/boss.max)
  text('#speed b',Math.round(Math.hypot(p.vx,p.vy)*.39))
  $('#turbo').style.setProperty('--load',(100-100*p.cool/(5-p.turbine)).toFixed(1)+'%')
  $('#turbo').classList.toggle('cool',p.cool>0)
  text('#turbo span',p.boost?'À FOND !':p.cool>0?Math.ceil(p.cool)+' s':'TURBO')
  let hint=''
  if(free&&game.time<4.2)hint=mobile?'Garde le doigt sur le cap à suivre':'Q / D pour virer · Z / S pour régler les gaz'
  if(!free&&game.time<4.3)hint='Récupère les caisses pour renforcer ton navire !'
  if(!free&&game.time>8&&game.time<12)hint=mobile?'Éperonne les pirates avec le turbo !':'Espace · Éperonne les pirates !'
  if(boss&&game.time<Sea.DURATION+3)hint='L’amiral est là !'
  text('#tip',hint)
 }
 const held=(...names)=>names.some(k=>keys.has(k))
 function input(){
  return {turn:+held('d','arrowright')-held('q','a','arrowleft'),
   gas:+held('z','w','arrowup')-held('s','arrowdown'),
   aim:pointer?Ocean.bearing(game.player,pointer.x,pointer.y):null}
 }
 function toggleSound(){
  const enabled=Mixer.toggle()
  $('#sound').setAttribute('aria-pressed',String(enabled))
  $('#waves').setAttribute('d',enabled?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6')
  MenuSound.setMuted(!enabled)
 }
 function toggleMusic(){
  const enabled=Mixer.toggleMusic()
  MenuSound.play('toggle',enabled?1:-1)
  $('#music').setAttribute('aria-pressed',String(enabled))
 }
 function volume(){
  Mixer.volume($('#trackVol').valueAsNumber/100,$('#effectVol').valueAsNumber/100)
 }
 async function expand(){
  const exit=!!document.fullscreenElement
  try{
   if(exit)await document.exitFullscreen()
   else await $('#deck').requestFullscreen()
   MenuSound.play('toggle',exit?-1:1)
  }catch{$('#expand').hidden=true;MenuSound.play('error')}
 }
 $('#sail').onclick=()=>begin();$('#free').onclick=()=>begin(true)
 $('#again').onclick=()=>paused?pause():begin();$('#menu').onclick=home
 $('#pause').onclick=pause;$('#sound').onclick=toggleSound
 $('#music').onclick=toggleMusic
 $('#trackVol').oninput=$('#effectVol').oninput=volume
 volume()
 $('#expand').onclick=expand;$('#expand').hidden=!document.fullscreenEnabled
 $('#turbo').onclick=()=>{if(ui==='play')game.boost()}
 const field=$('#water')
 field.onpointerdown=e=>{
  if(ui!=='play'||pointer||e.button!==0)return
  field.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
 }
 field.onpointermove=e=>{if(pointer?.id===e.pointerId){pointer.x=e.clientX;pointer.y=e.clientY}}
 field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>{if(pointer?.id===e.pointerId)pointer=null}
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.target.type==='range'&&e.key.startsWith('Arrow'))return
  const key=e.key.toLowerCase(),move=['a','z','q','s','d','w','arrowup','arrowdown','arrowright','arrowleft'].includes(key)
  if(e.code==='Space'||move)e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyM'){toggleSound();return}
  if(e.code==='KeyN'){toggleMusic();return}
  if(e.code==='KeyF'){expand();return}
  if(ui==='level'&&/^(Digit|Numpad)[1-3]$/.test(e.code)){choose(+e.code.slice(-1)-1);return}
  if(e.code==='Escape'||e.code==='KeyP'){pause();return}
  if(e.code==='Enter'&&e.target.matches?.('button,a'))return
  if(ui==='home'&&(e.code==='Enter'||e.code==='Space'||move)){begin();if(!move)return}
  if(ui==='play'){
   if(move)keys.add(key)
   if(e.code==='Space')game.boost()
  }else if((e.code==='Space'||e.code==='Enter')&&['won','lost','pause'].includes(ui)){
   if(paused)pause();else begin()
  }
 })
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&ui==='play')pause()})
 function draw(now){
  const dt=Math.max(0,Math.min(.085,(now-previous)/1000));previous=now
  if(ui==='home'){elapsed+=dt;Ocean.cover(elapsed)}
  else if(ui==='play'){
   elapsed+=dt;acc+=dt
   const cmd=input()
   while(acc>=Sea.STEP&&game.state==='play'){game.tick(Sea.STEP,cmd);acc-=Sea.STEP}
   for(const cue of game.events)Mixer.cue(...cue)
   game.events.length=0;Mixer.moving(game.player,elapsed)
   Ocean.scene(game,elapsed);hud()
   if(game.state==='level')show('level')
   else if(game.state!=='play'){endClock=0;show('outro')}
  }else if(ui==='outro'){
   elapsed+=dt;endClock+=dt
   game.fx=game.fx.filter(f=>(f.t+=dt)<f.life);game.trauma=Math.max(0,game.trauma-dt*1.7)
   Ocean.scene(game,elapsed)
   if(endClock>1.03)show(game.state)
  }
  requestAnimationFrame(draw)
 }
 window.addEventListener('resize',()=>{Ocean.resize();if(game)Ocean.scene(game,elapsed)})
 requestAnimationFrame(draw)
})()
