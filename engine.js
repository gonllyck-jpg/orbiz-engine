'use strict';
const ORBIZ='ORBIZ';
const categories = { presets:'Заготовки',motion:'Движение',looks:'Внешность',events:'События',control:'Управление',sound:'Звук',sensing:'Сенсоры',data:'Данные',logic:'Условия' };
const poses={idle:'ожидание',walk:'ходьба',jump:'прыжок',dance:'танец'};
const keys={KeyW:'W',KeyA:'A',KeyS:'S',KeyD:'D',KeyE:'E',KeyV:'V',' ':'пробел',ArrowLeft:'влево',ArrowRight:'вправо',ArrowUp:'вверх',ArrowDown:'вниз',Enter:'Enter'};
const field=(key,value,min,max)=>({key,value,min,max});
const choice=(key,value,options)=>({key,value,options});
const modelAxes={x:'modelPitch',y:'modelYaw',z:'modelRoll'};
const axisOptions={x:'X',y:'Y',z:'Z'};
const MODEL_DEPTH_LIMIT=180;
const definitions={
 drive:['presets','ходьба',choice('scheme','both',{both:'WASD + стрелки',wasd:'WASD',arrows:'стрелки'}),field('speed',90,1,480),'ш/с'],
 face:['motion','направление',field('n',0,-360,360),'°'],
 opacity:['looks','непрозрачность',field('n',100,0,100),'%'],
 tempo:['looks','темп анимации',field('n',100,10,300),'%'],
 multiply:['data','умножить',field('name','счёт'),'на',field('n',2,-999999,999999)],
 move:['motion','идти',field('n',10,-480,480),'шагов'],
 turn:['motion','повернуться на',field('n',15,-360,360),'°'],
 modelTurn:['motion','повернуть 3D по оси',choice('axis','y',axisOptions),'на',field('n',15,-360,360),'°'],
 modelOrient:['motion','задать поворот 3D по оси',choice('axis','y',axisOptions),'на',field('n',0,-360,360),'°'],
 modelMove:['motion','сдвинуть 3D по оси',choice('axis','z',axisOptions),'на',field('n',20,-480,480)],
 modelPosition:['motion','задать координату 3D по оси',choice('axis','z',axisOptions),'равной',field('n',0,-480,480)],
 modelGlide:['motion','плавно сдвинуть 3D по оси',choice('axis','z',axisOptions),'на',field('n',120,-480,480),'за',field('sec',2,0,60),'с'],
 modelSpin:['motion','плавно повернуть 3D по оси',choice('axis','y',axisOptions),'на',field('n',90,-360,360),'° за',field('sec',2,0,60),'с'],
 modelTransform:['motion','плавно изменить 3D: сдвиг X',field('x',0,-480,480),'Y',field('y',0,-270,270),'Z',field('z',120,-360,360),'поворот X',field('rx',0,-360,360),'° Y',field('ry',90,-360,360),'° Z',field('rz',0,-360,360),'° за',field('sec',2,0,60),'с'],
 modelTimeline:['motion','анимация 3D по ключевым кадрам'],
 modelKeyframe:['motion','ключевой кадр 3D: X',field('x',0,-240,240),'Y',field('y',0,-135,135),'Z',field('z',0,-MODEL_DEPTH_LIMIT,MODEL_DEPTH_LIMIT),'поворот X',field('rx',0,-360,360),'° Y',field('ry',0,-360,360),'° Z',field('rz',0,-360,360),'° за',field('sec',1,0,60),'с'],
 goto:['motion','перейти в x',field('x',0,-240,240),'y',field('y',0,-135,135)],
 dx:['motion','изменить x на',field('n',10,-480,480)],
 dy:['motion','изменить y на',field('n',10,-270,270)],
 bounce:['motion','оттолкнуться от края'],
 start:['events','@flag','при запуске'],key:['events','когда нажата',choice('key',' ',keys)],click:['events','при щелчке по спрайту'],
 say:['looks','сказать',field('text','Привет!'),'на',field('sec',2,0,60),'с'],
 pose:['looks','анимация',choice('pose','walk',poses)],
 size:['looks','размер',field('n',100,10,250),'%'],show:['looks','показаться'],hide:['looks','спрятаться'],
 backdrop:['looks','сменить фон на',choice('bg','meadow',Object.fromEntries([['none','Без фона'],...PixelArt.backgrounds.map(v=>[v.id,v.name])]))],
 repeat:['control','повторить',field('n',10,0,999),'раз'],forever:['control','повторять всегда'],
 wait:['control','ждать',field('sec',0.2,0,60),'с'],end:['control','закончить сценарий'],
 tone:['sound','сыграть',choice('hz','523',{'262':'до','294':'ре','330':'ми','349':'фа','392':'соль','440':'ля','494':'си','523':'до ↑'}),'на',field('sec',0.3,.03,10),'с'],
 volume:['sound','громкость',field('n',50,0,100),'%'],
 edge:['sensing','если у края'],touch:['sensing','если касается спрайта'],held:['sensing','если нажата',choice('key',' ',keys)],
 assign:['data','задать',field('name','счёт'),'=',field('n',0,-999999,999999)],
 add:['data','изменить',field('name','счёт'),'на',field('n',1,-999999,999999)],
 report:['data','сказать',field('name','счёт'),'на',field('sec',1,0,60),'с'],
 variableChip:['data','переменная',field('name','счёт')],
 compare:['logic','если',field('name','счёт'),choice('op','eq',{eq:'=',gt:'>',lt:'<',ne:'≠',ge:'≥',le:'≤'}),field('n',3,-999999,999999)],
 setX:['motion','установить x в',field('x',0,-240,240)],
 setY:['motion','установить y в',field('y',0,-135,135)],
 glide:['motion','плыть',field('sec',1,0,60),'с к x',field('x',0,-240,240),'y',field('y',0,-135,135)],
 randomPosition:['motion','перейти в случайную точку'],
 changeSize:['looks','изменить размер на',field('n',10,-240,240),'%'],
 nextBackdrop:['looks','следующий фон'],
 divide:['data','разделить',field('name','счёт'),'на',field('n',2,-999999,999999)],
 randomValue:['data','записать в',field('name','счёт'),'случайное от',field('min',1,-9999,9999),'до',field('max',10,-9999,9999)],
 send:['control','отправить сообщение',field('message','старт')],
 receive:['events','когда получено',field('message','старт')],
 waitKey:['sensing','ждать клавишу',choice('key',' ',keys)]
};
const containers=new Set(['repeat','forever','edge','touch','held','compare','modelTimeline']);
const assetKinds={characters:PixelArt.characters,backgrounds:PixelArt.backgrounds,props:PixelArt.props};
function assets(kind,custom=[]){return [...assetKinds[kind],...custom.filter(a=>a.kind===kind)]}
function backdropOptions(custom=[],removed=[]){return Object.fromEntries([['none','Без фона'],...assets('backgrounds',custom).filter(a=>!removed.includes(a.id)).map(a=>[a.id,a.name])])}
const uid=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now().toString(36);
const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
function block(type,params={},body=[]){const b={id:uid(),type,params:{}};for(const f of definitions[type].slice(1))if(typeof f==='object')b.params[f.key]=params[f.key]??f.value;if(containers.has(type))b.body=body;if(type==='ifElse')b.otherwise=[];return b}
function sprite(asset,x=-35,y=-65,custom=[]){return {id:uid(),asset,name:[...assets('characters',custom),...assets('props',custom)].find(a=>a.id===asset).name,x,y,size:100,angle:0,opacity:100,tempo:100,pose:'idle',visible:true,rotation:'all',wardrobe:[asset],scripts:[],positions:{},variables:[]}}
function project(demo=true){
 const s=sprite('mira',-56,-70);
 if(demo)s.scripts=[[block('start'),block('drive')],[block('click'),block('say',{text:'Связь установлена',sec:2})]];
 const sceneKey=uid();
 return {version:1,id:uid(),mode:'2d',assetScope:'all',title:demo?ORBIZ:'Новый проект',sceneKey,sceneTitle:'Сцена 1',sceneOrder:[sceneKey],scenes:[],
  background:'outpost',sprites:[s],variables:[],removedAssets:[],customAssets:[],sounds:[]};
}
const MODEL_LIMIT=15e6;
const mediaBytes=item=>(item.src?.length||0)+(item.glb?.length||0);
function validated(data){
 if(!data||data.version!==1||!Array.isArray(data.sprites)||data.sprites.length>100)throw Error('Неверный формат проекта');
 let count=0;const text=(v,max)=>String(v??'').slice(0,max);
 const number=(v,fallback,min,max)=>Number.isFinite(Number(v))?limit(Number(v),min,max):fallback;
 const ids=new Set(),customAssets=[];
 function validId(id){return typeof id==='string'&&/^[a-zA-Z0-9_-]{1,90}$/.test(id)}
 function uniqueId(id){const next=validId(id)&&!ids.has(id)?id:uid();ids.add(next);return next}
 for(const a of Array.isArray(data.customAssets)?data.customAssets.slice(0,100):[]){
  if(!a||!Object.hasOwn(assetKinds,a.kind)||!validId(a.id)||!a.id.startsWith('user-')||ids.has(a.id)||typeof a.src!=='string'||a.src.length>1e6||!/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(a.src))throw Error('Не удалось прочитать изображение «'+text(a?.name||a?.id,60)+'»');
  const asset={id:a.id,kind:a.kind,name:text(a.name,60).trim()||'Изображение',src:a.src};
  if(typeof a.libraryId==='string'&&/^[a-z0-9-]{1,60}$/.test(a.libraryId))asset.libraryId=a.libraryId;
  if(a.glb!==undefined){
   if(a.kind!=='characters'||typeof a.glb!=='string'||a.glb.length>4*Math.ceil(MODEL_LIMIT/3)||!/^Z2xURg[A-Za-z0-9+/]*={0,2}$/.test(a.glb))throw Error('Не удалось прочитать GLB «'+asset.name+'»');
   asset.glb=a.glb;
  }
  ids.add(a.id);customAssets.push(asset);
 }
 const backgrounds=backdropOptions(customAssets);
 const costumes=new Set([...assets('characters',customAssets),...assets('props',customAssets)].map(item=>item.id));
 if(!Object.hasOwn(backgrounds,data.background))throw Error('Неизвестный фон');
 const sounds=[];
 for(const sound of Array.isArray(data.sounds)?data.sounds.slice(0,50):[]){
  if(!sound||!validId(sound.id)||!sound.id.startsWith('sound-')||ids.has(sound.id)||!validSoundSource(sound.src))throw Error('Неверный звук');
  ids.add(sound.id);sounds.push({id:sound.id,name:text(sound.name,60).trim()||'Звук',src:sound.src,duration:number(sound.duration,0,0,90)});
 }
 function cleanVariables(entries){
  const vars=new Map();
  for(const item of Array.isArray(entries)?entries.slice(0,200):[]){
   if(typeof item?.name!=='string')continue;
   const name=text(item.name,100).trim();
   if(name&&!vars.has(name))vars.set(name,{name,value:cleanValue(item.value),watch:!!item.watch});
  }
  return vars;
 }
 let globals;
 const declare=name=>{if(name&&!globals.has(name))globals.set(name,{name,value:0,watch:false})};
 let locals;
 function clean(raw,depth){
  if(!raw||!Object.hasOwn(definitions,raw.type)||++count>4000||depth>20)throw Error('Недопустимый блок «'+text(raw?.type,60)+'»');
  const b=block(raw.type);b.id=uniqueId(raw.id);for(const f of definitions[raw.type].slice(1)){
   if(typeof f!=='object')continue;
   const val=raw.params?.[f.key]??f.value;
   b.params[f.key]=f.options?(Object.hasOwn(f.key==='bg'?backgrounds:f.options,val)?String(val):f.value):typeof f.value==='number'?number(val,f.value,f.min,f.max):text(val,f.valueInput?10000:100);
   if(expressionField(b,f)&&raw.expr?.[f.key]){
    b.expr??={};b.expr[f.key]=cleanExpression(raw.expr[f.key]);
   }
  }
  if('name' in b.params){b.params.name=String(b.params.name).trim()||'счёт';if(!locals.has(b.params.name))declare(b.params.name)}
  if(raw.refs&&typeof raw.refs==='object'){for(const f of definitions[raw.type].slice(1))if(typeof f.value==='number'&&typeof raw.refs[f.key]==='string'&&raw.refs[f.key].trim()){b.refs??={};b.refs[f.key]=text(raw.refs[f.key],100).trim();if(!locals.has(b.refs[f.key]))declare(b.refs[f.key])}}
  for(const key of ['body','otherwise']){
   if(!b[key])continue;
   const children=raw[key]??[];
   if(!Array.isArray(children)||children.some(v=>isHat(v?.type)))throw Error('Ошибка вложенного сценария');
   b[key]=children.map(v=>clean(v,depth+1));
  }
  return b;
 }
 function cleanScene(stage){
 if(!Object.hasOwn(backgrounds,stage.background)||!Array.isArray(stage.sprites)||stage.sprites.length>100)throw Error('Неверная сцена');
 globals=cleanVariables(stage.variables);
 const sprites=stage.sprites.map(raw=>{
  if(!raw||!costumes.has(raw.asset)||!Array.isArray(raw.scripts))throw Error('Не удалось прочитать объект «'+text(raw?.name||raw?.asset,60)+'»');
  const spatial=data.mode==='3d'&&data.space;const s=sprite(raw.asset,number(raw.x,0,spatial?-120000:-240,spatial?120000:240),number(raw.y,0,spatial?-120000:-135,spatial?120000:135),customAssets);if(spatial&&raw.world)s.world=worldObject(raw.world);s.id=uniqueId(raw.id);s.size=number(raw.size,100,10,250);s.name=text(raw.name,30)||s.name;
  s.angle=number(raw.angle,0,-360,360);s.opacity=number(raw.opacity,100,0,100);s.tempo=number(raw.tempo,100,10,300);s.visible=raw.visible!==false;s.pose=Object.hasOwn(poses,raw.pose)?raw.pose:'idle';
  s.rotation=['all','flip','fixed'].includes(raw.rotation)?raw.rotation:'all';
  for(const key of Object.values(modelAxes))if(raw[key]!==undefined)s[key]=number(raw[key],0,-180,180);
  if(raw.modelDepth!==undefined)s.modelDepth=number(raw.modelDepth,0,spatial?-120000:-MODEL_DEPTH_LIMIT,spatial?120000:MODEL_DEPTH_LIMIT);
  s.wardrobe=Array.isArray(raw.wardrobe)?[...new Set([...raw.wardrobe.filter(id=>costumes.has(id)),raw.asset])]:[raw.asset];
  locals=cleanVariables(raw.variables);s.variables=[...locals.values()];
  s.scripts=raw.scripts.map(stack=>{
   if(!Array.isArray(stack)||!stack.length||stack.slice(1).some(v=>isHat(v?.type)))throw Error('Событие внутри сценария');
   const list=stack.map(v=>clean(v,0)),position=validId(stack[0].id)&&raw.positions?.[stack[0].id];
   if(position)s.positions[list[0].id]={x:number(position.x,36,0,50000),y:number(position.y,36,0,50000)};
   return list;
  });return s;
 });
 return {sceneKey:uniqueId(stage.sceneKey),sceneTitle:text(stage.sceneTitle,50).trim()||'Сцена 1',background:stage.background,sprites,variables:[...globals.values()]};
 }
 const current=cleanScene(data);
 const scenes=(Array.isArray(data.scenes)?data.scenes.slice(0,19):[]).map(cleanScene);
 const order=new Set([current,...scenes].map(scene=>scene.sceneKey)),sceneOrder=[];
 if(Array.isArray(data.sceneOrder))for(const key of data.sceneOrder.slice(0,20))if(order.delete(key))sceneOrder.push(key);
 sceneOrder.push(...order);
 return {version:1,id:uid(),...(typeof data.cover==='string'&&data.cover.length<700000&&/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$/.test(data.cover)?{cover:data.cover}:{}),hud:['large','off'].includes(data.hud)?data.hud:'normal',hudNames:text(data.hudNames,512),mode:data.mode==='3d'?'3d':'2d',assetScope:data.assetScope==='project'?'project':'all',title:/^orbiz$/i.test(data.title)?ORBIZ:text(data.title,64)||'Мой проект',...current,scenes,sceneOrder,customAssets,sounds,...(data.mode==='3d'&&data.space?{space:worldSettings(data.space)}:{}),
  removedAssets:Array.isArray(data.removedAssets)?[...new Set(data.removedAssets.filter(id=>Object.keys(assetKinds).some(kind=>assets(kind,customAssets).some(v=>v.id===id))))]:[]};
}

