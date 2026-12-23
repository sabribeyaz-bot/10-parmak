// web/js/dersler.js dosyasını kurar: node araclar/ders_kaynak/ders_kur.js
// Kurallar: yeni harf ya da işaret Normal derste en az 100 kez yazılır (8 harfli ilk derste harf başına 60), bir derste henüz
// öğretilmemiş harf ya da işaret bulunmaz, her 3 derste bir tekrar dersi vardır (3.5, 6.5 ... numaralı).
// Her derse önceki üç dersin kelime ve işaretlerinden satırlar katılır; Normal boy ders ilerledikçe 480'den 590 karaktere çıkar.
// Ders alanları: t başlık, y öğretilen harfler, l Normal satırlar, k Kısa'da kalan satırların sırası, x Uzun'da eklenen satırlar.
const fs = require('fs'), path = require('path'), kok = path.join(__dirname, '../..');
const M = require('./mufredat.js'), C = require('./cumleler.js'), P = require('./metinler.js'), KEL = require('./harf_kelimeleri.json');
global.window = {};
(0, eval)(fs.readFileSync(kok + '/web/js/klavye.js', 'utf8'));
const ESKI = JSON.parse(fs.readFileSync(__dirname + '/duz_metin.json', 'utf8')); // 59-99. derslerin 2.6'daki metni
const EN = 57, HARF = /[a-zçğıöşü]/, low = s => s.toLocaleLowerCase('tr'), up = s => s.toLocaleUpperCase('tr');
let tohum = 1; const rnd = () => (tohum = tohum * 16807 % 2147483647) / 2147483647;
const karis = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const say = (s, c) => { let n = 0; for (const x of low(s)) if (x === c) n++; return n; };
const paket = (a, en = EN) => { const o = []; let s = ''; for (const w of a) { if (s && (s + ' ' + w).length > en) { o.push(s); s = w; } else s += (s ? ' ' : '') + w; } if (s) o.push(s); return o; };
const doldur = (a, en) => { let s = ''; for (let i = 0; ; i++) { const w = a[i % a.length]; if ((s + ' ' + w).length > en) return s; s += (s ? ' ' : '') + w; } };
const ADI = { '.': 'nokta', ',': 'virgül', "'": 'kesme işareti', '"': 'tırnak', '-': 'tire', '?': 'soru işareti', ':': 'iki nokta', '/': 'eğik çizgi', '!': 'ünlem', ';': 'noktalı virgül', '()': 'parantez', '%': 'yüzde', '₺': 'Türk lirası', '@': 'kuyruklu a', '+=': 'artı ve eşittir', $: 'dolar', _: 'alt çizgi', '&': 've işareti', '*': 'yıldız', '#': 'diyez', '€': 'euro', '½': 'yarım', '<>': 'küçüktür ve büyüktür', '\\': 'ters eğik çizgi', '[]': 'köşeli parantez', '{}': 'süslü parantez', '|': 'dik çizgi' };
const EVLER = { q: { L5: 'a', L4: 's', L3: 'd', L2: 'f', R2: 'j', R3: 'k', R4: 'l', R5: 'ş' }, f: { L5: 'u', L4: 'i', L3: 'e', L2: 'a', R2: 'k', R3: 'm', R4: 'l', R5: 'y' } };

function kur(f) {
  const cikti = {}, bilinen = new Set([' ']), dersler = [];
  const olur = s => [...s].every(c => bilinen.has(c) || (HARF.test(low(c)) && c !== low(c) && bilinen.has(low(c)) && dersler.length >= (f === 'q' ? 1 : 4)));
  // Cümleyi o derste yazılabilir hale getirir; olmuyorsa null
  const uydur = s => { if (!bilinen.has('.')) s = s.replace(/\./g, ''); if (!bilinen.has(',')) s = s.replace(/,/g, ''); return olur(s) ? s : null; };
  const ev = c => { const k = window.KLAVYE.keysFor(f === 'q' ? 'q1' : 'f', c); let h = EVLER[f][k.fingers[0]] || 'a'; if (h === c || !bilinen.has(h)) h = f === 'q' ? (c === 'a' ? 's' : 'a') : (c === 'a' ? 'k' : 'a'); return h; };
  const yaz = (n, t, y, satir) => { // satir: [metin, rol] rol 0 kısa+normal, 1 normal, 2 yalnız uzun
    const l = satir.filter(s => s[1] < 2), x = satir.filter(s => s[1] === 2).map(s => s[0]), k = []; l.forEach((s, i) => { if (!s[1]) k.push(i); });
    const all = l.map(s => s[0]).concat(x); all.forEach(s => { if (!olur(s) && n < 59) throw Error(f + n + ' öğretilmemiş tuş: ' + s); if (s.length > (n < 59 ? 64 : 72)) throw Error(f + n + ' uzun satır: ' + s); });
    cikti[f + n] = { t, y, l: l.map(s => s[0]), k, x };
  };
  const hedefBoy = n => 480 + Math.min(n, 44) * 2.5;
  // Bir dersin pekiştirmede kullanılacak parçaları (m: ders sırası)
  const parcalar = m => {
    const y = M[f].concat(M.ek)[m - 1]; let a;
    if (KEL[f][m]) a = KEL[f][m].slice(m === 1 ? 0 : 8, 60); else if ('qwx'.includes(y)) a = C.kelime[y].split(' ');
    else if (/\d/.test(y)) a = [...bilinen].filter(z => /\d/.test(z)).flatMap(p => [y + p, p + y, y + p + y]); else a = isaretler(y).t;
    return karis(a.filter(w => olur(w) && w.length > 1)).slice(0, 14);
  };
  // Önceki üç dersten karışık satır; en son öğrenilen daha çok geçer
  const onceki = n => { const a = []; [1, 2, 3].forEach(k => { if (n - k > 0) a.push(...parcalar(n - k).slice(0, 7 - k)); }); return paket(karis([...new Set(a)]), 55)[0]; };
  // Dolgu satırları: bir son üç dersten, bir daha eskilerden
  let sira = 0; const dolgu = n => sira++ % 2 && n > 7 ? onceki(4 + Math.floor(rnd() * (n - 5))) : onceki(n);
  // İşaretin çeşitli kelimelerle kullanımı: kelimeler son öğrenilen harflerden seçilir, işaret çalışılırken harfler de pekişir
  const isaretli = (y, n) => {
    const harfDers = Object.keys(KEL[f]).map(Number).filter(m => m < n).reverse(), W = karis(harfDers.flatMap((m, j) => KEL[f][m].filter(w => w.length > 2 && w.length < 8).slice(0, j < 6 ? 16 : 5))).filter(olur).slice(0, 44), o = [];
    const sayi = () => ['5', '10', '15', '20', '25', '30', '40', '60', '75', '80', '90', '120', '135', '250', '360', '480', '719', '1.500', '2,5', '4,90', '8,75'][Math.floor(rnd() * 21)];
    W.forEach((w, j) => {
      const z = W[(j + 17) % W.length];
      if ('.,;:'.includes(y)) o.push(y === '.' ? up(w[0]) + w.slice(1) + '.' : w + y);
      else if (y === '"' || y === '*') o.push(y + w + y); else if (y.length === 2 && y !== '+=') o.push(y[0] + w + y[1]);
      else if (y === '#') o.push('#' + w); else if ('/-_&|\\'.includes(y) && (w + z).length < 12) o.push(w + y + z);
      else if ('₺$€%'.includes(y) && j < 24) o.push(y + sayi());
    });
    return [...new Set(o)];
  };
  const cumleSec = (liste, c) => [...new Set((liste || []).map(uydur).filter(s => s && say(s, c)))].filter(s => s.length <= 62);

  M[f].concat(M.ek).forEach((y, i) => {
    const n = i < 58 ? i + 1 : +(58 + (i - 57) / 10).toFixed(1), ad = `${f.toUpperCase()} Klavye, ${n > 58 ? 'Ek ders ' + (i - 57) : 'Ders ' + n}`; tohum = n * 7919 + (f === 'q' ? 1 : 2);
    [...y].forEach(c => bilinen.add(c));
    const S = [], hit = c => S.filter(s => s[1] < 2).reduce((a, s) => a + say(s[0], c), 0), boy = () => S.filter(s => s[1] < 2).reduce((a, s) => a + s[0].length + 1, 0), kisa = () => S.filter(s => !s[1]).reduce((a, s) => a + s[0].length + 1, 0);
    if (n === 1) { // temel sıra: sekiz harf birden
      const H = [...y], W = KEL[f][1];
      H.forEach(c => S.push([doldur([c + c + c], 23), 0]));
      const cift = f === 'q' ? ['jf', 'kd', 'ls', 'şa'] : ['ak', 'em', 'il', 'uy'];
      S.push([doldur(cift.map(p => p + p), 49), 0], [doldur(cift.map(p => p[1] + p[0] + p[1] + p[0]), 49), 1]);
      const az = () => H.slice().sort((a, b) => hit(a) - hit(b));
      const karma = () => { const o = []; for (let k = 0; k < 10; k++) { const a = az(); const p = a[k % 3], q = a[(k * 2 + 3) % 5 === k % 3 ? 5 : (k * 2 + 3) % 5]; o.push(p + q + p + p); } return o.join(' '); };
      paket(W.slice(0, 40), 50).slice(0, 4).forEach((s, k) => S.push([s, k < 1 ? 0 : 1]));
      while (hit(az()[0]) < 60) S.splice(10, 0, [karma(), 1]);
      const sonra = paket(W.slice(28, 68), 50).slice(0, 5); sonra.forEach(s => S.push([s, 2]));
      yaz(n, ad + ': temel sıra (' + [...y].join(' ') + ')', y, S);
    } else if (HARF.test(y)) { // tek harf
      const c = y, h = ev(c), unlu = 'aeıioöuü'.includes(c), es = [...bilinen].filter(z => HARF.test(z) && z !== c && 'aeıioöuü'.includes(z) !== unlu);
      const eslik = karis(es).sort((a, b) => (M[f].slice(Math.max(0, i - 4), i).join('').includes(b) ? 1 : 0) - (M[f].slice(Math.max(0, i - 4), i).join('').includes(a) ? 1 : 0)).slice(0, 6);
      let W = 'qwx'.includes(c) ? karis(C.kelime[c].split(' ').filter(olur)) : KEL[f][n]; if (W.length < 12) { const v = eslik; W = [...new Set(W.concat(v.flatMap(z => [z + c + z, c + z + c])))]; }
      if (n > 2) S.push([onceki(n), 1]); // önceki derslerin harfleri unutulmasın
      S.push([doldur([c + c + c, c + c + c, h + c + h, c + h + c], 47), 0]);
      S.push([doldur(eslik.flatMap(z => [z + c, c + z]), 47), 0]);
      S.push([doldur(eslik.flatMap(z => [z + c + z, c + z + c]), 47), 1]);
      const cum = cumleSec(C.harf[c], c); const cap = W.filter(w => w[0] === c && w.length > 2).slice(0, 7).map(w => up(w[0]) + w.slice(1));
      const son = []; cum.slice(0, 1).forEach(s => son.push([s, 0])); cum.slice(1, 3).forEach(s => son.push([s, 1])); cum.slice(3).forEach(s => son.push([s, 2]));
      if (cap.length > 3 && c !== 'ğ' && olur(cap.join(''))) son.unshift([paket(cap, 50)[0], 1]);
      const top = son.filter(s => s[1] < 2).reduce((a, s) => [a[0] + say(s[0], c), a[1] + s[0].length + 1], [0, 0]);
      let satirlar = []; const dolap = [W.slice(0, 24), W.slice(24, 48), W.slice(48)].flatMap(karis); // sık geçen kelimeler önce
      while (paket(dolap).length < 13) dolap.push(...karis(W));
      satirlar = paket(dolap); let k = 0;
      while (k < 2 || hit(c) + top[0] < 105 || boy() + top[1] < 440) { S.push([satirlar[k], k < 2 ? 0 : 1]); k++; if (k >= satirlar.length) throw Error(f + n + ' kelime yetmedi'); }
      while (boy() + top[1] < hedefBoy(n)) S.push([dolgu(n), 1]);
      S.push(...son, [onceki(n), 2]); satirlar.slice(k, k + 4).forEach(s => S.push([s, 2]));
      yaz(n, `${ad}: ${c} harfi`, y, S);
    } else if (/\d/.test(y)) { // rakam
      const D = [...bilinen].filter(z => /\d/.test(z)), ad2 = ['gün', 'saat', 'adet', 'kat', 'oda', 'ders', 'sıra', 'lira', 'metre', 'kişi'];
      const T = karis([y, y + y, 'a' + y, y + 'a', y + 'k' + y].concat(D.flatMap(p => [y + p, p + y, y + p + y, p + y + y]))), sayi = karis(ad2).map((w, j) => { const p = D[j % D.length]; return (j % 2 ? y + p : p + y + (j % 3 ? '' : y)) + ' ' + w; });
      S.push([doldur([y], 39), 0], [doldur([y + y + y, 'a' + y + 'a', y + 'k' + y], 47), 0], [doldur(T, 55), 0]);
      const cum = C.rakam.map(uydur).filter(s => s && s.includes(y)), grup = paket(sayi, 55);
      S.push([grup[0], 1]); while (hit(y) < 85) S.push([doldur(karis(T), 55), 1]);
      S.unshift([onceki(n), 1]);
      const yedek = karis(cum); yedek.slice(0, 1).forEach(s => S.push([s, 0])); yedek.slice(1, 5).forEach(s => S.push([s, 1])); while (hit(y) < 104 || boy() < hedefBoy(n)) S.push([hit(y) >= 104 ? dolgu(n) : doldur(karis(T.concat(ad2.slice(0, 4).map(w => y + D[Math.floor(rnd() * D.length)] + ' ' + w))), 55), 1]);
      S.push([grup[1] || grup[0], 2], [doldur(karis(T), 55), 2], [doldur(karis(T), 55), 2]); yedek.slice(5, 8).forEach(s => S.push([s, 2]));
      yaz(n, `${ad}: ${y} rakamı`, y, S);
    } else { // işaret
      const I = isaretler(y), harf = ['a', 'k'];
      const T = I.t.filter(olur).concat(isaretli(y, n)), cum = [...new Set(I.c.map(uydur).filter(Boolean))].filter(s => [...y].some(c => s.includes(c)));
      const Y = [...y]; if (n > 2) S.push([onceki(i + 1), 1]);
      if (Y.length === 1) S.push([doldur([y], 39), 0], [doldur([y + y + y, harf[0] + y + harf[0], y + harf[1] + y], 47), 0]);
      else { S.push([doldur(Y, 47), 0]); Y.forEach(c => S.push([doldur([c + c + c, harf[0] + c + harf[0], c + harf[1] + c], 35), 0])); S.push([doldur([Y.join(''), Y.join('') + Y.join('')], 47), 0]); }
      const torba = []; const cek = () => { if (!torba.length) torba.push(...karis(T)); return torba.shift(); };
      const satir = hedef => { const w = []; let s = 0; while (true) { let q = cek(), d = 0; while (hedef && !q.includes(hedef) && d++ < 60) q = cek(); if (s + q.length + 1 > EN) break; w.push(q); s += q.length + 1; } return w.join(' '); };
      cum.slice(0, 1).forEach(s => S.push([s, 0])); cum.slice(1, 4).forEach(s => S.push([s, 1]));
      const on = []; let k = 0; const ekle = s => { on.push([s, k++ < (Y.length > 1 ? 1 : 2) ? 0 : 1]); }; const say2 = c => hit(c) + on.reduce((a, s) => a + say(s[0], c), 0);
      while (Y.some(c => say2(c) < 102) || boy() + on.reduce((a, s) => a + s[0].length + 1, 0) < 460) { const c = Y.slice().sort((a, b) => say2(a) - say2(b))[0]; ekle(k % 3 === 2 && say2(c) < 95 ? doldur([c + c, harf[k % 2] + c, c + harf[(k + 1) % 2], c], 49) : satir(say2(c) < 102 ? c : 0)); }
      const ekb = () => boy() + on.reduce((a, s) => a + s[0].length + 1, 0); while (ekb() < hedefBoy(n)) on.push([dolgu(i + 1), 1]);
      S.splice(S.length - Math.min(4, cum.length), 0, ...on);
      [satir(), satir(), satir()].forEach(s => S.push([s, 2])); cum.slice(4).forEach(s => S.push([s, 2]));
      yaz(n, `${ad}: ${Y.join(' ')} ${ADI[y]}`, y, S);
    }
    dersler.push(y);
    if (n % 3 === 0) tekrar(n);
    if (n === 36) karma(36.6, 'Karma noktalama', C.karmaNoktalama);
    if (n === 46) karma(46.5, 'Karma rakamlar (0-9)', C.karmaRakam);
    if (i === M[f].length + M.ek.length - 1) { karma(58.6, 'Karma işaretler', C.karmaIsaret); karma(58.7, 'Günlük yazım: tarih, saat, telefon, fiyat, e-posta', C.gunluk); }
  });
  function parca(t) { return [...new Set(t.split(' ').map(w => w.replace(/~/g, ' ')))]; }
  function isaretler(y) { return { t: parca(C.isaret[y].t), c: C.isaret[y].c }; }
  // Tekrar dersi: son üç dersin harf ve işaretleri eşit ağırlıkta
  function tekrar(n) {
    const ys = M[f].slice(n - 3, n), H = [...new Set(ys.join(''))], D = [...bilinen].filter(z => /\d/.test(z)); tohum = n * 104729 + (f === 'q' ? 3 : 4); let havuz = [], cum = [];
    ys.forEach((y, j) => {
      const m = n - 2 + j;
      if (KEL[f][m]) { havuz.push(...KEL[f][m].slice(m === 1 ? 0 : 12)); [...y].forEach(c => cum.push(...cumleSec(C.harf[c], c).slice(-2))); }
      else if ('qwx'.includes(y)) { havuz.push(...C.kelime[y].split(' ').filter(olur)); cum.push(...cumleSec(C.harf[y], y).slice(-1)); }
      else if (/\d/.test(y)) { D.forEach(p => havuz.push(y + p, p + y, y + p + y)); cum.push(...C.rakam.map(uydur).filter(s => s && s.includes(y)).slice(-1)); }
      else { const I = isaretler(y); havuz.push(...I.t.filter(olur)); cum.push(...I.c.map(uydur).filter(s => s && [...y].some(c => s.includes(c))).slice(-1)); }
    });
    havuz = karis([...new Set(havuz)]); cum = karis([...new Set(cum)]); const S = [], hit = {}; H.forEach(c => hit[c] = 0); const islet = s => H.forEach(c => hit[c] += say(s, c));
    paket(H.map(c => HARF.test(c) ? c + c + c : c + 'a' + c), 50).forEach(s => S.push([s, 0])); if (H.length < 8) S[0][0] = doldur(H.map(c => HARF.test(c) ? c + c + c : c + 'a' + c), 47);
    S.forEach(s => islet(s[0]));
    const satir = () => { let s = ''; while (true) { const az = H.slice().sort((a, b) => hit[a] - hit[b])[0]; let j = havuz.findIndex(w => w.includes(az)); if (j < 0) j = 0; const w = havuz.splice(j, 1)[0]; if ((s + ' ' + w).length > EN) { havuz.push(w); return s; } havuz.push(w); s += (s ? ' ' : '') + w; islet(w); } };
    const c1 = cum.slice(0, 4), boy = () => S.reduce((a, s) => a + s[0].length + 1, 0) + c1.join(' ').length; let k = 0;
    while (boy() < (n > 3 ? hedefBoy(n) - 200 : 480)) S.push([satir(), k++ < 2 ? 0 : 1]);
    if (n > 3) for (let j = 0; j < 4; j++) { const a = []; for (let m = Math.max(1, n - 3 - (j % 2 ? n : 6)); m <= n - 3; m++) a.push(...parcalar(m).slice(0, 4)); S.push([paket(karis(a), 55)[0], j ? 1 : 0]); } // daha eski dersler de unutulmasın
    c1.forEach((s, j) => S.push([s, j ? 1 : 0])); for (let j = 0; j < 4; j++) S.push([satir(), 2]); cum.slice(4, 7).forEach(s => S.push([s, 2]));
    yaz(n + 0.5, `${f.toUpperCase()} Tekrar ${n / 3} (Ders ${n - 2}-${n})`, '', S); cikti[f + (n + 0.5)].h = H.join('');
  }
  function karma(n, t, liste) {
    const a = liste.filter(olur), S = []; let b = 0; a.forEach(s => { S.push([s, b < 260 ? 0 : b < 560 ? 1 : 2]); b += s.length + 1; });
    if (b < 600) throw Error(f + n + ' karma kısa: ' + b); yaz(n, `${f.toUpperCase()} ${t}`, '', S);
  }
  for (let n = 59; n <= 99; n++) {
    const asil = ESKI[n], ek = P[n] ? paket(P[n].split(/\s+/), 62) : [], S = asil.map(s => [s, 0]).concat(ek.map(s => [s, 1]));
    // Uzun: başka bir dersin paragrafı eklenir (aynı satırlar yinelenmez)
    let m = n; do m = n < 81 ? 59 + (m - 59 + 5) % 22 : 81 + (m - 81 + 7) % 19; while (!P[m]); const cum = P[m].match(/[^.!?]+[.!?]+"?/g).map(s => s.trim()); let u = ''; for (const s of cum) { if (u.length > (n < 81 ? 300 : 330)) break; u += (u ? ' ' : '') + s; }
    paket(u.split(/\s+/), 62).forEach(s => S.push([s, 2])); yaz(n, (n < 81 ? 'Orta' : 'İleri') + ` Düzey, Ders ${n}`, '', S);
  }
  return cikti;
}
const hepsi = Object.assign(kur('f'), kur('q')), sira = Object.keys(hepsi).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a.slice(1) - b.slice(1));
fs.writeFileSync(kok + '/web/js/dersler.js', '// Otomatik üretildi: araclar/ders_kaynak/ders_kur.js. Elle değiştirmeyin.\nwindow.DERSLER = {\n' + sira.map(k => JSON.stringify(k) + ':' + JSON.stringify(hepsi[k])).join(',\n') + '\n};\n');
// Özet
const med = a => a.sort((x, y) => x - y)[a.length >> 1], B = l => l.join('\n').length + 1;
for (const f of ['f', 'q']) for (const [ad, a, b] of [['acemi', 1, 58], ['orta', 59, 80], ['ileri', 81, 99]]) {
  const d = sira.filter(k => k[0] === f && +k.slice(1) >= a && +k.slice(1) <= b).map(k => hepsi[k]), g = fn => med(d.map(fn));
  console.log(f, ad, d.length, 'kısa', g(x => B(x.k.map(i => x.l[i]))), 'normal', g(x => B(x.l)), 'uzun', g(x => B(x.l.concat(x.x))), 'normal en az/çok', Math.min(...d.map(x => B(x.l))), Math.max(...d.map(x => B(x.l))));
}
for (const k of sira) { const d = hepsi[k]; for (const c of d.y || '') { const h = say(d.l.join(''), c), s = say(d.k.map(i => d.l[i]).join(''), c); if (h < 100 || s < 35) console.log('az:', k, c, h, 'kısa', s); } }
