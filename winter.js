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
  const trees = [[20,95,.43],[44,94,.66],[73,94,.48],[105,93,.83],[139,95,.59],[170,94,.97],[197,95,.68]];
  const forest = svg(210, 100, trees.map(([x,y,s], i) => '<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M-2 0v-12h4V0" fill="#806951"/><path d="M0-76l12 24h-5l12 21h-7l15 22q-27 8-54 0l15-22h-7l12-21h-5z" fill="'+(i%2?'#347362':'#86aaa0')+'"/><path d="m0-76 6 12-6-3-5 3zm-12 44 12 3 11-4-10 8z" fill="#e1f4ef"/><circle cx="-6" cy="-23" r="2" fill="#ffc76d"/><circle cx="4" cy="-44" r="1.7" fill="#ffb198"/></g>').join('')+'<path d="M0 100q42-12 91-6t119-3v9z" fill="#c6e4df"/>');
  const style = document.createElement('style');
  style.textContent = `
    #orbiz-winter-toggle{display:inline-grid;place-items:center;flex:0 0 auto;width:32px;height:32px;border:1px solid currentColor;border-radius:8px;color:inherit;background:transparent;cursor:pointer;padding:0;font:21px/1 system-ui}
    #orbiz-winter-toggle[aria-pressed=true]{color:#fff3ce;background:#245c4e;border-color:#629a88}
    #orbiz-winter-toggle:focus-visible{outline:2px solid #df9a32;outline-offset:2px}
    .orbiz-lights,.orbiz-woods,.orbiz-flurry{display:none;pointer-events:none;position:absolute}
    html.orbiz-winter .orbiz-lights{display:block;left:0;right:0;bottom:-9px;height:16px;background:${garland} repeat-x center;z-index:3}
    html.orbiz-winter .orbiz-woods{display:block;bottom:0;right:0;width:min(42%,210px);height:100px;background:${forest} no-repeat bottom right/contain;opacity:.85}
    html.orbiz-winter .orbiz-flurry{display:block;inset:0;overflow:hidden}
    .orbiz-flurry i{position:absolute;top:-8px;width:4px;height:4px;border-radius:50%;background:#c2dfdf;box-shadow:0 0 2px #87afa9;animation:orbiz-flake var(--time) linear infinite;animation-delay:var(--delay)}
    @keyframes orbiz-flake{from{transform:translate(0,0);opacity:0}15%,70%{opacity:.7}to{transform:translate(18px,170px);opacity:0}}
    @media(prefers-reduced-motion:reduce){.orbiz-flurry i{animation:none;top:var(--still);opacity:.6}}
  `;
  document.head.append(style);
  function layer(parent, name) {
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    const node = document.createElement('span');
    node.className = name;
    node.setAttribute('aria-hidden', 'true');
    parent.prepend(node);
    return node;
  }
  layer(header, 'orbiz-lights');
  layer(scene, 'orbiz-woods');
  const snow = layer(scene, 'orbiz-flurry');
  for (let i=0; i<20; i++) {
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
  let saved = false;
  try { saved = localStorage.getItem(key) === 'on'; } catch {}
  show(saved);
  button.onclick = () => {
    const enabled = button.getAttribute('aria-pressed') !== 'true';
    show(enabled);
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
  };
})();