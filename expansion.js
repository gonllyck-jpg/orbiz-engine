(() => {
  const art=window.PixelArt;
  const robots=[
    ['nova','Нова','#9475e8','#e6ceff'],['tinker','Механик','#da8b4e','#ffeaaa'],
    ['scout','Разведчик','#4aab9a','#b9eff0'],['orbitbot','Орбитальный бот','#568dca','#d5ecff'],
    ['mossbot','Бот-садовник','#80a94c','#e2f6ae'],['rescue','Спасатель','#d6627d','#ffe3e6'],
    ['courier','Курьер','#6471ae','#f5cda2'],['diver','Водолаз','#487eaa','#f1ae69']
  ];
  const scenes=[
    ['glacier','Ледяное ущелье',['#496c9b','#abd9e0','#648bab','#30547c','#8ac9d3','#e9fcfa']],
    ['desert','Песчаный каньон',['#604f89','#ffc5a2','#b96c67','#734059','#c98063','#ffe3a3']],
    ['ruins','Заросшие руины',['#436276','#c6d9a8','#759b87','#435e54','#739453','#f8eab9']],
    ['storm','Грозовые равнины',['#292741','#8f779c','#62567c','#38334d','#59536f','#e3c9f3']],
    ['sunset','Коралловый берег',['#aa6494','#ffd29c','#b8748d','#6d5982','#426e86','#fff1bb']]
  ];
  const objects=[
    ['beacon','Маяк','#ed8a4c','beam'],['energy','Энергокапсула','#5ccdcc','cell'],
    ['portal-key','Ключ от портала','#e9bd57','key'],['mushroom','Лунный гриб','#b780eb','cap'],
    ['robot-part','Запчасть робота','#76a2cb','gear'],['lantern-prop','Сигнальный фонарь','#e39749','beam'],
    ['ice-shard','Ледяной осколок','#86d3ec','cell'],['seed','Семя рассвета','#87be74','cap']
  ];
  for (const [group,entries] of [[art.characters,robots],[art.backgrounds,scenes],[art.props,objects]]) {
    for(const [id,name] of entries)group.push({id,name});
  }
  const oldSprite=art.drawSprite,oldBackground=art.drawBackground,cache=new Map();
  function rect(ctx,color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function polygon(ctx,color,points){ctx.fillStyle=color;ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.closePath();ctx.fill()}
  function robot(ctx,entry,frame,pose){
    const [,id,c,light]=entry, index=robots.indexOf(entry);
    const step=pose==='walk'?(Math.floor(frame/8)%2?2:-2):0;
    const bob=pose==='jump'?Math.floor(4*Math.abs(Math.sin(frame/8))):pose==='dance'?Math.floor(2*Math.sin(frame/8)):0;
    ctx.translate(0,-bob);
    rect(ctx,'#262842',8,25+step,5,8);rect(ctx,'#262842',16,25-step,5,8);
    rect(ctx,c,7,30+step,6,3);rect(ctx,c,16,30-step,6,3);
    rect(ctx,'#302b46',7,17,15,12);rect(ctx,c,8,18,13,9);
    rect(ctx,'#3b3557',3,19+step,4,8);rect(ctx,'#3b3557',22,19-step,4,8);
    rect(ctx,light,4,24+step,3,3);rect(ctx,light,22,24-step,3,3);
    rect(ctx,'#252537',5,5,20,13);rect(ctx,c,6,6,18,11);
    rect(ctx,'#38334b',8,8,14,7);rect(ctx,light,10,10,3+(index%2),3);rect(ctx,light,17,10,3,3);
    rect(ctx,light,11+(index%3),21,5,3);
    if(index%2){rect(ctx,c,18,1,2,5);rect(ctx,light,18,1,5,2)}
    else{rect(ctx,light,3,9,3,5);rect(ctx,light,24,9,3,5)}
  }
  function prop(ctx,entry){
    const [,,c,type]=entry;
    if(type==='beam'){rect(ctx,'#362d47',7,11,15,22);rect(ctx,c,9,13,11,11);rect(ctx,'#fff0c1',12,15,5,7);rect(ctx,'#27324e',10,7,9,5)}
    if(type==='cell'){polygon(ctx,'#303a59',[[13,3],[22,10],[23,24],[13,33],[5,26],[4,12]]);polygon(ctx,c,[[13,6],[19,12],[20,23],[13,29],[8,24],[7,13]]);rect(ctx,'#d7fafd',10,12,4,11)}
    if(type==='key'){rect(ctx,'#604866',6,7,14,13);rect(ctx,c,7,8,12,11);rect(ctx,'#201f38',11,11,4,5);rect(ctx,c,13,19,4,13);rect(ctx,c,16,24,7,4);rect(ctx,'#604866',13,32,8,2)}
    if(type==='cap'){rect(ctx,'#504665',12,17,6,15);rect(ctx,'#ebdbb2',13,18,4,11);polygon(ctx,c,[[3,18],[6,12],[12,7],[20,7],[25,13],[27,18]]);rect(ctx,'#fcebbf',12,10,3,2);rect(ctx,'#fcebbf',20,13,3,2)}
    if(type==='gear'){ctx.translate(14,20);for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);rect(ctx,'#334360',-4,-13,8,10)}rect(ctx,c,-8,-8,16,16);rect(ctx,'#293048',-4,-4,8,8)}
  }
  art.drawSprite=(ctx,id,x,y,height,pose,frame,facing)=>{
    const character=robots.find(r=>r[0]===id), object=objects.find(r=>r[0]===id);
    if(!character&&!object)return oldSprite(ctx,id,x,y,height,pose,frame,facing);
    const t=Number(frame)||0, mode=pose||'idle';
    const phase=character&&['jump','walk','dance'].includes(mode)?Math.floor(t/2)%64:0;
    const key=[id,mode,phase].join('/');
    if(!cache.has(key)){
      const plane=document.createElement('canvas');plane.width=30;plane.height=36;
      const paint=plane.getContext('2d');if(character)robot(paint,character,phase*2,mode);else prop(paint,object);cache.set(key,plane);
    }
    ctx.save();ctx.translate(x,y);ctx.scale(facing<0?-1:1,1);ctx.imageSmoothingEnabled=true;
    const w=30*height/36;ctx.drawImage(cache.get(key),-w/2,-height,w,height);ctx.restore();
  };
  art.drawBackground=(ctx,id,w,h)=>{
    const scene=scenes.find(v=>v[0]===id);
    if(!scene)return oldBackground(ctx,id,w,h);
    if(!cache.has(id)){
      const [, ,p]=scene, ix=scenes.indexOf(scene);
      const canvas=document.createElement('canvas');canvas.width=240;canvas.height=135;
      const c=canvas.getContext('2d');
      [p[0],p[0],p[1],p[1],p[1]].forEach((col,i)=>rect(c,col,0,i*17,240,17));
      c.fillStyle=p[5];c.beginPath();c.arc(164-ix*23,36,17,0,Math.PI*2);c.fill();
      for(let j=0;j<20;j++){const x=(j*49+ix*39)%240,y=(j*23+4)%63;rect(c,p[5],x,y,(j%4)+1,1)}
      polygon(c,p[2],[[0,78],[24,56],[39,67],[66,44],[83,59],[111,51],[145,69],[176,53],[210,64],[239,48],[240,135],[0,135]]);
      polygon(c,p[3],[[0,88],[24,77],[41,84],[66,68],[93,81],[121,67],[149,78],[168,69],[195,80],[219,70],[240,80],[240,135],[0,135]]);
      polygon(c,p[4],[[0,104],[50,98],[77,105],[127,93],[167,103],[194,94],[240,98],[240,135],[0,135]]);
      for(let j=0;j<39;j++)rect(c,j%3?p[3]:p[5],(j*31+ix*43)%240,101+(j*17)%34,2+j%7,1);
      if(ix===2){for(const x of [18,29,44,177,193]){rect(c,p[3],x,75-x%8,5,31);rect(c,p[2],x-2,72-x%8,9,4)}}
      if(ix===4){for(const [x,y,l] of [[28,107,32],[86,111,12],[174,118,46],[70,128,26]])rect(c,p[5],x,y,l,1)}
      cache.set(id,canvas);
    }
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(cache.get(id),0,0,w,h);ctx.restore();
  };
})();

