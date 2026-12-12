'use strict';

const storyEntries=[
 ['snow-tracks','Следы в снегу','Лесная спасательная миссия. Найдите трёх зверят за 55 секунд. WASD или стрелки.','landscape'],
 ['night-beacon','Последний маяк','Включите три огня по подсказке смотрителя до прихода тумана. Нажимайте огни мышью. На прохождение 55 секунд.','flag'],
 ['quiet-orbit','Тихая орбита','Верните три энергокапсулы и запустите связь до разряда станции. WASD или стрелки.','monitor']
];
const stories={
 'snow-tracks':{
  background:'glacier',player:'arctic-fox',mentor:'owl',opening:'Метель накрывает ущелье. Песец, найди троих зверят! WASD или стрелки.',
  steps:[['rabbit',-154,57],['otter',144,88],['deer',156,-48]],stat:'Спасено',
  success:'Совята зажгли фонарь. Все зверята вернулись в укрытие.',
  failure:'Метель усилилась. Сова зовёт тебя обратно в лагерь.',
  happy:'meadow',sad:'storm',treasure:'star'
 },
 'night-beacon':{
  background:'coast',player:'leo',mentor:'otter',opening:'Туман идёт с моря. Нажми огни по порядку: красный, золотой, голубой.',
  steps:[['beacon',-143,-10,'Красный'],['lantern-prop',0,40,'Золотой'],['energy',141,-10,'Голубой']],stat:'Зажжено',puzzle:true,
  success:'Корабль увидел маяк. Утром команда поблагодарила тебя за спасение.',
  failure:'Огни не успели загореться. Команда ждёт, когда рассеется туман.',
  happy:'sunset',sad:'storm',treasure:'star'
 },
 'quiet-orbit':{
  background:'outpost',player:'orbitbot',mentor:'nova',opening:'Орбитальная станция теряет связь. Собери три капсулы! WASD или стрелки.',
  steps:[['energy',-153,80],['crystal',134,69],['ice-shard',170,-59]],stat:'Заряд',
  success:'Станция ожила. В эфире слышно: «Земля, мы на связи!»',
  failure:'Станция ушла в спящий режим. Попробуем запитать её ещё раз.',
  happy:'space',sad:'outpost',treasure:'crystal'
 }
};
function storyGame(id,title){
 const game=stories[id],stage='Миссия',won='Глава завершена',lost='Новый шанс';
 const player=sprite(game.player,-55,-82);player.size=game.puzzle?73:63;player.rotation='flip';
 const guide=sprite(game.mentor,-173,-71);guide.size=75;
 const mission=()=>{
  const seconds=withExpression(block('setValue',{name:'Секунды'}),'value',expr('sub',55,expr('floor',expr('timer'))));
  const gameOver=withExpression(block('ifValue',{},[block('sceneChange',{sceneName:lost})]),'condition',expr('less',expr('variable',game.stat),3));
  return [
   block('resetTimer'),block('assign',{name:game.stat,n:0}),block('assign',{name:'Секунды',n:55}),
   ...(game.puzzle?[]:[block('drive',{scheme:'both',speed:126})]),
   block('until',{},[]),gameOver
  ].map(node=>node.type==='until'?withExpression(Object.assign(node,{body:[seconds,block('wait',{sec:.25})]}),'condition',expr('greater',expr('timer'),55)):node)
 };
 player.scripts=[
  [block('start'),...mission()],
  [withExpression(block('whenValue'),'condition',expr('equal',expr('variable',game.stat),3)),block('tone',{hz:'523',sec:.18}),block('sceneChange',{sceneName:won})]
 ];
 guide.scripts=['start','click'].map(event=>[block(event),block('say',{text:game.opening,sec:6})]);
 const goals=game.steps.map(([asset,x,y,name],i)=>{
  const goal=sprite(asset,x,y);goal.size=game.puzzle?100:67;
  if(name)goal.name=name;
  const collect=[block('hide'),block('tone',{hz:['330','392','494'][i],sec:.1}),block('add',{name:game.stat,n:1})];
  if(game.puzzle){
   const order=withExpression(block('ifElse',{},collect),'condition',expr('equal',expr('variable',game.stat),i));
   order.otherwise.push(block('say',{text:'Подсказка: красный, золотой, голубой.',sec:2}));
   goal.scripts=[[block('click'),order]];
  }else{
   const hit=withExpression(block('whenValue'),'condition',expr('touching',player.name));
   goal.scripts=[[hit,...collect,block('goto',{x:-240,y:132})]];
  }
  return goal;
 });
 const data=makeProject(title,game.background,[player,guide,...goals],[{name:game.stat,value:0,watch:true},{name:'Секунды',value:55,watch:true}]);
 data.sceneTitle=stage;
 function ending(sceneTitle,background,text){
  const actor=sprite(game.mentor,1,-57);actor.size=118;
  const story=()=>block('say',{text:text+' Щёлкните по герою, чтобы сыграть ещё раз.',sec:9});
  actor.scripts=[
   [block('start'),story()],
   [block('click'),block('sceneChange',{sceneName:stage})],
   [block('key',{key:'Enter'}),block('sceneChange',{sceneName:stage})]
  ];
  const token=sprite(game.treasure,99,-61);token.size=56;token.pose='dance';
  return {sceneKey:uid(),sceneTitle,background,sprites:[actor,token],variables:[]};
 }
 data.scenes=[ending(won,game.happy,game.success),ending(lost,game.sad,game.failure)];
 data.sceneOrder.push(...data.scenes.map(s=>s.sceneKey));
 return game.puzzle?styleBeacon(data):data;
}
for(const [id,title,description,glyph] of storyEntries)templateProjects.push([title,description,glyph,()=>storyGame(id,title)]);

// Artwork is embedded in the editable project, including the two ending screens.
function coastalArt(phase){
 const c=document.createElement('canvas'),g=c.getContext('2d');
 c.width=1440;c.height=810;g.scale(3,3);
 function rect(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function path(color,d){g.fillStyle=color;g.fill(new Path2D(d))}
 function dot(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 function glow(x,y,r,color){const light=g.createRadialGradient(x,y,0,x,y,r);light.addColorStop(0,color);light.addColorStop(1,'transparent');dot(x,y,r,light)}
 function label(s,x,y,size,color='#fff'){g.fillStyle=color;g.font='bold '+size+'px "Segoe UI",sans-serif';g.fillText(s,x,y)}
 const sky=g.createLinearGradient(0,0,0,270);
 sky.addColorStop(0,'#07162f');sky.addColorStop(.49,phase==='signal'?'#ffae84':'#73669e');sky.addColorStop(.5,'#32689b');sky.addColorStop(1,'#081d3b');rect(sky,0,0,480,270);
 for(let i=1;i<90;i++)dot(i*137%480,i*i*11%114,.35+i%3*.25,'#ffffffaa');
 glow(329,68,61,'#ffe6b691');dot(329,68,19,'#fff2c8');
 path('#303860','M0 94L30 83 92 127 158 93 215 136 302 107 370 132 446 83 480 107V142H0Z');
 path('#152a4a','M0 126L54 102 151 139 269 116 337 146 480 112V151H0Z');
 for(let i=0;i<165;i++){
  const x=i*149%480,y=154+i*i*13%82;
  rect(Math.abs(x-329)<(y-115)*.42?'#ffcfa66e':'#8de6ed40',x,y,3+i%15,.9)
 }
 if(phase==='signal'){
  for(let i=0;i<6;i++){
   let x=40+i*78,y=151-i%3*13;
   rect('#18253e',x,y-33,49,105);rect('#fff4ed',x-2,y-35,53,4);
   for(let j=0;j<8;j++)rect(j%3?'#ffc985':'#47588d',x+6+j%4*10,y-21+Math.floor(j/4)*16,5,8)
  }
  for(const [x,y,r] of [[333,75,27],[238,109,66]]){
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle='#7affe9';g.lineWidth=r/9;g.shadowColor='#36ffe2';g.shadowBlur=28;g.stroke();g.shadowBlur=0
  }
  path('#131f3b','M0 243L110 149 210 201 326 172 480 225V270H0Z');
  path('#e0f6ff','M0 243L110 149 170 180 109 173Z')
 }else{
  path('#f9efce53','M240 82L95 61 95 92Z');
  path('#d2dfec','M221 148L232 89H248L259 148Z');path('#cb445d','M227 112H253L256 125H224Z');
  rect('#162341',223,87,34,6);rect('#ffe59a',230,74,20,13);path('#a72c47','M223 74L240 60 257 74Z');glow(240,81,27,'#ffd56d');
  path('#091f37','M175 158L214 133 265 133 304 158Z');
  rect('#142338',0,208,480,62);
  for(let j=0;j<6;j++)rect('#425275',0,209+j*11,480,1.3);
  for(let j=0;j<7;j++)rect('#29324c',j*77,196,9,16);
  if(phase==='cover'){for(let i=0;i<3;i++){g.fillStyle=['#ff5264','#ffc24b','#57d8ff'][i];dot(100+i*140,174,16,g.fillStyle)}}else if(!phase){
   rect('#09172cea',12,10,274,49);label('Зажги огни по порядку',23,30,16);
   ['1  Красный','2  Золотой','3  Голубой'].forEach((s,i)=>label(s,23+i*87,49,13,['#ff9094','#ffdd81','#8cdfff'][i]))
  }else{
   rect('#061127dd',22,22,436,93);g.textAlign='center';
   label(phase==='win'?'Корабль спасён!':'Туман накрыл бухту',240,54,24);
   label(phase==='win'?'Все три огня горят.':'Времени не хватило.',240,77,15,'#b3e8fa');
   label('Enter или щелчок по выдре — ещё раз',240,99,14,'#ffe19a')
  }
 }
 return c.toDataURL('image/webp',.94)
}
function beaconLamp(i,on){
 const c=document.createElement('canvas');c.width=c.height=300;
 const g=c.getContext('2d');g.scale(3,3);
 const color=['#ff5264','#ffc24b','#57d8ff'][i];
 g.fillStyle='#0c1930';g.fillRect(44,63,12,34);g.fillRect(29,93,42,6);
 g.beginPath();g.arc(50,45,33,0,Math.PI*2);g.fill();g.lineWidth=4;g.strokeStyle='#92bbd7';g.stroke();
 g.beginPath();g.arc(50,45,25,0,Math.PI*2);g.fillStyle=color;
 if(on){g.shadowColor=color;g.shadowBlur=54}
 g.fill();g.shadowBlur=0;g.fillStyle=on?'#fff':'#102141';g.textAlign='center';g.font='bold 30px Segoe UI';g.fillText(on?'✓':String(i+1),50,55);
 return c.toDataURL()
}
function styleBeacon(data){
 function art(id,kind,name,src){const key='user-beacon-'+id;data.customAssets.push({id:key,kind,name,src});return key}
 data.background=art('bay','backgrounds','Ночная бухта',coastalArt());
 data.cover=coastalArt('cover');
 data.sprites[0].x=-56;data.sprites[0].y=-128;data.sprites[0].size=53;
 const guide=data.sprites[1];guide.x=56;guide.y=-128;guide.size=54;
 guide.scripts=[[block('receive',{message:'Ошибка'}),block('tone',{hz:'165',sec:.12})]];
 data.sprites.slice(2).forEach((lamp,i)=>{
  const pair=[false,true].map(on=>art('lamp'+i+Number(on),'props',lamp.name+(on?' · горит':''),beaconLamp(i,on)));
  Object.assign(lamp,{asset:pair[0],wardrobe:pair,y:-57,size:105});
  const branch=lamp.scripts[0][1];
  branch.body=[block('costume',{costume:pair[1]}),block('add',{name:'Зажжено',n:1}),block('tone',{hz:['330','415','494'][i],sec:.1})];
  branch.otherwise=[block('send',{message:'Ошибка'})]
 });
 data.scenes.forEach((s,i)=>{
  s.background=art('end'+i,'backgrounds',s.sceneTitle,coastalArt(i?'loss':'win'));
  s.sprites[0].scripts[0]=[block('start'),block('tone',{hz:i?'196':'659',sec:.17}),block('tone',{hz:i?'147':'784',sec:.24})];
  s.sprites[0].y=-95;s.sprites[1].y=-89
 });
 return data
}
