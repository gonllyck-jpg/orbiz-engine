'use strict';
const $=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const art=PixelArt;

const tabs={characters:'Персонажи',backgrounds:'Фоны',props:'Предметы',sounds:'Звуки'};
const saveKey='bloksi-projects-v1';
let saved={},p,selected,category='motion',libraryTab='backgrounds',zoom=1,activeStack=null,drag=null;
let history=[],future=[],toastTimer,artFrame=0,speechState='';
try{const db=JSON.parse(localStorage.getItem(saveKey)||'{}');saved=db.projects||{};if(saved[db.current]){p=validated(saved[db.current]);p.id=db.current}}catch{}
const embeddedProject=$('embeddedProject');
const remotePlayer=new URLSearchParams(location.search).get('play')==='1'&&!embeddedProject;
const playingFile=!!embeddedProject||remotePlayer;
if(playingFile)document.documentElement.dataset.player='true';
if(embeddedProject)p=validated(JSON.parse($('embeddedProject').textContent));
if(p?.title==='Пиксельный мир')p.title=ORBIZ;
p??=project();selected=p.sprites[0]?.id;
const actor=()=>p.sprites.find(v=>v.id===selected);
const strokes=runtimeDrawing(),stageSensors=createStageSensors(),executing=new Map();
let stageNextFrame=false,highlightNextFrame=false,indicatorState='';
function scheduleStageState(){
 if(stageNextFrame)return;
 stageNextFrame=true;requestAnimationFrame(()=>{stageNextFrame=false;renderStageState()});
}
const runtime=new Runtime(scheduleStageState,(id,task)=>{
 if(id)executing.set(task,id);else if(task)executing.delete(task);else executing.clear();
 if(highlightNextFrame)return;
 highlightNextFrame=true;
 requestAnimationFrame(()=>{
  highlightNextFrame=false;
  const active=new Set(executing.values());
  for(const node of blockElements())node.classList.toggle('executing',active.has(node.dataset.id));
 });
},{worldReset:()=>{if(worldView?.playing){worldView.reset(worldSettings(p.space));lastWorldProject=''}},worldCommand:async(type,params,a,body,signal)=>{const view=ensureWorld();if(view&&!signal.aborted)await view.command(type,params,a,body,signal)},line:strokes.line,stamp:strokes.stamp,reset:strokes.reset,ask:askOnStage,scene:switchRuntimeScene,...stageSensors,
 error:msg=>{writeLog(msg,'error');toast(msg,4500)},log:msg=>writeLog(msg)});
function toast(msg,duration=2100){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),duration)}
function snapshot(){return {...structuredClone({...p,customAssets:undefined,sounds:undefined}),customAssets:p.customAssets,sounds:p.sounds}}
function persist(){if(playingFile)return;saved[p.id]=snapshot();storeProjects({current:p.id,projects:saved})}
function before(){history.push(snapshot());if(history.length>60)history.shift();future=[];if(runtime.active)runtime.stop()}
function changed(){if(!actor())selected=p.sprites[0]?.id;runtime.reset(p);render();persist()}
function undoRedo(back){const from=back?history:future,to=back?future:history;if(!from.length)return;to.push(snapshot());p=from.pop();changed()}
function renderStageState(){if(!runtime.background)return;
 const name=assets('backgrounds',p.customAssets).find(v=>v.id===runtime.background)?.name||'Без фона';
 const status=runtime.paused?'Пауза':runtime.active?'Запущено':'Готово';
 const state=name+'\0'+p.background+'\0'+status;
 if(indicatorState!==state){
  indicatorState=state;
  $('clearBg').disabled=p.background==='none';$('bgName').textContent=name;
  $('runState').textContent=status;$('pauseRun').disabled=!runtime.active;
  $('pauseRun').setAttribute('aria-pressed',String(runtime.paused));
  $('pauseRun').ariaLabel=$('pauseRun').title=runtime.paused?'Продолжить':'Пауза';
  $('pauseRun').innerHTML=icon(runtime.paused?'play':'pause');
  $('run').classList.toggle('run-active',runtime.active);$('run').setAttribute('aria-pressed',String(runtime.active));
 }
 const speech=runtime.actors.filter(a=>a.visible&&a.speech).map(a=>{
  const {x,y}=stagePoint(a);
  return '<span class="speech" style="left:'+limit((240+x)/4.8,14,86)+'%;top:'+limit((135-y-76*stageSize(a)/100)/2.7,18,93)+'%">'+esc(a.speech)+'</span>';
 }).join('');
 renderWatchers();
 if(speech!==speechState){$('speechLayer').innerHTML=speech;speechState=speech}
}
function renderWatchers(){
 const names=(p.hudNames||'').split(',').map(s=>s.trim()).filter(Boolean);
 $('gameFrame').dataset.hud=p.hud||'normal';
 const polarHUD=/^user-polar-[01]$/.test(runtime.background);
 const watched=[...runtime.watch.values()].filter(w=>!polarHUD||!["Грузы","Защита","Сигналы","Секунды"].includes(w.name)).filter(w=>!names.length||names.includes(w.name)).map(({name,actorId})=>{
  const sprite=actorId&&runtime.actors.find(s=>s.id===actorId);
  const value=sprite?sprite.locals.get(name):runtime.variables?.get(name);
  const label=sprite?sprite.name+' · '+name:name;
  const text=valueText(value).slice(0,160);
  return '<span class="watch" title="'+esc(label+' = '+text)+'"><span class="watch-name">'+esc(label)+'</span><span class="watch-divider"> = </span><span class="watch-value">'+esc(text)+'</span></span>';
 }).join('');
 if($('watchers').innerHTML!==watched)$('watchers').innerHTML=watched;
}
let lastTick=0;
function drawActor(ctx,a){
 const h=76*stageSize(a)/100,point=stagePoint(a),x=240+point.x,y=135-point.y;
 ctx.save();ctx.globalAlpha=(a.opacity??100)/100;ctx.translate(x,y-h/2);ctx.rotate(spriteRotation(a));
 const facing=a.rotation==='fixed'?1:a.rotation==='flip'&&!a.drive?(Math.cos(a.angle*Math.PI/180)<0?-1:1):a.facing;
 const model=modelFrame(a.asset,a.modelYaw??0,a.modelPitch??0,a.modelRoll??0);
 if(model){ctx.imageSmoothingEnabled=true;ctx.drawImage(model,-h/2,-h/2,h,h)}
 else drawSprite(ctx,a.asset,0,h/2,h,a.pose,Math.floor(artFrame*(a.tempo??100)/100),facing);
 ctx.restore();
}
let sceneGrid;
function drawScene(ctx,excluded){
 ctx.imageSmoothingEnabled=ctx.orbizFilter!=='pixel';ctx.imageSmoothingQuality='high';
 if(runtime.background==='none'){
  if(p.mode==='3d'){
   if(!sceneGrid){
    sceneGrid=document.createElement('canvas');sceneGrid.width=480;sceneGrid.height=270;
    const grid=sceneGrid.getContext('2d'),sky=grid.createLinearGradient(0,0,0,270);
    sky.addColorStop(0,'#131e32');sky.addColorStop(.55,'#263b53');sky.addColorStop(1,'#111b29');
    grid.fillStyle=sky;grid.fillRect(0,0,480,270);
    grid.strokeStyle='#8cc6df38';grid.beginPath();
    for(let i=-5;i<=5;i++){grid.moveTo(240+i*7,123);grid.lineTo(240+i*105,270)}
    for(const y of [125,132,142,156,176,203,237,269]){grid.moveTo(0,y);grid.lineTo(480,y)}
    grid.stroke();
   }
   ctx.drawImage(sceneGrid,0,0);
  }else{ctx.fillStyle='#0a0a0a';ctx.fillRect(0,0,480,270)}
 }
 else drawBackground(ctx,runtime.background,480,270);
 if(runtime.background==='user-beacon-bay'&&runtime.active){
  ctx.save();ctx.fillStyle='#bcf6ff99';
  for(let i=0;i<24;i++)ctx.fillRect((i*71+artFrame*.24)%480,159+i*13%43,6+i%11,1);
  ctx.restore()
 }
 ctx.drawImage(strokes.canvas,0,0);
 const polar=/^user-polar-[0-3]$/.test(runtime.background);
 if(polar)polarOverlay(ctx,Number(runtime.background.at(-1)),runtime,artFrame);
 for(const a of visibleStageActors())if(a!==excluded)drawActor(ctx,a);
}
function drawStage(t){drawDisplay(t)}

function thumbnail(id,kind,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.setAttribute('aria-hidden','true');const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
 if(kind==='backgrounds')drawBackground(x,id,w,h,()=>repaintThumbnail(c,id,kind));else drawSprite(x,id,w/2,h-5,h-10,'idle',0,1,()=>repaintThumbnail(c,id,kind));return c}
function renderSprites(){
 $('spriteCount').textContent=p.sprites.length;$('spriteStrip').replaceChildren();
 for(const s of p.sprites){const b=document.createElement('button');b.className='sprite-tile'+(selected===s.id?' selected':'');b.dataset.sprite=s.id;b.title='Скрипты спрайта '+s.name;b.oncontextmenu=e=>spriteContext(s,e,b);b.append(thumbnail(s.asset,'sprite',54,49),document.createTextNode(s.name));b.onclick=()=>{selected=s.id;activeStack=null;renderVariableNames();renderSprites();renderScripts()};$('spriteStrip').append(b)}
 $('properties').disabled=!actor();
 const add=document.createElement('button');add.className='sprite-add';add.title='Добавить спрайт из библиотеки';add.innerHTML=icon('plus');add.onclick=pickSprite;$('spriteStrip').append(add);
 const s=actor();$('inspector').innerHTML=s?'<label>X <input type="number" aria-label="Координата X" data-prop="x" min="-240" max="240" value="'+s.x+'"></label><label>Y <input type="number" aria-label="Координата Y" data-prop="y" min="-135" max="135" value="'+s.y+'"></label><label title="Стартовый размер объекта">'+icon('size')+'<input type="number" aria-label="Стартовый размер в процентах" data-prop="size" min="10" max="250" value="'+s.size+'">%</label><button class="icon" id="removeSprite" title="Удалить спрайт">'+icon('trash')+'</button>':'Выберите персонажа в библиотеке';
 if(s&&modelAsset(s.asset))$('removeSprite').insertAdjacentHTML('beforebegin','<label title="Потяните модель, чтобы повернуть. Shift + перетаскивание перемещает её.">3D ↔ <input type="number" aria-label="Горизонтальный поворот 3D" data-prop="modelYaw" min="-180" max="180" value="'+(s.modelYaw??0)+'"></label><label>↕ <input type="number" aria-label="Вертикальный поворот 3D" data-prop="modelPitch" min="-90" max="90" value="'+(s.modelPitch??0)+'"></label>');
 if(s&&p.mode==='3d'&&modelAsset(s.asset))$('removeSprite').insertAdjacentHTML('beforebegin','<label>Z <input type="number" aria-label="Глубина Z" data-prop="modelDepth" min="-180" max="180" value="'+(s.modelDepth??0)+'"></label>');
 $('inspector').querySelectorAll('input').forEach(el=>el.onchange=()=>{before();s[el.dataset.prop]=limit(Math.round(Number(el.value)||0),+el.min,+el.max);changed()});
 if(s)$('removeSprite').onclick=()=>removeSprite(s);
}
function usedProjectAssets(){
 const used=projectDependencies(p);for(const asset of p.customAssets)used.add(asset.id);
 for(const scene of [p,...p.scenes]){
  used.add(scene.background);
  for(const sprite of scene.sprites)for(const id of [sprite.asset,...sprite.wardrobe])used.add(id);
 }
 return used;
}
function renderLibrary(){const bar=$('libraryTabs');bar.innerHTML='';if(nativeWorld()&&!['characters','sounds'].includes(libraryTab))libraryTab='characters';for(const [key,label] of (nativeWorld()?[['characters','3D-модели'],['sounds','Звуки']]:Object.entries(tabs))){const b=document.createElement('button');b.className='tab'+(libraryTab===key?' selected':'');b.textContent=label;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(libraryTab===key));b.onclick=()=>{libraryTab=key;renderLibrary()};bar.append(b)}
 const inProject=nativeWorld()||p.assetScope==='project';
 $('projectAssetsOnly').setAttribute('aria-pressed',String(inProject));$('builtinAssetsOnly').setAttribute('aria-pressed',String(!inProject));$('builtinAssetsOnly').hidden=nativeWorld();
 $('manageLibrary').hidden=libraryTab==='sounds';
 $('drawAsset').hidden=libraryTab==='sounds'||nativeWorld();$('uploadAsset').hidden=nativeWorld()&&libraryTab!=='sounds';
 if(libraryTab==='sounds'){renderSoundLibrary();return}
 const grid=$('libraryCards'),used=inProject?usedProjectAssets():null;grid.innerHTML='';
 if(nativeWorld())for(const mode of ['third','first'])grid.append(actionButton(mode==='third'?'Герой · со спины':'Герой · от глаз',()=>{
  if(runtime.active||p.sprites.length>98)return toast('Остановите игру и освободите два места');
  before();const hero=walkingPilot(mode);hero.modelDepth=0;
  if(!p.sprites.some(o=>o.world?.body==='fixed'))p.sprites.push(primitive('box','Пол',0,-.25,0,[30,.5,30],'#587480'));
  p.sprites.push(hero);selected=hero.id;pickedWorld.clear();activeStack=null;changed();
 },'asset-card','user'));
 assets(libraryTab,inProject?p.customAssets:[]).filter(v=>(!nativeWorld()||v.glb)&&(!used||used.has(v.id))&&!p.removedAssets.includes(v.id)).forEach(v=>{const box=document.createElement('div');box.className='asset-box';const b=document.createElement('button');b.className='asset-card'+(libraryTab==='backgrounds'&&v.id===p.background?' current':'');const kind=libraryTab;b.oncontextmenu=e=>{e.preventDefault();contextMenu(e,[['check',kind==='backgrounds'?'Выбрать фон':'Добавить на сцену',()=>b.click()],['trash','Удалить из библиотеки',()=>removeAsset(v,kind)]],b)};if(kind==='backgrounds')b.setAttribute('aria-pressed',String(v.id===p.background));if(modelAsset(v.id)){b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('application/x-orbiz-model',v.id)}b.title=(libraryTab==='backgrounds'?'Выбрать фон ':'Добавить на сцену ')+v.name;const field=document.createElement('div');field.className='art-field'+(libraryTab==='backgrounds'?' scenery':'');field.append(thumbnail(v.id,libraryTab,200,92));const label=document.createElement('div');label.className='asset-label';label.textContent=v.name;b.append(field,label);b.onclick=()=>{if(libraryTab!=='backgrounds'&&p.sprites.length>=100){toast('На сцене уже 100 спрайтов');return}before();if(libraryTab==='backgrounds'){p.background=v.id;toast('Выбран фон «'+v.name+'»')}else{const s=sprite(v.id,Math.round((p.sprites.length*68+105)%310-155),-65,p.customAssets);if(nativeWorld()){s.x=0;s.y=6;s.modelDepth=0;s.world=worldObject({shape:'model'})}let n=1;while(p.sprites.some(o=>o.name===s.name))s.name=v.name+' '+(++n);p.sprites.push(s);selected=s.id;activeStack=null;toast(s.name+' на сцене')}changed()};const remove=iconButton('Удалить из библиотеки · '+v.name,'trash',()=>removeAsset(v,libraryTab));remove.className='asset-remove';box.append(b,remove);grid.append(box)});if(!grid.children.length){const empty=document.createElement('p');empty.className='empty-script';empty.textContent=used?'В этом разделе пока нет ассетов проекта.':'Раздел пуст. Ассеты можно восстановить в настройках библиотеки.';grid.append(empty)}
}
function pickSprite(){libraryTab='characters';renderLibrary();$('library').scrollIntoView({behavior:'smooth',block:'nearest'});$('library').classList.add('pick');setTimeout(()=>$('library').classList.remove('pick'),1200);$('libraryCards').querySelector('button')?.focus({preventScroll:true})}
function renderPalette(){
 $('categories').innerHTML=Object.entries(categories).filter(([id])=>nativeWorld()||!Object.hasOwn(worldCategories,id)).map(([id,name])=>'<button class="cat-button cat-'+id+(category===id?' selected':'')+'" aria-pressed="'+(category===id)+'" data-cat="'+id+'"><span class="dot" aria-hidden="true"></span>'+name+'</button>').join('');
 $('categories').querySelectorAll('button').forEach(b=>b.onclick=()=>{category=b.dataset.cat;$('blockSearch').value='';renderPalette();$('categories').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})});
 const query=$('blockSearch').value.trim().toLocaleLowerCase('ru');$('categoryName').textContent=query?'Результаты':categories[category];$('palette').innerHTML='';
 const customNames=procedures();
 const matches=Object.keys(definitions).filter(k=>(nativeWorld()||!Object.hasOwn(worldCategories,definitions[k][0]))&&(!/^model[A-Z]/.test(k)||!nativeWorld()&&modelAsset(actor()?.asset))&&k!=='define'&&k!=='variableChip'&&(k!=='call'||!customNames.length)).filter(k=>query?definitions[k].map(t=>typeof t==='string'?t:t.options?Object.values(t.options).join(' '):t.value).join(' ').toLocaleLowerCase('ru').includes(query):definitions[k][0]===category);
 if(query){
  const score=id=>{
   const label=definitions[id].slice(1).find(t=>typeof t==='string'&&t!=='@flag').toLocaleLowerCase('ru');
   return label===query?0:label.startsWith(query)?1:label.includes(' '+query)?2:3;
  };
  matches.sort((a,b)=>score(a)-score(b));
 }
 if(matches.includes('drive')){for(const [scheme,title,combo] of [['both','Ходьба персонажа','WASD + стрелки'],['wasd','Ходьба на WASD','W · A · S · D'],['arrows','Ходьба на стрелках','↑ · ← · ↓ · →']]){
 const tpl=actionButton('',()=>insert({type:'drive',params:{scheme}}),'preset-card');tpl.innerHTML='<b>'+icon('keyboard')+' '+title+'</b><small>'+combo+'</small>';tpl.title='Добавить готовый блок';tpl.draggable=true;tpl.ondragstart=e=>{drag={type:'drive',params:{scheme}};e.dataTransfer.setData('text/plain','drive')};tpl.ondragend=()=>{drag=null;clearTargets()};$('palette').append(tpl)}}
 matches.filter(k=>k!=='drive').forEach(k=>$('palette').append(makeBlock(block(k),true)));
 const extra=renderProcedurePalette(query)+renderReporters(query);
 if(!matches.length&&!extra&&category!=='custom'){const msg=document.createElement('p');msg.className='empty-script';msg.textContent='Блоки не найдены';$('palette').append(msg)}
}
function locate(id,lists=actor()?.scripts||[]){
 for(const list of lists)for(const [i,b] of list.entries()){
  if(b.id===id)return {b,list,i};
  const found=locate(id,childLists(b));if(found)return found;
 }
 return null;
}
function eventBlock(b){return isHat(b.type)}
function blockLabel(b){return definitions[b.type].slice(1).find(token=>typeof token==='string'&&token!=='@flag')}
function makeBlock(b,palette=false){
 const el=document.createElement(palette?'button':'div'),[cat,...tokens]=definitions[b.type];
 el.className='block cat-'+cat+(eventBlock(b)?' hat':'');
 if(b.type==='variableChip')el.classList.add('variable-chip');
 el.draggable=palette;el.dataset.id=b.id;
 const params=Object.fromEntries(Object.entries(b.params));
 const custom=b.type==='call'?procedures().find(({head})=>head.params.label===params.proc)?.head.params:null;
 if(!palette&&b.type==='define')el.classList.add('procedure-hat');
 for(const token of tokens){
  if(b.type==='variableChip'){
   if(typeof token==='object')el.append(document.createTextNode(b.params.name));
   continue;
  }
  if(typeof token==='string'){
   if(token==='@flag')el.insertAdjacentHTML('beforeend',icon('play','flag-in'));
   else{const span=document.createElement('span');span.textContent=token;el.append(span)}
   continue;
  }
  const key=token.key,val=params[key],options=fieldOptions(b,token);
  const editable=expressionField(b,token),bound=b.expr?.[key],reference=b.refs?.[key];
  if(custom&&['a','b','c'].includes(key)&&!custom['p'+(key.charCodeAt(0)-96)])continue;
  if(palette){
   if(key==='p1'||key==='p2'||key==='p3')continue;
   const span=document.createElement('span');span.className='field-preview';span.textContent=options?.[val]??val;
   if(span.textContent)el.append(span);
   continue;
  }
  const host=editable?expressionSlot(b,token):el;
  let input;
  if(bound||reference){
   input=actionButton('ƒ '+(bound?expressionName(bound):reference),()=>expressionDialog(b,token),'ref-chip');
   input.title='Открыть выражение';
  }else{
   const label=custom&&['a','b','c'].includes(key)?custom['p'+(key.charCodeAt(0)-96)]:fieldLabels[key]??key;
   if(options){
    input=selectField(options,Object.hasOwn(options,val)?val:(key==='bg'?'none':Object.keys(options)[0]));
   }else{
    const type=typeof token.value==='number'?'number':'text';
    input=formInput(val,type,token.min,token.max);
    input.maxLength=token.valueInput?10000:100;
    if(key==='name')input.setAttribute('list','variableNames');
    input.style.width=limit(String(val).length+2.3,type==='number'?4:6,22)+'ch';
    if(type==='number')input.step='any';
   }
   input.ariaLabel=label+' · '+blockLabel(b);input.placeholder=label;
   input.onkeydown=e=>{if(e.key==='Enter'&&input.tagName==='INPUT'){e.preventDefault();input.blur()}};
   if(editable)input.title='Щёлкните для редактирования или перетащите сюда вычислитель';
   input.onchange=()=>{
    const prev=b.params[key];
    let value=typeof token.value==='number'?limit(input.value===''?prev:Number(input.value),token.min,token.max):String(input.value).slice(0,token.valueInput?10000:100);
    if(b.type==='define'&&key==='label'){
     value=value.trim();
     if(!value||procedures().some(({head})=>head!==b&&head.params.label.toLowerCase()===value.toLowerCase())){
      input.value=prev;toast('Укажите уникальное имя блока');return;
     }
    }
    before();
    b.params[key]=value;initBlockData(b);
    if(b.type==='define'&&key==='label'&&value!==prev)renameProcedureReferences(prev,value);
    if(b.type==='define'||key==='proc'){changed();return}
    if(key==='name')renderVariableNames();
    persist();runtime.reset(p);$('undo').disabled=false;$('redo').disabled=true;
    if(input.tagName==='INPUT'){
     input.value=b.params[key];input.style.width=limit(String(input.value).length+2.3,input.type==='number'?4:6,22)+'ch';
    }
   };
  }
  host.append(input);
  if(editable)el.append(host);
 }
 el.ondragstart=e=>{if(!palette)return;drag={type:b.type,params:{...b.params}};e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('text/plain',b.type)};
 el.ondragend=()=>{drag=null;clearTargets()};
 if(palette){el.title='Добавить блок. Можно перетащить в скрипт';el.onclick=()=>insert({type:b.type,params:{...b.params}});return el}
 el.tabIndex=0;el.title='Щелчок — выполнить. Перетаскивание — переместить. ПКМ — меню.';
 el.oncontextmenu=e=>openBlockContext(b,e,el);
 el.onkeydown=e=>{
  if(e.target!==el)return;
  if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')openBlockContext(b,e,el);
  if(e.key==='Enter'&&!e.repeat){e.preventDefault();e.stopPropagation();evaluateBlockFromCanvas(b)}
  if(e.key===' '){e.preventDefault();e.stopPropagation();selectBlock(b,e)}
 };
 if(!b.body)return el;
 const wrap=document.createElement('div');wrap.className='branch '+cat;wrap.append(el);
 for(const key of ['body','otherwise']){
  if(!b[key])continue;
  if(key==='otherwise'){
   const splitter=document.createElement('div');splitter.className='branch-else';
   splitter.dataset.parent=b.id;splitter.dataset.branch=key;splitter.textContent='иначе';wrap.append(splitter);
  }
  const body=document.createElement('div');body.className='branch-body';
  body.dataset.parent=b.id;body.dataset.branch=key;
  for(const child of b[key])body.append(makeBlock(child));
  wrap.append(body);
 }
 const end=document.createElement('div');end.className='branch-end';end.dataset.parent=b.id;end.dataset.branch=b.otherwise?'otherwise':'body';
 wrap.append(end);return wrap;
}
function clearTargets(){document.querySelectorAll('.drag-target').forEach(e=>e.classList.remove('drag-target','snap-above','snap-below','snap-inside','snap-value'))}
function nativeDestination(e){
 return dropDestination(e.clientX,e.clientY,{event:isHat(drag.type)});
}
function wirePaletteDrop(){
 const workspace=$('workspace');
 workspace.ondragover=e=>{
  if(!drag||!actor())return;
  clearTargets();
  if(drag.expression){
   const target=slotAt(e.target);
   if(!target&&drag.expression.op!=='variable')return;
   e.preventDefault();e.dataTransfer.dropEffect='copy';target?.slot.classList.add('drag-target','snap-value');return;
  }
  e.preventDefault();e.dataTransfer.dropEffect='copy';showDropDestination(nativeDestination(e));
 };
 workspace.ondragleave=e=>{if(!workspace.contains(e.relatedTarget))clearTargets()};
 workspace.ondrop=e=>{
  if(!drag||!actor())return;
  e.preventDefault();
  if(drag.expression){
   const target=slotAt(e.target);
   if(target)applyExpression(target.block,target.field,drag.expression);
   else if(drag.expression.op==='variable')placeVariable(valueText(drag.expression.args[0].value),point(e.clientX,e.clientY));
   else toast('Выберите поле, куда подставить вычислитель');
   drag=null;clearTargets();return;
  }
  const snap=nativeDestination(e);
  clearTargets();
  const source=drag;drag=null;
  insert(source,snap?{snap}:{point:point(e.clientX,e.clientY)});
 };
}
function renderScripts(){renderFreeScripts()}
function insert(source,target={}){
 const s=actor();if(!s){toast('Сначала добавьте спрайт');return}
 const old=source.id?locate(source.id):null;if(source.id&&!old)return;const b=old?.b||block(source.type,source.params);
 if(target.snap||target.point){
  before();initBlockData(b);
  if(target.snap)attachBlocks([b],target.snap);
  else addFreeStack([b],target.point);
  chosen=new Set([b.id]);changed();return;
 }
 if(!old&&b.type==='drive'&&!Object.keys(target).length){
  before();let start=s.scripts.find(list=>list[0].type==='start');
  if(!start){start=[block('start')];s.scripts.unshift(start)}
  const prior=start.find(v=>v.type==='drive');if(prior)prior.params.scheme=b.params.scheme;else start.splice(1,0,b);
  activeStack=start[0].id;changed();toast('Управление включится при запуске');return
 }
 if(eventBlock(b)){
  if(old){toast('Событие уже начинает сценарий');return}
  before();s.scripts.push([b]);activeStack=b.id;changed();revealBlock(b.id);return
 }
 let list=s.scripts.find(l=>l[0].id===activeStack)||s.scripts.at(-1),i;
 const dest=locate(target.inside||target.at||target.after);
 if(dest){if(dest.b===b||locate(dest.b.id,childLists(b)))return;if(target.inside){list=dest.b.body;i=list.length}else{list=dest.list;i=dest.i+(target.after||target.afterHalf?1:0)}}
 before();initBlockData(b);if(b.type==='backdrop'&&p.removedAssets.includes(b.params.bg))b.params.bg='none';if(!list){list=[block('start')];s.scripts.push(list)}i??=list.length;
 const first=list[0]?.id;if(old){extractParts([old]);if(old.list===list&&old.i<i)i--;if(!list.length&&!dest&&old.list===list)return}
 list.splice(i,0,b);if(first&&list[0].id!==first&&s.scripts.includes(list)&&positions()[first]){positions()[list[0].id]=positions()[first];delete positions()[first]}activeStack=s.scripts.find(l=>locate(b.id,[l]))?.[0].id;changed();if(!Object.keys(target).length)revealBlock(b.id)
}
function renderVariableNames(){$('variableNames').replaceChildren(...activeVariableNames().map(name=>new Option(name)))}
function blockMenu(b){openBlockContext(b,{preventDefault(){},stopPropagation(){},clientX:0,clientY:0},blockElement(b.id))}
function evaluateBlockFromCanvas(b,fromHere=false){
 if(b.type==='define')return;
 const sprite=actor(),at=locate(b.id);
 if(!sprite||!at)return;
 if(b.type==='variableChip'){
  const live=runtime.actors.find(a=>a.id===sprite.id);
  const original=[...(sprite.variables||[]),...p.variables].find(v=>v.name===b.params.name);
  const value=live?.locals?.get(b.params.name)??runtime.variables?.get(b.params.name)??original?.value;
  toast(b.params.name+' = '+(value===undefined?'не задана':valueText(value)));return;
 }
 if(runtime.paused){toast('Сначала продолжите проект или нажмите «Стоп».');return}
 if(!runtime.active||runtime.sceneKey!==p.sceneKey){runtime.reset(p);runtime.activate(false,false)}
 const live=runtime.actors.find(a=>a.id===sprite.id);
 const script=isHat(b.type)?at.list.slice(at.i+1):fromHere?at.list.slice(at.i):[b];
 if(live&&script.length)runtime.runJob(live,live.id+'\0manual:'+b.id,(signal,frame)=>runtime.sequence(script,live,signal,frame));
 renderStageState();
}
function render(){worldTools();if(!nativeWorld())$('properties').onclick=propertiesDialog;$('projectMode').textContent=p.mode.toUpperCase();$('projectTitle').textContent=p.title;$('projectTitle').toggleAttribute('data-wordmark',p.title===ORBIZ);document.title=p.title===ORBIZ?ORBIZ:p.title+' · '+ORBIZ;$('sceneLabel').textContent=p.sceneTitle;renderVariableNames();renderSprites();renderScripts();renderPalette();renderLibrary()}
function dialog(title){$('dialogTitle').textContent=title;$('dialogBody').replaceChildren();if(!$('dialog').open)$('dialog').showModal();return $('dialogBody')}
function menu(title,actions){const body=dialog(title);for(const [glyph,label,act] of actions){const b=document.createElement('button');b.className='menu-item';b.innerHTML=icon(glyph)+esc(label);b.onclick=()=>{$('dialog').close();act()};body.append(b)}}
function confirmAction(title,msg,act){const body=dialog(title);const t=document.createElement('p');t.textContent=msg;body.append(t);const row=document.createElement('div');row.className='row-end';for(const [label,doIt] of [['Отмена',false],['Удалить',true]]){const b=document.createElement('button');b.className=doIt?'primary':'outline';b.textContent=label;b.onclick=()=>{$('dialog').close();if(doIt)act()};row.append(b)}body.append(row)}
function rename(){const body=dialog('Название проекта'),input=document.createElement('input');input.className='dialog-input';input.maxLength=64;input.value=p.title;input.ariaLabel='Название проекта';const b=document.createElement('button');b.className='primary';b.textContent='Сохранить';b.onclick=()=>{if(!input.value.trim())return;before();p.title=input.value.trim();$('dialog').close();changed()};input.onkeydown=e=>{if(e.key==='Enter')b.click()};body.append(input,b);input.focus();input.select()}
function openProject(next){$('workspace').scrollTo(0,0);chosen.clear();blockClipboard=[];selectionAnchor=null;p=next;selected=p.sprites[0]?.id;activeStack=null;history=[];future=[];changed()}
function chooseProjectMode(){
 const body=dialog('Новый проект');
 const choices=document.createElement('div');choices.className='template-grid';
 for(const [mode,description] of [['2d','Плоская сцена для спрайтов и фонов'],['3d','Трёхмерная сцена, камеры и физика']]){
  const card=actionButton('',()=>{
   const next=project(false);
   next.mode=mode;
   if(mode==='3d'){next.background='none';next.sprites=[];next.space=worldSettings()}
   openProject(next);rename();
  },'template-card','monitor');
  const name=document.createElement('b');name.textContent=mode.toUpperCase();
  const detail=document.createElement('span');detail.textContent=description;
  card.append(name,detail);choices.append(card);
 }
 body.append(choices);
}
function projects(){listProjects()}
function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=p.title.replace(/[<>:"/\\|?*]/g,'-')+'.orbiz';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
$('fileInput').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>32e6)throw Error('Файл слишком большой');const next=validated(JSON.parse(await file.text()));openProject(trimProjectMedia(next));toast('Проект открыт')}catch(error){toast(file.name+' · '+error.message,5000)}};
$('projectMenu').onclick=()=>menu('Проект',[['folder','Мои проекты',projects],['layers','Выбрать пример',templatesDialog],['monitor','Сцены проекта',sceneDialog],...(p.mode==='3d'&&!p.space?[['monitor','Открыть в трёхмерном пространстве',()=>{before();p.space=worldSettings();changed()}]]:[]),['plus','Новый проект',chooseProjectMode],['pencil','Переименовать',rename],['sliders','Очистить неиспользуемое',cleanProjectMedia],['download','Скачать проект',download],['download','Скачать игру HTML',exportPlayer],['upload','Открыть из файла',()=>$('fileInput').click()]]);
$('rename').onclick=rename;$('closeDialog').onclick=()=>$('dialog').close();$('dialog').onclick=e=>{if(e.target===$('dialog')){const r=$('dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('dialog').close()}};
$('addSprite').onclick=pickSprite;$('run').onclick=()=>{if(nativeWorld()&&runtime.active)lastWorldProject='';runtime.start(p);if(p.space?.mission==='escape')try{runtime.variables.set('Рекорд',Math.max(+runtime.variables.get('Рекорд')||0,+localStorage.getItem('orbiz-escape-best')||0))}catch{}const stage=$(nativeWorld()?'worldCanvas':'stage');stage.focus({preventScroll:true});if(nativeWorld()&&p.sprites.some(a=>a.world?.pursuit))worldView?.capturePointer()};$('stop').onclick=()=>runtime.reset(p);
$('viewToggle').onclick=()=>{if(worldView?.playing)worldView.mode=worldView.mode==='first'?'third':'first';else if(nativeWorld()){$('worldProjection').selectedIndex=1-$('worldProjection').selectedIndex;$('worldProjection').dispatchEvent(new Event('change'))}};
document.querySelectorAll('[data-stage-action]').forEach(button=>button.onclick=()=>$(button.dataset.stageAction).click());
$('cleanPlay').onclick=()=>openCleanGame();$('exitCleanPlay').onclick=()=>toggleScreen();
if(playingFile){
 const launch=actionButton('Играть',()=>{if(!$('run').disabled){$('run').click();launch.textContent='Начать заново'}},'primary');
 $('cleanPlay').before(launch);
}
async function toggleScreen(clean=false){
 const wrap=$('stageWrap');
 if(document.fullscreenElement)return document.exitFullscreen();
 if(wrap.classList.contains('large-window')){wrap.classList.remove('large-window','clean-game');clearGameInput();return}
 wrap.classList.toggle('clean-game',clean);
 try{await wrap.requestFullscreen()}catch{wrap.classList.add('large-window')}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('stageWrap').classList.contains('large-window'))toggleScreen()});
async function openCleanGame(){await toggleScreen(true);if(!runtime.active)$('run').click()}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)$('stageWrap').classList.remove('clean-game')});
$('expand').onclick=()=>toggleScreen();
$('undo').onclick=()=>undoRedo(true);$('redo').onclick=()=>undoRedo(false);
$('projectAssetsOnly').onclick=()=>{p.assetScope='project';renderLibrary();persist()};
$('builtinAssetsOnly').onclick=()=>{p.assetScope='all';renderLibrary();persist()};
function setZoom(next){zoom=limit(Math.round(next*10)/10,.5,2);preference('script-scale',zoom);renderScripts()}$('zoomOut').onclick=()=>setZoom(zoom-.1);$('zoomIn').onclick=()=>setZoom(zoom+.1);$('zoomValue').onclick=()=>setZoom(1);
wirePaletteDrop();
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{const dest=b.dataset.nav;if(dest==='studio')window.scrollTo({top:0,behavior:'smooth'});if(dest==='projects')projects();if(dest==='templates')templatesDialog();if(dest==='help')showTour(0)});
const keyName=e=>/^Key[A-Z]$|^Digit[0-9]$/.test(e.code)?e.code:e.key;
document.addEventListener('keydown',e=>{if($('dialog').open||e.target.matches('input,select,textarea'))return;
 if(e.target.isContentEditable)return;
 const mod=e.ctrlKey||e.metaKey;
 if(worldShortcut(e,mod)){e.preventDefault();return}
 if(runtime.active&&nativeWorld()&&mod)return;
 if(mod&&e.code==='KeyA'&&document.activeElement?.id!=='stage'){e.preventDefault();selectAllBlocks();return}
 if(mod&&e.code==='KeyZ'){e.preventDefault();undoRedo(!e.shiftKey);return}
 if(mod&&['KeyC','KeyX','KeyD'].includes(e.code)&&chosen.size){e.preventDefault();if(e.code==='KeyD')duplicateSelection();else{copySelection();if(e.code==='KeyX')deleteSelection()}return}
 if(mod&&e.code==='KeyV'&&blockClipboard.length){e.preventDefault();pasteSelection();return}
 if(e.key==='Delete'&&chosen.size){e.preventDefault();deleteSelection();return}
 if(e.key==='Escape'){if(!$('contextMenu').hidden){closeContext();return}chosen.clear();syncSelection();return}
 const key=keyName(e);if(mod||e.altKey||!runtime.active||!Object.hasOwn(keys,key)||e.repeat&&!runtime.keys.has(key))return;e.preventDefault();runtime.keys.add(key);if(!e.repeat)runtime.trigger('key',key)
});
document.addEventListener('keyup',e=>runtime.keys.delete(keyName(e)));
function clearGameInput(){runtime.keys.clear();runtime.mouse.down=false;worldView?.keys.clear()}
window.addEventListener('blur',clearGameInput);document.addEventListener('visibilitychange',clearGameInput);document.addEventListener('fullscreenchange',clearGameInput);document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)clearGameInput()});
document.addEventListener('focusin',e=>{if(e.target.matches('input,textarea,select')||e.target.closest('dialog'))clearGameInput()});
new MutationObserver(clearGameInput).observe($('dialog'),{attributes:true,attributeFilter:['open']});
function coords(e){const r=$('stage').getBoundingClientRect();return {x:(e.clientX-r.left)*480/r.width-240,y:135-(e.clientY-r.top)*270/r.height}}
let moving=null;
$('stage').onpointerdown=e=>{
 if(e.button!==0)return;
 const pt=coords(e);Object.assign(runtime.mouse,pt,{down:true});
 const a=stageActor(pt);
 if(runtime.active){runtime.trigger(a?'click':'stageClick',a?.id);return}
 if(playingFile||!a)return;
 selected=a.id;activeStack=null;renderSprites();renderScripts();
 const {scale}=stagePoint(a);
 moving={id:a.id,offsetX:a.x-pt.x/scale,offsetY:a.y-pt.y/scale,moved:false};
 if(!e.shiftKey&&modelAsset(a.asset))moving.orbit={start:pt,yaw:a.modelYaw??0,pitch:a.modelPitch??0};
 $('stage').setPointerCapture(e.pointerId);
};
$('stage').onpointermove=e=>{
 const pt=coords(e);Object.assign(runtime.mouse,pt);
 if(!moving)return;
 const a=runtime.actors.find(v=>v.id===moving.id),s=p.sprites.find(v=>v.id===moving.id);
 if(!a||!s){moving=null;return}
 let next;
 if(moving.orbit){
  const {start,yaw,pitch}=moving.orbit;
  const degrees=Math.round(yaw+(pt.x-start.x)*1.5);
  next={modelYaw:((degrees+180)%360+360)%360-180,modelPitch:limit(Math.round(pitch+(start.y-pt.y)*1.5),-90,90)};
 }else{
  const {scale}=stagePoint(a);
  next={x:limit(Math.round(pt.x/scale+moving.offsetX),-240,240),y:limit(Math.round(pt.y/scale+moving.offsetY),-135,135)};
 }
 if(Object.entries(next).every(([key,value])=>(a[key]??0)===value))return;
 if(!moving.moved)before();
 moving.moved=true;Object.assign(a,next);Object.assign(s,next);
};
function endMove(){if(moving?.moved)changed();moving=null}$('stage').onpointerup=endMove;$('stage').onpointercancel=endMove;
$('blockSearch').oninput=renderPalette;$('varManager').onclick=variablesDialog;$('properties').onclick=propertiesDialog;$('manageLibrary').onclick=manageLibrary;
$('clearBg').onclick=()=>{before();p.background='none';changed()};
$('multiSelect').onclick=()=>{selectMode=!selectMode;$('multiSelect').setAttribute('aria-pressed',String(selectMode));if(selectMode)toast('Нажимайте на блоки, чтобы собрать выделение')};

const namesList=document.createElement('datalist');namesList.id='variableNames';document.body.append(namesList);
zoom=limit(Number(pref('script-scale','1'))||1,.5,2);wireWorld();wireWorkspace();wireResources();wirePanels();wireLayout();wireAppearance();wireRuntimeTools();wireSounds();wireBlockLibraries();$('manageScenes').onclick=sceneDialog;$('openJournal').onclick=openJournal;bootStudio();

