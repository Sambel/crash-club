// Exercise the last approach, jump and landing without a DOM.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const world = {window: {}}
for (const name of ['physics', 'damage', 'pursuit']) {
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '../'+name+'.js'), 'utf8'), world)
}
// Check the projected view on both sides of the aspect ratio breakpoint.
for (const [w,h] of [[1440,810],[812,375],[375,812]]) {
  let prev = world.roadView(80, 3200, w, h)
  for (const speed of [400,800,1200,1450,1620]) {
    const view = world.roadView(speed, 3200, w, h)
    const ramp = world.roadView(speed, 510, w, h)
    assert.ok(view.scale < prev.scale && view.lead > prev.lead)
    assert.ok(ramp.scale <= view.scale && ramp.lead > view.lead)
    assert.ok(view.scale >= .3 && ramp.lead < .3)
    assert.ok(world.warningDistance(speed) >= speed * 1.5)
    prev = view
  }
}
const idle = new Set()
function approach(vehicle) {
  const g = new world.window.Game(vehicle, 'highway')
  g.state = 'drive'
  g.speed = 1000
  g.player.y = 490
  for (const car of g.patrol) car.y = 630
  const traffic = g.cars.filter(c => c.cruise)
  assert.equal(new Set(traffic.map(c => c.y)).size, 8)
  assert.ok(traffic.every(c => c.vx*c.y > 0 && Math.abs(c.vx) > 120))
  const start = traffic.map(c => c.x)
  for (let i=0; i<60 && !g.airborne; i++) g.step(1/60,idle)
  assert.ok(g.airborne)
  assert.ok(traffic.every((c,i) => Math.abs(c.x-start[i]) > 12))
  return g
}
function forecast(g) {
  const p = g.player, t = g.flightTime()
  return [p.x+p.vx*t,p.y+p.vy*t]
}
for (const vehicle of ['sport','bus','moto']) {
  for (const dir of [-1,1]) {
    const g = approach(vehicle)
    const input = new Set(dir>0 ? ['ArrowRight','ArrowUp'] : ['ArrowLeft','ArrowDown'])
    const [x,y] = forecast(g)
    for (let i=0; i<42; i++) g.step(1/60,input)
    const [ax,ay] = forecast(g)
    assert.ok((ax-x)*dir>50 && (y-ay)*dir>35)
    for (let i=0; i<30; i++) g.step(1/60,idle)
    const [bx,by] = forecast(g)
    assert.ok(Math.hypot(ax-bx,ay-by)<.01, 'releasing the keys must preserve the target')
    for (let i=0; i<210 && g.state==='drive'; i++) g.step(1/60,idle)
    assert.equal(g.state,'crash')
    assert.ok(g.patrol.every(c => c.y>335))
  }
}
const g = approach('sport')
for (let i=0; i<240 && g.state==='drive'; i++) g.step(1/60,idle)
assert.equal(g.state,'crash')
g.step(1/60,new Set(['Space']))
for (let i=0; i<450 && g.state!=='done'; i++) g.step(1/60,idle)
assert.equal(g.state,'done')
assert.ok(g.count>0 && g.count<g.cars.length/2)
assert.ok(g.cars.some(c=>c.cruise&&!c.hit&&Math.abs(c.vx)>120))
assert.ok(g.bursts < 10, 'a blast should stay local')
const test = new world.window.Game('sport','highway')
const [a,b] = test.cars.filter(c => c.cruise)
for (let i=0; i<10; i++) test.damage(a,190)
assert.ok(a.hit && !a.fuse, 'scrapes and dents must never trigger ignition')
test.damage(b,850)
assert.ok(b.fuse>0, 'a catastrophic impact can still ignite a vehicle')
console.log('OK Crash Club · trafic, portée, visée et atterrissage sur autoroute')
