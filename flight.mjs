import * as T from 'three';
const up=new T.Vector3(0,1,0);
export class Flight {
 constructor(stage,drone,mission){
  this.stage=stage;
  this.drone=drone;
  this.mission=mission;
  this.gates=[...stage.nodes.values()].filter(n=>n.config.role==='gate');
  this.district=!mission&&this.gates.length>0&&drone.a.name==='Квадрокоптер'&&this.gates.every(g=>/^Ворота( \d+)?$/.test(g.a.name));
  if(this.district)this.decorate();
  this.recordKey='orbiz-course:'+this.gates.map(n=>n.spawn.toArray().join(',')).join('/');
  try{this.best=Number(localStorage.getItem(this.recordKey))||0}catch{}
  this.active=false;
  this.byLook=true;
  try{this.byLook=localStorage.getItem('orbiz-flight-mode')!=='arcade'}catch{}
  drone.body.enableCcd(true);
  this.reset();
  drone.body.setBodyType(1,true);
 }
 decorate(){
  const {stage}=this;
  stage.scene.fog=new T.Fog(stage.scene.background,28,92);
  stage.ambient.color.set('#c9edff');
  const blocks=[];
  for(let i=0;i<24;i++){
   const h=7+(i*17)%19;
   blocks.push([(i-12)*4.7,h/2,-53-(i%3)*4,4,h,5,i%2?'#627ea0':'#485d87']);
  }
  for(const x of [-5.8,5.8]){
   for(let j=0;j<16;j++)blocks.push([x,.018,8-j*3,.13,.025,1.6,'#ffe9a8']);
  }
  for(const gate of this.gates){
   const {x,z}=gate.spawn;
   blocks.push([x,.026,z,3.8,.025,.21,'#89ffec']);
  }
  const city=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:1}),blocks.length);
  blocks.forEach(([x,y,z,w,h,d,color],i)=>{
   city.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
   city.setColorAt(i,new T.Color(color))
  });
  stage.scene.add(city);stage.parts.push(city);
  for(const gate of this.gates){
   const marks=new T.InstancedMesh(new T.BoxGeometry(.14,.32,.14),new T.MeshBasicMaterial({color:'#fffacb'}),12);
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    marks.setMatrixAt(i,new T.Matrix4().makeRotationZ(a).setPosition(-2.08*Math.sin(a),2.08*Math.cos(a),0))
   }
   gate.root.add(marks);gate.marks=marks
  }
 }
 reset(){
  const {drone,stage}=this;
  drone.body.setTranslation(drone.spawn,true);
  drone.root.position.copy(drone.spawn);
  Object.assign(drone.a,{x:drone.spawn.x*12,y:drone.spawn.y*12,modelDepth:drone.spawn.z*12,modelRoll:0,modelYaw:0});
  stage.previousTarget=null;
  drone.body.setLinvel(new T.Vector3(),true);
  this.elapsed=0;this.next=0;this.finished=false;
  this.last=drone.spawn.clone();
  this.bank=0;this.heading=0;this.lastYaw=0;
  if(this.active){stage.yaw=0;stage.pitch=this.byLook?0:.12}
  if(this.mission)this.restore(0);
  this.gates.forEach((g,i)=>this.light(g,i===0?'active':'waiting'));
 }
 light(g,state){
  const active=state==='active',done=state==='done';
  g.mesh.material.color.set(active?'#63ffde':done?'#65df83':'#c27945');
  if(g.marks)g.marks.visible=active;
  if(this.mission||this.district)g.mesh.material.emissive.set(active?'#16c7ab':done?'#154835':'#361f15')
 }
 restore(count){
  const messages=['Летите через бирюзовый ретранслятор 1.',
   'Ретранслятор 2 — справа, над синим домом.',
   'Ретранслятор 3 — слева, ниже крыш.',
   'Башня связи — последнее кольцо вверху.',
   'Город снова на связи. Спасибо, пилот!'];
  this.radio=messages[count]||'';
  const windows=[...this.stage.nodes.values()].filter(n=>n.config.role==='window');
  windows.forEach((n,i)=>{
   const lit=i%4<count;
   n.mesh.material.emissive.set(lit?'#ffc365':'#000000');
   n.mesh.material.color.set(lit?'#ffe6ae':n.config.color);
  });
 }
 key(code){
  const {stage,drone}=this;
  if(!stage.player)return;
  if(code==='KeyR'){stage.keys.clear();this.reset();return}
  if(code==='KeyE'){
   if(!this.active&&stage.player.root.position.distanceTo(drone.root.position)>2.8)return;
   this.active=!this.active;
   drone.body.setBodyType(this.active?0:1,true);
   drone.body.setAngvel(new T.Vector3(),true);
   this.last.copy(drone.root.position);
   stage.keys.clear();
   stage.target=this.active?drone:stage.player;
   stage.mode=this.active?'first':'third';
   stage.yaw=this.active?this.heading:0;stage.pitch=this.active&&this.byLook?0:.12;
   stage.previousTarget=null;
   drone.body.setLinvel(new T.Vector3(),true);
   stage.capturePointer();
  }
  if(!this.active)return;
  if(code==='KeyG'){
   this.byLook=!this.byLook;
   try{localStorage.setItem('orbiz-flight-mode',this.byLook?'look':'arcade')}catch{}
  }
  if(code==='KeyV')stage.mode=stage.mode==='first'?'third':'first';
  if(code==='KeyT'&&!this.mission){stage.keys.clear();this.racing=!this.racing;this.reset()}
 }
 step(dt){
  const {stage,drone}=this;
  const keys=stage.keys;
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  const down=keys.has('ShiftLeft')||keys.has('ShiftRight');
  const manual=keys.has('Space')||down;
  const pitch=this.byLook&&!manual?stage.pitch:0;
  const forward=axis('KeyW','KeyS');
  // Positive camera pitch looks down. Strafing stays horizontal.
  const move=new T.Vector3(axis('KeyD','KeyA'),-forward*Math.sin(pitch),-forward*Math.cos(pitch))
   .normalize().multiplyScalar(9).applyAxisAngle(up,stage.yaw);
  if(manual)move.y=(Number(keys.has('Space'))-Number(down))*5;
  const velocity=new T.Vector3().copy(drone.body.linvel());
  for(const key of ['x','y','z']){
   velocity[key]=T.MathUtils.damp(velocity[key],move[key],move[key]===0?16:9,dt);
   if(!move[key]&&Math.abs(velocity[key])<.02)velocity[key]=0;
  }
  drone.body.setLinvel(velocity,true);
  const turn=(stage.yaw-this.lastYaw)/dt;
  this.lastYaw=stage.yaw;
  this.bank=T.MathUtils.damp(this.bank,T.MathUtils.clamp(turn*.16-axis('KeyD','KeyA')*.17,-.55,.55),7,dt);
  this.heading=stage.yaw;
  drone.a.modelRoll=T.MathUtils.radToDeg(this.bank);
  drone.a.modelYaw=T.MathUtils.radToDeg(stage.yaw);
  if(this.finished||!(this.racing||this.mission))return;
  this.elapsed+=dt;
  const gate=this.gates[this.next];
  if(!gate)return;
  if(gate.marks)gate.marks.rotation.z=this.elapsed*.4;
  const now=drone.root.position,center=gate.root.position;
  const crossed=(this.last.z-center.z)*(now.z-center.z)<=0&&this.last.z!==now.z;
  const frac=crossed?(center.z-this.last.z)/(now.z-this.last.z):0;
  const offset=Math.hypot(this.last.x+frac*(now.x-this.last.x)-center.x,this.last.y+frac*(now.y-this.last.y)-center.y);
  this.last.copy(now);
  if(!crossed||offset>(this.mission?1.25:this.district?1.4:1.65))return;
  this.light(gate,'done');
  this.next++;
  if(this.district)stage.ui.chime?.(1+(this.next-1)%4,this.next===this.gates.length);
  if(this.mission){this.restore(this.next);stage.ui.chime?.(this.next,this.next===this.gates.length)}
  if(this.next<this.gates.length){this.light(this.gates[this.next],'active');return}
  this.finished=true;
  if(!this.best||this.elapsed<this.best){
   this.best=this.elapsed;
   try{localStorage.setItem(this.recordKey,String(this.best))}catch{}
  }
 }
 get status(){
  if(this.district){
   if(!this.active)return this.stage.player?.root.position.distanceTo(this.drone.root.position)<=2.8?'E — за пульт · T — гонка':'W — к площадке · E — за пульт · R — вернуть дрон';
   if(!this.racing)return 'Свободный полёт · T — гонка на '+this.gates.length+' ворот\nПробел — вверх · Shift — вниз';
   if(this.finished)return 'Финиш  ·  '+this.elapsed.toFixed(1)+' с  ·  Рекорд '+this.best.toFixed(1)+' с\nR — повтор · T — свободный полёт';
   const delta=this.gates[this.next].root.position.clone().sub(this.drone.root.position).applyAxisAngle(up,-this.stage.yaw);
   const guide=[['x','влево','вправо'],['y','ниже','выше'],['z','вперёд','назад']].map(([k,neg,pos])=>{
    const n=delta[k];return Math.abs(n)<.65?'':(n<0?neg:pos)+' '+Math.round(Math.abs(n))+' м'
   }).filter(Boolean).join(' · ');
   return 'Ворота '+(this.next+1)+' / '+this.gates.length+'  ·  '+this.elapsed.toFixed(1)+' с\n'+(guide||'Пролетите через центр')
  }
  if(!this.active&&this.mission&&this.stage.player?.root.position.distanceTo(this.drone.root.position)>2.8)return 'После бури город без связи. W — к дрону, E — за пульт.';
  if(!this.active)return this.stage.player?.root.position.distanceTo(this.drone.root.position)<=2.8?'E · Сесть за пульт':'Подойдите к дрону · R — вернуть на площадку';
  if(this.mission){
   if(this.finished)return 'Связь восстановлена · '+this.elapsed.toFixed(1)+' с\nРекорд '+this.best.toFixed(1)+' с · R — повтор';
   const diff=this.gates[this.next].root.position.clone().sub(this.drone.root.position).applyAxisAngle(up,-this.stage.yaw);
   const guide=[Math.abs(diff.x)>1?(diff.x>0?'→':'←')+Math.round(Math.abs(diff.x))+' м':'',Math.abs(diff.z)>1?(diff.z>0?'назад ':'вперёд ')+Math.round(Math.abs(diff.z))+' м':'',Math.abs(diff.y)>1?(diff.y>0?'выше ':'ниже ')+Math.round(Math.abs(diff.y))+' м':''].filter(Boolean).join(' · ');
   return (this.next===3?'Башня':'Ретранслятор '+(this.next+1)+' / 3')+'  ·  '+this.elapsed.toFixed(1)+' с\n'+(guide||'Пройдите через центр кольца');
  }
  if(!this.racing&&!this.mission)return 'Свободный полёт · T — трасса';
  return [this.finished?'Финиш':this.next+' / '+this.gates.length,this.elapsed.toFixed(1)+' с','Рекорд '+(this.best?this.best.toFixed(1)+' с':'—')].join(' · ');
 }
}
