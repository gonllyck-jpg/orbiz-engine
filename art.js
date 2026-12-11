// All artwork is drawn on a low-resolution grid, including the animation frames.
(() => {
  "use strict";
  const backgrounds = [
    { id: "meadow", name: "Цветочная долина" }, { id: "forest", name: "Лунный лес" },
    { id: "coast", name: "Морской берег" }, { id: "city", name: "Город на закате" },
    { id: "space", name: "Далёкая планета" }
  ];
  const characters = [
    { id: "mira", name: "Мира" }, { id: "leo", name: "Лео" }, { id: "aya", name: "Ая" },
    { id: "max", name: "Макс" }, { id: "zoe", name: "Зоя" }
  ];
  const props = [
    { id: "crystal", name: "Кристалл" }, { id: "tree", name: "Сосна" }, { id: "chest", name: "Сундук" },
    { id: "flower", name: "Ромашка" }, { id: "star", name: "Звезда" }
  ];
  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  function renderer(c) {
    function box(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    // Scan-line fill keeps diagonal silhouettes crisp at any display scale.
    function poly(points, color) {
      const ys = points.map(p => p[1]);
      for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
        const cuts = [];
        for (let i = 0; i < points.length; i++) {
          const [x1, y1] = points[i];
          const [x2, y2] = points[(i + 1) % points.length];
          const row = y + 0.5;
          if ((y1 <= row && row < y2) || (y2 <= row && row < y1)) {
            cuts.push(x1 + (row - y1) / (y2 - y1) * (x2 - x1));
          }
        }
        cuts.sort((a, b) => a - b);
        for (let k = 0; k + 1 < cuts.length; k += 2) {
          const left = Math.round(cuts[k]);
          box(left, y, Math.round(cuts[k + 1]) - left, 1, color);
        }
      }
    }
    function oval(x, y, rx, ry, color) {
      for (let row = -ry; row <= ry; row++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - row * row / (ry * ry))));
        box(x - half, y + row, half * 2 + 1, 1, color);
      }
    }
    return {box, poly, oval};
  }
  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const W = 256, H = 160;
  function bands(g, values) {
    values.forEach(([y, color], i) => g.box(0, y, W, (values[i + 1]?.[0] ?? H) - y, color));
  }
  function cloud(g, x, y, scale, light, shade) {
    const runs = [[6, 8, 39], [0, 7, 48], [5, 6, 37], [8, 5, 31], [10, 4, 27], [13, 3, 12], [15, 2, 8], [17, 1, 4], [28, 3, 6], [30, 2, 3]];
    for (const [dx, dy, len] of runs) g.box(x + dx * scale, y + dy * scale, len * scale, scale, dy === 8 ? shade : light);
  }
  function pine(g, x, y, h, dark, lit, trunk = dark) {
    const width = Math.max(2, Math.floor(h * .27));
    g.box(x - 1, y - h * .22, 3, h * .22, trunk);
    for (const [top, bottom, spread] of [[1, .61, .45], [.83, .4, .71], [.66, .18, 1]]) {
      g.poly([[x, y - h * top], [x + width * spread, y - h * bottom], [x + 2, y - h * bottom + 1], [x, y - h * bottom], [x - width * spread, y - h * bottom]], dark);
      g.poly([[x, y - h * top + 1], [x - width * spread, y - h * bottom], [x - 1, y - h * bottom - 2]], lit);
    }
  }
  function meadow(g, rnd) {
    bands(g, [[0,"#a99be4"],[12,"#b7a5ea"],[26,"#c9b2ef"],[41,"#d8bfed"],[55,"#e9d2ec"],[69,"#f8e3de"]]);
    cloud(g, 9, 18, .8, "#f7eafd", "#e7d2ef");
    cloud(g, 63, 8, .68, "#f8ebff", "#dfc9ef");
    cloud(g, 143, 30, .68, "#fff0f8", "#ebd3ea");
    cloud(g, 196, 11, 1, "#faedff", "#e4d0f0");
    cloud(g, -12, 49, .6, "#f7e3ef", "#ebd2e7");
    // Faceted mountains rise from a cooler, mistier range at the horizon.
    g.poly([[0,79],[25,65],[34,68],[61,49],[72,56],[84,42],[99,52],[118,32],[130,44],[135,41],[160,66],[176,53],[184,58],[212,36],[229,49],[239,44],[256,57],[256,110],[0,110]], "#b3a5d9");
    g.poly([[0,83],[13,75],[24,77],[47,56],[49,59],[63,48],[67,51],[75,46],[89,60],[98,63],[116,81],[132,74],[149,58],[155,60],[172,42],[180,48],[190,59],[199,62],[207,55],[221,65],[239,43],[255,53],[256,111],[0,111]], "#998bc9");
    g.poly([[47,56],[49,59],[64,48],[60,56],[64,55],[52,68],[55,59],[41,70]], "#c7b5e5");
    g.poly([[75,46],[89,60],[98,63],[115,81],[99,76],[94,69],[90,69],[77,56],[80,61],[72,53]], "#877fbd");
    g.poly([[172,42],[180,48],[190,59],[184,56],[182,58],[176,51],[174,52],[171,48],[163,58],[163,54]], "#d3bfe9");
    g.poly([[239,43],[229,56],[232,55],[224,64],[239,56],[236,61],[244,54],[249,57]],"#c1aee0");
    g.poly([[0,83],[17,79],[29,82],[40,80],[58,85],[74,79],[88,75],[98,77],[114,85],[131,81],[145,75],[163,79],[183,72],[197,76],[210,68],[226,72],[240,67],[256,72],[256,110],[0,110]],"#9ab4c2");
    for(let x=-3; x<W; x+=2+Math.floor(rnd()*3)) {
      const y=95 - Math.round(4*Math.sin(x/22));
      pine(g,x,y,5+Math.floor(rnd()*12),"#719ca8","#7fa7ad");
    }
    g.poly([[0,90],[20,85],[37,88],[56,96],[75,98],[100,91],[119,94],[141,96],[157,93],[180,85],[199,84],[212,89],[231,88],[256,81],[256,112],[0,112]],"#729f94");
    for(let x=-2; x<W; x+=4+Math.floor(rnd()*5)){
      const side=Math.abs(x-121)/121;
      pine(g,x,103 - Math.round(side*6),7+Math.round(rnd()*8 + side*8),"#588777","#699985");
    }
    g.poly([[0,98],[30,99],[58,104],[91,105],[125,101],[146,99],[177,98],[203,94],[229,95],[256,90],[256,160],[0,160]], "#9bc789");
    g.poly([[0,105],[26,101],[44,102],[72,107],[88,111],[108,112],[117,115],[90,118],[67,118],[38,114],[15,114],[0,118]],"#b3d590");
    g.poly([[0,121],[32,118],[63,120],[99,116],[129,108],[147,106],[167,108],[201,105],[226,101],[256,104],[256,160],[0,160]],"#8dbb75");
    g.poly([[0,130],[22,126],[47,129],[63,127],[83,129],[120,120],[141,120],[159,118],[188,120],[206,116],[226,118],[256,113],[256,160],[0,160]],"#78ab6d");
    g.poly([[0,145],[22,142],[42,144],[72,138],[92,138],[118,134],[145,137],[170,131],[197,132],[216,127],[235,130],[256,124],[256,160],[0,160]],"#649965");
    const path = [[151,101],[163,100],[146,106],[139,110],[141,112],[160,115],[179,117],[188,121],[189,125],[175,133],[155,139],[140,145],[135,150],[135,154],[140,160],[72,160],[84,153],[103,145],[134,135],[159,128],[171,123],[170,121],[158,119],[137,116],[128,113],[129,110],[139,105]];
    g.poly(path, "#d7b583");
    g.poly([[151,101],[160,100],[143,106],[134,110],[136,113],[147,115],[171,118],[183,121],[185,124],[174,130],[151,137],[131,145],[121,153],[123,160],[82,160],[96,152],[115,144],[141,135],[163,128],[175,124],[176,121],[166,119],[143,116],[131,113],[131,110],[138,106]], "#efd39f");
    for(let i=0;i<450;i++){
      const x=Math.floor(rnd()*W), y=99+Math.floor(rnd()*61);
      if (gPath(path,x,y)) {if(rnd()>.72)g.box(x,y,1+rnd()*4,1,"#e0c290");continue;}
      const front=(y-99)/61;
      g.box(x,y,1+Math.floor(rnd()*(1+front*3)),1,rnd()>.55?"#a8c881":"#78a96c");
      if(front>.35 && rnd()>.72)g.box(x+1,y-1,1,1,"#9fbd76");
    }
    const blossoms=["#ffe9b3","#f3abaf","#ffe5da","#dfb8ef","#e7ce77"];
    for(let i=0;i<95;i++){
      const x=3+Math.floor(rnd()*250), y=106+Math.floor(rnd()*53);
      if(gPath(path,x,y))continue;
      const col=blossoms[i%blossoms.length];
      g.box(x,y-1,1,2,"#588b5b");
      g.box(x,y-2,1,1,col);
      if(y>126) {g.box(x-1,y-3,3,1,col);g.box(x,y-3,1,1,"#ffdc87");}
      if(y>140)g.box(x+1,y-1,2,1,"#95b775");
    }
    for(const [x,y,h] of [[-1,112,30],[7,111,21],[246,105,24],[254,107,33]])pine(g,x,y,h,"#42766b","#5c8e79","#5b7163");
  }
  function gPath(p,x,y) {
    let hit=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [a,b]=p[i], [c,d]=p[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
    }
    return hit;
  }
  function forest(g,rnd){
    bands(g,[[0,"#393b70"],[32,"#4a4b80"],[57,"#667197"],[86,"#91aaa7"],[106,"#63948b"]]);
    g.oval(170,38,12,12,"#ffeab6");g.oval(175,34,11,11,"#4a4b80");
    for(let i=0;i<70;i++)g.box(rnd()*W,rnd()*72,1,1,"#c0c6d5");
    for(const [base,count,h,d,l] of [[101,70,37,"#677f91","#738d9a"],[112,50,53,"#496d78","#567c81"],[125,30,62,"#345962","#426c6f"]]){
      for(let i=0;i<count;i++)pine(g,rnd()*W,base+Math.floor(rnd()*8),h*(.5+rnd()*.55),d,l);
    }
    g.poly([[0,120],[42,114],[85,122],[122,117],[169,110],[202,116],[235,109],[256,112],[256,160],[0,160]],"#466e67");
    g.poly([[0,136],[38,130],[70,135],[123,127],[165,129],[203,122],[256,126],[256,160],[0,160]],"#345a57");
    g.poly([[139,116],[149,116],[130,122],[129,125],[153,131],[169,137],[167,144],[146,159],[106,160],[132,149],[148,140],[148,137],[132,133],[116,128],[117,123]],"#789197");
    for(let i=0;i<95;i++){const x=rnd()*W,y=118+rnd()*42;g.box(x,y,2,1,"#6b9180");}
    for(const [x,y,h] of [[0,151,119],[21,139,92],[240,130,70],[257,148,121]])pine(g,x,y,h,"#263e48","#355558","#33484a");
    for(let i=0;i<40;i++){const x=rnd()*W,y=89+rnd()*69;g.box(x,y,1,1,"#ffe19b");if(i%6===0){g.box(x-1,y,3,1,"#e3cf90");g.box(x,y-1,1,3,"#e3cf90");}}
  }
  function coast(g,rnd){
    bands(g,[[0,"#80b7dc"],[22,"#98c9e2"],[42,"#b1dae6"],[66,"#cee7e6"],[83,"#62a6bd"],[90,"#70bac8"],[104,"#82cbd0"],[119,"#a5dbd2"],[134,"#efd6a4"]]);
    cloud(g,16,19,1,"#f6f7ee","#d5e5e3");cloud(g,118,32,.65,"#f8f6e8","#dbebdf");cloud(g,191,13,.8,"#f6f5ea","#d7e7e3");
    g.poly([[0,79],[18,72],[26,72],[45,79],[62,84],[0,84]],"#8caab1");
    for(let i=0;i<190;i++)g.box(rnd()*256,86+rnd()*47,2+rnd()*8,1,i%3?"#b4e1dc":"#e7efd9");
    const shore=[[0,116],[14,116],[30,120],[57,122],[76,125],[114,128],[143,127],[171,131],[202,128],[234,130],[256,127],[256,160],[0,160]];
    g.poly(shore,"#f7f1cf");g.poly(shore.map(([x,y])=>[x,y+3]),"#dfc392");g.poly(shore.map(([x,y])=>[x,y+6]),"#f1d59f");
    for(let i=0;i<120;i++)g.box(rnd()*W,137+rnd()*24,1+rnd()*2,1,i%2?"#dcb885":"#ffe6b1");
    const x=206;
    g.box(x,60,2,34,"#766d80");g.poly([[x-1,62],[x-1,84],[x-15,84]],"#ffecbf");g.poly([[x+3,68],[x+13,85],[x+3,85]],"#e39b86");g.poly([[x-18,87],[x+16,87],[x+11,92],[x-12,92]],"#806b70");
    for(const [a,b] of [[68,48],[79,45],[116,60]]){g.box(a,b,3,1,"#748a9e");g.box(a+3,b+1,2,1,"#748a9e");g.box(a+5,b,3,1,"#748a9e");}
    for(const [x,y,s] of [[24,139,1],[9,138,.72],[240,146,.65]]){
      g.poly([[x-3,y],[x,y-30*s],[x+5,y-37*s],[x+4,y-29*s],[x+2,y]],"#a07d5f");
      for(const dir of [-1,1])for(const k of [0,1,2]){
        const cx=x+4,cy=y-35*s;
        g.poly([[cx,cy],[cx+dir*(6+k*2)*s,cy-(7-k*3)*s],[cx+dir*(14+k*2)*s,cy-(6-k*5)*s],[cx+dir*(19+k)*s,cy+(k*6-1)*s],[cx+dir*11*s,cy+(k*3-2)*s]],k%2?"#579477":"#467f6e");
      }
    }
  }
  function city(g,rnd){
    bands(g,[[0,"#9890c4"],[23,"#b89bc9"],[43,"#d5a5bf"],[62,"#edb5aa"],[86,"#f6cea9"]]);
    g.oval(173,66,21,21,"#ffe2ad");cloud(g,17,31,.7,"#efd4d7","#dec3d0");cloud(g,203,26,.67,"#efd4d7","#dec3d0");
    for(const [y,low,high,col,windows] of [[112,14,45,"#a695b3","#cdb4bd"],[125,17,60,"#787891","#c3aab0"],[138,20,73,"#59677c","#f0bf91"]]){
      let x=-6;
      while(x<W){
        const w=9+Math.floor(rnd()*16), h=low+Math.floor(rnd()*(high-low));
        g.box(x,y-h,w,h,col);g.box(x+3,y-h-2,w-6,2,col);
        if(rnd()>.65)g.box(x+w-4,y-h-9,1,9,col);
        for(let wy=y-h+5;wy<y-3;wy+=6)for(let wx=x+3;wx<x+w-2;wx+=5)if(rnd()>.4)g.box(wx,wy,2,3,windows);
        x+=w+1+Math.floor(rnd()*3);
      }
    }
    g.box(0,134,256,26,"#9c8996");g.box(0,136,256,4,"#d4b8af");g.box(0,140,256,2,"#766e84");
    for(let x=0;x<256;x+=24){g.box(x,126,2,10,"#474e65");g.box(x,143,1,1,"#bca5a6");}g.box(0,127,256,2,"#50566d");
    for(let i=0;i<90;i++)g.box(rnd()*256,144+rnd()*16,2+rnd()*5,1,"#b29aa2");
    for(const x of [18,232]){g.box(x,103,2,32,"#455066");g.box(x-2,101,6,3,"#596078");g.box(x-2,96,6,5,"#fce4a6");g.box(x-3,95,8,2,"#505771");g.box(x,93,2,3,"#505771");}
  }
  function space(g,rnd){
    bands(g,[[0,"#282853"],[33,"#36345e"],[61,"#4b416e"],[85,"#66557f"],[110,"#8d7395"]]);
    for(let i=0;i<150;i++){const x=rnd()*W,y=rnd()*109;g.box(x,y,1,1,i%2?"#a29bbb":"#f5debb");if(i%23===0){g.box(x-1,y,3,1,"#eedcc8");g.box(x,y-1,1,3,"#eedcc8");}}
    g.oval(178,39,23,23,"#cba5c4");g.oval(173,35,18,18,"#e0b5c8");
    g.box(159,29,25,2,"#cfa8be");g.box(167,45,24,3,"#cfa8be");
    g.poly([[138,52],[153,46],[155,47],[143,52],[151,52],[180,45],[215,31],[213,30],[201,33],[203,30],[220,26],[224,27],[219,32],[194,43],[162,53],[142,56],[134,56]],"#eac8a9");
    g.poly([[0,102],[26,85],[42,93],[62,77],[78,88],[91,84],[117,105],[138,92],[158,95],[185,79],[214,98],[239,87],[256,93],[256,130],[0,130]],"#83729e");
    g.poly([[0,111],[26,101],[47,112],[83,106],[107,114],[146,107],[177,111],[210,99],[256,105],[256,160],[0,160]],"#ac91b0");
    g.poly([[0,134],[42,127],[74,130],[98,125],[136,129],[170,123],[205,127],[256,116],[256,160],[0,160]],"#967d9f");
    for(let i=0;i<13;i++){
      const x=rnd()*W,y=110+rnd()*51,r=3+Math.floor(rnd()*9);
      g.oval(x,y,r,Math.max(1,Math.floor(r/3)),"#baa0b5");g.oval(x,y-1,r-1,Math.max(1,Math.floor(r/3)),"#796a8a");
    }
    for(let i=0;i<95;i++)g.box(rnd()*W,114+rnd()*46,1+rnd()*2,1,"#c2a8bf");
  }
  const scenes={meadow,forest,coast,city,space};
  const landscapes=new Map();
  function drawBackground(ctx,id,w,h){
    if(!Object.hasOwn(scenes,id))id="meadow";
    if(!landscapes.has(id)){
      const surface=canvas(W,H);
      scenes[id](renderer(surface.getContext("2d")),random(528));
      landscapes.set(id,surface);
    }
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(landscapes.get(id),0,0,w,h);ctx.restore();
  }
  const palettes={
    mira:["#36283f","#614394","#9567c4","#bb94df","#ffc69e","#d9957c","#ec8752","#ffc16e","#963f40","#4d536e","#66506b"],
    leo:["#322d3b","#914e30","#c78048","#e6a860","#dc9b70","#b77555","#4e947c","#8cc897","#326963","#514958","#624747"],
    aya:["#2a2b3a","#24344a","#3f5269","#617586","#efba96","#c78c79","#dd697d","#fba594","#a44e6d","#4c586c","#483e51"],
    max:["#352b3c","#49313b","#72444a","#98605b","#bf8262","#965b4e","#6387bb","#98b4d7","#45618a","#4a566a","#534251"],
    zoe:["#342d42","#b4653e","#d89050","#f0b976","#ffd0a4","#daa585","#8c77ae","#c6aad6","#685888","#495e68","#614756"]
  };
  function person(g,id,pose,t){
    const [ink,hair,hairMid,hairLight,skin,skinShade,shirt,bright,shade,pants,boots]=palettes[id];
    const step=[0,1,0,-1][t], walk=pose==="walk", dance=pose==="dance", jump=pose==="jump";
    const dy=(walk&&t%2?1:0)+(pose==="idle"&&t===2?1:0)-(dance&&t%2?1:0)-(jump?2:0);
    const lean=dance?step:0;
    function b(x,y,w,h,col){g.box(x+lean,y+dy,w,h,col);}
    function foot(x,y){
      g.box(x,y,5,6,ink);g.box(x+1,y,3,4,pants);
      g.box(x,y+4,6,3,ink);g.box(x+1,y+4,4,1,boots);g.box(x+1,y+6,5,1,"#d8b7a1");
    }
    foot(8-(walk?step*2:0),26-(jump?3:walk&&step===1?1:0));
    foot(15+(walk?step*2:0),26-(jump?1:dance&&step?2:0));
    if(id==="mira"||id==="aya"){b(4,9,14,11,ink);b(5,11,12,8,hair);b(4,16,3,5,hairMid);}
    // Arms swing independently of the torso.
    const lift=dance?(step>0?5:1):jump?3:0;
    const swing=walk?step:0;
    b(4-swing,18-lift,4,7,ink);b(5-swing,18-lift,3,5,shirt);
    b(4-swing,23-lift,4,3,ink);b(5-swing,23-lift,2,2,skin);
    b(19+swing,18-(dance?5-lift:jump?3:0),4,7,ink);b(19+swing,19-(dance?5-lift:jump?3:0),3,4,shade);
    b(20+swing,23-(dance?5-lift:jump?3:0),4,3,ink);b(20+swing,23-(dance?5-lift:jump?3:0),3,2,skin);
    b(8,16,11,2,ink);b(7,18,14,8,ink);b(8,26,12,2,ink);
    b(8,18,11,8,shirt);b(8,19,2,5,bright);b(17,19,2,7,shade);
    b(12,17,5,2,skinShade);b(12,19,5,7,"#f8e5c4");b(15,21,2,5,"#d1baaa");
    b(9,25,3,1,shade);b(8,26,11,1,pants);
    if(id==="leo"){b(10,17,8,2,"#d59b52");b(10,18,2,4,"#efbf6f");}
    if(id==="max"){b(9,18,2,8,"#c6a779");b(10,22,6,2,"#b99b77");}
    if(id==="aya"){b(10,23,8,3,shirt);b(11,25,6,1,bright);}
    if(id==="zoe"){b(10,19,8,1,bright);b(14,21,1,1,bright);}
    // Face, cheek and nose share a lit side across all five characters.
    b(7,3,12,2,ink);b(5,5,16,3,ink);b(5,8,17,7,ink);b(7,14,14,3,ink);b(10,16,9,1,ink);
    b(7,7,13,7,skin);b(9,13,11,2,skin);b(11,15,7,1,skinShade);
    b(6,10,3,3,skinShade);b(8,13,2,2,skinShade);b(19,12,2,1,skin);
    b(10,10,3,1,skinShade);b(16,10,3,1,skinShade);
    b(11,11,2,2,ink);b(17,11,2,2,ink);b(11,11,1,1,"#fff4e3");b(17,11,1,1,"#fff4e3");
    b(9,13,2,1,"#e59e89");b(15,14,2,1,"#b77870");
    b(8,4,11,2,hairMid);b(6,6,14,3,hairMid);b(5,8,4,5,hair);b(8,8,3,3,hair);
    b(10,8,4,2,hairMid);b(14,8,2,1,hairMid);b(8,5,6,1,hairLight);b(7,6,3,1,hairLight);
    if(id==="mira"){
      b(3,8,4,7,ink);b(4,8,3,6,hairMid);b(3,14,5,3,hair);b(4,16,2,2,hairMid);
      b(17,5,4,2,hair);b(18,6,3,1,"#ffcb71");b(19,5,1,3,"#ffe4a0");
    }else if(id==="leo"){
      b(7,3,3,2,ink);b(11,2,5,3,ink);b(13,3,3,2,hairMid);b(17,3,3,3,hair);b(8,5,10,2,hairMid);
      b(9,5,4,1,hairLight);b(16,7,4,2,hair);
    }else if(id==="aya"){
      b(2,7,4,6,ink);b(3,7,3,5,hairMid);b(2,12,4,7,hair);b(3,13,2,5,hairMid);b(4,10,3,2,"#f6b35f");
      b(11,6,8,3,hairMid);b(17,8,3,2,hair);b(9,5,5,1,hairLight);
    }else if(id==="max"){
      b(7,2,11,2,ink);b(5,4,15,3,ink);b(7,3,10,2,"#d49154");b(6,5,13,2,"#e4a866");
      b(5,7,16,2,"#a86646");b(14,7,9,2,ink);b(14,7,8,1,"#d79259");
    }else{
      b(3,5,5,8,ink);b(4,6,4,6,hairMid);b(5,4,4,3,hairMid);b(6,5,2,3,hairLight);
      b(7,2,12,5,ink);b(8,2,9,2,"#699d92");b(7,4,12,2,"#85b9a1");b(6,6,14,2,"#568b81");
    }
  }
  function prop(g,id){
    if(id==="tree"){pine(g,13,33,32,"#386859","#5c936f","#81654e");return;}
    if(id==="crystal"){
      g.poly([[13,3],[22,13],[22,21],[13,32],[5,21],[5,13]],"#3a4b70");
      g.poly([[13,5],[20,14],[13,29],[7,20],[7,14]],"#69c8d1");
      g.poly([[13,5],[13,29],[7,14]],"#a1edf0");g.poly([[20,14],[20,20],[13,29],[16,14]],"#5794ba");
      g.box(8,12,4,1,"#defbfa");return;
    }
    if(id==="chest"){
      g.box(2,14,23,17,"#4b3747");g.box(4,11,19,4,"#4b3747");g.box(4,15,19,13,"#965a44");g.box(5,13,17,6,"#b8784e");
      g.box(4,19,19,2,"#593e40");g.box(6,13,3,15,"#efbd6c");g.box(18,13,3,15,"#d9a45b");g.box(11,18,6,5,"#664749");g.box(12,18,4,4,"#ffcf77");g.box(13,19,1,2,"#705052");return;
    }
    if(id==="flower"){
      g.box(13,14,2,18,"#4c865b");g.poly([[13,26],[6,24],[4,20],[9,20],[13,23]],"#6fa966");g.poly([[14,23],[16,18],[22,16],[21,21]],"#519765");
      for(const [x,y] of [[9,11],[10,7],[15,6],[19,10],[18,15],[12,16]])g.oval(x,y,3,4,"#fff2cd");
      g.oval(14,11,4,4,"#ecad4c");g.box(12,9,3,1,"#ffdc72");return;
    }
    const star=[[14,4],[17,12],[26,12],[20,18],[23,28],[14,23],[6,28],[8,18],[2,12],[11,12]];
    g.poly(star,"#a26a43");g.poly(star.map(([x,y])=>[14+(x-14)*.82,16+(y-16)*.82]),"#ffcb60");g.box(12,12,3,3,"#ffec93");
  }
  const frames=new Map();
  const propIds=new Set(props.map(p=>p.id));
  function drawSprite(ctx,id,x,y,height,pose="idle",frame=0,facing=1){
    const isProp=propIds.has(id);
    if(!isProp&&!Object.hasOwn(palettes,id))id="mira";
    if(!["idle","walk","jump","dance"].includes(pose))pose="idle";
    const phase=isProp?0:Math.abs(Math.floor(frame/8))%4;
    const key=[id,isProp?"still":pose,phase].join("-");
    if(!frames.has(key)){
      const surface=canvas(28,36),g=renderer(surface.getContext("2d"));
      if(isProp)prop(g,id);else person(g,id,pose,phase);
      frames.set(key,surface);
    }
    ctx.save();ctx.translate(x,y);ctx.scale(facing<0?-1:1,1);ctx.imageSmoothingEnabled=true;
    ctx.drawImage(frames.get(key),-height*14/36,-height,height*28/36,height);ctx.restore();
  }
  window.PixelArt={backgrounds,characters,props,drawBackground,drawSprite};
})();

