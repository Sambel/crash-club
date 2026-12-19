(() => {
  const TAU = Math.PI * 2;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const types = ["car", "taxi", "car", "van", "sport", "car", "truck", "car", "van"];
  const colors = ["#30c4cf", "#efece4", "#8261c9", "#ff9141", "#588bea", "#55bd86", "#ffe4be", "#df6587"];
  const sizes = {rally:[37,23],rod:[48,27],cross:[38,14],chop:[49,16],police:[44,23],car:[44,23], taxi:[44,23], sport:[44,23], van:[50,23], truck:[62,25], moto:[34,14], bus:[66,25]};
  const VEHICLES = {
    sport: {
      id:'sport', name:'GT TURBO', badge:'ÉQUILIBRÉ', color:'#ff323f', accent:'#ff5864',
      stats:{vit:82, poids:55, agil:76},
      mass:1.65, startSpeed:88, accel:178, drag:0.044, maxSpeed:1240, nitroMax:1410, nitroAdd:158,
      steerRate:6, steerBack:9, headingBase:0.38, headingSlide:0.45, latFactor:0.36, latSlide:0.10,
      driftThresh:0.48, riskSpeed:720, riskMult:1.0, lean:0, wheelie:0,
      jumpVz:270, airCap:955, airSteer:545, airReach:350, airSpin:1.0,
      blastRadius:164, blastPower:1.0, shockRadius:179, propRadius:158, selfVz:395,
      patrolSlow:0.95, patrolPush:64, patrolBounce:112, pinRate:1.0,
      shotSlow:0.74, hitWidth:14, dodgeBonus:25000,
      rpmScale:1.0, gearStep:175, filterBase:270
    },
    moto: {
      id:'moto', name:'SUPERBIKE', badge:'580 KM/H · AGILE', color:'#16d7f5', accent:'#44f3ff',
      stats:{vit:100, poids:24, agil:100},
      mass:0.78, startSpeed:135, accel:238, drag:0.036, maxSpeed:1450, nitroMax:1620, nitroAdd:215,
      steerRate:11.5, steerBack:14, headingBase:0.48, headingSlide:0.34, latFactor:0.48, latSlide:0.07,
      driftThresh:0.62, riskSpeed:880, riskMult:1.15, lean:-0.52, wheelie:0.24,
      jumpVz:375, airCap:1120, airSteer:740, airReach:440, airSpin:1.55,
      blastRadius:171, blastPower:1.08, shockRadius:186, propRadius:170, selfVz:470,
      patrolSlow:0.92, patrolPush:92, patrolBounce:96, pinRate:1.15,
      shotSlow:0.66, hitWidth:11, dodgeBonus:35000,
      rpmScale:1.82, gearStep:155, filterBase:460
    },
    bus: {
      id:'bus', name:'MEGA BUS', badge:'BÉLIER · MÉGA BLAST', color:'#ffb31b', accent:'#ffd747',
      stats:{vit:66, poids:100, agil:44},
      mass:4.8, startSpeed:64, accel:146, drag:0.052, maxSpeed:1090, nitroMax:1290, nitroAdd:190,
      steerRate:3.9, steerBack:6.2, headingBase:0.29, headingSlide:0.42, latFactor:0.29, latSlide:0.09,
      driftThresh:0.42, riskSpeed:660, riskMult:0.82, lean:0.14, wheelie:0,
      jumpVz:215, airCap:885, airSteer:390, airReach:290, airSpin:0.65,
      blastRadius:197, blastPower:1.16, shockRadius:212, propRadius:190, selfVz:310,
      patrolSlow:0.985, patrolPush:22, patrolBounce:168, pinRate:0.55,
      shotSlow:0.86, hitWidth:16, dodgeBonus:30000,
      rpmScale:0.62, gearStep:160, filterBase:170
    }
  };
  window.VEHICLES = VEHICLES;
  // Crash-only chassis. HEAT and Salon keep their own roster and saved choices.
  const garage=window.CRASH_VEHICLES={...VEHICLES,
    rally:{...VEHICLES.sport,id:'rally',name:'RALLYE 4',badge:'4×4 · ADHÉRENCE',color:'#168ddd',accent:'#55ccff',
      stats:{vit:74,poids:46,agil:92},mass:1.28,startSpeed:116,accel:213,maxSpeed:1130,nitroMax:1300,
      steerRate:9.8,steerBack:15,latFactor:.405,headingBase:.43,driftThresh:.81,riskMult:.55,
      jumpVz:296,airSteer:620,airCap:925,blastRadius:145,rpmScale:1.23,gearStep:158},
    rod:{...VEHICLES.sport,id:'rod',name:'V8 FURY',badge:'V8 · DRIFT',color:'#ee4821',accent:'#ff8a45',
      stats:{vit:95,poids:72,agil:48},mass:2.28,startSpeed:72,accel:255,maxSpeed:1390,nitroMax:1600,nitroAdd:232,
      steerRate:4.7,steerBack:5,latFactor:.34,driftThresh:.27,headingSlide:.69,riskMult:1.2,
      jumpVz:232,airSteer:435,airCap:1010,blastRadius:182,blastPower:1.12,rpmScale:.74,gearStep:226,filterBase:195},
    cross:{...VEHICLES.moto,id:'cross',name:'MX 250',badge:'CROSS · ACRO',color:'#ff7516',accent:'#ffb346',
      stats:{vit:70,poids:18,agil:100},mass:.63,startSpeed:125,accel:231,maxSpeed:1020,nitroMax:1230,
      steerRate:13,steerBack:18,latFactor:.52,driftThresh:.72,lean:-.65,wheelie:.36,
      jumpVz:440,airCap:852,airSteer:870,airReach:550,airSpin:2.2,rpmScale:2.07,gearStep:139,blastRadius:125},
    chop:{...VEHICLES.moto,id:'chop',name:'CHOPPER',badge:'COUPLE · STABLE',color:'#2d344a',accent:'#ffcb71',
      stats:{vit:78,poids:49,agil:55},mass:1.48,startSpeed:96,accel:205,maxSpeed:1210,nitroMax:1390,
      steerRate:5.3,steerBack:6.5,latFactor:.34,driftThresh:.6,riskMult:.65,lean:-.28,wheelie:.08,
      jumpVz:251,airCap:966,airSteer:463,airReach:300,airSpin:.85,rpmScale:.81,gearStep:244,
      patrolPush:42,patrolSlow:.97,shotSlow:.81,blastPower:1.08,blastRadius:170}
  };
  // Parametric lanes are shared by the road painter, live traffic and landing sight.
  const tracks=window.CrashTracks={
    mars:{lanes:3,gravity:955,tip:'Vise les convois autour du cratère',point(k,t){
      const r=73+k*46
      return [r*Math.cos(t),r*Math.sin(t)]
    }},
    nova:{lanes:2,gravity:1550,tip:'Vise le croisement du huit',point(k,t){
      return [358*Math.sin(t),135*Math.sin(2*t)+(k?23:-23)]
    }},
    docks:{lanes:2,gravity:1550,tip:'Vise un des deux ferries',point(k,t){
      return [320*Math.sin(t),k?92:-92]
    }}
  };
  function pathPose(track,course,dt){
    const t=(course.t+dt*course.rate+TAU)%TAU, k=course.lane
    const [x,y]=track.point(k,t), [u,v]=track.point(k,t+.002*course.rate)
    const vx=(u-x)*500,vy=(v-y)*500,a=track===tracks.docks?(k?Math.PI:0):Math.atan2(vy,vx)
    return {x:x+course.dx,y:y+course.dy,vx,vy,a,c:Math.cos(a),s:Math.sin(a)}
  }
  function convoys(g){
    const ferry=g.map==='docks', orbit=g.map==='mars'
    g.decks=[];
    for(let k=0;k<g.track.lanes;k++){
      const n=ferry?18:orbit?5+k*3:17
      const rate=ferry?(k?1:-1)*.37:orbit?(k===1?-1:1)*133/(92+67*k):k?-.52:.62
      if(ferry)g.decks.push({t:Math.PI+(k?.68:-.43),rate});
      for(let i=0;i<n;i++){
        const course={lane:k,rate,pace:1,brake:false,t:ferry?g.decks[k].t:TAU*(i+.33*k)/n,dx:ferry?(i%6-2.5)*69:0,dy:ferry?(Math.floor(i/6)-1)*42:0}
        const type=ferry?['truck','van','sport','car'][i%4]:orbit?(i%3?'van':'truck'):i%3?'sport':'car'
        const body=car(0,0,0,type,(orbit?['#ffb537','#fff1d9','#3be8ea']:colors)[(i+2*k)%(orbit?3:colors.length)])
        body.course=course
        Object.assign(body,pathPose(g.track,course,0))
        g.cars.push(body)
      }
    }
  }

  function car(x, y, a, type, color, vx = 0, player = false, massOverride = null) {
    const [length, width] = sizes[type];
    return {x, y, a, type, color, vx, vy:0, z:0, vz:0, spin:0, roll:0,omega:0,damage:0,hit:false, player,
      l:length/2, w:width/2, mass:massOverride ?? (player ? 1.65 : length/46), c:Math.cos(a), s:Math.sin(a)};
  }

  // Minimum separation along the four face normals of the two cars.
  function contact(a, b) {
    const x = b.x-a.x, y = b.y-a.y;
    if (Math.abs(x)>86 || Math.abs(y)>86 || Math.abs(a.z-b.z)>27) return;
    let depth = Infinity, nx, ny;
    for (const [u,v] of [[a.c,a.s],[-a.s,a.c],[b.c,b.s],[-b.s,b.c]]) {
      const d = x*u+y*v;
      const overlap = a.l*Math.abs(a.c*u+a.s*v) + a.w*Math.abs(a.c*v-a.s*u)
                    + b.l*Math.abs(b.c*u+b.s*v) + b.w*Math.abs(b.c*v-b.s*u) - Math.abs(d);
      if (overlap<=0) return;
      if (overlap<depth) {
        depth = overlap;
        nx = d<0 ? -u : u;
        ny = d<0 ? -v : v;
      }
    }
    return {depth,nx,ny};
  }

  // Shared tyre model in the road's local reference frame.
  function drive(driver,sp,h,steer,response=1,gas=1,handbrake=false,minSpeed=80){
    const fast=clamp((driver.speed-390)/340,0,1);
    driver.turn+=(steer-driver.turn)*Math.min(1,h*(steer?sp.steerRate:sp.steerBack)*response);
    const slip=handbrake?1:clamp((Math.abs(driver.turn)-sp.driftThresh)*2.5,0,1)*fast;
    driver.slide+=(slip-driver.slide)*h*(slip>driver.slide?11:4);
    driver.speed=clamp(driver.speed+h*(sp.accel*gas-driver.speed*sp.drag-driver.slide*115),minSpeed,
      driver.boost>0?sp.nitroMax:Math.max(sp.maxSpeed,driver.speed-285*h));
    const heading=driver.turn*(sp.headingBase+sp.headingSlide*driver.slide);
    // Tyres lose lateral grip at speed. Heading can change before momentum does.
    const lateral=driver.speed*driver.turn*(sp.latFactor-sp.latSlide*driver.slide);
    driver.lateral+=(lateral-driver.lateral)*Math.min(1,h*(11-8*driver.slide)*response*(handbrake?.36:1));
    return heading;
  }
  function separate(a,b,{nx,ny,depth}){
      const speed = (a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
      const wa = b.mass/(a.mass+b.mass), wb = 1-wa;
      a.x -= wa*depth*nx;
      a.y -= wa*depth*ny;
      b.x += wb*depth*nx;
      b.y += wb*depth*ny;
      return {speed,wa,wb};
  }
  window.ClubPhysics = {car,contact,separate,drive};

  // Seventh Avenue and Broadway meet at the mouth of the underpass.
  // The renderer uses the same road model as the traffic and collisions.
  const broadway=window.Broadway={
    mouth:250, split:37, pitch:.5, lane:37,
    offset(y){return (this.mouth-y)*this.pitch}
  };
  function manhattanTraffic(cars){
    const pool=['taxi','car','taxi','bus','van','taxi','sport','truck','taxi','car'];
    for(let k=0;k<8;k++){
      const diagonal=k>=5;
      const vy=[132,168,117,155,128,-145,-119,-166][k];
      const vx=diagonal?-vy*broadway.pitch:0;
      const lane=(k-3.5)*broadway.lane;
      for(let i=0;i<10;i++){
        const type=pool[(i+3*k)%pool.length];
        const color=type==='taxi'?'#ffbf1b':type==='bus'?'#f4faff':colors[(3*i+k)%colors.length];
        const y=broadway.mouth-108*i-(41*k+12)%108;
        const x=lane+(diagonal?broadway.offset(y):0);
        const c=car(x,y,Math.atan2(vy,vx),type,color,vx);
        c.vy=vy;c.avenue=true;c.cruise=Math.hypot(vx,vy);
        cars.push(c)
      }
    }
  }

  class Game {
    constructor(vehicle = "sport", mapId = "tokyo") {
      this.spec = garage[vehicle] || VEHICLES.sport;
      this.track=tracks[mapId];
      this.gravity=this.track?.gravity||1550;
      this.vehicle = this.spec.id;
      this.map = mapId;
      this.state = "ready";
      this.cars = [];
      this.events = [];
      this.awards=[];
      this.props=(window.street||[]).map(o=>({...o}));
      this.broken=this.bursts=this.turn=this.slide=this.skidTime=0;
      this.score = this.count = this.speed = this.slow = 0;
      this.blast = false;
      this.timeLeft = 7;
      this.player = car(24,10322,-Math.PI/2,this.spec.id,this.spec.color,0,true,this.spec.mass);
      this.cars.push(this.player);
      setupPursuit(this);
      this.buildings=(window.blocks||[]).map(masonry);
      this.collapsedTowers=0;this.towerBanner=null;this.barriersCleared=0;
      this.risk=0;this.tumbles=0;this.rolling=0
      this.waves=[];this.falls=[];this.damagedShops=0;this.spread=0;
      this.patrol=[-1,1].map(side=>Object.assign(
        car(24+side*46,10322+(side<0?86:121),-Math.PI/2,"police","#202941"),
        {side,mass:1.28}))
      this.cars.push(...this.patrol)
      this.charge=null;
      this.nextCharge=1.2;
      this.attacker=0;
      this.pinned=0;
      this.chaseTime=0;
      const times = this.map === "times", miami = this.map === "miami", highway = this.map === "highway";
      if(this.track)convoys(this);
      else if (highway) {
        // A lane shares one cruise speed so platoons keep their spacing.
        // Leave genuine gaps between groups and wrap well outside the camera.
        const speeds = [146,192,226,258,245,219,182,155];
        const positions = [0,79,165,325,420,514,731,808,997,1090,1180,1370,1450,1534,1622,1800,1890,2070];
        [-142,-102,-62,-22,22,62,102,142].forEach((y,k) => {
          const dir = Math.sign(y);
          positions.forEach((start,i) => {
            const n = i+5*k;
            const type = n%13===0 ? "bus" : types[n%types.length];
            const col = type==="taxi" ? "#ffc12f" : colors[(3*n+k)%colors.length];
            const x = (start+193*k)%2240-1120;
            const c = car(x,y,dir>0?0:Math.PI,type,col,dir*speeds[k]);
            c.cruise = c.vx;
            this.cars.push(c);
          });
        });
      } else if (times) {
        manhattanTraffic(this.cars);
      } else {
        const perLane = 14, spacing = 87;
        const miamiColors = ["#ff5c9e","#2ee6c5","#ffbe38","#a875ff","#ff7854","#66e3ff","#fff0c2","#ff3d7f"];
        const miamiTypes = ["sport","car","sport","van","taxi","sport","car","truck","sport"];
        [-118,-70,-24,24,70,118].forEach((y,k) => {
          const dir = Math.sign(y);
          for (let i=0; i<perLane; ++i) {
            const n = i+5*k;
            const pool = miami ? miamiTypes : types;
            const type = pool[n%pool.length];
            const pal = miami ? miamiColors : colors;
            const spd = [170,142,105,126,161,188][k] * (miami ? 1.12 : 1);
            this.cars.push(car((i-Math.floor(perLane/2))*spacing+19*k,y,dir>0?0:Math.PI,type,
              type==="taxi"?"#ffc12f":pal[(3*n+k)%pal.length],dir*spd));
          }
        });
        const northCount = 8;
        for (let i=0; i<northCount; ++i) {
          const nt = ["car","van","truck","car"][i%4];
          this.cars.push(car(i%2?-70:-24,-201-74*Math.floor(i/2),Math.PI/2,
            nt, nt==="taxi"?"#ffc12f":(miami?miamiColors:colors)[(i+2)%8]));
        }
      }
    }

    step(dt,keys) {
      const space = keys.has("Space");
      const pressed = space && !this.held;
      this.held = space;
      if (pressed && this.state==="ready") {
        this.state = "drive";
        this.player.z = 0;
        this.speed = this.spec.startSpeed;
      } else if (pressed && this.blast) this.explode();
      const steer = Number(keys.has("ArrowRight") || keys.has("KeyD")) -
                    Number(keys.has("ArrowLeft") || keys.has("KeyA") || keys.has("KeyQ"));
      const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
      this.yaw=axis('KeyL','KeyJ')
      this.flip=axis('KeyI','KeyK')
      this.bank=axis('KeyO','KeyU')
      // Substeps keep fast vehicles from tunnelling even on slower displays.
      for (let t=Math.min(dt,0.2); t>0 && this.state!=="done"; t-=1/120) {
        const real = Math.min(t,1/120);
        if (this.state==="crash") {
          this.timeLeft = Math.max(0,this.timeLeft-real);
          if (!this.timeLeft) {
            this.blast = false;
            this.state = "done";
            return;
          }
        }
        const h = real*(this.airborne && this.state==="drive" ? .21 : this.slow>0 ? 0.32 : this.state==="crash" ? 0.74 : 1);
        this.slow = Math.max(0,this.slow-real);
        this.tick(h,steer,Number(keys.has("ArrowUp"))-Number(keys.has("ArrowDown")));
      }
    }

    pursue(h){
      const p=this.player;
      this.chaseTime+=h;
      const chase=this.state==="drive" && p.y>570 && !this.airborne;
      if(!chase||this.rolling){
        this.charge=null;
        this.nextCharge=this.chaseTime+1;
      }
      // A single cruiser commits to the lane it saw at the siren. Leave
      // room for the dodge and for steering back before the next barricade.
      if(!this.charge&&this.chaseTime>=this.nextCharge&&!this.heli.aim&&
         p.y>1450+this.speed*1.3 && !this.roadblocks.some(r=>
           p.y>r.y-190 && p.y-r.y<Math.max(1120,this.speed*1.65+340))){
        const car=this.patrol[this.attacker];
        this.attacker=1-this.attacker;
        if(!car.hit){
          this.charge={car,x:p.x,age:0};
          this.events.push({kind:"patrolWarn"});
        }
      }
      if(this.charge){
        this.charge.age+=h;
        this.charge.clear=Math.abs(p.x-this.charge.x)>p.w+this.charge.car.w+6;
      }
      for(const c of this.patrol){
        if(c.hit)continue;
        if((this.track||this.map==='highway')&&c.y<660){
          c.vy=Math.min(0,c.vy+3700*h);
          c.vx*=Math.exp(-h*12);
          c.y=Math.max(356,c.y);
          continue;
        }
        const q=this.charge?.car===c?this.charge:null;
        const dy=c.y-p.y;
        const side=c.side;
        if(chase){
          const flank=clamp(p.x+side*54,-121,121);
          let aim=flank, gap=side<0?108:135;
          if(q){
            aim=q.x;
            // Line up first, then commit. The passive cruiser stays back.
            gap=q.age<.68?118:-106;
          }else if(dy<70){
            // After a miss, peel away on the same side before falling back.
            aim=clamp(p.x+(Math.sign(c.x-p.x)||side)*67,-129,129);
          }
          c.vy=Math.min(0,p.vy+clamp((gap-dy)*4,-240,dy<0?115:185));
          c.vx+=clamp((aim-c.x)*7-c.vx,-900*h,900*h);
        }else{
          const aim=side<0?-28:79;
          const target=clamp(-p.vy+(dy-72)*2.65,60,1510);
          if(this.state==="drive")c.vy+=clamp(-target-c.vy,-520*h,660*h)
          else c.vy=Math.min(-330,c.vy+160*h);
          c.vx+=clamp((aim-c.x)*6-c.vx,-680*h,680*h);
        }
        c.vx=clamp(c.vx,-245,245);
        c.x=clamp(c.x,-129,129);
        c.a=Math.atan2(c.vy,c.vx);c.c=Math.cos(c.a);c.s=Math.sin(c.a);
        if(!q||q.age<.68)continue;
        const impact=contact(p,c);
        if(!impact&&dy>-(p.l+c.l+5))continue;
        this.charge=null;
        this.nextCharge=this.chaseTime+2.35;
        this.heli.wait=Math.max(this.heli.wait,.55);
        if(!impact){
          this.dodges++;
          this.award(p,15000,true);
          this.events.push({kind:"patrolDodge"});
          continue;
        }
        const push=Math.sign(c.x-p.x)||side;
        this.events.push({x:c.x,y:c.y,power:.56,kind:"wall"});
        this.speed*=this.spec.patrolSlow;
        p.vx-=push*this.spec.patrolPush;
        c.vx=push*this.spec.patrolBounce;c.vy*=.8;
      }
      const trapped=Math.abs(p.x)>121 && this.speed<370 &&
        this.patrol.some(c=>!c.hit&&Math.hypot(c.x-p.x,c.y-p.y)<105);
      this.pinned=clamp(this.pinned+h*(trapped?this.spec.pinRate:-2),0,1.2);
      if(this.pinned>=1.2){this.caught=true;this.state="done";this.blast=false}
    }

    // Remaining ballistic flight to roof height. The marker and steering
    // use the same predicted contact point, even when the keys are released.
    ferry(k){
      return this.track.point(k,this.decks[k].t);
    }
    forecast(c,t){
      return c.course&&!c.hit?pathPose(this.track,c.course,t):{x:c.x+c.vx*t,y:c.y+c.vy*t,c:c.c,s:c.s};
    }
    flightTime(){
      const p=this.player;
      const roof=27;
      return Math.max(0,(p.vz+Math.sqrt(Math.max(0,p.vz*p.vz+2*this.gravity*(p.z-roof))))/this.gravity);
    }

    // Drivers see a blocked lane in time to brake unless they are too close.
    checkTraffic(){
      for(const c of this.cars){
        if(c.course&&!c.hit){
          // Sample the bend itself. A tangent misses wrecks around a crater,
          // and an oncoming car at the crossing is only there for an instant.
          c.course.brake=false;
          for(const dt of [.12,.32,.55,.78]){
            const a=this.forecast(c,dt);
            if(this.cars.some(b=>b!==c&&b.z<23&&(b.hit||b.course?.pace<.6)&&
              Math.abs(a.x-b.x)<75&&Math.abs((b.x-a.x)*a.c+(b.y-a.y)*a.s)<c.l+b.l+6&&
              Math.abs((b.y-a.y)*a.c-(b.x-a.x)*a.s)<c.w+b.w+5)){
              c.course.brake=true;
              break;
            }
          }
        }
        if(!c.cruise||c.hit)continue;
        let speed=Math.abs(c.cruise);
        for(const b of this.cars){
          if(b===c||b.z>25)continue;
          const dx=b.x-c.x,dy=b.y-c.y;
          if(Math.abs(dy*c.c-dx*c.s)>28)continue;
          const d=dx*c.c+dy*c.s;
          if(d<=0||d>206)continue;
          const gap=Math.max(0,d-c.l-b.l-14);
          speed=Math.min(speed,Math.max(0,b.vx*c.c+b.vy*c.s)+gap*1.8);
        }
        c.desired=speed;
      }
    }

    tick(h,steer,reach) {
      const p = this.player;
      if(this.rolling>0){
        this.rolling=Math.max(0,this.rolling-h)
        const f=1-this.rolling/.98
        p.roll=this.rollDir*4*Math.PI*f
        p.a=-Math.PI/2+this.rollDir*Math.sin(f*Math.PI*2)*.82
        p.z=Math.abs(Math.sin(2*Math.PI*f))*37*(1-.58*f)
        p.vx*=Math.exp(-h*3);this.speed*=Math.exp(-h*.91);p.vy=-this.speed
        if(f>.5&&!this.bounced){
          this.bounced=true
          this.events.push({x:p.x,y:p.y,power:1,kind:'landing'})
          crumple(p,225,p.x+this.rollDir*12,p.y,0)
        }
        if(!this.rolling){
          p.z=p.roll=0
          this.events.push({x:p.x,y:p.y,power:.8,kind:'landing'})
        }
      }else if(this.airborne){
        const sp=this.spec;
        // Trim the landing point in both axes. With no input, the same
        // point stays under the sight for the rest of the ballistic arc.
        const t=this.flightTime();
        if(t>.03){
          const trim=h/Math.max(.12,t);
          const left=this.map==="highway"||this.track?-300:-130;
          const right=this.track||this.map==="highway"||this.map==="times"?300:130;
          const lateral=sp.airSteer*(this.map==="times"?1.5:1);
          p.vx=clamp(p.vx+steer*lateral*trim,(left-p.x)/t,(right-p.x)/t);
          p.vy=clamp(p.vy-reach*sp.airReach*trim,(-142-p.y)/t,(142-p.y)/t);
        }
        // Independent local rotations, with brief momentum after release.
        const ease=1-Math.exp(-h*51)
        p.yawRate+=(this.yaw*22*sp.airSpin-p.yawRate)*ease
        p.flipRate+=(this.flip*22*sp.airSpin-p.flipRate)*ease
        p.bankRate+=(this.bank*26*sp.airSpin-p.bankRate)*ease
        p.azimuth+=p.yawRate*h
        p.tilt+=p.flipRate*h
        p.twist+=p.bankRate*h
        p.a=Math.atan2(p.vy,p.vx)+p.azimuth
        p.roll=p.twist+steer*(sp.lean<0?.52:.36)
      } else if (this.state==="drive") {
        const sp=this.spec;
        this.lateral=p.vx;
        // Auto-throttle keeps a one-thumb run playable. Both pedals override it.
        this.braking=reach<0;
        if(this.braking)this.boost=0;
        const gas=reach>0?1.65:this.braking?-3.2:1;
        p.a=-Math.PI/2+drive(this,sp,h,steer,1,gas);
        p.vx=this.lateral;
        p.vy=-Math.sqrt(Math.max(0,this.speed**2-p.vx**2));
        p.drifting=this.slide>.22 && p.z===0;
        if(p.drifting)this.skidTime+=h;
        if(p.z===0){
          p.roll+=((this.turn*sp.lean)-p.roll)*Math.min(1,h*12);
          const wantPitch=sp.wheelie && (this.boost>0 || this.speed<620) ? sp.wheelie : 0;
          p.pitch=((p.pitch||0)+(wantPitch-(p.pitch||0))*Math.min(1,h*9));
        }
        const overload=clamp((this.speed-sp.riskSpeed)/390,0,1)
        const reversing=steer*p.vx< -125
        const skidding=this.slide>.29&&Math.abs(this.turn)>.55
        this.risk=clamp(this.risk+h*(skidding||reversing?overload*(reversing?3.7:2.55)*sp.riskMult: -2.35),0,1)
        const boundary=(p.x<=-130||p.x>=(this.map==="times"&&p.y<335?300:130))&&p.vx*p.x>0
        if(this.risk>=1||boundary&&this.risk>.45&&this.speed>880){
          this.rolling=.98;this.rollDir=Math.sign(p.vx)||1;this.bounced=false
          this.risk=this.slide=this.turn=0;this.tumbles++;p.drifting=false
          p.vx=this.rollDir*(boundary?-140:105)
          crumple(p,235,p.x+this.rollDir*13,p.y,9)
          this.events.push({x:p.x,y:p.y,power:1.15,kind:'wall'})
        }else if(boundary){
          p.vx*=-.4;
          this.speed=Math.max(80,this.speed*.94);
          this.events.push({x:p.x,y:p.y,power:.45,kind:'wall'});
        }
      } else if (this.state==="crash") p.vx += steer*(p.z>0?380:94)*h*Math.max(0,this.timeLeft-5)/2;
      if(this.state!=="ready")this.pursue(h);
      if(this.caught)return;
      if(this.state!=="ready")pursuitStep(this,h);
      if((this.map==="highway"||this.map==="times"||this.map==="nova"||this.map==="mars")&&this.state==="crash"&&this.chaseTime>=(this.nextTraffic||0)){
        this.nextTraffic=this.chaseTime+.09;
        this.checkTraffic();
      }
      if(this.decks)for(const d of this.decks)d.t=(d.t+d.rate*h+TAU)%TAU;
      for (const c of this.cars) {
        if(c.course&&!c.hit){
          const q=c.course;
          q.pace=clamp(q.pace+(q.brake?-3.1:.65)*h,0,1);
          q.t=this.decks[q.lane]?.t??(q.t+h*q.rate*q.pace+TAU)%TAU;
          Object.assign(c,pathPose(this.track,q,0));
          c.vx*=q.pace;c.vy*=q.pace;
          continue;
        }
        if(c.desired!==undefined&&!c.hit){
          const speed=c.vx*c.c+c.vy*c.s;
          const next=speed+clamp(c.desired-speed,-395*h,64*h);
          c.vx=next*c.c;c.vy=next*c.s;
        }
        c.x += c.vx*h;
        c.y += c.vy*h;
        if (!c.player && !c.hit) {
          if(c.avenue){
            const dy=c.y>broadway.mouth?-1080:c.y<broadway.mouth-1080?1080:0;
            c.y+=dy;
            if(c.c>.1)c.x-=broadway.pitch*dy;
            continue;
          }
          if (this.state==="crash") continue;
          const span = this.map==="highway" ? 1120 : 609;
          if (c.x>span) c.x-=span*2;
          if (c.x< -span) c.x+=span*2;
          continue;
        }
        if (c.player && this.state==="drive"&&!this.rolling) {
          const onRamp = this.track ? true : this.map==="highway" ? Math.abs(c.x)<88 : (Math.abs(c.x-24)<38 || (this.map==="times" && Math.abs(c.x+70)<38));
          if (!this.jumped && c.y<=435 && c.y>335 && onRamp) {
            c.z=(435-c.y)*(this.map==="highway"?.34:.28);
            c.pitch=.22;
          } else if (!this.jumped && c.z>0 && c.y<500) {
            this.airborne=this.jumped=this.blast=true;this.risk=0;
            c.azimuth=c.twist=c.tilt=c.yawRate=c.flipRate=c.bankRate=0
            this.bridgeJump=!!this.track||this.map==="highway";
            c.vz=this.spec.jumpVz+(this.bridgeJump?80:0);
            c.drifting=false;this.slide=0;
            // Keep some range in reserve for corrections in either direction.
            const landing=clamp((this.map==="mars"?88:this.map==="docks"?71:22)+(this.spec.airCap-this.speed)*.18,-55,90);
            c.vx*=.42;
            c.vy=(landing-c.y)/Math.max(.1,this.flightTime());
            this.speed=Math.min(this.spec.airCap,this.speed);
          }
          if (this.airborne) {
            c.z=Math.max(0,c.z+h*(c.vz-this.gravity*.5*h));
            c.vz-=this.gravity*h;
            c.pitch=c.tilt+c.vz*.00072;
            if (!c.z) {
              this.airborne=false;c.roll=c.pitch=c.vz=0;
              if(this.track||this.map==="highway"||this.map==="times"){
                // A clean gap is a valid landing. Slide to rest in that lane.
                this.state="crash";c.hit=true;c.vx*=.36;c.vy*=.16;
                const water=this.map==='docks'&&!this.decks.some((_,k)=>{
                  const [x,y]=this.ferry(k);
                  return Math.abs(x-c.x)<227&&Math.abs(y-c.y)<85;
                });
                if(water){c.vx*=.1;c.vy*=.1;this.timeLeft=2.5}
                this.events.push({x:c.x,y:c.y,power:.65,kind:water?'splash':'landing'});
              }
            }
          }
        }
        if (c.hit) {
          const drag = Math.exp(-h*(c.z>0 ? 0.32 : 1.56));
          c.vx *= drag;
          c.vy *= drag;
          c.a = (c.a+c.spin*h)%TAU;
          c.spin *= Math.exp(-h*1.7);
          if(c.pitch){
            c.pitch+=((c.flipRate||0)*h)
            c.flipRate=(c.flipRate||0)*Math.exp(-h*4)
            if(!c.z)c.pitch+=(Math.round(c.pitch/Math.PI)*Math.PI-c.pitch)*h*16
          }
          c.roll+=c.omega*h;
          c.omega*=Math.exp(-h*(c.z>0?.48:6));
          c.vz -= (this.map==="mars"?360:590)*h;
          c.z += c.vz*h;
          if (c.z<0) {
            if(c.launched&&c.vz< -215){
              c.launched=false
              for(const other of this.cars){
                if(c===other||other.z>19)continue
                const dx=other.x-c.x,dy=other.y-c.y,d=Math.max(1,Math.hypot(dx,dy))
                if(d>57)continue
                const impulse=(1-d/61)*-c.vz*.65
                this.damage(other,impulse,c.x,c.y,20)
                other.vx+=dx/d*impulse;other.vy+=dy/d*impulse
                other.vz=Math.max(other.vz,impulse*.64)
              }
            }
            if(c.vz < -85){
              this.events.push({x:c.x,y:c.y,power:Math.min(.8,-c.vz/335),kind:'landing'});
              this.damage(c,-c.vz*.55,c.x,c.y,0);
              c.omega*=.53;
            }
            const rest=Math.round(c.roll/Math.PI)*Math.PI;
            c.roll+=(rest-c.roll)*Math.min(1,h*16);
            c.z = 0;
            c.vz = c.vz< -60 ? -c.vz*0.29 : 0;
          }
          const offRoad = this.map==="times" ? c.x< -125||c.x>15 : this.map==="highway" ? Math.abs(c.y)>168 : (Math.abs(c.x)>133 && Math.abs(c.y)>133);
          if(offRoad){
            for(const o of this.props){
              if(o.broken||c.z>o.height||Math.abs(c.x-o.x)>38||Math.abs(c.y-o.y)>38)continue;
              const dx=o.x-c.x,dy=o.y-c.y;
              if(Math.abs(dx*c.c+dy*c.s)<c.l+o.radius && Math.abs(dy*c.c-dx*c.s)<c.w+o.radius){
                this.breakProp(o); c.vx*=.8;c.vy*=.8;
              }
            }
            if(this.map==="times" ? c.x< -160||c.x>47 : this.map==="highway" ? Math.abs(c.y)>178 : Math.min(Math.abs(c.x),Math.abs(c.y))>174){
              for(const b of this.buildings)wallContact(this,b,c)
            }
          }
        } else if(!this.bridgeJump)c.x = clamp(c.x,-130,this.map==="times"&&c.y<335?300:130);
        c.c = Math.cos(c.a);
        c.s = Math.sin(c.a);
      }
      if (this.state!=="crash" && (this.state==="ready"||p.y>(this.map==="times"?215:175))) return;
      stepCollapses(this,h)
      this.advanceWaves(h)
      for(let i=this.falls.length-1;i>=0;i--){
        const fall=this.falls[i]
        if((fall.delay-=h)>0)continue
        this.falls.splice(i,1)
        const {x,y,z,force}=fall
        this.events.push({x,y,z,power:.45+.6*force,kind:'collapse'})
        for(const c of this.cars){
          const dx=c.x-x,dy=c.y-y,d=Math.max(1,Math.hypot(dx,dy))
          const push=(104-d)*force*1.8/Math.sqrt(c.mass)
          if(push<18||c.z>z+24)continue
          this.damage(c,push,x,y,z)
          c.vx+=dx/d*push;c.vy+=dy/d*push;c.vz=Math.max(c.vz,push*.55)
        }
        for(const o of this.props)if(!o.broken&&Math.hypot(o.x-x,o.y-y)<65*force)this.breakProp(o)
      }
      for(const c of this.cars)if(c.fuse>0 && (c.fuse-=h)<=0)this.detonate(c);
      for (let i=0; i<this.cars.length; i++) {
        const a = this.cars[i];
        if (!a.hit && !a.player && !(a.side && this.state==="crash")) continue;
        for (let j=0;j<this.cars.length;j++) {
          const b = this.cars[j];
          if (j===i || (j<i && (b.hit || b.player))) continue;
          if(this.state==="drive" && b.side)continue;
          if(a.side && b.side && j<i)continue;
          const collision = contact(a,b);
          if (collision) this.collide(a,b,collision);
        }
      }
      if (this.state==="drive" && p.y< -270) this.state="done";
    }

    shock(x,y,r,z=10){
      for(const b of this.buildings){
        const u=Math.max(b.x-b.w/2,Math.min(b.x+b.w/2,x))
        const v=Math.max(b.y-b.d/2,Math.min(b.y+b.d/2,y))
        const height=Math.min(z,b.h)
        const force=(r-Math.hypot(x-u,y-v,z-height))/r
        if(force>0)strikeShop(this,b,u,v,height,60+force*540)
      }
    }

    breakProp(o){
      o.broken=true;this.broken++;
      this.score+=1500;
      this.events.push({x:o.x,y:o.y,power:.75,kind:o.kind});
    }

    detonate(source){
      source.burnt=true;
      this.bursts++;this.award(source,4500+500*(this.bursts-1),true);
      const {x,y,z}=source;
      crumple(source,430,x,y,z+12);
      this.events.push({x,y,z:z+9,power:1.06,kind:"fuel"});
      source.vz=Math.max(z>40?55:155,source.vz);
      source.omega=x>0?10:-10;
      this.wave(source,74,.43)
    }

    wave(origin,radius,power){
      this.waves.push({x:origin.x,y:origin.y,z:origin.z||0,radius,power,r:0,seen:new Set([origin])})
    }

    advanceWaves(h){
      for(const w of this.waves){
        w.r+=h*(w.power>=1?1010:810)
        for(const c of this.cars){
          if(w.seen.has(c))continue
          const dx=c.x-w.x,dy=c.y-w.y,d=Math.max(1,Math.hypot(dx,dy))
          const range=Math.hypot(d,(c.z-w.z)*.65)
          if(range>Math.min(w.radius,w.r)+c.w)continue
          w.seen.add(c)
          const strength=Math.max(0,1-range/(w.radius+15))
          const k=w.power/Math.sqrt(c.mass)
          const push=400*strength*k
          const lift=510*strength*k
          // A secondary shock can dent and shove, but loses energy at its edge.
          if(push<21)continue
          this.damage(c,660*strength*w.power,w.x,w.y,w.z+9)
          c.vx=c.vx*(1-.26*strength)+dx/d*push
          c.vy=c.vy*(1-.26*strength)+dy/d*push
          c.vz=Math.min(510,Math.max(c.vz,lift)+Math.max(0,c.vz)*.12)
          c.omega=clamp((c.omega*.35+(dx*c.s-dy*c.c>=0?1:-1)*lift*.043),-21,21)
          c.spin=clamp(c.spin*.5+Math.sign(dx)*push*.026,-12,12)
          c.launched=true
        }
      }
      this.waves=this.waves.filter(w=>w.r<w.radius)
    }

    award(car,value,bonus=false){
      this.score+=value;
      this.awards.push({car,value,bonus,age:0});
    }

    damage(c,impact,x=c.x,y=c.y,z=c.z+9) {
      crumple(c,impact,x,y,z)
      c.damage=Math.min(3,c.damage+impact/225);
      // Dents accumulate, ignition requires a single severe hit. Side swipes
      // and the small secondary waves cannot set a whole lane alight.
      if(!c.player&&!c.burnt&&!c.fuse&&impact>410){
        const longitudinal=Math.abs((x-c.x)*c.c+(y-c.y)*c.s)
        const threshold=(longitudinal>c.l*.55?475:590)*Math.sqrt(c.mass)
        if(impact>threshold)c.fuse=.38+Math.abs(Math.sin(c.x*2+c.y))*.67
      }
      if(impact>205 && Math.abs(c.omega)<2)
        c.omega=(c.x<0?-1:1)*Math.min(14,impact*.033)/Math.sqrt(c.mass);
      if (c.hit) return;
      c.hit = true;
      if (c.player) return;
      this.count++;
      this.award(c,(c.side?7500:0)+Math.round((1000*c.mass + impact*5)*(1+0.1*Math.min(15,this.count-1))/50)*50);
    }

    collide(a,b,{nx,ny,depth}) {
      const first = this.state==="drive";
      const fresh = !b.hit;
      const {speed,wa,wb}=separate(a,b,{nx,ny,depth});
      if (speed<=0 && !first) return;
      if (first) {
        this.state = "crash";
        this.airborne=false;this.rolling=0;
        this.blast = true;
        this.slow = 0.53;
      }
      const impact = Math.max(0,speed);
      const x=(a.x+b.x)/2,y=(a.y+b.y)/2,z=(a.z+b.z)/2+9
      this.damage(a,impact,x,y,z);
      this.damage(b,impact,x,y,z);
      const impulse = impact*(first?1.58:fresh?1.32:1.16);
      a.vx -= nx*wa*impulse;
      a.vy -= ny*wa*impulse;
      b.vx += nx*wb*impulse;
      b.vy += ny*wb*impulse;
      if (fresh || impact>90) {
        const power = first ? 1.4 : clamp(impact/350,0.3,1);
        this.events.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,power});
        const spin = (nx*(b.y-a.y)-ny*(b.x-a.x)>=0?1:-1)*power*6;
        a.spin = clamp(a.spin+wa*spin,-8,8);
        b.spin = clamp(b.spin-wb*spin,-8,8);
        b.vz = Math.max(b.vz,power*Math.min(155,impact*.61));
        if (first) {
          a.vz = this.vehicle==="bus" ? 68 : this.spec.lean<0 ? 250 : 175;
          a.omega = Math.sign(nx||1)*(this.vehicle==="bus" ? 5 : this.spec.lean<0 ? 21 : 16);
          a.drifting=false;
        }
      }
    }

    explode() {
      this.blast = false;
      this.slow = 0.38;
      const p = this.player, sp = this.spec;
      if(Math.hypot(this.heli.x-p.x,this.heli.y-p.y,this.heli.z-p.z)<167*(sp.blastPower>1?1.12:1))downHeli(this)
      this.shock(p.x,p.y,sp.shockRadius,p.z+9);
      this.events.push({x:p.x,y:p.y,power:2});
      if(this.state==="drive"){
        this.airborne=false;
        this.state="crash";
        p.hit=true;
        p.flipRate*=.5;
        p.vy*=.30;
      }
      for(const o of this.props)if(!o.broken && Math.hypot(o.x-p.x,o.y-p.y)<sp.propRadius)this.breakProp(o);
      this.damage(p,530);
      p.omega=this.vehicle==="bus"?11:this.spec.lean<0?22:17;
      p.vz=sp.selfVz;p.launched=true
      p.spin+=this.vehicle==="bus"?4:this.spec.lean<0?12:8
      this.wave(p,sp.blastRadius*(this.map==="mars"?.82:1),sp.blastPower)
    }
  }
  window.Game = Game;
})();
