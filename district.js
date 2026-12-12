'use strict';
function walkingPilot(mode='third'){
 const pilot=primitive('capsule','Пилот',0,1,7,[.8,1.8,.8],'#27798c');
 Object.assign(pilot.world,{body:'dynamic',role:'pilot'});
 pilot.scripts=[[block('start'),block('playerCreate'),block('playerWalk'),block('playerSpeed',{n:4}),block('playerJump',{n:5}),block('viewMode',{mode})]];
 return pilot;
}
function district(){
 const pilot=walkingPilot(),objects=[pilot];
 function add(name,x,y,z,scale,color,role,shape='box'){
  const obj=primitive(shape,name,x,y,z,scale,color);
  if(role)obj.world.role=role;
  objects.push(obj);return obj;
 }
 add('Площадь',0,-.25,0,[80,.5,80],'#68898a');
 add('Площадка',0,.05,3,[4,.1,4],'#f4b354');
 const drone=add('Квадрокоптер',0,.6,3,[.9,.35,.74],'#ff882a','drone');
 drone.world.body='dynamic';
 for(const [x,y,z] of [[0,3,-4],[2,5,-12],[-3,7,-20],[0,4,-28]]){
  add('Ворота',x,y,z,[1,1,1],'#f7b742','gate').world.body='off';
 }
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=side*(11+i%2*4),z=12-i*10,h=4+(i*7+(side+1)*2)%9;
  add('Дом',x,h/2,z,[7,h,7],['#94766b','#446781','#c09368','#577788','#8f554b'][i]);
  add('Карниз',x,h+.14,z,[7.35,.28,7.35],'#34465b');
  for(const dz of [-1.6,1.6])add('Окна',x-side*3.51,h*.6,z+dz,[.08,1.2,1.5],'#ffd996','window').world.body='off';
 }
 for(const x of [-4,4])add('Опора',x,3,-4,[1,6,1],'#d2baa0');
 add('Арка',0,6.45,-4,[9,.9,1],'#ce8959');
 for(const [x,z] of [[-5,1],[5,4],[6,-17],[-5,12]])add('Житель',x,.9,z,[.7,1.8,.7],'#2d617d','resident','capsule');
 return {...makeProject('FPV · Квартал','outpost',objects),mode:'3d',cover:polarArt('race'),space:worldSettings({eye:[12,12,22],look:[0,2,-5],sky:'#77b7e0'})};
}
templateProjects.unshift(['FPV · Квартал','W — подойти, E — за пульт. T — гонка через четыре кольца. R — повтор.','monitor',district]);
function lastSignal(){
 const project=district(),list=project.sprites;
 project.title='Последний сигнал';project.cover=coastalArt('signal');project.sceneTitle='Перевал · после бури';
 project.space=worldSettings({mission:'signal',eye:[3.6,7.4,9],look:[0,6,-6],sky:'#c78fa8'});
 const add=(name,x,y,z,scale,color,role,shape='box')=>{
  const a=primitive(shape,name,x,y,z,scale,color);list.push(a);
  if(role)Object.assign(a.world,{role,body:'off'});return a;
 };
 const relays=[[0,6,-4],[5,8,-11],[-5,6,-20],[0,10,-29]];
 let i=0;
 for(const a of list){
  if(['Площадка','Пилот','Квадрокоптер'].includes(a.name))a.y+=60;
  if(a.world.role==='gate'){
   const [x,y,z]=relays[i];a.name=i===3?'Башня связи':'Ретранслятор '+(i+1);
   Object.assign(a,{x:x*12,y:y*12,modelDepth:z*12});i++;
  }
  if(a.world.role==='window')a.world.color='#294062';
  if(a.name==='Карниз')a.world.color='#dfe5fd';
  if(a.name==='Дом')a.world.color=['#394970','#5a567b','#734d6c'][Math.abs(Math.floor(a.modelDepth/120))%3];
  if(a.name==='Площадь')a.world.color='#536b88';
 }
 project.sprites=list.filter(a=>!['Арка','Опора'].includes(a.name));
 const start=list.length;
 // Keep the walkable surface at y=5 and end the building at the snow base.
 const roof=5,snow=.08;
 add('Почта',0,(roof-snow)/2,6,[8,roof-snow,9],'#405579');
 add('Снег на крыше',0,roof-snow/2,6,[8.25,snow,9.25],'#dceaff');
 for(let k=0;k<12;k++){
  const h=14+(k*17)%19;
  add('Снежный хребет',k*9-49,h/2-2,-44-k%3*6,[24,h,27],k%2?'#525781':'#71638c','ridge');
 }
 for(const [x,y,z] of relays){
  add('Мачта',x,(y-2)/2,z,[.35,y-2,.35],'#253a5e',null,'cylinder');
  add('Передатчик',x,y-2.2,z,[1.5,.4,.8],'#fba457');
 }
 for(const x of [-1.6,1.6])add('Башня · опора',x,4,-30,[.5,8,.5],'#324263');
 for(let j=0;j<4;j++)add('Башня · ярус',0,j*2+1,-30,[3.5,.4,1.4],'#feb574');
 for(const x of [-7,7])for(const z of [-16,-25])add('Подстанция',x,1.8,z,[4,3.6,4],'#344261');
 project.sprites.push(...list.slice(start));return project;
}
templateProjects.unshift(['Последний сигнал','После бури восстановите связь в горном городе. Три ретранслятора и башня.','monitor',lastSignal]);
