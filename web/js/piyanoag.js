// 10 Parmak — Ağda piyano: düello ve birlikte çalma. Oda, saat ve sonuçlar agyaris.js'tedir; bu dosya yalnızca çalma ekranıdır.
// Şarkı herkeste yarışı kuranın saatine göre aynı anda akar ve kimseyi beklemez; nota çizgiye değdiği anda tuşuna basılır.
// Düelloda herkes ezgiyi çalar. Birlikte çalmada tek sıradakiler ezgiyi, çift sıradakiler eşliği çalar.
(function () {
  'use strict';
  var APP = window.APP, K = APP.KIT, HD = APP.HD, W = 944, TOP = HD.PIANO.top, PY = HD.PIANO.y, CIZGI = PY - 12, HIZ = 80; // HIZ: notanın düşüşü (birim/sn)
  var SURE = { 120: 40, 240: 75, 420: 120 }, GIRIS = 2.2; // parça uzunluğu ve ilk notadan önceki pay (sn)
  var PENCERE = [[0.09, 100, 'Mükemmel', '#0d6b12'], [0.17, 70, 'İyi', '#0b4fc4'], [0.28, 40, 'Olur', '#a86a06']];
  function rate(n) { return { acemi: 0.6, orta: 0.8, ileri: 1 }[APP.levelOf(n)]; }

  // Şarkıyı iki bölüme ayırır: { ez: ezgi, es: eşlik, ak: kendiliğinden çalan akorlar, son }; zamanlar saniye
  function parts(id, n, len) {
    var song = window.SARKILAR.filter(function (s) { return s.id === id; })[0] || window.SARKILAR[0], a = window.sarkiCoz(song), sn = 60 / song.bpm / rate(n), e = a[a.length - 1], beats = e.s + e.d, all = [], r;
    for (r = 0; r === 0 || r * beats * sn < SURE[len] * 0.8; r++) a.forEach(function (x) { all.push(Object.assign({}, x, { s: x.s + r * beats })); });
    var cut = all.length; for (r = 0; r < all.length; r++) if (all[r].bar && all[r].s * sn > SURE[len]) { cut = r; break; } // ölçü başında bitsin
    var end = cut < all.length ? all[cut].s : all[all.length - 1].s + all[all.length - 1].d; all = all.slice(0, cut);
    var step = 1; while (step * sn < 0.6) step *= 2; // eşlik çok sık olmasın
    var es = [], ak = [], was = null, k = 0, j = 0;
    all.forEach(function (x) { if (x.chNew) ak.push({ t: x.s * sn, m: [x.ch.bas].concat(x.ch.ses) }); });
    for (var b = 0; b < end - 0.01; b += step) {
      while (j + 1 < all.length && all[j + 1].s <= b + 1e-6) j++; var c = all[j].ch; if (!c) continue;
      if (c !== was || k % 4 === 0) { k = 0; es.push({ m: 60 + c.bas % 12, t: b * sn, d: step * sn, ses: [c.bas].concat(c.ses) }); } else es.push({ m: 60 + c.ses[k % 3] % 12, t: b * sn, d: step * sn, ses: [c.ses[k % 3], c.ses[k % 3] + 12] });
      was = c; k++;
    }
    return { song: song, ez: all.map(function (x) { return { m: x.m, t: x.s * sn, d: x.d * sn, ses: [x.m], bar: x.bar }; }), es: es, ak: ak, son: end * sn };
  }

  function game(m, race, H, get) { // get(): { R, G, info(id), colors }
    var P = APP.PIYANO, S = parts(m.song, m.n, m.len), duet = m.g === 'birlikte', me = m.ids.indexOf(get().R.id), mine = duet && me % 2 ? S.es : S.ez, other = duet ? (me % 2 ? S.ez : S.es) : null;
    var nk = P.noteKeys(APP.user().layout), lo = 200, hi = 0, all = other ? mine.concat(other) : mine; all.forEach(function (n) { lo = Math.min(lo, n.m); hi = Math.max(hi, n.m); }); var geo = P.keys(lo, hi);
    var N = mine.map(function (n) { return Object.assign({ ch: nk.byNote[n.m], st: 0 }, n); }), col = get().colors[me][1], ocol = '#94a3b8', mates = m.ids.filter(function (id, i) { return i % 2 !== me % 2; });
    if (duet) ocol = get().colors[1 - me % 2][1];
    var t = -99, from = 0, ap = 0, op = 0, combo = 0, sum = 0, judged = 0, lately = [], glow = {}, glowO = {}, ctx = K.ctx(), done = false; race.len = N.length; race.parts = S;
    function me2() { return get().R.my; }
    function push() { var my = me2(); my.i = N.filter(function (n) { return n.st === 1; }).length; my.e = get().G.errs; my.b = [judged ? Math.round(sum / judged) : 0, lately.length ? Math.round(lately.reduce(function (a, b) { return a + b; }, 0) / lately.length * 100) : 100]; }
    function mark(ok) { lately.push(ok ? 1 : 0); if (lately.length > 4) lately.shift(); }
    function mateLevel() { // eşlik eden arkadaş çalmayı bırakırsa onun bölümü de susar
      var best = 0; mates.forEach(function (id) { var R = get().R, p = get().info(id); if (R.players[id]) best = Math.max(best, p && p.b.length > 1 ? p.b[1] / 100 : 1); }); return best;
    }
    function step(el) {
      var to = el / 1000 - GIRIS, now = performance.now(), dt = step.at ? (now - step.at) / 1000 : 0; step.at = now;
      t = Math.abs(to - t - dt) > 0.25 ? to : t + dt + (to - t - dt) * 0.08; // saat düzeltmeleri notaları sıçratmasın
      while (ap < S.ak.length && S.ak[ap].t <= t) { if (!duet && t - S.ak[ap].t < 0.3) S.ak[ap].m.forEach(function (x, i) { P.tone(x, i ? 0.2 : 0.5, 2.2); }); ap++; }
      while (other && op < other.length && other[op].t <= t) { var o = other[op++], v = mateLevel(); if (v > 0.2 && t - o.t < 0.3) { o.ses.forEach(function (x, i) { P.tone(x, (me % 2 ? 0.62 : 0.36) * v * (i ? 0.6 : 1), o.d + 0.8); }); glowO[o.m] = { a: 0.8, c: ocol }; } }
      while (from < N.length && (N[from].st || N[from].t < t - PENCERE[2][0])) { var n = N[from++]; if (!n.st) { n.st = 2; judged++; combo = get().G.combo = 0; get().G.errs++; mark(false); say(n.m, 'Kaçtı', '#b00000'); push(); } }
      [glow, glowO].forEach(function (g) { for (var k in g) { g[k].a -= dt * 2.6; if (g[k].a <= 0) delete g[k]; } });
      if (t > S.son + 0.9 && !done) { done = true; push(); H.finish(); }
    }
    function say(note, s, c) { var k = geo.keys[note]; K.floatText(s, k.x + k.w + 46 < W ? k.x + k.w + 46 : k.x - 46, PY - 40, c); }
    function next() { for (var i = from; i < N.length; i++) if (!N[i].st) return N[i]; return null; }
    return {
      title: duet ? (me % 2 ? 'Siz eşliği çalıyorsunuz' : 'Siz ezgiyi çalıyorsunuz') : 'Piyano düellosu', unit: 'puan', how: 'Nota kırmızı çizgiye değdiği anda üstünde yazan tuşa basın. Şarkı beklemez.' + (duet ? ' Ekibin puanı ortaktır.' : ''),
      step: step, score: function () { return me2().s || 0; }, hint: function () { var n = next(); return n ? n.ch : null; }, typed: function () { return ['', '']; },
      info: function () { if (!duet) return H.place('s') + '. sıradasınız'; return 'Ekip uyumu %' + team(m.ids.map(get().info)); },
      key: function (ch) {
        var G = get().G, my = me2(), hit = null; ch = ch.toLocaleLowerCase('tr');
        for (var i = from; i < N.length && N[i].t < t + PENCERE[2][0]; i++) if (!N[i].st && N[i].ch === ch) { hit = N[i]; break; }
        if (!hit) { G.errs++; combo = G.combo = 0; P.thud(); push(); return; }
        var off = Math.abs(hit.t - t), w = PENCERE.filter(function (p) { return off <= p[0]; })[0] || PENCERE[2], k = geo.keys[hit.m];
        hit.st = 1; judged++; sum += w[1]; G.hits++; combo = ++G.combo; G.maxCombo = Math.max(G.maxCombo, combo); mark(true);
        my.s = (my.s || 0) + Math.round(w[1] * (1 + Math.min(40, combo) / 40)); hit.ses.forEach(function (x, i) { P.tone(x, i ? 0.34 : 0.95, hit.d + 0.9); });
        glow[hit.m] = { a: 1, c: col }; HD.burst(k.x + k.w / 2, PY - 6, col, w[1] === 100 ? 'altin' : ''); say(hit.m, w[2], w[3]); push();
      },
      draw: function () {
        ctx = K.ctx(); HD.stage(); var i, x; ctx.save(); ctx.beginPath(); ctx.rect(0, TOP, W, PY - TOP); ctx.clip();
        for (i in glow) HD.beam(geo.keys[i], glow[i].a, glow[i].c); for (i in glowO) HD.beam(geo.keys[i], glowO[i].a * 0.5, glowO[i].c);
        var lane = function (list, own) { list.forEach(function (n) {
          var y = CIZGI - (n.t - t) * HIZ, h = Math.max(21, Math.min(70, n.d * HIZ - 4)); if (y - h > PY || y < TOP || n.st === 1) return; var k = geo.keys[n.m], bw = Math.max(k.w - 6, 24); x = k.x + (k.w - bw) / 2;
          if (n.bar && own) { ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect(0, y, W, 1); }
          ctx.globalAlpha = own ? 1 : 0.55; HD.note(x, y - h, bw, h, own ? col : ocol, own ? (n.st ? 0 : n === cur ? 2 : 1) : 0); ctx.globalAlpha = 1;
          if (own && !n.st) K.text(n.ch, x + bw / 2, y - 11.5, n === cur ? 19 : 16, '#fff', 'center', true);
        }); }, cur = next();
        if (other) lane(other, false); lane(N, true);
        ctx.fillStyle = 'rgba(255,60,60,.25)'; ctx.fillRect(0, CIZGI - 3, W, 7); ctx.fillStyle = '#ff5a5a'; ctx.fillRect(0, CIZGI - 0.8, W, 2); ctx.restore();
        // oyuncu şeridi
        ctx.fillStyle = 'rgba(8,12,26,.94)'; ctx.fillRect(0, 0, W, TOP); var cw = (W - 12) / m.ids.length, top = Math.max.apply(null, m.ids.map(function (id) { var p = get().info(id); return p ? p.s : 0; }));
        m.ids.forEach(function (id, i) {
          var R = get().R, p = get().info(id) || { s: 0 }, x0 = 8 + i * cw, c = get().colors[i]; K.rr(x0, 4, cw - 6, TOP - 9, 7); ctx.fillStyle = id === R.id ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.08)'; ctx.fill(); ctx.fillStyle = c[1]; ctx.fillRect(x0, 9, 4, TOP - 19);
          K.text(H.names[id].slice(0, 12) + (duet ? (i % 2 ? ' • eşlik' : ' • ezgi') : ''), x0 + 12, 20, 13, c[0], 'left', true); K.text(!R.players[id] && id !== R.id ? 'ayrıldı' : p.s + (!duet && top && p.s === top ? ' ★' : ''), x0 + cw - 16, 20, 17, '#fff', 'right', true);
        });
        // tuşlar
        [false, true].forEach(function (blk) { for (var q = geo.lo; q <= geo.hi; q++) { if (P.black(q) !== blk) continue; var g = glow[q] || glowO[q], k = geo.keys[q], d = g ? Math.max(0, Math.min(1, (g.a - 0.3) * 2.4)) : 0, lab = nk.byNote[q]; (blk ? HD.blackKey : HD.whiteKey)(k, d, g); if (lab) K.text(lab, k.x + k.w / 2, (blk ? PY + 38 : 272) + d * 3, blk ? 13 : 16, blk ? '#fff' : '#0b3fa8', 'center', true); } });
        HD.fallboard(); if (combo > 4) HD.pill(combo + ' seri', W - 10, TOP + 14, 13, '#ffe58a', 'right', '#facc15');
        if (done) HD.pill('Şarkı bitti, sonuç hazırlanıyor…', W / 2, 110, 17, '#fff', 'center', '#34d399');
      }
    };
  }
  // Ekip uyumu: oyuncuların isabet ortalaması (0-100); veri b[0]'da gelir
  function team(list) { var a = list.map(function (p) { return p && p.b.length ? p.b[0] : 0; }); return Math.round(a.reduce(function (x, y) { return x + y; }, 0) / (a.length || 1)); }

  APP.PIYANO_AG = { game: game, parts: parts, team: team, sure: SURE, stars: function (q) { return q >= 85 ? 3 : q >= 65 ? 2 : q >= 40 ? 1 : 0; }, length: function (m) { return (parts(m.song, m.n, m.len).son + GIRIS) * 1000; } };
})();
