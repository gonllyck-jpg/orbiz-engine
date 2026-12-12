'use strict';
let chosen=new Set(),selectionAnchor=null,selectMode=false,blockClipboard=[],selectionOwner=null,tourStep=-1;
function actionButton(label,action,style='outline',glyph){
 const b=document.createElement('button');b.className=style;b.textContent=label;if(glyph)b.insertAdjacentHTML('afterbegin',icon(glyph));b.onclick=action;return b;
}
function iconButton(label,glyph,action){const b=actionButton('',action,'icon',glyph);b.title=label;b.setAttribute('aria-label',label);return b}
function note(body,message){const el=document.createElement('p');el.className='dialog-hint';el.textContent=message;body.append(el)}
function fieldRow(body,label,el){const row=document.createElement('label');row.className='field-row';const caption=document.createElement('span');caption.textContent=label;row.append(caption,el);body.append(row);return el}
function formInput(value,type='text',low,high){const el=document.createElement('input');el.type=type;if(type==='checkbox')el.checked=!!value;else el.value=value;if(low!==undefined)el.min=low;if(high!==undefined)el.max=high;return el}
function selectField(items,value){const el=document.createElement('select');for(const [v,label] of Object.entries(items))el.add(new Option(label,v));el.value=value;return el}
function visitBlocks(list,callback){for(const b of list){callback(b);for(const children of childLists(b))visitBlocks(children,callback)}}
function allBlocks(callback){for(const s of [p,...p.scenes].flatMap(scene=>scene.sprites))for(const list of s.scripts)visitBlocks(list,callback)}
function ensureVariable(name){if(!activeVariableNames().includes(name))p.variables.push({name,value:0,watch:false})}
function initBlockData(b){if(b.params.name){b.params.name=b.params.name.trim()||'счёт';ensureVariable(b.params.name)}for(const name of Object.values(b.refs||{}))ensureVariable(name);for(const children of childLists(b))children.forEach(initBlockData)}
function visitExpressions(expr,callback){
 callback(expr);
 for(const inner of expr.args||[])visitExpressions(inner,callback);
}
function renameProcedureReferences(oldName,newName){
 const names=new Map([[oldName,newName]]);
 for(const sprite of p.sprites)for(const list of sprite.scripts)visitBlocks(list,b=>rewriteProcedureReferences(b,names));
}
function rewriteProcedureReferences(b,names){
  if(b.type==='call'&&names.has(b.params.proc))b.params.proc=names.get(b.params.proc);
  if(['invoke','launch','tell'].includes(b.type)&&names.has(b.params.procedure))b.params.procedure=names.get(b.params.procedure);
  for(const expr of Object.values(b.expr||{}))visitExpressions(expr,node=>{
    if(['result','procedure','evaluate','map','filter','fold'].includes(node.op)&&names.has(node.args[0].value))node.args[0].value=names.get(node.args[0].value);
    if(node.op==='askActor'&&names.has(node.args[1].value))node.args[1].value=names.get(node.args[1].value);
  });
}
function uniqueCopiedProcedures(lists){
 const available=new Set(procedures().map(({head})=>head.params.label.toLowerCase()));
 const names=new Map();
 for(const list of lists){
  if(list[0]?.type!=='define')continue;
  const head=list[0],source=head.params.label;
  let label=source,n=2;
  while(available.has(label.toLowerCase()))label=source.slice(0,90)+' '+n++;
  head.params.label=label;available.add(label.toLowerCase());
  if(source!==label)names.set(source,label);
 }
 if(names.size)for(const list of lists)visitBlocks(list,b=>rewriteProcedureReferences(b,names));
}
function variablesDialog(){
 const body=dialog('Переменные');
 const current=actor();
 for(const [sprite,variables] of [[null,p.variables],...(current?[[current,current.variables||[]]]:[])]){
  const heading=document.createElement('h3');heading.textContent=sprite?'Для «'+sprite.name+'»':'Для всех спрайтов';body.append(heading);
  for(const variable of variables){
   const row=document.createElement('div');row.className='var-row';
   const name=document.createElement('b');name.textContent=variable.name;
   const output=document.createElement('output');
   const values=sprite?runtime.actors.find(a=>a.id===sprite.id)?.locals:runtime.variables;
   output.textContent=valueText(values?.get(variable.name)??variable.value);
   row.append(name,output,iconButton('Вынести «'+variable.name+'» на скрипты','blocks',()=>{$('dialog').close();placeVariable(variable.name)}),
    iconButton('Изменить '+variable.name,'pencil',()=>variableForm(variable,sprite)),
    iconButton('Удалить '+variable.name,'trash',()=>deleteVariable(variable,sprite)));
   body.append(row);
  }
  body.append(actionButton(sprite?'Новая для спрайта':'Новая для проекта',()=>variableForm(null,sprite),'outline','plus'));
 }
}
function variableForm(variable,sprite){
 const body=dialog(variable?'Свойства переменной':'Новая переменная');
 const list=sprite?(sprite.variables??=[]):p.variables;
 const name=fieldRow(body,'Имя',formInput(variable?.name??''));name.maxLength=100;
 const val=fieldRow(body,'Начальное значение',formInput(variable?JSON.stringify(variable.value):'0'));val.maxLength=10000;
 val.placeholder='Число, текст, истина или [1,2,3]';
 const watch=fieldRow(body,'Показать на сцене',formInput(variable?.watch??true,'checkbox'));
 const error=document.createElement('p');error.className='form-error';body.append(error);
 const save=()=>{
  const n=name.value.trim();
  if(!n||list.some(item=>item!==variable&&item.name===n)){error.textContent='Укажите уникальное имя';return}
  const value=literal(val.value);before();
  if(variable){
   const old=variable.name;
   for(const s of sprite?[sprite]:p.sprites){
    if(!sprite&&s.variables?.some(v=>v.name===old))continue;
    for(const script of s.scripts)visitBlocks(script,b=>{
     if(b.params.name===old)b.params.name=n;
     for(const key of Object.keys(b.refs||{}))if(b.refs[key]===old)b.refs[key]=n;
     for(const expr of Object.values(b.expr||{}))visitExpressions(expr,node=>{
      if(node.op==='variable'&&node.args[0].value===old)node.args[0].value=n;
     });
    });
   }
   Object.assign(variable,{name:n,value,watch:watch.checked});
  }else list.push({name:n,value,watch:watch.checked});
  changed();variablesDialog();
 };
 body.append(actionButton('Сохранить',save,'primary'));
 name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save()}};
 name.focus();
}
function deleteVariable(variable,sprite){
 confirmAction('Удалить «'+variable.name+'»?','Если блок снова запишет значение под этим именем, переменная появится при запуске.',()=>{
  before();
  if(sprite)sprite.variables=sprite.variables.filter(v=>v!==variable);
  else p.variables=p.variables.filter(v=>v!==variable);
  changed();variablesDialog();
 });
}
function propertiesDialog(){const s=actor();if(!s){toast('Выберите объект');return}const body=dialog('Свойства объекта');const inputs={};
 note(body,'Стартовый размер применяется при запуске. Блоки меняют размер только во время выполнения.');
 const live=runtime.actors.find(a=>a.id===s.id);if(live&&live.size!==s.size)body.append(actionButton('Сохранить текущий размер как стартовый',()=>{before();s.size=live.size;$('dialog').close();changed()}));
 inputs.name=fieldRow(body,'Имя',formInput(s.name));inputs.name.maxLength=30;
 for(const [k,label,l,h] of [['x','Позиция X',-240,240],['y','Позиция Y',-135,135],['size','Стартовый размер, %',10,250],['angle','Поворот, °',-360,360],['opacity','Непрозрачность, %',0,100],['tempo','Темп анимации, %',10,300]])inputs[k]=fieldRow(body,label,formInput(s[k],'number',l,h));
 inputs.asset=fieldRow(body,'Костюм',selectField(costumeOptions(),s.asset));inputs.rotation=fieldRow(body,'Стиль поворота',selectField(definitions.rotateStyle[2].options,s.rotation));inputs.pose=fieldRow(body,'Анимация',selectField(poses,s.pose));inputs.visible=fieldRow(body,'Виден на сцене',formInput(s.visible,'checkbox'));
 body.append(actionButton('Применить',()=>{for(const inp of Object.values(inputs))if(!inp.checkValidity()){inp.reportValidity();return}before();for(const [k,inp] of Object.entries(inputs)){s[k]=inp.type==='checkbox'?inp.checked:inp.type==='number'?limit(Number(inp.value),+inp.min,+inp.max):inp.value.trim()||s[k]}s.wardrobe=[...new Set([s.asset,...s.wardrobe])];$('dialog').close();changed()},'primary'));
}
function removeAsset(asset,kind){const desc=kind==='backgrounds'?'Фон исчезнет из библиотеки этого проекта. Сцена и блоки, использующие этот фон, переключатся на «Без фона».':'Ассет исчезнет из библиотеки этого проекта. Копии, уже добавленные на сцену, сохранятся.';
 confirmAction('Удалить «'+asset.name+'»?',desc+' Действие можно отменить.',()=>{before();if(!p.removedAssets.includes(asset.id))p.removedAssets.push(asset.id);if(kind==='backgrounds'){for(const scene of [p,...p.scenes])if(scene.background===asset.id)scene.background='none';allBlocks(b=>{if(b.type==='backdrop'&&b.params.bg===asset.id)b.params.bg='none'})}changed()})
}
function manageLibrary(){const body=dialog('Управление библиотекой');note(body,'Настройки действуют в текущем проекте. Выберите раздел в библиотеке, чтобы управлять его содержимым.');for(const v of assets(libraryTab,p.customAssets)){const row=document.createElement('div');row.className='asset-manage';const label=document.createElement('span');label.textContent=v.name;row.append(label);if(p.removedAssets.includes(v.id)){row.append(actionButton('Восстановить',()=>{before();p.removedAssets=p.removedAssets.filter(id=>id!==v.id);changed();manageLibrary()},'outline'))}else row.append(iconButton('Удалить '+v.name,'trash',()=>removeAsset(v,libraryTab)));body.append(row)}}
function cloneBlock(b){const next=block(b.type,{...b.params},(b.body||[]).map(cloneBlock));if(b.otherwise)next.otherwise=b.otherwise.map(cloneBlock);if(b.refs)next.refs={...b.refs};if(b.expr)next.expr=structuredClone(b.expr);return next}
function selectBlock(b,e,node=e.currentTarget){if(e.target.closest('input,select,button'))return;const loc=locate(b.id);if(!loc)return;activeStack=node.closest('.script-stack')?.dataset.stack||null;
 if(e.shiftKey&&selectionAnchor){const prev=locate(selectionAnchor);if(prev?.list===loc.list){chosen.clear();for(const item of loc.list.slice(Math.min(prev.i,loc.i),Math.max(prev.i,loc.i)+1))chosen.add(item.id)}else chosen.add(b.id)}
 else if(selectMode||e.ctrlKey||e.metaKey){if(chosen.has(b.id))chosen.delete(b.id);else chosen.add(b.id);selectionAnchor=b.id}
 else{chosen.clear();chosen.add(b.id);selectionAnchor=b.id}syncSelection()
}
function syncSelection(){
 if(selectionOwner!==selected){chosen.clear();selectionAnchor=null;selectionOwner=selected}
 const nodes=[...$('scripts').querySelectorAll('[data-id]')],ids=new Set(nodes.map(el=>el.dataset.id));chosen=new Set([...chosen].filter(id=>ids.has(id)));for(const el of nodes)el.classList.toggle('chosen',chosen.has(el.dataset.id));
 const bar=$('selectionbar');bar.replaceChildren();bar.hidden=!chosen.size&&!blockClipboard.length;if(bar.hidden)return;const label=document.createElement('span');label.textContent=chosen.size?'Выбрано: '+chosen.size:'Буфер блоков';bar.append(label);
 if(chosen.size){bar.append(iconButton('Копировать выделение','copy',copySelection),iconButton('Дублировать выделение','layers',duplicateSelection),iconButton('Удалить выделение','trash',deleteSelection));if(chosen.size===1){const loc=locate([...chosen][0]);bar.append(iconButton('Действия и параметры','sliders',()=>blockMenu(loc.b)))}}
 if(blockClipboard.length)bar.append(iconButton('Вставить блоки','plus',pasteSelection));bar.append(iconButton('Снять выделение','close',()=>{chosen.clear();bar.hidden=true;for(const el of nodes)el.classList.remove('chosen')}));
}
function copySelection(){const data=captureSelection();if(data.length){blockClipboard=data;syncSelection();toast('Блоки скопированы')}}
function pref(key,fallback){try{return localStorage.getItem('orbiz-'+key)??fallback}catch{return fallback}}
function preference(key,value){try{localStorage.setItem('orbiz-'+key,value)}catch{}}
let tourProject,tourMode,tourTimer,tourBaseline,tourSelection;
document.addEventListener('click',e=>{if(tourStep===0&&tourMode==='2d'&&e.target.closest('.sprite-tile,.asset-card'))tourSelection=true});
function tourStepsFor(mode){return mode==='3d'?[
 ['Откройте вкладку «Сцена».','#worldSceneTab',()=>document.body.dataset.worldTab==='scene'],
 ['Нажмите «+ Объект» и добавьте цилиндр.','#worldAdd',()=>tourShape('cylinder')],
 ['В свойствах цилиндра измените стартовый масштаб Y и нажмите «Применить».','#worldProps',()=>tourShape('cylinder')?.world.scale[1]!==1&&tourShape('cylinder')],
 ['Добавьте сферу. Сохраните X/Z ствола и поднимите Y.','#worldAdd',()=>{
  const stem=tourShape('cylinder');return stem&&p.sprites.some(a=>a.world?.shape==='sphere'&&!tourBaseline.has(a.id)&&a.x===stem.x&&a.modelDepth===stem.modelDepth&&a.y>stem.y)
 }],
 ['Во вкладке «Блоки» соедините «При запуске», блоки игрока, «Прыжок» и «Камера объекта».','#worldBlocksTab',()=>p.sprites.some(a=>a.scripts.some(l=>l[0].type==='start'&&['playerCreate','playerWalk','playerJump','viewMode'].every(type=>l.some(b=>b.type===type))))],
 ['Нажмите «Пуск». Пройдитесь с WASD и прыгните на Space.','#run',()=>runtime.active&&runtime.keys.has(' ')]
 ]:[
 ['Выберите спрайт или добавьте его из библиотеки.','#spriteStrip',()=>tourSelection&&!!actor()],
 ['В разделе «События» перетащите «При запуске» на пустое место в скриптах.','.palette-panel',()=>tourStack()],
 ['Перетащите блок движения под «При запуске».','#workspace',()=>tourStack()?.some(b=>definitions[b.type][0]==='motion')],
 ['Измените стартовый размер под списком спрайтов.','#inspector [data-prop=size]',()=>actor()&&actor().size!==tourBaseline.get(actor().id)],
 ['Нажмите «Пуск» и проверьте, как выполняется скрипт.','#run',()=>runtime.active]
 ]}
function tourShape(shape){return p.sprites.find(a=>a.world?.shape===shape&&!tourBaseline.has(a.id))}
function tourStack(){return actor()?.scripts.find(l=>l[0]?.type==='start'&&!tourBaseline.has(l[0].id))}
function showTour(step){
 clearTimeout(tourTimer);document.querySelectorAll('.tour-target').forEach(el=>el.classList.remove('tour-target'));const host=$('tour');
 if(step===0){tourSelection=false;tourProject=p.id;tourMode=nativeWorld()?'3d':'2d';tourBaseline=new Map(p.sprites.flatMap(a=>[[a.id,a.size],...a.scripts.map(l=>[l[0].id,0])]))}
 const steps=tourStepsFor(tourMode);tourStep=step;host.replaceChildren();
 if(step<0){host.hidden=true;preference('tour','done');return}
 host.hidden=false;
 if(step>=steps.length){note(host,'Урок завершён');host.append(actionButton('Повторить',()=>showTour(0)),actionButton('Закрыть',()=>showTour(-1)));return}
 if(tourMode==='2d'&&step===3&&actor()&&!tourBaseline.has(actor().id))tourBaseline.set(actor().id,actor().size);
 const [instruction,target,done]=steps[step];note(host,instruction);
 const actions=document.createElement('div');actions.className='tour-actions';
 if(step>0)actions.append(actionButton('Назад',()=>showTour(step-1),'quiet'));
 actions.append(actionButton('Пропустить',()=>showTour(-1),'quiet'));host.append(actions);
 function poll(){
  if(p.id!==tourProject){showTour(-1);return}
  document.querySelector(target)?.classList.add('tour-target');
  if(done()){tourTimer=setTimeout(()=>showTour(step+1),450);return}
  tourTimer=setTimeout(poll,120);
 }
 tourTimer=setTimeout(poll,400);
}
function listProjects(){
 const body=dialog('Мои проекты');for(const q of Object.values(saved)){const row=document.createElement('div');row.className='asset-manage';row.append(actionButton(q.title+(q.id===p.id?' · открыт':''),()=>{try{const next=validated(q);next.id=q.id;$('dialog').close();openProject(next)}catch{toast('Не удалось открыть проект')}},'menu-item','folder'),iconButton('Удалить проект '+q.title,'trash',()=>confirmAction('Удалить проект «'+q.title+'»?','Сохранённая копия будет удалена из этого браузера. Файл можно заранее скачать через меню «Файл».',()=>{removedProjects.add(q.id);delete saved[q.id];if(q.id===p.id){const other=Object.values(saved)[0];if(other){const next=validated(other);next.id=other.id;openProject(next)}else openProject(project(false))}else persist();listProjects()})));body.append(row)}body.append(actionButton('Создать проект',chooseProjectMode,'primary','plus'))
}


function projectDependencies(source){
 const ids=new Set(),actors=[source,...source.scenes].flatMap(scene=>{ids.add(scene.background);return scene.sprites});
 let dynamicMedia=false;
 const media=[...source.customAssets,...source.sounds];
 const values=[];
 for(const a of actors){ids.add(a.asset);for(const id of a.wardrobe||[])ids.add(id);values.push(a.variables);
  for(const list of a.scripts)visitBlocks(list,b=>{
   if(['nextBackdrop','wearValue','playSoundValue'].includes(b.type)||b.expr&&JSON.stringify(b.expr).match(/costumeNamed|soundValue/))dynamicMedia=true;
   values.push(b.params,b.expr);
  });
 }
 for(const scene of [source,...source.scenes])values.push(scene.variables);
 const literals=new Set();function visit(value){if(typeof value==='string')literals.add(value);else if(value&&typeof value==='object')for(const v of Object.values(value))visit(v)}
 for(const value of values)visit(value);
 for(const entry of media)if(dynamicMedia||literals.has(entry.id)||literals.has(entry.name))ids.add(entry.id);
 for(const kind of ['backgrounds','props','characters'])for(const asset of assets(kind))if(literals.has(asset.id))ids.add(asset.id);
 return ids;
}
function trimProjectMedia(source){
 const used=projectDependencies(source);
 source.customAssets=source.customAssets.filter(a=>used.has(a.id));
 source.sounds=source.sounds.filter(a=>used.has(a.id));
 return source;
}
function cleanProjectMedia(){
 const used=projectDependencies(p),unused=[...p.customAssets,...p.sounds].filter(a=>!used.has(a.id));
 const body=dialog('Очистить неиспользуемое в проекте');
 if(!unused.length){note(body,'В текущем проекте нет неиспользуемых файлов.');return}
 const list=document.createElement('ul');for(const asset of unused){const li=document.createElement('li');li.textContent=asset.name;list.append(li)}body.append(list);
 note(body,'Файлы из списка будут удалены из этой копии проекта. Ctrl+Z отменяет очистку.');
 body.append(actionButton('Отмена',()=>$('dialog').close()),actionButton('Очистить',()=>{before();trimProjectMedia(p);$('dialog').close();changed()},'primary'));
}
