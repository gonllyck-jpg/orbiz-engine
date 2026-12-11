(() => {
 const art=window.PixelArt;
 const animals=[
  ['fox','Лисёнок','forest','#ca713e','#f4e3ba','#3e2d3e','tail'],
  ['arctic-fox','Песец','forest','#dce9f2','#fff7e2','#5a6787','tail'],
  ['wolf','Волчонок','forest','#748097','#d0d3ca','#37364f','tail'],
  ['cat','Кот Рыжик','forest','#e3a35b','#fff1d2','#583d48','cat'],
  ['rabbit','Белый кролик','hare','#e0dde8','#faf7e9','#ba84a1','tail'],
  ['hare','Заяц-русак','hare','#a47a55','#edca9d','#543c47','tail'],
  ['bear','Медвежонок','bear','#8f5d46','#d5a77e','#48313c','round'],
  ['panda','Панда','bear','#efedda','#fffae8','#343749','round'],
  ['otter','Выдра','otter','#a87557','#e8c694','#674552','tail'],
  ['raccoon','Енот','forest','#8a899e','#e7dfd2','#3b3b58','raccoon'],
  ['deer','Оленёнок','deer','#be875a','#f7deb6','#624348','antler'],
  ['squirrel','Белка','otter','#b85b42','#f3c59a','#754248','fluff'],
  ['owl','Полярная сова','bird','#ded3c6','#f6e8cd','#594a55','owl'],
  ['duck','Утка','bird','#e6c588','#fff1cc','#c4764e','duck'],
  ['penguin','Пингвин','bird','#4c516e','#f8f2de','#ea9b50','penguin'],
  ['frog','Лягушка','frog','#6eab72','#d2dd79','#4f805d','frog'],
  ['turtle','Черепаха','turtle','#729463','#c9bc73','#52694d','shell'],
  ['fish','Коралловая рыбка','fish','#e58177','#ffd19e','#a55672','fin'],
  ['jelly','Лунная медуза','jelly','#997acb','#e7b5ee','#6d598e','fin'],
  ['bee','Шмель','bee','#e7ac49','#fff1ab','#66506a','wings']
 ];
 const previous=art.drawSprite,cache=new Map(),index=new Map(animals.map(a=>[a[0],a]));
 animals.forEach(([id,name])=>art.characters.push({id,name}));
 const rect=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 function polygon(c,col,points){c.fillStyle=col;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill()}
 function round(c,col,x,y,w,h,r=2){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function eye(c,x,y){rect(c,'#222337',x,y,2,3);rect(c,'#fff5dc',x,y,1,1)}
 function paint(c,entry,mode,phase){
  const [id,,shape,col,light,dark,detail]=entry;
  const step=mode==='walk'?(phase%2?2:0):0;
  let bob=mode==='jump'?phase%3*3:mode==='dance'?phase%2*2:0;
  if(['jelly','bee','fish'].includes(shape))bob+=phase%2;
  c.translate(0,-bob);
  if(['forest','hare','bear','otter','deer'].includes(shape)){
   if(detail==='tail'||detail==='raccoon'||detail==='fluff'){
    polygon(c,dark,[[14,23],[6,22],[2,18],[1,11],[5,11],[13,16],[18,21]]);
    if(detail==='fluff')round(c,col,0,9,12,16,5);
    else polygon(c,col,[[14,21],[7,20],[3,15],[3,11],[6,12],[13,17]]);
    if(detail==='raccoon')rect(c,light,4,14,3,4);
   }
   round(c,dark,10,19,21,11,3);round(c,col,11,18,19,10,3);round(c,light,17,23,11,5,2);
   const leg=shape==='deer'?9:5;
   rect(c,dark,12,28-step,4,leg);rect(c,dark,24,27+step,4,leg-step);
   rect(c,col,13,28-step,2,Math.max(1,leg-2));rect(c,col,25,27+step,2,Math.max(1,leg-step-2));
   round(c,dark,20,11,17,15,4);round(c,col,21,11,15,13,3);
   round(c,light,28,17,10,6,2);rect(c,dark,35,17,3,2);
   if(shape==='hare'){round(c,dark,20,1,5,13,2);round(c,col,21,2,3,10,1);round(c,dark,27,0,5,13,2);round(c,'#e89aa8',28,2,2,8,1)}
   else if(shape==='bear'){round(c,dark,18,7,7,7,3);round(c,dark,30,7,7,7,3);round(c,col,20,8,4,4,2);round(c,col,31,8,4,4,2)}
   else if(detail==='antler'){polygon(c,dark,[[22,14],[19,4],[17,4],[20,12],[15,9],[14,11],[22,17]]);polygon(c,dark,[[31,15],[34,10],[34,3],[32,3],[32,8],[28,6],[28,8],[31,10]])}
   else{polygon(c,dark,[[20,15],[20,5],[27,11]]);polygon(c,col,[[21,12],[21,7],[25,11]]);polygon(c,dark,[[28,12],[34,5],[34,14]]);polygon(c,light,[[29,12],[33,8],[33,13]])}
   if(detail==='raccoon'||id==='panda')round(c,dark,26,13,7,5,2);
   eye(c,29,13);
   if(id==='cat')rect(c,light,34,21,4,1);
   return;
  }
  if(shape==='bird'){
   round(c,dark,10,12,23,22,6);round(c,col,11,11,22,20,6);round(c,light,15,18,15,13,5);
   if(detail==='owl'){polygon(c,dark,[[11,15],[12,7],[20,13],[25,13],[31,7],[32,16]]);round(c,light,13,12,16,10,4);eye(c,16,15);eye(c,24,15);polygon(c,'#d89452',[[20,17],[24,17],[22,21]])}
   else {round(c,col,21,8,12,10,3);eye(c,27,11);polygon(c,dark,[[32,13],[38,16],[31,18]]);round(c,dark,13,21+step,12,7,2)}
   rect(c,'#ad794c',12,32-step,8,3);rect(c,'#ad794c',24,32+step,8,3);
  }else if(shape==='frog'){
   round(c,dark,8,20,28,14,5);round(c,col,9,19,26,12,4);round(c,light,14,23,16,7,3);
   round(c,col,12,12,7,9,3);round(c,col,24,12,7,9,3);eye(c,15,15);eye(c,27,15);rect(c,dark,19,24,7,1);
  }else if(shape==='turtle'){
   round(c,dark,6,16,26,15,6);round(c,col,7,15,24,13,6);round(c,light,12,17,14,7,3);round(c,col,29,20,9,8,3);eye(c,34,21);
   for(const x of [9,15,24,30])rect(c,dark,x,28+(x%2)*step,4,4);
  }else if(shape==='jelly'){
   for(let i=0;i<5;i++)polygon(c,dark,[[10+i*5,21],[13+i*5,21],[12+i*5+(phase%2),31],[10+i*5,34]]);
   round(c,dark,6,9,30,15,7);round(c,col,7,7,28,15,7);round(c,light,11,9,16,5,2);eye(c,16,16);eye(c,25,16);
  }else{
   if(shape==='bee'){round(c,'#bddef3',13,10+step,11,12,5);round(c,'#b5d4ec',21,9,10,11,5)}
   else polygon(c,dark,[[13,19],[3,13],[3,29],[13,23]]);
   round(c,dark,10,17,26,14,6);round(c,col,11,16,25,13,6);
   if(shape==='bee'){rect(c,dark,15,18,3,9);rect(c,dark,22,17,3,11)}else polygon(c,light,[[20,18],[25,24],[19,27]]);
   eye(c,30,19);
  }
 }
 art.drawSprite=(c,id,x,y,height,pose,frame,facing)=>{
  const animal=index.get(id);if(!animal)return previous(c,id,x,y,height,pose,frame,facing);
  const mode=pose||'idle',phase=Math.floor((Number(frame)||0)/7)%6,key=[id,mode,phase].join(':');
  if(!cache.has(key)){const canvas=document.createElement('canvas');canvas.width=40;canvas.height=40;paint(canvas.getContext('2d'),animal,mode,phase);cache.set(key,canvas)}
  c.save();c.translate(x,y);c.scale(facing<0?-1:1,1);c.imageSmoothingEnabled=true;c.drawImage(cache.get(key),-height/2,-height,height,height);c.restore();
 };
})();

