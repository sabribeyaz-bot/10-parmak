// 10 Parmak — HD çizimler: manzara, gece göğü, yol, stadyum, arabalar, koşucular, balonlar, tuşlar, parçacıklar ve piyano.
// Hepsi kodla, ekranın gerçek çözünürlüğünde çizilir; resim dosyası ve internet gerekmez.
// Değişmeyen her şey bir kez çizilip saklanır (layer), kare başına yalnızca kopyalanır.
// Oyun kuralları oyunlar.js, agyaris.js ve piyano.js içindedir.
(function () {
  'use strict';
  var APP = window.APP, W = 944, H = 300, GROUND = H - 14, LW = 1024; // LW: yana kayan katmanların tekrar genişliği
  var FONT = '"Segoe UI", "DejaVu Sans", Verdana, Tahoma, sans-serif', TAU = Math.PI * 2;
  var ctx, view = 1, calm = false, store = {}, stored = 0;

  function dark() { return document.body.classList.contains('dark'); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function now() { return calm ? 0 : performance.now() / 1000; }
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function rgba(c, a) { var h = typeof c === 'string' ? hex(c) : c; return 'rgba(' + (h[0] | 0) + ',' + (h[1] | 0) + ',' + (h[2] | 0) + ',' + a + ')'; }
  function blend(a, b, t) { a = typeof a === 'string' ? hex(a) : a; b = typeof b === 'string' ? hex(b) : b; return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function tint(a, b, t) { return rgba(blend(a, b, t), 1); }
  // Her açılışta aynı manzara çıksın diye tohumlu rastgele sayı
  function seeded(s) { return function () { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  // Saklanan katman: w x h sahne birimi; paint(c) sahne birimiyle çizer
  function layer(key, w, h, paint, k) {
    key += dark() ? '|d' : '|l'; var s = store[key]; if (s) return s;
    if (++stored > 900) { store = {}; stored = 0; } // çok uzun oyunlarda bellek dolmasın
    s = canvas(w * view * (k || 1), h * view * (k || 1)); s.w = w; s.h = h;
    var c = s.getContext('2d'); c.scale(s.width / w, s.height / h); c.imageSmoothingQuality = 'high'; paint(c, s); store[key] = s; return s;
  }
  function put(s, x, y) { ctx.drawImage(s, x, y, s.w, s.h); }
  // Yana sonsuz tekrarlanan katman
  function strip(s, scroll, y) { var x = -(((scroll % s.w) + s.w) % s.w); for (; x < W; x += s.w) ctx.drawImage(s, Math.round(x * view) / view, y, s.w + 0.6, s.h); }
  function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rad(c, x, y, r0, r1, st, fx, fy) { var g = c.createRadialGradient(fx == null ? x : fx, fy == null ? y : fy, r0, x, y, r1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function label(c, s, x, y, size, color, align, weight, font) { c.font = (weight || 'bold') + ' ' + size + 'px ' + (font || FONT); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }

  // ------------------------------------------------------------------ doku: kenarları birleşen gürültü
  var N = 512, big = null, fine = null, rock = null; // büyük leke, ince pürüz, keskin sırtlı kaya
  function noise(cells, octaves, seed, sharp) {
    var R = seeded(seed), out = new Float32Array(N * N), amp = 1, sum = 0;
    for (var o = 0; o < octaves; o++, cells *= 2, amp *= 0.5) {
      var g = new Float32Array(cells * cells), step = cells / N, i; sum += amp; for (i = 0; i < g.length; i++) g[i] = R();
      for (var y = 0; y < N; y++) {
        var fy = y * step, y0 = fy | 0, ty = fy - y0, r0 = y0 * cells, r1 = (y0 + 1) % cells * cells; ty = ty * ty * (3 - 2 * ty);
        for (var x = 0; x < N; x++) {
          var f = x * step, x0 = f | 0, x1 = (x0 + 1) % cells, tx = f - x0; tx = tx * tx * (3 - 2 * tx);
          var a = g[r0 + x0] + (g[r0 + x1] - g[r0 + x0]) * tx, b = g[r1 + x0] + (g[r1 + x1] - g[r1 + x0]) * tx; var v = a + (b - a) * ty; if (sharp) { v = 1 - Math.abs(v * 2 - 1); v *= v; } out[y * N + x] += v * amp;
        }
      }
    }
    for (var k = 0; k < out.length; k++) out[k] /= sum; return out;
  }
  function prepare() { if (!big) { big = noise(4, 6, 77); fine = noise(64, 3, 991); rock = noise(5, 6, 1234, true); } }
  function at(t, x, y) { // ara değerli okuma
    var xf = Math.floor(x), yf = Math.floor(y), tx = x - xf, ty = y - yf, x0 = xf & 511, y0 = (yf & 511) * N, x1 = (x0 + 1) & 511, y1 = ((yf + 1) & 511) * N;
    var a = t[y0 + x0] + (t[y0 + x1] - t[y0 + x0]) * tx, b = t[y1 + x0] + (t[y1 + x1] - t[y1 + x0]) * tx; return a + (b - a) * ty;
  }
  function pixels(c, x, y, w, h, k, fn) { // fn(x, y, out) sahne biriminde renk verir; k: birim başına piksel
    var t = canvas(w * k, h * k), g = t.getContext('2d'), im = g.createImageData(t.width, t.height), d = im.data, o = [0, 0, 0, 0], i = 0;
    for (var py = 0; py < t.height; py++) for (var px = 0; px < t.width; px++, i += 4) { o[3] = 0; fn(px / t.width * w, py / t.height * h, o); if (o[3] > 0) { d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = o[3] * 255; } }
    g.putImageData(im, 0, 0); c.drawImage(t, x, y, w, h);
  }

  // ------------------------------------------------------------------ doğa
  function tone() {
    return dark() ? { sky: [[0, '#0a1430'], [0.38, '#24386b'], [0.62, '#69588d'], [0.8, '#d5836d'], [1, '#f2b67a']], haze: [150, 104, 122], lit: [236, 160, 132], shade: [46, 48, 84], snow: [255, 206, 186], snowSh: [104, 100, 146], wood: ['#101c2c', '#1f3440', '#42525a'], cloud: [[92, 82, 122], [255, 190, 158]], sun: '#ffd2a0', grass: ['#18291f', '#3f5a35', '#7f8450'] }
      : { sky: [[0, '#2268b8'], [0.35, '#5a9fdc'], [0.65, '#a5d0ee'], [0.82, '#e3eff2'], [1, '#fff0d6']], haze: [186, 209, 228], lit: [208, 192, 168], shade: [84, 104, 134], snow: [255, 253, 247], snowSh: [150, 176, 212], wood: ['#10301f', '#2a5a31', '#7ba04a'], cloud: [[150, 172, 202], [255, 254, 250]], sun: '#fff6d8', grass: ['#24501f', '#4c8a30', '#a3c65a'] };
  }
  // Sıradağ: sırt çizgisi, soldan vuran ışık, kar ve uzaklık pusu. LW genişliğinde kenarları birleşir.
  function range(c, o) {
    var T = tone(), k = Math.min(view, 2), ridge = [], x;
    for (x = 0; x <= LW; x++) { var u = x / LW * N, r = at(rock, u * o.f, o.seed), m = at(big, u * o.f, o.seed + 200); ridge.push(o.h - o.amp * clamp(0.12 + (r * 0.62 + m * 0.62) * smooth(0.12, 0.62, m), 0, 1)); }
    var ht = function (x, y) { var u = x / LW * N; return at(rock, u * 3 + Math.sin(y * 0.05) * 5, y * 0.62 + o.seed) * 1.5 + at(rock, u * 7, y * 1.7 + 60) * 0.42 + at(fine, u * 3, y * 1.5) * 0.1; };
    pixels(c, 0, 0, LW, o.h, k, function (x, y, p) {
      var i = x | 0, top = mix(ridge[i], ridge[i + 1], x - i), a = (y - top) * k + 0.5; if (a <= 0) return;
      var s = ht(x + 0.9, y) - ht(x - 0.9, y) + (ht(x, y + 0.9) - ht(x, y - 0.9)) * 0.5, l = smooth(0.12, 0.88, 0.5 + s * 2.4 + (ridge[Math.min(LW, i + 9)] - ridge[Math.max(0, i - 9)]) * 0.016), dep = y - top;
      var sn = o.snow ? smooth(0, 9, o.snow - y + (at(rock, x / LW * N * 5, y * 1.2) - 0.45) * 52 - Math.abs(s) * 26) : 0;
      var hz = clamp(o.haze + (1 - o.haze) * Math.pow(y / o.h, 2.4) * 0.8, 0, 1), f = 0.84 + at(fine, x * 1.9, y * 1.9) * 0.32;
      for (var j = 0; j < 3; j++) p[j] = mix(mix(mix(T.shade[j], T.lit[j], l) * f, mix(T.snowSh[j], T.snow[j], l), sn), T.haze[j], hz);
      p[3] = Math.min(1, a) * (dep > 0 ? 1 : a);
    });
  }
  function rangeLayer(name, o) { return layer('range-' + name, LW, o.h, function (c) { range(c, o); }); }
  // Çam ve yaprak döken ağaç: yüzlerce küçük dal, ışık sol üstten
  function pine(c, x, y, h, R, hz) {
    var T = tone(), w = h * 0.5, hazeC = T.haze;
    c.fillStyle = tint(tint2(T.wood[0]), hazeC, hz); c.fillRect(x - h * 0.02, y - h * 0.1, h * 0.04, h * 0.1);
    for (var i = 0, n = Math.max(7, h / 5 | 0); i < n; i++) {
      var t = i / (n - 1), yy = y - h * 0.06 - (1 - t) * 0 - h * 0.94 * (1 - t) * 1, ww = w * (0.06 + t * 0.94) / 2, dh = h / n * 1.7;
      yy = y - h + h * 0.92 * t;
      [[1, 0], [-1, 1]].forEach(function (s) { // sağ yan gölge, sol yan ışık
        c.fillStyle = tint(blend(T.wood[s[1]], T.wood[2], s[1] ? R() * 0.45 : R() * 0.12), hazeC, hz); c.beginPath(); c.moveTo(x, yy - dh * 0.75);
        c.quadraticCurveTo(x + s[0] * ww * 0.4, yy + dh * 0.05, x + s[0] * ww * (0.86 + R() * 0.3), yy + dh * (0.32 + R() * 0.2)); c.quadraticCurveTo(x + s[0] * ww * 0.5, yy + dh * 0.3, x, yy + dh * 0.42); c.fill();
      });
    }
  }
  function tint2(h) { return hex(h); }
  function oak(c, x, y, h, R, hue) {
    var T = tone(), g = hue || T.wood, r = h * 0.36, cy = y - h * 0.62, i;
    c.strokeStyle = dark() ? '#1a1418' : '#4b3523'; c.lineCap = 'round';
    [[0, -0.45, 0.07], [-0.16, -0.6, 0.035], [0.17, -0.62, 0.035]].forEach(function (b) { c.lineWidth = h * b[2]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.25, x + h * b[0], y + h * b[1]); c.stroke(); });
    var blobs = []; for (i = 0; i < 11; i++) { var a = R() * TAU, d = Math.sqrt(R()) * r * 0.78; blobs.push([x + Math.cos(a) * d * 1.12, cy + Math.sin(a) * d * 0.82, r * (0.34 + R() * 0.24)]); }
    blobs.sort(function (p, q) { return q[1] - p[1]; });
    blobs.forEach(function (b) {
      for (var j = 0; j < 95; j++) {
        var a = R() * TAU, d = Math.sqrt(R()) * b[2], lx = b[0] + Math.cos(a) * d, ly = b[1] + Math.sin(a) * d, l = clamp(0.5 - ((lx - b[0]) * 0.5 + (ly - b[1])) / b[2] * 0.42 - (ly - cy) / r * 0.26 + (R() - 0.5) * 0.34, 0, 1);
        if (j < 24) l *= 0.25;
        c.fillStyle = l < 0.5 ? tint(g[0], g[1], l * 2) : tint(g[1], g[2], (l - 0.5) * 2); c.beginPath(); c.ellipse(lx, ly, h * (0.012 + R() * 0.016), h * (0.008 + R() * 0.01), R() * 3, 0, TAU); c.fill();
      }
    });
  }
  function wrapX(fn, x) { fn(x); if (x > LW - 90) fn(x - LW); if (x < 90) fn(x + LW); }
  function forest(name, h, base, amp, th, n, hz, seed) { // ağaçlı tepe
    return layer('forest-' + name, LW, h, function (c) {
      var T = tone(), R = seeded(seed), y = function (x) { return base - amp * (at(big, x / LW * N, seed) * 1.6 - 0.3); }, x, list = [];
      c.fillStyle = lin(c, 0, base - amp, 0, h, [[0, tint(T.wood[1], T.haze, hz)], [1, tint(T.wood[0], T.haze, hz * 0.8)]]); c.beginPath(); c.moveTo(0, h); for (x = 0; x <= LW; x += 4) c.lineTo(x, y(x)); c.lineTo(LW, h); c.fill();
      for (var i = 0; i < n; i++) { x = R() * LW; var d = R(); list.push([x, y(x) + d * (h - base + amp * 0.5), th * (0.65 + d * 0.5) * (0.8 + R() * 0.4), d]); }
      list.sort(function (a, b) { return a[1] - b[1]; });
      list.forEach(function (t) { var s = R() * 1e6 | 0; wrapX(function (x) { pine(c, x, t[1], t[2], seeded(s + 1), hz * (1.05 - t[3] * 0.35)); }, t[0]); });
    });
  }
  function grass(c, w, y, h, R, blades) { // çayır: zemin dokusu, ot yaprakları, çiçekler
    var T = tone(); pixels(c, 0, y, w, h, Math.min(view, 2), function (x, yy, p) { var v = at(fine, x / LW * N * 2, yy * 5) * 0.7 + at(big, x / LW * N * 2, yy * 3) * 0.5, a = hex(T.grass[0]), b = hex(T.grass[1]); v = clamp(v - 0.1, 0, 1); for (var j = 0; j < 3; j++) p[j] = mix(a[j], b[j], v) * (1.06 - 0.35 * yy / h); p[3] = 1; });
    c.lineCap = 'round';
    for (var i = 0; i < blades; i++) {
      var x = R() * w, d = R(), by = y + d * h * 0.92, bh = (3 + R() * 6) * (0.6 + d * 0.7), l = R(); c.strokeStyle = l < 0.35 ? T.grass[0] : tint(T.grass[1], T.grass[2], R()); c.lineWidth = 0.55 + d * 0.5; c.globalAlpha = 0.85;
      c.beginPath(); c.moveTo(x, by + 1); c.quadraticCurveTo(x, by - bh * 0.6, x + (R() - 0.4) * 5, by - bh); c.stroke();
    }
    for (i = 0; i < blades / 26; i++) { c.globalAlpha = 1; c.fillStyle = ['#fff7e8', '#ffd84d', '#f0719b', '#b79bf5'][R() * 4 | 0]; c.beginPath(); c.arc(R() * w, y + R() * h * 0.8 - 1, 0.7 + R() * 0.8, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
  // Kabarık bulut: gürültüden yoğunluk, güneşe bakan yanı aydınlık
  function cloud(i) {
    return layer('cloud' + i, 250, 110, function (c) {
      prepare(); var T = tone(), R = seeded(40 + i * 31), b = [], j; for (j = 0; j < 7; j++) { var t = (j + 0.5) / 7; b.push([38 + t * 174, 78 - Math.sin(t * Math.PI) * (20 + R() * 26), 20 + Math.sin(t * Math.PI) * (16 + R() * 15)]); }
      var den = function (x, y) { var d = 0; for (var q = 0; q < 7; q++) { var dx = (x - b[q][0]) / b[q][2], dy = (y - b[q][1]) / b[q][2]; if (y > b[q][1]) dy *= 1.9; d = Math.max(d, 1 - Math.sqrt(dx * dx + dy * dy)); } return d + (at(big, x * 1.6 + i * 130, y * 1.6 + i * 57) - 0.5) * 1.05 + (at(fine, x * 0.7, y * 0.7) - 0.5) * 0.18; };
      pixels(c, 0, 0, 250, 110, Math.min(view, 1.5), function (x, y, p) {
        var e = Math.min(1, x / 14, (250 - x) / 14, y / 10, (110 - y) / 10), d = den(x, y) * e; if (d < 0.1) return;
        var l = clamp(0.62 - (den(x + 5, y - 8) - d) * 1.5 - (y - 55) / 150, 0, 1); for (var q = 0; q < 3; q++) p[q] = mix(T.cloud[0][q], T.cloud[1][q], l); p[3] = smooth(0.1, 0.46, d) * 0.97;
      });
    });
  }
  function clouds(list, speed) { var t = now(); list.forEach(function (o) { var s = o[2], x = (o[0] + t * speed * s) % (W + 270 * s) - 260 * s; ctx.globalAlpha = o[3]; ctx.drawImage(cloud(o[4]), x, o[1], 250 * s, 110 * s); }); ctx.globalAlpha = 1; }

  function heavens(c, h) { // gökyüzü, güneş, ince tül bulutlar
    var T = tone(), sx = 700, sy = h * 0.66; c.fillStyle = lin(c, 0, 0, 0, h, T.sky); c.fillRect(0, 0, W, H);
    if (dark()) { var R = seeded(5); for (var i = 0; i < 160; i++) { var y = R() * h * 0.5; c.fillStyle = 'rgba(255,255,255,' + (0.7 - y / h) * R() + ')'; c.beginPath(); c.arc(R() * W, y, 0.3 + R() * 0.6, 0, TAU); c.fill(); } }
    pixels(c, 0, 0, W, h, 1, function (x, y, p) { var v = at(big, x * 0.35 + y * 0.25, y * 2.2 + 200); p[0] = p[1] = p[2] = 255; if (dark()) { p[1] = 186; p[2] = 176; } p[3] = smooth(0.5, 0.86, v) * 0.6 * (1 - y / h * 0.4); });
    c.fillStyle = rad(c, sx, sy, 0, 330, [[0, rgba(T.sun, 0.95)], [0.07, rgba(T.sun, 0.62)], [0.3, rgba(T.sun, 0.22)], [1, rgba(T.sun, 0)]]); c.fillRect(0, 0, W, H);
    c.fillStyle = dark() ? '#fff0d8' : '#fffdf2'; c.beginPath(); c.arc(sx, sy, 10, 0, TAU); c.fill();
  }
  // Ortak arka plan: dağlar, göl ve çayır
  function sky() {
    prepare();
    put(layer('sky', W, H, function (c, s) {
      var keep = ctx, L = 236, R = seeded(12); heavens(c, L); ctx = c;
      strip(rangeLayer('far', { h: 120, amp: 88, f: 1, seed: 30, snow: 58, haze: 0.5 }), 120, L - 120);
      strip(rangeLayer('mid', { h: 104, amp: 94, f: 2, seed: 210, snow: 42, haze: 0.16 }), 500, L - 104);
      strip(forest('far', 46, 32, 22, 15, 1250, 0.34, 61), 300, L - 44);
      ctx = keep;
      // göldeki yansıma: üst yarının ters çevrilmiş, dalgalı ve koyulaşan kopyası
      var k = s.height / H, wh = 40; c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      for (var y = 0; y < wh * k; y++) { var sy = Math.round(L * k - 1 - y * 2.3), amp = (0.4 + y / (wh * k) * 3) * k; c.drawImage(s, 0, Math.max(0, sy), s.width, 1, Math.sin(y * 0.9 / k * 2.2) * amp + Math.sin(y * 0.37) * amp * 0.5 - 4 * k, Math.round(L * k) + y, s.width + 8 * k, 1); }
      c.restore();
      c.fillStyle = lin(c, 0, L, 0, L + wh, dark() ? [[0, 'rgba(20,24,56,.1)'], [1, 'rgba(12,18,44,.62)']] : [[0, 'rgba(20,74,120,.12)'], [1, 'rgba(10,64,104,.6)']]); c.fillRect(0, L, W, wh);
      c.fillStyle = 'rgba(255,255,255,.4)'; for (var i = 0; i < 90; i++) { var yy = L + 1 + Math.pow(R(), 1.6) * 30; c.globalAlpha = R() * 0.55; c.fillRect(R() * W, yy, 4 + R() * 26, 0.5); } c.globalAlpha = 1;
      grass(c, W, 270, 30, R, 1500);
      for (i = 0; i < 9; i++) { var tx = i < 5 ? R() * 120 : W - R() * 130; pine(c, tx, 274 + R() * 8, 34 + R() * 26, R, 0.04); }
    }), 0, 0);
  }
  // Uzakta ağır ağır süzülen bulutlar
  function drawClouds() { clouds([[60, 26, 0.75, 0.9, 0], [560, 10, 0.95, 0.95, 1], [900, 70, 0.6, 0.85, 2], [330, 96, 0.45, 0.75, 1], [1090, 118, 0.4, 0.7, 0]], 7); }
  function drawGround() { // yosunlu taş set
    put(layer('ledge', W, 22, function (c) {
      var R = seeded(3), x = -8, n = dark() ? 0.55 : 1;
      pixels(c, 0, 9, W, 13, view, function (x, y, p) { var v = (0.62 + at(fine, x * 2, y * 2) * 0.5) * n * (1.1 - y / 24); p[0] = 104 * v; p[1] = 100 * v; p[2] = 96 * v; p[3] = 1; });
      while (x < W) { var w = 34 + R() * 38; c.save(); rr(c, x + 1, 8.6, w - 2, 15, 2.5); c.clip(); var v = 0.85 + R() * 0.3;
        c.fillStyle = lin(c, 0, 8, 0, 22, [[0, rgba([222 * v * n, 214 * v * n, 200 * v * n], 0.85)], [0.18, rgba([176 * v * n, 170 * v * n, 160 * v * n], 0.72)], [1, rgba([88 * n, 88 * n, 90 * n], 0.6)]]); c.fillRect(x, 8, w, 16); c.restore(); x += w; }
      var T = tone(); c.lineCap = 'round'; for (var i = 0; i < 520; i++) { var g = R() * W; if (at(big, g, 40) < 0.47) continue; c.strokeStyle = tint(T.grass[0], T.grass[2], R()); c.lineWidth = 0.8; c.beginPath(); c.moveTo(g, 10.5); c.quadraticCurveTo(g, 7, g + (R() - 0.5) * 5, 8 - R() * 7); c.stroke(); }
    }), 0, GROUND - 8);
  }

  // ------------------------------------------------------------------ gece göğü (Harf avı)
  function night() {
    prepare();
    put(layer('night', W, H, function (c) {
      var R = seeded(9), i, x, y; c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#040817'], [0.5, '#0d1b40'], [0.82, '#1d3a63'], [1, '#2f5b78']]); c.fillRect(0, 0, W, H);
      pixels(c, 0, 0, W, 260, 1, function (x, y, p) { // samanyolu
        var d = (y - 40 - x * 0.16) / 62, v = at(big, x * 0.9, y * 0.9 + 80), f = at(big, x * 2.1 + 90, y * 2.1), a = Math.exp(-d * d) * smooth(0.28, 0.8, v) * (1 - smooth(0.5, 0.72, f) * 0.7); p[0] = 172 + v * 60; p[1] = 164 + v * 30; p[2] = 226; p[3] = a * 0.62;
      });
      for (i = 0; i < 1100; i++) { x = R() * W; y = R() * 225; var m = Math.pow(R(), 14), r = 0.25 + m * 1.1; c.fillStyle = 'rgba(' + ['255,255,255', '190,214,255', '255,226,190'][R() * 3 | 0] + ',' + (0.25 + R() * 0.7) + ')'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (m > 0.6) { c.fillStyle = rad(c, x, y, 0, r * 6, [[0, 'rgba(200,220,255,.4)'], [1, 'rgba(200,220,255,0)']]); c.fillRect(x - 9, y - 9, 18, 18); } }
      // ay: kraterli, bir yanı gölgede
      var mx = 838, my = 62, mr = 25; c.fillStyle = rad(c, mx, my, mr, 150, [[0, 'rgba(214,226,255,.42)'], [0.25, 'rgba(190,208,255,.16)'], [1, 'rgba(190,208,255,0)']]); c.fillRect(mx - 150, 0, 300, 220);
      pixels(c, mx - mr - 1, my - mr - 1, mr * 2 + 2, mr * 2 + 2, view * 1.4, function (x, y, p) { x -= mr + 1; y -= mr + 1; var d = Math.sqrt(x * x + y * y) / mr; if (d > 1.02) return; var z = Math.sqrt(Math.max(0, 1 - d * d)), l = clamp((-x * 0.55 - y * 0.35) / mr + z * 0.76, 0.05, 1), v = at(big, x * 5 + 60 + x * (1 - z) * 2, y * 5 + 300), q = 0.72 + smooth(0.34, 0.62, v) * 0.28 + (at(fine, x * 7, y * 7) - 0.5) * 0.12; p[0] = 252 * l * q; p[1] = 248 * l * q; p[2] = 232 * l * q; p[3] = clamp((1.01 - d) * mr * 1.4, 0, 1); });
    }), 0, 0);
    // kuzey ışıkları: hafifçe dalgalanan perdeler
    var a = layer('aurora', 512, 130, function (c) { pixels(c, 0, 0, 512, 130, 1, function (x, y, p) { var b = 88 + Math.sin(x / 512 * TAU) * 16 + Math.sin(x / 512 * TAU * 3) * 6, d = b - y, s = 0.45 + at(big, x * 4, 11) * 0.9, v = d < 0 ? Math.exp(-d * d / 30) : Math.exp(-d / (26 + 18 * s)); p[0] = mix(70, 170, clamp(d / 80, 0, 1)); p[1] = mix(255, 90, clamp(d / 85, 0, 1)); p[2] = mix(170, 240, clamp(d / 80, 0, 1)); p[3] = v * smooth(0.55, 1.15, s) * 0.8 * Math.min(1, y / 20); }); }, 0.6), t = now();
    ctx.globalCompositeOperation = 'lighter';
    [[0, 34, 1.3, 0.85, 5], [260, 66, 1, 0.62, -7]].forEach(function (o, i) { ctx.globalAlpha = o[3] * (0.8 + 0.2 * Math.sin(t * 0.5 + i * 2)); var w = 512 * o[2], x = -((((t * o[4] + o[0]) % w) + w) % w); for (; x < W; x += w) ctx.drawImage(a, x, o[1] + Math.sin(t * 0.3 + i) * 5, w + 0.5, 130 * o[2]); });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    put(layer('night-wood', W, 84, function (c) {
      var R = seeded(21), i; [['#1b3a55', 34, 20, 90, 24], ['#0f2338', 52, 16, 74, 36], ['#050d18', 70, 10, 60, 52]].forEach(function (o, q) {
        c.fillStyle = o[0]; c.beginPath(); c.moveTo(0, 84); for (i = 0; i <= W; i += 4) c.lineTo(i, o[1] - at(big, i * 0.5, q * 60) * o[2]); c.lineTo(W, 84); c.fill();
        for (i = 0; i < o[3]; i++) { var x = R() * W, y = o[1] + 4 - at(big, x * 0.5, q * 60) * o[2], h = o[4] * (0.5 + R() * 0.6), w = h * 0.32; for (var j = 0; j < 7; j++) { var t = j / 6; c.beginPath(); c.moveTo(x, y - h + h * t * 0.86 - h * 0.1); c.lineTo(x + w * (0.15 + t) / 2 * (0.8 + R() * 0.4), y - h + h * t * 0.9 + h * 0.09); c.lineTo(x - w * (0.15 + t) / 2 * (0.8 + R() * 0.4), y - h + h * t * 0.9 + h * 0.09); c.fill(); } }
      });
    }), 0, H - 84);
  }

  // ------------------------------------------------------------------ yol (Araba yarışı)
  function road(scroll) {
    prepare(); var y = 142;
    put(layer('road-sky', W, y, function (c) { heavens(c, y - 8); }), 0, 0);
    clouds([[90, 4, 0.55, 0.85, 1], [600, 52, 0.42, 0.8, 0], [1000, 14, 0.5, 0.8, 2]], 4);
    strip(rangeLayer('road', { h: 74, amp: 62, f: 2, seed: 210, snow: 26, haze: 0.3 }), scroll * 0.04 + 480, y - 84);
    strip(forest('road', 40, 26, 18, 15, 1000, 0.24, 88), scroll * 0.14 + 200, y - 50);
    strip(layer('road-near', LW, 78, function (c) { // yol kenarı: çayır, ağaçlar, bariyer
      var R = seeded(17), i; c.save(); c.translate(0, 56); grass(c, LW, 0, 22, R, 900); c.restore();
      for (i = 0; i < 13; i++) (function (x, s, h, hue) { wrapX(function (x) { c.fillStyle = 'rgba(10,20,10,.3)'; c.beginPath(); c.ellipse(x + 6, 61, h * 0.34, 3, 0, 0, TAU); c.fill(); if (s % 3 === 0) pine(c, x, 61, h * 1.05, seeded(s), 0); else oak(c, x, 61, h, seeded(s), hue); }, x); })((i + R() * 0.7) / 13 * LW, R() * 9999 | 0, 40 + R() * 20, !dark() && R() < 0.22 ? ['#6b3410', '#c06a1c', '#f0b13c'] : null);
    }), scroll * 0.6, y - 72);
    strip(layer('rail', 480, 20, function (c) {
      for (var x = 8; x < 480; x += 60) { c.fillStyle = lin(c, x, 0, x + 5, 0, [[0, '#e8edf2'], [1, '#6f7a88']]); c.fillRect(x, 4, 5, 15); c.fillStyle = '#ff5a3c'; c.fillRect(x + 1, 5.5, 3, 2); }
      c.fillStyle = lin(c, 0, 3, 0, 12, [[0, '#f7fafc'], [0.2, '#c3ccd6'], [0.42, '#7d8996'], [0.55, '#dfe6ec'], [0.8, '#9aa6b3'], [1, '#55606d']]); c.fillRect(0, 3, 480, 8.5); if (dark()) { c.fillStyle = 'rgba(40,24,56,.42)'; c.fillRect(0, 3, 480, 8.5); }
    }), scroll, y - 16);
    strip(layer('asphalt', 480, H - y, function (c) {
      var h = H - y, n = dark() ? 0.62 : 1; pixels(c, 0, 0, 480, h, Math.min(view, 2), function (x, yy, p) { var g = at(fine, x / 480 * N * 2, yy * 2.3), g2 = fine[((yy * 13.7 | 0) & 511) * N + ((x * 11.3 | 0) & 511)], b = at(big, x / 480 * N, yy * 1.4), v = (58 + g * 26 + g2 * 26 + b * 26 + yy / h * 12) * n; p[0] = v; p[1] = v * 1.015; p[2] = v * 1.06; p[3] = 1; });
      c.strokeStyle = 'rgba(18,18,22,.4)'; c.lineWidth = 0.6; var R = seeded(8); for (var i = 0; i < 2; i++) { var x = 60 + i * 230 + R() * 60, yy = 20 + R() * (h - 44); c.beginPath(); c.moveTo(x, yy); for (var j = 0; j < 9; j++) c.lineTo(x += 3 + R() * 8, yy += (R() - 0.5) * 9); c.stroke(); } // çatlaklar
      c.fillStyle = lin(c, 0, 0, 0, 16, [[0, 'rgba(0,0,0,.42)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 480, 16);
      [[4, 2.6], [h - 7, 3]].forEach(function (l) { pixels(c, 0, l[0], 480, l[1], view, function (x, y, p) { p[0] = p[1] = 236 * n + 12; p[2] = 214 * n + 12; p[3] = 0.55 + at(fine, x / 480 * N * 4, y * 9) * 0.55; }); });
    }), scroll, y);
    ctx.fillStyle = dark() ? 'rgba(236,226,206,.72)' : 'rgba(250,248,232,.9)';
  }

  var CARS = {};
  // Yandan görünen spor araba; kendi birimi: genişlik 100, tekerlek yere y = 0'da basar
  function carSprite(body) {
    return layer('car' + body[1], 112, 44, function (c) {
      c.translate(56, 38); var hi = body[0], lo = body[1], shell = function () { c.beginPath(); c.moveTo(-46, -5); c.lineTo(-48.5, -8); c.quadraticCurveTo(-50.5, -19, -47, -21.5); c.lineTo(-35, -22.6); c.bezierCurveTo(-27, -30, -15, -32.6, -3, -32); c.bezierCurveTo(8, -31.4, 15, -26, 22, -21.6); c.bezierCurveTo(35, -20.6, 45, -18, 48.5, -13.5); c.quadraticCurveTo(50.5, -9, 49, -6); c.lineTo(46, -4.4); c.closePath(); };
      shell(); c.fillStyle = lin(c, 0, -32, 0, -4, [[0, tint(hi, '#ffffff', 0.55)], [0.22, hi], [0.42, tint(hi, lo, 0.45)], [0.58, lo], [0.6, tint(lo, '#000000', 0.22)], [0.78, tint(lo, hi, 0.25)], [1, tint(lo, '#000000', 0.55)]]); c.fill();
      c.save(); shell(); c.clip();
      c.fillStyle = lin(c, -50, 0, 50, 0, [[0, 'rgba(0,0,0,.34)'], [0.16, 'rgba(0,0,0,0)'], [0.62, 'rgba(255,255,255,.08)'], [0.8, 'rgba(255,255,255,.2)'], [1, 'rgba(0,0,0,.22)']]); c.fillRect(-52, -34, 104, 34);
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-46, -19.6); c.bezierCurveTo(-20, -20.6, 10, -20, 46, -15.4); c.stroke(); // omuz ışığı
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-44, -12.4); c.quadraticCurveTo(0, -10, 40, -11); c.stroke();
      c.fillStyle = '#15181d'; c.fillRect(-46, -6.4, 94, 4); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-20, -6.6, 40, 0.5); c.restore();
      // camlar
      c.beginPath(); c.moveTo(-31, -22.4); c.bezierCurveTo(-25, -28, -14, -30.4, -3, -30); c.bezierCurveTo(6, -29.6, 12, -25.4, 17, -21.6); c.closePath(); c.fillStyle = lin(c, -20, -31, 6, -20, [[0, '#cfe4f6'], [0.3, '#5d7c98'], [0.62, '#1b2938'], [1, '#33485c']]); c.fill(); c.strokeStyle = '#14181d'; c.lineWidth = 1.1; c.stroke();
      c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.36)'; c.beginPath(); c.moveTo(-22, -20); c.lineTo(-14, -32); c.lineTo(-9, -32); c.lineTo(-17, -20); c.fill(); c.beginPath(); c.moveTo(3, -20); c.lineTo(9, -31); c.lineTo(11, -31); c.lineTo(5.6, -20); c.fill(); // yansıma
      c.fillStyle = 'rgba(12,14,18,.8)'; c.beginPath(); c.arc(-1, -25, 2.5, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-2, -20.5, 4.4, 3, 0, 0, TAU); c.fill(); c.restore(); // sürücü
      c.fillStyle = '#14181d'; c.fillRect(-8.6, -30, 1.8, 9); 
      c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-8, -21.6); c.quadraticCurveTo(-9.6, -13, -7, -6.6); c.moveTo(18, -21.4); c.quadraticCurveTo(20, -14, 17, -6.8); c.stroke();
      rr(c, -5, -17.6, 5.4, 1.3, 0.6); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-5, -16.3, 5.4, 0.5);
      c.fillStyle = tint(lo, '#000000', 0.15); c.beginPath(); c.ellipse(14.5, -22.6, 3, 1.7, -0.2, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(14, -23.2, 1.8, 0.6, -0.2, 0, TAU); c.fill(); // ayna
      c.fillStyle = lin(c, 38, -17, 48, -12, [[0, '#fdfefe'], [1, '#9fc4e6']]); c.beginPath(); c.moveTo(37, -17.2); c.quadraticCurveTo(44, -16.8, 47.6, -13); c.lineTo(42, -13.4); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.5; c.stroke(); // far
      c.fillStyle = lin(c, -49, -19, -42, -16, [[0, '#ff3b2f'], [1, '#8e0b06']]); rr(c, -49, -19.2, 7.4, 3, 1.2); c.fill(); c.fillStyle = 'rgba(255,230,220,.7)'; c.fillRect(-48, -18.6, 4.6, 0.7);
      c.strokeStyle = tint(lo, '#000000', 0.3); c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-49, -25.4); c.lineTo(-39, -25.6); c.moveTo(-43, -25); c.lineTo(-42, -22.4); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-48.6, -26); c.lineTo(-39.4, -26.2); c.stroke(); // rüzgârlık
      [-29, 30].forEach(function (x) { c.fillStyle = '#0c0e11'; c.beginPath(); c.arc(x, -8.6, 10.4, Math.PI * 0.94, Math.PI * 2.06); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.6; c.beginPath(); c.arc(x, -8.6, 10.5, Math.PI * 1.02, Math.PI * 1.7); c.stroke(); });
    }, 1.4);
  }
  function wheel() {
    return layer('wheel', 20, 20, function (c) {
      c.translate(10, 10); c.fillStyle = rad(c, 0, 0, 5, 8.8, [[0, '#2b2e33'], [0.55, '#17191c'], [0.85, '#24272b'], [1, '#0a0b0c']]); c.beginPath(); c.arc(0, 0, 8.7, 0, TAU); c.fill();
      c.fillStyle = '#30353b'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); c.fillStyle = '#8b939c'; c.beginPath(); c.arc(0, 0, 4.3, 0, TAU); c.fill(); c.fillStyle = '#d8261c'; c.fillRect(2, -2, 2.6, 4);
      for (var i = 0; i < 5; i++) { c.save(); c.rotate(i / 5 * TAU); c.fillStyle = lin(c, -1.2, 0, 1.2, 0, [[0, '#ffffff'], [0.5, '#cfd6dd'], [1, '#7c8792']]); c.beginPath(); c.moveTo(-1.5, 0); c.lineTo(-0.8, -6); c.lineTo(0.8, -6); c.lineTo(1.5, 0); c.fill(); c.restore(); }
      c.strokeStyle = '#dfe5ea'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.stroke(); c.fillStyle = '#eef2f5'; c.beginPath(); c.arc(0, 0, 1.6, 0, TAU); c.fill(); c.fillStyle = '#49525c'; c.beginPath(); c.arc(0, 0, 0.8, 0, TAU); c.fill();
    }, 1.4);
  }
  // name: arabanın üstünde yazan ad; label: şeridin solunda yazan (yoksa metre); lane: şerit yüksekliği, dar şeritte araba küçülür
  function car(x, y, body, name, dist, lab, lane) {
    var off = x < 170 || x > W - 80, cx = clamp(x, 170, W - 80), k = Math.min(1.28, (lane - 15) / 40) * 0.82, base = y + lane / 2 - 5, key = name + body[1], m = CARS[key] || (CARS[key] = { d: dist, v: 0 });
    var step = dist - m.d; m.d = dist; m.v = Math.abs(step) > 20 ? 0 : m.v * 0.9 + step * 0.1; var fast = calm ? 0 : clamp(m.v * 9, 0, 1), bob = calm ? 0 : Math.sin(dist * 1.9) * 0.25 * fast;
    pill(lab || Math.round(dist) + ' m', 10, y, 12, '#fff', 'left');
    ctx.save(); ctx.translate(cx, base); ctx.scale(k, k); ctx.globalAlpha = off ? 0.55 : 1;
    ctx.drawImage(layer('car-shadow', 130, 20, function (c) { c.translate(65, 10); c.scale(1, 0.12); c.fillStyle = rad(c, 0, 0, 20, 62, [[0, 'rgba(0,0,0,.75)'], [0.6, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]); c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fill(); }), -65, -9, 130, 20);
    if (dark()) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lin(ctx, 46, 0, 170, 0, [[0, 'rgba(255,240,200,.5)'], [1, 'rgba(255,240,200,0)']]); ctx.beginPath(); ctx.moveTo(47, -15); ctx.lineTo(170, -26); ctx.lineTo(170, 6); ctx.closePath(); ctx.fill(); ctx.fillStyle = rad(ctx, -48, -17, 0, 16, [[0, 'rgba(255,60,40,.6)'], [1, 'rgba(255,60,40,0)']]); ctx.fillRect(-66, -34, 34, 34); ctx.globalCompositeOperation = 'source-over'; }
    if (fast > 0.25) for (var i = 0; i < 5; i++) { var q = (now() * (1.6 + i * 0.23) + i * 0.37) % 1; ctx.strokeStyle = 'rgba(255,255,255,' + 0.4 * fast * (1 - q) + ')'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-54 - q * 60, -7 - i * 5); ctx.lineTo(-54 - q * 60 - 26 * fast, -7 - i * 5); ctx.stroke(); }
    ctx.drawImage(carSprite(body), -56, -38 + bob, 112, 44);
    [-29, 30].forEach(function (wx) { ctx.save(); ctx.translate(wx, -8.7); ctx.rotate(dist / 2.2); ctx.drawImage(wheel(), -10, -10, 20, 20); ctx.restore(); });
    ctx.restore(); ctx.globalAlpha = 1;
    pill(name, cx, base - 33 * k - 9, 11, tint(body[0], '#ffffff', 0.3), 'center', body[0]);
  }
  function pill(s, x, y, size, color, align, edge) { // koyu camdan etiket
    ctx.font = 'bold ' + size + 'px ' + FONT; var w = ctx.measureText(s).width + size * 1.1, h = size * 1.5, x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    rr(ctx, x0, y - h / 2, w, h, h / 2); ctx.fillStyle = 'rgba(10,16,30,.74)'; ctx.fill(); ctx.lineWidth = 0.9; ctx.strokeStyle = edge ? rgba(edge, 0.85) : 'rgba(255,255,255,.28)'; ctx.stroke(); label(ctx, s, x0 + w / 2, y + 0.5, size, color, 'center');
  }

  // ------------------------------------------------------------------ stadyum ve koşucular (1 dakika sprint)
  function stadium() {
    prepare();
    put(layer('stadium', W, H, function (c) {
      var R = seeded(31), i, j, nt = dark(), top = 88, end = 158; heavens(c, 150);
      c.fillStyle = nt ? '#1b2136' : '#c9d3df'; c.beginPath(); c.moveTo(0, top - 14); c.quadraticCurveTo(W / 2, top + 8, W, top - 14); c.lineTo(W, end); c.lineTo(0, end); c.fill();
      pixels(c, 0, top - 8, W, end - top + 8, view, function (x, y, p) { // tribün: sıra sıra seyirci
        var yy = y - 8 + Math.pow((x - W / 2) / (W / 2), 2) * 11, row = Math.floor(yy / 4.6), fx = x / 3.6 + (row % 2) * 0.5, cx = Math.floor(fx), h = fine[((row * 37 + 512) & 511) * N + ((cx * 13) & 511)], h2 = fine[((row * 71 + 512) & 511) * N + ((cx * 29) & 511)];
        if (yy < 2) return; var dx = fx - cx - 0.5, dy = yy / 4.6 - row, n = nt ? 0.5 : 1, col = nt ? [40, 44, 66] : [120, 132, 150], ai = Math.abs(((x + 40) % 132) - 66) < 3.2;
        if (!ai && h > 0.36) { if (dy < 0.42 && dx * dx + (dy - 0.24) * (dy - 0.24) < 0.06) col = [228, 186, 154]; else if (dy >= 0.36 && Math.abs(dx) < 0.38) { var q = (h * 97 + h2 * 53) % 1 * 6 | 0; col = [[214, 52, 44], [240, 240, 244], [36, 86, 176], [246, 196, 48], [40, 140, 84], [52, 58, 72]][q]; } } else if (ai) col = [176, 182, 190];
        var s = (0.62 + yy / 90) * n * (0.92 + h2 * 0.16); for (var z = 0; z < 3; z++) p[z] = Math.min(255, col[z] * s); p[3] = 1;
      });
      [[19], [925]].forEach(function (o) { // projektörler
        var x = o[0], y0 = 30; c.strokeStyle = nt ? '#0d1220' : '#7b8794'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, top); c.lineTo(x, y0 + 5); c.stroke(); rr(c, x - 15, y0 - 5, 30, 11, 1.5); c.fillStyle = '#39424e'; c.fill();
        for (i = 0; i < 6; i++) for (j = 0; j < 2; j++) { c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(x - 12 + i * 4.8, y0 - 2 + j * 5, 1.6, 0, TAU); c.fill(); } c.fillStyle = rad(c, x, y0, 2, nt ? 90 : 44, [[0, 'rgba(255,250,220,' + (nt ? 0.6 : 0.42) + ')'], [1, 'rgba(255,250,220,0)']]); c.fillRect(x - 90, y0 - 90, 180, 180);
      });
      c.fillStyle = lin(c, 0, end - 5, 0, end + 6, [[0, '#f4f7fa'], [1, '#aab6c3']]); c.fillRect(0, end - 4, W, 10); // reklam panosu
      for (i = 0; i < 8; i++) { c.fillStyle = ['#1457c0', '#0c8f5a', '#c5281c', '#5b2db0'][i % 4]; c.fillRect(i * 118, end - 3, 117, 8); label(c, i % 2 ? '10 PARMAK' : 'KLAVYE KUPASI', i * 118 + 58, end + 1.4, 6.4, '#fff'); }
      for (i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#3f8b34' : '#4d9d3e'; if (nt) c.fillStyle = i % 2 ? '#23512a' : '#2b5f31'; c.fillRect(i * 40, end + 6, 40, 14); }
      pixels(c, 0, 178, W, H - 178, view, function (x, y, p) { var g = fine[((y * 9.7 | 0) & 511) * N + ((x * 8.3 | 0) & 511)], b = at(big, x * 0.6, y * 1.5), v = (0.72 + g * 0.34 + b * 0.16 + y / 900) * (nt ? 0.62 : 1); p[0] = 196 * v; p[1] = 74 * v; p[2] = 50 * v; p[3] = 1; }); // tartan pist
      c.fillStyle = lin(c, 0, 178, 0, 190, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 178, W, 12);
      c.fillStyle = 'rgba(255,255,255,.86)'; [180, 226, 276].forEach(function (y, i) { c.fillRect(0, y, W, 1.4 + i * 0.5); });
    }), 0, 0);
  }
  // Koşan sporcu: x, y ayakların bastığı yer; ph koşu evresi (radyan); run 0-1 hareket
  function runner(x, y, s, shirt, ph, run, ghost) {
    var A = 1.05 * run, skin = '#e2a77c', skinD = '#b57a52', up = Math.abs(Math.sin(ph)) * 2.6 * run, lean = 0.2 * run;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = ghost ? 0.72 : 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = rad(ctx, 0, 0, 0, 17, [[0, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]); ctx.save(); ctx.scale(1.15, 0.2); ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill(); ctx.restore();
    ctx.translate(0, -25 - up); // kalça
    function limb(x0, y0, a, b, l1, l2, w1, w2, c1, c2, foot) { // iki parçalı kol ya da bacak
      var x1 = x0 + Math.sin(a) * l1, y1 = y0 + Math.cos(a) * l1, x2 = x1 + Math.sin(b) * l2, y2 = y1 + Math.cos(b) * l2;
      ctx.strokeStyle = c2; ctx.lineWidth = w2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.strokeStyle = c1; ctx.lineWidth = w1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      if (foot) { ctx.save(); ctx.translate(x2, y2); ctx.rotate(-b * 0.75); ctx.fillStyle = foot; ctx.beginPath(); ctx.moveTo(-2.4, -1.6); ctx.lineTo(1.4, -1.6); ctx.quadraticCurveTo(5.8, 0, 5.6, 1.9); ctx.lineTo(-2.6, 1.9); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-2.6, 1.3, 8.2, 0.9); ctx.restore(); }
    }
    function leg(p, c, cs, d) { var a = Math.sin(p) * 0.92 * run, bend = (0.18 + Math.max(0, Math.cos(p)) * -0 + Math.max(0, Math.sin(p - 2.2)) * 1.45) * run; limb(0, 0, a, a - bend - 0.05, 11.5, 12, 5.6, 3.7, d ? '#141a28' : '#232d44', c, cs); }
    function arm(p, c, sl) { var a = Math.sin(p) * A * 0.8; limb(Math.sin(lean) * 16, -16.5, a - 0.1, a + 1.45 * run + 0.1, 8, 7.6, 3.6, 2.9, sl, c); }
    arm(ph, skinD, tint(shirt[1], '#000000', 0.35)); leg(ph + Math.PI, skinD, tint(shirt[1], '#000000', 0.2), 1);
    leg(ph, skin, shirt[0], 0);
    ctx.save(); ctx.rotate(lean); ctx.beginPath(); ctx.moveTo(-3.6, 1.6); ctx.quadraticCurveTo(-5.6, -10, -4.6, -18); ctx.quadraticCurveTo(0, -20.4, 4.4, -17.6); ctx.quadraticCurveTo(5.4, -9, 3.8, 1.6); ctx.closePath(); ctx.fillStyle = lin(ctx, 5, 0, -6, 0, [[0, shirt[0]], [0.55, shirt[1]], [1, tint(shirt[1], '#000000', 0.45)]]); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(-2.6, -13, 5.4, 5); label(ctx, '10', 0.1, -10.4, 4.2, '#111');
    ctx.fillStyle = '#1a2236'; ctx.beginPath(); ctx.moveTo(-4.4, -1); ctx.lineTo(4.4, -1); ctx.lineTo(4.6, 3.4); ctx.lineTo(-4.4, 3.4); ctx.fill();
    ctx.strokeStyle = skinD; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0.4, -18.5); ctx.lineTo(1, -21); ctx.stroke(); ctx.fillStyle = rad(ctx, 2, -25, 0, 6, [[0, '#f3c39b'], [1, skinD]], 3.6, -26.4); ctx.beginPath(); ctx.ellipse(1.6, -24.6, 4.1, 4.8, 0.08, 0, TAU); ctx.fill(); ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.arc(0.8, -26, 4.7, Math.PI * 0.78, Math.PI * 1.86); ctx.quadraticCurveTo(0, -26.6, -2.4, -22.6); ctx.fill(); ctx.strokeStyle = shirt[0]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-3.4, -26); ctx.lineTo(5.2, -27.2); ctx.stroke(); ctx.restore();
    arm(ph + Math.PI, skin, shirt[1]); ctx.restore(); ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ tuşlar
  var CAP = { // üst yüz açık/koyu, yan duvar açık/koyu, harf
    normal: ['#ffffff', '#dfe5ee', '#b9c4d3', '#6d7b90', '#18202e'], ok: ['#8df07f', '#38b533', '#259122', '#0d4f10', '#052a07'],
    gold: ['#fff3b8', '#ffc42e', '#d98e0e', '#7a4600', '#4a2800'], miss: ['#a7afbb', '#7b8594', '#5f6977', '#343b47', '#1b2028'], stone: ['#a7afbb', '#7b8594', '#5f6977', '#343b47', '#1b2028']
  };
  function keycap(ch, x, y, s, kind) {
    var c0 = CAP[kind] || CAP.normal;
    put(layer('key' + ch + '|' + kind + '|' + s, s + 8, s + 10, function (c) {
      c.translate(4, 3); var r = s * 0.17, i = s * 0.12, top = s * 0.05, bot = s * 0.2;
      c.save(); c.shadowColor = 'rgba(8,14,30,.5)'; c.shadowBlur = 4 * view; c.shadowOffsetY = 2 * view; rr(c, 0.4, 0.4, s - 0.8, s - 0.6, r); c.fillStyle = c0[3]; c.fill(); c.restore();
      rr(c, 0.4, 0.4, s - 0.8, s - 0.8, r); c.fillStyle = lin(c, 0, 0, 0, s, [[0, c0[2]], [0.7, c0[2]], [1, c0[3]]]); c.fill(); // gövde
      c.fillStyle = lin(c, 0, 0, s, 0, [[0, 'rgba(255,255,255,.4)'], [0.14, 'rgba(255,255,255,0)'], [0.86, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.28)']]); c.fill();
      rr(c, i, top, s - 2 * i, s - top - bot, r * 0.9); c.fillStyle = lin(c, 0, top, 0, s - bot, [[0, c0[1]], [0.45, tint(c0[0], c0[1], 0.35)], [1, c0[0]]]); c.fill(); // çukur üst yüz
      c.lineWidth = Math.max(0.5, s * 0.025); c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
      if (kind === 'gold') { c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(s * 0.1, s * 0.62); c.lineTo(s * 0.62, 0); c.lineTo(s * 0.8, 0); c.lineTo(s * 0.1, s * 0.84); c.fill(); c.restore(); }
      var fs = s * 0.62; c.fillStyle = 'rgba(255,255,255,.7)'; label(c, ch, s / 2, top + (s - top - bot) / 2 + s * 0.035 + 0.6, fs, 'rgba(255,255,255,.75)', 'center', '600'); label(c, ch, s / 2, top + (s - top - bot) / 2 + s * 0.035, fs, c0[4], 'center', '600');
    }, 1), x - 4, y - 3);
  }
  function glowRect(x, y, w, h, color, a) { ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 12 * view; rr(ctx, x, y, w, h, 6); ctx.fillStyle = rgba(color, a); ctx.fill(); ctx.restore(); }
  function trail(x, y, w, h, color, a) { ctx.fillStyle = lin(ctx, 0, y - h, 0, y, [[0, rgba(color, 0)], [1, rgba(color, a)]]); ctx.fillRect(x, y - h, w, h); }
  function drawTile(it, cur, size) { // harf harf tuşlardan oluşan kelime
    var S = size || 21; if (!calm) trail(it.x + 2, it.y + 3, it.width - 4, 24, '#ffffff', 0.18);
    if (cur) { glowRect(it.x - 3.5, it.y - 3, it.width + 6, S + 5, '#2f7bff', 0.95); rr(ctx, it.x - 3.5, it.y - 3, it.width + 6, S + 5, 6); ctx.lineWidth = 1.2; ctx.strokeStyle = '#d6e6ff'; ctx.stroke(); }
    for (var j = 0; j < it.w.length; j++) keycap(it.w[j], it.x + j * S, it.y, S - 0.6, j < it.n ? 'ok' : 'normal');
  }
  function star(x, y, r, a) { ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); for (var i = 0; i < 8; i++) { var q = i / 8 * TAU, R = i % 2 ? r * 0.16 : r; ctx.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } ctx.fill(); ctx.globalAlpha = 1; }
  function fallingKey(it) { // Harf avı: altın harfler ışıldar
    var c = it.gold ? '#ffc531' : '#a9c8ff', t = now(); if (!calm) trail(it.x + 3, it.y + 4, it.s - 6, it.gold ? 54 : 32, c, it.gold ? 0.5 : 0.3);
    if (it.gold) { var g = layer('goldglow', 110, 110, function (c) { c.fillStyle = rad(c, 55, 55, 10, 55, [[0, 'rgba(255,196,60,.75)'], [0.5, 'rgba(255,176,40,.22)'], [1, 'rgba(255,176,40,0)']]); c.fillRect(0, 0, 110, 110); }, 0.4); ctx.globalCompositeOperation = 'lighter'; put(g, it.x + it.s / 2 - 55, it.y + it.s / 2 - 55); ctx.globalCompositeOperation = 'source-over'; }
    keycap(it.ch, it.x, it.y, it.s, it.gold ? 'gold' : 'normal');
    if (it.gold && !calm) { var p = (t * 0.8 + it.x * 0.07) % 1.6; if (p < 0.5) star(it.x + it.s * 0.84, it.y + it.s * 0.14, 9 * Math.sin(p * TAU), 0.95); }
  }

  // ------------------------------------------------------------------ balonlar
  function balloonPath(c, r) { c.beginPath(); c.moveTo(0, r * 1.2); c.bezierCurveTo(-r * 0.42, r * 1.08, -r, r * 0.56, -r, -r * 0.08); c.bezierCurveTo(-r, -r * 0.7, -r * 0.55, -r * 1.08, 0, -r * 1.08); c.bezierCurveTo(r * 0.55, -r * 1.08, r, -r * 0.7, r, -r * 0.08); c.bezierCurveTo(r, r * 0.56, r * 0.42, r * 1.08, 0, r * 1.2); c.closePath(); }
  function balloonSprite(r, col) {
    r = Math.round(r); return layer('bal' + r + col[1], r * 2 + 8, r * 2.5 + 12, function (c) {
      c.translate(r + 4, r * 1.08 + 4); var hi = col[0], lo = col[1], dk = tint(lo, '#000000', 0.42);
      c.fillStyle = dk; c.beginPath(); c.moveTo(0, r * 1.14); c.lineTo(-3.4, r * 1.2 + 5); c.quadraticCurveTo(0, r * 1.2 + 3.4, 3.4, r * 1.2 + 5); c.closePath(); c.fill(); // düğüm
      balloonPath(c, r); c.fillStyle = rad(c, 0, 0, r * 0.05, r * 1.35, [[0, tint(hi, '#ffffff', 0.35)], [0.28, hi], [0.62, tint(hi, lo, 0.75)], [0.86, lo], [1, dk]], -r * 0.36, -r * 0.42); c.fill();
      c.save(); c.clip();
      c.fillStyle = rad(c, r * 0.34, r * 0.66, 0, r * 0.75, [[0, rgba(blend(hi, '#ffffff', 0.3), 0.75)], [1, rgba(hi, 0)]]); c.fillRect(-r, -r * 1.1, r * 2, r * 2.4); // arkadan geçen ışık
      c.lineWidth = r * 0.09; c.strokeStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(0, -r * 0.06, r * 0.93, -0.35, 1.15); c.stroke();
      c.translate(-r * 0.42, -r * 0.5); c.rotate(-0.62); c.fillStyle = lin(c, 0, -r * 0.24, 0, r * 0.24, [[0, 'rgba(255,255,255,.98)'], [1, 'rgba(255,255,255,.1)']]); c.beginPath(); c.ellipse(0, 0, r * 0.32, r * 0.17, 0, 0, TAU); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-r * 0.66, -r * 0.1, r * 0.045, r * 0.09, 0.2, 0, TAU); c.fill();
    });
  }
  function drawBalloon(it, cur, t) {
    var r = it.r, sw = calm ? 0 : Math.sin(t * 1.4 + it.ph), cx = it.x + r + sw * 4, cy = it.y;
    if (cur) { ctx.save(); ctx.translate(cx, cy); ctx.shadowColor = '#fff'; ctx.shadowBlur = 16 * view; balloonPath(ctx, r + 2.5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
    ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(cx, cy + r * 1.2 + 4); ctx.bezierCurveTo(cx + 6 + sw * 3, cy + r * 1.2 + 14, cx - 6 + sw * 3, cy + r * 1.2 + 24, cx + sw * 5, cy + r * 1.2 + 36); ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(sw * 0.035); var R = Math.round(r); ctx.drawImage(balloonSprite(r, it.c), -R - 4, -R * 1.08 - 4, R * 2 + 8, R * 2.5 + 12); ctx.restore();
    if (it.heart) { ctx.font = 'bold 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(120,0,40,.7)'; ctx.strokeText('♥', cx, cy - r * 0.6); ctx.fillStyle = '#fff'; ctx.fillText('♥', cx, cy - r * 0.6); }
    var fs = it.w.length === 1 ? 25 : 16.5; ctx.font = 'bold ' + fs + 'px ' + FONT; var tw = ctx.measureText(it.w).width, x0 = cx - tw / 2, a = it.w.slice(0, it.n), aw = ctx.measureText(a).width, y = cy + (it.heart ? 4 : 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.27; ctx.strokeStyle = tint(it.c[1], '#000000', 0.62); ctx.strokeText(it.w, x0, y); // balona basılmış yazı
    ctx.fillStyle = '#fff'; ctx.fillText(it.w.slice(it.n), x0 + aw, y); ctx.fillStyle = '#7dff6b'; ctx.fillText(a, x0, y); return cx;
  }

  // ------------------------------------------------------------------ parçacıklar
  var parts = [];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  // kind: 'balon' lastik parçaları, 'altin' altın kıvılcım, yoksa tuş kırıkları
  function burst(x, y, color, kind) {
    if (calm) return; if (parts.length > 260) parts.splice(0, 80);
    parts.push({ k: 'ring', x: x, y: y, vx: 0, vy: 0, g: 0, r: kind === 'balon' ? 20 : 10, life: 0.32, max: 0.32, c: color }); parts.push({ k: 'flash', x: x, y: y, vx: 0, vy: 0, g: 0, r: kind === 'balon' ? 58 : 42, life: 0.2, max: 0.2, c: color });
    for (var i = 0, n = kind === 'balon' ? 16 : 13; i < n; i++) { var a = Math.random() * TAU, v = rnd(60, 230), l = rnd(0.5, 0.95); parts.push({ k: 'chip', x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, g: 420, a: rnd(0, 6), va: rnd(-12, 12), r: rnd(2.2, kind === 'balon' ? 7 : 4.6), life: l, max: l, c: color, t: Math.random() }); }
    for (i = 0; i < 16; i++) { a = Math.random() * TAU; v = rnd(40, 260); l = rnd(0.25, 0.7); parts.push({ k: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, r: rnd(0.7, 1.7), life: l, max: l, c: kind === 'altin' ? '#ffe28a' : color }); }
  }
  function step(dt) { parts = parts.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; if (p.va) p.a += p.va * dt; p.vx *= 1 - 1.5 * dt; return p.life > 0; }); }
  function drawParts() {
    parts.forEach(function (p) {
      var t = p.life / p.max;
      if (p.k === 'chip') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, Math.cos(p.a * 1.7) * 0.7 + 0.3); ctx.globalAlpha = Math.min(1, t * 2); ctx.fillStyle = tint(p.c, p.t > 0.5 ? '#ffffff' : '#000000', p.t > 0.5 ? 0.4 : 0.18); ctx.beginPath(); ctx.moveTo(-p.r, -p.r * 0.5); ctx.quadraticCurveTo(0, -p.r, p.r, -p.r * 0.2); ctx.lineTo(p.r * 0.4, p.r * 0.7); ctx.lineTo(-p.r * 0.7, p.r * 0.5); ctx.fill(); ctx.restore(); return; }
      ctx.globalCompositeOperation = 'lighter';
      if (p.k === 'ring') { ctx.globalAlpha = t * 0.8; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * t; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + (1 - t) * 34, 0, TAU); ctx.stroke(); }
      else if (p.k === 'flash') { ctx.globalAlpha = t; ctx.fillStyle = rad(ctx, p.x, p.y, 0, p.r, [[0, 'rgba(255,255,255,.95)'], [0.3, rgba(p.c, 0.6)], [1, rgba(p.c, 0)]]); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
      else { ctx.globalAlpha = t; ctx.strokeStyle = tint(p.c, '#ffffff', 0.35); ctx.lineCap = 'round'; ctx.lineWidth = p.r; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over';
    });
    ctx.globalAlpha = 1;
  }
  function floatLabel(s, x, y, t, color) { // uçan puan yazısı; t: 1 -> 0
    var k = 1 + Math.max(0, t - 0.8) * 2; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, t * 1.8); ctx.font = 'bold 18px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.strokeText(s, 0, 0); ctx.fillStyle = color; ctx.fillText(s, 0, 0); ctx.restore(); ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ yazı şeridi ve geri sayım
  function panel(x, y, w, h) { put(layer('panel' + w + 'x' + h, w + 24, h + 26, function (c) { c.translate(12, 9); c.save(); c.shadowColor = 'rgba(6,14,34,.5)'; c.shadowBlur = 10 * view; c.shadowOffsetY = 3 * view; rr(c, 0, 0, w, h, 9); c.fillStyle = '#fff'; c.fill(); c.restore(); rr(c, 0, 0, w, h, 9); c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#ffffff'], [0.5, '#f4f7fb'], [1, '#d9e2ee']]); c.fill(); rr(c, 0.8, 0.8, w - 1.6, h - 1.6, 8.4); c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke(); rr(c, 0, 0, w, h, 9); c.lineWidth = 0.8; c.strokeStyle = 'rgba(40,60,100,.45)'; c.stroke(); }), x - 12, y - 9); }
  function textLine(s, i, wrong, x, y, size, from, to, font) { // i: sıradaki harf; x: onun yeri
    ctx.font = size + 'px ' + font; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; var cw = ctx.measureText('m').width, k;
    rr(ctx, x - 1.5, y - size * 0.72, cw + 3, size * 1.44, 4); ctx.fillStyle = lin(ctx, 0, y - size * 0.7, 0, y + size * 0.7, wrong ? [[0, '#ffb3aa'], [1, '#ff7d70']] : [[0, '#d3efff'], [1, '#8fd0ff']]); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = wrong ? '#d02a1a' : '#2f8fe0'; ctx.stroke();
    for (k = Math.max(0, i - from); k < Math.min(s.length, i + to); k++) { ctx.fillStyle = k < i ? '#93a19a' : k === i ? '#8f0000' : '#c01212'; ctx.fillText(k === i && s[k] === ' ' ? '␣' : s[k], x + (k - i) * cw, y + 1); }
    return cw;
  }
  function countdown(title, n, goal, how) {
    ctx.fillStyle = rad(ctx, W / 2, 140, 40, 560, [[0, 'rgba(10,18,40,.62)'], [1, 'rgba(6,10,24,.86)']]); ctx.fillRect(0, 0, W, H); var f = n - Math.floor(n), k = calm ? 1 : 1 + 0.35 * Math.pow(f, 3), num = String(Math.max(1, Math.ceil(n)));
    label(ctx, title, W / 2, 58, 26, '#fff'); ctx.save(); ctx.translate(W / 2, 140); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.arc(0, 0, 47, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#34d399'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 47, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, f)); ctx.stroke();
    ctx.scale(k, k); ctx.shadowColor = 'rgba(52,211,153,.9)'; ctx.shadowBlur = 18 * view; label(ctx, num, 0, 3, 62, '#fff'); ctx.restore();
    if (goal) label(ctx, goal, W / 2, 216, 17, '#a7f3d0'); label(ctx, how, W / 2, 246, 13, '#dbe5f5', 'center', 'normal');
  }

  // ------------------------------------------------------------------ piyano
  var PIANO = { top: 40, y: 200 }; // yazı şeridinin altı, tuşların üstü
  function stage() { // konser salonu: kadife perde, spot ışıkları, cilalı kapak
    prepare();
    put(layer('stage', W, PIANO.y, function (c) {
      var R = seeded(44), h = PIANO.y, i; pixels(c, 0, 0, W, h, Math.min(view, 1.5), function (x, y, p) { // perde kıvrımları
        var u = x + Math.sin(y / 70 + x / 50) * 3, f = Math.sin(u / 11 + Math.sin(u / 37) * 1.7) * 0.5 + 0.5, e = Math.pow(Math.abs(x - W / 2) / (W / 2), 1.7), v = (0.12 + f * f * 0.62) * (0.5 + e * 0.7) * (1.05 - y / h * 0.45), g = 0.94 + at(fine, x * 2, y * 0.6) * 0.12; p[0] = (10 + 150 * v) * g; p[1] = (12 + 18 * v) * g; p[2] = (26 + 48 * v) * g; p[3] = 1;
      });
      c.globalCompositeOperation = 'lighter';
      var L = [[150, -0.32, 255, 190, 120], [370, -0.1, 130, 185, 255], [580, 0.12, 255, 150, 205], [800, 0.34, 255, 212, 130]];
      pixels(c, 0, 0, W, h, 1, function (x, y, p) { // kenarı yumuşak spot ışıkları
        var r = 0, g = 0, b = 0; L.forEach(function (l) { var d = (x - l[0] + l[1] * (y + 20) * 1.9) / (8 + (y + 20) * 0.34), a = Math.exp(-d * d * 1.6) * (0.5 - y / h * 0.3); r += l[2] * a; g += l[3] * a; b += l[4] * a; });
        var n = 0.8 + at(big, x * 0.8, y * 1.2) * 0.45, m = Math.max(r, g, b, 1); p[0] = r / m * 255; p[1] = g / m * 255; p[2] = b / m * 255; p[3] = clamp(m / 255 * n, 0, 1);
      });
      for (i = 0; i < 46; i++) { var x = R() * W, y = 44 + R() * 130, r = 2 + R() * 9, col = ['#ffcf87', '#86b7ff', '#ff9ccc'][R() * 3 | 0]; c.fillStyle = rad(c, x, y, 0, r, [[0, rgba(col, 0.1)], [0.82, rgba(col, 0.13)], [1, rgba(col, 0)]]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
      c.globalCompositeOperation = 'source-over'; c.fillStyle = lin(c, 0, h - 60, 0, h, [[0, 'rgba(4,6,14,0)'], [1, 'rgba(4,6,14,.75)']]); c.fillRect(0, h - 60, W, 60);
    }), 0, 0);
    if (!calm) { var t = now(); ctx.fillStyle = '#ffe9c4'; for (var i = 0; i < 26; i++) { var q = i * 97.3, y = 190 - ((t * (4 + i % 5) + q) % 150), x = (q * 7.7 + Math.sin(t * 0.4 + i) * 14) % W; ctx.globalAlpha = 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2)); ctx.beginPath(); ctx.arc(x, y, 0.6 + i % 3 * 0.4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } // ışıkta uçuşan toz
  }
  function fallboard() { // tuşların arkasındaki cilalı kapak ve kırmızı keçe
    put(layer('fallboard', W, 14, function (c) {
      c.fillStyle = lin(c, 0, 0, 0, 10, [[0, '#5a6070'], [0.1, '#20242e'], [0.45, '#0a0c11'], [0.7, '#262b37'], [1, '#050608']]); c.fillRect(0, 0, W, 10); c.fillStyle = lin(c, 0, 0, W, 0, [[0, 'rgba(255,190,120,.2)'], [0.3, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,220,170,.28)'], [0.7, 'rgba(255,255,255,0)'], [1, 'rgba(140,180,255,.2)']]); c.fillRect(0, 0, W, 10);
      c.font = 'italic bold 8px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = lin(c, 0, 1, 0, 9, [[0, '#fff0b8'], [0.5, '#e0a93a'], [1, '#8f5f12']]); c.fillText('10 Parmak', W / 2, 5.2);
      pixels(c, 0, 10, W, 4, view, function (x, y, p) { var v = 0.7 + at(fine, x * 6, y * 6) * 0.5; p[0] = 170 * v; p[1] = 22 * v; p[2] = 34 * v; p[3] = 1; });
    }), 0, PIANO.y - 10);
  }
  function whiteKey(k, down, glow) {
    var y = PIANO.y + 4, h = H - y, w = k.w, d = down * 3;
    if (down < 0.02 && !glow) { put(layer('wk' + w.toFixed(2), w, h, function (c) { ivory(c, w, h, 0); }), k.x, y); return; }
    ctx.save(); ctx.translate(k.x, y); ivory(ctx, w, h, d); if (glow) { rr(ctx, 0.6, -4, w - 1.2, h - 4 + d, 3.5); ctx.fillStyle = lin(ctx, 0, 0, 0, h, [[0, rgba(glow.c, 0.95 * glow.a)], [0.55, rgba(glow.c, 0.5 * glow.a)], [1, rgba(glow.c, 0.22 * glow.a)]]); ctx.fill(); } ctx.restore();
  }
  function ivory(c, w, h, d) { // fildişi tuş: hafif sarımsı, ön yüzü ayrı, yanında ince gölge
    c.fillStyle = '#0b0c10'; c.fillRect(0, 0, w, h); var f = h - 7 + d; rr(c, 0.55, -5, w - 1.1, f + 5, 3); c.fillStyle = lin(c, 0, 0, 0, f, [[0, '#b9b4a8'], [0.12, '#e9e5da'], [0.5, '#fbf9f2'], [0.94, '#fffefa'], [1, '#e8e4d8']]); c.fill();
    c.fillStyle = lin(c, 0, 0, w, 0, [[0, 'rgba(255,255,255,.9)'], [0.05, 'rgba(255,255,255,0)'], [0.9, 'rgba(90,80,60,0)'], [1, 'rgba(90,80,60,' + (d ? 0.5 : 0.28) + ')']]); c.fill(); if (d) { c.fillStyle = lin(c, 0, 0, 9, 0, [[0, 'rgba(20,16,10,.42)'], [1, 'rgba(20,16,10,0)']]); c.fillRect(0.55, 0, 9, f - 2); }
    c.fillStyle = lin(c, 0, f, 0, h, [[0, '#cfc9ba'], [0.25, '#b3ac9b'], [1, '#6f6a5e']]); c.fillRect(0.55, f, w - 1.1, h - f);
  }
  function blackKey(k, down, glow) {
    var y = PIANO.y + 3, w = k.w, h = 58, d = down * 3; ctx.save(); ctx.translate(k.x, y);
    ctx.drawImage(layer('bks' + w.toFixed(2), w + 24, h + 20, function (c) { c.shadowColor = 'rgba(0,0,0,.62)'; c.shadowBlur = 5 * view; c.shadowOffsetX = 3.5 * view; c.shadowOffsetY = 4 * view; rr(c, 8, 0, w - 1, h - 1, 3); c.fillStyle = '#000'; c.fill(); }), -8, d * 0.3 - 2, w + 24, h + 20); // beyaz tuşa düşen gölge
    ctx.drawImage(layer('bk' + w.toFixed(2), w, h + 2, function (c) {
      rr(c, 0, -5, w, h + 6, 3.5); c.fillStyle = lin(c, 0, 0, w, 0, [[0, '#3c4048'], [0.1, '#101216'], [0.88, '#08090b'], [1, '#000']]); c.fill();
      rr(c, w * 0.11, -5, w * 0.78, h - 4, 3); c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#0d0f13'], [0.45, '#23272f'], [0.8, '#3a404b'], [0.87, '#59616e'], [0.9, '#15171b'], [1, '#15171b']]); c.fill();
      c.fillStyle = lin(c, w * 0.16, 0, w * 0.5, 0, [[0, 'rgba(255,255,255,.42)'], [0.4, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]); rr(c, w * 0.17, 2, w * 0.3, h - 17, 2); c.fill();
      c.fillStyle = lin(c, 0, h - 8, 0, h, [[0, '#4a515d'], [0.3, '#1d2026'], [1, '#050506']]); rr(c, w * 0.08, h - 8, w * 0.84, 8, 2.5); c.fill();
    }), 0, d - 2, w, h + 2);
    if (glow) { rr(ctx, w * 0.08, -2, w * 0.84, h + d, 3); ctx.fillStyle = lin(ctx, 0, 0, 0, h, [[0, rgba(glow.c, glow.a)], [1, rgba(glow.c, 0.55 * glow.a)]]); ctx.fill(); } ctx.restore();
  }
  // Akan nota: camdan ışıklı çubuk. st: 0 çalındı, 1 bekliyor, 2 sırada
  function note(x, y, w, h, color, st, wrong) {
    var o = ctx.globalAlpha, a = (st === 0 ? 0.28 : 1) * o, edge = wrong ? '#ff6b6b' : '#ffffff'; ctx.save();
    if (st) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (st === 2 ? 0.4 : 0.16) * o; [9, 5].forEach(function (g) { rr(ctx, x - g, y - g, w + 2 * g, h + 2 * g, 8 + g); ctx.fillStyle = rgba(color, 0.5); ctx.fill(); }); ctx.globalCompositeOperation = 'source-over'; }
    ctx.globalAlpha = a; rr(ctx, x, y, w, h, 7); ctx.fillStyle = lin(ctx, 0, y, 0, y + h, [[0, tint(color, '#ffffff', 0.42)], [0.18, tint(color, '#ffffff', 0.12)], [0.75, color], [1, tint(color, '#000000', 0.34)]]); ctx.fill();
    ctx.fillStyle = lin(ctx, x, 0, x + w, 0, [[0, 'rgba(255,255,255,.5)'], [0.16, 'rgba(255,255,255,.06)'], [0.84, 'rgba(0,0,0,.02)'], [1, 'rgba(0,0,0,.35)']]); ctx.fill(); rr(ctx, x + 4, y + 2.4, w - 8, Math.min(5, h * 0.3), 2.5); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill();
    rr(ctx, x, y, w, h, 7); ctx.lineWidth = st === 2 ? 2.6 : 1; ctx.strokeStyle = st === 2 ? edge : 'rgba(255,255,255,.5)'; ctx.stroke(); ctx.restore();
  }
  function beam(k, a, color) { // basılan tuştan yükselen ışık
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lin(ctx, 0, PIANO.y, 0, PIANO.top, [[0, rgba(color, 0.62 * a)], [0.5, rgba(color, 0.16 * a)], [1, rgba(color, 0)]]); ctx.fillRect(k.x, PIANO.top, k.w, PIANO.y - PIANO.top); var cx = k.x + k.w / 2; ctx.fillStyle = rad(ctx, cx, PIANO.y, 0, 46, [[0, rgba([255, 255, 255], 0.85 * a)], [0.25, rgba(color, 0.55 * a)], [1, rgba(color, 0)]]); ctx.fillRect(cx - 46, PIANO.y - 46, 92, 46); ctx.globalCompositeOperation = 'source-over';
  }

  APP.HD = {
    use: function (c, v, still) { ctx = c; calm = still; if (v !== view) { view = v; store = {}; stored = 0; } }, // her kareden önce: tuval, ölçek, hareketi azalt
    reset: function () { parts = []; CARS = {}; }, PIANO: PIANO,
    sky: sky, clouds: drawClouds, ground: drawGround, night: night, road: road, car: car, stadium: stadium, runner: runner, pill: pill,
    keycap: keycap, tile: drawTile, fallingKey: fallingKey, balloon: drawBalloon, burst: burst, step: step, drawParts: drawParts, floatLabel: floatLabel,
    panel: panel, textLine: textLine, countdown: countdown, stage: stage, fallboard: fallboard, whiteKey: whiteKey, blackKey: blackKey, note: note, beam: beam,
    layer: layer, put: put, strip: strip, pixels: pixels, at: function (kind, x, y) { prepare(); return at(kind === 'ince' ? fine : big, x, y); }
  };
})();
