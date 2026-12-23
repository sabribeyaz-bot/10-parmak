// 10 Parmak — Duvar yık oyununun görüntüsü: gerçekçi tuğla duvar, kırılıp düşen tuğlalar, toz ve moloz.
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
  var CLAY = [[152, 72, 52], [163, 82, 59], [138, 63, 48], [171, 95, 68], [122, 57, 47], [156, 88, 67], [146, 67, 50], [106, 56, 49]];

  // Duvarın tuğla ve derz dokusu, ekran pikseliyle birebir: önce yükseklik, sonra sol üstten gelen ışıkla renk
  function paintBricks(B) {
    var w = B.pw, h = B.ph, tex = canvas(w, h), c = tex.getContext('2d'), img = c.createImageData(w, h), d = img.data;
    var hgt = new Float32Array(w * h), kind = new Uint8Array(w * h), ch = B.ch * view, joint = Math.max(0.6, ch * 0.075), soft = Math.max(1, ch * 0.13), M = N - 1;
    var ox = Math.random() * N | 0, oy = Math.random() * N | 0, tone = [];
    B.cells.forEach(function (list) {
      list.forEach(function (q) {
        var base = CLAY[Math.random() * CLAY.length | 0], v = rnd(0.88, 1.12), id = tone.push([base[0] * v, base[1] * v * rnd(0.95, 1.06), base[2] * v * rnd(0.93, 1.08)]);
        var hx = q.pw / 2, hy = q.ph / 2, rad = ch * 0.13, bump = rnd(0.9, 1.05), sx = Math.random() * N | 0;
        id = (id - 1) % 255 + 1;
        for (var y = 0; y < q.ph; y++) for (var x = 0; x < q.pw; x++) {
          var X = q.px + x, Y = q.py + y, n = fine[((Y + oy) & M) * N + ((X + ox) & M)], k = Y * w + X;
          var qx = Math.abs(x + 0.5 - hx) - (hx - joint - rad), qy = Math.abs(y + 0.5 - hy) - (hy - joint - rad); // yuvarlak köşeli tuğla
          var dist = rad - (qx > 0 && qy > 0 ? Math.sqrt(qx * qx + qy * qy) : Math.max(qx, qy)) - (n - 0.42) * ch * 0.12;
          if (dist <= 0) hgt[k] = 0.12 + n * 0.22;
          else {
            var e = dist < soft ? dist / soft : 1, pit = coarse[((y * 3 + sx) & M) * N + ((x * 3 + sx) & M)];
            hgt[k] = 0.3 + (e * (2 - e) * 0.7 + (n - 0.5) * 0.24 - (pit < 0.33 ? (0.33 - pit) * 1.8 : 0)) * bump; kind[k] = id;
          }
        }
      });
    });
    var str = Math.max(1.1, ch / 13);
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
  // Tuğlaların üstüne boyayla yazılmış kelimeler
  function letters(c, s, x, y, fs, color) {
    c.font = 'bold ' + fs + 'px ' + FONT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = Math.max(2, fs * 0.24); c.strokeStyle = 'rgba(32,10,6,.82)'; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
  }
  function paintWords(B) {
    var t = canvas(B.pw, B.ph), c = t.getContext('2d'); c.setTransform(view, 0, 0, view, -B.x * view, -B.y * view);
    B.words.forEach(function (s, i) { letters(c, s, B[i].tx, B[i].y + B[i].h / 2 + 1, B.fs, '#fff6e2'); });
    return t;
  }

  // ------------------------------------------------------------------ duvarın yapısı
  // Kelimeler satırlara boylarına göre dağılır; her kelimenin altında birkaç sıra gerçek tuğla vardır (yarım tuğla kaydırmalı örgü)
  function build(words, x, y, w, h) {
    var rows = Math.max(3, Math.min(6, Math.round(words.length / 4.5))), size = function (s) { return s.length + 2; };
    var total = words.reduce(function (a, s) { return a + size(s); }, 0), R = [], run = 0, rh = h / rows, B = [];
    var per = Math.max(1, Math.round(rh / 14)), ch = rh / per, halves = Math.round(w / (ch * 1.45)), half = w / halves;
    words.forEach(function (s, i) { var r = Math.min(rows - 1, Math.floor((run + size(s) / 2) / total * rows)); (R[r] = R[r] || []).push(i); run += size(s); });
    B.words = words; B.x = x; B.y = y; B.w = w; B.h = h; B.rows = rows; B.rh = rh; B.ch = ch; B.per = per; B.half = half; B.cells = [];
    B.dy = []; B.to = []; B.vy = []; B.hold = 0; B.up = words.map(function () { return true; }); B.cur = -1; B.n = 0;
    R.forEach(function (row, r) {
      var sum = row.reduce(function (a, i) { return a + size(words[i]); }, 0), acc = 0, h0 = 0;
      row.forEach(function (i, k) {
        acc += size(words[i]);
        var h1 = k === row.length - 1 ? halves : clamp(Math.round(acc / sum * halves), h0 + 1, halves - (row.length - 1 - k));
        B[i] = { x: x + h0 * half, y: y + r * rh, w: (h1 - h0) * half, h: rh, r: r, h0: h0, h1: h1 }; h0 = h1; B.dy[i] = B.to[i] = B.vy[i] = 0;
      });
    });
    ctx.font = 'bold 100px ' + FONT; B.fs = rh * 0.52;
    words.forEach(function (s, i) { B[i].tw = ctx.measureText(s).width / 100; B.fs = Math.min(B.fs, Math.min(B[i].w - 9, B[i].w * 0.86) / B[i].tw); });
    words.forEach(function (s, i) { B[i].tx = B[i].x + (B[i].w - B[i].tw * B.fs) / 2; });
    walls.push(B); return B;
  }
  function render(B) { // ekran ölçeği değişince doku yeniden hazırlanır
    if (B.view === view) return;
    prepare(); B.view = view; B.pw = px(B.w); B.ph = px(B.h);
    B.words.forEach(function (s, i) {
      var b = B[i], list = B.cells[i] = [];
      for (var c = b.r * B.per; c < (b.r + 1) * B.per; c++) for (var a = b.h0; a < b.h1;) {
        var e = Math.min(b.h1, a + ((a + c) % 2 ? 1 : 2)), x0 = px(a * B.half), y0 = px(c * B.ch);
        list.push({ px: x0, py: y0, pw: Math.min(B.pw, px(e * B.half)) - x0, ph: Math.min(B.ph, px((c + 1) * B.ch)) - y0, x: B.x + a * B.half, y: B.y + c * B.ch, w: (e - a) * B.half, h: B.ch });
        a = e;
      }
    });
    B.tex = paintBricks(B); B.txt = paintWords(B);
  }
  // Altı boşalan parçalar aşağı oturur. Yer yalnızca ayaktaki bloklara bağlıdır, bu yüzden ağdaki herkes aynı duvarı görür.
  function settle(B) {
    var slot = [];
    for (var i = B.length - 1; i >= 0; i--) {
      if (!B.up[i]) continue;
      var s = 0;
      for (var j = i + 1; j < B.length; j++) if (B.up[j] && B[j].r > B[i].r && B[j].h0 < B[i].h1 && B[j].h1 > B[i].h0) s = Math.max(s, slot[j] + 1);
      slot[i] = s; B.to[i] = (B.rows - 1 - B[i].r - s) * B.rh; if (calm) B.dy[i] = B.to[i];
    }
    B.hold = 0.12;
  }
  function edge(B, i, n) { return n ? B[i].tx + ctxWidth(B, i, n) : B[i].x; } // kelimenin yazılan harflerinin bittiği yer
  function ctxWidth(B, i, n) { ctx.font = 'bold 100px ' + FONT; return ctx.measureText(B.words[i].slice(0, n)).width / 100 * B.fs; }

  // ------------------------------------------------------------------ parçalar ve toz
  function shard(x, y, B, power) {
    if (pieces.length >= MAX_PIECES) return;
    var s = rnd(0.1, 0.3) * B.ch + 1.2, pts = [], n = 4 + (Math.random() * 3 | 0), c = CLAY[Math.random() * CLAY.length | 0], v = rnd(0.75, 1.2);
    for (var i = 0; i < n; i++) { var a = (i + rnd(-0.3, 0.3)) / n * 6.283, r = s * rnd(0.65, 1.25); pts.push(Math.cos(a) * r, Math.sin(a) * r * 0.8); }
    var mortar = Math.random() < 0.2, col = mortar ? [178, 166, 148] : c;
    pieces.push({ x: x, y: y, vx: rnd(-1, 1) * 95 * power, vy: rnd(-150, 20) * power, a: rnd(0, 6), va: rnd(-11, 11), pts: pts, half: s * 0.6, floor: rnd(GROUND + 2, H - 2), hits: 0, wait: 0,
      color: 'rgb(' + col.map(function (z) { return Math.min(255, z * v) | 0; }).join() + ')', side: 'rgb(' + col.map(function (z) { return z * v * 0.5 | 0; }).join() + ')' });
  }
  function brick(B, q, dy, power, wait) {
    if (pieces.length >= MAX_PIECES) return;
    pieces.push({ x: q.x + q.w / 2, y: q.y + dy + q.h / 2, vx: rnd(-1, 1) * 48 * power, vy: rnd(-70, 25) * power, a: 0, va: rnd(-4.5, 4.5) * power, tex: B.tex, sx: q.px, sy: q.py, sw: q.pw, sh: q.ph, w: q.w, h: q.h, half: q.h * 0.45,
      floor: rnd(GROUND + 1, H - 4), hits: 0, wait: wait || 0, B: B });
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
  // Yazılan her harfte: harfin altındaki tuğlalar kopar
  function chip(B, i, from, to, mine) {
    if (calm) return;
    var x0 = from ? edge(B, i, from) : B[i].x - 1, x1 = edge(B, i, to), y = B[i].y + B.dy[i], k = mine ? 1 : 0.7;
    B.cells[i].forEach(function (q) { if (q.x + q.w <= x1 && q.x + q.w > x0) brick(B, q, B.dy[i], 0.8 * k); });
    for (var j = 0; j < (mine ? 7 : 3); j++) shard(x1 + rnd(-4, 3), y + rnd(0.1, 0.9) * B.rh, B, 0.75 * k);
    for (j = 0; j < (mine ? 2 : 1); j++) puff(x1 - 3, y + rnd(0.2, 0.8) * B.rh, B.rh * 0.55, 0.42, 0.5, 0.55);
  }
  // Kelime bitince: kalan tuğlaların hepsi dağılır
  function crash(B, i, n, mine) {
    if (calm) return;
    var b = B[i], x0 = n ? edge(B, i, n) : b.x - 1, y = b.y + B.dy[i], area = Math.sqrt(b.w * b.h);
    B.cells[i].forEach(function (q) { if (q.x + q.w > x0) brick(B, q, B.dy[i], 1.25, (q.x - x0) / b.w * 0.09 + (b.y + b.h - q.y) / b.h * 0.05); });
    for (var j = 0, m = Math.round(area * (mine ? 0.3 : 0.2)); j < m; j++) shard(b.x + Math.random() * b.w, y + Math.random() * b.h, B, 1.25);
    for (j = 0, m = mine ? 9 : 5; j < m; j++) puff(b.x + (j + Math.random()) / m * b.w, y + rnd(0.25, 0.95) * b.h, B.rh * 1.05, 0.85, 1, 1.2);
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
    at(t * 0.8, t * 1.1); ctx.fillStyle = '#4c231b'; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    at(0, 0); ctx.drawImage(p.tex, p.sx, p.sy, p.sw, p.sh, -p.w / 2, -p.h / 2, p.w, p.h);
  }
  function split(p, out) { // yere çarpan bütün tuğla ikiye bölünür
    var f = rnd(0.35, 0.65), cut = Math.round(p.sw * f);
    [[0, cut, -1], [cut, p.sw - cut, 1]].forEach(function (k) {
      if (k[1] < 2) return;
      var q = Object.assign({}, p); q.sx = p.sx + k[0]; q.sw = k[1]; q.w = p.w * k[1] / p.sw; q.x = p.x + k[2] * p.w * 0.22; q.vx = p.vx * 0.5 + k[2] * rnd(15, 55); q.vy = -Math.abs(p.vy) * rnd(0.12, 0.3); q.va = rnd(-7, 7); q.hits = 1; q.floor = clamp(p.floor + rnd(-3, 3), GROUND + 1, H - 3); out.push(q);
    });
    shard(p.x, p.y, p.B, 0.8); shard(p.x, p.y, p.B, 0.8); if (Math.random() < 0.35) puff(p.x, p.floor, 15, 0.45, 0.7, 0.7);
  }
  function step(dt) {
    walls.forEach(function (B) {
      if ((B.hold -= dt) > 0) return;
      for (var i = 0; i < B.length; i++) {
        if (!B.up[i] || B.dy[i] >= B.to[i]) continue;
        B.vy[i] += 1300 * dt; B.dy[i] += B.vy[i] * dt;
        if (B.dy[i] >= B.to[i]) {
          var b = B[i], y = b.y + b.h + B.to[i]; B.dy[i] = B.to[i]; B.vy[i] = 0;
          for (var j = 0; j < 4; j++) puff(b.x + (j + 0.5) / 4 * b.w, y - 2, B.rh * 0.5, 0.45, 0.8, 0.7);
          for (j = 0; j < 4; j++) shard(b.x + Math.random() * b.w, y - 3, B, 0.6);
          if (performance.now() - lastThud > 70) { lastThud = performance.now(); APP.SND.thud(B.mine ? 1 : 0.35); }
        }
      }
    });
    var list = pieces, more = []; pieces = [];
    list.forEach(function (p) {
      if (p.wait > 0) { p.wait -= dt; more.push(p); return; }
      p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.x < -40 || p.x > W + 40) return;
      if (p.y + p.half >= p.floor && p.vy > 0) {
        p.y = p.floor - p.half;
        if (p.tex && !p.hits && p.vy > 150 && p.w > p.h * 1.5) { split(p, more); return; }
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
  function depth(x, y, w, h, t, ch) {
    ctx.fillStyle = '#c08a6c'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - t, y - t * 0.75); ctx.lineTo(x + w - t, y - t * 0.75); ctx.lineTo(x + w, y); ctx.fill();
    ctx.fillStyle = '#6d3426'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - t, y - t * 0.75); ctx.lineTo(x - t, y + h - t * 0.75); ctx.lineTo(x, y + h); ctx.fill();
    ctx.strokeStyle = 'rgba(190,172,150,.6)'; ctx.lineWidth = Math.max(0.6, ch * 0.1); ctx.beginPath();
    for (var k = ch; k < h + 1; k += ch) { ctx.moveTo(x, y + k); ctx.lineTo(x - t, y + k - t * 0.75); } ctx.stroke();
  }
  // up: ayakta kalan bloklar, cur: yazılan blok, n: o bloktan kaç harf kırıldı
  function draw(B, up, cur, n, mine) {
    render(B); B.mine = !!mine;
    var fell = false, i, count = B.length;
    for (i = 0; i < count; i++) if (B.up[i] && !up[i]) { crash(B, i, B.cur === i ? B.n : 0, mine); B.up[i] = false; fell = true; APP.SND.crash(mine ? 1 : 0.3); }
    if (fell) settle(B);
    if (cur >= 0 && n > 0 && up[cur]) { var was = B.cur === cur ? B.n : 0; if (n > was) { chip(B, cur, was, n, mine); if (mine) APP.SND.chip(); } }
    B.cur = n > 0 ? cur : -1; B.n = n > 0 ? n : 0;

    var t = B.ch * 0.5, broken = B.cur >= 0 && up[B.cur] ? B.cur : -1, ex = broken < 0 ? 0 : edge(B, broken, B.n), X = px(B.x), Y = px(B.y), b, dy;
    var left = broken < 0 ? [] : B.cells[broken].filter(function (q) { return q.x + q.w > ex; });
    if (B.y + B.h < GROUND - 3) { ctx.fillStyle = '#6f7782'; ctx.fillRect(B.x - t - 3, B.y + B.h, B.w + t + 6, 3.5); ctx.fillStyle = '#b9c0c9'; ctx.fillRect(B.x - t - 3, B.y + B.h, B.w + t + 6, 1.2); } // havadaki duvarın beton rafı
    ctx.fillStyle = 'rgba(20,14,10,.34)'; // yerdeki gölge
    for (i = 0; i < count; i++) if (up[i]) { b = B[i]; if (b.y + b.h + B.to[i] >= B.y + B.h - 1) ctx.fillRect(b.x - t, B.y + B.h - 1, b.w + t + 5, Math.max(2, B.ch * 0.3)); }
    for (i = 0; i < count; i++) if (up[i] && i !== broken) { b = B[i]; depth(b.x, b.y + B.dy[i], b.w, b.h, t, B.ch); }
    left.forEach(function (q) { var x = Math.max(q.x, ex - 2); depth(x, q.y + B.dy[broken], q.x + q.w - x, q.h, t, B.ch); });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (i = 0; i < count; i++) {
      if (!up[i] || i === broken) continue;
      b = B[i]; dy = px(B.dy[i]); var x0 = px(b.x - B.x), y0 = px(b.y - B.y), w = Math.min(B.pw, px(b.x + b.w - B.x)) - x0, h = Math.min(B.ph, px(b.y + b.h - B.y)) - y0;
      ctx.drawImage(B.tex, x0, y0, w, h, X + x0, Y + y0 + dy, w, h);
      ctx.fillStyle = 'rgba(24,8,4,.5)'; ctx.fillRect(X + x0, Y + y0 + dy, Math.max(1, view * 0.9), h); ctx.fillRect(X + x0, Y + y0 + dy, w, Math.max(1, view * 0.9)); // kelimeler arasındaki derin derz
      ctx.drawImage(B.txt, x0, y0, w, h, X + x0, Y + y0 + dy, w, h);
    }
    if (broken >= 0) partial(B, broken, left, ex, X, Y, mine);
    normal();
  }
  function partial(B, i, left, ex, X, Y, mine) {
    var b = B[i], dy = px(B.dy[i]), e = px(ex - B.x);
    left.forEach(function (q, k) {
      if (q.x >= ex) { ctx.drawImage(B.tex, q.px, q.py, q.pw, q.ph, X + q.px, Y + q.py + dy, q.pw, q.ph); return; }
      var pts = [], j = B.ch * 0.22 * view; // harfin ortasından kırılmış tuğla
      for (var z = 0; z <= 5; z++) pts.push(Math.max(q.px, e - view * 1.5 + ((z * 7 + k * 5 + i * 3) % 5 - 2.6) / 2.4 * j));
      ctx.save(); ctx.beginPath(); pts.forEach(function (x, z) { ctx.lineTo(X + x, Y + q.py + dy + q.ph * z / 5); }); ctx.lineTo(X + q.px + q.pw, Y + q.py + dy + q.ph); ctx.lineTo(X + q.px + q.pw, Y + q.py + dy); ctx.closePath(); ctx.clip();
      ctx.drawImage(B.tex, q.px, q.py, q.pw, q.ph, X + q.px, Y + q.py + dy, q.pw, q.ph);
      ctx.lineWidth = view * 2.4; ctx.strokeStyle = 'rgba(226,142,104,.85)'; ctx.beginPath(); pts.forEach(function (x, z) { ctx.lineTo(X + x, Y + q.py + dy + q.ph * z / 5); }); ctx.stroke(); ctx.restore();
    });
    normal(); var y = b.y + B.dy[i], right = b.x + b.w, reach = (right - ex) * Math.min(1, 0.35 + B.n / B.words[i].length);
    [0.2, 0.55, 0.84].forEach(function (f, r) { // ilerledikçe uzayan, ucu incelen çatlaklar
      var pts = [[ex, y + b.h * f]], M = N - 1; for (var z = 1; z <= 14; z++) pts.push([ex + reach * [0.8, 1, 0.6][r] * z / 14, y + b.h * clamp(f + (coarse[(i * 37 + r * 91 & M) * N + (z * 17 & M)] - 0.5) * 0.55 + (grain[(i * 7 + r) * N + z] - 0.5) * 0.09, 0.04, 0.96)]);
      [['rgba(255,214,180,.3)', 0.8], ['rgba(22,8,4,.8)', 0]].forEach(function (s) { ctx.strokeStyle = s[0]; for (var z = 1; z < pts.length; z++) { ctx.beginPath(); ctx.moveTo(pts[z - 1][0], pts[z - 1][1] + s[1]); ctx.lineTo(pts[z][0], pts[z][1] + s[1]); ctx.lineWidth = 1.7 - z * 0.1; ctx.stroke(); } });
    });
    if (mine) { ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,214,64,.9)'; ctx.beginPath(); ctx.moveTo(Math.max(ex, b.x), y + 1); ctx.lineTo(right - 1, y + 1); ctx.lineTo(right - 1, y + b.h - 1); ctx.lineTo(Math.max(ex, b.x), y + b.h - 1); ctx.stroke(); }
    letters(ctx, B.words[i].slice(B.n), ex, y + b.h / 2 + 1, B.fs, mine ? '#ffe04a' : '#fff6e2');
  }
  function drawFx() {
    if (!walls.length) return;
    if (rubble && rubble.view === view) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(rubble, 0, px(H - 60)); }
    pieces.forEach(function (p) { piece(p, 0, 0); });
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
