// Fixed-step Free Flight checks without a window, pointer lock or audio device.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const source = ['dolphins', 'glide'].map(name => fs.readFileSync(path.resolve(__dirname, '../' + name + '.js'), 'utf8')).join('\n')
const GLIDER = 'deltaplane'
const flight = vm.runInNewContext(source + '\ncreateFlight(null, null, .69)', {
  Lagoon: {}, createCumulus: () => ({}), Aircraft: { GLIDER }
})
const dt = 1 / 90
let time = 0
function begin(x = 0, z = 0, seed = 124956, craft) {
  const p = { x, z, dx: 0, dy: 0, yaw: 0, spin: 0 }
  flight.start(p, seed, craft)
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

// Pod positions depend on the archipelago and clock, never on a craft.
const { dolphins } = flight
function podPositions(t) {
  return dolphins.pods.flatMap(route => route.members.map(d => dolphins.swim(route, d, t)))
}
for (let seed = 0; seed < 12; seed++) {
  const pilot = begin(0, 0, seed)
  const start = podPositions(0)
  assert.ok(start.some(d => Math.hypot(d.x, d.z) > 500), 'pods also swim far from launch')
  const later = podPositions(6)
  assert.notDeepEqual(later, start, 'pods keep swimming when the plane stays put')
  Object.assign(pilot, { x: 6200, z: 3900 })
  tick(pilot)
  assert.ok(podPositions(6).every(d => d.x > 4000), 'new regions have their own pods')
  Object.assign(pilot, { x: 45, z: 210, yaw: 2 })
  tick(pilot)
  assert.deepEqual(podPositions(6), later, 'returning restores routes without resetting their phase')
  begin(0, 0, seed, GLIDER)
  assert.deepEqual(podPositions(6), later)
  const islands = flight.cells.filter(a => a.kind === 'land')
  for (let t = 0; t < 36; t += .5) {
    for (const d of podPositions(t)) {
      assert.ok(islands.every(a => Math.hypot(a.x - d.x, a.z - d.z) > 103 * a.size + 22), 'clear of beaches')
    }
  }
}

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

// Hang glider: no engine, thermals over the islands, beach landing, launch.
const landIsland = () => flight.cells.find(a => a.kind === 'land')
const drift = begin(0, 0, 124956, GLIDER)
assert.equal(drift.craft, GLIDER)
assert.ok(drift.y > 100, 'the hang glider starts with height to spare')
// Open water: no island or sandbank within reach for the next three seconds.
const warm = a => a.kind === 'land' || a.kind === 'shoal'
let open = null
for (let k = 0; k < 400 && !open; k++) {
  Object.assign(drift, { x: 4000 + k * 517, z: -3000 + k * 389, yaw: 0, drift: 0 })
  tick(drift)
  if (flight.cells.filter(warm).every(a => Math.hypot(a.x - drift.x, a.z - drift.z) > 160 * a.size + 200)) open = k
}
assert.notEqual(open, null, 'the archipelago has open water')
const before = drift.y
for (let i = 0; i < 3 * 90; i++) tick(drift)
assert.equal(drift.lift, 0)
assert.ok(drift.y < before - 10, 'away from thermals the glider sinks')
for (let i = 0; i < 4 * 90; i++) tick(drift, { turbo: true, coast: true })
assert.ok(drift.speed < 70, 'the turbo has no effect without an engine')
assert.equal(drift.mode, 'air')
for (let i = 0; i < 30 * 90; i++) tick(drift, { y: -1 })
assert.ok(drift.y >= 16, 'the glider never touches the water')
assert.equal(drift.mode, 'air')

// Recover from a low pass without pulling up. A shoal has no terrain
// avoidance, so only the rising air can account for the altitude gain.
const low = begin(0, 0, 124956, GLIDER)
const shoal = flight.cells.find(a => a.kind === 'shoal' && Math.abs(a.x) < 35 && a.z > 500 && a.z < 565)
Object.assign(low, { x: shoal.x, z: shoal.z - 105, y: 16, alt: 16 })
for (let i = 0; i < 2 * 90; i++) tick(low)
assert.ok(low.climbing && low.y > 24, 'a visible thermal lifts the wing clear of the water')
for (let i = 0; i < 2 * 90; i++) tick(low)
assert.ok(low.y > 40, 'the crossing gives usable height')
for (let i = 0; i < 90; i++) tick(low, { y: -1 })
assert.ok(!low.climbing, 'a dive silences the climb indication')

const thermal = begin(0, 0, 124956, GLIDER)
const isle = landIsland()
Object.assign(thermal, { x: isle.x, z: isle.z, y: 160, alt: 160 })
for (let i = 0; i < 4 * 90; i++) tick(thermal, { x: 1 })
assert.ok(thermal.lift > 0, 'warm air rises above an island')
const climb = thermal.y
for (let i = 0; i < 4 * 90; i++) tick(thermal, { x: 1 })
assert.ok(thermal.y > climb, 'circling in the thermal gains height')
for (let i = 0; i < 60 * 90; i++) tick(thermal, { x: 1, y: 1 })
assert.ok(thermal.y <= 300.5 && thermal.space === 0 && thermal.morph === 0, 'the cloud base caps the climb')

function checkBeach(pilot) {
  const a = pilot.berth
  const reach = Math.hypot(a.x - pilot.x, a.z - pilot.z) - (107 * a.size + 25)
  assert.ok(reach >= 0 && reach < 14, 'touchdown in the coastal strip')
  assert.ok(pilot.islandDistance >= 0 && pilot.y < 22, 'clear of neighbouring hills and close to sea level')
}

// Reproduce the approach from over the summit using only steering inputs.
const summit = begin(0, 0, 1, GLIDER)
for (let i = 0; i < 109; i++) tick(summit, { x: -1 })
for (let i = 0; i < 376; i++) tick(summit)
assert.ok(summit.islandDistance < -90 && summit.y > 100)
assert.ok(flight.action(summit))
until(summit, 'docked', 40)
checkBeach(summit)

for (let seed = 0; seed < 40; seed++) {
  const pilot = begin(0, 0, seed, GLIDER)
  for (let i = 0; i < seed; i++) tick(pilot)
  if (!pilot.nearIsland) {
    assert.equal(flight.action(pilot), false, 'no beach in reach: the glider stays airborne')
    assert.equal(pilot.mode, 'air')
    const a = landIsland()
    const r = 107 * a.size + 120
    Object.assign(pilot, { x: a.x + r, z: a.z })
    tick(pilot)
  }
  assert.ok(pilot.nearIsland, 'a beach is in reach')
  assert.equal(flight.action(pilot), true)
  assert.equal(pilot.mode, 'landing')
  until(pilot, 'docked', 40)
  const berth = pilot.berth
  checkBeach(pilot)
  // The pilot walks back and launches facing the sea.
  pilot.yaw = pilot.drift = Math.atan2(pilot.x - berth.x, pilot.z - berth.z)
  Object.assign(pilot, { mode: 'takeoff', runway: 0, speed: 30, alt: pilot.y, berth: null })
  until(pilot, 'air', 3)
  for (let i = 0; i < 90; i++) tick(pilot)
  assert.ok(pilot.y > 30, 'the launch clears the beach')
}

// Board from the wing on the sand, even after a walk away from it.
const noop = () => {}
const shoreSource = ['shore-sharks', 'shore'].map(name => fs.readFileSync(path.resolve(__dirname, '../' + name + '.js'), 'utf8')).join('\n')
const shore = vm.runInNewContext(shoreSource + '\ncreateShore(null, noop)', {
  noop, Aircraft: { GLIDER }, Lagoon: { box: noop, oval: noop, line: noop },
  document: { createElement: () => ({ getContext: () => ({
    translate: noop, beginPath: noop, lineTo: noop, closePath: noop, fill: noop
  }) }) }
})
function walk(x, steps) {
  for (let i = 0; i < steps; i++) shore.update({ x, y: 0 }, dt, time += dt)
}
shore.enter(summit.berth, GLIDER)
assert.ok(shore.near)
walk(1, 60)
assert.ok(shore.near, 'can board directly under the wing')
walk(1, 70)
assert.ok(!shore.near, 'cannot board the glider by the jetty')
walk(-1, 70)
assert.ok(shore.near, 'walking back to the wing enables boarding')
shore.enter(summit.berth, 'hydravion')
assert.ok(shore.near, 'floatplane still boards from the jetty')

shore.enter({ x: 1, z: 0, id: 2 }, 'hydravion')
assert.equal(shore.strike(), false)
for (let i = 0; i < 85; i++) shore.update({ x: -1, y: .72 }, dt, time += dt)
assert.ok(shore.armed, 'pick up the mallet beside the pier')
for (let i = 0; i < 85; i++) shore.update({ x: 1, y: -.72 }, dt, time += dt)
walk(0, 300)
assert.ok(shore.strike(), 'a nearby shark splashes away')
assert.ok(!shore.strike(), 'one hit per swing')

const abort = begin(0, 0, 124956, GLIDER)
abort.x = landIsland().x + 107 * landIsland().size + 100; abort.z = landIsland().z
tick(abort)
flight.action(abort)
assert.equal(abort.mode, 'landing')
flight.action(abort)
assert.equal(abort.mode, 'air', 'the approach can be cancelled')
console.log('OK Lagon · groupes indépendants, récifs, continuité et reprise au ras de l’eau')
console.log('OK Sky Bandits · archipels, orbite, approche, amerrissage, ponton et décollage')
console.log('OK Deltaplane · plané sans moteur, ascendances, plafond, atterrissage sur la plage et envol')

// Both fork signs must lead out of the basin on the indicated side in
// screen space, even if a channel curves back towards another cliff.
const tourCode = fs.readFileSync(path.resolve(__dirname, '../sky-tour.js'), 'utf8')
const newTour = vm.runInNewContext(tourCode + '\ncreateCliffTour', {
  Lagoon: { slideDeck: () => [-26, -100] }
})
for (let seed = 0; seed < 24; seed++) {
  const pilot = begin(0, 0, seed)
  const tour = newTour(.69)
  tour.explore(flight.cells)
  const start = tour.nearest(pilot)
  const destinations = new Set()
  for (const side of [-1, 1]) {
    const ride = tour.start(start)
    const route = ride.routes.find(r => r.side === side)
    assert.ok(tour.choose(ride, side))
    assert.ok(!tour.choose(ride, -side), 'one choice per junction')
    const origin = route.path[0]
    const first = route.path.find(p => p.d > 48)
    const dx = (first.x - origin.x) * Math.cos(.69) + (first.z - origin.z) * Math.sin(.69)
    assert.ok(dx * side > 0)
    let stop
    for (let i = 0; i < 3000 && !stop; i++) stop = tour.advance(ride, pilot, dt, false)
    assert.ok(stop && ride.wait && ride.index === route.index)
    destinations.add(stop)
  }
  assert.equal(destinations.size, 2)
}
shore.descend()
assert.ok(shore.sliding)
shore.leaveSlide()
assert.ok(!shore.sliding && shore.armed, 'leave at once without losing the mallet')
console.log('OK Toboggan · deux directions, falaises distinctes et sortie immédiate')
