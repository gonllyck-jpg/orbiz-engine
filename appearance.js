'use strict';

const appearances={
 classic:['Светлая','Светлое полотно и цветные блоки'],
 glass:['Тёмная','Графитовые панели и цветные блоки']
};
const customization={
 accent:{label:'Акцент интерфейса',values:{default:'Стандартный',violet:'Фиолетовый',teal:'Бирюзовый',amber:'Янтарный',rose:'Малиновый',slate:'Графитовый'}},
 grid:{label:'Разметка полотна',values:{default:'Точки',lines:'Линии',plain:'Без сетки'}},
 density:{label:'Плотность блоков',values:{default:'Обычная',compact:'Компактная',roomy:'Крупная'}}
};
function customize(key,value){
 const options=customization[key].values;
 const safe=Object.hasOwn(options,value)?value:'default';
 document.documentElement.dataset[key]=safe;
 if(!playingFile)preference('appearance-'+key,safe);
 return safe;
}
function setAppearance(value){
 const mode=Object.hasOwn(appearances,value)?value:'classic';
 const root=document.documentElement;
 root.dataset.appearance=mode;
 document.querySelector('meta[name=theme-color]').content=getComputedStyle(root).getPropertyValue('--top').trim();
 $('appearanceSettings').title='Интерфейс · '+appearances[mode][0];
 if(!playingFile)preference('appearance',mode);
 return mode;
}
function openAppearance(){
 const host=dialog('Интерфейс');
 const choices=document.createElement('div');choices.className='appearance-choices';
 const cards=[];
 for(const [mode,[label,description]] of Object.entries(appearances)){
  const card=actionButton('',()=>{
   const selected=setAppearance(mode);
   for(const option of cards)option.setAttribute('aria-pressed',String(option.dataset.mode===selected));
  },'appearance-choice');
  card.dataset.mode=mode;
  card.setAttribute('aria-pressed',String(document.documentElement.dataset.appearance===mode));
  const sample=document.createElement('span');sample.className='appearance-sample';sample.setAttribute('aria-hidden','true');
  for(let i=0;i<3;i++)sample.append(document.createElement('i'));
  const heading=document.createElement('strong');heading.textContent=label;
  const desc=document.createElement('span');desc.className='appearance-description';desc.textContent=description;
  card.append(sample,heading,desc);
  cards.push(card);choices.append(card);
 }
 host.append(choices);
 for(const [key,setting] of Object.entries(customization)){
  const field=fieldRow(host,setting.label,selectField(setting.values,document.documentElement.dataset[key]||'default'));
  field.onchange=()=>customize(key,field.value);
 }
 host.append(actionButton('Вернуть стандартное оформление',()=>{
  setAppearance('classic');Object.keys(customization).forEach(key=>customize(key,'default'));openAppearance();
 },'outline'));
}
function wireAppearance(){
 $('appearanceSettings').onclick=openAppearance;
 setAppearance(playingFile?document.documentElement.dataset.appearance:pref('appearance','classic'));
 for(const key of Object.keys(customization))customize(key,playingFile?document.documentElement.dataset[key]:pref('appearance-'+key,'default'));
}
