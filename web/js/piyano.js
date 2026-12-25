// 10 Parmak — Piyano: şarkı hep kendi ritminde çalar, yazma hızı tempoyu değiştirmez.
// Her doğru harf müziği yalnızca bir sonraki harfe yetecek kadar sürdürür (P.tank, saniye); süre birikmez, yazma durunca müzik de durur.
// Nota tuşları seçeneğinde her tuş bir notadır: en çok 3 nota önden basılabilir, geç kalınırsa şarkı durur.
// İnternetsiz çalışır, sesler tarayıcıda üretilir. Sonuçlar u.games.piano içinde tutulur.
(function () {
  'use strict';
  var APP = window.APP, $ = APP.$, $$ = APP.$$, esc = APP.esc;
  var W = 944, H = 300, HD = APP.HD, TOP = HD.PIANO.top, PY = HD.PIANO.y; // yazı şeridi, nota yolu, piyano tuşları
  var FONT = '"Segoe UI", "DejaVu Sans", Verdana, Tahoma, sans-serif', MONO = 'Consolas, "Cascadia Mono", "Courier New", monospace';
  var SRC = {
    ders: ['Dersin kelimeleri', 'Seçtiğiniz dersin harf ve kelimeleri, karışık sırayla. Hedef hızda yazdıkça müzik kesilmeden çalar.'],
    metin: ['Ders metni', 'Seçtiğiniz dersin kendi satırları. Hedef hızda yazdıkça müzik kesilmeden çalar.'],
    tum: ['Tüm harfler', 'Bütün harflerden sık kullanılan Türkçe kelimeler. Hedef hızda yazdıkça müzik kesilmeden çalar.'],
    nota: ['Nota tuşları', 'Klavye gerçek piyano olur: her notanın hep aynı tuşu vardır. Alt sıra kalın, üst sıra ince seslerdir.']
  };
  var FINGER = { L5: 'sol serçe', L4: 'sol yüzük', L3: 'sol orta', L2: 'sol işaret', R2: 'sağ işaret', R3: 'sağ orta', R4: 'sağ yüzük', R5: 'sağ serçe' };
  var AD = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  var SIYAH = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };
  function black(m) { return !!SIYAH[m % 12]; }

  function pdata() {
    var p = APP.KIT.gdata().piano;
    if (!SRC[p.src]) p.src = 'ders';
    return p;
  }
  var HIZ = [30, 40, 50, 60, 80, 100, 120, 150, 180, 220, 260, 300, 350, 400], ONDE = 3; // hedef hızlar (kar/dk), nota tuşlarında önden basılabilecek nota
  function pace() { // seçilmemişse dersin geçme hızı
    var p = pdata(); if (HIZ.indexOf(p.pace) >= 0) return p.pace;
    var t = APP.targetNet(lessonNo()); return HIZ.filter(function (h) { return h >= t; })[0] || HIZ[HIZ.length - 1];
  }
  // ------------------------------------------------------------------ kullanıcının kendi şarkıları (midi.js)
  function midiAl(file) {
    if (!file) return;
    if (file.size > 3e6) { APP.alert('Dosya çok büyük. MIDI dosyaları genellikle 1 MB’tan küçüktür.', '⚠️', 'Kendi şarkını ekle'); return; }
    file.arrayBuffer().then(function (buf) { midiSor(window.MIDI.oku(buf), file.name.replace(/\.[^.]*$/, '').replace(/[_\s]+/g, ' ').trim()); })
      .catch(function (e) { APP.alert(esc(e && e.midi ? e.message : 'Dosya okunamadı.') + '<br>Uzantısı .mid ya da .midi olan bir dosya seçin. MP3 gibi ses dosyaları notaya çevrilemez.', '⚠️', 'Kendi şarkını ekle'); });
  }
  function midiSor(gr, ad) {
    var sec = window.MIDI.ezgiNo(gr);
    APP.modal({
      title: 'Kendi şarkını ekle',
      body: '<div class="form-row"><label for="md-ad">Şarkının adı</label><input type="text" id="md-ad" maxlength="40" autocomplete="off" value="' + esc(ad.slice(0, 40)) + '"></div>' +
        '<div class="form-row"><label for="md-ezgi">Ezgiyi çalan bölüm</label><select id="md-ezgi">' + gr.map(function (g, i) { return '<option value="' + i + '"' + (i === sec ? ' selected' : '') + '>' + esc(window.MIDI.bolumAdi(g, i)) + '</option>'; }).join('') + '</select></div>' +
        '<p>Süre ' + APP.fmtTime(window.MIDI.sure(gr)) + '. Ezgi ekranda akar, öteki bölümler eşlik olarak duyulur. Şarkı yalnızca bu bilgisayarda saklanır.</p><div class="err" id="md-err"></div>',
      buttons: [{ label: '✗ Vazgeç' }, { label: '✓ Ekle', cls: 'primary', onClick: function () {
        var isim = $('#md-ad').value.trim(); if (!isim) { $('#md-err').textContent = 'Şarkıya bir ad verin.'; return false; }
        var id = window.MIDI.ekle(isim, gr, +$('#md-ezgi').value);
        if (!id) { $('#md-err').textContent = 'Yer kalmadı. Eklediğiniz şarkılardan birini silip yeniden deneyin.'; return false; }
        render(); setTimeout(function () { var b = $('#piano-songs [data-song="' + id + '"]'); if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); } APP.toast('Şarkı eklendi: ' + isim); }, 0);
      } }]
    });
  }
  function midiSil(id) {
    APP.confirm('“' + esc(songById(id).ad) + '” listenizden silinsin mi? Bu şarkıdaki yıldızlar da silinir.', '🗑️', 'Şarkıyı sil', '✓ Sil').then(function (ok) {
      if (!ok) return; window.MIDI.sil(id);
      APP.db().users.forEach(function (u) { var g = u.games && u.games.piano; if (g && g.songs) delete g.songs[id]; }); APP.save(); render();
    });
  }
  function songById(id) { return window.SARKILAR.filter(function (s) { return s.id === id; })[0]; }

  // ------------------------------------------------------------------ piyano sesi
  var wave = null, wet = null, voices = [];
  function setup(a) {
    if (wave) return;
    var amp = [0, 1, 0.52, 0.3, 0.2, 0.12, 0.08, 0.045, 0.03, 0.015], re = new Float32Array(amp.length), im = new Float32Array(amp);
    wave = a.createPeriodicWave(re, im);
    var len = Math.floor(a.sampleRate * 1.5), buf = a.createBuffer(2, len, a.sampleRate); // küçük salon yankısı
    for (var c = 0; c < 2; c++) { var d = buf.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    var cv = a.createConvolver(), g = a.createGain(); cv.buffer = buf; g.gain.value = 0.22; cv.connect(g); g.connect(APP.audioOut(a)); wet = cv;
  }
  function tone(m, vel, sec) {
    var a = APP.audio(); if (!a) return; setup(a);
    var out = APP.audioOut(a), t = a.currentTime, f = 440 * Math.pow(2, (m - 69) / 12), dur = Math.max(0.9, Math.min(3.4, sec || 1.2));
    var g = a.createGain(), lp = a.createBiquadFilter(), o1 = a.createOscillator(), o2 = a.createOscillator(), h = a.createOscillator(), hg = a.createGain();
    var peak = 0.075 * vel;
    o1.setPeriodicWave(wave); o2.setPeriodicWave(wave); o1.frequency.value = f; o2.frequency.value = f; o1.detune.value = -2.5; o2.detune.value = 2.5;
    lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.setValueAtTime(Math.min(9000, f * (4 + 5 * vel)), t); lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 1.6), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(peak * 0.42, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    h.type = 'sine'; h.frequency.value = Math.min(2400, f * 5.4); hg.gain.setValueAtTime(peak * 0.28, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045); // çekiç vuruşu
    o1.connect(lp); o2.connect(lp); lp.connect(g); h.connect(hg); hg.connect(g); g.connect(out); g.connect(wet);
    [o1, o2].forEach(function (o) { o.start(t); o.stop(t + dur + 0.03); }); h.start(t); h.stop(t + 0.06);
    var v = { g: g, end: t + dur }; voices = voices.filter(function (x) { return x.end > t; }); voices.push(v);
    if (voices.length > 28) damp(voices.shift(), t);
  }
  // Akıcı çalmanın sesi: when anında başlar, hold saniye boyunca gerçek piyano gibi yavaş söner, sonra bırakılır
  function ses(m, vel, when, hold) {
    var a = APP.audio(); if (!a) return; setup(a);
    var t = Math.max(a.currentTime + 0.003, when || 0), f = 440 * Math.pow(2, (m - 69) / 12), peak = 0.055 * vel, T = Math.max(2.5, 11 - (m - 36) * 0.13), k1 = Math.min(0.3, hold * 0.5), son = t + hold + 0.9;
    var g = a.createGain(), lp = a.createBiquadFilter(), h = a.createOscillator(), hg = a.createGain();
    g.gain.value = 0.0001; hg.gain.value = 0.0001;
    lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = Math.min(9000, f * (3 + 5 * vel)); lp.frequency.setValueAtTime(lp.frequency.value, t); lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + Math.max(1.2, hold));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(peak * (1 - k1 * 1.5), t + 0.006 + k1);
    g.gain.exponentialRampToValueAtTime(peak * (1 - k1 * 1.5) * Math.pow(10, -3 * hold / T), t + 0.01 + hold); g.gain.setTargetAtTime(0.0001, t + 0.01 + hold, 0.13);
    h.type = 'sine'; h.frequency.value = Math.min(2400, f * 5.4); hg.gain.setValueAtTime(peak * 0.22, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    [-2.5, 2.5].forEach(function (d) { var o = a.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(son); });
    lp.connect(g); h.connect(hg); hg.connect(g); h.start(t); h.stop(t + 0.06); g.connect(APP.audioOut(a)); g.connect(wet);
    voices = voices.filter(function (x) { return x.end > a.currentTime; }); voices.push({ g: g, end: son, ak: true });
    if (voices.length > 40) damp(voices.shift(), a.currentTime);
  }
  function damp(v, t, k) { if (v.ak && v.g.gain.cancelAndHoldAtTime) v.g.gain.cancelAndHoldAtTime(t); else v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0.0001, t, k || 0.04); }
  function silence(k) { var a = voices.length && APP.audio(); if (a) voices.forEach(function (v) { damp(v, a.currentTime, k); }); voices = []; }
  function thud() { var u = APP.user(); if (u && u.prefs.errSound) { tone(37, 0.45, 0.9); tone(38, 0.35, 0.9); } } // yanlışta müziği bozmayan boğuk ses

  // ------------------------------------------------------------------ klavye -> nota (fiziksel sıraya göre)
  function noteKeys(layout) {
    var rows = window.KLAVYE.LAYOUTS[layout].rows.map(function (r) { return r.filter(function (k) { return !k.gap && !k.special; }).map(function (k) { return k.lo; }); });
    var beyaz = [0, 2, 4, 5, 7, 9, 11], byCh = {}, byNote = {};
    function put(ch, m) { if (!ch) return; byCh[ch] = m; if (!byNote[m] || m >= 72) byNote[m] = ch; }
    function midi(base, i) { return base + 12 * Math.floor(i / 7) + beyaz[i % 7]; }
    var alt = rows[3].slice(1, 11), i, m; // ilk tuş (<) atlanır
    for (i = 0; i < 10; i++) { m = midi(60, i); put(alt[i], m); if (black(m + 1)) put(rows[2][i + 1], m + 1); }
    for (i = 0; i < 12; i++) { m = midi(72, i); put(rows[1][i], m); if (black(m + 1) && i + 2 < 13) put(rows[0][i + 2], m + 1); }
    return { byCh: byCh, byNote: byNote };
  }

  // ------------------------------------------------------------------ metin
  function shuffleBag(list) {
    var b = [];
    return function () { if (!b.length) b = list.slice(); return b.splice(Math.floor(Math.random() * b.length), 1)[0]; };
  }
  // Şarkı bitene kadar tükenmeyen metin: her çağrıda sıradaki parçayı verir
  function textSource(src, lesson) {
    var K = APP.KIT, f = APP.fam(APP.user().layout), i = 0;
    if (src === 'metin') {
      var lines = APP.lesson(f, lesson).l.map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
      return function () { return lines[i++ % lines.length]; };
    }
    return shuffleBag(src === 'tum' ? K.wordsFor(K.allLetters(), 2, 8) : K.lessonWords(lesson));
  }
  function fillText() { while (P.next && P.text.length - P.p < 90) P.text += (P.text ? ' ' : '') + P.next(); }

  // ------------------------------------------------------------------ durum ve çizim
  var P = null, cv, ctx, view = 1, raf = 0, last = 0, calm = false, fx = [], glow = {}, hl = [], kb = '', hintCh = null, composing = false;
  function active() { return $('#screen-piano').classList.contains('active'); }
  function fit() {
    var sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale')) || 1;
    view = Math.min(3, Math.max(1, sc * (window.devicePixelRatio || 1))); cv.width = Math.round(W * view); cv.height = Math.round(H * view);
  }
  function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function text(s, x, y, size, color, align, bold, font) { ctx.font = (bold ? 'bold ' : '') + size + 'px ' + (font || FONT); ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  function keys(lo, hi) { // çizilecek piyano: do'dan si'ye tam oktavlar, en az iki oktav
    lo = Math.floor(lo / 12) * 12; hi = Math.floor(hi / 12) * 12 + 11; if (hi - lo < 23) hi = lo + 23;
    var n = 0, m; for (m = lo; m <= hi; m++) if (!black(m)) n++;
    var g = { keys: {}, lo: lo, hi: hi }, w = W / n, x = 0;
    for (m = lo; m <= hi; m++) if (!black(m)) { g.keys[m] = { x: x, w: w }; x += w; } else g.keys[m] = { x: x - w * 0.3, w: w * 0.6 };
    return g;
  }
  function setRange(lo, hi) { Object.assign(P, keys(lo, hi)); }
  function hit(m, color) {
    glow[m] = { a: 1, c: color }; if (calm || !P.keys[m]) return;
    var k = P.keys[m];
    for (var i = 0; i < 16; i++) fx.push({ x: k.x + k.w * (0.2 + Math.random() * 0.6), y: PY - 2, vx: (Math.random() - 0.5) * 110, vy: -50 - Math.random() * 170, life: 0.4 + Math.random() * 0.4, c: color, r: 0.8 + Math.random() * 1.4 });
  }
  function draw() { // görüntülerin hepsi grafik.js içinde (APP.HD)
    HD.use(ctx, view, calm); ctx.setTransform(view, 0, 0, view, 0, 0); HD.stage();
    var m, k, col = P.color;
    for (m = P.lo; m <= P.hi; m++) if (m % 12 === 0 || m % 12 === 5) { ctx.fillStyle = m % 12 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.16)'; ctx.fillRect(P.keys[m].x, TOP, 1, PY - TOP); }
    ctx.save(); ctx.beginPath(); ctx.rect(0, TOP, W, PY - TOP); ctx.clip();
    for (m in glow) if (P.keys[m]) HD.beam(P.keys[m], glow[m].a, glow[m].c);
    if (P.free) P.trail.forEach(function (t) { // serbest çalmada notalar yukarı süzülür
      k = P.keys[t.m]; var y = PY - (P.t - t.t) * 70, a = Math.max(0, 1 - (P.t - t.t) / 2.6); if (a > 0) { ctx.globalAlpha = a; HD.note(k.x + 3, y - 24, k.w - 6, 20, black(t.m) ? '#a78bfa' : col, a > 0.35 ? 1 : 0); ctx.globalAlpha = 1; }
    });
    else for (var i = Math.max(0, P.i - 6); i < P.notes.length; i++) {
      var n = P.notes[i], y1 = PY - (n.y - P.cam), h = n.h - 3; if (y1 < TOP) break; if (y1 - h > PY) continue;
      k = P.keys[n.m]; var nota = P.src === 'nota', cur = i === (nota ? P.p : P.i) && P.state !== 'over', bw = Math.max(k.w - 6, 24), x = k.x + (k.w - bw) / 2;
      if (n.bar) { ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect(0, y1, W, 1); }
      HD.note(x, y1 - h, bw, h, black(n.m) ? '#8b5cf6' : col, i < P.i ? 0 : cur ? 2 : 1, nota && P.wrong);
      if (nota && i >= P.i) { ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 3 * view; text(i < P.p ? '✓' : P.text[i], x + bw / 2, y1 - 12, cur ? 20 : 16, '#fff', 'center', true); ctx.shadowBlur = 0; }
    }
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    fx.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.strokeStyle = p.c; ctx.lineWidth = p.r * 1.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = p.r * 0.5; ctx.stroke(); });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.restore();
    if (P.work && P.state !== 'over') HD.pill((P.sec >= 0 ? 'Bölüm ' + (P.sec + 1) + ' / ' + P.cuts.length + ' • ' + P.tur + '. tur • ' : '') + 'hız %' + Math.round(P.rate * 100), W - 10, TOP + 15, 12.5, '#ffe58a', 'right', '#facc15');
    if (P.msg && P.state !== 'pause') { P.msg.t -= 1 / 60; HD.pill(P.msg.s, W / 2, TOP + 28, 16, '#fff', 'center', P.msg.ok ? '#34d399' : '#facc15'); if (P.msg.t <= 0) P.msg = null; }
    // yazı şeridi
    var g = ctx.createLinearGradient(0, 0, 0, TOP - 6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#f3f6fa'); g.addColorStop(1, '#d8e1ec'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, TOP - 5);
    if (P.free) text('Serbest çalma: klavyeyle ya da fareyle çalın', W / 2, 18, 15, '#334155', 'center', true);
    else {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, TOP - 5); ctx.clip(); ctx.font = '24px ' + MONO; var cw = ctx.measureText('m').width;
      HD.textLine(P.text, P.p, P.wrong, 236 + (P.p - P.scroll) * cw, 17.5, 22, 20, 60, MONO); ctx.restore();
    }
    ctx.fillStyle = '#0b0f1c'; ctx.fillRect(0, TOP - 5, W, 6);
    if (!P.free && P.src !== 'nota' && P.state !== 'demo') { // müziğin nefesi: doldukça müzik sürer
      var tk = P.state === 'over' ? 0 : Math.max(0, P.tank / P.cap), tc = P.rich ? ['#fff3b0', '#facc15'] : tk > 0.3 ? ['#a7f3c0', '#22c55e'] : ['#fecaca', '#ef4444']; g = ctx.createLinearGradient(0, TOP - 4, 0, TOP); g.addColorStop(0, tc[0]); g.addColorStop(1, tc[1]);
      ctx.save(); ctx.shadowColor = tc[1]; ctx.shadowBlur = 8 * view; rr(0, TOP - 4, Math.max(0.1, W * tk), 4, 2); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    }
    if (P.state === 'run' && !P.msg && P.wait > 0.6 && P.src !== 'nota') HD.pill('Müzik sizi bekliyor, yazmaya devam edin', W / 2, TOP + 28, 15, '#fff', 'center', '#ff6b6b');
    // piyano
    [false, true].forEach(function (blk) {
      for (m = P.lo; m <= P.hi; m++) {
        if (black(m) !== blk) continue; k = P.keys[m]; var gl = glow[m], down = gl ? Math.min(1, Math.max(0, (gl.a - 0.3) * 2.4)) : 0, lab = P.labels && P.labels[m];
        (blk ? HD.blackKey : HD.whiteKey)(k, down, gl);
        if (blk) { if (lab) text(lab, k.x + k.w / 2, PY + 38 + down * 3, 13, '#fff', 'center', true); }
        else { if (lab) text(lab, k.x + k.w / 2, H - 31 + down * 3, 16, '#0b3fa8', 'center', true); text(AD[m % 12], k.x + k.w / 2, H - 15 + down * 3, 10, '#6b6455', 'center', true); }
      }
      if (!blk) { var sh = ctx.createLinearGradient(0, PY + 4, 0, PY + 18); sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, PY + 4, W, 14); } // kapağın tuşlara düşen gölgesi
    });
    HD.fallboard();
    if (P.state === 'ready') {
      g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(8,12,26,0)'); g.addColorStop(0.2, 'rgba(8,12,26,.86)'); g.addColorStop(0.8, 'rgba(8,12,26,.86)'); g.addColorStop(1, 'rgba(8,12,26,0)'); ctx.fillStyle = g; ctx.fillRect(0, TOP + 36, W, 76);
      text(P.song.ad, W / 2, TOP + 61, 24, '#ffe7b0', 'center', true); text(P.src === 'nota' ? 'İlk notaya basın. Şarkı kendi ritminde akar, geç kalırsanız sizi bekler.' : akiciMi() ? 'Yazmaya başlayın. Yazmayı sürdürdükçe müzik kesilmez.' : 'Yazmaya başlayın. Dakikada ' + P.pace + ' karakterle müzik hiç kesilmez.', W / 2, TOP + 91, 14, '#dbeafe');
    }
  }
  function hud() {
    var set = function (id, v) { var e = $(id); if (e.textContent !== v) e.textContent = v; };
    var N = P.free ? 0 : P.notes.length;
    set('#pn-score', P.free ? P.count + ' nota' : P.i + ' / ' + N + ' nota');
    set('#pn-time', APP.fmtTime(P.t)); set('#pn-acc', P.ok + P.errs ? '%' + String(acc()).replace('.', ',') : '—');
    set('#pn-speed', speed() ? speed() + ' kar/dk' : '—'); set('#pn-flow', !P.free && P.t > 1 && P.state !== 'demo' ? '%' + flow() : '—');
    set('#pn-note', P.lastM ? AD[P.lastM % 12] : '—');
    var ch = !P.free && (P.state === 'ready' || P.state === 'run') ? P.text[P.p] : null; hint(pdata().hint ? ch : null);
  }
  function hint(ch) {
    if (hintCh === ch) return; hintCh = ch; hl.forEach(function (e) { e.classList.remove('hl'); }); hl = [];
    var info = ch ? window.KLAVYE.keysFor(kb, ch) : null;
    if (info) info.keys.forEach(function (id) { $$('#pn-keyboard .key[data-id="' + id + '"]').forEach(function (e) { e.classList.add('hl'); hl.push(e); }); });
    $('#pn-finger').textContent = info ? (ch === ' ' ? 'Boşluk: başparmak' : ch + ': ' + info.fingers.map(function (f) { return FINGER[f] || 'başparmak'; }).join(' + ')) : '';
  }
  function press(ch, wrong) {
    var info = window.KLAVYE.keysFor(kb, ch); if (!info) return; var c = wrong ? 'wrong' : 'press';
    $$('#pn-keyboard .key[data-id="' + info.keys[0] + '"]').forEach(function (e) { e.classList.add(c); setTimeout(function () { e.classList.remove(c); }, wrong ? 260 : 110); });
  }

  function acc() { var n = P.ok + P.errs; return n ? Math.round(P.ok / n * 1000) / 10 : 0; }
  function speed() { return P.src !== 'nota' && P.t > 2 && P.ok > 3 ? Math.round(P.ok / P.t * 60) : 0; }
  // Müziğin kesilmeden çaldığı sürenin payı
  function flow() { return Math.max(0, Math.round((1 - P.stall / Math.max(0.1, P.t)) * 100)); }

  // ------------------------------------------------------------------ çalma
  function gorun(i) { var n = P.notes[i]; hit(n.m, black(n.m) ? '#a78bfa' : P.color); P.lastM = n.m; }
  function sound(i) { // şarkının i. notası ve gerekiyorsa eşliği
    var n = P.notes[i], beat = 60 / P.song.bpm / P.rate;
    tone(n.a || n.m, n.bar ? 1 : 0.86, (n.l || n.d) * beat + 0.9); hit(n.m, black(n.m) ? '#a78bfa' : P.color); P.lastM = n.m;
    if (n.chNew) { tone(n.ch.bas, 0.62, 2.6); n.ch.ses.forEach(function (m) { tone(m, 0.26, 2.2); }); }
    if (P.rich) tone((n.a || n.m) + 12, 0.24, (n.l || n.d) * beat + 0.6); // hedeften hızlı yazınca tempo değil, ses zenginleşir
  }
  // ------------------------------------------------------------------ akıcı çalma (kullanıcının kendi şarkılarında, şarkıya özel)
  // Müzik birden kesilmez: yazma durunca SABIR saniye sürer, sonra yavaşlayarak durur; notalar ses saatine göre önden planlanır.
  var SABIR = 2.5, ONCE = 0.12; // ONCE: sesin kaç saniye önden planlandığı
  function kalan(s) { return (s - P.beat) * 60 / P.song.bpm / P.rate / Math.max(0.15, P.v); } // vuruşa kalan saniye
  function akVel(v, yok) { return v ? Math.min(1.3, Math.pow(v / 100, 2)) : yok; }
  function planla() {
    var a = APP.audio(), N = P.notes, bek = P.src === 'nota' && P.state === 'run', n, k, hiz = 60 / P.song.bpm / P.rate; if (!a) return;
    function an(s) { return P.saat + Math.max(0, kalan(s)); }
    while ((n = N[P.a]) && (k = kalan(n.s)) <= ONCE && (!bek || P.a < P.p)) { ses(n.a || n.m, akVel(n.v, n.bar ? 1 : 0.86), an(n.s), (n.r || n.l || n.d) * hiz); P.a++; }
    var sinir = bek && P.a < N.length ? N[P.a].s - 1e-6 : Infinity;
    while ((n = P.eslik[P.j]) && kalan(n.s) <= ONCE && n.s < sinir) { ses(n.m, akVel(n.v, 0.45), an(n.s), (n.r || n.d) * hiz); P.j++; }
  }
  var fark = null, olcum = 0;
  function saatAl(t) { // ses saati ile ekran saatinin farkı, küçük oynamalardan arındırılır
    var a = APP.audio(); if (!a) return; var f = a.currentTime - t / 1000;
    if (fark == null || Math.abs(f - fark) > 0.06) { fark = f; olcum = 1; } else fark += (f - fark) / Math.min(20, ++olcum);
    P.saat = fark + t / 1000;
  }
  function geriAl() { P.a = P.i; while (P.j > 0 && P.eslik[P.j - 1].s > P.beat) P.j--; } // duraklatınca planlanmış ama duyulmamış notalar
  function akiciMi() { return !!(P && !P.free && P.song.akici); }

  function type(ch) {
    if (!P) return;
    if (P.free) { var fm = P.nk.byCh[ch] || P.nk.byCh[ch.toLocaleLowerCase('tr')]; if (fm && P.state === 'run') { press(ch); playFree(fm); } return; }
    if (P.state === 'demo') { restart(); return; }
    if (P.state === 'ready') { if (ch === ' ') return; P.state = 'run'; P.lastT = 0; }
    if (P.state !== 'run' || P.p >= P.text.length) return;
    if (P.src === 'nota' && P.p - P.i >= ONDE) return; // müzik çok geriden gelmesin, duran oyuncudan sonra çalmasın
    var exp = P.text[P.p], now = performance.now(), dt = P.lastT ? now - P.lastT : 0, ok = ch === exp;
    if (P.src !== 'nota' && exp !== ' ' && (!P.wrong || ok)) APP.recordStat(APP.user(), exp, ok && !P.wrong, dt); // aynı harfte tekrarlanan yanlışlar bir kez sayılır
    press(ch, !ok);
    if (!ok) { takildi(); P.errs++; P.wrong = true; thud(); return; }
    P.lastT = now; P.wrong = false; P.ok++; P.p++;
    if (P.src !== 'nota') { sustain(dt); fillText(); }
  }
  // Müzik, kullanıcının kendi tuş aralığının iki katı kadar sürer; hedef hızın altında kalınırsa araya sessizlik girer
  function sustain(dt) {
    var hedef = 60 / P.pace; if (dt) P.avg = P.avg * 0.7 + Math.min(dt / 1000, hedef * 1.5) * 0.3;
    if (akiciMi()) { P.cap = P.tank = SABIR; P.v = Math.max(P.v, 0.6); return; }
    P.cap = P.tank = Math.min(hedef * 1.5, Math.max(0.35, P.avg * 2)); P.rich = P.avg < hedef * 0.8;
  }
  // Şarkının saati: her zaman aynı hızda ilerler ya da durur, asla hızlanmaz
  function clock(dt) {
    var ak = akiciMi(), N = P.notes, go = true;
    if (ak && P.state === 'run' && P.src !== 'nota') { var dolu = P.tank > 0; P.v = dolu ? Math.min(1, P.v + dt / 0.4) : Math.max(0, P.v - dt / 1.6); if (!dolu) P.stall += dt * (1 - P.v); }
    else P.v = 1;
    var beat = P.beat + dt * P.song.bpm / 60 * P.rate * P.v;
    if (P.state === 'run') {
      if (P.src === 'nota') { // basılmamış notanın önüne geçilmez
        if (P.p < N.length && beat >= N[P.p].s) { beat = N[P.p].s; go = false; }
      } else {
        P.tank = Math.max(0, P.tank - dt);
        if (ak ? P.v <= 0 : P.tank <= 0) { beat = P.beat; go = false; }
      }
      var w = P.wait, sus = P.src === 'nota' ? 0.6 : 0.01; P.wait = go ? 0 : w + dt;
      if (w < sus && P.wait >= sus) { if (!ak) silence(0.12); takildi(); } // çınlayan notalar da yumuşakça susar; akıcı çalmada kendiliğinden söner
      if (!go && !(ak && P.src !== 'nota')) P.stall += dt;
    }
    P.beat = beat; if (ak) planla();
    while (P.i < N.length && N[P.i].s <= P.beat + 1e-6 && (P.state !== 'run' || P.src !== 'nota' || P.i < P.p)) { if (ak) gorun(P.i); else sound(P.i); P.i++; }
    var sinir = P.state === 'run' && P.src === 'nota' && P.i < N.length ? N[P.i].s - 1e-6 : Infinity, es; // eşlik, beklenen notanın önüne geçmez
    while (!ak && (es = P.eslik[P.j]) && es.s <= P.beat + 1e-6 && es.s < sinir) { tone(es.m, 0.42, es.d + 0.7); P.j++; }
    var c = N[Math.max(0, P.i - 1)]; P.cam = c.y + c.h * Math.min(1, Math.max(0, (P.beat - c.s) / c.d));
    return P.beat > P.end;
  }
  function playFree(m) { tone(m, 0.95, 2.4); hit(m, black(m) ? '#a78bfa' : P.color); P.lastM = m; P.count++; P.trail.push({ m: m, t: P.t }); if (P.trail.length > 80) P.trail.shift(); }

  function open(state) { // çalma ekranını hazırlar
    var s = APP.session(); if (s && s.state === 'running') APP.pause();
    APP.audio(); silence(); fx = []; glow = {}; calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    APP.show('screen-piano'); $('#piano-menu').classList.add('hidden'); $('#piano-play').classList.remove('hidden');
    $('#pn-over').classList.add('hidden'); $('#pn-pause').classList.add('hidden');
    kb = APP.user().layout; APP.renderKeyboard($('#pn-keyboard'), kb); hl = []; hintCh = undefined;
    $('#screen-piano .game-kb').style.cssText = $('.kb-area').style.cssText; // ana ekranda seçilen klavye rengi
    P.state = state; $('#pn-demo').classList.toggle('hidden', !!P.free); $('#pn-demo').textContent = state === 'demo' ? 'Dinlemeyi bitir' : 'Önce dinle';
    isBar(); fit(); hud(); draw(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    focus();
  }
  // ------------------------------------------------------------------ çalışma modu: yavaş çalma ve bölüm tekrarı
  var ORAN = [0.5, 0.6, 0.75, 0.9, 1], cal = { rate: 1, sec: -1, up: true }; // sec: tekrarlanan bölüm, -1 şarkının tamamı
  function bolumler(n) { // ölçü başlarından ayrılan, en az 8 notalık bölümler: [ilk, son)
    var out = [], a = 0, i; for (i = 1; i < n.length; i++) if (n[i].bar && i - a >= 8) { out.push([a, i]); a = i; }
    if (out.length && n.length - a < 6) out[out.length - 1][1] = n.length; else out.push([a, n.length]); return out;
  }
  function zorluk(id) { var z = pdata().zor || (pdata().zor = {}); return z[id] || (z[id] = []); }
  function enZor(id) { var z = zorluk(id), b = -1; z.forEach(function (v, i) { if (v >= 0.15 && (b < 0 || v > z[b])) b = i; }); return b; }
  function ogren() { // nota başına yanlış ve duraklama; eski turların etkisi yarıya iner
    var z = zorluk(P.song.id); P.cuts.forEach(function (c, i) {
      var top = 0, say = 0; P.notes.forEach(function (n) { if (n.no >= c[0] && n.no < c[1]) { say++; top += n.z || 0; } });
      if (say) z[i] = Math.round((z[i] == null ? top / say : z[i] * 0.5 + top / say * 0.5) * 100) / 100;
    }); APP.save();
  }
  function takildi() { var n = P.notes[Math.min(P.notes.length - 1, P.src === 'nota' ? P.p : P.i)]; if (n) n.z = (n.z || 0) + 1; }
  function tekrar() { // bölüm bitti: temizse hızlan, ara vermeden başa dön
    var ok = acc() >= 95 && flow() >= 90, i = ORAN.indexOf(cal.rate), was = P, msg = 'Bir daha: %' + Math.round(acc()) + ' doğruluk';
    if (ok) { msg = 'Temiz çaldınız!'; if (cal.up && i < ORAN.length - 1) { cal.rate = ORAN[i + 1]; msg += ' Hız %' + Math.round(cal.rate * 100); } else if (cal.rate === 1) msg = 'Bölüm hazır! Tam hızda temiz çaldınız.'; }
    play(was.song.id, false, was); P.tur = was.tur + 1; P.msg = { s: msg, t: 2.6, ok: ok }; isBar();
  }
  function isBar() {
    var bar = $('#pn-work'); bar.classList.toggle('hidden', !!P.free); if (P.free) return; var z = enZor(P.song.id);
    $('#pn-rate').innerHTML = ORAN.map(function (r) { return '<option value="' + r + '"' + (r === cal.rate ? ' selected' : '') + '>%' + Math.round(r * 100) + '</option>'; }).join('');
    $('#pn-sec').innerHTML = '<option value="-1">Tüm şarkı</option>' + P.cuts.map(function (c, i) { return '<option value="' + i + '"' + (i === cal.sec ? ' selected' : '') + '>Bölüm ' + (i + 1) + (i === z ? ' (zorlandığınız)' : '') + '</option>'; }).join('');
    $('#pn-up').checked = cal.up; $('#pn-akici').checked = akiciMi(); $('#pn-akici').parentNode.classList.toggle('hidden', !P.song.kendi);
  }
  function calis(sec, rate) { cal.sec = sec; if (rate) cal.rate = rate; play(P.song.id); }

  function play(id, demo, once) { // once: bölüm tekrarında bir önceki tur
    var p = pdata(), song = songById(id), notes = song.kendi ? window.MIDI.coz(song.kendi) : window.sarkiCoz(song), es = song.kendi ? window.MIDI.eslik(song.kendi) : [], nota = p.src === 'nota', e = notes[notes.length - 1], len = e.s + e.d;
    es.forEach(function (n) { len = Math.max(len, n.s + n.d); });
    function iki(a) { return a.concat(a.map(function (n) { return Object.assign({}, n, { s: n.s + len }); })); }
    var cuts = bolumler(notes), sec = cal.sec < cuts.length ? cal.sec : (cal.sec = -1); notes.forEach(function (n, i) { n.no = i; });
    if (sec >= 0) {
      var s0 = notes[cuts[sec][0]].s, s1 = cuts[sec][1] < notes.length ? notes[cuts[sec][1]].s : len, kay = function (n) { return Object.assign({}, n, { s: n.s - s0 }); };
      notes = notes.slice(cuts[sec][0], cuts[sec][1]).map(kay); notes[0].chNew = !!notes[0].ch; es = es.filter(function (n) { return n.s >= s0 - 1e-6 && n.s < s1 - 1e-6; }).map(kay); len = s1 - s0;
    } else if (!nota && len * 60 / song.bpm < 45) { notes = iki(notes); es = iki(es); len *= 2; } // kısa şarkı iki kez çalar
    P = { cuts: cuts, sec: sec, rate: cal.rate, work: sec >= 0 || cal.rate < 1, tur: 1, song: song, src: p.src, lesson: lessonNo(), pace: pace(), notes: notes, end: len, eslik: es, j: 0, text: '', color: song.renk, i: 0, p: 0, beat: 0, cam: 0, scroll: 0, t: 0, ok: 0, errs: 0, tank: 0, cap: 1, avg: 60 / pace(), stall: 0, wait: 0, rich: false, lastT: 0, wrong: false, v: 1, a: 0, saat: 0 };
    if (nota) { var nk = noteKeys(APP.user().layout); P.text = notes.map(function (x) { return nk.byNote[x.m]; }).join(''); } else { P.next = once ? once.next : textSource(p.src, P.lesson); if (once) { P.text = once.text.slice(once.p); P.avg = once.avg; if (akiciMi()) { P.tank = once.tank; P.cap = once.cap; P.v = once.v; } } fillText(); }
    if (nota && !demo) { P.beat = notes[0].s; while (es[P.j] && es[P.j].s < P.beat - 1e-6) P.j++; } // ilk tuşta ezgi başlasın, giriş beklenmesin
    var ms = notes.map(function (n) { return n.m; }); setRange(Math.min.apply(null, ms), Math.max.apply(null, ms));
    var y = 0; notes.forEach(function (n) { n.y = y; n.h = 23 + 18 * Math.min(2, n.d); y += n.h; }); // uzun notalar uzun görünür, ama sıradaki harfler hep ekranda kalır
    if (p.src === 'nota') P.labels = noteKeys(APP.user().layout).byNote;
    $('#pn-title').textContent = song.ad + ' • ' + SRC[p.src][0] + (usesLesson(p.src) ? ' (Ders ' + P.lesson + ')' : '');
    $('#pn-how').textContent = p.src === 'nota' ? 'Tuşların üstündeki harf o notayı çalar. En çok 3 nota önden basabilirsiniz.' : akiciMi() ? 'Akıcı çalma açık: yavaş yazsanız da müzik kesilmez. Yazmayı bırakırsanız yavaşlayarak durur.' : 'Şarkı kendi ritminde çalar. Yazmayı bırakırsanız müzik de durur, devam edince kaldığı yerden sürer.';
    if (once) { P.state = 'run'; return; }
    open(demo ? 'demo' : 'ready');
  }
  function free() {
    P = { free: true, color: '#0ea5e9', t: 0, ok: 0, errs: 0, count: 0, trail: [], nk: noteKeys(APP.user().layout) };
    P.labels = {}; Object.keys(P.nk.byCh).forEach(function (c) { var m = P.nk.byCh[c]; P.labels[m] = P.labels[m] ? P.labels[m] + ' ' + c : c; });
    setRange(60, 91); $('#pn-title').textContent = 'Serbest piyano'; $('#pn-how').textContent = 'Alt sıra kalın, üst sıra ince sesler. Siyah tuşlar bir üstteki sırada.';
    open('run');
  }
  function restart() { if (P.free) free(); else play(P.song.id); }
  function loop(t) {
    raf = 0; if (!P || !active()) return;
    var dt = Math.min(akiciMi() ? 0.25 : 0.05, Math.max(0, (t - last) / 1000)), k; last = t; if (akiciMi()) saatAl(t);
    if (APP.modalOpen()) pause();
    if (P.state === 'run') { P.t += dt; APP.playTick(dt); }
    if (P.state === 'demo') P.t += dt;
    if (!P.free && (P.state === 'demo' || P.state === 'run') && clock(dt)) { if (P.state === 'demo') { restart(); return; } finish(); }
    if (!P.free) P.scroll += (P.p - P.scroll) * (1 - Math.exp(-dt * 16));
    if (P.state !== 'pause') {
      for (k in glow) { glow[k].a -= dt * 2.4; if (glow[k].a <= 0) delete glow[k]; }
      fx = fx.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; return p.life > 0; });
    }
    hud(); draw(); raf = requestAnimationFrame(loop);
  }
  function pause() {
    if (!P || (P.state !== 'run' && P.state !== 'demo')) return;
    P.prev = P.state; P.state = 'pause'; silence(); if (akiciMi()) geriAl(); $('#pn-pause').classList.remove('hidden');
  }
  function resume() { if (!P || P.state !== 'pause') return; P.state = P.prev; P.lastT = 0; $('#pn-pause').classList.add('hidden'); focus(); }

  function stars(k) { return '★★★'.slice(0, k) + '☆☆☆'.slice(0, 3 - k); }
  function finish() {
    ogren(); if (P.sec >= 0) { tekrar(); return; }
    APP.playSave(); P.state = 'over'; P.endAt = performance.now();
    var p = pdata(), a = acc(), fl = flow(), sp = P.src === 'nota' ? 0 : Math.round(P.ok / Math.max(1, P.t) * 60), st = 1 + (a >= 95 ? 1 : 0) + (fl >= 90 ? 1 : 0), old = p.songs[P.song.id] || { st: 0, sp: 0, n: 0 };
    if (!P.work) p.songs[P.song.id] = { st: Math.max(old.st, st), sp: Math.max(old.sp, sp), n: old.n + 1 }; APP.save();
    $('#pn-over-title').innerHTML = esc(P.song.ad) + (P.work ? ', %' + Math.round(P.rate * 100) + ' hızda çalışma turu bitti' : ' tamamlandı! <span class="stars">' + stars(st) + '</span>');
    var z = P.cuts.length > 1 ? enZor(P.song.id) : -1, hb = $('#pn-hard'); hb.classList.toggle('hidden', z < 0); hb.textContent = 'Zor bölümü çalış (' + (z + 1) + ')'; if (P.work) st = 0;
    var rows = P.work ? [['Doğruluk', '<b>%' + String(a).replace('.', ',') + '</b>'], ['Kesintisiz müzik', '<b>%' + fl + '</b>'], ['Çalışma', '<small>Yavaş turda yıldız verilmez. Hazır olunca %100 hızla çalın.</small>']] : [['Doğruluk', '<b>%' + String(a).replace('.', ',') + '</b> <small>%95 ve üstü bir yıldız</small>'], ['Kesintisiz müzik', '<b>%' + fl + '</b> <small>%90 ve üstü bir yıldız</small>']];
    if (P.src !== 'nota' && !P.work) rows.push(['Hız', '<b>' + sp + '</b> kar/dk ' + (old.n && sp > old.sp ? '<b class="rec">Yeni rekor!</b>' : '<small>rekorunuz ' + Math.max(old.sp, sp) + '</small>')], ['Hedef hız', P.pace + ' kar/dk' + (fl >= 90 && a >= 95 && P.pace < HIZ[HIZ.length - 1] ? ' <small>rahat geçtiniz, sıradaki hedef ' + HIZ[HIZ.indexOf(P.pace) + 1] + '</small>' : '')]);
    $('#pn-over-rows').innerHTML = rows.map(function (r) { return '<div class="go-row"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>'; }).join('');
    var me = P; setTimeout(function () { // son nota tınlasın, sonra sonuç gelsin
      if (P !== me || !active()) return; $('#pn-over').classList.remove('hidden'); if (st > old.st) APP.SND.applause();
    }, 1300);
  }
  function nextSong() { cal.sec = -1; cal.rate = 1; var L = window.SARKILAR, i = L.indexOf(P.song); play(L[(i + 1) % L.length].id); }

  // ------------------------------------------------------------------ şarkı listesi
  var dersNo = null, dersKey = '';
  function usesLesson(src) { return src === 'ders' || src === 'metin'; }
  function lessonNo() { // liste açılınca kullanıcının bulunduğu ders seçili gelir
    var u = APP.user(), f = APP.fam(u.layout), key = u.id + f; if (dersKey !== key || !dersNo) { dersKey = key; dersNo = Math.floor(u.last[f] || 1); } return dersNo;
  }
  function menu() {
    var s = APP.session(), id = P && P.song && P.song.id; if (s && s.state === 'running') APP.pause();
    APP.playSave(); APP.renderAll(); silence(); P = null; cal.sec = -1; cal.rate = 1; APP.show('screen-piano'); $('#piano-play').classList.add('hidden'); $('#piano-menu').classList.remove('hidden'); render();
    var b = $('#piano-songs [data-song="' + (id || 'yildiz') + '"]'); if (b) b.focus({ preventScroll: true });
  }
  function render() {
    var p = pdata(), u = APP.user(), f = APP.fam(u.layout), total = 0;
    $('#piano-songs').innerHTML = window.SARKILAR.map(function (s, i) {
      var r = p.songs[s.id], st = r ? r.st : 0; total += st;
      return (s.kendi ? '<div class="pwrap">' : '') + '<button type="button" class="pcard" data-song="' + s.id + '" style="--c:' + s.renk + '" title="' + esc(s.ad + ' • ' + s.kim) + '"><i>' + (i + 1) + '</i><span><b>' + esc(s.ad) + '</b><small>' + esc(s.kim) + '</small><em>' + ['', 'Kolay', 'Orta', 'Zor'][s.zor] + '<span class="stars">' + stars(st) + '</span>' + (r && r.sp ? r.sp + ' kar/dk' : '') + '</em></span></button>' + (s.kendi ? '<button type="button" class="pdel" data-del="' + s.id + '" title="Şarkıyı sil" aria-label="' + esc(s.ad) + ' şarkısını sil">×</button></div>' : '');
    }).join('');
    $$('#piano-songs .pdel').forEach(function (b) { b.addEventListener('click', function () { midiSil(b.getAttribute('data-del')); }); });
    $$('#piano-songs .pcard').forEach(function (b) { b.addEventListener('click', function () { play(b.getAttribute('data-song')); }); });
    $('#piano-user').textContent = '★ ' + total + ' / ' + window.SARKILAR.length * 3;
    $$('input[name=psrc]').forEach(function (r) { r.checked = r.value === p.src; });
    $('#piano-hint').checked = p.hint !== false; var o = '', cur = lessonNo();
    for (var n = 1; n <= 99; n++) if (APP.lesson(f, n)) o += '<option value="' + n + '"' + (n === cur ? ' selected' : '') + '>Ders ' + n + '</option>';
    $('#piano-lesson').innerHTML = o;
    $('#piano-pace').innerHTML = HIZ.map(function (h) { return '<option' + (h === pace() ? ' selected' : '') + '>' + h + '</option>'; }).join(''); desc();
  }
  function desc() { var p = pdata(); $('#piano-desc').textContent = SRC[p.src][1]; $('#piano-lesson').disabled = !usesLesson(p.src); $('#piano-pace').disabled = p.src === 'nota'; }
  function back() { if (P) menu(); else { APP.show('screen-main'); APP.focusInput(); } }
  APP.openPiano = function () { dersNo = null; P = null; window.MIDI.yukle(); menu(); };

  // ------------------------------------------------------------------ girişler
  function focus() { var t = $('#piano-input'); if (document.activeElement !== t) t.focus({ preventScroll: true }); }
  document.addEventListener('DOMContentLoaded', function () {
    cv = $('#piano-canvas'); ctx = cv.getContext('2d'); var ta = $('#piano-input');
    function flush() { var v = ta.value; ta.value = ''; for (var i = 0; i < v.length; i++) if (v[i] !== '\n' && v[i] !== '\t') type(v[i]); }
    ta.addEventListener('compositionstart', function () { composing = true; });
    ta.addEventListener('compositionend', function () { composing = false; flush(); });
    ta.addEventListener('input', function () { if (!composing) flush(); });
    ['paste', 'drop'].forEach(function (n) { ta.addEventListener(n, function (e) { e.preventDefault(); }); });
    function caps(e) { if (e.getModifierState) $('#pn-caps').classList.toggle('hidden', !P || !e.getModifierState('CapsLock')); }
    document.addEventListener('keydown', function (e) {
      if (!active() || APP.modalOpen() || e.defaultPrevented) return; caps(e);
      if (e.key === 'Escape') { e.preventDefault(); if (P && P.state === 'pause') resume(); else if (P && (P.state === 'run' || P.state === 'demo')) pause(); else back(); return; }
      if (!P) {
        var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key], on = document.activeElement;
        if (step && on && on.classList.contains('pcard')) { e.preventDefault(); var all = $$('#piano-songs .pcard'), to = all[Array.prototype.indexOf.call(all, on) + step]; if (to) to.focus(); }
        return;
      }
      if (P.state === 'over' || P.state === 'pause') {
        var btn = document.activeElement && document.activeElement.tagName === 'BUTTON';
        if (e.key === 'Enter' && !btn) { e.preventDefault(); if (P.state === 'pause') resume(); else if (performance.now() - P.endAt > 1500) nextSong(); }
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter' || e.key === 'Backspace') { e.preventDefault(); return; }
      if (e.repeat && e.key.length === 1) { e.preventDefault(); return; } // basılı tutulan tuş tekrar çalmasın
      if (!e.ctrlKey || e.altKey) focus();
    });
    document.addEventListener('keyup', function (e) { if (active()) caps(e); });
    window.addEventListener('blur', function () { if (active()) pause(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && active()) pause(); });
    window.addEventListener('resize', function () { if (active() && P) { fit(); draw(); } });
    $('#piano-area').addEventListener('mousedown', function (e) { if (!e.target.closest('button')) setTimeout(focus, 0); });
    cv.addEventListener('pointerdown', function (e) { // serbest modda fare ve dokunma
      if (!P || !P.free || P.state !== 'run') return;
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, found = null; if (y < PY) return;
      for (var m = P.lo; m <= P.hi; m++) { var k = P.keys[m]; if (x >= k.x && x < k.x + k.w && (black(m) ? y < PY + 61 : found == null || !black(found))) found = m; }
      if (found != null) playFree(found);
    });
    $('#piano-back').addEventListener('click', back);
    $('#piano-free').addEventListener('click', free);
    var dosya = $('#piano-file'); $('#piano-midi').addEventListener('click', function () { dosya.click(); });
    dosya.addEventListener('change', function () { var f = dosya.files[0]; dosya.value = ''; midiAl(f); });
    $('#screen-piano').addEventListener('dragover', function (e) { e.preventDefault(); });
    $('#screen-piano').addEventListener('drop', function (e) { e.preventDefault(); if (!P && !APP.modalOpen()) midiAl(e.dataTransfer.files[0]); });
    $('#pn-rate').addEventListener('change', function (e) { cal.rate = +e.target.value; play(P.song.id); });
    $('#pn-sec').addEventListener('change', function (e) { calis(+e.target.value); });
    $('#pn-akici').addEventListener('change', function (e) { window.MIDI.akici(P.song.id, e.target.checked); window.MIDI.yukle(); restart(); });
    $('#pn-up').addEventListener('change', function (e) { cal.up = e.target.checked; focus(); });
    $('#pn-hard').addEventListener('click', function () { calis(enZor(P.song.id), 0.75); });
    $('#pn-demo').addEventListener('click', function () { if (P.state === 'demo') restart(); else if (P.state !== 'over') play(P.song.id, true); });
    $('#pn-resume').addEventListener('click', resume); $('#pn-restart').addEventListener('click', restart); $('#pn-quit').addEventListener('click', menu);
    $('#pn-next').addEventListener('click', nextSong); $('#pn-again').addEventListener('click', restart); $('#pn-menu').addEventListener('click', menu);
    $$('input[name=psrc]').forEach(function (r) { r.addEventListener('change', function () { pdata().src = r.value; APP.save(); desc(); }); });
    $('#piano-hint').addEventListener('change', function (e) { pdata().hint = e.target.checked; APP.save(); });
    $('#piano-lesson').addEventListener('change', function (e) { dersNo = +e.target.value; render(); });
    $('#piano-pace').addEventListener('change', function (e) { pdata().pace = +e.target.value; APP.save(); });
  });
  APP.PIYANO = { tone: tone, thud: thud, noteKeys: noteKeys, black: black, keys: keys }; // ağda piyano (piyanoag.js)
})();
