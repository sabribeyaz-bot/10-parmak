// 10 Parmak — Yeni oyunların sahneleri: zombi savunması, uzay savunması, acil servis, akvaryum, park koşusu, sinema, dedektif.
// Resim dosyası yoktur, her şey tuvale çizilir. Durağan arka planlar ekran çözünürlüğünde bir kez çizilip saklanır,
// bu yüzden 1080p ve üzerinde de keskin kalır. Ölçüler oyun alanı birimindedir (944 x 300).
(function () {
  'use strict';
  var APP = window.APP, S = APP.SAHNE = {};
  var W = 944, H = 300, TAU = Math.PI * 2, c = null, view = 1, calm = false, cache = {}, cacheView = 0;
  var FONT = '"Segoe UI", "DejaVu Sans", Verdana, Tahoma, sans-serif', MONO = 'Consolas, "Cascadia Mono", "DejaVu Sans Mono", "Courier New", monospace';

  // ------------------------------------------------------------------ araçlar
  S.use = function (ctx, v, still) { c = ctx; view = v; calm = still; if (v !== cacheView) { cache = {}; cacheView = v; } };
  // Sabit tohumlu rastgele sayı: sahne her çizimde aynı görünür
  function seeded(n) { return function () { n = (n * 16807 + 11) % 2147483647; return n / 2147483647; }; }
  function layer(key, w, h, paint) {
    var e = cache[key]; if (!e) {
      e = cache[key] = document.createElement('canvas'); e.width = Math.ceil(w * view); e.height = Math.ceil(h * view);
      var old = c; c = e.getContext('2d'); c.scale(view, view); paint(c, w, h); c = old;
    }
    return e;
  }
  function put(key, x, y, w, h, paint) { c.drawImage(layer(key, w, h, paint), x, y, w, h); }
  function lin(x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rad(x, y, r0, r1, st) { var g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function ell(x, y, a, b, f, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot || 0, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } }
  function poly(p, f) { c.beginPath(); p.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } }
  function line(p, col, w) { c.beginPath(); p.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
  function txt(s, x, y, size, col, al, bold, font) { c.font = (bold ? 'bold ' : '') + size + 'px ' + (font || FONT); c.fillStyle = col; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function width(s, size, bold, font) { c.font = (bold ? 'bold ' : '') + size + 'px ' + (font || FONT); return c.measureText(s).width; }
  function fitTxt(s, x, y, size, col, al, bold, max) { while (size > 7 && width(s, size, bold) > max) size -= 0.5; txt(s, x, y, size, col, al, bold); }
  function glow(x, y, r, rgb, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(x, y, 0, r, [[0, 'rgba(' + rgb + ',' + a + ')'], [0.4, 'rgba(' + rgb + ',' + a * 0.35 + ')'], [1, 'rgba(' + rgb + ',0)']]); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); }
  function shade(x, y, a, b, k) { c.save(); c.translate(x, y); c.scale(1, b / a); c.fillStyle = rad(0, 0, 0, a, [[0, 'rgba(0,0,0,' + k + ')'], [0.6, 'rgba(0,0,0,' + k * 0.5 + ')'], [1, 'rgba(0,0,0,0)']]); c.fillRect(-a, -a, 2 * a, 2 * a); c.restore(); }
  function grain(w, h, n, a, seed, y0) { var r = seeded(seed); for (var i = 0; i < n; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,' + a * r() + ')' : 'rgba(0,0,0,' + a * r() + ')'; c.fillRect(r() * w, (y0 || 0) + r() * (h - (y0 || 0)), 1 + r(), 1 + r() * 0.6); } }
  function mixCol(a, b, t) { var p = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }, x = p(a), y = p(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')'; }
  function clouds(seed, n, w, y0, y1, col) { // yumuşak bulut kümeleri
    var r = seeded(seed); for (var i = 0; i < n; i++) { var x = r() * w, y = y0 + r() * (y1 - y0), s = 26 + r() * 46; for (var j = 0; j < 9; j++) { var q = s * (0.35 + r() * 0.5), cx = x + (r() - 0.5) * s * 3.4, cy = y + (r() - 0.5) * s * 0.42; c.save(); c.translate(cx, cy); c.scale(1.9, 0.55); c.fillStyle = rad(0, 0, 0, q, [[0, 'rgba(' + col + ',.17)'], [1, 'rgba(' + col + ',0)']]); c.fillRect(-q, -q, 2 * q, 2 * q); c.restore(); } }
  }
  S.txt = function () { txt.apply(null, arguments); }; S.width = width;

  // Hedefin kelimesi: koyu cam etiket; yazılan harfler söner, sıradaki harf parlar. Sığmayan etiket ekranda kalacak biçimde kaydırılır
  S.tag = function (w, n, x, y, o) {
    o = o || {}; var fs = o.size || 16, tw = width(w, fs, true, MONO), cw = tw / w.length, p = 7, h = fs * 1.55, max = o.max || W;
    var x0 = Math.max(3 + p, Math.min(max - tw - p - 3, x - tw / 2)); y = Math.max(h / 2 + 2, y);
    if (o.cur) { c.save(); c.shadowColor = o.color || '#38bdf8'; c.shadowBlur = 12 * view; }
    rr(x0 - p, y - h / 2, tw + 2 * p, h, 6); c.fillStyle = lin(0, y - h / 2, 0, y + h / 2, [[0, 'rgba(38,48,74,.95)'], [0.5, 'rgba(16,22,40,.95)'], [1, 'rgba(8,12,26,.95)']]); c.fill();
    if (o.cur) c.restore();
    c.lineWidth = o.cur ? 1.6 : 1; c.strokeStyle = o.cur ? o.color || '#38bdf8' : o.edge || 'rgba(190,205,235,.45)'; c.stroke();
    rr(x0 - p + 1.5, y - h / 2 + 1.5, tw + 2 * p - 3, h * 0.36, 4); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill();
    for (var i = 0; i < w.length; i++) {
      var ch = w[i], gap = o.mask && o.mask[i] && i >= n, cx = x0 + cw * (i + 0.5);
      if (o.cur && i === n) { rr(cx - cw / 2 - 0.5, y - h / 2 + 2.5, cw + 1, h - 5, 3); c.fillStyle = o.color || '#0ea5e9'; c.fill(); }
      if (gap) { c.fillStyle = i === n && o.cur ? '#fff' : '#fbbf24'; c.fillRect(cx - cw * 0.36, y + fs * 0.42, cw * 0.72, 1.6); continue; }
      if (ch === ' ' && o.cur && i === n) ch = '␣';
      txt(ch, cx, y + 0.5, fs, i < n ? '#4ade80' : i === n && o.cur ? '#fff' : '#f1f5f9', 'center', true, MONO);
    }
    return { x: x0 - p, w: tw + 2 * p };
  };
  // Akan metin şeridi (S.strip): üstte, tek satır; metin.s yazılacak metin, metin.i sıradaki harf
  S.strip = function (st, y, size, o) {
    o = o || {}; var x0 = o.x == null ? 60 : o.x, w = o.w || W - 2 * x0, h = size * 1.9, x = x0 + w * 0.3, cw = width('m', size, false, MONO);
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 8 * view; c.shadowOffsetY = 2 * view; rr(x0, y - h / 2, w, h, 9); c.fillStyle = lin(0, y - h / 2, 0, y + h / 2, [[0, 'rgba(34,44,70,.94)'], [1, 'rgba(9,13,28,.94)']]); c.fill(); c.restore();
    rr(x0, y - h / 2, w, h, 9); c.strokeStyle = 'rgba(190,210,245,.4)'; c.lineWidth = 1; c.stroke();
    c.save(); c.clip(); rr(x - 2, y - h / 2 + 3, cw + 4, h - 6, 4); c.fillStyle = st.wrong ? '#dc2626' : '#0284c7'; c.fill();
    c.font = size + 'px ' + MONO; c.textAlign = 'left'; c.textBaseline = 'middle';
    var from = Math.max(0, st.i - Math.ceil((x - x0) / cw));
    for (var k = from; k < Math.min(st.s.length, st.i + Math.ceil((x0 + w - x) / cw) + 1); k++) {
      var m = o.mark && o.mark(k); c.fillStyle = k < st.i ? 'rgba(134,239,172,.6)' : k === st.i ? '#fff' : m || '#e2e8f0';
      c.fillText(k === st.i && st.s[k] === ' ' ? '␣' : st.s[k], x + (k - st.i) * cw, y + 1);
      if (m && k >= st.i) { c.fillStyle = m; c.fillRect(x + (k - st.i) * cw, y + size * 0.62, cw, 1.6); }
    }
    c.restore();
  };

  // ------------------------------------------------------------------ parçacıklar
  // {x,y,vx,vy,g: yerçekimi,life,max,r,k: tür,col,rot,vr}
  var P = [], beams = [];
  S.reset = function () { P = []; beams = []; };
  function add(p) { if (P.length < 420) { p.max = p.life; P.push(p); } }
  S.step = function (dt) {
    P = P.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.drag) { p.vx *= Math.exp(-p.drag * dt); p.vy *= Math.exp(-p.drag * dt); } if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; } p.rot = (p.rot || 0) + (p.vr || 0) * dt; return p.life > 0; });
    beams = beams.filter(function (b) { b.life -= dt; return b.life > 0; });
  };
  S.fx = function () {
    beams.forEach(function (b) {
      var a = b.life / b.max; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a;
      line([[b.x0, b.y0], [b.x1, b.y1]], 'rgba(' + b.rgb + ',.25)', 9); line([[b.x0, b.y0], [b.x1, b.y1]], 'rgba(' + b.rgb + ',.8)', 3.4); line([[b.x0, b.y0], [b.x1, b.y1]], '#fff', 1.2);
      c.restore(); glow(b.x0, b.y0, 18, b.rgb, a * 0.9); glow(b.x1, b.y1, 22, b.rgb, a * 0.8);
    });
    P.forEach(function (p) {
      var a = Math.max(0, p.life / p.max);
      if (p.k === 'spark') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; line([[p.x, p.y], [p.x - p.vx * 0.04, p.y - p.vy * 0.04]], p.col, p.r); c.restore(); }
      else if (p.k === 'smoke') { var r = p.r * (2.2 - a * 1.2); c.globalAlpha = a * (p.a || 0.45); c.fillStyle = rad(p.x, p.y, 0, r, [[0, 'rgba(' + p.col + ',1)'], [1, 'rgba(' + p.col + ',0)']]); c.fillRect(p.x - r, p.y - r, 2 * r, 2 * r); }
      else if (p.k === 'ring') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; ell(p.x, p.y, p.r * (1 - a) + 4, (p.r * (1 - a) + 4) * (p.flat || 1)); c.strokeStyle = p.col; c.lineWidth = 3 * a + 0.5; c.stroke(); c.restore(); }
      else if (p.k === 'rock') { c.save(); c.globalAlpha = Math.min(1, a * 2); c.translate(p.x, p.y); c.rotate(p.rot); poly([[-p.r, -p.r * 0.4], [-p.r * 0.2, -p.r], [p.r, -p.r * 0.3], [p.r * 0.6, p.r * 0.8], [-p.r * 0.6, p.r * 0.7]], lin(-p.r, -p.r, p.r, p.r, [[0, p.col], [1, '#241d1a']])); c.restore(); }
      else if (p.k === 'bubble') { c.globalAlpha = Math.min(1, a * 3) * 0.8; ell(p.x, p.y, p.r, p.r); c.fillStyle = 'rgba(200,240,255,.16)'; c.fill(); c.strokeStyle = 'rgba(225,248,255,.7)'; c.lineWidth = 0.6; c.stroke(); ell(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, p.r * 0.25, 'rgba(255,255,255,.9)'); }
      else if (p.k === 'heart') { c.globalAlpha = a; txt('♥', p.x, p.y, p.r, p.col, 'center', true); }
      else if (p.k === 'dot') { c.globalAlpha = a; ell(p.x, p.y, p.r, p.r, p.col); }
      c.globalAlpha = 1;
    });
  };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  S.beam = function (x0, y0, x1, y1, rgb, life) { beams.push({ x0: x0, y0: y0, x1: x1, y1: y1, rgb: rgb, life: life || 0.12, max: life || 0.12 }); };
  S.sparks = function (x, y, n, col, v, g) { if (calm) n = Math.min(3, n); for (var i = 0; i < n; i++) { var a = rnd(0, TAU), s = rnd(0.3, 1) * v; add({ k: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: g || 0, life: rnd(0.2, 0.55), r: rnd(0.8, 2), col: col, drag: 1.5 }); } };
  S.smoke = function (x, y, n, rgb, r, a) { if (calm) n = 1; for (var i = 0; i < n; i++) add({ k: 'smoke', x: x + rnd(-r, r) * 0.5, y: y + rnd(-r, r) * 0.4, vx: rnd(-14, 14), vy: rnd(-22, -4), life: rnd(0.5, 1.1), r: r * rnd(0.6, 1.1), col: rgb, a: a }); };
  S.rocks = function (x, y, n, col, r) { if (calm) return; for (var i = 0; i < n; i++) { var a = rnd(0, TAU), s = rnd(30, 150); add({ k: 'rock', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.5, 1.1), r: rnd(0.12, 0.34) * r, col: col, rot: rnd(0, 6), vr: rnd(-6, 6) }); } };
  S.ring = function (x, y, r, col, flat) { add({ k: 'ring', x: x, y: y, vx: 0, vy: 0, life: 0.5, r: r, col: col, flat: flat }); };
  S.bubble = function (x, y, r, life) { add({ k: 'bubble', x: x, y: y, vx: rnd(-3, 3), vy: -rnd(22, 38), life: life, r: r }); };
  S.heart = function (x, y, col) { add({ k: 'heart', x: x, y: y, vx: rnd(-10, 10), vy: -26, life: 1.1, r: rnd(9, 13), col: col || '#fb7185' }); };
  S.dust = function (x, y, n, col, v, floor) { for (var i = 0; i < (calm ? 2 : n); i++) add({ k: 'dot', x: x, y: y, vx: rnd(-1, 1) * v, vy: -rnd(0.3, 1) * v, g: 260, life: rnd(0.4, 0.9), r: rnd(0.8, 2.2), col: col, floor: floor }); };

  // ================================================================== ZOMBİ SAVUNMASI
  var GY = 196; // zemin çizgisi
  S.night = function (t) {
    put('night', 0, 0, W, H, function () {
      c.fillStyle = lin(0, 0, 0, GY, [[0, '#050a1c'], [0.45, '#10203f'], [0.8, '#2b3d5e'], [1, '#56566b']]); c.fillRect(0, 0, W, H);
      var r = seeded(7), i; for (i = 0; i < 190; i++) { c.fillStyle = 'rgba(225,235,255,' + (0.2 + r() * 0.7) + ')'; var q = r() * r() * 1.1 + 0.25; ell(r() * W, r() * 125, q, q, c.fillStyle); }
      glow(716, 54, 150, '170,195,240', 0.42); ell(716, 54, 25, 25, rad(708, 46, 2, 34, [[0, '#ffffff'], [0.6, '#e8ecf4'], [1, '#aab6cc']]));
      [[707, 47, 5.5], [723, 60, 7], [721, 42, 3.4], [706, 63, 3.6], [729, 49, 2.6], [713, 56, 2.2]].forEach(function (m) { ell(m[0], m[1], m[2], m[2] * 0.92, 'rgba(130,145,175,.34)'); ell(m[0] + 0.7, m[1] + 0.7, m[2] * 0.8, m[2] * 0.75, 'rgba(255,255,255,.14)'); });
      clouds(21, 9, W, 24, 96, '150,170,205');
      // uzak şehir: yer yer ışığı yanan karanlık binalar
      var x = -10; r = seeded(33); while (x < W) { var bw = 24 + r() * 44, bh = 34 + r() * 74; c.fillStyle = lin(0, GY - bh, 0, GY, [[0, '#16233f'], [1, '#2c3a56']]); c.fillRect(x, GY - bh, bw, bh); if (r() < 0.3) c.fillRect(x + bw * 0.45, GY - bh - 14, 2, 14); for (var wy = GY - bh + 6; wy < GY - 10; wy += 8) for (var wx = x + 4; wx < x + bw - 5; wx += 7) if (r() < 0.13) { c.fillStyle = r() < 0.75 ? 'rgba(255,205,110,.85)' : 'rgba(150,205,255,.7)'; c.fillRect(wx, wy, 3, 4); } x += bw + r() * 7; }
      c.fillStyle = lin(0, GY - 60, 0, GY + 4, [[0, 'rgba(120,135,165,0)'], [1, 'rgba(130,140,165,.5)']]); c.fillRect(0, GY - 60, W, 64);
      // ağaç siluetleri
      function branch(bx, by, a, len, w0, d) { var ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; line([[bx, by], [ex, ey]], '#0a1122', w0); if (d) { branch(ex, ey, a - 0.3 - r() * 0.45, len * 0.72, w0 * 0.65, d - 1); branch(ex, ey, a + 0.3 + r() * 0.45, len * 0.7, w0 * 0.65, d - 1); } }
      r = seeded(5); [[286, 30, 6], [596, 36, 7], [868, 33, 6.5]].forEach(function (b) { branch(b[0], GY + 6, -1.57 + (r() - 0.5) * 0.2, b[1], b[2], 6); });
      // çit
      for (i = 210; i < W; i += 13) { c.fillStyle = '#0c1426'; c.fillRect(i, GY - 20, 2.2, 26); poly([[i - 1.4, GY - 20], [i + 1.1, GY - 26], [i + 3.6, GY - 20]], '#0c1426'); } c.fillRect(205, GY - 14, W, 2); c.fillRect(205, GY - 2, W, 2);
      // zemin
      c.fillStyle = lin(0, GY, 0, H, [[0, '#2f3a33'], [0.25, '#26322b'], [1, '#0d1512']]); c.fillRect(0, GY, W, H - GY);
      c.fillStyle = lin(0, GY + 14, 0, H, [[0, '#4a4640'], [1, '#26231f']]); poly([[0, GY + 26], [W, GY + 16], [W, H - 4], [0, H + 6]]); c.fill();
      r = seeded(9); for (i = 0; i < 420; i++) { var gy = GY + 4 + r() * (H - GY - 4), k = (gy - GY) / (H - GY); c.fillStyle = r() < 0.5 ? 'rgba(130,140,130,' + 0.16 * r() + ')' : 'rgba(0,0,0,.3)'; ell(r() * W, gy, 1 + k * 3.4 * r(), 0.5 + k * r(), c.fillStyle); }
      for (i = 0; i < 260; i++) { var ex = r() * W, ey = r() < 0.55 ? GY + 2 + r() * 17 : H - r() * 9, hh = 4 + r() * 8; line([[ex, ey], [ex + (r() - 0.5) * 5, ey - hh]], r() < 0.5 ? '#22352a' : '#3c5546', 0.9); }
      // mezar taşları
      [[330, 10], [404, 7], [512, 11], [676, 8], [792, 11]].forEach(function (m) { var y = GY + 10, h = 20 + m[1]; shade(m[0] + 5, y + 1, 20, 5, 0.6); rr(m[0] - 9, y - h, 18, h, 8); c.fillStyle = lin(m[0] - 9, 0, m[0] + 9, 0, [[0, '#8892a4'], [0.35, '#667086'], [1, '#333c50']]); c.fill(); c.fillRect(m[0] - 9, y - 8, 18, 8); c.fillStyle = 'rgba(15,20,35,.55)'; c.fillRect(m[0] - 1, y - h + 6, 2, 10); c.fillRect(m[0] - 4, y - h + 9, 8, 2); });
      c.fillStyle = rad(W / 2, 150, 260, 620, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,10,.62)']]); c.fillRect(0, 0, W, H);
    });
    fog(t, GY - 8, 0.8, 11); 
  };
  function fog(t, y, a, sp) {
    var im = layer('fog', 600, 80, function () { var r = seeded(3); for (var i = 0; i < 34; i++) { var q = 30 + r() * 55, x = q + r() * (600 - 2 * q); c.save(); c.translate(x, 26 + r() * 30); c.scale(1, 0.38); c.fillStyle = rad(0, 0, 0, q, [[0, 'rgba(175,190,215,.2)'], [1, 'rgba(175,190,215,0)']]); c.fillRect(-q, -q, 2 * q, 2 * q); c.restore(); } });
    c.globalAlpha = a; for (var x = -((t * (calm ? 0 : sp)) % 560); x < W; x += 560) c.drawImage(im, x, y, 600, 80); c.globalAlpha = 1;
  }
  S.fogFront = function (t) { fog(t + 60, H - 62, 0.75, -7 + 27); };

  // Barikat: kum torbaları, tahtalar, dikenli tel ve projektör. hp 0..1 azaldıkça tahtalar kırılır
  S.barricade = function (hp, aim, t) {
    glow(62, 92, 60, '255,240,190', 0.5);
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = lin(70, 92, 560, 210, [[0, 'rgba(255,244,205,.34)'], [0.5, 'rgba(255,240,200,.1)'], [1, 'rgba(255,240,200,0)']]); poly([[66, 86], [620, aim - 58], [620, aim + 60], [66, 98]]); c.fill(); c.restore();
    var stage = hp > 0.8 ? 0 : hp > 0.6 ? 1 : hp > 0.4 ? 2 : hp > 0.2 ? 3 : 4;
    put('bar' + stage, 0, 60, 190, 240, function () {
      c.translate(0, -60); var r = seeded(14), i;
      // projektör direği
      c.fillStyle = lin(56, 0, 64, 0, [[0, '#8b94a5'], [0.5, '#4a5263'], [1, '#20283a']]); c.fillRect(57, 98, 6, 150); rr(46, 80, 24, 22, 5); c.fillStyle = lin(46, 80, 70, 102, [[0, '#667085'], [1, '#1c2333']]); c.fill(); ell(70, 91, 4, 10, rad(70, 91, 0, 10, [[0, '#ffffff'], [0.6, '#fff0b8'], [1, '#d9b45a']]));
      // tahtalar
      var planks = [[98, 170, 108, 0.05], [92, 192, 112, -0.07], [96, 214, 106, 0.04], [90, 236, 114, -0.03]];
      for (i = 0; i < 3; i++) { c.fillStyle = lin(104 + i * 20, 0, 113 + i * 20, 0, [[0, '#7a5836'], [1, '#3a2614']]); c.fillRect(104 + i * 20, 150 + i * 5, 9, 126); }
      planks.forEach(function (p, k) {
        c.save(); c.translate(p[0], p[1]); c.rotate(p[3]); var broken = k < stage, w = broken ? p[2] * 0.36 : 70;
        c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(1, 3, w, 13); c.fillStyle = lin(0, 0, 0, 13, [[0, '#b98a57'], [0.2, '#94683a'], [1, '#5a3a1c']]);
        if (broken) { poly([[0, 0], [w, 0], [w - 5, 4], [w + 3, 7], [w - 7, 10], [w - 1, 13], [0, 13]]); c.fill(); } else c.fillRect(0, 0, w, 13);
        for (var g = 0; g < 5; g++) line([[2, 2 + g * 2.4], [w - 4, 2.4 + g * 2.4 + (r() - 0.5)]], 'rgba(50,28,10,.35)', 0.5);
        ell(5, 6.5, 1.4, 1.4, '#c5ccd8'); if (!broken) ell(w - 5, 6.5, 1.4, 1.4, '#c5ccd8'); c.restore();
      });
      // kum torbaları
      for (var row = 0; row < 4; row++) for (i = 0; i < 6 - row; i++) { var bx = 4 + i * 25 + row * 10, by = 280 - row * 13; c.save(); c.translate(bx + 14, by); c.rotate((r() - 0.5) * 0.1); shade(0, 7, 16, 5, 0.5); rr(-15, -8, 30, 15, 7); c.fillStyle = lin(0, -8, 0, 8, [[0, '#c9b68b'], [0.4, '#a08c62'], [1, '#574a30']]); c.fill(); c.strokeStyle = 'rgba(45,35,15,.6)'; c.lineWidth = 0.7; c.stroke(); line([[-10, -3], [10, -3]], 'rgba(255,245,215,.25)', 0.8); line([[12, -5], [12, 5]], 'rgba(60,45,20,.55)', 0.8); c.restore(); }
      // dikenli tel
      c.beginPath(); for (i = 0; i < 90; i++) { var a = i * 0.62, tx = 98 + i * 0.86 + Math.cos(a) * 6, ty = 158 + i * 0.12 + Math.sin(a) * 7; if (i) c.lineTo(tx, ty); else c.moveTo(tx, ty); } c.strokeStyle = 'rgba(200,210,225,.75)'; c.lineWidth = 0.8; c.stroke();
    });
  };
  // Savunucu: barikatın arkasında, silahını hedefe çevirir. Namlu ucunu döndürür
  S.defender = function (x, y, k, tx, ty, col, kick) {
    var a = Math.atan2(ty - (y - 52 * k), tx - x), tip = 46 - (kick || 0) * 5;
    c.save(); c.translate(x, y); c.scale(k, k);
    shade(0, 2, 20, 5, 0.6);
    line([[-4, -26], [-7, -2]], '#1f2a3d', 8); line([[4, -26], [8, -2]], '#26334a', 8); line([[-9, -1], [-4, -1]], '#0b0f18', 5); line([[6, -1], [12, -1]], '#0b0f18', 5);
    rr(-10, -56, 20, 33, 7); c.fillStyle = lin(-10, 0, 10, 0, [[0, '#1c2536'], [0.5, col || '#3b5b7d'], [1, '#93a9c4']]); c.fill(); c.fillStyle = 'rgba(10,15,25,.65)'; rr(-8, -46, 16, 17, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-6, -44, 5, 5); c.fillRect(1, -44, 5, 5);
    ell(1, -65, 8, 9, rad(4, -68, 1, 12, [[0, '#f3c9a5'], [1, '#a06f4e']])); c.beginPath(); c.arc(0, -67, 9.6, Math.PI * 0.98, TAU * 1.01); c.closePath(); c.fillStyle = lin(0, -78, 0, -64, [[0, '#6d7f63'], [1, '#2d3828']]); c.fill(); c.fillRect(-9, -68, 20, 2.6); ell(5, -64, 1.1, 1.3, '#0b0f18');
    c.translate(0, -49); c.rotate(a); c.translate(-(kick || 0) * 4, 0);
    line([[-3, 5], [10, 6]], '#a06f4e', 5); rr(-6, -3, 36, 7, 2); c.fillStyle = lin(0, -3, 0, 4, [[0, '#7c8799'], [1, '#1a2130']]); c.fill(); c.fillStyle = '#141a27'; c.fillRect(30, -1.4, 17, 3); c.fillRect(6, 3, 5, 9); c.fillStyle = '#6b4a2a'; c.fillRect(-13, -2, 9, 8); c.fillStyle = '#38bdf8'; c.fillRect(8, -6, 9, 2.6); line([[0, 6], [18, 5]], '#a06f4e', 5);
    c.restore();
    return [x + Math.cos(a) * tip * k, y - 49 * k + Math.sin(a) * tip * k];
  };
  // Zombi. kind: 0 yürüyen, 1 koşan, 2 iri. y: ayak hizası, ph: adım evresi, fall: 0 ayakta .. 1 yerde
  var ZC = [['#6f8f63', '#3f5a3c', '#5a3a34', '#2d3346'], ['#86a07c', '#4b6450', '#37506d', '#3d3328'], ['#7f9a5d', '#46592f', '#6b6250', '#252a38'], ['#90a58a', '#54695a', '#4a3a5a', '#33281f']];
  S.zombie = function (x, y, k, kind, look, ph, fall, hit) {
    var C = ZC[look % ZC.length], sw = Math.sin(ph), cw = Math.cos(ph), run = kind === 1, big = kind === 2; k *= big ? 1.3 : run ? 0.92 : 1; var fat = big ? 1.5 : 1;
    c.save(); shade(x, y + 1, 24 * k * fat, 5 * k, 0.6 * (1 - fall * 0.4)); c.translate(x, y); if (fall) { c.globalAlpha = Math.min(1, (1 - fall) * 2.2); c.rotate(fall * 1.45); } c.scale(k, k);
    var bob = Math.abs(cw) * 2, lean = run ? -0.32 : -0.12 + sw * 0.05, hip = -28 + bob * 0.5;
    function leg(s, col) { var a = s * (run ? 0.75 : 0.42), kx = Math.sin(a) * -13, ky = hip + 13, fx = kx + Math.sin(a - Math.max(0, -s) * 0.8 - 0.1) * -13, fy = Math.min(-1, ky + 13.5 - Math.max(0, cw * s) * 3); line([[0, hip], [kx, ky], [fx, fy]], col, 7.2 * fat); line([[fx + 1, fy], [fx - 6, fy + 0.4]], '#15110f', 4.4); }
    leg(-sw, '#141a26'); leg(sw, C[3]);
    c.translate(0, hip); c.rotate(lean);
    function arm(dy, sh, col) { var q = -0.12 + Math.sin(ph * 0.9 + dy) * 0.14, ex = -13, ey = -20 + dy + q * 10, hx = -27, hy = ey - 2 + Math.sin(ph + dy) * 3; line([[-1, -22 + dy * 0.4], [ex, ey]], sh, 6.6 * (big ? 1.25 : 1)); line([[ex, ey], [hx, hy]], col, 4.8 * (big ? 1.3 : 1)); for (var f = -1; f < 2; f++) line([[hx, hy], [hx - 5, hy + f * 2.6 + 1]], col, 1.6); }
    arm(3, mixCol(C[2], '#000000', 0.45), C[1]);
    // gövde: yırtık gömlek, kaburga
    c.beginPath(); c.moveTo(-9 * fat, -27); c.quadraticCurveTo(-12 * fat, -12, -8 * fat, 2); c.lineTo(-4, -1); c.lineTo(0, 4); c.lineTo(4, 0); c.lineTo(8 * fat, 3); c.quadraticCurveTo(12 * fat, -14, 8 * fat, -28); c.closePath(); c.fillStyle = lin(-10 * fat, 0, 11 * fat, 0, [[0, mixCol(C[2], '#ffffff', 0.32)], [0.45, C[2]], [1, mixCol(C[2], '#000000', 0.6)]]); c.fill();
    c.fillStyle = C[1]; poly([[-6, -14], [1, -17], [4, -9], [-3, -5]]); c.fill(); for (var i = 0; i < 3; i++) line([[-5 + i, -13 + i * 2.6], [3, -14.5 + i * 2.6]], 'rgba(225,230,200,.5)', 0.8); line([[-7, -22], [-3, -18]], 'rgba(0,0,0,.4)', 1);
    // baş
    c.save(); c.translate(-3, -36); c.rotate(sw * 0.09 + (hit ? 0.35 : 0)); c.fillStyle = C[1]; c.fillRect(-2, 4, 7, 8);
    c.beginPath(); c.moveTo(-9, -3); c.quadraticCurveTo(-10, -13, 1, -13); c.quadraticCurveTo(11, -12, 10, -1); c.quadraticCurveTo(9, 6, 3, 7); c.lineTo(-5, 9); c.quadraticCurveTo(-9, 6, -9, -3); c.closePath(); c.fillStyle = rad(-5, -6, 1, 18, [[0, mixCol(C[0], '#ffffff', 0.38)], [0.5, C[0]], [1, C[1]]]); c.fill();
    c.beginPath(); c.moveTo(-6, -11); c.quadraticCurveTo(1, -17, 9, -10); c.lineTo(11, -2); c.lineTo(8, -6); c.lineTo(6, -9); c.lineTo(1, -10.5); c.lineTo(-2, -8.5); c.closePath(); c.fillStyle = '#1b1512'; c.fill();
    ell(-5.4, -3.6, 2.7, 2.6, '#12090a'); ell(1.6, -3.6, 2.6, 2.6, '#12090a'); poly([[-8, 3], [1, 2.6], [0, 7], [-6, 7.6]], '#22090b'); c.fillStyle = '#d9d2ac'; c.fillRect(-6.6, 3, 1.4, 1.8); c.fillRect(-3.6, 2.9, 1.4, 1.5); c.fillRect(-5, 6, 1.4, 1.4); line([[4, 0], [7, 4]], 'rgba(90,20,25,.8)', 1.2); ell(-2.2, 0.4, 0.9, 1.3, 'rgba(20,20,20,.55)');
    ell(-5.6, -3.6, 1.1, 1.1, run ? '#ff6a4d' : '#ffd84d'); ell(1.4, -3.6, 1.1, 1.1, run ? '#ff6a4d' : '#ffd84d'); if (!fall) { glow(-5.6, -3.6, 7, run ? '255,80,50' : '255,210,70', 0.6); glow(1.4, -3.6, 7, run ? '255,80,50' : '255,210,70', 0.6); } c.restore();
    arm(-1, C[2], C[0]); c.restore();
  };

  // ================================================================== UZAY SAVUNMASI
  S.space = function (t, n) {
    var hue = n % 4, pal = [['86,60,190', '20,130,190', '210,70,140'], ['20,120,150', '60,80,210', '40,180,150'], ['170,60,60', '210,120,40', '110,50,160'], ['60,90,220', '150,60,200', '30,150,210']][hue];
    put('space' + hue, 0, 0, W, H, function () {
      c.fillStyle = lin(0, 0, W, H, [[0, '#04050f'], [0.5, '#080b20'], [1, '#04060f']]); c.fillRect(0, 0, W, H);
      var r = seeded(40 + hue), i; c.save(); c.globalCompositeOperation = 'lighter';
      for (i = 0; i < 46; i++) { var k = i / 46, x = 40 + k * 880 + (r() - 0.5) * 200, y = 210 - k * 160 + (r() - 0.5) * 120, q = 40 + r() * 110; c.fillStyle = rad(x, y, 0, q, [[0, 'rgba(' + pal[i % 3] + ',' + (0.06 + r() * 0.1) + ')'], [1, 'rgba(' + pal[i % 3] + ',0)']]); c.fillRect(x - q, y - q, 2 * q, 2 * q); } c.restore();
      for (i = 0; i < 620; i++) { var b = r(); c.fillStyle = ['rgba(255,255,255,', 'rgba(190,215,255,', 'rgba(255,225,190,'][i % 3] + (0.15 + b * b * 0.85) + ')'; var sz = 0.25 + b * b * b * 1.05; ell(r() * W, r() * H, sz, sz, c.fillStyle); }
      [[130, 46], [380, 88], [640, 30], [880, 110], [250, 160]].forEach(function (s, j) { glow(s[0], s[1], 11 + j, '200,220,255', 0.9); line([[s[0] - 6, s[1]], [s[0] + 6, s[1]]], 'rgba(255,255,255,.55)', 0.5); line([[s[0], s[1] - 6], [s[0], s[1] + 6]], 'rgba(255,255,255,.55)', 0.5); });
      // halkalı gezegen
      c.save(); c.translate(806, 72); c.rotate(-0.35); var ring = function (a0, a1) { for (var q = 0; q < 7; q++) { c.beginPath(); c.ellipse(0, 0, 46 + q * 3.2, 10 + q * 0.75, 0, a0, a1); c.strokeStyle = 'rgba(' + (225 - q * 9) + ',' + (200 - q * 9) + ',165,' + (0.75 - q * 0.08) + ')'; c.lineWidth = 2.1; c.stroke(); } };
      ring(Math.PI, TAU); ell(0, 0, 30, 30, rad(-10, -11, 3, 44, [[0, '#ffe9c4'], [0.4, '#d99f62'], [0.75, '#7c4426'], [1, '#1d0d0a']])); c.save(); ell(0, 0, 30, 30); c.clip(); for (i = -5; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(255,235,200,.1)' : 'rgba(80,35,15,.16)'; c.fillRect(-32, i * 6, 64, 3.2); } c.restore(); ring(0, Math.PI); c.restore();
      // Dünya: altta ufuk
      var ex = W / 2, ey = 1210, R = 950; glow(ex, ey - R + 20, 420, '60,140,255', 0.18);
      ell(ex, ey, R + 9, R + 9, rad(ex, ey, R - 6, R + 9, [[0, 'rgba(120,200,255,.95)'], [0.4, 'rgba(70,150,255,.4)'], [1, 'rgba(50,120,255,0)']])); ell(ex, ey, R, R, lin(0, ey - R, 0, H, [[0, '#3f9ae6'], [0.35, '#175a9e'], [1, '#07213f']]));
      c.save(); ell(ex, ey, R, R); c.clip(); r = seeded(71); for (i = 0; i < 16; i++) { var lx = r() * W, ly = 266 + r() * 34; c.fillStyle = r() < 0.6 ? 'rgba(72,138,80,.75)' : 'rgba(165,140,85,.6)'; for (var j = 0; j < 6; j++) ell(lx + (r() - 0.5) * 80, ly + (r() - 0.5) * 9, 9 + r() * 26, 2 + r() * 4, c.fillStyle); } for (i = 0; i < 60; i++) { ell(r() * W, 262 + r() * 38, 10 + r() * 44, 0.8 + r() * 2, 'rgba(255,255,255,' + 0.3 * r() + ')'); } c.fillStyle = lin(0, 0, W, 0, [[0, 'rgba(0,0,12,.8)'], [0.3, 'rgba(0,0,12,.12)'], [0.75, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,12,.4)']]); c.fillRect(0, 240, W, 60); c.restore();
    });
    if (!calm) { var r = seeded(12); for (var i = 0; i < 26; i++) { var a = 0.5 + 0.5 * Math.sin(t * (1 + r() * 2.4) + i * 2); var x = r() * W, y = r() * 230; if (a > 0.55) glow(x, y, 5, '210,228,255', (a - 0.5) * 1.3); } }
  };
  // Göktaşı görselleri: 6 biçim, ışık sol üstten
  S.asteroid = function (x, y, r, look, rot, heat) {
    var im = layer('ast' + look, 120, 120, function () {
      var q = seeded(100 + look * 17), pts = [], i, n = 26, base = [['#a89684', '#4b3d34'], ['#8f97a6', '#383f4d'], ['#b58a63', '#4f3421']][look % 3]; c.translate(60, 60);
      for (i = 0; i < n; i++) { var a = i / n * TAU, d = 44 + Math.sin(a * 2 + look) * 5 + Math.sin(a * 5 + look * 2) * 3 + (q() - 0.5) * 6; pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.92]); }
      c.beginPath(); for (i = 0; i <= n; i++) { var p = pts[i % n], o = pts[(i + 1) % n], mx = (p[0] + o[0]) / 2, my = (p[1] + o[1]) / 2; if (i) c.quadraticCurveTo(p[0], p[1], mx, my); else c.moveTo(mx, my); } c.closePath(); c.fillStyle = rad(-18, -20, 4, 78, [[0, mixCol(base[0], '#ffffff', 0.35)], [0.35, base[0]], [0.75, base[1]], [1, '#0e0b0b']]); c.fill(); c.clip();
      for (i = 0; i < 700; i++) { c.fillStyle = q() < 0.5 ? 'rgba(255,240,220,' + 0.14 * q() + ')' : 'rgba(0,0,0,' + 0.25 * q() + ')'; c.fillRect((q() - 0.5) * 104, (q() - 0.5) * 104, 1 + q() * 1.6, 1 + q()); }
      for (i = 0; i < 11; i++) { var cx = (q() - 0.5) * 70, cy = (q() - 0.5) * 66, cr = 3 + q() * q() * 13; ell(cx + cr * 0.12, cy + cr * 0.12, cr * 1.12, cr, 'rgba(255,240,215,.26)'); ell(cx, cy, cr, cr * 0.88, rad(cx + cr * 0.35, cy + cr * 0.4, 0, cr * 1.5, [[0, mixCol(base[0], base[1], 0.4)], [1, '#120d0b']])); }
      c.fillStyle = lin(-40, -40, 44, 44, [[0, 'rgba(255,255,255,.12)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,8,.62)']]); c.fillRect(-60, -60, 120, 120);
    });
    if (heat) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); for (var i = 0; i < 3; i++) { var l = r * (2.6 - i * 0.6), w = r * (0.95 - i * 0.24); c.fillStyle = lin(0, 0, 0, -l, [[0, ['rgba(255,110,30,', 'rgba(255,170,60,', 'rgba(255,235,170,'][i] + 0.34 * heat + ')'], [1, 'rgba(255,90,20,0)']]); poly([[-w, 0], [-w * 0.5, -l * 0.6], [Math.sin(rot * 9 + i) * 3, -l], [w * 0.5, -l * 0.6], [w, 0]]); c.fill(); } c.restore(); }
    c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(im, -r * 1.25, -r * 1.25, r * 2.5, r * 2.5); c.restore();
  };
  S.ship = function (x, y, a, t, shield) {
    c.save(); c.translate(x, y); c.rotate(a);
    if (!calm) { var f = 14 + Math.sin(t * 40) * 3; [-8, 8].forEach(function (q) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = lin(0, 14, 0, 16 + f, [[0, 'rgba(170,230,255,.95)'], [0.4, 'rgba(60,150,255,.6)'], [1, 'rgba(40,90,255,0)']]); poly([[q - 3.6, 14], [q, 17 + f], [q + 3.6, 14]]); c.fill(); c.restore(); }); }
    [-1, 1].forEach(function (s) { c.save(); c.scale(s, 1); poly([[4, -4], [31, 13], [32, 18], [20, 17], [5, 13]], lin(4, -4, 30, 18, s < 0 ? [[0, '#dfe8f5'], [0.5, '#8fa1bc'], [1, '#475672']] : [[0, '#aebbd0'], [0.5, '#5f7090'], [1, '#26324a']])); poly([[14, 5], [27, 13.4], [26, 15.6], [14, 10]], '#e2483c'); c.fillStyle = '#2a354c'; c.fillRect(28.4, 0, 2.4, 15); c.fillStyle = '#7dd3fc'; c.fillRect(28.8, -2, 1.6, 3); rr(4.6, 8, 6.8, 7.4, 2); c.fillStyle = '#1c263b'; c.fill(); c.restore(); });
    c.beginPath(); c.moveTo(0, -29); c.quadraticCurveTo(7.6, -14, 7.4, 6); c.lineTo(4.6, 15); c.lineTo(-4.6, 15); c.lineTo(-7.4, 6); c.quadraticCurveTo(-7.6, -14, 0, -29); c.closePath(); c.fillStyle = lin(-7.5, 0, 7.5, 0, [[0, '#f8fbff'], [0.35, '#c3cfe0'], [1, '#4d5d7a']]); c.fill(); c.strokeStyle = 'rgba(20,30,50,.5)'; c.lineWidth = 0.6; c.stroke();
    ell(0, -8, 3.5, 7.6, lin(0, -16, 0, 0, [[0, '#d6f4ff'], [0.4, '#2b8fd0'], [1, '#0a2747']])); ell(-1.2, -11, 1, 2.6, 'rgba(255,255,255,.85)'); c.restore();
    if (shield > 0) { c.save(); c.globalCompositeOperation = 'lighter'; ell(x, y, 42, 40, rad(x, y, 24, 42, [[0, 'rgba(60,160,255,0)'], [0.8, 'rgba(80,180,255,' + 0.12 * shield + ')'], [1, 'rgba(160,225,255,' + 0.6 * shield + ')']])); c.restore(); }
  };
  // Ana gemi: hp 0..1; shake darbe anında 1'den 0'a iner
  S.mothership = function (x, y, hp, t, shake) {
    x += calm ? 0 : Math.sin(t * 60) * 3 * shake; y += calm ? 0 : Math.sin(t * 1.3) * 3; glow(x, y + 10, 150, '255,70,90', 0.16 + shake * 0.2);
    put('mother', x - 150, y - 60, 300, 130, function () {
      c.translate(150, 60); var r = seeded(8), i;
      ell(0, 14, 92, 26, lin(0, -4, 0, 42, [[0, '#2b2f45'], [1, '#0a0c18']]));
      ell(0, 4, 146, 27, lin(0, -22, 0, 32, [[0, '#a4acc6'], [0.3, '#666f8d'], [0.6, '#30364d'], [1, '#0e1120']])); c.save(); ell(0, 4, 146, 27); c.clip(); for (i = 0; i < 90; i++) { var a = i / 90 * TAU; line([[Math.cos(a) * 58, 1 + Math.sin(a) * 10], [Math.cos(a) * 146, 4 + Math.sin(a) * 27]], 'rgba(10,14,28,.35)', 0.7); } for (i = 0; i < 70; i++) { var b = r() * TAU, d = 0.5 + r() * 0.48; c.fillStyle = r() < 0.5 ? 'rgba(210,220,245,.2)' : 'rgba(0,0,0,.35)'; c.fillRect(Math.cos(b) * 146 * d, 4 + Math.sin(b) * 27 * d, 4 + r() * 8, 1.4); } c.restore();
      c.beginPath(); c.ellipse(0, 4, 146, 27, 0, Math.PI * 1.05, Math.PI * 1.95); c.strokeStyle = 'rgba(225,235,255,.7)'; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.ellipse(0, -8, 58, 42, 0, Math.PI, 0); c.ellipse(0, -8, 58, 12, 0, 0, Math.PI); c.fillStyle = rad(-20, -34, 4, 76, [[0, '#ffd0d8'], [0.25, '#e2556c'], [0.65, '#701a35'], [1, '#22081a']]); c.fill(); ell(-22, -32, 15, 6, 'rgba(255,255,255,.38)', -0.5); ell(0, -8, 58, 12); c.strokeStyle = '#8a93b0'; c.lineWidth = 2; c.stroke();
    });
    for (var i = 0; i < 13; i++) { var a = Math.PI * (0.06 + 0.88 * i / 12), lx = x + Math.cos(a) * 128, ly = y + 5 + Math.sin(a) * 21, on = i / 12 < hp; ell(lx, ly, 2.6, 2.2, on ? '#ffe08a' : '#3a2530'); if (on) glow(lx, ly, 11, '255,170,70', 0.5 + 0.3 * Math.sin(t * 5 + i)); }
    glow(x, y + 32, 34, '255,80,110', 0.4 + 0.2 * Math.sin(t * 4));
  };

  // ================================================================== ACİL SERVİS
  var SKIN = [['#f6d2b3', '#c98f68'], ['#eabf98', '#a87048'], ['#c98f63', '#7d4e2e'], ['#fadcc6', '#d49c7c']], HAIR = ['#2a1c14', '#6b4423', '#c9c9cf', '#8c5a2b', '#121216', '#b98a4a'];
  S.ward = function (bays, bw, w) {
    put('ward' + bays + '-' + Math.round(bw), 0, 0, w, H, function () {
      c.fillStyle = lin(0, 0, 0, 222, [[0, '#dff0f2'], [0.6, '#c3dfe4'], [1, '#a5c8d0']]); c.fillRect(0, 0, w, 224); c.fillStyle = lin(0, 150, 0, 224, [[0, '#7fb4bd'], [1, '#5c97a3']]); c.fillRect(0, 168, w, 56); c.fillStyle = '#eef8f9'; c.fillRect(0, 165, w, 3.5); c.fillStyle = '#4b7f8a'; c.fillRect(0, 217, w, 7);
      c.fillStyle = lin(0, 224, 0, H, [[0, '#cfdde2'], [1, '#93aab4']]); c.fillRect(0, 224, w, 76);
      for (var i = -12; i < 40; i++) line([[w / 2 + (i - 14) * 44, 224], [w / 2 + (i - 14) * 92, H]], 'rgba(90,120,132,.28)', 0.8); [236, 254, 278].forEach(function (y) { line([[0, y], [w, y]], 'rgba(90,120,132,.28)', 0.8); });
      for (i = 0; i < bays; i++) {
        var x = i * bw; c.fillStyle = lin(0, 224, 0, 262, [[0, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(x + bw * 0.2, 224, bw * 0.6, 40);
        // tıbbi gaz paneli
        rr(x + bw * 0.6, 118, bw * 0.3, 15, 3); c.fillStyle = lin(0, 118, 0, 133, [[0, '#ffffff'], [1, '#b8c8d0']]); c.fill(); ['#22c55e', '#eab308', '#3b82f6', '#e2e8f0'].forEach(function (k, j) { ell(x + bw * (0.645 + j * 0.07), 125.5, 4, 4, '#64748b'); ell(x + bw * (0.645 + j * 0.07), 125.5, 2.6, 2.6, k); });
        if (i) { // perde
          c.fillStyle = '#93a6b0'; c.fillRect(x - 3, 104, 6, 3); for (var f = 0; f < 5; f++) { c.fillStyle = lin(x - 9 + f * 3.8, 0, x - 5 + f * 3.8, 0, [[0, '#8fd0c6'], [0.5, '#d6f2ec'], [1, '#6db3a9']]); c.fillRect(x - 9 + f * 3.8, 106, 3.9, 142 + (f % 2) * 2); } }
      }
      c.fillStyle = lin(0, 0, 0, 40, [[0, 'rgba(0,30,40,.28)'], [1, 'rgba(0,30,40,0)']]); c.fillRect(0, 0, w, 40);
    });
  };
  // Hasta yatağı ve monitör. p: { look, left: 0..1 kalan süre, t, out: 0..1 çıkış, ok: iyileşti }
  S.bed = function (x, bw, p) {
    var k = Math.min(1, bw / 220), cx = x + bw / 2, sk = SKIN[p.look % 4], hr = HAIR[p.look % 6], slide = p.out ? p.out * p.out * 70 : p.ent < 1 ? (1 - p.ent) * -50 : 0, al = p.out ? 1 - p.out : Math.min(1, p.ent * 1.5);
    c.save(); c.globalAlpha = al; c.translate(cx, 258 + slide * 0.2); c.scale(k, k); shade(0, 28, 92, 9, 0.45);
    // yatak
    [-66, 62].forEach(function (q) { ell(q, 25, 5, 5, '#1f2937'); ell(q, 25, 2, 2, '#cbd5e1'); c.fillStyle = '#94a3b8'; c.fillRect(q - 1.6, 6, 3.2, 16); }); c.fillStyle = lin(0, 2, 0, 11, [[0, '#f1f5f9'], [1, '#7b8ba0']]); rr(-80, 2, 160, 8, 3); c.fill();
    rr(-79, -10, 158, 13, 5); c.fillStyle = lin(0, -10, 0, 3, [[0, '#ffffff'], [1, '#cddbe4']]); c.fill(); rr(-86, -36, 6, 44, 3); c.fillStyle = lin(-86, 0, -80, 0, [[0, '#e2e8f0'], [1, '#7c8ca1']]); c.fill(); rr(80, -20, 5, 28, 2.5); c.fill();
    c.save(); c.translate(-56, -14); c.rotate(-0.22); rr(-21, -9, 42, 17, 8); c.fillStyle = lin(0, -9, 0, 9, [[0, '#ffffff'], [1, '#c4d3df']]); c.fill(); c.restore();
    // hasta: baş, gövde (örtü)
    var br = calm ? 0 : Math.sin(p.t * 2.2 + p.look) * 1; rr(-40, -24, 26, 16, 7); c.fillStyle = lin(0, -24, 0, -8, [[0, '#bfe3ee'], [1, '#7fb3c6']]); c.fill();
    ell(-52, -26, 11, 12, rad(-55, -30, 2, 17, [[0, sk[0]], [1, sk[1]]]), -0.3); c.beginPath(); c.ellipse(-55, -30, 11.6, 11, -0.3, Math.PI * 0.75, Math.PI * 1.95); c.closePath(); c.fillStyle = hr; c.fill();
    var sick = !p.ok; if (sick) { line([[-52, -30], [-49, -28.6]], '#3b2418', 1); line([[-47.4, -26.4], [-45.4, -24]], '#3b2418', 1); c.beginPath(); c.arc(-49, -18.6, 2.6, 3.6, 5.6); c.strokeStyle = '#7a3b2e'; c.lineWidth = 1.1; c.stroke(); if (p.left < 0.45) { ell(-58, -20, 1.2, 1.9, 'rgba(120,200,255,.9)'); ell(-44, -31, 1.1, 1.7, 'rgba(120,200,255,.9)'); } }
    else { ell(-50, -29, 1.2, 1.5, '#23150d'); ell(-46, -25.4, 1.2, 1.5, '#23150d'); c.beginPath(); c.arc(-50.4, -22, 3.6, 0.4, 2.3); c.strokeStyle = '#7a3b2e'; c.lineWidth = 1.2; c.stroke(); }
    c.beginPath(); c.moveTo(-26, 1); c.lineTo(-27, -16 - br); c.bezierCurveTo(-8, -31 - br, 14, -24, 34, -18); c.quadraticCurveTo(56, -22, 66, -23); c.quadraticCurveTo(76, -20, 77, 1); c.closePath(); c.fillStyle = lin(0, -28, 0, 4, [[0, '#8fd3e8'], [0.4, '#4ea6c4'], [1, '#256d8c']]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 0.8; [[-6, 16], [22, 30], [48, 56]].forEach(function (q) { c.beginPath(); c.moveTo(q[0], -20); c.quadraticCurveTo(q[1] - 6, -8, q[1], 0); c.stroke(); }); c.fillStyle = '#f8fafc'; c.beginPath(); c.moveTo(-26, -9); c.lineTo(-27, -16 - br); c.quadraticCurveTo(-20, -23 - br, -10, -24 - br); c.lineTo(-11, -16); c.quadraticCurveTo(-20, -14, -26, -9); c.fill();
    line([[-20, -14], [-6, -12], [8, -15]], sk[1], 6); line([[-20, -15], [-6, -13], [8, -16]], sk[0], 4.6);
    // serum
    c.fillStyle = '#94a3b8'; c.fillRect(86, -96, 2, 112); c.fillRect(78, -96, 12, 2); rr(72, -92, 13, 20, 3); c.fillStyle = lin(72, 0, 85, 0, [[0, 'rgba(255,255,255,.9)'], [0.5, 'rgba(190,230,250,.75)'], [1, 'rgba(255,255,255,.85)']]); c.fill(); c.fillStyle = 'rgba(80,170,220,.5)'; c.fillRect(73, -92 + 18 * (1 - p.left * 0.7), 11, 18 * p.left * 0.7); c.beginPath(); c.moveTo(78, -72); c.bezierCurveTo(78, -30, 40, -50, 9, -17); c.strokeStyle = 'rgba(225,242,250,.9)'; c.lineWidth = 1.1; c.stroke(); c.restore();
  };
  S.emptyBed = function (x, bw) { put('empty' + Math.round(bw), x, 190, bw, 106, function () { var k = Math.min(1, bw / 220); c.translate(bw / 2, 68); c.scale(k, k); shade(0, 28, 92, 9, 0.4); [-66, 62].forEach(function (q) { ell(q, 25, 5, 5, '#1f2937'); ell(q, 25, 2, 2, '#cbd5e1'); c.fillStyle = '#94a3b8'; c.fillRect(q - 1.6, 6, 3.2, 16); }); rr(-80, 2, 160, 8, 3); c.fillStyle = lin(0, 2, 0, 11, [[0, '#f1f5f9'], [1, '#7b8ba0']]); c.fill(); rr(-79, -10, 158, 13, 5); c.fillStyle = lin(0, -10, 0, 3, [[0, '#ffffff'], [1, '#cddbe4']]); c.fill(); rr(-86, -36, 6, 44, 3); c.fillStyle = lin(-86, 0, -80, 0, [[0, '#e2e8f0'], [1, '#7c8ca1']]); c.fill(); rr(80, -20, 5, 28, 2.5); c.fill(); c.save(); c.translate(-56, -14); c.rotate(-0.16); rr(-21, -7, 42, 14, 7); c.fillStyle = lin(0, -8, 0, 8, [[0, '#ffffff'], [1, '#c4d3df']]); c.fill(); c.restore(); rr(6, -14, 70, 9, 4); c.fillStyle = lin(0, -14, 0, -5, [[0, '#8fd3e8'], [1, '#3d90ae']]); c.fill(); }); };
  S.monitor = function (x, y, w, h, p) {
    var col = p.ok ? '#4ade80' : p.left > 0.5 ? '#4ade80' : p.left > 0.25 ? '#facc15' : '#f87171', bpm = p.ok ? 76 : Math.round(84 + (1 - p.left) * 62); rr(x, y, w, h, 5); c.fillStyle = lin(0, y, 0, y + h, [[0, '#51607a'], [1, '#1b2436']]); c.fill(); rr(x + 2.5, y + 2.5, w - 5, h - 5, 3); c.fillStyle = '#030a10'; c.fill();
    c.save(); c.clip(); for (var gx = x; gx < x + w; gx += 8) line([[gx, y], [gx, y + h]], 'rgba(70,170,150,.13)', 0.5); for (var gy = y; gy < y + h; gy += 8) line([[x, gy], [x + w, gy]], 'rgba(70,170,150,.13)', 0.5);
    var ww = w - 42, head = (p.t * 46) % ww, per = 46 * 60 / bpm; c.beginPath(); c.strokeStyle = col; c.lineWidth = 1.3; c.lineJoin = 'round'; var pen = false;
    for (var i = 0; i < ww; i++) { if (i > head && i < head + 9) { pen = false; continue; } var s = p.t * 46 - head + i - (i > head ? ww : 0), q = ((s % per) + per) % per / per, v = Math.exp(-Math.pow((q - 0.18) / 0.03, 2)) * 0.12 - Math.exp(-Math.pow((q - 0.29) / 0.012, 2)) * 0.16 + Math.exp(-Math.pow((q - 0.32) / 0.014, 2)) - Math.exp(-Math.pow((q - 0.355) / 0.013, 2)) * 0.3 + Math.exp(-Math.pow((q - 0.56) / 0.05, 2)) * 0.22, py = y + h * 0.66 - v * h * 0.48; if (pen) c.lineTo(x + 4 + i, py); else c.moveTo(x + 4 + i, py); pen = true; }
    c.stroke(); glow(x + 4 + head, y + h * 0.6, 7, p.left > 0.25 || p.ok ? '90,255,150' : '255,110,110', 0.7); txt(String(bpm), x + w - 5, y + h * 0.36, 14, col, 'right', true); txt('♥', x + w - 32, y + h * 0.34, 9, col); txt('%' + (p.ok ? 99 : Math.round(86 + p.left * 11)), x + w - 5, y + h * 0.75, 10, '#67e8f9', 'right', true); c.restore();
  };
  // Dosya kartı: yakınma en çok iki satır
  S.chart = function (x, y, w, h, title, kind, left, cur) {
    c.save(); c.shadowColor = cur ? 'rgba(14,165,233,.9)' : 'rgba(10,40,55,.4)'; c.shadowBlur = (cur ? 14 : 6) * view; c.shadowOffsetY = 2 * view; rr(x, y, w, h, 7); c.fillStyle = lin(0, y, 0, y + h, [[0, '#ffffff'], [1, '#e6eef3']]); c.fill(); c.restore(); if (cur) { rr(x, y, w, h, 7); c.strokeStyle = '#0ea5e9'; c.lineWidth = 1.8; c.stroke(); }
    rr(x + 5, y + 5, 42, 13, 4); c.fillStyle = { 'Tanı': '#2563eb', 'Tedavi': '#059669', 'Tetkik': '#7c3aed', 'Bulgu': '#c2410c' }[kind] || '#475569'; c.fill(); txt(kind, x + 26, y + 12, 8.5, '#fff', 'center', true);
    var bx = x + 53, b = w - 60; rr(bx, y + 9, b, 5, 2.5); c.fillStyle = '#cbd5e1'; c.fill(); if (left > 0.01) { rr(bx, y + 9, b * left, 5, 2.5); c.fillStyle = left > 0.5 ? '#16a34a' : left > 0.25 ? '#eab308' : '#dc2626'; c.fill(); }
    var words = title.split(' '), fs = 11, lines; for (; fs > 8; fs -= 0.5) { lines = ['']; words.forEach(function (q) { var l = lines[lines.length - 1]; if (l && width(l + ' ' + q, fs) > w - 14) lines.push(q); else lines[lines.length - 1] = l ? l + ' ' + q : q; }); if (lines.length < 3) break; }
    lines.slice(0, 3).forEach(function (l, i) { txt(l, x + 7, y + (lines.length < 2 ? 32 : 26.5 + i * 12.5), fs, '#0f172a', 'left'); });
  };

  // ================================================================== AKVARYUM
  var AQ = { top: 46, bed: 262 }; S.AQ = AQ;
  S.tank = function (t) {
    put('tank', 0, 0, W, H, function () {
      c.fillStyle = lin(0, 0, 0, H, [[0, '#8fe0ea'], [0.12, '#4cb9cf'], [0.5, '#14708f'], [1, '#06303f']]); c.fillRect(0, 0, W, H); c.fillStyle = rad(W * 0.5, 40, 40, 620, [[0, 'rgba(215,255,250,.34)'], [0.5, 'rgba(80,200,210,.08)'], [1, 'rgba(0,16,34,.6)']]); c.fillRect(0, 0, W, H);
      var r = seeded(4), i; for (i = 0; i < 60; i++) { var bx = r() * W, bh = 40 + r() * 90; c.beginPath(); c.moveTo(bx, 262); c.quadraticCurveTo(bx + (r() - 0.5) * 40, 262 - bh * 0.6, bx + (r() - 0.5) * 60, 262 - bh); c.strokeStyle = 'rgba(12,82,82,' + (0.12 + r() * 0.2) + ')'; c.lineWidth = 3 + r() * 6; c.lineCap = 'round'; c.stroke(); }
      // kum ve çakıl
      c.beginPath(); c.moveTo(0, 262); for (i = 0; i <= W; i += 12) c.lineTo(i, 258 + Math.sin(i / 120) * 7 + Math.sin(i / 37) * 2); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fillStyle = lin(0, 250, 0, H, [[0, '#b79c70'], [0.3, '#7d6440'], [1, '#2e2115']]); c.fill(); c.save(); c.clip();
      for (i = 0; i < 1500; i++) { var gx = r() * W, gy = 252 + r() * 50, gr = 0.7 + r() * 1.9 * ((gy - 240) / 60), v = r(); ell(gx, gy, gr * 1.25, gr, v < 0.35 ? '#d9c294' : v < 0.6 ? '#8a7048' : v < 0.8 ? '#54402a' : '#a9a196'); ell(gx - gr * 0.3, gy - gr * 0.35, gr * 0.4, gr * 0.3, 'rgba(255,255,255,.28)'); } c.restore();
    });
    // ışık huzmeleri ve su yüzeyi
    c.save(); c.globalCompositeOperation = 'lighter'; for (var i = 0; i < 7; i++) { var q = calm ? 0 : Math.sin(t * 0.35 + i * 1.7), x = 60 + i * 140 + q * 26, w = 26 + 14 * Math.sin(i * 2.1); c.fillStyle = lin(0, 0, 0, 262, [[0, 'rgba(210,255,250,' + (0.15 + 0.05 * q) + ')'], [1, 'rgba(180,255,245,0)']]); poly([[x, 0], [x + w, 0], [x + w * 2.4 - 60, 264], [x - 100, 264]]); c.fill(); }
    for (i = 0; i < 26; i++) { var a = 0.5 + 0.5 * Math.sin(t * 1.1 + i * 2.3), px = (i * 71 + Math.sin(t * 0.5 + i) * 18) % W; c.globalAlpha = 0.05 + 0.13 * a; ell(px, 270 + (i % 5) * 6, 26 + 14 * a, 1.6); c.strokeStyle = '#eafff6'; c.lineWidth = 1.2; c.stroke(); } c.globalAlpha = 1; c.restore();
  };
  // Kök ve taşlar: her zaman vardır
  S.hardscape = function () {
    put('hard', 260, 130, 420, 150, function () {
      var r = seeded(18), i; function rock(x, y, w, h, s) { var q = seeded(s), p = []; for (var j = 0; j < 12; j++) { var a = Math.PI + j / 11 * Math.PI, d = 0.86 + q() * 0.22; p.push([x + Math.cos(a) * w * d, y + Math.sin(a) * h * d]); } shade(x + 4, y, w * 1.15, 8, 0.55); poly(p, lin(x - w * 0.6, y - h, x + w * 0.6, y, [[0, '#c0c8c9'], [0.35, '#7d8a8d'], [1, '#2a3438']])); c.save(); c.clip(); for (j = 0; j < 9; j++) line([[x - w + q() * w * 2, y - h], [x - w + q() * w * 2, y]], q() < 0.5 ? 'rgba(255,255,255,.17)' : 'rgba(10,20,25,.3)', 1 + q() * 2); for (j = 0; j < 40; j++) ell(x - w + q() * w * 2, y - h * (0.7 + q() * 0.3), 3 + q() * 4, 1.5 + q() * 2, 'rgba(84,160,70,.4)'); c.restore(); }
      rock(276, 138, 44, 54, 5); rock(322, 142, 28, 30, 9); rock(232, 143, 24, 22, 12);
      function wood(x, y, a, l, w, d) { var ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a - 0.3) * l * 0.5, y + Math.sin(a - 0.3) * l * 0.5, ex, ey); c.strokeStyle = '#2c1a0f'; c.lineWidth = w; c.stroke(); c.strokeStyle = '#6e4627'; c.lineWidth = w * 0.72; c.stroke(); c.strokeStyle = 'rgba(190,138,88,.6)'; c.lineWidth = w * 0.2; c.stroke(); if (d) { wood(ex, ey, a - 0.42 - r() * 0.3, l * 0.66, w * 0.62, d - 1); wood(ex, ey, a + 0.35 + r() * 0.3, l * 0.6, w * 0.55, d - 1); } }
      wood(120, 142, -0.75, 58, 19, 4); wood(112, 144, -2.2, 44, 15, 3); wood(134, 144, -0.15, 52, 12, 2);
    });
  };
  // Bitkiler: g 0..1 büyüme. Tür: vallisneria, kılıç (ekinodorus), rotala, kabomba, anubias, java, buce, çim
  S.plant = function (kind, x, y, g, t, seed) {
    if (g <= 0) return; var r = seeded(seed + 1), sway = function () { return 0; }, i, n, h, a, q; // salınımı S.plantAt verir
    function leaf(x0, y0, x1, y1, w, c0, c1) { var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * w, ny = dx / l * w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx + nx, my + ny, x1, y1); c.quadraticCurveTo(mx - nx, my - ny, x0, y0); c.fillStyle = lin(x0, y0, x1, y1, [[0, c0], [1, c1]]); c.fill(); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = 'rgba(225,255,190,.32)'; c.lineWidth = 0.6; c.stroke(); }
    if (kind === 'vallisneria') { n = 5 + Math.round(g * 13); for (i = 0; i < n; i++) { h = (70 + r() * 130) * (0.25 + 0.75 * g); q = x + (r() - 0.5) * 46 * (0.4 + g * 0.6); a = sway(h, i * 0.7); var tip = Math.max(AQ.top + 8, y - h), bend = y - h < AQ.top + 8 ? 40 : 0; c.beginPath(); c.moveTo(q - 1.8, y); c.bezierCurveTo(q - 2 + a * 0.3, y - h * 0.4, q + a, tip + 26, q + a * 1.6 + bend, tip); c.bezierCurveTo(q + a + 3, tip + 28, q + 3 + a * 0.3, y - h * 0.4, q + 2, y); c.fillStyle = lin(0, y, 0, tip, [[0, '#1f5b24'], [0.6, i % 3 ? '#4ea338' : '#6fbf45'], [1, '#b6e56e']]); c.fill(); } }
    else if (kind === 'kilic') { n = 5 + Math.round(g * 9); for (i = 0; i < n; i++) { a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.1; h = (44 + r() * 38) * (0.35 + 0.65 * g); var sx = x + Math.cos(a) * h * 0.4 + sway(h, i) * 0.4, sy = y + Math.sin(a) * h * 0.4, tx = x + Math.cos(a) * h * 1.15 + sway(h, i) * 1.4, ty = y + Math.sin(a) * h; line([[x, y], [sx, sy]], '#3e7a2b', 1.8); leaf(sx, sy, tx, ty, 9.5 * (0.5 + g * 0.5), '#2f7d2c', '#9bd957'); } }
    else if (kind === 'rotala' || kind === 'kabomba') { n = 4 + Math.round(g * 9); var red = kind === 'rotala'; for (i = 0; i < n; i++) { h = (44 + r() * 78) * (0.3 + 0.7 * g); q = x + (i / Math.max(1, n - 1) - 0.5) * 58 * (0.5 + g * 0.5); a = (r() - 0.5) * 34 + (i / Math.max(1, n - 1) - 0.5) * 18; var wv = r() * 6, st = (red ? 4.2 : 4.8) * (0.85 + r() * 0.3); for (var s = r() * 5; s <= h; s += st) { var f = s / h, px = q + a * f * f * 0.9 + Math.sin(f * 5 + wv) * 2, py = y - s, l = (red ? 7.6 - f * 2.6 : 12 - f * 6) * (0.8 + r() * 0.35); if (red) { var c1 = mixCol('#5f8f3a', '#f0567a', Math.max(0, f * 1.15 - 0.1)), c0 = mixCol('#2d5a26', '#a5264c', Math.max(0, f - 0.05)); leaf(px, py, px - l, py - 2 - r() * 3.4, 2.6, c0, c1); leaf(px, py, px + l, py - 2 - r() * 3.4, 2.6, c0, c1); } else { for (var b = -2; b < 3; b++) { line([[px, py], [px + b * l * 0.5, py - 2.6 - Math.abs(b) * 0.4]], b % 2 ? 'rgba(118,205,82,.85)' : 'rgba(64,150,60,.9)', 1); } } } if (!red) ell(q + a * 0.9 + Math.sin(5 + wv) * 2, y - h, 3.4, 4, '#a5e06a'); } }
    else if (kind === 'anubias' || kind === 'java') { n = 4 + Math.round(g * 8); var J = kind === 'java'; for (i = 0; i < n; i++) { a = -Math.PI / 2 + (i / (n - 1) - 0.5) * (J ? 2.2 : 2.7); h = (J ? 40 + r() * 28 : 20 + r() * 18) * (0.4 + 0.6 * g); var ax = x + Math.cos(a) * h * (J ? 0.2 : 0.5), ay = y + Math.sin(a) * h * (J ? 0.2 : 0.5); if (!J) line([[x, y], [ax, ay]], '#4c7a35', 1.4); leaf(ax, ay, x + Math.cos(a) * h * 1.2 + sway(h, i), y + Math.sin(a) * h * (J ? 1.1 : 0.95), J ? 5 : 8.5, J ? '#1c5528' : '#17471f', J ? '#5dae4e' : '#4f9a3f'); } }
    else if (kind === 'buce') { n = 5 + Math.round(g * 9); for (i = 0; i < n; i++) { a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.8; h = (13 + r() * 12) * (0.5 + 0.5 * g); leaf(x, y, x + Math.cos(a) * h * 1.3 + sway(h, i), y + Math.sin(a) * h, 4.6, '#1b3d3f', i % 3 ? '#4b8f86' : '#8a6ea8'); } if (g > 0.8) for (i = 0; i < 2; i++) { ell(x - 7 + i * 14, y - 26 - i * 4, 2.6, 4, '#fff3f6'); ell(x - 7 + i * 14, y - 26 - i * 4, 0.9, 2.6, '#f3cf62'); } }
    else if (kind === 'cim') { var span = 210 * g; for (i = 0; i < 260 * g; i++) { q = x + (r() - 0.5) * span * 2; if (q < 4 || q > W - 4) continue; h = 3.4 + r() * 5.4; var yy = 259 + Math.sin(q / 120) * 7 + r() * 13; line([[q, yy], [q + (r() - 0.5) * 4 + sway(h, i), yy - h]], ['#3f8f35', '#63b544', '#8bd35b', '#2d7a30'][i % 4], 1.5); ell(q + (r() - 0.5) * 3, yy - h, 1.7, 1.2, ['#5fb046', '#93d863'][i % 2]); } }
  };
  // Bitki bir kez çizilip saklanır, sonra yatay dilimler halinde sallandırılır
  S.plantAt = function (kind, x, y, g, t, seed) {
    if (g <= 0) return; var st = Math.max(1, Math.round(Math.min(1, g) * 16)), flat = kind === 'cim', w = flat ? 440 : 200, h = flat ? 60 : 226;
    var im = layer('pl-' + kind + seed + '-' + st, w, h, function () { c.translate(w / 2 - x, h - 24 - y); S.plant(kind, x, y, st / 16, 0, seed); }), left = x - w / 2, top = y - h + 24;
    if (flat || calm) { c.drawImage(im, left, top, w, h); return; }
    for (var sy = 0; sy < h; sy += 6) { var up = Math.max(0, h - 24 - sy) / h, sh = Math.min(6.4, h - sy); c.drawImage(im, 0, sy * view, w * view, Math.min(sh * view, im.height - sy * view), left + Math.sin(t * 0.9 + x * 0.02 + up * 2.4) * 15 * Math.pow(up, 1.5), top + sy, w, sh); }
  };
  // Balıklar. d: yön (1 sağa), L: boy
  var FISH = {
    neon: { L: 17, h: 0.27 }, kardinal: { L: 18, h: 0.27 }, lepistes: { L: 19, h: 0.27 }, zebra: { L: 19, h: 0.25 }, rasbora: { L: 18, h: 0.4 }, corydoras: { L: 23, h: 0.4 }, ramirezi: { L: 27, h: 0.5 }, melek: { L: 36, h: 0.62 }, diskus: { L: 42, h: 0.84 }, karides: { L: 15, h: 0.3 }
  }; S.FISH = FISH;
  S.fish = function (kind, x, y, d, t, k, tilt, look) {
    var F = FISH[kind], L = F.L * k, hh = L * F.h / 2, w = calm ? 0 : Math.sin(t * (kind === 'melek' || kind === 'diskus' ? 4 : 9) + look), i; c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(tilt || 0);
    function body(st, x0) { c.beginPath(); c.moveTo(L * 0.5, 0); c.bezierCurveTo(L * 0.32, -hh * 1.25, -L * 0.1, -hh * 1.2, -L * 0.36, -hh * 0.24); c.lineTo(-L * 0.36, hh * 0.24); c.bezierCurveTo(-L * 0.1, hh * 1.25, L * 0.32, hh * 1.2, L * 0.5, 0); c.closePath(); c.fillStyle = lin(0, -hh, 0, hh, st); c.fill(); }
    function tail(st, len, sp, a) { c.save(); c.translate(-L * 0.34, 0); c.scale(0.82 + 0.18 * w, 1); c.globalAlpha = a || 0.85; c.beginPath(); c.moveTo(0, -hh * 0.2); c.quadraticCurveTo(-len * 0.5, -sp * 0.9, -len, -sp); c.quadraticCurveTo(-len * 0.72, 0, -len, sp); c.quadraticCurveTo(-len * 0.5, sp * 0.9, 0, hh * 0.2); c.closePath(); c.fillStyle = lin(0, 0, -len, 0, st); c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.4; for (i = -2; i < 3; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(-len * 0.88, sp * i * 0.38); c.stroke(); } c.restore(); }
    function eye(ex, ey, er) { ell(L * ex, ey, er, er, '#f4f7e6'); ell(L * ex + er * 0.15, ey, er * 0.62, er * 0.62, '#0a0d12'); ell(L * ex - er * 0.1, ey - er * 0.35, er * 0.24, er * 0.24, '#fff'); }
    function fin(p, col, a) { c.globalAlpha = a || 0.7; poly(p.map(function (q) { return [q[0] * L, q[1] * hh]; }), col); c.globalAlpha = 1; }
    function scales(a) { c.save(); body([[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]); c.clip(); c.strokeStyle = 'rgba(255,255,255,' + a + ')'; c.lineWidth = 0.4; for (var sx = -L * 0.3; sx < L * 0.3; sx += L * 0.075) for (var sy = -hh; sy < hh; sy += hh * 0.3) { c.beginPath(); c.arc(sx, sy, L * 0.045, -1.2, 1.2); c.stroke(); } c.restore(); }
    if (kind === 'neon' || kind === 'kardinal') { tail([[0, 'rgba(230,120,110,.6)'], [1, 'rgba(255,255,255,.2)']], L * 0.28, hh * 0.9, 0.7); fin([[0, -0.9], [-0.14, -2], [-0.16, -0.7]], 'rgba(230,240,250,.6)'); fin([[-0.06, 0.8], [-0.2, 1.7], [-0.26, 0.5]], 'rgba(230,240,250,.5)'); body([[0, '#4b6a5c'], [0.35, '#8fa79a'], [0.6, '#e9efe9'], [1, '#ffffff']]); c.save(); body([[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]); c.clip(); c.fillStyle = lin(0, 0, 0, hh, [[0, '#ff3b30'], [1, '#c3121b']]); c.fillRect(-L * 0.4, 0, kind === 'neon' ? L * 0.42 : L * 0.78, hh * 0.85); c.fillStyle = lin(-L * 0.4, 0, L * 0.5, 0, [[0, '#0a84ff'], [0.5, '#28e0ff'], [1, '#5ff5ff']]); c.fillRect(-L * 0.38, -hh * 0.42, L * 0.86, hh * 0.44); c.restore(); glow(0, -hh * 0.2, L * 0.5, '40,200,255', 0.22); eye(0.36, -hh * 0.12, L * 0.052); }
    else if (kind === 'lepistes') { var G = [['#ff8a1e', '#ffd34d'], ['#2f6bff', '#6fe3ff'], ['#e02a5f', '#ff9dc0'], ['#7b3ff2', '#ffc24d']][look % 4]; tail([[0, G[0]], [0.6, G[1]], [1, G[0]]], L * 0.62, hh * 2.1, 0.92); fin([[0, -0.9], [-0.24, -2.4], [-0.3, -0.8]], G[0], 0.8); body([[0, '#8d9a88'], [0.45, '#e5eadf'], [1, '#f8faf2']]); ell(-L * 0.12, 0, L * 0.12, hh * 0.5, G[0]); ell(L * 0.06, hh * 0.2, L * 0.05, hh * 0.3, G[1]); eye(0.37, -hh * 0.12, L * 0.05); }
    else if (kind === 'zebra') { tail([[0, '#e9e3b0'], [1, 'rgba(240,235,190,.4)']], L * 0.3, hh * 1.2); fin([[-0.04, -0.9], [-0.2, -1.9], [-0.22, -0.5]], '#e4dfb2'); body([[0, '#b9ac6b'], [0.5, '#f4efce'], [1, '#ffffff']]); for (i = -1; i < 3; i++) line([[-L * 0.4, hh * 0.32 * i - hh * 0.15], [L * 0.28, hh * 0.36 * i - hh * 0.15]], '#1d3f8f', hh * 0.2); eye(0.38, -hh * 0.1, L * 0.05); }
    else if (kind === 'rasbora') { tail([[0, '#ff9b63'], [1, 'rgba(255,170,120,.35)']], L * 0.3, hh * 0.9); fin([[0.06, -1], [-0.1, -1.9], [-0.14, -0.7]], '#ff8a55'); fin([[-0.02, 0.8], [-0.16, 1.7], [-0.24, 0.4]], '#ff8a55'); body([[0, '#d9683c'], [0.5, '#ffb08a'], [1, '#ffe2cf']]); poly([[L * 0.04, -hh * 0.7], [-L * 0.36, 0], [L * 0.02, hh * 0.62]], '#141b33'); eye(0.35, -hh * 0.12, L * 0.055); }
    else if (kind === 'corydoras') { tail([[0, '#c8b593'], [1, 'rgba(220,205,170,.4)']], L * 0.26, hh * 0.9); fin([[0.1, -0.9], [0.02, -2], [-0.12, -0.9]], '#cdbb95'); body([[0, '#7f6b4c'], [0.4, '#c5b088'], [1, '#f7efdc']]); var r = seeded(look + 3); for (i = 0; i < 24; i++) ell((r() * 0.7 - 0.32) * L, (r() * 1.1 - 0.8) * hh, 0.9, 0.8, 'rgba(50,36,22,.65)'); eye(0.27, -hh * 0.3, L * 0.052); line([[L * 0.46, hh * 0.3], [L * 0.54, hh * 0.8]], '#c9b48a', 0.8); }
    else if (kind === 'ramirezi') { tail([[0, '#f6cf5a'], [1, 'rgba(120,190,255,.6)']], L * 0.28, hh * 0.85); fin([[0.24, -0.8], [0.14, -2], [-0.3, -1.4], [-0.32, -0.3]], '#f5b93c', 0.85); fin([[0.05, 0.9], [-0.18, 1.8], [-0.3, 0.3]], '#ef7a50', 0.8); body([[0, '#d9a531'], [0.4, '#ffdc6c'], [0.75, '#7fc8ff'], [1, '#e97f8c']]); ell(-L * 0.02, -hh * 0.15, L * 0.075, hh * 0.24, '#101524'); r = seeded(9); for (i = 0; i < 22; i++) ell((r() * 0.6 - 0.32) * L, (r() * 1.2 - 0.6) * hh, 0.7, 0.7, '#7be3ff'); line([[L * 0.33, -hh * 0.7], [L * 0.34, hh * 0.5]], 'rgba(20,20,35,.7)', 1.8); eye(0.34, -hh * 0.12, L * 0.055); }
    else if (kind === 'melek') { tail([[0, '#e6e9ee'], [1, 'rgba(230,235,245,.35)']], L * 0.32, hh * 0.85); [-1, 1].forEach(function (s) { c.globalAlpha = 0.85; c.beginPath(); c.moveTo(L * 0.2, s * hh * 0.7); c.quadraticCurveTo(-L * 0.05, s * hh * 1.3, -L * 0.42 + w, s * hh * 2.7); c.quadraticCurveTo(-L * 0.2, s * hh * 1.2, -L * 0.3, s * hh * 0.4); c.closePath(); c.fillStyle = lin(0, 0, 0, s * hh * 2.6, [[0, '#dfe5ee'], [0.5, '#8d98ab'], [1, 'rgba(230,238,250,.45)']]); c.fill(); }); c.globalAlpha = 1; line([[L * 0.16, hh * 0.8], [L * 0.02, hh * 2.2]], 'rgba(235,240,250,.9)', 1); body([[0, '#a9b4c4'], [0.5, '#f7fafc'], [1, '#c3ccd8']]); c.save(); body([[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]); c.clip(); [[0.3, 2.4], [0.02, 3.6], [-0.27, 3]].forEach(function (q) { line([[L * q[0], -hh * 1.3], [L * q[0] - 1, hh * 1.3]], 'rgba(18,22,34,.85)', q[1] * k); }); c.restore(); scales(0.3); eye(0.33, -hh * 0.14, L * 0.05); }
    else if (kind === 'diskus') { var D = [['#e4572e', '#ffd9a0', '#2ec4e6'], ['#1f7fb5', '#9fe8f2', '#f28f3b']][look % 2]; tail([[0, D[0]], [1, 'rgba(255,235,210,.5)']], L * 0.17, hh * 0.45); c.save(); c.scale(1, 1.04); ell(0, 0, L * 0.44, hh * 1.05, mixCol(D[0], '#000000', 0.35)); ell(L * 0.01, 0, L * 0.4, hh * 0.93, rad(L * 0.05, -hh * 0.3, 2, L * 0.5, [[0, D[1]], [0.6, D[0]], [1, mixCol(D[0], '#000000', 0.25)]])); ell(L * 0.01, 0, L * 0.4, hh * 0.93); c.clip(); c.strokeStyle = D[2]; c.lineWidth = 1; for (i = -6; i < 7; i++) { c.beginPath(); for (var q = -8; q <= 8; q++) c.lineTo(q / 8 * L * 0.42, i * hh * 0.16 + Math.sin(q * 1.1 + i * 1.6) * hh * 0.06); c.stroke(); } c.restore(); line([[L * 0.27, -hh * 0.5], [L * 0.28, hh * 0.35]], 'rgba(40,10,10,.5)', 2); eye(0.29, -hh * 0.1, L * 0.042); poly([[L * 0.42, -1.6], [L * 0.47, 0], [L * 0.42, 2]], D[1]); }
    else if (kind === 'karides') { c.strokeStyle = 'rgba(255,120,95,.8)'; c.lineWidth = 0.5; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(L * 0.4, -1); c.quadraticCurveTo(L * 0.8, -6 - s * 2, L * 1.05, -2 + s * 4 + w); c.stroke(); }); for (i = 0; i < 5; i++) line([[L * (0.2 - i * 0.1), 1], [L * (0.24 - i * 0.12) + w * 0.6, 4.6]], '#e8604c', 0.6); c.beginPath(); c.moveTo(L * 0.46, -0.6); c.quadraticCurveTo(L * 0.1, -5.6, -L * 0.3, -2.6); c.lineTo(-L * 0.52, 1.4); c.lineTo(-L * 0.3, 1.4); c.quadraticCurveTo(L * 0.1, 2.6, L * 0.46, 0.4); c.closePath(); c.fillStyle = lin(0, -5, 0, 2, [[0, '#ff7a5c'], [0.5, '#e02f23'], [1, '#8f1313']]); c.fill(); for (i = 0; i < 4; i++) line([[L * (0.1 - i * 0.11), -4 + i * 0.4], [L * (0.07 - i * 0.11), 1.6]], 'rgba(120,10,10,.5)', 0.6); ell(L * 0.4, -1.6, 0.8, 0.8, '#0a0a0a'); }
    c.restore();
  };
  S.glass = function () { // akvaryum camı ve su yüzeyi
    put('glass', 0, 0, W, H, function () { c.fillStyle = lin(0, 38, 0, 52, [[0, 'rgba(235,255,255,.75)'], [0.3, 'rgba(170,235,240,.25)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, 43, W, 12); c.fillStyle = lin(0, 0, 0, 44, [[0, '#101826'], [1, '#26344a']]); c.fillRect(0, 0, W, 43); poly([[40, 56], [96, 56], [34, 250], [12, 250]], 'rgba(255,255,255,.045)'); poly([[112, 56], [126, 56], [66, 250], [54, 250]], 'rgba(255,255,255,.045)'); c.fillStyle = lin(0, 0, 9, 0, [[0, 'rgba(0,20,30,.6)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, 43, 9, H); c.fillStyle = lin(W - 9, 0, W, 0, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(0,20,30,.6)']]); c.fillRect(W - 9, 43, 9, H); });
  };

  // ================================================================== PARK KOŞUSU
  var PY = 262; S.PY = PY;
  S.park = function (sc, t, walk) {
    put('park' + (walk ? 1 : 0), 0, 0, W, H, function () {
      c.fillStyle = lin(0, 0, 0, 190, walk ? [[0, '#141c44'], [0.4, '#48376e'], [0.75, '#c4607a'], [1, '#f3a66b']] : [[0, '#2f5ea8'], [0.4, '#8b86bd'], [0.75, '#f3a27c'], [1, '#ffd595']]); c.fillRect(0, 0, W, 200);
      if (walk) { var r = seeded(2); for (var i = 0; i < 90; i++) { var q = r() * 0.8 + 0.2; ell(r() * W, r() * 80, q, q, 'rgba(255,255,255,' + (0.3 + r() * 0.6) + ')'); } }
      glow(690, walk ? 186 : 150, 190, '255,190,110', 0.7); ell(690, walk ? 186 : 150, 23, 23, '#fff2c9'); clouds(walk ? 8 : 6, 11, W, 36, 112, walk ? '235,150,170' : '255,225,205');
    });
    function strip(key, per, h, y, k, paint) { var im = layer(key, per, h, paint), x = -((sc * k) % per); if (x > 0) x -= per; for (; x < W; x += per) c.drawImage(im, x, y, per, h); }
    var dk = walk ? 0.42 : 0, z = walk ? 'g' : 'a', D = function (h) { return dk ? mixCol(h, '#1a1638', dk) : h; };
    strip('hills' + z, 944, 90, 116, 0.06, function () { [[0.3, 34, '#8a86ad'], [0.6, 54, '#6b7396']].forEach(function (l, n) { c.beginPath(); c.moveTo(0, 90); for (var x = 0; x <= 944; x += 8) { var a = x / 944 * TAU; c.lineTo(x, l[1] - Math.sin(a * 2 + n) * 13 - Math.sin(a * 5 + n * 2) * 6 - Math.sin(a * 11) * 2); } c.lineTo(944, 90); c.fillStyle = D(l[2]); c.fill(); }); });
    // göl
    c.fillStyle = lin(0, 178, 0, 214, walk ? [[0, '#c77a7f'], [1, '#30305c']] : [[0, '#f2bd96'], [1, '#5f86a8']]); c.fillRect(0, 178, W, 36); c.save(); c.globalCompositeOperation = 'lighter'; for (var i = 0; i < 14; i++) { var gx = 690 + Math.sin(i * 7.3) * (8 + i), a = 0.16 + 0.12 * Math.sin(t * 2 + i * 1.9); c.fillStyle = 'rgba(255,215,150,' + Math.max(0, a) + ')'; c.fillRect(gx - 9, 180 + i * 1.5, 18, 0.8); } c.restore();
    function tree(x, y, s, r, cols) { c.fillStyle = lin(x - 4 * s, 0, x + 4 * s, 0, [[0, D('#7b5636')], [1, D('#2f1f12')]]); poly([[x - 4 * s, y], [x - 2 * s, y - 34 * s], [x + 2 * s, y - 34 * s], [x + 5 * s, y]]); c.fill(); line([[x, y - 26 * s], [x + 12 * s, y - 42 * s]], D('#3f2b19'), 2.4 * s); for (var i = 0; i < 70; i++) { var a = r() * TAU, d = Math.sqrt(r()), lx = x + Math.cos(a) * d * 27 * s, ly = y - 56 * s + Math.sin(a) * d * 25 * s, k = (ly - (y - 81 * s)) / (50 * s) + (x + 14 * s - lx) / (60 * s) * 0.5; ell(lx, ly, (4 + r() * 5) * s, (3 + r() * 4) * s, D(k < 0.42 ? cols[0] : k < 0.8 ? cols[1] : cols[2])); } for (i = 0; i < 60; i++) { a = r() * TAU; d = Math.sqrt(r()); ell(x + 5 * s + Math.cos(a) * d * 22 * s, y - 62 * s + Math.sin(a) * d * 18 * s, 1.5 * s, 1.1 * s, D(cols[3])); } }
    var GR = ['#a9c95a', '#5f9440', '#2d5c2f', '#dcea86'], AU = ['#f3ad4a', '#c9702c', '#7d3b1c', '#ffdc8a'];
    strip('far' + z, 700, 90, 122, 0.22, function () { var r = seeded(15); c.fillStyle = D('#4e7a45'); c.fillRect(0, 80, 700, 10); for (var i = 0; i < 13; i++) tree(28 + i * 53, 84, 0.62 + r() * 0.34, r, i % 4 === 2 ? AU : GR); });
    c.fillStyle = lin(0, 206, 0, H, [[0, D('#7fae52')], [0.5, D('#4f8a3c')], [1, D('#2c5b2b')]]); c.fillRect(0, 206, W, H - 206);
    strip('near' + z, 820, 230, 12, 0.55, function () {
      var r = seeded(44); tree(120, 214, 1.7, r, GR); tree(560, 216, 1.9, r, AU);
      // lamba ve bank
      [330, 740].forEach(function (x) { c.fillStyle = lin(x - 2, 0, x + 3, 0, [[0, '#54617a'], [1, '#161c2a']]); c.fillRect(x - 1.8, 74, 3.6, 146); rr(x - 5, 212, 10, 9, 2); c.fill(); glow(x, 66, 62, '255,220,140', walk ? 0.85 : 0.4); poly([[x - 8, 58], [x + 8, 58], [x + 5, 76], [x - 5, 76]], '#fff3c4'); poly([[x - 10, 58], [x, 49], [x + 10, 58]], '#222b3d'); });
      var b = 420; shade(b, 219, 40, 5, 0.4); [0, 1, 2].forEach(function (i) { c.fillStyle = D(i % 2 ? '#a86a34' : '#c07c40'); rr(b - 32, 182 + i * 6, 64, 4.4, 1.5); c.fill(); }); c.fillStyle = D('#b87539'); rr(b - 35, 202, 70, 5, 2); c.fill(); [b - 28, b + 26].forEach(function (x) { c.fillStyle = '#1d2433'; c.fillRect(x, 184, 3, 34); });
      for (var i = 0; i < 170; i++) { var x = r() * 820, y = 206 + r() * 20; line([[x, y], [x + (r() - 0.5) * 3, y - 3 - r() * 5]], D(r() < 0.5 ? '#8fc25a' : '#3f7a35'), 0.9); } for (i = 0; i < 24; i++) { x = r() * 820; ell(x, 212 + r() * 12, 1.4, 1.4, ['#fff', '#ffd84d', '#ff8fb1'][i % 3]); }
    });
    // koşu yolu
    strip('path' + z, 480, 64, 238, 1, function () { c.fillStyle = lin(0, 0, 0, 62, [[0, D('#c8644b')], [0.5, D('#a94836')], [1, D('#7a2f25')]]); c.fillRect(0, 2, 480, 58); c.fillStyle = D('#f1e6d8'); c.fillRect(0, 2, 480, 2.4); c.fillRect(0, 57, 480, 3); var r = seeded(6); for (var i = 0; i < 1300; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,220,200,' + 0.2 * r() + ')' : 'rgba(50,10,5,' + 0.28 * r() + ')'; c.fillRect(r() * 480, 5 + r() * 51, 1 + r(), 1); } c.fillStyle = 'rgba(255,245,235,.6)'; for (i = 0; i < 480; i += 60) c.fillRect(i, 29, 30, 1.6); });
  };
  // Koşucu: gerçek adım döngüsü. st: koşu 1, yürüyüş 0; air: sıçrama yüksekliği; trip: tökezleme 0..1
  S.runner = function (x, y, ph, st, air, trip) {
    c.save(); shade(x, y + 1, 22 - air * 0.2, 4.4, 0.5); c.translate(x, y - air); c.scale(1.12, 1.12); var hip = -34 + Math.abs(Math.sin(ph)) * (st ? -2.6 : -1), lean = st ? 0.17 : 0.05, i; if (trip) c.rotate(trip * 0.5);
    function limb(px, py, a, b, l1, l2, w1, w2, c1, c2, foot) { var kx = px + Math.sin(a) * l1, ky = py + Math.cos(a) * l1, fx = kx + Math.sin(b) * l2, fy = ky + Math.cos(b) * l2; line([[px, py], [kx, ky]], c1, w1); line([[kx, ky], [fx, fy]], c2, w2); if (foot) { c.save(); c.translate(fx, fy); c.rotate(-b * 0.8 + 0.05); rr(-4, -2.6, 12, 5.4, 2.6); c.fillStyle = lin(0, -3, 0, 3, [[0, '#ff7a45'], [1, '#c2331a']]); c.fill(); c.fillStyle = '#fff'; c.fillRect(-3.6, 1.6, 11, 1.4); c.restore(); } return [fx, fy]; }
    function leg(p, dark) { var s = Math.sin(p), k = Math.cos(p), a, b; if (air) { a = dark ? -0.7 : 1.15; b = dark ? -1.5 : 0.5; } else if (st) { a = s * 0.85 + 0.12; b = a - (k > 0 ? 0.35 + k * 1.35 : 0.14); } else { a = s * 0.46; b = a - (k > 0 ? k * 0.75 : 0.03); } limb(0, hip, a, b, 17.5, 17, 8, 5.6, dark ? '#121a30' : '#1f2c4d', dark ? '#a8714f' : '#dca27c', true); }
    function arm(p, dark) { var a = Math.sin(p) * (st ? 0.95 : 0.5) - 0.1; if (air) a = dark ? -1.3 : 1.2; var h = limb(Math.sin(lean) * 24, hip - 23, a, a + (st ? 1.55 : 0.35), 11.5, 11, 5.4, 4.4, dark ? '#0f766e' : '#14b8a6', dark ? '#b07a57' : '#e8b48f'); ell(h[0], h[1], 2.6, 2.6, dark ? '#b07a57' : '#e8b48f'); if (!dark) { c.fillStyle = '#0f172a'; ell(h[0] - 1.6, h[1] - 1.5, 1.7, 1.7, '#0f172a'); } }
    arm(ph, true); leg(ph + Math.PI, true); leg(ph, false);
    c.save(); c.translate(0, hip); c.rotate(lean); rr(-7, -28, 14, 31, 6); c.fillStyle = lin(-7, 0, 7, 0, [[0, '#0c5f59'], [0.5, '#14b8a6'], [1, '#6ff0de']]); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-6.6, -14, 13.4, 2); rr(-7, -2, 14, 7, 3); c.fillStyle = '#1f2c4d'; c.fill();
    c.fillStyle = '#c98f6b'; c.fillRect(-1.6, -33, 5, 7); ell(2.4, -39, 7.2, 8.2, rad(5, -42, 1, 12, [[0, '#ffdcc0'], [1, '#c98a64']])); c.beginPath(); c.moveTo(-5, -36); c.quadraticCurveTo(-8, -49, 3, -48.4); c.quadraticCurveTo(9.4, -48, 9, -42.4); c.quadraticCurveTo(2, -44.6, -0.6, -39); c.lineTo(-2, -35); c.closePath(); c.fillStyle = lin(0, -49, 0, -36, [[0, '#8b8f98'], [1, '#40444d']]); c.fill(); line([[-5, -42.6], [9, -43]], '#f43f5e', 2.2); ell(6.4, -39.6, 0.9, 1.3, '#1d1410'); poly([[9, -39.6], [11.2, -37], [8.8, -36.4]], '#e6ac86'); line([[5.6, -34.4], [8.2, -34.8]], '#8b4a3a', 0.9); c.restore();
    arm(ph + Math.PI, false); c.restore();
  };
  S.obstacle = function (kind, x, y, gone) {
    c.save(); c.translate(x, y); shade(0, 2, 26, 5, 0.45);
    if (kind === 0) { [-15, 15].forEach(function (q) { c.fillStyle = lin(q - 2, 0, q + 2, 0, [[0, '#e2e8f0'], [1, '#64748b']]); c.fillRect(q - 2, -30, 4, 30); c.fillRect(q - 8, -2, 16, 3); }); for (var i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff' : '#e11d48'; c.fillRect(-21 + i * 7, -34, 7, 8); } c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-21, -34, 42, 2); }
    else if (kind === 1) { rr(-25, -17, 50, 17, 8); c.fillStyle = lin(0, -17, 0, 0, [[0, '#a6764a'], [0.5, '#6d4727'], [1, '#2e1b0d']]); c.fill(); for (i = 0; i < 5; i++) line([[-18, -14 + i * 3], [16, -14.6 + i * 3]], 'rgba(30,15,5,.4)', 0.8); ell(24, -8.5, 5.5, 8.5, '#dcb583'); [6, 4, 2].forEach(function (q) { ell(24, -8.5, q * 0.62, q); c.strokeStyle = '#99683a'; c.lineWidth = 0.7; c.stroke(); }); ell(-10, -17, 8, 3, '#6fa544'); }
    else if (kind === 2) { ell(0, 1, 34, 5.6, lin(0, -5, 0, 6, [[0, '#a9cbe6'], [1, '#33597f']])); ell(-7, -0.6, 13, 1.5, 'rgba(255,255,255,.6)'); ell(13, 2, 7, 0.9, 'rgba(255,255,255,.4)'); }
    else { ell(0, -11, 13, 8, lin(0, -19, 0, -3, [[0, '#f6c27a'], [1, '#b8732f']])); [-8, -3, 5, 9].forEach(function (q) { line([[q, -5], [q, 0]], '#c88440', 3.2); }); ell(-13, -20, 7, 6.4, '#e8a85a'); poly([[-17, -24], [-14, -32], [-11, -25]], '#b8732f'); ell(-19, -18.6, 3.6, 2.8, '#fbe3c0'); ell(-21.6, -19.4, 1.3, 1.1, '#111'); ell(-15, -21.4, 1.1, 1.3, '#111'); line([[12, -14], [20, -24]], '#e8a85a', 3); line([[-9, -14], [-6, -18]], '#e11d48', 2.4); }
    c.restore();
  };
  S.kmbar = function (km, total, runKm) { // yol çizgisi: koşu ve yürüyüş bölümleri
    var x = 170, w = 604, y = 62; rr(x - 78, y - 11, w + 156, 22, 11); c.fillStyle = 'rgba(12,18,36,.72)'; c.fill(); rr(x, y - 3, w, 6, 3); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); var f = Math.min(1, km / total), r = runKm / total; c.save(); rr(x, y - 3, w, 6, 3); c.clip(); c.fillStyle = '#fb923c'; c.fillRect(x, y - 3, w * Math.min(f, r), 6); if (f > r) { c.fillStyle = '#2dd4bf'; c.fillRect(x + w * r, y - 3, w * (f - r), 6); } c.restore();
    for (var i = 0; i <= total; i++) { ell(x + w * i / total, y, 2.6, 2.6, i <= km ? '#fff' : '#94a3b8'); } ell(x + w * f, y, 6, 6, '#fff'); ell(x + w * f, y, 4, 4, f < r ? '#f97316' : '#14b8a6'); txt('Koşu 3 km', x - 9, y, 10, '#fdba74', 'right', true); txt('Yürüyüş 4 km', x + w + 7, y, 10, '#5eead4', 'left', true);
  };

  // ================================================================== SİNEMA
  var SC = { x: 172, y: 16, w: 600, h: 214 }; S.SC = SC;
  var SCENES = {
    uzay: function (w, h) { c.fillStyle = lin(0, 0, w, h, [[0, '#0a0f2e'], [0.5, '#1c1e58'], [1, '#050716']]); c.fillRect(0, 0, w, h); var r = seeded(3); for (var i = 0; i < 220; i++) { var q = r() * r() * 1.2 + 0.25; ell(r() * w, r() * h, q, q, 'rgba(255,255,255,' + (0.3 + r() * 0.7) + ')'); } glow(w * 0.75, h * 0.3, 160, '120,90,255', 0.4); ell(w * 0.82, h * 0.86, 100, 100, rad(w * 0.76, h * 0.62, 5, 130, [[0, '#9fd8ff'], [0.4, '#3a77c4'], [1, '#081430']])); poly([[60, 60], [118, 72], [150, 82], [112, 86], [62, 88], [76, 74]], lin(60, 60, 60, 90, [[0, '#dfe7f5'], [1, '#47536e']])); glow(58, 76, 26, '90,190,255', 0.9); },
    sehir: function (w, h) { c.fillStyle = lin(0, 0, 0, h, [[0, '#131a33'], [0.7, '#4a3a55'], [1, '#8f5a4c']]); c.fillRect(0, 0, w, h); glow(w * 0.2, h * 0.25, 90, '255,235,190', 0.5); ell(w * 0.2, h * 0.25, 16, 16, '#fff3d2'); var r = seeded(20); for (var l = 0; l < 2; l++) for (var x = -8; x < w;) { var bw = 26 + r() * 40, bh = (l ? 40 : 80) + r() * 70; c.fillStyle = l ? '#0b1022' : '#232a48'; c.fillRect(x, h - bh, bw, bh); for (var wy = h - bh + 6; wy < h - 6; wy += 9) for (var wx = x + 4; wx < x + bw - 5; wx += 8) if (r() < 0.32) { c.fillStyle = 'rgba(255,214,120,' + (l ? 0.9 : 0.5) + ')'; c.fillRect(wx, wy, 3.4, 4.6); } x += bw + 3; } for (var i = 0; i < 90; i++) { x = r() * w; var y = r() * h; line([[x, y], [x - 3, y + 11]], 'rgba(190,210,240,.25)', 0.7); } },
    deniz: function (w, h) { c.fillStyle = lin(0, 0, 0, h * 0.6, [[0, '#28518f'], [0.6, '#e09a86'], [1, '#ffd9a4']]); c.fillRect(0, 0, w, h); glow(w * 0.62, h * 0.52, 140, '255,210,140', 0.8); ell(w * 0.62, h * 0.52, 20, 20, '#fff4d6'); clouds(5, 7, w, 20, 80, '255,225,215'); c.fillStyle = lin(0, h * 0.58, 0, h, [[0, '#d79a7e'], [0.25, '#2f6390'], [1, '#08223e']]); c.fillRect(0, h * 0.58, w, h); var r = seeded(2); for (var i = 0; i < 150; i++) { var k = r(), y = h * (0.6 + k * 0.4); c.fillStyle = 'rgba(255,240,215,' + (0.12 + r() * 0.3) + ')'; c.fillRect(r() * w, y, 6 + k * 34, 0.8 + k); } poly([[130, 128], [236, 128], [220, 146], [146, 146]], '#141d30'); c.fillStyle = '#e9edf4'; c.fillRect(160, 116, 50, 12); c.fillStyle = '#b63a2a'; c.fillRect(172, 100, 8, 17); c.fillRect(190, 100, 8, 17); },
    col: function (w, h) { c.fillStyle = lin(0, 0, 0, h, [[0, '#3f73a8'], [0.5, '#f0b070'], [1, '#c8763a']]); c.fillRect(0, 0, w, h); glow(w * 0.7, h * 0.4, 130, '255,230,170', 0.7); ell(w * 0.7, h * 0.4, 18, 18, '#fffbe2'); poly([[0, 150], [60, 92], [92, 92], [110, 128], [180, 118], [230, 156], [w, 150], [w, h], [0, h]], '#a5562e'); [[0, 160, '#d98d4c'], [1, 180, '#b9682f'], [2, 198, '#7d3f1c']].forEach(function (d) { c.beginPath(); c.moveTo(0, h); for (var x = 0; x <= w; x += 10) c.lineTo(x, d[1] + Math.sin(x / 88 + d[0] * 2) * 12); c.lineTo(w, h); c.fillStyle = d[2]; c.fill(); }); [[90, 190, 1], [520, 186, 0.8]].forEach(function (q) { c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); line([[0, 0], [0, -48]], '#213d22', 9); line([[0, -20], [-14, -22], [-14, -36]], '#213d22', 6); line([[0, -26], [13, -28], [13, -42]], '#213d22', 6); c.restore(); }); },
    ask: function (w, h) { c.fillStyle = lin(0, 0, 0, h, [[0, '#39315f'], [0.45, '#b85c7c'], [0.8, '#ffb27c'], [1, '#ffdca0']]); c.fillRect(0, 0, w, h); glow(w * 0.5, h * 0.72, 170, '255,215,150', 0.7); ell(w * 0.5, h * 0.72, 30, 30, '#fff1cf'); clouds(9, 8, w, 20, 100, '255,190,190'); c.beginPath(); c.moveTo(0, h); for (var x = 0; x <= w; x += 8) c.lineTo(x, 178 + Math.sin(x / 110) * 12); c.lineTo(w, h); c.fillStyle = '#23142a'; c.fill(); var r = seeded(6); function br(x, y, a, l, q, d) { var ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; line([[x, y], [ex, ey]], '#23142a', q); if (d) { br(ex, ey, a - 0.3 - r() * 0.4, l * 0.75, q * 0.66, d - 1); br(ex, ey, a + 0.3 + r() * 0.4, l * 0.75, q * 0.66, d - 1); } else ell(ex, ey, 6, 5, '#e98aa4'); } br(96, 188, -1.5, 30, 8, 5); [[w * 0.5 - 9, 0], [w * 0.5 + 9, 1]].forEach(function (q) { ell(q[0], 134, 6, 7, '#23142a'); poly([[q[0] - 8, 186], [q[0] - 7, 145], [q[0] + 7, 145], [q[0] + (q[1] ? 13 : 8), 186]], '#23142a'); }); },
    buyu: function (w, h) { c.fillStyle = lin(0, 0, 0, h, [[0, '#0b1b33'], [0.6, '#1f5460'], [1, '#67a37c']]); c.fillRect(0, 0, w, h); glow(w * 0.68, h * 0.24, 130, '180,255,220', 0.5); ell(w * 0.68, h * 0.24, 19, 19, '#f0fff2'); poly([[0, 170], [80, 80], [140, 140], [220, 60], [300, 150], [390, 96], [470, 160], [w, 110], [w, h], [0, h]], '#16353f'); c.fillStyle = '#0a1c26'; [[330, 70, 18], [356, 40, 22], [386, 62, 18], [410, 84, 14]].forEach(function (t) { c.fillRect(t[0], t[1], t[2], h - t[1]); poly([[t[0] - 4, t[1]], [t[0] + t[2] / 2, t[1] - 30], [t[0] + t[2] + 4, t[1]]], '#0a1c26'); }); c.fillRect(326, 110, 104, h); [[338, 88], [364, 62], [394, 84], [366, 126], [392, 130]].forEach(function (q) { c.fillStyle = '#ffd97a'; c.fillRect(q[0], q[1], 4, 7); glow(q[0] + 2, q[1] + 3, 12, '255,200,90', 0.6); }); var r = seeded(9); for (var i = 0; i < 26; i++) { var x = r() * w, s = 22 + r() * 34; poly([[x - s * 0.34, h], [x, h - s * 1.5], [x + s * 0.34, h]], '#07141b'); } for (i = 0; i < 40; i++) glow(r() * w, r() * h, 4 + r() * 6, '190,255,190', 0.6); }
  };
  S.cinema = function (scene, t, open, show) {
    var w = SC.w, h = SC.h;
    put('hall', 0, 0, W, H, function () { c.fillStyle = lin(0, 0, 0, H, [[0, '#150a10'], [1, '#050306']]); c.fillRect(0, 0, W, H); });
    c.save(); c.beginPath(); c.rect(SC.x, SC.y, w, h); c.clip(); c.drawImage(layer('sc-' + scene, w, h, function () { (SCENES[scene] || SCENES.sehir)(w, h); }), SC.x, SC.y, w, h); c.fillStyle = 'rgba(0,0,8,' + (0.5 - 0.3 * show) + ')'; c.fillRect(SC.x, SC.y, w, h);
    if (!calm) { var r = seeded(1 + Math.floor(t * 14)); for (var i = 0; i < 46; i++) { c.fillStyle = 'rgba(255,255,255,' + 0.11 * r() + ')'; c.fillRect(SC.x + r() * w, SC.y + r() * h, 1.2, 1.2); } if (r() < 0.3) { var sx = SC.x + r() * w; line([[sx, SC.y], [sx + 1, SC.y + h]], 'rgba(255,255,255,.09)', 0.6); } c.fillStyle = 'rgba(255,240,210,' + 0.03 * r() + ')'; c.fillRect(SC.x, SC.y, w, h); } c.restore();
    glow(W / 2, 120, 460, '170,190,255', 0.1);
    put('curtain', 0, 0, W, H, function () {
      c.strokeStyle = '#050306'; c.lineWidth = 7; c.strokeRect(SC.x - 3, SC.y - 3, w + 6, h + 6); c.strokeStyle = '#8b6a2e'; c.lineWidth = 1.4; c.strokeRect(SC.x - 7, SC.y - 7, w + 14, h + 14);
      [[0, SC.x - 8], [SC.x + w + 8, W]].forEach(function (q, s) { for (var x = q[0]; x < q[1]; x += 15) { c.fillStyle = lin(x, 0, x + 15, 0, [[0, '#3a0409'], [0.35, '#c21d2b'], [0.55, '#e2414b'], [0.8, '#7d0c17'], [1, '#2b0306']]); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 15, 0); c.lineTo(x + 15 + (s ? 3 : -3) * 0, 252); c.quadraticCurveTo(x + 7, 258, x, 252); c.closePath(); c.fill(); } c.fillStyle = lin(0, 170, 0, 260, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.7)']]); c.fillRect(q[0], 0, q[1] - q[0], 260); });
      for (var x = 0; x < W; x += 59) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 59, 0); c.lineTo(x + 59, 6); c.quadraticCurveTo(x + 29, 22, x, 6); c.closePath(); c.fillStyle = lin(0, 0, 0, 17, [[0, '#8d0f1c'], [1, '#d23440']]); c.fill(); c.strokeStyle = '#e5b95a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 6); c.quadraticCurveTo(x + 29, 22, x + 59, 6); c.stroke(); }
      // seyirciler ve koltuklar
      var r = seeded(31); [[250, 0.85, '#1c0b10'], [272, 1.05, '#0f060a']].forEach(function (row, n) { for (var x = -10 + n * 22; x < W + 20; x += 48 * row[1]) { rr(x - 19 * row[1], row[0], 38 * row[1], 60, 9); c.fillStyle = lin(0, row[0], 0, row[0] + 30, [[0, n ? '#5a1019' : '#3c0b12'], [1, row[2]]]); c.fill(); if (r() < 0.62) { ell(x, row[0] - 6, 9 * row[1], 10.5 * row[1], '#0a0508'); if (r() < 0.4) ell(x, row[0] - 15, 5, 4, '#0a0508'); c.beginPath(); c.arc(x, row[0] - 6, 9.4 * row[1], Math.PI * 1.15, Math.PI * 1.85); c.strokeStyle = 'rgba(190,205,255,.35)'; c.lineWidth = 1; c.stroke(); } } });
    });
    if (open < 1) { c.fillStyle = 'rgba(5,3,8,' + (1 - open) + ')'; c.fillRect(SC.x, SC.y, w, h); }
  };
  // Replik: satırlara bölünür, boşluklar altı çizili gösterilir. st: { s, i, gap: {k: 1}, wrong, blink }
  S.quote = function (st, t) {
    var fs = st.s.length > 44 ? 21 : 25, cw = width('m', fs, true, MONO), per = Math.floor((SC.w - 50) / cw), lines = [], from = 0, y0;
    st.s.split(' ').reduce(function (a, w, k, all) { if (a && a.length + 1 + w.length > per) { lines.push([from, a]); from += a.length + 1; a = w; } else a = k ? a + ' ' + w : w; if (k === all.length - 1) lines.push([from, a]); return a; }, '');
    y0 = SC.y + 92 - (lines.length - 1) * fs * 0.8; c.save(); c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = 7 * view;
    lines.forEach(function (l, n) { var x = W / 2 - l[1].length * cw / 2, y = y0 + n * fs * 1.65; for (var j = 0; j <= l[1].length; j++) { var k = l[0] + j, ch = st.s[k]; if (ch == null || j === l[1].length && k !== st.i) continue; var cx = x + (j + 0.5) * cw; if (k === st.i) { rr(cx - cw / 2, y - fs * 0.72, cw, fs * 1.4, 4); c.fillStyle = st.wrong ? 'rgba(220,38,38,.95)' : 'rgba(2,132,199,.95)'; c.fill(); } if (ch === ' ') { if (k === st.i) txt('␣', cx, y, fs * 0.8, '#fff', 'center', true, MONO); continue; } if (st.gap[k] && k >= st.i) { c.fillStyle = k === st.i ? '#fff' : '#fcd34d'; c.fillRect(cx - cw * 0.38, y + fs * 0.5, cw * 0.76, 2.2); if (k === st.i && Math.sin(t * 6) > 0) txt('?', cx, y, fs * 0.8, '#fff', 'center', true, MONO); } else txt(ch, cx, y, fs, k < st.i ? (st.gap[k] ? '#fcd34d' : '#86efac') : '#ffffff', 'center', true, MONO); } });
    c.restore();
  };
  S.caption = function (a, b, al) { c.save(); c.globalAlpha = al; c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(SC.x, SC.y + SC.h - 40, SC.w, 40); txt(a, W / 2, SC.y + SC.h - 25, 16, '#fde68a', 'center', true, 'Georgia, serif'); txt(b, W / 2, SC.y + SC.h - 9, 10.5, '#e2e8f0'); c.restore(); };

  // ================================================================== DEDEKTİF
  S.desk = function (t) {
    put('desk', 0, 0, W, H, function () {
      // mantar pano
      c.fillStyle = lin(0, 0, 0, 206, [[0, '#7a5230'], [1, '#5b3a20']]); c.fillRect(0, 0, W, 212); var r = seeded(77), i; c.fillStyle = lin(0, 8, 0, 200, [[0, '#c79a63'], [1, '#a87a48']]); c.fillRect(9, 8, W - 18, 194); for (i = 0; i < 4200; i++) { c.fillStyle = ['rgba(80,48,20,.32)', 'rgba(235,200,145,.32)', 'rgba(130,86,44,.35)'][i % 3]; ell(9 + r() * (W - 18), 8 + r() * 194, 0.5 + r() * 1.5, 0.4 + r(), c.fillStyle); }
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; c.strokeRect(9, 8, W - 18, 194);
      // masa
      c.fillStyle = lin(0, 208, 0, H, [[0, '#4a2c18'], [0.1, '#6e4425'], [1, '#2a170b']]); c.fillRect(0, 208, W, 92); for (i = 0; i < 46; i++) { var y = 212 + r() * 88; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 9, W * 0.6, y + (r() - 0.5) * 9, W, y + (r() - 0.5) * 6); c.strokeStyle = 'rgba(25,12,4,' + (0.12 + r() * 0.25) + ')'; c.lineWidth = 0.6 + r() * 1.3; c.stroke(); }
      // büyüteç, kahve, dosyalar
      c.save(); c.translate(70, 258); c.rotate(0.6); c.fillStyle = 'rgba(0,0,0,.35)'; rr(27, -2, 46, 11, 4); c.fill(); rr(26, -5, 46, 10, 4); c.fillStyle = lin(0, -5, 0, 5, [[0, '#5b3a22'], [1, '#1d1009']]); c.fill(); ell(0, 0, 27, 27, 'rgba(200,225,240,.25)'); ell(0, 0, 27, 27); c.strokeStyle = '#c9a24b'; c.lineWidth = 5; c.stroke(); ell(-8, -9, 9, 5, 'rgba(255,255,255,.4)', -0.7); c.restore();
      shade(884, 268, 40, 18, 0.5); ell(880, 260, 26, 20, '#f1ead9'); ell(880, 258, 22, 16.6, '#d8cdb4'); ell(880, 258, 20, 14.6, rad(876, 254, 2, 22, [[0, '#7a4a26'], [1, '#2a1308']])); c.beginPath(); c.arc(908, 262, 9, -1.4, 1.5); c.strokeStyle = '#f1ead9'; c.lineWidth = 4.5; c.stroke();
      c.fillStyle = rad(W / 2, 120, 150, 560, [[0, 'rgba(255,225,160,.16)'], [0.5, 'rgba(0,0,0,.08)'], [1, 'rgba(0,0,8,.72)']]); c.fillRect(0, 0, W, H);
    });
    if (!calm) for (var i = 0; i < 3; i++) { var a = (t * 0.35 + i / 3) % 1; c.globalAlpha = (1 - a) * 0.22; ell(880 + Math.sin(t + i * 2) * 5, 246 - a * 40, 5 + a * 9, 7 + a * 8, '#fff'); c.globalAlpha = 1; }
  };
  // Şüpheli fotoğrafı. s: { ad, sac, uzun, gozluk, sapka, biyik, atki, look }; st: 0 olağan, 1 elendi, 2 suçlu, 3 seçili
  var SAC = { siyah: '#1a1518', sarı: '#dcb04e', kızıl: '#b3441c', kır: '#b9bcc4' }, ATKI = { kırmızı: '#d42a35', yeşil: '#2f9e57', mavi: '#2f6bd8' };
  S.suspect = function (s, x, y, k, rot, st, n) {
    var w = 104, h = 142; c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); c.save(); c.shadowColor = st >= 2 ? 'rgba(255,80,60,.9)' : 'rgba(0,0,0,.6)'; c.shadowBlur = (st >= 2 ? 16 : 7) * view; c.shadowOffsetY = 3 * view; c.fillStyle = '#f7f3e8'; c.fillRect(-w / 2, 0, w, h); c.restore();
    c.save(); c.beginPath(); c.rect(-w / 2 + 6, 7, w - 12, 100); c.clip(); c.fillStyle = lin(0, 7, 0, 107, [[0, '#8fa0ab'], [1, '#4b5b68']]); c.fillRect(-w / 2, 0, w, 110); for (var i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-w / 2, 16 + i * 17, w, 0.8); }
    var sk = SKIN[s.look % 4], hc = SAC[s.sac], hl = mixCol(hc, '#ffffff', 0.28), cy = 58; if (s.uzun) { c.beginPath(); c.moveTo(-24, cy - 8); c.quadraticCurveTo(-32, cy + 26, -26, cy + 42); c.lineTo(26, cy + 42); c.quadraticCurveTo(32, cy + 26, 24, cy - 8); c.closePath(); c.fillStyle = lin(-28, 0, 28, 0, [[0, hl], [0.4, hc], [1, mixCol(hc, '#000000', 0.4)]]); c.fill(); }
    c.beginPath(); c.moveTo(-46, 112); c.quadraticCurveTo(-42, cy + 32, -12, cy + 28); c.lineTo(12, cy + 28); c.quadraticCurveTo(42, cy + 32, 46, 112); c.closePath(); c.fillStyle = lin(-40, 0, 40, 0, [[0, ['#5a6b86', '#7a5a4a', '#4f6b57', '#6a5578'][s.look % 4]], [1, '#1c2230']]); c.fill(); c.fillStyle = sk[1]; c.fillRect(-8, cy + 15, 16, 17);
    if (s.atki) { rr(-19, cy + 21, 38, 12, 6); c.fillStyle = lin(0, cy + 21, 0, cy + 33, [[0, mixCol(ATKI[s.atki], '#ffffff', 0.25)], [1, mixCol(ATKI[s.atki], '#000000', 0.35)]]); c.fill(); rr(5, cy + 28, 12, 26, 3); c.fill(); for (i = 0; i < 3; i++) line([[6, cy + 35 + i * 6], [16, cy + 35 + i * 6]], 'rgba(255,255,255,.35)', 1.4); }
    c.beginPath(); c.moveTo(-20, cy - 10); c.bezierCurveTo(-22, cy + 10, -14, cy + 24, 0, cy + 25); c.bezierCurveTo(14, cy + 24, 22, cy + 10, 20, cy - 10); c.bezierCurveTo(18, cy - 32, -18, cy - 32, -20, cy - 10); c.closePath(); c.fillStyle = rad(-7, cy - 8, 4, 38, [[0, mixCol(sk[0], '#ffffff', 0.22)], [0.55, sk[0]], [1, sk[1]]]); c.fill(); ell(-20.6, cy, 3.4, 5.6, sk[1]); ell(20.6, cy, 3.4, 5.6, sk[1]);
    [-8.4, 8.4].forEach(function (q) { ell(q, cy - 2, 4.6, 2.9, '#fdfcf8'); ell(q, cy - 2, 2.3, 2.5, ['#5b3a1e', '#3d6b4a', '#37618e', '#2a1c12'][s.look % 4]); ell(q, cy - 2, 1.1, 1.2, '#0a0706'); ell(q + 0.9, cy - 3, 0.7, 0.7, '#fff'); line([[q - 5, cy - 3.6], [q, cy - 5.2], [q + 5, cy - 3.8]], 'rgba(60,30,18,.65)', 0.9); line([[q - 5.6, cy - 9.4], [q, cy - 11.4], [q + 5.6, cy - 9.6]], s.sac === 'sarı' ? '#9c7a34' : mixCol(hc, '#000000', 0.15), 2); });
    line([[0.6, cy - 1], [2.8, cy + 7], [-1.4, cy + 7.6]], 'rgba(120,62,38,.55)', 1.1); c.beginPath(); c.moveTo(-6, cy + 14); c.quadraticCurveTo(0, cy + 12, 6, cy + 14); c.quadraticCurveTo(0, cy + 18.4, -6, cy + 14); c.fillStyle = s.uzun ? '#b9434e' : '#a8604e'; c.fill();
    if (s.biyik) { c.beginPath(); c.moveTo(0, cy + 9.4); c.bezierCurveTo(-5, cy + 7.6, -10, cy + 10, -12.6, cy + 13.6); c.quadraticCurveTo(-5, cy + 14, 0, cy + 12); c.quadraticCurveTo(5, cy + 14, 12.6, cy + 13.6); c.bezierCurveTo(10, cy + 10, 5, cy + 7.6, 0, cy + 9.4); c.fillStyle = mixCol(hc, '#000000', 0.12); c.fill(); }
    c.beginPath(); c.moveTo(-21, cy - 4); c.bezierCurveTo(-26, cy - 36, 26, cy - 37, 21, cy - 4); c.quadraticCurveTo(18, cy - 15, 10, cy - 18); c.quadraticCurveTo(-4, cy - 13, -15, cy - 17); c.quadraticCurveTo(-19, cy - 11, -21, cy - 4); c.fillStyle = lin(-20, cy - 32, 20, cy, [[0, hl], [0.5, hc], [1, mixCol(hc, '#000000', 0.35)]]); c.fill();
    if (s.sapka) { ell(0, cy - 19, 33, 6, lin(-30, 0, 30, 0, [[0, '#8b7355'], [0.5, '#5e4a33'], [1, '#2c2014']])); c.beginPath(); c.moveTo(-20, cy - 20); c.quadraticCurveTo(-19, cy - 43, -7, cy - 41); c.quadraticCurveTo(0, cy - 37, 7, cy - 41); c.quadraticCurveTo(19, cy - 43, 20, cy - 20); c.closePath(); c.fillStyle = lin(-20, 0, 20, 0, [[0, '#9a8162'], [0.5, '#6b553b'], [1, '#33261a']]); c.fill(); c.fillStyle = '#1d1510'; c.fillRect(-20, cy - 25, 40, 5); }
    if (s.gozluk) { c.strokeStyle = '#14161c'; c.lineWidth = 1.9; [-8.6, 8.6].forEach(function (q) { c.strokeStyle = '#14161c'; c.lineWidth = 1.9; rr(q - 7.2, cy - 7.4, 14.4, 11.4, 4.6); c.fillStyle = 'rgba(200,230,250,.2)'; c.fill(); c.stroke(); line([[q - 4, cy + 1], [q + 1, cy - 5]], 'rgba(255,255,255,.55)', 1); }); line([[-1.4, cy - 3], [1.4, cy - 3]], '#14161c', 1.9); }
    c.fillStyle = 'rgba(255,240,200,.09)'; c.fillRect(-w / 2, 0, w, 110); c.restore();
    fitTxt(s.ad, 0, 120, 14, '#1c1917', 'center', true, w - 10); txt('Şüpheli ' + (n + 1), 0, 133.5, 8.5, '#78716c');
    ell(1.5, 3, 4.6, 4.6, 'rgba(0,0,0,.35)'); ell(0, 0, 4.6, 4.6, rad(-1.5, -1.6, 0.4, 5.5, [[0, '#ffb3ab'], [0.4, '#e02f2f'], [1, '#7c0d12']]));
    if (st === 1) { line([[-40, 16], [40, 98]], 'rgba(190,20,30,.85)', 5); line([[40, 16], [-40, 98]], 'rgba(190,20,30,.85)', 5); } if (st === 2) { c.save(); c.translate(0, 60); c.rotate(-0.25); rr(-44, -13, 88, 26, 4); c.strokeStyle = '#c1121f'; c.lineWidth = 3; c.stroke(); txt('SUÇLU', 0, 1, 19, '#c1121f', 'center', true); c.restore(); }
    c.restore();
  };
  S.string = function (p) { p.forEach(function (q, i) { if (!i) return; var a = p[i - 1]; c.beginPath(); c.moveTo(a[0], a[1] + 1.4); c.quadraticCurveTo((a[0] + q[0]) / 2, Math.max(a[1], q[1]) + 9, q[0], q[1] + 1.4); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.7; c.stroke(); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + q[0]) / 2, Math.max(a[1], q[1]) + 7, q[0], q[1]); c.strokeStyle = '#c81e2c'; c.lineWidth = 1.3; c.stroke(); }); };
  // İpucu kâğıdı: daktilo yazısı; en çok iki satır
  S.note = function (head, st, t) {
    var x = 134, y = 210, w = 676, h = 84; c.save(); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 10 * view; c.shadowOffsetY = 3 * view; c.fillStyle = lin(0, y, 0, y + h, [[0, '#fbf5e2'], [1, '#e2d5b2']]); c.fillRect(x, y, w, h); c.restore(); for (var i = 0; i < 3; i++) line([[x + 12, y + 41 + i * 20], [x + w - 12, y + 41 + i * 20]], 'rgba(120,150,190,.28)', 0.7); line([[x + 34, y], [x + 34, y + h]], 'rgba(210,80,80,.35)', 0.8);
    txt(head, x + 42, y + 12, 11, '#7c2d12', 'left', true); var fs = 18, F = '"Courier New", "DejaVu Sans Mono", monospace', cw = width('m', fs, true, F), per = Math.floor((w - 60) / cw), lines = [], from = 0;
    st.s.split(' ').reduce(function (a, q, k, all) { if (a && a.length + 1 + q.length > per) { lines.push([from, a]); from += a.length + 1; a = q; } else a = k ? a + ' ' + q : q; if (k === all.length - 1) lines.push([from, a]); return a; }, '');
    lines.forEach(function (l, n) { for (var j = 0; j <= l[1].length; j++) { var k = l[0] + j, ch = st.s[k], cx = x + 42 + (j + 0.5) * cw, cy = y + 33 + n * 26; if (ch == null || j === l[1].length && k !== st.i) continue; if (k === st.i) { rr(cx - cw / 2, cy - 11, cw, 22, 3); c.fillStyle = st.wrong ? '#dc2626' : '#0369a1'; c.fill(); if (ch === ' ') ch = '␣'; } txt(ch, cx, cy, fs, k === st.i ? '#fff' : k < st.i ? '#15803d' : '#292524', 'center', true, F); } });
  };
})();
