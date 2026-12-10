'use strict';
const iconPaths = {
 play:'<path fill="currentColor" stroke="none" d="m7 4 13 8-13 8z"/>',
 pause:'<path d="M9 5v14m6-14v14" stroke-width="2.6"/>',
 step:'<path d="m5 5 10 7-10 7zM19 5v14"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
 moon:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
 variable:'<path d="M8 3H6a2 2 0 0 0-2 2v4l-2 3 2 3v4a2 2 0 0 0 2 2h2m8-18h2a2 2 0 0 1 2 2v4l2 3-2 3v4a2 2 0 0 1-2 2h-2M9 10l6 5m0-5-6 5"/>',
 sliders:'<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 select:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 12l3 3 6-7"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
 keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M7 15h10"/>',
 guide:'<path d="m2 8 10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5m4-3v7"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V4H4v13h4"/>',
 check:'<path d="m4 12 5 5L20 6"/>',

 blocks:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
 library:'<path d="M3 5h4v15H3zM10 5h4v15h-4zM16 6l4-1 3 14-4 1z"/>',
 folder:'<path d="M3 7V5a1 1 0 0 1 1-1h5l3 3h7a2 2 0 0 1 2 2v10H3z"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 0 1 5.4 1c0 2-2.7 2-2.7 4m0 2h.01"/>',
 chevronRight:'<path d="m9 6 6 6-6 6"/>',chevronDown:'<path d="m6 9 6 6 6-6"/>',
 pencil:'<path d="m14 5 5 5M3 21l5-1 13-13a2 2 0 0 0-5-5L4 16z"/>',
 cloudCheck:'<path d="M7 18H6a4.5 4.5 0 0 1-.2-9A6.2 6.2 0 0 1 18 8a5 5 0 0 1 1 9.5m-10-2 3 3 5-6"/>',
 monitor:'<rect x="2.5" y="4.5" width="19" height="13" rx="2.5"/><path d="M8 21h8m-4-3v3"/>',
 flag:'<path d="M5 21V4m1 1c5-4 8 3 14-1v11c-6 4-9-3-14 0z"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 landscape:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1"/><path d="m4 18 5-5 3 2 4-6 5 7"/>',
 sprite:'<path d="M8 3h8v3h3v7h-3v3h3v5h-5v-3h-4v3H5v-5h3v-3H5V6h3z"/><path d="M9 9h1m4 0h1"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',code:'<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18"/>',
 layers:'<path d="m12 3 10 5-10 5L2 8zm-9 10 9 5 9-5M3 17l9 5 9-5"/>',
 undo:'<path d="m8 4-5 5 5 5M4 9h9a7 7 0 0 1 7 7v2"/>',redo:'<path d="m16 4 5 5-5 5m4-5h-9a7 7 0 0 0-7 7v2"/>',
 close:'<path d="m5 5 14 14m0-14L5 19"/>',trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
 box:'<path d="m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10M7 4l10 6"/>', download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',size:'<path d="M3 10V3h7m4 18h7v-7M3 3l6 6m12 12-6-6"/>'
};
function icon(name,extra=''){return '<svg class="i '+extra+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(iconPaths[name]||'')+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>{el.outerHTML=icon(el.dataset.icon)});
