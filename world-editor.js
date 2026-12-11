'use strict';
let worldView,worldError=false,lastWorldProject='',lastWorldScene='',pendingTime=0,lastPaint=0,fpsTime=0,fpsFrames=0;
const nativeWorld=()=>p.mode==='3d'&&!!p.space;
const displayOptions={quality:pref('graphics-quality','high'),filter:pref('graphics-filter','auto'),fps:Number(pref('graphics-fps','0')),effects:pref('graphics-effects','none')};
function displaySettings(){return {...displayOptions,ratio:Math.min(devicePixelRatio||1,({low:1,medium:1.5,high:2,ultra:4})[displayOptions.quality]||2)}}
function optionsRow(parent,label,options,value,apply){
 const row=document.createElement('label'),select=document.createElement('select');row.className='world-field';row.append(document.createTextNode(label),select);
 for(const [key,text] of Object.entries(options))select.add(new Option(text,key,false,key===String(value)));
 select.onchange=()=>apply(select.value);parent.append(row);return select;
}
function graphicsDialog(){
 const body=dialog('Качество графики');const settings=[
 ['quality','Разрешение и тени',{low:'Низкое',medium:'Среднее',high:'Высокое',ultra:'Ультра'}],
 ['filter','Фильтрация 2D',{auto:'Пиксель-арт и обычные изображения',pixel:'Пиксельная',smooth:'Плавная'}],
 ['fps','Ограничение FPS',{0:'Частота экрана',30:'30',60:'60',120:'120',144:'144',240:'240'}],
 ['effects','Постобработка 3D',{none:'Выключена',bloom:'Bloom',ssao:'SSAO'}]];
 for(const [key,label,options] of settings)optionsRow(body,label,options,displayOptions[key],value=>{displayOptions[key]=key==='fps'?Number(value):value;preference('graphics-'+key,value)});
}
function worldSelect(id,play){if(play){runtime.trigger(id?'click':'stageClick',id);return}
 const focused=$('worldTree').contains(document.activeElement);selected=id;activeStack=null;renderSprites();renderScripts();worldView?.select(id);renderWorldOutline();if(focused)$('worldTree').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}
function worldCommit(id,position,angles,scale){
 const obj=p.sprites.find(a=>a.id===id);if(!obj)return;[obj.x,obj.y,obj.modelDepth]=position.map(v=>v*12);
 [obj.modelPitch,obj.modelYaw,obj.modelRoll]=angles;obj.world??=worldObject({shape:modelAsset(obj.asset)?'model':'box'});
 obj.world.scale=scale.map(n=>limit(n*100/obj.size,.025,150));changed();
}
function ensureWorld(){
 if(!nativeWorld()||worldError)return null;
 try{if(!worldView)worldView=new OrbizWorld($('worldCanvas'),{before,savePose:(eye,look)=>{if(nativeWorld()&&!runtime.active){Object.assign(p.space,{eye,look});persist()}},commit:worldCommit,select:worldSelect,defaults:shape=>worldObject({shape}),error:msg=>toast(msg,4500)});
 if(lastWorldProject!==p.id||lastWorldScene!==runtime.sceneKey||(!runtime.active&&worldView.playing)){
 worldView.reset(p.space);lastWorldProject=p.id;lastWorldScene=runtime.sceneKey}
 if(runtime.active&&!worldView.playing){worldView.sync(runtime.actors,p.customAssets);worldView.start()}return worldView;
 }catch(e){worldError=true;toast('Ошибка 3D: '+e.message,6000);writeLog(e.message,'error');return null}
}
function selectWorldMode(mode){
 document.body.dataset.worldTab=mode;$('worldWide').hidden=mode!=='scene';
 for(const [id,value] of [['worldSceneTab','scene'],['worldBlocksTab','blocks']])$(id).setAttribute('aria-pressed',String(mode===value));
}
function shapeMenu(){
 const body=dialog('Добавить объект');for(const [shape,label] of Object.entries(worldShapes).filter(([k])=>k!=='model')){
 body.append(actionButton(label,()=>{if(p.sprites.length>=100){toast('На сцене уже 100 объектов');return}
 before();const obj=primitive(shape,label,0,shape==='plane'?0:.5,0,shape==='terrain'?[14,2,14]:shape==='plane'?[12,1,12]:[1,1,1],'#729eae');
 p.sprites.push(obj);selected=obj.id;$('dialog').close();changed()},'outline'))}}
function worldProperties(){
 const obj=actor();if(!obj)return;const body=dialog('Свойства · '+obj.name),cfg=worldObject(obj.world||{shape:modelAsset(obj.asset)?'model':'box'});
 const fields={};function input(key,label,value,type='number'){
 const row=document.createElement('label'),el=document.createElement('input');row.className='world-field';el.type=type;if(type==='number')el.step='any';el.value=value;row.append(label,el);body.append(row);fields[key]=el}
 input('name','Название',obj.name,'text');input('color','Цвет материала',cfg.color,'color');
 for(const [i,axis] of ['X','Y','Z'].entries()){input('p'+i,'Положение '+axis+' (м)',([obj.x,obj.y,obj.modelDepth||0][i]/12).toFixed(3));input('r'+i,'Поворот '+axis+' (°)',[obj.modelPitch,obj.modelYaw,obj.modelRoll][i]||0);input('s'+i,'Масштаб '+axis,cfg.scale[i])}
 optionsRow(body,'Тип тела',bodyTypes,cfg.body,v=>cfg.body=v);
 const descendants=new Set([obj.id]);for(let i=0;i<p.sprites.length;i++)for(const a of p.sprites)if(descendants.has(a.world?.parent))descendants.add(a.id);
 optionsRow(body,'Родитель',Object.fromEntries([['','Корень сцены'],...p.sprites.filter(a=>!descendants.has(a.id)).map(a=>[a.id,a.name])]),cfg.parent,v=>cfg.parent=v);
 body.append(actionButton('Применить',()=>{if(Object.values(fields).some(el=>el.type==='number'&&!Number.isFinite(el.valueAsNumber)))return;
 before();obj.name=fields.name.value.trim().slice(0,30)||obj.name;cfg.color=fields.color.value;obj.world=cfg;
 worldCommit(obj.id,[0,1,2].map(i=>+fields['p'+i].value),[0,1,2].map(i=>+fields['r'+i].value),[0,1,2].map(i=>+fields['s'+i].value*obj.size/100));$('dialog').close()},'primary'));
}
function worldTools(){
 const enabled=nativeWorld();document.body.classList.toggle('world-mode',enabled);if(!enabled&&Object.hasOwn(worldCategories,category))category='motion';$('worldBar').hidden=!enabled;$('worldCanvas').hidden=!enabled;
 $('worldModes').hidden=$('worldOutline').hidden=!enabled;$('objectsLabel').textContent=enabled?'Объекты':'Спрайты';
 $('stage').hidden=enabled;if(!enabled){$('worldWide').hidden=true;$('addSprite').title='Добавить объект';$('addSprite').onclick=openSpriteMenu;if(worldView&&lastWorldProject){worldView.reset(worldSettings());lastWorldProject=''}return}
 if(!document.body.dataset.worldTab)selectWorldMode('scene');
 $('worldWide').hidden=document.body.dataset.worldTab!=='scene';
 $('worldProjection').value=p.space.projection;
 $('properties').onclick=worldProperties;
 $('addSprite').title='Добавить 3D-объект';$('addSprite').onclick=shapeMenu;
 if($('worldSearch').dataset.scene!==p.sceneKey){$('worldSearch').value='';$('worldSearch').dataset.scene=p.sceneKey}
 renderWorldOutline();
}
function renderWorldOutline(){
 const tree=$('worldTree');tree.replaceChildren();
 const query=$('worldSearch').value.trim().toLocaleLowerCase('ru'),seen=new Set();
 const append=(a,depth)=>{
  const shape=a.world?.shape||(modelAsset(a.asset)?'model':'box');
  const btn=actionButton(a.name,()=>worldSelect(a.id,false),'world-object',shape==='model'?'layers':'blocks');
  btn.title=a.name+' · '+worldShapes[shape];btn.style.setProperty('--depth',Math.min(depth,6));
  btn.setAttribute('aria-pressed',String(a.id===selected));btn.oncontextmenu=e=>spriteContext(a,e,btn);
  if(a.scripts.length){const count=document.createElement('span');count.textContent=a.scripts.length;count.title='Скрипты';btn.append(count)}
  tree.append(btn);
 };
 function visit(a,depth){if(seen.has(a.id))return;seen.add(a.id);append(a,depth);
  for(const child of p.sprites.filter(x=>x.world?.parent===a.id))visit(child,depth+1)}
 if(query){for(const a of p.sprites.filter(a=>a.name.toLocaleLowerCase('ru').includes(query)))append(a,0)}
 else{for(const a of p.sprites.filter(a=>!a.world?.parent))visit(a,0);for(const a of p.sprites)visit(a,0)}
 if(!tree.childElementCount){const note=document.createElement('p');note.textContent=query?'Объекты не найдены':'Добавьте первый объект на сцену';tree.append(note)}
 const active=actor();$('worldSelectionName').textContent=active?.name||'Объект не выбран';$('worldProps').disabled=!active;
 const position=$('worldPosition');position.replaceChildren();
 if(active)for(const [axis,value] of [['X',active.x],['Y',active.y],['Z',active.modelDepth||0]]){
  const cell=document.createElement('div'),label=document.createElement('dt'),output=document.createElement('dd');
  label.textContent=axis;output.textContent=(value/12).toLocaleString('ru',{maximumFractionDigits:2});cell.append(label,output);position.append(cell)
 }
}
function wireWorld(){
 $('gfxSettings').onclick=graphicsDialog;$('worldAdd').onclick=shapeMenu;$('worldProps').onclick=worldProperties;
 $('worldSceneTab').onclick=()=>selectWorldMode('scene');$('worldBlocksTab').onclick=()=>selectWorldMode('blocks');
 $('worldSearch').oninput=renderWorldOutline;
 $('worldWide').onclick=()=>{const wide=document.body.classList.toggle('world-wide');$('worldWide').setAttribute('aria-pressed',String(wide))};
 $('importModel').onclick=()=>$('modelFiles').click();
 $('modelFiles').onchange=async e=>{const files=[...e.target.files],file=files.find(f=>/\.gl(?:b|tf)$/i.test(f.name));e.target.value='';if(!file)return;
 const target=p,scene=p.sceneKey;try{const asset=await readModel(await OrbizWorld.importFile(file,files),file.name.replace(/\.[^.]+$/,''));if(p!==target||p.sceneKey!==scene)return;if(!installImages([asset],'characters'))throw Error('В проекте недостаточно места')}catch(err){toast(err.message,4500)}};
 $('worldProjection').onchange=e=>{before();p.space.projection=e.target.value;worldView?.projection(e.target.value);changed()};
 $('worldGizmo').onchange=e=>worldView?.gizmo.setMode(e.target.value);
 const canvas=$('worldCanvas');canvas.ondragover=e=>{if(e.dataTransfer.types.some(t=>['application/x-orbiz-model','text/uri-list'].includes(t)))e.preventDefault()};
 canvas.ondrop=async e=>{e.preventDefault();const id=e.dataTransfer.getData('application/x-orbiz-model');if(p.sprites.length>=100||runtime.active)return;const point=worldView.dropPoint(e.clientX,e.clientY);if(!modelAsset(id)){try{const url=new URL(e.dataTransfer.getData('text/uri-list').split('\n').find(l=>l&&!l.startsWith('#')));if(url.origin==='https://gonllyck-jpg.github.io'&&url.pathname.startsWith('/orbiz-engine/')&&url.searchParams.has('library'))await importFromLibrary(url.searchParams.get('library'),point)}catch{}return}
 const s=sprite(id,point.x*12,6,p.customAssets);s.modelDepth=point.z*12;s.world=worldObject({shape:'model'});before();p.sprites.push(s);selected=s.id;changed()};
}
function drawDisplay(t){
 requestAnimationFrame(drawDisplay);const elapsed=lastTick?Math.min((t-lastTick)/1000,.2):0;lastTick=t;
 pendingTime+=elapsed;while(pendingTime>=1/60){runtime.tick(1/60);pendingTime-=1/60}
 const limitMs=displayOptions.fps?1000/displayOptions.fps:0;if(limitMs&&t+.25<lastPaint)return;
 const dt=Math.min((t-(drawDisplay.previous||t))/1000,.2);drawDisplay.previous=t;lastPaint=limitMs?(lastPaint&&t-lastPaint<limitMs?lastPaint+limitMs:t+limitMs):0;
 if(t-fpsTime>=600){$('fpsValue').textContent=Math.round(fpsFrames*1000/(t-fpsTime))+' FPS';fpsTime=t;fpsFrames=0}fpsFrames++;
 if(!runtime.paused)artFrame=Math.floor(t/16.667);const settings=displaySettings();
 if(nativeWorld()){ensureWorld()?.draw(dt,runtime.active,runtime.paused,runtime.actors,p.customAssets,settings,selected);return}
 const c=$('stage'),w=Math.max(1,Math.round(c.clientWidth*settings.ratio)),h=Math.max(1,Math.round(c.clientHeight*settings.ratio));
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}c.style.imageRendering=settings.filter==='pixel'?'pixelated':'auto';
 const ctx=c.getContext('2d');ctx.orbizFilter=settings.filter;ctx.setTransform(w/480,0,0,h/270,0,0);drawScene(ctx);
}
