// 10 Parmak — Arkadaş odaları: davet kodu bir kez girilir, oda ve arkadaşlar listede kalır, kimin açık olduğu görünür.
// Oyun sunucusu değişmeden çalışır: her odanın yanında, aynı koddan türetilen küçük bir "kim var" odası tutulur.
// Oda kodları yalnızca bu bilgisayarda durur; yedeklere ve kullanıcı dosyalarına girmez.
(function () {
  'use strict';
  var APP = window.APP, KAYIT = 'onparmak_odalar', EN_COK = 3, KISI = 12, ARALIK = 5000, TAZE = 14000;
  // EN_COK: sunucu bir internet adresinden en çok 4 oda açtırır (3 "kim var" odası + oynanan oda)
  var bag = {}, sahip = null, sonTus = 0; // bag: oda kodu -> { N, var, t, gor: {kişi: {n, s, son}} }

  function rid(n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += (x % 36).toString(36); }); return s; }
  function hepsi() { try { var o = JSON.parse(localStorage.getItem(KAYIT)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  // Kullanıcının kaydı: { id, odalar: [{ room, server, kisi: {kimlik: [ad, son görülme]} }] }, son kullanılan oda başta
  function benim() { var u = APP.user(), k = u && hepsi()[u.id]; return k && k.id && Array.isArray(k.odalar) ? k : { id: rid(10), odalar: [] }; }
  function yaz(k) { var u = APP.user(), h = hepsi(); if (!u) return; h[u.id] = k; try { localStorage.setItem(KAYIT, JSON.stringify(h)); } catch (e) { /* yer yoksa oda yalnız bu açılışta çalışır */ } }
  function bul(k, room) { return k.odalar.filter(function (o) { return o.room === room; })[0]; }

  function add(room, server) {
    var k = benim(), o = bul(k, room) || { room: room, server: server, kisi: {} };
    o.server = server; k.odalar = [o].concat(k.odalar.filter(function (x) { return x !== o; })).slice(0, EN_COK); yaz(k); tazele();
  }
  function remove(room) { var k = benim(); k.odalar = k.odalar.filter(function (o) { return o.room !== room; }); yaz(k); tazele(); }
  // [{ id, n, s: 'oda' | 'oyun' | 'acik' | '' (kapalı), son }], önce açık olanlar
  function people(room) {
    var o = bul(benim(), room), b = bag[room], t = Date.now(); if (!o) return [];
    return Object.keys(o.kisi).map(function (id) { var g = b && b.gor[id], on = g && t - g.son < TAZE; return { id: id, n: on ? g.n : o.kisi[id][0], s: on ? g.s : '', son: o.kisi[id][1] }; })
      .sort(function (a, c) { var p = { oda: 0, oyun: 1, acik: 2, '': 3 }; return p[a.s] - p[c.s] || c.son - a.son; });
  }

  // ------------------------------------------------------------------ kim var
  function kes(room) { var b = bag[room]; if (!b) return; delete bag[room]; clearTimeout(b.t); b.N.bye(); }
  function tazele() {
    var u = APP.user(), I = APP.INTERNET, k = u && I.ok ? benim() : { odalar: [] }, ad = u ? u.id : null;
    if (ad !== sahip) { Object.keys(bag).forEach(kes); sahip = ad; }
    Object.keys(bag).forEach(function (r) { if (!bul(k, r)) kes(r); });
    k.odalar.forEach(function (o) {
      if (bag[o.room]) return;
      var b = bag[o.room] = { N: I.connect(o.room + '-kimvar', o.server, rid(10), rid(20)), var: false, t: 0, gor: {} }; tur(o.room, b);
    });
  }
  function tur(room, b) {
    var sonra = function (ms) { if (bag[room] === b) b.t = setTimeout(function () { tur(room, b); }, ms); };
    // Oda yoksa açılır, varsa ('var') katılınır
    (b.var ? Promise.resolve({}) : b.N.create()).then(function (o) {
      if (bag[room] !== b) { b.N.bye(); return; }
      if (o.err && o.err[0] !== 'var') { sonra(30000); return; }
      b.var = true;
      return b.N.sync({ n: APP.user().name.slice(0, 20), k: benim().id, s: APP.NET.where(room) }, null, false).then(function (o) {
        if (bag[room] !== b) { b.N.bye(); return; }
        if (o.err) { var yok = o.err[0] === 'yok'; b.var = false; sonra(yok ? 200 + Math.random() * 1500 : 30000); return; }
        gorulen(room, b, o.players); sonra(ARALIK);
      });
    }).catch(function () { sonra(15000); });
  }
  function gorulen(room, b, list) {
    var k = benim(), o = bul(k, room), t = Date.now(), degisti = false; if (!o) return;
    list.forEach(function (p) {
      var d = p[1]; if (!d || !/^[0-9a-z]{10}$/.test(d.k) || d.k === k.id) return;
      var n = String(d.n || 'Oyuncu').slice(0, 20), s = d.s === 'oda' || d.s === 'oyun' ? d.s : 'acik', eski = b.gor[d.k], kayit = o.kisi[d.k];
      if (!kayit && Object.keys(o.kisi).length >= KISI) return;
      b.gor[d.k] = { n: n, s: s, son: t, haber: s === 'oda' && !!eski && eski.haber };
      if (!kayit || kayit[0] !== n || t - kayit[1] > 60000) { o.kisi[d.k] = [n, t]; degisti = true; }
    });
    if (degisti) yaz(k);
    haber(room, b, t); APP.NET.friends();
  }
  // Arkadaş odaya girince bir kez haber verilir; o sırada yazı yazılıyorsa bitmesi beklenir
  function haber(room, b, t) {
    if (APP.NET.where(room) !== 'acik' || t - sonTus < 8000) return;
    var yeni = Object.keys(b.gor).filter(function (id) { var g = b.gor[id]; return g.s === 'oda' && t - g.son < TAZE && !g.haber; }); if (!yeni.length) return;
    yeni.forEach(function (id) { b.gor[id].haber = true; });
    APP.toast(yeni.map(function (id) { return b.gor[id].n; }).join(', ') + ' odada sizi bekliyor. Oyunlar > İnternette oyna', 6000);
  }

  document.addEventListener('keydown', function () { sonTus = Date.now(); }, true);
  document.addEventListener('DOMContentLoaded', function () { setInterval(tazele, 2000); });
  window.addEventListener('pagehide', function () { Object.keys(bag).forEach(kes); sahip = null; });
  APP.ODALAR = { list: function () { return APP.user() ? benim().odalar : []; }, me: function () { return benim().id; }, full: function (room) { var k = benim(); return !bul(k, room) && k.odalar.length >= EN_COK; }, add: add, remove: remove, people: people };
})();
