// Gardiens de la Lanterne : la simulation tourne seule, sans canevas ni son.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const world={}
world.window=world
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../lantern.js'),'utf8'),world)
const {Night,need,describe,BOSS_AT,SKILLS,PASSIVES}=world.Lantern
const still={x:0,y:0}
const {hypot,abs}=Math

// Une nuit vide : les apparitions sont repoussées pour isoler une scène.
function quiet(seed=1){
 const g=new Night(seed)
 g.spawnT=1e9;g.swarm=99;g.elites=99
 return g
}

// 1. L'épée frappe seule l'ombre la plus proche, à toutes les cadences, et la gemme compte.
for(const hz of [30,60,144]){
 const g=quiet()
 const f=g.addFoe('imp',0,1);f.x=g.hero.x+22;f.y=g.hero.y;f.speed=0
 let t=0
 while(g.kills===0&&t<3){g.step(1/hz,still);t+=1/hz}
 assert.equal(g.kills,1,`épée à ${hz} Hz`)
 assert.ok(t<1.4,`première frappe trop tardive à ${hz} Hz : ${t}`)
 assert.equal(g.gems.length,1)
 for(let i=0;i<hz*2&&g.gems.length;i++)g.step(1/hz,still)
 assert.equal(g.gems.length,0,'la gemme vient au héros')
 assert.equal(g.xp,1)
 assert.ok(g.events.some(e=>e.kind==='slash')&&g.events.some(e=>e.kind==='kill')&&g.events.some(e=>e.kind==='gem'))
}
console.log('OK l’épée frappe seule à 30, 60 et 144 Hz')

// 2. Une ombre hors de portée ne prend pas de coup : l'épée ne traverse pas le village.
{
 const g=quiet()
 const f=g.addFoe('ghoul',0,1);f.x=g.hero.x+80;f.y=g.hero.y;f.speed=0
 for(let i=0;i<180;i++)g.step(1/60,still)
 assert.equal(f.hp,f.maxHp,'aucun coup à 80 px')
 assert.equal(g.kills,0)
}
console.log('OK une ombre hors de portée reste intacte')

// 3. Montée de niveau : trois choix distincts, au moins une compétence, le choix s'applique.
{
 const g=quiet()
 g.gain(need(1))
 assert.equal(g.level,2)
 g.step(1/60,still)
 assert.equal(g.state,'choose')
 assert.equal(g.choices.length,3)
 assert.equal(new Set(g.choices.map(c=>c.type+c.id)).size,3)
 assert.ok(g.choices.some(c=>c.type==='skill'))
 const time=g.time
 g.step(1,still)
 assert.equal(g.time,time,'le temps est figé pendant le choix')
 const pick=g.choices.findIndex(c=>c.type==='skill'),up=g.choices[pick]
 assert.ok(g.choose(pick))
 assert.equal(g.state,'play')
 assert.equal(g.skills[up.id],up.level)
 assert.ok(describe(up).text.length>0)
 assert.equal(g.choose(0),false,'pas de second choix')
 // Deux niveaux d'un coup : deux choix à la suite.
 g.gain(need(2)+need(3))
 g.step(1/60,still)
 assert.equal(g.level,4);assert.equal(g.state,'choose')
 g.choose(0);assert.equal(g.state,'choose');g.choose(0);assert.equal(g.state,'play')
}
// Sur 60 nuits, aucune première montée de niveau ne propose que des bonus passifs.
for(let seed=1;seed<=60;seed++){
 const g=quiet(seed);g.gain(need(1));g.step(1/60,still)
 assert.ok(g.choices.some(c=>c.type==='skill'),`graine ${seed} : aucune compétence proposée`)
}
console.log('OK trois cartes, une compétence au moins, les niveaux s’enchaînent')

// 4. Six emplacements de compétences au plus ; tout au maximum, il reste du poulet.
{
 const g=quiet()
 for(const id of Object.keys(SKILLS).slice(0,6))g.skills[id]=1
 const ids=new Set(g.upgrades().filter(u=>u.type==='skill').map(u=>u.id))
 for(const id of Object.keys(SKILLS).slice(6))assert.ok(!ids.has(id),'pas de septième compétence')
 for(const id in SKILLS)g.skills[id]=SKILLS[id].max
 for(const id in PASSIVES)g.passives[id]=PASSIVES[id].max
 g.hero.hp=10;g.pending=1;g.offer()
 assert.equal(g.choices.map(c=>c.type).join(),'heal')
 g.choose(0);assert.equal(g.hero.hp,40)
}
console.log('OK six compétences au plus, poulet quand tout est au maximum')

// 5. Contact : un seul coup encaissé à la fois, l'ombre rebondit, l'armure réduit le coup.
// Loin de la lanterne, qui soigne 2 PV par seconde.
{
 const g=quiet()
 g.skills={};g.hero.x=300
 const max=g.hero.maxHp
 const touch=()=>{const f=g.addFoe('ghoul',0,1);f.x=g.hero.x+4;f.y=g.hero.y;f.speed=0;return f}
 const a=touch(),b=touch()
 g.step(1/60,still)
 assert.equal(g.hero.hp,max-6,'deux goules au contact, un seul coup')
 assert.ok(a.vx>0||b.vx>0,'la goule qui frappe rebondit')
 for(let i=0;i<20;i++){for(const f of [a,b]){f.x=g.hero.x+4;f.y=g.hero.y}g.step(1/60,still)}
 assert.equal(g.hero.hp,max-6,'intouchable pendant 0,5 s')
 for(let i=0;i<12;i++){for(const f of [a,b]){f.x=g.hero.x+4;f.y=g.hero.y}g.step(1/60,still)}
 assert.equal(g.hero.hp,max-12,'de nouveau touché après 0,5 s')
 const h=quiet();h.skills={};h.passives.armure=3;h.hero.x=300
 const o=h.addFoe('ghoul',0,1);o.x=h.hero.x+4;o.y=h.hero.y;o.speed=0
 h.step(1/60,still)
 assert.equal(h.hero.hp,h.hero.maxHp-3)
 // Près de la lanterne, les PV remontent.
 const l=quiet();l.skills={};l.hero.hp=50
 for(let i=0;i<60;i++)l.step(1/60,still)
 assert.ok(Math.abs(l.hero.hp-52)<1e-6)
}
console.log('OK un coup à la fois, rebond, armure et soin de la lanterne')

// 6. Échec : un héros qui ne bouge pas et ne choisit que la première carte tombe avant le roi.
{
 const g=new Night(7)
 while(g.state!=='dead'&&g.time<BOSS_AT){
  if(g.state==='choose'){g.choose(0);continue}
  g.step(1/30,still)
 }
 assert.equal(g.state,'dead')
 assert.ok(g.time>30&&g.time<BOSS_AT,`chute à ${g.time}`)
 assert.ok(g.events.some(e=>e.kind==='death'))
 const time=g.time;g.step(1,still);assert.equal(g.time,time,'la nuit s’arrête')
}
console.log('OK un héros immobile tombe avant le Roi des Ombres')

// 7. La même graine et les mêmes gestes rejouent la même nuit.
{
 const run=()=>{
  const g=new Night(42)
  for(let i=0;i<60*40;i++){
   if(g.state==='choose')g.choose(i%3%g.choices.length)
   const a=i/90;g.step(1/60,{x:Math.cos(a),y:Math.sin(a)})
  }
  return [g.time,g.kills,g.level,g.hero.hp,g.foes.length,g.hero.x].map(v=>v.toFixed(6)).join()
 }
 assert.equal(run(),run())
}
console.log('OK même graine, même nuit')

// 8. Le roi arrive à 6:00, coupe les renforts et sa chute fait lever l'aube.
{
 const g=quiet()
 g.time=BOSS_AT-.01
 g.spawnT=0
 g.step(1/30,still)
 assert.ok(g.boss&&g.boss.kind==='king')
 assert.ok(g.events.some(e=>e.kind==='boss'))
 const count=g.foes.length
 for(let i=0;i<30;i++)g.step(1/30,still)
 assert.ok(g.foes.length<=count+8,'seules les invocations du roi s’ajoutent')
 g.boss.x=g.hero.x+20;g.boss.y=g.hero.y;g.boss.hp=1;g.boss.speed=0
 for(let i=0;i<120&&g.state==='play';i++)g.step(1/60,still)
 assert.equal(g.state,'dawn')
 assert.ok(g.events.some(e=>e.kind==='victory'))
}
console.log('OK le Roi des Ombres arrive à 6:00 et sa chute fait lever l’aube')

// 9. Les gemmes restent lisibles : au-delà de 260, la valeur rejoint une gemme existante.
{
 const g=quiet()
 for(let i=0;i<300;i++)g.addGem(500+i,500,1)
 assert.equal(g.gems.length,260)
 assert.equal(g.gems.reduce((s,x)=>s+x.value,0),300)
}
console.log('OK 260 gemmes au sol au plus, aucune expérience perdue')

// 9 bis. Aspiration : un héros immobile attire les gemmes et les objets à sa portée,
// sans jamais dépasser le héros ni avaler ce qui reste hors du rayon.
for(const hz of [30,60,144]){
 const g=quiet(),h=g.hero
 h.x=300;h.y=0;h.hp=50 // loin de la lanterne, qui soigne
 g.addGem(h.x+g.reach-2,h.y,3)
 g.addGem(h.x,h.y-g.reach*.6,1)
 g.addGem(h.x+g.reach+30,h.y,9)
 g.items.push({kind:'chicken',x:h.x-g.reach+4,y:h.y,pull:false,vx:0,vy:0})
 const start=h.x,seen=[]
 for(let i=0;i<hz*1.5;i++){
  g.step(1/hz,still)
  for(const gm of g.gems)if(gm.pull)seen.push(hypot(gm.x-h.x,gm.y-h.y))
 }
 assert.equal(h.x,start,'le héros n’a pas bougé')
 assert.equal(g.xp,4,`les deux gemmes proches sont avalées à ${hz} Hz`)
 assert.equal(g.gems.length,1,'la gemme lointaine reste au sol')
 assert.equal(g.gems[0].pull,false)
 assert.equal(g.items.length,0,'le poulet est aspiré lui aussi')
 assert.equal(h.hp,80)
 assert.ok(seen.every(d=>d<=g.reach+8),'une gemme aspirée ne s’envole pas loin')
}
{
 const g=quiet()
 const base=g.reach
 g.passives.aimant=2
 assert.ok(abs(g.reach-base*1.7)<1e-9,'l’aimant élargit le rayon')
}
console.log('OK les gemmes et les objets sont aspirés par le héros')

// 10. Équilibre : un gardien qui garde ses distances et revient chercher les gemmes voit l'aube.
// Le pilote s'écarte des ombres collées, marche vers les autres, évite le roi et ses impacts.
{
 const pilot=g=>{
  const h=g.hero;let x=-h.x/300,y=-h.y/300,near=null,nd=1e9
  for(const f of g.foes){
   const dx=h.x-f.x,dy=h.y-f.y,d=Math.hypot(dx,dy)||1
   if(d<38){x+=dx/d*(38-d)/12;y+=dy/d*(38-d)/12}
   if(d<nd){nd=d;near=f}
  }
  if(near&&nd>55&&near.kind!=='king'){x+=(near.x-h.x)/nd*.7;y+=(near.y-h.y)/nd*.7}
  const k=g.boss
  if(k){const dx=h.x-k.x,dy=h.y-k.y,d=Math.hypot(dx,dy)||1;if(d<75){x+=dx/d*2;y+=dy/d*2}else if(d>110){x-=dx/d*.6;y-=dy/d*.6}}
  for(const m of g.slams)if(m.foe&&!m.done){const dx=h.x-m.x,dy=h.y-m.y,d=Math.hypot(dx,dy)||1;if(d<m.r+16){x+=dx/d*3;y+=dy/d*3}}
  const l=Math.hypot(x,y);return l>.05?{x:x/l,y:y/l}:still
 }
 const g=new Night(7)
 while(g.state!=='dead'&&g.state!=='dawn'&&g.time<600){
  if(g.state==='choose'){g.choose(0);continue}
  g.step(1/60,pilot(g));g.events.length=0
 }
 assert.equal(g.state,'dawn',`nuit finie en ${g.state} à ${g.time}`)
 assert.ok(g.time>BOSS_AT&&g.time<BOSS_AT+180,`aube à ${g.time}`)
 assert.ok(g.level>=15,`niveau ${g.level}`)
}
console.log('OK un gardien prudent voit l’aube après le Roi des Ombres')
