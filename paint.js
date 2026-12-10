'use strict';

function paintAsset(kind,sprite){
  const backdrop=kind==='backgrounds';
  const body=dialog(backdrop?'Нарисовать фон':sprite?'Нарисовать костюм':'Нарисовать спрайт');
  const canvas=document.createElement('canvas');
  canvas.className='paint-canvas';canvas.width=backdrop?480:320;canvas.height=backdrop?270:320;
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Полотно для рисунка');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const width=canvas.width,height=canvas.height;
  const controls=document.createElement('div');controls.className='paint-tools';
  const tool=selectField({brush:'Кисть',eraser:'Ластик',line:'Линия',rectangle:'Прямоугольник',ellipse:'Овал',fill:'Заливка'},'brush');
  const color=formInput('#f6cb75','color'),size=formInput(8,'number',1,80);
  tool.ariaLabel='Инструмент';color.ariaLabel='Цвет';size.ariaLabel='Толщина';
  const filled=formInput(true,'checkbox');
  controls.append(tool,color,size);fieldRow(controls,'Заливать фигуры',filled);
  const name=fieldRow(body,'Название',formInput(backdrop?'Мой фон':sprite?'Новый костюм':'Мой спрайт'));
  name.maxLength=60;
  const history=[],snapshot=()=>ctx.getImageData(0,0,width,height);
  let drawing=null;
  const undo=iconButton('Отменить штрих','undo',()=>{
    if(!history.length)return;
    ctx.putImageData(history.pop(),0,0);undo.disabled=!history.length;
  });
  undo.disabled=true;
  const remember=previous=>{history.push(previous);if(history.length>20)history.shift();undo.disabled=false};
  controls.append(undo,iconButton('Очистить рисунок','trash',()=>{remember(snapshot());ctx.clearRect(0,0,width,height)}));
  body.append(controls,canvas);
  function location(e){
    const box=canvas.getBoundingClientRect();
    return {x:limit((e.clientX-box.left)*width/box.width,0,width-1),y:limit((e.clientY-box.top)*height/box.height,0,height-1)};
  }
  function stroke(from,to){
    ctx.save();ctx.globalCompositeOperation=tool.value==='eraser'?'destination-out':'source-over';
    ctx.strokeStyle=color.value;ctx.fillStyle=color.value;ctx.lineWidth=limit(Number(size.value)||1,1,80);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    const x=Math.min(from.x,to.x),y=Math.min(from.y,to.y),w=Math.abs(to.x-from.x),h=Math.abs(to.y-from.y);
    if(tool.value==='rectangle')ctx.rect(x,y,w,h);
    else if(tool.value==='ellipse')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,2*Math.PI);
    else if(from.x===to.x&&from.y===to.y){ctx.arc(x,y,ctx.lineWidth/2,0,2*Math.PI);ctx.fill();ctx.restore();return}
    else{ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y)}
    if(filled.checked&&['rectangle','ellipse'].includes(tool.value))ctx.fill();else ctx.stroke();
    ctx.restore();
  }
  function fill(start){
    const image=snapshot(),data=image.data;
    const red=parseInt(color.value.slice(1,3),16),green=parseInt(color.value.slice(3,5),16),blue=parseInt(color.value.slice(5,7),16);
    const pixel=Math.floor(start.y)*width+Math.floor(start.x),i=pixel*4;
    const origin=data.slice(i,i+4);
    if(origin[0]===red&&origin[1]===green&&origin[2]===blue&&origin[3]===255)return;
    const queue=[pixel],visited=new Uint8Array(width*height);visited[pixel]=1;
    const add=idx=>{if(!visited[idx]){visited[idx]=1;queue.push(idx)}};
    for(let n=0;n<queue.length;n++){
      const at=queue[n],i=at*4;
      if(origin.some((value,rgba)=>Math.abs(data[i+rgba]-value)>10))continue;
      data[i]=red;data[i+1]=green;data[i+2]=blue;data[i+3]=255;
      const x=at%width;
      if(x>0)add(at-1);if(x<width-1)add(at+1);
      if(at>=width)add(at-width);if(at<width*(height-1))add(at+width);
    }
    ctx.putImageData(image,0,0);
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||drawing)return;
    const start=location(e);
    if(tool.value==='fill'){remember(snapshot());fill(start);return}
    drawing={id:e.pointerId,start,previous:start,image:snapshot(),free:['brush','eraser'].includes(tool.value)};
    canvas.setPointerCapture(e.pointerId);
    if(drawing.free)stroke(start,start);
  };
  canvas.onpointermove=e=>{
    if(drawing?.id!==e.pointerId)return;
    const to=location(e);
    if(drawing.free)stroke(drawing.previous,to);
    else{ctx.putImageData(drawing.image,0,0);stroke(drawing.start,to)}
    drawing.previous=to;
  };
  canvas.onpointerup=e=>{
    if(drawing?.id!==e.pointerId)return;
    canvas.onpointermove(e);remember(drawing.image);drawing=null;
  };
  canvas.onlostpointercapture=()=>{if(drawing){ctx.putImageData(drawing.image,0,0);drawing=null}};
  canvas.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();undo.click()}};
  const save=()=>{
    const label=name.value.trim()||'Рисунок';
    const asset={id:'user-'+uid(),name:label,kind,src:canvas.toDataURL('image/webp',.94)};
    if(!installImages([asset],kind,sprite)){toast('В проекте закончилось место для изображений');return}
    $('dialog').close();
  };
  body.append(actionButton('Сохранить рисунок',save,'primary','check'));
}
