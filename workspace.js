'use strict';

const blockElements = () => [...$('scripts').querySelectorAll('.block[data-id]')];
const blockElement = id => $('scripts').querySelector('[data-id="' + id + '"]');
const point = (x, y) => {
  const box = $('scripts').getBoundingClientRect();
  return {x:(x-box.left)/zoom, y:(y-box.top)/zoom};
};
const fitted = ({x,y}) => ({x:limit(Math.round(x),0,50000),y:limit(Math.round(y),0,50000)});
function blockPosition(id) {
  const rect = blockElement(id).getBoundingClientRect();
  return point(rect.left,rect.top);
}
function positions() { return actor().positions ??= {}; }

function selectedParts() {
  const parts = [];
  function scan(list) {
    for (const b of list) {
      if (chosen.has(b.id)) parts.push({b,list});
      else for(const children of childLists(b))scan(children);
    }
  }
  for (const list of actor()?.scripts || []) scan(list);
  return parts;
}

function runs(parts) {
  const groups = [];
  for (const item of parts) {
    const previous = groups.at(-1);
    const index = item.list.indexOf(item.b);
    if (previous?.list === item.list && previous.end === index) {
      previous.items.push(item.b);
      previous.end++;
    } else {
      groups.push({list:item.list, end:index+1, items:[item.b], at:blockPosition(item.b.id)});
    }
  }
  return groups;
}

function extractParts(parts) {
  const s = actor(), positionMap = positions();
  const removal = new Set(parts.map(part => part.b));
  for (const list of new Set(parts.map(part => part.list))) {
    const original = list[0].id;
    const remaining = list.filter(b => !removal.has(b));
    if (s.scripts.includes(list) && list[0] !== remaining[0]) {
      delete positionMap[original];
      if (remaining.length) positionMap[remaining[0].id] = fitted(blockPosition(remaining[0].id));
    }
    list.splice(0, list.length, ...remaining);
  }
  s.scripts = s.scripts.filter(list => list.length);
}

function captureSelection() {
  return runs(selectedParts()).map(({at,items}) => ({at,items:items.map(cloneBlock)}));
}
function deleteSelection() {
  const parts = selectedParts();
  if (!parts.length) return;
  removeParts(parts);
}
function removeParts(parts) {
  before();
  extractParts(parts);
  chosen.clear();
  changed();
}
function addFreeStack(items, at) {
  actor().scripts.push(items);
  positions()[items[0].id] = fitted(at);
  activeStack = items[0].id;
}
function duplicateSelection() {
  const groups = captureSelection();
  if (!groups.length) return;
  before();
  chosen.clear();
  uniqueCopiedProcedures(groups.map(group=>group.items));
  for (const {items,at} of groups) {
    addFreeStack(items,{x:at.x+28,y:at.y+28});
    items.forEach(b => chosen.add(b.id));
  }
  changed();
}
function pasteSelection(at) {
  if (!actor() || !blockClipboard.length) return;
  const origin = {x:Math.min(...blockClipboard.map(g=>g.at.x)),y:Math.min(...blockClipboard.map(g=>g.at.y))};
  at ??= {x:Math.max(origin.x+28,$('workspace').scrollLeft/zoom+24),y:Math.max(origin.y+28,$('workspace').scrollTop/zoom+24)};
  before();
  chosen.clear();
  const groups=blockClipboard.map(({at,items})=>({at,items:items.map(cloneBlock)}));
  uniqueCopiedProcedures(groups.map(group=>group.items));
  for (const entry of groups) {
    const items = entry.items;
    items.forEach(initBlockData);
    addFreeStack(items,{x:at.x+entry.at.x-origin.x,y:at.y+entry.at.y-origin.y});
    items.forEach(b => chosen.add(b.id));
  }
  changed();
}

function attachBlocks(items,destination) {
  const dest=locate(destination.id);
  const list=destination.inside?dest.b[destination.branch||'body']:dest.list;
  const index=destination.inside?list.length:dest.i+Number(destination.after);
  if(index===0&&list.length&&actor().scripts.includes(list)){
    const previous=list[0].id;
    positions()[items[0].id]=positions()[previous];
    delete positions()[previous];
  }
  list.splice(index,0,...items);
  activeStack=actor().scripts.find(stack=>locate(dest.b.id,[stack]))?.[0].id;
}

function moveParts(parts, groups, dx, dy, destination) {
  before();
  extractParts(parts);
  if(destination){
    attachBlocks(parts.map(({b})=>b),destination);
    changed();
    return;
  }
  // Keep the relative spacing when a group reaches the edge of the canvas.
  dx=limit(dx,-Math.min(...groups.map(g=>g.at.x)),50000-Math.max(...groups.map(g=>g.at.x)));
  dy=limit(dy,-Math.min(...groups.map(g=>g.at.y)),50000-Math.max(...groups.map(g=>g.at.y)));
  for (const {at,items} of groups) addFreeStack(items,{x:at.x+dx,y:at.y+dy});
  changed();
}

function renderFreeScripts() {
  const root = $('scripts'), s = actor();
  $('scriptOwner').textContent=s?.name||'—';
  root.replaceChildren();
  root.style.zoom=zoom;
  root.style.width='100%';
  root.style.height='100%';
  const next = {x:32,y:34};
  let right=0,bottom=0;
  for (const list of s?.scripts || []) {
    const wrap=document.createElement('div'), id=list[0].id;
    wrap.className='script-stack';
    wrap.dataset.stack=id;
    if (!eventBlock(list[0])) wrap.title='Отдельная группа блоков. Присоедините к событию для запуска.';
    list.forEach((b,index)=>{
      const element=makeBlock(b);
      if(index===0)(b.body?element.firstElementChild:element).dataset.stackStart='';
      wrap.append(element);
    });
    root.append(wrap);
    const pos=positions()[id]??={...next};
    wrap.style.left=pos.x+'px';
    wrap.style.top=pos.y+'px';
    const height=wrap.offsetHeight;
    next.y=Math.max(next.y,pos.y+height+44);
    right=Math.max(right,pos.x+wrap.offsetWidth);
    bottom=Math.max(bottom,pos.y+height);
  }
  if (!s?.scripts.length) {
    const tip=document.createElement('p');
    tip.className='empty-script';
    tip.textContent=s?'Перетащите блок сюда или выберите его в палитре.':'Добавьте спрайт на сцену.';
    root.append(tip);
  }
  root.style.width='max(100%, '+(right+300)+'px)';
  root.style.height='max(100%, '+(bottom+260)+'px)';
  $('zoomValue').textContent=Math.round(zoom*100)+'%';
  syncSelection();
  $('undo').disabled=!history.length;
  $('redo').disabled=!future.length;
}

function fitWorkspace(){
  const stacks=[...$('scripts').querySelectorAll('.script-stack')];
  if(!stacks.length){setZoom(1);return}
  const workspace=$('workspace');
  const left=Math.min(...stacks.map(stack=>stack.offsetLeft));
  const top=Math.min(...stacks.map(stack=>stack.offsetTop));
  const right=Math.max(...stacks.map(stack=>stack.offsetLeft+stack.offsetWidth));
  const bottom=Math.max(...stacks.map(stack=>stack.offsetTop+stack.offsetHeight));
  const ratio=Math.min((workspace.clientWidth-48)/(right-left),(workspace.clientHeight-48)/(bottom-top),1);
  setZoom(Math.floor(ratio*10)/10);
  workspace.scrollTo(Math.max(0,left*zoom-22),Math.max(0,top*zoom-22));
}
function arrangeStacks(){
  const stacks=[...$('scripts').querySelectorAll('.script-stack')];
  if(!stacks.length)return;
  const width=$('workspace').clientWidth/zoom-22;
  let x=28,y=30,rowHeight=0;
  before();
  for(const stack of stacks){
    if(x>28&&x+stack.offsetWidth>width){x=28;y+=rowHeight+35;rowHeight=0}
    positions()[stack.dataset.stack]={x,y};
    x+=stack.offsetWidth+28;rowHeight=Math.max(rowHeight,stack.offsetHeight);
  }
  changed();$('workspace').scrollTo(0,0);
}

function dropDestination(x,y,{blocked=new Set(),event=false,canJoin=true,front,back}={}){
  if(!canJoin)return null;
  const workspace=$('workspace');
  const hit=document.elementFromPoint(x,y);
  if(!workspace.contains(hit))return null;
  const node=hit.closest('.block[data-id]');
  const body=hit.closest('.branch-body,.branch-end,.branch-else');
  const allowed=(element,after)=>!blocked.has(element.dataset.id)&&!element.classList.contains('variable-chip')&&
    (event?!after&&element.hasAttribute('data-stack-start')&&!element.classList.contains('hat'):after||!element.classList.contains('hat'));
  if(!node&&body&&!event&&!blocked.has(body.dataset.parent))return {element:body,id:body.dataset.parent,inside:true,branch:body.dataset.branch};

  const area=workspace.getBoundingClientRect();
  const reach=limit(23*zoom,16,34);
  let best=null,score=Infinity;
  for(const element of blockElements()){
    if(blocked.has(element.dataset.id))continue;
    const first=element.getBoundingClientRect();
    if(first.right<area.left||first.left>area.right||first.top>area.bottom)continue;
    const last=element.parentElement.classList.contains('branch')&&element.parentElement.firstElementChild===element
      ?element.parentElement.getBoundingClientRect():first;
    for(const after of [false,true]){
      if(!allowed(element,after))continue;
      const edge=after?last.bottom:first.top;
      if(edge<area.top||edge>area.bottom)continue;
      const probe=(after?front:back)??{x,y};
      const distanceY=Math.abs(edge-probe.y);
      const distanceX=front?Math.abs(first.left-probe.x):Math.max(first.left-x,x-first.right,0);
      const reachX=front?Math.max(34,58*zoom):20;
      if(distanceY>reach||distanceX>reachX)continue;
      const weight=distanceY+distanceX*.4;
      if(weight>=score)continue;
      score=weight;
      best={element,id:element.dataset.id,after};
    }
  }
  if(best)return best;
  if(node){
    const rect=node.getBoundingClientRect();
    const after=!event&&(node.classList.contains('hat')||y>=rect.top+rect.height/2);
    if(allowed(node,after))return {element:node,id:node.dataset.id,after};
  }
  if(body&&!event&&!blocked.has(body.dataset.parent))return {element:body,id:body.dataset.parent,inside:true,branch:body.dataset.branch};
  return null;
}

function showDropDestination(target){
  if(!target)return;
  target.element.classList.add('drag-target',target.inside?'snap-inside':target.after?'snap-below':'snap-above');
  if(target.after&&target.element.parentElement.classList.contains('branch')){
    target.element.parentElement.classList.add('drag-target','snap-below');
    target.element.classList.remove('drag-target','snap-below');
  }
}

function wireWorkspace() {
  const workspace=$('workspace');
  let gesture=null;
  const marquee=document.createElement('div');
  marquee.className='marquee';
  marquee.hidden=true;
  workspace.append(marquee);
  const preview=document.createElement('div');
  preview.className='drag-preview';
  preview.setAttribute('aria-hidden','true');
  document.body.append(preview);
  const palette=document.querySelector('.palette-panel');
  const paletteDrop=document.createElement('div');
  paletteDrop.className='palette-drop';
  paletteDrop.hidden=true;
  paletteDrop.textContent='Отпустите, чтобы убрать блоки со скриптов';
  palette.append(paletteDrop);

  function updateBlockDrop(g){
    const hit=document.elementFromPoint(g.x,g.y);
    const tile=hit?.closest('.sprite-tile[data-sprite]');
    const next=tile?.dataset.sprite!==selected?tile:null;
    if(g.copyTile!==next){g.copyTile?.classList.remove('drop-copy');next?.classList.add('drop-copy');g.copyTile=next}
    paletteDrop.hidden=!palette.contains(hit);
    preview.classList.toggle('returning',!paletteDrop.hidden);
    clearTargets();
    const first=preview.firstElementChild?.getBoundingClientRect();
    const groupLast=preview.children[g.groups[0].items.length-1]?.getBoundingClientRect();
    const wholeRun=g.groups.length===1;
    const hasEvent=g.parts.some(({b})=>eventBlock(b));
    const variable=g.parts.length===1&&g.parts[0].b.type==='variableChip';
    const slot=variable&&slotAt(hit);
    g.valueTarget=slot&&!g.blocked.has(slot.block.id)?slot:null;
    g.valueTarget?.slot.classList.add('drag-target','snap-value');
    g.destination=paletteDrop.hidden?dropDestination(g.x,g.y,{
      blocked:g.blocked,event:hasEvent,canJoin:!g.parts.some(({b})=>b.type==='variableChip')&&(!hasEvent||wholeRun&&eventBlock(g.parts[0].b)),
      front:first&&{x:first.left,y:first.top},
      back:groupLast&&{x:first.left,y:groupLast.bottom}
    }):null;
    showDropDestination(g.destination);
  }

  function updateGesture() {
    const g=gesture;
    const cursor=point(g.x,g.y);
    if (!g.moved && Math.hypot(g.x-g.startX,g.y-g.startY)<7) return;
    g.moved=true;
    if (g.groups) {
      if (!preview.childElementCount) {
        for (const group of g.groups) {
          for (const {id,element} of group.visuals) {
            const clone=element.cloneNode(true), at=blockPosition(id);
            clone.classList.add('ghost');
            clone.style.left=(at.x-g.origin.x)+'px';
            clone.style.top=(at.y-g.origin.y)+'px';
            preview.append(clone);
            blockElement(id).classList.add('drag-source');
          }
        }
      }
      preview.style.transform='translate('+g.x+'px,'+g.y+'px) scale('+zoom+')';
      updateBlockDrop(g);
      return;
    }
    const start=g.origin;
    const left=Math.min(start.x,cursor.x),right=Math.max(start.x,cursor.x);
    const top=Math.min(start.y,cursor.y),bottom=Math.max(start.y,cursor.y);
    Object.assign(marquee.style,{left:left*zoom+'px',top:top*zoom+'px',width:(right-left)*zoom+'px',height:(bottom-top)*zoom+'px'});
    marquee.hidden=false;
    const bounds=$('scripts').getBoundingClientRect();
    const hit=blockElements().filter(el=>{
      const rect=el.getBoundingClientRect();
      return (rect.right-bounds.left)/zoom>left && (rect.left-bounds.left)/zoom<right &&
        (rect.bottom-bounds.top)/zoom>top && (rect.top-bounds.top)/zoom<bottom;
    });
    const next=new Set(g.initial);
    for(const node of hit){
      if(g.toggle&&g.initial.has(node.dataset.id))next.delete(node.dataset.id);
      else next.add(node.dataset.id);
    }
    if(next.size!==chosen.size || [...next].some(id=>!chosen.has(id))){
      chosen=next;syncSelection();
    }
  }

  workspace.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||!$('scripts').contains(e.target)||e.target.closest('input,select,button,textarea'))return;
    const bounds=workspace.getBoundingClientRect();
    const left=bounds.left+workspace.clientLeft,top=bounds.top+workspace.clientTop;
    if(e.clientX<left||e.clientY<top||e.clientX>=left+workspace.clientWidth||e.clientY>=top+workspace.clientHeight)return;
    const node=e.target.closest('.block[data-id]'), additive=e.ctrlKey||e.metaKey||e.shiftKey||selectMode;
    const wasSelected=chosen.has(node?.dataset.id);
    if (node && !wasSelected) selectBlock(locate(node.dataset.id).b,e,node);
    if (node) activeStack=node.closest('.script-stack').dataset.stack;
    let parts=node&&chosen.has(node.dataset.id)?selectedParts():null;
    if(!additive&&parts?.length===1&&eventBlock(parts[0].b)){
      const {list}=parts[0];
      parts=list.map(b=>({b,list}));
    }
    const groups=parts&&runs(parts);
    if(groups)for(const group of groups)group.visuals=group.items.map(b=>{
      const el=blockElement(b.id);
      return {id:b.id,element:b.body?el.parentElement:el};
    });
    const blocked=new Set();
    if(parts)for(const {b} of parts)visitBlocks([b],item=>blocked.add(item.id));
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,origin:point(e.clientX,e.clientY),blocked,
      node,parts,groups,wasSelected,additive,toggle:e.ctrlKey||e.metaKey,initial:additive?new Set(chosen):new Set()};
    if(node||e.pointerType==='mouse'){
      e.preventDefault();
      (node||workspace).focus({preventScroll:true});
    }
    workspace.setPointerCapture(e.pointerId);
  });
  workspace.addEventListener('pointermove',e=>{
    if(gesture?.id!==e.pointerId)return;
    gesture.x=e.clientX;gesture.y=e.clientY;updateGesture();
  });
  function finish(e, cancelled) {
    if (gesture?.id!==e.pointerId) return;
    const g=gesture;
    if(!cancelled&&(g.x!==e.clientX||g.y!==e.clientY)){
      g.x=e.clientX;g.y=e.clientY;updateGesture();
    }
    const returning=!paletteDrop.hidden;
    const copyTo=g.copyTile&&p.sprites.find(sprite=>sprite.id===g.copyTile.dataset.sprite);
    gesture=null;
    marquee.hidden=true;
    paletteDrop.hidden=true;
    g.copyTile?.classList.remove('drop-copy');
    preview.classList.remove('returning');
    preview.replaceChildren();
    blockElements().forEach(el=>el.classList.remove('drag-source'));
    clearTargets();
    if(cancelled)return;
    if(g.moved && g.groups){
      if(copyTo){
        const groups=g.groups.map(({items})=>({items:items.map(cloneBlock)}));
        uniqueCopiedProcedures(groups.map(group=>group.items));
        before();
        for(const {items} of groups)copyTo.scripts.push(items);
        changed();toast('Блоки скопированы в «'+copyTo.name+'»');
        return;
      }
      if(returning){
        removeParts(g.parts);
        toast('Блоки убраны · Ctrl+Z — вернуть');
        return;
      }
      const rect=workspace.getBoundingClientRect();
      if(e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom){
        if(g.valueTarget){
          const {block,field}=g.valueTarget;
          applyExpression(block,field,variableExpression(g.parts[0].b.params.name));
          return;
        }
        const to=point(e.clientX,e.clientY);
        moveParts(g.parts,g.groups,to.x-g.origin.x,to.y-g.origin.y,g.destination);
      }
    } else if(!g.moved&&g.additive&&g.wasSelected){
      selectBlock(locate(g.node.dataset.id).b,e,g.node);
    } else if(!g.moved&&!g.additive){
      chosen=new Set(g.node?[g.node.dataset.id]:[]);
      selectionAnchor=g.node?.dataset.id??null;
      syncSelection();
      const found=g.node&&locate(g.node.dataset.id);
      if(found)evaluateBlockFromCanvas(found.b);
    }
  }
  workspace.addEventListener('pointerup',e=>finish(e,false));
  workspace.addEventListener('pointercancel',e=>finish(e,true));
  workspace.addEventListener('lostpointercapture',e=>finish(e,true));
  workspace.addEventListener('contextmenu',e=>{
    if(e.target.closest('input,select'))return;
    e.preventDefault();
    contextMenu(e,[
      ['select','Выделить все блоки',selectAllBlocks],
      ['expand','Вписать скрипты',fitWorkspace],
      ['layers','Упорядочить скрипты',arrangeStacks],
      ['plus','Вставить',()=>pasteSelection(point(e.clientX,e.clientY)),!blockClipboard.length]
    ]);
  });
  workspace.addEventListener('wheel',e=>{
    if (gesture||!(e.ctrlKey||e.metaKey)) return;
    e.preventDefault();
    const at=point(e.clientX,e.clientY);
    const rect=workspace.getBoundingClientRect();
    setZoom(zoom+(e.deltaY<0?.1:-.1));
    workspace.scrollTo(at.x*zoom-(e.clientX-rect.left),at.y*zoom-(e.clientY-rect.top));
  },{passive:false});
  function autoScroll(){
    if(gesture?.moved) {
      const rect=workspace.getBoundingClientRect(), {x,y}=gesture, edge=24;
      if(x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom){
        const dx=x<rect.left+edge?-12:x>rect.right-edge?12:0;
        const dy=y<rect.top+edge?-12:y>rect.bottom-edge?12:0;
        if(dx||dy){
          const beforeX=workspace.scrollLeft,beforeY=workspace.scrollTop;
          if(dx>0&&workspace.scrollWidth-workspace.clientWidth-beforeX<24)$('scripts').style.width=(workspace.scrollWidth+220)/zoom+'px';
          if(dy>0&&workspace.scrollHeight-workspace.clientHeight-beforeY<24)$('scripts').style.height=(workspace.scrollHeight+220)/zoom+'px';
          workspace.scrollBy(dx,dy);
          if(workspace.scrollLeft!==beforeX||workspace.scrollTop!==beforeY)updateGesture();
        }
      }
    }
    requestAnimationFrame(autoScroll);
  }
  requestAnimationFrame(autoScroll);
}

function selectAllBlocks(){
  chosen=new Set(blockElements().map(node=>node.dataset.id));
  syncSelection();
}

function contextMenu(e,actions,anchor=e.currentTarget) {
  closeContext();
  const menu=$('contextMenu');
  const rect=anchor.getBoundingClientRect();
  const x=e.clientX||rect.left,y=e.clientY||rect.bottom;
  for (const [glyph,label,act,disabled] of actions){
    const button=actionButton(label,()=>{closeContext();act()},'context-item',glyph);
    button.disabled=!!disabled;
    menu.append(button);
  }
  menu.hidden=false;
  menu.style.left=Math.max(6,Math.min(x,innerWidth-menu.offsetWidth-6))+'px';
  menu.style.top=Math.max(6,Math.min(y,innerHeight-menu.offsetHeight-6))+'px';
  menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
function closeContext(){
  const menu=$('contextMenu');menu.hidden=true;menu.replaceChildren();
}
function openBlockContext(b,e,anchor) {
  e.preventDefault();e.stopPropagation();
  if(!chosen.has(b.id)){chosen=new Set([b.id]);selectionAnchor=b.id;syncSelection()}
  const actions=[
    ['copy',chosen.size>1?'Копировать выделенное':'Копировать блок',copySelection],
    ['layers','Дублировать',duplicateSelection],
    ['trash',chosen.size>1?'Удалить выделенное':'Удалить блок',deleteSelection]
  ];
  if(chosen.size===1){
    const loc=locate(b.id);
    if(!eventBlock(b)){
      if(loc.i>(eventBlock(loc.list[0])?1:0))actions.push(['undo','Поднять выше',()=>insert({id:b.id},{at:loc.list[loc.i-1].id})]);
      if(loc.i+1<loc.list.length)actions.push(['redo','Опустить ниже',()=>insert({id:b.id},{after:loc.list[loc.i+1].id})]);
    }
    for(const f of definitions[b.type].filter(f=>expressionField(b,f))){
      actions.push(['variable','Выражение · '+(fieldLabels[f.key]??f.key),()=>expressionDialog(b,f)]);
    }
    const input=slotAt(e.target);
    if(input){const index=actions.findIndex(action=>action[1]==='Выражение · '+(fieldLabels[input.field.key]??input.field.key));
      if(index>=0)actions.unshift(...actions.splice(index,1));}
    if(!eventBlock(b)&&b.type!=='define'){
      if(b.type!=='variableChip')actions.unshift(['play','Запустить отсюда',()=>evaluateBlockFromCanvas(b,true)]);
      actions.unshift(['play',b.type==='variableChip'?'Показать значение':'Выполнить блок',()=>evaluateBlockFromCanvas(b)]);
    }

  }
  contextMenu(e,actions,anchor);
}
