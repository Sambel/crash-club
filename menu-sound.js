// One cue per decision, shared by touch, keyboard and pointer handlers.
// Cuelume owns a shared audio bus so pausing a game cannot mute its menu.
window.MenuSound=(()=>{
 const cues={
   game:    ['select','default',.91,'strong'],
   launch:  ['success','mech',.72],
   back:    ['close','mech',.74],
   vehicle: ['select','mech',.94,'strong'],
   paint:   ['select','bubble',.96],
   circuit: ['navigate','mech',.9],
   open:    ['open','default',.66],
   close:   ['close','default',.66],
   toggle:  ['toggle','mech',.85],
   confirm: ['success','default',.62],
   error:   ['error','mech',.71]
 }
 const key='pixelClub.menuSound'
 let enabled=true,muted=false,last='',when=-Infinity,routeUntil=0
 try{enabled=localStorage.getItem(key)!=='off'}catch{}
 function play(action,step=1){
   if(!enabled||muted||document.hidden||!Object.hasOwn(cues,action))return false
   const now=performance.now()
   if(action===last&&now-when<45)return false
   const [name,theme,volume,emphasis]=cues[action]
   try{
     Cuelume.play(name,{theme,volume,emphasis,direction:step<0?'back':'forward'})
     last=action;when=now
     return true
   }catch{return false} // A missing audio feature must never block a button.
 }
 function setMuted(value){
   muted=value
   Cuelume.setEnabled(enabled&&!muted)
   if(!muted)play('toggle')
 }
 function toggle(){
   enabled=!enabled
   try{localStorage.setItem(key,enabled?'on':'off')}catch{}
   setMuted(muted)
 }
 function pause(open){
   if(document.hasFocus?.()!==false)play(open?'open':'close')
 }
 // The router reloads the document on a fragment change. Give only a
 // confirmed same-tab launch or return a few frames for the strike.
 document.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
   const link=e.target.closest?.('a[href^="#"]')
   if(!link||link.target||link.hash===location.hash)return
   if(play(link.hash==='#arcade'?'back':'launch'))routeUntil=performance.now()+95
 })
 return {play,pause,toggle,setMuted,get enabled(){return enabled},
   get routeDelay(){return Math.max(0,routeUntil-performance.now())}}
})()
