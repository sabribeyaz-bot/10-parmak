// 10 Parmak — İnternette oynama: oda kodu, şifreleme ve oyun sunucusuyla (sunucu/) konuşma.
// Yarışın kuralları ve ekranları agyaris.js'tedir. Oyuncu ve yarış bilgisi burada oda koduyla şifrelenir;
// sunucu ve aradaki ağlar içeriği okuyamaz. Sunucu adresi programa yazılı değildir, davet koduyla gelir.
(function () {
  'use strict';
  var APP = window.APP, HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', KAYIT = 'onparmak_sunucu', PORT = 47811;
  var enc = new TextEncoder(), dec = new TextDecoder();

  // Davet kodu: 8 harflik oda kodu + 10 harflik sunucu adresi (IPv4, kapı ve 2 bit denetim)
  function check(b) { return b.reduce(function (a, x) { return (a * 7 + x) % 251; }, 3) % 4; }
  function packServer(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}):(\d{1,5})$/.exec(s), b = [m[1], m[2], m[3], m[4], m[5] >> 8, m[5] & 255].map(Number);
    var v = b.reduce(function (a, x) { return a * 256n + BigInt(x); }, 0n) * 4n + BigInt(check(b)), o = '';
    for (var i = 0; i < 10; i++) { o = HARF[Number(v % 32n)] + o; v /= 32n; } return o;
  }
  function unpackServer(t) {
    var v = 0n, b = []; for (var i = 0; i < 10; i++) v = v * 32n + BigInt(HARF.indexOf(t[i]));
    var c = Number(v % 4n); v /= 4n; for (i = 0; i < 6; i++) { b.unshift(Number(v % 256n)); v /= 256n; }
    return check(b) === c ? cleanServer(b.slice(0, 4).join('.') + ':' + (b[4] * 256 + b[5])) : null;
  }
  function cleanServer(s) {
    var m = /^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{1,5}))?$/.exec(String(s || '').trim()), p = m && +(m[2] || PORT);
    return m && p > 0 && p < 65536 && m[1].split('.').every(function (x) { return +x < 256; }) ? m[1].split('.').map(Number).join('.') + ':' + p : null;
  }
  function server(s) {
    try { if (s) localStorage.setItem(KAYIT, s); return cleanServer(localStorage.getItem(KAYIT)); } catch (e) { return cleanServer(s); }
  }
  function newRoom() { var a = new Uint8Array(8); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return HARF[x % 32]; }).join(''); }
  function show(room, srv) { var t = room + (srv ? packServer(srv) : ''); return t.replace(/^(.{4})(.{4})(.{5})?(.{5})?$/, function (_, a, b, c, d) { return [a, b, c, d].filter(Boolean).join('-'); }); }
  // Dönen: { room, server } ya da { err }
  function parse(text) {
    var t = String(text || '').toUpperCase().replace(/[^A-Z0-9İ]/g, '');
    if (!/^[A-HJ-NP-Z2-9]+$/.test(t) || (t.length !== 8 && t.length !== 18)) return { err: 'kod' };
    var s = t.length === 18 ? unpackServer(t.slice(8)) : server();
    return s ? { room: t.slice(0, 8), server: s } : { err: t.length === 18 ? 'kod' : 'kisakod' };
  }

  function b64(u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { var t = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }

  function post(srv, what, form, ms) {
    var body = Object.keys(form).map(function (k) { return k + '=' + form[k]; }).join('\n'), ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, ms || 6000);
    return fetch('http://' + srv + '/10p/' + what, { method: 'POST', body: body, signal: ac.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: !!form.bye }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status); return r.text();
    }).then(function (s) {
      clearTimeout(t); var o = {};
      s.split('\n').forEach(function (l) { var i = l.indexOf('='); if (i > 0) (o[l.slice(0, i)] = o[l.slice(0, i)] || []).push(l.slice(i + 1)); });
      return o;
    }, function (e) { clearTimeout(t); throw e; });
  }

  // Oda bağlantısı: sync() yerel ağ yardımcısının yanıtıyla aynı biçimde, şifresi çözülmüş nesneler döndürür
  function connect(room, srv, id, key) {
    var ready = crypto.subtle.importKey('raw', enc.encode(room), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('10parmak-oda-1'), iterations: 200000 }, k, 384);
    }).then(function (bits) {
      var u = new Uint8Array(bits); N.oda = b64(u.slice(32));
      return crypto.subtle.importKey('raw', u.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    });
    var sentMeta = null, sentLock = null, mno = '', meta = null;
    function seal(o, who) { return ready.then(function (k) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode(who) }, k, enc.encode(JSON.stringify(o))).then(function (c) { var u = new Uint8Array(12 + c.byteLength); u.set(iv); u.set(new Uint8Array(c), 12); return b64(u); }); }); }
    function open(s, who) { return ready.then(function (k) { var u = unb64(s); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12), additionalData: enc.encode(who) }, k, u.slice(12)); }).then(function (p) { return JSON.parse(dec.decode(p)); }).catch(function () { return null; }); }
    var N = {
      room: room, server: srv, oda: '',
      create: function () { return ready.then(function () { return post(srv, 'kur', { oda: N.oda, id: id, key: key, d: '' }, 8000); }); },
      sync: function (my, m, lock) {
        var js = m && JSON.stringify(m), fresh = m && (js !== sentMeta || lock !== sentLock);
        return Promise.all([seal(my, id), fresh ? seal(m, 'meta') : null]).then(function (a) {
          var f = { oda: N.oda, id: id, key: key, d: a[0], mno: mno }, t0; if (fresh) { f.meta = a[1]; f.kilit = lock ? 1 : 0; }
          t0 = performance.now();
          return post(srv, 'esitle', f).then(function (o) {
            o.t0 = t0; o.t1 = performance.now(); if (o.err) return o;
            if (fresh) { sentMeta = js; sentLock = lock; }
            var got = o.meta && o.meta[0];
            return Promise.all([got ? open(got, 'meta') : null].concat((o.p || []).map(function (l) { var i = l.indexOf('.'), who = l.slice(0, i); return open(l.slice(i + 1), who).then(function (d) { return [who, d]; }); }))).then(function (r) {
              if (r[0]) { meta = r[0]; mno = o.mno[0]; }
              o.metaObj = meta; o.players = r.slice(1); return o;
            });
          });
        });
      },
      bye: function () { if (N.oda) post(srv, 'esitle', { oda: N.oda, id: id, key: key, d: '', bye: 1 }).catch(function () {}); }
    };
    return N;
  }
  APP.INTERNET = { ok: !!(window.crypto && crypto.subtle), server: server, forget: function () { try { localStorage.removeItem(KAYIT); } catch (e) {} }, cleanServer: cleanServer, newRoom: newRoom, show: show, parse: parse, connect: connect, hello: function (s) { return post(s, 'selam', {}, 6000).then(function (o) { if (!o.program || o.program[0] !== '10parmak') throw new Error('baska'); }); } };
})();
