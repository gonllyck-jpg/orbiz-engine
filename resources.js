'use strict';

let projectDB;
const imageCache=new Map();
function openProjectDB(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('orbiz-studio',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('studio');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(Error('Хранилище занято'));
  });
}
function readProjects(){
  return new Promise((resolve,reject)=>{
    const request=projectDB.transaction('studio').objectStore('studio').get('projects');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
let lastWrite=0;
const removedProjects=new Set();
function mergeSavedProjects(stored,current,project,deleted){
 const projects={...(stored?.projects||{})};
 for(const id of deleted)delete projects[id];
 projects[current]=project;
 return {current,projects};
}
function storeProjects(state){
  const write=++lastWrite;
  const {current}=state,project=state.projects[current],deleted=[...removedProjects];
  const finish=ok=>{
    if(ok)for(const id of deleted)removedProjects.delete(id);
    if(write!==lastWrite)return;
    $('saveState').textContent=ok?'Сохранено':'В памяти вкладки';
    $('saveState').title=ok?'Проект сохранён в этом браузере':'Скачайте проект через меню «Файл»';
  };
  if(projectDB){
    try{
      const tx=projectDB.transaction('studio','readwrite');
      const store=tx.objectStore('studio'),read=store.get('projects');
      read.onsuccess=()=>store.put(mergeSavedProjects(read.result||state,current,project,deleted),'projects');
      tx.oncomplete=()=>finish(true);
      tx.onabort=()=>finish(false);
    }catch{finish(false)}
    return;
  }
  try{const latest=JSON.parse(localStorage.getItem(saveKey)||'null');
    localStorage.setItem(saveKey,JSON.stringify(mergeSavedProjects(latest||state,current,project,deleted)));finish(true)}catch{finish(false)}
}
async function bootStudio(){
  if(remotePlayer){
    const id=new URLSearchParams(location.search).get('library');
    try{p=trimProjectMedia(await fetchLibraryProject(libraryEndpoint(id)));selected=p.sprites[0]?.id;}catch(error){$('playerError').textContent=error.message;$('playerError').hidden=false;$('run').disabled=true;}
  }
  try{
    if(!playingFile)projectDB=await openProjectDB();
    const stored=projectDB?await readProjects():undefined;
    if(stored?.projects?.[stored.current]){
      const next=validated(stored.projects[stored.current]);
      saved=stored.projects;
      p=next;p.id=stored.current;selected=p.sprites[0]?.id;
    }
  }catch{projectDB?.close();projectDB=undefined}
  runtime.reset(p);
  render();
  persist();
  document.body.removeAttribute('inert');
  requestAnimationFrame(drawStage);
  if(!playingFile)importFromLibrary();
}

function libraryEndpoint(id){
 if(!id||!/^[-a-z0-9]{1,60}$/.test(id))throw Error('Некорректная ссылка на проект.');
 return new URL('/api/engine-asset/'+id,'https://orbiz-library.knobbyosprey256.chatgpt.site');
}
async function fetchLibraryProject(endpoint,title='Проект'){
 endpoint.searchParams.set('file','1');
 const response=await fetch(endpoint,{credentials:'omit'});
 if(!response.ok)throw Error(title+' · Не удалось скачать файл .orbiz');
 try{return validated(await response.json())}catch(error){throw Error(title+' · '+error.message)}
}
async function importFromLibrary(dropId,point){
  const url=new URL(location.href),id=dropId||url.searchParams.get('library');
  if(!id||!/^https?:$/.test(url.protocol))return;
  const target=p,scene=p.sceneKey;
  const removeImportParameter=()=>{
    if(dropId)return;url.searchParams.delete('library');
    window.history.replaceState(null,'',url);
  };
  if(!/^[a-z0-9-]{1,60}$/.test(id)){removeImportParameter();toast('Неверная ссылка на ассет');return}
  const endpoint=libraryEndpoint(id);
  try{
    const response=await fetch(endpoint,{credentials:'omit'});
    const item=await response.json();
    if(!response.ok)throw Error(item.error||'Ассет недоступен');
    if(item.kind==='project'){
      const next=await fetchLibraryProject(endpoint,item.title);
      if(p!==target||p.sceneKey!==scene)throw Error('Активная сцена изменилась. Откройте ссылку ещё раз');
      openProject(trimProjectMedia(next));
      removeImportParameter();
      toast('Проект открыт отдельной копией');
      return;
    }
    const kind={sprite:'characters',background:'backgrounds',prop:'props',model:'characters'}[item.kind];
    if(!kind)throw Error('Этот формат нельзя добавить в редактор');
    if(nativeWorld()&&item.kind!=='model')throw Error('«'+item.title+'» — 2D-ассет. Откройте 2D-проект, чтобы его добавить.');
    const builtin=assets(kind).find(asset=>asset.id===item.artId);
    const local=target.customAssets.find(asset=>asset.libraryId===id&&asset.kind===kind);
    let imported;
    if(!builtin&&!local){
      endpoint.searchParams.set('file','1');
      const fileResponse=await fetch(endpoint,{credentials:'omit'});
      if(!fileResponse.ok)throw Error('Изображение недоступно');
      const blob=await fileResponse.blob();
      const title=String(item.title||'Изображение').slice(0,60);
      if(item.kind==='model'){
        imported=await readModel(blob,title);
      }else{
        if(!['image/png','image/jpeg','image/webp'].includes(blob.type))throw Error('Неподдерживаемый тип изображения');
        imported=await readAsset(new File([blob],'asset.png',{type:blob.type}),kind);
        imported.name=title;
      }
      imported.libraryId=id;
    }
    if(p!==target||p.sceneKey!==scene)throw Error('Сцена изменилась во время загрузки. Откройте ссылку ещё раз');
    if(kind!=='backgrounds'&&p.sprites.length>=100)throw Error('На сцене уже 100 спрайтов');
    if(imported){
      if(!installImages([imported],kind))throw Error('В проекте больше нет места для изображений');
    }else{
      before();
      const assetId=(builtin||local).id;
      p.removedAssets=p.removedAssets.filter(hidden=>hidden!==assetId);
      if(kind==='backgrounds')p.background=assetId;
      else {
        const actor=sprite(assetId,-35,-65,p.customAssets);
        p.sprites.push(actor);selected=actor.id;activeStack=null;
      }
      libraryTab=kind;
      changed();
    }
    if(nativeWorld()&&kind!=='backgrounds'&&actor()){actor().x=(point?.x||0)*12;actor().y=6;actor().modelDepth=(point?.z||0)*12;changed()}
    p.assetScope='project';renderLibrary();persist();
    removeImportParameter();
    toast(item.kind==='model'?'3D-модель добавлена. Потяните её на сцене, чтобы повернуть.':(kind==='backgrounds'?'Выбран фон «':'Добавлен спрайт «')+item.title+'»',3000);
  }catch(error){toast(error.message||'Не удалось импортировать. Обновите страницу для повтора')}
}

const modelViews=new WeakMap();
function modelAsset(id){return p.customAssets.find(asset=>asset.id===id&&asset.glb)}
function stageDepth(actor){return actor.modelDepth&&modelAsset(actor.asset)?actor.modelDepth:0}
function depthScale(actor){
  const distance=2*MODEL_DEPTH_LIMIT;
  return distance/(distance-stageDepth(actor));
}
function stageSize(actor){
  return actor.size*depthScale(actor);
}
function stagePoint(actor){
  const scale=p.mode==='3d'?depthScale(actor):1;
  return {x:actor.x*scale,y:actor.y*scale,scale};
}
function visibleStageActors(){
  const actors=runtime.actors.filter(actor=>actor.visible);
  return p.mode==='3d'?actors.sort((a,b)=>stageDepth(a)-stageDepth(b)):actors;
}
async function readModel(blob,name){
  if(blob.type!=='model/gltf-binary'||blob.size>MODEL_LIMIT)throw Error('Нужна модель GLB размером до 15 МБ');
  const bytes=await blob.arrayBuffer();
  if(bytes.byteLength<12||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('Неверный файл GLB');
  const state=await OrbizModelStage.load(bytes);
  const src=OrbizModelStage.view(state).toDataURL('image/webp',.86);
  const data=await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
  });
  const asset={id:'user-'+uid(),name,kind:'characters',src,glb:data.slice(data.indexOf(',')+1)};
  modelViews.set(asset,{state});
  return asset;
}
function modelFrame(id,yaw,pitch,roll){
  const asset=modelAsset(id);
  if(!asset)return null;
  let record=modelViews.get(asset);
  if(!record){
    record={};
    modelViews.set(asset,record);
    Promise.resolve().then(()=>OrbizModelStage.load(Uint8Array.from(atob(asset.glb),char=>char.charCodeAt(0)).buffer))
      .then(state=>{record.state=state})
      .catch(()=>{toast('Не удалось загрузить 3D-модель «'+asset.name+'»')});
  }
  return record.state?OrbizModelStage.view(record.state,yaw,pitch,roll):null;
}

function customImage(id,ready){
  const entry=p.customAssets?.find(a=>a.id===id);
  if(!entry)return null;
  let record=imageCache.get(id);
  if(record?.src!==entry.src){
    const image=new Image(),listeners=new Set();
    record={image,listeners,src:entry.src};
    image.onload=()=>{listeners.forEach(listener=>listener());listeners.clear()};
    image.onerror=()=>listeners.clear();
    image.src=entry.src;
    imageCache.set(id,record);
  }
  if(ready&&!record.image.complete)record.listeners.add(ready);
  return record.image;
}
function drawBackground(ctx,id,width,height,ready){
  const image=customImage(id,ready);
  if(!image){PixelArt.drawBackground(ctx,id,width,height);return}
  ctx.fillStyle='#192327';
  ctx.fillRect(0,0,width,height);
  if(!image.naturalWidth)return;
  const scale=Math.max(width/image.naturalWidth,height/image.naturalHeight);
  const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
  ctx.save();ctx.imageSmoothingEnabled=ctx.orbizFilter!=='pixel';
  ctx.drawImage(image,(width-w)/2,(height-h)/2,w,h);
  ctx.restore();
}
function spriteDimensions(image,height){
  const ratio=image.naturalWidth/image.naturalHeight,w=Math.min(height*ratio,height*2);
  return {w,h:w/ratio};
}
function drawSprite(ctx,id,x,y,height,pose,frame,facing,ready){
  const image=customImage(id,ready);
  if(!image){PixelArt.drawSprite(ctx,id,x,y,height,pose,frame,facing);return}
  if(!image.naturalWidth)return;
  const {w,h}=spriteDimensions(image,height);
  ctx.save();ctx.translate(x,y);ctx.scale(facing||1,1);
  ctx.imageSmoothingEnabled=ctx.orbizFilter!=='pixel';ctx.drawImage(image,-w/2,-h,w,h);ctx.restore();
}
function repaintThumbnail(canvas,id,kind){
  if(!canvas.isConnected)return;
  const ctx=canvas.getContext('2d'),{width,height}=canvas;
  ctx.clearRect(0,0,width,height);
  if(kind==='backgrounds')drawBackground(ctx,id,width,height);
  else drawSprite(ctx,id,width/2,height-5,height-10,'idle',0,1);
}
function stageActor(pt){
  return visibleStageActors().reverse().find(a=>{
    const height=76*stageSize(a)/100,image=customImage(a.asset);
    const {w,h}=image?.naturalWidth?spriteDimensions(image,height):{w:height*.71,h:height};
    const projected=stagePoint(a);
    const x=pt.x-projected.x,y=projected.y+height/2-pt.y,r=-spriteRotation(a);
    const localX=x*Math.cos(r)-y*Math.sin(r),localY=x*Math.sin(r)+y*Math.cos(r);
    return Math.abs(localX)<=w/2&&localY<=height/2+3&&localY>=height/2-h;
  });
}

function removeSprite(s){
  before();p.sprites=p.sprites.filter(v=>v!==s);
  if(selected===s.id){selected=p.sprites[0]?.id;activeStack=null}
  changed();
}
function spriteContext(s,e,anchor){
  e.preventDefault();
  contextMenu(e,[
    ['sliders','Свойства',()=>{selected=s.id;activeStack=null;renderSprites();renderScripts();propertiesDialog()}],
    ['layers','Костюмы',()=>wardrobeDialog(s)],
    ['pencil','Нарисовать костюм',()=>paintAsset('characters',s)],
    ['layers','Дублировать спрайт',()=>{
      if(p.sprites.length>=100){toast('На сцене уже 100 спрайтов');return}
      before();
      const next={...s,id:uid(),name:(s.name.slice(0,24)+' копия'),x:limit(s.x+20,-240,240),scripts:s.scripts.map(list=>list.map(cloneBlock)),positions:{}};
      next.variables=structuredClone(s.variables);
      next.wardrobe=[...s.wardrobe];
      uniqueCopiedProcedures(next.scripts);
      next.scripts.forEach((list,i)=>{const at=s.positions[s.scripts[i][0].id];if(at)next.positions[list[0].id]={...at}});
      p.sprites.push(next);selected=next.id;activeStack=null;changed();
    }],
    ['trash','Удалить спрайт',()=>removeSprite(s)]
  ],anchor);
}

async function readAsset(file,kind){
  if(file.size>15e6)throw Error('Размер файла превышает 15 МБ');
  const url=URL.createObjectURL(file), image=new Image();
  try{
    image.src=url;await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)throw Error('Изображение не читается');
    const metadata={id:'user-'+uid(),name:file.name.replace(/\.[^.]+$/,'').slice(0,60)||'Изображение',kind};
    if(file.size<745000&&Math.max(image.naturalWidth,image.naturalHeight)<=4096&&['image/png','image/jpeg','image/webp'].includes(file.type)){
      const src=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>fail(reader.error);reader.readAsDataURL(file)});
      return {...metadata,src};
    }
    const canvas=document.createElement('canvas'),max=kind==='backgrounds'?4096:2048;
    const scale=Math.min(1,max/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,canvas.width,canvas.height);
    let src=canvas.toDataURL('image/webp',.91);
    while(src.length>1e6&&Math.max(canvas.width,canvas.height)>480){
      canvas.width=Math.max(1,Math.floor(canvas.width*.8));canvas.height=Math.max(1,Math.floor(canvas.height*.8));ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,canvas.width,canvas.height);src=canvas.toDataURL('image/webp',.89);
    }
    if(src.length>1e6)throw Error('Изображение слишком большое после обработки');
    return {...metadata,src};
  }finally{URL.revokeObjectURL(url)}
}
let uploadKind,uploading=false;
function importFor(kind){
  if(uploading)return;
  uploadKind=kind;$('assetInput').click();
}
function installImages(images,kind,costumeFor){
  const existing=p.customAssets;
  let total=[...existing,...p.sounds].reduce((sum,item)=>sum+mediaBytes(item),0);
  const added=images.filter(asset=>{
    const size=mediaBytes(asset);
    if(total+size>MAX_MEDIA_BYTES)return false;
    total+=size;return true;
  }).slice(0,100-existing.length);
  if(!added.length)return 0;
  before();p.customAssets=[...existing,...added];p.assetScope='project';libraryTab=kind;
  if(kind==='backgrounds')p.background=added[0].id;
  else if(costumeFor){
    costumeFor.asset=added[0].id;
    costumeFor.wardrobe=[...costumeFor.wardrobe,added[0].id];
  }else{
    for(const [index,asset] of added.slice(0,100-p.sprites.length).entries()){
      const s=sprite(asset.id,limit(index*45-45,-220,220),-60,p.customAssets);
      if(nativeWorld()){s.x=index*16;s.y=6;s.modelDepth=0} s.name=s.name.slice(0,30);p.sprites.push(s);selected=s.id;
    }
    activeStack=null;
  }
  changed();return added.length;
}
function openSpriteMenu(){menu('Добавить спрайт',[
 ['library','Выбрать в библиотеке',pickSprite],['upload','Загрузить с компьютера',()=>importFor('characters')],['pencil','Нарисовать спрайт',()=>paintAsset('characters')]
])}
function wireResources(){
  $('uploadAsset').onclick=()=>libraryTab==='sounds'?$('soundInput').click():importFor(libraryTab);
  $('drawAsset').onclick=()=>{if(libraryTab!=='sounds')paintAsset(libraryTab)};
  $('addSprite').onclick=openSpriteMenu;
  $('assetInput').onchange=async e=>{
    const files=[...e.target.files],kind=uploadKind,target=p.id,scene=p.sceneKey;
    e.target.value='';
    if(!files.length)return;
    if(nativeWorld()){toast('Это 2D-файлы. Для 3D-сцены используйте GLB / GLTF.');return}
    uploading=true;
    const imported=[];
    let rejected=0;
    try{
      for(const file of files.slice(0,30)){
        try{imported.push(await readAsset(file,kind))}catch{rejected++}
      }
      rejected+=Math.max(0,files.length-30);
      if(target!==p.id||scene!==p.sceneKey){toast('Сцена сменилась во время загрузки');return}
      const count=installImages(imported,kind);
      rejected+=imported.length-count;
      if(!count){toast('Не удалось загрузить изображения. Проверьте формат и размер.');return}
      toast('Загружено: '+count+(rejected?' · пропущено: '+rejected:''));
    }finally{uploading=false}
  };
  const stage=$('stage');
  stage.addEventListener('contextmenu',e=>{
    if(playingFile)return;
    e.preventDefault();
    const a=stageActor(coords(e)),s=p.sprites.find(v=>v.id===a?.id);
    if(s){spriteContext(s,e,stage);return}
    contextMenu(e,[
      ['upload','Загрузить фон',()=>importFor('backgrounds')],
      ['upload','Загрузить спрайт',()=>importFor('characters')],
      ['pencil','Нарисовать фон',()=>paintAsset('backgrounds')],
      ['trash','Убрать фон',()=>$('clearBg').click(),p.background==='none']
    ],stage);
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#contextMenu'))closeContext()});
  window.addEventListener('resize',closeContext);
  $('contextMenu').addEventListener('keydown',e=>{
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();
    const buttons=[...$('contextMenu').querySelectorAll('button:not(:disabled)')];
    if(!buttons.length)return;
    let index=buttons.indexOf(document.activeElement);
    if(e.key==='Home')index=0;
    else if(e.key==='End')index=buttons.length-1;
    else index=(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
    buttons[index].focus();
  });
}

function revealBlock(id){
  const el=blockElement(id);
  if(!el)return;
  const workspace=$('workspace'),outer=workspace.getBoundingClientRect(),rect=el.getBoundingClientRect();
  workspace.scrollBy(rect.left<outer.left?rect.left-outer.left-22:rect.right>outer.right?rect.right-outer.right+22:0,
    rect.top<outer.top?rect.top-outer.top-22:rect.bottom>outer.bottom?rect.bottom-outer.bottom+22:0);
}
function wirePanels(){
  const labels={palette:'панели блоков',stage:'сцены',sprites:'спрайтов',library:'библиотеки'};
  for(const node of document.querySelectorAll('[data-scale]')){
    const key=node.dataset.scale;
    const select=selectField(Object.fromEntries([50,65,80,90,100,110,125,150,175,200].map(n=>[n,n+'%'])),pref(key+'-scale','100'));
    select.className='panel-scale';
    select.ariaLabel=select.title='Масштаб '+labels[key];
    const apply=()=>document.documentElement.style.setProperty('--'+key+'-scale',(+select.value||100)/100);
    select.onchange=()=>{apply();preference(key+'-scale',select.value)};
    apply();node.append(select);
  }
  const workarea=document.querySelector('.workarea');
  for(const [kind,side,min,max,start] of [['scene',-1,235,620,350],['palette',1,175,480,264]]){
    const separator=document.querySelector('.'+kind+'-divider');
    const panel=document.querySelector(kind==='scene'?'.scene-column':'.palette-panel');
    const constrain=n=>{
      const other=document.querySelector(kind==='scene'?'.palette-panel':'.scene-column').offsetWidth;
      return limit(Math.round(n),min,Math.max(min,Math.min(max,workarea.clientWidth-other-310)));
    };
    const apply=n=>{
      workarea.style.setProperty('--'+kind+'-width',n+'px');
      separator.setAttribute('aria-valuenow',n);
    };
    const savedWidth=Number(pref(kind+'-width','0'));
    if(savedWidth)apply(limit(savedWidth,min,max));
    separator.setAttribute('aria-valuemin',min);
    separator.setAttribute('aria-valuemax',max);
    if(!savedWidth)separator.setAttribute('aria-valuenow',panel.offsetWidth||start);
    let origin;
    separator.onpointerdown=e=>{
      if(e.button!==0)return;
      origin={x:e.clientX,width:panel.offsetWidth};separator.setPointerCapture(e.pointerId);
      separator.classList.add('resizing');e.preventDefault();
    };
    separator.onpointermove=e=>{if(origin)apply(constrain(origin.width+side*(e.clientX-origin.x)))};
    const finish=()=>{
      if(!origin)return;
      origin=null;separator.classList.remove('resizing');preference(kind+'-width',panel.offsetWidth);
    };
    separator.onpointerup=finish;separator.onlostpointercapture=finish;
    separator.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
      e.preventDefault();
      const next=constrain(e.key==='Home'?start:panel.offsetWidth+side*(e.key==='ArrowRight'?16:-16));
      apply(next);preference(kind+'-width',next);
    };
  }
}



