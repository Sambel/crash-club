// Fixed isometric scenery, baked once per distinct map architecture.
window.MAPS = {
  tokyo:   { id:'tokyo',   name:'TOKYO',        icon:'🗼', tag:'SAKURA · CLASSIQUE',        bg:'#202337', accent:'#ff7597' },
  times:   { id:'times',   name:'TIMES SQUARE', icon:'🗽', tag:'TOURS DESTRUCTIBLES · NYC', bg:'#0d1124', accent:'#1ef0ff' },
  miami:   { id:'miami',   name:'OCEAN DRIVE',  icon:'🌴', tag:'PLAGE MIAMI · FULL NITRO',  bg:'#291c3d', accent:'#ff9f40' },
  highway: { id:'highway', name:'AUTOROUTE',    icon:'⛽', tag:'PONT · BOUCHON · STATION',  bg:'#192738', accent:'#ff5e2b' }
};

window.drawCity = function drawCity(ctx, theme = 'tokyo') {
  const times = theme === 'times', miami = theme === 'miami', highway = theme === 'highway';
  let seed = times ? 42421 : miami ? 77319 : highway ? 88412 : 9731;
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const pick = a => a[Math.floor(rand()*a.length)];
  const X = (x,y) => Math.round(.866*(x-y)), Y = (x,y,z=0) => Math.round((x+y)*.5-z);
  function poly(c,...ps) {
    ctx.fillStyle=c;
    ctx.beginPath();
    for(const [x,y,z] of ps) ctx.lineTo(X(x,y),Y(x,y,z));
    ctx.closePath();
    ctx.fill();
  }
  function flat(x,y,w,d,c,z=0) {
    poly(c,[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]);
  }
  function box(x,y,z,w,d,h,top,light,dark=light) {
    let a=x+w,b=y+d,t=z+h;
    poly(light,[x,b,z],[a,b,z],[a,b,t],[x,b,t]);
    poly(dark,[a,y,z],[a,b,z],[a,b,t],[a,y,t]);
    flat(x,y,w,d,top,t);
  }
  const shade = times ? '#07091696' : miami ? '#2c174755' : '#30395744';
  const ink   = times ? '#12162b'   : miami ? '#2d2042'   : '#333951';
  const snow  = times ? '#eef7ff'   : miami ? '#fff3d6'   : '#fff6d8';
  const steel = times ? '#4c5b7c'   : miami ? '#7b6f94'   : '#677189';
  window.blocks=[];
  window.street=[];
  window.steamVents=[];
  function prop(x,y,kind,height,radius,paint){
    const sprite=document.createElement('canvas');
    sprite.width=116;sprite.height=104;
    const saved=ctx;
    ctx=sprite.getContext('2d');
    ctx.translate(58-X(x,y),76-Y(x,y));
    paint();
    ctx=saved;
    street.push({x,y,kind,height,radius,sprite,ox:58,oy:76});
  }
  let objects=[];
  function add(x,y,fn) {objects.push([x+y,fn]);}

  // =========================================================================
  // MAP 4: ELEVATED HIGHWAY OVERPASS + 8-LANE TRAFFIC JAM + EXPLOSIVE GAS STATION!
  // =========================================================================
  if(highway){
    // Scenic dusk river canyon & motorway valley floor
    flat(-1300,-1300,5400,5400,'#4f7c58');
    // Subtle sunlit hillside grass strips & rocky canyon embankments
    for(let k=0;k<24;k++){
      flat(-1200+rand()*2400,-1000+rand()*4600,120+rand()*240,80+rand()*220,pick(['#446e50','#5d8c61','#6a9966','#5a6b5c']));
    }
    // Sparkling deep-blue river winding beneath the overpass viaduct!
    for(let ry=520;ry<3700;ry+=28){
      const rx=-580+Math.sin(ry*.0028)*240;
      flat(rx,ry,760,36,'#8d8678'); // rocky riverbank
      flat(rx+28,ry,704,36,'#1f6c9c');
      flat(rx+54,ry,650,36,'#2d8fc2');
      if(ry%84===0)flat(rx+110+rand()*420,ry+8,70,5,'#9beeff66');
    }

    // ---- LOWER 8-LANE INTERSTATE HIGHWAY (East-West, y in [-170, +170]) ----
    flat(-1300,-186,2800,372,'#6e7485'); // gravel / concrete embankment
    flat(-1300,-172,2800,344,'#3e4659'); // motorway asphalt
    for(let n=0;n<6200;n++){
      flat(-1250+rand()*2600,-168+rand()*336,2,1,pick(['#ffffff14','#1b203030']));
    }
    // Concrete median barrier & yellow edge lines along the 8-lane highway
    flat(-1300,-166,2800,3,'#ffe047');
    flat(-1300,163,2800,3,'#ffe047');
    flat(-1300,-6,2800,12,'#a4aec2'); // central concrete jersey divider
    flat(-1300,-2,2800,4,'#d8e0ed');
    // Dashed white dividers for 4 westbound + 4 eastbound lanes
    for(const ly of [-124,-84,-44,44,84,124]){
      for(let lx=-1250;lx<1400;lx+=48)flat(lx,ly,24,2.5,'#f0ecd8');
    }
    // Steel highway guardrails along North & South shoulders (open where Gas Station slip road joins!)
    for(let gx=-1240;gx<1360;gx+=28){
      if(gx<-330||gx>195)box(gx,-176,0,26,4,10,'#d4dde8','#8d9bb0','#5b677d');
      if(gx<-160||gx>160)box(gx,172,0,26,4,10,'#d4dde8','#8d9bb0','#5b677d');
    }

    // ---- GAS STATION SERVICE FORECOURT (North of highway jam, x in [-330, +210], y in [-395, -172]) ----
    flat(-335,-400,550,232,'#60687d');
    flat(-325,-390,530,218,'#7b8294'); // clean concrete service area
    // Yellow safety hazard border & pump island concrete pads
    flat(-320,-184,520,5,'#ffcf33');
    for(let x=-300;x<190;x+=36)flat(x,-180,18,12,'#f2eee0'); // exit/entry chevrons
    for(const iy of [-246,-210]){
      flat(-118,iy,205,16,'#d9dee8');
      flat(-116,iy+2,201,12,'#b8c0cf');
      flat(-118,iy,205,2,'#ffcb2e');
    }

    // Secondary South-West Roadside Fuel Depot pad (x in [-345, -175], y in [186, 330])
    flat(-350,184,185,155,'#5e6478');
    flat(-342,192,169,139,'#757c91');
    flat(-342,192,169,4,'#ffcf33');

    // ---- ELEVATED OVERPASS BRIDGE / VIADUCT (x in [-148, +148], y = 335 .. 3800) ----
    // Huge deep drop shadow cast far down onto the valley & river below!
    flat(-125,355,345,3500,'#0c122258');
    // Concrete viaduct support piers dropping down beneath the bridge deck!
    for(let py=440;py<3650;py+=260){
      box(140,py,0,18,22,42,'#8994a8','#68748a','#424c61');
      box(136,py-4,36,24,30,10,'#aeb8c9','#7e8aa1','#4e5970');
    }
    // Thick concrete bridge girder side wall along east edge (x = +148)
    box(144,335,0,12,3500,32,'#c7d0de','#8490a6','#545f75');
    box(-156,335,0,10,3500,14,'#d9e1ed','#96a2b8','#5c677d');
    // Elevated bridge motorway deck (drawn at bridge surface level)
    flat(-149,335,298,3500,'#4b5368');
    for(let n=0;n<6800;n++){
      flat(-146+rand()*292,340+rand()*3450,2,1,pick(['#ffffff16','#1b213530']));
    }
    // Bridge expansion joints, double yellow center & motorway lanes
    for(let by=460;by<3750;by+=180)flat(-146,by,292,4,'#2d3345');
    for(let t of [-1,1]){
      flat(t*140,340,2*t,3460,'#f5f2df');
      flat(t*1.6,340,2*t,3460,'#ffc938');
      for(let y=360;y<3750;y+=45)for(let d of [47,94])flat(d*t,y,2*t,21,'#f2eee0');
      // Red & white steel bridge guardrails with reflector posts!
      for(let y=460;y<3700;y+=24){
        flat(t>0?138:-148,y,10,24,y%48===0?'#ff4538':'#fff8e6');
      }
    }
    // Launch grid & glowing motorway distance chevrons
    for(let i=0;i<24;i++)for(let j=0;j<3;j++)
      flat(-144+i*12,2850+j*12,12,12,(i+j)%2?ink:snow);
    for(let y of [2450,1950,1450,950,520]){
      for(let x of [-133,94]){
        flat(x,y,39,4,'#ff8c24');
        for(let j=0;j<3;j++)poly('#ffde37',[x,y+30+j*18],[x+19,y+17+j*18],[x+38,y+30+j*18],[x+38,y+38+j*18],[x+19,y+25+j*18],[x,y+38+j*18]);
      }
    }

    // ---- MASSIVE FULL-WIDTH BROKEN-BRIDGE CONSTRUCTION JUMP RAMP (x in [-88, +88], y = 435 -> 335) ----
    // Jagged broken concrete cliff lip right at the end of the overpass (y = 335)!
    for(let bx=-144;bx<140;bx+=22){
      poly('#3a4257',[bx,335,0],[bx+22,335,0],[bx+14,322,0],[bx+4,328,0]);
    }
    // Wide double-lane construction jump ramp launching you OFF the bridge across the gap into the traffic jam!
    function bridgeDeck(c,...pts){poly(c,...pts.map(([x,t])=>[x,435-t,t*.34]));}
    flat(-88,336,176,101,shade);
    poly(ink,[88,435,0],[88,335,0],[88,335,34]);
    for(let t=0;t<90;t+=10){
      const h=(100-t)*.34;
      poly(t%20?'#ff5226':'#ffda36',[88,335+t,1],[88,343+t,1],[88,343+t,h-3],[88,335+t,h-1]);
    }
    bridgeDeck(ink,[-88,0],[88,0],[88,100],[-88,100]);
    for(let t=2;t<99;t+=4)bridgeDeck('#5c667d',[-80,t],[80,t],[80,t+3],[-80,t+3]);
    for(let x of [-87,81])for(let t=0;t<100;t+=10)
      bridgeDeck(t%20?'#fff5ce':'#ff3d24',[x,t],[x+6,t],[x+6,t+10],[x,t+10]);
    for(const cx of [-42,42])for(let t of [7,35,63])for(let d of [4,0]){
      const y=t-d;
      bridgeDeck(d?'#b83222':'#ffdf38',[cx-28,y],[cx,y+15],[cx+28,y],[cx+28,y+11],[cx,y+26],[cx-28,y+11]);
    }
    bridgeDeck('#fff9e0',[-80,95],[80,95],[80,99],[-80,99]);

    // ---- GAS STATION CANOPY (Destructible & Collapsible Landmark right over the fuel pumps!) ----
    {
      const x=-128,y=-290,w=224,d=108,h=78;
      const centerX=x+w/2,centerY=y+d/2;
      const block={x:centerX,y:centerY,z:h/2,w,d,h,pop:'#ff2e3b',low:'#a61425',wall:'#fff4db',name:'STATION ⛽',sw:380,sh:320,ox:190,oy:218,floors:7,tall:true,gasStation:true,landmark:true};
      blocks.push(block);
      block.render=()=>{
        if(block.sprite)return block.sprite;
        const saved=ctx,sprite=document.createElement('canvas');
        sprite.width=380;sprite.height=320;
        ctx=sprite.getContext('2d');
        ctx.translate(190-X(centerX,centerY),218-Y(centerX,centerY));
        flat(x+12,y-6,w+18,d+14,'#14182a55');
        // 4 sturdy red & white steel canopy pillars!
        for(const px of [x+24,x+w-36])for(const py of [y+16,y+d-26]){
          box(px,py,0,12,12,18,'#ff3644','#d92334','#8f1224');
          box(px+1,py+1,18,10,10,40,'#fff8e6','#d8dde8','#9fa8bd');
        }
        // Bright illuminated overhead Gas Station Canopy fascia!
        box(x,y,56,w,d,18,'#f5f7fc','#ff2e3b','#b81829');
        box(x-2,y-2,71,w+4,d+4,5,'#ffffff','#ffe038','#d49e15');
        box(x+2,y+d,60,w-4,2,6,'#ffe038','#ffe038');
        box(x+w,y+2,60,2,d-4,6,'#ffe038','#ffbf24');
        // Glowing under-canopy white light strip
        box(x+12,y+d,55,w-24,2,2,'#ffffff','#ffffff');
        // Crisp "STATION 24/7" sign on front fascia
        ctx.save();
        ctx.translate(X(x+w/2,y+d+4),Y(x+w/2,y+d+4,64));
        ctx.transform(.866,.5,0,1,0,0);
        ctx.font='900 15px monospace';ctx.textAlign='center';
        ctx.fillStyle='#14182e';ctx.fillText('STATION 24/7',1.5,1.5);
        ctx.fillStyle='#fffbe8';ctx.fillText('STATION 24/7',0,0);
        ctx.restore();
        ctx=saved;
        return block.sprite=sprite;
      };
    }

    // ---- STATION CONVENIENCE SHOP / DINER behind the canopy ----
    {
      const x=-312,y=-378,w=146,d=96,h=58;
      const centerX=x+w/2,centerY=y+d/2;
      const block={x:centerX,y:centerY,z:h/2,w,d,h,pop:'#ff7824',low:'#b84514',wall:'#fff3d6',name:'FUEL MART',sw:360,sh:306,ox:180,oy:204,floors:7,tall:false};
      blocks.push(block);
      block.render=()=>{
        if(block.sprite)return block.sprite;
        const saved=ctx,sprite=document.createElement('canvas');
        sprite.width=360;sprite.height=306;
        ctx=sprite.getContext('2d');
        ctx.translate(180-X(centerX,centerY),204-Y(centerX,centerY));
        flat(x+10,y-8,w+20,d+14,shade);
        box(x,y,0,w,d,h,'#f5ebd6','#fff3d6','#d9c4ad');
        box(x,y,0,w,d,6,steel,steel,ink);
        for(let j=0;j<4;j++){
          box(x+10+j*32,y+d,6,26,2,24,ink,'#58b8d6');
          box(x+12+j*32,y+d+1,22,22,2,5,'#b8f4ff','#b8f4ff');
        }
        box(x-2,y-2,h-10,w+4,d+4,10,'#fff3d6','#ff3644','#b01c2a');
        box(x-2,y-2,h-12,w+4,d+4,3,'#ffdf38','#ffdf38','#c48c10');
        let a=x+w/2-36,b=y+d-10;
        box(a,b,h+1,72,6,18,snow,ink,'#b01c2a');
        box(a+2,b+6,h+3,68,1,14,'#ff3644','#ff3644');
        ctx.save();ctx.translate(X(a+36,b+8),Y(a+36,b+8,h+7));ctx.transform(.866,.5,0,1,0,0);
        ctx.font='900 12px monospace';ctx.textAlign='center';ctx.fillStyle='#fffbe6';ctx.fillText('FUEL MART',0,0);ctx.restore();
        ctx=saved;
        return block.sprite=sprite;
      };
    }

    // ---- EXPLOSIVE FUEL PUMPS (6) & GIANT LPG FUEL STORAGE TANKS (5)!! ----
    function fuelPump(x,y){
      prop(x,y,'pump',28,11,()=>{
        flat(x-8,y-7,20,16,shade);
        box(x-7,y-6,0,14,12,24,'#ff3844','#e62634','#991525');
        box(x-6,y-5,10,12,10,10,'#fffbe6','#fffbe6','#d8d8e6');
        box(x-5,y+5,14,10,1.5,5,'#15192e','#3bffb0'); // glowing digital fuel screen
        box(x-8,y-7,23,16,14,3,'#ffdf38','#ffdf38','#c48b12');
        box(x+7,y-2,8,3,3,10,'#1b2036','#1b2036','#1b2036'); // black fuel hose
      });
    }
    function fuelTank(x,y){
      prop(x,y,'tank',40,16,()=>{
        flat(x-16,y-14,38,32,shade);
        // Steel cradle legs
        for(const dx of [-12,8])box(x+dx,y-10,0,5,20,10,'#6d7b94','#4b5770',ink);
        // Giant white & red pressurized cylindrical LPG fuel tank!
        box(x-18,y-11,8,36,22,22,'#ffffff','#e5edf7','#b8c4d9');
        box(x-15,y-12,11,30,24,16,'#ffffff','#edf4fc','#c2cde0');
        // Red flammable hazard bands!
        for(const bx of [-10,6])box(x+bx,y-12,8,5,24,23,'#ff2e3d','#e01c2f','#961120');
        box(x-4,y+12,15,8,1.5,7,'#ffdf38','#ffdf38'); // hazard diamond
      });
    }
    function pricePylon(x,y){
      prop(x,y,'signal',64,8,()=>{
        box(x-3,y-3,0,6,6,60,'#7e8ca6','#53607a',ink);
        box(x-14,y-4,34,28,8,28,'#ff3644','#ff2e3b','#a11525');
        box(x-12,y+4,38,24,1.5,20,'#14192e','#14192e');
        for(let r=0;r<3;r++)box(x-10,y+5,41+r*6,20,1.5,3,r===2?'#ffdf38':'#39ffb8',r===2?'#ffdf38':'#39ffb8');
      });
    }
    // 6 explosive pumps right under the gas station canopy!
    for(const [px,py] of [[-96,-238],[-52,-238],[-8,-238],[36,-238],[-72,-204],[18,-204]])fuelPump(px,py);
    // 3 giant pressurized LPG storage tanks right next to the station + 2 at the south-west depot!
    for(const [tx,ty] of [[128,-228],[172,-228],[150,-276],[-295,235],[-235,235]])fuelTank(tx,ty);
    // Illuminated highway price sign pylon at the station entrance
    pricePylon(116,-184);
    // Extra red explosive barrels near the station & south depot
    for(const [bx,by] of [[-142,-204],[92,-204],[-198,215],[-265,275],[-165,-188],[186,-188]]){
      prop(bx,by,'barrel',16,7,()=>{
        flat(bx-6,by-7,20,16,shade);
        box(bx-6,by-6,0,12,12,16,'#ffb134','#f25430','#a12f36');
        for(let z of [3,11])box(bx-6,by-6,z,12,12,3,snow,snow,'#dda896');
        flat(bx-4,by-4,4,4,ink,16);
      });
    }

    // Highway valley pine trees & roadside lamp poles
    for(let i=0;i<36;i++){
      const side=i%2?1:-1;
      const tx=side*(240+rand()*520), ty=460+i*92;
      if(side<0&&tx>-370&&ty<360)continue;
      prop(tx,ty,'tree',48,7,()=>{
        flat(tx-8,ty-10,28,22,shade);
        box(tx-3,ty-3,0,6,6,20,'#8c5c3e','#6b4332','#452b29');
        box(tx-12,ty-12,14,24,24,14,'#4da35c','#34824e','#1f593f');
        box(tx-9,ty-9,26,18,18,12,'#6bc268','#459958','#286947');
        box(tx-5,ty-5,37,10,10,8,'#9ce075','#63b564','#378052');
      });
    }
    // Bridge light poles along the elevated overpass
    for(let ly=560;ly<3600;ly+=240)for(const sx of [-152,148]){
      prop(sx,ly,'signal',48,5,()=>{
        box(sx-2,ly-2,0,4,4,44,'#92a1ba','#63728c',ink);
        box(sx+(sx<0?0:-10),ly-2,43,12,4,3,'#fffbe6','#ffe266','#7d8da6');
      });
    }

    // Repeat bridge road section props seamlessly up the full 1km approach
    const templateProps=street.filter(o=>o.y>=820&&o.y<2638);
    for(const o of street)if(o.y>=2638)o.y+=7272;
    for(let i=1;i<=4;i++)for(const o of templateProps)street.push({...o,y:o.y+1818*i});
    return;
  }

  // Ground base
  flat(-1200,-1200,5200,5200, times ? '#14182b' : miami ? '#ffe2a6' : '#83bf72');

  // MIAMI OCEANFRONT: Real turquoise ocean + waves + golden sand beach along the east side (x > 210)!
  if(miami){
    // Golden sandy beach east of Ocean Drive
    flat(195,-1200,260,5200,'#f7d699');
    flat(215,-1200,220,5200,'#ffe3aa');
    // Wet sand shoreline
    flat(425,-1200,40,5200,'#d4ae76');
    // Layered turquoise Atlantic Ocean!
    flat(460,-1200,1400,5200,'#17a5ba');
    flat(460,-1200,175,5200,'#29d2d8');
    flat(460,-1200,68,5200,'#6ef2eb');
    // White cresting pixel surf foam waves
    for(let y=-1100;y<3900;y+=44){
      const w=Math.sin(y*.02)*12;
      flat(456+w,y,14,30,'#e9ffffcc');
      flat(518-w,y+14,9,24,'#a8fff888');
      flat(610+w,y+8,11,26,'#7ef2f555');
    }
    // Wooden boardwalk deck along Ocean Drive east curb
    flat(154,-1200,48,5200,'#c98c5c');
    for(let y=-1180;y<3900;y+=16)flat(154,y,48,2,'#96603e');
  }

  // Street surface and lanes
  const roadCol = times ? '#1b2036' : miami ? '#3c3356' : '#505973';
  const curbGutter = times ? '#121629' : miami ? '#2f2745' : '#424d64';
  const tireTrack = times ? '#161b2f' : miami ? '#352c4e' : '#4e566e';
  for (let i=0;i<2;i++) {
    const stripe=(x,y,w,d,c)=>i?flat(y,x,d,w,c):flat(x,y,w,d,c);
    stripe(-149,-1200,298,5200,roadCol);
    for(let s of [-1,1]) {
      stripe(s*148,s*148,-s*6,3700*s,curbGutter);
      for(let lane of [24,70,118]) for(let t of [-1,1])
        stripe(s*lane+t*8,s*158,6,s*3700,tireTrack);
    }
  }
  // Asphalt grain & Times Square wet neon street reflections
  for(let n=0;n<12600;n++){
    let x=rand()*296-148,y=rand()*4900-1100;
    if(rand()<.5)[x,y]=[y,x];
    flat(x,y,1+rand()*2,1,pick(times?['#47e8ff20','#ff2a8522','#ffe3471e','#090b1844']:miami?['#ff88c218','#ffe18018','#1e153528']:['#ffffff16','#242c492e']));
  }
  if(times){
    // Iconic NYC "DON'T BLOCK THE BOX" yellow cross-hatch grid in Times Square junction!
    for(let k=-128;k<=128;k+=26){
      poly('#ffcf2855',[k,-130,0],[k+6,-130,0],[130,130-k-6,0],[130,130-k,0]);
      poly('#ffcf2840',[-130,k,0],[-130,k+6,0],[130-k-6,130,0],[130-k,130,0]);
    }
    // Red NYC BUS/TAXI outer lane tint along Broadway!
    for(const s of [-1,1]){
      flat(s>0?96:-138,185,42,3500,'#a6223c36');
      flat(s>0?96:-138,-1150,42,960,'#a6223c36');
    }
    // Neon puddles reflecting giant Times Square jumbotrons
    const glows=['#ff268432','#00e5ff2e','#ffde3828','#9c4dff2e','#33ff9926'];
    for(let k=0;k<52;k++){
      const gx=(rand()*250-125),gy=(rand()*3500-200);
      flat(gx,gy,30+rand()*56,34+rand()*72,pick(glows));
      if(k<18)flat(gy*.24,gx*1.4,50+rand()*42,28+rand()*42,pick(glows));
    }
    flat(-135,-135,270,270,'#00e5ff16');
    flat(-90,-90,180,180,'#ff28881a');
    // Steaming NYC manhole grates along Broadway & the intersection!
    const vents=[[-52,65],[64,-48],[-88,280],[86,520],[-92,980],[84,1520],[-86,2100],[78,2680]];
    for(const [vx,vy] of vents){
      flat(vx-8,vy-8,16,16,'#2f3954');
      flat(vx-6,vy-6,12,12,'#14192b');
      flat(vx-4,vy-2,8,2,'#5e6e8f');
      flat(vx-4,vy+2,8,2,'#5e6e8f');
      window.steamVents.push({x:vx,y:vy});
    }
  }

  // Road markings
  for(let i=0;i<2;i++)for(let s of [-1,1]){
    let p=(x,y)=>i?[y*s,x*s]:[x*s,y*s];
    let line=(x,y,w,d,c)=>poly(c,p(x,y),p(x+w,y),p(x+w,y+d),p(x,y+d));
    let white = times ? '#edf7ff' : miami ? '#fff3d6' : '#f3efda';
    let centerCol = times ? '#ffcf24' : miami ? '#ff70a6' : '#ffc554';
    for(let t of [-1,1]){
      line(t*140,153,2*t,3600,white);
      line(t*1.6,190,2*t,3600,centerCol);
      for(let y=198;y<3700;y+=45)for(let d of [47,94])line(d*t,y,2*t,21,white);
      for(let y=218;y<3700;y+=132){
        line(143*t,y,5*t,14,ink);
        for(let k=1;k<14;k+=3)line(143*t,y+k,4*t,1,steel);
      }
    }
    for(let y=198;y<3700;y+=30)line(-.8,y,1.6,3,times?'#ffe652':'#fff291');
    for(let x=-134;x<134;x+=15)line(x,152,10,23,times?'#f5fbff':white);
    line(i?-142:4,182,138,4,white);
    for(let y=209;y<3700;y+=250) for(let lane of [23,69,117]){
      let x=i?-lane:lane;
      line(x-2,y+7,4,21,white);
      poly(white,p(x,y),p(x+9,y+12),p(x+5,y+12),p(x,y+7),p(x-5,y+12),p(x-9,y+12));
    }
    line(-143,141,15,2,white);
    line(-143,126,2,16,white);
  }

  // NYC Street props: Glowing Lamp, Yellow Hydrant, Hot-Dog Cart, Subway Entrance
  function nycSubway(x,y){
    prop(x,y,'kiosk',36,12,()=>{
      // Descending green iron subway entrance with iconic NYC green globe lamp!
      flat(x-16,y-14,34,28,'#151a2e');
      for(let s=0;s<4;s++)flat(x-12+s*5,y-10,5,20,s%2?'#4c5873':'#343f59');
      box(x-15,y-13,0,30,3,13,'#1a8a5c','#116344','#0b4230');
      box(x-15,y+10,0,30,3,13,'#1a8a5c','#116344','#0b4230');
      box(x-15,y-13,0,3,26,13,'#1a8a5c','#116344','#0b4230');
      // Overhead SUBWAY 42 ST sign & iconic glowing green globe lanterns
      box(x-14,y-12,13,2,2,18,'#219665','#146947',ink);
      box(x-14,y+10,13,2,2,18,'#219665','#146947',ink);
      box(x-16,y-13,28,4,28,7,'#111728','#111728','#111728');
      box(x-15,y-10,30,2,22,3,'#ffffff','#ffffff','#ffffff');
      // Subway colored line bullets (1-2-3 red, N-Q-R yellow, A-C-E blue)
      box(x-14,y-9,30,2,4,3,'#ff2e44','#ff2e44');
      box(x-14,y-3,30,2,4,3,'#ffcf24','#ffcf24');
      box(x-14,y+3,30,2,4,3,'#248bff','#248bff');
      // Glowing green NYC globe lamps on top!
      for(const gy of [-12,10])box(x-15,y+gy,34,4,4,4,'#8affc1','#2eff8f','#16b868');
    });
  }
  function hotdogCart(x,y){
    prop(x,y,'kiosk',34,11,()=>{
      flat(x-12,y-10,28,22,shade);
      box(x-10,y-7,2,20,14,12,'#e3ecf7','#b5c5d9','#7d8fa8');
      box(x-9,y-6,4,18,12,5,'#ffde38','#ffb61c','#cc7e0e');
      box(x-1,y-1,14,2,2,15,'#8999b0','#5f6f87',ink);
      // Striped red & yellow NYC hot-dog umbrella!
      for(let u=-11;u<=9;u+=4){
        const col=((u+11)/4)%2?'#ffdf36':'#ff2e44';
        box(x+u,y-11,27,4,22,4,col,col,'#9e182c');
      }
    });
  }
  function beachUmbrella(x,y,col){
    prop(x,y,'kiosk',28,9,()=>{
      flat(x-12,y-12,26,26,shade);
      flat(x-11,y-14,22,10,col); // beach towel!
      box(x-1,y-1,0,2,2,22,'#fff3d6','#c9b698',ink);
      for(let u=-12;u<=8;u+=4){
        const c=((u+12)/4)%2?col:'#fff9e6';
        box(x+u,y-12,20,4,24,4,c,c,'#7a4d6e');
      }
      box(x-5,y-5,24,10,10,3,'#fff9e6',col,col);
    });
  }
  function lifeguardTower(x,y){
    prop(x,y,'kiosk',46,13,()=>{
      flat(x-14,y-14,34,30,shade);
      for(const dx of [-10,8])for(const dy of [-10,8])box(x+dx,y+dy,0,3,3,20,'#e8d5ba','#b59e82','#7d6958');
      box(x-12,y-12,18,24,24,4,'#fff4dc','#d9c4a5','#a38e73');
      box(x-10,y-10,22,20,20,15,'#ff5e9e','#fff6e0','#d4c4b2');
      box(x-9,y+10,27,18,1,7,'#1d243b','#29d2d8');
      box(x-13,y-13,37,26,26,4,'#2ee6c5','#ff5e9e','#b52f6d');
    });
  }

  // Trees / Palm Trees / Times Square Neon Streetlamps + Hydrants
  function tree(x,y,pink=false) {
    if(times){
      if(pink){
        flat(x-5,y-5,12,12,'#262e49');
        prop(x,y,'kiosk',20,6,()=>{
          flat(x-5,y-5,14,12,shade);
          box(x-4,y-4,0,8,8,13,'#ffe44d','#ffb81c','#c47910');
          box(x-5,y-5,12,10,10,3,'#fff39c','#ffcf2b','#b86c0c');
          box(x-6,y-2,7,12,4,3,'#d2dbe8','#8b99b0','#556178');
        });
      }else{
        const glowCol = ((Math.abs(Math.round(x+y))>>4)%2) ? '#22eeff' : '#ff3d9a';
        flat(x-14,y-14,30,30,glowCol+'2a');
        prop(x,y,'signal',54,5,()=>{
          box(x-3,y-3,0,6,6,6,'#526282','#303b56',ink);
          box(x-1,y-1,5,2,2,46,'#7a8dad','#4c5c7a',ink);
          box(x-7,y-2,49,14,4,4,'#fffbe6',glowCol,'#2b3554');
          box(x-6,y-1,48,12,2,2,'#ffffff',glowCol,glowCol);
        });
      }
      return;
    }
    if(miami){
      flat(x-7,y-7,16,16,'#d99f77');
      prop(x,y,pink?'pink':'tree',54,7,()=>{
        flat(x-10,y-14,42,30,shade);
        for(let seg=0;seg<7;seg++){
          const lean=Math.round(Math.sin(seg*.5)*3);
          box(x-3+lean,y-3,seg*6,6,6,7,seg%2?'#c98c57':'#ad7042','#9c6038','#653b35');
        }
        const [sun,mid,deep]=pink?['#ffe066','#ff77aa','#b83677']:['#b6f55d','#38c973','#1a8762'];
        box(x-6,y-6,40,14,14,7,sun,mid,deep);
        for(const [dx,dy] of [[-16,-4],[10,-4],[-4,-16],[-4,10],[-13,-13],[9,9],[-13,9],[9,-13]]){
          box(x+dx,y+dy,39,10,8,4,sun,mid,deep);
          box(x+dx*1.25,y+dy*1.25,35,7,6,3,mid,deep,deep);
        }
      });
      return;
    }
    flat(x-8,y-8,20,20,'#577c64');
    flat(x-6,y-6,16,16,'#977c5b');
    prop(x,y,pink?'pink':'tree',48,7,()=>{
      flat(x-8,y-13,38,31,shade);
      box(x-3,y-3,0,6,6,29,'#c68653','#a36847','#624153');
      const [sun,mid,deep,base]=pink?['#ffe2cb','#ffacc0','#e87197','#974f79']:['#c2eb61','#86ca51','#41a464','#237669'];
      box(x-12,y-12,16,25,25,13,deep,deep,base);
      box(x-15,y-15,22,30,30,16,mid,mid,deep);
      box(x-10,y-10,37,21,21,9,sun,mid,deep);
      box(x-5,y-7,45,11,11,4,sun,sun,mid);
      for(let n=0;n<12;n++){
        const a=rand()*25-12,h=24+rand()*11;
        box(x+a,y+13,h,3,3,3,sun,rand()<.5?sun:mid,deep);
        box(x+13,y+a,h,3,3,3,mid,deep,base);
      }
    });
  }

  function signal(x,y,side) {
    prop(x,y,"signal",45,5,()=>{
      box(x-3,y-3,0,6,6,5,steel,ink,ink);
      box(x-1,y-1,4,2,2,36,times?'#ffc830':'#a8b7b9',steel,ink);
      const w=side?6:20,d=side?20:6;
      box(x-w/2,y-d/2,36,w,d,9,times?'#ffc830':steel,ink,'#272e48');
      for(let n=-1;n<=1;n++){
        let c=side?['#4da688','#a17451','#ff544b']:['#43ffc4','#977748','#983f54'];
        box(x+(side?3:n*6-2),y+(side?n*6-2:3),38,side?1:4,side?4:1,4,c[n+1],c[n+1]);
      }
    });
  }

  const shopSets = {
    tokyo: [
      ['#f6584f','#b93442','#ffe4ac','#e69d78','RAMEN'],
      ['#19b6ac','#117e89','#fff2c9','#c9aea2','MART'],
      ['#ffb124','#d97636','#ffe4b2','#dfa484','BURGER'],
      ['#568bf2','#4253ac','#e2f5ee','#a5b8d0','PIXEL'],
      ['#ef7386','#b54265','#ffebce','#deb0ac','CAFÉ']
    ],
    times: [
      ['#ff267e','#a61252','#1e2845','#141b33','TIMES SQ'],
      ['#00e5ff','#0e7ca8','#1b2542','#121a30','NASDAQ'],
      ['#ffde30','#c4880c','#252d47','#181e33','BROADWAY'],
      ['#8eff2a','#3c9418','#1c2842','#131c30','NEO COLA'],
      ['#ff5b24','#a82914','#232845','#161b30','SHOWTIME'],
      ['#b052ff','#6224a8','#1e2645','#141a33','MEGA TV']
    ],
    miami: [
      ['#ff5e9e','#b52f6d','#ffe9da','#e3b8a8','OCEAN DR'],
      ['#2ee6c5','#14968c','#fff3dc','#d6bfa8','PALMS'],
      ['#ffbe38','#cc7819','#ffe9cf','#deb095','VICE'],
      ['#a574ff','#5f3ab0','#f2e4ff','#c5b0db','COLONY'],
      ['#ff6c52','#b8362a','#ffecd6','#dfb29a','DISCO']
    ]
  };
  const shops = shopSets[theme] || shopSets.tokyo;

  // HIGH-FIDELITY TIMES SQUARE SKYSCRAPER BUILDER (165px–228px tall, 4 iconic Manhattan archetypes!)
  function skyscraper(x,y,w,d,h,k,archetype,landmark=false){
    const [pop,low,wall,dim,name]=shops[k%shops.length];
    const [pop2,low2,,,name2]=shops[(k+2)%shops.length];
    const [pop3,low3,,,name3]=shops[(k+4)%shops.length];
    const centerX=x+w/2,centerY=y+d/2;
    const sw=380,sh=460,ox=190,oy=355;
    const block={x:centerX,y:centerY,z:h/2,w,d,h,pop,low,wall,name,sw,sh,ox,oy,floors:10,tall:true,landmark};
    blocks.push(block);
    block.render=()=>{
      if(block.sprite)return block.sprite;
      const saved=ctx,sprite=document.createElement('canvas');
      sprite.width=sw;sprite.height=sh;
      ctx=sprite.getContext('2d');
      ctx.translate(ox-X(centerX,centerY),oy-Y(centerX,centerY));
      flat(x+14,y-12,w+32,d+20,shade);

      // Helper to paint isometric text cleanly on either front (+y) or right (+x) facade
      function signText(side,u,z,txt,size,color='#fffee8'){
        ctx.save();
        if(side){
          ctx.translate(X(x+w+6,y+u),Y(x+w+6,y+u,z));
          ctx.transform(.866,-.5,0,1,0,0);
        }else{
          ctx.translate(X(x+u,y+d+6),Y(x+u,y+d+6,z));
          ctx.transform(.866,.5,0,1,0,0);
        }
        ctx.font='900 '+size+'px monospace';
        ctx.textAlign='center';
        ctx.fillStyle='#101426';
        ctx.fillText(txt,1.5,1.5);
        ctx.fillStyle=color;
        ctx.fillText(txt,0,0);
        ctx.restore();
      }
      const part=(side,u,z,width,height,depth,top,front,edge=front)=>{
        if(side)box(x+w,y+u,z,depth,width,height,top,edge,front);
        else box(x+u,y+d,z,width,depth,height,top,front,edge);
      };

      // Main dark Manhattan glass-and-steel skyscraper shaft + stepped upper penthouse!
      const mainH = Math.round(h * 0.78);
      box(x,y,0,w,d,mainH,'#1c243d',wall,dim);
      box(x,y,0,w,d,7,'#3d4a6b','#2d3854',ink);
      // Stepped Art-Deco / Manhattan setback crown!
      const inset=14, topH=h-mainH;
      box(x+inset,y+inset,mainH,w-inset*2,d-inset*2,topH,'#232e4d','#1b2542','#131a30');
      // Crisp thin neon cornice trim (keeps dark slate roof authentic!)
      box(x-1,y-1,mainH-2,w+2,d+2,3,'#253052',pop,low);
      box(x+inset-1,y+inset-1,h-2,w-inset*2+2,d-inset*2+2,3,'#2a3659',pop2,low2);

      // Curtain-wall illuminated office window grid all the way up!
      for(let side of [0,1]){
        const span=side?d:w;
        // Ground-floor double-height bright NYC glass storefronts
        let count=Math.floor(span/28), step=(span-12)/count;
        for(let j=0;j<count;j++){
          const u=6+j*step;
          part(side,u,2,step-3,26,1.2,ink,ink);
          part(side,u+2,4,step-7,22,2.1,steel,j%2?'#ffe68a':'#78f4ff');
          part(side,u+4,18,step-11,5,2.4,'#ffffff','#ffffff');
        }
        // Bright horizontal LED ticker band above ground floor
        part(side,0,29,span,7,2.8,ink,ink);
        part(side,2,30,span-4,5,3.2,pop,side?pop2:pop);
        for(let u=8;u<span-12;u+=14)part(side,u,31,6,2,3.6,'#fffbe6','#fffbe6');

        // Skyscraper office windows up to setback
        for(let fl=42;fl<mainH-8;fl+=14){
          for(let j=8;j<span-14;j+=16){
            const lit=((j*7+fl*5+k)%6);
            const wc=lit===0?'#ffe580':lit===1?'#6ff0ff':lit===2?'#ff82c4':lit===3?'#b8cfff':'#17213c';
            part(side,j,fl,10,8,1.1,ink,wc);
          }
        }
        // Setback penthouse glowing strip windows!
        for(let fl=mainH+8;fl<h-10;fl+=14){
          for(let j=inset+8;j<span-inset-12;j+=16){
            const lit=((j*5+fl*3+k)%3);
            const wc=lit===0?'#ffe580':lit===1?'#70f2ff':'#202c4d';
            if(side)box(x+w-inset,y+j,fl,1.2,10,8,ink,wc,wc);
            else box(x+j,y+d-inset,fl,10,1.2,8,ink,wc,wc);
          }
        }

        // ARCHETYPE-SPECIFIC ICONIC TIMES SQUARE FEATURES!
        if(archetype===0){
          // ARCHETYPE 0: ONE TIMES SQUARE — 4 FLOOR-TO-CEILING STACKED JUMBOTRONS!!
          const stack=[
            [38,34,'#ff2478','#a3114e',side?'2027':'TIMES SQ'],
            [76,34,'#00e5ff','#0e7ca8',side?'LIVE NYC':'BROADWAY'],
            [114,34,'#ffde30','#c4880c',side?'BREAKING':'CRASH TV'],
            [152,26,'#8eff2a','#3c9418',side?'NYC 24/7':'LIVE!']
          ];
          const bw=span-16;
          for(const [bz,bh,bc,bl,bt] of stack){
            if(bz+bh>mainH+28)continue;
            part(side,6,bz-2,bw+4,bh+4,3.4,'#0e1224','#0e1224');
            part(side,8,bz,bw,bh,4.4,bc,bc,bl);
            part(side,11,bz+3,bw-6,4,4.8,'#fffee6','#fffee6');
            signText(side,8+bw/2,bz+bh*.42,bt,13,bc==='#ffde30'||bc==='#8eff2a'?'#12162b':'#fffee8');
          }
        }else if(archetype===1){
          // ARCHETYPE 1: NASDAQ GIANT CURVED CYBER NEWS WALL + STOCK CHART!
          const bw=span-12, bh=Math.min(92,mainH-52), bz=42;
          part(side,4,bz-3,bw+6,bh+6,3.5,'#0c1224','#0c1224');
          part(side,6,bz,bw,bh,4.5,'#114eb8','#0d76e8','#0a3c94');
          // Glowing cyan top banner + stock ticker zig-zag bars
          part(side,9,bz+bh-18,bw-6,14,4.9,'#00eaff','#00eaff');
          part(side,9,bz+5,bw-6,12,4.9,'#0a1530','#0a1530');
          for(let g=0;g<7;g++){
            const gh=10+((g*13+k*5)%26);
            part(side,12+g*Math.floor((bw-16)/7),bz+22,7,gh,4.9,g%2?'#44ff99':'#ff3880',g%2?'#44ff99':'#ff3880');
          }
          signText(side,6+bw/2,bz+bh-13,side?'LIVE 24/7':'NASDAQ',13,'#0c1224');
          signText(side,6+bw/2,bz+8,side?'+2.7M$ ▲':'NYC LIVE',11,'#52ffad');
        }else if(archetype===2){
          // ARCHETYPE 2: BROADWAY THEATER MARQUEE + PROTRUDING VERTICAL NEON BLADE SIGN!
          // Protruding warm-bulb marquee canopy at z=24
          part(side,12,24,span-24,12,14,'#ffde45','#ff2e63','#b51842');
          for(let b=16;b<span-18;b+=10)part(side,b,26,4,3,15,'#fffee0','#fffee0');
          // Giant mid-tower Broadway musical billboard
          const bw=span-20, bh=54, bz=54;
          part(side,8,bz-3,bw+6,bh+6,3.2,'#101526','#101526');
          part(side,10,bz,bw,bh,4.2,side?pop2:pop,side?pop2:pop,side?low2:low);
          part(side,14,bz+6,bw-8,6,4.6,'#ffdf38','#ffdf38');
          signText(side,10+bw/2,bz+bh*.48,side?name2:'BROADWAY',13,'#fffee8');
          // Tall vertical neon blade sign sticking out from the corner!
          if(!side){
            box(x+w-10,y+d+2,42,14,16,86,'#14182e','#ff2478','#a3114e');
            box(x+w-8,y+d+16,46,10,2,78,'#ffdf38','#ffdf38','#ffdf38');
            for(let lz=52;lz<120;lz+=12)box(x+w-6,y+d+17,lz,6,2,6,'#ffffff','#ffffff');
          }
        }else{
          // ARCHETYPE 3: MIDTOWN NEON MEGA-TOWER — TWIN STACKED JUMBOTRONS + GLASS ELEVATOR!
          const bw=span-18;
          part(side,7,42,bw+4,44,3.4,'#101428','#101428');
          part(side,9,44,bw,40,4.3,side?pop3:pop,side?pop3:pop,side?low3:low);
          signText(side,9+bw/2,61,side?name3:name,13,'#fffee8');
          part(side,7,96,bw+4,40,3.4,'#101428','#101428');
          part(side,9,98,bw,36,4.3,side?pop:pop2,side?pop:pop2,side?low:low2);
          part(side,12,102,bw-6,5,4.7,'#fffee6','#fffee6');
          signText(side,9+bw/2,113,side?name:name2,13,'#fffee8');
        }
      }

      // ROOFTOP NYC DETAILS: Ball Drop Spire / Wooden Water Tower / Twin Radio Masts!
      flat(x+inset+4,y+inset+4,w-inset*2-8,d-inset*2-8,'#1c233d',h+1);
      if(archetype===0){
        // ICONIC ONE TIMES SQUARE NEW YEAR'S BALL DROP MAST & CRYSTAL BALL!!
        const mx=x+w/2, my=y+d/2;
        box(mx-14,my-14,h+1,28,28,12,'#2e3c60','#1d2642','#131a30');
        box(mx-3,my-3,h+12,6,6,36,'#8fa3c4','#5d7091','#384661');
        // Glowing crystal Times Square Ball at the top of the mast!
        box(mx-11,my-11,h+36,22,22,16,'#fffdf0','#7af5ff','#ff4ea3');
        box(mx-8,my-8,h+40,16,16,14,'#ffffff','#ffe652','#ff2e82');
      }else if(archetype===2){
        // ICONIC NYC WOODEN WATER TOWER ON STEEL STILTS!
        const wx=x+inset+18, wy=y+inset+18;
        for(const dx of [0,18])for(const dy of [0,18])box(wx+dx,wy+dy,h+1,3,3,14,'#7a8ba8','#4e5c78',ink);
        box(wx-2,wy-2,h+15,24,24,22,'#b87c4b','#945f3b','#69402e');
        for(const hz of [h+20,h+28])box(wx-3,wy-3,hz,26,26,2,'#293045','#293045','#293045');
        box(wx+2,wy+2,h+37,16,16,7,'#5c667a','#3d4559','#262c3d');
        box(wx+6,wy+6,h+44,8,8,5,'#758096','#4a5369','#2c3245');
      }else{
        // Illuminated rooftop Jumbotron + Twin NYC Spire Antennas with red beacons!
        let a=x+w/2-34,b=y+d-inset-10;
        box(a,b,h+1,68,6,20,'#13182e','#13182e',low);
        box(a+2,b+6,h+3,64,1.5,16,pop,pop);
        signText(0,w/2,h+8,name,12,'#fffee6');
        for(const off of [-18,18]){
          box(x+w/2+off-2,y+d/2-12,h+1,4,4,30,'#7e91b0','#4d5d7a',ink);
          box(x+w/2+off-3,y+d/2-13,h+30,6,6,5,'#ff2652','#ff2652','#ff2652');
        }
      }
      ctx=saved;
      return block.sprite=sprite;
    };
  }

  function shop(x,y,w,d,h,k){
    const [pop,low,wall,dim,name]=shops[k%shops.length];
    const centerX=x+w/2,centerY=y+d/2;
    const block={x:centerX,y:centerY,z:h/2,w,d,h,pop,low,wall,name};
    blocks.push(block);
    block.render=()=>{
      if(block.sprite)return block.sprite;
      const saved=ctx,sprite=document.createElement('canvas');
      sprite.width=360;sprite.height=306;
      ctx=sprite.getContext('2d');
      ctx.translate(180-X(centerX,centerY),204-Y(centerX,centerY));
      flat(x+10,y-9,w+24,d+15,shade);
      box(x,y,0,w,d,h,wall,wall,dim);
      box(x,y,0,w,d,6,steel,steel,ink);
      for(let side of [0,1]) {
        let span=side?d:w;
        const part=(u,z,width,height,depth,top,front,edge=front)=>{
          if(side)box(x+w,y+u,z,depth,width,height,top,edge,front);
          else box(x+u,y+d,z,width,depth,height,top,front,edge);
        };
        let count=Math.floor(span/26), step=(span-12)/count;
        for(let j=0;j<count;j++){
          let u=6+j*step,door=j===Math.floor(count/2),z=door?1:8;
          part(u,z,step-2,31-z,1,ink,ink);
          part(u+2,z+2,step-6,27-z,2,steel,miami?(side?'#35a3b8':'#4dd5de'):(side?'#406081':'#50869d'));
          part(u+2,22,step-6,5,2.1,steel,miami?'#ffe89c':(side?'#5782a1':'#8bcfce'));
          part(u+5,13,2,15,2.2,snow,'#b3e2d6');
          if(door)part(u+step/2,2,2,27,3,ink,ink);
          else part(u-1,7,step,2,3,snow,dim);
        }
        part(0,30,span,5,2,ink,ink);
        part(0,36,span,9,2,pop,side?low:pop);
        if(miami)part(0,45,span,3,2.6,'#38f5e6','#38f5e6');
        let n=Math.ceil(span/10);
        for(let j=0;j<n;j++){
          let even=j%2===0;
          part(j*span/n,31,span/n+.2,4,10,even?pop:snow,even?low:dim,low);
        }
        if(h>66)for(let j=10;j<span-18;j+=29){
          part(j,49,17,13,1,steel,ink);
          part(j+1,50,15,10,2,steel,miami?'#5cc8d9':'#6794aa');
          part(j+8,50,2,10,3,snow,dim);
          part(j-1,48,20,2,4,snow,dim);
        }
      }
      box(x-2,y-2,h-4,w+4,d+4,5,snow,pop,low);
      flat(x+4,y+4,w-8,d-8,miami?'#e8c4c0':'#afa4a3',h+1);
      flat(x+6,y+6,w-13,d-12,miami?'#fff0d9':'#e1cfb7',h+1);
      if(miami){
        // Rooftop Art Deco swimming pool!
        flat(x+18,y+18,w-36,d-36,'#2ce3d8',h+1.5);
        flat(x+23,y+23,w-46,d-46,'#7cf7f0',h+1.8);
      }else{
        for(let j=0;j<2;j++){
          let a=x+14+j*27,b=y+16;
          flat(a+3,b,27,20,shade,h+1);
          box(a,b,h+1,22,18,9,'#fff2dc','#b5a79e','#978b91');
          for(let s=0;s<6;s++)flat(a+3,b+3+s*2,16,1.5,steel,h+10);
        }
      }
      let a=x+w/2-34,b=y+d-11;
      box(a,b,h+1,68,6,20,snow,ink,low);
      box(a+2,b+6,h+3,64,1,16,pop,pop);
      ctx.save();
      ctx.translate(X(a+34,b+8),Y(a+34,b+8,h+7));
      ctx.transform(.866,.5,0,1,0,0);
      ctx.font='900 13px monospace';
      ctx.textAlign='center';
      ctx.fillStyle='#fff9da';
      ctx.fillText(name,0,0);
      ctx.restore();
      ctx=saved;
      return block.sprite=sprite;
    };
  }

  for(let sx of [-1,1])for(let sy of [-1,1]){
    let quad=(x,y,w,d,c)=>flat(x*sx,y*sy,w*sx,d*sy,c);
    const miamiBeach = miami && sx > 0;
    if(!miamiBeach){
      quad(148,148,1060,3600, times ? '#13172b' : miami ? '#c49684' : '#93909a');
      quad(151,151,1057,3597, times ? '#495a80' : miami ? '#fff0d6' : '#fff2d6');
      quad(154,154,1054,3594, times ? '#242c47' : miami ? '#eccbb0' : '#dbccc0');
      for(let i=154;i<3700;i+=22){
        quad(i,154,1,55, times ? '#344063' : miami ? '#d8b49c' : '#bfb3af');
        quad(154,i,55,1, times ? '#344063' : miami ? '#d8b49c' : '#bfb3af');
      }
      quad(178,154,4,3600, times ? '#ff2a85' : miami ? '#32e8d2' : '#f8bc58');
      quad(154,178,1030,4, times ? '#00e5ff' : miami ? '#ff7ab0' : '#f8bc58');
    }
    signal(159*sx,159*sy,sx===sy);

    // Extra explosive fuel barrels near corners (especially in Times Square to trigger domino tower collapses!)
    const barrelCount = times ? 4 : 2;
    for(let i=0;i<barrelCount;i++){
      const bx=[188,166,206,184][i], by=[166,188,186,208][i];
      const x=sx*bx,y=sy*by;
      prop(x,y,'barrel',16,7,()=>{
        flat(x-6,y-7,20,16,shade);
        box(x-6,y-6,0,12,12,16,'#ffb134','#f25430','#a12f36');
        for(let z of [3,11])box(x-6,y-6,z,12,12,3,snow,snow,'#dda896');
        flat(x-4,y-4,4,4,ink,16);
      });
    }
    if(times){
      // Authentic NYC Subway Entrances & Hot-Dog Carts at the 4 Times Square corners!
      nycSubway(sx*172, sy*244);
      hotdogCart(sx*248, sy*172);
    }else if(!miamiBeach){
      for(let i=0;i<2;i++){
        const x=sx*(i?163:251),y=sy*(i?251:163);
        prop(x,y,'kiosk',30,10,()=>{
          box(x-9,y-9,0,18,18,30,snow,miami?'#2be3cc':'#e43c4b',miami?'#158780':'#982746');
          box(x-8,y+9,13,16,1,14,ink,ink);
          for(let j=0;j<4;j++)for(let k=0;k<2;k++)
            box(x-7+j*4,y+10,14+k*7,3,1,5,snow,[snow,'#fd545f','#74f5ff','#ffbf22'][j]);
          box(x-4,y+9,4,8,1,4,steel,ink);
        });
      }
    }
    for(let t=208;t<3700;t+=104){
      if(t<1150||sy>0)tree(sx*164,sy*t,t%3===0);
      if(!miamiBeach && t<1150)tree(sx*t,sy*164,t%4===0&&sy<0);
    }

    // MIAMI EAST BEACH PROPS: Lifeguard towers & colorful beach umbrellas on the golden sand!
    if(miamiBeach){
      for(let y=220;y<(sy>0?3500:950);y+=220){
        if(y%440===220) lifeguardTower(290, sy*y);
        beachUmbrella(245, sy*(y+60), pick(['#ff5e9e','#2ee6c5','#ffbe38','#a574ff']));
        beachUmbrella(345, sy*(y+120), pick(['#ffbe38','#ff5e9e','#2ee6c5','#58b8ff']));
        beachUmbrella(285, sy*(y+170), pick(['#2ee6c5','#ff6c52','#ffde47']));
      }
      continue;
    }

    for(let i=0;i<5;i++) for(let j=0;j<(sy>0?18:5);j++) {
      let x=209+i*202,y=209+j*202;
      let w=136+Math.floor(rand()*26),d=128+Math.floor(rand()*28);
      if(times){
        // TIMES SQUARE:
        // - Foreground curb row (sx>0 && sy>0 && i===0): keep low-rise plazas, TKTS red glass stairs,
        //   and sleek 2-story Broadway neon theaters (h=56) so ALL 6 lanes & roadblocks are 100% clear!
        // - Back side of Broadway (sx<0), North Skyline (sy<0), and 2nd row east (i>=1):
        //   MASSIVE 185px–232px COLLAPSIBLE MANHATTAN SKYSCRAPERS!
        if(!i&&!j&&sx+sy===2){
          // Iconic 3D Glowing Red TKTS Glass Stairs Plaza!
          quad(x-9,y-9,184,184,'#141a30');
          quad(x-6,y-6,178,178,'#252f4f');
          for(let st=0;st<7;st++){
            box(x+14+st*10,y+16+st*8,st*5,134-st*12,18,6,'#ff4d79','#ff1e4d','#a81036');
          }
          box(x+10,y+10,0,144,6,36,'#ff1e4d','#cc143e','#8f0b2a');
          quad(x+18,y+122,128,36,'#00e5ff30');
          for(let l of [18,136])for(let m of [20,178])tree(sx*(x+l),sy*(y+m),l===18);
        }else if(sx>0&&sy>0&&i===0){
          // Foreground East-Broadway edge: alternating neon Broadway plazas & sleek low-rise neon arcades
          if(j%2===1){
            quad(x-9,y-9,184,184,'#141a30');
            quad(x-6,y-6,178,178,'#263052');
            quad(x+20,y+20,124,124,'#ff288824');
            quad(x+44,y+44,76,76,'#00e5ff28');
            hotdogCart(sx*(x+78),sy*(y+78));
          }else{
            shop(sx*x,sy*y,w,d,54,(i+2*j+4)%shops.length);
          }
        }else if((i+j)%5===3 && !(sx<0&&i===0)){
          // Midtown pocket neon plaza
          quad(x-9,y-9,184,184,'#141a30');
          quad(x-6,y-6,178,178,'#263052');
          quad(x+24,y+24,116,116,'#ff288824');
          quad(x+44,y+44,76,76,'#00e5ff28');
          hotdogCart(sx*(x+78),sy*(y+78));
          for(let l of [18,136])for(let m of [20,178])tree(sx*(x+l),sy*(y+m),l===18);
        }else{
          // Unique Landmark ONE TIMES SQUARE (Ball Drop Tower!) right at prime visible north-west corner (i=0, j=0, sx=-1, sy=-1)!
          const isOneTS = (!i&&!j&&sx===-1&&sy===-1);
          const arch = isOneTS ? 0 : (!i&&!j&&sx===1&&sy===-1) ? 1 : (!i&&!j&&sx===-1&&sy===1) ? 2 : 1 + ((i+j*2)%3);
          const h = isOneTS ? 228 : pick([184, 198, 212, 222]);
          skyscraper(sx*x-(sx<0?w:0),sy*y-(sy<0?d:0),w,d,h,(i+2*j+(sx>0?1:0)+(sy>0?3:0))%shops.length,arch,isOneTS);
        }
      }else if((i+j)%4===2||(!i&&!j&&sx+sy===2)){
        if(miami){
          quad(x-9,y-9,184,184,'#21b5ad');
          quad(x-6,y-6,178,178,'#ffe3a8');
          quad(x+18,y+18,130,130,'#3be0d2');
          quad(x+32,y+32,102,102,'#70f5ea');
          for(let l of [18,136])for(let m of [20,178])tree(sx*(x+l),sy*(y+m),l===18);
        }else{
          quad(x-9,y-9,184,184,'#6aab68');
          quad(x-6,y-6,178,178,'#a4d76e');
          quad(x+69,y-6,28,178,'#ffe0a4');
          quad(x-6,y+69,178,28,'#ffe0a4');
          for(let l=0;l<148;l++)quad(x+rand()*65,y+rand()*169,3,2,pick(['#83bd5f','#c4e780','#fff399']));
          for(let l of [18,136])for(let m of [20,178])tree(sx*(x+l),sy*(y+m),l===18);
        }
      }else{
        const heights = miami ? [68, 86, 102] : [54, 72, 81];
        shop(sx*x-(sx<0?w:0),sy*y-(sy<0?d:0),w,d,pick(heights),(i+2*j+(sx>0?1:0)+(sy>0?3:0))%shops.length);
      }
    }
  }
  objects.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());

  // Repeat nine blocks per road section without duplicating texture memory.
  for(const list of [street,blocks]){
    const template=list.filter(o=>o.y>=820&&o.y<2638);
    for(const o of list)if(o.y>=2638)o.y+=7272;
    for(let i=1;i<=4;i++)for(const o of template)list.push({...o,y:o.y+1818*i});
  }
  if(times){
    const baseVents=window.steamVents.filter(v=>v.y>=820&&v.y<2638);
    for(let i=1;i<=4;i++)for(const v of baseVents)window.steamVents.push({x:v.x,y:v.y+1818*i});
  }

  // Racing stripes, launch grid and distance boards
  const curbA = times ? '#ff247a' : miami ? '#ff5da2' : '#ff5744';
  const curbB = times ? '#00e5ff' : miami ? '#3cf0dc' : snow;
  for(let y=460;y<3600;y+=22)for(let x of [-147,137])
    flat(x,y,10,22,y%44===20?curbA:curbB);
  for(let i=0;i<24;i++)for(let j=0;j<3;j++)
    flat(-144+i*12,2850+j*12,12,12,(i+j)%2?ink:snow);
  for(let y of [2450,1950,1450,950,500]){
    for(let x of [-133,94]){
      flat(x,y,39,4,times?'#00e5ff':'#ffb32a');
      for(let j=0;j<3;j++)poly(times?'#ff2d85':miami?'#ffde45':'#ffda37',[x,y+30+j*18],[x+19,y+17+j*18],[x+38,y+30+j*18],[x+38,y+38+j*18],[x+19,y+25+j*18],[x,y+38+j*18]);
    }
  }

  function drawRamp(cx){
    const o = cx - 24;
    flat(-13+o,336,81,101,shade);
    poly(ink,[61+o,435,0],[61+o,335,0],[61+o,335,28]);
    for(let t=0;t<90;t+=10) {
      const h=(100-t)*.28;
      poly(t%20?(times?'#ff2580':'#f6502d'):(times?'#00e5ff':'#ffce42'),[61+o,335+t,1],[61+o,343+t,1],[61+o,343+t,h-3],[61+o,335+t,h-1]);
    }
    function deck(c,...pts){poly(c,...pts.map(([x,t])=>[x+o,435-t,t*.28]));}
    deck(ink,[-13,0],[61,0],[61,100],[-13,100]);
    for(let t=2;t<99;t+=4)deck(times?'#2c365c':'#626884',[-5,t],[53,t],[53,t+3],[-5,t+3]);
    for(let x of [-12,54])for(let t=0;t<100;t+=10)
      deck(t%20?(times?'#00e5ff':'#fff5ce'):(times?'#ff2580':'#ff4328'),[x,t],[x+6,t],[x+6,t+10],[x,t+10]);
    for(let t of [7,35,63])for(let d of [4,0]){
      const y=t-d;
      deck(d?(times?'#a81858':'#bc3f28'):(times?'#ffe647':'#ffde3d'),[0,y],[24,y+14],[48,y],[48,y+11],[24,y+25],[0,y+11]);
    }
    deck(snow,[-5,95],[53,95],[53,99],[-5,99]);
  }
  drawRamp(24);
  if(times) drawRamp(-70);
};
