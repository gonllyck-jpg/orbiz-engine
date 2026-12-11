'use strict';

function polarCourier(){
 const first='Ветровой перевал',second='Узел связи',won='Станция на связи',lost='Экспедиция прервана';
 const cargo='Грузы',shield='Защита',seconds='Секунды',signals='Сигналы';
 const variable=name=>expr('variable',name);
 const watch=(name,value)=>({name,value,watch:true});
 const event=(type,condition)=>withExpression(block(type),'condition',condition);
 const branch=(condition,body)=>withExpression(block('ifValue',{},body),'condition',condition);
 const jump=sceneName=>block('sceneChange',{sceneName});
 const say=(text,sec=4)=>block('say',{text,sec});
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
 const guide=sprite('owl',-182,57);
 guide.size=66;
 const route='Собери три груза и добеги до маяка. WASD или стрелки. Береги защиту от патруля.';
 guide.scripts=[[block('start'),say(route,6)],[block('click'),say(route)]];

 const crates=[
  ['energy',-84,53,'Аккумулятор'],['ice-shard',76,-53,'Образец льда'],['crystal',154,77,'Кристалл связи']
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
  [event('whenValue',expr('and',meets(courier),equal(cargo,3))),tone(),jump(second)],
  [block('click'),say('Маяк откроет узел связи, когда соберёшь все три груза.')]
 ];

 const operator=sprite('nova',-178,-72);
 operator.name='Оператор';operator.size=82;
 const code='Включи сигналы мышью: бирюзовый → красный → золотой. Неверный сигнал сбрасывает порядок.';
 operator.scripts=[
  [block('start'),say(code,5)],
  [block('start'),...countdown(35)],
  [block('click'),say(code)],
  [event('whenValue',equal(signals,3)),tone(),jump(won)]
 ];
 const transmitters=[
  ['energy',-76,2,'Бирюзовый'],['beacon',45,30,'Красный'],['lantern-prop',163,2,'Золотой']
 ].map(([asset,x,y,name],i)=>{
  const item=sprite(asset,x,y);item.name=name;item.size=100;
  const order=withExpression(block('ifElse',{},[
   block('add',{name:signals,n:1}),tone(['330','392','494'][i]),say('Сигнал принят',.65)
  ]),'condition',equal(signals,i));
  order.otherwise.push(block('assign',{name:signals,n:0}),tone('262'),say('Порядок сброшен',1));
  item.scripts=[[block('click'),order]];
  return item;
 });

 const level=(sceneTitle,background,sprites,variables=[])=>({sceneKey:uid(),sceneTitle,background,sprites,variables});
 const finish=(sceneTitle,background,line)=>{
  const host=sprite('arctic-fox',-12,-56);host.size=127;
  host.scripts=[
   [block('start'),say(line+' Нажми Enter или щёлкни по курьеру, чтобы повторить.',9)],
   [block('click'),jump(first)],
   [block('key',{key:'Enter'}),jump(first)]
  ];
  return level(sceneTitle,background,[host]);
 };
 const project=makeProject('Полярный курьер','glacier',[courier,guide,...crates,patrol,beacon],[watch(cargo,0),watch(shield,4),watch(seconds,50)]);
 project.sceneTitle=first;
 project.scenes=[
  level(second,'outpost',[operator,...transmitters],[watch(signals,0),watch(seconds,35)]),
  finish(won,'space','Все грузы доставлены. Станция снова приняла сигнал.'),
  finish(lost,'storm','Связь потеряна. Можно начать новую экспедицию.')
 ];
 project.sceneOrder.push(...project.scenes.map(scene=>scene.sceneKey));
 return project;
}

templateProjects.unshift(['Полярный курьер','Соберите грузы, обойдите патруль и восстановите связь на станции. Два уровня, WASD, стрелки и мышь.','flag',polarCourier]);

