'use strict';

const fieldLabels={value:'Значение',condition:'Условие',sec:'Время в секундах',n:'Число',x:'Координата X',y:'Координата Y',text:'Текст реплики',
  a:'Аргумент 1',b:'Аргумент 2',c:'Аргумент 3',proc:'Имя блока',label:'Имя определения',shape:'Тип блока',p1:'Имя первого аргумента',p2:'Имя второго аргумента',p3:'Имя третьего аргумента',
  name:'Имя переменной',index:'Имя локальной переменной',payload:'Данные сообщения',message:'Сообщение',sequence:'Список',from:'Начало',to:'Конец',
  scheme:'Клавиши управления',speed:'Скорость ходьбы',pose:'Анимация',bg:'Фон',costume:'Костюм',hz:'Нота',op:'Сравнение',key:'Клавиша',clip:'Звук'};

function costumeOptions(){
  return Object.fromEntries([['','Выбрать костюм'],...['characters','props'].flatMap(kind=>assets(kind,p.customAssets)).map(a=>[a.id,a.name])]);
}
function procedures(){
  return p.sprites.flatMap(sprite=>sprite.scripts.filter(list=>list[0].type==='define').map(list=>({sprite,head:list[0]})));
}
const expressionName=expression=>expression?.op==='variable'?valueText(expression.args?.[0]?.value):reporterTable[expression?.op]?.[1]??valueText(expression?.value);
const variableExpression=name=>expr('variable',name);
function placeVariable(name,at){
  const bounds=$('workspace').getBoundingClientRect();
  insert({type:'variableChip',params:{name}},{point:at||point(bounds.left+bounds.width*.5,bounds.top+bounds.height*.4)});
}
function activeVariableNames(sprite=actor()){
  return [...new Set([...(sprite?.variables||[]),...p.variables].map(v=>v.name))];
}
function fieldOptions(block,field){
  if(field.key==='target'&&['chase3','flyChase','contact3','near3'].includes(block.type)){
    const value=block.params.target,options={'@player':'Активный игрок',...Object.fromEntries(p.sprites.map(a=>['@id:'+a.id,a.name+' · '+a.id.slice(-5)]))};
    if(value&&!Object.hasOwn(options,value))options[value]=value.startsWith('@id:')?'Объект отсутствует':value+' (по имени)';
    return options;
  }
  if(field.key==='bg')return backdropOptions(p.customAssets,p.removedAssets);
  if(field.key==='costume')return costumeOptions();
  if(field.key==='clip')return Object.fromEntries([['','Выбрать звук'],...p.sounds.map(sound=>[sound.id,sound.name])]);
  if(field.key==='proc'){
    const names=procedures().map(({head})=>head.params.label).filter(Boolean);
    if(block.params.proc&&!names.includes(block.params.proc))names.push(block.params.proc);
    return Object.fromEntries(names.map(name=>[name,name]));
  }
  return field.options;
}
function expressionSlot(block,field){
  const slot=document.createElement('span');
  slot.className='value-slot';
  slot.dataset.block=block.id;
  slot.dataset.field=field.key;
  return slot;
}
function applyExpression(block,field,expr){
  const value=expr&&cleanExpression(expr);
  before();
  delete block.refs?.[field.key];
  if(value)(block.expr??={})[field.key]=value;
  else delete block.expr?.[field.key];
  changed();
}
function expressionDialog(block,field,initial){
  const root=dialog(fieldLabels[field.key]??field.key);
  const editable=initial||block.expr?.[field.key]||(block.refs?.[field.key]?{op:'variable',args:[{value:block.refs[field.key]}]}:
    {value:field.valueInput?literal(block.params[field.key]):block.params[field.key]});
  const draft={root:structuredClone(editable)};
  const host=document.createElement('div');host.className='expression-editor';
  const error=document.createElement('p');error.className='form-error';error.setAttribute('role','status');
  const options=Object.entries(reporterTable);
  const fieldChoice=()=>{
    const select=document.createElement('select');
    select.add(new Option('Обычное значение',''));
    for(const [key,name] of Object.entries(categories)){
      const group=document.createElement('optgroup');group.label=name;
      for(const [op,spec] of options)if(spec[0]===key)group.append(new Option(spec[1],op));
      if(group.children.length)select.append(group);
    }
    return select;
  };
  function node(parent,key,depth=0){
    const item=parent[key],row=document.createElement('div');row.className='expr-node';
    const select=fieldChoice();select.value=item.op||'';select.ariaLabel='Тип выражения';
    if(depth>=18)select.disabled=true;
    select.onchange=()=>{parent[key]=select.value?defaultExpression(select.value):{value:0};row.replaceWith(node(parent,key,depth))};
    row.append(select);
    if(item.op){
      for(const [i,spec] of reporterTable[item.op].slice(2).entries()){
        const arg=document.createElement('div');arg.className='expr-arg';
        const caption=document.createElement('span');caption.textContent=spec.label;
        arg.append(caption,node(item.args,i,depth+1));row.append(arg);
      }
    }else{
      const input=formInput(typeof item.value==='string'?JSON.stringify(item.value):JSON.stringify(item.value??0));
      input.ariaLabel='Значение';input.placeholder='Число, текст или [1,2,3]';input.maxLength=10000;
      input.oninput=()=>{item.value=literal(input.value)};
      row.append(input);
    }
    return row;
  }
  host.append(node(draft,'root'));
  const footer=document.createElement('div');footer.className='row-end';
  const save=()=>{
    try{applyExpression(block,field,draft.root);$('dialog').close()}
    catch(e){error.textContent=e.message}
  };
  footer.append(actionButton('Вернуть обычное поле',()=>{applyExpression(block,field,null);$('dialog').close()},'quiet'),
    actionButton('Применить',save,'primary','check'));
  root.append(host,error,footer);
}
function slotAt(target){
  const slot=target?.closest('.value-slot');
  if(!slot)return null;
  const loc=locate(slot.dataset.block);
  const field=loc&&definitions[loc.b.type].find(f=>f.key===slot.dataset.field);
  return field?{slot,block:loc.b,field}:null;
}
function pickSlot(expr){
  const last=[...chosen].at(-1),loc=last&&locate(last);
  const fields=loc?definitions[loc.b.type].filter(f=>expressionField(loc.b,f)):[];
  if(fields.length===1){expressionDialog(loc.b,fields[0],expr);return}
  const body=dialog(expressionName(expr));
  if(fields.length)for(const field of fields)body.append(actionButton(fieldLabels[field.key]??field.key,()=>expressionDialog(loc.b,field,expr),'menu-item','variable'));
  else note(body,'Перетащите вычислитель на поле команды или сначала выделите команду с нужным полем.');
}
function renderReporters(query){
  const host=$('palette');
  const matches=Object.entries(reporterTable).filter(([,spec])=>query?spec.slice(1).map(item=>item.label??item).join(' ').toLowerCase().includes(query):spec[0]===category);
  const variables=activeVariableNames().filter(name=>query?name.toLowerCase().includes(query):category==='data');
  if(!matches.length&&!variables.length)return 0;
  const label=document.createElement('h4');label.className='reporter-label';label.textContent='Вычислители';
  label.title='Перетащите в поле команды';host.append(label);
  for(const [op,[cat,title]] of matches){
    const predicate=['equal','less','greater','and','or','not','contains','containsText','mouseDown','keyDown','atEdge','touching','touchingColor'].includes(op);
    host.append(reporterButton(title,cat,()=>defaultExpression(op),predicate));
  }
  for(const name of variables){
    const reporter=reporterButton(name,'data',()=>variableExpression(name),false);
    reporter.onclick=()=>placeVariable(name);
    reporter.title='Нажмите, чтобы вынести на полотно, или перетащите в параметр команды';
    host.append(reporter);
  }
  return matches.length+variables.length;
}
function reporterButton(label,category,factory,predicate){
  const button=actionButton(label,()=>pickSlot(factory()),'reporter cat-'+category+(predicate?' predicate':''));
  button.draggable=true;button.title='Перетащите в поле или нажмите, чтобы выбрать поле';
  button.ondragstart=e=>{drag={expression:factory()};e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('text/plain',label)};
  button.ondragend=()=>{drag=null;clearTargets()};
  return button;
}
function createProcedure(){
  const s=actor();if(!s){toast('Сначала добавьте спрайт');return}
  const body=dialog('Создать блок');
  const name=fieldRow(body,'Имя',formInput(''));
  name.placeholder='Например, нарисовать квадрат';name.maxLength=60;
  const shape=fieldRow(body,'Тип блока',selectField(definitions.define[3].options,'command'));
  const params=['Первый','Второй','Третий'].map((order,i)=>{
    const input=fieldRow(body,order+' аргумент',formInput(''));
    input.placeholder=i===0?'Например, сторона':'Необязательно';input.maxLength=40;
    return input;
  });
  const error=document.createElement('p');error.className='form-error';body.append(error);
  const save=()=>{
    const label=name.value.trim(),args=params.map(input=>input.value.trim()).filter(Boolean);
    if(!label||procedures().some(({head})=>head.params.label.toLowerCase()===label.toLowerCase())){error.textContent='Укажите уникальное имя блока';return}
    if(new Set(args).size!==args.length){error.textContent='Имена аргументов должны различаться';return}
    $('dialog').close();category='custom';$('blockSearch').value='';
    insert({type:'define',params:{label,shape:shape.value,p1:args[0]??'',p2:args[1]??'',p3:args[2]??''}});
  };
  body.append(actionButton('Создать',save,'primary','plus'));
  name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save()}};
  name.focus();
}
function renderProcedurePalette(query){
  if(!query&&category==='custom')$('palette').append(actionButton('Создать блок',createProcedure,'primary','plus'),
    actionButton('Библиотека блоков',blockLibraryMenu,'outline','library'));
  if(!query&&category!=='custom')return 0;
  let count=0;
  for(const {head} of procedures()){
    const label=head.params.label;
    if(!label||query&&!label.toLowerCase().includes(query))continue;
    const shape=head.params.shape;
    $('palette').append(shape==='reporter'||shape==='predicate'?
      reporterButton(label,'custom',()=>expr('result',label,0,0,0),shape==='predicate'):makeBlock(block('call',{proc:label}),true));
    count++;
  }
  return count;
}
function spriteRotation(sprite){return sprite.rotation==='all'?sprite.angle*Math.PI/180:0}
function createStageSensors(){
  const context=()=>{
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;
    return canvas.getContext('2d',{willReadFrequently:true});
  };
  let background,mask;
  return {
    colorAt(x,y){
      background??=context();drawScene(background);
      const {data}=background.getImageData(limit(Math.round(x+240),0,479),limit(Math.round(135-y),0,269),1,1);
      return '#'+[data[0],data[1],data[2]].map(n=>n.toString(16).padStart(2,'0')).join('');
    },
    touchColor(sprite,color){
      if(!sprite.visible||!/^#[0-9a-f]{6}$/i.test(color))return false;
      background??=context();mask??=context();
      const target=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
      const point=stagePoint(sprite),h=76*stageSize(sprite)/100,x=240+point.x,y=135-point.y-h/2,r=h*1.15;
      const left=limit(Math.floor(x-r),0,479),top=limit(Math.floor(y-r),0,269);
      const width=limit(Math.ceil(x+r)-left,1,480-left),height=limit(Math.ceil(y+r)-top,1,270-top);
      mask.clearRect(left,top,width,height);drawActor(mask,sprite);drawScene(background,sprite);
      const under=background.getImageData(left,top,width,height).data,over=mask.getImageData(left,top,width,height).data;
      for(let i=0;i<over.length;i+=4){
        if(over[i+3]>=40&&Math.abs(under[i]-target[0])<=6&&Math.abs(under[i+1]-target[1])<=6&&Math.abs(under[i+2]-target[2])<=6)return true;
      }
      return false;
    }
  };
}
function wardrobeDialog(sprite){
  const body=dialog('Костюмы · '+sprite.name);
  const selected=new Set(sprite.wardrobe||[sprite.asset]);
  const list=document.createElement('div');list.className='wardrobe';
  const costumeAssets=['characters','props'].flatMap(kind=>assets(kind,p.customAssets));
  for(const costume of costumeAssets){
    const row=document.createElement('label');row.className='costume-choice';
    const control=formInput(selected.has(costume.id),'checkbox');
    control.disabled=costume.id===sprite.asset;
    control.onchange=()=>{if(control.checked)selected.add(costume.id);else selected.delete(costume.id)};
    row.append(control,thumbnail(costume.id,'sprite',50,46),document.createTextNode(costume.name));list.append(row);
  }
  body.append(list,actionButton('Сохранить',()=>{before();sprite.wardrobe=[...selected];$('dialog').close();changed()},'primary','check'));
}
function runtimeDrawing(){
  const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;
  const pen=canvas.getContext('2d');
  return {
    canvas,
    line(sprite,x,y){
      pen.beginPath();pen.moveTo(x+240,135-y);pen.lineTo(sprite.x+240,135-sprite.y);
      pen.lineCap='round';pen.lineWidth=sprite.penWidth;pen.strokeStyle=sprite.penColor;pen.stroke();
    },
    stamp(sprite){drawActor(pen,sprite)},
    reset(){pen.clearRect(0,0,480,270)}
  };
}
const askQueue=[];
function displayQuestion(){
  const next=askQueue[0],form=$('stageQuestion');
  form.hidden=!next;
  if(!next)return;
  $('questionText').textContent=next.question;
  $('stageAnswer').value='';$('stageAnswer').focus({preventScroll:true});
}
function askOnStage(question,signal){
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(new DOMException('','AbortError'));return}
    const remove=()=>{
      const first=askQueue[0]===request;
      askQueue.splice(askQueue.indexOf(request),1);
      signal.removeEventListener('abort',cancel);
      if(first)displayQuestion();
    };
    const cancel=()=>{remove();reject(new DOMException('','AbortError'))};
    const request={question:question.slice(0,400),answer:value=>{remove();resolve(value)}};
    signal.addEventListener('abort',cancel,{once:true});
    askQueue.push(request);
    if(askQueue.length===1)displayQuestion();
  });
}
function wireRuntimeTools(){
  $('customManager').onclick=createProcedure;
  $('pauseRun').onclick=()=>runtime.setPaused(!runtime.paused);
  $('stepRun').onclick=()=>{
    if(!runtime.active)runtime.start(p,true);
    else if(!runtime.paused)runtime.setPaused(true);
    runtime.step();
  };
  $('stageQuestion').onsubmit=e=>{
    e.preventDefault();askQueue[0]?.answer($('stageAnswer').value.slice(0,1000));
    if(!askQueue.length)$(nativeWorld()?'worldCanvas':'stage').focus({preventScroll:true});
  };
  $('stage').addEventListener('pointerup',()=>{runtime.mouse.down=false});
  $('stage').addEventListener('pointercancel',()=>{runtime.mouse.down=false});
  window.addEventListener('pointerup',()=>{runtime.mouse.down=false});
  window.addEventListener('blur',()=>{runtime.mouse.down=false});
}

