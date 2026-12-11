import {AmbientLight,Box3,Color,DirectionalLight,Group,LoadingManager,OrthographicCamera,Scene,Vector3,WebGLRenderer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const resolution = 256;
let renderer;
let webGLUnavailable = false;

async function load(bytes) {
  const manager = new LoadingManager();
  manager.setURLModifier(url => {
    if (/^(blob:|data:)/i.test(url)) return url;
    throw Error('Текстуры должны быть встроены в GLB');
  });
  const {scene:model} = await new GLTFLoader(manager).parseAsync(bytes,'');
  const bounds = new Box3().setFromObject(model);
  const radius = bounds.getSize(new Vector3()).length()/2;
  if (!Number.isFinite(radius)||radius<1e-8) throw Error('У модели нет видимой геометрии');
  model.position.sub(bounds.getCenter(new Vector3()));
  const pivot = new Group();
  pivot.add(model);
  const side = radius*1.10;
  const camera = new OrthographicCamera(-side,side,side,-side,radius*.01,radius*12);
  camera.position.set(1,1.15,3).normalize().multiplyScalar(radius*4);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld(true);
  const scene = new Scene();
  const key = new DirectionalLight(0xffefd6,2.4);
  key.position.set(3,5,4);
  const rim = new DirectionalLight(0xa6cfff,1.4);
  rim.position.set(-4,1,-2);
  scene.add(pivot,key,rim,new AmbientLight(0xffffff,1.5));
  const canvas = document.createElement('canvas');
  canvas.width=canvas.height=resolution;
  return {scene,pivot,camera,canvas,yaw:null,pitch:null,roll:null};
}

function softwareDraw(state,ctx) {
  const faces=[],points=[new Vector3(),new Vector3(),new Vector3()];
  const edge=new Vector3(),side=new Vector3(),light=new Vector3(.35,.8,.42).normalize();
  const neutral=new Color(0x7794ad);
  let count=0;
  state.pivot.traverseVisible(mesh=>{
    const position=mesh.geometry?.attributes.position;
    if(!mesh.isMesh||!position||count>=60000)return;
    const {index,groups}=mesh.geometry;
    const length=index?.count??position.count;
    const parts=Array.isArray(mesh.material)&&groups.length?groups:[{start:0,count:length,materialIndex:0}];
    for(const part of parts){
      const color=(Array.isArray(mesh.material)?mesh.material[part.materialIndex]:mesh.material)?.color??neutral;
      for(let i=part.start;i+2<Math.min(length,part.start+part.count)&&count<60000;i+=3,count++){
        for(let j=0;j<3;j++)points[j].fromBufferAttribute(position,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld);
        const shade=.48+.60*Math.max(0,edge.subVectors(points[1],points[0]).cross(side.subVectors(points[2],points[0])).normalize().dot(light));
        const coords=points.map(point=>{point.project(state.camera);return [(point.x+1)*resolution/2,(1-point.y)*resolution/2,point.z]});
        faces.push({coords,depth:coords.reduce((sum,point)=>sum+point[2],0),color:color.clone().multiplyScalar(shade).getStyle()});
      }
    }
  });
  faces.sort((a,b)=>b.depth-a.depth);
  for(const {coords,color} of faces){
    ctx.beginPath();ctx.moveTo(...coords[0].slice(0,2));ctx.lineTo(...coords[1].slice(0,2));ctx.lineTo(...coords[2].slice(0,2));ctx.closePath();
    ctx.fillStyle=color;ctx.fill();
  }
}

function view(state,yaw=0,pitch=0,roll=0){
  if(state.yaw===yaw&&state.pitch===pitch&&state.roll===roll)return state.canvas;
  state.yaw=yaw;state.pitch=pitch;state.roll=roll;
  state.pivot.rotation.set(pitch*Math.PI/180,yaw*Math.PI/180,roll*Math.PI/180,'YXZ');
  state.pivot.updateMatrixWorld(true);
  const ctx=state.canvas.getContext('2d');
  ctx.clearRect(0,0,resolution,resolution);
  if(!webGLUnavailable){
    try{
      if(!renderer){
        renderer=new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
        renderer.setSize(resolution,resolution,false);
        renderer.setClearColor(0,0);
      }
      if(renderer.getContext().isContextLost())throw Error('WebGL context lost');
      renderer.render(state.scene,state.camera);
      ctx.drawImage(renderer.domElement,0,0);
      return state.canvas;
    }catch{webGLUnavailable=true}
  }
  softwareDraw(state,ctx);
  return state.canvas;
}

window.OrbizModelStage={load,view};

