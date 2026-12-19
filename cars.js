(() => {
  // The first swatch keeps the original sprite. The other two also change
  // the livery, wheel geometry and model-specific accessories.
  window.ClubPaint={
    rally:[
      {name:'Alpine',body:0x168ddd,trim:0xfff4cb},
      {name:'Kiwi',body:0xb8ed29,trim:0x323154},
      {name:'Cerise',body:0xff3262,trim:0xffcf46}
    ],
    rod:[
      {name:'Braise',body:0xee4821,trim:0xffda28},
      {name:'Minuit',body:0x4334ac,trim:0x65ffe3},
      {name:'Ivoire',body:0xffecbd,trim:0xcf2348}
    ],
    cross:[
      {name:'Sable',body:0xff7516,trim:0x302944},
      {name:'Glacier',body:0x56fafa,trim:0x2744bf},
      {name:'Piston',body:0xf93465,trim:0xffefb5}
    ],
    chop:[
      {name:'Chrome',body:0x2d344a,trim:0xffb748},
      {name:'Prune',body:0xb01e81,trim:0xffcbdf},
      {name:'Menthe',body:0x1ec8a4,trim:0xfff2ca}
    ],
    sport:[
      {name:'Origine',body:0xf02e3a,trim:0xfff9df},
      {name:'Rallye',body:0x2556ff,trim:0xffdc46},
      {name:'Sakura',body:0xffeddb,trim:0xff327d}
    ],
    moto:[
      {name:'Origine',body:0x16d7f5,trim:0xff334e},
      {name:'Frelon',body:0xffaf12,trim:0x26233a},
      {name:'Venin',body:0x9dfa32,trim:0x973bff}
    ],
    bus:[
      {name:'Origine',body:0xffb31b,trim:0xfff9df},
      {name:'Lagune',body:0x0dc7b6,trim:0xffedba},
      {name:'Disco',body:0x6e35d7,trim:0xff4caa}
    ]
  }
  let nextId=0
  const cache = new Map(), W = 104, H = 96, CX = 52, CY = 64;
  const ink = 0x182137, tire = 0x242838, rim = 0x97a8b7, white = 0xfff9df;
  function tint(rgb, k, add = 0) {
    let v = 0;
    for (let b = 0; b < 24; b += 8)
      v |= Math.min(255, ((rgb >> b) & 255) * k + add) << b;
    return v;
  }
  // Rasterize horizontal sprite slices into one reusable, depth-tested pixel sprite.
  function build(type, color, angle, hit, player,roll,dents,burnt,pitch,passenger,skin) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d'), img = ctx.createImageData(W,H);
    const depth = new Float32Array(W * H).fill(-999), pixels = new Uint32Array(W * H);
    const s = Math.sin(angle), c = Math.cos(angle), u = c - s, v = c + s;
    const cr=Math.cos(roll),sr=Math.sin(roll)
    const cp=Math.cos(pitch),sp=Math.sin(pitch)
    const bus = type==='bus', moto = type==='moto'||type==='chop'||type==='cross';
    const custom=type==='rally'||type==='rod'||type==='chop'||type==='cross';
    const halfH = type==='monster'?20:bus ? 14 : type==='truck' ? 14 : type==='van' ? 11 : moto ? 10 : 9;
    const halfW = type==='monster'?20:moto ? 6 : 11;
    const lift = halfH*Math.abs(cr) + halfW*Math.abs(sr);
    function voxel(x,y,z,col) {
      if(dents){
        const di=Math.max(0,Math.min(32,(x+33)>>1)),dj=Math.max(0,Math.min(14,(y+15)>>1)),dk=Math.max(0,Math.min(15,(z+1)>>1));
        const n=di+33*dj+495*dk;
        const loss=dents[n]
        if(loss){
          const noise=(x*17+y*11+z*7+2048)%9
          // Keep the frame, tear away trim, and buckle the metal around the hole.
          if(loss>=12&&z>=4&&noise>0)return
          if(loss>6&&z>belt&&noise<4)return
          if(loss>3){
            const fold=(loss-2)*.039
            if(Math.abs(x)>8)x-=Math.sign(x)*fold*(Math.abs(x)-8)
            y*=1-fold*.74
            z-=Math.max(0,z-3)*fold
            col=loss>8?ink:noise===2?0xa9a6a4:noise<5?0x42404b:dark
          }else if(noise<loss)col=z>belt?0x9bc4da:0x585664
        }
      }
      if(roll||pitch){
        const dz=z-halfH
        const h=y*sr+dz*cr
        y=y*cr-dz*sr
        z=lift+x*sp+h*cp
        x=x*cp-h*sp
      }
      const px = CX + Math.floor(.866 * (x*u-y*v));
      const py = CY + Math.floor(.5 * (x*v+y*u)-z);
      if(px<1||px>=W-2||py<1||py>=H-2) return;
      const d = x*v+y*u+z;
      for(let j=py; j<=py+1; j++) for(let i=j*W+px; i<=j*W+px+1; i++){
        if(d>depth[i]) {depth[i]=d; pixels[i]=col;}
      }
    }
    const van = type==='van', truck = type==='truck', sport = type==='sport';
    const muscle=type==='muscle', wagon=type==='wagon', pickup=type==='pickup', relay=type==='relay'
    const crew=muscle||wagon||pickup||relay
    const L = pickup?26:wagon||relay?24:muscle?23:bus ? 32 : truck ? 30 : van ? 24 : moto ? 18 : 21, B = crew?12:bus ? 12 : truck ? 12 : moto ? 5 : 11;
    const style=custom?ClubPaint[type][skin||0]:player&&skin&&ClubPaint[type]?.[skin]
    const paint = style ? style.body : moto ? 0x16d7f5 : bus ? 0xffb31b : player ? 0xf02e3a : type==='taxi' ? 0xffb71b : parseInt(color.slice(1),16);
    const base = burnt ? tint(paint,.43,12) : paint;
    const hi = tint(base,.83,43), gleam=tint(base,.61,98), side=tint(base,.76), dark=tint(base,.52,6);
    const belt = pickup||relay?13:wagon?11:bus ? 11 : truck ? 13 : van ? 12 : moto ? 10 : sport ? 9 : 10;
    const top = relay?24:pickup?22:wagon?20:muscle?16:bus ? 25 : truck ? 24 : van ? 23 : moto ? 16 : sport ? 15 : 18;
    const trim=style?(burnt?tint(style.trim,.43,12):style.trim):white
    function panel(x,y,col){
      if(!player||!sport)return col
      const ay=Math.abs(y)
      if(!style)return ay>=1&&ay<=3?white:col
      if(skin===1)return ay<=2?trim:ay===4?ink:col
      if(y>=1&&y<=6)return y===5?ink:trim
      return x<0&&y< -2&&((x>>2)+(y>>2))%2===0?0xff86ad:col
    }
    function wheel(x,z,r,original){
      if(!style||r>12)return original
      if(r<=1)return ink
      if(skin===1)return r>=9?trim:x===0||z===0?white:dark
      return r>=9?white:Math.abs(x)===Math.abs(z)?ink:trim
    }
    if(type==='monster'){
      // The stadium pickup sits on two exposed axles. Cut the tread at
      // alternating offsets so each tyre reads even when viewed head on.
      function block(x,y,z,w,b,h,col){
        for(let i=0;i<w;i++)for(let j=0;j<b;j++)for(let k=0;k<h;k++){
          if(i&&i<w-1&&j&&j<b-1&&k&&k<h-1)continue
          voxel(x+i,y+j,z+k,k===h-1?tint(col,.9,28):j===b-1?tint(col,.74):col)
        }
      }
      const mint=0x94f522,lime=0xdffc47,steel=0x69728d,chrome=0xe6e5d6,orange=0xff5523
      block(-20,-6,12,41,13,5,ink)
      for(const wx of [-16,16]){
        block(wx-2,-15,8,5,31,5,steel)
        for(const d of [-1,1]){
          for(let j=0;j<10;j++){
            block(wx-1-Math.sign(wx)*Math.floor(j/2),d*9,10+j,3,2,1,j%2?orange:chrome)
          }
          for(let i=-11;i<=11;i++)for(let j=-11;j<=11;j++){
            const r=i*i+j*j
            if(r>125)continue
            for(let w=10;w<21;w++){
              const tread=(Math.round(Math.atan2(j,i)*7)+Math.floor(Math.abs(w-15)*.59)+32)%3
              if(r>106&&tread===1)continue
              let col=r>95&&tread!==1?0x434658:0x202236
              if(w===20)col=r<=4?chrome:r<19?ink:r<33?orange:r<43?lime:r>96?ink:0x303047
              voxel(wx+i,d*w,j+11,col)
            }
          }
        }
      }
      block(-24,-10,17,49,21,6,0x39435c)
      block(-25,-11,20,50,23,6,mint)
      block(-24,-11,25,15,23,3,0x53a327)
      block(-23,-9,27,13,19,1,ink)
      block(-10,-10,26,19,21,9,0x1d2541)
      block(-10,-11,35,18,23,2,mint)
      block(-6,-8,37,11,17,1,lime)
      for(let j=0;j<5;j++){
        block(12-j,-9,26+j*2,2,19,2,j===3?0xb5fbf7:0x407394)
        for(const d of [-1,1])block(12-j,10*d,26+j*2,2,1,2,mint)
      }
      block(13,-6,26,8,13,3,ink)
      block(16,-5,29,6,11,2,orange)
      block(25,-10,19,2,21,6,ink)
      block(26,-11,18,2,23,2,chrome)
      for(let i=-6;i<=6;i+=3)block(27,i,21,1,2,3,chrome)
      for(const d of [-1,1]){
        block(25,d*8-2,23,3,5,3,0xfffcab)
        block(-12,d*11,21,22,1,3,ink)
        block(-11,d*10,26,3,1,10,0x63b323)
        block(-14,d*10,26,2,2,9,steel)
        block(-14,d*10,35,2,2,1,ink)
        for(let j=0;j<3;j++)for(let i=0;i<5;i++)block(-11+j*7+i,12*d,20+i,4,1,1,j===1?orange:lime)
      }
      for(let y=-9;y<=9;y+=6)block(6,y-1,37,3,3,3,0xffef99)
    }else if(custom){
      // All parts share the same depth buffer, rotation and damage model.
      const chrome=0xc4d8e6, steel=0x607389, glass=0x284568, lamp=0xffef9d
      const block=(x,y,z,w,b,h,col)=>{
        for(let i=0;i<w;i++)for(let j=0;j<b;j++)for(let k=0;k<h;k++){
          if(i&&i<w-1&&j&&j<b-1&&k&&k<h-1)continue
          voxel(x+i,y+j,z+k,k===h-1?tint(col,.90,25):j===b-1?tint(col,.75):col)
        }
      }
      function tyre(x,y,r,width){
        for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
          const d=Math.hypot(i,j)
          if(d>r+.25)continue
          for(let k=-width;k<=width;k++){
            let col=j>r*.6?0x434259:tire
            if(Math.abs(k)===width){
              if(d>r-.75)col=ink
              else if(d<r*.71)col=d<1.2?ink:d>r*.54?trim:
                (skin===1?Math.abs(i)===Math.abs(j):!i||!j)?white:skin===2?base:steel
            }
            if(type==='cross'&&d>r-.6&&(i+j)%2===0)col=ink
            voxel(x+i,y+k,r+j,col)
          }
        }
      }
      if(type==='rally'){
        // Stubby rally hatch. Short overhangs, roof scoop, four driving lamps.
        block(-17,-10,3,35,21,6,base)
        block(-16,-10,9,32,21,2,hi)
        block(-14,-9,11,23,19,7,glass)
        block(-13,-9,18,19,19,2,base)
        block(-13,-8,20,19,17,1,trim)
        block(-15,-10,18,3,21,2,ink)
        block(-4,-4,21,6,9,2,base)
        block(2,-3,21,1,7,1,ink)
        for(let i=0;i<5;i++){
          block(10-i,-8,11+i,1,17,2,i===3?0x8be4f3:0x4d83a4)
          for(const d of [-1,1])block(10-i,9*d,11+i,1,1,2,base)
        }
        for(const d of [-1,1]){
          block(-14,9*d,11,2,1,7,base)
          block(-5,9*d,11,2,1,7,ink)
          block(-16,11*d,6,32,1,3,trim)
          block(-5,12*d,5,9,1,6,white)
          block(-2,13*d,6,2,1,4,ink)
          block(7,11*d,12,3,3,2,base)
          block(-18,d*8-1,6,2,4,4,0xff293a)
          for(const wx of [-11,11]){
            block(wx-5,d*11,8,11,1,2,dark)
            tyre(wx,d*11,5,2)
            block(wx-6,d*10-1,1,1,3,4,0xfe3934)
          }
        }
        for(let x=11;x<=16;x++)for(let y=-8;y<=8;y++)
          if(skin===1?(x+y+30)%6<2:Math.abs(y-(skin===2?-4:0))<3)voxel(x,y,11,trim)
        block(17,-9,5,2,19,4,ink)
        for(const y of [-8,-3,3,8]){block(19,y-1,6,2,3,3,lamp);voxel(21,y,8,white)}
        block(17,-9,3,2,19,2,chrome)
      }else if(type==='rod'){
        // Chopped cab, open engine, oversized rear slicks and side pipes.
        block(-22,-7,4,46,15,4,ink)
        block(-21,-10,7,24,21,5,base)
        block(-16,-9,12,16,19,6,glass)
        block(-17,-10,18,18,21,2,base)
        block(-15,-8,20,14,17,1,hi)
        for(const y of [-3,2])block(-15,y,21,14,2,1,trim)
        block(1,-6,8,16,13,6,steel)
        block(6,-4,14,8,9,3,chrome)
        block(9,-5,17,7,11,3,trim)
        block(16,-4,17,1,9,2,ink)
        block(19,-6,5,3,13,10,base)
        for(let y=-4;y<=4;y++)block(22,y,6,1,1,8,y%2?ink:chrome)
        for(const d of [-1,1]){
          tyre(-15,d*12,8,4);tyre(17,d*11,5,2)
          block(-16,d*9,12,4,1,6,base)
          block(-2,d*9,12,2,1,6,base)
          block(-7,d*11,7,10,1,2,trim)
          for(let x=-7;x<3;x++)for(let z=9;z<12;z++)if(x>2-(z%2?4:8))voxel(x,d*11,z,trim)
          block(20,8*d-1,9,3,3,3,lamp)
          block(-22,d*7-1,9,1,3,2,0xff2435)
          for(let i=0;i<4;i++){
            const x=3+i*4
            block(x,d*6,10,2,2,5,chrome)
            for(let j=0;j<5;j++)block(x-j,(7+j)*d,11-j,2,1,2,j===3?steel:chrome)
          }
          block(-6,d*11,5,17,2,2,chrome)
          block(-7,d*11,5,1,2,2,0xff9132)
        }
      }else{
        const dirt=type==='cross', rear=dirt?-12:-16,front=dirt?12:19
        tyre(rear,0,dirt?6:8,dirt?2:4)
        tyre(front,0,dirt?7:6,2)
        block(rear,-2,6,-rear+5,5,2,steel)
        block(-6,-3,5,12,7,6,ink)
        for(const d of [-1,1]){
          for(let i=0;i<12;i++){
            const x=front-Math.round(i*(dirt?.42:.8))
            block(x,3*d,i+6,2,1,2,i<4?steel:chrome)
          }
          for(let i=0;i<3;i++)block(-4,4*d,6+i*2,8,1,1,chrome)
        }
        block(-11,-3,11,14,7,3,base)
        block(-10,-3,14,10,7,1,ink)
        block(0,-4,11,8,9,5,base)
        block(2,-2,16,4,5,1,trim)
        block(8,-7,18,2,15,1,ink)
        if(dirt){
          block(-18,-2,14,9,5,2,base)
          block(-15,3,11,10,2,2,chrome)
          block(9,-3,15,10,7,2,base)
          block(10,-3,17,2,7,6,white)
          block(12,0,18,1,2,4,ink)
          for(const d of [-1,1]){
            block(-10,4*d,11,6,1,4,white)
            block(6,7*d,18,5,2,2,trim)
          }
        }else{
          block(-21,-4,16,10,9,2,base)
          block(-12,-4,14,2,9,8,ink)
          for(const d of [-1,1]){
            block(-18,6*d-1,7,8,3,7,base)
            block(-18,6*d-1,13,8,3,1,trim)
            block(-19,5*d,5,22,2,2,chrome)
            block(9,d*7,18,2,1,4,chrome)
          }
          block(11,-2,16,3,5,5,chrome)
          block(14,-1,17,1,3,3,lamp)
        }
        if(!burnt){
          // Upright trail rider vs. laid-back cruiser, feet forward.
          const hip=dirt?-4:-7
          block(hip-2,-3,15,6,7,8,dirt?base:ink)
          block(hip-3,-3,20,7,7,2,trim)
          for(const d of [-1,1]){
            block(hip,4*d,12,dirt?5:9,2,4,ink)
            block(dirt?-1:2,d*4,7,3,2,6,dirt?white:steel)
            for(let i=0;i<=12;i++)block(hip+Math.round((8-hip)*i/12),d*(4+Math.floor(i/5)),21-Math.floor(i/4),2,2,2,i>9?trim:dirt?base:ink)
          }
          const hx=hip+(dirt?3:0)
          for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++)for(let z=-4;z<=4;z++){
            if(x*x+y*y+z*z>21)continue
            const visor=x>=2&&Math.abs(z)<=1
            voxel(hx+x,y,26+z,visor?(z===0?0x64eaff:ink):Math.abs(y)<=1?trim:dirt?white:base)
          }
          if(dirt)block(hx+2,-4,29,5,9,1,base)
        }
      }
    }else if(type==='vault'){
      // Cash-in-transit truck. Coordinates run from the open tailgate to the cab.
      function block(x0,x1,y0,y1,z0,z1,col){
        for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
          if(x>x0&&x<x1&&y>y0&&y<y1&&z>z0&&z<z1)continue
          voxel(x,y,z,z===z1?tint(col,.92,25):y===y1?tint(col,.8):col)
        }
      }
      const steel=0x65788d,silver=0xc9d2cd,amber=0xffb72b,shadow=0x161b2e
      block(-28,27,-11,11,3,8,ink)
      block(-26,25,-12,12,8,13,steel)
      block(5,21,-11,11,12,24,steel)
      block(22,27,-11,11,9,14,0x8295a4)
      block(22,22,-9,9,15,22,ink)
      block(23,23,-8,8,16,20,0x26506a)
      block(23,23,0,0,16,20,ink)
      block(28,28,-7,7,7,12,ink)
      for(const z of [8,10,12])block(29,29,-6,6,z,z,steel)
      block(28,30,-12,12,4,6,0x425369)
      block(-26,6,-12,12,24,27,silver)
      block(-24,4,-10,10,28,28,0x899aae)
      block(-15,-4,-6,6,29,30,ink)
      block(-14,-5,-5,5,31,31,steel)
      for(const y of [-3,0,3])block(-12,-7,y,y,32,32,0x2d394e)
      // Recessed vault, paired outward-opening doors, hinges and tail lights.
      block(-26,-15,-10,10,9,23,shadow)
      block(-32,-26,-12,12,5,7,silver)
      for(const d of [-1,1]){
        const edge=d*12
        block(-26,6,edge,edge,9,26,steel)
        block(-25,5,edge+d,edge+d,14,17,amber)
        for(const x of [-25,-12,4])block(x,x,edge+d,edge+d,9,25,0x354559)
        block(-24,4,edge+d,edge+d,23,24,0xaab8c5)
        block(-11,-5,edge+d,edge+d,19,21,ink)
        block(-35,-27,edge,edge,8,24,0x38435b)
        block(-34,-29,edge+d,edge+d,11,22,0x91a3b6)
        block(-34,-29,edge+d,edge+d,14,16,amber)
        block(-36,-36,edge,edge,9,12,0xff293a)
        block(9,18,edge,edge,15,21,ink)
        block(11,17,edge+d,edge+d,16,19,0x4cabc0)
        block(23,26,edge,edge,10,12,amber)
        block(28,29,d*9-1,d*9+1,10,12,0xfffad4)
        block(12,15,d*7-1,d*7+1,25,26,amber)
        for(const wx of [-18,18]){
          for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){
            const r=x*x+z*z
            if(r>27)continue
            for(let w=10;w<=14;w++)voxel(wx+x,d*w,5+z,w===14&&r<10?(r<3?ink:rim):tire)
          }
        }
      }
      // Two bulging canvas bags with protruding lime bundles and gold straps.
      for(const d of [-1,1]){
        const y=10*d,offset=d<0?5:0
        for(let z=6;z<=17;z++){
          const r=[4,5,6,6,6,6,6,5,5,4,3,4][z-6]
          for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
            if(dx*dx+dy*dy>r*r+1)continue
            voxel(-36+offset+dx,y+dy,z,z===16?0x854225:z<8?0xb96525:dy>4?0xe18d29:0xffd568)
          }
        }
        for(let j=0;j<3;j++){
          const x=-39+offset+j*3,z=20+(j+d+1)%3
          block(x,x+1,y-3,y+3,17,z,0x19a35c)
          block(x,x+1,y-2,y+2,z,z,0xb5ff8b)
          block(x,x+1,y,y,z,z,0xffeb9c)
        }
      }
      // Masked lookout, orange vest and compact SMG resting on the rear step.
      block(-34,-27,-3,3,8,17,ink)
      block(-36,-28,-5,5,16,25,0xff6828)
      block(-37,-34,-5,5,19,20,shadow)
      block(-38,-29,-5,5,26,34,shadow)
      block(-37,-31,-4,4,35,35,0x44475a)
      block(-39,-39,-4,4,29,31,0xffc694)
      for(const y of [-2,2]){
        voxel(-40,y,30,ink)
        block(-41,-34,y*2-1,y*2+1,22,24,0x343448)
      }
      block(-44,-40,-2,2,22,25,0xf6a569)
      block(-46,-37,-1,1,24,27,0x101524)
      block(-45,-39,-1,1,27,27,0xb3c2d5)
      block(-45,-43,-1,1,18,23,ink)
      block(-55,-46,-1,0,25,26,0x0b1021)
      block(-54,-47,0,0,26,26,0xaabbd2)
      block(-53,-52,0,0,27,28,0xffaf26)
    }else if(moto){

      // Wheels (front & rear chunky slicks)
      for(const wx of [-12,11]){
        for(let x=-5;x<=5;x++)for(let dz=-5;dz<=5;dz++){
          const r=x*x+dz*dz;
          if(r>26)continue;
          for(let y=-2;y<=2;y++){
            const hub=r<=7;
            voxel(wx+x,y,5+dz,Math.abs(y)===2?wheel(x,dz,r,hub?(r<=1?ink:dz>0?white:0x54f0ff):dz>2?tire:ink):hub?rim:dz>2?tire:ink);
          }
        }
      }
      // Engine block, swingarm & twin chrome exhausts
      for(let x=-10;x<=7;x++)for(let y=-3;y<=3;y++)for(let z=4;z<=8;z++){
        if(Math.abs(y)===3&&x>-2&&x<5)continue;
        voxel(x,y,z,z<=5?0x3a4358:x<-5?0x9fb0c2:0x566178);
      }
      for(const d of [-3,3])for(let x=-17;x<=-6;x++)voxel(x,d,7+(x<-12?1:0),x===-17?0xff6a33:0xbac7d4);
      // Aerodynamic racing fairing, tank & sculpted tail
      for(let x=-15;x<=15;x++){
        const nose=x>6,tail=x<-7;
        const w=nose?Math.max(1,4-Math.floor((x-6)/3)):tail?Math.max(1,3-Math.floor((-x-7)/3)):4;
        const zLo=nose?8+Math.floor((x-6)/3):tail?10+Math.floor((-x-7)/3):7;
        const zHi=nose?14-Math.floor((x-6)/4):tail?13:12;
        for(let z=zLo;z<=zHi;z++)for(let y=-w;y<=w;y++){
          let col=z===zHi?(Math.abs(y)<=1?white:gleam):y>0?side:base;
          if(style&&(Math.abs(y)===w||z===zHi)){
            if(skin===1&&((x+z+40)%7)<3)col=trim
            if(skin===2&&(z===zHi-1||x<-9))col=trim
          }
          if(x>=13&&z>=10&&z<=12&&Math.abs(y)<=2)col=0xfffad0;
          if(x<=-14&&z>=11&&Math.abs(y)<=1)col=0xff2a44;
          if(x>=-4&&x<=2&&z===zHi)col=0x23263a; // seat
          voxel(x,y,z,col);
        }
      }
      // Windscreen & clip-on handlebars
      for(let x=6;x<=12;x++)for(let y=-2;y<=2;y++)voxel(x,y,13+Math.floor((12-x)/3),Math.abs(y)===2?ink:0x8beeff);
      for(let y=-7;y<=7;y++)voxel(6,y,14,Math.abs(y)>5?0xff364c:ink);
      // Front forks
      for(let z=5;z<=14;z++)for(const d of [-2,2])voxel(11-Math.floor((z-5)*.5),d,z,0xc9d7e3);
      const suit=style?trim:0xff334e,helmet=style?base:white
      // Crouched racer (suit, arms, legs, glossy visor helmet)
      if(!burnt){
        for(let x=-6;x<=3;x++)for(let y=-4;y<=4;y++)for(let z=12;z<=18;z++){
          if(Math.abs(y)===4&&(x<-3||x>1||z>16))continue;
          if(z===18&&Math.abs(y)>2)continue;
          let col=z>=16?(Math.abs(y)<=1?suit:helmet):0x222940;
          if(x<-3&&z<15)col=0x1b2034;
          voxel(x,y,z,col);
        }
        // Arms to grips
        for(let t=0;t<=5;t++)for(const d of [-1,1])voxel(1+t,d*(4+Math.round(t*.4)),15-Math.round(t*.2),t>3?suit:0x2b334f);
        // Legs on pegs
        for(let z=7;z<=12;z++)for(const d of [-4,4])voxel(-3+Math.floor((12-z)*.6),d,z,z<9?suit:0x222940);
        // Racing helmet with cyan-tinted visor
        for(let x=0;x<=7;x++)for(let y=-3;y<=3;y++)for(let z=18;z<=24;z++){
          if((x-3.5)**2+y*y+(z-21)**2>12.5)continue;
          let col=x>=5&&z>=20&&z<=22?(Math.abs(y)<=2?0x243b5e:ink):z>=23?helmet:Math.abs(y)<=1&&x<5?suit:helmet;
          if(x>=6&&z===21&&Math.abs(y)<=1)col=0x78e8ff;
          voxel(x,y,z,col);
        }
      }
    }else if(bus){
      // Heavy Mega Bus body
      for(let z=2;z<=belt;z++)for(let x=-L;x<=L;x++)for(let y=-B;y<=B;y++){
        const ax=Math.abs(x),ay=Math.abs(y);
        if(ax+ay>L+B-1)continue;
        const end=ax>=L-1;
        let col=z<=3?ink:z===4?dark:end?(x>0?base:dark):y>0?side:base;
        if(z===2&&(roll||pitch)){
          col=ay>9?ink:0x374051;
          if(ay===8||ax===L-7||ax===0)col=0x757984;
          if(ay<=2)col=0x505568;
        }
        if(z===belt)col=white;
        else if(z===belt-1)col=ink;
        else if(z===belt-2&&!end)col=hi;
        if(end&&z>=5&&z<=8){
          if(x>0&&ay>=7)col=z>=7?0xfffad0:0xffc64b;
          else if(x>0&&ay<7)col=z%2?ink:0x4a5568;
          else if(x<0&&ay>=7)col=z>=7?0xff5b3e:0xc71b38;
          else col=dark;
        }
        if(end&&z===4&&ay<10)col=0x394356;
        if(style&&!end&&ay===B&&z>=5){
          if(skin===1&&z>=8+Math.round(1.7*Math.sin(x*.15)))col=trim
          if(skin===2&&((x+z+48)%12)<5)col=trim
        }
        if(y===B&&x>=14&&x<=22&&z>=4)col=x===18?ink:0x2b3650; // entry door lower
        voxel(x,y,z,col);
      }
      // Tall panoramic bus cabin & windows
      for(let z=belt+1;z<=top;z++){
        const roof=z===top,band=z>=top-2&&z<top;
        const w=roof?B-1:B;
        for(let x=-L;x<=L;x++)for(let y=-w;y<=w;y++){
          const ax=Math.abs(x),ay=Math.abs(y);
          if(ax+ay>L+w-1)continue;
          const edge=ax>=L-1||ay>=w-1;
          if(!edge&&!roof)continue;
          let col=roof?(ax>=L-2||ay>=w-1?0xd8dce3:white):band?(ax>=L-1&&x>0&&ay<=7&&z===top-2?0xffa824:base):y>0?side:base;
          if(style&&roof)col=ay>=w-1?trim:base
          if(band&&x>L-2&&ay<=6&&z===top-2)col=(ay+10)%2?0xffdf49:ink; // route sign
          if(!roof&&!band){
            const isWin=z>=belt+2&&z<=top-3;
            const pillar=ax>=L-1?ay>=w-2:(x%8===0||x%8===1||x<-L+2||x>L-3);
            if(isWin&&!pillar){
              col=(y+z)%5===0?0x87d7ea:0x2a5475;
              if(x>L-2)col=(y+z)%4===0?0x9be7f5:0x244966; // windshield
            }else if(isWin&&pillar){
              col=ink;
            }
          }
          if(z===belt+1||z===top-1&&edge)col=ink;
          voxel(x,y,z,col);
        }
      }
      // Twin surfboards or a lightning bolt on the roof.
      if(style&&skin===1){
        for(const d of [-1,1])for(let x=-22;x<=18;x++){
          const r=Math.min(3,Math.floor((21-Math.abs(x+2))/2))
          for(let y=-r;y<=r;y++)voxel(x,d*5+y,top+2,Math.abs(y)===r?ink:y===0?0xff6642:trim)
        }
      }else if(style){
        for(let x=-27;x<=26;x++)for(let d=0;d<6;d++){
          const y=Math.round(x*.28)+(x<0?2:-6)+d
          voxel(x,y,top+1,d<2?white:trim)
        }
        for(const x of [-21,16])for(let y=-8;y<=8;y+=4)voxel(x,y,top+1,0x52fff5)
      }else{
        // Roof AC pods
        for(const rx of [-14,4])for(let x=rx-5;x<=rx+5;x++)for(let y=-6;y<=6;y++)for(let z=top+1;z<=top+3;z++)
          voxel(x,y,z,z===top+3?0xe9eef2:Math.abs(y)===6||Math.abs(x-rx)===5?0x8996a8:0xc5cfd9);
      }
      for(const ly of [-8,0,8])voxel(L-1,ly,top+1,0xffc938);
      for(const ly of [-8,8])voxel(-L+1,ly,top+1,0xff3048);
      // 3 axles (front + twin rear) + big side mirrors
      for(const dir of [-1,1]){
        for(const wx of [-22,-11,20]){
          for(let x=-4;x<=4;x++)for(let dz=-4;dz<=4;dz++){
            const r=x*x+dz*dz;
            if(r>19)continue;
            for(let w=B-3;w<=B+1;w++)
              voxel(wx+x,w*dir,4+dz,w===B+1?wheel(x,dz,r,r<=5?(r===0?ink:dz>0?white:rim):dz>2?tire:ink):dz>2?tire:ink);
          }
        }
        for(let z=belt+2;z<=belt+6;z++)voxel(L+1,dir*(B+1),z,ink);
      }
    }else{
    for(let z=2; z<=belt; z++) for(let x=-L;x<=L;x++) for(let y=-B;y<=B;y++){
      const ax=Math.abs(x), ay=Math.abs(y);
      if(ax+ay>L+B-2 || (z===belt && ay===B)) continue;
      const end=ax>=L-1;
      let col = z<=3 ? ink : z===4 ? dark : end ? (x>0?base:dark) : y>0?side:base;
      if(z===2 && (roll||pitch)){
        // Floor pan, rails, axles, gearbox and exhaust visible during rolls.
        col=ay>8?ink:0x374051
        if(ay===7||ax===L-8)col=0x757984
        if(ay<=2)col=0x505568
        if(x>6&&x<L-5&&ay<6)col=x%3?0x677384:0x292f42
        if(y===4&&x<8)col=0xb6aba1
        if(x<4-L&&y>=3&&y<=6)col=0x878b92
      }
      if(z===belt) col=panel(x,y,ay===B-1?gleam:hi);
      else if(z===belt-1 && !end) col=base;
      if(end && z>=belt-4 && z<=belt-2) {
        if(ay>=6) col=x<0?(z===belt-3?0xff7350:0xc71b38):z===belt-4?0xffc04b:0xfffcd3;
        else col=x>0?ink:ay<=3?white:dark;
      }
      if(end && z===4 && ay<9) col=0x516279;
      if(ay===B && z===belt-3 && x>=-6 && x<=-4) col=ink;
      if(crew){
        if(z===belt-2&&!end)col=ink
        if(muscle&&z===belt&&ay>=2&&ay<=4)col=ink
        if(relay&&z===belt-3&&!end)col=0x5fffd9
        if(wagon&&z===belt-3&&!end)col=0xffaf29
        if(pickup&&x<-3&&ay<10&&z===belt)col=0x303045
      }
      if(type==='police' && ay>=B-1 && ax<11 && z>=5)col=z===6?0x1762b9:ax<3&&z>=7?0xf9ba33:white;
      if(type==='taxi' && ay===B && z>=6 && z<=7) col=((x+24>>1)+z)%2?white:ink;
      if(style&&sport&&ay===B&&z>=5&&z<=7){
        if(skin===1&&ax<6)col=x===1||x===2?ink:trim
        if(skin===2&&((x+23)>>2)%2===(z>>1)%2)col=trim
      }
      if(player && z===belt && x>=13 && x<=15 && ay>=6 && ay<=8) col=dark;
      voxel(x,y,z,col);
    }
    // Taper the glasshouse as the slices approach the roof.
    for(let z=belt+1; z<=top; z++){
      const h=z-belt, t=h/(top-belt);
      const back=pickup?-4:relay||wagon?-L+2:truck?11:van?-L+2:-15+Math.round(t*5);
      const front=pickup||relay?16-Math.floor(t*4):truck?L-1-Math.floor(t*3):van?L-4-Math.round(t*4):11-Math.round(t*6);
      const width=B-2-Math.floor(t*1.1);
      for(let x=back;x<=front;x++) for(let y=-width;y<=width;y++){
        const ay=Math.abs(y), roof=z===top;
        const pillar=x===front || x===back || (!truck && (x===-4||x===-5));
        let col=ay===width?(pillar ? side : 0x203953):0x355d7b;
        if(ay<width && (y+h===1 || y+h===2 || y+h===5)) col=0x75b9cc;
        if(h===1 || h===top-belt-1) col=ink;
        if(ay===width && van && x<6) col=x===-11?dark:side;
        if(roof) col=panel(x,y,ay===width||x===front?gleam:hi);
        if(crew){
          if(relay&&x<-7&&!roof)col=z===top-3?0x2adce1:side
          if(!roof&&ay===width&&x>=-2&&x<6)col=ink
          if(passenger&&x>=-3&&x<=5&&y*passenger>=6&&!roof){
            if(ay>6)continue
            col=ink
          }
          if(roof&&muscle&&ay>=2&&ay<=4)col=ink
          if(roof&&wagon&&(ay===width-1||x===-17||x===-8))col=ink
        }
        voxel(x,y,z,col);
      }
    }
    if(crew){
      for(const d of [-1,1]){
        for(let x=-L+3;x<=L-3;x++)voxel(x,d*12,4,0x354158)
        for(let x=-3;x<=6;x++)voxel(x,d*11,belt+1,ink)
        if(pickup){
          for(let x=-L;x<-3;x++)for(let z=13;z<=15;z++)voxel(x,11*d,z,z===15?gleam:base)
          for(let z=14;z<=22;z++)voxel(-6,9*d,z,ink)
        }
      }
      if(passenger){
        // Build through the window opening, in the door's depth buffer.
        const d=passenger,shoulder=pickup?25:wagon?23:21
        const stripe=pickup?0xd593ff:wagon?0xff7734:0xffd12d
        const jacket=pickup?0x61428a:wagon?0xaa3031:0x344163
        const put=(x,y,z,col)=>voxel(x,d*y,z,col)
        // Bent waist, contrasting jacket panels, forearm braced on the sill.
        for(let z=belt+1;z<=shoulder+2;z++){
          const lean=Math.min(1,(z-belt-1)/(shoulder-belt-2))
          const cy=9+Math.round(8*lean)
          for(let x=-5;x<=6;x++)for(let y=-4;y<=4;y++){
            if(Math.abs(x)+Math.abs(y)>8)continue
            let col=x<0||y<0?ink:jacket
            if(y===4&&x>=1)col=tint(jacket,1.12,12)
            if(x===4&&z<shoulder)col=stripe
            if(z>=shoulder+1)col=x>2?stripe:0x29304a
            put(x,cy+y,z,col)
          }
        }
        for(let i=0;i<8;i++)for(let x=3;x<=7;x++)for(let y=0;y<4;y++)
          put(x,12+y+i,belt+3+i,i===3?stripe:x===3?ink:jacket)
        // Hood, folded fabric, eye opening, headband and trailing knot.
        for(let h=0;h<=12;h++){
          const w=h===12?4:h===0||h===11?5:6
          for(let x=-w;x<=w;x++)for(let y=-w;y<=w;y++){
            if(Math.abs(x)+Math.abs(y)>2*w-2)continue
            let col=h===12?0x485572:x>2||y<-3?0x28314c:0x151930
            if(h===12&&x<0&&y<2)col=0x5d6984
            if(h>=3&&h<=7&&x<=-4&&Math.abs(y)<=5){
              col=pickup?0x9b58df:h===7?0xc57148:0xffcf8f
              if(h>=4&&h<=6&&Math.abs(y)>=1&&Math.abs(y)<=2)col=pickup?0xffecfc:ink
            }
            if(h===8||h===9)col=x<0?stripe:tint(stripe,.72)
            put(x,18+y,shoulder+3+h,col)
          }
        }
        for(let i=0;i<9;i++){
          put(3+i,23,shoulder+11-Math.floor(i/3),stripe)
          put(3+i,23,shoulder+10-Math.floor(i/3),tint(stripe,.65))
        }
      }
      if(pickup)for(let y=-10;y<=10;y++)voxel(-6,y,22,ink)
      if(muscle)for(let y=-11;y<=11;y++){
        voxel(-21,y,14,ink);voxel(-20,y,14,side)
        if(Math.abs(y)===8)for(let z=11;z<=13;z++)voxel(-20,y,z,ink)
      }
    }
    if(truck) for(let z=8;z<=29;z++) for(let x=-L;x<=9;x++) for(let y=-B;y<=B;y++){
      const edge=x===-L||x===9||Math.abs(y)===B;
      if(!edge && z<29) continue;
      let col=z===29?(edge?0xcad3d9:0xfffaeb):z===28||z===8?ink:0xb8c3cc;
      if(z>12 && z<18) col=z===13?dark:base;
      if(x===-L && y===0) col=0x697589;
      voxel(x,y,z,col);
    }
    if(type==='police'){
      for(let x=-6;x<=-2;x++)for(let y=-9;y<=9;y++)for(let z=top+1;z<=top+3;z++)
        voxel(x,y,z,hit||z===top+1?ink:y<-1?0x1c70ff:y>1?0xfc2345:white);
      for(let x=12;x<=18;x++)for(let y=-4;y<=4;y++)
        if(Math.abs(x-15)+Math.abs(y)<5)voxel(x,y,belt+1,0xffcb49)
    }
    if(type==='taxi') for(let x=-5;x<=0;x++) for(let y=-4;y<=4;y++)
      for(let z=top+1;z<=top+3;z++) voxel(x,y,z,z===top+3?white:ink);
    if(player) for(let y=-11;y<=11;y++) {
      for(let x=-21;x<=-19;x++) voxel(x,y,13,x===-21?ink:style?trim:base);
      if(Math.abs(y)===7) for(let z=9;z<13;z++) voxel(-20,y,z,ink);
    }
    for(const dir of [-1,1]){
      for(const wx of truck?[-22,-12,21]:[-L+8,L-8]){
        for(let x=-4;x<=4;x++) for(let dz=-4;dz<=4;dz++){
          const r=x*x+dz*dz;
          if(r>19) continue;
          for(let w=B-3;w<=B+1;w++)
            voxel(wx+x,w*dir,4+dz,w===B+1?wheel(x,dz,r,r<=5?(r===0?ink:dz>0?white:rim):dz>2?tire:ink):dz>2?tire:ink);
        }
      }
      for(let x=0;x<=2;x++) for(let w=B;w<=B+1;w++) voxel((truck?23:van?14:7)+x,dir*w,belt+2,base);
    }
    }
    for(let i=0;i<pixels.length;i++){
      let rgb=pixels[i];
      if(!rgb){
        if(!pixels[i+1]&&!pixels[i-1]&&!pixels[i+W]&&!pixels[i-W]) continue;
        rgb=ink;
      }
      img.data[i*4]=rgb>>16; img.data[i*4+1]=(rgb>>8)&255;
      img.data[i*4+2]=rgb&255; img.data[i*4+3]=255;
    }
    ctx.putImageData(img,0,0);
    // Keep the small printed dollar legible at the fixed chase angle.
    if(type==='vault'&&s<-.999){
      ctx.fillStyle='#653724'
      const dollar=[4,15,20,14,5,30,4]
      dollar.forEach((row,i)=>{
        for(let j=0;j<5;j++)if(row&(16>>j))ctx.fillRect(CX-24+j,CY+10+i,1,1)
      })
    }
    return canvas;
  }
  window.drawCar = (ctx,car) => {
    const frame=(Math.round(car.a*32/Math.PI)%64+64)%64;
    const roll=(Math.round(car.roll*8/Math.PI)%16+16)%16;
    const pitch=Math.round((car.pitch||0)*16/Math.PI)%32
    const damage=car.hit?Math.min(3,1+Math.floor(car.damage)):0;
    if(car.dents&&!car.spriteId)car.spriteId=++nextId
    const key=[pitch,car.spriteId,car.revision,car.burnt,car.type,car.color,frame,roll,damage,!!car.player,car.passenger,car.skin].join('/');
    let sprite=cache.get(key);
    const a=frame*Math.PI/32, z=Math.round(car.z||0);
    if(!sprite){
      sprite=build(car.type,car.color,a,damage,car.player,roll*Math.PI/8,car.dents,car.burnt,pitch*Math.PI/16,car.passenger,car.skin);
      if(cache.size>=768) cache.delete(cache.keys().next().value);
      cache.set(key,sprite);
    }
    ctx.save();
    const u=Math.cos(a)-Math.sin(a),v=Math.cos(a)+Math.sin(a);
    ctx.transform(.866*u,.5*v,-.866*v,.5*u,2,2);
    const fade=1-Math.min(.5,z/380);ctx.scale(fade,fade);ctx.globalAlpha=fade
    ctx.fillStyle='rgba(16,23,49,.46)';
    let l=car.type==='monster'?29:car.type==='vault'?34:car.type==='bus'?36:car.type==='truck'?34:car.type==='van'?28:car.type==='moto'?20:25;
    let sw=car.type==='monster'?21:['moto','cross','chop'].includes(car.type)?7:14;
    if(!car.noShadow){ctx.beginPath();ctx.roundRect(-l,-sw,l*2,sw*2,6);ctx.fill()}
    ctx.restore();
    ctx.save();
    ctx.translate(0,-z);

    ctx.drawImage(sprite,-CX,-CY);
    ctx.restore();
    if(car.side&&!car.hit){
      const pulse=Math.floor(performance.now()/133+car.side*.5)%2?1:-1
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      for(const d of [-1,1]){
        const x=Math.round(.866*(-4*u-d*6*v)),y=Math.round(.5*(-4*v+d*6*u)-21)
        const color=d<0?'#126aff':'#ff163b'
        ctx.fillStyle=color
        ctx.globalAlpha=d===pulse?.4:.08
        ctx.beginPath();ctx.ellipse(20*u-d*14*v,10*v+d*8*u,17,7,0,0,Math.PI*2);ctx.fill()
        for(let r=14;r>=4;r-=3){
          ctx.globalAlpha=d===pulse?.18:.03
          ctx.fillRect(x-r,y-r*.6,r*2,r*1.2)
        }
        ctx.globalAlpha=d===pulse?1:.5;ctx.fillStyle=d===pulse?'#fffad9':color
        ctx.fillRect(x-3,y-2,6,4)
      }
      ctx.restore()
    }
    if(damage>=2){
      const {u:sx,v:sy}=car.hotspot||{u:14,v:0}
      const phase=performance.now()/75+car.a*19;
      ctx.save();
      for(let i=0;i<3;i++){
        const age=((phase+i*10)%30+30)%30;
        ctx.globalAlpha*=.7*(1-age/30);
        ctx.fillStyle=i===0?'#423b4b':'#897987';
        const r=Math.floor(3+age*.15);
        ctx.fillRect(Math.floor(.866*(sx*u-sy*v)+age*.23)-r,Math.floor(.5*(sx*v+sy*u)-9-z-age)-r,r*2,r*2);
        ctx.globalAlpha=1;
      }
      ctx.restore();
    }
  };
})();
