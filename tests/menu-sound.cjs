// Exercise menu decisions without speakers, a real browser or a system cursor.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')
const saved=new Map()
function load(){
 const events=[],listeners={}
 let now=0,focused=true
 const context={
   window:{},location:{hash:'#arcade'},performance:{now:()=>now},
   localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
   document:{addEventListener:(type,fn)=>listeners[type]=fn,hasFocus:()=>focused},
   Cuelume:{play:(name,opts)=>events.push({name,...opts}),setEnabled(){}}
 }
 vm.runInNewContext(read('menu-sound.js'),context)
 return {menu:context.window.MenuSound,events,advance:()=>now+=250,
   blur:()=>focused=false,document:context.document,
   click:opts=>listeners.click({target:{closest:()=>({hash:'#sky'})},...opts})}
}
const {menu,events,advance,blur,document,click}=load()
assert.equal(events.length,0)
menu.play('game',-1)
menu.play('game',-1)
assert.equal(events.length,1)
assert.equal(events[0].direction,'back')
advance()
menu.play('game',1)
assert.equal(events[1].direction,'forward')
for(const action of ['vehicle','paint','circuit','toggle','open','close','confirm','error','back']){
 advance()
 assert.ok(menu.play(action))
}
assert.equal(events[2].theme,'mech')
assert.equal(events[3].theme,'bubble')
const before=events.length
click({ctrlKey:true})
assert.equal(menu.routeDelay,0)
click({})
assert.equal(events.length,before+1)
assert.ok(menu.routeDelay>0&&menu.routeDelay<=100)
advance()
assert.equal(menu.routeDelay,0)
menu.setMuted(true)
menu.pause(true)
click({})
assert.equal(menu.routeDelay,0)
assert.equal(events.length,before+1)
menu.setMuted(false)
menu.pause(true)
menu.pause(false)
assert.deepEqual(events.slice(-3).map(e=>e.name),['toggle','open','close'])
blur()
menu.pause(true)
document.hidden=true
menu.play('game')
assert.equal(events.at(-1).name,'close')
menu.toggle()
const other=load()
assert.equal(other.menu.enabled,false)
other.menu.setMuted(false)
other.menu.play('vehicle')
assert.equal(other.events.length,0)
other.menu.toggle()
assert.equal(other.events[0].name,'toggle')
assert.equal(load().menu.enabled,true)
// No Web Audio, no local storage and no network should still leave a usable menu.
const world={window:{},document:{addEventListener(){}},performance:{now:()=>0}}
vm.runInNewContext(read('vendor/cuelume/cuelume.js')+'\n'+read('menu-sound.js'),world)
world.window.MenuSound.play('game')
world.window.MenuSound.toggle()
assert.equal(world.window.MenuSound.enabled,false)
console.log('OK menu cues · direction, cadence, focus, mute, persistence and silent fallback')
