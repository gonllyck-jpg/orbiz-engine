'use strict';
const worldCategories={player3:'Игрок',camera3:'Камера',light3:'Освещение',physics3:'Физика',motion3:'3D-движение',material3:'Материалы',particles3:'Частицы',npc3:'NPC'};
Object.assign(categories,worldCategories);
const worldShapes={group:'Группа',box:'Куб',sphere:'Сфера',cylinder:'Цилиндр',capsule:'Капсула',plane:'Плоскость',terrain:'Ландшафт',model:'Модель'};
const cameraModes={third:'От третьего лица',first:'От первого лица',top:'Сверху',iso:'Изометрия',free:'Свободная',follow:'Следование'};
const bodyTypes={fixed:'Статическое',dynamic:'Динамическое',sensor:'Триггер',off:'Без коллизий'};
const onOff=choice('enabled','yes',{yes:'вкл',no:'выкл'});
const colorField=color=>field('color',color);
const n3=(v,min=0,max=1000)=>field('n',v,min,max);
Object.assign(definitions,{
 playerCreate:['player3','Сделать этот объект игроком'],
 playerWalk:['player3','Управление WASD',onOff],playerSpeed:['player3','Скорость ходьбы, м/с',n3(4)],
 playerSprint:['player3','Бег на Shift, м/с',n3(8)],playerJump:['player3','Прыжок на Space, м/с',n3(6)],
 playerCrouch:['player3','Приседание на C',onOff],playerHealth:['player3','Задать здоровье',n3(100,1)],
 playerDamage:['player3','Получить урон',n3(10)],playerSpawn:['player3','Вернуться на точку появления'],
 playerClips:['player3','Анимации: ожидание',field('idle','Idle'),'ходьба',field('walk','Walk'),'бег',field('run','Run'),'прыжок',field('jump','Jump')],
 viewMode:['camera3','Камера объекта',choice('mode','third',cameraModes)],viewRange:['camera3','Дистанция камеры',n3(7,.5,80)],
 viewSpeed:['camera3','Чувствительность мыши',n3(1,.1,5)],
 lightSource:['light3','Прикрепить свет',choice('kind','point',{point:'Точка',spot:'Прожектор',sun:'Солнце'}),colorField('#fff1cd'),'яркость',n3(5),'радиус',field('radius',18,1,200)],
 daylight:['light3','Время суток',choice('time','day',{day:'День',night:'Ночь'})],
 skyColor:['light3','Цвет неба',colorField('#accddb')],mist:['light3','Туман',colorField('#bad2dd'),'плотность',n3(.015,0,.2)],
 ambient3:['light3','Общий свет',colorField('#ffffff'),'яркость',n3(1.5)],
 body3:['physics3','Тело',choice('kind','fixed',bodyTypes)],gravity3:['physics3','Гравитация объекта',onOff],
 mass3:['physics3','Масса, кг',n3(1,.01)],friction3:['physics3','Трение',n3(.6,0,2)],bounce3:['physics3','Упругость',n3(.2,0,1)],
 force3:['physics3','Приложить',choice('kind','impulse',{impulse:'Импульс',force:'Постоянную силу'}),'X',field('x',0,-1000,1000),'Y',field('y',5,-1000,1000),'Z',field('z',0,-1000,1000)],
 contact3:['physics3','Если касаюсь объекта',field('target','Земля')],near3:['physics3','Если расстояние до',field('target','Игрок'),'меньше, м',n3(3)],
 surface3:['material3','Материал',colorField('#719aab'),'металл',field('metal',.1,0,1),'шероховатость',field('rough',.6,0,1)],
 glow3:['material3','Свечение',colorField('#ffaf60'),'яркость',n3(1,0,10)],
 burst3:['particles3','Испустить частицы',colorField('#ffbc77'),'количество',n3(24,1,200)],
 chase3:['npc3','Следовать за',field('target','Игрок'),'скорость, м/с',n3(2,0,30)],
 flyChase:['npc3','Летающий NPC. Цель',field('target','@player'),'скорость, м/с',n3(3,.1,30),'дистанция, м',field('distance',2,.25,40)]
});
containers.add('contact3');containers.add('near3');
function worldObject(raw={}){
 const shape=Object.hasOwn(worldShapes,raw.shape)?raw.shape:'box';
 const bounded=(v,d,min,max)=>Number.isFinite(+v)?limit(+v,min,max):d;
 return {shape,...(['drone','gate','resident','pilot','window','ridge'].includes(raw.role)?{role:raw.role}:{}),color:/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color:'#729eae',
  scale:['x','y','z'].map((_,i)=>bounded(raw.scale?.[i],1,.025,150)),
  body:Object.hasOwn(bodyTypes,raw.body)?raw.body:'fixed',parent:String(raw.parent||'').slice(0,90),
  ...(raw.utility===true?{utility:true}:{}),
  ...(raw.skin===true?{skin:true}:{}),
  ...(raw.cameraHands===true?{cameraHands:true}:{}),
  ...(raw.pursuit===true?{pursuit:true}:{}),
  metal:bounded(raw.metal,.04,0,1),rough:bounded(raw.rough,.72,0,1)};
}
function worldSettings(raw={}){
 const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?v.map(n=>limit(n,-10000,10000)):null;return {...(['signal','escape'].includes(raw.mission)?{mission:raw.mission}:{}),eye:vector(raw.eye),look:vector(raw.look),projection:raw.projection==='ortho'?'ortho':'perspective',
 camera:Object.hasOwn(cameraModes,raw.camera)?raw.camera:'third',
 distance:limit(Number(raw.distance)||7,.5,80),sky:/^#[0-9a-f]{6}$/i.test(raw.sky)?raw.sky:'#b8d9e7'};
}
function primitive(shape,name,x,y,z,scale,color){
 const s=sprite('mira',x*12,y*12);s.name=name;s.modelDepth=z*12;
 s.world=worldObject({shape,scale,color});return s;
}

for(const type of ['modelMove','modelPosition','modelTurn','modelOrient','modelGlide','modelSpin','modelTransform','modelTimeline','modelKeyframe']){const alias='space_'+type;const parts=definitions[type].slice(1).map(f=>{if(typeof f!=='object')return f;const distance=['x','y','z'].includes(f.key)||(f.key==='n'&&['modelPosition','modelMove','modelGlide'].includes(type));return distance?field(f.key,f.value/12,-10000,10000):f});definitions[alias]=['motion3',...parts,...(/Move|Position|Glide|Transform|Keyframe/.test(type)?['(метры)']:[])];if(containers.has(type))containers.add(alias)}
