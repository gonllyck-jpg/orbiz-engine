(() => {
  const anchor = document.querySelector('#appearanceSettings, #appearanceButton');
  if (!anchor || document.querySelector('#orbiz-winter-toggle')) return;
  const header = anchor.closest('header');
  const scene = document.querySelector('#workspace, .hero-art');
  if (!header || !scene) return;

  const svg = (width, height, drawing) => 'url("data:image/svg+xml,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">' + drawing + '</svg>') + '")';
  const colors = ['#ffc665', '#ff9281', '#93dcc9', '#f8df99'];
  const garland = svg(160, 16, '<path d="M0 1 Q40 17 80 1 Q120 17 160 1" fill="none" stroke="#396758" stroke-width="1.5"/>' +
    colors.map((color, i) => '<g transform="translate(' + (20 + 40*i) + ',7)"><path d="M0 0v3" stroke="#37594f"/><circle cy="5" r="4" fill="' + color + '" opacity=".25"/><ellipse cy="5" rx="2" ry="3" fill="' + color + '"/></g>').join(''));
  // Paint the village back to front so rooftops overlap the distant trees.
  function pine(x, y, scale) {
    return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-3 0v-15h6V0" fill="#79543d"/><path d="m0-89 16 32h-8l17 25h-10l20 24q-35 13-70 0l20-24h-10l17-25h-8z" fill="#23594f"/><path d="m0-89 8 16-9-5-7 6zm-15 52q14 6 27-1l-9 7zm-9 23q18 5 38-1l-8 7z" fill="#deeee7"/><path d="M-9-50q12 10 21 5m-32 19q17 10 33 4" fill="none" stroke="#deb86b" stroke-width="2"/><circle cx="-10" cy="-26" r="3" fill="#ec685e"/><circle cx="7" cy="-44" r="3" fill="#ffd47a"/></g>`;
  }
  function cottage(x, y, scale, color) {
    return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M15-48v-22h8v23" fill="${color}" stroke="#efdfca" stroke-width="2"/><path d="M-29-39 0-67 29-39v39h-58z" fill="${color}" stroke="#855537" stroke-width="2"/><path d="m-34-37 34-32 34 32" stroke="#fff7e9" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-6 0v-16a6 6 0 0 1 12 0V0" fill="#87442e" stroke="#ffe8cb" stroke-width="2"/><g fill="#ffd578" stroke="#fff1d2" stroke-width="2"><rect x="-24" y="-32" width="12" height="13" rx="2"/><rect x="12" y="-32" width="12" height="13" rx="2"/><circle cy="-46" r="5"/></g><path d="M-28-10q4 6 8 0t8 0m24 0q4 6 8 0t8 0" fill="none" stroke="white" stroke-width="2"/></g>`;
  }
  function candy(x,y,angle) {
    const path = 'M0 0v-27a7 7 0 1 1 14 0';
    return `<g transform="translate(${x} ${y}) rotate(${angle})" fill="none" stroke-linecap="round"><path d="${path}" stroke="#b87771" stroke-width="8"/><path d="${path}" stroke="#fff8ed" stroke-width="6"/><path d="${path}" stroke="#c6404c" stroke-width="6" stroke-dasharray="3 7"/></g>`;
  }
  const forest = svg(410,136, pine(60,119,.85)+pine(143,118,1.18)+pine(170,120,.62)+pine(320,121,1.25)+pine(375,122,.8)+
    '<path d="M0 136q90-35 172-19t238-6v25z" fill="#cfdfeb"/>'+cottage(94,124,.8,'#ce8155')+cottage(209,126,1.18,'#b86943')+cottage(278,126,.75,'#d59462')+
    candy(40,127,-13)+candy(346,126,15)+pine(396,137,.78)+'<path d="M0 136q58-18 126-6t123-1 161-3v10z" fill="#f3f8fc"/>');
  const style = document.createElement('style');
  style.setAttribute('data-orbiz-winter','');
  style.textContent = `
    :root{--ice-pane:rgba(255,255,255,.82);--ice-rim:#ffffff;--ice-shadow:#25405a24;--ice-glow:#ffffffc4}
    :root:is([data-appearance="glass"],[data-theme="dark"]){--ice-pane:rgba(18,19,23,.84);--ice-rim:#ffffff32;--ice-shadow:#0007;--ice-glow:#ffffff14}
    :root[data-appearance="glass"]{--page:#08090b;--canvas:#111215;--surface:#18191c;--sub:#222327;--top:#121316;--line:#39393f;--faint:#2b2b31;--dots:#393940}
    :root[data-appearance="classic"]{--page:#f4f6fa;--canvas:#fcfdff;--surface:#fff;--top:#fff}
    :root[data-appearance] body{background:radial-gradient(ellipse at 85% 12%,#91afc42c,transparent 58%),var(--page)}
    :root[data-appearance] :is(.panel,.topbar,dialog),html[data-theme] header.top{background:linear-gradient(145deg,var(--ice-glow),transparent 38%),var(--ice-pane);border:1px solid var(--ice-rim);box-shadow:inset 0 1px var(--ice-rim),0 3px 14px var(--ice-shadow);border-radius:14px}
    :root[data-appearance] :is(.topbar,dialog),html[data-theme] header.top{backdrop-filter:blur(16px) saturate(135%)}
    html.orbiz-winter .orbiz-lights{filter:drop-shadow(0 1px 2px #e6a55866)}
    html.orbiz-winter .orbiz-flurry i:nth-child(3n){width:6px;height:6px;background:#fff;--fall:380px}
    html.orbiz-winter .orbiz-flurry i:nth-child(5n){width:2px;height:2px;--fall:210px}
    #orbiz-winter-toggle{display:inline-grid;place-items:center;flex:0 0 auto;width:32px;height:32px;border:1px solid currentColor;border-radius:8px;color:inherit;background:transparent;cursor:pointer;padding:0;font:21px/1 system-ui}
    #orbiz-winter-toggle[aria-pressed=true]{color:#fff3ce;background:#245c4e;border-color:#629a88}
    #orbiz-winter-toggle:focus-visible{outline:2px solid #df9a32;outline-offset:2px}
    .orbiz-lights,.orbiz-woods,.orbiz-flurry{display:none;pointer-events:none;position:absolute}
    html.orbiz-winter .orbiz-lights{display:block;left:0;right:0;bottom:-9px;height:16px;background:${garland} repeat-x center;z-index:3}
    html.orbiz-winter .orbiz-woods{display:block;bottom:0;right:0;width:min(78%,485px);height:min(32%,165px);background:${forest} no-repeat bottom right/contain;opacity:.85}
    html.orbiz-winter .orbiz-flurry{display:block;inset:0;overflow:hidden}
    .orbiz-flurry i{position:absolute;top:-8px;width:4px;height:4px;border-radius:50%;background:#c2dfdf;box-shadow:0 0 2px #87afa9;animation:orbiz-flake var(--time) linear infinite;animation-delay:var(--delay)}
    @keyframes orbiz-flake{from{transform:translate(0,0);opacity:0}15%,70%{opacity:.7}to{transform:translate(27px,var(--fall,290px));opacity:0}}

    html.orbiz-winter .script-panel > .orbiz-guests{bottom:42px;right:8px;z-index:0;opacity:.48}
    .orbiz-sky,.orbiz-guests{display:none;pointer-events:none}
    html.orbiz-winter .orbiz-sky{display:block;position:fixed;inset:0;pointer-events:none;z-index:18;overflow:hidden}
    html.orbiz-winter .orbiz-sky .orbiz-flurry i{--fall:105vh;box-shadow:0 0 3px #8caabd}
    html.orbiz-winter .orbiz-sky .orbiz-flurry{opacity:.59}
    html.orbiz-winter .orbiz-cane{display:block;position:absolute;width:clamp(22px,4vw,56px);aspect-ratio:7/9;background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2270%22%20height%3D%2290%22%20viewBox%3D%220%200%2070%2090%22%3E%3Cg%20transform%3D%22rotate(-21%2034%2044)%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M25%2079V24a14%2014%200%200%201%2028%200v7%22%20stroke%3D%22%2357343b%22%20stroke-width%3D%2216%22%2F%3E%3Cpath%20d%3D%22M25%2079V24a14%2014%200%200%201%2028%200v7%22%20stroke%3D%22%23fff1d9%22%20stroke-width%3D%2213%22%2F%3E%3Cpath%20d%3D%22M25%2079V24a14%2014%200%200%201%2028%200v7%22%20stroke%3D%22%23c93649%22%20stroke-width%3D%2213%22%20stroke-dasharray%3D%224%2012%22%2F%3E%3Cpath%20d%3D%22M22%2075V24a17%2017%200%200%201%2013-16%22%20stroke%3D%22%23fff%22%20stroke-opacity%3D%22.55%22%20stroke-width%3D%222%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22m25%2050-16-3%206%2013%2013-6%2015%201%202-12z%22%20fill%3D%22%23287c6c%22%2F%3E%3Ccircle%20cx%3D%2227%22%20cy%3D%2251%22%20r%3D%224%22%20fill%3D%22%23ffd675%22%2F%3E%3C%2Fsvg%3E") center/contain no-repeat;opacity:.95}
    .orbiz-cane:nth-of-type(1){top:44px;left:-9px}.orbiz-cane:nth-of-type(2){top:44px;right:-9px;transform:scaleX(-1)}
    .orbiz-cane:nth-of-type(3){bottom:0;left:-8px;transform:rotate(-18deg)}.orbiz-cane:nth-of-type(4){bottom:0;right:-8px;transform:scaleX(-1) rotate(-18deg)}
    html.orbiz-winter .panel-head .orbiz-lights,html.orbiz-winter .library-head .orbiz-lights{bottom:-5px;height:12px;background-size:96px 12px}
    html.orbiz-winter .topbar .orbiz-lights{background-size:120px 16px}
    html.orbiz-winter .orbiz-guests{position:absolute;display:block;z-index:1;right:min(20%,100px);bottom:0;width:min(22%,115px);height:auto;image-rendering:pixelated}
    @media(max-width:640px){html.orbiz-winter .orbiz-cane{width:24px;opacity:.7}.orbiz-sky .orbiz-flurry{opacity:.4}}

    @media(prefers-reduced-motion:reduce){.orbiz-flurry i{animation:none;top:var(--still);opacity:.6}}
  `;
  document.head.append(style);
  function layer(parent, name) {
    if (parent !== document.body && !parent.classList.contains('orbiz-sky') && getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    const node = document.createElement('span');
    node.className = name;
    node.setAttribute('aria-hidden', 'true');
    parent.prepend(node);
    return node;
  }
  layer(header, 'orbiz-lights');
  layer(scene, 'orbiz-woods');
  for (const section of document.querySelectorAll('.library-head, .palette-panel .panel-head, .script-panel .panel-head, .stage-panel .panel-head, .sprites-panel .panel-head')) layer(section, 'orbiz-lights');
  const sky = layer(document.body, 'orbiz-sky');
  const snow = layer(sky, 'orbiz-flurry');
  for (let i=0; i<4; i++) layer(sky,'orbiz-cane');
  const guests=document.createElement('canvas');
  guests.className='orbiz-guests';
  guests.width=130; guests.height=76;
  guests.setAttribute('aria-hidden','true');
  const scriptsPanel=document.querySelector('.script-panel');
  if(scriptsPanel)scriptsPanel.prepend(guests);else scene.prepend(guests);
  const ctx=guests.getContext('2d');
  if(ctx && window.PixelArt){
    window.PixelArt.drawSprite(ctx,'winter-santa',44,73,68,'idle',0,1);
    window.PixelArt.drawSprite(ctx,'winter-deer',92,73,57,'idle',0,-1);
  }
  for (let i=0; i<44; i++) {
    const flake = document.createElement('i');
    flake.style.cssText = 'left:' + ((i*37)%100) + '%;--time:' + (6+i%5) + 's;--delay:-' + (i*1.71) + 's;--still:' + (i*13%87) + '%';
    snow.append(flake);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'orbiz-winter-toggle';
  button.textContent = '❄';
  button.setAttribute('aria-label','Новогодняя тема');
  anchor.before(button);
  const key = 'orbiz-winter-theme';
  function show(enabled) {
    document.documentElement.classList.toggle('orbiz-winter', enabled);
    button.setAttribute('aria-pressed', String(enabled));
    button.title = (enabled ? 'Выключить' : 'Включить') + ' новогоднюю тему';
  }
  let saved = true;
  try { saved = localStorage.getItem(key) !== 'off'; } catch {}
  show(saved);
  button.onclick = () => {
    const enabled = button.getAttribute('aria-pressed') !== 'true';
    show(enabled);
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
  };
})();

