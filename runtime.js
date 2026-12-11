'use strict';

const smoothStep=t=>t*t*(3-2*t);
const wrapDegrees=angle=>((angle+180)%360+360)%360-180;

class Runtime {
  constructor(update,onBlock,hooks={}){
    this.update=update;
    this.onBlock=onBlock;
    this.hooks=hooks;
    this.jobs=new Map();
    this.stepWaiters=new Set();
    this.keys=new Set();
    this.actors=[];
    this.voices=new Set();
    this.decoded=new Map();
    this.active=false;
    this.paused=false;
    this.watch=new Map();
    this.mouse={x:0,y:0,down:false};
  }
  reset(project){
    this.hooks.worldReset?.();this.stop();
    this.variables=new Map(project.variables.map(v=>[v.name,structuredClone(v.value)]));
    this.watch=new Map(project.variables.filter(v=>v.watch).map(v=>[v.name,{name:v.name}]));
    this.spatial=!!project.space&&project.mode==='3d';this.background=project.background;
    this.sceneKey=project.sceneKey;
    this.sceneTitle=project.sceneTitle;
    this.backdrops=Object.keys(backdropOptions(project.customAssets,project.removedAssets));
    this.costumes=new Map([...assets('characters',project.customAssets),...assets('props',project.customAssets)].map(v=>[v.id,v.name]));
    this.models=new Set(project.customAssets.filter(asset=>asset.glb).map(asset=>asset.id));
    this.sounds=project.sounds||[];
    this.actors=project.sprites.map(s=>({...s,locals:new Map((s.variables||[]).map(v=>[v.name,structuredClone(v.value)])),
      facing:1,speech:'',volume:.45,pan:0,pen:false,penColor:'#21c997',penWidth:3}));
    this.procedures=new Map();
    for(const sprite of this.actors){
      for(const v of sprite.variables||[])if(v.watch)this.watch.set(sprite.id+'\0'+v.name,{name:v.name,actorId:sprite.id});
      for(const list of sprite.scripts){
        const head=list[0];
        if(head.type!=='define')continue;
        const name=head.params.label.trim().toLowerCase();
        if(name&&!this.procedures.has(name))this.procedures.set(name,list);
      }
    }
    this.resetTimer();
    this.answer='';
    this.hooks.reset?.();
    this.update();
  }
  stopSounds(){
    for(const voice of this.voices)try{voice.stop()}catch{}
    this.voices.clear();
  }
  stop(){
    this.active=false;this.paused=false;
    for(const {controller} of this.jobs.values())controller.abort();
    this.jobs.clear();this.keys.clear();this.mouse.down=false;this.stopSounds();
    for(const sprite of this.actors)sprite.speech='';
    this.onBlock(null);
    this.update();
  }
  start(project,paused=false,arrival){
    this.reset(project);
    this.activate(paused);
    this.trigger('start',undefined,arrival?.payload);
    if(arrival)this.trigger('sceneEnter',undefined,arrival.payload);
    this.update();
  }
  activate(paused=false,watch=true){
    this.active=true;this.paused=paused;
    if(paused)this.timerPausedAt=performance.now();
    if(watch)for(const sprite of this.actors)this.watchConditions(sprite);
    try{
      this.audio??=new AudioContext();
      if(this.audio.state==='suspended')this.audio.resume().catch(()=>{});
    }catch{}
  }
  trigger(type,detail,payload,target){
    if(!this.active)return [];
    const tasks=[];
    for(const sprite of [...this.actors])for(const script of sprite.scripts){
      const {type:head,params}=script[0];
      if((target&&sprite.id!==target)||head!==type||(type==='receive'&&params.message!==detail)||(type==='key'&&params.key!==detail)||
          (['click','cloneStart'].includes(type)&&sprite.id!==detail))continue;
      const task=this.startTask(sprite,script,payload);
      if(task)tasks.push(task);
    }
    return tasks;
  }
  watchConditions(sprite){
    for(const script of sprite.scripts){
      const head=script[0];
      if(head.type!=='whenValue')continue;
      this.runJob(sprite,sprite.id+'\0when:'+head.id,async(signal,frame)=>{
        let previous=false;
        while(!signal.aborted){
          if(!this.paused){
            const expr=head.expr?.condition;
            const now=truth(expr?await evaluateExpression(expr,this,sprite,frame,signal):literal(head.params.condition));
            if(now&&!previous&&!signal.aborted)this.startTask(sprite,script);
            previous=now;
          }
          await this.pause(45,signal);
        }
      });
    }
  }
  startTask(sprite,script,payload,offset=1){
    const key=sprite.id+'\0'+script[0].id;
    return this.runJob(sprite,key,(signal,frame)=>this.sequence(script.slice(offset),sprite,signal,frame),payload);
  }
  runJob(sprite,key,action,payload){
    if(this.jobs.has(key)||this.jobs.size>=300)return;
    const controller=new AbortController();
    const frame={values:new Map(),depth:0,payload,task:key};
    this.jobs.set(key,{controller,sprite});
    return action(controller.signal,frame).catch(error=>{
      if(error instanceof ProcedureResult)return error.value;
      if(!['AbortError','EndScript'].includes(error.name))this.hooks.error?.(error.message);
    }).finally(()=>{
      if(this.jobs.get(key)?.controller!==controller)return;
      this.jobs.delete(key);
      this.onBlock(null,key);
      this.update();
    });
  }
  store(sprite,frame,name){
    return frame.values.has(name)?frame.values:sprite.locals.has(name)?sprite.locals:this.variables;
  }
  read(sprite,frame,name){return this.store(sprite,frame,name).get(name)}
  write(sprite,frame,name,value){this.store(sprite,frame,name).set(name,value)}
  async callProcedure(name,argv,sprite,outer,signal){
    const ref=isReference(name)&&['procedure','lambda'].includes(name.kind)?name:null;
    const label=valueText(ref??name).trim();
    if(outer.depth>=60)throw Error('Слишком много вложенных вызовов');
    const values=new Map((ref?.bindings??[]).map(([name,value])=>[name,structuredClone(value)]));
    const frame={...outer,values,depth:outer.depth+1};
    if(ref?.kind==='lambda'){
      values.set(ref.key,argv[0]??0);
      return evaluateExpression(ref.expression,this,sprite,frame,signal);
    }
    const proc=this.procedures.get(label.toLowerCase());
    if(!proc)throw Error('Не найден блок «'+label+'»');
    for(let i=0;i<3;i++){
      const key=proc[0].params['p'+(i+1)].trim();
      if(key)values.set(key,argv[i]??0);
    }
    try{await this.sequence(proc.slice(1),sprite,signal,frame)}
    catch(error){if(error instanceof ProcedureResult)return error.value;throw error}
    return 0;
  }
  setPaused(next){
    if(next===this.paused)return;
    const now=performance.now();
    if(next)this.timerPausedAt=now;
    else if(this.timerPausedAt!==null){
      this.timerStarted+=now-this.timerPausedAt;
      this.timerPausedAt=null;
    }
    this.paused=next;
    if(!next)for(const release of this.stepWaiters)release();
    this.update();
  }
  resetTimer(){
    this.timerStarted=performance.now();
    this.timerPausedAt=this.paused?this.timerStarted:null;
  }
  timerSeconds(){return ((this.timerPausedAt??performance.now())-this.timerStarted)/1000}
  step(){this.stepWaiters.values().next().value?.()}
  gate(signal){
    if(signal.aborted)return Promise.reject(new DOMException('','AbortError'));
    if(!this.paused)return Promise.resolve(false);
    return new Promise((resolve,reject)=>{
      const release=()=>{this.stepWaiters.delete(release);signal.removeEventListener('abort',cancel);resolve(this.paused)};
      const cancel=()=>{this.stepWaiters.delete(release);reject(new DOMException('','AbortError'))};
      this.stepWaiters.add(release);
      signal.addEventListener('abort',cancel,{once:true});
    });
  }
  pause(ms,signal){
    return new Promise((resolve,reject)=>{
      if(signal.aborted){reject(new DOMException('','AbortError'));return}
      const cancel=()=>{clearTimeout(timer);reject(new DOMException('','AbortError'))};
      const timer=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve()},Math.max(4,ms));
      signal.addEventListener('abort',cancel,{once:true});
    });
  }
  async animate(seconds,signal,stepping,apply){
    const duration=seconds*1000;
    let elapsed=0,previous=performance.now();
    while(!signal.aborted){
      const now=performance.now();
      if(!this.paused||stepping)elapsed+=now-previous;
      previous=now;
      const progress=duration?Math.min(1,elapsed/duration):1;
      apply(progress);
      this.update();
      if(progress===1)return;
      await this.pause(16,signal);
    }
  }
  tick(dt){
    if(!this.active||this.paused)return;
    for(const sprite of this.actors){
      if(!sprite.drive)continue;
      const down=(key,arrow)=>(sprite.drive.scheme!=='arrows'&&this.keys.has(key))||
        (sprite.drive.scheme!=='wasd'&&this.keys.has(arrow));
      const x=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft'));
      const y=Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown'));
      if(!x&&!y){if(sprite.walking)sprite.pose=sprite.restPose;sprite.walking=false;continue}
      if(!sprite.walking)sprite.restPose=sprite.pose;
      sprite.walking=true;sprite.pose='walk';if(x)sprite.facing=x;
      const step=sprite.drive.speed*limit(dt,0,.06)/Math.hypot(x,y);
      this.move(sprite,limit(sprite.x+x*step,-230,230),limit(sprite.y+y*step,-133,132));
      if(sprite.speech)this.update();
    }
  }
  move(sprite,x,y){
    const oldX=sprite.x,oldY=sprite.y;
    sprite.x=this.spatial?limit(x,-120000,120000):limit(x,-240,240);sprite.y=this.spatial?limit(y,-120000,120000):limit(y,-135,135);
    if(sprite.pen&&(sprite.x!==oldX||sprite.y!==oldY))this.hooks.line?.(sprite,oldX,oldY);
  }
  clone(base){
    if(this.actors.length>=150||!base?.scripts)return;
    const sprite={...base,id:uid(),temporary:true,speech:'',speechToken:null,locals:structuredClone(base.locals)};
    this.actors.push(sprite);
    this.watchConditions(sprite);
    this.trigger('cloneStart',sprite.id);
    return sprite;
  }
  removeClone(sprite){
    if(!sprite.temporary)return;
    this.actors=this.actors.filter(other=>other!==sprite);
    for(const job of this.jobs.values())if(job.sprite===sprite)job.controller.abort();
    for(const [key,watch] of this.watch)if(watch.actorId===sprite.id)this.watch.delete(key);
  }
  async tone(sprite,hz,duration,wave,signal){
    if(this.audio&&sprite.volume>0){
      const ctx=this.audio,osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
      osc.type=wave;osc.frequency.value=hz;
      gain.gain.setValueAtTime(.12*sprite.volume,now);
      gain.gain.linearRampToValueAtTime(0,now+duration);
      osc.connect(gain);const pan=this.connectOutput(gain,sprite.pan);
      this.voices.add(osc);
      const cancel=()=>{try{osc.stop()}catch{}};
      signal.addEventListener('abort',cancel,{once:true});
      osc.onended=()=>{signal.removeEventListener('abort',cancel);this.voices.delete(osc);gain.disconnect();pan?.disconnect();osc.disconnect()};
      osc.start();osc.stop(now+duration);
    }
    await this.pause(duration*1000,signal);
  }
  connectOutput(gain,panValue){
    if(!this.audio.createStereoPanner){gain.connect(this.audio.destination);return null}
    const pan=this.audio.createStereoPanner();
    pan.pan.value=panValue;gain.connect(pan);pan.connect(this.audio.destination);return pan;
  }
  findSound(value){
    const key=valueText(value);
    return this.sounds?.find(sound=>sound.id===key||sound.name===key);
  }
  async playClip(sprite,value,wait,signal){
    const clip=this.findSound(value);
    if(!clip||!this.audio||sprite.volume===0)return;
    const ctx=this.audio;
    let task=this.decoded.get(clip.src);
    if(!task){
      task=decodeSound(ctx,clip.src);
      this.decoded.set(clip.src,task);
      if(this.decoded.size>8)this.decoded.delete(this.decoded.keys().next().value);
    }
    let buffer;
    try{buffer=await task}catch{this.decoded.delete(clip.src);throw Error('Не удалось открыть «'+clip.name+'»')}
    if(signal.aborted)throw new DOMException('','AbortError');
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;gain.gain.value=sprite.volume;
    source.connect(gain);const pan=this.connectOutput(gain,sprite.pan);this.voices.add(source);
    const ended=new Promise(resolve=>{
      const cancel=()=>{try{source.stop()}catch{}};
      signal.addEventListener('abort',cancel,{once:true});
      source.onended=()=>{signal.removeEventListener('abort',cancel);this.voices.delete(source);source.disconnect();gain.disconnect();pan?.disconnect();resolve()};
    });
    source.start();
    if(wait)await ended;
  }
  async sequence(list,sprite,signal,frame){
    for(const block of list){
      const stepping=await this.gate(signal);
      this.onBlock(block.id,frame.task);
      const p={...block.params};
      const evaluate=async field=>{
        const expression=block.expr?.[field.key],ref=block.refs?.[field.key],numeric=typeof field.value==='number';
        if(expression){
          const value=await evaluateExpression(expression,this,sprite,frame,signal);
          return numeric?limit(finite(value),field.min,field.max):field.valueInput?value:valueText(value);
        }
        if(numeric&&ref)return limit(finite(this.read(sprite,frame,ref)),field.min,field.max);
        return field.valueInput?literal(p[field.key]):p[field.key];
      };
      const fields=definitions[block.type].filter(f=>typeof f==='object');
      for(const field of fields)if(field.key!=='condition'&&(field.valueInput||block.expr?.[field.key]||block.refs?.[field.key]))p[field.key]=await evaluate(field);
      if(signal.aborted)throw new DOMException('','AbortError');
      const condition=()=>evaluate(fields.find(f=>f.key==='condition'));
      await this.command(block,p,sprite,signal,frame,condition,stepping);
      this.update();
      await this.pause(this.paused?0:12,signal);
    }
  }
  async command(block,p,a,signal,frame,condition,stepping){
    const run=body=>this.sequence(body,a,signal,frame);
    const read=name=>this.read(a,frame,name);
    const set=(name,value)=>this.write(a,frame,name,value);
    const move=(x,y)=>this.move(a,x,y);
    const atEdge=()=>Math.abs(a.x)>=220||a.y<=-125||a.y>=115;
    const pause=ms=>this.pause(ms,signal);
    if(this.spatial&&Object.hasOwn(worldCategories,definitions[block.type][0])&&definitions[block.type][0]!=='motion3'){
      await this.hooks.worldCommand?.(block.type,p,a,()=>run(block.body),signal);return;
    }
    if(block.type.startsWith('space_')){block={...block,type:block.type.slice(6)};p={...p};for(const key of ['x','y','z'])if(key in p)p[key]*=12;if(['modelMove','modelPosition','modelGlide'].includes(block.type))p.n*=12}
    switch(block.type){
      case 'drive':a.drive={scheme:p.scheme,speed:p.speed};break;
      case 'face':a.angle=p.n;break;
      case 'rotateStyle':a.rotation=p.rotation;break;
      case 'opacity':a.opacity=p.n;break;
      case 'tempo':a.tempo=p.n;break;
      case 'move':{const r=a.angle*Math.PI/180;move(a.x+Math.cos(r)*p.n,a.y-Math.sin(r)*p.n);break}
      case 'turn':a.angle=(a.angle+p.n)%360;break;
      case 'modelTurn':case 'modelOrient':case 'modelSpin':{
        if(!(this.spatial||this.models.has(a.asset))||!Object.hasOwn(modelAxes,p.axis))break;
        const key=modelAxes[p.axis];
        const start=a[key]??0;
        const degrees=Number(p.n)+(block.type==='modelOrient'?0:start);
        if(block.type==='modelSpin')await this.animate(p.sec,signal,stepping,t=>{
          a[key]=start+(degrees-start)*smoothStep(t);
        });
        a[key]=wrapDegrees(degrees);
        break;
      }
      case 'modelMove':case 'modelPosition':case 'modelGlide':{
        if(!(this.spatial||this.models.has(a.asset))||!Object.hasOwn(axisOptions,p.axis))break;
        const key=p.axis==='z'?'modelDepth':p.axis;
        const start=a[key]??0;
        const bound=this.spatial?120000:key==='x'?240:key==='y'?135:MODEL_DEPTH_LIMIT;
        const target=limit(Number(p.n)+(block.type==='modelPosition'?0:start),-bound,bound);
        const place=value=>{
          if(key==='modelDepth')a.modelDepth=value;
          else move(key==='x'?value:a.x,key==='y'?value:a.y);
        };
        if(block.type==='modelGlide')await this.animate(p.sec,signal,stepping,t=>place(start+(target-start)*smoothStep(t)));
        else place(target);
        break;
      }
      case 'modelTimeline':
        if((this.spatial||this.models.has(a.asset)))await run(block.body);
        break;
      case 'modelTransform':case 'modelKeyframe':{
        if(!(this.spatial||this.models.has(a.asset)))break;
        const absolute=block.type==='modelKeyframe';
        const {x,y}=a,z=a.modelDepth??0;
        const offset=(start,target,bound)=>limit((absolute?0:start)+target,this.spatial?-120000:-bound,this.spatial?120000:bound)-start;
        const dx=offset(x,p.x,240),dy=offset(y,p.y,135),dz=offset(z,p.z,MODEL_DEPTH_LIMIT);
        const rotations=Object.entries(modelAxes).map(([axis,key])=>{
          const start=a[key]??0,angle=p['r'+axis];
          return {key,start,delta:absolute?wrapDegrees(angle-start):angle};
        }).filter(axis=>axis.delta!==0);
        await this.animate(p.sec,signal,stepping,t=>{
          const progress=smoothStep(t);
          if(dx||dy)move(dx?x+dx*progress:a.x,dy?y+dy*progress:a.y);
          if(dz)a.modelDepth=z+dz*progress;
          for(const {key,start,delta} of rotations)a[key]=t===1?wrapDegrees(start+delta):start+delta*progress;
        });
        break;
      }
      case 'dx':move(a.x+p.n,a.y);break;
      case 'dy':move(a.x,a.y+p.n);break;
      case 'setX':move(p.x,a.y);break;
      case 'setY':move(a.x,p.y);break;
      case 'goto':move(p.x,p.y);break;
      case 'randomPosition':move(Math.round(Math.random()*460-230),Math.round(Math.random()*245-123));break;
      case 'goMouse':move(this.mouse.x,this.mouse.y);break;
      case 'pointTo':case 'goTarget':{
        const target=targetActor(this,a,p.target);
        if(!target)break;
        if(block.type==='goTarget')move(target.x,target.y);
        else a.angle=Math.atan2(a.y-target.y,target.x-a.x)*180/Math.PI;
        break;
      }
      case 'bounce':{
        if(Math.abs(a.x)>=220){a.angle=180-a.angle;move(limit(a.x,-219,219),a.y)}
        if(a.y<=-125||a.y>=115){a.angle=-a.angle;move(a.x,limit(a.y,-124,114))}
        break;
      }
      case 'glide':{
        const {x,y}=a;
        await this.animate(p.sec,signal,stepping,t=>move(x+(p.x-x)*t,y+(p.y-y)*t));
        break;
      }
      case 'assign':set(p.name,p.n);break;
      case 'setValue':set(p.name,p.value);break;
      case 'localValue':frame.values.set(p.index.trim()||'i',p.value);break;
      case 'add':set(p.name,finite(finite(read(p.name))+p.n));break;
      case 'multiply':set(p.name,finite(finite(read(p.name))*p.n));break;
      case 'divide':if(p.n)set(p.name,finite(finite(read(p.name))/p.n));break;
      case 'randomValue':set(p.name,randomBetween(p.min,p.max));break;
      case 'compare':{
        const v=finite(read(p.name)),n=p.n;
        if({eq:v===n,gt:v>n,lt:v<n,ne:v!==n,ge:v>=n,le:v<=n}[p.op])await run(block.body);
        break;
      }
      case 'ifValue':case 'ifElse':
        if(truth(await condition()))await run(block.body);
        else if(block.otherwise)await run(block.otherwise);
        break;
      case 'until':case 'whileValue':
        while(truth(await condition())===(block.type==='whileValue')){await run(block.body);await pause(16)}
        break;
      case 'waitUntil':while(!truth(await condition()))await pause(16);break;
      case 'repeat':case 'forever':
        for(let i=0;block.type==='forever'||i<Math.floor(p.n);i++){await run(block.body);await pause(16)}break;
      case 'forRange':case 'forEach':{
        const values=block.type==='forRange'?rangeValues(p.from,p.to):[...sequenceValue(p.sequence)];
        const key=p.index.trim()||'i',had=frame.values.has(key),prior=frame.values.get(key);
        try{for(const value of values){frame.values.set(key,value);await run(block.body);await pause(4)}}
        finally{if(had)frame.values.set(key,prior);else frame.values.delete(key)}
        break;
      }
      case 'edge':if(atEdge())await run(block.body);break;
      case 'held':if(this.keys.has(p.key))await run(block.body);break;
      case 'touch':if(this.actors.some(o=>touchingActor(a,o)))await run(block.body);break;
      case 'waitKey':while(!this.keys.has(p.key))await pause(16);break;
      case 'resetTimer':this.resetTimer();break;
      case 'ask':this.answer=await this.hooks.ask?.(valueText(p.question),signal)??'';break;
      case 'watchValue':case 'unwatchValue':{
        const local=a.locals.has(p.name),key=local?a.id+'\0'+p.name:p.name;
        if(block.type==='watchValue')this.watch.set(key,{name:p.name,actorId:local?a.id:undefined});
        else this.watch.delete(key);
        break;
      }
      case 'clearList':set(p.name,[]);break;
      case 'appendValue':case 'insertValue':case 'replaceValue':case 'removeValue':{
        const current=read(p.name),list=Array.isArray(current)?current:[];
        const index=Math.max(0,Math.trunc(p.n??1)-1);
        if(block.type==='removeValue')list.splice(index,1);
        else if(block.type==='replaceValue'&&index<list.length)list[index]=cleanValue(p.value);
        else if(block.type==='appendValue'&&list.length<MAX_LIST_LENGTH)list.push(cleanValue(p.value));
        else if(block.type==='insertValue'&&list.length<MAX_LIST_LENGTH)list.splice(index,0,cleanValue(p.value));
        set(p.name,list);break;
      }
      case 'call':await this.callProcedure(p.proc,[p.a,p.b,p.c],a,frame,signal);break;
      case 'invoke':await this.callProcedure(p.procedure,sequenceValue(p.arguments),a,frame,signal);break;
      case 'tell':{
        const target=targetActor(this,a,p.target);
        if(target?.scripts)await this.callProcedure(p.procedure,sequenceValue(p.arguments),target,frame,signal);
        break;
      }
      case 'launch':
        this.runJob(a,a.id+'\0'+uid(),(signal,child)=>this.callProcedure(p.procedure,sequenceValue(p.arguments),a,child,signal),frame.payload);break;
      case 'returnValue':throw new ProcedureResult(p.value);
      case 'send':this.trigger('receive',p.message);break;
      case 'sendData':this.trigger('receive',valueText(p.message),p.payload);break;
      case 'sendTo':{const target=targetActor(this,a,p.target);if(target?.id)this.trigger('receive',valueText(p.message),p.payload,target.id);break}
      case 'sendWait':await Promise.all(this.trigger('receive',valueText(p.message),p.payload));break;
      case 'clone':this.clone(targetActor(this,a,p.target));break;
      case 'deleteClone':if(a.temporary){this.removeClone(a);throw new DOMException('','EndScript')}break;
      case 'end':throw new DOMException('','EndScript');
      case 'stopAll':this.stop();break;
      case 'pauseAll':this.setPaused(true);break;
      case 'sceneChange':this.hooks.scene?.(valueText(p.sceneName),p.payload);break;
      case 'say':case 'report':case 'sayValue':{
        const token=uid();a.speechToken=token;
        a.speech=valueText(block.type==='report'?read(p.name)??0:block.type==='sayValue'?p.value:p.text).slice(0,500);
        this.update();await pause(p.sec*1000);if(a.speechToken===token)a.speech='';break;
      }
      case 'pose':a.pose=p.pose;a.restPose=p.pose;break;
      case 'size':a.size=p.n;break;
      case 'changeSize':a.size=limit(a.size+p.n,10,250);break;
      case 'show':a.visible=true;break;
      case 'hide':a.visible=false;break;
      case 'costume':if(this.costumes.has(p.costume))a.asset=p.costume;break;
      case 'wearValue':{const name=valueText(p.outfit);if(this.costumes.has(name))a.asset=name;break}
      case 'nextCostume':{const costumes=a.wardrobe||[a.asset];a.asset=costumes[(costumes.indexOf(a.asset)+1)%costumes.length];break}
      case 'layer':{
        const at=this.actors.indexOf(a);if(at<0)break;
        this.actors.splice(at,1);
        if(p.direction==='front')this.actors.push(a);else this.actors.unshift(a);
        break;
      }
      case 'backdrop':this.background=p.bg;break;
      case 'nextBackdrop':{
        const options=this.backdrops.length>1?this.backdrops.slice(1):this.backdrops;
        this.background=options[(options.indexOf(this.background)+1)%options.length];break;
      }
      case 'wait':await pause(p.sec*1000);break;
      case 'volume':a.volume=p.n/100;break;
      case 'changeVolume':a.volume=limit(a.volume+p.n/100,0,1);break;
      case 'setPan':a.pan=p.n/100;break;
      case 'stopSound':this.stopSounds();break;
      case 'tone':case 'frequency':await this.tone(a,Number(p.hz??p.frequency),p.sec,p.wave??'triangle',signal);break;
      case 'playClip':case 'playClipWait':case 'playSoundValue':
        await this.playClip(a,p.clip??p.sound,block.type==='playClipWait',signal);break;
      case 'printValue':this.hooks.log?.(valueText(p.value));break;
      case 'penDown':a.pen=true;break;
      case 'penUp':a.pen=false;break;
      case 'penColor':if(/^#[0-9a-f]{6}$/i.test(valueText(p.color)))a.penColor=valueText(p.color);break;
      case 'penSize':a.penWidth=p.n;break;
      case 'clearPen':this.hooks.reset?.();break;
      case 'stamp':this.hooks.stamp?.(a);break;
    }
  }
}

