// Splash World, simulation only. Replay identical inputs at three render rates.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const source = fs.readFileSync(path.resolve(__dirname, '../slide.js'), 'utf8')
const slideRun = vm.runInNewContext(source.split(';(()=>')[0] + '\nslideRun')

function ride(hz, landingAxis) {
  const events = []
  const { s, step } = slideRun((kind, target, points) => {
    events.push({ kind, points, zone: target.zone })
  })
  let acc = 0, peak = 0, ticks = 0
  for (let frame = 0; frame < hz * 90 && !s.landed; frame++) {
    acc += 1 / hz
    while (acc >= 1 / 90 && !s.landed) {
      // Steer towards the first ball, fire once, then return to the middle.
      const axis = s.d >= s.finish ? landingAxis : ticks < 16 ? 1 : ticks < 32 ? 0 : ticks < 48 ? -1 : 0
      step(1 / 90, axis, ticks === 32)
      acc -= 1 / 90
      ticks++
      assert.ok(Math.abs(s.x) <= 64)
      if (s.boost > 0) peak = Math.max(s.speed, peak)
    }
  }
  const hits = kind => events.filter(e => e.kind === kind)
  assert.equal(hits('throw').length, 1)
  assert.deepEqual(hits('pop').map(e => e.points), [500])
  assert.equal(hits('fizz').length, 1, 'a direct hit bursts the can exactly once')
  assert.equal(hits('ball').length, 0)
  assert.ok(hits('star').length > 0)
  assert.ok(hits('turbo').length > 0 && peak > 300)
  assert.deepEqual(hits('zone').map(e => e.zone), [1, 2, 3, 4, 5, 6, 7])
  assert.equal(hits('jump').length, 1)
  assert.ok(s.landed && s.d > s.finish && s.flight >= 1.65)
  assert.deepEqual(hits('splash').map(e => e.points), [landingAxis ? 1000 : 3000])
  assert.equal(s.score, events.reduce((sum, e) => sum + (e.points || 0), 0))
  const result = { ticks, score: s.score, x: s.x, peak }
  step(1 / 90, 1, true)
  assert.equal(s.score, result.score, 'landing can only score once')
  return result
}

const centre = ride(30, 0)
for (const hz of [30, 60, 120]) {
  assert.deepEqual(ride(hz, 0), centre)
  assert.equal(ride(hz, 1).score, centre.score - 2000)
}
console.log('OK Splash World · canette, ballon, turbo, huit étapes et plongeon à 30, 60 et 120 Hz')

// A burst reaches both sides, scores each target once, and leaves boost pads.
const hits = []
const bombRun = slideRun((kind, target, points) => hits.push({ kind, points }))
const rider = bombRun.s
assert.equal(rider.finish, 14400)
rider.d = 1325
rider.speed = 220
rider.objects.push({ kind: 'turbo', d: 1540, x: 0 })
for (let i = 0; i < 80; i++) bombRun.step(1 / 90, 0, false, true)
assert.equal(hits.filter(e => e.kind === 'lob').length, 1)
assert.equal(hits.find(e => e.kind === 'burst').points, 1300)
assert.ok(!rider.objects.at(-1).gone)
for (let i = 0; i < 60; i++) bombRun.step(1 / 90, 0, false, true)
assert.equal(hits.filter(e => e.kind === 'lob').length, 2)
assert.equal(hits.filter(e => e.kind === 'burst').length, 1)
console.log('OK Bombe à eau · deux ballons, trois étoiles, recharge et turbo intact')

// An empty stretch gives every can a water landing, including throws made
// just before the jump. No can should disappear silently or add points.
const colaEvents = []
const colaRun = slideRun((kind, target) => colaEvents.push({ kind, d: target.d }))
colaRun.s.objects = []
colaRun.s.d = colaRun.s.finish - 640
while (!colaRun.s.flight) colaRun.step(1 / 90, 0, true)
const throws = colaEvents.filter(e => e.kind === 'throw')
const bursts = colaEvents.filter(e => e.kind === 'fizz')
assert.ok(throws.length > 4)
assert.equal(bursts.length, throws.length)
assert.equal(bursts.at(-1).d, colaRun.s.finish)
assert.ok(bursts.every((b, i) => b.d > throws[i].d && b.d <= colaRun.s.finish))
assert.equal(colaRun.s.cans.length, 0)
assert.equal(colaRun.s.score, 0)
console.log('OK Cola · éclatement sur ballon, dans l’eau et au bout du toboggan')
