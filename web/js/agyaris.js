// 10 Parmak — Ağda yarış: aynı yerel ağdaki 2-4 bilgisayar aynı metni yazarak (araba yarışı), aynı duvarı yıkarak
// ya da aynı kelimeleri, balonları ve acil servis hastalarını kapışarak yarışır. Zombi savunmasında takım olurlar.
// Turnuvada (meta.cup) birkaç yarış arka arkaya oynanır, sıralama puanları toplanır.
// Bilgisayarlar arası bağlantıyı ag_yardimcisi.ps1 kurar ("10 Parmak.cmd" başlatır); bu dosya
// yalnızca kendi bilgisayarındaki yardımcıyla (127.0.0.1) konuşur. İnternet gerekmez.
// İnternette oynarken (R.net) aynı eşitleme yardımcı yerine internet.js üzerinden oyun sunucusuyla yapılır.
// Yarışı kuran sayfa "meta" bilgisini (durum, metin, başlangıç anı, sonuç) yazar; her oyuncu kendi durumunu gönderir.
(function () {
  'use strict';
  var APP = window.APP, $ = APP.$, $$ = APP.$$, esc = APP.esc, K = APP.KIT;
  var MAX = 4;
  var COLORS = [['#ff9d92', '#cc140b'], ['#9cccff', '#0b4fc4'], ['#a6f09e', '#129b1b'], ['#ffe58a', '#e79a12']];
  var KINDS = { yaris: 'Araba yarışı', duvar: 'Duvar yık', dusen: 'Düşen kelimeler', balon: 'Balon patlat', acil: 'Acil servis', zombi: 'Zombi savunması', piyano: 'Piyano düellosu', birlikte: 'Birlikte çalma' };
  var CUP = ['yaris', 'dusen', 'duvar', 'balon', 'acil'], CUPPTS = [10, 6, 4, 2], CUPWAIT = 14000; // turnuva: oyun sırası, sıralama puanları, turlar arası bekleme (ms)
  var COUNTS = { 120: 20, 240: 35, 420: 55 }; // kapışılan kelime ya da balon sayısı
  var VER = 4; // bu sürümün ağ dili: 2 kapışma oyunları (2.0), 3 ağda piyano (2.2), 4 acil servis, zombi ve turnuva (2.3); 1.9 ve öncesi göndermez
  var NAMES = { 2: '2.0', 3: '2.2', 4: '2.3' };
  function piano(g) { return g === 'piyano' || g === 'birlikte'; } // piyanoag.js
  function scene(g) { return APP.YENI[g] || null; } // acil servis ve zombi (yenioyunlar.js)
  function coop(g) { return !!(scene(g) && scene(g).coop); }
  function catching(g) { return g === 'dusen' || g === 'balon' || !!scene(g); }
  function needs(m) { return m.cup || scene(m.g) ? 4 : piano(m.g) ? 3 : catching(m.g) ? 2 : 0; } // oyunun istediği en düşük oyuncu sürümü
  function lateOnes(m, ids) { return ids.filter(function (id) { return R.players[id].v < needs(m); }).map(function (id) { return R.players[id].n; }); }
  function counts(g) { return scene(g) ? scene(g).counts : COUNTS; }
  function whatOf(g) { return scene(g) ? scene(g).what : g === 'dusen' ? 'kelime' : 'balon'; }
  var BRICKS = { 120: 70, 240: 110, 420: 160 }; // duvardaki yaklaşık tuğla (harf) sayısı
  var LENS = { 120: 'Kısa', 240: 'Orta', 420: 'Uzun' };
  var ERR = {
    dolu: 'Bu yarış dolu. En çok 4 kişi yarışabilir.', basladi: 'Bu yarış başlamış. Bitince yeniden deneyin.', yok: 'Yarışı kuran kişi yarışı kapattı.',
    ulasilamadi: 'Yarışı kuran bilgisayara ulaşılamadı. İki bilgisayar da aynı ağda olmalı ve yarışı kuran bilgisayarda Windows güvenlik duvarı izni verilmiş olmalı.',
    kod: 'Davet kodu geçerli değil. Kodu arkadaşınızın gönderdiği gibi, eksiksiz yazın.', kisakod: 'Bu bilgisayar sunucuyu henüz tanımıyor. Arkadaşınızdan kodun uzun halini isteyin.',
    odayok: 'Bu kodla açık bir oda yok. Kodu denetleyin; odayı kuran kişinin programı açık olmalı.', sunucu: 'Oyun sunucusuna ulaşılamadı. İnternet bağlantınızı denetleyin, birkaç dakika sonra yeniden deneyin.',
    sunucudolu: 'Sunucuda şu an çok fazla açık oda var. Birazdan yeniden deneyin.', yavas: 'Çok sık denendi. Bir dakika bekleyip yeniden deneyin.',
    adres: 'Adres geçerli değil. Örnek: 192.168.1.34', kapi: 'Bu bilgisayarda zaten açık bir yarış var. Diğer 10 Parmak penceresini kapatıp yeniden deneyin.'
  };

  // ------------------------------------------------------------------ yardımcıyla konuşma
  var tok = /#ag=(\d{4,5})\.([0-9a-zA-Z]{8,64})/.exec(location.hash || ''), port = tok ? +tok[1] : 0, found = false;
  function b64(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; } }
  function rid(n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += (x % 36).toString(36); }); return s; }
  // Yanıt: her satır "ad=deger"; aynı ad birden çok gelebilir
  function call(what, form, ms, p) {
    var body = Object.keys(form || {}).map(function (k) { return k + '=' + form[k]; }).join('\n'), ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, ms || 4000);
    return fetch('http://127.0.0.1:' + (p || port) + '/' + what + '?k=' + tok[2], { method: 'POST', body: body, signal: ac.signal, cache: 'no-store', keepalive: true }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status); return r.text();
    }).then(function (s) {
      clearTimeout(t); var o = {};
      s.split('\n').forEach(function (l) { var i = l.indexOf('='); if (i > 0) (o[l.slice(0, i)] = o[l.slice(0, i)] || []).push(l.slice(i + 1).trim()); });
      return o;
    }, function (e) { clearTimeout(t); throw e; });
  }
  function hello() {
    if (!tok) return Promise.reject(new Error('yok'));
    if (found) return call('selam');
    var base = port, i = 0;
    return (function next() { return call('selam', null, 2500, base + i).then(function (o) { port = base + i; found = true; return o; }, function (e) { if (++i > 2) throw e; return next(); }); })();
  }
  APP.YARDIMCI = { on: !!tok, hello: hello, call: call, b64: b64 };
  if (tok) { // yardımcı, sayfa açık olduğu sürece çalışır
    var keep = function () { hello().catch(function () {}); };
    setTimeout(keep, 2000); setInterval(keep, 20000);
  }

  // ------------------------------------------------------------------ oda
  var R = null; // { host, ip, id, key, meta, players: {id: durum}, off, fails, my, rn, race }
  var timer = 0, cupTimer = 0, wantCup = false, inet = false; // wantCup: oda turnuva düğmesinden açıldı; inet: internet ekranındayız
  function visible() { return !$('#net-lobby').classList.contains('hidden') && $('#screen-games').classList.contains('active'); }
  function hostNow() { return R.hold != null ? R.hold : performance.now() + R.off; } // yarışı kuran bilgisayarın saati (ms)
  function num(v, a, b) { v = +v; return v >= a && v <= b ? v : a; }
  function cleanPlayer(d) {
    if (!d || typeof d !== 'object') return null;
    return { u: /^[0-9a-z]{10}$/.test(d.u) ? d.u : '', n: String(d.n || 'Oyuncu').slice(0, 20), i: num(d.i, 0, 5000), e: num(d.e, 0, 99999), f: num(d.f, 0, 36e5), rn: num(d.rn, 0, 1e6), v: num(d.v, 0, 99), c: /^([0-9a-z]{6})*$/.test(d.c || '') ? String(d.c || '').slice(0, 480) : '', t: num(d.t, 0, 99), s: num(d.s, 0, 99999), w: num(d.w, 0, 99), b: Array.isArray(d.b) ? d.b.slice(0, 16).map(function (v) { return Math.round(num(v, 0, 100)); }) : [], kb: String(d.kb || '').slice(0, 2) };
  }
  function cleanMeta(m) {
    if (!m || ['oda', 'yaris', 'sonuc'].indexOf(m.st) < 0) return null;
    return {
      st: m.st, g: KINDS[m.g] ? m.g : 'yaris', rn: num(m.rn, 0, 1e6), n: Math.round(num(m.n, 1, 99)), len: LENS[m.len] ? +m.len : 240, song: /^[a-z0-9]{1,24}$/i.test(m.song || '') ? String(m.song) : 'yildiz', text: String(m.text || '').slice(0, 4000), at: num(m.at, 0, 1e13), sh: num(m.sh, 0, 1e7),
      cup: cleanCup(m.cup), ids: Array.isArray(m.ids) ? m.ids.slice(0, MAX).map(String) : [],
      res: Array.isArray(m.res) ? m.res.slice(0, MAX).map(function (r) { var c = cleanPlayer(r) || cleanPlayer({}); c.id = String(r && r.id); return c; }) : []
    };
  }
  function cleanCup(c) {
    if (!c || typeof c !== 'object') return null; var p = {}; if (c.p && typeof c.p === 'object') Object.keys(c.p).slice(0, 8).forEach(function (id) { var q = c.p[id] || []; p[id] = [String(q[0] || 'Oyuncu').slice(0, 20), Math.round(num(q[1], 0, 999)), Math.round(num(q[2], 0, 99))]; });
    return { i: Math.round(num(c.i, 0, CUP.length)), p: p }; // i: biten tur; p: { oyuncu: [ad, puan, birincilik] }
  }
  function standings(cup) { return Object.keys(cup.p).map(function (id) { return { id: id, n: cup.p[id][0], s: cup.p[id][1], w: cup.p[id][2] }; }).sort(function (a, b) { return b.s - a.s || b.w - a.w; }); }
  function enter(host, ip, net) {
    var u = APP.user();
    R = { host: host, ip: ip, net: net || null, id: net ? net.id : rid(10), key: net ? net.key : rid(20), off: 0, rtt: [], fails: 0, players: {}, rn: 0, race: null, joined: host,
      my: { u: net ? APP.ODALAR.me() : '', n: u.name.slice(0, 20), i: 0, e: 0, f: 0, rn: 0, b: [], c: '', t: 0, v: VER, kb: u.layout === 'f' ? 'F' : 'Q' },
      meta: host ? { st: 'oda', g: 'yaris', cup: wantCup ? { i: 0, p: {} } : null, rn: 0, n: K.reached(), len: 240, song: 'yildiz', text: '', at: 0, sh: 0, ids: [], res: [] } : null };
    schedule(0);
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(sync, ms); }
  function sync() {
    if (!R) return;
    if (R.local) { rivals(); onState(); if (R) schedule(R.meta.st === 'yaris' ? 100 : 600); return; }
    var me = R, f = { id: R.id, key: R.key, d: b64(R.my) }, t0 = performance.now();
    if (R.net) { syncNet(me); return; }
    if (R.host) { f.meta = b64(R.meta); f.kilit = R.meta.st === 'oda' ? 0 : 1; } else f.ip = R.ip.replace(/\./g, '-');
    call('esitle', f, 4500).then(function (o) {
      if (R !== me) return;
      if (o.err) { fail(o.err[0]); return; }
      var t1 = performance.now(), rtt = t1 - t0;
      // Saat farkı: son ölçümlerden gidiş dönüşü en kısa olan en doğrusudur
      R.rtt.push({ r: rtt, o: +o.now[0] - (t0 + t1) / 2 }); if (R.rtt.length > 30) R.rtt.shift();
      R.off = R.rtt.reduce(function (a, b) { return b.r < a.r ? b : a; }).o;
      R.fails = 0; R.joined = true; R.players = {};
      (o.p || []).forEach(function (l) { var i = l.indexOf('.'), c = cleanPlayer(unb64(l.slice(i + 1))); if (c && i > 0) R.players[l.slice(0, i)] = c; });
      if (!R.host) R.meta = cleanMeta(unb64((o.meta || [''])[0])) || R.meta;
      onState();
      schedule(R.meta && R.meta.st === 'yaris' ? 130 : 600);
    }).catch(function () { if (R === me) fail('baglanti'); });
  }
  // İnternet: aynı bilgi sunucuya şifreli gider
  function syncNet(me) {
    me.net.sync(me.my, me.host ? me.meta : null, me.meta && me.meta.st !== 'oda').then(function (o) {
      if (R !== me) return;
      if (o.err) { fail(o.err[0] === 'yok' && !R.joined ? 'odayok' : o.err[0]); return; }
      R.rtt.push({ r: o.t1 - o.t0, o: +o.now[0] - (o.t0 + o.t1) / 2 }); if (R.rtt.length > 30) R.rtt.shift();
      R.off = R.rtt.reduce(function (a, b) { return b.r < a.r ? b : a; }).o;
      if (!R.joined) { if (!APP.INTERNET.server()) APP.INTERNET.server(R.net.server); APP.ODALAR.add(R.net.room, R.net.server); }
      R.fails = 0; R.joined = true; R.players = {};
      o.players.forEach(function (p) { var c = cleanPlayer(p[1]); if (c) R.players[p[0]] = c; });
      if (!R.host) R.meta = cleanMeta(o.metaObj) || R.meta;
      onState();
      schedule(R && R.meta && R.meta.st === 'yaris' ? 130 : 600);
    }).catch(function () { if (R === me) fail('sunucu'); });
  }
  function fail(code) {
    R.fails++;
    var fatal = code === 'yok' || code === 'dolu' || code === 'basladi' || code === 'adres' || code === 'odayok';
    if (!fatal && R.fails < (R.joined ? (R.net ? 12 : 5) : 2)) { schedule(R.net && code === 'yavas' ? 2000 : 500); return; }
    var net = R.net;
    // Odayı açan ayrıldı: oda kalıcıdır, bekleyenlerden biri yeniden açar, ötekiler ona katılır
    if (net && code === 'yok' && visible()) { R = null; clearTimeout(timer); clearTimeout(cupTimer); connectRoom(true, net.room, net.server); return; }
    if (net && code === 'odayok') {
      R = null; clearTimeout(timer); home();
      APP.confirm('Bu odada şu an kimse yok. Kod doğruysa oda listenize eklensin mi? Arkadaşınız girince görürsünüz.<br><br>Kod: <b>' + APP.INTERNET.show(net.room, net.server) + '</b>', 'ℹ️', '', '✓ Odayı ekle').then(function (ok) { if (ok && !R && visible()) connectRoom(true, net.room, net.server); });
      return;
    }
    var msg = net && code === 'yok' ? 'Odayı açan kişi oyundan ayrıldı. Oda duruyor, “Odaya gir” ile yeniden girebilirsiniz.' : code === 'ulasilamadi' && R.joined ? 'Yarışı kuran kişi yarışı kapattı ya da bağlantı koptu.' : ERR[code] || 'Ağ yardımcısıyla bağlantı kesildi. Programı kapatıp masaüstündeki kısayoldan yeniden açın.';
    R = null; clearTimeout(timer); clearTimeout(cupTimer); K.close(); $('#net-over').classList.add('hidden'); home(); APP.alert(msg);
  }
  function leave() {
    if (!R) return;
    var me = R; R = null; clearTimeout(timer); clearTimeout(cupTimer);
    if (me.local) { /* ağ yok */ } else if (me.net) me.net.bye(); else if (me.host) call('kapat').catch(function () {});
    else call('esitle', { ip: me.ip.replace(/\./g, '-'), id: me.id, key: me.key, d: '', bye: 1 }).catch(function () {});
    K.close(); $('#net-over').classList.add('hidden');
  }

  function onState() {
    var m = R.meta; if (!m) return;
    if (m.st === 'yaris' && m.rn !== R.rn && m.ids.indexOf(R.id) >= 0) startRace();
    if (R.host && m.st === 'yaris') referee();
    if (m.st !== 'yaris' && R.race && R.race.rn === m.rn && !R.race.shown) results();
    if (visible()) renderRoom();
  }

  // ------------------------------------------------------------------ yarışı kuranın görevi
  function begin() {
    clearTimeout(cupTimer);
    var ids = Object.keys(R.players).slice(0, MAX), m = R.meta;
    if (m.st === 'yaris' || ids.length < 2 || lateOnes(m, ids).length) return;
    if (m.cup) { if (m.cup.i >= CUP.length) return; m.g = CUP[m.cup.i]; if (!m.cup.i) m.cup.p = {}; }
    m.sh = 0; m.text = piano(m.g) ? m.song : scene(m.g) ? scene(m.g).list(m.n, counts(m.g)[m.len], ids.length) : catching(m.g) ? K.targetList(m.g, m.n, COUNTS[m.len], ids.length, FIELD) : m.g === 'duvar' ? K.wallTexts(m.n, BRICKS[m.len]).join('\n') : K.streamText(m.n, m.len); m.rn++; m.at = Math.round(hostNow() + 5500); m.ids = ids; m.res = []; m.st = 'yaris';
    R.last = {}; ids.forEach(function (id) { R.last[id] = R.players[id]; });
    onState(); schedule(0);
  }
  function referee() {
    if (piano(R.meta.g)) { refereePiano(); return; }
    if (catching(R.meta.g)) { refereeCatch(); return; }
    var m = R.meta, first = Infinity, waiting = 0, now = hostNow() - m.at;
    m.ids.forEach(function (id) {
      var p = R.players[id]; if (p && p.rn === m.rn) R.last[id] = p; // ayrılan oyuncunun son durumu saklanır
      var l = R.last[id], f = l.rn === m.rn ? l.f : 0;
      if (f) first = Math.min(first, f); else if (p) waiting++;
    });
    // Herkes bitirdi ya da ayrıldı; birinciden 60 sn sonra ya da çok uzun sürerse yarış kapanır
    if (now > 0 && (!waiting || now > first + 60000 || now > m.text.length * 2400)) {
      m.res = m.ids.map(function (id) { var l = R.last[id], ok = l.rn === m.rn; return { id: id, n: l.n, kb: l.kb, i: ok ? l.i : 0, e: ok ? l.e : 0, f: ok ? l.f : 0 }; }).sort(rank);
      close(m);
    }
  }
  // Piyano: şarkı herkeste aynı anda biter; son bilgiler gelsin diye kısa bir süre beklenir
  function refereePiano() {
    var m = R.meta, waiting = 0; m.ids.forEach(function (id) { var p = R.players[id]; if (p && p.rn === m.rn) R.last[id] = p; if (p && !(p.rn === m.rn && p.f)) waiting++; });
    if (waiting && hostNow() - m.at < APP.PIYANO_AG.length(m) + 5000) return;
    m.res = m.ids.map(function (id) { var l = R.last[id], ok = l.rn === m.rn; return { id: id, n: l.n, kb: l.kb, i: ok ? l.i : 0, e: ok ? l.e : 0, f: ok ? l.f : 0, s: ok ? l.s : 0, b: ok ? l.b : [] }; });
    if (m.g === 'piyano') m.res.sort(function (a, b) { return b.s - a.s || a.e - b.e; });
    close(m);
  }
  // Kapışma: her kelime ya da balon, onu en erken bitirenindir. Hepsi bitince ya da tek kişi kalınca yarış kapanır.
  function refereeCatch() {
    var m = R.meta, race = R.race, el = hostNow() - m.at; if (!race || !race.own || el < 0) return;
    m.ids.forEach(function (id) { var p = R.players[id]; if (p && p.rn === m.rn) R.last[id] = p; });
    race.own.settle(); if (race.own.fallen && race.own.fallen()) { race.clear = race.clear || el; if (el - race.clear > 1300) finishCatch(m, race); return; }
    var open = race.own.open(el), here = m.ids.filter(function (id) { return R.players[id]; }).length;
    if (open.now) race.clear = 0;
    else if (open.next == null) race.clear = race.clear || el; // son kelimeyi aynı anda bitirenin bilgisi de gelsin
    else if (open.next - el > 900) m.sh = Math.round(m.sh + open.next - el - 700); // ekran boş: sıradakiler herkese birlikte öne alınır
    if (here > 1 && !(race.clear && el - race.clear > 1300)) return;
    finishCatch(m, race);
  }
  function finishCatch(m, race) {
    m.res = m.ids.map(function (id) { var l = R.last[id], ok = l.rn === m.rn, s = race.own.scoreOf(id); return { id: id, n: l.n, kb: l.kb, i: ok ? l.i : 0, e: ok ? l.e : 0, f: 0, s: s.s, w: s.w }; }).sort(function (a, b) { return b.s - a.s || b.w - a.w || a.e - b.e; });
    close(m);
  }
  // Yarışı kapatır; turnuvada sıralama puanlarını dağıtır ve sonraki turu zamanlar
  function close(m) {
    m.st = 'sonuc'; if (!m.cup) return;
    m.ids.forEach(function (id) { if (!m.cup.p[id]) m.cup.p[id] = [(R.last[id] || {}).n || 'Oyuncu', 0, 0]; });
    m.res.forEach(function (r, i) { if (!r.i) return; m.cup.p[r.id][1] += CUPPTS[i]; if (!i) m.cup.p[r.id][2]++; });
    if (++m.cup.i < CUP.length && !R.local) { clearTimeout(cupTimer); cupTimer = setTimeout(function () { if (R && R.host && R.meta === m && m.st === 'sonuc') begin(); }, CUPWAIT); }
  }
  function rank(a, b) { return (a.f || Infinity) - (b.f || Infinity) || b.i - a.i || 0; }

  // ------------------------------------------------------------------ yarış ekranı
  // Yarış ekranında oyuncuların duvarları: solda büyük olarak kendi duvarı, sağda diğerleri
  function wallGame(m, race, H) { // H: startRace yardımcıları
    var DV = APP.DUVAR, texts = m.text.split('\n'), me = new K.Wall(texts), none = texts.map(function () { return 0; }), others = m.ids.filter(function (id) { return id !== R.id; });
    var A = DV.build(texts, K.MY[0], K.MY[1], K.MY[2], K.MY[3]), step = K.HIS[3] / others.length, B = {};
    others.forEach(function (id, i) { B[id] = DV.build(texts, K.HIS[0], K.HIS[1] + i * step, K.HIS[2], step - (i < others.length - 1 ? 20 : 0)); });
    race.len = me.len;
    return {
      title: 'Duvar yık', unit: 'harf', after: true, space: true, how: 'Her renk bir cümle. Birini seçip yazın, her harfte tuğlası düşer. Bırakmak için Backspace. İlk yıkan kazanır.',
      score: function () { return me.done; },
      key: function (ch) {
        me.key(ch); R.my.i = me.done; R.my.b = me.prog.slice(); if (!me.left) H.finish();
      },
      back: function () { if (R && !R.my.f) { me.release(); } },
      hint: function () { return me.hint(); }, typed: function () { return me.typed(); },
      draw: function () {
        DV.scene();
        K.text('Sizin duvarınız: ' + me.left + ' tuğla', K.MY[0], 14, 13, K.ink(), 'left', true);
        DV.draw(A, me.prog, me.cur, true);
        others.forEach(function (id, i) {
          var p = H.info(id), prog = p && p.b && p.b.length === texts.length ? p.b : none;
          var state = p && p.f ? '🏁 ' + sec(p.f) : R && !R.players[id] ? 'ayrıldı' : (me.len - (p ? p.i : 0)) + ' tuğla';
          K.text(H.names[id].slice(0, 16) + ': ' + state, K.HIS[0], K.HIS[1] + i * step - (i ? 10 : 14), 12, K.ink(), 'left', true);
          DV.draw(B[id], prog, -1);
        });
        if (R && R.my.f) APP.HD.pill('Duvarınızı yıktınız! ' + H.place() + '. sıradasınız.', K.MY[0] + K.MY[2] / 2, 130, 18, '#fff', 'center', '#34d399');
      }
    };
  }
  // Düşen kelimeler ve balonlar: herkes aynı hedefleri aynı yerde görür, önce bitiren puanı alır
  var FIELD = 752; // oyun alanının genişliği; sağında puan tablosu var
  function catchGame(m, race, H) {
    var V = scene(m.g), fall = m.g === 'dusen', lines = m.text.split('\n'), v = Math.max(5, +lines[0] || 25), T = new K.Targets(), seen = {}, lost = null, now = 0, what = whatOf(m.g), hp = V && V.coop ? 5 + m.ids.length : 0, hp0 = hp;
    var all = lines.slice(1).map(function (l, k) {
      var a = l.split(' '), w = V ? a[0].replace(/_/g, ' ') : a[0], r = K.balloonR(w), it = { k: k, w: w, n: 0, at: a[1] * 100, x: +a[2], y: 0, r: r, width: fall ? w.length * K.TILE : r * 2, c: K.BALLOONS[k % K.BALLOONS.length], ph: k, owner: null };
      if (V) { V.init(it, v); it.left = function () { return it.at + it.stay; }; return it; }
      it.stay = (fall ? K.GROUND - K.TILE : K.H) / v * 1000; it.left = function () { return it.at; }; return it;
    });
    if (V) V.start();
    m.ids.forEach(function (id) { seen[id] = ''; });
    function claim(id, k) { for (var i = 0; i < seen[id].length; i += 6) if (parseInt(seen[id].substr(i, 2), 36) === k) return parseInt(seen[id].substr(i + 2, 4), 36); return Infinity; }
    function mid(it) { return V ? V.mid(it) : [Math.min(FIELD - 60, it.x + it.width / 2), Math.max(30, Math.min(K.H - 30, it.y))]; }
    // Hedefin sahibi: en küçük süre; eşitlikte yarışçı sırası
    function settle() {
      m.ids.forEach(function (id) { var p = H.info(id); if (p && p.c.length > seen[id].length) seen[id] = p.c; });
      all.forEach(function (it) {
        var best = null, t = Infinity; m.ids.forEach(function (id) { var x = claim(id, it.k); if (x < t) { t = x; best = id; } });
        if (best === it.owner) return;
        var had = it.owner; it.owner = best; var p = mid(it), i = m.ids.indexOf(best), me = R && best === R.id;
        if (V) { if (!had) V.took(it, i); } else K.burst(p[0], p[1], COLORS[i][1]);
        K.floatText(me ? '+' + it.w.length * 10 : H.names[best].slice(0, 14) + (R && had === R.id ? ' sizden önce yazdı' : V && V.coop ? '' : ' aldı'), p[0], p[1], COLORS[i][1]);
        if (!me) APP.SND.key();
      });
    }
    function scoreOf(id) { var o = { s: 0, w: 0 }; all.forEach(function (it) { if (it.owner === id) { o.s += it.w.length * 10; o.w++; } }); return o; }
    return {
      coop: !!(V && V.coop), space: !!(V && V.space), hp: function () { return hp; }, fallen: function () { return hp0 > 0 && hp <= 0; },
      title: KINDS[m.g], unit: 'puan', how: m.g === 'zombi' ? 'Takım olun: aynı zombiye iki kişi yazmayın. Çerçevesi renkli zombiyi arkadaşınız vuruyor. Barikat ortak.' : m.g === 'acil' ? 'Herkes aynı hastaları görür. Terimi önce yazıp bitiren puanı alır, her harf 10 puan.' : 'Herkes aynı ' + (fall ? 'kelimeleri' : 'balonları') + ' görür. Önce yazıp bitiren puanı alır, her harf 10 puan.',
      score: function () { return R ? scoreOf(R.id).s : 0; }, scoreOf: scoreOf,
      // Ekranda hedef var mı, sıradaki ne zaman gelecek (yarış saatiyle ms)
      open: function (el) {
        var o = { now: false, next: null };
        all.forEach(function (it) { if (it.owner) return; var at = it.at - (R ? R.meta.sh : 0); if (el < at) { if (o.next == null) o.next = at; } else if (el < at + it.stay) o.now = true; });
        return o;
      },
      settle: settle,
      live: function (el) { return all.filter(function (it) { var a = el - it.at + (R ? R.meta.sh : 0); return !it.owner && a >= 0 && a < it.stay; }); }, // bilgisayar oyuncuları buradan seçer
      step: function (el) {
        now = el; settle();
        T.items = all.filter(function (it) {
          var age = el - it.at + (R ? R.meta.sh : 0); if (V) { if (!it.owner && age >= it.stay && !it.gone) { it.gone = true; V.lost(it); } if (age >= 0 && age < it.stay) V.place(it, age); return !it.owner && age >= 0 && age < it.stay; }
          it.y = fall ? age / 1000 * v : K.H - it.r - age / 1000 * v;
          return !it.owner && age >= 0 && age < it.stay;
        });
        // Barikat: süresi dolup kimsenin durduramadığı her zombi bir can götürür (geç gelen bilgi için kısa pay)
        if (hp0) hp = Math.max(0, hp0 - all.filter(function (it) { return !it.owner && el > it.at - (R ? R.meta.sh : 0) + it.stay + 700; }).length);
        if (T.cur && T.items.indexOf(T.cur) < 0) { lost = { s: T.cur.w.slice(T.cur.n), until: el + 900 }; T.cur = null; }
        if (R) R.my.t = T.cur ? T.cur.k + 1 : 0;
      },
      key: function (ch) {
        // Yazarken elinizden giden kelimenin kalan harfleri yanlış sayılmaz
        if (!T.cur && lost) { if (now < lost.until && lost.s[0] === ch) { lost.s = lost.s.slice(1); return; } lost = null; }
        var on = T.cur, n0 = on ? on.n : 0, own = function (it) {
          R.my.c += ('0' + it.k.toString(36)).slice(-2) + ('000' + Math.max(0, Math.round(hostNow() - m.at)).toString(36)).slice(-4);
          APP.SND.pop(); settle(); schedule(0);
        };
        if (V && V.key) V.key(T, ch, own); else T.key(ch, own);
        if (V && T.cur && (T.cur !== on || T.cur.n > n0)) V.hit(T.cur, m.ids.indexOf(R.id));
        R.my.i = race.G.hits; R.my.t = T.cur ? T.cur.k + 1 : 0;
      },
      back: function () { T.back(); }, hint: function () { return V && V.hint ? V.hint(T) : T.hint(); }, typed: function () { return V && V.typed ? V.typed(T) : T.typed(); },
      info: function () { if (hp0) return 'Barikat ' + hp + ' / ' + hp0 + ', ' + all.filter(function (it) { return !it.owner && !it.gone; }).length + ' zombi'; return all.filter(function (it) { return !it.owner && now < it.at - (R ? R.meta.sh : 0) + it.stay; }).length + ' ' + what + ' kaldı'; },
      draw: function () {
        var c = K.ctx(), n = m.ids.length;
        if (V) {
          V.draw(T.items, T.cur, { t: now / 1000, hp: hp0 ? hp / hp0 : 1, players: m.ids.map(function (id, i) { var p = R && (id === R.id ? R.my : H.info(id)), a = p && p.t ? all[p.t - 1] : null; return { col: COLORS[i][1], aim: a && !a.owner && a.x != null ? a : null }; }) });
          m.ids.forEach(function (id, i) { var p = R && id !== R.id && H.info(id), a = p && p.t ? all[p.t - 1] : null; if (!a || T.items.indexOf(a) < 0) return; var q = V.mid(a); K.text('▼ ' + H.names[id].slice(0, 12), q[0], q[1] + (hp0 ? 10 : -36), 11, COLORS[i][0], 'center', true); });
        } else { K.sky(); if (fall) K.drawGround(); else K.drawClouds(); }
        if (!V) T.items.forEach(function (it) {
          var cx = fall ? K.drawTile(it, it === T.cur) : K.drawBalloon(it, it === T.cur, now / 1000);
          // Rakibin o an yazdığı hedef, onun renginde çerçevelenir
          m.ids.forEach(function (id, i) {
            var p = R && id !== R.id && H.info(id); if (!p || p.t !== it.k + 1) return;
            c.strokeStyle = COLORS[i][1]; c.lineWidth = 3; if (fall) K.rr(it.x - 5 - i, it.y - 5 - i, it.width + 9 + 2 * i, K.TILE + 9 + 2 * i, 5); else { c.beginPath(); c.arc(cx, it.y, it.r * 1.08 + 4 + i * 2, 0, 6.29); } c.stroke();
          });
        });
        c.fillStyle = 'rgba(15,23,42,.86)'; c.fillRect(FIELD, 0, K.W - FIELD, K.H);
        var top = Math.max.apply(null, m.ids.map(function (id) { return scoreOf(id).s; }));
        m.ids.forEach(function (id, i) {
          var y = 8 + i * 72, s = scoreOf(id), me = R && id === R.id, gone = R && !me && !R.players[id];
          K.rr(FIELD + 8, y, K.W - FIELD - 16, 66, 7); c.fillStyle = me ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.07)'; c.fill();
          c.fillStyle = COLORS[i][1]; c.fillRect(FIELD + 8, y + 8, 5, 50);
          K.text(H.names[id].slice(0, me ? 12 : 18) + (me ? ' (siz)' : ''), FIELD + 22, y + 16, 13, COLORS[i][0], 'left', true);
          K.text(String(s.s) + (top && s.s === top ? ' ★' : ''), FIELD + 22, y + 43, 25, '#fff', 'left', true);
          K.text(gone ? 'ayrıldı' : s.w + ' ' + what, K.W - 16, y + 47, 12, '#cbd5e1', 'right');
        });
      }
    };
  }
  function startRace() {
    var m = R.meta, st = new K.Stream(0, 0, m.text), len = m.text.length, shown = {}, G, names = {};
    R.rn = m.rn; R.my.rn = m.rn; R.my.i = R.my.e = R.my.f = 0; R.my.b = []; R.my.c = ''; R.my.t = 0; R.my.s = 0;
    var race = R.race = { rn: m.rn, shown: false, len: len };
    m.ids.forEach(function (id) { shown[id] = 0; names[id] = (R.players[id] || R.my).n; });
    function info(id) { var p = id === R.id ? R.my : R.players[id]; return p && p.rn === m.rn ? p : null; }
    function place(by) { if (by) return 1 + m.ids.filter(function (id) { var p = info(id); return id !== R.id && p && p.s > R.my.s; }).length; var a = m.ids.map(function (id) { var p = info(id) || { i: 0, f: 0 }; return { id: id, i: p.i, f: p.f }; }).sort(rank); return a.map(function (x) { return x.id; }).indexOf(R.id) + 1; }
    var last = performance.now(), lastCount = 9;
    function finish() { R.my.f = Math.max(1, Math.round(hostNow() - m.at)); APP.SND.done(true); schedule(0); }
    APP.DUVAR.reset(); APP.DUVAR.use(K.ctx(), 1, false);
    var H = { info: info, place: place, names: names, finish: finish };
    var own = race.own = m.g === 'duvar' ? wallGame(m, race, H) : catching(m.g) ? catchGame(m, race, H) : piano(m.g) ? APP.PIYANO_AG.game(m, race, H, function () { return { R: R, G: G, info: info, colors: COLORS }; }) : null;
    $('#net-over').classList.add('hidden');
    var game = {
      stream: st, won: function () { return !!race.won; }, score: function () { return st.i * 2; },
      tick: function () {
        if (!R || R.race !== race) return;
        var t = performance.now(), dt = Math.min(0.2, (t - last) / 1000), el = hostNow() - m.at; last = t;
        if (G.state === 'count') {
          G.count = Math.min(5, -el / 1000);
          if (Math.ceil(G.count) < lastCount) { lastCount = Math.ceil(G.count); APP.SND.key(); }
          if (el >= 0) { G.state = 'run'; APP.SND.pop(); }
        }
        if (own && own.step && G.state === 'run') own.step(el);
        if (G.state === 'run') G.t = R.my.f ? R.my.f / 1000 : Math.max(0, el / 1000);
        m.ids.forEach(function (id) { var p = info(id), to = (p ? p.i : 0) / len; shown[id] += (to - shown[id]) * Math.min(1, dt * 7); });
      },
      key: function (ch) {
        if (!R || R.my.f) return;
        st.key(ch); R.my.i = st.i; R.my.e = G.errs;
        if (st.i >= len) finish();
      },
      hint: function () { return st.s[st.i]; }, typed: function () { return st.typed(); },
      info: function () { return R && G && G.state !== 'count' ? place() + '. sıradasınız' : 'Hazır olun'; },
      draw: function () {
        var c = K.ctx(), n = m.ids.length, lh = (K.H - 146) / n, x0 = 210, x1 = K.W - 58;
        K.road(0);
        c.fillStyle = '#f2f2e0'; for (var l = 1; l < n; l++) for (var dx = 0; dx < K.W; dx += 60) c.fillRect(dx, 145 + lh * l, 30, 2);
        for (var y = 0; y < (K.H - 150) / 8; y++) for (var k = 0; k < 2; k++) { c.fillStyle = (y + k) % 2 ? '#111' : '#fff'; c.fillRect(x1 + 36 + k * 8, 146 + y * 8, 8, Math.min(8, K.H - 4 - 146 - y * 8)); }
        m.ids.forEach(function (id, i) {
          var p = info(id), me = R && id === R.id, y = 145 + lh * (i + 0.5);
          if (me) { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(0, 146 + lh * i, K.W, lh - 1); }
          var state = p && p.f ? '🏁 ' + sec(p.f) : R && !me && !R.players[id] ? 'ayrıldı' : '%' + Math.floor((p ? p.i : 0) / len * 100);
          K.car(x0 + (x1 - x0) * shown[id], y, COLORS[i], names[id] + (me ? ' (siz)' : ''), shown[id] * len * 2, state, lh);
        });
        st.draw(44, 24);
        if (R && R.my.f) APP.HD.pill('Bitirdiniz! ' + place() + '. sıradasınız. Diğerleri bekleniyor…', K.W / 2, 98, 16, '#fff', 'center', '#34d399');
      }
    };
    if (own) { // sayaç, süre ve sıra ortak; yazma ve çizim oyunun kendisinin
      delete game.stream; Object.assign(game, own);
      game.key = function (ch) { if (!R || R.my.f) return; own.key(ch); R.my.e = G.errs; };
    }
    G = K.start(game, (m.cup ? 'Turnuva ' + (m.cup.i + 1) + '/' + CUP.length : coop(m.g) ? 'Birlikte' : R.net ? 'İnternette' : 'Ağda yarış') + ' • ' + KINDS[m.g] + ' • ' + (piano(m.g) ? songName(m.song) : K.levelName(m.n)));
    race.G = G;
  }
  function sec(ms) { return (ms / 1000).toFixed(1).replace('.', ',') + ' sn'; }
  function songName(id) { var s = window.SARKILAR.filter(function (x) { return x.id === id; })[0]; return s ? s.ad : 'Şarkı'; }
  function pianoResults() {
    var m = R.meta, race = R.race, duet = m.g === 'birlikte', q = APP.PIYANO_AG.team(m.res), st = APP.PIYANO_AG.stars(q), mine = m.res.map(function (r) { return r.id; }).indexOf(R.id), top = m.res[0]; race.shown = true;
    race.won = !duet && mine === 0 && top.s > 0; race.G.state = 'over'; var fresh = K.finished(race.won);
    $('#net-over-title').innerHTML = duet ? 'Birlikte %' + q + ' uyumla çaldınız <span class="stars">' + '★★★'.slice(0, st) + '☆☆☆'.slice(st) + '</span>' : race.won ? 'Düelloyu kazandınız!' : top && top.s ? esc(top.n) + ' kazandı' + (mine > 0 ? ', siz ' + (mine + 1) + '. oldunuz' : '') : 'Düello bitti';
    $('#net-over-rows').innerHTML = '<p style="margin:0 0 6px;text-align:center">' + esc(songName(m.song)) + '</p><table class="nres"><tr><th>' + (duet ? 'Bölüm' : 'Sıra') + '</th><th>Oyuncu</th><th>Puan</th><th>Çalınan nota</th><th>Ritim ve isabet</th><th>Klavye</th></tr>' + m.res.map(function (r, i) {
      var part = m.ids.indexOf(r.id) % 2; return '<tr' + (i === mine ? ' class="me"' : '') + '><td>' + (duet ? (part ? 'Eşlik' : 'Ezgi') : i + 1 + '.') + '</td><td>' + esc(r.n) + '</td><td>' + r.s + '</td><td>' + r.i + ' / ' + race.parts[duet && part ? 'es' : 'ez'].length + '</td><td>%' + (r.b[0] || 0) + '</td><td>' + esc(r.kb) + '</td></tr>';
    }).join('') + '</table>' + (fresh.length ? '<div class="go-badges">Yeni rozet: <b>' + fresh.map(esc).join(', ') + '</b></div>' : '');
    $('#net-again').textContent = 'Yarış odasına dön (Enter)'; $('#net-again').disabled = false;
    $('#net-over').classList.remove('hidden'); if (race.won || st > 1 && duet) APP.celebrate(duet ? 'Harika bir ikili!' : 'Birinci oldunuz!'); else APP.SND.done(true);
  }
  function results() {
    if (piano(R.meta.g)) { pianoResults(); return; }
    var m = R.meta, race = R.race, mine = -1; race.shown = true;
    m.res.forEach(function (r, i) { if (r.id === R.id) mine = i; });
    var duel = catching(m.g); if (duel) race.own.settle();
    race.won = mine === 0 && (duel ? m.res[0].s : m.res[0].f) > 0; if (coop(m.g)) race.won = race.own.hp() > 0; race.G.state = 'over';
    var cup = m.cup, table = cup ? standings(cup) : [], last = cup && cup.i >= CUP.length;
    var fresh = R.local ? K.finished(last ? table[0].id === R.id : race.won, last ? 2 : 1) : K.finished(race.won);
    $('#net-over-title').textContent = last ? (table[0].id === R.id ? 'Turnuvanın şampiyonu sizsiniz!' : 'Şampiyon: ' + table[0].n) : coop(m.g) ? (race.won ? 'Barikat dayandı, birlikte kazandınız!' : 'Barikat yıkıldı, bir daha deneyin') : race.won ? 'Yarışı kazandınız!' : m.res[0] && (duel ? m.res[0].s : m.res[0].f) ? m.res[0].n + ' kazandı' + (mine > 0 ? ', siz ' + (mine + 1) + '. oldunuz' : '') : 'Yarış bitti';
    $('#net-over-rows').innerHTML = '<table class="nres"><tr><th>Sıra</th><th>Oyuncu</th>' + (duel ? '<th>Puan</th><th>' + { kelime: 'Kelime', balon: 'Balon', hasta: 'Hasta', zombi: 'Zombi' }[whatOf(m.g)] + '</th>' : '<th>Süre</th><th>Hız</th>') + '<th>Doğruluk</th><th>Klavye</th></tr>' + m.res.map(function (r, i) {
      if (duel) return '<tr' + (i === mine ? ' class="me"' : '') + '><td>' + (i + 1) + '.</td><td>' + esc(r.n) + '</td><td>' + r.s + '</td><td>' + r.w + '</td><td>%' + (r.i + r.e ? Math.round(r.i / (r.i + r.e) * 100) : 0) + '</td><td>' + esc(r.kb) + '</td></tr>';
      return '<tr' + (i === mine ? ' class="me"' : '') + '><td>' + (i + 1) + '.</td><td>' + esc(r.n) + '</td><td>' + (r.f ? sec(r.f) : 'bitiremedi (%' + Math.floor(r.i / race.len * 100) + ')') + '</td><td>' + (r.f ? Math.round(race.len / r.f * 60000) + ' kar/dk' : '—') + '</td><td>%' + (r.i + r.e ? Math.round(r.i / (r.i + r.e) * 100) : 0) + '</td><td>' + esc(r.kb) + '</td></tr>';
    }).join('') + '</table>' + (cup ? '<div class="cup-steps" style="margin:8px 0 4px">' + cupSteps(cup) + '</div><b>Turnuva puanı:</b> ' + table.map(function (p, i) { return (i + 1) + '. ' + esc(p.n) + ' <b>' + p.s + '</b>'; }).join(' &nbsp; ') : '') + (fresh.length ? '<div class="go-badges">Yeni rozet: <b>' + fresh.map(esc).join(', ') + '</b></div>' : '');
    $('#net-again').textContent = !cup || last ? (R.local ? 'Yeni turnuva (Enter)' : 'Yarış odasına dön (Enter)') : R.host ? 'Sıradaki oyun: ' + KINDS[CUP[cup.i]] + ' (Enter)' : 'Sıradaki oyun birazdan başlıyor'; $('#net-again').disabled = !!cup && !last && !R.host;
    $('#net-over').classList.remove('hidden');
    if (last ? table[0].id === R.id : race.won) APP.celebrate(last ? 'Şampiyon oldunuz!' : coop(m.g) ? 'Birlikte kazandınız!' : 'Birinci oldunuz!'); else APP.SND.done(true);
  }
  function cupSteps(cup) { return CUP.map(function (g, i) { return '<span class="' + (i < cup.i ? 'done' : i === cup.i ? 'now' : '') + '">' + (i + 1) + '. ' + KINDS[g] + '</span>'; }).join(''); }
  function toRoom() {
    if (!R || !R.race || !R.race.shown) return;
    if (R.meta.cup && R.meta.cup.i < CUP.length) { if (R.host) begin(); return; } // turnuva sürüyor
    if (R.local) { quit(); return; }
    R.race = null; K.close(); $('#net-over').classList.add('hidden');
    if (R.host) { R.meta.st = 'oda'; if (R.meta.cup) R.meta.cup = { i: 0, p: {} }; schedule(0); }
    K.view('net-lobby'); $('#net-title').textContent = lobbyTitle(); shownKey = ''; renderRoom();
  }

  // ------------------------------------------------------------------ ekranlar
  var shownKey = '';
  function open(cup) {
    wantCup = cup === true; inet = false; if (R) leave();
    APP.audio(); if (wantCup) cupHome(); else home();
  }
  function quit() { var local = R && R.local; leave(); if (local) cupHome(); else home(); }

  // ------------------------------------------------------------------ bilgisayara karşı turnuva
  // Ağ yarışının aynısıdır; yardımcı yerine rivals() üç bilgisayar oyuncusunun durumunu üretir, bu yüzden ağ gerekmez.
  var BOTS = [['Çırak', 0.72], ['Kalfa', 0.9], ['Usta', 1.06]], solo = { n: 0, len: 240 };
  // Rakipler oyuncunun ölçülen hızına göre yazar; hız henüz ölçülmediyse seviyenin temposuna göre
  var PAY = { kolay: 0.8, normal: 0.96, zor: 1.2 };
  function botRate(n, k) { var g = K.gdata(), v = g.tempo.v; return Math.round((v ? v * PAY[g.prefs.zorluk] : K.rateOf(n, 'yaris')) * k); }
  function startSolo() {
    searchNo++; K.setLv(solo.n); enter(true, null); clearTimeout(timer);
    R.local = true; R.meta.n = solo.n; R.meta.len = solo.len; R.meta.cup = { i: 0, p: {} };
    R.bots = BOTS.map(function (b, i) { return { id: 'pc' + i, rate: botRate(solo.n, b[1]), p: { n: b[0], i: 0, e: 0, f: 0, rn: 0, v: VER, c: '', t: 0, s: 0, w: 0, b: [], kb: R.my.kb } }; });
    rivals(); begin();
  }
  function rivals() {
    var m = R.meta, el = m.st === 'yaris' ? hostNow() - m.at : -1; R.players = {}; R.players[R.id] = R.my;
    R.bots.forEach(function (b) { R.players[b.id] = b.p; });
    if (m.st !== 'yaris') return;
    R.bots.forEach(function (b) {
      var p = b.p; if (p.rn !== m.rn) { p.rn = m.rn; p.i = p.e = p.f = p.t = 0; p.c = ''; p.b = []; b.at = 0; b.part = 0; b.it = null; b.wait = K.rnd(500, 1300); b.k = b.rate * K.rnd(0.9, 1.1) / 60000; b.order = null; } // k: harf/ms, her turda biraz değişir
      if (el <= 0 || p.f) return; var dt = el - b.at; b.at = el;
      if (catching(m.g)) { botCatch(b, el, dt); return; }
      if (b.wait > 0) { b.wait -= dt; return; }
      b.part += dt * b.k * (1 + 0.25 * Math.sin(el / 1400 + b.rate));
      var texts = m.g === 'duvar' ? m.text.split('\n') : [m.text], len = texts.reduce(function (a, s) { return a + s.length; }, 0);
      if (!b.order) { b.order = K.shuffle(texts.map(function (s, i) { return i; })); if (m.g === 'duvar') p.b = texts.map(function () { return 0; }); }
      while (b.part >= 1 && p.i < len) {
        b.part--; p.i++; if (Math.random() < 0.035) p.e++;
        if (p.b.length) { p.b[b.order[0]]++; if (p.b[b.order[0]] >= texts[b.order[0]].length) { b.order.shift(); b.part -= b.k * 450; } } // yeni cümleyi arama payı
      }
      if (p.i >= len) p.f = Math.max(1, Math.round(el));
    });
  }
  // Kapışma oyunları: görünen, başkasının yazmadığı bir hedefi seçer, bulma ve yazma süresi dolunca alır
  function botCatch(b, el, dt) {
    var own = R.race && R.race.own; if (!own || !own.live) return;
    var p = b.p, live = own.live(el), busy = {};
    if (b.it && live.indexOf(b.it) < 0) { b.it = null; b.wait = K.rnd(120, 380); } // hedefini başkası kaptı
    if (!b.it) {
      p.t = 0; if ((b.wait -= dt) > 0) return;
      if (!live.length) return;
      // Boşta hedef varsa onu seçer; yoksa siz ya da başka bir rakip yazıyor olsa da aynı hedef için yarışır
      R.bots.forEach(function (o) { if (o.it) busy[o.it.k] = 1; }); if (R.my.t) busy[R.my.t - 1] = 1;
      var free = live.filter(function (it) { return !busy[it.k]; }); if (free.length) live = free;
      b.it = K.pick(live.slice(0, 4)); b.left = b.it.w.length / b.k; p.t = b.it.k + 1; return;
    }
    if ((b.left -= dt) > 0) return;
    p.c += ('0' + b.it.k.toString(36)).slice(-2) + ('000' + Math.round(el).toString(36)).slice(-4); p.i += b.it.w.length; if (Math.random() < 0.25) p.e++;
    b.it = null; p.t = 0; b.wait = K.rnd(200, 520);
  }
  // Ağ yarışı durmaz; bu turnuvada saat dondurulur
  function holdSolo() {
    if (!R || !R.local || R.hold != null || !R.race || R.race.shown) return;
    R.hold = hostNow(); clearTimeout(timer); var me = R, go = false;
    APP.modal({ title: 'Turnuva duraklatıldı', body: '<p>Süre ve rakipler bekliyor.</p>', focus: false,
      buttons: [{ label: 'Turnuvadan ayrıl', onClick: function () { go = true; } }, { label: '▶ Devam', cls: 'primary' }],
      onClose: function () { if (R !== me) return; if (go) { quit(); return; } R.off = R.hold - performance.now(); R.hold = null; schedule(0); $('#game-input').focus({ preventScroll: true }); } });
  }
  function cupHome() {
    K.view('net-lobby'); $('#net-title').textContent = 'Turnuva'; $('#net-user').textContent = APP.user().name; shownKey = ''; searchNo++;
    var g = K.gdata(), ZOR = { kolay: 'Kolay', normal: 'Normal', zor: 'Zor' }, body = $('#net-body'); if (!solo.n || solo.u !== APP.user().id) { solo.n = K.reached(); solo.u = APP.user().id; }
    var btns = function (name, o, on) { return Object.keys(o).map(function (k) { return '<button class="txtbtn' + (k === String(on) ? ' on' : '') + '" data-' + name + '="' + k + '">' + o[k] + '</button>'; }).join(''); };
    body.className = ''; body.innerHTML = '<div class="np"><h4>Bilgisayara karşı turnuva</h4><p>Beş oyun arka arkaya oynanır. Üç rakip de sizin hızınıza göre ayarlanır, internet ya da ikinci bilgisayar gerekmez.</p><div class="cup-steps">' + cupSteps({ i: -1 }) + '</div>' +
      '<div class="nrow">Düzey: ' + btns('clv', { acemi: 'Acemi', orta: 'Orta', ileri: 'İleri' }, APP.levelOf(solo.n)) + ' Seviye: <input type="number" id="cup-lv" min="1" max="99" value="' + solo.n + '"></div>' +
      '<div class="nrow">Zorluk: ' + btns('cz', ZOR, g.prefs.zorluk) + '</div><div class="nrow">Tur uzunluğu: ' + btns('cl', LENS, solo.len) + '</div>' +
      '<p>Rakipler: ' + BOTS.map(function (b) { return '<b>' + b[0] + '</b> ' + botRate(solo.n, b[1]) + ' kar/dk'; }).join(', ') + '</p>' +
      '<button class="txtbtn big go" id="cup-go">Turnuvayı başlat</button><p style="margin-top:auto"><small>Her oyunda birinci ' + CUPPTS[0] + ', ikinci ' + CUPPTS[1] + ', üçüncü ' + CUPPTS[2] + ', dördüncü ' + CUPPTS[3] + ' puan alır.' + (g.cup.n ? ' Şimdiye kadar ' + g.cup.n + ' turnuva bitirdiniz, ' + g.cup.wins + ' kez şampiyon oldunuz.' : '') + '</small></p></div>' +
      '<div class="np"><h4>Ağda turnuva</h4><p>Aynı ağdaki 2-4 bilgisayar aynı beş oyunu birlikte oynar.</p><button class="txtbtn big" id="cup-net">Ağ turnuvasına geç</button></div>';
    $('#cup-go').addEventListener('click', function () { this.focus(); setSolo($('#cup-lv').value); startSolo(); }); $('#cup-net').addEventListener('click', function () { inet = false; home(); });
    function setSolo(v) { solo.n = Math.min(99, Math.max(1, Math.round(+v) || 1)); }
    $('#cup-lv').addEventListener('change', function (e) { setSolo(e.target.value); setTimeout(function () { if (!R && visible() && $('#cup-lv')) cupHome(); }, 150); });
    $$('#net-body [data-clv]').forEach(function (b) { b.addEventListener('click', function () { solo.n = APP.LEVELS[b.getAttribute('data-clv')].from; cupHome(); }); });
    $$('#net-body [data-cz]').forEach(function (b) { b.addEventListener('click', function () { g.prefs.zorluk = b.getAttribute('data-cz'); APP.save(); cupHome(); }); });
    $$('#net-body [data-cl]').forEach(function (b) { b.addEventListener('click', function () { solo.len = +b.getAttribute('data-cl'); cupHome(); }); });
  }
  function lobbyTitle() { return R && R.local ? 'Turnuva' : inet ? 'İnternette oyna' : 'Ağda yarış'; }
  function openInet() { wantCup = false; inet = true; if (R) leave(); APP.audio(); home(); }
  function inetHome() {
    var I = APP.INTERNET, body = $('#net-body'), srv = I.server(); searchNo++;
    K.view('net-lobby'); $('#net-title').textContent = lobbyTitle(); $('#net-user').textContent = APP.user().name; shownKey = ''; body.className = '';
    if (!I.ok) { body.className = 'wide'; body.innerHTML = '<div class="np"><h4>Bu tarayıcıda açılamıyor</h4><p>İnternette oynamak için programı güncel Edge ya da Chrome ile açın.</p></div>'; return; }
    var rooms = APP.ODALAR.list();
    var srvForm = '<p>Bu bilgisayarda oda kurmak için bir kez oyun sunucusunun adresini yazın. Yalnızca katılacaksanız gerekmez, davet kodu yeter.</p><div class="nrow"><input type="text" id="inet-srv" maxlength="21" size="22" placeholder="Örnek: 203.0.113.5:47811" aria-label="Oyun sunucusunun adresi"><button class="txtbtn" id="inet-save">Kaydet</button></div>';
    var srvLine = srv ? '<div class="nrow"><small>Oyun sunucusu: <span class="naddr" style="font-size:12px">' + esc(srv) + '</span></small><button class="txtbtn" id="inet-change">Değiştir</button></div>' : '';
    body.innerHTML = '<div class="np inet-left">' + (rooms.length ? '<h4>' + (rooms.length > 1 ? 'Odalarınız' : 'Odanız') + '</h4><p>Oda hep durur, yeniden kurmanız gerekmez. Kodu bir kez giren arkadaşlarınız burada görünür.</p>' + rooms.map(function (r, i) {
      return '<div class="froom"><div class="fpeople" data-fr="' + i + '"></div><div class="nrow"><button class="txtbtn big go" data-enter="' + i + '">Odaya gir</button><button class="txtbtn" data-copy="' + i + '">Davet kodunu kopyala</button><button class="txtbtn" data-drop="' + i + '">Kaldır</button></div><small>Kod: <span class="naddr" style="font-size:12px">' + I.show(r.room, r.server) + '</span></small></div>'; }).join('') :
      '<h4>Oda kur</h4><p>Odayı bir kez kurup davet kodunu arkadaşlarınıza gönderin. Kodu bir kez giren kişi hep listenizde kalır, sonra kod gerekmez. Bir odada 2-4 kişi oynar.</p>' + (srv ? '<button class="txtbtn big go" id="inet-host">Oda kur</button><div style="margin-top:auto">' + srvLine + '</div>' : srvForm)) + '</div>' +
      '<div class="np"><h4>' + (rooms.length ? 'Başka bir odaya katıl' : 'Odaya katıl') + '</h4><p>Arkadaşınızın gönderdiği davet kodunu yapıştırın ya da yazın. Bunu yalnız bir kez yaparsınız.</p>' +
      '<div class="nrow"><input type="text" id="inet-code" maxlength="60" size="26" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXXX-XXXXX" aria-label="Davet kodu"><button class="txtbtn" id="inet-join">Katıl</button></div>' +
      (rooms.length && srv ? '<div class="nrow"><button class="txtbtn" id="inet-host">Yeni oda kur</button></div>' : '') +
      '<p style="margin-top:auto"><small>Adınız ve yarış bilgileri davet koduyla şifrelenir; kodu bilmeyen okuyamaz. Program açıkken odadaki arkadaşlarınız sizi açık görür. İstemezseniz odayı kaldırın.</small></p>' + (rooms.length ? srvLine : '') + '</div>';
    var on = function (id, f) { var e = $(id); if (e) e.addEventListener('click', f); }, enterKey = function (id, f) { var e = $(id); if (e) e.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') f(); }); };
    var each = function (name, f) { $$('#net-body [data-' + name + ']').forEach(function (b) { b.addEventListener('click', function () { f(rooms[+b.getAttribute('data-' + name)]); }); }); };
    function saveServer() {
      var s = I.cleanServer($('#inet-srv').value); if (!s) { APP.toast('Adres geçerli değil. Örnek: 203.0.113.5:47811', 3000); return; }
      waiting('Sunucu deneniyor…'); I.hello(s).then(function () { I.server(s); }, function () { APP.alert(ERR.sunucu); }).then(function () { if (inet && !R && visible()) inetHome(); });
    }
    function joinCode() { var c = I.parse($('#inet-code').value); if (c.err) { APP.toast(ERR[c.err], 4000); return; } connectRoom(rooms.some(function (r) { return r.room === c.room; }), c.room, c.server); }
    each('enter', function (r) { connectRoom(true, r.room, r.server); }); each('copy', function (r) { copyCode(r.room, r.server); });
    each('drop', function (r) { APP.confirm('Bu oda listenizden kaldırılsın mı? Yeniden girmek için davet kodu gerekir. Arkadaşlarınızın listesinde oda kalır.').then(function (ok) { if (ok) { APP.ODALAR.remove(r.room); if (inet && !R && visible()) inetHome(); } }); });
    on('#inet-host', function () { connectRoom(true, I.newRoom(), srv); }); on('#inet-save', saveServer); enterKey('#inet-srv', saveServer); on('#inet-join', joinCode); enterKey('#inet-code', joinCode);
    on('#inet-change', function () { APP.confirm('Kayıtlı sunucu adresi silinsin mi? Yeni adresi sonra yazabilirsiniz. Odalarınız kalır.').then(function (ok) { if (ok) { I.forget(); inetHome(); } }); });
    friends();
  }
  function copyCode(room, srv) {
    navigator.clipboard.writeText(APP.INTERNET.show(room, srv)).then(function () { APP.toast('Davet kodu kopyalandı.', 2000); }, function () { APP.toast('Kopyalanamadı. Kodu seçip Ctrl+C ile kopyalayın.', 3000); });
  }
  var DURUM = { oda: 'odada bekliyor', oyun: 'oyunda', acik: 'programı açık', '': 'kapalı' };
  // Arkadaş listesi ve Oyunlar sayfasındaki düğme, "kim var" bilgisi geldikçe yenilenir
  function friends() {
    var rooms = APP.ODALAR.list(), wait = [];
    rooms.forEach(function (r, i) {
      var list = APP.ODALAR.people(r.room), box = $('#net-body [data-fr="' + i + '"]');
      list.forEach(function (p) { if (p.s === 'oda') wait.push(p.n); });
      if (box) box.innerHTML = list.length ? list.map(function (p) { return '<div class="friend' + (p.s ? ' on' : '') + '"><i></i><b>' + esc(p.n) + '</b><small>' + (p.s ? DURUM[p.s] : 'kapalı, son: ' + APP.fmtDate(p.son)) + '</small></div>'; }).join('') : '<small>Henüz kimse katılmadı. Davet kodunu arkadaşınıza gönderin.</small>';
    });
    $('#inet-open small').textContent = wait.length ? wait.join(', ') + ' odada bekliyor' : 'Uzaktaki arkadaşlarınızla';
    if (R && R.net && visible()) renderRoom();
  }
  // asHost: odayı aç, açıksa katıl (kayıtlı ya da yeni oda). Değilse yalnız katıl (elle yazılan kod).
  function connectRoom(asHost, room, srv) {
    if (APP.ODALAR.full(room)) { APP.toast('Listenizde en çok 3 oda durabilir. Önce kullanmadığınız bir odayı kaldırın.', 4000); return; }
    var no = ++searchNo, id = rid(10), key = rid(20), net = APP.INTERNET.connect(room, srv, id, key); net.id = id; net.key = key; inet = true;
    waiting('Odaya bağlanılıyor…');
    if (!asHost) { enter(false, null, net); return; }
    net.create().then(function (o) {
      if (no !== searchNo || R || !visible()) { if (!o.err) net.bye(); return; }
      if (o.err && o.err[0] !== 'var') { inetHome(); APP.alert(ERR[o.err[0]] || 'Oda açılamadı.'); return; }
      if (!o.err) APP.ODALAR.add(room, srv);
      enter(!o.err, null, net);
    }).catch(function () { if (no === searchNo && visible()) { inetHome(); APP.alert(ERR.sunucu); } });
  }
  function home() {
    if (inet) { inetHome(); return; }
    K.view('net-lobby'); $('#net-title').textContent = 'Ağda yarış'; $('#net-user').textContent = APP.user().name; shownKey = '';
    var body = $('#net-body'), g = K.gdata().net; body.className = 'wide'; body.innerHTML = '<div class="np"><p>Ağ yardımcısı aranıyor…</p></div>';
    // Program yeni açıldıysa yardımcının başlaması birkaç saniye sürebilir
    var left = tok ? 6 : 0;
    (function find() { return hello().catch(function (e) { if (!left-- || R || !visible()) throw e; return new Promise(function (r) { setTimeout(r, 1000); }).then(find); }); })().then(function () {
      if (R || !visible()) return;
      body.className = '';
      body.innerHTML = '<div class="np"><h4>' + (wantCup ? 'Turnuva kur' : 'Yarış kur') + '</h4><p>' + (wantCup ? 'Beş oyun arka arkaya oynanır: ' + CUP.map(function (g) { return KINDS[g].toLocaleLowerCase('tr'); }).join(', ') + '. Her oyunda birinci ' + CUPPTS[0] + ', ikinci ' + CUPPTS[1] + ', üçüncü ' + CUPPTS[2] + ', dördüncü ' + CUPPTS[3] + ' puan alır.</p><p>' : '') + 'Bir kişi yarışı kurar, diğerleri kendi bilgisayarlarından katılır. En az 2, en çok 4 kişi yarışır.</p>' +
        '<p>İlk seferde Windows izin sorabilir: <b>Evet</b> deyin. Bu izin yalnızca bu programın yarış kapısını, yalnızca kendi ağınızdaki bilgisayarlara açar.</p>' +
        '<button class="txtbtn big go" id="net-host">' + (wantCup ? 'Turnuva kur' : 'Yarış kur') + '</button><p><small>' + (g.races ? 'Şimdiye kadar ' + g.races + ' ağ yarışına katıldınız, ' + g.wins + ' kez birinci oldunuz.' : 'Diğer bilgisayarlarda da aynı 10 Parmak sürümü kurulu ve açık olmalı.') + '</small></p></div>' +
        '<div class="np"><h4>Yarışa katıl</h4><p id="net-scan"></p><div id="net-rooms"></div><button class="txtbtn" id="net-rescan" style="align-self:flex-start">Yeniden ara</button>' +
        '<p style="margin-top:auto"><small>Listede çıkmazsa yarışı kuranın ekranında yazan adresi girin:</small></p><div class="nrow"><input type="text" id="net-ip" maxlength="15" placeholder="192.168.1.34" aria-label="Yarış adresi"><button class="txtbtn" id="net-join">Katıl</button></div></div>';
      $('#net-host').addEventListener('click', host); $('#net-rescan').addEventListener('click', search);
      $('#net-join').addEventListener('click', function () { join($('#net-ip').value.trim()); });
      $('#net-ip').addEventListener('keydown', function (e) { if (e.key === 'Enter') join(e.target.value.trim()); });
      search();
    }, function () {
      if (R || !visible()) return;
      body.innerHTML = '<div class="np"><h4>Ağda yarış şu an açılamıyor</h4><p>Bu bölüm, programla birlikte çalışan küçük bir ağ yardımcısına ihtiyaç duyar ve yardımcı yanıt vermedi.</p><p>Programı kapatın ve masaüstündeki <b>10 Parmak</b> kısayolundan yeniden açın. Sayfayı doğrudan tarayıcıda açtıysanız bu bölüm çalışmaz.</p><button class="txtbtn big" id="net-retry">Yeniden dene</button></div>';
      $('#net-retry').addEventListener('click', home);
    });
  }
  var searchNo = 0;
  function search() {
    var no = ++searchNo, tries = 0; $('#net-scan').textContent = 'Ağdaki yarışlar aranıyor…'; $('#net-rooms').innerHTML = '';
    call('ara').then(function poll() {
      return new Promise(function (r) { setTimeout(r, 400); }).then(function () { return call('bulunan'); }).then(function (o) {
        if (no !== searchNo || R || !visible() || !$('#net-rooms')) return;
        var list = (o.r || []).map(function (l) { var m = /^(\d+\.\d+\.\d+\.\d+)\.([\w-]+)\.(\d)\.(\d)$/.exec(l); return m && { ip: m[1], n: String(unb64(m[2]) || 'Yarış').slice(0, 20), c: +m[3], busy: m[4] === '1' }; }).filter(Boolean);
        $('#net-rooms').innerHTML = list.map(function (x) { var full = x.busy || x.c >= MAX; return '<button class="nroom" data-ip="' + x.ip + '"' + (full ? ' disabled' : '') + '><b>' + esc(x.n) + '</b><span>' + (x.busy ? 'yarış sürüyor' : x.c + ' / 4 oyuncu') + '</span></button>'; }).join('');
        $$('#net-rooms .nroom').forEach(function (b) { b.addEventListener('click', function () { join(b.getAttribute('data-ip')); }); });
        var done = o.bitti && o.bitti[0] === '1';
        $('#net-scan').textContent = done ? (list.length ? 'Katılmak istediğiniz yarışı seçin:' : 'Açık yarış bulunamadı. Biri yarış kurunca burada görünür.') : 'Ağdaki yarışlar aranıyor…';
        if (!done && ++tries < 40) return poll();
        setTimeout(function () { if (no === searchNo && !R && visible() && $('#net-rooms')) search2(no); }, 12000);
      });
    }).catch(function () { if (no === searchNo && $('#net-scan')) $('#net-scan').textContent = 'Arama yapılamadı. “Yeniden ara” düğmesine basın.'; });
  }
  function search2(no) { if (no === searchNo && document.activeElement !== $('#net-ip')) search(); }
  function join(ip) {
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) { APP.toast(ERR.adres, 3000); return; }
    searchNo++; enter(false, ip); waiting('Yarışa bağlanılıyor…');
  }
  function waiting(s) { $('#net-body').className = 'wide'; $('#net-body').innerHTML = '<div class="np"><p>' + s + '</p></div>'; shownKey = ''; }
  function host() {
    searchNo++; waiting('Yarış kuruluyor… Windows izin sorarsa <b>Evet</b> deyin.');
    call('kur', { ad: b64(APP.user().name.slice(0, 20)) }, 180000).then(function (o) {
      if (!visible()) { call('kapat').catch(function () {}); return; }
      if (o.err) { home(); APP.alert(ERR[o.err[0]] || 'Yarış kurulamadı.'); return; }
      enter(true, null); R.ips = o.ip || [];
    }).catch(function () { home(); APP.alert('Yarış kurulamadı. Programı kapatıp yeniden açın.'); });
  }
  function renderRoom() {
    var m = R.meta; if (!m) return;
    var here = Object.keys(R.players).map(function (i) { return R.players[i].u; }), away = R.net ? APP.ODALAR.people(R.net.room).filter(function (p) { return here.indexOf(p.id) < 0; }).map(function (p) { return [p.n, p.s]; }) : [];
    var ids = Object.keys(R.players), key = JSON.stringify([ids.map(function (i) { return R.players[i].n + R.players[i].kb + R.players[i].v; }), m.st, m.g, m.n, m.len, m.song, m.cup, R.host, away]);
    if (key === shownKey) return; shownKey = key;
    var seats = ''; for (var i = 0; i < MAX; i++) {
      var p = R.players[ids[i]];
      seats += p ? '<div class="nseat"><i style="background:' + COLORS[i][1] + '"></i><b>' + esc(p.n) + '</b>' + (ids[i] === R.id ? ' (siz)' : '') + '<small>' + esc(p.kb) + ' klavye</small></div>' : '<div class="nseat empty"><i></i>' + (away[i - ids.length] ? esc(away[i - ids.length][0]) + '<small>' + DURUM[away[i - ids.length][1]] + '</small>' : 'Boş yer') + '</div>';
    }
    var busy = m.st !== 'oda', lens = Object.keys(LENS), size = function (l) { return LENS[l] + ' (' + (piano(m.g) ? 'yaklaşık ' + APP.PIYANO_AG.sure[l] + ' sn' : m.g === 'duvar' ? BRICKS[l] + ' tuğla' : catching(m.g) ? counts(m.g)[l] + ' ' + whatOf(m.g) : l + ' harf') + ')'; }, sizeName = piano(m.g) ? 'Parça: ' : m.g === 'duvar' ? 'Duvar: ' : catching(m.g) ? 'Yarış: ' : 'Metin: ';
    if (m.cup) { size = function (l) { return LENS[l]; }; sizeName = 'Tur uzunluğu: '; } else if (coop(m.g)) sizeName = 'Zombi: ';
    var song = !m.cup && piano(m.g), tempo = { acemi: 'Yavaş', orta: 'Orta', ileri: 'Asıl hızı' };
    var late = lateOnes(m, ids), kindName = m.cup ? 'Turnuva' : KINDS[m.g];
    var right = R.host ?
      '<h4>' + (m.cup ? 'Turnuva' : 'Yarış') + ' ayarları</h4><div class="nrow">Oyun: ' + Object.keys(KINDS).map(function (k) { return '<button class="txtbtn' + (!m.cup && k === m.g ? ' on' : '') + '" data-g="' + k + '">' + KINDS[k] + '</button>'; }).join('') + '<button class="txtbtn' + (m.cup ? ' on' : '') + '" data-g="cup">Turnuva (5 oyun)</button></div>' + (m.cup ? '<div class="cup-steps">' + cupSteps({ i: -1 }) + '</div>' : coop(m.g) ? '<div class="net-coop">Bu oyunda rakip değil takımsınız, barikatı birlikte korursunuz.</div>' : '') +
      (song ? '<div class="nrow">Şarkı: <select id="net-song">' + window.SARKILAR.filter(function (s) { return !s.kendi; }).map(function (s) { return '<option value="' + s.id + '"' + (s.id === m.song ? ' selected' : '') + '>' + esc(s.ad) + ' • ' + ['', 'Kolay', 'Orta', 'Zor'][s.zor] + '</option>'; }).join('') + '</select></div>' : '') + '<div class="nrow">' + (song ? 'Tempo: ' : 'Düzey: ') + Object.keys(APP.LEVELS).map(function (k) { return '<button class="txtbtn' + (APP.levelOf(m.n) === k ? ' on' : '') + '" data-lv="' + k + '">' + (song ? tempo : { acemi: 'Acemi', orta: 'Orta', ileri: 'İleri' })[k] + '</button>'; }).join('') +
      (song ? '' : ' Seviye: <input type="number" id="net-lv" min="1" max="99" value="' + m.n + '">') + '</div>' +
      '<div class="nrow">' + sizeName + lens.map(function (l) { return '<button class="txtbtn' + (+l === m.len ? ' on' : '') + '" data-len="' + l + '">' + size(l) + '</button>'; }).join('') + '</div>' +
      '<button class="txtbtn big go" id="net-go"' + (ids.length < 2 || late.length ? ' disabled' : '') + '>' + (m.cup ? 'Turnuvayı başlat' : coop(m.g) ? 'Oyunu başlat' : 'Yarışı başlat') + '</button><p>' + (late.length ? 'Bu oyun için şu oyuncularda da 10 Parmak ' + NAMES[needs(m)] + ' ya da yenisi kurulu olmalı: <b>' + esc(late.join(', ')) + '</b>' : ids.length < 2 ? 'Başlamak için en az bir kişi daha katılmalı.' : ids.length + ' kişi hazır.') + '</p>' +
      (R.net ? '<div style="margin-top:auto"><small>Davet kodu (yeni bir arkadaş için, bir kez girmesi yeter):</small><div class="nrow"><span class="naddr">' + APP.INTERNET.show(R.net.room, R.net.server) + '</span><button class="txtbtn" id="inet-copy">Kopyala</button></div></div>' : R.ips && R.ips.length ? '<p style="margin-top:auto"><small>Arkadaşınız listede bu yarışı göremezse şu adresi yazsın:</small><br><span class="naddr">' + esc(R.ips[0]) + '</span>' + (R.ips.length > 1 ? ' <small>ya da ' + R.ips.slice(1, 3).map(esc).join(', ') + '</small>' : '') + '</p>' : '') :
      '<h4>Yarış ayarları</h4><p>Oyun: <b>' + kindName + '</b><br>' + (song ? 'Şarkı: <b>' + esc(songName(m.song)) + '</b><br>Tempo: ' + tempo[APP.levelOf(m.n)] : K.levelName(m.n)) + (!m.cup && m.g === 'birlikte' ? '<br>1. ve 3. oyuncu ezgiyi, 2. ve 4. oyuncu eşliği çalar.' : '') + '<br>' + sizeName + size(m.len) + '</p><p>' + (busy ? 'Yarış sürüyor, bitince yeni yarışa katılırsınız.' : 'Yarışı kuran kişinin başlatması bekleniyor…') + '</p>';
    $('#net-body').className = '';
    $('#net-body').innerHTML = '<div class="np"><h4>Yarışçılar (' + ids.length + ' / 4)</h4>' + seats + '<button class="txtbtn" id="net-leave" style="align-self:flex-start;margin-top:auto">' + (R.net ? 'Odadan çık' : R.host ? 'Yarışı kapat' : 'Yarıştan ayrıl') + '</button></div><div class="np">' + right + '</div>';
    $('#net-leave').addEventListener('click', function () { leave(); home(); });
    if ($('#inet-copy')) $('#inet-copy').addEventListener('click', function () { copyCode(R.net.room, R.net.server); });
    if (!R.host) return;
    $('#net-go').addEventListener('click', begin);
    $$('#net-body [data-lv]').forEach(function (b) { b.addEventListener('click', function () { m.n = APP.LEVELS[b.getAttribute('data-lv')].from; renderRoom(); }); });
    $$('#net-body [data-g]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-g'); m.cup = k === 'cup' ? { i: 0, p: {} } : null; if (!m.cup) m.g = k; renderRoom(); }); });
    $$('#net-body [data-len]').forEach(function (b) { b.addEventListener('click', function () { m.len = +b.getAttribute('data-len'); renderRoom(); }); });
    if ($('#net-song')) $('#net-song').addEventListener('change', function (e) { m.song = e.target.value; renderRoom(); });
    if ($('#net-lv')) $('#net-lv').addEventListener('change', function (e) { m.n = Math.min(99, Math.max(1, Math.round(+e.target.value) || 1)); shownKey = ''; renderRoom(); });
  }

  APP.NET = {
    where: function (room) { return !(R && R.net && R.net.room === room) ? 'acik' : R.meta && R.meta.st === 'yaris' ? 'oyun' : 'oda'; },
    friends: friends,
    toRoom: toRoom,
    esc: function () {
      if (R && R.race && R.race.shown) { toRoom(); return; }
      if (R && R.local) { holdSolo(); return; }
      APP.confirm('Yarış sürüyor. Ayrılmak istiyor musunuz?').then(function (ok) { if (ok) { leave(); home(); } else $('#game-input').focus({ preventScroll: true }); });
    },
    // Geri düğmesi ve Esc: ağ ekranlarındaysa burada karşılanır
    back: function () {
      if (R && R.race) { APP.NET.esc(); return true; }
      if (R) { leave(); home(); return true; }
      if (visible()) searchNo++;
      return false;
    }
  };
  document.addEventListener('DOMContentLoaded', function () {
    $('#net-open').addEventListener('click', function () { open(false); }); $('#cup-open').addEventListener('click', function () { open(true); }); $('#inet-open').addEventListener('click', openInet);
    $('#net-again').addEventListener('click', toRoom);
    $('#net-quit').addEventListener('click', quit); window.addEventListener('blur', holdSolo);
  });
  window.addEventListener('pagehide', function () { if (R) leave(); });
})();
