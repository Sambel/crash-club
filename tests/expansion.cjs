const assert = require('node:assert/strict')
const fs = require('node:fs'),path = require('node:path'),vm = require('node:vm')
const world={window:{}}
for(const f of ['physics','damage','pursuit','cars']){
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../'+f+'.js'),'utf8'),world)
}
const {Game,CRASH_VEHICLES,ClubPaint,VEHICLES}=world.window
const ids=Object.keys(CRASH_VEHICLES)
assert.equal(ids.length,7)
assert.equal(Object.keys(VEHICLES).length,3)
const idle=new Set()
function launch(id,map){
 const g=new Game(id,map)
 g.state='drive';g.player.y=630;g.speed=980;g.heli.phase='wreck'
 for(let i=0;i<60&&!g.airborne;i++)g.step(1/60,idle)
 assert.ok(g.airborne,id+' '+map)
 return g
}
for(const id of ids){
 assert.equal(new Set(ClubPaint[id].map(c=>c.body)).size,3)
 for(const name of ['tokyo','miami','times','highway','mars','docks','nova']){
   const g=launch(id,name)
   const t=g.flightTime()
   assert.ok(t>.2&&t<1.2)
   if(name==='mars')assert.ok(t>launch(id,'highway').flightTime()*1.45)
   if(g.track){
     const c=g.cars.find(c=>c.course)
     const predicted=g.forecast(c,.21)
     for(let i=0;i<60;i++)g.step(1/60,idle)
     assert.ok(Math.hypot(c.x-predicted.x,c.y-predicted.y)<1e-4)
     if(name==='docks')for(const v of g.cars.filter(c=>c.course)){
       const [x,y]=g.ferry(v.course.lane)
       assert.ok(Math.abs(v.x-x)<215 && Math.abs(v.y-y)<70)
     }
   }
   for(let i=0;i<380&&g.state==='drive';i++)g.step(1/60,idle)
   assert.equal(g.state,'crash',id+' '+name)
   assert.ok(Number.isFinite(g.score+g.player.y))
 }
}
console.log('OK Crash Club · 21 finitions, 49 sauts, orbite, ferries et huit')
