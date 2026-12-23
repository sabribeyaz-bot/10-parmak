// 10 Parmak — Yeni oyunlar: zombi savunması, uzay savunması, acil servis, akvaryum, park koşusu, film repliği, dedektif.
// Kurallar burada, çizimler sahneler.js içindedir. Oyun ekranı, puan ve seviyeler oyunlar.js'ten (APP.KIT) gelir.
(function () {
  'use strict';
  var APP = window.APP, K = APP.KIT, S = APP.SAHNE, SND = APP.SND;
  var W = K.W, H = K.H, rnd = K.rnd, pick = K.pick;
  function scene() { S.use(K.ctx(), K.view1x(), K.calm()); }
  function G() { return K.cur(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // Acemi seviyelerde metinden, o derse kadar öğretilmemiş büyük harf ve noktalama çıkarılır
  function tr(n) {
    if (n > 58) return function (s) { return s; };
    var had = ''; for (var i = 1; i <= n; i++) had += K.lessonText(i); var caps = /[A-ZÇĞİÖŞÜ]/.test(had);
    return function (s) { return (caps ? s : K.low(s)).replace(/[.,!?;:'"’-]/g, function (c) { return had.indexOf(c) >= 0 ? c : c === '-' ? ' ' : ''; }).replace(/ +/g, ' ').trim(); };
  }

  // Üst üste gelen kelime etiketlerini yukarı kaydırarak ayırır. items: { w, n, tx, ty }
  function tags(items, cur, max, color) {
    var put = [];
    items.slice().sort(function (a, b) { return (b === cur) - (a === cur) || b.ty - a.ty; }).forEach(function (it) {
      var w = S.width(it.w, 16, true, 'Consolas, "Cascadia Mono", "DejaVu Sans Mono", "Courier New", monospace') + 16, x = clamp(it.tx, w / 2 + 3, max - w / 2 - 3), y = Math.max(16, it.ty), down = false;
      for (var i = 0; i < 14; i++) { var hit = put.filter(function (p) { return Math.abs(p.x - x) < (p.w + w) / 2 + 2 && Math.abs(p.y - y) < 27; })[0]; if (!hit) break; if (!down && hit.y - 27.5 >= 15) y = hit.y - 27.5; else { down = true; y = hit.y + 27.5; } }
      put.push({ x: x, y: y, w: w, it: it });
    });
    put.reverse().forEach(function (p) { S.tag(p.it.w, p.it.n, p.x, p.y, { cur: p.it === cur, color: color, max: max, mask: p.it.mask }); });
  }
  function banner(s, a) { if (a <= 0) return; var c = K.ctx(); c.save(); c.globalAlpha = Math.min(1, a); c.fillStyle = 'rgba(5,10,24,.55)'; c.fillRect(0, 122, W, 44); S.txt(s, W / 2, 144, 23, '#fff', 'center', true); c.restore(); }

  // ------------------------------------------------------------------ Zombi savunması
  var WALL = 158; // zombilerin barikata değdiği yer
  function lane(k) { return 222 + [2, 0, 3, 1][k % 4] * 20 + (k * 7 % 5); }
  function kindOf(w, avg) { return w.length <= avg - 1.5 ? 1 : w.length >= avg + 2.5 ? 2 : 0; }
  var PACE = [1, 1.4, 0.78];
  function drawHorde(list, cur, t, max) {
    list.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (z) {
      var k = 1.15 + (z.y - 222) / 66 * 0.4; S.zombie(z.x, z.y, k, z.kind, z.look, t * (z.kind === 1 ? 9 : z.kind === 2 ? 3 : 4.6) + z.k * 1.7, 0, z.hurt > 0);
      z.tx = z.x; z.ty = z.y - 80 * k * (z.kind === 1 ? 0.92 : z.kind === 2 ? 1.3 : 1) - 13; // etiket başın üstünde
    });
    tags(list, cur, max, '#ef4444');
  }
  function shoot(from, z, strong) { S.beam(from[0], from[1], z.x - 4, z.y - 44, '255,205,110', 0.09); S.sparks(z.x - 4, z.y - 44, strong ? 16 : 4, '#ffd27a', strong ? 170 : 90, 200); }
  function kill(z, dead) { dead.push({ x: z.x, y: z.y, kind: z.kind, look: z.look, k: z.k, t: 0 }); S.dust(z.x, z.y - 38, 16, '#86a35c', 130, z.y); S.smoke(z.x, z.y - 6, 5, '150,160,175', 16, 0.35); }
  function drawDead(dead, dt) { for (var i = dead.length - 1; i >= 0; i--) { var d = dead[i]; d.t += dt; if (d.t > 0.9) { dead.splice(i, 1); continue; } S.zombie(d.x + d.t * 10, d.y, 1.15 + (d.y - 222) / 66 * 0.4, d.kind, d.look, 1, Math.min(1, d.t / 0.9)); } }

  K.add('zombi', {
    name: 'Zombi savunması', desc: 'Üç dalga zombi barikata yürüyor. Kelimelerini yazıp durdurun.', how: 'Her doğru harf bir atış. Koşan zombiler hızlı, iri zombilerin kelimesi uzundur. Hedef değiştirmek için Backspace.',
    goal: function (n) { return K.countFor(n, 'zombi', K.at(n, 50, 65, 80, 90), 9, 45); }, goalText: function (v) { return 'Barikat yıkılmadan ' + v + ' zombi durdurun'; },
    make: function () {
      var T = new K.Targets(), g0 = G(), goal = G().goal, list = K.buildWords(K.byInt(2, 3, 3, 4), K.byInt(4, 6, 8, 11)), next = K.dressed(list.concat(K.pairs(K.lv(), 18))), avg = K.avgLen(list), rate = K.rateOf(K.lv());
      var stay = K.stayFor(K.lv(), K.gapFor(avg, rate)) * 1.02, dead = [], done = 0, sent = 0, wait = 0, t = 0, kick = 0, note = 1.6, wave = 1, shakeT = 0, last = 0; S.reset();
      function waveOf(k) { return Math.min(3, 1 + Math.floor(k / (goal / 3))); }
      return {
        lives: 5,
        update: function (dt) {
          t += dt; wait -= dt; kick = Math.max(0, kick - dt * 8); note -= dt; shakeT -= dt; S.step(dt);
          var w = !g0.mixed && waveOf(sent); if (w && w > wave && !T.items.length) { wave = w; note = 1.8; wait = 1.6; } // yeni dalga, sahne boşalınca başlar
          if ((wait <= 0 || !T.items.length && note < 0.6) && T.items.length < 8 && (g0.mixed || sent < goal && waveOf(sent) === wave)) {
            var word = K.distinct(next, T.items);
            if (word) { var kd = kindOf(word, avg); T.items.push({ w: word, n: 0, k: sent, kind: kd, look: sent, x: W + 26, y: lane(sent), hurt: 0, left: function () { return (this.x - WALL) / PACE[this.kind]; } }); sent++; wait = K.gapFor(word.length, rate) * 1.05 / K.ramp(done, goal); } else wait = 0.3;
          }
          var v = (W - WALL) / stay * K.ramp(done, goal);
          T.items.slice().forEach(function (z) {
            z.hurt -= dt; z.x -= v * PACE[z.kind] * (z.hurt > 0 ? 0.25 : 1) * dt;
            if (z.x <= WALL && G().state === 'run') { T.drop(z); if (!g0.mixed) sent--; kill(z, dead); shakeT = 0.3; S.rocks(WALL - 20, z.y - 30, 10, '#94683a', 26); SND.thud(1); K.loseLife(WALL, z.y - 50); }
          });
        },
        space: true,
        key: function (ch) {
          if (ch === ' ' && !T.cur) return; var before = T.cur, z; T.key(ch, function (it) { z = it; done++; kill(it, dead); SND.pop(); K.addScore(Math.round(it.w.length * 10 * (it.kind === 1 ? 1.5 : 1) * K.comboMult()), it.x, it.y - 70); });
          var hit = z || T.cur; if (hit && (hit !== before || hit.n)) { hit.hurt = 0.14; kick = 1; this.aim = hit; shoot(this.tip || [120, 180], hit, !!z); }
          K.winIf(done, goal);
        },
        back: function () { T.back(); }, hint: function () { return T.hint(); }, typed: function () { return T.typed(); },
        info: function () { return done + (g0.mixed ? '' : ' / ' + goal) + ' zombi'; },
        draw: function () {
          scene(); var c = K.ctx(), a = this.aim && T.items.indexOf(this.aim) >= 0 ? this.aim : T.cur || T.first(), hp = g0.mixed || !G() ? 1 : G().lives / 5, dt = clamp(t - last, 0, 0.05); last = t; c.save(); if (shakeT > 0 && !K.calm()) c.translate(rnd(-3, 3), rnd(-2, 2));
          S.night(t); drawDead(dead, dt); S.barricade(hp, a ? a.y - 40 : 200, t);
          this.tip = S.defender(52, 236, 1.18, a ? a.x : 700, a ? a.y - 44 : 190, '#3b5b7d', kick);
          drawHorde(T.items, T.cur, t, W); S.fogFront(t); S.fx(); c.restore();
          if (!g0.mixed) banner(wave + '. dalga', note);
        }
      };
    }
  });

  // ------------------------------------------------------------------ Uzay savunması
  function sentenceFor(n, len) { // ana geminin cümlesi: dersin ya da seçilen kelime grubunun cümlelerinden
    var a = K.wallTexts(n, len * 3).sort(function (x, y) { return Math.abs(x.length - len) - Math.abs(y.length - len); }), s = a[0], i = 1; while (s.length < len * 0.7 && a[i]) s += ' ' + a[i++]; return s;
  }
  K.add('uzay', {
    name: 'Uzay savunması', desc: 'Göktaşlarını Dünya’ya çarpmadan vurun, sonunda dev ana gemiyi yenin.', how: 'Göktaşının kelimesini yazın. Ana gemi gelince uzun cümlesini yazın, ateş etmesine fırsat vermeyin.',
    goal: function (n) { return K.countFor(n, 'uzay', K.at(n, 35, 45, 55, 65), 7, 36); }, goalText: function (v) { return v + ' göktaşı vurun, sonra ana gemiyi yok edin'; },
    make: function () {
      var T = new K.Targets(), g0 = G(), n = K.lv(), goal = G().goal, list = K.buildWords(K.byInt(2, 3, 3, 4), K.byInt(4, 7, 9, 12)), next = K.dressed(list.concat(K.pairs(n, 16))), rate = K.rateOf(n), v0 = 270 / (K.stayFor(n, K.gapFor(K.avgLen(list), rate)) * 1.05);
      var done = 0, wait = 0, t = 0, k = 0, aim = 0, want = 0, boss = null, note = 0, shield = 0, SX = W / 2, SY = 226; S.reset();
      function turn(x, y) { want = clamp(Math.atan2(x - SX, SY - y), -1.35, 1.35); }
      function boom(x, y, r, col) { S.ring(x, y, r * 3.2, col || '#ffb35c'); S.sparks(x, y, 26, '#ffd08a', 230); S.smoke(x, y, 7, '120,105,95', r * 0.9, 0.5); S.rocks(x, y, 12, '#8d7a68', r); }
      function hurt(x, y) { shield = 1; boom(x, y, 26, '#7dd3fc'); SND.thud(1); K.loseLife(x, y - 24); }
      var game = {
        lives: 5, space: true,
        update: function (dt) {
          t += dt; wait -= dt; note -= dt; shield = Math.max(0, shield - dt * 1.6); aim += (want - aim) * Math.min(1, dt * 14); S.step(dt);
          if (boss) {
            boss.y += (62 - boss.y) * Math.min(1, dt * 1.6); boss.shake = Math.max(0, boss.shake - dt * 5);
            if (boss.dead) { boss.dead -= dt; if (Math.random() < dt * 14) boom(boss.x + rnd(-110, 110), boss.y + rnd(-20, 30), rnd(14, 30)); if (boss.dead <= 0) { G().win = true; K.endGame(); } return; }
            boss.charge += dt / boss.every; if (boss.charge >= 1) { boss.charge = 0; S.beam(boss.x, boss.y + 34, SX + rnd(-60, 60), 262, '255,80,110', 0.5); hurt(SX + rnd(-60, 60), 256); }
            return;
          }
          if ((wait <= 0 || !T.items.length) && T.items.length < 8 && (g0.mixed || done + T.items.length < goal)) {
            var w = K.distinct(next, T.items), r = w ? 17 + Math.min(10, w.length) * 1.7 : 0, x = 0, ok = false;
            for (var i = 0; i < 12 && w && !ok; i++) { x = rnd(60, W - 60); ok = !T.items.some(function (o) { return o.y < 50 && Math.abs(o.x - x) < o.r + r + 46; }); }
            if (ok) { T.items.push({ w: w, n: 0, x: x, y: -r, r: r, look: k % 6, rot: rnd(0, 6), vr: rnd(-0.7, 0.7), dx: (SX - x) * rnd(0, 0.16), left: function () { return 252 - this.y; } }); k++; wait = K.gapFor(w.length, rate) / K.ramp(done, goal); } else wait = 0.25;
          }
          var v = v0 * K.ramp(done, goal) * (g0.mixed ? 1.15 : 1);
          T.items.slice().forEach(function (o) { o.y += v * dt; o.x += o.dx * v / 270 * dt; o.rot += o.vr * dt; if (o.y > 252 && G().state === 'run') { T.drop(o); hurt(o.x, 250); } });
          if (!g0.mixed && done >= goal && !T.items.length && G().state === 'run') {
            var s = sentenceFor(n, K.byInt(22, 42, 58, 76)); boss = { x: SX, y: -90, st: new K.Stream(0, 0, s), charge: -0.35, every: s.length * 60 / rate * 0.56, shake: 0, dead: 0 }; note = 2; turn(SX, 60); SND.crash(0.6);
          }
        },
        key: function (ch) {
          if (boss) {
            if (boss.dead || boss.y < 0) return; var st = boss.st; if (!st.key(ch)) return;
            turn(boss.x + rnd(-90, 90), boss.y); boss.shake = 1; var hx = boss.x + rnd(-100, 100), hy = boss.y + rnd(0, 26); S.beam(SX + Math.sin(aim) * 28, SY - Math.cos(aim) * 28, hx, hy, '90,200,255', 0.11); S.sparks(hx, hy, 6, '#9be7ff', 120); G().score += 5;
            if (ch === ' ') { boss.charge = Math.max(-0.2, boss.charge - 0.12); boom(hx, hy, 12, '#ff9aa8'); } // her kelime ana geminin atışını geciktirir
            if (st.i >= st.s.length) { boss.dead = 1.5; K.addScore(300, boss.x, boss.y + 50); SND.crash(1); }
            return;
          }
          if (ch === ' ' && !T.cur) return; var hit; T.key(ch, function (o) { hit = o; done++; boom(o.x, o.y, o.r); SND.pop(); K.addScore(Math.round(o.w.length * 10 * K.comboMult()), o.x, o.y - 10); });
          var o = hit || T.cur; if (o && !(G().combo === 0 && !o.n)) { turn(o.x, o.y); S.beam(SX + Math.sin(want) * 28, SY - Math.cos(want) * 28, o.x, o.y, '90,220,255', hit ? 0.16 : 0.09); S.sparks(o.x, o.y, 5, '#bff1ff', 90); }
        },
        back: function () { if (!boss) T.back(); }, hint: function () { return boss ? (boss.dead ? null : boss.st.s[boss.st.i]) : T.hint(); }, typed: function () { return boss ? boss.st.typed() : T.typed(); },
        info: function () { return boss ? 'Ana gemi %' + Math.round((1 - boss.st.i / boss.st.s.length) * 100) : done + (g0.mixed ? '' : ' / ' + goal) + ' göktaşı'; },
        draw: function () {
          scene(); S.space(t, n); T.items.forEach(function (o) { S.asteroid(o.x, o.y, o.r, o.look, o.rot, clamp((o.y - 70) / 150, 0, 1)); });
          if (boss && !(boss.dead && boss.dead < 0.25)) { var hp = 1 - boss.st.i / boss.st.s.length; S.mothership(boss.x, boss.y, hp, t, boss.shake); if (!boss.dead) { var c = K.ctx(), q = clamp(boss.charge, 0, 1); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(SX - 90, 112, 180, 6); c.fillStyle = q > 0.75 ? '#f43f5e' : '#fb923c'; c.fillRect(SX - 89, 113, 178 * q, 4); } }
          S.ship(SX, SY, aim, t, Math.max(shield, 0.12)); S.fx();
          T.items.forEach(function (o) { o.tx = o.x; o.ty = o.y + o.r + 13; }); tags(T.items, T.cur, W, '#0ea5e9'); if (boss && !boss.dead) S.strip(boss.st, 146, 21, { x: 96 }); if (note > 0) { var cx = K.ctx(); cx.globalAlpha = Math.min(1, note); S.txt('Ana gemi geliyor! Cümlesini yazın', W / 2, 186, 19, '#fecdd3', 'center', true); cx.globalAlpha = 1; }
        }
      };
      return game;
    }
  });

  // ------------------------------------------------------------------ Acil servis
  // Vakalar: [yakınma, yazılacak terim, tür, asıl kayıt]. Orta düzeyden itibaren terim büyük harfle başlar.
  // "Dersin harf ve kelimeleri" seçiliyken hastaların yarısı dersin kendi kelime ve cümle parçalarıyla gelir.
  function caseList(n) {
    var all = window.TIP.vakalar.map(function (v) { return [v[0], n > 58 ? v[1][0].toLocaleUpperCase('tr') + v[1].slice(1) + (n > 80 ? '.' : '') : v[1], v[2], v]; }); if (K.wholeSet()) return all;
    var known = {}; K.levelLetters(n).forEach(function (c) { known[c] = 1; }); var a = K.shuffle(all.filter(function (v) { return v[3][1].split('').every(function (c) { return c === ' ' || known[c]; }); }));
    var own = (n > 58 ? K.phrases(n, n > 80 ? 24 : 18) : K.buildWords(2, 14)).filter(function (w) { return w.length <= 26 && w.indexOf('_') < 0; }).map(function (w) { return ['Hasta dosyasına şu notu yazın', w, 'Not']; });
    return K.shuffle(own).slice(0, 16).concat(a.slice(0, 16));
  }
  function maskFor(w, share) { var a = {}; if (share > 0) w.split('').forEach(function (ch, i) { if (i && ch !== ' ' && w[i - 1] !== ' ' && Math.random() < share) a[i] = 1; }); return a; }
  function stayOf(w, rate) { return 9 + w.length * 60 / rate * 2.1; }
  function drawBays(bays, bw, cur, t, w) {
    S.ward(bays.length, bw, w);
    bays.forEach(function (b, i) {
      if (!b || b.out > 0.55) S.emptyBed(i * bw, bw); if (!b) return; var x = i * bw, p = { look: b.look, left: b.left01, t: t + i * 3, ent: b.ent, out: b.out || 0, ok: b.ok };
      S.monitor(x + 14, 100, Math.min(104, bw * 0.5), 44, p); S.bed(x, bw, p);
      if (b.out) { S.txt(b.ok ? '✓ Tedavi edildi' : 'Başka hastaneye sevk edildi', x + bw / 2, 40, 12, b.ok ? '#065f46' : '#9f1239', 'center', true); return; }
      S.chart(x + 9, 6, bw - 18, 54, b.txt, b.tur, b.left01, b === cur);
      var fs = 17; while (fs > 10 && S.width(b.w, fs, true, 'Consolas, "Cascadia Mono", "DejaVu Sans Mono", "Courier New", monospace') > bw - 26) fs--; S.tag(b.w, b.n, x + bw / 2, 78, { cur: b === cur, size: fs, mask: b.mask, max: Math.max(W, w) });
    });
  }
  // Boşluklu terimler: boşluk yalnızca sırası geldiyse sayılır; gizli harfte yanlış basınca harf açılır
  function termKey(T, ch, done) {
    if (ch === ' ' && (!T.cur || T.cur.w[T.cur.n] !== ' ')) return; var it = T.cur, m = it && it.mask && it.mask[it.n];
    T.key(ch, done); if (m && T.cur === it && it.mask[it.n] && it.w[it.n] !== ch) delete it.mask[it.n];
  }
  function maskHint(T) { var it = T.cur || T.first(); return it && !(it.mask && it.mask[it.n]) ? it.w[it.n] : null; }
  function maskTyped(T) { var it = T.cur; return it ? [it.w.slice(0, it.n), it.w.slice(it.n).split('').map(function (c, i) { return it.mask && it.mask[it.n + i] ? '_' : c; }).join('')] : ['', '']; }

  K.add('acil', {
    name: 'Acil servis', desc: 'Hastaların süresi dolmadan tanı, tedavi ya da tetkik terimini yazın.', how: 'Kartta yakınma, altında yazılacak terim var. Orta düzeyden itibaren bazı harfler gizlidir. Yazma oyunudur, tanı kılavuzu değildir.',
    goal: function (n) { return K.countFor(n, 'acil', K.at(n, 45, 60, 75, 90), 6, 24, n <= 20 ? 4 : 11); }, goalText: function (v, n) { return v + ' hastayı süresi dolmadan tedavi edin' + (n > 58 ? ', gizli harfleri siz tamamlayın' : ''); },
    make: function () {
      var T = new K.Targets(), n = K.lv(), goal = G().goal, rate = K.rateOf(n), tight = K.by(1, 0.92, 0.85, 0.78), next = K.bag(caseList(n)), bays = [null, null, null, null], done = 0, t = 0, wait = 0, k = 0, share = n > 58 ? K.by(0, 0.15, 0.3, 0.42) : 0; S.reset();
      return {
        lives: 5, space: true,
        update: function (dt) {
          t += dt; wait -= dt; S.step(dt);
          bays.forEach(function (b, i) {
            if (!b) return; b.ent = Math.min(1, b.ent + dt * 1.8);
            if (b.out) { b.out += dt / 1.3; if (b.out >= 1) bays[i] = null; return; }
            b.time -= dt; b.left01 = Math.max(0, b.time / b.stay); if (b.left01 < 0.3 && b.mask) b.mask = {};
            if (b.time <= 0 && G().state === 'run') { T.drop(b); b.out = 0.01; K.loseLife(i * 236 + 118, 120); }
          });
          var free = bays.map(function (b, i) { return b ? -1 : i; }).filter(function (i) { return i >= 0; });
          if ((wait <= 0 || !T.items.length) && free.length && T.items.length + done < goal) {
            var v; for (var i = 0; i < 12; i++) { v = next(); if (!T.items.some(function (x) { return x.w[0] === v[1][0]; })) break; v = null; }
            if (v) { var stay = stayOf(v[1], rate) * tight, slot = pick(free); bays[slot] = { w: v[1], txt: v[0], tur: v[2], n: 0, look: k * 5 + 1, ent: 0, stay: stay, time: stay, left01: 1, slot: slot, mask: maskFor(v[1], v[3] ? share : 0), left: function () { return this.time; } }; T.items.push(bays[slot]); k++; wait = k < 2 ? 0.8 : (1 + K.gapFor(v[1].length, rate)) / K.ramp(done, goal); } else wait = 0.4;
          }
        },
        key: function (ch) {
          termKey(T, ch, function (b) { var x = b.slot * 236 + 118; b.ok = true; b.out = 0.01; done++; SND.pop(); for (var i = 0; i < 5; i++) S.heart(x - 50 + rnd(-12, 24), 212, '#fb7185'); K.addScore(Math.round((b.w.length * 10 + b.left01 * 50) * K.comboMult()), x, 120); });
          K.winIf(done, goal);
        },
        back: function () { T.back(); }, hint: function () { return maskHint(T); }, typed: function () { return maskTyped(T); }, info: function () { return done + ' / ' + goal + ' hasta'; },
        draw: function () { scene(); drawBays(bays, 236, T.cur, t, W); S.fx(); }
      };
    }
  });

  // ------------------------------------------------------------------ Akvaryum
  // Yazılan her doğru harf kalıcı olarak birikir (u.games.akv.harf); eşikler aşıldıkça yeni bitki ve balık gelir
  var STOCK = [
    [0, 'neon', 5, 'Neon tetra'], [0, 'vallisneria', [70, 806], 'Vallisneria'], [120, 'java', [446, 560], 'Java eğreltisi'], [250, 'lepistes', 3, 'Lepistes'], [400, 'anubias', [508, 616], 'Anubias'], [600, 'corydoras', 3, 'Çöpçü balığı'], [850, 'kilic', [226, 716], 'Kılıç bitkisi'],
    [1100, 'karides', 4, 'Kiraz karides'], [1500, 'cim', [470, 150, 790], 'Zemin çimi'], [2000, 'rasbora', 5, 'Rasbora'], [2600, 'rotala', [160, 882], 'Rotala'], [3300, 'zebra', 4, 'Zebra balığı'], [4100, 'kabomba', [306, 640], 'Kabomba'], [5000, 'ramirezi', 2, 'Ramirezi'],
    [6200, 'buce', [392, 584], 'Bucephalandra'], [7600, 'kardinal', 6, 'Kardinal tetra'], [9200, 'melek', 2, 'Melek balığı'], [12000, 'diskus', 2, 'Diskus']
  ];
  function letters() { return APP.num(K.gdata().akv.harf); }
  function nextStock(h) { return STOCK.filter(function (s) { return s[0] > h; })[0]; }
  function tankText(h) { var f = 0, p = 0; STOCK.forEach(function (s) { if (s[0] <= h) { if (S.FISH[s[1]]) f += s[2]; else p++; } }); var q = nextStock(h); return f + ' canlı, ' + p + ' bitki türü' + (q ? '. Sıradaki: ' + q[3] + ', ' + (q[0] - h) + ' harf sonra' : '. Akvaryumunuz tamamlandı!'); }
  K.add('akvaryum', {
    name: 'Akvaryum', desc: 'Yazdıkça bitkiler büyür, yeni balıklar gelir. Akvaryumunuz saklanır.', how: 'Her kelime balıklara yem olur. Yazdığınız doğru harfler birikir ve akvaryumunuz her gün biraz daha zenginleşir.',
    goal: function (n) { return Math.round(K.rateOf(n, 'akvaryum') * 1.5 * 0.85 / 5) * 5; }, goalText: function (v) { return '90 saniyede ' + v + ' harf yazıp balıkları besleyin'; },
    make: function () {
      var g0 = G(), st = new K.Stream(K.byInt(2, 3, 3, 3), K.byInt(4, 7, 9, 13)), goal = G().goal, fish = [], food = [], t = 0, note = null, start = letters(); S.reset();
      function addFish(kind) { var low = kind === 'corydoras' || kind === 'karides', y0 = low ? 250 : kind === 'melek' || kind === 'diskus' ? 110 : 76, y1 = low ? 256 : 232; fish.push({ kind: kind, x: rnd(60, W - 60), y: rnd(y0, y1), vx: 0, vy: 0, gx: rnd(40, W - 40), gy: rnd(y0, y1), y0: y0, y1: y1, d: Math.random() < 0.5 ? 1 : -1, look: fish.length, k: kind === 'karides' ? 1.15 : rnd(1.2, 1.5), sp: kind === 'karides' ? 9 : kind === 'melek' || kind === 'diskus' ? 17 : rnd(24, 36), ph: rnd(0, 9), fed: 0 }); }
      STOCK.forEach(function (s) { if (s[0] <= start && S.FISH[s[1]]) for (var i = 0; i < s[2]; i++) addFish(s[1]); });
      return {
        limit: 90, waitKey: true, stream: st, score: function () { return st.ok; }, won: function () { return st.ok >= goal; },
        extra: function () { return st.ok >= goal * 1.2; }, extraText: 'hedefin %20 üstü', rows: function () { return [['Akvaryumunuz', tankText(letters())]]; },
        update: function (dt) {
          t += dt; S.step(dt); if (note && (note.t -= dt) <= 0) note = null; if (Math.random() < dt * 5) S.bubble(pick([318, 604, 872]) + rnd(-3, 3), 256, rnd(0.9, 2.6), 5.5);
          food.forEach(function (f) { f.y = Math.min(256, f.y + 15 * dt); f.x += Math.sin(t * 3 + f.p) * 6 * dt; f.age += dt; }); food = food.filter(function (f) { return f.age < 16 && !f.eaten; });
          fish.forEach(function (f) {
            var near = null, best = 260; food.forEach(function (p) { if (p.y < f.y0 - 30 || p.y > f.y1 + 14) return; var d = Math.hypot(p.x - f.x, p.y - f.y); if (d < best) { best = d; near = p; } });
            var gx = near ? near.x : f.gx, gy = near ? near.y : f.gy, dx = gx - f.x, dy = gy - f.y, d = Math.hypot(dx, dy) || 1, sp = f.sp * (near ? 2.3 : 0.6 + 0.4 * Math.sin(t * 0.7 + f.ph));
            if (near && d < 9) { near.eaten = true; f.fed = 1; if (Math.random() < 0.5) S.heart(f.x, f.y - 10); } else if (!near && d < 14 || Math.random() < dt * 0.06) { f.gx = clamp(f.x + rnd(-260, 260), 30, W - 30); f.gy = rnd(f.y0, f.y1); }
            f.vx += (dx / d * sp - f.vx) * Math.min(1, dt * 2.2); f.vy += (dy / d * sp * 0.6 - f.vy) * Math.min(1, dt * 2.2); f.x = clamp(f.x + f.vx * dt, 16, W - 16); f.y = clamp(f.y + f.vy * dt, f.y0 - 8, f.y1 + 4); f.fed = Math.max(0, f.fed - dt);
            var side = f.vx > 1.5 ? 1 : f.vx < -1.5 ? -1 : f.d > 0 ? 1 : -1; f.d += (side - f.d) * Math.min(1, dt * 7);
          });
        },
        key: function (ch) {
          if (!st.key(ch)) return; var a = K.gdata().akv, h = a.harf = letters() + 1; if (ch === ' ') APP.save(); // oyun yarıda bırakılsa da harfler kalsın
          if (ch === ' ') { var x = rnd(140, W - 140); for (var i = 0; i < 4; i++) food.push({ x: x + rnd(-16, 16), y: 50 + rnd(0, 6), p: rnd(0, 6), age: 0 }); }
          STOCK.forEach(function (s) { if (s[0] === h) { note = { s: 'Yeni: ' + s[3], t: 3.5 }; SND.pop(); if (S.FISH[s[1]]) for (var i = 0; i < s[2]; i++) addFish(s[1]); } });
        },
        hint: function () { return st.s[st.i]; }, typed: function () { return st.typed(); }, info: function () { return st.ok + (g0.mixed ? '' : ' / ' + goal) + ' harf'; },
        draw: function () {
          scene(); var c = K.ctx(), h = letters(); S.tank(t);
          function plants(back) { STOCK.forEach(function (s, i) { if (s[0] > h || S.FISH[s[1]]) return; var far = s[1] === 'vallisneria' || s[1] === 'rotala' || s[1] === 'kabomba'; if (far !== back) return; s[2].forEach(function (x, j) { S.plantAt(s[1], x, s[1] === 'java' && !j ? 206 : s[1] === 'anubias' && !j ? 228 : back ? 258 : 266, clamp(0.22 + (h - s[0]) / 1500, 0, 1), t, i * 7 + j); }); }); }
          plants(true); S.hardscape(); fish.forEach(function (f) { if (f.y < 238) one(f); }); plants(false); fish.forEach(function (f) { if (f.y >= 238) one(f); });
          function one(f) { S.fish(f.kind, f.x, f.y, Math.abs(f.d) < 0.25 ? 0.25 * (f.d < 0 ? -1 : 1) : f.d, t + f.ph, f.k * (1 + 0.06 * f.fed), clamp(f.vy / 60, -0.4, 0.4), f.look); }
          food.forEach(function (f) { c.fillStyle = '#c8763a'; c.beginPath(); c.arc(f.x, f.y, 1.7, 0, 6.29); c.fill(); c.fillStyle = 'rgba(255,225,170,.8)'; c.beginPath(); c.arc(f.x - 0.5, f.y - 0.5, 0.6, 0, 6.29); c.fill(); });
          S.fx(); S.glass(); S.strip(st, 22, 19, { x: 60 });
          var q = nextStock(h); S.txt(q ? 'Sıradaki ' + q[3] + ': ' + (q[0] - h) + ' harf' : 'Akvaryum tamamlandı', W - 12, 288, 11, 'rgba(255,255,255,.85)', 'right', true); S.txt('Toplam ' + h + ' harf', 12, 288, 11, 'rgba(255,255,255,.85)', 'left', true);
          if (note) { c.globalAlpha = Math.min(1, note.t); S.txt(note.s, W / 2, 84, 21, '#fff7c2', 'center', true); c.globalAlpha = 1; }
        }
      };
    }
  });

  // ------------------------------------------------------------------ Park koşusu
  var PXC = 40; // bir harfte alınan yol (piksel)
  K.add('kosu', {
    name: 'Park koşusu', desc: 'Akşam parkında 3 km koşu, 4 km yürüyüş. Yazdıkça ilerler, engelleri aşarsınız.', how: 'Sarı kelimeler engeldir: hatasız yazarsanız üstünden atlarsınız, takılırsanız 2 saniye kaybedersiniz.',
    goal: function (n) { return K.rateOf(n, 'kosu'); }, goalText: function (v) { return '3 km koşuyu ve 4 km yürüyüşü en az ' + v + ' kar/dk tempoyla bitirin'; },
    make: function () {
      var n = K.lv(), rate = K.rateOf(n), st = new K.Stream(0, 0, K.streamText(n, Math.round(rate * 2))), C = st.s.length, obs = [], pos = 0, v = 0, ph = 0, t = 0, air = 0, trip = 0, clean = 0, falls = 0, over = 0, RX = 250; S.reset();
      var at0 = 0; st.s.split(' ').forEach(function (w, i) { var run = at0 / C < 3 / 7, every = run ? 4 : 7; if (i && i % every === every - 1 && w.length > 1 && at0 + w.length < C) obs.push({ a: at0, b: at0 + w.length, kind: (i * 3 + n) % 4, bad: false, done: false }); at0 += w.length + 1; });
      function km() { return pos / C * 7; }
      function current() { return obs.filter(function (o) { return !o.done && st.i >= o.a && st.i < o.b; })[0]; }
      return {
        limit: Math.round(C * 60 / rate), stream: st, waitKey: true, won: function () { return st.i >= C; }, score: function () { return Math.round(st.i / C * 700) + clean * 25 + (st.i >= C ? Math.round(Math.max(0, G().limit - G().t) * 5) : 0); },
        extra: function () { return falls <= 1; }, extraText: 'en çok bir engele takılmak', rows: function () { return [['Engeller', clean + ' engel aşıldı, ' + falls + ' engele takıldınız'], ['Yol', String(Math.round(st.i / C * 70) / 10).replace('.', ',') + ' km']]; },
        update: function (dt) {
          t += dt; S.step(dt); var o = pos; pos += (st.i - pos) * Math.min(1, dt * 3.2); v += ((pos - o) / dt - v) * Math.min(1, dt * 5); var walk = km() > 3; ph += Math.min(walk ? 8 : 13, v * PXC / (walk ? 13 : 15)) * dt; air = Math.max(0, air - dt * 1.7); trip = Math.max(0, trip - dt * 1.8);
          if (v > 1.2 && !walk && !air && Math.random() < dt * 9) S.dust(RX - 8, S.PY + 12, 1, 'rgba(240,190,160,.8)', 40, S.PY + 14);
          if (over && (over -= dt) <= 0) { G().win = true; K.endGame(); } if (over) G().t -= dt; // son adımlar süreden sayılmaz
        },
        key: function (ch) {
          if (over || st.i >= C) return; var o = current(), ok = st.key(ch);
          if (o && !ok && !o.bad) { o.bad = true; }
          if (o && ok && st.i >= o.b) { o.done = true; if (o.bad) { falls++; trip = 1; G().t = Math.min(G().limit - 0.1, G().t + 2); K.floatText('Takıldınız, 2 sn kayıp', RX, 150, '#b00000'); SND.thud(0.7); } else { clean++; air = 1; K.floatText('Atladınız! +25', RX, 150, '#0d6b12'); SND.pop(); } }
          if (st.i >= C) over = 1.1;
        },
        hint: function () { return st.s[st.i]; }, typed: function () { return st.typed(); }, info: function () { return String(Math.round(st.i / C * 70) / 10).replace('.', ',') + ' / 7 km'; },
        draw: function () {
          scene(); var walk = km() > 3, c = K.ctx(); S.park(pos * PXC, t, walk);
          var y = S.PY + 12; for (var k = 1; k < 8; k++) { var fx = RX + (k / 7 * C - pos) * PXC; if (fx < -40 || fx > W + 40) continue; c.fillStyle = '#e2e8f0'; c.fillRect(fx, 196, 3, 58); c.fillStyle = k === 7 ? '#dc2626' : '#0f766e'; c.fillRect(fx - 22, 182, 46, 20); S.txt(k === 7 ? 'BİTİŞ' : k + ' km', fx + 1, 192.5, 12, '#fff', 'center', true); }
          obs.forEach(function (o) { var x = RX + 30 + (o.b - pos) * PXC - (o.done ? 26 : 0); if (x > -60 && x < W + 60) S.obstacle(o.kind, x, y); });
          S.runner(RX, y, ph, walk ? 0 : 1, air ? Math.sin(air * Math.PI) * 46 : 0, trip > 0 ? Math.sin(trip * Math.PI) : 0); S.fx();
          S.strip(st, 26, 20, { mark: function (i) { return obs.some(function (o) { return i >= o.a && i < o.b; }) ? '#fcd34d' : null; } }); S.kmbar(km(), 7, 3);
        }
      };
    }
  });

  // ------------------------------------------------------------------ Film repliği
  var seenQ = []; // son oyunlarda çıkan replikler hemen yinelenmesin
  K.add('replik', {
    name: 'Film repliği', desc: 'Ünlü replikler eksik harflerle perdede. Tamamlayıp yazın, filmi öğrenin.', how: 'Altı çizili yerlerdeki harfleri siz bulun. İki kez yanılırsanız harf açılır. Repliklerde bütün harfler geçer.', note: 'Repliklerde bütün harfler geçer, seviye arttıkça eksik harf çoğalır',
    goal: function (n) { return Math.round(K.at(n, 3, 4, 5, 6)); }, goalText: function (v, n) { return v + ' repliği eksik harfleriyle birlikte süre bitmeden yazın'; },
    make: function () {
      var n = K.lv(), fix = tr(n), count = Math.round(K.by(3, 4, 5, 6)), share = K.by(0.12, 0.25, 0.34, 0.45), maxLen = K.by(28, 44, 60, 70), pool = window.REPLIKLER.filter(function (q) { return q[0].length <= maxLen; });
      var list = K.shuffle(pool.filter(function (q) { return seenQ.indexOf(q[0]) < 0; })); if (list.length < count) list = K.shuffle(pool);
      if (n <= 58 && !K.wholeSet()) { // önce öğrenilen harfleri en çok kullanan replikler
        var known = K.levelLetters(n), far = function (q) { var a = K.low(q[0]).replace(/[^a-zçğıöşü]/g, '').split(''); return a.filter(function (c) { return known.indexOf(c) < 0; }).length / a.length; };
        list = K.shuffle(list.map(function (q) { return { q: q, f: far(q) }; }).sort(function (a, b) { return a.f - b.f; }).slice(0, Math.max(count, 8)).map(function (o) { return o.q; }));
      }
      list = list.slice(0, count); seenQ = seenQ.concat(list.map(function (q) { return q[0]; })).slice(-24);
      var texts = list.map(function (q) { return fix(q[0]); }), at = 0, st, t = 0, end = 0, enter = 0, lastT = 0, filled = 0, gaps = 0, total = texts.reduce(function (a, s) { return a + s.length; }, 0);
      function load() { var s = texts[at], g = {}, a = K.shuffle(s.split('').map(function (c, i) { return i; }).filter(function (i) { return /[a-zçğıöşü]/i.test(s[i]); })); a.slice(0, Math.max(1, Math.round(a.length * share))).forEach(function (i) { g[i] = 1; }); st = { s: s, i: 0, gap: g, wrong: false, miss: 0 }; enter = 0; lastT = 0; }
      load();
      return {
        limit: Math.round(total * 60 / (K.rateOf(n) * 0.85) + count * 5 + total * 0.8 * share * K.at(n, 2.4, 2.1, 1.9, 1.7)), space: true, won: function () { return at >= count; }, extra: function () { return filled >= gaps * 0.8; }, extraText: 'eksik harflerin %80’ini ilk seferde bilmek', rows: function () { return [['Eksik harf', filled + ' / ' + gaps + ' ilk seferde bilindi'], ['Filmler', list.slice(0, Math.max(1, at)).map(function (q) { return '<span class="chip">' + APP.esc(q[1]) + '</span>'; }).join(' ')]]; },
        update: function (dt) { t += dt; enter = Math.min(1, enter + dt * 2); if (end) { G().t -= dt; if ((end -= dt) <= 0) { end = 0; at++; if (at >= count) { K.addScore(Math.round((G().limit - G().t) * 5)); G().win = true; K.endGame(); } else load(); } } },
        key: function (ch) {
          if (end) return; var exp = st.s[st.i], now = performance.now(), dt = lastT ? now - lastT : 0, gap = st.gap[st.i]; lastT = now;
          if (ch !== exp) { if (!st.wrong && !gap) K.record(exp, false, dt); st.wrong = true; st.miss++; K.bad(); if (gap && st.miss >= 2) { delete st.gap[st.i]; gaps++; } return; } // bilinmeyen harf tuş hatası sayılmaz
          if (!gap && !st.wrong) K.record(exp, true, dt); if (gap) { gaps++; if (!st.miss) filled++; } G().hits++; K.good(); SND.key(); K.addScore(gap && !st.miss ? 12 : 2); if (ch === ' ' || st.i === st.s.length - 1) G().words++; st.i++; st.wrong = false; st.miss = 0;
          if (st.i >= st.s.length) { end = 2.2; SND.pop(); }
        },
        hint: function () { return end || st.gap[st.i] ? null : st.s[st.i]; },
        typed: function () { var a = st.s.lastIndexOf(' ', st.i - 1) + 1, b = st.s.indexOf(' ', st.i); if (b < 0) b = st.s.length; return [st.s.slice(a, st.i), st.s.slice(st.i, b).split('').map(function (c, i) { return st.gap[st.i + i] ? '_' : c; }).join('')]; },
        info: function () { return Math.min(count, at + (end ? 1 : 0)) + ' / ' + count + ' replik'; },
        draw: function () { scene(); var q = list[Math.min(at, count - 1)]; S.cinema(q[3], t, enter, end ? 1 : st.i / st.s.length); S.quote(st, t); if (end) S.caption(q[1], q[2] + ' yapımı', Math.min(1, (2.2 - end) * 3)); }
      };
    }
  });

  // ------------------------------------------------------------------ Dedektif
  var KADIN = ['Ayla', 'Nermin', 'Selin', 'Jale', 'Filiz', 'Meltem', 'Leyla', 'Gonca'], ERKEK = ['Kemal', 'Orhan', 'Tarık', 'Vedat', 'Rıza', 'Cemil', 'Hakan', 'Umut'];
  var OLAY = [['Kayıp kolye', 'Müzedeki yakut kolye gece çalındı.'], ['Boş kasa', 'Sabah açılan kasa bomboş bulundu.'], ['Çalınan tablo', 'Sergideki tablonun yerinde yalnızca çerçeve kaldı.'], ['Gizli tarif', 'Pastanenin gizli tarif defteri kayboldu.'], ['Sessiz tren', 'Yemekli vagonda bir çanta ortadan kayboldu.'], ['Kayıp kupa', 'Şampiyonluk kupası törenden önce yok oldu.'], ['Eski harita', 'Kütüphaneden değerli bir harita çalındı.'], ['Söndürülen fener', 'Deniz fenerinin merceği gece sökülmüş.']];
  var IPUCU = {
    sac: function (s) { return pick(['Olay yerinde ' + s.sac + ' bir saç teli bulundu.', 'Tanık, kaçan kişinin saçı ' + s.sac + ' renkteydi dedi.']); },
    uzun: function (s) { return s.uzun ? pick(['Kaçarken uzun saçları savruluyordu.', 'Kamerada uzun saçlı biri görünüyor.']) : pick(['Bekçi, saçı kısacıktı dedi.', 'Kamerada kısa saçlı biri görünüyor.']); },
    gozluk: function (s) { return s.gozluk ? pick(['Masada bir gözlük camı izi vardı, hırsız gözlüklü.', 'Garson, gözlük takıyordu diye anlattı.']) : pick(['Tanık, gözlük takmıyordu dedi.', 'Hırsız uzağı gözlüksüz görüyordu.']); },
    sapka: function (s) { return s.sapka ? pick(['Gölgesinde fötr bir şapka seçiliyordu.', 'Şapkasını hiç çıkarmadığı söylendi.']) : pick(['Başı açıktı, şapka takmıyordu.', 'Yağmurda saçı ıslanmış, şapkası yokmuş.']); },
    biyik: function (s) { return s.biyik ? pick(['Bardakta bıyık boyası izi bulundu.', 'Kapıcı, bıyıklı birini gördüğünü söyledi.']) : pick(['Tanık, bıyığı yoktu diye yemin etti.', 'Kamerada bıyıksız bir yüz görünüyor.']); },
    atki: function (s) { return s.atki ? pick(['Kapıya takılan ' + s.atki + ' iplik bir atkıdan kopmuş.', 'Boynunda ' + s.atki + ' bir atkı vardı.']) : pick(['Boynu açıktı, atkısı yoktu.', 'Soğuğa rağmen atkı takmamıştı.']); }
  }, KEYS = Object.keys(IPUCU);
  function makeCase(count) { // yalnızca bir kişiyi gösteren 3-5 ipuçlu dosya
    for (var tryNo = 0; ; tryNo++) {
      var names = K.shuffle(KADIN).slice(0, Math.ceil(count / 2)).map(function (x) { return [x, 0]; }).concat(K.shuffle(ERKEK).slice(0, Math.floor(count / 2)).map(function (x) { return [x, 1]; }));
      var all = K.shuffle(names).map(function (q, i) { var man = q[1]; return { ad: q[0], sac: pick(['siyah', 'sarı', 'kızıl', 'kır']), uzun: man ? Math.random() < 0.15 : Math.random() < 0.7, gozluk: Math.random() < 0.5, sapka: Math.random() < 0.45, biyik: man ? Math.random() < 0.6 : false, atki: Math.random() < 0.55 ? pick(['kırmızı', 'yeşil', 'mavi']) : null, look: Math.floor(rnd(0, 4)) }; });
      var c = Math.floor(rnd(0, count)), left = all.map(function (s, i) { return i; }), clues = [];
      K.shuffle(KEYS).forEach(function (k) { if (left.length < 2) return; var out = left.filter(function (i) { return all[i][k] !== all[c][k]; }); if (!out.length || out.length === left.length - 1 && clues.length < 2) return; clues.push({ k: k, out: out, s: IPUCU[k](all[c]) }); left = left.filter(function (i) { return out.indexOf(i) < 0; }); });
      if (left.length === 1 && clues.length >= 3 && clues.length <= 5 || tryNo > 4000) return { all: all, c: c, clues: clues };
    }
  }
  K.add('dedektif', {
    name: 'Dedektif', desc: 'Yazdıkça ipuçları açılır. Fotoğraflara bakın, suçluyu siz bulun.', how: 'Önce dosyayı yazın. İpuçları bitince suçlunun adını yazın. Yanlış suçlama 15 saniye götürür, ikincisinde dosya kapanır.', note: 'Tutanaklarda bütün harfler geçer, seviye arttıkça şüpheli çoğalır',
    goal: function (n) { return K.rateOf(n, 'dedektif'); }, goalText: function (v, n) { return 'İpuçlarını yazıp süre bitmeden suçluyu bulun' + (n > 58 ? ', şüphelileri kendiniz eleyin' : ''); },
    make: function () {
      var n = K.lv(), fix = tr(n), D = makeCase(n <= 20 ? 4 : n <= 58 ? 5 : 6), olay = pick(OLAY), texts = [olay[1]].concat(D.clues.map(function (c) { return c.s; })).map(fix), at = 0, st = new K.Stream(0, 0, texts[0]), t = 0, out = {}, wrong = 0, sel = -1, ty = 0, over = 0, names = D.all.map(function (s) { return fix(s.ad); }), total = texts.join('').length;
      function asking() { return at >= texts.length; }
      return {
        space: true, limit: Math.round(total * 60 / (K.rateOf(n) * 0.82) + K.at(n, 30, 26, 24, 22)), won: function () { return over > 0; }, extra: function () { return !wrong; }, extraText: 'suçluyu ilk seferde bulmak', rows: function () { return [['Dosya', APP.esc(olay[0]) + ': suçlu <b>' + APP.esc(D.all[D.c].ad) + '</b>']]; },
        update: function (dt) { t += dt; if (over) { G().t -= dt; if ((over -= dt) <= 0) { over = 0.01; G().win = true; K.endGame(); } } },
        key: function (ch) {
          if (over) return;
          if (!asking()) {
            if (!st.key(ch)) return; if (st.i < st.s.length) return; G().words++; K.addScore(50, W / 2, 200); SND.pop();
            if (at) { if (n <= 58) D.clues[at - 1].out.forEach(function (i) { out[i] = 1; }); } at++; if (!asking()) st = new K.Stream(0, 0, texts[at]); return;
          }
          if (ch === ' ') return; if (sel < 0) { sel = names.findIndex(function (s, i) { return s[0] === ch && out[i] !== 2; }); if (sel < 0) { K.bad(); return; } ty = 0; }
          if (names[sel][ty] !== ch) { K.bad(); return; } ty++; G().hits++; SND.key(); if (ty < names[sel].length) return;
          if (sel === D.c) { K.addScore(300 + Math.round(Math.max(0, G().limit - G().t) * 5), W / 2, 120); K.good(); over = 2; SND.crash(0.5); return; }
          wrong++; out[sel] = 2; sel = -1; SND.err(); if (wrong > 1) { K.endGame(); return; } G().t = Math.min(G().limit - 5, G().t + 15); K.floatText('Suçsuz! 15 sn kayıp', W / 2, 120, '#ffb4b4');
        },
        back: function () { if (asking()) sel = -1; }, hint: function () { return asking() ? null : st.s[st.i]; }, typed: function () { return asking() ? (sel < 0 ? ['', ''] : [names[sel].slice(0, ty), names[sel].slice(ty)]) : st.typed(); },
        info: function () { return over ? 'Dosya çözüldü' : asking() ? 'Suçlu kim?' : at ? 'İpucu ' + at + ' / ' + D.clues.length : 'Dosya: ' + olay[0]; },
        draw: function () {
          scene(); var c = K.ctx(), m = D.all.length, gap = (W - 60) / m, pins = []; S.desk(t);
          D.all.forEach(function (s, i) { var x = 30 + gap * (i + 0.5), y = 20 + (i * 37 % 3) * 7; pins.push([x, y]); S.suspect(s, x, y, 1.16, ((i * 53 % 7) - 3) * 0.013, over && i === D.c ? 2 : i === sel ? 3 : out[i] ? 1 : 0, i); }); S.string(pins);
          if (asking()) S.note(over ? 'DOSYA KAPANDI: ' + olay[0].toLocaleUpperCase('tr') : 'SUÇLU KİM? ADINI YAZIN', { s: over ? fix('Suçlu ' + D.all[D.c].ad + ' yakalandı.') : sel < 0 ? '' : names[sel], i: over ? 99 : ty, wrong: false }, t); else S.note(at ? 'İPUCU ' + at + ' / ' + D.clues.length : 'DOSYA: ' + olay[0].toLocaleUpperCase('tr'), st, t);
        }
      };
    }
  });

  // ------------------------------------------------------------------ rozetler
  function passed(g, id) { return Object.keys(g.levels).some(function (k) { return k.slice(2) === id && Object.keys(g.levels[k].done).length; }); }
  K.badge('zombi', ['Z', 'Barikat', 'Zombi savunmasında bir seviye geçin.'], function (g) { return passed(g, 'zombi'); });
  K.badge('uzay', ['U', 'Dünya’nın koruyucusu', 'Ana gemiyi yok edin.'], function (g) { return passed(g, 'uzay'); });
  K.badge('acil', ['+', 'Nöbetçi hekim', 'Acil serviste bir seviyeyi hiç can kaybetmeden geçin.'], function (g, id, s, G) { return id === 'acil' && G.win && G.lives === 5; });
  K.badge('sinema', ['F', 'Sinema tutkunu', 'Film repliğinde 5 seviye geçin.'], function (g) { return Object.keys(g.levels).reduce(function (a, k) { return a + (k.slice(2) === 'replik' ? Object.keys(g.levels[k].done).length : 0); }, 0) >= 5; });
  K.badge('dedektif', ['D', 'Usta dedektif', 'Suçluyu ilk suçlamada bulun.'], function (g, id, s, G) { return id === 'dedektif' && !!G.win && G.g.extra(); });
  K.badge('akvaryum', ['A', 'Akvarist', 'Akvaryumunuza 2000 harf yazın.'], function (g) { return APP.num(g.akv.harf) >= 2000; });
  K.badge('kosu', ['7K', '7 kilometre', 'Park koşusunu tamamlayın.'], function (g) { return passed(g, 'kosu'); });

  // ------------------------------------------------------------------ ağ oyunlarının sahneleri (agyaris.js kullanır)
  // list: ilk satır hız, sonrakiler "kelime an yer" (kelimedeki boşluk _ olur); place: hedefin o andaki yeri; draw: sahne
  var NW = 752; // oyun alanı; sağında puan tablosu var
  APP.YENI = {
    zombi: {
      coop: true, what: 'zombi', counts: { 120: 24, 240: 40, 420: 60 },
      list: function (n, count, players) {
        K.setLv(n); var list = K.buildWords(K.byInt(2, 3, 3, 4), K.byInt(4, 6, 8, 11)), next = K.dressed(list), avg = K.avgLen(list), gap = Math.max(0.55, avg * 60 / (K.netRate(n) * 0.8) / players), stay = K.by(26, 20, 17, 14), out = [], t = 0;
        for (var i = 0; i < 4000 && out.length < count; i++) { var on = out.filter(function (o) { return t - o.t < stay; }), w = on.length < 11 && K.distinct(next, on); if (!w) { t += 0.3; continue; } out.push({ w: w, t: t, k: kindOf(w, avg) }); t += out.length % Math.round(count / 3) ? gap / K.at(clamp(out.length, 1, 58), 0.9, 1.2, 1.2, 1.2) : 4; }
        return [Math.round(stay * 10)].concat(out.map(function (o) { return o.w + ' ' + Math.round(o.t * 10) + ' ' + o.k; })).join('\n');
      },
      init: function (it, v) { it.kind = clamp(it.x, 0, 2); it.look = it.k; it.stay = v * 100 / PACE[it.kind]; it.y = lane(it.k); it.hurt = 0; },
      place: function (it, age) { it.x = NW + 20 - (NW + 20 - WALL) * age / it.stay; },
      mid: function (it) { return [clamp(it.x, 60, NW - 60), it.y - 60]; },
      start: function () { S.reset(); this.dead = []; this.tips = {}; this.t = 0; },
      took: function (it, i) { kill(it, this.dead); shoot(this.tips[i] || [90, 180], it, true); },
      hit: function (it, i) { shoot(this.tips[i] || [90, 180], it, false); },
      lost: function (it) { S.rocks(WALL - 20, it.y - 30, 10, '#94683a', 26); SND.thud(1); },
      draw: function (items, cur, o) { // o: { hp, players: [{ col, aim }], t }
        scene(); var dt = clamp(o.t - this.t, 0, 0.05), self = this; this.t = o.t; S.step(dt); S.night(o.t); drawDead(this.dead, dt); S.barricade(o.hp, 200, o.t);
        o.players.forEach(function (p, i) { var a = p.aim; self.tips[i] = S.defender(28 + (i % 2) * 34, 226 + i * 13, 1.02, a ? a.x : 700, a ? a.y - 44 : 190, p.col, 0); });
        drawHorde(items, cur, o.t, NW); S.fogFront(o.t); S.fx();
      }
    },
    acil: {
      what: 'hasta', counts: { 120: 12, 240: 20, 420: 32 }, space: true,
      list: function (n, count, players) {
        K.setLv(n); var cases = caseList(n), all = window.TIP.vakalar, next = K.bag(cases), out = [], t = 0, busy = [0, 0, 0, 0], rate = K.netRate(n);
        for (var i = 0; i < 6000 && out.length < count; i++) {
          var free = busy.map(function (b, j) { return b <= t ? j : -1; }).filter(function (j) { return j >= 0; }), on = out.filter(function (o) { return t - o.t < o.stay; }), v = free.length && next(); if (!v || on.some(function (o) { return o.w[0] === v[1][0]; })) { t += 0.3; continue; }
          var s = pick(free), stay = stayOf(v[1], rate); busy[s] = t + stay + 1.4; out.push({ w: v[1], t: t, stay: stay, x: s + 4 * (all.indexOf(v[3]) + 1) }); t += out.length < 3 ? 0.8 : (2.6 + v[1].length * 60 / rate) / players;
        }
        return [n].concat(out.map(function (o) { return o.w.replace(/ /g, '_') + ' ' + Math.round(o.t * 10) + ' ' + o.x; })).join('\n');
      },
      init: function (it, n) { var v = window.TIP.vakalar[Math.floor(it.x / 4) - 1] || ['Hasta dosyasına şu notu yazın', it.w, 'Not']; it.slot = it.x % 4; it.txt = v[0]; it.tur = v[2]; it.look = it.k * 5 + 1; it.stay = stayOf(it.w, K.netRate(n)) * 1000; it.mask = maskFor(it.w, n > 58 ? K.at(n, 0, 0.2, 0.4, 0.6) : 0); },
      place: function (it, age) { it.left01 = 1 - age / it.stay; it.ent = Math.min(1, age / 550); if (it.left01 < 0.3) it.mask = {}; },
      mid: function (it) { return [it.slot * NW / 4 + NW / 8, 130]; },
      start: function () { S.reset(); this.gone = []; this.t = 0; },
      took: function (it) { it.ok = true; it.out = 0.01; this.gone.push(it); for (var i = 0; i < 5; i++) S.heart(it.slot * NW / 4 + 50 + rnd(-12, 24), 212); },
      hit: function () {}, lost: function (it) { it.out = 0.01; this.gone.push(it); },
      key: termKey, hint: maskHint, typed: maskTyped,
      draw: function (items, cur, o) {
        scene(); var dt = clamp(o.t - this.t, 0, 0.05), bays = [null, null, null, null]; this.t = o.t; S.step(dt); this.gone = this.gone.filter(function (b) { b.out += dt / 1.3; if (b.out < 1) bays[b.slot] = b; return b.out < 1; });
        items.forEach(function (it) { bays[it.slot] = it; }); drawBays(bays, NW / 4, cur, o.t, NW); S.fx();
      }
    }
  };
})();
