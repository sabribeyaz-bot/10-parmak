// 10 Parmak — Duvar yık oyununun görüntüsü: her tuğlasında bir harf olan gerçekçi duvar, düşen tuğlalar, toz ve moloz.
// Cümleler yan yana örülür, her cümlenin tuğlaları ayrı renktedir. Kelime araları harfsiz dar tuğladır (boşluk tuşu).
// Oyun kuralları oyunlar.js ve agyaris.js içindedir. Buradaki draw(), duvarın yeni durumunu bir önceki çizimle
// karşılaştırıp yıkılma efektlerini kendisi başlatır; bu yüzden bilgisayarın ve ağdaki rakiplerin duvarları da aynı şekilde yıkılır.
(function () {
  'use strict';
  var APP = window.APP, W = 944, H = 300, GROUND = H - 24, FONT = '"Segoe UI", "DejaVu Sans", Verdana, Tahoma, sans-serif';
  var ctx, view = 1, calm = false;
  var walls = [], pieces = [], dust = [], rubble = null, lastThud = 0;
  var MAX_PIECES = 240, MAX_DUST = 110;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function px(v) { return Math.round(v * view); }
  function normal() { ctx.setTransform(view, 0, 0, view, 0, 0); }
  function dark() { return document.body.classList.contains('dark'); }

  // ------------------------------------------------------------------ doku
  // Kenarları birleşen gürültü: kaba (leke), ince (pürüz) ve kum tanesi
  var N = 512, coarse = null, fine = null, grain = null;
  function noise(cells, octaves) {
    var out = new Float32Array(N * N), amp = 1, sum = 0;
    for (var o = 0; o < octaves; o++, cells *= 2, amp *= 0.5) {
      var g = new Float32Array(cells * cells), step = cells / N; sum += amp;
      for (var i = 0; i < g.length; i++) g[i] = Math.random();
      for (var y = 0; y < N; y++) {
        var fy = y * step, y0 = fy | 0, ty = fy - y0, r0 = y0 * cells, r1 = (y0 + 1) % cells * cells; ty = ty * ty * (3 - 2 * ty);
        for (var x = 0; x < N; x++) {
          var fx = x * step, x0 = fx | 0, x1 = (x0 + 1) % cells, tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
          var a = g[r0 + x0] + (g[r0 + x1] - g[r0 + x0]) * tx, b = g[r1 + x0] + (g[r1 + x1] - g[r1 + x0]) * tx;
          out[y * N + x] += (a + (b - a) * ty) * amp;
        }
      }
    }
    for (var k = 0; k < out.length; k++) out[k] /= sum;
    return out;
  }
  function prepare() {
    if (coarse) return;
    coarse = noise(6, 4); fine = noise(64, 3); grain = new Float32Array(N * N);
    for (var i = 0; i < grain.length; i++) grain[i] = Math.random();
  }
  // Cümle renkleri: yan yana gelenler kolay ayırt edilsin
  var TONES = [[146, 66, 50], [92, 110, 132], [172, 136, 84], [100, 122, 88], [126, 86, 112], [76, 116, 116], [170, 100, 64], [112, 102, 94]];

  // Duvarın tuğla ve derz dokusu, ekran pikseliyle birebir: önce yükseklik, sonra sol üstten gelen ışıkla renk
  function paintBricks(B) {
    var w = B.pw, h = B.ph, tex = canvas(w, h), c = tex.getContext('2d'), img = c.createImageData(w, h), d = img.data;
    var hgt = new Float32Array(w * h), kind = new Uint8Array(w * h), ch = B.ch * view, joint = Math.max(0.6, ch * 0.05), soft = Math.max(1, ch * 0.1), M = N - 1;
    var ox = Math.random() * N | 0, oy = Math.random() * N | 0, tone = [];
    B.cells.forEach(function (list, no) {
      list.forEach(function (q) {
        var base = TONES[no % TONES.length], v = rnd(0.86, 1.14), id = tone.push([base[0] * v, base[1] * v * rnd(0.96, 1.04), base[2] * v * rnd(0.95, 1.06)]);
        var hx = q.pw / 2, hy = q.ph / 2, rad = Math.min(ch * 0.13, view * 2), bump = rnd(0.9, 1.05), sx = Math.random() * N | 0;
        id = (id - 1) % 255 + 1;
        for (var y = 0; y < q.ph; y++) for (var x = 0; x < q.pw; x++) {
          var X = q.px + x, Y = q.py + y, n = fine[((Y + oy) & M) * N + ((X + ox) & M)], k = Y * w + X;
          var qx = Math.abs(x + 0.5 - hx) - (hx - joint - rad), qy = Math.abs(y + 0.5 - hy) - (hy - joint - rad); // yuvarlak köşeli tuğla
          var dist = rad - (qx > 0 && qy > 0 ? Math.sqrt(qx * qx + qy * qy) : Math.max(qx, qy)) - (n - 0.42) * Math.min(ch * 0.12, view * 2);
          if (dist <= 0) hgt[k] = 0.12 + n * 0.22;
          else {
            var e = dist < soft ? dist / soft : 1, pit = coarse[((y * 3 + sx) & M) * N + ((x * 3 + sx) & M)];
            hgt[k] = 0.3 + (e * (2 - e) * 0.7 + (n - 0.5) * 0.24 - (pit < 0.33 ? (0.33 - pit) * 1.8 : 0)) * bump; kind[k] = id;
          }
        }
      });
    });
    var str = Math.max(1.1, ch / 22);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var k = y * w + x, z = hgt[k], l = x ? hgt[k - 1] : z, u = y ? hgt[k - w] : z, r = x < w - 1 ? hgt[k + 1] : z, b = y < h - 1 ? hgt[k + w] : z;
      var light = 1 + clamp(((z - l) * 0.55 + (z - u) * 0.8 + (r - z) * 0.35 + (b - z) * 0.5) * str * 0.6, -0.5, 0.26);
      var g = grain[((y * 7 + oy) & M) * N + ((x * 3 + ox + y) & M)], s = coarse[((y >> 1) + oy & M) * N + ((x >> 1) + ox & M)], f = fine[((y + ox) & M) * N + ((x + oy) & M)], R, Gc, Bc;
      if (kind[k]) {
        var t = tone[kind[k] - 1], m = (0.8 + f * 0.4) * (0.94 + g * 0.12) * (0.74 + s * 0.52);
        if (g > 0.985) m *= 0.62; else if (g < 0.008) m *= 1.3;
        R = t[0] * m; Gc = t[1] * m; Bc = t[2] * m;
        var lime = s * 0.6 + f * 0.4 - 0.6; if (lime > 0) { lime = Math.min(0.3, lime * 2.6); R += (206 - R) * lime; Gc += (190 - Gc) * lime; Bc += (172 - Bc) * lime; } // kireç lekesi
      } else { var q2 = (0.68 + f * 0.36) * (0.9 + g * 0.2) * (0.8 + s * 0.3); R = 184 * q2; Gc = 172 * q2; Bc = 154 * q2; }
      light *= 1.04 - 0.16 * y / h; k *= 4;
      d[k] = R * light; d[k + 1] = Gc * light; d[k + 2] = Bc * light; d[k + 3] = 255;
    }
    c.putImageData(img, 0, 0); return tex;
  }
  // Tuğlaların üstüne boyayla yazılmış harfler
  function letter(c, s, x, y, fs, color) {
    c.font = 'bold ' + fs + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = Math.max(1.2, fs * 0.2); c.strokeStyle = 'rgba(28,12,8,.8)'; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
  }
  function paintLetters(B) {
    var t = canvas(B.pw, B.ph), c = t.getContext('2d'); c.setTransform(view, 0, 0, view, -B.x * view, -B.y * view);
    B.cells.forEach(function (list) { list.forEach(function (q) { if (q.s !== ' ') letter(c, q.s, q.x + q.w / 2, q.y + q.h / 2 + q.h * 0.04, B.fs, '#fff8e8'); }); });
    return t;
  }

  // ------------------------------------------------------------------ duvarın yapısı
  function weight(s) { return s === ' ' ? 0.6 : 1; }
  // Kelimeleri bölmeden n satıra en dengeli dağılım: [satırların başladığı kelimeler], fark
  function balance(sizes, n) {
    var T = sizes.length, sum = [0], mean, best = [], from = [];
    sizes.forEach(function (v, i) { sum[i + 1] = sum[i] + v; }); mean = sum[T] / n;
    for (var r = 0; r <= n; r++) { best[r] = []; from[r] = []; for (var j = 0; j <= T; j++) {
      best[r][j] = r || j ? Infinity : 0;
      if (r) for (var i = r - 1; i < j; i++) { var d = sum[j] - sum[i] - mean, v = best[r - 1][i] + d * d; if (v < best[r][j]) { best[r][j] = v; from[r][j] = i; } }
    } }
    var cuts = [], e = T; for (r = n; r > 0; r--) { e = from[r][e]; cuts.unshift(e); }
    return { cuts: cuts, cost: Math.sqrt(best[n][T] / n) / mean };
  }
  // texts: cümleler. Tuğla başına bir harf; satır sayısı, tuğlalar gerçek tuğla oranında olacak şekilde seçilir.
  function build(texts, x, y, w, h) {
    var words = [], B = { x: x, y: y, w: w, h: h, cells: [], segs: [], hold: 0, cur: -1 }, total = 0, pick = null;
    texts.forEach(function (s, i) { for (var k = 0; k < s.length;) { var e = s.indexOf(' ', k); e = e < 0 ? s.length : e + 1; var v = 0; for (var z = k; z < e; z++) v += weight(s[z]); words.push({ i: i, k: k, e: e, v: v }); total += v; k = e; } });
    var sizes = words.map(function (o) { return o.v; });
    for (var n = 2; n <= Math.min(16, words.length); n++) {
      var ratio = w * n / total / (h / n), b = balance(sizes, n), cost = Math.abs(Math.log(ratio / 1.7)) + b.cost;
      if (!pick || cost < pick.cost) pick = { cost: cost, cuts: b.cuts, n: n };
    }
    if (!pick) pick = { cuts: [0], n: 1 };
    B.rows = pick.n; B.ch = h / B.rows; B.prog = texts.map(function () { return 0; });
    texts.forEach(function (s, i) { B.cells[i] = []; });
    var thin = Infinity;
    pick.cuts.forEach(function (c0, r) {
      var row = [], c1 = r < pick.n - 1 ? pick.cuts[r + 1] : words.length, sum = 0, at = x, last = null;
      words.slice(c0, c1).forEach(function (o) { for (var k = o.k; k < o.e; k++) row.push({ i: o.i, k: k, s: texts[o.i][k], v: weight(texts[o.i][k]) }); });
      if (r % 2 && row.length > 2) { row[0].v *= 0.7; row[row.length - 1].v *= 1.3; } // düşey derzler üst üste gelmesin
      row.forEach(function (q) { sum += q.v; });
      row.forEach(function (q) {
        q.x = at; q.y = y + r * B.ch; q.w = w * q.v / sum; q.h = B.ch; at += q.w; if (q.s !== ' ') thin = Math.min(thin, q.w);
        if (!last || last.i !== q.i) { last = { i: q.i, r: r, k0: q.k, dy: 0, to: 0, vy: 0 }; B.segs.push(last); }
        last.k1 = q.k; q.seg = last; B.cells[q.i][q.k] = q;
      });
    });
    B.fs = Math.min(B.ch * 0.7, thin * 0.86);
    walls.push(B); return B;
  }
  function render(B) { // ekran ölçeği değişince doku yeniden hazırlanır
    if (B.view === view) return;
    prepare(); B.view = view; B.pw = px(B.w); B.ph = px(B.h);
    B.cells.forEach(function (list) { list.forEach(function (q) {
      q.px = px(q.x - B.x); q.py = px(q.y - B.y); q.pw = Math.min(B.pw, px(q.x + q.w - B.x)) - q.px; q.ph = Math.min(B.ph, px(q.y + q.h - B.y)) - q.py;
    }); });
    B.tex = paintBricks(B); B.txt = paintLetters(B);
  }
  function first(B, g) { return Math.max(g.k0, B.prog[g.i]); } // parçanın ayakta kalan ilk tuğlası (hiç kalmadıysa k1'den büyük)
  function box(B, g) { var a = B.cells[g.i][first(B, g)], b = B.cells[g.i][g.k1]; return { x: a.x, y: a.y + g.dy, w: b.x + b.w - a.x, h: a.h }; }
  // Altı tümüyle boşalan parçalar aşağı oturur. Satırlar bozulmasın diye cümlenin o satırdaki parçası birlikte iner.
  // Yer yalnızca ayaktaki tuğlalara bağlıdır, bu yüzden ağdaki herkes aynı duvarı görür.
  function settle(B) {
    var low = [];
    for (var i = B.segs.length - 1; i >= 0; i--) {
      var g = B.segs[i]; if (first(B, g) > g.k1) continue;
      var b = box(B, g), s = 0;
      low.forEach(function (o) { if (o.r > g.r && o.x0 < b.x + b.w - 0.5 && o.x1 > b.x + 0.5) s = Math.max(s, o.s + 1); });
      low.push({ r: g.r, x0: b.x, x1: b.x + b.w, s: s });
      var to = (B.rows - 1 - g.r - s) * B.ch; if (to > g.to + 0.1) { g.to = to; B.hold = 0.1; } if (calm) g.dy = g.to;
    }
  }

  // ------------------------------------------------------------------ parçalar ve toz
  function shard(x, y, B, power, tone) { // tone: kırıldığı tuğlanın rengi
    if (pieces.length >= MAX_PIECES) return;
    var s = rnd(0.06, 0.18) * B.ch + 1.1, pts = [], n = 4 + (Math.random() * 3 | 0), c = tone, v = rnd(0.75, 1.2);
    for (var i = 0; i < n; i++) { var a = (i + rnd(-0.3, 0.3)) / n * 6.283, r = s * rnd(0.65, 1.25); pts.push(Math.cos(a) * r, Math.sin(a) * r * 0.8); }
    var mortar = Math.random() < 0.2, col = mortar ? [178, 166, 148] : c;
    pieces.push({ x: x, y: y, vx: rnd(-1, 1) * 95 * power, vy: rnd(-150, 20) * power, a: rnd(0, 6), va: rnd(-11, 11), pts: pts, half: s * 0.6, floor: rnd(GROUND + 2, H - 2), hits: 0,
      color: 'rgb(' + col.map(function (z) { return Math.min(255, z * v) | 0; }).join() + ')', side: 'rgb(' + col.map(function (z) { return z * v * 0.5 | 0; }).join() + ')' });
  }
  function brick(B, q, dy, power) {
    if (pieces.length >= MAX_PIECES) return;
    pieces.push({ x: q.x + q.w / 2, y: q.y + dy + q.h / 2, vx: rnd(-1, 1) * 48 * power, vy: rnd(-70, 25) * power, a: 0, va: rnd(-4.5, 4.5) * power, tex: B.tex, txt: q.s === ' ' ? null : B.txt, tone: TONES[q.i % TONES.length], sx: q.px, sy: q.py, sw: q.pw, sh: q.ph, w: q.w, h: q.h, half: q.h * 0.45,
      floor: rnd(GROUND + 1, H - 4), hits: 0, B: B, side: 'rgb(' + TONES[q.i % TONES.length].map(function (z) { return z * 0.45 | 0; }).join() + ')' });
  }
  var puffs = [];
  function puffSprite() {
    if (!puffs.length) for (var k = 0; k < 4; k++) {
      var c = canvas(96, 96), g = c.getContext('2d');
      for (var i = 0; i < 26; i++) {
        var a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * 26, x = 48 + Math.cos(a) * r, y = 48 + Math.sin(a) * r, s = rnd(12, 24), l = rnd(-22, 20), f = g.createRadialGradient(x, y, 0, x, y, s);
        var col = (204 + l | 0) + ',' + (184 + l | 0) + ',' + (164 + l | 0); f.addColorStop(0, 'rgba(' + col + ',.34)'); f.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = f; g.fillRect(0, 0, 96, 96);
      }
      puffs.push(c);
    }
    return puffs[Math.random() * puffs.length | 0];
  }
  function puff(x, y, size, alpha, power, life) {
    if (dust.length >= MAX_DUST) return;
    life *= rnd(0.75, 1.25);
    dust.push({ x: x, y: y, vx: rnd(-1, 1) * 34 * power, vy: rnd(-26, 6) * power, s: size * rnd(0.6, 1), grow: size * rnd(1, 1.9), a: rnd(0, 6), va: rnd(-0.6, 0.6), alpha: alpha, life: life, max: life, img: puffSprite() });
  }
  // Yazılan her harfte o harfin tuğlası duvardan kopar
  function chip(B, q, mine) {
    if (calm) return;
    var dy = q.seg.dy, k = mine ? 1 : 0.7, tone = TONES[q.i % TONES.length]; brick(B, q, dy, k);
    for (var j = 0; j < (mine ? 7 : 2); j++) shard(q.x + Math.random() * q.w, q.y + dy + Math.random() * q.h, B, 0.9 * k, tone);
    for (j = 0; j < (mine ? 2 : 1); j++) puff(q.x + rnd(0.2, 0.8) * q.w, q.y + dy + rnd(0.3, 0.9) * q.h, B.ch * 0.95, 0.5, 0.7, 0.65);
  }
  // Cümle bitince son satırının boşluğunda büyük toz bulutu
  function cloud(B, i, mine) {
    if (calm) return;
    var list = B.cells[i], q = list[list.length - 1], a = list[q.seg.k0], m = mine ? 12 : 5;
    for (var j = 0; j < m; j++) puff(a.x + (j + Math.random()) / m * (q.x + q.w - a.x), q.y + q.seg.dy + rnd(0, 1.2) * q.h, B.ch * 1.6, 0.75, 1.1, 1.15);
    for (j = 0; j < m * 2; j++) shard(a.x + Math.random() * (q.x + q.w - a.x), q.y + q.seg.dy + Math.random() * q.h, B, 1.2, TONES[i % TONES.length]);
  }
  function bake(p) { // duran parça moloz katmanına işlenir, artık her karede hesaplanmaz
    if (!rubble || rubble.view !== view) { rubble = canvas(W * view, 60 * view); rubble.view = view; }
    var g = rubble.getContext('2d'), keep = ctx; ctx = g; piece(p, 0, -(H - 60)); ctx = keep;
  }
  function piece(p, ox, oy) {
    var c = Math.cos(p.a) * view, s = Math.sin(p.a) * view, t = Math.max(1, p.half * 0.3);
    var at = function (dx, dy) { ctx.setTransform(c, s, -s, c, (p.x + ox + dx) * view, (p.y + oy + dy) * view); };
    if (p.pts) {
      var path = function () { ctx.beginPath(); for (var i = 0; i < p.pts.length; i += 2) ctx.lineTo(p.pts[i], p.pts[i + 1]); ctx.closePath(); ctx.fill(); };
      at(t * 0.7, t); ctx.fillStyle = p.side; path(); at(0, 0); ctx.fillStyle = p.color; path(); return;
    }
    at(t * 0.8, t * 1.1); ctx.fillStyle = p.side; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    at(0, 0); ctx.drawImage(p.tex, p.sx, p.sy, p.sw, p.sh, -p.w / 2, -p.h / 2, p.w, p.h);
    if (p.txt) ctx.drawImage(p.txt, p.sx, p.sy, p.sw, p.sh, -p.w / 2, -p.h / 2, p.w, p.h);
  }
  function split(p, out) { // yere çarpan bütün tuğla küçük parçalara bölünür
    var cols = clamp(Math.round(p.w / 17), 2, 5), rows = clamp(Math.round(p.h / 11), 1, 4), parts = [];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) { var x0 = Math.round(p.sw * c / cols), y0 = Math.round(p.sh * r / rows); parts.push([x0, y0, Math.round(p.sw * (c + 1) / cols) - x0, Math.round(p.sh * (r + 1) / rows) - y0]); }
    parts.forEach(function (k) {
      if (k[2] < 2 || k[3] < 2) return;
      var q = Object.assign({}, p), d = (k[0] + k[2] / 2) / p.sw * 2 - 1; q.sx = p.sx + k[0]; q.sy = p.sy + k[1]; q.sw = k[2]; q.sh = k[3]; q.w = p.w * k[2] / p.sw; q.h = p.h * k[3] / p.sh; q.half = q.h * 0.45;
      q.x = p.x + d * p.w * 0.4; q.vx = p.vx * 0.5 + d * rnd(10, 80); q.vy = -Math.abs(p.vy) * rnd(0.1, 0.34); q.va = rnd(-8, 8); q.hits = 1; q.floor = rnd(GROUND + 5, H - 1); out.push(q);
    });
    for (var j = 0; j < 3; j++) shard(p.x, p.y, p.B, 0.8, p.tone);
    if (Math.random() < 0.5) puff(p.x, p.floor, 14, 0.45, 0.7, 0.7);
  }
  function step(dt) {
    walls.forEach(function (B) {
      if ((B.hold -= dt) > 0) return;
      B.segs.forEach(function (g) {
        if (g.dy >= g.to || first(B, g) > g.k1) return;
        g.vy += 1300 * dt; g.dy += g.vy * dt; if (g.dy < g.to) return;
        g.dy = g.to; g.vy = 0; var b = box(B, g), y = b.y + b.h;
        for (var j = 0; j < 5; j++) puff(b.x + (j + 0.5) / 5 * b.w, y - 2, B.ch * 0.8, 0.45, 0.8, 0.7);
        for (j = 0; j < 4; j++) shard(b.x + Math.random() * b.w, y - 3, B, 0.6, TONES[g.i % TONES.length]);
        if (performance.now() - lastThud > 70) { lastThud = performance.now(); APP.SND.thud(B.mine ? 1 : 0.35); }
      });
    });
    var list = pieces, more = []; pieces = [];
    list.forEach(function (p) {
      p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.x < -40 || p.x > W + 40) return;
      if (p.y + p.half >= p.floor && p.vy > 0) {
        p.y = p.floor - p.half;
        if (p.tex && !p.hits) { split(p, more); return; }
        if (++p.hits > 2 || p.vy < 60) { p.a = Math.round(p.a / Math.PI) * Math.PI + rnd(-0.22, 0.22); bake(p); return; }
        p.vy *= -rnd(0.18, 0.34); p.vx *= 0.55; p.va *= 0.5;
      }
      more.push(p);
    });
    pieces = more.concat(pieces);
    dust = dust.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.6 * dt; p.s += p.grow * dt; p.a += p.va * dt; return p.life > 0; });
  }

  // ------------------------------------------------------------------ çizim
  // Arka plan: gökyüzü, bulutlar, uzak tepeler ve taşlı zemin. Yıkılan yerlerden görünür.
  var back = null;
  function scene() {
    var key = view + (dark() ? 'd' : 'l');
    if (!back || back.key !== key) {
      prepare(); back = canvas(W * view, H * view); back.key = key;
      var c = back.getContext('2d'), night = dark(), g, x, y, k; c.scale(view, view);
      g = c.createLinearGradient(0, 0, 0, GROUND); (night ? [[0, '#26334a'], [0.6, '#5a6580'], [1, '#a98a80']] : [[0, '#8fbfe8'], [0.6, '#cfe4f4'], [1, '#f3ead8']]).forEach(function (s) { g.addColorStop(s[0], s[1]); });
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      var small = canvas(236, 75), sc = small.getContext('2d'), im = sc.createImageData(236, 75); // bulutlar
      for (y = 0; y < 75; y++) for (x = 0; x < 236; x++) { k = (y * 236 + x) * 4; var a = clamp((coarse[(y * 3 & 511) * N + (x + 40)] - 0.5) * 5, 0, 1) * (1 - y / 75); im.data[k] = im.data[k + 1] = im.data[k + 2] = night ? 150 : 255; im.data[k + 3] = a * (night ? 90 : 215); }
      sc.putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, W, 250);
      (night ? ['#5d6377', '#434e58', '#2f3c3c'] : ['#a9bfcc', '#86a58f', '#5f8558']).forEach(function (col, i) { // tepeler
        c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
        for (x = 0; x <= W; x += 4) c.lineTo(x, 188 + i * 30 - Math.sin(x / (170 - i * 35) + i * 2) * (16 - i * 3) - coarse[(i * 90 + 20) * N + (x >> 1)] * 26);
        c.lineTo(W, H); c.fill();
      });
      var gh = H - GROUND + 6, gw = Math.round(W * view), gc = canvas(gw, gh * view), gg = gc.getContext('2d'); im = gg.createImageData(gc.width, gc.height); // zemin
      for (y = 0; y < gc.height; y++) for (x = 0; x < gw; x++) {
        k = (y * gw + x) * 4; var f = fine[(y * 2 & 511) * N + (x & 511)], q = grain[(y * 5 & 511) * N + (x * 3 + y & 511)], v = (0.55 + f * 0.6 + (q - 0.5) * 0.16) * (night ? 0.6 : 1) * (0.72 + 0.34 * y / gc.height);
        im.data[k] = 150 * v; im.data[k + 1] = 136 * v; im.data[k + 2] = 116 * v; im.data[k + 3] = 255;
      }
      gg.putImageData(im, 0, 0); c.drawImage(gc, 0, GROUND - 6, W, gh);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(back, 0, 0); normal();
  }
  // Duvarın kalınlığı: soldan ve üstten görünen yüzler
  function shade(c, k) { return 'rgb(' + c.map(function (z) { return Math.min(255, z * k) | 0; }).join() + ')'; }
  function depth(b, t, tone) {
    var x = b.x, y = b.y, u = t * 0.75;
    ctx.fillStyle = shade(tone, 1.3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - t, y - u); ctx.lineTo(x + b.w - t, y - u); ctx.lineTo(x + b.w, y); ctx.fill();
    ctx.fillStyle = shade(tone, 0.5); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - t, y - u); ctx.lineTo(x - t, y + b.h - u); ctx.lineTo(x, y + b.h); ctx.fill();
    ctx.strokeStyle = 'rgba(190,172,150,.55)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x, y + b.h); ctx.lineTo(x - t, y + b.h - u); ctx.stroke();
  }
  // prog: her cümleden kaç harf yıkıldı, cur: yazılan cümle (-1: seçilmedi)
  function draw(B, prog, cur, mine) {
    render(B); B.mine = !!mine; B.cur = cur;
    var changed = false, fell = 0, done = 0;
    prog.forEach(function (n, i) {
      var list = B.cells[i], was = B.prog[i]; n = Math.min(n, list.length); if (n === was) return;
      for (var k = was; k < n; k++) { chip(B, list[k], mine); fell++; }
      B.prog[i] = n; changed = true; if (n === list.length) { cloud(B, i, mine); done++; }
    });
    if (changed) { settle(B); if (done) APP.SND.crash(mine ? 1 : 0.3); else if (mine && fell) APP.SND.chip(); }

    var t = Math.min(7, B.ch * 0.32), live = B.segs.filter(function (g) { return first(B, g) <= g.k1; }), X = px(B.x), Y = px(B.y);
    if (B.y + B.h < GROUND - 3) { ctx.fillStyle = '#6f7782'; ctx.fillRect(B.x - t - 3, B.y + B.h, B.w + t + 6, 3.5); ctx.fillStyle = '#b9c0c9'; ctx.fillRect(B.x - t - 3, B.y + B.h, B.w + t + 6, 1.2); } // havadaki duvarın beton rafı
    ctx.fillStyle = 'rgba(20,14,10,.34)'; // yerdeki gölge
    live.forEach(function (g) { var b = box(B, g); if (b.y + b.h > B.y + B.h - 1) ctx.fillRect(b.x - t, B.y + B.h - 1, b.w + t + 5, 4); });
    live.forEach(function (g) { depth(box(B, g), t, TONES[g.i % TONES.length]); });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    live.forEach(function (g) {
      var a = B.cells[g.i][first(B, g)], b = B.cells[g.i][g.k1], w = b.px + b.pw - a.px, dy = px(g.dy);
      ctx.drawImage(B.tex, a.px, a.py, w, a.ph, X + a.px, Y + a.py + dy, w, a.ph);
      ctx.drawImage(B.txt, a.px, a.py, w, a.ph, X + a.px, Y + a.py + dy, w, a.ph);
    });
    normal();
    if (mine) prog.forEach(function (n, i) { // sıradaki tuğla: yazılan cümlede altın çerçeve ve çatlak, seçim yapılmadıysa her cümlenin başında ince çerçeve
      var q = B.cells[i][n]; if (!q || (cur >= 0 && cur !== i)) return;
      if (cur === i) next(B, q); else { ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.strokeRect(q.x + 1.5, q.y + q.seg.dy + 1.5, q.w - 3, q.h - 3); }
    });
  }
  function next(B, q) {
    var y = q.y + q.seg.dy, M = N - 1;
    ctx.strokeStyle = 'rgba(20,8,4,.75)';
    [0.3, 0.72].forEach(function (f, r) {
      ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(q.x, y + q.h * f);
      for (var z = 1; z <= 7; z++) ctx.lineTo(q.x + q.w * [0.75, 0.55][r] * z / 7, y + q.h * clamp(f + (grain[(q.k * 7 + r * 91 & M) * N + z] - 0.5) * 0.3, 0.05, 0.95));
      ctx.stroke();
    });
    ctx.fillStyle = 'rgba(255,214,64,.2)'; ctx.fillRect(q.x, y, q.w, q.h);
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffd83a'; ctx.strokeRect(q.x + 1.2, y + 1.2, q.w - 2.4, q.h - 2.4);
  }
  function drawFx() {
    if (!walls.length) return;
    if (rubble && rubble.view === view) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(rubble, 0, px(H - 60)); }
    pieces.forEach(function (p) { piece(p, 0, 0); });
    walls.forEach(function (B) { // düşen tuğlalar yazılan cümlenin harflerini örtmesin
      if (!B.mine || B.cur < 0 || B.view !== view) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      B.segs.forEach(function (g) {
        if (g.i !== B.cur || first(B, g) > g.k1) return;
        var a = B.cells[g.i][first(B, g)], b = B.cells[g.i][g.k1], w = b.px + b.pw - a.px;
        ctx.drawImage(B.txt, a.px, a.py, w, a.ph, px(B.x) + a.px, px(B.y) + a.py + px(g.dy), w, a.ph);
      });
      normal(); var q = B.cells[B.cur][B.prog[B.cur]]; if (q && q.s !== ' ') letter(ctx, q.s, q.x + q.w / 2, q.y + q.seg.dy + q.h * 0.54, B.fs, '#ffe85a');
    });
    dust.forEach(function (p) {
      var t = p.life / p.max, s = p.s * view / 96 * 2; ctx.globalAlpha = p.alpha * Math.min(1, (1 - t) * 8) * t;
      var c = Math.cos(p.a) * s, q = Math.sin(p.a) * s; ctx.setTransform(c, q, -q, c, p.x * view, p.y * view); ctx.drawImage(p.img, -48, -48);
    });
    ctx.globalAlpha = 1; normal();
  }

  APP.DUVAR = {
    reset: function () { walls = []; pieces = []; dust = []; rubble = null; },
    use: function (c, v, still) { ctx = c; view = v; calm = still; }, // her kareden önce: tuval, ölçek, hareketi azalt
    build: build, draw: draw, scene: scene, step: step, drawFx: drawFx
  };
})();
