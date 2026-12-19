// Fixed-step Free Flight checks without a window, pointer lock or audio device.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const source = fs.readFileSync(path.resolve(__dirname, '../glide.js'), 'utf8')
const flight = vm.runInNewContext(source + '\ncreateFlight(null, null, .69)', {
  Lagoon: {}, createCumulus: () => ({})
})
const dt = 1 / 90
let time = 0
function begin(x = 0, z = 0, seed = 124956) {
  const p = { x, z, dx: 0, dy: 0, yaw: 0, spin: 0 }
  flight.start(p, seed)
  return p
}
function tick(p, input = {}) {
  time += dt
  flight.update(p, { x: 0, y: 0, ...input }, dt, time)
  for (const key of ['x', 'y', 'z', 'speed', 'yaw', 'zoom']) assert.ok(Number.isFinite(p[key]), key)
}
function until(p, mode, seconds, input) {
  for (let i = 0; i < seconds * 90 && p.mode !== mode; i++) tick(p, input)
  assert.equal(p.mode, mode)
}

const terrain = () => JSON.stringify(flight.cells)
const exploration = begin()
const origin = terrain()
exploration.x = -11230
tick(exploration)
assert.notEqual(terrain(), origin)
exploration.x = 0
tick(exploration)
assert.equal(terrain(), origin, 'returning restores the same islands')
begin(0, 0, 83055)
assert.notEqual(terrain(), origin, 'a new flight changes the anchorage')

for (let seed = 0; seed < 100; seed++) {
  const pilot = begin(0, 0, seed)
  for (let i = 0; i < seed; i++) tick(pilot)
  flight.action(pilot)
  until(pilot, 'water', 3)
  assert.ok(pilot.nearIsland, 'a landing near the start must offer a stop')
  flight.action(pilot)
  until(pilot, 'docked', 4)
}
const first = begin()
flight.action(first)
until(first, 'water', 3)
assert.ok(first.nearIsland)
assert.ok(first.islandDistance >= 0)
flight.action(first)
until(first, 'docked', 4)
assert.ok(first.berth && first.speed === 0)

const high = begin()
for (let i = 0; i < 8 * 90; i++) tick(high, { y: 1 })
assert.ok(high.y > 600 && high.y < 920 && high.zoom > .5)
assert.ok(high.space > 0 && high.morph > 0 && high.morph < 1)
for (let i = 0; i < 7 * 90; i++) tick(high, { y: 1 })
assert.ok(high.y > 1211 && high.y <= 1212)
assert.equal(high.space, 1)
assert.equal(high.morph, 1)
for (let i = 0; i < 4 * 90; i++) tick(high, { x: .3, y: -1 })
assert.ok(high.yaw > 0 && high.morph > 0 && high.morph < 1)
for (let i = 0; i < 5 * 90; i++) tick(high, { y: 1 })
assert.equal(high.morph, 1)
flight.action(high)
tick(high)
flight.action(high)
assert.equal(high.mode, 'air')
flight.action(high)
until(high, 'water', 22, { turbo: true })
assert.equal(high.space, 0)
assert.equal(high.morph, 0)
for (let i = 0; i < 90; i++) tick(high, { turbo: true })
assert.equal(high.mode, 'water', 'holding turbo from flight must not relaunch the plane')
tick(high)
tick(high, { turbo: true })
assert.equal(high.mode, 'takeoff')
until(high, 'air', 2)
assert.ok(high.y > 25)

for (let i = 0; i < 30; i++) {
  const p = begin(Math.sin(i) * 2200, Math.cos(i * .5) * 2000)
  p.y = p.alt = 20 + i * 177 % 491
  p.yaw = p.drift = i * 1.78
  flight.action(p)
  until(p, 'water', 20)
  assert.ok(p.islandDistance >= 0)
}
console.log('OK Sky Bandits · archipels, orbite, approche, amerrissage, ponton et décollage')
