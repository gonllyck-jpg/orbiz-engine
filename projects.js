'use strict';

const journal=[];
function writeLog(value,level='info'){
  journal.push({level,value:String(value).slice(0,2000)});
  if(journal.length>100)journal.shift();
  $('openJournal').dataset.error=String(journal.some(item=>item.level==='error'));
}
function openJournal(){
  const body=dialog('Журнал проекта');
  if(!journal.length)note(body,'Записи и ошибки появятся здесь во время запуска.');
  else{
    const list=document.createElement('ol');list.className='journal';
    for(const entry of journal){
      const row=document.createElement('li');row.dataset.level=entry.level;row.textContent=entry.value;list.append(row);
    }
    body.append(list,actionButton('Очистить',()=>{journal.length=0;$('openJournal').dataset.error='false';openJournal()},'outline','trash'));
  }
}

function templatesDialog(){
  const body=dialog('Примеры '+ORBIZ);
  const grid=document.createElement('div');grid.className='template-grid';
  for(const [title,description,glyph,build] of templateProjects){
    const card=actionButton('',()=>{$('dialog').close();openProject(build())},'template-card',glyph);
    const name=document.createElement('b');name.textContent=title;
    const desc=document.createElement('span');desc.textContent=description;
    if(['Последний маяк','Последний сигнал','Полярный курьер','FPV · Квартал'].includes(title)){
       const cover=document.createElement('img');cover.src=title==='Полярный курьер'?polarArt('cover'):title==='FPV · Квартал'?polarArt('race'):coastalArt(title==='Последний маяк'?'cover':'signal');cover.alt='';cover.style.cssText='width:100%;aspect-ratio:16/7;object-fit:cover;border-radius:8px';
       card.replaceChildren(cover);
     }
    card.append(name,desc);grid.append(card);
  }
  body.append(grid);
}
function expr(op,...args){return {op,args:args.map(value=>value?.op?value:{value})}}
function withExpression(block,field,expression){(block.expr??={})[field]=expression;return block}
function makeProject(title,background,sprites,variables=[]){
  return {...project(false),title,background,sprites,variables};
}
const templateProjects=[
  ['Прогулка на орбите','Управление персонажем и реакция на щелчок.','monitor',project],
  ['Созвездие','Перо, свой блок с аргументом и цикл рисуют узор.','plus',()=>{
    const hero=sprite('mira',-18,18);hero.size=48;
    const length=expr('input','сторона');
    const run=block('call',{proc:'звезда'});
    withExpression(run,'a',expr('sum',45,expr('mul',expr('input','луч'),5)));
    hero.scripts=[
      [block('start'),block('clearPen'),block('penSize',{n:2}),block('penDown'),
       block('forRange',{index:'луч',from:'1',to:'10'},[run,block('turn',{n:36})]),block('penUp')],
      [block('define',{label:'звезда',p1:'сторона'}),
       block('repeat',{n:5},[withExpression(block('move'),'n',length),block('turn',{n:144})])]
    ];
    return makeProject('Созвездие','space',[hero]);
  }],
  ['Дождь звёзд','Лови падающие звёзды с помощью A/D или ←/→. Счётчик и клоны работают из скриптов.','layers',()=>{
    const player=sprite('mira',0,-108);player.size=55;
    player.scripts=[[
      block('start'),block('goto',{x:0,y:-108}),
      block('forever',{},[
        block('held',{key:'ArrowLeft'},[block('dx',{n:-8})]),block('held',{key:'ArrowRight'},[block('dx',{n:8})]),
        block('held',{key:'KeyA'},[block('dx',{n:-8})]),block('held',{key:'KeyD'},[block('dx',{n:8})])
      ])
    ]];
    const star=sprite('star',0,98);star.size=30;star.visible=false;
    const hit=withExpression(block('ifValue',{},[block('add',{name:'Очки',n:1}),block('deleteClone')]),'condition',expr('touching','Мира'));
    const wind=withExpression(block('setX'),'x',expr('random',-210,210));
    star.scripts=[
      [block('start'),block('hide'),block('forever',{},[block('clone'),block('wait',{sec:.65})])],
      [block('cloneStart'),block('setY',{y:105}),wind,block('show'),block('repeat',{n:47},[block('dy',{n:-5}),hit]),block('deleteClone')]
    ];
    return makeProject('Дождь звёзд','outpost',[player,star],[{name:'Очки',value:0,watch:true}]);
  }],
  ['Сигнал со станции','Диалог со спрайтом, вложенные вычислители и переход на другую сцену.','landscape',()=>{
    const hero=sprite('aya',-20,-70);
    const choice=withExpression(block('ifElse',{},[block('sceneChange',{sceneName:'Антенна',payload:'доступ открыт'})]),
      'condition',expr('equal',expr('answer'),'Эхо'));
    choice.otherwise.push(block('say',{text:'Подсказка: введите слово «Эхо».',sec:2.5}));
    hero.scripts=[[block('start'),block('ask',{question:'Какой позывной станции? Подсказка: «Эхо».'}),choice]];
    const satellite=sprite('leo',10,-62);
    satellite.scripts=[[block('sceneEnter'),withExpression(block('sayValue',{sec:4}),'value',expr('join','Наземный сигнал: ',expr('payload')))]];
    const result=makeProject('Сигнал со станции','outpost',[hero]);
    result.sceneTitle='Комната связи';
    const next={sceneKey:uid(),sceneTitle:'Антенна',sprites:[satellite],variables:[],background:'space'};
    result.scenes.push(next);result.sceneOrder.push(next.sceneKey);
    return result;
  }]
];

function downloadBlob(blob,filename){
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function fileTitle(title){return title.replace(/[<>:"/\\|?*\x00-\x1f]/g,'-')||ORBIZ}
async function exportPlayer(){
  const source=snapshot(),endScript='</scr'+'ipt>',endStyle='</st'+'yle>';
  const inline=async(node,attr)=>{
    if(!node.hasAttribute(attr))return node.textContent;
    const response=await fetch(node[attr]);
    if(!response.ok)throw Error('Не удалось загрузить часть редактора');
    return response.text();
  };
  try{
    const copy=document.documentElement.cloneNode(true);
    copy.dataset.player='true';copy.classList.remove('orbiz-winter');copy.querySelector('title').textContent=source.title===ORBIZ?ORBIZ:source.title+' · '+ORBIZ;
    copy.querySelector('body').setAttribute('inert','');
    for(const id of ['scripts','selectionbar','categories','palette','spriteStrip','inspector','libraryTabs','libraryCards','watchers','speechLayer','dialogBody','contextMenu','tour','toast']){
      copy.querySelector('#'+id).replaceChildren();
    }
    copy.querySelector('#dialog').removeAttribute('open');
    copy.querySelector('#contextMenu').hidden=true;
    for(const node of copy.querySelectorAll('.marquee,.drag-preview,.palette-drop,#variableNames,.orbiz-sky,.orbiz-lights,.orbiz-woods,.orbiz-guests,#orbiz-winter-toggle,style[data-orbiz-winter],script,link[rel=stylesheet],style[data-orbiz-style]'))node.remove();
    const scripts=[...document.querySelectorAll('script[data-orbiz]')];
    const styles=[...document.querySelectorAll('[data-orbiz-style]')];
    const [js,css]=await Promise.all([Promise.all(scripts.map(node=>inline(node,'src'))),Promise.all(styles.map(node=>inline(node,'href')))]);
    if(!js.length||!css.length)throw Error('Файлы редактора не найдены');
    const state=JSON.stringify(source).replaceAll('<','\\u003c');
    let markup='<!doctype html>\n'+copy.outerHTML;
    const stylesMarkup=css.map(s=>'<style data-orbiz-style>'+s.replaceAll(endStyle,'<\\/style>')+endStyle).join('\n');
    const scriptsMarkup=js.map(s=>'<script data-orbiz>'+s.replaceAll(endScript,'<\\/script>')+endScript).join('\n');
    markup=markup.replace('</head>',()=>stylesMarkup+'</head>');
    markup=markup.replace('</body>',()=>'<script id="embeddedProject" type="application/json">'+state+endScript+'\n'+scriptsMarkup+'</body>');
    downloadBlob(new Blob([markup],{type:'text/html;charset=utf-8'}),fileTitle(source.title)+'.html');
    toast('Игра сохранена в HTML');
  }catch(error){toast(error.message||'Не удалось сохранить игру',4500)}
}

