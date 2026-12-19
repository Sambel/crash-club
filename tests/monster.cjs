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
const truck=new world.MonsterArena()
truck.step(.1,new Set(['Space']))
assert.ok(truck.speed>230&&truck.boost>0)
const cooldown=truck.cool
truck.step(.1,new Set(['Space']))
assert.ok(truck.cool<cooldown)
const reverse=new world.MonsterArena()
reverse.step(.14,new Set(['ArrowDown']))
assert.ok(reverse.car.x< -255)
console.log('OK Monster Truck · sauts, quatre murs, combos, turbo et recul à 30, 60 et 120 Hz')
