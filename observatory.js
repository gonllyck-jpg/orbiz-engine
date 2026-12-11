templateProjects.unshift(['Лесная обсерватория','Прогулка от третьего лица. WASD — идти, Shift — бежать, Space — прыгнуть, C — присесть.','monitor',()=>{
 const hero=primitive('capsule','Игрок',0,1,4,[.85,1.8,.85],'#df804f');
 hero.scripts=[[block('start'),block('playerCreate'),block('playerWalk'),block('playerSprint'),block('playerJump'),block('playerCrouch'),block('viewMode'),block('say',{text:'WASD — идти, Space — прыгнуть. E — повторить подсказку.',sec:6})],[block('key',{key:'KeyE'}),block('say',{text:'Обойди обсерваторию. Удерживай Shift для бега, Space — прыжок.',sec:5})]];
 const objects=[hero,primitive('box','Земля',0,-.4,0,[38,.8,30],'#8aa977'),
 primitive('box','Обсерватория',5,1.6,-4,[5,3.2,4],'#c4b598'),primitive('sphere','Купол',5,3.2,-4,[4.3,3.5,3.8],'#517782'),
 primitive('box','Дорожка',0,.025,-2,[2.8,.05,17],'#c6af8a')];
 for(const [x,z,h] of [[-5,-3,4],[-8,-7,5],[8,4,4],[-6,4,3],[2,-9,4],[9,-8,5]]){
 objects.push(primitive('cylinder','Ствол',x,.7,z,[.45,1.4,.45],'#84624b'),primitive('sphere','Крона',x,h*.65,z,[2.4,h,2.4],'#517e68'))}
 const drone=primitive('sphere','Дрон',-3,3,1,[.65,.45,.65],'#d66e53');drone.scripts=[[block('start'),block('flyChase')]];objects.push(drone);
 const lamp=primitive('sphere','Фонарь',2,2,1,[.42,.42,.42],'#ffda82');
 lamp.scripts=[[block('start'),block('lightSource'),block('glow3')]];objects.push(lamp);
 return {...makeProject('Лесная обсерватория','none',objects),mode:'3d',space:worldSettings()};
}]);
