const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const world={}
world.window=world
for(const f of ['physics','monster']){
 vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../'+f+'.js'),'utf8'),world)
}
const gas=new Set(['ArrowUp']),idle=new Set()
for(const hz of [30,60,120]){
 for(const [key,name] of [['ArrowLeft','TONNEAU'],['ArrowDown','BACKFLIP'],['ArrowUp','FRONTFLIP']]){
   const g=new world.MonsterArena()
   for(let i=0;i<2*hz&&!g.air;i++)g.step(1/hz,gas)
   assert.ok(g.air)
   for(let i=0;i<hz*2&&g.air;i++)g.step(1/hz,new Set([key]))
   assert.equal(g.message.name,name)
   assert.equal(g.score,1200)
   assert.equal(g.car.z,0)
   assert.ok(g.roar>0)
   for(let i=0;i<hz*2&&!g.loop;i++)g.step(1/hz,gas)
   assert.ok(g.loop)
   let apex=0
   for(let i=0;i<hz*2&&g.loop;i++){
     g.step(1/hz,gas)
     apex=Math.max(apex,g.car.z)
   }
   assert.ok(apex>124)
   assert.equal(g.message.name,'LOOPING !')
   assert.equal(g.score,5200)
   assert.equal(g.chain,2)
   assert.ok(Math.cos(g.car.a)<-.99)
   assert.ok(Math.abs(g.car.pitch)<=.14,'only the suspension moves after landing')
 }
}
for(const [x,y,a] of [[-378,98,Math.PI],[371,-80,0],[20,293,Math.PI/2],[-50,-293,-Math.PI/2]]){
 const g=new world.MonsterArena()
 Object.assign(g.car,{x,y,a})
 g.speed=248
 g.step(.12,gas)
 assert.ok(g.loop)
 for(let j=0;j<90;j++)g.step(1/60,idle)
 assert.ok(g.score===2000&&!g.loop)
}
// Oblique strikes keep their motion along the wall in both directions.
for(const hz of [30,60,120])for(let side=0;side<4;side++)for(const sign of [-1,1]){
 const g=new world.MonsterArena(),c=g.car
 const n=side*Math.PI/2,nx=Math.cos(n),ny=Math.sin(n),edge=side%2?302:390
 const a=n+sign*Math.PI/4
 Object.assign(c,{x:nx*(edge-1),y:ny*(edge-1),a})
 g.speed=250
 g.step(1/hz,gas)
 assert.ok(g.air?.wall&&!g.loop)
 assert.ok(Math.abs(c.a-a)<.001,'heading is continuous at the lip')
 let high=0,bank=0,last=0
 for(let i=0;i<hz*2&&g.air;i++){
   const before=c.a
   g.step(1/hz,gas)
   const along=sign*(c.y*nx-c.x*ny)
   assert.ok(along>last,'travel along wall never stops')
   assert.ok(Math.abs(c.a-before)<.16)
   last=along;high=Math.max(high,c.z);bank=Math.max(bank,Math.abs(c.roll))
 }
 assert.ok(last>140&&high>60&&bank>.45)
 assert.ok(Math.cos(c.a-n)<-.65&&sign*Math.sin(c.a-n)>.65)
 assert.equal(g.message.name,'SAUT LATÉRAL')
 assert.ok(g.speed>220)
}
// Even a small angle on a full loop must move the exit point.
const diagonal=new world.MonsterArena()
Object.assign(diagonal.car,{x:389,a:.25})
diagonal.speed=240
diagonal.step(.05,gas)
assert.ok(diagonal.loop&&diagonal.car.y>2)
assert.ok(Math.abs(diagonal.car.a-.25)<.001)
for(let i=0;i<100&&diagonal.loop;i++)diagonal.step(1/60,idle)
assert.ok(!diagonal.loop)
assert.ok(diagonal.car.y>65&&Math.sin(diagonal.car.a)>.2)
// Taking the flank of a dirt mound raises one side. Holding the steering
// through takeoff should not automatically spend the player's trick.
for(const sign of [-1,1]){
 const g=new world.MonsterArena(),c=g.car
 Object.assign(c,{x:-24,y:sign*36})
 g.speed=240
 const held=new Set(['ArrowUp',sign>0?'ArrowRight':'ArrowLeft'])
 g.step(1/60,held)
 assert.ok(g.air&&!g.air.wall&&c.roll*sign<-.28)
 const {vx,vy}=g.air,x=c.x,y=c.y
 g.step(.1,held)
 assert.ok(Math.abs(c.x-x-.1*vx)<.01&&Math.abs(c.y-y-.1*vy)<.01)
 assert.ok(!g.air.trick)
 g.step(1/60,idle);g.step(1/60,held)
 assert.equal(g.air.trick,'TONNEAU')
}
// A wall reached mid-trick should not drop the truck to ground level.
const flying=new world.MonsterArena()
Object.assign(flying.car,{x:170,y:151})
flying.speed=270
flying.step(1/60,gas)
let carried=false
for(let i=0;i<320&&flying.air;i++){
 const before=flying.car.z
 flying.step(1/120,gas)
 if(flying.air?.wall&&!carried){
   assert.ok(before>40&&Math.abs(flying.car.z-before)<4)
   carried=true
 }
}
assert.ok(carried&&flying.message.name==='FRONTFLIP')
for(const y of [160,250,301]){
 const g=new world.MonsterArena(),c=g.car
 Object.assign(c,{x:389,y,a:Math.PI/4})
 g.speed=250
 for(let i=0;i<120;i++){
   const before=c.a
   g.step(1/120,gas)
   assert.ok(Math.abs(c.a-before)<.11,'smooth corner entry and exit')
   assert.ok(Math.abs(c.x)<=446&&Math.abs(c.y)<=358)
 }
 assert.ok(c.x<390&&c.y<302)
}
// Brush the rail almost parallel to it without a forced flip or hard brake.
const skim=new world.MonsterArena()
Object.assign(skim.car,{x:389.9,y:-50,a:Math.PI*.48})
skim.speed=250
for(let i=0;i<20;i++){
 skim.step(1/60,gas)
 assert.ok(Math.abs(skim.car.roll)<.05&&skim.car.z<1)
}
assert.ok(!skim.score&&skim.speed>235&&skim.car.y>26)
const truck=new world.MonsterArena()
truck.step(.1,new Set(['Space']))
assert.ok(truck.speed>230&&truck.boost>0)
const cooldown=truck.cool
truck.step(.1,new Set(['Space']))
assert.ok(truck.cool<cooldown)
const reverse=new world.MonsterArena()
reverse.step(.14,new Set(['ArrowDown']))
assert.ok(reverse.car.x< -255)
console.log('OK Monster Truck · sauts latéraux, bosses, coins, quatre murs, combos, turbo et recul à 30, 60 et 120 Hz')
