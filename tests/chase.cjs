// Reproduce the first chase, then isolate the jump on every Crash Club map.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const world = {window:{}}
for (const name of ['physics','damage','pursuit']) {
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../'+name+'.js'),'utf8'),world)
}
const {Game} = world.window
const idle = new Set(), gas = new Set(['ArrowUp']), brake = new Set(['ArrowDown'])
function start(vehicle) {
  const g = new Game(vehicle,'highway')
  g.step(1/60,new Set(['Space']))
  return g
}
function approach(vehicle,map,speed=1050) {
  const g = new Game(vehicle,map)
  g.player.y=510
  g.state='drive'
  g.speed=speed
  for (let i=0;i<60&&!g.airborne;i++) g.step(1/60,idle)
  assert.ok(g.airborne)
  return g
}
function target(g) {
  const p=g.player,t=g.flightTime()
  return [p.x+p.vx*t,p.y+p.vy*t]
}
for (const vehicle of ['sport','moto','bus']) {
  const auto=start(vehicle),fast=start(vehicle)
  auto.pickups=[];fast.pickups=[]
  for (let i=0;i<50;i++) {
    auto.step(1/60,idle)
    fast.step(1/60,gas)
  }
  assert.ok(fast.speed>auto.speed+55)
  const before=fast.speed
  fast.step(.2,brake)
  assert.ok(fast.speed<before-70)
  const slowed=fast.speed;fast.step(.2,idle)
  assert.ok(fast.speed>slowed)
  // Braking must still slow the car when crossing a nitro pickup.
  fast.pickups=[{x:fast.player.x,y:fast.player.y,n:1}]
  const rolling=fast.speed
  fast.step(1/60,brake)
  assert.ok(fast.speed<rolling&&!fast.boost)
  for (const dir of [-1,0,1]) {
    const g=start(vehicle)
    let lane,warning,done
    for (let i=0;i<175;i++) {
      const q=g.charge
      if (q) {
        assert.ok(!g.heli.aim)
        if (lane===undefined) { lane=q.x; warning=g.chaseTime }
        assert.equal(q.x,lane,'patrol must not track a dodge')
      }
      // React after 350 ms, steer briefly, then release.
      const move=q&&dir&&q.age>.35&&Math.abs(g.player.x-lane)<23
      g.step(1/60,move?new Set([dir<0?'ArrowLeft':'ArrowRight']):idle)
      if (q&&!g.charge) done=g.chaseTime
    }
    assert.ok(done-warning>.9 && done-warning<1.6)
    assert.equal(g.events.filter(e=>e.kind==='wall').length,dir?0:1)
    assert.equal(g.dodges,dir?1:0)
    assert.equal(g.events.filter(e=>e.kind==='patrolDodge').length,g.dodges)
    if (dir) assert.ok(g.awards.some(a=>a.value===15000))
  }
  // Test both cruisers in a full run, including a fast approach.
  const chase=start(vehicle)
  const sides=[]
  for(let i=0;i<900&&chase.state==='drive'&&!chase.airborne;i++){
    const q=chase.charge
    const input=new Set(['ArrowUp'])
    if(q){
      assert.ok(!chase.heli.aim)
      if(q.age>.3&&Math.abs(q.x-chase.player.x)<17) input.add(q.x>0?'ArrowLeft':'ArrowRight')
    }
    chase.step(1/60,input)
    if(q&&!chase.charge){
      assert.ok(chase.events.some(e=>e.kind==='patrolDodge'),vehicle+' failed to dodge')
      sides.push(q.car.side)
    }
    chase.events.length=0
  }
  assert.deepEqual(sides.slice(0,2),[-1,1],vehicle)
  for (const map of ['miami','tokyo','times','highway']) {
    assert.ok(target(approach(vehicle,map,750))[1]>target(approach(vehicle,map,1170))[1]+40)
    for (const dir of [-1,1]) {
      const g=approach(vehicle,map)
      const [x,y]=target(g)
      const input=new Set(dir>0?['ArrowRight','ArrowUp']:['ArrowLeft','ArrowDown'])
      for (let i=0;i<30;i++) g.step(1/60,input)
      const [ax,ay]=target(g)
      assert.ok((ax-x)*dir>30 && (y-ay)*dir>25,vehicle+' '+map)
      for (let i=0;i<18;i++) g.step(1/60,idle)
      const [bx,by]=target(g)
      assert.ok(Math.hypot(ax-bx,ay-by)<.01)
    }
  }
}
console.log('OK Crash Club · pédales, esquives des deux côtés et portée sur les quatre cartes')
