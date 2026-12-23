// Hazır temalar. Her tema birkaç ana renkten üretilir; bütün ekranlar, pencereler, klavye, gösterge ve eller aynı değişkenleri kullanır.
// APP.TEMALAR: liste, APP.tema(id): kayıt, APP.applyTheme(id): sahneye uygular, APP.themeCard(id): galeri kartının içi
(function () {
  'use strict';
  var APP = window.APP;

  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
  function alfa(h, a) { return 'rgba(' + rgb(h).join(',') + ',' + a + ')'; }
  function dik(a, b) { return 'linear-gradient(180deg, ' + a + ' 0%, ' + b + ' 100%)'; }

  // zemin: arka plan geçişi, yuzey: kart ve pencere, yazi: metin, vurgu: bağlantı ve seçim, panel: yazma paneli (üstündeki yazı beyaz; ferah temalarda panel açık, yazı koyu),
  // klavye: tuş takımı, basilacak: yanan tuş, ibre: gösterge, el: ellerin renk süzgeci, oyun/piyano/gorev: büyük düğmeler
  var T = [
    { id: 'bahar', ad: 'Bahar sabahı', not: 'Mavi gök, papatyalar', ferah: 1, dikey: 1, zemin: ['#a9dcff', '#dcf3ff', '#f3fce6', '#c5eaa0'], yuzey: '#ffffff', yazi: '#17324a', vurgu: '#1668b8', panel: '#6fb5ea', klavye: '#ffffff', basilacak: '#27822f', ibre: '#126ab5', el: 'hue-rotate(20deg) brightness(.8)', oyun: '#2a7d30', piyano: '#2370bd', gorev: '#b8500a' },
    { id: 'deniz', ad: 'Yaz denizi', not: 'Turkuaz su, kumsal, güneş', ferah: 1, dikey: 1, zemin: ['#c9f1ff', '#e6fbff', '#8fe3e4', '#ffedc2'], yuzey: '#fbffff', yazi: '#0f3a44', vurgu: '#05727f', panel: '#4fc3cc', klavye: '#f4feff', basilacak: '#cc420d', ibre: '#087481', el: 'hue-rotate(8deg) brightness(.75)', oyun: '#0b7f86', piyano: '#2473b8', gorev: '#b8500a' },
    { id: 'bulut', ad: 'Kar beyazı', not: 'Bembeyaz, sade, en ferah', ferah: 1, zemin: ['#ffffff', '#fafcff', '#f2f6fc', '#e6edf7'], yuzey: '#ffffff', yazi: '#1b2738', vurgu: '#2059c9', panel: '#a9bcd8', klavye: '#ffffff', basilacak: '#2563eb', ibre: '#2563eb', el: 'hue-rotate(30deg) saturate(.8) brightness(.8)', oyun: '#0f8052', piyano: '#6b46d6', gorev: '#c2500f' },
    { id: 'limon', ad: 'Limonata', not: 'Güneş sarısı, limon dilimleri', ferah: 1, zemin: ['#fffef0', '#fff8c9', '#ffef9a', '#fbe06a'], yuzey: '#fffef6', yazi: '#3a3208', vurgu: '#7a5c00', panel: '#efcf4a', klavye: '#fffdf0', basilacak: '#3a8420', ibre: '#8a6400', el: 'sepia(1) saturate(2) hue-rotate(5deg) brightness(.7)', oyun: '#4b8019', piyano: '#b5570b', gorev: '#c2410c' },
    { id: 'gunduz', ad: 'Gündüz akvaryumu', not: 'Berrak su, taze bitkiler', ferah: 1, dikey: 1, zemin: ['#f1fffd', '#d3f8f3', '#aeeee6', '#92dfd2'], yuzey: '#fafffe', yazi: '#0d3b35', vurgu: '#0a7060', panel: '#63cdb9', klavye: '#f5fffc', basilacak: '#17853d', ibre: '#0b7d6b', el: 'hue-rotate(-12deg) brightness(.72)', oyun: '#197d3d', piyano: '#137a94', gorev: '#b8500a' },
    { id: 'lavanta', ad: 'Lavanta bahçesi', not: 'Açık mor, dinlendirici', ferah: 1, dikey: 1, zemin: ['#fdf6ff', '#f3e8ff', '#e6d8fd', '#cdb8f5'], yuzey: '#fefcff', yazi: '#33204f', vurgu: '#6d3fc4', panel: '#b795ee', klavye: '#fdfaff', basilacak: '#7c3aed', ibre: '#7340cf', el: 'hue-rotate(85deg) brightness(.85)', oyun: '#5a64cf', piyano: '#8b4cc7', gorev: '#c03f7c' },
    { id: 'seftali', ad: 'Şeftali', not: 'Sıcak, yumuşak turuncu', ferah: 1, zemin: ['#fff9f3', '#ffeada', '#ffd6bd', '#ffbf9f'], yuzey: '#fffdfa', yazi: '#4a2413', vurgu: '#b3400f', panel: '#fba47a', klavye: '#fffaf5', basilacak: '#d63c5e', ibre: '#b8430d', el: 'sepia(1) saturate(2.2) hue-rotate(-22deg) brightness(.75)', oyun: '#c2491a', piyano: '#c23d66', gorev: '#96610a' },
    { id: 'seker', ad: 'Gökkuşağı', not: 'Pastel renkler, neşeli', ferah: 1, zemin: ['#ffe3ef', '#fff4d6', '#dcfbe6', '#d9e8ff'], yuzey: '#ffffff', yazi: '#2c2a4a', vurgu: '#b32c80', panel: '#c9a5f0', klavye: '#ffffff', basilacak: '#d62976', ibre: '#b83288', el: 'hue-rotate(110deg) brightness(.85)', oyun: '#12805c', piyano: '#7a48d0', gorev: '#c2500f' },
    { id: 'klasik', ad: 'Klasik', not: 'Programın kendi mavi-gri görünümü', zemin: ['#e4f1fe', '#b8c7d9', '#8d9db3', '#596980'], yuzey: '#f3f6fa', yazi: '#0f172a', vurgu: '#1d4fb8', panel: '#60738e', klavye: '#24272e', basilacak: '#1a9a4c', ibre: '#22d3ee', el: 'none', oyun: '#057a55', piyano: '#6d28d9', gorev: '#b03a0c' },
    { id: 'kagit', ad: 'Kâğıt', not: 'Krem rengi, gözü yormaz', zemin: ['#fbf4e2', '#f0e3c6', '#e0cda6', '#c9b084'], yuzey: '#fdf9ef', yazi: '#3b2a1a', vurgu: '#8a4b12', panel: '#86694a', klavye: '#efe4cb', basilacak: '#3f8f4f', ibre: '#f5b454', el: 'sepia(1) saturate(1.3) hue-rotate(-14deg) brightness(.62)', oyun: '#5f7a34', piyano: '#8a4b3a', gorev: '#a4551a' },
    { id: 'adacayi', ad: 'Adaçayı', not: 'Sakin, açık yeşil', zemin: ['#f1f7ee', '#d5e5d0', '#b0c9ae', '#86a68a'], yuzey: '#f6faf3', yazi: '#1d3226', vurgu: '#2b6b48', panel: '#587a63', klavye: '#e3ecdf', basilacak: '#c96a04', ibre: '#86efac', el: 'hue-rotate(-35deg) saturate(.8) brightness(.6)', oyun: '#2f7d4f', piyano: '#4f6d8a', gorev: '#a8641a' },
    { id: 'kiraz', ad: 'Kiraz çiçeği', not: 'Pembe ve hafif', zemin: ['#fff4f7', '#fbdde6', '#f0bccd', '#d391aa'], yuzey: '#fff8fa', yazi: '#46182b', vurgu: '#b02a5f', panel: '#a35875', klavye: '#fbe6ec', basilacak: '#db2777', ibre: '#f9a8d4', el: 'hue-rotate(150deg) saturate(.8) brightness(.75)', oyun: '#b5386b', piyano: '#7e4a9e', gorev: '#b4531f' },
    { id: 'gece', ad: 'Gece', not: 'Koyu lacivert, akşam çalışması için', koyu: 1, zemin: ['#24304a', '#1a2338', '#121a2b', '#0b1120'], yuzey: '#1e293b', yazi: '#e6edf7', vurgu: '#60a5fa', panel: '#2c3b55', klavye: '#1c2e4a', basilacak: '#2563eb', ibre: '#60a5fa', el: 'hue-rotate(35deg)', oyun: '#0f766e', piyano: '#5b34b8', gorev: '#a8480f' },
    { id: 'sinema', ad: 'Sinema', not: 'Kadife perde ve altın', koyu: 1, zemin: ['#4a1019', '#2b0a10', '#17070a', '#0c0506'], yuzey: '#26141a', yazi: '#f8ecd9', vurgu: '#f2c14e', panel: '#55202a', klavye: '#1d1214', basilacak: '#b57a0c', ibre: '#f2c14e', el: 'sepia(1) saturate(2.4) hue-rotate(-8deg)', oyun: '#a31f34', piyano: '#8a5a12', gorev: '#7a3412' },
    { id: 'akvaryum', ad: 'Bitkili akvaryum', not: 'Derin su, yeşil bitkiler, kabarcıklar', koyu: 1, zemin: ['#14727c', '#0c5a6a', '#083f50', '#052a34'], yuzey: '#0c3a46', yazi: '#e3fbf6', vurgu: '#5eead4', panel: '#125a63', klavye: '#0f3b33', basilacak: '#16a34a', ibre: '#5eead4', el: 'none', oyun: '#15803d', piyano: '#0e7490', gorev: '#b4530f' },
    { id: 'uzay', ad: 'Uzay', not: 'Bulutsu, yıldızlar ve halkalı gezegen', koyu: 1, zemin: ['#3b1f6b', '#241447', '#140d2e', '#080617'], yuzey: '#1f1740', yazi: '#efeaff', vurgu: '#c4a5ff', panel: '#3c2c70', klavye: '#1a1433', basilacak: '#7c3aed', ibre: '#c084fc', el: 'hue-rotate(85deg)', oyun: '#3546c4', piyano: '#8a2bb0', gorev: '#b0366a' },
    { id: 'gunbatimi', ad: 'Parkta gün batımı', not: 'Turuncu gökyüzü, ağaç gölgeleri', koyu: 1, zemin: ['#4b2a6b', '#a03f6a', '#d8653f', '#3a1a34'], yuzey: '#35203f', yazi: '#fff0e2', vurgu: '#ffb067', panel: '#5b2f55', klavye: '#2a1830', basilacak: '#e0602a', ibre: '#fb923c', el: 'sepia(1) saturate(3) hue-rotate(-25deg) brightness(1.05)', oyun: '#c2501c', piyano: '#8a2f78', gorev: '#9a5a0c' },
    { id: 'kutup', ad: 'Kutup ışıkları', not: 'Yeşil ışık, karlı dağlar', koyu: 1, zemin: ['#0b2238', '#0d3347', '#10404b', '#081826'], yuzey: '#10293a', yazi: '#e6fbff', vurgu: '#6ee7b7', panel: '#1d4a5c', klavye: '#132a3a', basilacak: '#059669', ibre: '#6ee7b7', el: 'hue-rotate(-25deg)', oyun: '#047857', piyano: '#4a45b5', gorev: '#0e7490' },
    { id: 'terminal', ad: 'Terminal', not: 'Siyah ekran, yeşil yazı', koyu: 1, zemin: ['#07140b', '#040d07', '#020804', '#000000'], yuzey: '#0a170e', yazi: '#b6f7c6', vurgu: '#4ade80', panel: '#113a1f', klavye: '#07120a', basilacak: '#15a34a', ibre: '#4ade80', el: 'grayscale(1) sepia(1) hue-rotate(70deg) saturate(4)', simge: 'grayscale(1) sepia(1) hue-rotate(70deg) saturate(3.4)', oyun: '#14703a', piyano: '#0f5f4a', gorev: '#4a6b0f' },
    { id: 'kontrast', ad: 'Yüksek kontrast', not: 'Siyah, beyaz, sarı: en kolay okunan', koyu: 1, zemin: ['#000000', '#000000', '#000000', '#000000'], yuzey: '#0a0a0a', yazi: '#ffffff', vurgu: '#ffe000', panel: '#1c1c1c', klavye: '#000000', basilacak: '#a86f00', ibre: '#ffe000', el: 'grayscale(1) brightness(1.6)', oyun: '#0a5f2c', piyano: '#4a2a9e', gorev: '#8a3a00' }
  ];
  var ESKI = { light: 'klasik', dark: 'gece' }; // 2.4 ve öncesinin iki seçeneği
  function tema(id) { id = ESKI[id] || id; return T.filter(function (t) { return t.id === id; })[0] || tema('klasik'); }

  // ------------------------------------------------------------------ zemin süsleri (960x540, düşük karşıtlıkta)
  function rasgele(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; } // aynı tema hep aynı çizilsin
  function yildiz(n, s, renk) { var r = rasgele(s), o = ''; while (n--) o += '<circle cx="' + (r() * 960).toFixed(0) + '" cy="' + (r() * 540).toFixed(0) + '" r="' + (0.4 + r() * 1.1).toFixed(1) + '" fill="' + renk + '" opacity="' + (0.25 + r() * 0.6).toFixed(2) + '"/>'; return o; }
  function bulutlar(l) { return l.map(function (b) { return '<path transform="translate(' + b[0] + ' ' + b[1] + ') scale(' + b[2] + ')" d="M14 40a15 15 0 0 1 2 -30a24 24 0 0 1 45 -4a18 18 0 0 1 32 8a13 13 0 0 1 2 26z" fill="#fff" opacity=".85"/>'; }).join(''); }
  var SUS = {
    bahar: function () {
      var r = rasgele(41), o = bulutlar([[70, 440, 0.8], [620, 250, 0.9], [150, 250, 1]]) + '<path d="M0 500Q220 456 470 496T960 484V540H0z" fill="#a5dc78"/><path d="M0 520Q260 492 520 518T960 508V540H0z" fill="#86cb5c"/>';
      for (var i = 0; i < 26; i++) { var x = i < 17 ? r() * 430 : 790 + r() * 165, s = 0.6 + r() * 0.6; o += '<g transform="translate(' + x.toFixed(0) + ' ' + (500 + r() * 30).toFixed(0) + ') scale(' + s.toFixed(2) + ')"><path d="M0 0v18" stroke="#4e9a35" stroke-width="2"/>'; for (var k = 0; k < 8; k++) o += '<ellipse cy="-6" rx="2.5" ry="5" fill="#fff" stroke="#cfe0ea" stroke-width=".5" transform="rotate(' + k * 45 + ')"/>'; o += '<circle r="3" fill="#ffc928"/></g>'; }
      return o;
    },
    deniz: function () { return '<defs><radialGradient id="gun"><stop offset="0" stop-color="#fff3a6"/><stop offset=".4" stop-color="#ffe066" stop-opacity=".8"/><stop offset="1" stop-color="#ffe066" stop-opacity="0"/></radialGradient></defs><circle cx="60" cy="280" r="95" fill="url(#gun)"/><path d="M0 418Q60 406 120 418T240 418T360 418T480 418T600 418T720 418T840 418T960 418V540H0z" fill="#7cdde2"/><path d="M0 446Q70 434 140 446T280 446T420 446T560 446T700 446T840 446T980 446V540H0z" fill="#58cdd6"/><path d="M0 500Q200 474 460 500T960 490V540H0z" fill="#fff"/><path d="M0 507Q200 482 460 507T960 497V540H0z" fill="#ffe7b0"/><g transform="translate(246 440)"><path d="M-26 0H26L18 11H-18z" fill="#e8663c"/><path d="M-1 -4V-50L22 -4zM-4 -4V-42L-22 -4z" fill="#fff" stroke="#8cc9d2"/></g>'; },
    bulut: function () { var r = rasgele(19), o = '<g stroke="#b9cfec" stroke-linecap="round">'; for (var i = 0; i < 20; i++) { o += '<g transform="translate(' + (r() * 960).toFixed(0) + ' ' + (240 + r() * 290).toFixed(0) + ') scale(' + (0.5 + r() * 0.8).toFixed(2) + ')" opacity="' + (0.35 + r() * 0.4).toFixed(2) + '">'; for (var k = 0; k < 6; k++) o += '<path d="M0 0V-14M0 -9l-4 -4M0 -9l4 -4" transform="rotate(' + k * 60 + ')" fill="none" stroke-width="1.6"/>'; o += '</g>'; } return o + '</g>'; },
    limon: function () {
      var dilim = function (x, y, s, a) { var o = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ') rotate(' + a + ')"><circle r="50" fill="#ffd42e"/><circle r="45" fill="#fffbe0"/>'; for (var k = 0; k < 8; k++) o += '<path d="M0 -5L-14 -36Q0 -46 14 -36z" fill="#ffe35c" transform="rotate(' + k * 45 + ')"/>'; return o + '</g>'; };
      return '<g opacity=".75">' + dilim(20, 500, 1.2, 10) + dilim(345, 505, 0.8, 30) + dilim(925, 520, 1, 5) + dilim(262, 262, 0.35, 0) + '</g><path d="M392 476q26 -26 46 -4q-20 22 -46 4z" fill="#7fc241" opacity=".7"/>';
    },
    gunduz: function () {
      var r = rasgele(31), o = '<defs><linearGradient id="gsu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
      [80, 260, 470, 700, 860].forEach(function (x, i) { o += '<path d="M' + x + ' 0h' + (40 + i * 8) + 'l-70 470h-90z" fill="url(#gsu)"/>'; });
      o += '<g fill="none" stroke-linecap="round" opacity=".85">';
      for (var i = 0; i < 46; i++) { var x = i < 30 ? r() * 440 : 780 + r() * 180, h = 40 + r() * 100, e = (r() - 0.5) * 34; o += '<path d="M' + x.toFixed(0) + ' 532q' + e.toFixed(0) + ' -' + (h / 2).toFixed(0) + ' ' + (e * 0.3).toFixed(0) + ' -' + h.toFixed(0) + '" stroke="' + ['#4cbf62', '#7ed957', '#a5e05a', '#ef8a80'][(r() * 3.3) | 0] + '" stroke-width="' + (2 + r() * 4).toFixed(1) + '"/>'; }
      o += '</g><path d="M0 524Q240 502 480 522T960 516V540H0z" fill="#f5dfac"/>';
      for (i = 0; i < 26; i++) o += '<circle cx="' + (i < 18 ? 20 + r() * 400 : 760 + r() * 190).toFixed(0) + '" cy="' + (250 + r() * 260).toFixed(0) + '" r="' + (1.5 + r() * 4.5).toFixed(1) + '" fill="#fff" fill-opacity=".6" stroke="#4fc0b4" stroke-opacity=".6"/>';
      [[318, 470, 1.1, '#ff7a3d'], [372, 452, 0.9, '#ffb52e'], [30, 300, 1, '#ff7a3d'], [285, 480, 0.8, '#ff5f7e']].forEach(function (f) { o += '<g transform="translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')"><path d="M0 0q12 -12 30 0q-18 12 -30 0zM2 0l-11 -8v16z" fill="' + f[3] + '"/><path d="M12 -6q3 6 0 12" stroke="#fff" stroke-width="2.5" fill="none"/><circle cx="24" cy="-1.500" r="1.4" fill="#21343a"/></g>'; });
      return o;
    },
    lavanta: function () {
      var r = rasgele(53), o = bulutlar([[120, 250, 0.8], [30, 440, 0.6]]) + '<path d="M0 506Q240 470 500 502T960 492V540H0z" fill="#d9c8f8"/>';
      for (var i = 0; i < 44; i++) { var x = i < 30 ? r() * 430 : 780 + r() * 180, h = 34 + r() * 46, y = 540 - h; o += '<path d="M' + x.toFixed(0) + ' 540V' + y.toFixed(0) + '" stroke="#8fb58a" stroke-width="1.6"/>'; for (var k = 0; k < 6; k++) o += '<ellipse cx="' + (x + (k % 2 ? 2.4 : -2.4)).toFixed(1) + '" cy="' + (y + k * 4.5).toFixed(1) + '" rx="3.4" ry="3" fill="' + (k % 3 ? '#a47be8' : '#c4a5f5') + '"/>'; }
      return o;
    },
    seftali: function () { return '<g opacity=".7"><circle cx="70" cy="500" r="120" fill="#ffcaa8"/><circle cx="330" cy="560" r="120" fill="#ffb893"/><circle cx="930" cy="520" r="110" fill="#ffb893"/><circle cx="250" cy="260" r="46" fill="#ffe1cc"/></g><g transform="translate(345 482)"><path d="M0 -24C-30 -40 -44 -8 -30 14C-20 30 -6 32 0 26C6 32 20 30 30 14C44 -8 30 -40 0 -24z" fill="#ff9d6e"/><path d="M0 -24Q-12 4 0 26" stroke="#ec7a4b" stroke-width="2.5" fill="none"/><path d="M0 -26Q10 -46 32 -40Q22 -22 0 -26z" fill="#7dba5a"/></g>'; },
    seker: function () { var o = '<g fill="none" stroke-width="13" opacity=".6">'; ['#ff9db8', '#ffc48a', '#ffe680', '#a6e8b0', '#9cd2ff', '#cbb0ff'].forEach(function (c, i) { o += '<circle cx="250" cy="560" r="' + (215 - i * 13) + '" stroke="' + c + '"/>'; }); return o + '</g>' + bulutlar([[0, 500, 1], [385, 500, 0.8], [850, 480, 0.8]]); },
    kagit: function () { var o = '<g stroke="#8a6a3a" stroke-opacity=".13">'; for (var y = 74; y < 540; y += 20) o += '<path d="M0 ' + y + 'H960"/>'; return o + '</g><path d="M42 0V540" stroke="#c0392b" stroke-opacity=".22"/><g fill="none" stroke="#7a4a1e"><circle cx="352" cy="474" r="42" stroke-opacity=".16" stroke-width="5"/><circle cx="354" cy="472" r="46" stroke-opacity=".1" stroke-width="2"/></g>'; },
    adacayi: function () {
      var dal = function (x, y, a, s, n) { var o = '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')"><path d="M0 0Q8 -90 0 -190" stroke="#3f6b4d" stroke-width="3" fill="none"/>'; for (var i = 1; i < n; i++) { var t = -i * 190 / n; o += '<path d="M2 ' + t + 'q22 -26 48 -20q-14 26 -48 20zM2 ' + (t + 8) + 'q-22 -26 -48 -20q14 26 48 20z" fill="#4b7d5a"/>'; } return o + '</g>'; };
      return '<g opacity=".2">' + dal(40, 560, 14, 1.1, 8) + dal(160, 570, -12, 0.8, 7) + dal(340, 565, 10, 0.75, 7) + dal(905, 560, -18, 0.95, 8) + dal(800, 575, 8, 0.7, 7) + '</g>';
    },
    kiraz: function () {
      var r = rasgele(77), o = '<g opacity=".5"><path d="M-10 420C90 440 190 470 420 545M120 446Q170 420 230 430M250 480Q300 455 340 462" stroke="#7a4a4a" stroke-width="5" fill="none" stroke-linecap="round"/>';
      [[60, 428], [118, 440], [176, 424], [232, 430], [205, 468], [282, 466], [340, 462], [300, 502], [372, 524]].forEach(function (p, k) { o += '<g transform="translate(' + p + ') rotate(' + k * 31 + ') scale(' + (0.8 + r() * 0.5).toFixed(2) + ')">'; for (var i = 0; i < 5; i++) o += '<ellipse cy="-9" rx="6.5" ry="9" fill="#fff0f5" stroke="#ec7fa6" transform="rotate(' + i * 72 + ')"/>'; o += '<circle r="3" fill="#e0457b"/></g>'; });
      for (var i = 0; i < 26; i++) o += '<ellipse cx="' + (r() * 960).toFixed(0) + '" cy="' + (r() * 540).toFixed(0) + '" rx="5" ry="3" fill="#fff" stroke="#f3a5bf" transform="rotate(' + (r() * 60 - 30).toFixed(0) + ' 480 270)"/>';
      return o + '</g>';
    },
    gece: function () { return yildiz(90, 5, '#dbe8ff') + '<mask id="hilal"><rect width="960" height="540" fill="#fff"/><circle cx="352" cy="468" r="34" fill="#000"/></mask><circle cx="335" cy="478" r="38" fill="#f5e9b8" opacity=".55" mask="url(#hilal)"/>'; },
    sinema: function () {
      var o = '<defs><linearGradient id="isik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a8" stop-opacity=".2"/><stop offset="1" stop-color="#ffe6a8" stop-opacity="0"/></linearGradient><linearGradient id="kadife"><stop offset="0" stop-color="#4a0a14"/><stop offset=".5" stop-color="#a01f30"/><stop offset="1" stop-color="#4a0a14"/></linearGradient></defs><path d="M300 0L60 540H520z" fill="url(#isik)"/><path d="M720 0L500 540H940z" fill="url(#isik)"/>';
      for (var i = 0; i < 24; i++) o += '<path d="M' + i * 40 + ' 452h40v80q-20 14 -40 0z" fill="url(#kadife)" opacity=".5"/>';
      return o + '<path d="M0 452H960" stroke="#e0ac3c" stroke-width="3" opacity=".6"/>';
    },
    akvaryum: function () {
      var r = rasgele(31), o = '<defs><linearGradient id="su" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9fffb" stop-opacity=".22"/><stop offset="1" stop-color="#d9fffb" stop-opacity="0"/></linearGradient></defs>';
      [80, 260, 470, 700, 860].forEach(function (x, i) { o += '<path d="M' + x + ' 0h' + (40 + i * 8) + 'l-70 470h-90z" fill="url(#su)"/>'; });
      o += '<path d="M0 524Q240 502 480 522T960 516V540H0z" fill="#c9a86a" opacity=".55"/><g fill="none" stroke-linecap="round" opacity=".75">';
      for (var i = 0; i < 46; i++) { var x = i < 30 ? r() * 440 : 780 + r() * 180, h = 40 + r() * 110, e = (r() - 0.5) * 34; o += '<path d="M' + x.toFixed(0) + ' 532q' + e.toFixed(0) + ' -' + (h / 2).toFixed(0) + ' ' + (e * 0.3).toFixed(0) + ' -' + h.toFixed(0) + '" stroke="' + ['#1f9d55', '#3fbf6a', '#7bcf5a', '#b0413e'][(r() * 3.3) | 0] + '" stroke-width="' + (2 + r() * 4).toFixed(1) + '"/>'; }
      o += '</g>';
      for (i = 0; i < 30; i++) { var b = r() < 0.7 ? 20 + r() * 400 : 760 + r() * 190; o += '<circle cx="' + b.toFixed(0) + '" cy="' + (90 + r() * 420).toFixed(0) + '" r="' + (1.5 + r() * 4.5).toFixed(1) + '" fill="#e8fffc" fill-opacity=".12" stroke="#e8fffc" stroke-opacity=".5"/>'; }
      [[318, 470, 1], [372, 452, 0.8], [350, 494, 0.7], [30, 300, 0.9], [285, 330, 0.7]].forEach(function (f) { o += '<g transform="translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')"><path d="M0 0q12 -9 28 0q-16 9 -28 0zM2 0l-10 -7v14z" fill="#e5484d"/><path d="M4 -2q12 -6 22 1" stroke="#5ee7ff" stroke-width="2.5" fill="none"/><circle cx="23" cy="-1" r="1.2" fill="#04222b"/></g>'; });
      return o;
    },
    uzay: function () { return '<defs><radialGradient id="bulut"><stop offset="0" stop-color="#d946ef" stop-opacity=".38"/><stop offset="1" stop-color="#d946ef" stop-opacity="0"/></radialGradient><radialGradient id="bulut2"><stop offset="0" stop-color="#38bdf8" stop-opacity=".3"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></radialGradient><linearGradient id="gez" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffcf8f"/><stop offset="1" stop-color="#8a3a6a"/></linearGradient></defs><ellipse cx="180" cy="420" rx="300" ry="150" fill="url(#bulut)"/><ellipse cx="860" cy="120" rx="280" ry="170" fill="url(#bulut2)"/>' + yildiz(170, 9, '#fff') + '<g transform="translate(345 482) rotate(-18)" opacity=".85"><circle r="32" fill="url(#gez)"/><path d="M-58 0a58 13 0 0 0 116 0" fill="none" stroke="#f3dcb8" stroke-width="4"/><path d="M-58 0a58 13 0 0 1 28 -11M58 0a58 13 0 0 0 -28 -11" fill="none" stroke="#f3dcb8" stroke-width="4"/></g>'; },
    gunbatimi: function () {
      var agac = function (x, s) { return '<g transform="translate(' + x + ' 532) scale(' + s + ')"><path d="M-3 0L-2 -50H2L3 0z"/><circle cy="-66" r="25"/><circle cx="-18" cy="-52" r="17"/><circle cx="18" cy="-52" r="17"/></g>'; };
      return '<defs><radialGradient id="gunes"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".35" stop-color="#ffc46b" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/></radialGradient></defs><circle cx="330" cy="440" r="150" fill="url(#gunes)"/><path d="M0 500Q160 462 340 494T700 490T960 480V540H0z" fill="#5a2148" opacity=".7"/><path d="M0 524Q240 506 480 522T960 516V540H0z" fill="#22101f"/><g fill="#22101f">' + agac(40, 0.95) + agac(104, 0.7) + agac(400, 0.8) + agac(838, 0.85) + agac(902, 1.1) + '</g><path d="M200 440q7 -7 13 0q6 -7 13 0M236 424q5 -5 10 0q5 -5 10 0" stroke="#3a1a34" stroke-width="2" fill="none"/>';
    },
    kutup: function () { return '<defs><linearGradient id="kis" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399" stop-opacity="0"/><stop offset=".55" stop-color="#34d399" stop-opacity=".42"/><stop offset="1" stop-color="#34d399" stop-opacity="0"/></linearGradient><linearGradient id="kis2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa" stop-opacity="0"/><stop offset=".6" stop-color="#a78bfa" stop-opacity=".34"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient></defs>' + yildiz(110, 21, '#eafffb') + '<path d="M-20 60C180 -40 260 190 480 90S800 10 990 130V330C800 200 700 330 480 290S180 200 -20 330z" fill="url(#kis)"/><path d="M-20 230C160 150 300 330 520 230S820 180 990 260V430C820 330 700 440 520 400S160 330 -20 440z" fill="url(#kis2)"/><path d="M0 540V486L70 440L130 486L215 424L300 492L360 456L440 508L560 470L680 512L790 452L860 496L920 462L960 490V540z" fill="#1a394c"/><path d="M70 440l-22 15 14 3 9 -4 10 8 11 -6zM215 424l-26 20 17 2 10 -5 12 9 13 -4zM790 452l-24 14 16 3 9 -5 12 7 10 -6zM360 456l-20 13 14 2 8 -4 12 7z" fill="#e6f7ff" opacity=".8"/>'; },
    terminal: function () { var r = rasgele(13), h = 'asdfjklşığüöçqwertyuopzxcvbnm0123456789', o = '<g font-family="Consolas, monospace" font-size="12" fill="#22c55e">'; for (var x = 8; x < 960; x += 22) { var y = r() * 540, n = 5 + r() * 14; for (var i = 0; i < n; i++) o += '<text x="' + x + '" y="' + ((y + i * 14) % 540).toFixed(0) + '" opacity="' + (0.05 + 0.32 * i / n).toFixed(2) + '">' + h[(r() * h.length) | 0] + '</text>'; } return o + '</g>'; }
  };

  // ------------------------------------------------------------------ temadan bütün değişkenler
  function degiskenler(t) {
    var k = t.koyu, B = '#ffffff', S = '#000000', y = t.yuzey, v = {}, z = t.zemin;
    var dugme = function (r) { return 'linear-gradient(155deg, ' + mix(r, B, 0.03) + ' 0%, ' + mix(r, S, 0.07) + ' 55%, ' + mix(r, S, 0.28) + ' 100%)'; };
    v['--bg'] = t.id === 'gunbatimi' || t.dikey ? 'linear-gradient(180deg, ' + z[0] + ' 0%, ' + z[1] + ' 45%, ' + z[2] + ' 82%, ' + z[3] + ' 100%)' : 'linear-gradient(135deg, ' + z[0] + ' 0%, ' + z[1] + ' 30%, ' + z[2] + ' 62%, ' + z[3] + ' 100%)';
    v['--bg-solid'] = z[3];
    v['--surf'] = 'linear-gradient(165deg, ' + mix(y, B, k ? 0.06 : 0.7) + ' 0%, ' + mix(y, k ? S : t.panel, k ? 0.12 : 0.13) + ' 100%)';
    v['--surf-modal'] = 'linear-gradient(165deg, ' + mix(y, B, k ? 0.05 : 0.4) + ' 0%, ' + mix(y, k ? S : t.panel, k ? 0.15 : 0.2) + ' 100%)';
    v['--btn'] = dik(mix(y, B, k ? 0.17 : 0.8), mix(y, k ? B : t.panel, k ? 0.08 : 0.16));
    v['--head'] = dik(mix(y, k ? B : t.panel, k ? 0.16 : 0.1), mix(y, k ? B : t.panel, k ? 0.1 : 0.32));
    v['--solid'] = k ? mix(y, B, 0.1) : mix(y, B, 0.5);
    v['--inp'] = k ? mix(y, S, 0.42) : B;
    v['--soft'] = k ? alfa(mix(y, S, 0.5), 0.55) : 'rgba(255,255,255,.6)';
    v['--bd'] = k ? mix(y, B, 0.24) : mix(y, t.panel, 0.32);
    v['--bd2'] = k ? mix(y, B, 0.36) : mix(y, t.panel, 0.62);
    v['--fg'] = t.yazi; v['--fg2'] = mix(t.yazi, y, k ? 0.24 : 0.22);
    v['--acc'] = t.vurgu; v['--acc-soft'] = alfa(t.vurgu, k ? 0.24 : 0.14); v['--acc-fg'] = k ? '#10131a' : B;
    v['--ok'] = k ? '#6ee787' : '#14692b'; v['--bad'] = k ? '#ff9a93' : '#b3120c'; v['--star'] = k ? '#fbbf24' : '#8f5200';
    v['--done'] = k ? dik('#1f5a33', '#17452a') : dik('#e9fbe6', '#b4e6ac');
    v['--panel'] = dik(mix(t.panel, B, k ? 0.08 : 0.01), mix(t.panel, S, 0.16)); v['--panel-solid'] = t.panel;
    v['--bar'] = dik(mix(t.panel, S, k ? 0.3 : 0.42), mix(t.panel, S, k ? 0.5 : 0.58));
    v['--pfg'] = '#f8fafc'; v['--pfg2'] = '#d5dce6'; v['--pwarn'] = '#ffe58a'; v['--psh'] = '0 1px 2px rgba(15,23,42,.75)'; v['--pbtn'] = 'rgba(0,0,0,.35)';
    v['--gfg'] = '#f8fafc'; v['--gfg2'] = '#d5dce6'; v['--gsh'] = '0 0 10px ' + t.ibre; v['--gok'] = '#34d399'; v['--ggoal'] = '#fbbf24'; v['--gtick'] = '#94a3b8'; v['--gseg'] = 'rgba(148,163,184,.24)'; v['--grim'] = 'rgba(186,214,248,.48)';
    v['--ovl'] = alfa(mix(t.panel, S, 0.45), 0.8);
    v['--line'] = k ? dik(mix(y, S, 0.5), mix(y, S, 0.38)) : dik(B, mix(y, B, 0.2)); v['--line-solid'] = k ? mix(y, S, 0.44) : B;
    v['--line-fg'] = t.yazi; v['--line-ok'] = k ? '#6ee787' : '#15803d'; v['--cur'] = alfa(t.vurgu, k ? 0.34 : 0.16);
    v['--tbfg'] = k ? mix(t.yazi, t.vurgu, 0.1) : mix(t.yazi, B, 0.05); v['--name'] = k ? mix(t.vurgu, B, 0.3) : mix(t.vurgu, S, 0.25);
    v['--logo'] = k ? alfa(t.yazi, 0.3) : alfa(B, t.id === 'klasik' ? 0.42 : 0.62); v['--logo2'] = k ? t.yazi : t.id === 'klasik' ? B : t.yazi;
    v['--splash'] = k ? t.yazi : '#090d16'; v['--splash-sh'] = k ? '0 2px 16px ' + alfa(t.vurgu, 0.75) + ', 0 1px 2px #000' : '0 2px 14px rgba(255,255,255,.85), 0 1px 0 rgba(255,255,255,.95)';
    v['--bgk-f'] = alfa(k ? t.vurgu : B, k ? 0.07 : 0.14); v['--bgk-s'] = alfa(k ? t.vurgu : B, k ? 0.3 : 0.45); v['--bgk-t'] = alfa(k ? t.vurgu : t.panel, 0.38);
    v['--rbtn'] = k ? 'radial-gradient(circle at 38% 28%, ' + mix(y, B, 0.5) + ' 0%, ' + mix(y, B, 0.26) + ' 45%, ' + mix(y, B, 0.06) + ' 100%)' : 'radial-gradient(circle at 38% 28%, #ffffff 0%, #d5dbe4 38%, #9aa5b6 78%, #75819a 100%)';
    v['--hl1'] = t.basilacak; v['--hl2'] = mix(t.basilacak, S, 0.2); v['--hlb'] = mix(t.basilacak, B, 0.55); v['--hlg'] = alfa(mix(t.basilacak, B, 0.2), 0.65);
    v['--g1'] = mix(t.panel, S, 0.52); v['--g2'] = mix(t.panel, S, 0.72); v['--g3'] = mix(t.panel, S, 0.84); v['--gl'] = t.ibre;
    v['--g-games'] = dugme(t.oyun); v['--g-piano'] = dugme(t.piyano); v['--g-daily'] = dugme(t.gorev); v['--c-games'] = mix(t.oyun, B, 0.5); v['--c-piano'] = mix(t.piyano, B, 0.5);
    v['--hand'] = t.el; v['--ico'] = t.simge || 'none'; v['--week'] = k ? mix(t.vurgu, y, 0.15) : t.id === 'klasik' ? '#2a78d6' : t.vurgu;
    if (t.ferah) { // yazma paneli, alt şeritler, gösterge ve simge zeminleri de açık renk
      v['--panel'] = v['--bar'] = dik(mix(t.panel, B, 0.72), mix(t.panel, B, 0.5)); v['--panel-solid'] = mix(t.panel, B, 0.5); v['--ovl'] = alfa(mix(t.vurgu, S, 0.3), 0.82);
      v['--pfg'] = t.yazi; v['--pfg2'] = mix(t.yazi, B, 0.14); v['--pwarn'] = '#a01818'; v['--psh'] = 'none'; v['--pbtn'] = 'rgba(255,255,255,.75)';
      v['--g1'] = B; v['--g2'] = mix(t.panel, B, 0.84); v['--g3'] = mix(t.panel, B, 0.62); v['--gfg'] = t.yazi; v['--gfg2'] = mix(t.yazi, B, 0.14); v['--gsh'] = 'none'; v['--gok'] = '#0a6b45'; v['--ggoal'] = '#a03c00'; v['--gtick'] = mix(t.yazi, B, 0.2); v['--gseg'] = alfa(mix(t.panel, S, 0.3), 0.32); v['--grim'] = mix(t.panel, B, 0.15);
      v['--ico'] = 'invert(1) hue-rotate(180deg) saturate(1.3) brightness(1.12)'; v['--logo'] = alfa(t.yazi, 0.3);
    }
    return v;
  }

  var simdi = null;
  function applyTheme(id) {
    var t = tema(id), v = degiskenler(t), s = document.documentElement.style;
    if (simdi === t) return; simdi = t;
    Object.keys(v).forEach(function (k) { s.setProperty(k, v[k]); });
    s.colorScheme = t.koyu ? 'dark' : 'light';
    document.body.classList.toggle('dark', !!t.koyu); document.body.classList.toggle('ferah', !!t.ferah); document.body.setAttribute('data-tema', t.id);
    document.getElementById('theme-deco').innerHTML = SUS[t.id] ? SUS[t.id]() : '';
  }

  // Galeri kartı: temanın küçük bir ekranı
  function themeCard(id) {
    var t = tema(id), v = degiskenler(t), kl = t.klavye, a = parseInt(kl.substr(1, 2), 16) > 150, tus = '';
    for (var i = 0; i < 24; i++) tus += '<i style="background:' + (i === 14 ? t.basilacak : mix(kl, a ? '#000000' : '#ffffff', a ? 0.1 : 0.16)) + '"></i>';
    return '<span class="th-scr" style="background:' + v['--bg'] + '">' + (SUS[t.id] ? '<svg viewBox="0 0 960 540" preserveAspectRatio="none">' + SUS[t.id]().replace(/id="(\w+)"/g, 'id="k-' + t.id + '-$1"').replace(/url\(#(\w+)\)/g, 'url(#k-' + t.id + '-$1)') + '</svg>' : '') +
      '<b style="background:' + v['--panel'] + '"><u style="background:' + v['--line'] + ';color:' + t.yazi + '"><em style="color:' + v['--line-ok'] + '">asd</em> jklş</u></b><s style="border-color:' + t.ibre + ';background:' + v['--g2'] + '"></s><q style="background:' + kl + '">' + tus + '</q></span><strong>' + t.ad + '</strong><small>' + t.not + '</small>';
  }

  APP.TEMALAR = T; APP.tema = tema; APP.applyTheme = applyTheme; APP.themeCard = themeCard; APP.themeVars = function (id) { return degiskenler(tema(id)); };
})();
