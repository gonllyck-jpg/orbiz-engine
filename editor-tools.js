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
 inputs.name=fieldRow(body,'Имя',formInput(s.name));inputs.name.maxLength=30;
 for(const [k,label,l,h] of [['x','Позиция X',-240,240],['y','Позиция Y',-135,135],['size','Масштаб, %',10,250],['angle','Поворот, °',-360,360],['opacity','Непрозрачность, %',0,100],['tempo','Темп анимации, %',10,300]])inputs[k]=fieldRow(body,label,formInput(s[k],'number',l,h));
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
const tourSteps=[
 ['Запустите сцену','Нажмите «Пуск». В стартовом проекте герой ходит на WASD и стрелках.','.stage-panel'],
 ['Соберите сценарий','Выберите объект, затем добавляйте блоки щелчком или перетаскивайте их в скрипт.','.palette-panel'],
 ['Выделите команды','Проведите рамку на пустом месте. Перетащите выделение за любой выбранный блок. Правый щелчок открывает команды.','.script-panel'],
 ['Добавьте объекты','Выберите героя, предмет или фон в библиотеке либо загрузите свой файл. Масштаб каждой панели меняется отдельно.','.library-panel']
];
function showTour(step){document.querySelectorAll('.tour-target').forEach(el=>el.classList.remove('tour-target'));const host=$('tour');tourStep=step;host.replaceChildren();host.hidden=step<0||step>=tourSteps.length;if(host.hidden){preference('tour','done');return}const [heading,copy,target]=tourSteps[step];document.querySelector(target).classList.add('tour-target');host.innerHTML='<span class="tour-mark">'+icon('guide')+'</span><div class="tour-copy"><small>БЫСТРЫЙ СТАРТ · '+(step+1)+'/4</small><b>'+heading+'</b><span>'+copy+'</span></div>';const actions=document.createElement('div');actions.className='tour-actions';if(step>0)actions.append(actionButton('Назад',()=>showTour(step-1),'quiet'));actions.append(actionButton('Пропустить',()=>showTour(-1),'quiet'),actionButton(step===3?'Готово':'Далее',()=>showTour(step+1),'outline'));host.append(actions)}
function listProjects(){
 const body=dialog('Мои проекты');for(const q of Object.values(saved)){const row=document.createElement('div');row.className='asset-manage';row.append(actionButton(q.title+(q.id===p.id?' · открыт':''),()=>{try{const next=validated(q);next.id=q.id;$('dialog').close();openProject(next)}catch{toast('Не удалось открыть проект')}},'menu-item','folder'),iconButton('Удалить проект '+q.title,'trash',()=>confirmAction('Удалить проект «'+q.title+'»?','Сохранённая копия будет удалена из этого браузера. Файл можно заранее скачать через меню «Файл».',()=>{delete saved[q.id];if(q.id===p.id){const other=Object.values(saved)[0];if(other){const next=validated(other);next.id=other.id;openProject(next)}else openProject(project(false))}else persist();listProjects()})));body.append(row)}body.append(actionButton('Создать проект',chooseProjectMode,'primary','plus'))
}

