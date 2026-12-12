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
