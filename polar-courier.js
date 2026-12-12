'use strict';

function polarCourier(){
 const first='Ветровой перевал',second='Узел связи',won='Станция на связи',lost='Экспедиция прервана';
 const cargo='Грузы',shield='Защита',seconds='Секунды',signals='Сигналы';
 const variable=name=>expr('variable',name);
 const watch=(name,value)=>({name,value,watch:true});
 const event=(type,condition)=>withExpression(block(type),'condition',condition);
 const branch=(condition,body)=>withExpression(block('ifValue',{},body),'condition',condition);
 const jump=sceneName=>block('sceneChange',{sceneName});

 const tone=(hz='523')=>block('tone',{hz,sec:.12});
 const meets=target=>expr('touching',target.name);
 const equal=(name,value)=>expr('equal',variable(name),value);

 function countdown(limit){
  const left=expr('sub',limit,expr('floor',expr('timer')));
  const tick=withExpression(block('setValue',{name:seconds}),'value',left);
  const loop=withExpression(block('until',{},[tick,block('wait',{sec:.2})]),'condition',expr('greater',expr('timer'),limit));
  return [block('resetTimer'),loop,jump(lost)];
 }

 const courier=sprite('arctic-fox',-185,-96);
 courier.name='Курьер';courier.size=64;courier.rotation='flip';
 courier.scripts=[
  [block('start'),block('drive',{scheme:'both',speed:126}),...countdown(50)],
  [event('whenValue',expr('less',variable(shield),1)),jump(lost)]
 ];
 const guide=sprite('owl',-182,42);
 guide.size=66;
 guide.scripts=[[block('click'),tone('659')]];

 const crates=[
  ['energy',-84,37,'Аккумулятор'],['ice-shard',76,-53,'Образец льда'],['crystal',154,40,'Кристалл связи']
 ].map(([asset,x,y,name],i)=>{
  const item=sprite(asset,x,y);item.size=62;item.name=name;
  item.scripts=[[event('whenValue',meets(courier)),block('hide'),block('add',{name:cargo,n:1}),tone(['330','392','494'][i])]];
  return item;
 });
 const patrol=sprite('rescue',-110,-30);
 patrol.name='Патруль';patrol.size=81;
 patrol.scripts=[
  [block('start'),block('forever',{},[block('glide',{x:130,y:53,sec:2.1}),block('glide',{x:-110,y:-30,sec:2.1})])],
  [event('whenValue',meets(courier)),block('add',{name:shield,n:-1}),tone('262')]
 ];
 const beacon=sprite('beacon',185,-93);
 beacon.name='Маяк';beacon.size=87;
 beacon.scripts=[
  [event('whenValue',expr('and',meets(courier),equal(cargo,3))),jump(second)],
  [block('click'),tone('392')]
 ];

 const operator=sprite('nova',-178,-72);
 operator.name='Оператор';operator.size=82;
 operator.scripts=[
  [block('start'),tone('523'),tone('659')],
  [block('start'),...countdown(35)],
  [block('receive',{message:'Сброс'}),tone('220')],
  [event('whenValue',equal(signals,3)),jump(won)]
 ];
 const transmitters=[
  ['energy',-76,2,'Бирюзовый'],['beacon',45,16,'Красный'],['lantern-prop',163,2,'Золотой']
 ].map(([asset,x,y,name],i)=>{
  const item=sprite(asset,x,y);item.name=name;item.size=100;
  const order=withExpression(block('ifElse',{},[
   block('add',{name:signals,n:1}),block('send',{message:name})
  ]),'condition',equal(signals,i));
  order.otherwise.push(block('assign',{name:signals,n:0}),block('send',{message:'Сброс'}));
  item.scripts=[[block('click'),order],[block('receive',{message:name}),tone(['330','392','494'][i])]];
  return item;
 });

 const level=(sceneTitle,background,sprites,variables=[])=>({sceneKey:uid(),sceneTitle,background,sprites,variables});
 const finish=(sceneTitle,background)=>{
  const host=sprite('arctic-fox',-12,-56);host.size=127;
  host.scripts=[
   [block('start'),tone(sceneTitle===won?'659':'294'),tone(sceneTitle===won?'880':'196')],
   [block('click'),jump(first)],
   [block('key',{key:'Enter'}),jump(first)]
  ];
  return level(sceneTitle,background,[host]);
 };
 const project=makeProject('Полярный курьер','glacier',[courier,guide,...crates,patrol,beacon],[watch(cargo,0),watch(shield,4),watch(seconds,50)]);
 project.sceneTitle=first;
 project.scenes=[
  level(second,'outpost',[operator,...transmitters],[watch(signals,0),watch(seconds,35)]),
  finish(won,'space'),
  finish(lost,'storm')
 ];
 project.sceneOrder.push(...project.scenes.map(scene=>scene.sceneKey));
 project.cover=polarArt('cover');
 transmitters.forEach((a,i)=>{
  const c=document.createElement('canvas');c.width=c.height=256;
  const g=c.getContext('2d'),color=['#44f5df','#ff525b','#ffd25a'][i];
  g.fillStyle='#14223f';g.fillRect(112,164,32,78);g.fillRect(65,227,126,22);
  g.beginPath();g.arc(128,115,98,0,Math.PI*2);g.fill();
  g.strokeStyle=color;g.lineWidth=7;g.stroke();g.fillStyle=color;
  g.fill(new Path2D(['M128 43L185 115 128 187 71 115Z','M128 45L195 170 61 170Z','M70 57H186V173H70Z'][i]));
  a.asset='user-polar-switch-'+i;a.wardrobe=[a.asset];
  project.customAssets.push({id:a.asset,name:a.name,kind:'props',src:c.toDataURL()})
 });
 [project,...project.scenes].forEach((scene,i)=>{
  const id='user-polar-'+i;
  project.customAssets.push({id,kind:'backgrounds',name:scene.sceneTitle,src:polarArt(i)});
  scene.background=id
 });
 return project;
}

templateProjects.unshift(['Полярный курьер','Соберите грузы, обойдите патруль и восстановите связь на станции. Два уровня, WASD, стрелки и мышь.','flag',polarCourier]);


const polarCovers=new Map();
function polarArt(level){
 if(polarCovers.has(level))return polarCovers.get(level);
 const c=document.createElement('canvas'),g=c.getContext('2d');
 c.width=1440;c.height=810;g.scale(3,3);
 const race=level==='race',cover=level==='cover';
 function rect(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function path(color,d){g.fillStyle=color;g.fill(new Path2D(d))}
 function text(s,x,y,size,color='#fff'){g.fillStyle=color;g.font='bold '+size+'px Segoe UI';g.fillText(s,x,y)}
 const sky=g.createLinearGradient(0,0,0,270);
 sky.addColorStop(0,race?'#2469ab':'#08173c');sky.addColorStop(.63,race?'#ffe9a7':'#3585a1');sky.addColorStop(1,'#172950');rect(sky,0,0,480,270);
 if(race){
  for(let i=0;i<16;i++){
   const h=57+i*73%102,x=i*32;
   rect(i%2?'#354768':'#1d3552',x,270-h,30,h);
   for(let j=0;j<12;j++)rect(j%4?'#8cc6dd':'#ffce87',x+4+j%3*8,277-h+Math.floor(j/3)*12,5,7)
  }
  path('#20304a','M80 270L235 152H263L400 270Z');
  path('#ffd36e','M225 270L246 152H249L252 270Z');
  for(const [x,y,r] of [[325,103,34],[202,127,81]]){
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle='#72fff2';g.lineWidth=r*.14;g.stroke()
  }
  path('#142639','M135 141L183 151 211 139 247 151 286 136 250 161 229 166 221 182 194 182 183 166Z');
  rect('#ff942f',183,150,51,19);rect('#0e2641',199,154,18,11);
  for(const x of [126,242])rect('#102139',x,136,54,5)
 }else{
  for(let j=0;j<105;j++)rect('#d7fffa99',j*157%480,j*j*11%154,1.3,1.3);
  for(let i=0;i<50;i++){
   g.strokeStyle='rgba(78,255,190,'+(.008+i*.001)+')';g.lineWidth=3;
   g.beginPath();g.moveTo(-10,22+i);g.bezierCurveTo(170,170-i,299,-36+i,490,49+i*.65);g.stroke()
  }
  for(let i=0;i<9;i++){
   const x=i*68-18,y=85+i*47%70;
   g.save();g.translate(x,y);
   path('#25436b','M-105 126L0 0 124 126Z');path('#456a91','M-105 126L0 0 -12 90Z');
   path('#c2e6ff','M-42 51L0 0 47 48 10 30 14 42 -5 22 -12 39 -14 30Z');g.restore()
  }
  path('#79b5d2','M0 173Q167 140 480 196V270H0Z');
  path('#c6e7f3','M0 214Q236 165 480 184V270H0Z');
  path('#9fccdf','M0 228Q135 201 480 254V270H0Z');
  if(cover){g.imageSmoothingEnabled=false;drawSprite(g,'arctic-fox',220,224,160,'walk',15,1);drawSprite(g,'owl',329,118,66,'idle',0,1)}
  else if(level===0||level===1){
   if(level===1){
    rect('#0c2043d9',95,53,363,145);
    rect('#508299',111,181,330,3);
    for(let i=0;i<16;i++)rect(i%5?'#356787':'#88f4eb',118+i*21,64,9,3)
   }
   rect('#091b38ee',0,242,480,28);g.textAlign='center';
   text(level===0?'WASD или стрелки  ·  3 груза → маяк  ·  Обходи патруль':'Мышью  ·  Ромб → треугольник → квадрат',240,261,15)
  }else{
   rect('#0c2043e8',33,26,414,71);g.textAlign='center';
   text(level===2?'Станция на связи!':'Экспедиция прервана',240,58,24);
   text('Enter или щелчок по курьеру — повтор',240,81,15,'#99ffe6')
  }
 }
 const src=c.toDataURL('image/webp',.94);polarCovers.set(level,src);return src
}
function polarOverlay(g,level,game,t){
 g.save();
 g.fillStyle='#ffffffbb';
 for(let i=0;i<46;i++)g.fillRect((71*i+t*.13)%480,(i*103+t*(.24+i%3*.15))%240,1.6,1.6);
 const val=k=>game.variables.get(k)??0;
 if(level<2){
  const count=val(level?'Сигналы':'Грузы');
  g.fillStyle='#061730e8';g.fillRect(0,0,480,31);
  g.font='bold 16px Segoe UI';g.fillStyle='#f9ffff';
  g.fillText(level?'02   Узел связи':'01   Перевал',12,21);
  g.fillStyle='#8cfff3';g.fillText((level?'Сигналы  ':'Грузы  ')+count+' / 3',166,21);
  if(!level){g.fillStyle='#ffbc93';g.fillText('Защита  '+val('Защита'),295,21)}
  g.fillStyle=val('Секунды')<10?'#ff9b83':'#ffffff';g.textAlign='right';g.fillText(val('Секунды')+' с',467,21);
  for(const [i,a] of game.actors.entries()){
   if(!a.visible||i===0||!level&&i===1)continue;
   const x=240+a.x,y=135-a.y-a.size*.38;
   const color=level?(i<=count?'#adffcf':['','#67fff5','#ff726e','#ffd365'][i]):i===5?'#ff6557':i===6&&count<3?'#afcde8':'#ffe49a';
   g.beginPath();g.arc(x,y,a.size*.41+Math.sin(t*.06)*1.5,0,Math.PI*2);
   g.fillStyle=color+'38';g.fill();g.strokeStyle=color;g.lineWidth=2;g.stroke();
   if(level&&i<=count){g.textAlign='center';g.fillStyle='#b9ffdf';g.fillText('✓',x,y+59)}
  }
 }
 g.restore()
}
