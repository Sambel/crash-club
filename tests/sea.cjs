const test=require('node:test')
const assert=require('node:assert/strict')
const {Voyage,STEP,wrap,dist,angle,point,DURATION}=require('../sea-physics.js')
const build=(free=false,seed=417)=>new Voyage(free,()=>((seed=seed*16807%2147483647)/2147483647))
function advance(game,frames,controls={}){
 for(let f=0;f<frames;f++)game.tick(STEP,controls)
}
test('Le cap change avant la trajectoire puis la dérive se résorbe',()=>{
 const g=build(true),p=g.player
 advance(g,100,{turn:1,gas:1})
 const drift=()=>wrap(p.a-Math.atan2(p.vx,-p.vy))
 assert.ok(p.roll>.07&&drift()>.2&&drift()<.68)
 const first={...p.trail[0]}
 advance(g,120)
 assert.ok(Math.abs(drift())<.05)
 assert.deepEqual(p.trail[0],first)
 assert.ok(g.enemies.length===0&&g.items.length===0)
})
test('Le même S à 30, 60 ou 144 images par seconde donne la même trajectoire',()=>{
 function run(fps){
  const g=build(true);let step=0
  for(let f=1;f<=fps*6;f++){
   const to=Math.round(f/STEP/fps)
   for(;step<to;step++){
    if(step===360)g.boost()
    g.tick(STEP,{turn:step<120?.6:step<240?-.85:step<380?.6:0,gas:step<420?1:-1})
   }
  }
  return {x:g.player.x,y:g.player.y,a:g.player.a,zoom:g.camera.zoom,trail:g.player.trail}
 }
 assert.deepEqual(run(30),run(60));assert.deepEqual(run(144),run(60))
})
test('Un cap tenu face à la plage dévie vers le large sans traverser l’île',()=>{
 const g=build(true),p=g.player,s=g.isles[0];p.a=angle(p,s)
 let nearest=Infinity
 for(let i=0;i<580;i++){
  g.tick(STEP,{gas:1});nearest=Math.min(nearest,dist(p,s)-s.r)
 }
 assert.ok(nearest>=12&&nearest<37)
 assert.ok(dist(p,s)>s.r+50)
})
test('Une poussée éperonne une vedette et respecte le temps de recharge',()=>{
 const g=build(),p=g.player;g.enemies=[]
 const target=point(p,p.a,36),skiff=g.spawn(1,target.x,target.y)
 g.boost();g.tick(STEP)
 assert.equal(skiff.hp,0);assert.equal(p.hp,p.max)
 assert.equal(g.kills,1)
 advance(g,125);g.boost()
 assert.equal(p.boost,0);assert.ok(p.cool>0)
})
test('Le butin se regroupe, le choix gèle la bataille et ne s’applique qu’une fois',()=>{
 const g=build();g.items=[];g.drop(0,0,2);g.drop(54,0,2)
 assert.equal(g.items.length,1);g.tick(STEP)
 assert.equal(g.state,'level');assert.equal(g.options.length,3)
 const t=g.time;advance(g,240,{turn:1});assert.equal(g.time,t)
 g.choose(0);g.choose(0);assert.equal(g.player.count,2);assert.equal(g.level,2)
 assert.equal(g.xp,0);assert.equal(g.state,'play')
})
test('Le cercle d’un mortier reste au point visé et le turbo permet de l’éviter',()=>{
 const g=build(),p=g.player
 g.enemies=[];g.items=[]
 const u=g.spawn(2,-185,15);g.prepare(u);u.fire=9
 const shot=g.bombs[0];assert.equal(shot.x,0)
 g.boost();advance(g,197);assert.ok(g.bombs.length===0&&p.hp===p.max)
 assert.equal(shot.x,0);assert.equal(shot.y,0)
})
test('Un virage normal suffit pour éviter les mortiers et la salve de l’amiral',()=>{
 for(const kind of [2,3])for(const turn of [-1,1])for(const reaction of [0,.5,1.05]){
  const g=build(),p=g.player
  g.enemies=[];g.items=[];g.spawnIn=10
  Object.assign(p,{a:0,vy:-83,speed:83})
  g.prepare({x:-188,y:-42,kind})
  const salvo=g.bombs
  assert.equal(salvo.length,kind===3?3:1)
  assert.ok(salvo.every(b=>b.r===(kind===3?33:28)))
  for(let f=0;g.bombs.length&&f<240;f++)g.tick(STEP,{turn:f*STEP>=reaction?turn:0})
  assert.equal(g.bombs.length,0);assert.equal(p.hp,100);assert.equal(p.safe,0)
  assert.equal(g.events.filter(e=>e[0]==='whistle').length,1)
 }
})
test('La limite rouge correspond exactement au rayon des dégâts',()=>{
 for(const kind of [2,3])for(const gap of [-.01,0,.01,8]){
  const g=build(),p=g.player
  g.prepare({x:170,y:-155,kind})
  const b=g.bombs.find(q=>q.lead)
  p.x=b.x+b.r+gap;p.y=b.y
  g.weapons(b.life)
  assert.equal(p.hp,gap<0?78:100)
 }
})
test('Victoire possible après l’arrivée de l’amiral et défaite si la coque cède',()=>{
 const g=build()
 for(let n=0;n<150/STEP&&g.state==='play';n++){
  g.tick(STEP,{turn:Math.sin(g.time*.67)*.71})
  if(g.state==='level')g.choose(0)
  if(g.time<DURATION)assert.equal(g.boss,null)
 }
 assert.equal(g.state,'won');assert.equal(g.boss.hp,0)
 const lost=build();lost.damage(100,lost.enemies[0]);assert.equal(lost.state,'lost')
})
