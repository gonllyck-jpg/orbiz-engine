(() => {
  const art = window.PixelArt;
  const sprites = {
    'winter-santa': ['Санта с подарками', '#c83842', '#ffcfad', '#fff1db'],
    'winter-elf': ['Эльф-фонарщик', '#237568', '#ffc49e', '#e9b64d'],
    'winter-cookie': ['Пряничный человечек', '#b86b43', '#dd955d', '#fff1d7'],
    'winter-snowman': ['Снеговик в шарфе', '#d2e7ed', '#fafdff', '#dc574a'],
    'winter-deer': ['Олень с бубенцами', '#8e4e32', '#c98651', '#e6b958']
  };
  const scenes = {
    'winter-village': ['Пряничный городок', '#18213e', '#5a6788', '#e1e9fa'],
    'winter-aurora': ['Северное сияние', '#071b2c', '#205461', '#cae9e9'],
    'winter-market': ['Рождественская ярмарка', '#2d1935', '#865766', '#f7e3df'],
    'winter-summit': ['Горная обсерватория', '#121a30', '#59758c', '#d9e8f4']
  };
  const previousSprite = art.drawSprite;
  const previousBackground = art.drawBackground;
  const circle = (ctx, color, x, y, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  };
  const box = (ctx, color, x, y, width, height) => {
    ctx.fillStyle = color; ctx.fillRect(x, y, width, height);
  };
  const shape = (ctx, color, points) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(...points[0]);
    points.slice(1).forEach(point => ctx.lineTo(...point));
    ctx.closePath(); ctx.fill();
  };
  for (const [ids, list] of [[sprites,art.characters],[scenes,art.backgrounds]]) {
    for (const [id,[name]] of Object.entries(ids)) list.push({id,name});
  }
  art.drawSprite = (ctx,id,x,y,height,pose,frame,facing) => {
    if (!Object.hasOwn(sprites,id)) return previousSprite(ctx,id,x,y,height,pose,frame,facing);
    const [,coat,face,trim] = sprites[id];
    const stride = pose === 'walk' ? Math.round(Math.sin(frame)*4) : 0;
    const bob = pose === 'jump' ? -4 : Math.abs(stride)/3;
    ctx.save(); ctx.translate(Math.round(x),Math.round(y+bob)); ctx.scale(height/46*(facing<0?-1:1),height/46);
    const dark = '#251d2b';
    box(ctx,dark,-8+stride,-8,6,8); box(ctx,dark,2-stride,-8,6,8);
    circle(ctx,coat,0,-13,12); circle(ctx,face,0,-28,9);
    if (id === 'winter-deer') {
      for (const dx of [-1,1]) {
        box(ctx,dark,dx*7-1,-44,2,12); box(ctx,dark,dx*7-4,-41,8,2);
        circle(ctx,face,dx*10,-33,3);
      }
      circle(ctx,'#e4454c',0,-24,3);
    } else if (id === 'winter-snowman') {
      box(ctx,dark,-9,-38,18,3); box(ctx,dark,-6,-45,12,8);
      shape(ctx,'#ff9348',[[0,-27],[10,-25],[0,-23]]);
    } else if (id !== 'winter-cookie') {
      shape(ctx,coat,[[-11,-32],[-3,-46],[6,-43],[12,-32]]);
      box(ctx,trim,-11,-34,22,4); circle(ctx,trim,-3,-45,3);
      if (id === 'winter-santa') circle(ctx,trim,0,-22,7);
    } else {
      for (const dx of [-1,1]) circle(ctx,trim,dx*7,-26,2);
    }
    box(ctx,dark,-4,-30,2,2); box(ctx,dark,3,-30,2,2);
    box(ctx,trim,-9,-17,18,3); circle(ctx,trim,0,-10,2);
    if (id === 'winter-santa' || id === 'winter-elf') {
      box(ctx,id==='winter-santa'?'#267968':'#bd7341',8,-21,10,10);
      box(ctx,'#ffcf68',12,-21,2,10); box(ctx,'#ffcf68',8,-18,10,2);
    }
    ctx.restore();
  };
  function tree(ctx, x, y, h, color) {
    box(ctx,'#695056',x-2,y-9,4,9);
    for(let i=0;i<3;i++) {
      const top=y-h+i*h*.23, width=h*(.18+i*.06);
      shape(ctx,color,[[x,top],[x-width,top+h*.39],[x+width,top+h*.39]]);
      shape(ctx,'#d7e8f1',[[x,top],[x-width*.44,top+h*.17],[x+width*.29,top+h*.14]]);
    }
  }
  function home(ctx,x,y,color,roof) {
    box(ctx,color,x-13,y-25,26,25); box(ctx,color,x+6,y-38,5,16);
    shape(ctx,roof,[[x-17,y-24],[x,y-41],[x+18,y-24]]);
    shape(ctx,'#fff1e0',[[x-19,y-24],[x,y-44],[x+19,y-24],[x+12,y-27],[x,y-39],[x-12,y-27]]);
    box(ctx,'#573743',x-3,y-10,6,10);
    for(const dx of [-9,6]) {
      box(ctx,'#ffe9a7',x+dx,y-20,5,6); box(ctx,'#9b6154',x+dx+2,y-20,1,6);
    }
    for(let j=0;j<5;j++) circle(ctx,j%2?'#ee8578':'#ffe0a2',x-10+j*5,y-24+(j%3===2?2:0),1);
  }
  art.drawBackground = (ctx,id,w,h) => {
    if (!Object.hasOwn(scenes,id)) return previousBackground(ctx,id,w,h);
    const [,night,dusk,snow] = scenes[id];
    ctx.save(); ctx.scale(w/240,h/135);
    const sky=ctx.createLinearGradient(0,0,0,106);sky.addColorStop(0,night);sky.addColorStop(1,dusk);
    box(ctx,sky,0,0,240,135);
    for(let i=0;i<78;i++) box(ctx,i%5?'#adc5d8':'#fff2c7',i*61%239,2+i*29%76,1+(i%11===0),1);
    if(id==='winter-aurora'){
      ctx.globalAlpha=.6;
      shape(ctx,'#70dbc3',[[0,48],[42,22],[85,36],[126,11],[164,25],[217,5],[240,9],[195,29],[149,32],[114,25],[83,45],[44,34]]);
      shape(ctx,'#a6d9fc',[[0,58],[42,30],[87,44],[126,20],[164,33],[240,13],[192,38],[153,39],[114,31],[83,51]]);
      ctx.globalAlpha=1;
    }else circle(ctx,'#fff0bd',id==='winter-market'?56:186,27,12);
    shape(ctx,dusk,[[0,93],[37,47],[66,73],[110,38],[150,80],[197,51],[240,82],[240,135],[0,135]]);
    shape(ctx,'#9db8ce',[[17,73],[37,47],[58,70],[36,61],[98,52],[110,38],[128,57],[108,51],[182,65],[197,51],[217,65],[196,61]]);
    shape(ctx,snow,[[0,97],[46,91],[99,101],[149,90],[197,98],[240,89],[240,135],[0,135]]);
    for(const [x,y,size] of [[14,112,37],[38,97,26],[69,102,34],[154,104,30],[190,103,43],[225,115,40]])tree(ctx,x,y,size,'#245858');
    if(id==='winter-village'||id==='winter-market'){
      home(ctx,54,112,'#c38b65','#79444f');home(ctx,112,118,'#ac674e','#824454');home(ctx,168,113,'#bf805e','#79404a');
      if(id==='winter-market') {home(ctx,204,120,'#ae6c5a','#594a60');tree(ctx,82,125,49,'#165449');
        for(let i=0;i<10;i++)circle(ctx,i%2?'#ffbd68':'#ff8681',74+i%3*8,90+i*3,1.3);
      }
    }else if(id==='winter-summit'){
      box(ctx,'#617c95',92,89,51,24);circle(ctx,'#c2d3e2',117,88,22);box(ctx,'#617c95',96,88,43,22);
      box(ctx,'#263348',114,67,6,24);box(ctx,'#ffdd8f',104,98,25,5);
    }
    for(let i=0;i<36;i++) box(ctx,i%3?'#bbcfdf':'#f9fcff',i*43%238,116+i*13%19,2+i%4,1);
    ctx.restore();
  };
})();

