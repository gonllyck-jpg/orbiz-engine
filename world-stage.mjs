import * as T from 'three';
import {Flight} from './flight.mjs';
import {planFlight} from './flight-route.mjs';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import R from '@dimforge/rapier3d-compat';

const ready=()=>physicsReady??=R.init();
let physicsReady;
const rad=Math.PI/180;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const pos=a=>v(a.x/12,a.y/12,(a.modelDepth||0)/12);
const place=(a,p)=>{a.x=p.x*12;a.y=p.y*12;a.modelDepth=p.z*12};
function dispose(root){
 const resources=new Set();
 root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)resources.add(o.geometry);
 for(const m of [].concat(o.material||[])){resources.add(m);for(const t of Object.values(m))if(t?.isTexture)resources.add(t)}});
 for(const r of resources)r.dispose();
}
function geometry(shape){
 switch(shape){
 case 'sphere':return new T.SphereGeometry(.5,32,20);
 case 'capsule':{const g=new T.CapsuleGeometry(.5,1,8,24);g.scale(1,.5,1);return g}
 case 'cylinder':return new T.CylinderGeometry(.5,.5,1,32);
 case 'plane':return new T.BoxGeometry(1,.04,1);
 case 'terrain':{const g=new T.PlaneGeometry(1,1,32,32);g.rotateX(-Math.PI/2);
 const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,Math.sin(p.getX(i)*8)*Math.cos(p.getZ(i)*9)*.18);
 g.computeVertexNormals();return g}
 default:return new T.BoxGeometry();
 }}
class WorldStage{
 constructor(canvas,ui){
 this.ui=ui;this.canvas=canvas;this.nodes=new Map();this.effects=[];
 this.renderer=new T.WebGLRenderer({canvas,antialias:true});this.renderer.shadowMap.type=T.PCFSoftShadowMap;
 this.scene=new T.Scene();this.scene.background=new T.Color('#b8d9e7');
 this.grid=new T.GridHelper(80,80,0x75939d,0xa4b9ba);this.axes=new T.AxesHelper(3);this.scene.add(this.grid,this.axes);
 this.sun=new T.DirectionalLight(0xffefd7,2.4);this.sun.position.set(12,20,8);this.sun.castShadow=true;
 Object.assign(this.sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,far:80});this.sun.shadow.bias=-.00025;
 this.sun.shadow.normalBias=.035;
 this.grid.position.y=-.008;
 this.ambient=new T.HemisphereLight(0xe5f5ff,0xa3a284,1.7);this.scene.add(this.sun,this.ambient);
 this.perspective=new T.PerspectiveCamera(52,1,.05,600);this.ortho=new T.OrthographicCamera(-12,12,8,-8,.05,600);
 this.scene.add(this.perspective,this.ortho);this.camera=this.perspective;this.camera.position.set(10,8,13);
 this.orbit=new OrbitControls(this.camera,canvas);this.orbit.target.set(0,.8,0);this.orbit.update();
 this.gizmo=new TransformControls(this.camera,canvas);this.gizmo.setSize(.75);this.scene.add(this.gizmo.getHelper());
 this.gizmo.addEventListener('dragging-changed',({value})=>{this.orbit.enabled=!value;if(value)ui.before();else this.commit()});
 this.ray=new T.Raycaster();this.yaw=0;this.pitch=.28;this.distance=7;this.sensitivity=1;this.keys=new Set();
 this.orbit.addEventListener('end',()=>{if(!this.playing)this.ui.savePose(this.camera.position.toArray(),this.orbit.target.toArray())});
 this.bind();ready().then(()=>{this.physicsAvailable=true}).catch(e=>ui.error(e.message));
 }
 bind(){
 const c=this.canvas;
 let box;
 const clear=()=>{box?.el.remove();box=null};
 c.addEventListener('pointerdown',e=>{
  if(this.playing||!e.shiftKey||e.button!==0)return;
  e.stopImmediatePropagation();c.focus();c.setPointerCapture(e.pointerId);
  const el=document.createElement('div');el.style.cssText='position:fixed;pointer-events:none;border:1px solid #47baff;background:#47baff20;z-index:20';
  c.parentElement.append(el);box={el,x:e.clientX,y:e.clientY};this.pointer=[box.x,box.y];this.wasHandle=false;
 },true);
 c.addEventListener('pointermove',e=>{
  if(!box)return;
  Object.assign(box.el.style,{left:Math.min(box.x,e.clientX)+'px',top:Math.min(box.y,e.clientY)+'px',width:Math.abs(box.x-e.clientX)+'px',height:Math.abs(box.y-e.clientY)+'px'});
 },true);
 c.addEventListener('pointercancel',clear);
 c.addEventListener('pointerup',e=>{
  if(!box)return;
  const {x,y}=box;clear();
  if(Math.hypot(e.clientX-x,e.clientY)<=4)return;
  e.stopImmediatePropagation();
  const r=c.getBoundingClientRect(),ids=[];
  for(const [id,n] of this.nodes){
   const point=n.root.getWorldPosition(v()).project(this.camera);
   const px=r.left+(point.x+1)*r.width/2,py=r.top+(1-point.y)*r.height/2;
   if(n.root.visible&&Math.abs(point.z)<=1&&(px-x)*(px-e.clientX)<=0&&(py-y)*(py-e.clientY)<=0)ids.push(id);
  }
  this.ui.selectMany(ids);
 },true);
 c.addEventListener('pointerdown',e=>{c.focus({preventScroll:true});this.pointer=[e.clientX,e.clientY];this.wasHandle=!!this.gizmo.axis;
 if(this.playing&&this.mode!=='free'&&e.button===0)this.capturePointer()});
 c.addEventListener('pointerup',e=>{if(this.wasHandle||!this.pointer||Math.hypot(e.clientX-this.pointer[0],e.clientY-this.pointer[1])>4)return;
 const rect=c.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.camera);
 const hit=this.ray.intersectObjects([...this.nodes.values()].map(n=>n.root),true)[0];let o=hit?.object;
 while(o&&!o.userData.actor)o=o.parent;if(o)this.ui.select(o.userData.actor,this.playing,e.shiftKey);else if(this.playing)this.ui.select(null,true)});
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement===c)this.lookWithMouse(e)});
 c.addEventListener('pointermove',e=>{if(this.playing&&this.mode!=='free'&&document.pointerLockElement!==c&&e.buttons===1&&e.pointerType==='mouse')this.lookWithMouse(e)});
 c.addEventListener('wheel',e=>{if(this.playing&&this.mode==='third'){this.distance=T.MathUtils.clamp(this.distance+Math.sign(e.deltaY),1,60);e.preventDefault()}},{passive:false});
 for(const type of ['keydown','keyup'])document.addEventListener(type,e=>{if(type==='keyup'){this.keys.delete(e.code);return}
 if(e.target.matches('input,select,textarea')||e.target.closest('dialog')||document.querySelector('dialog[open]')||e.repeat&&!this.keys.has(e.code))return;
 if(this.playing&&!this.ui.paused()&&this.flight&&!e.repeat)this.flight.key(e.code);
 if(this.flight?.active&&['KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft','ShiftRight','KeyG'].includes(e.code))e.preventDefault();
 this.keys.add(e.code)});
 window.addEventListener('blur',()=>this.keys.clear());
 }
 capturePointer(){
  if(document.pointerLockElement===this.canvas||!this.canvas.requestPointerLock)return;
  try{this.canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 lookWithMouse(e){
  this.yaw-=e.movementX*.003*this.sensitivity;this.pitch=T.MathUtils.clamp(this.pitch+e.movementY*.003*this.sensitivity,-1.2,1.35);
 }
 commit(){const o=this.gizmo.object;if(!o)return;
 const n=this.nodes.get(o.userData.actor);if(!n)return;
 this.ui.commit(n.a.id,o.position.toArray(),[o.rotation.x/rad,o.rotation.y/rad,o.rotation.z/rad],o.scale.toArray());
 }
 select(id){const n=this.nodes.get(id);if(n&&!this.playing)this.gizmo.attach(n.root);else this.gizmo.detach()}
 projection(kind){const camera=kind==='ortho'?this.ortho:this.perspective;if(camera===this.camera)return;
 camera.position.copy(this.camera.position);camera.quaternion.copy(this.camera.quaternion);this.camera=camera;this.orbit.object=camera;this.gizmo.camera=camera;this.orbit.update()}
 clearBatches(){for(const batch of this.batches||[]){for(const n of batch.members)if(n.mesh)n.mesh.visible=true;batch.mesh.removeFromParent();batch.mesh.dispose()}this.batches=[];this.batchKey=''}
 batchStatics(){
 const eligible=[...this.nodes.values()].filter(n=>n.mesh&&n.config.body==='fixed'&&!n.a.scripts.length&&!n.config.parent&&!n.config.utility&&n.root.visible&&n.root.children.length===1);
 const key=eligible.map(n=>n.a.id).join('/');if(key!==this.batchKey){this.clearBatches();this.batchKey=key;const byType=new Map();
 for(const n of eligible){const k=[n.config.shape,n.config.color,n.config.metal,n.config.rough].join('/');const group=byType.get(k)||[];group.push(n);byType.set(k,group)}
 for(const members of byType.values()){if(members.length<4)continue;const first=members[0].mesh,mesh=new T.InstancedMesh(first.geometry,first.material,members.length);mesh.castShadow=mesh.receiveShadow=true;this.scene.add(mesh);this.batches.push({mesh,members,fresh:true});for(const n of members)n.mesh.visible=false}}
 for(const batch of this.batches||[]){let changed=batch.fresh;for(const [i,n] of batch.members.entries()){n.root.updateWorldMatrix(true,false);const matrix=n.root.matrixWorld;if(batch.fresh||!n.instanceMatrix?.equals(matrix)){batch.mesh.setMatrixAt(i,matrix);n.instanceMatrix=matrix.clone();changed=true}}if(changed){batch.mesh.instanceMatrix.needsUpdate=true;batch.mesh.computeBoundingSphere()}batch.fresh=false}
 }
 remove(n){if(this.gizmo.object===n.root)this.gizmo.detach();if(n.body&&this.physics)this.physics.removeRigidBody(n.body);
 for(const child of [...n.root.children])if(child.userData.actor)this.scene.attach(child);
 n.mixer?.stopAllAction();n.light?.dispose();n.root.removeFromParent();dispose(n.root);this.nodes.delete(n.a.id)}
 reset(space){if(document.pointerLockElement===this.canvas)document.exitPointerLock();this.gizmo.detach();
 for(const n of [...this.nodes.values()])this.remove(n);for(const e of this.effects){e.mesh.removeFromParent();dispose(e.mesh)}this.effects=[];
 this.clearBatches();this.physics?.free();this.physics=null;this.playing=false;this.previousTarget=null;this.target=null;this.player=null;this.debugLines?.removeFromParent();this.acc=0;this.keys.clear();
 this.spotted=false;this.lossAge=null;
 for(const part of this.parts||[]){part.removeFromParent();dispose(part)}this.parts=[];
 this.flight=null;this.mission=space.mission;this.mode=space.camera;this.distance=space.distance;this.sensitivity=1;this.pitch=.28;this.yaw=0;
 this.scene.background.set(space.sky);this.scene.fog=null;this.ambient.color.set(0xe5f5ff);this.ambient.intensity=1.7;this.sun.intensity=2.4;
 this.snowfall=null;
 if(this.mission==='signal'){
  this.scene.fog=new T.Fog(space.sky,18,76);this.ambient.color.set('#a6ccff');this.sun.intensity=1.85;
  const field=new T.BufferGeometry(),flakes=[];
  for(let i=1;i<=1800;i++)flakes.push(17*Math.sin(i*37),i*1.713%28,28*Math.sin(i*13)-11);
  field.setAttribute('position',new T.Float32BufferAttribute(flakes,3));
  this.snowfall=new T.Points(field,new T.PointsMaterial({color:0xffffff,size:.048,transparent:true,opacity:.78,depthWrite:false}));
  this.scene.add(this.snowfall);this.parts.push(this.snowfall);
 }
 if(this.editorPose){this.camera.position.copy(this.editorPose.eye);this.orbit.target.copy(this.editorPose.target);this.editorPose=null}
 if(space.eye&&space.look){this.camera.position.fromArray(space.eye);this.orbit.target.fromArray(space.look)}
 this.projection(space.projection);this.orbit.enabled=true;this.orbit.update()}
 add(a,custom){
 const root=new T.Group();root.userData.actor=a.id;this.scene.add(root);
 const n={a,root,color:a.world?.color,config:a.world||this.ui.defaults(custom?'model':'box'),spawn:pos(a),clips:[],kind:null};
 this.nodes.set(a.id,n);
 if(custom){
 const manager=new T.LoadingManager();manager.setURLModifier(url=>{if(/^(blob:|data:)/i.test(url))return url;throw Error('Ресурс модели должен быть встроен')});
 const bytes=Uint8Array.from(atob(custom.glb),c=>c.charCodeAt(0));
 new GLTFLoader(manager).parseAsync(bytes.buffer,'').then(({scene,animations})=>{
 if(this.nodes.get(a.id)!==n){dispose(scene);return}
 const box=new T.Box3().setFromObject(scene),extent=box.getSize(v()),s=1/Math.max(.001,extent.x,extent.y,extent.z);
 n.modelExtent=extent.multiplyScalar(s);
 if(n.collider?.shapeType()===R.ShapeType.Cuboid){const half=root.getWorldScale(v()).multiply(n.modelExtent).multiplyScalar(.5);n.collider.setHalfExtents({x:Math.max(.015,half.x),y:Math.max(.015,half.y),z:Math.max(.015,half.z)})}
 const group=new T.Group();if(!n.config.cameraHands){group.scale.setScalar(s);scene.position.sub(box.getCenter(v()))}group.add(scene);root.add(group);n.skinRoot=scene;
 scene.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=!n.config.cameraHands;if(n.config.cameraHands)m.frustumCulled=false}});n.clips=animations;n.mixer=new T.AnimationMixer(scene);
 }).catch(e=>this.ui.error(e.message));
 }else if(n.config.shape!=='group'){const mesh=new T.Mesh(geometry(n.config.shape),new T.MeshStandardMaterial({color:n.config.color,metalness:n.config.metal,roughness:n.config.rough,side:n.config.shape==='terrain'?T.DoubleSide:T.FrontSide}));
 mesh.castShadow=mesh.receiveShadow=true;n.mesh=mesh;root.add(mesh)}
 if(n.config.role==='ridge'){
  n.mesh.geometry.dispose();n.mesh.geometry=new T.ConeGeometry(.5,1,7);n.mesh.material.flatShading=true;
  const snow=new T.Mesh(new T.ConeGeometry(.145,.29,7),new T.MeshStandardMaterial({color:'#dceaff',flatShading:true}));
  snow.position.y=.36;root.add(snow);
 }
 if(n.config.role==='gate'){
  n.mesh.geometry.dispose();n.mesh.geometry=new T.TorusGeometry(2,.095,12,56);
  n.mesh.material.emissive.set('#265448');
  if(this.mission==='signal'){
   const ticks=new T.InstancedMesh(new T.BoxGeometry(.09,.22,.11),new T.MeshBasicMaterial({color:'#fff4bb'}),16);
   for(let i=0;i<16;i++){
    const angle=i*Math.PI/8;
    ticks.setMatrixAt(i,new T.Matrix4().makeRotationZ(angle).setPosition(-2.04*Math.sin(angle),2.04*Math.cos(angle),.05))
   }
   root.add(ticks);
  }
 }
 if(n.config.role==='resident'||n.config.role==='pilot'){
  if(this.mission==='signal'&&n.config.role==='pilot'){
   const cap=new T.Mesh(new T.SphereGeometry(.42,16,10,0,Math.PI*2,0,Math.PI*.56),new T.MeshStandardMaterial({color:'#e95135'}));
   cap.scale.y=.5;cap.position.y=.43;
   const trim=new T.Mesh(new T.CylinderGeometry(.43,.43,.065,18),new T.MeshStandardMaterial({color:'#ffde9e'}));
   trim.position.y=.42;root.add(cap,trim);
  }
  const head=new T.Mesh(new T.SphereGeometry(.38,16,12),new T.MeshStandardMaterial({color:'#e4ae82'}));
  head.position.y=.39;head.scale.y=.45;root.add(head);
  n.mesh.scale.set(.86,.55,.86);n.mesh.position.y=.045;
  n.limbs=[];
  for(const side of [-1,1])for(const leg of [false,true]){
   const limb=new T.Mesh(new T.BoxGeometry(.23,leg?.35:.31,.28),new T.MeshStandardMaterial({color:leg?'#263751':n.config.color}));
   limb.position.set(side*(leg?.17:.52),leg?-.32:0,0);root.add(limb);n.limbs.push(limb);
  }
 }
 if(n.config.role==='drone'){
  for(const x of [-.54,.54])for(const z of [-.62,.62]){
   const rotor=new T.Mesh(new T.CylinderGeometry(.32,.32,.14,18),new T.MeshStandardMaterial({color:'#162f42'}));
   rotor.position.set(x,.5,z);root.add(rotor);
  }
 }
 this.transform(n);return n;
 }
 transform(n){const {a,root}=n;root.position.copy(pos(a));root.rotation.set((a.modelPitch||0)*rad,(a.modelYaw||0)*rad,(a.modelRoll||0)*rad,'YXZ');
 root.scale.fromArray(n.config.scale).multiplyScalar(a.size/100);root.visible=a.visible;if(n.config.utility&&n.mesh)n.mesh.visible=false}
 reparentTransform(id){
  const o=this.nodes.get(id)?.root;if(!o)return null;o.updateWorldMatrix(true,false);
  const position=v(),scale=v(),rotation=new T.Quaternion();o.matrixWorld.decompose(position,rotation,scale);const e=new T.Euler().setFromQuaternion(rotation,'YXZ');
  return {position:position.toArray(),angles:[e.x/rad,e.y/rad,e.z/rad],scale:scale.toArray()};
 }
 makeBody(n,kind){
 if(!this.physics)return;if(n.config.role==='gate')kind='fixed';if(n.config.shape==='group'||n.config.cameraHands||n.config.skin)kind='off';if(n.body)this.physics.removeRigidBody(n.body);n.body=null;n.collider=null;n.kind=kind;if(kind==='off')return;
 const dynamic=kind==='dynamic';const desc=dynamic?R.RigidBodyDesc.dynamic():kind==='kinematic'?R.RigidBodyDesc.kinematicPositionBased():R.RigidBodyDesc.fixed();
 const pt=n.root.getWorldPosition(v()),q=n.root.getWorldQuaternion(new T.Quaternion());
 desc.setTranslation(pt.x,pt.y,pt.z).setRotation(q);if(n.player||n.chase)desc.lockRotations().setCcdEnabled(true);
 n.body=this.physics.createRigidBody(desc);const s=n.root.getWorldScale(v()).multiplyScalar(.5);
 const h=n.config.shape;let shape;
 if(n.modelExtent&&!n.player)s.multiply(n.modelExtent);s.max(v(.015,.015,.015));
 if(n.config.role==='gate'){
  const g=n.mesh.geometry.clone();g.scale(s.x*2,s.y*2,s.z*2);
  n.collider=this.physics.createCollider(R.ColliderDesc.trimesh(g.attributes.position.array,new Uint32Array(g.index.array)).setFriction(.65),n.body);
  g.dispose();return;
 }
 if(n.player||h==='capsule')shape=R.ColliderDesc.capsule(Math.max(.01,s.y-Math.min(s.x,s.z,s.y)),Math.min(s.x,s.z,s.y));
 else if(h==='sphere'&&Math.abs(s.x-s.y)+Math.abs(s.x-s.z)<.001)shape=R.ColliderDesc.ball(s.x);
 else if(h==='cylinder')shape=R.ColliderDesc.cylinder(s.y,Math.max(s.x,s.z));
 else if(h==='terrain'){const g=n.root.children[0].geometry.clone();g.scale(s.x*2,s.y*2,s.z*2);shape=R.ColliderDesc.trimesh(g.attributes.position.array,new Uint32Array(g.index.array));g.dispose()}
 else shape=R.ColliderDesc.cuboid(s.x,h==='plane'?s.y*.04:s.y,s.z);
 n.collider=this.physics.createCollider(shape.setFriction(n.player?0:.65).setSensor(kind==='sensor'),n.body);
 if(n.player)n.collider.setFrictionCombineRule(R.CoefficientCombineRule.Min);
 }
 sync(actors,assets){
 const ids=new Set(actors.map(a=>a.id));for(const n of [...this.nodes.values()])if(!ids.has(n.a.id))this.remove(n);
 for(const a of actors){let n=this.nodes.get(a.id);
 if(n&&(n.a.asset!==a.asset||n.config.shape!==(a.world?.shape||(assets.some(s=>s.id===a.asset&&s.glb)?'model':'box')))){this.remove(n);n=null}
 if(!n)n=this.add(a,assets.find(s=>s.id===a.asset&&s.glb));n.a=a;if(a.world&&(n.config!==a.world||n.color!==a.world.color)){n.color=a.world.color;n.config=a.world;if(!this.playing&&n.root.children[0]?.material)n.root.children[0].material.color.set(n.config.color)}
 if(!this.gizmo.dragging||this.gizmo.object!==n.root)this.transform(n);
 }
 for(const n of this.nodes.values()){
 let parent=this.playing&&n.config.cameraHands?this.camera:this.nodes.get(n.config.parent)?.root;for(let o=parent;o;o=o.parent)if(o===n.root){parent=null;break}
 if(n.root.parent!==(parent||this.scene))(parent||this.scene).add(n.root)}
 }
 async begin(){await ready();if(!this.playing)return;if(!this.physics){this.physics=new R.World({x:0,y:-9.81,z:0});this.physics.timestep=1/60;
 for(const n of this.nodes.values())this.makeBody(n,n.config.body);
 const drone=[...this.nodes.values()].find(n=>n.config.role==='drone');
 if(drone?.body?.isDynamic()){
  drone.body.setGravityScale(0,true);drone.body.lockRotations(true,true);drone.body.enableCcd(true);
  this.flight=new Flight(this,drone,this.mission);
 }
 }}
 start(){if(this.playing)return;this.editorPose={eye:this.camera.position.clone(),target:this.orbit.target.clone()};this.playing=true;this.gizmo.detach();this.begin().catch(e=>this.ui.error(e.message))}
 async command(type,p,a,body,signal){
 await this.begin();const n=this.nodes.get(a.id);if(!n||!this.playing||signal?.aborted)return;
 const target=this.targetFor(p.target);const b=n.body;
 const player=()=>n.player??={speed:4,sprint:0,jump:0,hp:100,max:100,walk:false,clips:{}};
 const respawn=()=>{place(a,n.spawn);this.transform(n);b?.setTranslation(n.spawn,true);b?.setLinvel(v(),true);player().hp=player().max};
 switch(type){
 case 'playerCreate':{
  if(this.player&&this.player!==n){this.ui.error('Игрок уже назначен: '+this.player.a.name);break}
  this.player=n;player();this.makeBody(n,'dynamic');this.target=n;
  if(this.surfacePoint(a.id)?.y>n.spawn.y+.2)this.ui.error(a.name+' стартует под поверхностью. Поднимите объект в свойствах.');
  break
 }
 case 'playerWalk':player().walk=p.enabled==='yes';break;
 case 'playerSpeed':player().speed=p.n;break;case 'playerSprint':player().sprint=p.n;break;
 case 'playerJump':player().jump=p.n;break;case 'playerCrouch':player().crouch=p.enabled==='yes';break;
 case 'playerHealth':player().hp=player().max=p.n;break;case 'playerDamage':if((player().hp-=p.n)<=0)respawn();break;
 case 'playerSpawn':respawn();break;case 'playerClips':player().clips={...p};break;
 case 'viewMode':this.mode=p.mode;this.target=n;break;case 'viewRange':this.distance=p.n;break;case 'viewSpeed':this.sensitivity=p.n;break;
 case 'body3':this.makeBody(n,p.kind);break;case 'gravity3':b?.setGravityScale(p.enabled==='yes'?1:0,true);break;
 case 'mass3':n.collider?.setMass(p.n);break;case 'friction3':n.collider?.setFriction(p.n);break;case 'bounce3':n.collider?.setRestitution(p.n);break;
 case 'force3':if(b){if(p.kind==='force')b.addForce(p,true);else b.applyImpulse(p,true)}break;
 case 'near3':if(target&&n.root.getWorldPosition(v()).distanceTo(target.root.getWorldPosition(v()))<p.n)await body();break;
 case 'contact3':if(n.collider&&target?.collider){let touch=n.pursuitContact===target.a.id||this.physics.intersectionPair(n.collider,target.collider);
 this.physics.contactPair(n.collider,target.collider,m=>{if(m.numContacts())touch=true});if(touch)await body()}break;
 case 'chase3':case 'flyChase':{
  if(!n.collider||n.kind==='sensor'){this.ui.error(a.name+': NPC нужно тело со столкновениями');break}
  if(!target&&p.target!=='@player'){this.ui.error(a.name+': цель «'+p.target+'» отсутствует или имя неоднозначно');break}
  if(target===n){this.ui.error(a.name+': NPC не может следовать за собой');break}
  const flying=type==='flyChase';
  n.pursuitContact=null;
  n.chase={ref:p.target,speed:p.n,distance:flying?p.distance:.65,flying,obstacleSide:0};
  if(n.kind==='fixed'||n.config.pursuit&&!n.body.isKinematic())this.makeBody(n,'kinematic');
  if(n.body.isDynamic()){n.body.lockRotations(true,true);n.body.enableCcd(true);if(flying)n.body.setGravityScale(0,true)}
  if(flying){n.hoverY=n.body.translation().y;a.modelPitch=a.modelRoll=0;n.collider.setFriction(.08);n.collider.setFrictionCombineRule(R.CoefficientCombineRule.Min)}
  break
 }
 case 'lightSource':{if(n.light){n.light.target?.removeFromParent();n.light.removeFromParent();n.light.dispose()}
 const light=p.kind==='sun'?new T.DirectionalLight(p.color,p.n):p.kind==='spot'?new T.SpotLight(p.color,p.n,p.radius):new T.PointLight(p.color,p.n,p.radius);
 light.castShadow=p.kind!=='point';n.root.add(light);if(light.target){light.target.position.set(0,-1,-1);n.root.add(light.target)}n.light=light;break}
 case 'daylight':{const day=p.time==='day';this.sun.intensity=day?2.4:.12;this.ambient.intensity=day?1.7:.34;this.scene.background.set(day?'#b8d9e7':'#16283b');break}
 case 'ambient3':this.ambient.color.set(p.color);this.ambient.intensity=p.n;break;
 case 'skyColor':this.scene.background.set(p.color);break;
 case 'mist':this.scene.fog=new T.FogExp2(p.color,p.n);break;
 case 'surface3':case 'glow3':n.root.traverse(m=>{for(const mat of [].concat(m.material||[])){if(type==='surface3'){mat.color?.set(p.color);mat.metalness=p.metal;mat.roughness=p.rough}else{mat.emissive?.set(p.color);mat.emissiveIntensity=p.n}}});break;
 case 'burst3':{const count=Math.round(p.n),positions=new Float32Array(count*3),velocity=positions.map((_,i)=>i%3===1?2+Math.random()*2:(Math.random()-.5)*5);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));
 const mesh=new T.Points(g,new T.PointsMaterial({color:p.color,size:.09}));mesh.position.copy(n.root.getWorldPosition(v()));mesh.frustumCulled=false;this.scene.add(mesh);this.effects.push({mesh,velocity,age:0});break}
 }}
 targetFor(ref){
  if(ref==='@player')return this.player;
  if(ref?.startsWith('@id:'))return this.nodes.get(ref.slice(4));
  const matches=[...this.nodes.values()].filter(n=>n.a.name===ref);
  return matches.length===1?matches[0]:null;
 }
 kitSite(x,z,halfX,halfZ){
  this.scene.updateMatrixWorld(true);
  const occupied=[];
  for(const {root,config} of this.nodes.values()){
   if(root.parent!==this.scene||!root.visible||['terrain','plane'].includes(config.shape))continue;
   const b=new T.Box3().setFromObject(root);
   if(!b.isEmpty()&&b.max.y>.04&&b.min.y<4)occupied.push(b)
  }
  const free=(x,z)=>!occupied.some(b=>x+halfX+.15>b.min.x&&x-halfX-.15<b.max.x&&z+halfZ+.15>b.min.z&&z-halfZ-.15<b.max.z);
  if(free(x,z))return [x,z];
  for(let i=1;i<=48;i++){
   const d=i*.5;
   for(const [a,b] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]])
    if(free(x+a,z+b))return [x+a,z+b]
  }
  return null
 }
 layoutBounds(id,axis){
  const root=this.nodes.get(id)?.root;
  if(!root?.parent)return;
  root.updateWorldMatrix(true,true);
  const box=new T.Box3().setFromObject(root);
  if(box.isEmpty()||!root.parent.matrixWorld.determinant())return;
  const min=box.min[axis],max=box.max[axis],origin=root.getWorldPosition(v());
  return {min,max,center:(min+max)/2,width:max-min,shift(delta){
   const point=origin.clone();point[axis]+=delta;
   return root.parent.worldToLocal(point).toArray()
  }}
 }
 frameObjects(ids,direction){
  const box=new T.Box3();
  for(const id of ids){
   const root=this.nodes.get(id)?.root;
   if(root){root.updateWorldMatrix(true,true);box.expandByObject(root)}
  }
  if(box.isEmpty())return false;
  const center=box.getCenter(v()),radius=Math.max(.2,box.getSize(v()).length()/2);
  const cam=this.camera,aspect=this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight);
  const axis=direction?v(...direction):cam.position.clone().sub(this.orbit.target);
  if(!axis.lengthSq())axis.set(1,1,1);
  const half=Math.atan(Math.tan(this.perspective.fov*rad/2)*Math.min(1,aspect));
  if(cam.isOrthographicCamera)cam.zoom=8*Math.min(1,aspect)/(radius*1.14);
  cam.position.copy(center).addScaledVector(axis.normalize(),radius*1.14/Math.sin(half));
  this.orbit.target.copy(center);cam.updateProjectionMatrix();this.orbit.update();
  this.ui.savePose(cam.position.toArray(),center.toArray());return true
 }
 floorPosition(id,excluded){
  const root=this.nodes.get(id)?.root;if(!root)return;
  this.scene.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(root);if(box.isEmpty())return;
  const point=box.getCenter(v());point.y=box.min.y+.005;
  const ray=new T.Raycaster(point,v(0,-1,0));
  const meshes=[];
  for(const node of this.nodes.values()){
   if(!node.root.visible||node.config.body!=='fixed'||excluded.has(node.a.id))continue;
   node.root.traverseVisible(obj=>{if(obj.isMesh&&obj.visible){
    let owner=obj;while(owner&&!owner.userData.actor)owner=owner.parent;
    if(owner===node.root)meshes.push(obj)
   }});
  }
  const hit=ray.intersectObjects(meshes,false)[0];
  if(!hit&&box.min.y<0)return;
  const pos=root.getWorldPosition(v());pos.y+=(hit?.point.y??0)-box.min.y;
  return root.parent.worldToLocal(pos).toArray()
 }
 surfacePoint(id){
  const node=this.nodes.get(id);if(!node)return null;
  const point=node.root.getWorldPosition(v());point.y=500;
  const roots=[...this.nodes.values()].filter(n=>n!==node&&['terrain','plane'].includes(n.config.shape)).map(n=>n.root);
  const ray=new T.Raycaster(point,v(0,-1,0));return ray.intersectObjects(roots,true)[0]?.point||null;
 }
 chaseMotion(n,position,dt){
  const {chase,body,collider}=n,target=this.targetFor(chase.ref);
  if(n.config.pursuit)return this.pursuitMotion(n,target,position,dt);
  if(!target||target===n)return v();
  const goal=target.root.getWorldPosition(v()).sub(position);
  if(!chase.flying)goal.y=0;
  const distance=goal.length(),speed=Math.min(chase.speed,Math.max(0,distance-chase.distance)*2.5);
  if(speed<.04)return v();
  const desired=goal.normalize(),ahead=Math.min(Math.max(.45,speed*.45),distance-chase.distance+.1);
  const clear=(direction,range)=>!this.physics.castShape(
   body.translation(),body.rotation(),direction,collider.shape,.012,range,false,
   R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,collider,body,other=>{
    const touch=collider.contactCollider(other,.04);
    return !touch||direction.dot(touch.normal1)>.055;
   });

  if(clear(desired,ahead)){chase.obstacleSide=0;chase.detour=0;chase.retry=0;return desired.multiplyScalar(speed)}
  if(chase.retry>0){chase.retry-=dt;return v()}
  chase.detour=(chase.detour||0)+dt;if(chase.detour>2.8){chase.detour=0;chase.retry=.65;chase.obstacleSide=-chase.obstacleSide;return v()}
  const side=v().crossVectors(desired,v(0,1,0));if(side.lengthSq()<.01)side.set(1,0,0);else side.normalize();
  const up=v(0,1,0),bypass=chase.obstacleSide||1;
  const alternatives=[side.clone().multiplyScalar(bypass),side.clone().multiplyScalar(-bypass),...(chase.flying?[up,v(0,-1,0)]:[])];
  for(const [i,axis] of alternatives.entries()){
   const mixed=axis.clone().addScaledVector(desired,.5).normalize();
   if(clear(mixed,ahead)){if(i<2)chase.obstacleSide=i===0?bypass:-bypass;return mixed.multiplyScalar(speed*.72)}
   if(clear(axis,ahead)){if(i<2)chase.obstacleSide=i===0?bypass:-bypass;return axis.multiplyScalar(speed*.6)}
  }
  return v();
 }
 pursuitMotion(n,target,position,dt){
  const chase=n.chase;
  if(!target||this.ui.round?.()!==1||!n.a.visible){chase.path=null;chase.velocity=v();n.pursuitContact=null;return v()}
  const seconds=this.ui.clock?.()||0;const speed=seconds>=28?chase.speed+3.45:seconds>=12?chase.speed+1.75:chase.speed;
  chase.speedNow=speed;
  const goal=target.root.getWorldPosition(v());goal.y=T.MathUtils.clamp(goal.y+.04,1.05,3.8);
  if(this.mission==='escape'){
   const delta=goal.clone().sub(position),distance=delta.length();
   const wall=distance>.1&&this.physics.castRay(new R.Ray(position,delta.normalize()),distance,true,R.QueryFilterFlags.ONLY_FIXED);
   this.spotted=!wall;
   if(!wall){chase.memory=goal.clone();chase.cooldown=5}
   else{
    chase.cooldown=(chase.cooldown||0)-dt;
    if(!chase.memory||position.distanceTo(chase.memory)<1.3||chase.cooldown<0){
     const route=[[17,-6],[5,-15],[-4,-3],[9,6]];
     const [x,z]=route[chase.waypoint||0];chase.waypoint=((chase.waypoint||0)+1)%route.length;
     chase.memory=v(x,2,z);chase.cooldown=5;
    }
    goal.copy(chase.memory);
   }
  }
  const bounds={left:-6.30,right:20.3,front:-19.6,back:7.65};
  chase.replan=(chase.replan||0)-dt;
  const clear=(direction,distance)=>!this.physics.castShape(n.body.translation(),n.body.rotation(),direction,n.collider.shape,
   .02,distance,false,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,n.collider,n.body,other=>{
    if(other.handle===target.collider?.handle)return false;
    const touch=n.collider.contactCollider(other,.035);return !touch||direction.dot(touch.normal1)>.04;
   });
  if(chase.replan<=0||!chase.path?.length){
   chase.obstacles??=[...this.nodes.values()].filter(o=>o!==n&&o!==target&&o.kind==='fixed'&&o.config.shape!=='terrain')
    .map(o=>new T.Box3().setFromObject(o.root)).filter(box=>box.max.y>.9);
   chase.path=planFlight(position,goal,chase.obstacles,bounds);chase.replan=.18;
  }
  while(chase.path.length>1&&Math.hypot(position.x-chase.path[0].x,position.z-chase.path[0].z)<.26)chase.path.shift();
  const next=chase.path[0]||goal;
  const heading=v(next.x-position.x,0,next.z-position.z);
  const direct=v(goal.x-position.x,0,goal.z-position.z);
  if(heading.lengthSq()<.04)heading.copy(direct);
  heading.normalize();
  const climb=T.MathUtils.clamp((goal.y-position.y)*2.1,-2.2,2.2);
  const desired=heading.multiplyScalar(this.mission==='escape'&&!this.spotted?speed*.48:speed);desired.y=climb;
  const old=chase.velocity||v();
  const turn=old.clone().lerp(desired,1-Math.exp(-11*dt));
  const usable=velocity=>velocity.lengthSq()<.001||clear(velocity.clone().normalize(),velocity.length()*dt+.065);
  if(usable(turn)){chase.velocity=turn;return turn}
  const sidestep=[0,.42,-.42,.84,-.84,1.25,-1.25,1.58,-1.58,2.2,-2.2]
   .map(angle=>desired.clone().applyAxisAngle(v(0,1,0),angle).multiplyScalar(.73))
   .find(usable);
  if(sidestep){chase.velocity=sidestep;return sidestep}
  chase.replan=0;chase.velocity=v();return chase.velocity;
 }
 finishRound(dt){
  if(this.mission!=='escape'||!this.player||this.ui.round()!==-1)return;
  if(this.lossAge===null){
   this.lossAge=0;this.mode='third';this.distance=5;
   if(document.pointerLockElement===this.canvas)document.exitPointerLock();
   for(let i=0;i<6;i++){
    const mesh=new T.Mesh(new T.BoxGeometry(.37,i===0?.58:.34,.34),new T.MeshStandardMaterial({color:['#337493','#e1b186','#405366'][i%3],transparent:true}));
    mesh.position.copy(this.player.root.position);this.scene.add(mesh);this.parts.push(mesh);
   }
  }
  for(const n of this.nodes.values())if(n.config.skin||n.config.cameraHands||n===this.player)n.root.visible=false;
  const t=this.lossAge+=dt;
  this.parts.forEach((m,i)=>{
   m.position.add(v(Math.cos(i*1.047),2+i*.34-8*t,Math.sin(i*1.047)).multiplyScalar(dt));
   m.rotation.set(i*t,t*3,0);m.material.opacity=Math.max(0,1-t*t);m.visible=t<1;
  });
 }
 renderAvatars(dt,playing,paused){
  if(this.hands)this.hands.visible=false;
  if(!playing)return;
  const player=this.player,target=this.target;
  const first=this.mode==='first'&&player&&target===player;
  const velocity=player?.body?.linvel(),speed=velocity?Math.hypot(velocity.x,velocity.z):0;
  if(!paused){this.walkPhase=(this.walkPhase||0)+dt*Math.min(15,4+speed*1.3);this.walkWeight=T.MathUtils.lerp(this.walkWeight||0,Math.min(1,speed/5),Math.min(1,dt*10))}
  const amount=this.walkWeight||0,phase=this.walkPhase||0;
  if(player?.limbs){
   player.limbs.forEach((limb,i)=>limb.rotation.x=Math.sin(phase)*amount*.7*[1,-1,-1,1][i]);
   if(first){
    if(!this.hands){
     this.hands=new T.Group();
     for(const side of [-1,1]){
      const arm=new T.Mesh(new T.BoxGeometry(.095,.09,.31),new T.MeshStandardMaterial({color:'#237c89'}));
      arm.position.set(side*.206,-.177,-.36);arm.rotation.y=side*.28;
      const hand=new T.Mesh(new T.BoxGeometry(.09,.085,.09),new T.MeshStandardMaterial({color:'#e4ae82'}));
      hand.position.z=-.19;arm.add(hand);this.hands.add(arm);
     }
    }
    if(this.hands.parent!==this.camera)this.camera.add(this.hands);this.hands.visible=true;this.hands.position.y=Math.sin(phase)*amount*.009;
   }
  }
  for(const n of this.nodes.values()){
   if(n.config.cameraHands){n.root.visible=!!first&&n.a.visible;n.root.position.set(Math.sin(phase*.5)*.021*amount,Math.sin(phase)*.016*amount,0);n.root.rotation.set(0,0,Math.sin(phase*.5)*.022*amount);continue}
   if(!n.config.skin)continue;
   n.root.visible=n.a.visible&&!first;
   if(!n.skinRoot)continue;
   for(const [name,sign] of [['Arm_L',1],['Arm_R',-1],['Leg_L',-1],['Leg_R',1]]){
    const limb=n.skinRoot.getObjectByName(name);if(limb)limb.rotation.x=Math.sin(phase)*sign*.46*amount;
   }
  }
 }
 renderColliders(){
  if(!this.debug||!this.physics){if(this.debugLines)this.debugLines.visible=false;return}
  const {vertices,colors}=this.physics.debugRender();
  if(!this.debugLines){this.debugLines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({vertexColors:true,depthTest:false}));this.debugLines.frustumCulled=false;this.scene.add(this.debugLines)}
  if(!this.debugLines.parent)this.scene.add(this.debugLines);
  this.debugLines.geometry.dispose();this.debugLines.geometry=new T.BufferGeometry();
  this.debugLines.geometry.setAttribute('position',new T.BufferAttribute(vertices,3));
  this.debugLines.geometry.setAttribute('color',new T.BufferAttribute(colors,4));this.debugLines.visible=true;
 }
 step(dt){
 if(this.flight?.active)this.flight.step(dt);
 for(const n of this.nodes.values()){
 const {a,body,player}=n;if(!body)continue;
 const position=n.root.getWorldPosition(v());if(position.distanceToSquared(body.translation())>1e-8)body.setTranslation(position,true);
 const rot=n.root.getWorldQuaternion(new T.Quaternion());if(1-Math.abs(rot.dot(body.rotation()))>1e-6)body.setRotation(rot,true);
 let direction,speed;
 if(player&&this.player===n&&this.flight?.active){
  body.setLinvel({x:0,y:body.linvel().y,z:0},true);
 }else if(player&&this.player===n){
 const ray=new R.Ray(body.translation(),{x:0,y:-1,z:0}),half=n.root.scale.y*.5;
 const hit=this.physics.castRayAndGetNormal(ray,half+.12,false,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,n.collider,body);
 const grounded=!!hit&&hit.normal.y>.55&&body.linvel().y<.85,walk=player.walk,k=this.keys;
 const x=Number(k.has('KeyD'))-Number(k.has('KeyA')),z=Number(k.has('KeyS'))-Number(k.has('KeyW'));
 direction=walk?v(x,0,z).normalize().applyAxisAngle(v(0,1,0),this.yaw):v();
 const crouched=player.crouch&&k.has('KeyC'),run=player.sprint&&(k.has('ShiftLeft')||k.has('ShiftRight'));
 speed=crouched?player.speed*.45:run?player.sprint:player.speed;
 if(crouched!==n.crouched){n.crouched=crouched;const col=n.collider;if(col?.shapeType()===R.ShapeType.Capsule){const length=Math.max(.01,half-col.radius());col.setHalfHeight(length*(crouched?.4:1));col.setTranslationWrtParent({x:0,y:crouched?-length*.6:0,z:0})}}
 if(n.root.children[0]){const mesh=n.root.children[0];mesh.userData.baseHeight??=mesh.scale.y;mesh.scale.y=mesh.userData.baseHeight*(crouched?.65:1)}
 if(player.jump&&grounded&&k.has('Space')&&!n.jumpHeld)body.setLinvel({...body.linvel(),y:player.jump},true);n.jumpHeld=k.has('Space');
 const state=!grounded?'jump':direction.lengthSq()?run?'run':'walk':'idle';const clip=n.clips.find(c=>c.name.toLowerCase()===(player.clips[state]||state).toLowerCase());
 if(clip&&n.clip!==clip){n.action?.fadeOut(.15);n.action=n.mixer.clipAction(clip).reset().fadeIn(.15).play();n.clip=clip}
 }else if(n.chase){direction=this.chaseMotion(n,position,dt);speed=1}
 if(direction&&speed!==undefined){
 const velocity=body.linvel(),alpha=1-Math.exp(-14*dt);direction.multiplyScalar(speed);
 if(body.isDynamic()){
  let vertical=velocity.y;
  if(n.chase?.flying){n.hoverY=T.MathUtils.clamp(n.hoverY+direction.y*dt,position.y-.65,position.y+.65);vertical=direction.y+T.MathUtils.clamp((n.hoverY-position.y)*13,-3.8,3.8)}
  body.setLinvel({x:T.MathUtils.lerp(velocity.x,direction.x,alpha),y:vertical,z:T.MathUtils.lerp(velocity.z,direction.z,alpha)},true);
 }
 else if(body.isKinematic())body.setNextKinematicTranslation(position.addScaledVector(direction,dt));
 if(direction.x*direction.x+direction.z*direction.z>.001){const angle=Math.atan2(direction.x,direction.z);let old=(a.modelYaw||0)*rad;
 a.modelYaw=(old+Math.atan2(Math.sin(angle-old),Math.cos(angle-old))*alpha)/rad}}
 }
 this.physics.step();
 for(const n of this.nodes.values())if(n.config.pursuit&&n.collider&&this.player?.collider&&this.ui.round?.()===1)this.physics.contactPair(n.collider,this.player.collider,manifold=>{if(manifold.numContacts())n.pursuitContact=this.player.a.id});
 for(const n of this.nodes.values())if(n.body){const pt=v().copy(n.body.translation());n.root.parent.worldToLocal(pt);place(n.a,pt);n.root.position.copy(pt);
 if(n===this.flight?.drone&&this.flight.active)n.root.rotation.set(0,this.yaw,this.flight.bank,'YXZ');
 if(n.body.isDynamic()&&!n.player&&!n.chase&&n!==this.flight?.drone){const q=new T.Quaternion().copy(n.body.rotation());n.root.quaternion.copy(n.root.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));
 n.a.modelPitch=n.root.rotation.x/rad;n.a.modelYaw=n.root.rotation.y/rad;n.a.modelRoll=n.root.rotation.z/rad}
 if(n.player&&n.a.y < -600){place(n.a,n.spawn);n.body.setTranslation(n.spawn,true);n.body.setLinvel(v(),true)}}
 }
 follow(dt){
 const n=this.target;if(!n||this.mode==='free')return;
 const target=n.root.getWorldPosition(v());
 if(this.previousTarget&&this.previousTarget.distanceToSquared(target)<1)target.lerp(this.previousTarget,1-this.acc*60);
 target.y+=this.mode==='first'&&n.config.utility?1.02:n.root.scale.y*.28;
 const d=this.distance;const offset=v(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch)).multiplyScalar(d);
 if(this.mode==='top')offset.set(0,d,.001);if(this.mode==='iso')offset.set(.6,.65,.6).multiplyScalar(d);
 if(this.mode==='follow')offset.set(0,d*.5,d);
 if(this.mode==='first'){if(n.config.utility&&this.camera.isPerspectiveCamera)this.camera.fov=52;this.camera.position.copy(target);this.camera.lookAt(target.clone().sub(offset));n.root.visible=false;return}
 n.root.visible=n.a.visible;
 if(this.physics&&offset.length()>.1){const dir=offset.clone().normalize();const ray=new R.Ray(target,dir);
 const hit=this.physics.castRay(ray,offset.length(),true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,n.collider,n.body);
 if(hit)offset.setLength(Math.max(.08,hit.timeOfImpact-.15))}
 const eye=target.clone().add(offset);this.camera.position.lerp(eye,1-Math.exp(-10*dt));
 if(this.physics){const arm=this.camera.position.clone().sub(target),len=arm.length();if(len>.01){arm.normalize();const hit=this.physics.castRay(new R.Ray(target,arm),len,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,n.collider,n.body);if(hit)this.camera.position.copy(target).addScaledVector(arm,Math.max(.05,hit.timeOfImpact-.1))}}
 if(n.config.utility&&this.camera.isPerspectiveCamera){const close=this.camera.position.distanceTo(target);this.camera.fov=52+T.MathUtils.clamp((3.1-close)*17,0,24)}
 this.camera.lookAt(target);
 }
 draw(dt,playing,paused,actors,assets,settings,selected){
 if(this.snowfall&&playing&&!paused){
  const a=this.snowfall.geometry.attributes.position;
  for(let i=1;i<a.array.length;i+=3){
   a.array[i]-=dt*(.52+i%7*.11);
   if(a.array[i]<0)a.array[i]+=28
  }
  a.needsUpdate=true
 }
 this.sync(actors,assets);if(playing&&!this.playing)this.start();this.orbit.enabled=!this.gizmo.dragging&&(!playing||this.mode==='free');
 this.grid.visible=this.axes.visible=!playing&&!this.hideGuides;if(!playing&&this.camera.isPerspectiveCamera)this.camera.fov=52;if(!playing&&this.gizmo.object?.userData.actor!==selected)this.select(selected);
 if(playing&&!paused){this.acc=Math.min((this.acc||0)+dt,.2);while(this.physics&&this.acc>=1/60){if(this.target)this.previousTarget=this.target.root.getWorldPosition(v());this.step(1/60);this.acc-=1/60}
 for(const n of this.nodes.values())n.mixer?.update(dt);this.follow(dt);
 for(const e of [...this.effects]){e.age+=dt;const p=e.mesh.geometry.attributes.position;
 for(let i=0;i<p.count;i++){e.velocity[i*3+1]-=5*dt;p.setXYZ(i,p.getX(i)+dt*e.velocity[i*3],p.getY(i)+dt*e.velocity[i*3+1],p.getZ(i)+dt*e.velocity[i*3+2])}p.needsUpdate=true;
 if(e.age>1.3){e.mesh.removeFromParent();dispose(e.mesh);this.effects.splice(this.effects.indexOf(e),1)}}}
 if(this.orbit.enabled){if(document.activeElement===this.canvas&&!this.gizmo.dragging){const keys=this.keys,forward=this.camera.getWorldDirection(v()),right=v().crossVectors(forward,this.camera.up).normalize();const delta=forward.multiplyScalar(Number(keys.has('KeyW'))-Number(keys.has('KeyS'))).addScaledVector(right,Number(keys.has('KeyD'))-Number(keys.has('KeyA')));delta.y+=Number(keys.has('KeyE'))-Number(keys.has('KeyQ'));delta.multiplyScalar(dt*(keys.has('ShiftLeft')?15:5));this.camera.position.add(delta);this.orbit.target.add(delta)}this.orbit.update()}
 const c=this.canvas,w=Math.max(1,c.clientWidth),h=Math.max(1,c.clientHeight),aspect=w/h;
 if(this.camera.isPerspectiveCamera)this.camera.aspect=aspect;else Object.assign(this.camera,{left:-8*aspect,right:8*aspect,top:8,bottom:-8});
 this.camera.updateProjectionMatrix();const ratio=settings.ratio;
 if(this.renderer.getPixelRatio()!==ratio||c.width!==Math.floor(w*ratio)||c.height!==Math.floor(h*ratio)){this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h,false);this.composer?.setPixelRatio(ratio);this.composer?.setSize(w,h)}
 this.renderer.shadowMap.enabled=settings.quality!=='low';const shadowSize=({low:256,medium:1024,high:2048,ultra:4096})[settings.quality]||1024;if(this.sun.shadow.mapSize.x!==shadowSize){this.sun.shadow.mapSize.set(shadowSize,shadowSize);this.sun.shadow.map?.dispose();this.sun.shadow.map=null}
 const fx=settings.effects;if(fx!==this.fx||this.postCamera!==this.camera){if(this.composer){for(const pass of this.composer.passes)pass.dispose?.();this.composer.dispose();this.composer=null}
 this.fx=fx;this.postCamera=this.camera;if(fx!=='none'){this.composer=new EffectComposer(this.renderer);
 this.composer.addPass(fx==='ssao'?new SSAOPass(this.scene,this.camera,w,h):new RenderPass(this.scene,this.camera));
 if(fx==='bloom')this.composer.addPass(new UnrealBloomPass(new T.Vector2(w,h),.23,.25,1.05));this.composer.addPass(new OutputPass());}}
 this.renderAvatars(dt,playing,paused);if(playing)this.finishRound(paused?0:dt);this.renderColliders();if(playing)this.batchStatics();
 // Match the camera's fixed-step interpolation only during rendering.
 const pilot=this.player,root=pilot?.root;
 const smooth=playing&&!paused&&pilot?.config.role==='pilot'&&pilot===this.target&&
  root.visible&&root.parent===this.scene&&this.previousTarget&&root.position.distanceToSquared(this.previousTarget)<1;
 if(smooth){
  this.pilotPosition??=v();
  this.pilotPosition.copy(root.position);
  root.position.lerp(this.previousTarget,1-this.acc*60);
 }
 try{if(this.composer)this.composer.render();else this.renderer.render(this.scene,this.camera)}
 finally{if(smooth){root.position.copy(this.pilotPosition);root.updateMatrixWorld(true)}}
 }
}
WorldStage.prototype.dropPoint=function(clientX,clientY){const rect=this.canvas.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),this.camera);return this.ray.ray.intersectPlane(new T.Plane(v(0,1,0),0),v())||v()};
WorldStage.importFile=async function(file,files){
 if(file.size>15e6)throw Error('Файл превышает 15 МБ');
 if(/\.glb$/i.test(file.name))return new Blob([file],{type:'model/gltf-binary'});
 const urls=[],manager=new T.LoadingManager();manager.setURLModifier(uri=>{if(/^(data:|blob:)/i.test(uri))return uri;const resource=files.find(f=>f.name===decodeURIComponent(uri.split('/').pop()));if(!resource)throw Error('Добавьте файл '+uri);const url=URL.createObjectURL(resource);urls.push(url);return url});
 try{const {scene,animations}=await new GLTFLoader(manager).parseAsync(await file.text(),'');try{const bytes=await new GLTFExporter().parseAsync(scene,{binary:true,animations});return new Blob([bytes],{type:'model/gltf-binary'})}finally{dispose(scene)}}finally{for(const url of urls)URL.revokeObjectURL(url)}
};window.OrbizWorld=WorldStage;
