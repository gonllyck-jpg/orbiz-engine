'use strict';

function sceneData(source){
  const {sceneKey,sceneTitle,background,sprites,variables}=source;
  return {sceneKey,sceneTitle,background,sprites,variables};
}
function orderedScenes(project=p){
  const byKey=new Map([sceneData(project),...project.scenes].map(scene=>[scene.sceneKey,scene]));
  return project.sceneOrder.map(key=>byKey.get(key)).filter(Boolean);
}
function setEditorScene(scene){
  const outgoing=sceneData(p);
  p.scenes=p.scenes.filter(item=>item.sceneKey!==scene.sceneKey);
  p.scenes.push(outgoing);Object.assign(p,scene);
  selected=p.sprites[0]?.id;activeStack=null;chosen.clear();blockClipboard=[];selectionAnchor=null;
  $('workspace').scrollTo(0,0);
}
function switchRuntimeScene(label,payload){
  const pool=orderedScenes(),current=pool.findIndex(scene=>scene.sceneKey===runtime.sceneKey);
  const term=label.toLowerCase().trim();
  const destination=['next','следующая'].includes(term)?pool[(current+1)%pool.length]:
    ['previous','предыдущая'].includes(term)?pool[(current-1+pool.length)%pool.length]:
    pool.find(scene=>scene.sceneTitle.toLowerCase()===term||scene.sceneKey===label);
  if(!destination)throw Error('Не найдена сцена «'+label+'»');
  if(destination.sceneKey!==runtime.sceneKey)runtime.start({...p,...destination},false,{payload});
}
function sceneDialog(){
  const body=dialog('Сцены проекта');
  const scenes=orderedScenes();
  for(const scene of scenes){
    const row=document.createElement('div');row.className='scene-row';
    const current=scene.sceneKey===p.sceneKey;
    const open=actionButton(scene.sceneTitle,()=>{
      if(!current){before();setEditorScene(scene);changed()}
      $('dialog').close();
    },'menu-item','monitor');
    if(current)open.setAttribute('aria-current','true');
    row.append(open,iconButton('Переименовать '+scene.sceneTitle,'pencil',()=>sceneForm(scene)));
    if(scenes.length>1)row.append(iconButton('Удалить '+scene.sceneTitle,'trash',()=>confirmAction('Удалить «'+scene.sceneTitle+'»?','Скрипты и спрайты этой сцены будут удалены. Ctrl+Z восстанавливает сцену.',()=>{
      before();
      if(current)setEditorScene(scenes.find(item=>item.sceneKey!==scene.sceneKey));
      p.scenes=p.scenes.filter(item=>item.sceneKey!==scene.sceneKey);
      p.sceneOrder=p.sceneOrder.filter(key=>key!==scene.sceneKey);
      changed();sceneDialog();
    })));
    body.append(row);
  }
  if(scenes.length<20)body.append(actionButton('Добавить сцену',()=>sceneForm(null),'primary','plus'));
}
function sceneForm(scene){
  const body=dialog(scene?'Имя сцены':'Новая сцена');
  const input=fieldRow(body,'Название',formInput(scene?.sceneTitle??''));
  input.maxLength=50;input.placeholder='Например, Второй уровень';
  const error=document.createElement('p');error.className='form-error';body.append(error);
  const save=()=>{
    const value=input.value.trim();
    if(!value||orderedScenes().some(item=>item.sceneKey!==scene?.sceneKey&&item.sceneTitle.toLowerCase()===value.toLowerCase())){
      error.textContent='Укажите уникальное название';return;
    }
    before();
    if(scene){
      const source=scene.sceneKey===p.sceneKey?p:p.scenes.find(item=>item.sceneKey===scene.sceneKey);
      const old=source.sceneTitle;
      source.sceneTitle=value;
      allBlocks(b=>{if(b.type==='sceneChange'&&b.params.sceneName===old)b.params.sceneName=value});
    }else{
      const newScene=sceneData(project(false));
      newScene.sceneTitle=value;p.sceneOrder.push(newScene.sceneKey);setEditorScene(newScene);
    }
    changed();sceneDialog();
  };
  body.append(actionButton('Сохранить',save,'primary'));
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save()}};
  input.focus();input.select();
}
