// 10 Parmak — Oyunlar: oyun menüsü, 6 mini oyun + karışık oyun, puan tablosu ve rozetler.
// İnternetsiz çalışır. Sonuçlar kullanıcının kendi kaydında (u.games) tutulur; yedeklere de girer.
(function () {
  'use strict';
  var APP = window.APP, $ = APP.$, $$ = APP.$$, esc = APP.esc;
  var W = 944, H = 300; // oyun alanı (sahne birimi)
  var GROUND = H - 14;

  // ------------------------------------------------------------------ tanımlar
  var LAST = 99; // her derse karşılık bir oyun seviyesi: acemi 1-58, orta 59-80, ileri 81-99 (APP.LEVELS)
  var ESKI = { kolay: 'Kolay', orta: 'Orta', zor: 'Hızlı' }; // 1.3 sürümünde kaydedilmiş skorların seviye adları
  var SETS = { ogrendigim: 'Dersin kelimeleri', tum: 'Tüm harfler', tip: 'Tıp terimleri' };
  var ZORLUK = { kolay: { name: 'Kolay', k: 0.78, puan: 0.8 }, normal: { name: 'Normal', k: 1, puan: 1 }, zor: { name: 'Zor', k: 1.25, puan: 1.25 } };
  var GAMES = {
    dusen: { name: 'Düşen kelimeler', icon: 'i-g-fall', unit: 'puan', desc: 'Kelimeleri yere değmeden yazın. 5 kelime kaçarsa oyun biter.', how: 'Kelimenin ilk harfine basınca o kelimeye kilitlenirsiniz. Bırakmak için Backspace.' },
    yaris: { name: 'Araba yarışı', icon: 'i-g-race', unit: 'm', desc: 'Doğru harf arabayı hızlandırır, yanlış harf yavaşlatır. 1 dakika.', how: 'Üstteki metni yazın. Kelimeler arasında boşluk tuşuna basın.' },
    av: { name: 'Harf avı', icon: 'i-g-hunt', unit: 'puan', desc: 'En çok zorlandığınız harfler altın renkli düşer ve çok puan getirir.', how: 'Düşen harflere basın. Altın harf 50, diğerleri 10 puan. Yanlış tuş 5 puan götürür.' },
    balon: { name: 'Balon patlat', icon: 'i-g-balloon', unit: 'puan', desc: 'Balonlar uçup gitmeden üzerlerindeki harfleri yazıp patlatın.', how: 'Kalpli balonu patlatırsanız bir can kazanırsınız.' },
    sprint: { name: '1 dakika sprint', icon: 'i-speed', unit: 'kar/dk', desc: 'Bir dakikada kaç doğru karakter yazabilirsiniz? Kendi rekorunuzu kırın.', how: 'Süre ilk tuşla başlar. Kelimeler arasında boşluk tuşuna basın.' },
    duvar: { name: 'Duvar yık', icon: 'i-g-wall', unit: 'puan', desc: 'Her tuğlada bir harf: cümleleri yazıp duvarı yıkın. Zorlandığınız tuşlar bolca gelir.', how: 'Her renk bir cümle. Birini seçip yazın, her harfte tuğlası düşer. Başka cümleye geçmek için Backspace.' },
    karisik: { name: 'Karışık oyun', icon: 'i-g-mix', unit: 'puan', desc: 'Beş oyun arka arkaya, 30’ar saniye. Puanlar toplanır.', how: 'Beş oyun karışık sırayla gelir. Bu oyunda can bitmez, kaçırılan her hedef 20 puan götürür.' },
    ag: { name: 'Ağda yarış', icon: 'i-g-race', unit: 'm', how: 'Herkes aynı metni yazar, metni ilk bitiren kazanır. Yanlış harfte araba durur, doğrusunu yazınca devam eder.' } // menüde ayrı düğmesi var (agyaris.js)
  };
  var ORDER = ['dusen', 'yaris', 'av', 'balon', 'sprint', 'duvar', 'karisik'];
  var MIX = ['dusen', 'yaris', 'av', 'balon', 'sprint'];
  var BADGES = {
    ilk: ['1.', 'İlk oyun', 'Bir oyunu bitirin.'],
    kelime50: ['50', '50 kelime', 'Oyunlarda toplam 50 kelime yazın.'],
    kelime500: ['500', '500 kelime', 'Oyunlarda toplam 500 kelime yazın.'],
    seri20: ['x20', '20’lik seri', 'Hiç hata yapmadan 20 hedefi üst üste vurun.'],
    hatasiz: ['%100', 'Hatasız dakika', 'Yarışı ya da sprinti en az 60 karakterle hatasız bitirin.'],
    hiz100: ['100', '100 kar/dk', 'Sprintte 100 kar/dk hıza ulaşın.'],
    hiz200: ['200', '200 kar/dk', 'Sprintte 200 kar/dk hıza ulaşın.'],
    birinci: ['1', 'Yarış birincisi', 'Araba yarışında rakibi geçin.'],
    avci: ['25', 'Harf avcısı', 'Bir Harf avında 25 altın harf yakalayın.'],
    hepsi: ['Hepsi', 'Hepsini denedi', 'Menüdeki oyunların hepsini oynayın.'],
    seviye10: ['10', '10 seviye', 'Oyunlarda toplam 10 seviye geçin.'],
    kupa: ['K', 'Kupa sahibi', 'Bilgisayara karşı turnuvada şampiyon olun.'],
    ag: ['1.', 'Ağ birincisi', 'Aynı ağdaki arkadaşlarınızla yarışıp birinci olun.']
  };
  var FINGER = {
    L5: 'sol serçe', L4: 'sol yüzük', L3: 'sol orta', L2: 'sol işaret', L1: 'başparmak',
    R1: 'başparmak', R2: 'sağ işaret', R3: 'sağ orta', R4: 'sağ yüzük', R5: 'sağ serçe'
  };

  // ------------------------------------------------------------------ kullanıcı verisi
  function fixGames(u) {
    var g = u.games || (u.games = {});
    g.prefs = Object.assign({ set: 'ogrendigim', hint: true, zorluk: 'normal' }, g.prefs);
    if (!ZORLUK[g.prefs.zorluk]) g.prefs.zorluk = 'normal';
    g.tempo = g.tempo || { v: 0, t: 0, kat: {} }; // ölçülen yazma hızı (kar/dk), son ölçüm anı, oyun başına ayar katsayısı
    if (!SETS[g.prefs.set]) g.prefs.set = 'ogrendigim';
    g.scores = g.scores || {}; g.plays = g.plays || {}; g.badges = g.badges || {};
    g.words = g.words || 0;
    g.net = g.net || { races: 0, wins: 0 }; g.cup = g.cup || { n: 0, wins: 0 }; // cup: bilgisayara karşı turnuvalar
    g.piano = Object.assign({ src: 'ders', hint: true, songs: {} }, g.piano); // piyano.js; songs: { şarkı: { st: yıldız, sp: hız, n: kaç kez } }
    g.daily = g.daily || { days: {} }; // gunluk.js; days: { '2026-12-23': puan }
    g.akv = g.akv || { harf: 0 };         // akvaryuma bugüne kadar yazılan doğru harf (yenioyunlar.js)
    g.levels = g.levels || {}; // 'f-dusen': { cur: 12, done: { 1: 3, 2: 1 } }  (seviye: yıldız)
    return g;
  }
  function gdata() { return fixGames(APP.user()); }
  // Puanlı oyunların 1.3'teki seviyesiz skorları yeni skorlarla kıyaslanamaz; listenin sonunda durur, rekor sayılmaz.
  // Karışık oyunun puanlaması 2.5'te değişti (p: 2); önceki skorları da rekor sayılmaz.
  function comparable(id, r) { return id === 'karisik' ? r.p === 2 : !!r.n || id === 'yaris' || id === 'sprint'; }
  function sortScores(id, a) { return a.sort(function (x, y) { return comparable(id, y) - comparable(id, x) || y.s - x.s || x.t - y.t; }).slice(0, 10); }
  function best(g, id) { var r = g.scores[id] && g.scores[id][0]; return r && comparable(id, r) ? r.s : 0; }

  // ------------------------------------------------------------------ seviyeler
  function lvData(g, id, f) { var k = f + '-' + id; return g.levels[k] || (g.levels[k] = { cur: 0, done: {} }); }
  function myLv(id) { return lvData(gdata(), id, APP.fam(APP.user().layout)); }
  function reachedLesson(u) {
    var f = APP.fam(u.layout), n = Math.max(1, Math.floor(u.last[f] || 1));
    for (var i = 1; i <= LAST; i++) if (u.progress[f + i] && u.progress[f + i].passed) n = Math.max(n, i);
    return n;
  }
  function curLevel(id) { var c = myLv(id).cur; return c >= 1 && c <= LAST ? c : reachedLesson(APP.user()); }
  function starsOf(id) { var d = myLv(id).done; return Object.keys(d).reduce(function (a, k) { return a + d[k]; }, 0); }
  function levelName(n) { return 'Seviye ' + n + ' • ' + { acemi: 'Acemi', orta: 'Orta', ileri: 'İleri' }[APP.levelOf(n)]; }
  // Zorluk eğrisi: 1, 58, 80 ve 99. seviyelerdeki değerler verilir, aradakiler orantılı hesaplanır
  function at(n, a, b, c, d) {
    return n <= 58 ? a + (b - a) * (n - 1) / 57 : n <= 80 ? b + (c - b) * (n - 58) / 22 : c + (d - c) * (n - 80) / 19;
  }
  function netRate(n) { return Math.round(at(n, 40, 90, 125, 190)); } // ağ oyunlarında herkes için aynı olan hız (kar/dk)
  // Tek kişilik oyunların hızı: oyuncunun ölçülen hızı x seviye x Kolay/Normal/Zor x o oyundaki son sonuçlar.
  // Kolay dışında, seviyenin gerektirdiği bir alt sınır vardır; hızı ölçülmemiş oyuncuda netRate kullanılır.
  function rateOf(n, id) {
    var g = gdata(), kat = g.tempo.kat[id || curGame()] || 1, v = g.tempo.v;
    var base = v ? Math.max(v * at(n, 0.72, 0.86, 0.95, 1.04), g.prefs.zorluk === 'kolay' ? 0 : at(n, 32, 62, 82, 105)) : netRate(n);
    return Math.max(15, Math.min(600, Math.round(base * ZORLUK[g.prefs.zorluk].k * kat)));
  }
  function curGame() { return mix ? 'karisik' : G ? G.id : picked; }
  // Derslerde ve hız testinde ölçülen hız da oyunların hızını günceller
  function syncTempo() {
    var u = APP.user(), T = gdata().tempo;
    u.results.slice(-20).forEach(function (r) { if (r.t > T.t && r.net > 0 && r.sec >= 15) { T.v = blend(T.v, Math.max(r.net, r.gross * 0.75)); T.t = r.t; } });
  }
  function blend(old, v) { v = Math.max(20, Math.min(600, v)); return Math.round((old ? old * 0.65 + v * 0.35 : v) * 10) / 10; }
  // Bir hedefi bulup yazmaya yetecek süre (sn)
  function gapFor(len, rate) { return 0.45 + len * 60 / rate; }
  // Bir hedefin ekranda kalma süresi: yeni hedeflerin geliş hızına bağlıdır, seviye arttıkça sıkışır
  function stayFor(n, gap) { return Math.max(6, Math.min(20, 2.5 + gap * at(n, 6, 4.8, 4, 3.3))); }
  function nomLen(n) { return wholeSet() ? at(n, 3, 4.5, 6, 7.5) : at(n, 3, 5, 6.5, 8); } // hedef sayısı hesabındaki ortalama kelime boyu
  // Hedef sayısı: oyun, oyuncunun hızı ne olursa olsun yaklaşık sec saniye sürsün
  function countFor(n, id, sec, lo, hi, len) { return Math.max(lo, Math.min(hi, Math.round(sec / gapFor(len || nomLen(n), rateOf(n, id))))); }
  function multOf(n) { return Math.round((1 + (n - 1) / 49) * 10) / 10; }
  function huntWait(n) { return Math.max(0.42, gapFor(1, rateOf(n, mix ? 'karisik' : 'av')) * 0.94); }
  var GOAL = {
    dusen: function (n) { return countFor(n, 'dusen', at(n, 45, 60, 70, 80), 8, 45); },
    balon: function (n) { return countFor(n, 'balon', at(n, 35, 50, 60, 70), 10, 50, n <= 20 ? 1.6 : 0); },
    av: function (n) { return Math.round(60 / huntWait(n) * at(n, 0.7, 0.78, 0.84, 0.9)); },
    yaris: function (n) { return Math.round(rateOf(n, 'yaris') * 0.94); }, sprint: function (n) { return rateOf(n, 'sprint'); }, duvar: wallRate,
    karisik: function (n) { return Math.round(rateOf(n, 'karisik') * at(n, 2.3, 2.4, 1.9, 1.85)) * 10; }
  };
  var GOALTEXT = {}; // sonradan eklenen oyunların hedef cümleleri
  function goalText(id, n) {
    var v = GOAL[id](n); if (GOALTEXT[id]) return GOALTEXT[id](v, n);
    return {
      dusen: v + ' kelime yazın', balon: v + ' balon patlatın', av: '1 dakikada ' + v + ' harf yakalayın', yaris: 'Yaklaşık ' + v + ' kar/dk hızla giden rakibi geçin',
      sprint: 'En az %85 doğrulukla ' + v + ' kar/dk hıza ulaşın', duvar: 'Duvarınızı, ' + v + ' kar/dk hızla yazan bilgisayardan önce yıkın', karisik: 'Beş oyunda toplam ' + v + ' puan toplayın'
    }[id];
  }
  // Yedekten birleştirme (menuler.js mergeUser çağırır)
  APP.mergeGames = function (target, src) {
    var a = fixGames(target), b = fixGames(src);
    Object.keys(b.scores).forEach(function (id) {
      var seen = {}, all = (a.scores[id] || []).concat(b.scores[id]);
      a.scores[id] = sortScores(id, all.filter(function (r) { var k = r.t + '|' + r.s; if (seen[k]) return false; seen[k] = 1; return true; }));
    });
    Object.keys(b.plays).forEach(function (id) { a.plays[id] = Math.max(a.plays[id] || 0, b.plays[id]); });
    Object.keys(b.badges).forEach(function (id) { a.badges[id] = Math.min(a.badges[id] || Infinity, b.badges[id]); });
    Object.keys(b.levels).forEach(function (k) {
      var x = a.levels[k] || (a.levels[k] = { cur: 0, done: {} }), y = b.levels[k];
      x.cur = Math.max(x.cur || 0, y.cur || 0);
      Object.keys(y.done || {}).forEach(function (n) { x.done[n] = Math.max(x.done[n] || 0, y.done[n]); });
    });
    Object.keys(b.piano.songs).forEach(function (id) {
      var x = a.piano.songs[id] || (a.piano.songs[id] = { st: 0, sp: 0, n: 0 }), y = b.piano.songs[id];
      ['st', 'sp', 'n'].forEach(function (k) { x[k] = Math.max(x[k], APP.num(y[k])); });
    });
    Object.keys(b.daily.days).forEach(function (d) { a.daily.days[d] = Math.max(a.daily.days[d] || 0, APP.num(b.daily.days[d])); });
    a.akv.harf = Math.max(APP.num(a.akv.harf), APP.num(b.akv.harf));
    a.words = Math.max(a.words, b.words); if (b.tempo.t > a.tempo.t) a.tempo = b.tempo;
    ['races', 'wins'].forEach(function (k) { a.net[k] = Math.max(a.net[k], b.net[k]); });
    ['n', 'wins'].forEach(function (k) { a.cup[k] = Math.max(a.cup[k], b.cup[k]); });
  };

  // ------------------------------------------------------------------ kelime seçimi
  function low(s) { return s.toLocaleLowerCase('tr'); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // O seviyeye (derse) kadar görülen harfler
  function levelLetters(n) {
    var f = APP.fam(APP.user().layout), seen = {};
    for (var i = 1; i <= n; i++) {
      var l = APP.lesson(f, i); if (!l) continue;
      low(l.l.join('')).split('').forEach(function (c) { if (/[a-zçğıöşü]/.test(c)) seen[c] = 1; });
    }
    return Object.keys(seen);
  }
  function tipSet() { return gdata().prefs.set === 'tip'; }
  function wholeSet() { return gdata().prefs.set !== 'ogrendigim'; } // ders sınırı yok: tüm harfler ya da tıp terimleri
  function letters() { return wholeSet() ? allLetters() : lessonChars(LV); }
  // n. seviye n. derstir: oyunlardaki harfler, işaretler ve kelimeler o dersin satırlarından gelir
  function lessonOf(n) { return APP.lesson(APP.fam(APP.user().layout), n); }
  function uniq(a) { var seen = {}; return a.filter(function (x) { if (!x || seen['_' + x]) return false; seen['_' + x] = 1; return true; }); }
  // Dersin kelimeleri sırasıyla; '7a7a7a…' gibi uzun diziler kısaltılır, 'jjj jjj jjj…' en çok iki kez yinelenir
  function lessonTokens(n) {
    var out = [];
    lessonOf(n).l.join(' ').split(/\s+/).forEach(function (w) {
      var m = /^(.{1,8}?)\1{2,}/.exec(w); if (m && w.length > 6) w = m[1].length < 3 ? m[1] + m[1] : m[1];
      var k = out.length; if (w && !(k > 1 && out[k - 1] === w && out[k - 2] === w)) out.push(w);
    });
    return out;
  }
  // Dersin harf ve işaretleri (küçük harf), derste ilk kez gelenler sonda
  function lessonChars(n) {
    var had = {}, all = uniq(low(lessonOf(n).l.join('')).replace(/\s/g, '').split(''));
    for (var i = 1; i < n; i++) { var l = lessonOf(i); if (l) low(l.l.join('')).split('').forEach(function (c) { had[c] = 1; }); }
    return all.filter(function (c) { return had[c]; }).concat(all.filter(function (c) { return !had[c]; }));
  }
  function freshChars(n) { var had = {}; for (var i = 1; i < n; i++) { var l = lessonOf(i); if (l) low(l.l.join('')).split('').forEach(function (c) { had[c] = 1; }); } return lessonChars(n).filter(function (c) { return !had[c]; }); }
  // Dersin kelimeleri derste yazıldığı gibi: büyük harf, noktalama, rakam ve kesme işaretiyle. Aynı kelimenin işaretli hali seçilir
  function lessonItems(n) {
    var by = {}, order = [];
    lessonTokens(n).forEach(function (w) { var k = low(w).replace(/^["'(]+|[,.;:!?"')]+$/g, '') || w; if (!by['_' + k]) order.push(k); if (!by['_' + k] || w.length > by['_' + k].length) by['_' + k] = w; });
    var a = order.map(function (k) { return by['_' + k]; });
    return a.length < 12 ? uniq(a.concat(lessonWords(n))) : a;
  }
  // İleri düzeyde bazı hedefler dersten iki kelimelik öbeklerdir (ağ oyunlarında yok)
  function pairs(n, max) {
    if (n <= 80) return [];
    if (wholeSet()) { var a = tipSet() ? [] : shuffle(buildWords(3, 7)), o = []; for (var i = 0; i + 1 < a.length && o.length < 20; i += 2) o.push(a[i] + ' ' + a[i + 1]); return o; }
    var t = lessonTokens(n); return uniq(t.map(function (w, i) { return i % 2 || !t[i + 1] || /[.!?]$/.test(w) ? '' : w + ' ' + t[i + 1]; })).filter(function (s) { return s.length <= max; });
  }
  // Hedefli oyunların torbası; "Tüm harfler" ve tıp terimlerinde büyük harf, noktalama ve sayılar seviyeye göre eklenir
  function dressed(list) { var b = bag(list); return wholeSet() ? function () { return dress(b()); } : b; }
  // Dersin birbirinden farklı kelimeleri; kelimenin başındaki ve sonundaki noktalama atılır
  function lessonWords(n, max) {
    var a = uniq(lessonTokens(n).map(function (w) { return /[a-zçğıöşü]/i.test(w) ? w.replace(/^["'(]+|[,.;:!?"')]+$/g, '') || w : w; }));
    var fit = a.filter(function (w) { return w.length <= (max || 14); }); if (fit.length > 2) a = fit;
    // Tek işaret ya da rakam öğreten derslerde kelime azdır: aynı karakterlerden kısa diziler eklenir
    if (a.length < 12) {
      var odd = lessonChars(n).filter(function (c) { return !/[a-zçğıöşü]/.test(c); }), abc = lessonChars(n).filter(function (c) { return /[a-zçğıöşü]/.test(c); });
      if (!odd.length) odd = freshChars(n); if (!odd.length) odd = abc; if (!abc.length) abc = odd;
      for (var i = 0; i < 60 && a.length < 16; i++) { var c = pick(odd), l = pick(abc); a = uniq(a.concat(pick([c + l, l + c, c + l + c, l + c + l, c + c + l]))); }
    }
    return a;
  }
  function allLetters() { return 'abcçdefgğhıijklmnoöprsştuüvyz'.split(''); }
  var KABA = /sik|göt|am[ıick]|piç|yar[ar]k|bok|döl|kak|çiş|mem|oç|mal|sıç|taş[aş]k|it$|öl/;
  // Henüz az harf öğrenilmişse, bilinen harflerden okunabilir heceler üretilir.
  function makeSyllables(letters, min, max, count) {
    var v = letters.filter(function (c) { return 'aeıioöuü'.indexOf(c) >= 0; });
    var c = letters.filter(function (x) { return 'aeıioöuü'.indexOf(x) < 0; });
    if (!v.length) v = letters; if (!c.length) c = letters;
    var out = [], seen = {};
    for (var i = 0; i < count * 8 && out.length < count; i++) {
      var len = min + Math.floor(Math.random() * (max - min + 1)), s = '', turn = Math.random() < 0.7;
      for (var j = 0; j < len; j++) { s += pick(turn ? c : v); turn = !turn; }
      if (!seen[s] && !KABA.test(s)) { seen[s] = 1; out.push(s); }
    }
    return out;
  }
  // Kelime havuzu: sık kelime ve sağlık dersleri + Türkçe metin dersleri (59-80)
  var POOL = null;
  function wordPool() {
    if (POOL) return POOL;
    var seen = {}, lines = [];
    (window.EK_DERSLER || []).forEach(function (d) { if (/^(sik|sag)/.test(d.id)) lines = lines.concat(d.l); });
    for (var i = 59; i <= 80; i++) { var l = window.DERSLER['q' + i]; if (l) lines = lines.concat(l.l); }
    POOL = [];
    lines.join(' ').split(/\s+/).forEach(function (w) {
      w = low(w.replace(/^[^A-Za-zÇĞİÖŞÜçğıöşü]+|[^A-Za-zÇĞİÖŞÜçğıöşü]+$/g, '').replace(/^Int/, 'int')); // Internet: 'ınternet' olmasın
      if (w.length < 2 || seen[w] || !/^[abcçdefgğhıijklmnoöprsştuüvyz]+$/.test(w) || !/[aeıioöuü]/.test(w)) return;
      seen[w] = 1; POOL.push(w);
    });
    return POOL;
  }
  function buildWords(min, max) {
    var list = tipSet() ? tipWords(min, max) : wholeSet() ? wordsFor(letters(), min, max) : lessonItems(LV);
    if (!mix || !mix.weak) return list;
    // Günlük görev: zayıf tuşların en yoğun olduğu kelimeler
    var w = weakLetters().keys, share = function (s) { return low(s).split('').filter(function (c) { return w.indexOf(c) >= 0; }).length / s.length; };
    return list.map(function (s) { return { s: s, p: share(s) + rnd(0, 0.12) }; }).sort(function (a, b) { return b.p - a.p; }).slice(0, Math.max(14, Math.min(60, Math.ceil(list.length / 2)))).map(function (o) { return o.s; });
  }
  // Tıp terimleri; istenen uzunlukta yeterince yoksa sınır genişletilir
  function tipWords(min, max) {
    var a; for (min = Math.min(min, 7), max = Math.max(max, 4); ; max++) { a = window.TIP.terimler.filter(function (w) { return w.length >= min && w.length <= max; }); if (a.length >= 30 || max > 24) return a; }
  }
  function wordsFor(known, min, max) {
    var allowed = {}; known.forEach(function (c) { allowed[c] = 1; });
    var seen = {}, list = [];
    wordPool().forEach(function (w) {
      w = low(w);
      if (w.length < min || w.length > max || seen[w] || !/^[a-zçğıöşü]+$/.test(w)) return;
      if (!w.split('').every(function (c) { return allowed[c]; })) return;
      seen[w] = 1; list.push(w);
    });
    if (list.length < 30) list = list.concat(makeSyllables(known, Math.min(min, 4), Math.min(max, 4), 30 - list.length).filter(function (w) { return !seen[w]; }));
    return list;
  }
  // Aynı kelime art arda gelmesin diye karıştırılmış torba
  function bag(list) { var b = []; return function () { if (!b.length) b = shuffle(list); return b.pop(); }; }
  function weakLetters() {
    var u = APP.user(), known = letters(), keys = APP.weakKeys(u, 6), measured = true;
    keys = keys.filter(function (k) { return known.indexOf(k) >= 0 && window.KLAVYE.keysFor(u.layout, k); }).slice(0, 6);
    if (!keys.length) { // hiç veri yoksa: dersin yeni harfleri
      measured = false;
      keys = (wholeSet() ? shuffle(known) : known).slice(-4);
    }
    return { keys: keys, measured: measured };
  }
  // Metin yazılan oyunlardaki (yarış, sprint, duvar) vuruşlar uzun vadeli tuş takibine de işlenir.
  function record(exp, ok, dt) {
    if (exp === ' ') return;
    APP.recordStat(APP.user(), exp, ok, dt);
  }

  // ------------------------------------------------------------------ çizim yardımcıları
  var cv, ctx, view = 1;
  var FONT = '"Segoe UI", "DejaVu Sans", Verdana, Tahoma, sans-serif';
  function fitCanvas() {
    if (!cv) return;
    var scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale')) || 1;
    view = Math.min(3, Math.max(1, scale * (window.devicePixelRatio || 1)));
    cv.width = Math.round(W * view); cv.height = Math.round(H * view);
  }
  function grad(y0, y1, stops) { var g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function text(s, x, y, size, color, align, bold) {
    ctx.font = (bold ? 'bold ' : '') + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }
  // Bütün görüntüler grafik.js içinde
  var HD = APP.HD;
  function sky() { HD.sky(); }
  function inkOnSky() { return '#ffffff'; } // gökyüzünün üstü iki temada da koyu

  // Patlama parçaları (grafik.js) ve uçan puan yazıları
  var fx = [], calm = false;
  function burst(x, y, color, kind) { HD.burst(x, y, color, kind); }
  function floatText(s, x, y, color) { fx.push({ x: Math.max(30, Math.min(W - 30, x)), y: Math.max(16, y), vx: 0, vy: calm ? 0 : -34, life: 0.9, max: 0.9, color: color, s: s }); }
  function stepFx(dt) { fx = fx.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0; }); HD.step(dt); APP.DUVAR.step(dt); }
  function drawFx() {
    APP.DUVAR.drawFx();
    HD.drawParts();
    fx.forEach(function (p) { HD.floatLabel(p.s, p.x, p.y, p.life / p.max, p.color); });
  }

  // ------------------------------------------------------------------ oyun durumu
  var TESTS = {}; // sonradan eklenen rozetlerin koşulları
  var G = null; // geçerli oyun
  var LV = 1;   // oynanan seviye (1-99)
  function by(a, b, c, d) { return at(LV, a, b, c, d); }
  function byInt(a, b, c, d) { return Math.round(by(a, b, c, d)); }
  function avgLen(list) { return list.reduce(function (a, w) { return a + w.length; }, 0) / (list.length || 1); }
  // Oyun rahat başlar, sona doğru hızlanır; son iki canda biraz soluk aldırır
  function ramp(done, goal) { return (0.9 + 0.27 * Math.min(1, G.mixed ? G.t / (G.limit || 30) : done / goal)) * (G.g && G.g.lives && !G.mixed && G.lives <= 2 ? 0.85 : 1); }
  function winIf(done, goal) { if (!G.mixed && done >= goal && G.state === 'run') { G.win = true; endGame(); } }
  function addScore(n, x, y) { G.score = Math.max(0, G.score + n); if (x != null) floatText((n > 0 ? '+' : '') + n, x, y, n > 0 ? '#0d6b12' : '#b00000'); }
  function comboMult() { return Math.min(3, 1 + Math.floor(G.combo / 5) * 0.5); }
  function good() { G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); }
  function bad() { G.errs++; G.combo = 0; APP.SND.err(); var a = $('#game-area'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); }
  function loseLife(x, y) {
    G.combo = 0; APP.SND.err();
    if (G.mixed) { addScore(-20, x, y); return; }
    G.lives--; floatText('♥ −1', x, y, '#b00000');
    if (G.lives <= 0) endGame();
  }

  // Kelime taşıyan hedefler (düşen kelimeler, balonlar) için ortak yazma mantığı
  function Targets() { this.items = []; this.cur = null; }
  Targets.prototype.first = function () { // en acil hedef
    return this.items.slice().sort(function (a, b) { return a.left() - b.left(); })[0] || null;
  };
  Targets.prototype.key = function (ch, done) {
    var it = this.cur;
    if (!it) {
      it = this.items.filter(function (x) { return x.w[0] === ch; }).sort(function (a, b) { return a.left() - b.left(); })[0];
      if (!it) { bad(); return; }
      this.cur = it;
    } else if (it.w[it.n] !== ch) { bad(); return; }
    it.n++; G.hits++; APP.SND.key();
    if (it.n >= it.w.length) { this.drop(it); good(); if (it.w.length > 1) G.words++; done(it); }
  };
  Targets.prototype.back = function () { if (this.cur) { this.cur.n = 0; this.cur = null; } };
  Targets.prototype.drop = function (it) { this.items.splice(this.items.indexOf(it), 1); if (this.cur === it) this.cur = null; };
  Targets.prototype.hint = function () { var it = this.cur || this.first(); return it ? it.w[it.n] : null; };
  Targets.prototype.typed = function () { return this.cur ? [this.cur.w.slice(0, this.cur.n), this.cur.w.slice(this.cur.n)] : ['', '']; };
  // Ekrandaki kelimelerle aynı harfle başlamayan bir kelime bulmaya çalışır
  function distinct(next, items) {
    var w; for (var i = 0; i < 12; i++) { w = next(); if (!items.some(function (x) { return x.w[0] === w[0]; })) return w; }
    return items.some(function (x) { return x.w === w; }) ? null : w;
  }
  function freeX(w, items, busy, width) {
    for (var i = 0; i < 16; i++) {
      var x = rnd(8, (width || W) - w - 8);
      if (!items.some(function (o) { return busy(o) && x < o.x + o.width + 12 && x + w + 12 > o.x; })) return x;
    }
    return null;
  }

  // Düşen kelime ve balon çizimleri: tek kişilik oyunlar ve ağ yarışı ortak kullanır
  var TILE = 21, BALLOONS = [['#ff9d92', '#cc140b'], ['#9cccff', '#0b4fc4'], ['#a6f09e', '#129b1b'], ['#ffe58a', '#e79a12'], ['#dcb6ff', '#7a3bb8']];
  function balloonR(w) { return Math.max(22, w.length * 6.2 + 12); }
  function drawGround() { HD.ground(); }
  function drawTile(it, cur) { HD.tile(it, cur, TILE); }
  function drawClouds() { HD.clouds(); }
  function drawBalloon(it, cur, t) { return HD.balloon(it, cur, t); } // balonun orta noktasını (x) verir

  var MAKE = {};

  // ---------------------------------------------- 1) Düşen kelimeler
  MAKE.dusen = function () {
    var T = new Targets(), list = buildWords(byInt(2, 3, 3, 4), byInt(3, 6, 8, 11)), next = dressed(list.concat(pairs(LV, 17))), wait = 0, bricks = [], doneN = 0, S = TILE, goal = GOAL.dusen(LV);
    var rate = rateOf(LV), v0 = (H - 30) / stayFor(LV, gapFor(avgLen(list), rate)); // iki kelime arası, kelimenin boyuna göredir
    function floor() { return GROUND - bricks.length * (S + 2); }
    return {
      lives: 5, space: true,
      update: function (dt) {
        wait -= dt;
        if ((wait <= 0 || !T.items.length) && T.items.length < 9) {
          var w = distinct(next, T.items), x = w && freeX(w.length * S, T.items, function (o) { return o.y < 34; });
          if (w && x != null) {
            T.items.push({ w: w, n: 0, x: x, y: 0, width: w.length * S, left: function () { return floor() - this.y; } });
            wait = gapFor(w.length, rate) / ramp(doneN, goal);
          } else wait = 0.25;
        }
        var v = v0 * ramp(doneN, goal) * (G.mixed ? 1.2 : 1);
        T.items.slice().forEach(function (it) {
          it.y += v * dt;
          if (it.y + S >= floor() && G.state === 'run') {
            T.drop(it); if (!G.mixed) bricks.push(it); loseLife(it.x + it.width / 2, floor() - 20);
          }
        });
      },
      key: function (ch) {
        T.key(ch, function (it) {
          addScore(Math.round(it.w.length * 10 * comboMult()), it.x + it.width / 2, it.y);
          burst(it.x + it.width / 2, it.y + S / 2, '#45c13d'); APP.SND.pop();
          doneN++; winIf(doneN, goal);
        });
      },
      back: function () { T.back(); }, hint: function () { return T.hint(); }, typed: function () { return T.typed(); },
      info: function () { return doneN + (G.mixed ? '' : ' / ' + goal) + ' kelime'; },
      draw: function () {
        sky();
        drawGround();
        bricks.forEach(function (b, i) { var y = GROUND - (i + 1) * (S + 2) + 1; b.w.split('').forEach(function (c, j) { HD.keycap(c, b.x + j * S, y, S - 0.6, 'miss'); }); });
        ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(180,0,0,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, floor()); ctx.lineTo(W, floor()); ctx.stroke(); ctx.setLineDash([]);
        T.items.forEach(function (it) {
          drawTile(it, it === T.cur);
        });
      }
    };
  };

  // ---------------------------------------------- 4) Balon patlat
  function shortOnes(a, max) { var b = a.filter(function (w) { return w.length <= max; }); return b.length > 3 ? b : a; }
  MAKE.balon = function () {
    var T = new Targets(), wait = 0, popped = 0, t = 0, goal = GOAL.balon(LV);
    var list = wholeSet() ? (LV <= 20 ? letters() : buildWords(byInt(1, 2, 3, 3), byInt(2, 4, 6, 8))) : (LV <= 20 ? letters() : []).concat(shortOnes(buildWords(), LV <= 20 ? 5 : 12)), next = LV > 20 ? dressed(list) : bag(list);
    var rate = rateOf(LV), v0 = (H + 20) / (stayFor(LV, gapFor(avgLen(list), rate)) * 0.9);
    return {
      lives: 5,
      update: function (dt) {
        t += dt; wait -= dt;
        if ((wait <= 0 || !T.items.length) && T.items.length < 10) {
          var w = distinct(next, T.items), r = w && balloonR(w), x = w && freeX(r * 2, T.items, function (o) { return o.y > H - 70; });
          if (w && x != null) {
            var heart = !G.mixed && G.lives < 5 && Math.random() < 0.12;
            T.items.push({ w: w, n: 0, x: x, y: H - r, r: r, width: r * 2, heart: heart, c: heart ? ['#ffb3c8', '#d81b60'] : pick(BALLOONS), ph: rnd(0, 6), left: function () { return this.y; } });
            wait = gapFor(w.length, rate) / ramp(popped, goal);
          } else wait = 0.25;
        }
        var v = v0 * ramp(popped, goal);
        T.items.slice().forEach(function (it) {
          it.y -= v * dt;
          if (it.y + it.r < 0 && G.state === 'run') { T.drop(it); loseLife(it.x + it.r, 24); }
        });
      },
      key: function (ch) {
        T.key(ch, function (it) {
          popped++; APP.SND.pop(); burst(it.x + it.r, it.y, it.c[1], 'balon');
          addScore(Math.round((it.w.length * 10 + 5) * comboMult()), it.x + it.r, it.y);
          if (it.heart) { G.lives = Math.min(5, G.lives + 1); floatText('♥ +1', it.x + it.r, it.y - 18, '#d81b60'); }
          winIf(popped, goal);
        });
      },
      back: function () { T.back(); }, hint: function () { return T.hint(); }, typed: function () { return T.typed(); },
      info: function () { return popped + (G.mixed ? '' : ' / ' + goal) + ' balon'; },
      draw: function () {
        sky();
        drawClouds();
        T.items.forEach(function (it) {
          drawBalloon(it, it === T.cur, t);
        });
      }
    };
  };

  // ---------------------------------------------- 3) Harf avı
  var AV = { gold: 10, plain: 5 }; // karışık oyunda ve günlük görevde harf puanı; öteki oyunlarla dengeli olsun
  MAKE.av = function () {
    var weak = weakLetters(), items = [], wait = 0, stat = {}, golds = 0, caught = 0, lastCh = '', goal = GOAL.av(LV);
    // Orta düzeyden itibaren büyük harfler ve işaretler, ileri düzeyde rakamlar da düşer
    var caps = LV <= 58 ? [] : wholeSet() ? allLetters().map(function (c) { return c.toLocaleUpperCase('tr'); }).concat([',', '.', '?', '!']) : uniq(lessonOf(LV).l.join('').split('')).filter(function (c) { return /[A-ZÇĞİÖŞÜ]/.test(c); });
    var hunt = huntWait(LV), v0 = H / Math.max(3.4, Math.min(9, 2 + hunt * by(5, 3.6, 3, 2.6)));
    var plain = letters().concat(caps, LV > 80 ? '0123456789'.split('') : []).filter(function (c) { return weak.keys.indexOf(c) < 0; });
    weak.keys.forEach(function (k) { stat[k] = { hit: 0, miss: 0 }; });
    function urgent() { return items.slice().sort(function (a, b) { return b.y - a.y; })[0]; }
    return {
      how: G.mixed ? 'Düşen harflere basın. Altın harf ' + AV.gold + ', diğerleri ' + AV.plain + ' puan. Yanlış tuş 5 puan götürür.' : '',
      limit: 60, weak: weak, stat: stat, won: function () { return caught >= goal; }, golds: function () { return golds; },
      update: function (dt) {
        wait -= dt;
        if ((wait <= 0 || !items.length) && items.length < 12) {
          var gold = !plain.length || Math.random() < 0.45, src = gold ? weak.keys : plain, ch;
          for (var i = 0; i < 6; i++) { ch = pick(src); if (ch !== lastCh) break; }
          lastCh = ch;
          var s = gold ? 38 : 28, x = freeX(s, items, function (o) { return o.y < 44; });
          if (x != null) { items.push({ ch: ch, gold: gold, x: x, y: 0, s: s, width: s, v: v0 * rnd(0.85, 1.15) }); wait = hunt / ramp(G.t, 60); }
        }
        items.slice().forEach(function (it) {
          it.y += it.v * dt;
          if (it.y > H) { items.splice(items.indexOf(it), 1); G.combo = 0; if (it.gold) stat[it.ch].miss++; if (G.mixed && it.gold) addScore(-5, it.x + it.s / 2, H - 20); }
        });
      },
      key: function (ch) {
        var it = items.filter(function (x) { return x.ch === ch; }).sort(function (a, b) { return b.y - a.y; })[0];
        if (!it) { bad(); addScore(-5, W / 2, H - 30); return; }
        items.splice(items.indexOf(it), 1); G.hits++; caught++; good();
        if (it.gold) { stat[ch].hit++; golds++; }
        addScore(Math.round((G.mixed ? it.gold ? AV.gold : AV.plain : it.gold ? 50 : 10) * comboMult()), it.x + it.s / 2, it.y); burst(it.x + it.s / 2, it.y + it.s / 2, it.gold ? '#ffc531' : '#dfe9ff', it.gold ? 'altin' : ''); APP.SND.key(); if (it.gold) APP.SND.pop();
      },
      hint: function () { var it = urgent(); return it ? it.ch : null; },
      info: function () { return caught + (G.mixed ? '' : ' / ' + goal) + ' harf, ' + golds + ' altın'; },
      draw: function () {
        HD.night();
        text((weak.measured ? 'Zorlandığınız harfler: ' : 'Bu dersin harfleri: ') + weak.keys.join('  '), 10, 14, 12, '#dbe7ff', 'left', true);
        items.forEach(HD.fallingKey);
      }
    };
  };

  // Akan metin: yarış ve sprint için ortak
  // fixed: herkesin aynı metni yazdığı ağ yarışında hazır metin
  function Stream(min, max, fixed) {
    var next = fixed ? null : tipSet() ? bag(tipPhrases(max)) : wholeSet() || mix && mix.weak ? bag(buildWords(min, max)) : inOrder(lessonTokens(LV)); this.s = fixed || ''; this.i = 0; this.ok = 0; this.lastT = 0; this.wrong = false;
    this.fill = function () { while (next && this.s.length - this.i < 90) this.s += (this.s ? ' ' : '') + (wholeSet() && !tipSet() ? dress(next()) : next()); };
    this.fill();
  }
  // Metin oyunlarında kısa düzeylerde tek tek terimler, sonra tıp cümleleri de gelir
  function tipPhrases(max) { return LV <= 30 ? tipWords(3, max) : window.TIP.cumleler.concat(shuffle(tipWords(3, max)).slice(0, 30)); }
  // Dersin metni, rastgele bir kelimesinden başlayarak sırayla
  function inOrder(list) { var i = Math.floor(Math.random() * list.length); return function () { return list[i++ % list.length]; }; }
  // Tüm harfler ve tıp terimlerinde: orta düzeyden itibaren büyük harf ve noktalama, ileri düzeyde ayrıca sayılar
  function dress(w) {
    if (LV > 80 && !tipSet() && Math.random() < by(0, 0, 0.08, 0.15)) return String(Math.floor(rnd(10, 2000)));
    if (LV > 58 && Math.random() < by(0, 0.2, 0.4, 0.5)) w = w[0].toLocaleUpperCase('tr') + w.slice(1);
    if (LV > 58 && Math.random() < by(0, 0.12, 0.3, 0.45)) w += pick(LV > 80 ? [',', '.', ';', ':', '?', '!'] : [',', '.', ',', '.', '?']);
    return w;
  }
  // Ağ yarışında herkesin aynı anda göreceği kelimeler ya da balonlar. İlk satır hız (piksel/sn),
  // sonraki her satır "kelime an yer": an saniyenin onda biri, yer soldan piksel
  function targetList(kind, n, count, players, width) {
    LV = n; var fall = kind === 'dusen', list = fall || LV > 20 ? buildWords(byInt(2, 3, 3, 4), byInt(3, 6, 8, 9)) : letters().concat(wholeSet() ? [] : shortOnes(buildWords(), 5));
    if (!fall) { var short = list.filter(function (w) { return w.length < 10; }); if (short.length > 3) list = short; }
    var next = fall || LV > 20 ? dressed(list) : bag(list), v = fall ? by(17, 22, 27, 34) : by(24, 28, 33, 40), gap = Math.max(0.6, avgLen(list) * 60 / (netRate(LV) * 0.85) / players);
    var out = [], t = 0, stay = H / v;
    for (var i = 0; i < 4000 && out.length < count; i++) {
      var on = out.filter(function (o) { return t - o.t < stay; }), w = on.length < 12 && distinct(next, on), size = w && (fall ? w.length * TILE : balloonR(w) * 2);
      var x = w && freeX(size, on, function (o) { return (t - o.t) * v < (fall ? 34 : 90); }, width);
      if (w && x != null) { out.push({ w: w, t: t, x: x, width: size }); t += out.length < 5 ? 0.5 : gap; } else t += 0.3;
    }
    return [v].concat(out.map(function (o) { return o.w + ' ' + Math.round(o.t * 10) + ' ' + Math.round(o.x); })).join('\n');
  }
  function streamText(n, len) { // ağ yarışı metni: n. seviyeye göre yaklaşık len karakter
    LV = n; var st = new Stream(byInt(2, 3, 3, 3), byInt(4, 7, 9, 13)), s = st.s;
    while (s.length < len) s += ' ' + new Stream(byInt(2, 3, 3, 3), byInt(4, 7, 9, 13)).s;
    var cut = s.indexOf(' ', len); return cut < 0 ? s : s.slice(0, cut);
  }
  Stream.prototype.key = function (ch) {
    var exp = this.s[this.i], t = performance.now(), dt = this.lastT ? t - this.lastT : 0; this.lastT = t;
    var ok = ch === exp; if (!this.wrong || ok) record(exp, ok && !this.wrong, dt); // aynı harfte tekrarlanan yanlışlar bir kez sayılır
    if (!ok) { this.wrong = true; bad(); return false; }
    this.wrong = false; this.i++; this.ok++; G.hits++; good();
    if (exp === ' ') { G.words++; }
    APP.SND.key(); this.fill(); return true;
  };
  Stream.prototype.draw = function (y, size) {
    var bx = 40, bw = W - 80; HD.panel(bx, y - size, bw, size * 2);
    ctx.save(); rr(bx + 2, y - size, bw - 4, size * 2, 8); ctx.clip();
    HD.textLine(this.s, this.i, this.wrong, 230, y, size, 20, 80, 'Consolas, "Cascadia Mono", "Courier New", monospace');
    ctx.restore();
  };
  Stream.prototype.typed = function () {
    var a = this.s.lastIndexOf(' ', this.i - 1) + 1, b = this.s.indexOf(' ', this.i); if (b < 0) b = this.s.length;
    return [this.s.slice(a, this.i), this.s.slice(this.i, b)];
  };

  function car(x, y, body, name, dist, label, lane) { HD.car(x, y, body, name, dist, label, lane); }
  function road(scroll) { HD.road(scroll); }

  // ---------------------------------------------- 2) Araba yarışı
  MAKE.yaris = function () {
    var st = new Stream(byInt(2, 3, 3, 3), byInt(4, 7, 9, 13)), K = 0.9, v = 0, pos = 0, scroll = 0;
    var rate = GOAL.yaris(LV), rival = 0, rec = best(gdata(), 'yaris'), ghost = 0; // rakip hızı: kar/dk
    // Her doğru karakter toplam 2 metre yol kazandırır (hız sönümü K ile)
    return {
      limit: 60, waitKey: true, score: function () { return Math.round(pos); }, stream: st,
      won: function () { return pos > rival; }, rival: function () { return Math.round(rival); },
      update: function (dt) {
        var f = Math.exp(-K * dt); pos += v / K * (1 - f); v *= f;
        rival += rate / 60 * 2 * dt * (1 + 0.25 * Math.sin(G.t * 0.7));
        ghost += rec / 60 * dt; scroll += (v * 6 + 0) * dt;
      },
      key: function (ch) { if (st.key(ch)) v += 2 * K; else v *= 0.55; },
      hint: function () { return st.s[st.i]; }, typed: function () { return st.typed(); },
      info: function () { var d = Math.round(pos - rival); return d >= 0 ? d + ' m öndesiniz' : -d + ' m geridesiniz'; },
      draw: function () {
        road(scroll);
        var lanes = rec ? 3 : 2, lh = (H - 146) / lanes;
        for (var l = 1; l < lanes; l++) for (var dx = -(scroll % 60); dx < W; dx += 60) ctx.fillRect(dx, 144 + lh * l, 32, 2.6);
        var me = 420;
        car(me + (rival - pos) * 6, 145 + lh * 0.5, ['#9cccff', '#0b4fc4'], 'Rakip', rival, null, lh);
        car(me, 145 + lh * 1.5, ['#ff9d92', '#cc140b'], 'Siz', pos, null, lh);
        if (rec) car(me + (ghost - pos) * 6, 145 + lh * 2.5, ['#ffe58a', '#e79a12'], 'Rekorunuz', ghost, null, lh);
        st.draw(44, 24);
      }
    };
  };

  // ---------------------------------------------- 5) 1 dakika sprint
  MAKE.sprint = function () {
    var st = new Stream(byInt(2, 3, 3, 3), byInt(4, 8, 10, 14)), rec = best(gdata(), 'sprint');
    function speed() { return G.t > 0 ? st.ok / G.t * 60 : 0; }
    return {
      limit: 60, waitKey: true, score: function () { return Math.round(st.ok / G.limit * 60); }, stream: st,
      won: function () { return this.score() >= GOAL.sprint(LV) && acc() >= 85; },
      update: function () {},
      key: function (ch) { st.key(ch); },
      hint: function () { return st.s[st.i]; }, typed: function () { return st.typed(); },
      info: function () { return G.t > 3 ? Math.round(speed()) + ' kar/dk' : '— kar/dk'; },
      draw: function () {
        HD.stadium(); st.draw(44, 28);
        var goal = GOAL.sprint(LV), max = Math.max(goal * 1.25, rec * 1.15, st.ok * 1.1), x0 = 60, xw = W - 110, X = function (n) { return x0 + xw * n / max; };
        var fin = rec * (G.t / G.limit), sp = G.state === 'run' ? Math.min(1, speed() / 120 + 0.35) : 0, wave = calm ? 0.8 : 1;
        if (st.moved !== st.ok) { st.moved = st.ok; st.movedT = G.t; } // yazma durunca koşucu da durur
        var going = G.state === 'run' && G.t - st.movedT < 0.8;
        st.pos = calm || st.pos == null ? st.ok : st.pos + (st.ok - st.pos) * 0.16;
        for (var m = max > 300 ? 100 : max > 120 ? 50 : 25, k = m; k < max; k += m) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(X(k), 182, 1.2, 94); text(String(k), X(k), 289, 12, 'rgba(255,255,255,.95)', 'center', true); }
        for (var r = 0; r < 12; r++) for (var q = 0; q < 2; q++) { ctx.fillStyle = (r + q) % 2 ? '#15181d' : '#fff'; ctx.fillRect(X(goal) + q * 5 - 5, 182 + r * 7.9, 5, 7.9); } // bitiş çizgisi: hedef
        HD.pill('Hedef ' + goal, X(goal), 172, 12, '#fff', 'center', '#34d399');
        if (rec) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(X(rec) - 1, 182, 2.4, 44); HD.pill('Rekor ' + rec, X(rec), Math.abs(rec - goal) * xw / max < 90 ? 152 : 172, 12, '#ffe58a', 'center', '#ffd24a'); HD.runner(X(fin), 219, 0.95, ['#ffe58a', '#e79a12'], fin * 0.75, G.state === 'run' ? 1 : 0.12, true); }
        HD.runner(X(st.pos), 269, 1.32, ['#ff6a5c', '#cc140b'], st.pos * 0.75 * wave, going ? Math.max(0.55, sp) : 0.12);
        HD.pill(st.ok + ' karakter', 12, 108, 13, '#fff', 'left');
        if (rec) HD.pill(st.ok >= fin ? 'Rekor temponuzun ' + Math.round(st.ok - fin) + ' karakter önündesiniz' : 'Rekor temponuzun ' + Math.round(fin - st.ok) + ' karakter gerisindesiniz', W - 12, 108, 13, st.ok >= fin ? '#a7f3d0' : '#fecaca', 'right');
      }
    };
  };

  // ---------------------------------------------- 6) Duvar yık
  // Her tuğlasında bir harf olan duvar: cümleler yan yana örülür, doğru yazılan her harfte o harfin tuğlası düşer.
  // Bilgisayara karşı oyun ve ağ yarışı (agyaris.js) aynı duvarı kullanır.
  var lately = []; // son duvarlardaki cümleler hemen yinelenmesin
  // Dersin satırlarından duvara sığan cümleler: uzun cümleler, sonda tek kelime kalmasın diye yakın boylarda parçalara bölünür
  function phrases(n, most) {
    var out = [], sent = [], size = function (a) { return a.join(' ').length; };
    var flush = function () {
      var goal = size(sent) / Math.ceil(size(sent) / most), cur = [];
      sent.forEach(function (w) {
        if (cur.length && (size(cur) + 1 + w.length > most || size(cur) + w.length / 2 > goal)) { out.push(cur.join(' ')); cur = []; }
        cur.push(w);
      });
      if (cur.length) out.push(cur.join(' ')); sent = [];
    };
    lessonTokens(n).forEach(function (w) { sent.push(w); if (/[a-zçğıöşü0-9][.!?;:]$/i.test(w)) flush(); });
    flush(); return uniq(out);
  }
  // n. dersin kelimeleriyle, zayıf tuşların en yoğun olduğu cümleler; toplam yaklaşık bricks harf
  function wallTexts(n, bricks) {
    LV = n;
    var known = {}, weak = {}, out = [], total = 0, most = n > 58 ? 40 : byInt(16, 26, 26, 26), all = wholeSet(), fresh = all ? [] : freshChars(n);
    (all ? allLetters() : levelLetters(n)).forEach(function (c) { known[c] = 1; }); weakLetters().keys.forEach(function (c) { weak[c] = 1; });
    var share = function (s) { var a = low(s).replace(/ /g, '').split(''); return a.filter(function (c) { return weak[c]; }).length / a.length; };
    var ranked = function (list) { return list.map(function (s) { return { s: s, p: share(s) + rnd(0, 0.1) - (lately.indexOf(s) >= 0 ? 0.5 : 0) }; }).sort(function (a, b) { return b.p - a.p; }).map(function (o) { return o.s; }); };
    var add = function (list, upto, strict) {
      list.forEach(function (s) {
        if (total > upto - 6 || out.length > 15 || out.indexOf(s) >= 0 || total + s.length > upto + 12) return;
        if (strict && out.some(function (x) { return x[0] === s[0]; })) return; // ilk harfler farklı olsun ki hangi cümlenin seçildiği belli olsun
        out.push(s); total += s.length;
      });
    };
    // Hazır cümleler: tüm harfler seçiliyse hepsi, değilse yalnızca dersin yeni harfini içeren ve bilinen harflerle yazılanlar
    var bank = ranked((tipSet() ? window.TIP.cumleler : window.CUMLELER).filter(function (s) {
      return s.length <= Math.max(most, tipSet() ? 50 : 30) && s.split('').every(function (c) { return c === ' ' || known[c]; }) && (all || fresh.some(function (c) { return s.indexOf(c) >= 0; }));
    }));
    if (!all) { var own = ranked(phrases(n, most)), part = bank.length ? bricks * 0.6 : bricks; add(own, part, true); add(own, part); }
    add(bank, bricks, true); add(bank, bricks); if (own) add(own, bricks);
    var next = bag(buildWords(2, 6)); // yetmezse dersin kelimelerinden kısa diziler
    for (var i = 0; i < 80 && total < bricks - 6 && out.length < 16; i++) { var s = next(); while (s.length < Math.min(most, bricks / 9)) s += ' ' + next(); add([s], bricks); }
    lately = lately.concat(out).slice(-60);
    return shuffle(out);
  }
  function Wall(texts) {
    this.texts = texts; this.prog = texts.map(function () { return 0; }); this.cur = -1; this.done = 0; this.lastT = 0; this.wrong = false;
    this.len = texts.reduce(function (a, s) { return a + s.length; }, 0); this.left = this.len; // left: ayakta kalan tuğla
  }
  // Cümle, sıradaki harfi yazılınca seçilir ve bitene ya da Backspace'e kadar seçili kalır; yıkılan tuğla geri gelmez.
  // word(i, k, n): i. cümlenin k. harfinde n harflik bir kelime bitti
  Wall.prototype.key = function (ch, word) {
    var i = this.cur, t = performance.now(), dt = this.lastT ? t - this.lastT : 0, self = this; this.lastT = t;
    if (i < 0) { i = this.texts.findIndex(function (s, j) { return s[self.prog[j]] === ch; }); dt = 0; if (i < 0) { bad(); return false; } }
    var s = this.texts[i], k = this.prog[i], ok = s[k] === ch;
    if (!this.wrong || ok) record(s[k], ok && !this.wrong, dt); // aynı harfte tekrarlanan yanlışlar bir kez sayılır
    if (!ok) { this.wrong = true; bad(); return false; }
    this.wrong = false; this.cur = i; this.hit(i); G.hits++; APP.SND.key();
    var end = k + 1 === s.length; if (end) this.release();
    if (end || ch === ' ') { var n = ch === ' ' ? k - s.lastIndexOf(' ', k - 1) - 1 : k - s.lastIndexOf(' '); good(); G.words++; if (word) word(i, k, n); }
    return true;
  };
  Wall.prototype.hit = function (i) { this.prog[i]++; this.done++; this.left--; };
  Wall.prototype.release = function () { this.cur = -1; this.wrong = false; };
  Wall.prototype.at = function () { var self = this; return this.cur >= 0 ? this.cur : this.texts.findIndex(function (s, i) { return self.prog[i] < s.length; }); };
  Wall.prototype.typed = function () { // yazılan kelime
    if (this.cur < 0) return ['', ''];
    var s = this.texts[this.cur], k = this.prog[this.cur], a = s.lastIndexOf(' ', k - 1) + 1, b = s.indexOf(' ', k); if (k && s[k - 1] === ' ') a = k;
    return [s.slice(a, k), b === k ? '␣' : s.slice(k, b < 0 ? s.length : b)];
  };
  Wall.prototype.hint = function () { var i = this.at(); return i < 0 ? null : this.texts[i][this.prog[i]]; };
  // Duvarın görüntüsü ve yıkılma efektleri duvar.js içinde
  var DV = APP.DUVAR;
  function wallRate(n) { return Math.round(rateOf(n, 'duvar') * 0.85); } // rakibin hızı: kelimeyi arayıp bulma payı düşülmüş
  var MY = [12, 28, 580, 248], HIS = [622, 28, 310, 248]; // duvarların yeri: x, y, genişlik, yükseklik

  MAKE.duvar = function () {
    var texts = wallTexts(LV, Math.round(Math.max(byInt(48, 85, 105, 130), Math.min(150, wallRate(LV) * by(0.5, 0.65, 0.75, 0.85))))), me = new Wall(texts), pc = new Wall(texts), order = shuffle(texts.map(function (s, i) { return i; }));
    var A = DV.build(texts, MY[0], MY[1], MY[2], MY[3]), B = DV.build(texts, HIS[0], HIS[1], HIS[2], HIS[3]), part = 0, delay = 1.5, end = 0, endT = 0;
    function over() { end = 1.3; endT = G.t; } // son tuğlalar da yere düşsün, sonra sonuç gösterilsin
    return {
      space: true, margin: function () { return pc.left / pc.len; }, pcLeft: function () { return pc.left; }, left: function () { return me.left; },
      update: function (dt) {
        if (end) { G.t = endT; if ((end -= dt) <= 0) endGame(); return; }
        if ((delay -= dt) > 0) return; // siz ilk cümleyi okurken bilgisayar da bekler
        part += wallRate(LV) / 60 * dt * (1 + 0.25 * Math.sin(G.t * 0.7));
        while (part >= 1 && pc.left) { part--; pc.hit(order[0]); if (pc.prog[order[0]] >= texts[order[0]].length) order.shift(); if (!pc.left) over(); }
      },
      key: function (ch) {
        if (end) return;
        me.key(ch, function (i, k, n) { var q = A.cells[i][k]; addScore(Math.round(n * 10 * comboMult()), q.x + q.w / 2, q.y + q.seg.dy); });
        if (!me.left) { addScore(pc.left * 5); G.win = true; over(); }
      },
      back: function () { me.release(); }, hint: function () { return me.hint(); }, typed: function () { return me.typed(); },
      info: function () { return me.left + ' tuğla, rakip ' + pc.left; },
      draw: function () {
        DV.scene();
        text('Sizin duvarınız: ' + me.left + ' tuğla', MY[0], 12, 13, inkOnSky(), 'left', true); text('Bilgisayar: ' + pc.left + ' tuğla', HIS[0], 12, 13, inkOnSky(), 'left', true);
        DV.draw(A, me.prog, me.cur, true);
        DV.draw(B, pc.prog, -1);
      }
    };
  };

  // ------------------------------------------------------------------ oyun akışı
  var raf = 0, last = 0, mix = null, kbLayout = '', hl = [];
  function active() { return $('#screen-games').classList.contains('active'); }
  function view1(id) { ['games-menu', 'game-levels', 'net-lobby', 'game-play'].forEach(function (x) { $('#' + x).classList.toggle('hidden', x !== id); }); }

  function newRound(id, opts) {
    fx = []; HD.reset(); HD.use(ctx, view, calm); DV.reset(); DV.use(ctx, view, calm);
    G = { id: id, mixed: !!(opts && opts.mixed), t: 0, score: 0, combo: 0, maxCombo: 0, words: 0, hits: 0, errs: 0, lives: 0, state: 'count', count: 3, keyMs: 0, keyN: 0, hitT: 0 };
    G.goal = GOAL[id](LV); G.g = MAKE[id](); // MAKE içinde G okunabilir
    G.lives = G.g.lives || 0;
    G.limit = G.mixed ? mix.limit || 30 : (G.g.limit || 0);
    $('#game-title').textContent = (G.mixed ? (mix.title || 'Karışık oyun') + ' ' + (mix.i + 1) + '/' + mix.order.length + ': ' : '') + GAMES[id].name + ' • ' + levelName(LV);
    $('#game-over').classList.add('hidden'); $('#game-pause').classList.add('hidden');
    $('#game-how').textContent = G.g.how || GAMES[id].how;
    paintHud(); draw();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    focusGame();
  }
  function setCalm() { calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function play(id, n) {
    syncTempo(); picked = id; LV = n || curLevel(id); myLv(id).cur = LV;
    var s = APP.session(); if (s && s.state === 'running') APP.pause();
    view1('game-play'); fitCanvas(); buildKeyboard();
    setCalm();
    G = null;
    if (id === 'karisik') { mix = { order: shuffle(MIX), i: 0, sum: { score: 0, words: 0, hits: 0, errs: 0, maxCombo: 0, t: 0 }, parts: [] }; newRound(mix.order[0], { mixed: true }); }
    else { mix = null; newRound(id); }
  }
  function loop(t) {
    raf = 0; if (!G || !active()) return;
    var dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;
    if (G.state === 'run') APP.playTick(dt);
    if (!G.net && APP.modalOpen() && (G.state === 'run' || G.state === 'count')) pauseGame();
    if (G.net) { G.g.tick(); stepFx(dt); }
    else if (G.state === 'count') {
      G.count -= dt / (G.mixed ? 0.8 : 0.7);
      if (G.count <= 0) G.state = G.g.waitKey ? 'wait' : 'run';
    } else if (G.state === 'run') {
      G.t += dt; G.g.update(dt); stepFx(dt);
      if (G.state === 'run' && G.limit && G.t >= G.limit) { G.t = G.limit; endGame(); }
    }
    if (!G) return;
    paintHud(); draw();
    if (G.state === 'over' && !G.endAt) G.endAt = t;
    if (G.state !== 'over' || (G.g.after && t - G.endAt < 2500)) raf = requestAnimationFrame(loop); // after: yarış bitince de parçalar yere düşsün
  }
  function draw() {
    DV.use(ctx, view, calm); HD.use(ctx, view, calm); ctx.setTransform(view, 0, 0, view, 0, 0); ctx.clearRect(0, 0, W, H);
    G.g.draw(); drawFx();
    if (G.state === 'count' || G.state === 'wait') {
      if (G.state === 'wait') HD.pill('Hazır: yazmaya başlayınca süre işler', W / 2, 108, 16, '#fff', 'center', '#34d399');
      else HD.countdown(G.g.title || GAMES[G.id].name, G.count, G.net ? '' : mix && mix.goal || 'Hedef: ' + goalText(mix ? 'karisik' : G.id, LV), G.g.how || GAMES[G.id].how);
    }
  }
  function curScore() { return G.g.score && !G.mixed ? G.g.score() : mixScore(); }
  // Karışık oyunda yarış ve sprint de puana çevrilir: doğru karakter başına 8 puan
  function mixScore() { return G.g.stream ? G.g.stream.ok * 8 : G.score; }
  function acc() { var n = G.hits + G.errs; return n ? Math.round(G.hits / n * 1000) / 10 : 0; }
  function paintHud() {
    // tur bitince puan toplama eklenmiş olur; oyun bitince çarpanlı son puan gösterilir
    $('#game-score').textContent = (G.final != null ? G.final : mix ? mix.sum.score + (G.state === 'over' ? 0 : mixScore()) : curScore()) + ' ' + (G.g.unit || GAMES[mix ? 'karisik' : G.id].unit);
    var set = function (id, v) { var e = $(id); if (e.textContent !== v) e.textContent = v; };
    set('#gs-time', G.limit ? APP.fmtTime(Math.ceil(G.limit - G.t)) : APP.fmtTime(G.t));
    set('#gs-time-l', G.limit ? 'Kalan süre' : 'Süre');
    var lives = G.g.lives && !G.mixed; $('#gs-lives-row').classList.toggle('hidden', !lives);
    if (lives) { set('#gs-lives', '♥♥♥♥♥'.slice(0, G.lives) + '♡♡♡♡♡'.slice(0, Math.max(0, 5 - G.lives))); }
    set('#gs-combo', G.combo + (!G.g.stream && !G.net && comboMult() > 1 ? '  (x' + String(comboMult()).replace('.', ',') + ')' : ''));
    set('#gs-acc', G.hits + G.errs ? '%' + String(acc()).replace('.', ',') : '—');
    set('#gs-info', G.g.info());
    var ty = G.g.typed ? G.g.typed() : ['', ''], hintOn = gdata().prefs.hint, ch = (G.state === 'run' || G.state === 'wait') ? G.g.hint() : null;
    var h = '<b>' + esc(ty[0]) + '</b>' + esc(ty[1]); var el = $('#game-typed'); if (el._h !== h) { el._h = h; el.innerHTML = h; }
    paintHint(hintOn ? ch : null);
  }
  function buildKeyboard() {
    var u = APP.user(); APP.renderKeyboard($('#game-keyboard'), u.layout);
    $('.game-kb').style.cssText = $('.kb-area').style.cssText; // ana ekranda seçilen klavye rengi
    kbLayout = u.layout; hl = []; paintHint._ch = undefined;
  }
  function paintHint(ch) {
    if (paintHint._ch === ch) return; paintHint._ch = ch;
    hl.forEach(function (e) { e.classList.remove('hl'); }); hl = [];
    var info = ch ? window.KLAVYE.keysFor(kbLayout, ch) : null;
    if (info) info.keys.forEach(function (k) { $$('#game-keyboard .key[data-id="' + k + '"]').forEach(function (e) { e.classList.add('hl'); hl.push(e); }); });
    $('#game-finger').textContent = info ? (ch === ' ' ? 'Boşluk' : ch) + ': ' + (ch === ' ' ? 'başparmak' : info.fingers.map(function (f) { return FINGER[f]; }).join(' + ')) : '';
  }
  function pressAnim(ch, wrong) {
    var info = window.KLAVYE.keysFor(kbLayout, ch); if (!info) return;
    $$('#game-keyboard .key[data-id="' + info.keys[0] + '"]').forEach(function (e) { var c = wrong ? 'wrong' : 'press'; e.classList.add(c); setTimeout(function () { e.classList.remove(c); }, wrong ? 260 : 110); });
  }
  var OLCU = { dusen: 0.88, balon: 0.88, zombi: 0.88, uzay: 0.92, yaris: 1, sprint: 1, duvar: 1, akvaryum: 1, kosu: 1 }; // hız ölçülen oyunlar; kelime içi hız, düz yazıdan biraz yüksektir
  function inWord() { return !!(G.g.stream || G.g.space && G.id === 'duvar' || G.g.typed && G.g.typed()[0]); }
  function typeKey(ch) {
    if (!G) return;
    if (G.state === 'wait') { if (ch === ' ') return; G.state = 'run'; }
    if (G.state !== 'run') return;
    if (ch === ' ' && !G.g.stream && !G.g.space) return;
    var e0 = G.errs, h0 = G.hits, on = inWord(), t = performance.now(); G.g.key(ch); pressAnim(ch, G.errs > e0);
    if (G.hits > h0) { if (on && G.hitT) { G.keyMs += Math.min(2500, t - G.hitT); G.keyN++; } G.hitT = t; } // iki doğru vuruş arası: hız ölçümü
  }
  function pauseGame() {
    if (!G || G.net || (G.state !== 'run' && G.state !== 'count' && G.state !== 'wait')) return; // ağ yarışı duraklatılamaz
    G.prev = G.state; G.state = 'pause'; $('#game-pause').classList.remove('hidden');
  }
  function resumeGame() {
    if (!G || G.state !== 'pause') return;
    G.state = G.prev; if (G.g.stream) G.g.stream.lastT = 0;
    $('#game-pause').classList.add('hidden'); focusGame();
  }
  function endGame() {
    if (G.state === 'over') return;
    G.state = 'over'; G.endAt = performance.now(); if (!mix) APP.playSave();
    var olcu = OLCU[G.id]; if (olcu && G.keyN >= 25) G.cpm = G.keyN * 60000 / G.keyMs * olcu;
    if (mix) {
      var s = mix.sum, sc = mixScore();
      s.score += sc; s.words += G.words; s.hits += G.hits; s.errs += G.errs; s.t += G.t; s.maxCombo = Math.max(s.maxCombo, G.maxCombo);
      mix.parts.push({ id: G.id, s: sc });
      if (++mix.i < mix.order.length) { setTimeout(nextMix, 900); return; }
      G.hits = s.hits; G.errs = s.errs; G.words = s.words; G.maxCombo = s.maxCombo; G.t = s.t;
    }
    finish();
  }
  // Oyuncu bu sırada menüye dönmüşse (mix = null) yeni tur başlatılmaz
  var nextMix = function () { if (mix && G && G.state === 'over' && active() && mix.i < mix.order.length) { newRound(mix.order[mix.i], { mixed: true }); if (!document.hasFocus()) pauseGame(); } };

  function finish() {
    if (mix && mix.done) { mix.done(); return; }
    var g = gdata(), id = mix ? 'karisik' : G.id, D = GAMES[id], old = best(g, id), mult = G.g.stream || mix ? 1 : Math.round(multOf(LV) * ZORLUK[g.prefs.zorluk].puan * 10) / 10;
    var score = mix ? mix.sum.score : curScore(), met = mix ? score >= GOAL.karisik(LV) : G.g.won ? G.g.won() : !!G.win;
    if (G.win) score += G.lives * 20;
    score = G.final = Math.round(score * mult);
    var played = G.hits + G.errs > 0, isRec = played && score > old, fresh = [], stars = 0, L = myLv(id), n = LV, before = L.done[n] || 0;
    if (played && met) {
      var extra = !mix && G.g.extra ? G.g.extra() : G.g.lives && !mix ? G.lives >= 4 : id === 'yaris' ? score >= G.g.rival() * 1.2 : id === 'av' ? G.g.golds() >= GOAL.av(n) / 2 : id === 'duvar' ? G.g.margin() >= 0.2 : score >= GOAL[id](n) * 1.2 * mult;
      stars = 1 + (acc() >= 95 ? 1 : 0) + (extra ? 1 : 0);
      L.done[n] = Math.max(before, stars); if (n < LAST) L.cur = n + 1;
    }
    if (played) {
      var rec = { s: score, t: Date.now(), n: n, set: g.prefs.set, acc: acc(), sec: Math.round(G.t), w: G.words, kb: APP.fam(APP.user().layout), z: g.prefs.zorluk }; if (id === 'karisik') rec.p = 2;
      g.scores[id] = sortScores(id, (g.scores[id] || []).concat([rec]));
      g.plays[id] = (g.plays[id] || 0) + 1; g.words += G.words;
      fresh = award(g, id, score);
    }
    APP.save();
    G.passed = stars > 0;
    var rows = [['Hedef', (stars ? '✓ ' : '✗ ') + goalText(id, n)],
      ['Puan', '<b>' + score + '</b> ' + D.unit + (mult !== 1 ? ' <small>(seviye ve zorluk katsayısı x' + String(mult).replace('.', ',') + ')</small>' : '') + ' &nbsp; ' + (isRec ? '<b class="rec">Yeni rekor!</b>' + (old ? ' <small>önceki ' + old + '</small>' : '') : '<small>rekorunuz ' + Math.max(old, score) + '</small>')],
      ['Doğruluk', '%' + String(acc()).replace('.', ',') + ' &nbsp; <small>en uzun seri ' + G.maxCombo + (G.words ? ', yazılan kelime ' + G.words : '') + '</small>']];
    if (id === 'yaris') rows.push(['Yarış', G.g.won() ? 'Birinci oldunuz, rakip ' + G.g.rival() + ' m' : 'Rakip kazandı: ' + G.g.rival() + ' m']);
    if (id === 'duvar') rows.push(['Duvar', G.win ? 'Önce siz yıktınız, bilgisayarın ' + G.g.pcLeft() + ' tuğlası kaldı' : 'Bilgisayar önce yıktı, sizin ' + G.g.left() + ' tuğlanız kaldı']);
    if (id === 'av') rows.push([G.g.weak.measured ? 'Zorlandığınız harfler' : 'Altın harfler', G.g.weak.keys.map(function (k) { var s = G.g.stat[k]; return '<span class="chip">' + esc(k) + ' ' + s.hit + '/' + (s.hit + s.miss) + '</span>'; }).join(' ')]);
    if (!mix && G.g.rows) rows = rows.concat(G.g.rows());
    if (mix) rows.push(['Turlar', mix.parts.map(function (p) { return '<span class="chip">' + esc(GAMES[p.id].name) + ' ' + p.s + '</span>'; }).join(' ')]);
    if (stars && stars < 3) rows.push(['Yıldız', '<small>Her yıldız ayrı kazanılır: seviyeyi geçmek, en az %95 doğruluk, ' + (!mix && G.g.extraText ? G.g.extraText : G.g.lives && !mix ? 'en çok 1 can kaybı' : id === 'av' ? 'hedefin yarısı kadar altın harf' : id === 'yaris' ? 'rakibe %20 fark' : id === 'duvar' ? 'rakibin en az %20 bloğu ayakta' : 'hedefin %20 üstü') + '.</small>']);
    $('#game-over-title').innerHTML = !played ? 'Hiç tuşa basılmadı, sonuç kaydedilmedi' : levelName(n) + (stars ? ' geçildi! <span class="stars">' + starText(stars) + '</span>' : ' geçilemedi, tekrar deneyin');
    $('#game-over-rows').innerHTML = rowsHtml(rows, fresh);
    var next = G.passed && n < LAST; $('#game-next').classList.toggle('hidden', !next);
    $('#game-next').textContent = 'Seviye ' + (n + 1) + '’e geç (Enter)'; $('#game-again').textContent = 'Tekrar oyna' + (next ? '' : ' (Enter)');
    $('#game-over').classList.remove('hidden');
    if (played) { adapt(id, stars); rows.push(['Tempo', tempoText(id, n)]); $('#game-over-rows').innerHTML = rowsHtml(rows, fresh); APP.save(); }
    paintHint(null);
    if (stars && !before) APP.celebrate('Seviye ' + n + ' geçildi!'); else if (isRec && old) APP.celebrate('Yeni rekor!'); else APP.SND.done(played);
  }
  // Oyun sonu ayarı: ölçülen hız güncellenir, bu oyun üç yıldızda biraz hızlanır, kaybedince yavaşlar
  function adapt(id, stars) {
    var T = gdata().tempo, old = T.kat[id] || 1; if (G.cpm) { T.v = blend(T.v, G.cpm); T.t = Date.now(); }
    T.kat[id] = Math.round(Math.max(0.6, Math.min(1.5, old * [0.9, 1.01, 1.04, 1.08][stars])) * 1000) / 1000;
  }
  function tempoText(id, n) {
    var g = gdata(), v = g.tempo.v;
    return ZORLUK[g.prefs.zorluk].name + (v ? ' &nbsp; <small>ölçülen hızınız ' + Math.round(v) + ' kar/dk, bu seviyenin yeni temposu ' + rateOf(n, id) + ' kar/dk</small>' : '');
  }
  function rowsHtml(rows, fresh) {
    return rows.map(function (r) { return '<div class="go-row"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>'; }).join('') +
      (fresh.length ? '<div class="go-badges">Yeni rozet: ' + fresh.map(function (b) { return '<span class="medal on">' + BADGES[b][0] + '</span> ' + BADGES[b][1]; }).join(' &nbsp; ') + '</div>' : '');
  }
  function starText(k) { return '★★★'.slice(0, k) + '☆☆☆'.slice(0, 3 - k); }
  function award(g, id, score) {
    var out = [], clean = (id === 'yaris' || id === 'sprint') && G.g.stream && G.errs === 0 && G.hits >= 60;
    var tests = {
      ilk: true, kelime50: g.words >= 50, kelime500: g.words >= 500, seri20: G.maxCombo >= 20 && !G.g.stream && !mix,
      hatasiz: clean, hiz100: id === 'sprint' && score >= 100, hiz200: id === 'sprint' && score >= 200,
      birinci: id === 'yaris' && G.g.won(), avci: id === 'av' && G.g.golds() >= 25,
      hepsi: ORDER.every(function (x) { return g.plays[x]; }),
      seviye10: Object.keys(g.levels).reduce(function (a, k) { return a + Object.keys(g.levels[k].done).length; }, 0) >= 10,
      kupa: g.cup.wins > 0,
      ag: id === 'ag' && !G.g.coop && G.g.won()
    };
    Object.keys(TESTS).forEach(function (b) { tests[b] = TESTS[b](g, id, score, G); });
    Object.keys(BADGES).forEach(function (b) { if (tests[b] && !g.badges[b]) { g.badges[b] = Date.now(); out.push(b); } });
    return out;
  }

  // ------------------------------------------------------------------ oyun menüsü
  function openMenu() {
    APP.playSave();
    var s = APP.session(); if (s && s.state === 'running') APP.pause();
    G = null; mix = null; fx = [];
    APP.show('screen-games'); view1('games-menu'); renderMenu();
    var f = $('#games-grid .gcard'); if (f) f.focus({ preventScroll: true });
  }
  APP.openGames = openMenu;
  // Ağ yarışı (agyaris.js) oyun ekranını, klavyeyi ve çizimleri buradan kullanır
  APP.KIT = {
    W: W, H: H, Wall: Wall, wallTexts: wallTexts, ink: inkOnSky, MY: MY, HIS: HIS, Stream: Stream, streamText: streamText, targetList: targetList, Targets: Targets, TILE: TILE, GROUND: GROUND, balloonR: balloonR, BALLOONS: BALLOONS, drawTile: drawTile, drawBalloon: drawBalloon, drawGround: drawGround, drawClouds: drawClouds,
    burst: burst, floatText: floatText, rr: rr, car: car, road: road, sky: sky, text: text, gdata: gdata, reached: function () { return reachedLesson(APP.user()); }, levelName: levelName, acc: acc,
    lessonWords: lessonWords, allLetters: allLetters, wordsFor: wordsFor, // piyano.js
    view: view1, close: function () { G = null; },
    ctx: function () { return ctx; },
    // Yeni oyunlar (yenioyunlar.js), günlük görev (gunluk.js) buradan eklenir
    add: function (id, D) {
      GAMES[id] = { name: D.name, unit: 'puan', desc: D.desc, how: D.how, note: D.note }; GOAL[id] = D.goal; GOALTEXT[id] = D.goalText; MAKE[id] = D.make;
      ORDER.splice(ORDER.length - 1, 0, id); // karışık oyun sonda kalsın
    },
    badge: function (id, info, test) { BADGES[id] = info; TESTS[id] = test; },
    games: GAMES, badges: BADGES, order: ORDER, cur: function () { return G; }, lv: function () { return LV; }, setLv: function (n) { LV = n; }, view1x: function () { return view; }, calm: function () { return calm; },
    at: at, by: by, byInt: byInt, rateOf: rateOf, netRate: netRate, gapFor: gapFor, stayFor: stayFor, countFor: countFor, pairs: pairs, dressed: dressed, phrases: phrases, lessonText: function (n) { return lessonOf(n) ? lessonOf(n).l.join(' ') : ''; }, avgLen: avgLen, ramp: ramp, winIf: winIf, endGame: function () { endGame(); }, addScore: addScore, comboMult: comboMult, good: good, bad: bad, loseLife: loseLife, record: record,
    low: low, rnd: rnd, pick: pick, shuffle: shuffle, bag: bag, uniq: uniq, distinct: distinct, buildWords: buildWords, letters: letters, levelLetters: levelLetters, wholeSet: wholeSet, tipSet: tipSet, weak: weakLetters, award: award, starText: starText,
    // Art arda oyunlar: m = { order, limit, title, goal, weak, done, again }
    mix: function (m, n) {
      LV = n; syncTempo(); var s = APP.session(); if (s && s.state === 'running') APP.pause();
      APP.show('screen-games'); view1('game-play'); fitCanvas(); buildKeyboard(); setCalm(); G = null;
      mix = Object.assign({ i: 0, sum: { score: 0, words: 0, hits: 0, errs: 0, maxCombo: 0, t: 0 }, parts: [] }, m); newRound(mix.order[0], { mixed: true }); return mix;
    },
    mixNow: function () { return mix; },
    // Bitiş kutusu: satırlar [başlık, içerik]
    showOver: function (title, rows, fresh, again) {
      $('#game-over-title').textContent = title; $('#game-over-rows').innerHTML = rowsHtml(rows, fresh); $('#game-next').classList.add('hidden'); $('#game-again').textContent = again; $('#game-over').classList.remove('hidden'); paintHint(null);
    },
    openMenu: openMenu,
    start: function (game, title) { // game: { stream, tick, key, draw, ... }
      var s = APP.session(); if (s && s.state === 'running') APP.pause();
      mix = null; fx = []; HD.reset(); APP.show('screen-games'); view1('game-play'); fitCanvas(); buildKeyboard(); setCalm();
      G = { id: 'ag', net: true, t: 0, score: 0, combo: 0, maxCombo: 0, words: 0, hits: 0, errs: 0, lives: 0, limit: 0, state: 'count', count: 5, keyMs: 0, keyN: 0, hitT: 0, g: game };
      $('#game-title').textContent = title; $('#game-how').textContent = game.how || GAMES.ag.how;
      $('#game-over').classList.add('hidden'); $('#game-pause').classList.add('hidden');
      paintHud(); draw(); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
      focusGame(); return G;
    },
    // cup: bilgisayara karşı turnuvada 1 tur bitti, 2 turnuva bitti; ağ yarışı sayılmaz
    finished: function (won, cup) { // istatistik ve rozetler
      var g = gdata(); APP.playSave(); if (cup) { if (cup > 1) { g.cup.n++; if (won) g.cup.wins++; } } else if (!G.g.coop) { g.net.races++; if (won) g.net.wins++; } // birlikte oynanan oyunlar yarış sayılmaz
      g.words += G.words;
      var fresh = award(g, cup ? 'kupa' : 'ag', 0); APP.save(); return fresh.map(function (b) { return BADGES[b][1]; });
    }
  };
  function leave() { APP.playSave(); APP.renderAll(); G = null; mix = null; APP.show('screen-main'); APP.focusInput(); }
  function renderMenu() {
    var g = gdata();
    $('#games-user').textContent = APP.user().name;
    $('#games-grid').innerHTML = ORDER.map(function (id) {
      var D = GAMES[id], b = best(g, id);
      return '<button class="gcard" title="' + esc(D.desc) + '" data-game="' + id + '">' + (D.pic === false ? '<span class="gico"><svg><use href="#' + D.icon + '"/></svg></span>' : '<img class="gpic" src="img/oyun_' + id + '.jpg" alt="">') + '<span class="gtxt"><b>' + D.name + '</b><span>' + D.desc + '</span><em>Seviye ' + curLevel(id) + ' <span class="stars">★</span> ' + starsOf(id) + (b ? '<br>Rekor ' + b : '') + '</em></span></button>';
    }).join('');
    $$('#games-grid .gcard').forEach(function (b) { b.addEventListener('click', function () { APP.audio(); openLevels(b.getAttribute('data-game')); }); });
    $$('input[name=gset]').forEach(function (r) { r.checked = r.value === g.prefs.set; });
    $('#g-hint').checked = g.prefs.hint; paintZor();
    var n = Object.keys(BADGES).filter(function (b) { return g.badges[b]; }).length;
    $('#badge-count').textContent = n + ' / ' + Object.keys(BADGES).length;
    if (APP.GUNLUK) APP.GUNLUK.paint();
  }
  function badgesDialog() {
    var g = gdata(), body = document.createElement('div'); body.className = 'badges';
    body.innerHTML = Object.keys(BADGES).map(function (b) {
      return '<div class="badge' + (g.badges[b] ? ' on' : '') + '" title="' + esc(BADGES[b][2]) + '"><span class="medal' + (g.badges[b] ? ' on' : '') + '">' + BADGES[b][0] + '</span><span>' + BADGES[b][1] + '<small>' + esc(BADGES[b][2]) + '</small></span></div>';
    }).join('');
    APP.modal({ title: 'Rozetler', wide: true, body: body, focus: false, buttons: [{ label: '✓ Tamam', cls: 'primary' }] });
  }
  // Seviye seçme ekranı: 99 seviyenin hepsi bir arada
  var picked = null;
  function openLevels(id) {
    APP.playSave(); G = null; mix = null; picked = id; APP.show('screen-games'); view1('game-levels');
    syncTempo(); var L = myLv(id), cur = curLevel(id);
    $('#levels-title').textContent = GAMES[id].name; $('#levels-user').textContent = '★ ' + starsOf(id) + ' / ' + LAST * 3;
    $('#levels').innerHTML = Object.keys(APP.LEVELS).map(function (k) {
      var K = APP.LEVELS[k], h = '', done = 0;
      for (var n = K.from; n <= K.to; n++) {
        var st = L.done[n] || 0; if (st) done++;
        h += '<button class="lvl' + (st ? ' done' : '') + (n === cur ? ' cur' : '') + '" data-n="' + n + '" aria-label="Seviye ' + n + '"><b>' + n + '</b><i>' + (st ? starText(st) : '') + '</i></button>';
      }
      return '<h4>' + K.name + ' <small>seviye ' + K.from + '–' + K.to + ' • ' + done + ' geçildi</small></h4><div class="lvls">' + h + '</div>';
    }).join('');
    $$('#levels .lvl').forEach(function (b) {
      var n = +b.getAttribute('data-n');
      b.addEventListener('click', function () { APP.audio(); play(id, n); });
      b.addEventListener('mouseenter', function () { showLevel(n); }); b.addEventListener('focus', function () { showLevel(n); });
    });
    showLevel(cur); var c = $('#levels .cur'); if (c) c.focus({ preventScroll: true });
  }
  var shown = 1;
  function paintZor() { var z = gdata().prefs.zorluk; $$('[data-zor]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-zor') === z); b.setAttribute('aria-pressed', b.getAttribute('data-zor') === z); }); }
  function showLevel(n) {
    shown = n; paintZor(); var fresh = freshChars(n), words = lessonItems(n), note = GAMES[picked].note ? GAMES[picked].note : tipSet() ? 'Tıp terimleri' : wholeSet() ? 'Tüm harflerden karışık kelimeler' + (n > 80 ? ', büyük harf, noktalama ve sayılar' : n > 58 ? ', büyük harf ve noktalama' : '') : (fresh.length ? 'Yeni: ' + fresh.join(' ') + ' • ' : '') + 'Ders ' + n + ': ' + words.slice(-9).join(' · ');
    $('#level-info').innerHTML = '<b>' + levelName(n) + '</b> &nbsp; <small>' + esc(note.length > 95 ? note.slice(0, 94) + '…' : note) + '</small><br>Hedef: ' + esc(goalText(picked, n)) + ' <small>• tempo ' + rateOf(n, picked) + ' kar/dk' + (gdata().tempo.v ? ' (hızınız ' + Math.round(gdata().tempo.v) + ')' : '') + '</small>';
  }
  function scoresDialog() {
    var who = 'ben', id = (mix ? 'karisik' : G && G.id) || 'dusen', body = document.createElement('div');
    function rowsOf() {
      if (who === 'ben') return (gdata().scores[id] || []).map(function (r) { return { n: APP.user().name, r: r }; });
      var all = []; APP.db().users.forEach(function (u) { var s = fixGames(u).scores[id]; if (s && s[0]) all.push({ n: u.name, r: s[0] }); });
      return all.sort(function (a, b) { return b.r.s - a.r.s; });
    }
    function draw() {
      var R = rowsOf();
      body.innerHTML = '<div class="tabs">' + ORDER.map(function (x) { return '<button class="tab' + (x === id ? ' active' : '') + '" data-g="' + x + '">' + GAMES[x].name + '</button>'; }).join('') + '</div>' +
        '<div class="gwho"><label><input type="radio" name="gwho" value="ben"' + (who === 'ben' ? ' checked' : '') + '> Benim en iyi 10 skorum</label><label><input type="radio" name="gwho" value="hepsi"' + (who === 'hepsi' ? ' checked' : '') + '> Bu bilgisayardaki herkes</label></div>' +
        (R.length ? '<div class="scroll"><table class="tbl"><tr><th>Sıra</th><th>Kullanıcı</th><th>Skor</th><th>Doğruluk</th><th>Seviye</th><th>Kelimeler</th><th>Klavye</th><th>Tarih</th></tr>' + R.map(function (x, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + esc(x.n) + '</td><td><b>' + x.r.s + '</b> ' + GAMES[id].unit + '</td><td>%' + String(x.r.acc).replace('.', ',') + '</td><td>' + (x.r.n || ESKI[x.r.lv] || '—') + '</td><td>' + (SETS[x.r.set] || '—') + '</td><td>' + String(x.r.kb || '').toUpperCase() + '</td><td>' + APP.fmtDate(x.r.t) + '</td></tr>';
        }).join('') + '</table></div>' : '<p>Bu oyunda henüz skor yok.</p>');
      $$('.tab', body).forEach(function (b) { b.addEventListener('click', function () { id = b.getAttribute('data-g'); draw(); }); });
      $$('input[name=gwho]', body).forEach(function (r) { r.addEventListener('change', function () { who = r.value; draw(); }); });
    }
    draw();
    APP.modal({ title: 'Skor tablosu', wide: true, body: body, focus: false, buttons: [{ label: '✓ Tamam', cls: 'primary' }], onClose: function () { if (G) focusGame(); } });
  }

  // ------------------------------------------------------------------ klavye girişi
  function focusGame() { var t = $('#game-input'); if (document.activeElement !== t) t.focus({ preventScroll: true }); }
  function bindInput() {
    var ta = $('#game-input'), composing = false;
    function flush() { var v = ta.value; ta.value = ''; for (var i = 0; i < v.length; i++) if (v[i] !== '\n' && v[i] !== '\t') typeKey(v[i]); }
    ta.addEventListener('compositionstart', function () { composing = true; });
    ta.addEventListener('compositionend', function () { composing = false; flush(); });
    ta.addEventListener('input', function () { if (!composing) flush(); });
    ['paste', 'drop'].forEach(function (n) { ta.addEventListener(n, function (e) { e.preventDefault(); }); });
    document.addEventListener('keydown', function (e) {
      if (!active() || APP.modalOpen() || e.defaultPrevented) return; // pencereyi kapatan Esc oyuna geçmesin
      if (e.getModifierState) $('#game-caps').classList.toggle('hidden', !e.getModifierState('CapsLock'));
      if (!G) {
        if (e.key === 'Escape') { e.preventDefault(); goBack(); }
        var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -20, ArrowDown: 20 }[e.key], on = document.activeElement;
        if (step && on && on.classList.contains('lvl')) { e.preventDefault(); var to = $('#levels .lvl[data-n="' + (+on.getAttribute('data-n') + step) + '"]'); if (to) to.focus(); }
        return;
      }
      if (G.net && (e.key === 'Escape' || (e.key === 'Enter' && G.state === 'over'))) { e.preventDefault(); if (e.key === 'Escape') APP.NET.esc(); else APP.NET.toRoom(); return; }
      var onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON';
      if (e.key === 'Escape') { e.preventDefault(); if (G.state === 'pause') resumeGame(); else if (G.state === 'over' && !(mix && mix.i < mix.order.length)) toLevels(); else pauseGame(); return; }
      if (G.state === 'over' || G.state === 'pause') {
        // bitişten hemen sonraki tuşlar yanlışlıkla yeni oyun başlatmasın
        if (e.key === 'Enter' && !onBtn) { e.preventDefault(); if (G.state === 'pause') resumeGame(); else if (performance.now() - G.endAt > 700) { if (G.passed && LV < LAST) nextLevel(); else again(); } }
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); if (G.g.back && G.state === 'run') G.g.back(); return; }
      if (e.repeat && e.key.length === 1) { e.preventDefault(); return; } // basılı tutulan tuş hata saymasın
      focusGame();
    });
    document.addEventListener('keyup', function (e) { if (active() && e.getModifierState) $('#game-caps').classList.toggle('hidden', !e.getModifierState('CapsLock')); });
    window.addEventListener('blur', pauseGame);
    document.addEventListener('visibilitychange', function () { if (document.hidden) pauseGame(); });
    $('#game-area').addEventListener('mousedown', function (e) { if (!e.target.closest('button')) setTimeout(focusGame, 0); });
  }
  function toLevels() { if (mix && mix.again) openMenu(); else openLevels(mix ? 'karisik' : G.id); }
  function replay() { if (mix && mix.again) mix.again(); else play(mix ? 'karisik' : G.id, LV); }
  function again() { if (mix && mix.i < mix.order.length && G.state === 'over') return; replay(); }
  function nextLevel() { play(mix ? 'karisik' : G.id, Math.min(LAST, LV + 1)); }
  function goBack() { // oyundan seviyelere, seviyelerden menüye, menüden ana ekrana
    if (APP.NET && APP.NET.back()) return;
    if (G) toLevels(); else if ($('#games-menu').classList.contains('hidden')) openMenu(); else leave();
  }

  document.addEventListener('DOMContentLoaded', function () {
    cv = $('#game-canvas'); ctx = cv.getContext('2d');
    bindInput();
    $('#games-back').addEventListener('click', goBack);
    $('#games-scores').addEventListener('click', scoresDialog); $('#badges-open').addEventListener('click', badgesDialog);
    $('#game-resume').addEventListener('click', resumeGame);
    $('#game-restart').addEventListener('click', replay);
    $('#game-quit').addEventListener('click', goBack);
    $('#game-again').addEventListener('click', again); $('#game-next').addEventListener('click', nextLevel);
    $('#game-menu').addEventListener('click', goBack);
    $$('input[name=gset]').forEach(function (r) { r.addEventListener('change', function () { gdata().prefs.set = r.value; APP.save(); }); });
    $$('[data-zor]').forEach(function (b) { b.addEventListener('click', function () { gdata().prefs.zorluk = b.getAttribute('data-zor'); APP.save(); paintZor(); if (!$('#game-levels').classList.contains('hidden')) showLevel(shown); }); });
    $('#g-hint').addEventListener('change', function (e) { gdata().prefs.hint = e.target.checked; APP.save(); });
    window.addEventListener('resize', function () { if (!active()) return; fitCanvas(); if (G) draw(); });
  });
  APP.gameState = function () { return G; };
})();
