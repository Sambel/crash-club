// Gardiens de la Lanterne : survie face aux hordes, vue de dessus. Le héros se déplace,
// ses compétences frappent seules. Les ombres lâchent des gemmes d'expérience ; à chaque
// niveau, le joueur choisit une amélioration parmi trois. Le Roi des Ombres arrive à 6:00 ;
// le vaincre fait se lever l'aube.
// La simulation (Night) ne touche ni au canevas ni au son : tests/lantern.cjs la joue seule.
(()=>{
const {sin,cos,abs,min,max,hypot,atan2,PI,round,floor,ceil,sqrt}=Math
const TAU=PI*2,clamp=(x,a,b)=>max(a,min(b,x))
const STEP=1/90,BOSS_AT=360,CAP=220,VIEW=300

// ---------- Ombres ----------
// hp : points de vie à 0:00, multipliés par 1 + 0,1·m + 0,03·m² après m minutes (le roi n'en change pas) ; speed en pixels par seconde ; xp : valeur de la gemme.
const FOES={
 imp:{name:'Ombrelin',hp:10,speed:38,dmg:3,xp:1,r:5},
 bat:{name:'Chauve-souris',hp:6,speed:60,dmg:3,xp:1,r:5},
 ghoul:{name:'Goule',hp:34,speed:25,dmg:6,xp:3,r:7},
 boar:{name:'Sanglier noir',hp:28,speed:33,dmg:8,xp:3,r:7},
 king:{name:'Roi des Ombres',hp:1500,speed:22,dmg:12,xp:0,r:15}
}
// Poids d'apparition selon le temps écoulé (secondes).
function roster(t){
 return [['imp',1],['bat',t>=90?.7:0],['ghoul',t>=120?.55:0],['boar',t>=180?.4:0]]
}
// Nuées : un cercle complet d'ombrelins se referme sur le héros.
const SWARMS=[100,170,240,315]

// ---------- Compétences du guerrier ----------
// Chaque niveau décrit ce que le prochain apporte ; stats(level) donne les valeurs.
const SKILLS={
 epee:{name:'Épée',max:5,text:['Tranche devant toi','+30 % de dégâts','Frappe aussi derrière','Plus large, plus rapide','Lame du champion'],
  stats:l=>({cd:l>=4?.9:1.05,dmg:[14,18,18,21,28][l-1],r:l>=4?44:35,arc:l>=5?2.7:2.1,back:l>=3})},
 haches:{name:'Haches tournoyantes',max:5,text:['Une hache tourne autour de toi','Deux haches','Haches plus lourdes','Trois haches, cercle plus grand','Quatre haches'],
  stats:l=>({n:[1,2,2,3,4][l-1],dmg:[9,9,13,13,17][l-1],r:l>=4?47:40})},
 couteaux:{name:'Couteaux de lancer',max:5,text:['Lance un couteau vers l’ombre la plus proche','Deux couteaux','Couteaux plus tranchants','Trois couteaux qui transpercent','Lancers plus rapides'],
  stats:l=>({cd:l>=5?.65:.95,n:[1,2,2,3,3][l-1],dmg:[8,8,12,12,14][l-1],pierce:l>=4?3:1})},
 cri:{name:'Cri de guerre',max:5,text:['Repousse et étourdit les ombres','Onde plus large','Plus fort, plus souvent','Étourdit plus longtemps','Cri du héros'],
  stats:l=>({cd:[6,6,5,5,4][l-1],dmg:[8,8,14,14,22][l-1],r:[70,86,86,100,108][l-1],stun:l>=4?1:.6})},
 marteau:{name:'Marteau sismique',max:5,text:['Frappe le sol au milieu des ombres','Impact plus lourd','Deux impacts','Onde plus large','Trois impacts dévastateurs'],
  stats:l=>({cd:4,n:[1,1,2,2,3][l-1],dmg:[26,34,34,34,46][l-1],r:l>=4?37:29})},
 bouclier:{name:'Bouclier à pointes',max:5,text:['Blesse les ombres qui te touchent','Pointes plus longues','Rayon plus large','Piqûres plus rapides','Bouclier de fer'],
  stats:l=>({tick:l>=4?.38:.5,dmg:[5,7,7,8,11][l-1],r:l>=5?36:l>=3?30:24})},
 javelot:{name:'Javelot',max:5,text:['Transperce tout devant toi','Pointe plus lourde','Deux javelots','Lancers plus rapides','Trois javelots'],
  stats:l=>({cd:l>=4?1.9:2.4,n:[1,1,2,2,3][l-1],dmg:[22,30,30,30,40][l-1]})},
 fiole:{name:'Fiole de feu',max:5,text:['Une flaque de feu brûle les ombres','Feu plus vif','Deux fioles','Flaques plus grandes et plus longues','Trois fioles'],
  stats:l=>({cd:3.2,n:[1,1,2,2,3][l-1],dmg:[5,7,7,7,10][l-1],r:l>=4?29:22,life:l>=4?4:3})}
}
const PASSIVES={
 armure:{name:'Armure',max:5,text:'−1 dégât reçu par coup'},
 vigueur:{name:'Vigueur',max:5,text:'+20 PV max et soin'},
 bottes:{name:'Bottes de course',max:5,text:'+8 % de vitesse'},
 aimant:{name:'Aimant',max:5,text:'+35 % de rayon de ramassage'},
 force:{name:'Force',max:5,text:'+10 % de dégâts'},
 entrainement:{name:'Entraînement',max:5,text:'−7 % de temps de recharge'},
 regen:{name:'Régénération',max:5,text:'+0,3 PV par seconde'}
}
const SLOTS=6
// Expérience nécessaire pour passer du niveau L au suivant.
const need=L=>round(6+(L-1)*6+(L-1)**2*.6)

function rng(seed){
 let s=seed>>>0||1
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}

class Night{
 constructor(seed=1){
  this.random=rng(seed)
  this.time=0;this.state='play';this.kills=0;this.level=1;this.xp=0
  this.hero={x:0,y:24,r:6,hp:120,maxHp:120,fx:1,fy:0,moving:false,inv:0,speed:64}
  this.skills={epee:1};this.passives={}
  this.cool={};this.foes=[];this.gems=[];this.items=[];this.shots=[];this.slashes=[]
  this.rings=[];this.slams=[];this.pools=[];this.events=[];this.choices=null;this.pending=0
  this.spawnT=0;this.swarm=0;this.elites=0;this.boss=null;this.nextId=1;this.axeAngle=0;this.auraT=0
  this.shake=0;this.dawn=0
 }
 // ---- Statistiques dérivées des améliorations passives ----
 get might(){return 1+.1*(this.passives.force||0)}
 get haste(){return 1-.07*(this.passives.entrainement||0)}
 get reach(){return 48*(1+.35*(this.passives.aimant||0))}
 get armor(){return this.passives.armure||0}
 get speed(){return this.hero.speed*(1+.08*(this.passives.bottes||0))}
 stats(id){return SKILLS[id].stats(this.skills[id])}
 emit(kind,data={}){this.events.push({kind,...data})}
 // Avance la nuit de dt secondes. input : {x,y} entre -1 et 1.
 step(dt,input={x:0,y:0}){
  if(this.state!=='play')return
  let left=min(dt,.25)
  while(left>1e-9&&this.state==='play'){
   const h=min(STEP,left);left-=h
   this.tick(h,input)
  }
 }
 tick(dt,input){
  this.time+=dt
  this.shake=max(0,this.shake-dt*2.5)
  this.move(dt,input)
  this.spawn(dt)
  this.updateFoes(dt)
  this.attack(dt)
  this.updateShots(dt)
  this.collect(dt)
  if(this.hero.hp<=0){this.hero.hp=0;this.state='dead';this.emit('death')}
  else if(this.pending>0&&!this.choices)this.offer()
 }
 move(dt,input){
  const h=this.hero,len=hypot(input.x,input.y)
  h.moving=len>.15
  if(h.moving){
   const k=min(1,len)/len
   h.x+=input.x*k*this.speed*dt;h.y+=input.y*k*this.speed*dt
   h.fx=input.x/len;h.fy=input.y/len
  }
  h.inv=max(0,h.inv-dt)
  // La lanterne soigne : près d'elle, le héros reprend 2 PV par seconde.
  const regen=.3*(this.passives.regen||0)+(hypot(h.x,h.y)<52?2:0)
  h.hp=min(h.maxHp,h.hp+regen*dt)
 }
 // ---- Apparitions ----
 spawn(dt){
  const t=this.time
  if(this.boss===null&&t>=BOSS_AT)this.summonKing()
  while(this.swarm<SWARMS.length&&t>=SWARMS[this.swarm]){
   this.swarm++
   const n=10+this.swarm*4
   for(let i=0;i<n;i++)this.addFoe('imp',TAU*i/n,VIEW*.62)
   this.emit('swarm')
  }
  if(floor(t/75)>this.elites&&t<BOSS_AT){
   this.elites++
   const kinds=['ghoul','imp','boar','ghoul']
   this.addFoe(kinds[(this.elites-1)%kinds.length],this.random()*TAU,VIEW*.8,true)
  }
  // Face au roi, seules ses invocations rejoignent le combat.
  if(this.boss)return
  const wanted=min(CAP,round(5+t*.3+(t/60)**2*5))
  this.spawnT-=dt
  if(this.spawnT>0||this.foes.length>=wanted)return
  this.spawnT=.25
  const group=1+floor(this.random()*min(4,1+t/60))
  const kind=this.pick(roster(t)),a=this.random()*TAU
  for(let i=0;i<group&&this.foes.length<CAP;i++)this.addFoe(kind,a+(this.random()-.5)*.5,VIEW*(.95+this.random()*.15))
 }
 pick(weights){
  let total=0;for(const [,w] of weights)total+=w
  let r=this.random()*total
  for(const [k,w] of weights){if((r-=w)<0)return k}
  return weights[0][0]
 }
 addFoe(kind,angle,dist,elite=false){
  const m=this.time/60,f=FOES[kind],h=this.hero,grow=kind==='king'?1:1+.1*m+.03*m*m
  const hp=f.hp*grow*(elite?9:1)
  const foe={id:this.nextId++,kind,x:h.x+cos(angle)*dist,y:h.y+sin(angle)*dist,hp,maxHp:hp,
   r:f.r*(elite?1.6:1),speed:f.speed*(elite?.9:1),dmg:f.dmg*(elite?1.5:1),xp:f.xp,elite,
   vx:0,vy:0,flash:0,stun:0,phase:this.random()*TAU,charge:0,windup:0,chargeCd:2+this.random()*2,hitT:{}}
  this.foes.push(foe);return foe
 }
 summonKing(){
  const k=this.addFoe('king',-PI/2,VIEW*.7)
  k.summonT=4;k.slamT=3;this.boss=k
  this.emit('boss')
 }
 // ---- Ombres ----
 updateFoes(dt){
  const h=this.hero
  // Grille de voisinage : les ombres s'écartent un peu les unes des autres.
  const grid=new Map(),cell=24
  for(const f of this.foes){
   const key=floor(f.x/cell)+','+floor(f.y/cell)
   ;(grid.get(key)||grid.set(key,[]).get(key)).push(f)
  }
  for(const f of this.foes){
   f.flash=max(0,f.flash-dt);f.stun=max(0,f.stun-dt)
   for(const k in f.hitT)if((f.hitT[k]-=dt)<=0)delete f.hitT[k]
   let dx=h.x-f.x,dy=h.y-f.y,d=hypot(dx,dy)||1
   let speed=f.stun>0?0:f.speed,ux=dx/d,uy=dy/d
   if(f.kind==='bat'){
    // Vol en zigzag.
    const w=sin(this.time*5+f.phase)*.9,zx=ux-uy*w,zy=uy+ux*w,l=hypot(zx,zy)
    ux=zx/l;uy=zy/l
   }
   if(f.kind==='boar'&&f.stun<=0){
    f.chargeCd-=dt
    if(f.charge>0){f.charge-=dt;ux=f.cx;uy=f.cy;speed=f.speed*3.6}
    else if(f.windup>0){f.windup-=dt;speed=0;if(f.windup<=0){f.charge=.7;f.cx=ux;f.cy=uy;this.emit('charge',{x:f.x,y:f.y})}}
    else if(f.chargeCd<=0&&d<120){f.windup=.55;f.chargeCd=3.5;speed=0}
   }
   if(f.kind==='king')this.kingAct(f,dt,d)
   let px=0,py=0
   const cx=floor(f.x/cell),cy=floor(f.y/cell)
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const list=grid.get((cx+i)+','+(cy+j));if(!list)continue
    for(const o of list){
     if(o===f)continue
     const ox=f.x-o.x,oy=f.y-o.y,od=hypot(ox,oy),want=f.r+o.r
     if(od>0&&od<want){const push=(want-od)/od*.5;px+=ox*push;py+=oy*push}
    }
   }
   f.vx*=Math.exp(-dt*7);f.vy*=Math.exp(-dt*7)
   f.x+=(ux*speed+f.vx)*dt+px*min(1,dt*12);f.y+=(uy*speed+f.vy)*dt+py*min(1,dt*12)
   // Contact : le héros encaisse, l'ombre rebondit, puis le héros reste intouchable 0,5 s.
   if(d<f.r+h.r&&h.inv<=0){
    const dmg=max(1,round(f.dmg-this.armor))
    h.hp-=dmg;h.inv=.5
    if(f.kind!=='king'){f.vx-=ux*140;f.vy-=uy*140}
    this.emit('hurt',{dmg,x:h.x,y:h.y})
   }
   // Les ombres trop loin derrière réapparaissent devant (le héros ne les sème pas).
   if(d>VIEW*1.5&&f.kind!=='king'){
    const a=atan2(h.fy,h.fx)+(this.random()-.5)*1.6
    f.x=h.x+cos(a)*VIEW;f.y=h.y+sin(a)*VIEW
   }
  }
 }
 kingAct(k,dt,d){
  k.summonT-=dt;k.slamT-=dt
  if(k.summonT<=0){
   k.summonT=5.5
   for(let i=0;i<8;i++){const f=this.addFoe('imp',TAU*i/8,1);f.x=k.x+cos(TAU*i/8)*26;f.y=k.y+sin(TAU*i/8)*26}
   this.emit('summon',{x:k.x,y:k.y})
  }
  if(k.slamT<=0&&d<170){
   k.slamT=3.6
   this.slams.push({x:this.hero.x,y:this.hero.y,r:34,delay:.95,dmg:18,foe:true,age:0})
   this.emit('telegraph')
  }
 }
 // ---- Dégâts ----
 hit(f,dmg,kx=0,ky=0,source=''){
  if(f.hp<=0)return
  dmg=round(dmg*this.might)
  f.hp-=dmg;f.flash=.07
  if(f.kind!=='king'){f.vx+=kx;f.vy+=ky}
  this.emit('hit',{x:f.x,y:f.y,dmg,source,big:dmg>=30})
  if(f.hp<=0)this.kill(f)
 }
 kill(f){
  const i=this.foes.indexOf(f);if(i>=0)this.foes.splice(i,1)
  this.kills++
  this.emit('kill',{x:f.x,y:f.y,foe:f.kind,elite:f.elite})
  if(f.kind==='king'){
   this.state='dawn';this.boss=false;this.shake=1
   this.emit('victory',{x:f.x,y:f.y})
   return
  }
  if(f.elite)this.items.push({kind:'chest',x:f.x,y:f.y,pull:false,vx:0,vy:0})
  else{
   const r=this.random()
   if(r<.006)this.items.push({kind:'chicken',x:f.x,y:f.y,pull:false,vx:0,vy:0})
   else if(r<.009)this.items.push({kind:'horn',x:f.x,y:f.y,pull:false,vx:0,vy:0})
  }
  this.addGem(f.x,f.y,f.elite?f.xp*6:f.xp)
 }
 addGem(x,y,value){
  // Au-delà de 260 gemmes, la nouvelle rejoint la plus ancienne : le sol reste lisible.
  if(this.gems.length>=260){this.gems[0].value+=value;return}
  this.gems.push({x,y,value,pull:false,vx:0,vy:0})
 }
 // ---- Compétences ----
 ready(id,cd,dt){
  this.cool[id]=(this.cool[id]??.3)-dt
  if(this.cool[id]>0)return false
  this.cool[id]=cd*this.haste;return true
 }
 nearest(range){
  const h=this.hero;let best=null,bd=range
  for(const f of this.foes){const d=hypot(f.x-h.x,f.y-h.y);if(d<bd){bd=d;best=f}}
  return best
 }
 attack(dt){
  const h=this.hero,s=this.skills
  if(s.epee){
   const q=this.stats('epee')
   if(this.ready('epee',q.cd,dt)){
    // L'épée vise l'ombre la plus proche à portée, sinon droit devant.
    const t=this.nearest(q.r+24),dir=t?atan2(t.y-h.y,t.x-h.x):atan2(h.fy,h.fx)
    for(const a of q.back?[dir,dir+PI]:[dir])this.slash(a,q)
    this.emit('slash')
   }
  }
  if(s.haches){
   const q=this.stats('haches')
   this.axeAngle+=dt*3.3
   for(let i=0;i<q.n;i++){
    const a=this.axeAngle+TAU*i/q.n,ax=h.x+cos(a)*q.r,ay=h.y+sin(a)*q.r
    for(const f of [...this.foes])if(!f.hitT.axe&&hypot(f.x-ax,f.y-ay)<f.r+7){
     f.hitT.axe=.45;this.hit(f,q.dmg,cos(a+PI/2)*60,sin(a+PI/2)*60,'axe')
    }
   }
  }
  if(s.couteaux){
   const q=this.stats('couteaux')
   if(this.ready('couteaux',q.cd,dt)){
    const t=this.nearest(220),base=t?atan2(t.y-h.y,t.x-h.x):atan2(h.fy,h.fx)
    for(let i=0;i<q.n;i++){
     const a=base+(i-(q.n-1)/2)*.16
     this.shots.push({kind:'knife',x:h.x,y:h.y,vx:cos(a)*215,vy:sin(a)*215,life:.9,dmg:q.dmg,pierce:q.pierce,hit:new Set()})
    }
    this.emit('throw')
   }
  }
  if(s.cri){
   const q=this.stats('cri')
   if(this.ready('cri',q.cd,dt)){this.rings.push({x:h.x,y:h.y,r:0,max:q.r,dmg:q.dmg,stun:q.stun,hit:new Set(),age:0});this.emit('cry')}
  }
  if(s.marteau){
   const q=this.stats('marteau')
   if(this.ready('marteau',q.cd,dt)){
    const near=this.foes.filter(f=>hypot(f.x-h.x,f.y-h.y)<150)
    for(let i=0;i<q.n&&near.length;i++){
     const f=near.splice(floor(this.random()*near.length),1)[0]
     this.slams.push({x:f.x,y:f.y,r:q.r,delay:.45,dmg:q.dmg,foe:false,age:0})
    }
   }
  }
  if(s.bouclier){
   const q=this.stats('bouclier')
   this.auraT-=dt
   if(this.auraT<=0){
    this.auraT=q.tick
    for(const f of [...this.foes])if(hypot(f.x-h.x,f.y-h.y)<q.r+f.r){
     const d=hypot(f.x-h.x,f.y-h.y)||1
     this.hit(f,q.dmg,(f.x-h.x)/d*40,(f.y-h.y)/d*40,'aura')
    }
   }
  }
  if(s.javelot){
   const q=this.stats('javelot')
   if(this.ready('javelot',q.cd,dt)){
    const base=atan2(h.fy,h.fx)
    for(let i=0;i<q.n;i++){
     const a=base+(i-(q.n-1)/2)*.22
     this.shots.push({kind:'javelin',x:h.x,y:h.y,vx:cos(a)*265,vy:sin(a)*265,life:1.1,dmg:q.dmg,pierce:99,hit:new Set()})
    }
    this.emit('throw')
   }
  }
  if(s.fiole){
   const q=this.stats('fiole')
   if(this.ready('fiole',q.cd,dt)){
    const near=this.foes.filter(f=>hypot(f.x-h.x,f.y-h.y)<150)
    for(let i=0;i<q.n;i++){
     const f=near.length?near[floor(this.random()*near.length)]:null
     const a=this.random()*TAU,tx=f?f.x:h.x+cos(a)*60,ty=f?f.y:h.y+sin(a)*60
     this.shots.push({kind:'flask',x:h.x,y:h.y,sx:h.x,sy:h.y,tx,ty,age:0,flight:.5,q})
    }
    this.emit('throw')
   }
  }
 }
 slash(dir,q){
  const h=this.hero
  this.slashes.push({x:h.x,y:h.y,dir,r:q.r,arc:q.arc,age:0,life:.2})
  for(const f of [...this.foes]){
   const dx=f.x-h.x,dy=f.y-h.y,d=hypot(dx,dy)
   if(d>q.r+f.r)continue
   let off=atan2(dy,dx)-dir;off=atan2(sin(off),cos(off))
   if(abs(off)<=q.arc/2||d<h.r+f.r)this.hit(f,q.dmg,dx/(d||1)*90,dy/(d||1)*90,'sword')
  }
 }
 updateShots(dt){
  for(const s of this.slashes)s.age+=dt
  this.slashes=this.slashes.filter(s=>s.age<s.life)
  for(const s of this.shots){
   if(s.kind==='flask'){
    s.age+=dt
    if(s.age>=s.flight){
     s.done=true
     this.pools.push({x:s.tx,y:s.ty,r:s.q.r,dmg:s.q.dmg,life:s.q.life,age:0,t:0})
     this.emit('fire',{x:s.tx,y:s.ty})
    }
    continue
   }
   s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt
   if(s.life<=0){s.done=true;continue}
   for(const f of [...this.foes]){
    if(s.hit.has(f.id)||hypot(f.x-s.x,f.y-s.y)>f.r+3)continue
    s.hit.add(f.id);const l=hypot(s.vx,s.vy)
    this.hit(f,s.dmg,s.vx/l*50,s.vy/l*50,s.kind)
    if(--s.pierce<=0){s.done=true;break}
   }
  }
  this.shots=this.shots.filter(s=>!s.done)
  for(const g of this.rings){
   g.age+=dt;g.r=g.max*min(1,g.age/.35)
   for(const f of [...this.foes]){
    if(g.hit.has(f.id))continue
    const d=hypot(f.x-g.x,f.y-g.y)
    if(d<g.r+f.r){g.hit.add(f.id);f.stun=max(f.stun,g.stun);this.hit(f,g.dmg,(f.x-g.x)/(d||1)*160,(f.y-g.y)/(d||1)*160,'cry')}
   }
  }
  this.rings=this.rings.filter(g=>g.age<.5)
  for(const m of this.slams){
   m.age+=dt
   if(!m.done&&m.age>=m.delay){
    m.done=true;this.shake=max(this.shake,m.foe?.6:.3)
    this.emit('slam',{x:m.x,y:m.y,foe:m.foe})
    if(m.foe){
     const h=this.hero
     if(hypot(h.x-m.x,h.y-m.y)<m.r+h.r){const dmg=max(1,m.dmg-this.armor);h.hp-=dmg;h.inv=.4;this.emit('hurt',{dmg,x:h.x,y:h.y})}
    }else for(const f of [...this.foes]){
     const d=hypot(f.x-m.x,f.y-m.y)
     if(d<m.r+f.r)this.hit(f,m.dmg,(f.x-m.x)/(d||1)*120,(f.y-m.y)/(d||1)*120,'slam')
    }
   }
  }
  this.slams=this.slams.filter(m=>m.age<m.delay+.35)
  for(const p of this.pools){
   p.age+=dt;p.t-=dt
   if(p.t<=0){
    p.t=.4
    for(const f of [...this.foes])if(hypot(f.x-p.x,f.y-p.y)<p.r+f.r)this.hit(f,p.dmg,0,0,'fire')
   }
  }
  this.pools=this.pools.filter(p=>p.age<p.life)
 }
 // ---- Ramassage ----
 collect(dt){
  const h=this.hero,reach=this.reach
  // Aspiration : dès qu'une gemme ou un objet entre dans le rayon, il fait un petit saut en arrière
  // puis file vers le héros de plus en plus vite, jusqu'à être avalé.
  const suck=(g,grab)=>{
   const dx=h.x-g.x,dy=h.y-g.y,d=hypot(dx,dy),ux=dx/(d||1),uy=dy/(d||1)
   if(!g.pull&&d<reach){g.pull=true;g.vx=-ux*70;g.vy=-uy*70}
   if(!g.pull)return
   const toward=g.vx*ux+g.vy*uy,v=toward+dt*900
   g.vx=ux*v;g.vy=uy*v
   const stepLen=hypot(g.vx,g.vy)*dt
   if(v>0&&stepLen>=d-h.r){g.x=h.x;g.y=h.y}else{g.x+=g.vx*dt;g.y+=g.vy*dt}
   if(hypot(h.x-g.x,h.y-g.y)<h.r+grab)g.taken=true
  }
  for(const g of this.gems){suck(g,3);if(g.taken)this.gain(g.value)}
  this.gems=this.gems.filter(g=>!g.taken)
  for(const it of this.items){
   suck(it,7)
   if(!it.taken)continue
   if(it.kind==='chicken'){h.hp=min(h.maxHp,h.hp+30);this.emit('heal')}
   else if(it.kind==='horn'){for(const g of this.gems)g.pull=true;this.emit('horn')}
   else if(it.kind==='chest'){const up=this.upgrades()[0];if(up){this.apply(up);this.emit('chest',{up})}}
  }
  this.items=this.items.filter(i=>!i.taken)
 }
 gain(value){
  this.xp+=value;this.emit('gem',{value})
  while(this.xp>=need(this.level)){this.xp-=need(this.level);this.level++;this.pending++;this.emit('level',{level:this.level})}
 }
 // ---- Montée de niveau ----
 upgrades(){
  const list=[]
  const ownedSkills=Object.keys(this.skills).length,ownedPassives=Object.keys(this.passives).length
  for(const id in SKILLS){
   const l=this.skills[id]||0
   if(l<SKILLS[id].max&&(l||ownedSkills<SLOTS))list.push({type:'skill',id,level:l+1})
  }
  for(const id in PASSIVES){
   const l=this.passives[id]||0
   if(l<PASSIVES[id].max&&(l||ownedPassives<SLOTS))list.push({type:'passive',id,level:l+1})
  }
  for(let i=list.length-1;i>0;i--){const j=floor(this.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  return list
 }
 offer(){
  // Tant qu'une compétence peut s'ajouter ou monter, au moins une carte en propose une.
  const all=this.upgrades(),list=all.slice(0,3),skill=all.find(u=>u.type==='skill')
  if(skill&&!list.some(u=>u.type==='skill'))list[list.length-1]=skill
  if(!list.length)list.push({type:'heal',id:'poulet',level:1})
  this.choices=list;this.state='choose';this.emit('choose')
 }
 choose(i){
  if(this.state!=='choose'||!this.choices[i])return false
  this.apply(this.choices[i])
  this.choices=null;this.pending--;this.state='play'
  if(this.pending>0)this.offer()
  return true
 }
 apply(up){
  if(up.type==='skill')this.skills[up.id]=up.level
  else if(up.type==='passive'){
   this.passives[up.id]=up.level
   if(up.id==='vigueur'){this.hero.maxHp+=20;this.hero.hp=min(this.hero.maxHp,this.hero.hp+20)}
  }else this.hero.hp=min(this.hero.maxHp,this.hero.hp+30)
  this.emit('upgrade',{up})
 }
}
// Description d'une amélioration pour une carte.
function describe(up){
 if(up.type==='skill'){const s=SKILLS[up.id];return {name:s.name,level:up.level,text:s.text[up.level-1],isNew:up.level===1}}
 if(up.type==='passive'){const s=PASSIVES[up.id];return {name:s.name,level:up.level,text:s.text,isNew:up.level===1}}
 return {name:'Poulet rôti',level:0,text:'Rend 30 PV',isNew:false}
}

// ---------- Pixel art ----------
// Chaque sprite est une grille de lettres ; la palette donne la couleur, « . » est transparent.
const PAL={k:'#1a1430',s:'#f2b98a',S:'#c98a62',h:'#d4dced',H:'#8a96b5',r:'#d8413a',R:'#8e2433',
 b:'#7a4a2c',B:'#4a2d22',g:'#ffd23f',G:'#c8901c',w:'#fff6e0',c:'#3b6fd1',C:'#24407e',
 u:'#4b3a8c',U:'#2a1f57',v:'#7c63d6',y:'#ffe14a',z:'#ff4d6d',n:'#7fb069',N:'#46703f',
 a:'#a39074',A:'#6e5f4c',x:'#5a3d4c',X:'#2c1f2a',t:'#f1e8d0',e:'#8fe3ff',E:'#3a9fd6',
 f:'#ff8a2b',F:'#ffcf4a',o:'#8a97ab',O:'#55617a',l:'#3d8a4f',L:'#25603a',m:'#5fbf6a',
 p:'#b06a3a',P:'#7a4426',q:'#efe0b8',Q:'#bfa77c',i:'#c9473c',I:'#8c2a2a',j:'#ffeaa0',d:'#6dff9a',D:'#2fae5a'}
const ART={
 hero:[
  '.....rr.....',
  '....krrk....',
  '...khhhhk...',
  '..khhhhhhk..',
  '..kHhhkkhk..',
  '..kHsssksk..',
  '..kkSsssk...',
  '..kcrrrrrk..',
  '.kccrgrrrrk.',
  '.kCcrrrrrbk.',
  '.kCcRbgbRsk.',
  '..kCrrrrrk..',
  '..kkrrkrrk..',
  '...kBk.kBk..',
  '...kBk.kBk..',
  '...kkk.kkk..'],
 heroStep:[
  '..kBk...kBk.',
  '..kBk...kkk.',
  '..kkk.......'],
 imp:[
  'k........k',
  'kuk....kuk',
  '.kuukkuuk.',
  '.kuvvvvuk.',
  'kuyuuuuyuk',
  'kuuuuuuuuk',
  'kuuwuuwuuk',
  '.kuuuuuuk.',
  '..kUkkUk..'],
 bat:[
  'kk.........kk',
  'kuk..k.k..kuk',
  'kuuk.kuk.kuuk',
  'kuuukuyuykuuk',
  '.kuuuuuuuuuk.',
  '..kUkuuukUk..',
  '...k.kUk.k...'],
 ghoul:[
  '...kkkkk...',
  '..knnnnnk..',
  '.knNnnnNnk.',
  '.knzknkznk.',
  '.knnnnnnnk.',
  '..knwkwnk..',
  '.kaaAnAaak.',
  'kNkaaaaakNk',
  'kNkaAaAakNk',
  'knkaaaaaknk',
  '.k.kAaAk.k.',
  '...kakak...',
  '...kNkNk...',
  '...kk.kk...'],
 boar:[
  '..kk..........',
  '.kxxk.kkkkkk..',
  'kxxxxkxxxxxxk.',
  'kzxxxxxxxxxxxk',
  'kxxxxxxxxxxxxk',
  'ktkxxxXxxxxxXk',
  '.ktkxxxxxxxxk.',
  '..kXkXkk.kXkXk',
  '..kXk.k..kXk.k',
  '..kk......kk..'],
 king:[
  '....g...g...g....',
  '....gk.kgk.kg....',
  '....gggggggggk...',
  '....kGgGgGgGk....',
  '...kUUUUUUUUUk...',
  '..kUuuuuuuuuuUk..',
  '..kuuyyuuuyyuuk..',
  '..kuuuuuuuuuuuk..',
  '..kuuwuwuwuwuuk..',
  '.kUuuuuuuuuuuuUk.',
  'kUUkuuuvvvuuukUUk',
  'kUkkuuvvvvvuukkUk',
  'kUk.kuuvvvuuk.kUk',
  'kUk.kuuuuuuuk.kUk',
  'kk..kuuuuuuuk..kk',
  '....kUuuuuuUk....',
  '...kUUkuuukUUk...',
  '...kUk.kUk.kUk...',
  '...kk..kkk..kk...'],
 gem1:['..k..','.kek.','keEek','.kEk.','..k..'],
 gem3:['..k..','.kdk.','kdDdk','.kDk.','..k..'],
 gem9:['..k..','.kzk.','kzrzk','.krk.','..k..'],
 chicken:['..kkk..','.kpppk.','kppppPk','kpPPPPk','.kkkkt.','.....tk'],
 horn:['k......','tk.....','ttk..kk','.tttkgk','..ttggk','...kkk.'],
 chest:['.kkkkkkk.','kpgpppgpk','kkkkgkkkk','kpPpgpPpk','kpPpPpPpk','kkkkkkkkk'],
 axe:['.kkk.','khhhk','khHhk','.kbk.','..k..'],
 lamp:[
  '..kkk..',
  '.kGgGk.',
  'kjjjjjk',
  'kjFFFjk',
  'kjFfFjk',
  'kjjjjjk',
  '.kGgGk.',
  '..kBk..',
  '..kBk..',
  '..kBk..',
  '..kBk..',
  '..kBk..',
  '..kBk..',
  '..kBk..',
  '.kBBBk.',
  'kkkkkkk'],
 pine:[
  '.......k.......',
  '......klk......',
  '.....kllLk.....',
  '....klmllLk....',
  '.....klLLk.....',
  '....klmllLLk...',
  '...klmlllLLLk..',
  '....kllllLLk...',
  '...klmllllLLk..',
  '..klmllllllLLk.',
  '.klmlllllllLLLk',
  '..kkkkkPkkkkkk.',
  '......kPk......',
  '......kPk......',
  '.....kkkkk.....'],
 oak:[
  '....kkkkkk....',
  '..kkmmlllLkk..',
  '.kmmllllllLLk.',
  'kmllllmlllLLLk',
  'klllmllllLLLLk',
  'kllllllllLLLLk',
  '.kLllllLLLLLk.',
  '..kkLLkkLLkk..',
  '.....kPPk.....',
  '.....kPPk.....',
  '....kkkkkk....'],
 rock:['..kkk..','.kooOk.','koooOOk','kOoOOOk','.kkkkk.'],
 grave:['.kkk.','koook','koOok','kOooK'.replace('K','k'),'koOok','kkkkk'],
 house:[
  '.......kkkk.........',
  '......kiiiik........',
  '.....kiiiiiik.......',
  '....kiiiIiiiik......',
  '...kiiiiiiIiiik.....',
  '..kiiIiiiiiiiiik....',
  '.kiiiiiiiIiiiiiik...',
  'kkkkkkkkkkkkkkkkkk..',
  '.kqqqqqqqqqqqqqqk...',
  '.kqkkkqqqqqkkkkqk...',
  '.kqkjkqqqqqkPPkqk...',
  '.kqkkkqqqqqkPPkqk...',
  '.kqqqqqqqqqkPgkqk...',
  '.kQQQQQQQQQkPPkQk...',
  '.kkkkkkkkkkkkkkkk...']
}
const cache=new Map()
// Sprite prêt à dessiner ; tint : 'flash' (corps clair, contour gardé) ou 'elite' (contour doré).
function sprite(name,tint=''){
 const key=name+tint
 if(cache.has(key))return cache.get(key)
 const rows=ART[name],w=max(...rows.map(r=>r.length)),h=rows.length
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 const g=cv.getContext('2d')
 rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
  if(ch==='.')return
  g.fillStyle=tint==='flash'?(ch==='k'?PAL.k:'#f4eeff'):tint==='elite'&&ch==='k'?'#ffd23f':PAL[ch]||'#ff00ff'
  g.fillRect(x,y,1,1)
 }))
 cache.set(key,cv);return cv
}
function heroSprite(step){
 const key='hero'+step
 if(!ART[key]){
  ART[key]=step?[...ART.hero.slice(0,13),...ART.heroStep]:ART.hero
 }
 return sprite(key)
}
// Icônes des cartes d'amélioration, en pixels (9 × 9).
const ICONS={
 epee:['.......kk','......khk','.....khk.','....khk..','k..khk...','kgkhk....','.kgk.....','kbkgk....','kk..k....'],
 haches:['..kkk....','.khhhk...','khhHhk...','.khhhkk..','..k.kbk..','.....kbk.','......kbk','.......kk','.........'],
 couteaux:['......kk.','.....khk.','....khk..','...khk...','..kbk....','.kbk..kk.','.kk..khk.','....khk..','...kbk...'],
 cri:['...k.....','..kgk.k..','.kgggk.k.','kgggggk.k','kgggggk.k','.kgggk.k.','..kgk.k..','...k.....','.........'],
 marteau:['kkkkkk...','khhhhk...','khHHhk...','kkkbkk...','...kbk...','...kbk...','...kbk...','...kbk...','...kkk...'],
 bouclier:['.k.kkk.k.','kkhhhhhkk','.khhghhk.','khhgggghk','.khhghhk.','.khhhhhk.','..khhhk..','...khk...','....k....'],
 javelot:['........k','.......kh','......kh.','.....kb..','....kb...','...kb....','..kb.....','.kb......','kk.......'],
 fiole:['...kkk...','...kqk...','..kkqkk..','.kfffffk.','kfFfffffk','kffFfffk.','kfffffffk','.kfffffk.','..kkkkk..'],
 armure:['.kk...kk.','khhkkkhhk','khhhhhhhk','.khHhHhk.','.khhhhhk.','.khHhHhk.','.khhhhhk.','..kkkkk..','.........'],
 vigueur:['.kk...kk.','krrk.krrk','krrrkrrrk','krwrrrrrk','krrrrrrrk','.krrrrrk.','..krrrk..','...krk...','....k....'],
 bottes:['..kkk....','..kbk....','..kbk....','..kbk....','..kbbkk..','.kbbbbbk.','kBBBBBBk.','kkkkkkkk.','.........'],
 aimant:['kkk...kkk','krk...khk','krk...khk','krk...khk','krkkkkkhk','krrrrrrrk','.krrrrrk.','..kkkkk..','.........'],
 force:['...kkk...','..kssskk.','.kssssssk','kssSsSssk','kssssssk.','kSssssk..','.kSssk...','..kkk....','.........'],
 entrainement:['kkkkkkkkk','.kqqqqqk.','..kqqqk..','...kgk...','...kgk...','..kqgqk..','.kqgggqk.','kkkkkkkkk','.........'],
 regen:['...kkk...','...kdk...','.kkkdkkk.','.kdddddk.','.kkkdkkk.','...kdk...','...kkk...','.........','.........'],
 poulet:['..kkk....','.kpppk...','kppppPk..','kpPPPPk..','.kkkkt...','.....tk..','.........','.........','.........']
}
function icon(id){
 if(!ART['icon_'+id])ART['icon_'+id]=ICONS[id]||ICONS.poulet
 return sprite('icon_'+id)
}
// Couverture de la cartouche : le village la nuit, la lanterne, le héros et les ombres.
function cover(ctx,W,H,card){
 // Format portrait : le titre occupe le bas, la scène remonte.
 const tall=!card&&W<H*1.2,horizon=round(H*(tall?.3:.52))
 let seed=413;const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#120c2e');sky.addColorStop(1,'#2a2058')
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 for(let i=0;i<40;i++){ctx.fillStyle=i%5?'#ffffff55':'#ffe9a0';ctx.fillRect(round(r()*W),round(r()*H*.45),1,1)}
 ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(round(W*.86),round(H*.17),9,0,TAU);ctx.fill()
 ctx.fillStyle='#120c2e';ctx.beginPath();ctx.arc(round(W*.86)+4,round(H*.17)-2,8,0,TAU);ctx.fill()
 ctx.fillStyle='#1f3b2c';ctx.fillRect(0,horizon,W,H)
 ctx.fillStyle='#2c5a3a';for(let i=0;i<90;i++)ctx.fillRect(round(r()*W),round(horizon+r()*(H-horizon)),2,1)
 const cx=round(W*(card?.5:tall?.6:.62)),gy=round(H*(tall?.5:.78))
 const glow=ctx.createRadialGradient(cx,gy-22,2,cx,gy-22,70)
 glow.addColorStop(0,'#ffe9a0aa');glow.addColorStop(1,'#ffe9a000')
 ctx.fillStyle=glow;ctx.fillRect(0,0,W,H)
 ctx.imageSmoothingEnabled=false
 const put=(name,x,y,s=1,tint='')=>{const sp=sprite(name,tint);ctx.drawImage(sp,round(x-sp.width*s/2),round(y-sp.height*s),round(sp.width*s),round(sp.height*s))}
 put('house',cx-96,gy-14,1.4);put('pine',cx+70,gy-8,1.6);put('pine',cx-128,gy-2,1.3)
 put('lamp',cx,gy,1.6)
 put('hero',cx-40,gy+6,2)
 for(const [dx,dy,k,s] of [[48,10,'imp',2],[70,-2,'imp',1.6],[34,26,'bat',1.6],[-70,22,'imp',1.8],[94,22,'ghoul',1.6],[-8,-40,'bat',1.4]])put(k,cx+dx,gy+dy,s)
 ctx.strokeStyle='#fff6e0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx-40,gy-12,24,-1.1,.5);ctx.stroke()
 ctx.strokeStyle='#ffd23f';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx-40,gy-12,20,-1,.4);ctx.stroke()
}

window.Lantern={Night,FOES,SKILLS,PASSIVES,need,describe,BOSS_AT,CAP,cover}
if(typeof screenId==='undefined'||screenId!=='lanterne')return

// ---------- Écran de jeu ----------
const $=s=>document.querySelector(s),view=$('#night'),ctx=view.getContext('2d')
const touch=matchMedia('(pointer:coarse)').matches
const keys=new Set(),stick={x:0,y:0,id:null,ox:0,oy:0}
let game=null,active=false,muted=false,started=false,cam={x:0,y:24},parts=[],texts=[],last=performance.now()
let pick=0,pad={x:0,y:0},padOld=[],gemChain=0,gemT=0,banner=null
let record={time:0,kills:0,level:0,dawn:false}
try{record={...record,...JSON.parse(localStorage.getItem('lanternRecord')||'{}')}}catch{}
const clock=t=>String(floor(t/60)).padStart(2,'0')+':'+String(floor(t%60)).padStart(2,'0')

// ---- Son : petits synthés WebAudio, jamais plus de quelques voix par instant ----
let audio=null
function makeAudio(){
 const ac=new AudioContext(),out=ac.createGain();out.gain.value=.5;out.connect(ac.destination)
 const noise=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate),data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const busy={}
 function free(name,gap){const t=ac.currentTime;if((busy[name]||0)>t)return false;busy[name]=t+gap;return true}
 function tone(f,dur,type='square',vol=.12,slide=0,at=0){
  const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain()
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(max(30,f*slide),t+dur)
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur)
  o.connect(g).connect(out);o.start(t);o.stop(t+dur)
 }
 function hiss(dur,vol,freq,q=1,at=0){
  const t=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain()
  s.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=q
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur)
  s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+dur)
 }
 return {
  unlock(){if(ac.state!=='running')ac.resume()},
  mix(){out.gain.setTargetAtTime(muted||!active?0:.5,ac.currentTime,.03)},
  slash(){if(free('slash',.08))hiss(.12,.22,2600,.7)},
  hit(){if(free('hit',.045))tone(180+Math.random()*60,.06,'square',.05,.5)},
  kill(){if(free('kill',.05))hiss(.09,.1,700,1.2)},
  gem(n){if(free('gem',.03))tone(880*2**(min(n,12)/12),.07,'sine',.07)},
  level(){[523,659,784,1047].forEach((f,i)=>tone(f,.16,'triangle',.12,0,i*.07))},
  hurt(){if(free('hurt',.2)){tone(110,.18,'sawtooth',.14,.5);hiss(.1,.12,400)}},
  cry(){tone(220,.3,'sawtooth',.08,1.8);hiss(.25,.1,900,.5)},
  slam(){tone(70,.35,'sine',.3,.4);hiss(.3,.2,250,.6)},
  throw(){if(free('throw',.1))hiss(.06,.08,4200,2)},
  fire(){hiss(.4,.1,1200,.4)},
  boss(){tone(65,1.2,'sawtooth',.16,.6);tone(98,1.2,'sawtooth',.1,.6,.1)},
  swarm(){[330,311,294].forEach((f,i)=>tone(f,.22,'square',.07,0,i*.12))},
  pick(){tone(660,.12,'triangle',.1,1.5)},
  victory(){[392,523,659,784,1047].forEach((f,i)=>tone(f,.3,'triangle',.12,0,i*.12))},
  death(){tone(330,1,'triangle',.14,.25)}
 }
}
function sound(name,arg){if(audio&&!muted&&active)audio[name]?.(arg)}

// ---- Décor : tiré du hasard par parcelle, identique à chaque passage ----
const CHUNK=160,chunks=new Map()
const HOUSES=[[-118,-62],[104,-78],[-96,86],[128,58],[6,-128]]
function chunk(i,j){
 const key=i+','+j
 if(chunks.has(key))return chunks.get(key)
 let s=(Math.imul(i,73856093)^Math.imul(j,19349663)^0x5bd1e995)>>>0
 const r=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 const tall=[],flat=[]
 const n=floor(r()*3)
 for(let k=0;k<n;k++){const x=(i+r())*CHUNK,y=(j+r())*CHUNK;if(hypot(x,y)>175)tall.push({kind:r()<.6?'pine':'oak',x,y})}
 for(let k=0;k<2;k++)if(r()<.5){const x=(i+r())*CHUNK,y=(j+r())*CHUNK;if(hypot(x,y)>150)flat.push({kind:r()<.75?'rock':'grave',x,y})}
 for(let k=0;k<7;k++)flat.push({kind:'flower',x:(i+r())*CHUNK,y:(j+r())*CHUNK,col:['#ffe14a','#ff8fb1','#c9b6ff','#fff6e0'][floor(r()*4)]})
 const c={tall,flat};chunks.set(key,c);return c
}
let grass=null
function grassTile(){
 const cv=document.createElement('canvas');cv.width=cv.height=64
 const g=cv.getContext('2d');g.fillStyle='#2f5a3c';g.fillRect(0,0,64,64)
 let s=99;const r=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<70;i++){g.fillStyle=['#36654a','#29503a','#3d7050'][i%3];g.fillRect(floor(r()*64),floor(r()*64),2,1)}
 for(let i=0;i<14;i++){const x=floor(r()*64),y=floor(r()*64);g.fillStyle='#4a8258';g.fillRect(x,y,1,2);g.fillRect(x+2,y+1,1,2)}
 return g.createPattern(cv,'repeat')
}
// ---- Lumière : la nuit recouvre tout, sauf autour du héros, de la lanterne et du feu ----
const dark=document.createElement('canvas'),dg=dark.getContext('2d')
let glowSprite=null
function glow(){
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const g=cv.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64)
 gr.addColorStop(0,'#000f');gr.addColorStop(.55,'#000c');gr.addColorStop(1,'#0000')
 g.fillStyle=gr;g.fillRect(0,0,128,128);return cv
}

let W=480,H=270
function resize(){
 // Zoom entier : chaque pixel du jeu couvre le même nombre de pixels d'écran, sans vaciller.
 const r=view.getBoundingClientRect(),scale=max(1,round(r.height/(r.height<520?170:205)))
 H=max(1,ceil(r.height/scale));W=max(1,ceil(r.width/scale))
 view.width=W;view.height=H;dark.width=W;dark.height=H
 ctx.imageSmoothingEnabled=false
}
new ResizeObserver(resize).observe(view)

function burst(x,y,n,cols,speed=60,life=.5,size=1){
 for(let i=0;i<n&&parts.length<500;i++){
  const a=Math.random()*TAU,v=speed*(.3+Math.random()*.7)
  parts.push({x,y,vx:cos(a)*v,vy:sin(a)*v-20,life:life*(.6+Math.random()*.4),col:cols[i%cols.length],size})
 }
}
function float(x,y,text,col,big=false){
 if(texts.length>34)texts.shift()
 texts.push({x,y,text,col,big,age:0})
}
function call(text,sub=''){banner={text,sub,age:0};$('#call b').textContent=text;$('#call span').textContent=sub;$('#call').hidden=false}

// ---- Événements de la simulation → effets, sons, textes ----
function react(e){
 switch(e.kind){
  case 'hit':
   sound('hit')
   if(e.big||Math.random()<.35)float(e.x,e.y-10,String(e.dmg),e.big?'#ffd23f':'#fff6e0',e.big)
   break
  case 'kill':
   sound('kill')
   burst(e.x,e.y-4,e.foe==='king'?60:e.elite?22:8,e.foe==='ghoul'?['#7fb069','#46703f','#2a1f57']:['#7c63d6','#4b3a8c','#2a1f57','#ffe14a'],e.foe==='king'?140:55)
   break
  case 'slash':sound('slash');break
  case 'throw':sound('throw');break
  case 'cry':sound('cry');break
  case 'fire':sound('fire');burst(e.x,e.y,10,['#ff8a2b','#ffcf4a'],50);break
  case 'slam':
   sound('slam');burst(e.x,e.y,e.foe?26:16,e.foe?['#7c63d6','#2a1f57']:['#bfa77c','#8a97ab','#fff6e0'],90)
   break
  case 'hurt':sound('hurt');float(e.x,e.y-18,'-'+e.dmg,'#ff4d6d');break
  case 'gem':
   gemChain=gemT>0?gemChain+1:0;gemT=.35;sound('gem',gemChain);break
  case 'level':break
  case 'choose':openChoice();break
  case 'heal':sound('pick');float(game.hero.x,game.hero.y-20,'+30 PV','#6dff9a');break
  case 'horn':sound('pick');call('COR D’APPEL','Toutes les gemmes accourent');break
  case 'chest':{sound('level');const d=describe(e.up);call('COFFRE !',d.name+(d.level?' · NIV '+d.level:''));break}
  case 'swarm':sound('swarm');call('NUÉE !','Les ombres t’encerclent');break
  case 'boss':sound('boss');call('LE ROI DES OMBRES','Vaincs-le avant l’aube');break
  case 'summon':burst(e.x,e.y,14,['#7c63d6','#2a1f57'],70);break
  case 'telegraph':break
  case 'charge':burst(e.x,e.y,5,['#bfa77c'],40);break
  case 'victory':sound('victory');burst(e.x,e.y,70,['#ffe14a','#fff6e0','#ff8a2b'],160,1);break
  case 'death':sound('death');break
 }
}

// ---- Dessin ----
function put(cv,x,y,flip=false,s=1){
 const w=cv.width*s,h=cv.height*s
 if(flip){ctx.save();ctx.translate(round(x),round(y-h));ctx.scale(-1,1);ctx.drawImage(cv,round(-w/2),0,w,h);ctx.restore()}
 else ctx.drawImage(cv,round(x-w/2),round(y-h),w,h)
}
function shadow(x,y,w){ctx.fillStyle='#0b0a1e66';ctx.beginPath();ctx.ellipse(round(x),round(y),w,max(1,w*.35),0,0,TAU);ctx.fill()}
function draw(dt){
 const g=game,h=g.hero,t=performance.now()/1000
 // La caméra reste sur le héros au pixel près : il ne tremble pas quand les images arrivent irrégulièrement.
 cam.x=round(h.x);cam.y=round(h.y)
 const sh=g.shake*4,ox=round(W/2)-cam.x+round((Math.random()-.5)*sh),oy=round(H/2)-cam.y+round((Math.random()-.5)*sh)
 grass??=grassTile()
 ctx.save();ctx.translate(ox,oy)
 ctx.fillStyle=grass;ctx.fillRect(-ox,-oy,W,H)
 // Place du village : terre battue et pavés autour de la lanterne.
 ctx.fillStyle='#6b5a3e';ctx.beginPath();ctx.ellipse(0,0,64,46,0,0,TAU);ctx.fill()
 ctx.fillStyle='#7d6a49';ctx.beginPath();ctx.ellipse(0,0,56,40,0,0,TAU);ctx.fill()
 for(let i=0;i<18;i++){const a=i*TAU/18;ctx.fillStyle='#8f7b57';ctx.fillRect(round(cos(a)*44)-2,round(sin(a)*31)-1,4,2)}
 const x0=floor((cam.x-W/2)/CHUNK)-1,x1=floor((cam.x+W/2)/CHUNK)+1,y0=floor((cam.y-H/2)/CHUNK)-1,y1=floor((cam.y+H/2)/CHUNK)+1
 const tall=[]
 for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
  const c=chunk(i,j)
  for(const d of c.flat){
   if(d.kind==='flower'){ctx.fillStyle=d.col;ctx.fillRect(round(d.x),round(d.y),1,1);ctx.fillStyle='#4a8258';ctx.fillRect(round(d.x),round(d.y)+1,1,1)}
   else put(sprite(d.kind),d.x,d.y)
  }
  for(const d of c.tall)tall.push({y:d.y,draw:()=>{shadow(d.x,d.y-1,d.kind==='pine'?7:8);put(sprite(d.kind),d.x,d.y)}})
 }
 for(const [x,y] of HOUSES)tall.push({y,draw:()=>{shadow(x,y-1,12);put(sprite('house'),x,y)}})
 tall.push({y:0,draw:()=>{shadow(0,0,6);put(sprite('lamp'),0,1)}})
 // Au sol : flaques de feu, aura, cercles d'impact, gemmes et objets.
 // Flaques de feu : un sol rougeoyant et des flammes qui montent puis s'éteignent.
 for(const p of g.pools){
  const k=min(1,(p.life-p.age)*2)
  ctx.globalAlpha=k
  ctx.fillStyle='#ff4d1a40';ctx.beginPath();ctx.ellipse(round(p.x),round(p.y),p.r,p.r*.6,0,0,TAU);ctx.fill()
  ctx.fillStyle='#ffcf4a33';ctx.beginPath();ctx.ellipse(round(p.x),round(p.y),p.r*.6,p.r*.36,0,0,TAU);ctx.fill()
  for(let i=0;i<12;i++){
   const a=i*2.4,rr=p.r*((i*37)%10)/11,lift=(t*1.6+i*.37)%1
   const x=round(p.x+cos(a)*rr),y=round(p.y+sin(a)*rr*.6-lift*9),hgt=round(5*(1-lift))+1
   ctx.fillStyle=lift<.4?'#fff1a8':lift<.7?'#ffcf4a':'#ff8a2b'
   ctx.fillRect(x,y-hgt,2,hgt)
  }
  ctx.globalAlpha=1
 }
 if(g.skills.bouclier){
  const q=SKILLS.bouclier.stats(g.skills.bouclier)
  ctx.fillStyle='#d4dced55'
  for(let i=0;i<12;i++){const a=i*TAU/12+t*.8;ctx.fillRect(round(h.x+cos(a)*q.r)-1,round(h.y-5+sin(a)*q.r*.7)-1,2,2)}
 }
 for(const m of g.slams){
  if(m.done){
   const k=(m.age-m.delay)/.35
   ctx.strokeStyle=m.foe?'#7c63d6':'#fff6e0';ctx.globalAlpha=1-k;ctx.lineWidth=2
   ctx.beginPath();ctx.ellipse(round(m.x),round(m.y),m.r*(1+k*.4),m.r*.6*(1+k*.4),0,0,TAU);ctx.stroke()
   ctx.globalAlpha=1;ctx.lineWidth=1
  }else{
   const k=m.age/m.delay
   ctx.fillStyle=m.foe?'#ff4d6d33':'#ffd23f22';ctx.beginPath();ctx.ellipse(round(m.x),round(m.y),m.r*k,m.r*.6*k,0,0,TAU);ctx.fill()
   ctx.strokeStyle=m.foe?'#ff4d6d':'#ffd23f';ctx.beginPath();ctx.ellipse(round(m.x),round(m.y),m.r,m.r*.6,0,0,TAU);ctx.stroke()
  }
 }
 for(const gm of g.gems)put(sprite(gm.value>=9?'gem9':gm.value>=3?'gem3':'gem1'),gm.x,gm.y+2+round(sin(t*4+gm.x)*.8))
 for(const it of g.items){shadow(it.x,it.y,4);put(sprite(it.kind),it.x,it.y-round(abs(sin(t*3))*2))}
 // Debout, triés par profondeur : décor, ombres, héros.
 for(const f of g.foes){
  const flip=f.x>h.x,name=f.kind,s=f.kind==='king'?2:f.elite?1.6:1
  const bob=f.kind==='bat'?round(sin(t*14+f.phase)*2)-6:round(abs(sin(t*8+f.phase)))
  // Le roi encaisse sans cesse : son éclat ne dure qu'une image sur trois pour rester lisible.
  const lit=f.flash>0&&g.state==='play'&&(f.kind!=='king'||floor(t*20)%3===0)
  tall.push({y:f.y,draw:()=>{
   shadow(f.x,f.y,f.r*.9)
   if(f.windup>0&&floor(t*16)%2)put(sprite(name,'flash'),f.x,f.y-bob,flip,s)
   else put(sprite(name,lit?'flash':f.elite?'elite':''),f.x,f.y-bob,flip,s)
   if(f.stun>0){ctx.fillStyle='#ffe14a';ctx.fillRect(round(f.x+cos(t*9)*5),round(f.y-sprite(name).height*s-3),1,1)}
  }})
 }
 const step=h.moving&&floor(t*8)%2,blink=h.inv>0&&floor(t*20)%2
 tall.sort((a,b)=>a.y-b.y)
 for(const d of tall)d.draw()
 // Le héros passe devant la horde pour rester lisible ; touché, il clignote sans disparaître.
 shadow(h.x,h.y,6);ctx.globalAlpha=blink?.35:1;put(heroSprite(step?1:0),h.x,h.y,h.fx<0);ctx.globalAlpha=1
 // Haches, couteaux, javelots, fioles.
 if(g.skills.haches){
  const q=SKILLS.haches.stats(g.skills.haches)
  for(let i=0;i<q.n;i++){
   const a=g.axeAngle+TAU*i/q.n,ax=h.x+cos(a)*q.r,ay=h.y+sin(a)*q.r
   // Une traînée claire suit chaque hache.
   ctx.strokeStyle='#d4dced44';ctx.lineWidth=3;ctx.beginPath();ctx.arc(round(h.x),round(h.y-6),q.r,a-.55,a);ctx.stroke();ctx.lineWidth=1
   ctx.save();ctx.translate(round(ax),round(ay-6));ctx.rotate(g.axeAngle*4+i);ctx.drawImage(sprite('axe'),-5,-5,10,10);ctx.restore()
  }
 }
 for(const s of g.shots){
  if(s.kind==='flask'){
   const k=s.age/s.flight,x=s.sx+(s.tx-s.sx)*k,y=s.sy+(s.ty-s.sy)*k-sin(k*PI)*30
   ctx.fillStyle='#ff8a2b';ctx.fillRect(round(x)-1,round(y)-8,3,3);ctx.fillStyle='#efe0b8';ctx.fillRect(round(x),round(y)-9,1,1)
   continue
  }
  const l=hypot(s.vx,s.vy),ux=s.vx/l,uy=s.vy/l,len=s.kind==='javelin'?12:5
  ctx.strokeStyle=s.kind==='javelin'?'#b06a3a':'#d4dced';ctx.lineWidth=s.kind==='javelin'?2:1
  ctx.beginPath();ctx.moveTo(round(s.x-ux*len),round(s.y-6-uy*len));ctx.lineTo(round(s.x),round(s.y-6));ctx.stroke()
  ctx.fillStyle='#fff6e0';ctx.fillRect(round(s.x),round(s.y-6),1,1)
 }
 ctx.lineWidth=1
 // Coups d'épée : un arc blanc et or qui s'efface.
 for(const s of g.slashes){
  const k=s.age/s.life
  ctx.globalAlpha=1-k
  for(const [w,col,dr] of [[4,'#fff6e0',0],[2,'#ffd23f',-4]]){
   ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath()
   ctx.arc(round(s.x),round(s.y-6),s.r*(.7+.3*k)+dr,s.dir-s.arc/2*(.4+.6*k),s.dir+s.arc/2*(.4+.6*k));ctx.stroke()
  }
  ctx.globalAlpha=1
 }
 ctx.lineWidth=1
 for(const r of g.rings){
  ctx.globalAlpha=1-r.age/.5;ctx.strokeStyle='#ffe14a';ctx.lineWidth=2
  ctx.beginPath();ctx.ellipse(round(r.x),round(r.y-4),r.r,r.r*.7,0,0,TAU);ctx.stroke()
  ctx.globalAlpha=1;ctx.lineWidth=1
 }
 for(const p of parts){
  p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=120*dt;p.vx*=.96
  if(p.life>0){ctx.fillStyle=p.col;ctx.fillRect(round(p.x),round(p.y),p.size,p.size)}
 }
 parts=parts.filter(p=>p.life>0)
 ctx.font='8px pixel';ctx.textAlign='center'
 for(const q of texts){
  q.age+=dt
  const y=round(q.y-q.age*18)
  ctx.fillStyle='#1a1430';ctx.fillText(q.text,round(q.x)+1,y+1)
  ctx.fillStyle=q.col;ctx.fillText(q.text,round(q.x),y)
 }
 texts=texts.filter(q=>q.age<.7)
 // Barre de vie sous le héros.
 const hw=18,hx=round(h.x-hw/2),hy=round(h.y+4)
 ctx.fillStyle='#1a1430';ctx.fillRect(hx-1,hy-1,hw+2,4)
 ctx.fillStyle='#8e2433';ctx.fillRect(hx,hy,hw,2)
 ctx.fillStyle=h.hp/h.maxHp<.3?'#ff4d6d':'#6dff9a';ctx.fillRect(hx,hy,round(hw*h.hp/h.maxHp),2)
 ctx.restore()
 // Nuit : un voile bleu nuit percé par les lumières (il s'efface à l'aube).
 glowSprite??=glow()
 const night=.62*(1-g.dawn)
 if(night>.01){
  dg.globalCompositeOperation='source-over';dg.clearRect(0,0,W,H)
  dg.fillStyle=`rgba(10,8,38,${night})`;dg.fillRect(0,0,W,H)
  dg.globalCompositeOperation='destination-out'
  const light=(x,y,r)=>dg.drawImage(glowSprite,round(x+ox-r),round(y+oy-r),r*2,r*2)
  light(h.x,h.y-6,92)
  light(0,-14,118+4*sin(t*7)+3*sin(t*13))
  for(const p of g.pools)light(p.x,p.y,34)
  for(const m of g.slams)if(m.done)light(m.x,m.y,40)
  for(const gm of g.gems)if(gm.value>=3)light(gm.x,gm.y,10)
  ctx.drawImage(dark,0,0)
 }
 if(g.dawn>0){ctx.fillStyle=`rgba(255,190,120,${.18*g.dawn})`;ctx.fillRect(0,0,W,H)}
 // Flèche vers le roi quand il est hors champ.
 if(g.boss){
  const dx=g.boss.x-cam.x,dy=g.boss.y-cam.y
  if(abs(dx)>W/2-10||abs(dy)>H/2-10){
   const a=atan2(dy,dx),r=min(W,H)/2-14
   ctx.save();ctx.translate(round(W/2+cos(a)*r),round(H/2+sin(a)*r));ctx.rotate(a)
   ctx.fillStyle='#ff4d6d';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,-5);ctx.lineTo(-4,5);ctx.fill();ctx.restore()
  }
 }
}

// ---- Interface ----
function hud(dt){
 const g=game
 $('#xp i').style.width=(100*g.xp/need(g.level)).toFixed(1)+'%'
 $('#lvl').textContent='NIV '+g.level
 $('#clock').textContent=clock(g.time)
 $('#kills').textContent=g.kills.toLocaleString('fr-FR')
 $('#boss').hidden=!g.boss
 if(g.boss)$('#boss i').style.width=(100*max(0,g.boss.hp)/g.boss.maxHp).toFixed(1)+'%'
 if(banner){banner.age+=dt;if(banner.age>2.2){banner=null;$('#call').hidden=true}}
}
function owned(){
 const g=game,list=$('#owned');list.replaceChildren()
 for(const [id,l] of [...Object.entries(g.skills),...Object.entries(g.passives)]){
  const span=document.createElement('span'),cv=document.createElement('canvas')
  cv.width=cv.height=9;cv.getContext('2d').drawImage(icon(id),0,0)
  span.append(cv,String(l));span.title=(SKILLS[id]||PASSIVES[id]).name+' · niveau '+l;list.append(span)
 }
}
function openChoice(){
 const g=game
 pick=0
 const cards=$('#cards');cards.replaceChildren()
 g.choices.forEach((up,i)=>{
  const d=describe(up),b=document.createElement('button'),cv=document.createElement('canvas')
  cv.width=cv.height=9;cv.getContext('2d').drawImage(icon(up.type==='heal'?'poulet':up.id),0,0)
  const title=document.createElement('b');title.textContent=d.name
  const lvl=document.createElement('small');lvl.textContent=d.isNew?'NOUVEAU':d.level?'NIVEAU '+d.level:''
  const text=document.createElement('span');text.textContent=d.text
  b.append(cv,title,lvl,text);b.onclick=()=>choose(i);b.onpointerenter=()=>focusCard(i,false)
  cards.append(b)
 })
 $('#levelup h2').textContent='NIVEAU '+g.level+' !'
 owned();$('#levelup').hidden=false;focusCard(0,false)
 sound('level');MenuSound.play('open')
}
function focusCard(i,withSound=true){
 const buttons=[...document.querySelectorAll('#cards button')]
 if(!buttons.length)return
 const next=(i+buttons.length)%buttons.length
 if(withSound&&next!==pick)MenuSound.play('vehicle',i-pick)
 pick=next;buttons.forEach((b,j)=>b.classList.toggle('on',j===pick))
}
function choose(i){
 if(!game||game.state!=='choose')return
 if(game.choose(i))MenuSound.play('confirm')
 if(game.state==='play')$('#levelup').hidden=true
}
function panel(title,text,button,again=false){
 $('#panel h1').textContent=title;$('#panel p').textContent=text
 $('#go').textContent=button;$('#again').hidden=!again;$('#panel').hidden=false
 $('#owned-pause').replaceChildren()
}
// Compétences et bonus du gardien, en toutes lettres, pour la pause et la fin de nuit.
function build(){
 $('#owned-pause').replaceChildren(...[...Object.entries(game.skills),...Object.entries(game.passives)].map(([id,l])=>{
  const s=document.createElement('span');s.textContent=(SKILLS[id]||PASSIVES[id]).name+' '+l;return s}))
}
function intro(){
 const best=record.time?'Record : '+clock(record.time)+' · '+record.kills.toLocaleString('fr-FR')+' ombres'+(record.dawn?' · aube atteinte':''):''
 panel('GARDIENS DE LA LANTERNE',(touch?'Glisse le doigt pour te déplacer.':'ZQSD, WASD ou flèches pour te déplacer.')+' Tes armes frappent seules. Ramasse les gemmes, choisis tes améliorations et tiens jusqu’au Roi des Ombres. '+best,'JOUER')
}
function start(){
 game=new Night((Date.now()>>>0)||1);cam={x:0,y:24};parts=[];texts=[];banner=null
 $('#call').hidden=true;$('#levelup').hidden=true;started=true
 resume()
}
function resume(){
 active=true;$('#panel').hidden=true;$('#pause').hidden=false;$('#hud').hidden=false
 if(!muted&&window.AudioContext){audio??=makeAudio();audio.unlock()}
 audio?.mix();keys.clear()
}
function pause(){
 if(!active||!game||game.state==='dead'||game.state==='dawn')return
 active=false;audio?.mix();MenuSound.pause(true)
 panel('PAUSE',(touch?'Glisse le doigt pour te déplacer. ':'ZQSD, WASD ou flèches pour te déplacer. ')+'Près de la lanterne, tu reprends 2 PV par seconde.','REPRENDRE',true)
 build()
}
function finish(){
 const g=game,won=g.state==='dawn'
 const better=g.time>record.time||(g.time===record.time&&g.kills>record.kills)||(won&&!record.dawn)
 if(better){record={time:round(g.time),kills:g.kills,level:g.level,dawn:won||record.dawn};try{localStorage.setItem('lanternRecord',JSON.stringify(record))}catch{}}
 active=false;audio?.mix()
 panel(won?'L’AUBE SE LÈVE !':'LA LANTERNE S’ÉTEINT',
  `${clock(g.time)} tenues · ${g.kills.toLocaleString('fr-FR')} ombres vaincues · niveau ${g.level}.`+(better?' Nouveau record !':''),'REJOUER')
 build()
 $('#pause').hidden=true
}
$('#go').onclick=()=>{
 if(!started||game.state==='dead'||game.state==='dawn'){MenuSound.play('confirm');start()}
 else{MenuSound.pause(false);resume()}
}
$('#again').onclick=()=>{MenuSound.play('confirm');start()}
$('#pause').onclick=()=>active?pause():$('#go').click()
$('#sound').onclick=()=>{
 muted=!muted;MenuSound.setMuted(muted)
 $('#sound').setAttribute('aria-pressed',String(!muted))
 if(!muted&&active&&window.AudioContext){audio??=makeAudio();audio.unlock()}
 audio?.mix()
}
const MOVE={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]}
onkeydown=e=>{
 if(game?.state==='choose'&&active){
  const n={Digit1:0,Digit2:1,Digit3:2,Numpad1:0,Numpad2:1,Numpad3:2}[e.code]
  if(n!==undefined){e.preventDefault();choose(n);return}
  if(['ArrowLeft','KeyA','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();focusCard(pick-1);return}
  if(['ArrowRight','KeyD','ArrowDown','KeyS'].includes(e.code)){e.preventDefault();focusCard(pick+1);return}
  if(e.code==='Enter'||e.code==='Space'){e.preventDefault();choose(pick);return}
 }
 if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(active)pause();else if(started&&game.state!=='dead'&&game.state!=='dawn')$('#go').click();return}
 if(MOVE[e.code]){e.preventDefault();keys.add(e.code)}
 if(e.code==='Enter'&&!active&&!e.target.closest?.('button,a')){e.preventDefault();$('#go').click()}
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>pause()
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
// Doigt : un stick virtuel apparaît là où le doigt se pose.
view.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'||stick.id!==null)return
 stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.x=stick.y=0
 view.setPointerCapture(e.pointerId)
 const s=$('#stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';$('#stick i').style.transform=''
})
view.addEventListener('pointermove',e=>{
 if(e.pointerId!==stick.id)return
 const dx=e.clientX-stick.ox,dy=e.clientY-stick.oy,d=hypot(dx,dy),k=min(1,d/42)/(d||1)
 stick.x=dx*k;stick.y=dy*k
 $('#stick i').style.transform=`translate(${round(stick.x*30)}px,${round(stick.y*30)}px)`
})
const release=e=>{if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;$('#stick').hidden=true}}
view.addEventListener('pointerup',release);view.addEventListener('pointercancel',release)
function readPad(){
 const p=[...(navigator.getGamepads?.()||[])].find(Boolean)
 if(!p){pad={x:0,y:0};return}
 const dz=v=>abs(v)<.2?0:v,b=i=>!!p.buttons[i]?.pressed,pressed=i=>b(i)&&!padOld[i]
 pad={x:dz(p.axes[0]||0)+(b(15)?1:0)-(b(14)?1:0),y:dz(p.axes[1]||0)+(b(13)?1:0)-(b(12)?1:0)}
 if(game?.state==='choose'&&active){
  if(pressed(14)||pressed(12))focusCard(pick-1)
  if(pressed(15)||pressed(13))focusCard(pick+1)
  if(pressed(0))choose(pick)
 }else if(pressed(0)&&!active)$('#go').click()
 if(pressed(9))active?pause():$('#go').click()
 padOld=p.buttons.map(x=>x.pressed)
}
function input(){
 let x=stick.x+pad.x,y=stick.y+pad.y
 for(const k of keys){x+=MOVE[k][0];y+=MOVE[k][1]}
 const l=hypot(x,y);return l>1?{x:x/l,y:y/l}:{x,y}
}
function frame(now){
 const dt=min(.1,(now-last)/1000);last=now
 readPad()
 if(game){
  if(active&&game.state==='play'){
   game.step(dt,input());gemT-=dt
   for(const e of game.events.splice(0))react(e)
   if(game.state==='dead'||game.state==='dawn')setTimeout(finish,game.state==='dawn'?1800:900)
  }
  if(game.state==='dawn')game.dawn=min(1,game.dawn+dt*.6)
  for(const e of game.events.splice(0))react(e)
  draw(active||game.state==='dawn'||game.state==='dead'?dt:0)
  hud(dt)
 }else drawTitle(now/1000)
 requestAnimationFrame(frame)
}
// Écran titre : le village tourne doucement autour de la lanterne.
const demo=new Night(5)
function drawTitle(t){
 const saved=game;game=demo
 demo.hero.x=cos(t*.2)*30;demo.hero.y=24+sin(t*.2)*20
 draw(1/60);game=saved
}
intro()
requestAnimationFrame(frame)
})()
