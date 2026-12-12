import fs from 'node:fs';

globalThis.window={};
let src=fs.readFileSync('world-stage.mjs','utf8');
const code=src.replace(/from '([^']+)'/g,(_,name)=>"from '"+import.meta.resolve(name).replace('rapier.cjs.js','rapier.es.js')+"'");
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const {default:R}=await import('./node_modules/@dimforge/rapier3d-compat/rapier.es.js');
const T=await import('three');await R.init();
const stage=Object.create(window.OrbizWorld.prototype);
Object.assign(stage,{physics:new R.World({x:0,y:-9.81,z:0}),nodes:new Map(),scene:new T.Scene(),keys:new Set(),yaw:0,ui:{}});
function add(id,x,y,z,scale,player=false){
 const a={id,x:x*12,y:y*12,modelDepth:z*12,world:{shape:player?'capsule':'box',scale,color:'#aaa',metal:0,rough:.8},size:100,visible:true};
 const n=stage.add(a);if(player){n.player={walk:true,jump:5,speed:5,clips:{}};stage.player=n}
 stage.makeBody(n,player?'dynamic':'fixed');return n;
}
add('floor',0,-.5,0,[30,1,30]);add('wall',0,2,-1,[18,5,1]);
const n=add('pilot',0,1.1,.1,[.8,1.8,.8],true);
const tick=count=>{for(let i=0;i<count;i++)stage.step(1/60)};
tick(30);let y=n.a.y/12;stage.keys.add('KeyW');stage.keys.add('Space');tick(21);let apex=n.a.y/12;
stage.keys.delete('Space');stage.keys.add('KeyD');tick(120);
console.log({y,apex,land:n.a.y/12,x:n.a.x/12,z:n.a.modelDepth/12});
if(apex<1.4||n.a.y/12>1.1||n.a.x/12<2||n.a.modelDepth/12<-.14)process.exitCode=1;
function placePilot(x,z){
 stage.keys.clear();n.root.position.set(x,1,z);n.body.setTranslation(n.root.position,true);
 n.body.setLinvel({x:0,y:0,z:0},true);tick(20);
}
add('corner',8,2,2,[.5,5,6]);
stage.keys.add('Space');tick(100);
console.log('corner',n.root.position.toArray());
if(n.root.position.y>1.1||n.root.position.x>7.5)process.exitCode=1;
add('step',2,.06,6,[2,.12,3]);
placePilot(0,6);stage.keys.add('KeyD');tick(30);
console.log('step',n.root.position.toArray());
if(n.root.position.x<1.5||n.root.position.y<.98)process.exitCode=1;
const ramp=add('ramp',2,.35,10,[5,.15,3]);
ramp.root.rotation.z=.18;stage.makeBody(ramp,"fixed");
placePilot(-1.5,10);stage.keys.add('KeyD');tick(58);
console.log('ramp',n.root.position.toArray());
if(n.root.position.x<2||n.root.position.y<1.32)process.exitCode=1;
stage.keys.clear();tick(120);
console.log('idle on slope',n.root.position.toArray());
