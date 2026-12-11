'use strict';

const valueField=(key,value='0')=>({...field(key,value),valueInput:true});
const waveforms={sine:'синус',triangle:'треугольник',square:'квадрат',sawtooth:'пила'};
const lifecycleKeys=Object.fromEntries('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(letter=>['Key'+letter,letter]));
Object.assign(keys,lifecycleKeys,Object.fromEntries('0123456789'.split('').map(n=>['Digit'+n,n])));
Object.assign(categories,{operators:'Операторы',lists:'Списки',pen:'Перо',custom:'Мои блоки'});
Object.assign(definitions,{
  stageClick:['events','при щелчке по сцене'],
  cloneStart:['events','когда я стал клоном'],
  define:['custom','определить',field('label','мой блок'),choice('shape','command',{command:'команда',reporter:'вычислитель',predicate:'условие'}),field('p1',''),field('p2',''),field('p3','')],
  call:['custom','вызвать',field('proc','мой блок'),valueField('a'),valueField('b'),valueField('c')],
  invoke:['custom','выполнить блок',valueField('procedure','мой блок'),'с аргументами',valueField('arguments','[]')],
  launch:['custom','запустить параллельно',valueField('procedure','мой блок'),'с аргументами',valueField('arguments','[]')],
  tell:['custom','попросить',valueField('target','Мира'),'выполнить',valueField('procedure','мой блок'),'с',valueField('arguments','[]')],
  returnValue:['custom','вернуть',valueField('value')],
  ifValue:['logic','если',valueField('condition','ложь')],
  ifElse:['logic','если иначе',valueField('condition','ложь')],
  until:['control','повторять до',valueField('condition','ложь')],
  whileValue:['control','повторять пока',valueField('condition','истина')],
  waitUntil:['control','ждать до',valueField('condition','ложь')],
  forRange:['control','для',field('index','i'),'от',valueField('from','1'),'до',valueField('to','10')],
  forEach:['lists','для каждого',field('index','элемент'),'из',valueField('sequence','[1,2,3]')],
  sendWait:['control','отправить',valueField('message','готово'),'с данными',valueField('payload'),'и ждать'],
  sendData:['control','сообщение',valueField('message','готово'),'с данными',valueField('payload')],
  stopAll:['control','остановить всё'],
  clone:['control','создать клон',valueField('target','себя')],
  deleteClone:['control','удалить этот клон'],
  setValue:['data','записать в',field('name','счёт'),valueField('value')],
  localValue:['data','локальная',field('index','i'),'=',valueField('value')],
  watchValue:['data','показать переменную на сцене',field('name','счёт')],
  unwatchValue:['data','скрыть переменную',field('name','счёт')],
  sayValue:['looks','показать',valueField('value','Привет!'),'на',field('sec',1,0,60),'с'],
  goMouse:['motion','перейти к указателю'],
  pointTo:['motion','повернуться к',valueField('target','указатель')],
  goTarget:['motion','перейти к спрайту',valueField('target','Мира')],
  costume:['looks','сменить костюм на',field('costume','')],
  layer:['looks','слой',choice('direction','front',{front:'на передний план',back:'на задний план'})],
  appendValue:['lists','добавить',valueField('value','элемент'),'в список',field('name','список')],
  insertValue:['lists','вставить',valueField('value','элемент'),'в',field('name','список'),'под №',field('n',1,1,10000)],
  removeValue:['lists','удалить из',field('name','список'),'элемент №',field('n',1,1,10000)],
  replaceValue:['lists','заменить в',field('name','список'),'элемент №',field('n',1,1,10000),'на',valueField('value','элемент')],
  clearList:['lists','очистить список',field('name','список')],
  resetTimer:['sensing','сбросить таймер'],
  ask:['sensing','спросить',valueField('question','Как тебя зовут?'),'и ждать'],
  penDown:['pen','опустить перо'],
  penUp:['pen','поднять перо'],
  penColor:['pen','цвет пера',valueField('color','#21c997')],
  penSize:['pen','толщина пера',field('n',3,.25,80)],
  clearPen:['pen','стереть рисунок'],
  stamp:['pen','оставить отпечаток'],
  frequency:['sound','сыграть',field('frequency',440,20,16000),'Гц',choice('wave','sine',waveforms),'на',field('sec',.25,.03,10),'с'],
  changeVolume:['sound','изменить громкость на',field('n',10,-100,100),'%'],
  stopSound:['sound','остановить звуки']
});
Object.assign(definitions,{
  playClip:['sound','проиграть звук',field('clip','')],
  playClipWait:['sound','проиграть звук и ждать',field('clip','')],
  playSoundValue:['sound','воспроизвести',valueField('sound','')],
  wearValue:['looks','надеть костюм',valueField('outfit','')],
  printValue:['data','вывести в журнал',valueField('value')],
  pauseAll:['control','поставить всё на паузу']
});
Object.assign(definitions,{
  sceneEnter:['events','при переходе на сцену'],
  sceneChange:['control','перейти на сцену',valueField('sceneName','следующая'),'с данными',valueField('payload')],
  whenValue:['events','когда условие стало истинным',valueField('condition','ложь')],
  sendTo:['control','сообщение',valueField('message','готово'),'спрайту',valueField('target','Мира'),'с данными',valueField('payload')],
  nextCostume:['looks','следующий костюм'],
  rotateStyle:['motion','стиль поворота',choice('rotation','all',{all:'вращаться',flip:'отражаться',fixed:'не вращаться'})],
  setPan:['sound','панорама звука',field('n',0,-100,100),'%']
});
for(const type of ['ifValue','ifElse','until','whileValue','forRange','forEach'])containers.add(type);
function isHat(type){return definitions[type]?.[0]==='events'||type==='define'}
function childLists(block){return block.otherwise?[block.body,block.otherwise]:block.body?[block.body]:[]}
function expressionField(block,field){
  return typeof field==='object'&&(field.valueInput||typeof field.value==='number'||(!isHat(block.type)&&['text','message'].includes(field.key)));
}

const exprArg=(label,seed=0)=>({label,seed});
const reporterTable={
  variable:['data','переменная',exprArg('Имя','счёт')],
  input:['custom','аргумент или локальная',exprArg('Имя','i')],
  result:['custom','результат блока',exprArg('Имя','мой блок'),exprArg('Аргумент 1'),exprArg('Аргумент 2'),exprArg('Аргумент 3')],
  procedure:['custom','блок как значение',exprArg('Имя','мой блок')],
  lambda:['custom','функция с аргументом',exprArg('Имя аргумента','x'),exprArg('Что вычислить',0)],
  pipeline:['custom','цепочка функций',exprArg('Значение',0),exprArg('Список функций',[])],
  evaluate:['custom','вычислить блок',exprArg('Блок','мой блок'),exprArg('Список аргументов',[])],
  askActor:['custom','спросить значение у спрайта',exprArg('Спрайт','Мира'),exprArg('Блок','мой блок'),exprArg('Аргументы',[])],
  sum:['operators','сложить',exprArg('Первое число',1),exprArg('Второе число',1)],
  sub:['operators','вычесть',exprArg('Уменьшаемое',10),exprArg('Вычитаемое',1)],
  mul:['operators','умножить',exprArg('Первое число',2),exprArg('Второе число',2)],
  div:['operators','разделить',exprArg('Делимое',10),exprArg('Делитель',2)],
  mod:['operators','остаток',exprArg('Делимое',10),exprArg('Делитель',3)],
  pow:['operators','степень',exprArg('Основание',2),exprArg('Показатель',3)],
  random:['operators','случайное число',exprArg('Минимум',1),exprArg('Максимум',10)],
  round:['operators','округлить',exprArg('Число',1.5)],
  floor:['operators','целая часть вниз',exprArg('Число',1.5)],
  ceil:['operators','целая часть вверх',exprArg('Число',1.5)],
  abs:['operators','модуль',exprArg('Число',-2)],
  sqrt:['operators','корень',exprArg('Число',9)],
  sin:['operators','синус °',exprArg('Угол',90)],
  cos:['operators','косинус °',exprArg('Угол',90)],
  tan:['operators','тангенс °',exprArg('Угол',45)],
  log:['operators','натуральный логарифм',exprArg('Число',2)],
  min:['operators','минимум',exprArg('Список',[1,2,3])],
  max:['operators','максимум',exprArg('Список',[1,2,3])],
  equal:['operators','равно',exprArg('Первое значение',1),exprArg('Второе значение',1)],
  less:['operators','меньше',exprArg('Первое значение',0),exprArg('Второе значение',1)],
  greater:['operators','больше',exprArg('Первое значение',1),exprArg('Второе значение',0)],
  and:['operators','и',exprArg('Первое условие',true),exprArg('Второе условие',true)],
  or:['operators','или',exprArg('Первое условие',true),exprArg('Второе условие',false)],
  not:['operators','не',exprArg('Условие',false)],
  select:['operators','выбрать по условию',exprArg('Условие',true),exprArg('Если да',1),exprArg('Если нет',0)],
  join:['operators','соединить текст',exprArg('Первая часть','Привет, '),exprArg('Вторая часть','мир!')],
  lengthText:['operators','длина текста',exprArg('Текст','Orbiz')],
  letter:['operators','буква с номером',exprArg('Номер',1),exprArg('Текст','Orbiz')],
  containsText:['operators','текст содержит',exprArg('Текст','Orbiz'),exprArg('Что ищем','bit')],
  split:['lists','разделить текст',exprArg('Текст','a,b,c'),exprArg('Разделитель',',')],
  list:['lists','создать список',exprArg('Элемент 1',1),exprArg('Элемент 2',2),exprArg('Элемент 3',3)],
  range:['lists','диапазон',exprArg('От',1),exprArg('До',10)],
  at:['lists','элемент списка',exprArg('Номер',1),exprArg('Список',[1,2,3])],
  length:['lists','длина списка',exprArg('Список',[1,2,3])],
  indexOf:['lists','номер элемента',exprArg('Что ищем',2),exprArg('Список',[1,2,3])],
  contains:['lists','список содержит',exprArg('Что ищем',2),exprArg('Список',[1,2,3])],
  concat:['lists','объединить списки',exprArg('Первый список',[1,2]),exprArg('Второй список',[3,4])],
  reverse:['lists','обратить список',exprArg('Список',[1,2,3])],
  sorted:['lists','отсортировать список',exprArg('Список',[3,1,2])],
  joinedList:['lists','соединить элементы списка',exprArg('Список',['a','b','c']),exprArg('Разделитель',', ')],
  flatten:['lists','объединить вложенные списки',exprArg('Список',[[1,2],[3,4]])],
  unique:['lists','убрать повторы',exprArg('Список',[1,1,2])],
  shuffle:['lists','перемешать список',exprArg('Список',[1,2,3])],
  transpose:['lists','поменять строки и столбцы',exprArg('Таблица',[[1,2],[3,4]])],
  zip:['lists','соединить списки парами',exprArg('Первый список',[1,2]),exprArg('Второй список',[3,4])],
  slice:['lists','часть списка',exprArg('Список',[1,2,3]),exprArg('С элемента',1),exprArg('По элемент',2)],
  map:['lists','применить блок к списку',exprArg('Имя блока','мой блок'),exprArg('Список',[1,2,3])],
  filter:['lists','отобрать свойством',exprArg('Имя блока','мой блок'),exprArg('Список',[1,2,3])],
  fold:['lists','свернуть список',exprArg('Имя блока','мой блок'),exprArg('Список',[1,2,3]),exprArg('Начальное значение',0)],
  x:['sensing','позиция X'],y:['sensing','позиция Y'],direction:['sensing','направление спрайта'],size:['sensing','размер спрайта'],
  mouseX:['sensing','указатель X'],mouseY:['sensing','указатель Y'],mouseDown:['sensing','мышь нажата'],
  keyDown:['sensing','клавиша нажата',exprArg('Код клавиши','Space')],
  timer:['sensing','таймер в секундах'],answer:['sensing','ответ'],payload:['sensing','данные сообщения'],
  atEdge:['sensing','у края сцены'],
  touching:['sensing','касаюсь спрайта',exprArg('Имя спрайта','Мира')],
  distance:['sensing','расстояние до',exprArg('Спрайт или указатель','указатель')],
  cloneCount:['sensing','число клонов'],
  spriteName:['sensing','моё имя'],
  spriteValue:['sensing','спрайт как значение',exprArg('Имя спрайта','себя')],
  sprites:['sensing','спрайты на сцене'],
  cloneValue:['sensing','новый клон',exprArg('Кого клонировать','себя')],
  costumeValue:['looks','текущий костюм'],
  soundValue:['sound','звук как значение',exprArg('Имя файла','')],
  typeOf:['operators','тип значения',exprArg('Значение',0)]
};
reporterTable.sceneName=['sensing','имя сцены'];
Object.assign(reporterTable,{
  request:['sensing','запросить ответы',exprArg('Сообщение','готово'),exprArg('Данные',0),exprArg('Спрайт или все','все')],
  touchingColor:['sensing','касаюсь цвета',exprArg('Цвет','#ffffff')],
  pixelColor:['sensing','цвет в точке',exprArg('X',0),exprArg('Y',0)],
  rgb:['operators','цвет из RGB',exprArg('Красный',255),exprArg('Зелёный',165),exprArg('Синий',0)],
  colorPart:['operators','канал цвета',exprArg('Цвет','#ff8833'),exprArg('Номер RGB',1)],
  costumeNamed:['looks','костюм по имени',exprArg('Имя','Мира')],
  currentDate:['sensing','часть текущей даты',exprArg('год, месяц, день, час, минута, секунда','год')]
});
const MAX_LIST_LENGTH=10000;
const MAX_REPEAT=10000;
const finite=(value,fallback=0)=>{
  const n=Number(value);
  return Number.isFinite(n)?n:fallback;
};
const truth=value=>{
  if(Array.isArray(value))return value.length>0;
  return typeof value==='string'?!['','0','false','ложь','нет'].includes(value.trim().toLowerCase()):Boolean(value);
};
function literal(value){
  if(typeof value!=='string')return value;
  const trimmed=value.trim();
  if(['истина','да'].includes(trimmed.toLowerCase()))return true;
  if(['ложь','нет'].includes(trimmed.toLowerCase()))return false;
  try{
    const parsed=JSON.parse(trimmed);
    if(parsed!==null&&typeof parsed==='object'&&!Array.isArray(parsed)&&!isReference(parsed))return value;
    return cleanValue(parsed);
  }catch{return value}
}
function cleanValue(value,depth=0,budget={left:MAX_LIST_LENGTH}){
  if(--budget.left<0||depth>20)throw Error('Слишком большое значение');
  if(Array.isArray(value))return value.slice(0,MAX_LIST_LENGTH).map(item=>cleanValue(item,depth+1,budget));
  if(typeof value==='number')return finite(value);
  if(typeof value==='string')return value.slice(0,10000);
  if(typeof value==='boolean'||value===null)return value;
  if(isReference(value)){
    const ref={kind:value.kind,key:value.key.slice(0,100)};
    if(['procedure','lambda'].includes(ref.kind)&&Array.isArray(value.bindings)){
      ref.bindings=value.bindings.slice(0,40).filter(entry=>Array.isArray(entry)&&typeof entry[0]==='string')
        .map(([name,value])=>[name.slice(0,100),cleanValue(value,depth+1,budget)]);
    }
    if(ref.kind==='lambda')ref.expression=cleanExpression(value.expression,depth+1,budget);
    return ref;
  }
  return 0;
}
function defaultExpression(name){
  return {op:name,args:reporterTable[name].slice(2).map(arg=>({value:structuredClone(arg.seed)}))};
}
function cleanExpression(expression,depth=0,budget={left:MAX_LIST_LENGTH+400}){
  if(!expression||depth>18||--budget.left<0)throw Error('Слишком сложное выражение');
  if(Object.hasOwn(expression,'value'))return {value:cleanValue(expression.value,depth+1,budget)};
  const spec=Object.hasOwn(reporterTable,expression.op)&&reporterTable[expression.op];
  if(!spec||!Array.isArray(expression.args)||expression.args.length!==spec.length-2)throw Error('Неизвестный вычислитель');
  return {op:expression.op,args:expression.args.map(child=>cleanExpression(child,depth+1,budget))};
}
function valueText(value){
  if(value===null||value===undefined)return '';
  if(typeof value==='boolean')return value?'истина':'ложь';
  if(isReference(value))return value.key;
  return Array.isArray(value)?JSON.stringify(value):String(value);
}
const referenceKinds={procedure:'блок',lambda:'функция',sprite:'спрайт',costume:'костюм',sound:'звук'};
function isReference(value){return Boolean(value&&typeof value==='object'&&Object.hasOwn(referenceKinds,value.kind)&&typeof value.key==='string')}
function sameValue(a,b){
  if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((item,i)=>sameValue(item,b[i]));
  if(isReference(a)||isReference(b))return a===b||isReference(a)&&isReference(b)&&a.kind!=='lambda'&&a.kind===b.kind&&a.key===b.key;
  return a===b||String(a).toLowerCase()===String(b).toLowerCase();
}
const sequenceValue=value=>Array.isArray(value)?value:[];
function rangeValues(a,b){
  const from=Math.trunc(finite(a)),to=Math.trunc(finite(b)),step=from<=to?1:-1;
  return Array.from({length:Math.min(Math.abs(to-from)+1,MAX_REPEAT)},(_,i)=>from+i*step);
}
function randomBetween(a,b){
  const low=Math.min(finite(a),finite(b)),high=Math.max(finite(a),finite(b));
  return Number.isInteger(low)&&Number.isInteger(high)?low+Math.floor(Math.random()*(high-low+1)):low+Math.random()*(high-low);
}
function targetActor(runtime,sprite,name){
  if(isReference(name))return name.kind==='sprite'?runtime.actors.find(actor=>actor.id===name.key):null;
  if(['себя','я','self'].includes(String(name).toLowerCase()))return sprite;
  if(['указатель','мышь','mouse'].includes(String(name).toLowerCase()))return runtime.mouse;
  return runtime.actors.find(actor=>actor.id===name||actor.name.toLowerCase()===String(name).toLowerCase());
}
function touchingActor(a,b){
  if(!b||b===a||!a.visible||!b.visible)return false;
  const sizeA=stageSize(a),sizeB=stageSize(b),span=sizeA+sizeB,pointA=stagePoint(a),pointB=stagePoint(b);
  return Math.abs(pointA.x-pointB.x)<span*.16&&Math.abs((pointA.y+sizeA*.35)-(pointB.y+sizeB*.35))<span*.35;
}

async function evaluateExpression(expr,runtime,actor,frame,signal){
  if(signal.aborted)throw new DOMException('','AbortError');
  if(Object.hasOwn(expr,'value'))return Array.isArray(expr.value)?structuredClone(expr.value):expr.value;
  const get=index=>evaluateExpression(expr.args[index],runtime,actor,frame,signal);
  if(expr.op==='and')return truth(await get(0))&&truth(await get(1));
  if(expr.op==='or')return truth(await get(0))||truth(await get(1));
  if(expr.op==='select')return get(truth(await get(0))?1:2);
  if(expr.op==='lambda')return cleanValue({kind:'lambda',key:valueText(await get(0)).trim()||'x',expression:expr.args[1],bindings:[...frame.values]});
  const args=[];
  for(let i=0;i<expr.args.length;i++)args.push(await get(i));
  const [a,b,c,d]=args;
  const n=()=>finite(a),m=()=>finite(b),t=()=>valueText(a),u=()=>valueText(b);
  switch(expr.op){
    case 'variable':case 'input':return runtime.read(actor,frame,t())??0;
    case 'result':return runtime.callProcedure(a,[b,c,d],actor,frame,signal);
    case 'procedure':return cleanValue({kind:'procedure',key:t(),bindings:[...frame.values]});
    case 'evaluate':return runtime.callProcedure(a,sequenceValue(b),actor,frame,signal);
    case 'pipeline':{
      let output=a;
      for(const procedure of sequenceValue(b))output=await runtime.callProcedure(procedure,[output],actor,frame,signal);
      return output;
    }
    case 'askActor':{
      const target=targetActor(runtime,actor,a);
      return target?.scripts?runtime.callProcedure(b,sequenceValue(c),target,frame,signal):0;
    }
    case 'sum':return finite(n()+m());
    case 'sub':return finite(n()-m());
    case 'mul':return finite(n()*m());
    case 'div':return finite(n()/m());
    case 'mod':return m()?((n()%m())+m())%m():0;
    case 'pow':return finite(n()**m());
    case 'random':return finite(randomBetween(a,b));
    case 'round':return Math.round(n());
    case 'floor':return Math.floor(n());
    case 'ceil':return Math.ceil(n());
    case 'abs':return Math.abs(n());
    case 'sqrt':return finite(Math.sqrt(n()));
    case 'sin':return Math.sin(n()*Math.PI/180);
    case 'cos':return Math.cos(n()*Math.PI/180);
    case 'tan':return finite(Math.tan(n()*Math.PI/180));
    case 'log':return finite(Math.log(n()));
    case 'min':return finite(Math.min(...sequenceValue(a).map(v=>finite(v))));
    case 'max':return finite(Math.max(...sequenceValue(a).map(v=>finite(v))));
    case 'equal':return sameValue(a,b);
    case 'less':return typeof a==='string'&&typeof b==='string'?a.localeCompare(b)<0:n()<m();
    case 'greater':return typeof a==='string'&&typeof b==='string'?a.localeCompare(b)>0:n()>m();
    case 'not':return !truth(a);
    case 'join':return (t()+u()).slice(0,10000);
    case 'lengthText':return Array.from(t()).length;
    case 'letter':return Array.from(u())[Math.trunc(n())-1]??'';
    case 'containsText':return t().includes(u());
    case 'split':return t().split(u(),MAX_LIST_LENGTH);
    case 'list':return args;
    case 'range':return rangeValues(a,b);
    case 'at':return sequenceValue(b)[Math.trunc(n())-1]??'';
    case 'length':return sequenceValue(a).length;
    case 'indexOf':return sequenceValue(b).findIndex(item=>sameValue(a,item))+1;
    case 'contains':return sequenceValue(b).some(item=>sameValue(a,item));
    case 'concat':return [...sequenceValue(a),...sequenceValue(b)].slice(0,MAX_LIST_LENGTH);
    case 'reverse':return [...sequenceValue(a)].reverse();
    case 'sorted':return [...sequenceValue(a)].sort((x,y)=>typeof x==='number'&&typeof y==='number'?x-y:valueText(x).localeCompare(valueText(y)));
    case 'joinedList':return sequenceValue(a).map(valueText).join(u()).slice(0,10000);
    case 'flatten':return sequenceValue(a).flat().slice(0,MAX_LIST_LENGTH);
    case 'unique':{
      const seen=new Set(),out=[];
      for(const value of sequenceValue(a)){
        const key=JSON.stringify(value);
        if(!seen.has(key)){seen.add(key);out.push(value)}
      }
      return out;
    }
    case 'shuffle':{
      const list=[...sequenceValue(a)];
      for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
      return list;
    }
    case 'zip':return sequenceValue(a).slice(0,sequenceValue(b).length).map((value,index)=>[value,b[index]]);
    case 'transpose':{
      const rows=sequenceValue(a).map(sequenceValue),width=Math.max(0,...rows.map(row=>row.length));
      const length=Math.min(width,Math.floor(MAX_LIST_LENGTH/Math.max(1,rows.length)));
      return Array.from({length},(_,index)=>rows.map(row=>row[index]??''));
    }
    case 'slice':return sequenceValue(a).slice(Math.max(0,Math.trunc(m())-1),Math.max(0,Math.trunc(finite(c))));
    case 'map':case 'filter':case 'fold':{
      const source=[...sequenceValue(b)],out=[];
      let total=c;
      for(const [index,item] of source.entries()){
        if(index%32===0)await runtime.pause(0,signal);
        const argv=expr.op==='fold'?[total,item,index+1]:[item,index+1];
        const result=await runtime.callProcedure(a,argv,actor,frame,signal);
        if(expr.op==='fold')total=result;
        else if(expr.op==='map')out.push(result);
        else if(truth(result))out.push(item);
      }
      return expr.op==='fold'?total:out;
    }
    case 'x':case 'y':case 'size':return actor[expr.op];
    case 'direction':return actor.angle;
    case 'mouseX':return runtime.mouse.x;
    case 'mouseY':return runtime.mouse.y;
    case 'mouseDown':return runtime.mouse.down;
    case 'keyDown':return runtime.keys.has(t()==='Space'?' ':t());
    case 'timer':return (performance.now()-runtime.timerStarted)/1000;
    case 'answer':return runtime.answer;
    case 'payload':return frame.payload??'';
    case 'atEdge':return Math.abs(actor.x)>=220||actor.y<=-125||actor.y>=115;
    case 'touching':return Boolean(touchingActor(actor,targetActor(runtime,actor,a)));
    case 'distance':{const target=targetActor(runtime,actor,a);return target?Math.hypot(target.x-actor.x,target.y-actor.y):0}
    case 'cloneCount':return runtime.actors.filter(sprite=>sprite.temporary).length;
    case 'spriteName':return actor.name;
    case 'sceneName':return runtime.sceneTitle;
    case 'spriteValue':{const sprite=targetActor(runtime,actor,a);return sprite?.id?{kind:'sprite',key:sprite.id}:null}
    case 'sprites':return runtime.actors.map(sprite=>({kind:'sprite',key:sprite.id}));
    case 'cloneValue':{const sprite=runtime.clone(targetActor(runtime,actor,a));return sprite?{kind:'sprite',key:sprite.id}:null}
    case 'costumeValue':return {kind:'costume',key:actor.asset};
    case 'costumeNamed':{const pair=[...runtime.costumes].find(([id,label])=>label===a||id===a);return pair?{kind:'costume',key:pair[0]}:null}
    case 'soundValue':{const sound=runtime.findSound(a);return sound?{kind:'sound',key:sound.id}:null}
    case 'request':{
      const target=c==='все'?null:targetActor(runtime,actor,c)?.id;
      if(target===undefined)return [];
      return (await Promise.all(runtime.trigger('receive',t(),b,target))).map(value=>value??0);
    }
    case 'touchingColor':return runtime.hooks.touchColor?.(actor,t())??false;
    case 'pixelColor':return runtime.hooks.colorAt?.(n(),m())??'#000000';
    case 'rgb':return '#'+[a,b,c].map(value=>limit(Math.round(finite(value)),0,255).toString(16).padStart(2,'0')).join('');
    case 'colorPart':{const offset=2*limit(Math.trunc(m()),1,3)-1;return /^#[0-9a-f]{6}$/i.test(t())?parseInt(t().slice(offset,offset+2),16):0}
    case 'currentDate':{
      const now=new Date();
      return ({год:now.getFullYear(),месяц:now.getMonth()+1,день:now.getDate(),час:now.getHours(),минута:now.getMinutes(),секунда:now.getSeconds()})[t()]??0;
    }
    case 'typeOf':return isReference(a)?referenceKinds[a.kind]:Array.isArray(a)?'список':({number:'число',boolean:'истина/ложь',string:'текст'}[typeof a]??'пусто');
  }
}

class ProcedureResult extends Error{
  constructor(value){super();this.value=value}
}

