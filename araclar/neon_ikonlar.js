// Neon tarzdaki düğme simgelerini web/img içine çizer: node araclar/neon_ikonlar.js  (playwright ister)
const path = require('path'), { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const IKON = { // ad: [renk, parlak iç renk, çizgiler, dolu mu]
  tb_add: ['#22e08a', '#d6ffe9', '<path d="M64 34v60M34 64h60"/>'],
  tb_del: ['#ff4d6d', '#ffe0e6', '<path d="M34 64h60"/>'],
  tb_teacher: ['#38bdf8', '#e0f6ff', '<path d="M22 52l42-18 42 18-42 18z"/><path d="M40 62v20c12 11 36 11 48 0V62"/><path d="M106 53v26"/>'],
  tb_backup: ['#38bdf8', '#e0f6ff', '<path d="M34 30h48l14 14v54H34z"/><path d="M48 31v20h28V31"/><path d="M46 97V70h38v27"/>'],
  tb_back: ['#5eead4', '#e6fffa', '<path d="M98 64H36M58 38L32 64l26 26"/>'],
  tb_prev: ['#5eead4', '#e6fffa', '<path d="M30 38v52M66 38L42 64l24 26M98 38L74 64l24 26"/>'],
  tb_next: ['#5eead4', '#e6fffa', '<path d="M98 38v52M62 38l24 26-24 26M30 38l24 26-24 26"/>'],
  tb_theme: ['#f472b6', '#ffe4f3', '<path d="M64 30a34 34 0 1 0 0 68c7 0 8-6 5-10-4-6 0-12 7-12h10c8 0 12-6 12-14 0-18-16-32-34-32z"/><path d="M46 58h.1M60 46h.1M78 50h.1M45 76h.1"/>'],
  btn_play: ['#22e08a', '#f0fff7', '<path d="M48 34l44 30-44 30z"/>', 1],
  btn_pause: ['#22e08a', '#f0fff7', '<path d="M46 38h10v52H46zM72 38h10v52H72z"/>', 1],
  btn_stop: ['#ff4d6d', '#fff0f3', '<path d="M42 42h44v44H42z"/>', 1]
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 128, height: 128 } });
  for (const [ad, [renk, ic, d, dolu]] of Object.entries(IKON)) {
    const g = (w, c, f, o) => `<g fill="${dolu ? c : 'none'}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" ${f ? `filter="url(#${f})"` : ''}>${d}</g>`;
    await p.setContent(`<body style="margin:0;background:transparent"><svg width="128" height="128" style="display:block"><defs>
      <linearGradient id="z" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#3a4762"/><stop offset=".45" stop-color="#1d2539"/><stop offset="1" stop-color="#151b2c"/></linearGradient>
      <radialGradient id="r" cx=".7" cy=".95" r=".8"><stop offset="0" stop-color="${renk}" stop-opacity=".34"/><stop offset="1" stop-color="${renk}" stop-opacity="0"/></radialGradient>
      <filter id="b1" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter><filter id="b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>
      <rect x="2" y="2" width="124" height="124" rx="30" fill="url(#z)"/><rect x="2" y="2" width="124" height="124" rx="30" fill="url(#r)" stroke="rgba(190,205,230,.5)" stroke-width="1.6"/>
      ${g(13, renk, 'b1', 0.75)}${g(10, renk, 'b2', 0.9)}${g(9, renk, '', 1)}${g(dolu ? 3 : 3.2, ic, '', dolu ? 1 : 0.95)}</svg>`);
    await p.screenshot({ path: path.join(__dirname, '../web/img', ad + '.png'), omitBackground: true });
  }
  await b.close();
})();
