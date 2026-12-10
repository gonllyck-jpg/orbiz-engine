'use strict';

const storyEntries=[
 ['snow-tracks','Следы в снегу','Лесная спасательная миссия. Найдите трёх зверят за 55 секунд. WASD или стрелки.','landscape'],
 ['night-beacon','Последний маяк','Включите три огня по подсказке смотрителя до прихода тумана. Управление мышью.','flag'],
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
 return data;
}
for(const [id,title,description,glyph] of storyEntries)templateProjects.push([title,description,glyph,()=>storyGame(id,title)]);
