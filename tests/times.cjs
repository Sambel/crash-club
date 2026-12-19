// The same fork is used by the painted pavement and both streams of traffic.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const world = {window: {}}
for (const name of ['physics', 'damage', 'pursuit']) {
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '../'+name+'.js'), 'utf8'), world)
}
const {Game, Broadway} = world.window
const idle = new Set()
const grid = new Game('sport', 'times')
const cars = grid.cars.filter(c => c.avenue)
assert.ok(cars.some(c => c.vy>0) && cars.some(c => c.vy<0))
for (let frame=0; frame<10; frame++) {
  for (let i=0; i<10; i++) grid.step(.1, idle)
  for (const c of cars) {
    const x = c.vy>0 ? c.x : c.x-Broadway.offset(c.y)
    assert.ok(c.y<=Broadway.mouth)
    const lane = x/Broadway.lane+.5
    assert.ok(Math.abs(lane-Math.round(lane))<1e-6)
    assert.equal(x<Broadway.split, c.vy>0)
  }
}
function land(key) {
  const g = new Game('sport', 'times')
  g.state='drive'
  g.speed=1100
  g.player.y=800
  g.player.vy=-1100
  g.heli.phase='wreck'
  for (let i=0; i<240 && g.state==='drive'; i++) g.step(1/60,g.airborne?new Set([key]):idle)
  assert.equal(g.state,'crash')
  return g.player.x
}
assert.ok(land('ArrowLeft') < -90)
assert.ok(land('ArrowRight') > 160)
console.log('OK Crash Club · 7ᵉ Avenue, Broadway, continuité du trafic et choix de trajectoire')
