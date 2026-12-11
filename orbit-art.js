// The outpost is painted once at a fixed pixel resolution and reused at every scale.
(() => {
  "use strict";
  const art = window.PixelArt;
  const originalBackground = art.drawBackground;
  const width = 320;
  const height = 180;
  let painting;

  function paint() {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    const rect = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
    };
    function polygon(points, color) {
      const ys = points.map(point => point[1]);
      for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
        const cuts = [];
        for (let i = 0; i < points.length; i++) {
          const [x1, y1] = points[i];
          const [x2, y2] = points[(i + 1) % points.length];
          if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
            cuts.push(x1 + (y + .5 - y1) * (x2 - x1) / (y2 - y1));
          }
        }
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) {
          const start = Math.ceil(cuts[i]);
          rect(start, y, Math.ceil(cuts[i + 1]) - start, 1, color);
        }
      }
    }
    function line(x1, y1, x2, y2, color, size = 1) {
      const count = Math.max(1, Math.abs(x2 - x1), Math.abs(y2 - y1));
      for (let i = 0; i <= count; i++) {
        rect(Math.round(x1 + (x2 - x1) * i / count), Math.round(y1 + (y2 - y1) * i / count), size, size, color);
      }
    }
    let seed = 7241;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const sky = ["#10162e","#151b39","#1b2143","#23264b","#2e2e55","#3e365e","#504060","#654963","#795266","#8f606d","#ac7277"];
    sky.forEach((value, i) => rect(0, i * 12, width, i === sky.length - 1 ? 60 : 12, value));
    for (let i = 0; i < 145; i++) {
      const x = Math.floor(random()*width), y = Math.floor(random()*108);
      rect(x, y, 1, 1, ["#7f83aa","#9b9aba","#666b91","#cac3cb"][i%4]);
    }
    for (const [x,y] of [[29,21],[114,14],[161,38],[291,19],[70,48],[183,64]]) {
      rect(x-1,y,3,1,"#a8a0bb");rect(x,y-1,1,3,"#a8a0bb");rect(x,y,1,1,"#f8e6d3");
    }

    // Two halves allow the disk to occlude the far edge of the rings.
    const px=222, py=46, radius=27, tilt=-.34;
    function ring(front) {
      const bands = [[49,51,"#716582"],[52,53,"#ac8892"],[55,56,"#d4a39c"],[57,60,front?"#f7cdad":"#d4a7a5"],[61,61,"#997b91"]];
      for (const [inner,outer,color] of bands) {
        for (let y=py-35;y<=py+35;y++) for (let x=px-65;x<=px+65;x++) {
          const dx=x-px,dy=y-py;
          const along = dx*Math.cos(tilt)+dy*Math.sin(tilt);
          const across = -dx*Math.sin(tilt)+dy*Math.cos(tilt);
          const radial = Math.hypot(along,across/.16);
          if ((across>=0)===front && radial>=inner && radial<outer+1) rect(x,y,1,1,color);
        }
      }
    }
    ring(false);
    const stripes=["#f1bd96","#f9d1a2","#efb387","#dc957a","#eaa380","#f6c295","#fad1a4","#eeb28e","#e8a283","#de947c","#efb18a","#f2bb94","#dd997f","#d68a74"];
    for (let y=-radius;y<=radius;y++) for (let x=-radius;x<=radius;x++) {
      if (x*x+y*y>radius*radius) continue;
      const wave=y+x*.23+Math.sin((x+y*.22)/10)*1.3+Math.cos(x/16)*.8;
      const band=Math.floor((wave+40)/3.3);
      let color=stripes[band%stripes.length];
      if(x-y*.32>radius*.7) color=["#bd7e76","#c98979","#d99b82"][band%3];
      if(x-y*.27< -radius*.78) color=["#ffdbab","#ffddb7","#f7c398"][band%3];
      rect(px+x,py+y,1,1,color);
    }
    ring(true);

    // Overlapping alpine silhouettes with hand-placed facets.
    polygon([[0,94],[16,85],[26,90],[52,72],[69,82],[93,60],[104,71],[115,76],[129,65],[144,81],[163,68],[175,78],[193,72],[213,86],[235,70],[250,77],[263,69],[288,80],[310,61],[320,67],[320,140],[0,140]],"#706381");
    polygon([[46,82],[93,60],[85,70],[79,73],[75,81],[65,87]],"#8b748d");
    polygon([[93,60],[104,71],[110,74],[100,72],[95,68],[87,73]],"#a28b9b");
    polygon([[209,88],[235,70],[229,79],[221,81]],"#958296");
    polygon([[282,83],[310,61],[303,71],[294,73]],"#917a91");
    polygon([[0,77],[15,66],[25,71],[33,80],[47,83],[65,95],[84,84],[100,94],[119,87],[132,92],[146,80],[162,85],[175,91],[196,82],[216,94],[229,87],[246,95],[265,81],[277,85],[292,77],[311,84],[320,79],[320,140],[0,140]],"#48435f");
    polygon([[0,78],[15,66],[10,77],[4,77],[0,84]],"#706782");
    polygon([[15,66],[33,80],[39,82],[27,79],[23,77],[16,75]],"#58516d");
    polygon([[118,97],[146,80],[137,89],[131,90]],"#70627a");
    polygon([[255,89],[265,81],[277,85],[268,85],[265,84]],"#70617c");
    polygon([[0,94],[12,92],[26,96],[43,90],[57,93],[72,103],[90,99],[107,107],[122,100],[142,106],[159,99],[172,101],[185,95],[198,99],[214,104],[226,98],[246,99],[263,94],[280,98],[300,89],[320,93],[320,145],[0,145]],"#353749");
    polygon([[0,106],[24,108],[47,102],[63,104],[74,110],[104,113],[131,107],[147,112],[166,107],[181,108],[197,103],[227,111],[258,104],[275,109],[300,102],[320,105],[320,148],[0,148]],"#2c3143");

    // Distant telecom relay, enclosed habitat and lit connecting passage.
    function mast(x, bottom, h) {
      const top=bottom-h;
      rect(x,top,1,h,"#242836");rect(x-1,top+8,3,1,"#696274");
      rect(x-3,top+13,7,1,"#534e63");rect(x,top-1,1,1,"#fcad87");
      line(x,top+8,x-4,bottom,"#444150");line(x,top+8,x+4,bottom,"#444150");
    }
    mast(48,103,34);mast(63,103,19);mast(284,106,26);
    polygon([[19,105],[29,98],[31,93],[43,90],[50,94],[52,99],[56,102],[71,102],[71,108],[19,108]],"#222738");
    polygon([[29,98],[32,94],[43,91],[48,94],[50,97]],"#646078");
    rect(28,98,25,2,"#403e53");rect(33,100,14,1,"#c49d8a");rect(39,100,2,1,"#504758");
    rect(53,102,25,3,"#333648");rect(56,102,15,1,"#898196");
    polygon([[252,105],[256,99],[267,99],[269,96],[279,96],[283,101],[298,101],[301,106]],"#1f2735");
    rect(259,100,8,1,"#aca0a0");rect(277,99,3,1,"#e8aa89");
    for(let i=0;i<42;i++){const x=Math.floor(random()*width),y=109+Math.floor(random()*12);rect(x,y,1+Math.floor(random()*3),1,i%4?"#484659":"#98796e");}

    // Raised landing deck. Receding seams meet the horizon above the station.
    rect(0,123,320,2,"#141d2a");rect(0,125,320,1,"#938382");rect(0,126,320,1,"#4f5362");
    rect(0,127,320,18,"#535768");rect(0,128,320,5,"#5d6070");
    for(const x of [-120,-50,20,90,160,230,300,370,440]) {
      const back=160+(x-160)*.72;
      line(Math.round(back),127,x,145,"#343c4a");line(Math.round(back+1),127,x+1,145,"#747381");
    }
    rect(0,134,320,1,"#424958");rect(0,135,320,1,"#646775");
    for(const x of [6,14,67,75,126,134,188,196,248,256,299,307]) {
      polygon([[x,138],[x+5,138],[x+2,141],[x-3,141]],"#aba08a");
    }
    rect(0,145,320,2,"#92909a");rect(0,147,320,2,"#343949");rect(0,149,320,16,"#242c39");
    for(let x=-15;x<320;x+=41) {
      polygon([[x,150],[x+38,150],[x+34,159],[x+5,159]],"#303949");
      line(x+6,150,x+10,156,"#536071");rect(x+15,152,12,1,"#586371");
      rect(x+18,153,6,1,"#a8c6c5");rect(x+19,153,4,1,"#f4ccb0");
    }
    rect(0,162,320,2,"#131c28");rect(0,164,320,2,"#434b58");rect(0,166,320,14,"#19232f");
    for(let x=-12;x<width;x+=46) {
      polygon([[x,166],[x+5,166],[x+17,179],[x+12,179]],"#36404c");
      polygon([[x+27,166],[x+31,166],[x+18,179],[x+14,179]],"#2d3844");
    }
    return canvas;
  }
  art.backgrounds.unshift({id:"outpost",name:"Орбитальная станция"});
  art.drawBackground = function(ctx,id,w,h) {
    if (id !== "outpost") return originalBackground(ctx,id,w,h);
    painting ||= paint();
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(painting,0,0,w,h);ctx.restore();
  };
})();

