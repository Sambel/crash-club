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
function begin(x = 0, z = 0) {
  const p = { x, z, dx: 0, dy: 0, yaw: 0, spin: 0 }
  flight.start(p)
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
assert.ok(high.y > 511 && high.y <= 512 && high.zoom > .5)
flight.action(high)
tick(high)
flight.action(high)
assert.equal(high.mode, 'air')
flight.action(high)
until(high, 'water', 15, { turbo: true })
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
console.log('OK Sky Bandits · montée, approche, amerrissage, ponton et décollage')
