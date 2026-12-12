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
 return {...makeProject('FPV · Квартал','outpost',objects),mode:'3d',space:worldSettings({eye:[12,12,22],look:[0,2,-5],sky:'#a7cfe0'})};
}
templateProjects.unshift(['FPV · Квартал','Подойдите к дрону и нажмите E. Свободный полёт и трасса на время.','monitor',district]);
