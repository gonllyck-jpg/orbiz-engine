'use strict';

const soundFormats={mp3:'mpeg',wav:'wav',ogg:'ogg',oga:'ogg',opus:'ogg',m4a:'mp4',aac:'aac',webm:'webm',flac:'flac'};
const MAX_MEDIA_BYTES=24e6;
const MAX_SOUND_BYTES=4e6;
function validSoundSource(src){
  return typeof src==='string'&&src.length<MAX_SOUND_BYTES*1.35&&/^data:audio\/(?:mpeg|wav|ogg|mp4|aac|webm|flac);base64,[A-Za-z0-9+/=]+$/.test(src);
}
async function decodeSound(context,source){
  const bytes=typeof source==='string'?await (await fetch(source)).arrayBuffer():source;
  return context.decodeAudioData(bytes);
}
const clips=new Set();
function stopPreviews(){
  for(const audio of clips)audio.pause();
  clips.clear();
}
function previewSound(sound){
  stopPreviews();
  const audio=new Audio(sound.src);
  clips.add(audio);
  audio.onended=()=>clips.delete(audio);
  audio.play().catch(()=>{clips.delete(audio);toast('Не удалось воспроизвести «'+sound.name+'»')});
}
function renderSoundLibrary(){
  const grid=$('libraryCards');grid.replaceChildren();
  for(const sound of p.sounds){
    const tile=document.createElement('div');tile.className='asset-box sound-asset';
    const preview=actionButton(sound.name,()=>previewSound(sound),'asset-card sound-card','play');
    preview.title='Прослушать · '+sound.name;
    const meta=document.createElement('small');meta.textContent=sound.duration.toFixed(1)+' с';
    const remove=iconButton('Удалить '+sound.name,'trash',()=>removeSound(sound));
    remove.className='asset-remove';
    tile.append(preview,meta,remove);grid.append(tile);
  }
  if(p.sounds.length)return;
  const empty=document.createElement('p');empty.className='empty-script';
  empty.textContent='Загрузите звук, чтобы использовать его в блоках.';
  grid.append(empty);
}
function removeSound(sound){
  confirmAction('Удалить «'+sound.name+'»?','Блоки, которые используют этот звук, замолчат. Действие можно отменить.',()=>{
    before();stopPreviews();p.sounds=p.sounds.filter(item=>item!==sound);
    allBlocks(b=>{if(b.params.clip===sound.id)b.params.clip=''});
    changed();
  });
}
let loadingSounds=false;
function wireSounds(){
  $('soundInput').onchange=async e=>{
    const files=[...e.target.files],project=p.id;
    const imported=[];
    let skipped=0,context;
    e.target.value='';
    if(!files.length||loadingSounds)return;
    loadingSounds=true;
    try{
      context=new AudioContext();
      for(const file of files.slice(0,20)){
        try{
          const extension=file.name.split('.').at(-1).toLowerCase(),format=soundFormats[extension];
          if(!format||file.size>MAX_SOUND_BYTES)throw Error('Формат или размер');
          const buffer=await decodeSound(context,await file.arrayBuffer());
          if(!Number.isFinite(buffer.duration)||buffer.duration>90)throw Error('Слишком длинный звук');
          const src=await new Promise((resolve,reject)=>{
            const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);
            reader.readAsDataURL(new Blob([file],{type:'audio/'+format}));
          });
          imported.push({id:'sound-'+uid(),name:file.name.replace(/\.[^.]+$/,'').slice(0,60)||'Звук',duration:buffer.duration,src});
        }catch{skipped++}
      }
    }catch{skipped+=files.length}
    finally{
      if(context)await context.close().catch(()=>{});
      loadingSounds=false;
    }
    if(p.id!==project)return;
    let used=[...p.sounds,...p.customAssets].reduce((sum,item)=>sum+mediaBytes(item),0);
    const accepted=imported.filter(sound=>{
      if(used+sound.src.length>MAX_MEDIA_BYTES)return false;
      used+=sound.src.length;return true;
    }).slice(0,50-p.sounds.length);
    skipped+=imported.length-accepted.length+Math.max(0,files.length-20);
    if(!accepted.length){toast('Звук не загружен. Проверьте формат, размер и длительность файла.');return}
    before();p.sounds=[...p.sounds,...accepted];changed();
    toast('Загружено: '+accepted.length+(skipped?' · пропущено: '+skipped:''));
  };
}

