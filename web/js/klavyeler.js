// Klavye modelleri: gerçek klavyelerin çizimi. Harflerin yeri klavye.js'teki düzenden (F, Q1, Q2, Q3) gelir, burada yalnız dış görünüş vardır.
// Bütün ölçüler gerçek boyda pikseldir (1 tuş adımı = U); çizim, konduğu yere sığacak kadar küçültülür.
(function () {
  'use strict';
  var APP = window.APP, U = 79.2, ARA = 7.2, X0 = 19;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---- alt sıralar: [tuş kimliği ('' = yalnız görüntü), etiket, genişlik]; toplam 15, sağında ok tuşu olanlarda 12 ya da 13
  function cift(a, b, c, d) { return '<span class="mk-cift"><i>' + a + '</i><s></s><b>' + b + '</b><i>' + c + '</i><i>' + d + '</i></span>'; }
  var WIN = '<svg class="mk-win" viewBox="0 0 16 16"><path d="M1 1h6.4v6.4H1zM8.6 1H15v6.4H8.6zM1 8.6h6.4V15H1zM8.6 8.6H15V15H8.6z"/></svg>';
  var ALT = {
    mx: [['lctrl', 'ctrl', 1.265, 'sol'], ['lwin', cift('opt', 'start', '⌥', '⊞'), 1.275], ['lalt', cift('cmd', 'alt', '⌘', 'alt'), 1.365], ['space', '', 6.5], ['altgr', cift('alt', 'gr', '⌥', 'alt gr'), 1.41], ['', 'fn', 1.04], ['rctrl', cift('opt', 'ctrl', '⌥', 'ctrl'), 2.145]],
    mxmini: [['', 'fn', 1], ['lctrl', 'ctrl', 1.1], ['lwin', cift('opt', 'start', '⌥', '⊞'), 1.2], ['lalt', cift('cmd', 'alt', '⌘', 'alt'), 1.25], ['space', '', 5], ['altgr', cift('alt', 'gr', '⌥', 'alt gr'), 1.3], ['rctrl', 'ctrl', 1.15]],
    pc: [['lctrl', 'Ctrl', 1.25], ['lwin', WIN, 1.25], ['lalt', 'Alt', 1.25], ['space', '', 6.25], ['altgr', 'Alt Gr', 1.25], ['rwin', WIN, 1.25], ['menu', '☰', 1.25], ['rctrl', 'Ctrl', 1.25]],
    oyun: [['lctrl', 'Ctrl', 1.25], ['lwin', WIN, 1.25], ['lalt', 'Alt', 1.25], ['space', '', 6.25], ['altgr', 'Alt Gr', 1.25], ['', 'Fn', 1.25], ['menu', '☰', 1.25], ['rctrl', 'Ctrl', 1.25]],
    mac: [['lctrl', 'control', 1.5, 'sol'], ['lalt', '<em>⌥</em>option', 1.25, 'sol'], ['lwin', '<em>⌘</em>command', 1.5, 'sag'], ['space', '', 6.5], ['rwin', '<em>⌘</em>command', 1.5, 'sol'], ['altgr', '<em>⌥</em>option', 1.25, 'sag'], ['rctrl', 'control', 1.5, 'sag']],
    k2: [['lctrl', 'control', 1.25], ['lalt', 'option', 1.25], ['lwin', 'command', 1.25], ['space', '', 6.25], ['altgr', 'alt gr', 1], ['', 'fn', 1], ['rctrl', 'ctrl', 1]],
    dizustu: [['', 'Fn', 1], ['lctrl', 'Ctrl', 1.25], ['lwin', WIN, 1], ['lalt', 'Alt', 1], ['space', '', 5.5], ['altgr', 'AltGr', 1.15], ['rctrl', 'Ctrl', 1.1]]
  };
  // ---- özel tuşların yazıları
  var YAZI = {
    kucuk: { bksp: ['backspace', 'sag'], tab: ['tab', 'sol'], caps: ['caps lock', 'sol'], enter: 'enter', lshift: ['shift', 'sol'], rshift: ['shift', 'sag'] },
    mac: { bksp: ['delete', 'sag'], tab: ['tab', 'sol'], caps: ['caps lock', 'sol'], enter: 'return', lshift: ['shift', 'sol'], rshift: ['shift', 'sag'] },
    pc: { bksp: ['⟵ Backspace', 'sol'], tab: ['Tab ↹', 'sol'], caps: ['Caps Lock', 'sol'], enter: 'Enter ↵', lshift: ['⇧ Shift', 'sol'], rshift: ['⇧ Shift', 'sol'] }
  };
  function ikon(a, i) { return '<span class="mk-fn">' + a + '<i>f' + i + '</i></span>'; }
  var FN = {
    mx: ['☀-', '☀+', '▢▢', '⌨-', '⌨+', '🎙', '☺', '▣', '⏯', '🔇', '🔉', '🔊'],
    mac: ['☀-', '☀+', '▢▢', '⌕', '🎙', '☾', '⏮', '⏯', '⏭', '🔇', '🔉', '🔊']
  };
  var NAV = { kucuk: ['insert', 'home', 'page<i>up</i>', 'delete', 'end', 'page<i>down</i>'], mac: ['fn', 'home', 'page<i>up</i>', 'delete ⌦', 'end', 'page<i>down</i>'], pc: ['Insert', 'Home', 'Page<i>Up</i>', 'Delete', 'End', 'Page<i>Down</i>'] };
  var ALTYAZI = { 7: 'home', 8: '▲', 9: 'pg up', 4: '◀', 5: '', 6: '▶', 1: 'end', 2: '▼', 3: 'pg dn' };

  // form: tam (sayı takımlı), tkl (sayı takımsız), k75 (sıkışık, 16 sütun), mini (dizüstü gibi 15 sütun), k60 (F tuşu yok)
  // yapi: ada (alçak, ayrık tuş) ya da mek (yüksek mekanik tuş); isik: harfler gökkuşağı renginde yanar
  var MODELLER = [
    { id: 'standart', ad: 'Standart', not: 'Programın kendi klavyesi, iri tuşlu' },
    { id: 'mxkeyss', ad: 'Logitech MX Keys S', not: 'Alçak, çukur tuşlu, sayı takımlı', form: 'tam', yapi: 'ada', alt: 'mx', yazi: 'kucuk', fn: 'mx', ust: 43, marka: 'logi' },
    { id: 'mxmini', ad: 'Logitech MX Keys Mini', not: 'MX Keys’in küçük boyu, açık gri', form: 'mini', yapi: 'ada', alt: 'mxmini', yazi: 'kucuk', fn: 'mx', ust: 43, marka: 'logi' },
    { id: 'k120', ad: 'Logitech K120', not: 'Ofislerde en sık görülen siyah klavye', form: 'tam', yapi: 'mek', alt: 'pc', yazi: 'pc', marka: 'logitech', led: 1 },
    { id: 'magic', ad: 'Apple Magic Keyboard', not: 'Beyaz tuşlar, alüminyum gövde', form: 'tam', yapi: 'ada', alt: 'mac', yazi: 'mac', fn: 'mac' },
    { id: 'thinkpad', ad: 'Lenovo ThinkPad', not: 'Dizüstü düzeni, kırmızı TrackPoint', form: 'mini', yapi: 'ada', alt: 'dizustu', yazi: 'pc', trackpoint: 1 },
    { id: 'blackwidow', ad: 'Razer BlackWidow V4', not: 'Oyuncu klavyesi, yeşil ışıklı', form: 'tam', yapi: 'mek', alt: 'oyun', yazi: 'pc', marka: 'RAZER', led: 1, teker: 1 },
    { id: 'k70', ad: 'Corsair K70', not: 'Alüminyum gövde, gökkuşağı ışık', form: 'tam', yapi: 'mek', alt: 'pc', yazi: 'pc', marka: 'CORSAIR', led: 1, teker: 1, isik: 1 },
    { id: 'apexpro', ad: 'SteelSeries Apex Pro TKL', not: 'Sayı takımsız, gökkuşağı ışık', form: 'tkl', yapi: 'mek', alt: 'oyun', yazi: 'pc', marka: 'steelseries', isik: 1 },
    { id: 'k2', ad: 'Keychron K2', not: 'Gri mekanik tuşlar, turuncu Esc', form: 'k75', yapi: 'mek', alt: 'k2', yazi: 'kucuk' },
    { id: 'alloy60', ad: 'HyperX Alloy Origins 60', not: 'En küçük boy, F tuşu ve ok tuşu yok', form: 'k60', yapi: 'mek', alt: 'oyun', yazi: 'pc', isik: 1 }
  ];
  function model(id) { return MODELLER.filter(function (m) { return m.id === id; })[0] || MODELLER[0]; }

  // Köşeleri yuvarlatılmış çokgen: iki satıra yayılan Enter tuşu için
  function yol(p, r) {
    var d = '', n = p.length;
    p.forEach(function (b, i) {
      var a = p[(i + n - 1) % n], c = p[(i + 1) % n];
      function git(q) { var dx = q[0] - b[0], dy = q[1] - b[1], u = Math.hypot(dx, dy), k = Math.min(r, u / 2) / u; return (b[0] + dx * k).toFixed(1) + ' ' + (b[1] + dy * k).toFixed(1); }
      d += (i ? 'L' : 'M') + git(a) + 'Q' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + ' ' + git(c);
    });
    return d + 'Z';
  }

  function ciz(kap, duzen, m, en, boy) {
    var L = window.KLAVYE.LAYOUTS[duzen], h = '', mek = m.yapi === 'mek', yz = YAZI[m.yazi], ust = m.ust || 0;
    var sutun = { tam: 22.36, tkl: 18.176, k75: 16, mini: 15, k60: 15 }[m.form], W = Math.round(X0 * 2 + sutun * U - ARA);
    var alcakFn = !mek, fnBoy = alcakFn ? 50 : 72, fnY = ust + (m.marka && mek ? 40 : X0);
    if (m.form === 'k60') fnY = X0;
    var satir0 = m.form === 'k60' ? fnY : fnY + (alcakFn ? 54 : m.form === 'k75' ? U : U + 14), H = Math.round(satir0 + 5 * U + 12);
    function y(r) { return satir0 + r * U; }
    // Bir tuş: id boşsa yalnız görüntüdür. w ve h tuş adımı cinsinden, x piksel
    function tus(id, cls, x, ty, w, th, ic, par) {
      var gen = w * U - ARA;
      h += '<div class="key mk ' + cls + (par ? ' mk-' + par : '') + '"' + (id ? ' data-id="' + id + '"' : '') + ' style="left:' + x.toFixed(1) + 'px;top:' + ty.toFixed(1) + 'px;width:' + gen.toFixed(1) + 'px;height:' + th.toFixed(1) + 'px' +
        (m.isik ? ';--ton:' + Math.round((x + gen / 2) / W * 300) : '') + '">' + ic + (par ? '<u></u>' : '') + (id ? '<span class="heat"></span>' : '') + '</div>';
    }
    function ozel(id, cls, x, ty, w, yazi, hiza, th) { tus(id, 'mk-o ' + cls + (hiza ? ' mk-' + hiza : ''), x, ty, w, th || 72, '<span class="mk-y">' + yazi + '</span>'); }

    // F tuşları
    if (m.form !== 'k60') {
      var fn = m.fn && FN[m.fn], ad = function (i) { return fn ? ikon(fn[i], i + 1) : 'F' + (i + 1); };
      if (m.form === 'k75' || mek && m.form !== 'mini') {
        ozel('', 'mk-esc', X0, fnY, 1, m.yazi === 'pc' ? 'Esc' : 'esc', '', fnBoy);
        for (var i = 0; i < 12; i++) ozel('', 'mk-f mk-g' + (i >> 2), X0 + (m.form === 'k75' ? i + 1 : i + 2 + (i >> 2) * 0.5) * U, fnY, 1, ad(i), '', fnBoy);
        if (m.form === 'k75') ['▣', 'del', '☼'].forEach(function (t, j) { ozel('', 'mk-f', X0 + (13 + j) * U, fnY, 1, t, '', fnBoy); });
      } else {
        ozel('', 'mk-esc', X0, fnY, 1.313, m.yazi === 'pc' ? 'Esc' : 'esc', '', fnBoy);
        for (i = 0; i < 12; i++) ozel('', 'mk-f', X0 + 104 + i * U, fnY, 1, ad(i), '', fnBoy);
        ozel('', 'mk-f', X0 + 104 + 12 * U, fnY, 1.6, m.id === 'thinkpad' ? 'Delete' : m.yazi === 'mac' ? '⏏' : '🔒', '', fnBoy);
      }
    }

    // Harf bölümü
    var sikisik = m.form === 'k75', ent = null, kendi = {}; // kendi tuşu olan işaret (< >) başka tuşun köşesine yazılmaz
    Object.keys(L.keys).forEach(function (id) { var k = L.keys[id]; if (!k.special) kendi[k.lo] = kendi[k.up] = 1; });
    L.rows.slice(0, 4).forEach(function (row, ri) {
      var x = X0;
      row.forEach(function (k) {
        var w = k.w; if (sikisik && k.id === 'rshift') w -= 1; // yanına yukarı ok gelir
        if (k.gap) { x += w * U; return; }
        if (k.id === 'enter') { ent = ent || { sag: X0 + 15 * U - ARA, r0: ri }; ent['x' + ri] = x; ent.r1 = ri; }
        else if (k.special) {
          var t = yz[k.id], tek = w < 1.1;
          ozel(k.id, 'mk-' + k.id, x, y(ri), w, tek ? { bksp: '⟵', rshift: '⇧' }[k.id] || t[0] : t[0], tek ? '' : t[1]);
        } else {
          var harf = k.up && k.up === k.lo.toLocaleUpperCase('tr') && k.up !== k.lo, ag = kendi[k.ag] ? '' : k.ag;
          tus(k.id, 'mk-h' + (k.bump ? ' mk-cik' : ''), x, y(ri), w, 72, '<span class="mk-c"></span><b>' + esc(harf ? k.up : k.lo) + '</b>' + (harf || !k.up ? '' : '<i class="mk-u">' + esc(k.up) + '</i>') + (ag ? '<i class="mk-a">' + esc(ag) + '</i>' : ''), k.f);
        }
        x += w * U;
      });
    });
    // Enter tek parça çizilir: üst ve alt satırdaki sol kenarı farklı olabilir
    var a = ent['x' + ent.r0], b = ent['x' + ent.r1], sol = Math.min(a, b), ew = ent.sag - sol, y1 = (ent.r1 - ent.r0) * U, eh = y1 + 72, dip = 3;
    function enterYol(d, alt) {
      var A = a - sol + d, B = b - sol + d, R = ew - d, basamak = a <= b ? 72 - d - alt : y1 + d;
      return yol(ent.r0 === ent.r1 || a === b ? [[A, d], [R, d], [R, eh - d - alt], [A, eh - d - alt]] : [[A, d], [R, d], [R, eh - d - alt], [B, eh - d - alt], [B, basamak], [A, basamak]], mek ? 8 : 11);
    }
    tus('enter', 'mk-o mk-enter', sol, y(ent.r0), (ew + ARA) / U, eh, '<svg width="' + ew.toFixed(1) + '" height="' + (eh + dip) + '"><path class="e0" transform="translate(0 ' + dip + ')" d="' + enterYol(0, 0) + '"/><path class="e1" d="' + enterYol(0, 0) + '"/>' + (mek ? '<path class="e2" d="' + enterYol(6, 6) + '"/>' : '') + '</svg><span class="mk-y" style="left:' + (Math.max(a, b) - sol) + 'px;height:' + (a < b || ent.r0 === ent.r1 ? 72 : eh) + 'px">' + yz.enter + '</span>');

    // Alt sıra
    var ax = X0;
    ALT[m.alt].forEach(function (k) {
      if (k[0] === 'space') tus('space', 'mk-bosluk', ax, y(4), k[2], 72, '', 'T');
      else ozel(k[0], 'mk-alt' + (/mk-cift/.test(k[1]) ? ' mk-iki' : ''), ax, y(4), k[2], k[1], k[3]);
      ax += k[2] * U;
    });

    // Ok tuşları, gezinme ve sayı takımı
    function ok(x, ty, t, th) { ozel('', 'mk-ok', x, ty, 1, t, '', th); }
    var nx = X0 + 1202, px = X0 + 1454;
    if (m.form === 'mini') {
      ok(X0 + 12 * U, y(4) + 38, '◀', 34); ok(X0 + 13 * U, y(4), '▲', 34); ok(X0 + 13 * U, y(4) + 38, '▼', 34); ok(X0 + 14 * U, y(4) + 38, '▶', 34);
    } else if (sikisik) {
      ['home', 'pg up', 'pg dn'].forEach(function (t, i) { ozel('', 'mk-f', X0 + 15 * U, y(i), 1, t); });
      ozel('', 'mk-f', X0 + 15 * U, y(3), 1, 'end');
      ok(X0 + 14 * U, y(3), '▲'); ok(X0 + 13 * U, y(4), '◀'); ok(X0 + 14 * U, y(4), '▼'); ok(X0 + 15 * U, y(4), '▶');
    } else if (m.form !== 'k60') {
      var ustNav = m.fn === 'mx' ? ['💻1', '💻2', '💻3'] : m.yazi === 'mac' ? ['F13', 'F14', 'F15'] : ['PrtSc', 'Scr Lk', 'Pause'];
      ustNav.forEach(function (t, i) { ozel('', 'mk-f' + (m.fn === 'mx' && !i ? ' mk-secili' : ''), nx + i * U, fnY, 1, t, '', fnBoy); });
      NAV[m.yazi].forEach(function (t, i) { ozel('', 'mk-n', nx + i % 3 * U, y(i / 3 | 0), 1, t); });
      ok(nx + U, y(3), '▲'); ok(nx, y(4), '◀'); ok(nx + U, y(4), '▼'); ok(nx + 2 * U, y(4), '▶');
    }
    if (m.form === 'tam') {
      if (m.fn) (m.fn === 'mx' ? ['🧮', '📷', '▤', '🔒'] : ['F16', 'F17', 'F18', 'F19']).forEach(function (t, i) { ozel('', 'mk-f', px + i * U, fnY, 1, t, '', fnBoy); });
      (m.yazi === 'mac' ? ['clear', '=', '/', '*'] : [m.yazi === 'pc' ? 'Num' : 'clear', '/', '*', '-']).forEach(function (t, i) { ozel('', 'mk-n', px + i * U, y(0), 1, t); });
      [7, 8, 9, 4, 5, 6, 1, 2, 3].forEach(function (n, i) { tus('', 'mk-h mk-s', px + i % 3 * U, y(1 + (i / 3 | 0)), 1, 72, '<span class="mk-c"></span><b>' + n + '</b>' + (ALTYAZI[n] && m.yazi !== 'mac' ? '<i class="mk-alty">' + ALTYAZI[n] + '</i>' : '')); });
      if (m.yazi === 'mac') { ozel('', 'mk-n', px + 3 * U, y(1), 1, '-'); ozel('', 'mk-n', px + 3 * U, y(2), 1, '+'); }
      else ozel('', 'mk-n', px + 3 * U, y(1), 1, '+', '', U + 72);
      ozel('', 'mk-n', px + 3 * U, y(3), 1, m.yazi === 'pc' ? 'Enter' : 'enter', '', U + 72);
      tus('', 'mk-h mk-s mk-genis', px, y(4), 2, 72, '<b>0</b>' + (m.yazi === 'mac' ? '' : '<i class="mk-alty">ins</i>'));
      tus('', 'mk-h mk-s', px + 2 * U, y(4), 1, 72, '<span class="mk-c"></span><b>,</b>' + (m.yazi === 'mac' ? '' : '<i class="mk-alty">del</i>'));
    }

    var sus = '';
    if (ust) sus += '<div class="mk-ust" style="height:' + (ust + 30) + 'px"><span>' + m.marka + '</span><em></em></div>';
    sus += '<div class="mk-govde" style="top:' + ust + 'px"></div>';
    if (m.marka && !ust) sus += '<div class="mk-marka">' + m.marka + '</div>';
    if (m.led) sus += '<div class="mk-led" style="left:' + px + 'px;top:' + (fnY + 26) + 'px"><i></i><i class="mk-capsled"></i><i></i></div>';
    if (m.teker) sus += '<div class="mk-teker" style="left:' + (px + 2.6 * U) + 'px;top:' + (fnY + 16) + 'px"></div>';
    if (m.trackpoint) sus += '<div class="mk-nokta" style="left:' + (X0 + 6.625 * U - ARA / 2) + 'px;top:' + (y(3) - ARA / 2 - 4) + 'px"></div>';
    var o = Math.min(en / W, boy / H);
    kap.innerHTML = '<div class="mk-klavye mk-' + m.id + ' mk-y-' + m.yapi + (m.isik ? ' mk-isik' : '') + '" style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + o.toFixed(4) + ')">' + sus + h + '</div>';
    var solBos = (en - W * o) / 2;
    kap.style.cssText = 'left:' + solBos.toFixed(1) + 'px;top:' + ((boy - H * o) / 2).toFixed(1) + 'px;width:' + (W * o).toFixed(1) + 'px;height:' + (H * o).toFixed(1) + 'px';
    return { orta: solBos + (X0 + 6.7 * U) * o }; // sol ve sağ işaret parmağının ortası: eller buraya hizalanır
  }

  // Ekrandaki klavye. Standart modelde false döner, app.js kendi klavyesini çizer
  function yerlestir(kap, duzen) {
    var u = APP.user(), m = model(u && u.prefs.kbModel), kutu = kap.parentNode, oyun = kutu.classList.contains('game-kb'), var_ = m.id !== 'standart';
    kutu.classList.toggle('modelli', var_);
    if (!oyun) document.body.classList.toggle('kb-modelli', var_);
    kap.setAttribute('data-model', m.id);
    if (!var_) { kap.style.cssText = ''; if (!oyun) document.getElementById('hands-wrap').style.left = ''; return false; }
    var r = oyun ? ciz(kap, duzen, m, 456, 126) : ciz(kap, duzen, m, 722, 212);
    if (!oyun) document.getElementById('hands-wrap').style.left = Math.round(230 + r.orta - 181) + 'px';
    return true;
  }
  // Seçim ekranındaki küçük resim
  function onizle(kap, id, duzen, en, boy) {
    var m = model(id), std = m.id === 'standart', o = Math.min(en / 668, boy / 172);
    kap.classList.toggle('std', std);
    if (!std) { ciz(kap, duzen, m, en, boy); return; }
    APP.renderKeyboard(kap, duzen, { mini: true });
    kap.style.cssText = 'left:' + ((en - 668 * o) / 2).toFixed(1) + 'px;top:' + ((boy - 172 * o) / 2).toFixed(1) + 'px;width:668px;height:172px;transform:scale(' + o.toFixed(4) + ')';
  }

  APP.KLAVYELER = { liste: MODELLER, model: model, yerlestir: yerlestir, onizle: onizle };
})();
