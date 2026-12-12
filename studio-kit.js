'use strict';
// Unit sizes are metres. Kits are ordinary editable Orbiz objects.
const sceneKits=(()=>{
 const box=(label,x,y,z,w,h,d,color,shape='box')=>[shape,label,x,y,z,[w,h,d],color];
 const wood='#b77848',teal='#26877f',dark='#394c65',light='#e8cc94',stone='#889ab2';
 const sides=fn=>[-1,1].flatMap(fn);
 return {
  'Лестница':Array.from({length:6},(_,i)=>box('Ступень '+(i+1),0,.1*(i+1),1.25-i*.5,2,.2*(i+1),.5,i%2?stone:'#a5b7cc')),
  'Арка':[...sides(k=>[box('Стойка',k*1.8,1.5,0,.5,3,.65,teal),box('Основание',k*1.8,.22,0,.75,.44,.9,dark)]),box('Балка',0,3.23,0,4.4,.46,.8,light)],
  'Ограда':[...sides(k=>[box('Столб',k*1.45,.65,0,.2,1.3,.24,wood),box('Колпак',k*1.45,1.34,0,.26,.08,.28,light),box('Перекладина',0,.73+k*.26,0,2.7,.2,.13,wood)])],
  'Мост':[box('Настил',0,.13,0,3,.26,6,wood),...sides(k=>[box('Поручень',k*1.4,1.24,0,.16,.15,6,dark),...[-2.8,0,2.8].map(z=>box('Опора',k*1.4,.7,z,.14,.95,.14,teal))])],
  'Скамейка':[box('Сиденье',0,.51,0,2.4,.14,.7,wood),box('Спинка',0,.9,-.3,2.4,.55,.13,wood),...sides(k=>[box('Ножка',k*.86,.22,0,.18,.44,.64,dark)])],
  'Фонарь':[box('Цоколь',0,.2,0,.55,.4,.55,dark,'cylinder'),box('Стойка',0,1.55,0,.16,2.4,.16,dark,'cylinder'),box('Плафон',0,3,0,.62,.56,.62,'#ffc864','sphere'),box('Крышка',0,3.3,0,.74,.1,.74,teal,'cylinder')],
  'Сосна':[box('Ствол',0,.7,0,.42,1.4,.42,wood,'cylinder'),...Array.from({length:3},(_,i)=>box('Крона',0,1.65+i*.73,0,2.2-i*.54,1.6,2.2-i*.54,['#166258','#259272','#57ba88'][i],'sphere'))],
  'Стол':[box('Столешница',0,.82,0,2,.12,1,wood),...sides(k=>sides(j=>[box('Ножка',k*.84,.38,j*.36,.12,.76,.12,dark)]))],
  'Стул':[box('Сиденье',0,.46,0,.52,.08,.54,teal),box('Спинка',0,.73,-.24,.52,.48,.08,teal),...sides(k=>sides(j=>[box('Ножка',k*.2,.21,j*.2,.07,.42,.07,wood)]))],
  'Ворота':[...sides(k=>[box('Опора',k*2,1.8,0,.42,3.6,.5,dark),box('Фундамент',k*2,.24,0,.7,.48,.7,stone)]),box('Верхняя балка',0,3.6,0,5,.3,.65,teal),box('Карниз',0,3.82,0,5.4,.15,.82,light)],
  'Оконная стена':[...sides(k=>[box('Простенок',k*1.5,1.5,0,1,3,.32,light)]),box('Низ стены',0,.5,0,2,1,.32,light),box('Верх стены',0,2.7,0,2,.6,.32,light),box('Подоконник',0,1,0,2.2,.09,.55,wood)],
  'Дверная стена':[...sides(k=>[box('Стена',k*1.35,1.5,0,1.3,3,.32,light)]),box('Перемычка',0,2.7,0,1.4,.6,.32,light)],
  'Клумба':[box('Земля',0,.15,0,2,.3,.8,wood),...sides(k=>[box('Бордюр',0,.2,k*.45,2.2,.4,.1,stone),box('Торец',k*1.05,.2,0,.1,.4,.8,stone)]),...[-.64,0,.64].map((x,i)=>box('Куст',x,.48,0,.68,.56,.64,['#33896e','#78ad51','#36816b'][i],'sphere'))],
  'Указатель':[box('Стойка',0,1,0,.14,2,.14,wood),box('Щит',0,1.68,.12,1.6,.55,.1,teal),box('Полоса',0,1.68,.18,1.25,.07,.02,light)],
  'Тумба':[box('Корпус',0,.45,0,1,.9,.6,wood),box('Крышка',0,.95,0,1.1,.1,.7,light),...sides(k=>[box('Ящик',0,.45+k*.21,.92*.35,.92,.37,.06,light),box('Ручка',0,.45+k*.21,.39,.27,.055,.08,dark)])],
  'Колонна':[box('База',0,.16,0,1.15,.32,1.15,stone),box('Колонна',0,1.64,0,.78,2.64,.78,'#cfdae4','cylinder'),box('Капитель',0,3.12,0,1.15,.32,1.15,stone)]
 }
})();
function kitPreview(items){
 const c=document.createElement('canvas');c.width=240;c.height=144;c.setAttribute('aria-hidden','true');
 const g=c.getContext('2d'),faces=[];
 const point=(x,y,z)=>[(x-z)*.85,(x+z)*.4-y];
 for(const [shape,,x,y,z,[w,h,d],color] of items){
  const vertices=[];
  for(let i=0;i<8;i++)vertices.push(point(x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2));
  if(shape==='sphere'){faces.push({color,depth:x+z+y,vertices,ellipse:true});continue}
  for(const [idx,shade] of [[[1,3,7,5],-.25],[[4,5,7,6],0],[[2,3,7,6],.24]]){
   faces.push({vertices:idx.map(i=>vertices[i]),depth:x+z+y,shade,color})
  }
 }
 const pts=faces.flatMap(f=>f.vertices),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
 const scale=Math.min(192/w,125/h);g.translate(120,72);g.scale(scale,scale);g.translate(-Math.min(...xs)-w/2,-Math.min(...ys)-h/2);
 for(const {vertices:v,color,shade,ellipse} of faces.sort((a,b)=>a.depth-b.depth)){
  g.beginPath();
  if(ellipse){const [x,y]=v[0],r=Math.abs(v[1][0]-x)*.6;g.ellipse(x,(v[7][1]+y)/2,r,Math.abs(y-v[2][1])/2,0,0,Math.PI*2)}
  else{for(const pt of v)g.lineTo(...pt);g.closePath()}
  g.fillStyle=color;g.fill();if(shade){g.fillStyle=shade>0?'#ffffff44':'#071c3955';g.fill()}
 }
 return c
}
function kitMenu(){
 if(runtime.active)return toast('Сначала остановите игру');
 const body=dialog('Конструктор сцены'),grid=document.createElement('div');grid.className='kit-grid';
 note(body,'Группа появится на свободном месте рядом с центром обзора. Каждую деталь можно изменять отдельно.');
 for(const [name,items] of Object.entries(sceneKits)){
  const btn=actionButton(name,()=>placeKit(name),'kit-card');btn.prepend(kitPreview(items));
  const size=document.createElement('small');size.textContent=items.length+' дет.';btn.append(size);grid.append(btn)
 }
 body.append(grid,actionButton('Открыть пример «Парк у реки»',()=>{$('dialog').close();openProject(kitPark())},'outline'))
}
function kitChildren(name,group){
 return sceneKits[name].map(args=>{const a=primitive(...args);a.world.parent=group.id;
  if(a.name==='Плафон'){a.world.body='off';a.scripts=[[block('start'),block('lightSource',{kind:'point',color:'#ffd391',n:12,radius:8}),block('glow3')]]}
  return a
 });
}
function placeKit(name){
 const parts=sceneKits[name];if(!parts||runtime.active||!nativeWorld())return;
 if(p.sprites.length+parts.length+1>100)return toast('Не хватает места. На сцене максимум 100 объектов.');
 const view=editorView();if(!view)return toast('Для конструкций нужен WebGL 2');
 const target=view.orbit.target;
 const coord=n=>Math.round((n||0)*2)/2;
 const half=axis=>Math.max(...parts.map(a=>Math.abs(a[axis+2])+a[5][axis]/2));
 const site=view.kitSite(coord(target.x),coord(target.z),half(0),half(2));
 if(!site)return toast('Нет свободного места. Переместите камеру.');
 const group=primitive('group',name,site[0],0,site[1],[1,1,1],'#729eae');
 group.world.body='off';
 const children=kitChildren(name,group);
 before();p.sprites.push(group,...children);pickedWorld.clear();selected=group.id;activeStack=null;$('dialog').close();changed();
 focusKit()
}
function editorView(){
 if(!nativeWorld()||runtime.active)return;
 const view=ensureWorld();if(!view)return;
 view.sync(runtime.actors,p.customAssets);return view
}
function focusKit(direction){
 const view=editorView();if(!view)return;
 const ids=activeWorldSelection().map(a=>a.id);
 if(!view.frameObjects(ids.length?ids:p.sprites.map(a=>a.id),direction))return toast('Выберите объект в сцене');
 $('worldCanvas').focus({preventScroll:true})
}
function floorKit(){
 const view=editorView();if(!view)return;
 const roots=topWorldSelection(activeWorldSelection()),skip=new Set(roots.map(a=>a.id));
 for(let pass=0;pass<p.sprites.length;pass++){
  const n=skip.size;for(const a of p.sprites)if(skip.has(a.world?.parent))skip.add(a.id);if(skip.size===n)break
 }
 const edits=roots.map(a=>[a,view.floorPosition(a.id,skip)]).filter(([,v])=>v);
 if(!edits.length)return toast('Под объектом нет поверхности');
 before();for(const [a,pt] of edits)[a.x,a.y,a.modelDepth]=pt.map(n=>n*12);
 changed()
}
const kitGrid={enabled:pref('kit-snap','off')==='on',local:pref('kit-space','world')==='local',step:+pref('kit-step','0.5')||.5,angle:+pref('kit-angle','15')||15,scale:+pref('kit-scale','0.25')||.25};
function kitSnap(){
 const g=worldView?.gizmo,s=kitGrid;
 if(g){
  worldView.hideGuides=pref('kit-guides','on')==='off';
  g.setSpace(s.local?'local':'world');g.setTranslationSnap(s.enabled?s.step:null);
  g.setRotationSnap(s.enabled?s.angle*Math.PI/180:null);g.setScaleSnap(s.enabled?s.scale:null)
 }
 if($('kitSnap')){
  const btn=$('kitSnap');btn.setAttribute('aria-pressed',String(s.enabled));
  btn.textContent=s.enabled?'Шаг '+s.step+' м':'Привязка';btn.title='Привязка · Y. Изменить шаг в меню «Инструменты».';
 }
}
function toggleSnap(){
 kitGrid.enabled=!kitGrid.enabled;preference('kit-snap',kitGrid.enabled?'on':'off');kitSnap()
}
function gridMenu(){
 const body=dialog('Привязка и оси');
 optionsRow(body,'Привязка',{on:'Включена',off:'Выключена'},kitGrid.enabled?'on':'off',()=>toggleSnap());
 optionsRow(body,'Оси манипулятора',{world:'Мировые',local:'Локальные'},kitGrid.local?'local':'world',v=>{
  kitGrid.local=v==='local';preference('kit-space',v);kitSnap()
 });
 for(const [key,name,list,unit] of [['step','Перемещение',[.05,.1,.25,.5,1,2,5],' м'],['angle','Поворот',[1,5,10,15,30,45,90],'°'],['scale','Масштаб',[.05,.1,.25,.5,1],'']]){
  const select=selectField({},'');for(const n of list)select.add(new Option(String(n)+unit,n,false,n===kitGrid[key]));
  select.onchange=()=>{kitGrid[key]=+select.value;preference('kit-'+key,select.value);kitSnap()};
  fieldRow(body,name,select)
 }
 optionsRow(body,'Сетка и оси сцены',{on:'Показать',off:'Скрыть'},pref('kit-guides','on'),value=>{preference('kit-guides',value);kitSnap()});
 note(body,'Y — включить или выключить шаг. Локальные оси поворачиваются вместе с объектом. Масштаб задаётся по его собственным осям.');
 body.append(actionButton('Готово',()=>$('dialog').close(),'primary'))
}
function cameraKit(slot,save){
 const view=editorView();if(!view)return;
 const key='kit-camera-'+p.id+'-'+p.sceneKey+'-'+slot,cam=view.camera;
 if(save){
  const value=JSON.stringify({eye:cam.position.toArray(),look:view.orbit.target.toArray(),zoom:cam.zoom,projection:p.space.projection});
  preference(key,value);toast(pref(key,'')===value?'Ракурс '+slot+' сохранён':'Не удалось сохранить ракурс');return
 }
 try{
  const a=JSON.parse(pref(key,'null'));
  if(!a)return toast('Сначала сохраните ракурс '+slot);
  if(![a.eye,a.look].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||!Number.isFinite(a.zoom)||a.zoom<=0)throw Error();
  view.projection(a.projection);view.camera.position.fromArray(a.eye);view.orbit.target.fromArray(a.look);
  view.camera.zoom=a.zoom;view.camera.updateProjectionMatrix();view.orbit.update();p.space.projection=a.projection;$('worldProjection').value=a.projection;view.ui.savePose(a.eye,a.look)
 }catch{toast('Не удалось прочитать ракурс')}
}
function cameraMenu(){
 const body=dialog('Ракурсы камеры');
 note(body,'Три закладки для этой сцены на этом устройстве. Shift + цифра — сохранить, цифра — вернуться.');
 for(let n=1;n<=3;n++){
  const row=document.createElement('div');row.className='kit-slot';
  const filled=!!pref('kit-camera-'+p.id+'-'+p.sceneKey+'-'+n,'');
  const recall=actionButton('Перейти',()=>{$('dialog').close();cameraKit(n,false)});recall.disabled=!filled;
  row.append('Ракурс '+n,recall,actionButton(filled?'Обновить':'Сохранить',()=>{cameraKit(n,true);cameraMenu()}));body.append(row)
 }
}
function layoutKit(){
 const roots=topWorldSelection(activeWorldSelection()),body=dialog('Выровнять и распределить');
 if(roots.length<2)return note(body,'Выберите несколько объектов в иерархии с Ctrl или Shift.');
 note(body,'Выбрано объектов — '+roots.length+'. Группы перемещаются целиком. Края и центр считаются по общим габаритам в мировых осях.');
 const axis=fieldRow(body,'Ось',selectField({x:'X · ширина',y:'Y · высота',z:'Z · глубина'},'x'));
 const mode=fieldRow(body,'Действие',selectField({min:'По нижней границе (−)',center:'По центру',max:'По верхней границе (+)',gap:'Равные промежутки',step:'Равный шаг центров'},'center'));
 const info=document.createElement('p');info.role='status';body.append(info);
 const apply=actionButton('Применить',()=>{
  const view=editorView();if(!view)return toast('Нужен WebGL 2');
  const rows=roots.map(a=>({a,b:view.layoutBounds(a.id,axis.value)}));
  if(rows.some(r=>!r.b))return toast('Проверьте выделение на пустые группы');
  rows.sort((a,b)=>a.b.center-b.b.center);
  const low=Math.min(...rows.map(r=>r.b.min)),high=Math.max(...rows.map(r=>r.b.max));
  const first=rows[0].b,last=rows.at(-1).b;
  const gap=(last.max-first.min-rows.reduce((s,r)=>s+r.b.width,0))/(rows.length-1);
  if(mode.value==='gap'&&gap< -1e-6)return toast('Раздвиньте крайние объекты — места недостаточно');
  let edge=first.min;
  const edits=rows.map(({a,b},i)=>{
   const delta={min:low-b.min,max:high-b.max,center:(low+high)/2-b.center,
    gap:edge-b.min,step:first.center+i*(last.center-first.center)/(rows.length-1)-b.center}[mode.value];
   edge+=b.width+gap;
   return [a,b.shift(delta),delta]
  }).filter(([, ,delta])=>Math.abs(delta)>1e-7);
  if(!edits.length)return toast('Объекты уже выровнены');
  if(edits.some(([,pos])=>pos.some(n=>!Number.isFinite(n)||Math.abs(n)>10000)))return toast('За пределами сцены');
  before();for(const [a,pos] of edits)[a.x,a.y,a.modelDepth]=pos.map(n=>n*12);
  $('dialog').close();changed()
 },'primary');
 mode.onchange=()=>{
  const distribute=['gap','step'].includes(mode.value);
  apply.disabled=distribute&&roots.length<3;
  info.textContent=apply.disabled?'Нужно минимум три объекта':distribute?'Два крайних центра останутся на месте.':'Ctrl + Z отменит всё перемещение.'
 };mode.onchange();body.append(apply)
}
function arrayMenu(){
 const body=dialog('Ряд копий'),roots=topWorldSelection(activeWorldSelection());
 if(!roots.length)return note(body,'Сначала выберите объект.');
 const copies=fieldRow(body,'Новых копий',formInput(3,'number',1,99));
 const offsets=['X','Y','Z'].map((axis,i)=>fieldRow(body,'Сдвиг по '+axis+', м',formInput(i?0:3,'number',-1000,1000)));
 for(const input of offsets)input.step='any';
 note(body,'Шаг задаётся относительно родителя. Дочерние объекты и скрипты копируются вместе. Одна отмена убирает весь ряд.');
 const info=document.createElement('p');info.role='status';body.append(info);
 const total=worldCopyIds(roots,p.sprites).size,submit=actionButton('Создать ряд',()=>{
  if(submit.disabled)return;
  const source=p.sprites.slice(),step=offsets.map(el=>el.valueAsNumber);
  before();pickedWorld.clear();
  for(let n=1;n<=copies.valueAsNumber;n++){
   const ids=worldCopyIds(roots,source),items=worldCopies(source,ids,new Set(roots.map(a=>a.id)),step.map(d=>n*d));
   p.sprites.push(...items);for(const root of roots)pickedWorld.add(ids.get(root.id))
  }
  selected=[...pickedWorld].at(-1);activeStack=null;$('dialog').close();changed()
 },'primary');
 function check(){
  const n=copies.valueAsNumber,after=p.sprites.length+total*n;
  const outside=roots.some(a=>[a.x,a.y,a.modelDepth||0].some((v,i)=>Math.abs(v/12+n*offsets[i].valueAsNumber)>10000));
  const message=[copies,...offsets].some(el=>!el.value||!el.validity.valid)?'Проверьте числа':!offsets.some(el=>el.valueAsNumber)?'Задайте ненулевой шаг':after>100?'Не хватает места на сцене':outside?'Ряд выходит за пределы сцены':'';
  submit.disabled=!!message;info.textContent=message||'После вставки на сцене будет '+after+' из 100 объектов'
 }
 for(const input of [copies,...offsets])input.oninput=check;body.append(submit);check()
}
function editFlat(kind){
 const a=actor();if(!a)return;
 before();
 if(kind==='front'||kind==='back'){p.sprites.splice(p.sprites.indexOf(a),1);if(kind==='front')p.sprites.push(a);else p.sprites.unshift(a)}
 else if(kind==='center'){a.x=0;a.y=-.38*a.size}
 else if(kind==='floor')a.y=-135;
 else if(kind==='hide')a.visible=!a.visible;
 changed()
}
function kitCommands(){
 if(runtime.active)return toast('Остановите игру, чтобы редактировать сцену');if(playingFile)return;
 const world=nativeWorld(),a=actor(),body=dialog('Инструменты'),q=formInput('','search');
 q.placeholder='Найти команду или объект';q.className='dialog-input';q.setAttribute('aria-label',q.placeholder);
 const list=document.createElement('div');list.className='kit-list';body.append(q,list);
 const groups=[];
 if(world){
  groups.push(['Сборка',[
   ['Готовые конструкции',kitMenu,Object.keys(sceneKits).length+' наборов'],['Выровнять и распределить',layoutKit,'XYZ'],['Парк у реки',()=>openProject(kitPark()),'Пример 3D'],['Добавить объект',shapeMenu],['Привязка и оси',gridMenu,'Y'],
   ...(a?[['Поставить на поверхность',floorKit,'End'],['Ряд копий',arrayMenu],['Дублировать',()=>duplicateWorld(activeWorldSelection()),'Ctrl + D']]:[])
  ]],['Камера',[
   ['Фокус на выделении',()=>focusKit(),'F'],['Ракурсы камеры',cameraMenu,'1 – 3'],
   ['Вид сверху',()=>focusKit([0,1,.0001])],['Вид спереди',()=>focusKit([0,0,1])],['Вид справа',()=>focusKit([1,0,0])],['Изометрический ракурс',()=>focusKit([1,1,1])]
  ]])
 }else if(a)groups.push(['Спрайт · '+a.name,[
  ['По центру сцены',()=>editFlat('center')],['К нижнему краю',()=>editFlat('floor')],['На передний план',()=>editFlat('front')],['На задний план',()=>editFlat('back')],[a.visible?'Скрыть спрайт':'Показать спрайт',()=>editFlat('hide')]
 ]]);
 groups.push(['Проект',[
  ...(a?[['Свойства',world?worldProperties:propertiesDialog]]:[]),['Графика и HUD',graphicsDialog],['Журнал проекта',openJournal],['Скачать .orbiz',download],['Примеры',templatesDialog],...(!world?[['Парк у реки',()=>openProject(kitPark()),'Пример 3D']]:[])
 ]]);
 if(world)groups.push(['Конструкции',Object.keys(sceneKits).map(name=>[name,()=>placeKit(name)])]);
 groups.push(['Объекты сцены',p.sprites.map(obj=>[obj.name,()=>{
  if(world){worldSelect(obj.id,false);focusKit()}
  else{selected=obj.id;activeStack=null;renderSprites();renderScripts()}
 },world?worldShapes[obj.world?.shape]:'2D'])]);
 function fill(){
  const query=q.value.trim().toLocaleLowerCase('ru');list.replaceChildren();
  for(const [heading,commands] of groups){
   const hits=commands.filter(([title,,hint])=>(title+' '+heading+' '+(hint||'')).toLocaleLowerCase('ru').includes(query));
   if(!hits.length)continue;
   const h=document.createElement('h3');h.textContent=heading;list.append(h);
   for(const [title,fn,hint] of hits){
    const btn=actionButton(title,()=>{$('dialog').close();fn()},'kit-entry');
    if(hint){const k=document.createElement('small');k.textContent=hint;btn.append(k)}
    list.append(btn)
   }
  }
  if(!list.childElementCount)note(list,'Ничего не найдено')
 }
 q.oninput=fill;q.onkeydown=e=>{if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();const first=list.querySelector('button');if(e.key==='Enter')first?.click();else first?.focus()}};
 list.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const rows=[...list.querySelectorAll('button')];(rows[rows.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)]||q).focus()}};
 fill();q.focus()
}
function wireKit(){
 if(playingFile)return;
 const button=actionButton('Инструменты',kitCommands,'outline','sliders');button.id='kitCommands';button.title='Инструменты · Ctrl + K';
 $('layoutSettings').before(button);
 const snap=actionButton('Привязка',toggleSnap);snap.id='kitSnap';
 const parts=actionButton('Конструкции',kitMenu);parts.id='kitParts';$('worldAdd').after(parts,snap);
 kitSnap();
 document.addEventListener('keydown',e=>{
  if(runtime.active||$('dialog').open||e.altKey||e.target.closest('input,textarea,select,[contenteditable=true]'))return;
  const mod=e.ctrlKey||e.metaKey;
  if(mod&&e.code==='KeyK'){e.preventDefault();e.stopImmediatePropagation();kitCommands();return}
  if(!nativeWorld()||document.body.dataset.worldTab!=='scene'||worldView?.gizmo.dragging)return;
  const slot=/^Digit[123]$/.test(e.code);
  const fn=mod?e.code==='KeyD'&&actor()?()=>duplicateWorld(activeWorldSelection()):null:
   slot?()=>cameraKit(+e.code.at(-1),e.shiftKey):({KeyF:()=>focusKit(),KeyY:toggleSnap,End:floorKit})[e.code];
  if(fn){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)fn()}
 },true)
}

function kitPark(){
 const hero=walkingPilot();hero.name='Посетитель';hero.modelDepth=8*12;
 hero.scripts[0].push(block('playerSprint'));
 const list=[hero],land=(name,x,y,z,w,h,d,color)=>{
  const a=primitive('box',name,x,y,z,[w,h,d],color);list.push(a);return a
 };
 land('Северный берег',0,-.52,-8,24,1,10,'#77ad8b');
 land('Южный берег',0,-.52,8,24,1,10,'#85bd91');
 land('Река',0,-.62,0,24,.24,6,'#42a8c6');
 for(const k of [-1,1]){
  land('Дорожка',0,-.02,k*8,3,.04,10,'#e1bd87');
  land('Тропа',k*4,-.02,k*6,5,.04,1.6,'#e1bd87')
 }
 function kit(name,x,z,y=0,yaw=0){
  const root=primitive('group',name,x,y,z,[1,1,1],'#729eae');root.world.body='off';root.modelYaw=yaw;list.push(root,...kitChildren(name,root))
 }
 kit('Мост',0,0,-.26);kit('Арка',0,-4.8);kit('Лестница',0,-8);
 land('Смотровая площадка',0,.59,-11,6,1.2,3,'#58778a');
 for(const k of [-1,1]){
  kit('Фонарь',k*2,k*3.6);kit('Ограда',k*3.4,k*3.28);
  kit('Скамейка',k*4.8,k*7.4,0,k>0?180:0);
  kit('Сосна',k*7.1,k*6);kit('Сосна',-k*5.2,k*4.3);
  kit('Колонна',k*2.35,-10.7,1.19)
 }
 return {...makeProject('Парк у реки','none',list),mode:'3d',space:worldSettings({eye:[12,12,16],look:[0,0,0],sky:'#a6d9ef'})}
}
