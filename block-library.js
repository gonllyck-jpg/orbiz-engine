'use strict';

function exportBlockLibrary(){
  const scripts=procedures().map(({sprite,head})=>sprite.scripts.find(list=>list[0]===head));
  if(!scripts.length){toast('Сначала создайте хотя бы один свой блок');return}
  const references=new Set();
  for(const list of scripts)visitBlocks(list,command=>{
    for(const value of Object.values(command.params))if(typeof value==='string')references.add(value);
    for(const expr of Object.values(command.expr||{}))visitExpressions(expr,node=>{
      if(typeof node.value==='string')references.add(node.value);
      if(isReference(node.value))references.add(node.value.key);
    });
  });
  const included=asset=>references.has(asset.id)||references.has(asset.name);
  const data={format:'orbiz-blocks',version:1,scripts,customAssets:p.customAssets.filter(included),sounds:p.sounds.filter(included)};
  downloadBlob(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),fileTitle(p.title)+'.orbiz-blocks');
}
function mergeMedia(current,incoming){
  if(!Array.isArray(incoming))throw Error('Неверные ресурсы библиотеки');
  const byId=new Map(current.map(item=>[item.id,item]));
  for(const item of incoming){
    if(!item||typeof item.id!=='string')throw Error('Неверный ресурс');
    const same=byId.get(item.id);
    if(same&&(same.src!==item.src||same.kind!==item.kind))throw Error('Два разных ресурса используют один идентификатор');
    if(!same)byId.set(item.id,item);
  }
  return [...byId.values()];
}
function installBlockLibrary(data,sprite){
  if(data?.format!=='orbiz-blocks'||data.version!==1||!Array.isArray(data.scripts)||!data.scripts.length||
     data.scripts.some(list=>list?.[0]?.type!=='define'))throw Error('Файл не является библиотекой Orbiz');
  const customAssets=mergeMedia(p.customAssets,data.customAssets??[]);
  const sounds=mergeMedia(p.sounds,data.sounds??[]);
  if(customAssets.length>100||sounds.length>50||[...customAssets,...sounds].reduce((sum,item)=>sum+mediaBytes(item),0)>MAX_MEDIA_BYTES)
    throw Error('Для библиотеки не хватает места в проекте');
  const seed=project(false);
  seed.customAssets=customAssets;seed.sounds=sounds;seed.sprites[0].scripts=data.scripts;
  const loaded=validated(seed);
  const scripts=loaded.sprites[0].scripts;
  const names=new Set(procedures().map(({head})=>head.params.label.trim().toLowerCase()));
  for(const list of scripts){
    const label=list[0].params.label.trim();
    if(!label||names.has(label.toLowerCase()))throw Error('Повторяющееся имя блока «'+label+'»');
    names.add(label.toLowerCase());
  }
  let count=0;
  allBlocks(()=>count++);
  for(const list of scripts)visitBlocks(list,()=>count++);
  if(count>4000)throw Error('В библиотеке слишком много блоков для этого проекта');
  before();
  p.customAssets=loaded.customAssets;p.sounds=loaded.sounds;
  for(const list of scripts){
    const blocks=list.map(cloneBlock);
    blocks.forEach(initBlockData);
    sprite.scripts.push(blocks);activeStack=blocks[0].id;
  }
  category='custom';$('blockSearch').value='';changed();revealBlock(activeStack);
  return scripts.length;
}
function wireBlockLibraries(){
  $('blocksInput').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    const project=p.id,scene=p.sceneKey,current=actor();
    if(!current){toast('Сначала выберите спрайт');return}
    try{
      if(file.size>32e6)throw Error('Слишком большой файл библиотеки');
      const data=JSON.parse(await file.text());
      if(p.id!==project||p.sceneKey!==scene||actor()!==current)throw Error('Выбран другой спрайт');
      const count=installBlockLibrary(data,current);
      toast('Импортировано определений: '+count);
    }catch(error){toast(error.message||'Не удалось открыть библиотеку',4500)}
  };
}
function blockLibraryMenu(){
  menu('Библиотека блоков',[
    ['upload','Импортировать библиотеку',()=>$('blocksInput').click()],
    ['download','Сохранить свои блоки',exportBlockLibrary]
  ]);
}

