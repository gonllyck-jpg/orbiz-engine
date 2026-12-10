'use strict';

const panelNames={palette:'Блоки',scripts:'Скрипты',stage:'Сцена',sprites:'Спрайты',library:'Библиотека'};
const panelSelectors={palette:'.palette-panel',scripts:'.script-panel',stage:'.stage-panel',sprites:'.sprites-panel',library:'#library'};
const standardLayout={
  cols:[23,23,23,31],rows:[304,235,144,234],
  panels:{palette:[1,1,1,2],scripts:[2,1,2,2],stage:[4,1,1,1],sprites:[4,2,1,1],library:[1,3,4,1]}
};
const layoutPresets={
  left:{cols:[31,23,23,23],rows:[304,235,144,234],panels:{stage:[1,1,1,1],sprites:[1,2,1,1],scripts:[2,1,2,2],palette:[4,1,1,2],library:[1,3,4,1]}},
  top:{cols:[22,25,25,28],rows:[360,320,180,144],panels:{stage:[1,1,3,1],sprites:[4,1,1,1],palette:[1,2,1,2],scripts:[2,2,3,2],library:[1,4,4,1]}}
};
const gridCount=4;
const partsOfLayout=()=>Object.fromEntries(Object.entries(panelSelectors).map(([id,selector])=>[id,document.querySelector(selector)]));
const withinGrid=([x,y,w,h])=>[x,y,w,h].every(Number.isInteger)&&Math.min(x,y,w,h)>=1&&x+w<=gridCount+1&&y+h<=gridCount+1;
function overlaps([x,y,w,h],[a,b,c,d]){
  return x<a+c&&x+w>a&&y<b+d&&y+h>b;
}
function validLayout(layout){
  if(!layout||!Array.isArray(layout.cols)||!Array.isArray(layout.rows)||layout.cols.length!==gridCount||layout.rows.length!==gridCount)return false;
  if(!layout.cols.every(n=>Number.isInteger(n)&&n>=14&&n<=58)||!layout.rows.every(n=>Number.isInteger(n)&&n>=140&&n<=680))return false;
  const areas=Object.keys(panelNames).map(id=>layout.panels?.[id]);
  return areas.every((area,i)=>Array.isArray(area)&&area.length===4&&withinGrid(area)&&areas.slice(0,i).every(other=>!overlaps(area,other)));
}
function readLayout(){
  try{
    const layout=JSON.parse(pref('workspace-layout','null'));
    return validLayout(layout)?layout:null;
  }catch{return null}
}
function positionPanel(panels,id,next){
  if(!withinGrid(next))return null;
  const conflicts=Object.keys(panels).filter(key=>key!==id&&overlaps(panels[key],next));
  if(conflicts.length>1)return null;
  const updated={...panels,[id]:next};
  if(conflicts.length){
    const key=conflicts[0],previous=panels[id],other=panels[key];
    const swapped=[previous[0],previous[1],other[2],other[3]];
    if(!withinGrid(swapped)||Object.keys(updated).some(panel=>panel!==key&&overlaps(swapped,updated[panel])))return null;
    updated[key]=swapped;
  }
  return updated;
}
function applyLayout(layout){
  const workarea=document.querySelector('.workarea');
  const parts=partsOfLayout();
  const custom=Boolean(layout);
  workarea.toggleAttribute('data-custom-layout',custom);
  if(custom){
    workarea.append(parts.library);
    workarea.style.setProperty('--layout-cols',layout.cols.map(n=>'minmax(0,'+n+'fr)').join(' '));
    const last=Math.max(...Object.values(layout.panels).map(([,row,,height])=>row+height-1));
    workarea.style.setProperty('--layout-rows',layout.rows.slice(0,last).map(n=>n+'px').join(' '));
    for(const [id,panel] of Object.entries(parts)){
      const [x,y,w,h]=layout.panels[id];
      panel.style.setProperty('--placement',y+' / '+x+' / span '+h+' / span '+w);
      panel.style.setProperty('--panel-order',(y-1)*gridCount+x);
    }
  }else{
    $('tour').after(parts.library);
    workarea.style.removeProperty('--layout-cols');workarea.style.removeProperty('--layout-rows');
    for(const panel of Object.values(parts)){
      panel.style.removeProperty('--placement');panel.style.removeProperty('--panel-order');
    }
  }
}
function layoutDialog(){
  const body=dialog('Компоновка редактора');
  const current=readLayout();
  let draft=structuredClone(current??standardLayout),selected='scripts',custom=Boolean(current),gesture;
  const editor=document.createElement('div');editor.className='layout-editor';body.append(editor);
  const presets=document.createElement('div');presets.className='layout-presets';
  const grid=document.createElement('div');grid.className='layout-map';grid.setAttribute('aria-label','Схема панелей');
  const inspector=document.createElement('div');inspector.className='layout-settings';
  const panelPick=selectField(panelNames,selected);panelPick.ariaLabel='Панель';
  fieldRow(inspector,'Панель',panelPick);
  const coordinates=document.createElement('div');coordinates.className='layout-coordinates';
  const properties=['Колонка','Строка','Ширина в клетках','Высота в клетках'].map(label=>{
    const input=selectField({1:'1',2:'2',3:'3',4:'4'},'1');input.ariaLabel=label;
    fieldRow(coordinates,label,input);return input;
  });
  inspector.append(coordinates);
  const error=document.createElement('p');error.className='form-error layout-error';error.setAttribute('role','status');
  const details=document.createElement('details');
  const summary=document.createElement('summary');summary.textContent='Пропорции рядов и колонок';details.append(summary);
  const tracks=document.createElement('div');tracks.className='layout-tracks';details.append(tracks);
  const actions=document.createElement('div');actions.className='row-end';
  actions.append(actionButton('Отмена',()=>$('dialog').close(),'outline'),actionButton('Применить',()=>{
    const value=custom?draft:null;
    preference('workspace-layout',JSON.stringify(value));applyLayout(value);$('dialog').close();
    toast('Компоновка сохранена');
  },'primary','check'));
  const hint=document.createElement('p');hint.className='dialog-hint';
  hint.textContent='Перетащите панель по схеме или укажите её положение и размер. На узком экране панели идут сверху вниз в порядке схемы.';
  editor.append(presets,hint,grid,inspector,details,error,actions);

  function choose(id){
    selected=id;panelPick.value=id;
    const values=draft.panels[id];
    properties.forEach((select,index)=>{select.value=String(values[index])});
    for(const tile of grid.querySelectorAll('.layout-tile'))tile.setAttribute('aria-pressed',String(tile.dataset.panel===id));
  }
  function targetAt(x,y){
    const cells=[...grid.querySelectorAll('.layout-cell')];
    const cell=cells.find(cell=>{
      const r=cell.getBoundingClientRect();
      return x>=r.left-3&&x<=r.right+3&&y>=r.top-3&&y<=r.bottom+3;
    });
    return cell?[Number(cell.dataset.x),Number(cell.dataset.y)]:null;
  }
  function update(id,next){
    const result=positionPanel(draft.panels,id,next);
    if(!result){error.textContent='Здесь панель не помещается. Выберите другое место или уменьшите размер.';choose(id);return false}
    error.textContent='';draft.panels=result;custom=true;paintMap();return true;
  }
  function highlight(target,id){
    for(const cell of grid.querySelectorAll('.layout-cell')){
      cell.classList.remove('drop-valid','drop-invalid');
      if(!target)continue;
      const [, ,w,h]=draft.panels[id],x=Number(cell.dataset.x),y=Number(cell.dataset.y);
      if(x>=target[0]&&x<target[0]+w&&y>=target[1]&&y<target[1]+h){
        cell.classList.add(positionPanel(draft.panels,id,[...target,w,h])?'drop-valid':'drop-invalid');
      }
    }
  }
  function paintMap(){
    grid.replaceChildren();
    grid.style.setProperty('--preview-cols',draft.cols.map(n=>'minmax(0,'+n+'fr)').join(' '));
    grid.style.setProperty('--preview-rows',draft.rows.map(n=>'minmax(0,'+n+'fr)').join(' '));
    for(let y=1;y<=gridCount;y++)for(let x=1;x<=gridCount;x++){
      const cell=actionButton('',()=>update(selected,[x,y,...draft.panels[selected].slice(2)]),'layout-cell');
      cell.ariaLabel='Колонка '+x+', строка '+y;
      cell.tabIndex=-1;
      cell.dataset.x=x;cell.dataset.y=y;cell.style.gridArea=y+' / '+x;
      grid.append(cell);
    }
    for(const [id,[x,y,w,h]] of Object.entries(draft.panels)){
      const tile=actionButton(panelNames[id],()=>choose(id),'layout-tile');
      tile.style.gridArea=y+' / '+x+' / span '+h+' / span '+w;
      tile.dataset.panel=id;
      tile.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        const hit=targetAt(e.clientX,e.clientY)||[x,y];
        gesture={id:e.pointerId,panel:id,offset:[hit[0]-x,hit[1]-y],start:[e.clientX,e.clientY],moved:false};
        choose(id);tile.setPointerCapture(e.pointerId);
      };
      tile.onpointermove=e=>{
        if(gesture?.id!==e.pointerId)return;
        if(Math.hypot(e.clientX-gesture.start[0],e.clientY-gesture.start[1])>=6)gesture.moved=true;
        if(!gesture.moved)return;
        const hit=targetAt(e.clientX,e.clientY);
        gesture.target=hit?.map((at,i)=>at-gesture.offset[i]);
        tile.classList.add('layout-moving');
        highlight(gesture.target,id);
      };
      const finish=e=>{
        if(gesture?.id!==e.pointerId)return;
        const target=e.type==='pointerup'&&gesture.moved&&gesture.target;
        gesture=null;tile.classList.remove('layout-moving');highlight(null,id);
        if(target)update(id,[...target,w,h]);
      };
      tile.onpointerup=finish;tile.onlostpointercapture=finish;tile.onpointercancel=finish;
      grid.append(tile);
    }
    choose(selected);
  }
  function paintTracks(){
    tracks.replaceChildren();
    for(const [key,label,low,high] of [['cols','Ширина колонки',14,58],['rows','Высота ряда, px',140,680]]){
      for(const [index,value] of draft[key].entries()){
        const input=formInput(value,'number',low,high);
        input.ariaLabel=label+' '+(index+1);
        fieldRow(tracks,input.ariaLabel,input);
        input.onchange=()=>{
          const n=limit(Math.round(Number(input.value)||value),low,high);
          draft[key][index]=n;input.value=n;custom=true;paintMap();
        };
      }
    }
  }
  function preset(layout,explicit){
    draft=structuredClone(layout);custom=explicit;error.textContent='';paintMap();paintTracks();
  }
  presets.append(actionButton('Стандартная',()=>preset(standardLayout,false),'outline'),
    actionButton('Сцена слева',()=>preset(layoutPresets.left,true),'outline'),
    actionButton('Сцена сверху',()=>preset(layoutPresets.top,true),'outline'));
  panelPick.onchange=()=>choose(panelPick.value);
  properties.forEach(input=>input.onchange=()=>update(selected,properties.map(field=>Number(field.value))));
  paintMap();paintTracks();
}
function wireLayout(){
  $('layoutSettings').onclick=layoutDialog;
  applyLayout(playingFile?null:readLayout());
}
