// Türkçe sıklık listesinden ("kelime sıra" satırları) her harf dersi için kelime adaylarını seçer: node secim.js liste.txt
// Çıktı harf_kelimeleri.json elle gözden geçirilir; ders_kur.js yalnızca onu okur.
const fs = require('fs'), M = require('./mufredat.js');
const KABA = /^(am|ana|amı|amın|amına)$|^(allah|ilah|tanrı|dinsel|seks|meme|göğüs|popo|kıç|bok|göt|sik|piç|oros|kahpe|fahiş|şehvet|erotik|porno|çıplak|vajina|penis|kürtaj|tecavüz|taciz|ırz|namus|gebe|öldür|öldü|ölüm|ölü|cinayet|katil|katli|intihar|idam|bomba|silah|terör|şehit|savaş|asker|düşman|darbe|kaçır|sapık|sapkın|manyak|aptal|salak|gerizek|pislik|lanet|kahrol|cehenn|şeytan|uyuştur|eroin|kokain|esrar|sarhoş|alkol|rakı|bira|şarap|sigara|kumar|bahis|akp|chp|mhp|hdp|pkk|fetö|erdoğan|kılıçdar|hitler|nazi|israil|filistin|suriye|kürt|ermeni|yahudi|islam|müslü|hristi|cihat|namaz|cami|kuran|hadis|peygam|muhammed|kilise|papa|cenaze|mezar|ceset|kanlı|tüfek|tabanca|kurşun|bıçak|işkence|dayak|tokat|öp|seviş|yatak|soyun|fuhuş|kerhane|kaltak|sürtük|şıllık|dangal|hayvan|domuz|köpek|eşek|öküz|yarak|taşak|taşşak|am[cç]|sıç|osur|çiş|kaka|kusm|haşa|haşhaş|rab|ibne|cinsel|deccal|yunan|sümük|tükür|yalama|yalay|akilli|akli$|katli|cüce|işgal|lar$|deli$|orji|alg$|gram$|chp|lir$|oha$|ırkç|israf$|kerec|fikri$|uçlu$|avlama$|ursula|kul$|kulluk|faul$|mö?sy|gavur|dudu$|kula$|kemal|melik|kamil|sidik|asli$|akil$|ivır|ıvır|ski$|killi|lal$|rika|laiklik|domin)/;
const IKI = 'ak al an ar as at ay az aç ad aş ağ el en er et ev eş ek iç il in ip is iz iş ok ol on ot oy uç un us ut su şu bu ne ve de da ki ya ye mi mı mu mü ün üs ön öz it iy'.split(' ');
const SEEN = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map(l => l.split(' ')[0]).filter(w => (w.length > 2 ? /[aeıioöuü]/.test(w) && !/^(.)\1|(.)\2\2/.test(w) : IKI.includes(w)) && !KABA.test(w));
const out = {};
for (const f of ['q', 'f']) {
  const known = new Set(), last = []; out[f] = {};
  M[f].forEach((y, i) => {
    const n = i + 1; for (const c of y) known.add(c);
    if (![...y].some(c => /[a-zçğıöşü]/.test(c)) || /[qwxé]/.test(y)) { if (/[a-zçğıöşü]/.test(y[0])) last.push(...y); return; }
    const recent = last.slice(-3), stem = {}, got = [];
    const pool = SEEN.map((w, r) => {
      if (![...w].every(c => known.has(c))) return null;
      const h = [...w].filter(c => y.includes(c)).length; if (!h) return null;
      const rec = recent.filter(c => w.includes(c)).length;
      return { w, s: h * 2.2 / Math.pow(w.length, 0.75) + rec * 0.12 - Math.log(r + 200) * 0.22 };
    }).filter(Boolean).sort((a, b) => b.s - a.s);
    for (const p of pool) { const k = p.w.slice(0, 3); if ((stem[k] = (stem[k] || 0) + 1) > (y.length > 1 ? 9 : 2)) continue; got.push(p.w); if (got.length >= 90) break; }
    out[f][n] = got; last.push(...y);
  });
}
fs.writeFileSync(__dirname + '/harf_kelimeleri.json', JSON.stringify(out, null, 0).replace(/\],/g, '],\n'));
