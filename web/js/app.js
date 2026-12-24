// 10 Parmak — çekirdek: veri, ekranlar, yazma motoru, klavye/eller/gösterge çizimi
(function () {
  'use strict';
  var APP = window.APP = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  APP.$ = $; APP.$$ = $$;

  // ------------------------------------------------------------------ yardımcılar
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec / 60); return pad(m) + ':' + pad(sec % 60); }
  function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.round(sec / 60), h = Math.floor(m / 60); return sec < 60 ? sec + ' sn' : h ? h + ' sa' + (m % 60 ? ' ' + m % 60 + ' dk' : '') : m + ' dk'; } // toplam süreler
  function wpm(v) { return Math.round(num(v) / 5); } // kelime/dk: 5 vuruş bir kelime sayılır
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmtDate(t) { var d = new Date(t); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; } // NaN/Infinity koruması
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  APP.esc = esc; APP.fmtTime = fmtTime; APP.fmtDur = fmtDur; APP.wpm = wpm; APP.dayKey = dayKey; APP.fmtDate = fmtDate; APP.num = num;

  function toast(msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.add('hidden'); }, ms || 2200);
  }
  APP.toast = toast;

  // ------------------------------------------------------------------ veri (localStorage)
  var STORE_KEY = 'onparmak_v1';
  var DB = null;
  function defaultDB() {
    return {
      version: 1,
      settings: { fullscreenStart: false, teacherPin: null, lessonLock: false, passAcc: 90, passAccAcemi: 95, passNet: { acemi: 60, orta: 100, ileri: 120 } },
      users: [], activeUserId: null
    };
  }
  function defaultUser(name, pin, layout) {
    return {
      id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name, pin: pin || null, created: Date.now(), lastActive: null,
      layout: layout || 'q1', layoutChosen: !!layout, last: { f: 1, q: 1 },
      options: { mask: false, nobs: true, block: false, show: false },
      prefs: { theme: 'klasik', kbModel: 'standart', kbColor: 'tema', fontFamily: 'consolas', fontSize: 'normal', hands: true, keyboard: true, countdown: true, nextLine: true, oneLine: false, fingerColors: true, goalMin: 15, keySound: true, errSound: true, doneSound: true, applause: true, volume: 100, symbol: '♦', soundProfile: 'daktilo', dersBoyu: 'normal' },
      results: [], progress: {}, keyStats: {}, confusion: {}, customTexts: [], games: {}, playDays: {}, dersV: 4
    };
  }
  function fixUser(u) {
    var d = defaultUser(u.name);
    ['layout', 'last', 'options', 'prefs', 'results', 'progress', 'keyStats', 'confusion', 'customTexts', 'games', 'playDays'].forEach(function (k) {
      if (u[k] == null) u[k] = d[k];
    });
    u.options = Object.assign({}, d.options, u.options);
    u.prefs = Object.assign({}, d.prefs, u.prefs);
    u.last = Object.assign({}, d.last, u.last);
    if (u.prefs.volV !== 2) { u.prefs.volume = Math.max(100, u.prefs.volume || 0); u.prefs.volV = 2; }
    if (!u.id) u.id = d.id;
    if (u.mufV) undoV3(u);
    if (u.dersV !== 4) dersTasi(u);
    u.results.forEach(function (r) { if (r.type === 'test' && /Isınma/.test(r.title || '')) r.type = 'warmup'; }); // 2.4 ve öncesi ısınmayı hız testi sayıyordu
    return u;
  }
  // 2.7'de Q'ya ı, w ve x dersleri döndü, işaretler sıklık sırasına dizildi. Eski ilerleme aynı harf ya da işareti öğreten derse taşınır.
  // Dizinin n. elemanı: 2.6'daki n+1. dersin yeni numarası (birden çok işareti olanlar birden çok derse), 0: dersi kalktı (é)
  var DERS_TASI = {
    q: [1, 2, 3, 4, 5, 27, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 2, 18, 18, 19, 20, 21, 22, 23, 25, 25, 27, 6, 49, [51, 31], 34, 31, 55, 51, 47, 28, 53, 54, 36, 52, 50, 58.2, 58.3, [33, 58.1], 0, [29, 58], 28, 30, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46],
    f: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, [35, 30], [31, 32], 51, 34, 49, 55, 51, 47, 28, 53, 54, 36, 52, 50, 58.2, 58.3, [33, 58.1], 58.4, 29, 28, 58, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 25, 26, 27]
  };
  function dersTasi(u) {
    function yeni(k) { // eski anahtar -> yeni anahtarlar
      var m = /^([fq])(\d+)$/.exec(k || ''), y = m && DERS_TASI[m[1]][m[2] - 1];
      return !m || y === undefined ? [k] : y ? [].concat(y).map(function (n) { return m[1] + n; }) : [];
    }
    var prog = {};
    Object.keys(u.progress).forEach(function (k) {
      var b = u.progress[k];
      yeni(k).forEach(function (y) {
        var a = prog[y]; if (!a) { prog[y] = Object.assign({}, b); return; }
        a.tries = num(a.tries) + num(b.tries); a.bestNet = Math.max(num(a.bestNet), num(b.bestNet)); a.bestAcc = Math.max(num(a.bestAcc), num(b.bestAcc));
        if (b.passed) { a.passed = true; a.passedAt = Math.min(a.passedAt || Infinity, b.passedAt || Infinity); if (!isFinite(a.passedAt)) delete a.passedAt; }
      });
    });
    u.progress = prog;
    u.results.forEach(function (r) { if (r.key) r.key = yeni(r.key)[0] || null; });
    // Q'da 17. dersteki kullanıcının sırası ı harfine gelmiştir; o ders eskiden h tekrarıydı
    ['f', 'q'].forEach(function (f) { var n = u.last[f]; if (f + n !== 'q17') u.last[f] = +(yeni(f + n)[0] || f + n).slice(1); });
    u.dersV = 4;
  }
  // 4.x kurulumu (179 dersli müfredat) ilerlemeyi kendi ders numaralarına çevirmişti; 99 derslik numaralara geri alınır.
  // Parçalar: [99'luk ders no, 179'luk ders no, adet]
  var V3_PARTS = {
    f: [[1, 1, 5], [6, 7, 5], [11, 13, 5], [16, 19, 5], [21, 25, 5], [26, 31, 1], [27, 98, 4], [31, 103, 5], [36, 109, 5], [41, 115, 5], [46, 68, 4], [50, 73, 5], [55, 79, 1], [56, 32, 3], [59, 121, 22], [81, 161, 19]],
    q: [[1, 1, 5], [6, 7, 5], [11, 13, 5], [16, 19, 5], [21, 25, 5], [26, 31, 3], [29, 97, 5], [34, 103, 5], [39, 109, 5], [44, 115, 5], [49, 67, 5], [54, 73, 5], [59, 121, 22], [81, 161, 19]]
  };
  function undoV3(u) {
    var shift = u.mufV === 2 ? 12 : 0, back = { f: {}, q: {} };
    ['f', 'q'].forEach(function (f) { V3_PARTS[f].forEach(function (p) { for (var i = 0; i < p[2]; i++) back[f][p[1] + i] = p[0] + i; }); });
    function old(f, n) { n = +n; return back[f][n >= 149 ? n + shift : n]; }
    function oldKey(k) { var m = /^([fq])(\d+)$/.exec(k || ''); return !m ? k : old(m[1], m[2]) ? m[1] + old(m[1], m[2]) : null; }
    var prog = {};
    Object.keys(u.progress).forEach(function (k) { var o = oldKey(k); if (o) prog[o] = u.progress[k]; });
    u.progress = prog;
    ['f', 'q'].forEach(function (f) { var n = u.last[f]; while (n > 1 && !old(f, n)) n--; u.last[f] = old(f, n) || 1; });
    u.results.forEach(function (r) { if (r.key) r.key = oldKey(r.key); });
    delete u.mufV;
  }
  function load() {
    try { DB = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { DB = null; }
    if (!DB || !Array.isArray(DB.users)) DB = defaultDB();
    var d = defaultDB();
    DB.settings = Object.assign({}, d.settings, DB.settings);
    if (!DB.settings.teacherPin && DB.settings.lessonLockV !== 2) { DB.settings.lessonLock = false; DB.settings.lessonLockV = 2; }
    DB.settings.passNet = Object.assign({}, d.settings.passNet, DB.settings.passNet);
    DB.users.forEach(fixUser); stamp();
  }
  // store: bu tarayıcı deposunun kimliği, saved: son kayıt anı, gone: silinen kullanıcılar (kayit.js dosyadaki kopyayla karşılaştırır)
  function stamp() { if (!DB.store) DB.store = Math.random().toString(36).slice(2, 12); DB.gone = DB.gone || {}; }
  function save() {
    DB.saved = Date.now(); if (APP.onSave) APP.onSave();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); }
    catch (e) { toast('Kayıt yapılamadı: depolama dolu olabilir. Lütfen yedek alın.', 4000); }
  }
  APP.db = function () { return DB; };
  APP.setDB = function (d) { DB = d; load2(); save(); };
  function load2() { var d = defaultDB(); DB.settings = Object.assign({}, d.settings, DB.settings); DB.users.forEach(fixUser); DB.store = null; stamp(); }
  APP.save = save; APP.defaultUser = defaultUser; APP.fixUser = fixUser;
  APP.user = function () { return DB.users.filter(function (u) { return u.id === DB.activeUserId; })[0] || null; };

  // ------------------------------------------------------------------ dersler
  var LEVELS = {
    acemi: { name: 'Acemi düzeyi', from: 1, to: 58 },
    orta: { name: 'Orta düzey', from: 59, to: 80 },
    ileri: { name: 'İleri düzey', from: 81, to: 99 }
  };
  function fam(layout) { return layout === 'f' ? 'f' : 'q'; }
  function levelOf(n) { return n < 59 ? 'acemi' : n < 81 ? 'orta' : 'ileri'; }
  function lesson(f, n) { return window.DERSLER[f + n] || null; }
  function lessonTitle(f, n) { var l = lesson(f, n); return l ? l.t : (f.toUpperCase() + ' Ders ' + n); }
  // Tekrar, karma ve ek derslerin numarası ondalıklıdır (3.5, 36.6, 58.1 ...); 1-99 sırası, oyun seviyeleri ve piyano değişmez
  var numbers = {};
  function lessonNumbers(f) { return numbers[f] || (numbers[f] = Object.keys(window.DERSLER).filter(function (k) { return k[0] === f; }).map(function (k) { return +k.slice(1); }).sort(function (a, b) { return a - b; })); }
  function stepLesson(f, n, d) { var L = lessonNumbers(f); return L[L.indexOf(n) + d] || null; }
  // Listelerde görünen kısa ad: "17: ı harfi", "Tekrar 1 (Ders 1-5)", "Ek ders 1: \\ ters eğik çizgi"
  function lessonName(f, n) { return lessonTitle(f, n).replace(/^[QF] (Klavye, )?/, '').replace(/^(Orta|İleri) Düzey, /, '').replace(/^Ders /, ''); }
  // Tercihlerdeki ders uzunluğuna göre yazılacak satırlar
  function lessonLines(f, n) {
    var l = lesson(f, n), boy = APP.user().prefs.dersBoyu;
    return boy === 'kisa' ? l.k.map(function (i) { return l.l[i]; }) : boy === 'uzun' ? l.l.concat(l.x) : l.l;
  }
  // Kişinin zayıf tuşlarını çalıştıran satırlar; yalnızca o derse kadar öğretilmiş tuşlar ve kelimeler kullanılır
  function weakLines(f, n, count) {
    var u = APP.user(), known = {}, words = [], out = [], line = '';
    lessonNumbers(f).forEach(function (i) { if (i > n || i % 1) return; var l = lesson(f, i); l.y.split('').forEach(function (c) { known[c] = 1; }); words = words.concat(l.l.join(' ').split(' ')); });
    var weak = Object.keys(u.keyStats).filter(function (c) { var s = u.keyStats[c]; return known[c] && s.hit >= 20 && s.err / s.hit > 0.04; })
      .sort(function (a, b) { var A = u.keyStats[a], B = u.keyStats[b]; return B.err / B.hit - A.err / A.hit; }).slice(0, 4);
    if (!weak.length) return [];
    var seen = {}; words = shuffle(words.filter(function (w) { if (seen['_' + w] || w.length < 3 || w.length > 14 || /^(.)\1+$/.test(w)) return false; seen['_' + w] = 1; return true; }));
    for (var i = 0, miss = 0; out.length < count && miss < 8; i++) {
      var c = weak[i % weak.length], j = words.findIndex(function (w) { return trLow(w).indexOf(c) >= 0; }); if (j < 0) { miss++; continue; }
      var w = words.splice(j, 1)[0]; if ((line + ' ' + w).length > 52) { out.push(line); line = w; } else line += (line ? ' ' : '') + w;
    }
    return out;
  }
  // Acemide önce doğruluk: doğruluk barajı yüksek, hız barajı düşüktür
  function targetAcc(n) { return levelOf(n) === 'acemi' ? DB.settings.passAccAcemi : DB.settings.passAcc; }
  function targetNet(n) { return DB.settings.passNet[levelOf(n)] || 60; }
  function isUnlocked(u, f, n) {
    if (!DB.settings.lessonLock || n <= 1) return true;
    var p = u.progress[f + (Math.ceil(n) - 1)]; // tekrar ve ek dersler, bağlı oldukları ders geçilince açılır
    if (p && p.passed) return true;
    for (var i = Math.ceil(n); i <= 99; i++) { var q = u.progress[f + i]; if (q && q.passed) return true; }
    return false;
  }
  APP.LEVELS = LEVELS; APP.fam = fam; APP.levelOf = levelOf; APP.lesson = lesson; APP.lessonTitle = lessonTitle;
  APP.stepLesson = stepLesson; APP.lessonNumbers = lessonNumbers; APP.lessonName = lessonName; APP.lessonLines = lessonLines;
  APP.targetAcc = targetAcc; APP.targetNet = targetNet; APP.isUnlocked = isUnlocked;

  // ------------------------------------------------------------------ ses (WebAudio)
  var actx = null;
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  var master = null;
  function outNode(a) {
    if (!master) {
      var c = a.createDynamicsCompressor(); c.threshold.value = -10; c.knee.value = 6; c.ratio.value = 8; c.attack.value = 0.002; c.release.value = 0.15;
      master = a.createGain(); master.connect(c); c.connect(a.destination);
    }
    master.gain.value = 4.2 * vol();
    return master;
  }
  function beep(freq, dur, type, vol, delay) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(outNode(a)); o.start(t); o.stop(t + dur + 0.02);
  }
  // gürültü tamponu (tuş tıkı ve alkış için)
  var noiseBuf = null;
  function noise() {
    var a = audio(); if (!a) return null;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 1, a.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  function vol() { var u = APP.user(); return u ? Math.max(0, Math.min(200, u.prefs.volume == null ? 100 : u.prefs.volume)) / 100 : 1; }
  // kısa filtrelenmiş gürültü patlaması
  function burst(t, dur, freq, q, gain) {
    if (!(gain > 0)) return; // ses kapalıyken üstel geçiş hata verir
    var a = audio(), b = noise(); if (!a || !b) return;
    var src = a.createBufferSource(); src.buffer = b;
    var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    var g = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(outNode(a));
    src.start(t, Math.random() * 0.8); src.stop(t + dur + 0.02);
  }
  // tuş sesi profilleri: daktilo (varsayılan), mekanik, yumuşak
  function keyClick(strong) {
    var a = audio(); if (!a) return; var t = a.currentTime, v = vol() * 0.65;
    var u = APP.user(), prof = (u && u.prefs && u.prefs.soundProfile) || 'daktilo';
    var jit = 0.90 + Math.random() * 0.20;
    if (prof === 'yumusak') {
      // Doğal, tok makaslı tuş (MX Keys / laptop klavyesi)
      burst(t, 0.014, 340 * jit, 0.85, (strong ? 0.55 : 0.40) * v);
      burst(t + 0.004, 0.010, 980 * jit, 1.0, (strong ? 0.25 : 0.16) * v);
      return;
    }
    if (prof === 'mekanik') {
      burst(t, 0.016, 1900 * jit, 1.1, (strong ? 0.72 : 0.52) * v);
      burst(t + 0.004, 0.030, 320 * jit, 1.6, (strong ? 0.65 : 0.45) * v);
      return;
    }
    // Doğal sıcak klavye / yumuşatılmış klasik daktilo (tiz metalik bip yok)
    burst(t, 0.018, 280 * jit, 0.95, (strong ? 0.85 : 0.62) * v); // tok gövde basışı
    burst(t + 0.003, 0.011, 1150 * jit, 1.0, (strong ? 0.36 : 0.24) * v); // doğal tuş yüzeyi dokunuşu
    if (strong) {
      // Enter / satır sonu: çift tok dokunuş, dijital bip yok
      burst(t + 0.022, 0.020, 420, 1.1, 0.45 * v);
    }
  }
  var alkisEl = null, alkisTimer = null, alkisFade = null;
  function applauseSynth() {
    var a = audio(); if (!a) return; var t0 = a.currentTime, v = vol();
    for (var i = 0; i < 260; i++) {
      var t = t0 + Math.pow(Math.random(), 0.8) * 2.8;
      var fade = 1 - (t - t0) / 3.2;
      burst(t, 0.03 + Math.random() * 0.03, 900 + Math.random() * 2600, 0.9, (0.14 + Math.random() * 0.18) * v * fade);
    }
  }
  function applause() {
    try {
      clearTimeout(alkisTimer); clearInterval(alkisFade);
      if (alkisEl) { alkisEl.pause(); alkisEl.currentTime = 0; }
      else alkisEl = new Audio('audio/alkis.mp3');
      var baseVol = Math.min(1, Math.max(0, vol() * 0.9));
      alkisEl.volume = baseVol;
      var p = alkisEl.play();
      if (p && p.catch) p.catch(function () { applauseSynth(); });
      alkisTimer = setTimeout(function () {
        if (!alkisEl) return;
        var step = 0;
        alkisFade = setInterval(function () {
          step++;
          if (!alkisEl || step >= 10) {
            clearInterval(alkisFade);
            if (alkisEl) { alkisEl.pause(); alkisEl.currentTime = 0; }
            return;
          }
          alkisEl.volume = Math.max(0, baseVol * (1 - step / 10));
        }, 50);
      }, 3500);
    } catch (e) {
      applauseSynth();
    }
  }
  function fxOn() { var u = APP.user(); return !!(u && u.prefs.doneSound && vol() > 0 && audio()); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function boom(t, dur, f0, f1, gain) { // tok gümbürtü
    if (!(gain > 0)) return;
    var o = actx.createOscillator(), g = actx.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(outNode(actx)); o.start(t); o.stop(t + dur + 0.02);
  }
  var SND = {
    key: function () { var u = APP.user(); if (u && u.prefs.keySound) keyClick(false); },
    err: function () {
      var u = APP.user(); if (!u || !u.prefs.errSound) return;
      var v = vol(); beep(110, 0.22, 'square', 0.14 * v); beep(92, 0.22, 'sawtooth', 0.10 * v);
    },
    line: function () { var u = APP.user(); if (u && u.prefs.keySound) keyClick(true); },
    done: function (ok) {
      var u = APP.user(); if (!u || !u.prefs.doneSound) return; var v = vol();
      if (ok) { beep(660, 0.15, 'sine', 0.16 * v); beep(880, 0.15, 'sine', 0.16 * v, 0.15); beep(1320, 0.3, 'sine', 0.16 * v, 0.3); }
      else { beep(440, 0.2, 'triangle', 0.14 * v); beep(330, 0.3, 'triangle', 0.14 * v, 0.2); }
    },
    pop: function () { var u = APP.user(); if (!u || !u.prefs.doneSound) return; var v = vol(); beep(740, 0.07, 'triangle', 0.12 * v); beep(1110, 0.10, 'triangle', 0.10 * v, 0.05); }, // oyunlarda hedef vuruldu
    // Duvar yık: tuğla kopması, bloğun yıkılması, üstteki parçanın oturması (g: ses gücü, rakiplerinki daha kısık)
    chip: function () { if (!fxOn()) return; var t = actx.currentTime, v = vol(); burst(t, 0.05, rand(1500, 2400), 0.9, 0.2 * v); burst(t + 0.012, 0.09, rand(420, 700), 1.1, 0.34 * v); },
    crash: function (g) {
      if (!fxOn()) return; var t = actx.currentTime, v = vol() * g;
      boom(t, 0.42, 120, 38, 0.3 * v); burst(t, 0.4, 260, 0.5, 0.85 * v); burst(t, 0.16, 1300, 0.6, 0.42 * v); burst(t + 0.05, 0.75, 700, 0.35, 0.2 * v);
      for (var i = 0; i < (g < 1 ? 5 : 13); i++) { var k = t + 0.1 + Math.random() * 0.75; burst(k, rand(0.03, 0.08), rand(500, 2300), 2.2, rand(0.12, 0.4) * v * (1.1 - (k - t))); } // yere düşen tuğlalar
    },
    thud: function (g) { if (!fxOn()) return; var t = actx.currentTime, v = vol() * g; boom(t, 0.2, 95, 45, 0.24 * v); burst(t, 0.16, 300, 0.7, 0.4 * v); },
    applause: function () { var u = APP.user(); if (u && u.prefs.applause !== false) applause(); }
  };
  // Ses çalınamazsa yazma akışı kesilmesin
  Object.keys(SND).forEach(function (k) { var f = SND[k]; SND[k] = function (x) { try { f(x); } catch (e) { if (window.console) console.warn('ses:', k, e.message); } }; });
  // "Tebrikler!" kutlaması
  function celebrate(text) {
    var el = $('#celebrate'); if (!el) return;
    $('.cel-text', el).textContent = text || 'Tebrikler!';
    el.classList.remove('hidden', 'go'); void el.offsetWidth; el.classList.add('go');
    clearTimeout(celebrate._t); celebrate._t = setTimeout(function () { el.classList.add('hidden'); el.classList.remove('go'); }, 3200);
    SND.applause();
  }
  APP.celebrate = celebrate;
  APP.SND = SND; APP.audio = audio; APP.audioOut = outNode;

  // Açılış müziği (Nothing Else Matters — sıcak akustik gitar/arp)
  var spGain = null, spTimers = [], spPlaying = false;
  function stopSplashMusic() {
    spPlaying = false;
    spTimers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    spTimers = [];
    if (spGain && actx) {
      var t = actx.currentTime;
      try {
        spGain.gain.cancelScheduledValues(t);
        spGain.gain.setValueAtTime(spGain.gain.value, t);
        spGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      } catch (e) {}
    }
  }
  function startSplashMusic() {
    var notes = window.ACILIS_NOTALARI;
    if (!notes || !notes.length || spPlaying) return;
    var a = audio(); if (!a) return;
    spPlaying = true;
    spGain = a.createGain();
    spGain.gain.setValueAtTime(0.0001, a.currentTime);
    spGain.gain.linearRampToValueAtTime(0.85, a.currentTime + 0.8);
    spGain.connect(outNode(a));
    function playPass() {
      if (!spPlaying) return;
      var t0 = a.currentTime + 0.05;
      notes.forEach(function (n) {
        var dt = n[0], m = n[1], dur = Math.max(0.45, n[2] * 1.45), vel = n[3] || 0.7;
        var tid = setTimeout(function () {
          if (!spPlaying || !spGain) return;
          var t = a.currentTime, f0 = 440 * Math.pow(2, (m - 69) / 12);
          var o1 = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain(), lp = a.createBiquadFilter();
          o1.type = 'triangle'; o1.frequency.setValueAtTime(f0, t);
          o2.type = 'sine'; o2.frequency.setValueAtTime(f0 * 2, t);
          lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(3200, f0 * 5), t);
          lp.frequency.exponentialRampToValueAtTime(Math.max(360, f0 * 1.5), t + dur);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.055 * vel, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          g2.gain.value = 0.28;
          o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(spGain);
          o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
        }, Math.max(0, Math.round(dt * 1000)));
        spTimers.push(tid);
      });
    }
    playPass();
    spTimers.push(setInterval(playPass, 46000));
  }
  APP.startSplashMusic = startSplashMusic;
  APP.stopSplashMusic = stopSplashMusic;

  // ------------------------------------------------------------------ ekranlar
  function show(id) {
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === id); });
    var el = $('#' + id); if (el) el.focus({ preventScroll: true });
  }
  APP.show = show;

  var KB_PRESETS = {
    obsidian: '#24272e',
    silver: '#dfe4ec',
    navy: '#1c2e4a',
    emerald: '#1a3a2c',
    cream: '#f3f2d2'
  };
  function hexToRgb(h) {
    var m = /^#?([0-9a-f]{6})$/i.exec(h || '');
    if (!m) return [36, 39, 46];
    var n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixRgb(c, d) {
    return 'rgb(' + Math.max(0, Math.min(255, Math.round(c[0] + d))) + ',' +
      Math.max(0, Math.min(255, Math.round(c[1] + d))) + ',' +
      Math.max(0, Math.min(255, Math.round(c[2] + d))) + ')';
  }
  function applyKeyboardColor(val) {
    var area = $('.kb-area'); if (!area) return;
    var key = val || 'tema', u = APP.user(), own = APP.tema(u ? u.prefs.theme : DB.lastTheme).klavye;
    var hex = key === 'tema' ? own : KB_PRESETS[key] || (/^#[0-9a-f]{6}$/i.test(key) ? key : KB_PRESETS.obsidian);
    var rgb = hexToRgb(hex);
    var lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    var isLight = lum > 0.58;
    var s = area.style;
    if (isLight) {
      s.setProperty('--kb-bg', 'linear-gradient(180deg, ' + mixRgb(rgb, 10) + ' 0%, ' + mixRgb(rgb, -12) + ' 100%)');
      s.setProperty('--kb-border', mixRgb(rgb, -55));
      s.setProperty('--kb-key', 'linear-gradient(180deg, ' + mixRgb(rgb, 18) + ' 0%, ' + mixRgb(rgb, -4) + ' 100%)');
      s.setProperty('--kb-key-border', mixRgb(rgb, -48));
      s.setProperty('--kb-key-flat', mixRgb(rgb, 7));
      s.setProperty('--kb-key-hi', 'rgba(255,255,255,.75)');
      s.setProperty('--kb-dish', 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,.07) 0%, rgba(0,0,0,.02) 60%, rgba(255,255,255,.35) 100%)');
      s.setProperty('--kb-fg', '#111827');
      s.setProperty('--kb-fg-shadow', 'none');
      s.setProperty('--kb-meta', '#1f2937');
    } else {
      s.setProperty('--kb-bg', 'linear-gradient(180deg, ' + mixRgb(rgb, 16) + ' 0%, ' + mixRgb(rgb, -4) + ' 100%)');
      s.setProperty('--kb-border', mixRgb(rgb, 48));
      s.setProperty('--kb-key', 'linear-gradient(180deg, ' + mixRgb(rgb, 2) + ' 0%, ' + mixRgb(rgb, -14) + ' 100%)');
      s.setProperty('--kb-key-border', mixRgb(rgb, 34));
      s.setProperty('--kb-key-flat', mixRgb(rgb, -6));
      s.setProperty('--kb-key-hi', 'rgba(255,255,255,.12)');
      s.setProperty('--kb-dish', 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,.38) 0%, rgba(0,0,0,.14) 58%, rgba(255,255,255,.04) 100%)');
      s.setProperty('--kb-fg', '#f4f7fc');
      s.setProperty('--kb-fg-shadow', '0 1px 1px rgba(0,0,0,.55)');
      s.setProperty('--kb-meta', '#d2dae6');
    }
    $$('#kb-colors .kbc').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-kbc') === key); if (b.getAttribute('data-kbc') === 'tema') b.style.background = own; });
    var cp = $('#kb-color-pick'); if (cp) cp.value = hex;
  }
  APP.applyKeyboardColor = applyKeyboardColor;

  var FONT_MAP = {
    consolas: '"Consolas", "Cascadia Mono", "Courier New", monospace',
    cascadia: '"Cascadia Mono", "Consolas", monospace',
    courier: '"Courier New", Courier, monospace',
    lucida: '"Lucida Console", Monaco, monospace',
    segoe: '"Segoe UI", Tahoma, sans-serif',
    verdana: 'Verdana, Geneva, sans-serif'
  };
  function applyPrefs(u) {
    var b = document.body;
    var p = u ? u.prefs : { theme: DB.lastTheme || 'klasik', kbColor: 'tema', fontFamily: 'consolas', fontSize: 'normal', hands: true, keyboard: true };
    APP.applyTheme(p.theme); if (u) DB.lastTheme = p.theme; // açılış ve kullanıcı ekranı son kullanılan temada kalır
    b.classList.remove('fs-small', 'fs-large', 'fs-xlarge');
    if (p.fontSize && p.fontSize !== 'normal') b.classList.add('fs-' + p.fontSize);
    document.documentElement.style.setProperty('--mono', FONT_MAP[p.fontFamily] || FONT_MAP.consolas);
    b.classList.toggle('next-line', p.nextLine !== false);
    b.classList.toggle('one-line', !!p.oneLine); b.classList.toggle('finger-colors', p.fingerColors !== false);
    b.classList.toggle('no-hands', !p.hands);
    b.classList.toggle('no-keyboard', !p.keyboard);
    applyKeyboardColor(p.kbColor || 'tema');
    var kb = $('#keyboard'); // klavye modeli değiştiyse yeniden çizilir
    if (u && kb.firstChild && kb.getAttribute('data-model') !== APP.KLAVYELER.model(p.kbModel).id) { renderKeyboard(kb, u.layout); $('#heat-legend').classList.add('hidden'); renderHighlight(); }
  }
  APP.applyPrefs = applyPrefs;

  // ------------------------------------------------------------------ klavye çizimi (orijinal: tuşta tek etiket)
  var SPECIAL_LABEL = { bksp: '⟵', tab: '↹', caps: 'Caps<br>Lock', enter: '↵', lshift: '⇧', rshift: '⇧', altgr: 'Alt Gr', space: '' };
  function renderKeyboard(container, layoutName, opts) {
    opts = opts || {};
    container.classList.remove('heat-on');
    if (!opts.mini && APP.KLAVYELER.yerlestir(container, layoutName)) return; // seçilen klavye modeli (klavyeler.js)
    var L = window.KLAVYE.LAYOUTS[layoutName];
    var html = '';
    L.rows.forEach(function (row) {
      html += '<div class="kb-row">';
      row.forEach(function (k) {
        if (k.gap) { html += '<div class="key gap" style="--w:' + k.w + '"></div>'; return; }
        var cls = ['key'];
        if (k.special) { cls.push('special'); cls.push('k-' + k.id); }
        if (k.bump) cls.push('bump');
        if (k.divider) cls.push('divider');
        if (k.top) cls.push('top');
        if (k.bottom) cls.push('bottom');
        if (k.idle) cls.push('idle-key');
        if (k.f && !opts.mini) cls.push('fg' + (k.f === 'T' ? 1 : k.f.charAt(1))); // parmak rengi: iki elde aynı
        if (k.top || k.bottom) cls.push(L.name === 'q3' ? 'ent-low' : 'ent-iso');
        var label;
        if (k.special) label = k.bottom ? '' : (SPECIAL_LABEL[k.id] != null ? SPECIAL_LABEL[k.id] : esc(k.label));
        else {
          var isLetter = k.up && k.up === k.lo.toLocaleUpperCase('tr') && k.up !== k.lo;
          label = esc(isLetter ? k.up : k.lo);
        }
        var tip = k.special ? '' : ' title="' + esc([k.lo, k.up, k.ag].filter(Boolean).join('  ')) + '"';
        html += '<div class="' + cls.join(' ') + '" data-id="' + k.id + '" style="--w:' + k.w + '"' + tip + '><span class="lbl-k">' + label + '</span><span class="heat"></span></div>';
      });
      html += '</div>';
    });
    container.innerHTML = html;
  }
  APP.renderKeyboard = renderKeyboard;

  // Isı haritası: tuş başına hata oranı
  function heatFor(u, layoutName) {
    var L = window.KLAVYE.LAYOUTS[layoutName], res = {};
    Object.keys(u.keyStats || {}).forEach(function (ch) {
      var st = u.keyStats[ch]; var m = L.map[ch];
      if (!m) return;
      var r = res[m.key] || (res[m.key] = { hit: 0, err: 0 });
      r.hit += st.hit || 0; r.err += st.err || 0;
    });
    return res;
  }
  function paintHeat(container, u, layoutName) {
    container.classList.add('heat-on');
    var h = heatFor(u, layoutName);
    $$('.key', container).forEach(function (el) {
      var r = h[el.getAttribute('data-id')]; var hs = $('.heat', el);
      if (!hs) return;
      if (!r || r.hit < 3) { hs.style.background = ''; return; }
      var rate = r.err / r.hit;
      hs.style.background = 'rgba(220,40,30,' + Math.min(0.85, rate * 3).toFixed(2) + ')';
      el.title = Math.round(rate * 100) + '% hata (' + r.err + '/' + r.hit + ')';
    });
  }
  function clearHeat(container) { container.classList.remove('heat-on'); $$('.heat', container).forEach(function (h) { h.style.background = ''; }); }
  APP.heatFor = heatFor; APP.paintHeat = paintHeat; APP.clearHeat = clearHeat;

  // ------------------------------------------------------------------ eller (holografik eller görseli + aktif parmak ucu ışığı)
  function renderHands() {
    var svg = $('#hands'); svg.setAttribute('viewBox', '0 0 362 171');
    var T = { L5: [71, 43], L4: [104, 30], L3: [128, 26], L2: [152, 47], L1: [163, 102], R1: [200, 102], R2: [211, 47], R3: [234, 26], R4: [259, 30], R5: [291, 43] };
    var o = '<defs><radialGradient id="tipglow" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#fef08a"/><stop offset=".45" style="stop-color:var(--hl1)" stop-opacity=".95"/><stop offset="1" style="stop-color:var(--hl2)" stop-opacity="0"/></radialGradient></defs>' +
      '<image href="img/eller_holo.png" x="-14" y="-34" width="390" height="235" opacity=".95"/>';
    Object.keys(T).forEach(function (k) { o += '<circle class="ring fg' + k.charAt(1) + ' mk-' + k + '" cx="' + T[k][0] + '" cy="' + T[k][1] + '" r="6.5"/>'; });
    Object.keys(T).forEach(function (k) { o += '<ellipse class="tip" id="tip-' + k + '" cx="' + T[k][0] + '" cy="' + T[k][1] + '" rx="12" ry="12"/>'; });
    svg.innerHTML = o;
  }

  // Açılış ve kullanıcı ekranlarındaki eğik, soluk klavye çizimi
  function renderBgKeyboards() {
    var rows = [['"', '1', '2', '3', '4', '5', '6'], ['⭾', 'Q', 'W', 'E', 'R', 'T'], ['Caps', 'A', 'S', 'D', 'F', 'G'], ['⇧', '<', 'Z', 'X', 'C', 'V', 'B']];
    var s = '<g transform="translate(60,40) rotate(-18) skewX(-12)" style="fill:var(--bgk-f);stroke:var(--bgk-s)" stroke-width="1.5">';
    rows.forEach(function (r, i) {
      var x = i * 26;
      r.forEach(function (t, j) {
        var w = (j === 0 && i > 0) ? 66 + i * 10 : 62;
        s += '<rect x="' + x + '" y="' + (i * 74) + '" width="' + w + '" height="66" rx="6"/>';
        s += '<text x="' + (x + 12) + '" y="' + (i * 74 + 40) + '" font-size="' + (t.length > 2 ? 20 : 34) + '" style="fill:var(--bgk-t);stroke:none" font-style="italic">' + esc(t) + '</text>';
        x += w + 8;
      });
    });
    s += '</g>';
    $$('.bg-keyboard').forEach(function (el) { el.innerHTML = s; });
    var cv = $('#splash-beam');
    if (cv && !cv._started) {
      cv._started = true;
      var ctx = cv.getContext('2d'), t0 = now(), bChars = 'asdfjklşqwertyuıopğüzxcvbnmöç', flakes = [], settled = [], pile = new Array(96).fill(534), fTick = 0;
      function spawnFlake(x, y, hue) {
        if (flakes.length > 45) return;
        flakes.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 0.35,
          vy: 0.40 + Math.random() * 0.40,
          sway: Math.random() * 6.28,
          ch: bChars[(Math.random() * bChars.length) | 0],
          hue: hue,
          sz: 8 + Math.random() * 3.5,
          life: 0
        });
      }
      function drawBeam(ang, rx, ry, tiltDeg, hueBase, dir) {
        var cx = 480, cy = 260, rad = tiltDeg * Math.PI / 180;
        var cs = Math.cos(rad), sn = Math.sin(rad), steps = 52;
        function pt(a) {
          var x0 = rx * Math.cos(a), y0 = ry * Math.sin(a);
          return [cx + x0 * cs - y0 * sn, cy + x0 * sn + y0 * cs];
        }
        ctx.save();
        ctx.lineCap = 'round';
        for (var i = 0; i < steps; i++) {
          var f = i / steps;
          var a1 = ang - dir * f * 1.45, a2 = ang - dir * (f + 1 / steps) * 1.45;
          var p1 = pt(a1), p2 = pt(a2);
          var hue = (hueBase + (ang * 57.3) - f * 70) % 360;
          ctx.strokeStyle = 'hsla(' + hue + ', 95%, 60%, ' + ((1 - f) * 0.85).toFixed(3) + ')';
          ctx.lineWidth = Math.max(0.8, (1 - f) * 6.5);
          ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
        }
        var head = pt(ang), hh = (hueBase + ang * 57.3) % 360;
        if (fTick % 8 === 0) spawnFlake(head[0], head[1], hh);
        var tail = pt(ang - dir * 0.55);
        if (fTick % 14 === 0) spawnFlake(tail[0], tail[1], (hh - 28 + 360) % 360);
        var g = ctx.createRadialGradient(head[0], head[1], 0, head[0], head[1], 14);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.35, 'hsla(' + hh + ', 100%, 65%, 0.85)');
        g.addColorStop(1, 'hsla(' + hh + ', 100%, 60%, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(head[0], head[1], 14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      function drawFlakes() {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowBlur = 0;
        for (var j = 0; j < settled.length; j++) {
          var s = settled[j];
          ctx.font = '600 ' + s.sz.toFixed(1) + 'px Consolas, monospace';
          ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
          ctx.fillText(s.ch, s.x, s.y);
        }
        for (var i = flakes.length - 1; i >= 0; i--) {
          var fl = flakes[i];
          fl.life++;
          fl.x = Math.max(12, Math.min(948, fl.x + fl.vx + Math.sin(fl.sway + fl.life * 0.08) * 0.25));
          fl.y += fl.vy;
          var col = Math.max(0, Math.min(95, (fl.x / 10) | 0));
          var floorY = pile[col];
          if (fl.y >= floorY) {
            if (pile[col] > 518) {
              settled.push({ x: fl.x, y: floorY, ch: fl.ch, sz: fl.sz });
              pile[col] -= 2.4;
              if (settled.length > 220) settled.shift();
            }
            flakes.splice(i, 1);
            continue;
          }
          ctx.font = '600 ' + fl.sz.toFixed(1) + 'px Consolas, monospace';
          ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
          ctx.fillText(fl.ch, fl.x, fl.y);
        }
        ctx.restore();
      }
      (function frame() {
        var scr = $('#screen-splash');
        if (scr && scr.classList.contains('active')) {
          var sec = (now() - t0) / 1000;
          fTick++;
          ctx.setTransform(2, 0, 0, 2, 0, 0);
          ctx.clearRect(0, 0, 960, 540);
          drawBeam(sec * 0.65, 340, 88, -14, 190, 1);
          drawBeam(-sec * 0.50 + 2.2, 320, 84, 14, 330, -1);
          drawFlakes();
        }
        requestAnimationFrame(frame);
      })();
    }
  }

  // ------------------------------------------------------------------ hız göstergesi
  // Kadranın üst sınırı kişinin hızına ve dersin hedefine göre seçilir; hedef kadranda çizgiyle gösterilir
  var GAUGE_MAX = 500, GAUGE_SEGS = 24, gaugeGoal = 0;
  function gaugeAngle(v) { return -130 + 260 * Math.min(1, Math.max(0, v / GAUGE_MAX)); }
  function polar(cx, cy, r, deg) { var a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
  function renderGauge() {
    var g = $('#gauge');
    var s = '<defs>' +
      '<radialGradient id="gsegbg" cx=".4" cy=".3" r=".85"><stop offset="0" style="stop-color:var(--g1)"/><stop offset=".7" style="stop-color:var(--g2)"/><stop offset="1" style="stop-color:var(--g3)"/></radialGradient>' +
      '<radialGradient id="gsegin" cx=".4" cy=".3" r=".8"><stop offset="0" style="stop-color:var(--g1)"/><stop offset="1" style="stop-color:var(--g3)"/></radialGradient>' +
      '</defs>';
    s += '<circle cx="105" cy="105" r="102" fill="url(#gsegbg)" style="stroke:var(--grim)" stroke-width="2" filter="drop-shadow(0 4px 10px rgba(10,18,34,.3))"/>';
    for (var i = 0; i < GAUGE_SEGS; i++) {
      var a = -130 + (260 * i / (GAUGE_SEGS - 1));
      var p1 = polar(105, 105, 92, a), p2 = polar(105, 105, 76, a);
      s += '<line class="g-seg" data-i="' + i + '" x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" style="stroke:var(--gseg)" stroke-width="5.2" stroke-linecap="round"/>';
    }
    for (var v = 0; v <= GAUGE_MAX; v += GAUGE_MAX / 5) {
      var t = polar(105, 105, 65, gaugeAngle(v));
      s += '<text x="' + t[0].toFixed(1) + '" y="' + (t[1] + 3.5).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" style="fill:var(--gtick)" font-family="DejaVu Sans, Verdana, sans-serif">' + v + '</text>';
    }
    if (gaugeGoal) {
      var g1 = polar(105, 105, 99, gaugeAngle(gaugeGoal)), g2 = polar(105, 105, 71, gaugeAngle(gaugeGoal));
      s += '<line x1="' + g1[0].toFixed(1) + '" y1="' + g1[1].toFixed(1) + '" x2="' + g2[0].toFixed(1) + '" y2="' + g2[1].toFixed(1) + '" style="stroke:var(--ggoal)" stroke-width="4" stroke-linecap="round"/><text x="105" y="178" text-anchor="middle" font-size="11" font-weight="700" style="fill:var(--ggoal)" font-family="DejaVu Sans, Verdana, sans-serif">hedef ' + gaugeGoal + '</text>';
    }
    s += '<circle class="g-ring" cx="105" cy="105" r="53" fill="url(#gsegin)" style="stroke:var(--gl)" stroke-opacity=".7" stroke-width="1.6"/>';
    g.innerHTML = s;
  }
  function scaleGauge(goal) {
    var u = APP.user(), top = u.results.slice(-20).reduce(function (a, r) { return Math.max(a, num(r.net)); }, 0), need = Math.max(goal * 1.5, top * 1.25);
    GAUGE_MAX = [150, 200, 250, 300, 400, 500].filter(function (x) { return x >= need; })[0] || Math.ceil(need / 100) * 100; gaugeGoal = goal; renderGauge();
  }
  function setGauge(v, live) {
    v = Math.round(num(v)); var reached = gaugeGoal > 0 && v >= gaugeGoal; $('#gauge-wrap').classList.toggle('reached', reached);
    var ratio = Math.min(1, Math.max(0, v / GAUGE_MAX));
    var lit = v > 0 ? Math.max(1, Math.round(ratio * GAUGE_SEGS)) : 0;
    $$('#gauge .g-seg').forEach(function (el, i) {
      if (i < lit) {
        var col = reached ? 'var(--gok)' : 'var(--gl)';
        el.style.stroke = col;
        el.style.filter = 'drop-shadow(0 0 3px ' + col + ')';
      } else {
        el.style.stroke = 'var(--gseg)';
        el.style.filter = '';
      }
    });
    $('#gauge-value').textContent = v; $('#gauge-wpm').textContent = v ? wpm(v) + ' kelime/dk' : '';
    $('#gauge-live').textContent = live != null ? ('anlık: ' + Math.round(num(live))) : '';
  }

  // ------------------------------------------------------------------ sahneyi pencereye sığdır (16:9 / 1920x1080 oranı korunur)
  function fitStage() {
    var s = Math.min(window.innerWidth / 960, window.innerHeight / 540);
    document.documentElement.style.setProperty('--scale', Math.max(0.3, s).toFixed(4));
  }

  // ------------------------------------------------------------------ yazma oturumu
  // S.mode: 'lesson' | 'tur' (yeni harf için ek tur) | 'test' | 'warmup' | 'custom' | 'drill'
  var S = null;
  var tick = null;
  function newSession(cfg) {
    return {
      mode: cfg.mode, title: cfg.title, fam: cfg.fam || null, n: cfg.n || null, textId: cfg.textId || null,
      lines: cfg.lines.slice(), lineIdx: 0, buf: [], state: 'idle',
      startT: 0, pausedMs: 0, pauseT: 0,
      keystrokes: 0, errors: 0, doneChars: 0, doneCorrect: 0, stamps: [],
      limitSec: cfg.limitSec || 0, refill: cfg.refill || null, errKeys: {}, lastKeyT: 0,
      tur: cfg.tur || null, keyLog: {}
    };
  }
  function activeMs() {
    if (!S || !S.startT) return 0;
    var end = S.state === 'paused' ? S.pauseT : (S.state === 'done' ? S.endT : now());
    return Math.max(0, end - S.startT - S.pausedMs);
  }
  function metrics() {
    var ms = activeMs(), min = ms / 60000;
    var typed = S.doneChars + S.buf.length;
    var correct = S.doneCorrect + S.buf.filter(function (b) { return b.ok; }).length;
    var gross = min > 0 ? typed / min : 0;
    var net = min > 0 ? correct / min : 0;
    var acc = S.keystrokes > 0 ? (S.keystrokes - S.errors) / S.keystrokes * 100 : 0;
    return { sec: ms / 1000, typed: typed, correct: correct, gross: num(gross), net: num(net), acc: num(acc), errors: S.errors, keystrokes: S.keystrokes };
  }
  function successIndex(m, target) {
    if (!m.keystrokes) return 0;
    return Math.round(Math.max(0, Math.min(100, m.acc * Math.min(1, m.net / (target || 60)))));
  }
  APP.successIndex = successIndex;
  APP.session = function () { return S; };

  function goalOf() { return S.mode === 'lesson' || S.mode === 'tur' ? targetNet(S.n) : S.mode === 'test' ? DB.settings.passNet.orta || 100 : 0; } // göstergedeki hedef
  function loadExercise(cfg) {
    if (S && (S.state === 'running' || S.state === 'paused' || S.state === 'countdown')) stopRun(true);
    S = newSession(cfg); scaleGauge(goalOf()); setGauge(0);
    renderAll();
    updateButtons();
  }
  APP.loadExercise = loadExercise;

  function loadLesson(n, f) {
    var u = APP.user();
    f = f || fam(u.layout);
    n = Math.max(1, Math.min(99, +n || 1)); if (!lesson(f, n)) n = Math.floor(n);
    var l = lesson(f, n);
    if (!l) { toast('Ders bulunamadı.'); return; }
    u.last[f] = n; save();
    var lines = lessonLines(f, n).slice();
    // Zayıf tuşlar: derste bir, tekrarda iki satır; son cümleden önce gelir (Kısa boyda yalnız tekrarda)
    var zayif = n > 3 && n < 59 && (l.h || u.prefs.dersBoyu !== 'kisa') ? weakLines(f, n, l.h ? 2 : 1) : []; lines.splice.apply(lines, [lines.length - 1, 0].concat(zayif));
    loadExercise({ mode: 'lesson', title: l.t, fam: f, n: n, lines: lines });
  }
  APP.loadLesson = loadLesson;

  // ------------------------------------------------------------------ yeni harf denetimi ve ek tur
  // Ders ancak öğrettiği harf ya da işaret de öğrenilmişse geçilir: en az %95 doğruluk ve diğer harflere yakın hız.
  var HARF_DOGRULUK = 95;
  function median(a) { if (!a.length) return 0; a = a.slice().sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
  function trLow(c) { return c.toLocaleLowerCase('tr'); }
  // Bu çalışmada bir karakterin vuruş, hata ve süreleri (büyük harf sayıma girer, hıza girmez: Shift yavaşlatır)
  function charLog(c) {
    var o = { hit: 0, err: 0, ms: [] };
    Object.keys(S.keyLog).forEach(function (k) { if (trLow(k) !== c) return; var x = S.keyLog[k]; o.hit += x.hit; o.err += x.err; if (k === c) o.ms = x.ms; });
    return o;
  }
  function refSpeed(chars) { // diğer harflerin ortanca süresi; ilk derste bütün harfler yenidir, hepsi alınır
    var all = [], other = [];
    Object.keys(S.keyLog).forEach(function (k) { if (!/[a-zçğıöşü]/.test(k)) return; all = all.concat(S.keyLog[k].ms); if (chars.indexOf(k) < 0) other = other.concat(S.keyLog[k].ms); });
    return median(other.length >= 15 ? other : all);
  }
  function checkChars(chars, ref) {
    return chars.split('').map(function (c) {
      var x = charLog(c), info = window.KLAVYE.keysFor(APP.user().layout, c), ms = median(x.ms), acc = x.hit ? (x.hit - x.err) / x.hit * 100 : 0;
      var pay = info && info.keys.length > 1 ? 2.5 : /[a-zçğıöşü]/.test(c) ? 1.5 : 2; // Shift ya da Alt Gr isteyen ve üst sıradaki tuşlar doğal olarak yavaştır
      var fast = !ref || !ms || ms <= Math.max(250, ref * pay);
      return { c: c, hit: x.hit, err: x.err, acc: Math.floor(acc), kpm: ms ? Math.round(60000 / ms) : 0, ok: acc >= HARF_DOGRULUK && fast, slow: acc >= HARF_DOGRULUK && !fast };
    });
  }
  function loadTur(key) {
    var u = APP.user(), p = u.progress[key], f = key[0], n = +key.slice(1), l = lesson(f, n), cs = p && p.tur && p.tur.c;
    if (!l || !cs) return;
    var words = l.l.concat(l.x).join(' ').split(' ').filter(function (w) { return cs.split('').some(function (c) { return trLow(w).indexOf(c) >= 0; }); }), sec = cs.length > 3 ? 120 : 60;
    var refill = function () {
      var out = [], line = '', w = shuffle(words);
      cs.split('').forEach(function (c) { out.push([c + c + c, c + c, c, c + c + c, c + c, c].join(' ')); }); if (out.length > 2) out = [out.map(function (x) { return x.slice(0, 3); }).join(' ')];
      if (S && S.mode === 'tur' && S.lineIdx) out = [];
      for (var i = 0; i < w.length && out.length < 12; i++) { if ((line + ' ' + w[i]).length > 40) { out.push(line); line = ''; } line += (line ? ' ' : '') + w[i]; }
      return out.length ? out : [line];
    };
    loadExercise({ mode: 'tur', title: 'Ek tur: ' + cs.split('').join(' ') + ' (' + sec / 60 + ' dk)', fam: f, n: n, lines: refill(), limitSec: sec, refill: refill, tur: { key: key, c: cs, ref: p.tur.ref } });
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Bir karakter nasıl yazılır: "Alt Gr + T", "Shift + 5"
  function keyHint(c) {
    var L = window.KLAVYE.LAYOUTS[APP.user().layout], m = L.map[c]; if (!m || !L.keys[m.key]) return '';
    return (m.shift ? 'Shift + ' : m.altgr ? 'Alt Gr + ' : '') + (L.keys[m.key].lo || '').toLocaleUpperCase('tr');
  }
  APP.loadTur = loadTur; APP.keyHint = keyHint;

  function start() {
    if (!S) return;
    if (S.state === 'countdown') return;
    if (S.state === 'running') { pause(); return; }
    if (S.state === 'paused') { resume(); return; }
    if (S.state === 'done') { S = newSession({ mode: S.mode, title: S.title, fam: S.fam, n: S.n, textId: S.textId, lines: S.origLines || S.lines, limitSec: S.limitSec, refill: S.refill, tur: S.tur }); }
    S.origLines = S.lines.slice();
    audio();
    var u = APP.user();
    focusInput();
    if (u.prefs.countdown) {
      S.state = 'countdown'; updateButtons();
      var c = 3, el = $('#countdown');
      el.textContent = c; el.classList.remove('hidden');
      var iv = setInterval(function () {
        if (!S || S.state !== 'countdown') { clearInterval(iv); el.classList.add('hidden'); return; }
        c--;
        if (c <= 0) { clearInterval(iv); el.classList.add('hidden'); begin(); }
        else el.textContent = c;
      }, 700);
    } else begin();
  }
  function begin() {
    S.state = 'running'; S.startT = now(); S.pausedMs = 0;
    updateButtons(); renderAll(); focusInput();
    clearInterval(tick); tick = setInterval(onTick, 250);
  }
  function pause() {
    if (!S || S.state !== 'running') return;
    S.state = 'paused'; S.pauseT = now();
    $('#pause-overlay').classList.remove('hidden');
    updateButtons();
  }
  function resume() {
    if (!S || S.state !== 'paused') return;
    S.pausedMs += now() - S.pauseT; S.state = 'running'; S.lastKeyT = 0; // duraklama tuş süresine karışmasın
    $('#pause-overlay').classList.add('hidden');
    updateButtons(); focusInput();
  }
  function togglePause() { if (!S) return; if (S.state === 'running') pause(); else if (S.state === 'paused') resume(); }
  APP.pause = pause; APP.resume = resume;

  function stopRun(silent) {
    if (!S) return;
    if (S.state === 'countdown') { S.state = 'idle'; $('#countdown').classList.add('hidden'); updateButtons(); return; }
    if (S.state !== 'running' && S.state !== 'paused') return;
    finish(false, silent);
  }
  APP.stopRun = stopRun;

  function finish(complete, silent) {
    if (S.state === 'paused') S.pausedMs += now() - S.pauseT;
    S.endT = now(); S.state = 'done';
    clearInterval(tick);
    $('#pause-overlay').classList.add('hidden');
    var m = metrics();
    updateButtons();
    if (!m.keystrokes) { if (!silent) toast('Hiç yazılmadığı için sonuç kaydedilmedi.'); resetView(); return; }
    var u = APP.user();
    var target = S.mode === 'lesson' || S.mode === 'tur' ? targetNet(S.n) : (DB.settings.passNet.orta || 100);
    var passed = S.mode === 'lesson' && complete && m.acc >= targetAcc(S.n) && m.net >= target;
    var les = S.mode === 'lesson' ? lesson(S.fam, S.n) : null, harf = null, eksik = '', ref = 0;
    if (complete && les && les.y) { ref = refSpeed(les.y); harf = checkChars(les.y, ref); }
    else if (complete && les && les.h) harf = checkChars(les.h, 0).filter(function (h) { h.ok = h.hit < 8 || h.acc >= DB.settings.passAcc; return !h.ok; }).slice(0, 3); // tekrarda unutulan harfler
    if (harf && !harf.length) harf = null;
    if (complete && S.mode === 'tur') { ref = Math.max(S.tur.ref || 0, refSpeed(S.tur.c)); harf = checkChars(S.tur.c, ref); }
    if (harf && S.mode === 'tur') { // kısa turda tek hata hoş görülür; yeterince yazılmamışsa sayılmaz
      var az = harf.length > 1 ? Math.max(5, Math.ceil(20 / harf.length)) : 12;
      harf.forEach(function (h) { if (h.hit < az) { h.ok = false; h.few = true; } else if (!h.ok && !h.slow && h.err <= 1) h.ok = true; });
    }
    if (harf) eksik = harf.filter(function (h) { return !h.ok; }).map(function (h) { return h.c; }).join('');
    var genel = passed; // doğruluk ve hız barajı aşıldı, sıra yeni harfte
    if (eksik) passed = false;
    if (S.mode === 'tur') passed = !!complete && !eksik;
    var r = {
      t: Date.now(), type: S.mode, key: S.mode === 'lesson' ? S.fam + S.n : S.mode === 'tur' ? S.tur.key : null, title: S.title,
      sec: Math.round(m.sec), typed: m.typed, correct: m.correct, keystrokes: m.keystrokes, errors: m.errors,
      gross: Math.round(m.gross), net: Math.round(m.net), acc: Math.round(m.acc * 10) / 10,
      index: successIndex(m, target), complete: !!complete, passed: !!passed, target: target,
      layout: u.layout, limit: S.limitSec || 0, errKeys: S.errKeys
    };
    if (harf) { r.harf = harf; r.genel = genel; }
    u.results.push(r);
    if (u.results.length > 3000) u.results.splice(0, u.results.length - 3000);
    u.lastActive = r.t;
    if (r.type === 'tur') {
      var pt = u.progress[r.key];
      if (pt && passed) { pt.passed = true; pt.passedAt = pt.passedAt || r.t; delete pt.tur; }
      else if (pt && eksik) pt.tur = { c: eksik, ref: ref };
    } else if (r.key) {
      var p = u.progress[r.key] || (u.progress[r.key] = { tries: 0, bestNet: 0, bestAcc: 0, passed: false });
      p.tries++;
      if (complete) { p.bestNet = Math.max(p.bestNet, r.net); p.bestAcc = Math.max(p.bestAcc, r.acc); }
      if (passed) { p.passed = true; p.passedAt = p.passedAt || r.t; delete p.tur; }
      else if (genel && eksik) p.tur = { c: eksik, ref: ref };
    }
    if (S.textId && S.textId.indexOf('ek_') === 0) { // ek dersler: hız barajı yok, bitirmek ve doğruluk yeter
      var ek = u.progress[S.textId] || (u.progress[S.textId] = { tries: 0, bestNet: 0, bestAcc: 0, passed: false }); ek.tries++;
      if (complete) { ek.bestNet = Math.max(ek.bestNet, r.net); ek.bestAcc = Math.max(ek.bestAcc, r.acc); if (m.acc >= DB.settings.passAcc) { ek.passed = true; ek.passedAt = ek.passedAt || r.t; } }
    }
    save(); APP.goalCheck();
    var goal = passed || (S.mode === 'test' && complete && m.acc >= DB.settings.passAcc && m.net >= target);
    if (goal) celebrate(S.mode === 'test' ? 'Tebrikler! Hedef hıza ulaştınız' : 'Tebrikler! Dersi geçtiniz');
    else SND.done(S.mode !== 'lesson' && complete);
    renderAll();
    if (!silent && APP.showReport) APP.showReport(r);
  }

  function resetView() { if (S) { S.state = 'idle'; S.lineIdx = 0; S.buf = []; } renderAll(); updateButtons(); setGauge(0); }

  function onTick() {
    if (!S || S.state !== 'running') return;
    var m = metrics();
    if (m.sec >= 3) {
      var cutoff = now() - 10000;
      while (S.stamps.length && S.stamps[0] < cutoff) S.stamps.shift();
      var live = m.sec >= 10 ? S.stamps.length * 6 : null;
      setGauge(m.net, live);
    }
    renderProgress(m);
    if (S.limitSec && m.sec >= S.limitSec) finish(true);
  }

  // ------------------------------------------------------------------ giriş işleme
  function currentLine() { return S.lines[S.lineIdx] || ''; }
  function expectedChar() { var l = currentLine(); return S.buf.length < l.length ? l[S.buf.length] : '\n'; }
  function recordKey(exp, ok, dt) {
    var u = APP.user(); var k = exp === '\n' ? '\n' : exp;
    recordStat(u, k, ok, dt);
    var g = S.keyLog[k] || (S.keyLog[k] = { hit: 0, err: 0, ms: [] }); g.hit++; if (!ok) g.err++; else if (dt >= 40 && S.buf.length) g.ms.push(Math.min(dt, 5000)); // satırın ilk harfinde Enter süresi de var
    if (!ok) S.errKeys[k] = (S.errKeys[k] || 0) + 1;
  }
  // Kalıcı tuş istatistiği (dersler ve oyunlar ortak kullanır)
  function recordStat(u, k, ok, dt) {
    var st = u.keyStats[k] || (u.keyStats[k] = { hit: 0, err: 0, ms: 0, msN: 0 });
    st.hit++;
    if (!ok) st.err++;
    if (dt && dt >= 40 && dt <= 2500) { st.ms = (st.ms || 0) + dt; st.msN = (st.msN || 0) + 1; }
  }
  var FINGER_NAMES = {
    L5: 'Sol Serçe', L4: 'Sol Yüzük', L3: 'Sol Orta', L2: 'Sol İşaret', L1: 'Sol Başparmak',
    R1: 'Sağ Başparmak', R2: 'Sağ İşaret', R3: 'Sağ Orta', R4: 'Sağ Yüzük', R5: 'Sağ Serçe'
  };
  APP.recordStat = recordStat;
  APP.fingerAnalysis = function (u) {
    u = u || APP.user();
    var map = {};
    Object.keys(FINGER_NAMES).forEach(function (f) {
      map[f] = { id: f, name: FINGER_NAMES[f], hit: 0, err: 0, ms: 0, msN: 0, keys: {} };
    });
    var keyList = [];
    Object.keys(u.keyStats || {}).forEach(function (ch) {
      if (ch === '\n' || ch === ' ') return;
      var st = u.keyStats[ch];
      if (!st || !st.hit) return;
      var info = window.KLAVYE.keysFor(u.layout, ch);
      var f = info && info.fingers && info.fingers[0];
      if (f === 'T') f = 'R1';
      if (f && map[f]) {
        map[f].hit += st.hit; map[f].err += st.err || 0;
        map[f].ms += st.ms || 0; map[f].msN += st.msN || 0;
        map[f].keys[ch] = (map[f].keys[ch] || 0) + (st.err || 0) + 1;
      }
      var avgMs = st.msN ? Math.round(st.ms / st.msN) : 0;
      var errRate = st.err / st.hit;
      keyList.push({ ch: ch, hit: st.hit, err: st.err || 0, errRate: errRate, avgMs: avgMs, finger: f || '', score: errRate * 100 + Math.max(0, (avgMs - 220) / 14) });
    });
    var fingers = Object.keys(map).map(function (f) {
      var x = map[f];
      x.errRate = x.hit ? x.err / x.hit : 0;
      x.avgMs = x.msN ? Math.round(x.ms / x.msN) : 0;
      x.score = x.hit >= 3 ? (x.errRate * 100 + Math.max(0, (x.avgMs - 220) / 12)) : 0;
      return x;
    });
    var weakFingers = fingers.filter(function (x) { return x.hit >= 5 && (x.err > 0 || x.avgMs > 260); })
      .sort(function (a, b) { return b.score - a.score; });
    var weakKeys = keyList.filter(function (x) { return x.hit >= 3 && (x.err > 0 || x.avgMs > 280); })
      .sort(function (a, b) { return b.score - a.score; });
    var confusedPairs = Object.keys(u.confusion || {}).map(function (p) {
      return { pair: p, count: u.confusion[p] };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);
    return { fingers: fingers, weakFingers: weakFingers, weakKeys: weakKeys, confusedPairs: confusedPairs };
  };
  APP.dailyStats = function (u) {
    u = u || APP.user();
    if (!u || !u.results) return { todaySec: 0, streak: 0 };
    var days = {}, G = u.games || {}, todaySec = daySec(u, dayKey(Date.now()));
    u.results.forEach(function (r) { days[dayKey(r.t)] = true; });
    Object.keys(u.playDays || {}).forEach(function (k) { days[k] = true; });
    // Oyun süresi 2.5'ten önce tutulmuyordu; o günler skorlardan ve günlük görevlerden bilinir
    Object.keys(G.scores || {}).forEach(function (id) { G.scores[id].forEach(function (r) { days[dayKey(r.t)] = true; }); });
    Object.keys(G.daily && G.daily.days || {}).forEach(function (k) { days[k] = true; });
    var streak = 0, cur = new Date();
    if (!days[dayKey(cur.getTime())]) cur.setDate(cur.getDate() - 1);
    while (days[dayKey(cur.getTime())]) { streak++; cur.setDate(cur.getDate() - 1); }
    return { todaySec: todaySec, streak: streak };
  };
  // Bir günde ders, test, oyun ve piyanoda geçen süre (sn)
  function daySec(u, k) { return u.results.reduce(function (a, r) { return a + (dayKey(r.t) === k ? num(r.sec) : 0); }, 0) + num((u.playDays || {})[k]); }
  APP.daySec = daySec;
  // Oyun ve piyano döngüleri her karede çağırır; oyun bitince ya da ekrandan çıkınca kaydedilir
  var played = 0;
  APP.playTick = function (dt) { var u = APP.user(); if (!u) return; var k = dayKey(Date.now()); u.playDays[k] = num(u.playDays[k]) + dt; played += dt; };
  APP.playSave = function () { if (played > 0.5) { played = 0; save(); APP.goalCheck(); } };
  // Günlük hedefe ulaşılınca günde bir kez haber verilir
  APP.goalCheck = function () {
    var u = APP.user(), k = dayKey(Date.now()); if (!u || !u.prefs.goalMin || u.goalDay === k || daySec(u, k) < u.prefs.goalMin * 60) return;
    u.goalDay = k; save(); setTimeout(function () { toast('Günlük hedefiniz tamam: ' + u.prefs.goalMin + ' dakika çalıştınız.', 4000); }, 600);
  };
  function typeChar(ch) {
    if (!S || S.state !== 'running') return;
    var u = APP.user(), o = u.options;
    var exp = expectedChar();
    var t = now(), dt = S.lastKeyT ? (t - S.lastKeyT) : 0; S.lastKeyT = t;
    S.keystrokes++; S.stamps.push(t);
    if (exp === '\n') { // satır sonu: Enter bekleniyor
      S.errors++; recordKey('\n', false, dt); SND.err(); flash(); pressKey(ch, true); renderAll(); return;
    }
    var ok = ch === exp;
    recordKey(exp, ok, dt);
    if (!ok) {
      if (ch !== ' ' && exp !== ' ') {
        u.confusion = u.confusion || {};
        var pk = exp + '→' + ch;
        u.confusion[pk] = (u.confusion[pk] || 0) + 1;
      }
      S.errors++; SND.err(); pressKey(ch, true); if (o.block) { flash(); renderAll(); return; }
    }
    else { SND.key(); pressKey(ch, false); }
    S.buf.push({ ch: ch, ok: ok });
    if (S.mode === 'test' || S.mode === 'custom' || S.mode === 'drill') { /* aynı akış */ }
    renderAll();
  }
  function pressEnter() {
    if (!S) return;
    if (S.state === 'idle' || S.state === 'done') { start(); return; }
    if (S.state !== 'running') return;
    var line = currentLine();
    S.keystrokes++; S.stamps.push(now());
    if (S.buf.length < line.length) { S.errors++; recordKey(expectedChar(), false); SND.err(); flash(); renderAll(); return; }
    recordKey('\n', true);
    S.doneChars += S.buf.length + 1;
    S.doneCorrect += S.buf.filter(function (b) { return b.ok; }).length + 1;
    S.buf = []; S.lineIdx++;
    SND.line(); pressKey('\n', false);
    if (S.refill && S.lineIdx >= S.lines.length - 1) S.lines = S.lines.concat(S.refill()); // sıradaki satır önizlemesi boş kalmasın
    if (S.lineIdx >= S.lines.length) { finish(true); return; }
    renderAll();
  }
  function backspace() {
    if (!S || S.state !== 'running') return;
    if (APP.user().options.nobs) { SND.err(); flash(); return; }
    if (S.buf.length) S.buf.pop();
    renderAll();
  }
  function flash() { [$('#input-line'), $('#sample-line')].forEach(function (el, i) { if (i && !APP.user().prefs.oneLine) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }); }
  function pressKey(ch, wrong) {
    var info = window.KLAVYE.keysFor(APP.user().layout, ch);
    if (!info) return;
    var els = $$('#keyboard .key[data-id="' + info.keys[0] + '"]');
    els.forEach(function (el) {
      el.classList.add(wrong ? 'wrong' : 'press');
      setTimeout(function () { el.classList.remove('wrong', 'press'); }, wrong ? 260 : 110);
    });
  }

  function focusInput() { var t = $('#hidden-input'); if (document.activeElement !== t) t.focus({ preventScroll: true }); }
  APP.focusInput = focusInput;

  function bindInput() {
    var ta = $('#hidden-input');
    var composing = false;
    ta.addEventListener('compositionstart', function () { composing = true; });
    ta.addEventListener('compositionend', function () { composing = false; flushTA(); });
    ta.addEventListener('beforeinput', function (e) {
      if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || e.inputType === 'insertFromYank') {
        e.preventDefault(); toast('Yapıştırma kapalı: lütfen yazarak çalışın.');
      }
    });
    ta.addEventListener('paste', function (e) { e.preventDefault(); toast('Yapıştırma kapalı: lütfen yazarak çalışın.'); });
    ta.addEventListener('drop', function (e) { e.preventDefault(); });
    ta.addEventListener('input', function () { if (!composing) flushTA(); });
    function flushTA() {
      var v = ta.value; ta.value = '';
      for (var i = 0; i < v.length; i++) {
        var ch = v[i];
        if (ch === '\n' || ch === '\r') { pressEnter(); continue; }
        if (ch === '\t') continue;
        typeChar(ch);
      }
    }
    ta.addEventListener('keydown', function (e) {
      updateCaps(e);
      if (APP.modalOpen && APP.modalOpen()) return;
      if (e.key === 'Enter') { e.preventDefault(); pressEnter(); }
      else if (e.key === 'Backspace') { e.preventDefault(); backspace(); }
      else if (e.key === 'Escape') { e.preventDefault(); togglePause(); }
      else if (e.key === 'Tab') { e.preventDefault(); }
      else if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'v' || e.key === 'V')) { e.preventDefault(); toast('Yapıştırma kapalı: lütfen yazarak çalışın.'); }
    });
    ta.addEventListener('keyup', updateCaps);
    // ana ekranda tıklayınca odağı yazma alanına ver
    $('#screen-main').addEventListener('mousedown', function (e) {
      if (e.target.closest('button, input, label, select, a, .toolbar')) return;
      setTimeout(focusInput, 0);
    });
    $('#typing-panel').addEventListener('click', function (e) { if (!e.target.closest('button, input, label')) focusInput(); });
    window.addEventListener('blur', function () { if (S && S.state === 'running') pause(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && S && S.state === 'running') pause(); });
    document.addEventListener('keydown', function (e) {
      if (!$('#screen-main').classList.contains('active')) return;
      if (APP.modalOpen && APP.modalOpen()) return;
      if (document.activeElement === ta) return;
      if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); if (e.key === 'Enter') pressEnter(); else togglePause(); focusInput(); }
    });
  }
  function updateCaps(e) {
    if (!e.getModifierState) return;
    var on = e.getModifierState('CapsLock');
    $('#caps-led').classList.toggle('on', on); document.body.classList.toggle('caps-acik', on);
    $('#caps-warn').classList.toggle('hidden', !on);
  }

  // ------------------------------------------------------------------ çizim
  var lastHl = [];
  function renderAll() {
    if (!S) return;
    renderLines(); renderHighlight(); renderProgress(S.state === 'idle' ? null : metrics()); renderInfo();
  }
  APP.renderAll = function () { renderAll(); };

  function renderLines() {
    var u = APP.user(), o = u.options;
    var sample = $('#sample-line'), input = $('#input-line');
    $('#next-line').textContent = S.state === 'done' || S.state === 'idle' ? '' : S.state === 'countdown' || S.lines[S.lineIdx + 1] != null ? S.lines[S.lineIdx + 1] || '' : 'son satır';
    if (S.state === 'idle' || S.state === 'countdown') {
      sample.textContent = S.state === 'countdown' ? (S.lines[0] || '') : '';
      input.innerHTML = '<span class="caret"></span>';
      if (S.state === 'idle') sample.innerHTML = '<span class="idle">Başlamak için Başlat tuşuna ya da klavyede Enter tuşuna basınız</span>';
      return;
    }
    if (S.state === 'done') { sample.innerHTML = ''; input.innerHTML = ''; return; }
    var line = currentLine(), h = '';
    for (var i = 0; i < line.length; i++) {
      var c = esc(line[i]);
      if (i < S.buf.length) h += '<span class="' + (S.buf[i].ok ? 'c-ok' : 'c-bad') + '">' + c + '</span>';
      else if (i === S.buf.length) h += '<span class="c-cur">' + c + '</span>';
      else h += c;
    }
    h += '<span class="c-enter' + (S.buf.length >= line.length ? ' c-cur' : '') + '">↵</span>';
    sample.innerHTML = h;
    var ih = '';
    S.buf.forEach(function (b) {
      if (o.mask) ih += '*';
      else if (!b.ok && o.show) ih += '<span class="bad">' + esc(u.prefs.symbol || '♦') + '</span>';
      else ih += esc(b.ch);
    });
    input.innerHTML = ih + '<span class="caret"></span>';
    // uzun satırlarda imleci görünür tut
    var cur = $('.c-cur', sample);
    if (cur) { var off = cur.offsetLeft - sample.clientWidth * 0.6; sample.scrollLeft = Math.max(0, off); }
    input.scrollLeft = input.scrollWidth;
  }

  function renderHighlight() {
    lastHl.forEach(function (el) { el.classList.remove('hl'); });
    lastHl = [];
    $$('#hands .tip.on').forEach(function (t) { t.classList.remove('on'); });
    if (!S || S.state !== 'running') return;
    var info = window.KLAVYE.keysFor(APP.user().layout, expectedChar());
    if (!info) return;
    info.keys.forEach(function (id) { $$('#keyboard .key[data-id="' + id + '"]').forEach(function (el) { el.classList.add('hl'); lastHl.push(el); }); });
    info.fingers.forEach(function (f) { var t = $('#tip-' + f); if (t) t.classList.add('on'); });
  }

  function renderProgress(m) {
    var total = S.limitSec ? 0 : S.lines.length;
    var done = Math.min(S.lineIdx, S.lines.length);
    if (S.limitSec) {
      var pct = m ? Math.min(100, m.sec / S.limitSec * 100) : 0;
      $('#progress-bar').style.width = pct + '%';
      $('#progress-text').textContent = 'Satır ' + (done + (S.state === 'running' ? 1 : 0));
      $('#time-text').textContent = 'Kalan ' + fmtTime(S.limitSec - (m ? m.sec : 0));
    } else {
      var frac = total ? (done + (S.state === 'running' ? Math.min(1, S.buf.length / Math.max(1, currentLine().length)) : 0)) / total : 0;
      if (S.state === 'done') frac = 1;
      $('#progress-bar').style.width = (frac * 100).toFixed(1) + '%';
      $('#progress-text').textContent = 'Satır ' + Math.min(total, done + (S.state === 'running' ? 1 : 0)) + ' / ' + total;
      $('#time-text').textContent = 'Süre ' + fmtTime(m ? m.sec : 0);
    }
    var tg = '';
    if (S.mode === 'lesson') tg = 'Hedef: %' + targetAcc(S.n) + ' doğruluk, ' + targetNet(S.n) + ' net kar/dk';
    else if (S.mode === 'tur') tg = 'Ek tur • hedef: %' + HARF_DOGRULUK + ' doğruluk';
    else if (S.mode === 'test') tg = 'Hız testi • ' + Math.round(S.limitSec / 60) + ' dk';
    else if (S.mode === 'warmup') tg = 'Isınma • ' + Math.round(S.limitSec / 60) + ' dk';
    else tg = S.mode === 'drill' ? 'Zayıf tuş alıştırması' : 'Serbest metin';
    if ((S.mode === 'lesson' || S.mode === 'tur') && S.state !== 'running') { var yeni = S.mode === 'tur' ? S.tur.c : lesson(S.fam, S.n).y; if (yeni && yeni.length < 3) tg += ' • ' + yeni.split('').map(function (c) { var h = keyHint(c); return h && h !== c.toLocaleUpperCase('tr') ? c + ' = ' + h : ''; }).filter(Boolean).join(', '); tg = tg.replace(/ • $/, ''); }
    $('#target-text').textContent = tg;
  }

  function renderInfo() {
    var u = APP.user();
    $('#lesson-info').textContent = S.title || '—';
    var ds = APP.dailyStats(u);
    var goal = u.prefs.goalMin, min = Math.floor(ds.todaySec / 60);
    var dTxt = 'Bugün ' + min + (goal ? ' / ' + goal : '') + ' dk' + (goal && ds.todaySec >= goal * 60 ? ' ✓' : '') + (ds.streak ? ' · Çalışma serisi ' + ds.streak + ' gün' : '');
    $('#day-text').textContent = dTxt; $('#day-bar').style.width = goal ? Math.min(100, ds.todaySec / goal / 0.6) + '%' : '0'; $('#session-user').textContent = u.name;
    var st = $('#lesson-status'); st.className = 'status'; st.textContent = '';
    if (S.mode === 'lesson') {
      var p = u.progress[S.fam + S.n];
      if (p && p.passed) { st.classList.add('passed'); st.textContent = '✓ Geçildi • en iyi ' + p.bestNet + ' net'; }
      else if (p && p.tur) { st.innerHTML = '<button type="button" class="tur-btn" id="tur-btn"></button>'; $('#tur-btn').textContent = 'Kalan: ' + p.tur.c.split('').join(' ') + ' • ek turu yap'; }
      else if (p) st.textContent = p.tries + ' deneme • en iyi ' + (p.bestNet || 0) + ' net';
      else st.textContent = 'Yeni ders';
      if (!isUnlocked(u, S.fam, S.n)) st.textContent = '🔒 Kilitli ders (önceki dersi geçin)';
    } else if (S.mode === 'test') {
      var best = u.results.filter(function (r) { return r.type === 'test'; }).reduce(function (a, r) { return Math.max(a, r.net); }, 0);
      st.textContent = best ? 'En iyi test: ' + best + ' net' : 'İlk hız testi';
    } else if (S.mode === 'tur') st.textContent = 'Bitince ders geçilir';
    else if (S.mode === 'warmup') st.textContent = Math.round(S.limitSec / 60) + ' dakika'; else st.textContent = S.lines.length + ' satır';
  }

  function updateButtons() {
    var st = S ? S.state : 'idle';
    var locked = S && S.mode === 'lesson' && !isUnlocked(APP.user(), S.fam, S.n);
    var go = $('#btn-start');
    go.disabled = st === 'countdown' || locked;
    go.classList.toggle('is-running', st === 'running');
    go.title = st === 'running' ? 'Duraklat (Esc)' : (st === 'paused' ? 'Devam et (Esc)' : 'Başlat (Enter)');
    $('#btn-stop').disabled = !(st === 'running' || st === 'paused' || st === 'countdown');
    var busy = st === 'running' || st === 'paused' || st === 'countdown';
    $$('#layout-radios input').forEach(function (r) { r.disabled = busy; });
    $$('#screen-main .toolbar .tb, #screen-main .games-btn').forEach(function (b) {
      var act = b.getAttribute('data-act');
      if (act !== 'fullscreen' && act !== 'help') b.disabled = st === 'countdown';
    });
  }
  APP.updateButtons = updateButtons;

  // ------------------------------------------------------------------ ana ekrana giriş
  function enterMain() {
    var u = APP.user();
    applyPrefs(u);
    show('screen-main');
    renderKeyboard($('#keyboard'), u.layout);
    $('#heat-legend').classList.add('hidden');
    $$('#layout-radios input').forEach(function (r) { r.checked = r.value === u.layout; });
    $('#opt-mask').checked = u.options.mask; $('#opt-nobs').checked = u.options.nobs;
    $('#opt-one').checked = !!u.prefs.oneLine; $('#opt-block').checked = u.options.block; $('#opt-show').checked = u.options.show;
    setGauge(0);
    loadLesson(u.last[fam(u.layout)] || 1);
    focusInput();
    reminder(Math.max(num(u.lastActive), u.results.length ? num(u.results[u.results.length - 1].t) : 0));
  }
  // Üç gün ve daha uzun aradan sonra, istenirse son derslerden 1 dakikalık hatırlatma
  function reminder(last) {
    var u = APP.user(), f = fam(u.layout), done = lessonNumbers(f).filter(function (n) { return n < 59 && n % 1 === 0 && u.progress[f + n] && u.progress[f + n].passed; });
    if (!last || Date.now() - last < 3 * 864e5 || done.length < 3 || !APP.askReminder) return;
    var n = done[done.length - 1], words = [];
    done.slice(-3).forEach(function (i) { words = words.concat(shuffle(lesson(f, i).l.slice(3).join(' ').split(' ').filter(function (w) { return w.length > 1; })).slice(0, 30)); });
    var refill = function () { var out = weakLines(f, n, 1), line = ''; shuffle(words).forEach(function (w) { if ((line + ' ' + w).length > 50) { out.push(line); line = w; } else line += (line ? ' ' : '') + w; }); return out; };
    APP.askReminder(Math.floor((Date.now() - last) / 864e5), function () { loadExercise({ mode: 'warmup', title: 'Hatırlatma (1 dk): son öğrendikleriniz', lines: refill(), limitSec: 60, refill: refill }); focusInput(); });
  }
  APP.enterMain = enterMain;

  function bindMain() {
    $('#btn-start').addEventListener('click', function () { start(); });
    $('#lesson-status').addEventListener('click', function (e) { if (e.target.id === 'tur-btn') { loadTur(S.fam + S.n); focusInput(); } });
    $('#btn-pause').addEventListener('click', function () { togglePause(); });
    $('#btn-resume').addEventListener('click', function () { resume(); });
    $('#btn-stop').addEventListener('click', function () { stopRun(false); });
    [['#opt-mask', 'mask'], ['#opt-nobs', 'nobs'], ['#opt-block', 'block'], ['#opt-show', 'show']].forEach(function (p) {
      $(p[0]).addEventListener('change', function (e) { var u = APP.user(); u.options[p[1]] = e.target.checked; save(); renderAll(); focusInput(); });
    });
    $('#opt-one').addEventListener('change', function (e) { var u = APP.user(); u.prefs.oneLine = e.target.checked; save(); applyPrefs(u); renderAll(); focusInput(); });
    $$('#layout-radios input').forEach(function (r) {
      r.addEventListener('change', function () {
        var u = APP.user(); var oldFam = fam(u.layout);
        u.layout = r.value; u.layoutChosen = true; save();
        renderKeyboard($('#keyboard'), u.layout);
        $('#heat-legend').classList.add('hidden');
        if (fam(u.layout) !== oldFam || !S || S.mode === 'lesson' || S.mode === 'tur') loadLesson(u.last[fam(u.layout)] || 1);
        else renderAll();
        focusInput();
      });
    });
    $('#heat-off').addEventListener('click', function () { clearHeat($('#keyboard')); $('#heat-legend').classList.add('hidden'); });
  }

  // ------------------------------------------------------------------ başlat
  APP.initCore = function () {
    load();
    renderGauge(); renderHands(); renderBgKeyboards();
    fitStage(); window.addEventListener('resize', fitStage);
    bindInput(); bindMain();
  };
})();
