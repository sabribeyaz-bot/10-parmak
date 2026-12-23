// 10 Parmak — Kullanıcı kayıtlarının dosyadaki kopyası.
// Tarayıcı deposu tarayıcıya özeldir ve silinebilir. "10 Parmak.cmd" ile açılınca yardımcı (ag_yardimcisi.ps1)
// aynı kayıtları %LOCALAPPDATA%\10Parmak-Kayit içinde de tutar; yeni sürüm ya da başka tarayıcı kullanıcıları oradan alır.
(function () {
  'use strict';
  var APP = window.APP, Y = APP.YARDIMCI, ready = false, looking = !!(Y && Y.on), timer = 0, busy = false, dirty = false, PART = 12000;
  APP.KAYIT = { searching: function () { return looking; } };
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {} // tarayıcı yer açarken silmesin
  if (!Y || !Y.on || !window.CompressionStream) { looking = false; return; }

  function pipe(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function pack(o) {
    return pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('gzip')).then(function (a) {
      var s = ''; for (var i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    });
  }
  function unpack(s) {
    var b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return pipe(a, new DecompressionStream('gzip')).then(function (u) { return JSON.parse(new TextDecoder().decode(u)); });
  }
  function low(s) { return String(s).toLocaleLowerCase('tr'); }
  // Dosyadaki kullanıcıları buradakilere ekler; ikisinde de olanların sonuçları birleşir. Değişen bir şey varsa true
  function merge(f) {
    var db = APP.db(); if (!f || !Array.isArray(f.users) || f.store === db.store) return false; // aynı tarayıcının kopyası: buradaki zaten güncel
    var newer = (f.saved || 0) > (db.saved || 0), empty = !db.users.length;
    Object.keys(f.gone || {}).forEach(function (id) { db.gone[id] = f.gone[id]; });
    f.users.forEach(function (u) {
      if (!u || !u.id || !u.name || db.gone[u.id]) return; u = APP.fixUser(u) || u;
      var ex = db.users.filter(function (x) { return x.id === u.id; })[0] || db.users.filter(function (x) { return low(x.name) === low(u.name); })[0];
      if (!ex) { db.users.push(u); return; }
      if (newer && ex.id === u.id && ex.id !== db.activeUserId) { APP.mergeUser(u, ex); Object.assign(ex, u); } else APP.mergeUser(ex, u);
    });
    if (empty && f.settings) Object.assign(db.settings, f.settings);
    return true;
  }
  function write() {
    timer = 0; if (!ready) return; if (busy) { dirty = true; return; } busy = true; dirty = false;
    var d = APP.db(), copy = Object.assign({}, d, { activeUserId: null });
    pack(copy).then(function (s) {
      var n = Math.ceil(s.length / PART), i = 0;
      return (function next() { return i < n ? Y.call('yaz', { i: i, n: n, d: s.slice(i * PART, ++i * PART) }).then(function (o) { if (!o.ok) throw new Error('yaz'); return next(); }) : null; })();
    }).catch(function () { dirty = true; }).then(function () { busy = false; if (dirty && !timer) timer = setTimeout(write, 15000); });
  }
  APP.onSave = function () { if (ready && !timer) timer = setTimeout(write, 1500); };
  document.addEventListener('visibilitychange', function () { if (document.hidden && timer) { clearTimeout(timer); write(); } });

  function done() { looking = false; if (!APP.user()) APP.renderUsers(); }
  var tries = 0;
  function read() {
    Y.hello().then(function () { return Y.call('oku', null, 8000); }).then(function (o) {
      if (!o.ok) throw new Error('oku');
      return o.d ? unpack(o.d[0]).catch(function () { return null; }) : null; // bozuk dosyanın yerine buradaki kayıt yazılır
    }).then(function (f) { ready = true; merge(f); if (APP.db().users.length) APP.save(); done(); }).catch(function () { // yardımcı geç açılabilir
      if (++tries < 6) setTimeout(read, 1500); else done();
    });
  }
  document.addEventListener('DOMContentLoaded', function () { setTimeout(read, 300); });
})();
