// 10 Parmak — Günlük görev: her gün zayıf tuşlara göre beş oyunluk, 5 dakikalık karışık tur ve gün serisi.
// Günün oyunları tarihten seçilir; aynı gün herkes için aynıdır. Sonuçlar u.games.daily.days içinde tutulur.
(function () {
  'use strict';
  var APP = window.APP, $ = APP.$, K = APP.KIT, esc = APP.esc;
  var MIDDLE = ['dusen', 'balon', 'zombi', 'uzay', 'yaris'], SEC = 60, MIN = 60; // görev sayılmak için en az doğru vuruş
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function back(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; }
  function days() { return K.gdata().daily.days; }
  function streak() { var a = days(), i = a[key(back(0))] != null ? 0 : 1, n = 0; while (a[key(back(i))] != null) { n++; i++; } return n; }
  // Harf avı ile başlar, ortada üç oyun, sonda yazı oyunu
  function today() {
    var d = back(0), n = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(), a = MIDDLE.slice(), out = ['av'];
    for (var i = 0; i < 3; i++) { n = (n * 7919 + 104729) % 1000003; out.push(a.splice(n % a.length, 1)[0]); }
    return out.concat(n % 2 ? 'sprint' : 'akvaryum');
  }
  function level() { return K.reached(); }

  function run() {
    var order = today();
    K.mix({ order: order, limit: SEC, title: 'Günlük görev', goal: 'Beş oyun, birer dakika. Kelimeler zayıf tuşlarınızdan seçilir', weak: true, again: run, done: done }, level());
  }
  function done() {
    var m = K.mixNow(), G = K.cur(), g = K.gdata(), t = key(back(0)), ok = m.sum.hits >= MIN, old = days()[t], fresh = [];
    if (ok) {
      days()[t] = Math.max(old || 0, m.sum.score); g.words += G.words;
      fresh = K.award(g, 'gunluk', m.sum.score); APP.save();
    }
    G.final = m.sum.score; G.passed = false;
    var s = streak(), rows = [['Puan', '<b>' + m.sum.score + '</b> puan' + (ok && old != null ? ' <small>bugünün en iyisi ' + days()[t] + '</small>' : '')], ['Doğruluk', '%' + String(K.acc()).replace('.', ',') + ' &nbsp; <small>' + m.sum.hits + ' doğru vuruş, ' + m.sum.words + ' kelime</small>'],
      ['Oyunlar', m.parts.map(function (p) { return '<span class="chip">' + esc(K.games[p.id].name) + ' ' + p.s + '</span>'; }).join(' ')], ['Görev serisi', '<b>' + s + '</b> gün' + (ok ? '. Yarın yeni bir görev sizi bekliyor.' : '')]];
    K.showOver(ok ? 'Bugünün görevi tamam!' : 'Görevin sayılması için en az ' + MIN + ' doğru vuruş gerekir', rows, fresh, 'Yeniden oyna (Enter)');
    if (ok && old == null) APP.celebrate(s > 1 ? s + ' günlük seri!' : 'Günlük görev tamam!'); else APP.SND.done(ok);
  }

  function open() {
    var a = days(), t = key(back(0)), s = streak(), weak, body = document.createElement('div'), cal = ''; K.setLv(level()); weak = K.weak();
    for (var i = 13; i >= 0; i--) { var d = back(i), on = a[key(d)] != null; cal += '<div class="' + (on ? 'on' : '') + (i ? '' : ' now') + '"' + (on ? ' title="' + a[key(d)] + ' puan"' : '') + '>' + d.getDate() + '<br>' + (on ? '✓' : '·') + '</div>'; }
    body.innerHTML = '<div class="dl-top"><div class="dl-streak"><b>' + s + '</b>görev serisi</div><div>Beş oyun, birer dakika, toplam 5 dakika.<br>' + (weak.measured ? 'Bugün öne çıkacak zayıf tuşlarınız: ' : 'Henüz ölçülmüş zayıf tuşunuz yok, dersinizin yeni harfleri öne çıkacak: ') + weak.keys.map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join(' ') +
      '<br>' + (a[t] != null ? '<b>Bugünün görevini tamamladınız: ' + a[t] + ' puan.</b> İsterseniz yeniden oynayabilirsiniz.' : s ? 'Serinizi sürdürmek için bugün de oynayın.' : 'İlk gününüzü bugün başlatın.') + '</div></div>' +
      '<b>Son 14 gün</b><div class="dl-cal">' + cal + '</div><b>Bugünün oyunları</b><div class="dl-games">' + today().map(function (id) { return '<span style="background-image:url(img/oyun_' + id + '.jpg)"><i>' + K.games[id].name + '</i></span>'; }).join('') + '</div>';
    APP.modal({ title: 'Günlük görev', wide: true, body: body, buttons: [{ label: '✗ Kapat' }, { label: '▶ Başla', cls: 'primary', onClick: function () { APP.audio(); setTimeout(run, 0); } }] });
  }
  K.badge('seri3', ['3g', '3 günlük seri', 'Günlük görevi üç gün üst üste yapın.'], function () { return streak() >= 3; });
  K.badge('seri7', ['7g', '7 günlük seri', 'Günlük görevi yedi gün üst üste yapın.'], function () { return streak() >= 7; });
  APP.GUNLUK = {
    open: open, streak: streak, today: today,
    paint: function () { // menüdeki düğme
      var s = streak(), ok = days()[key(back(0))] != null; $('#daily-day').textContent = ok ? '✓' : String(new Date().getDate());
      $('#daily-text').textContent = ok ? 'Bugün tamam, ' + s + ' günlük seri' : s ? s + ' günlük seri, bugünü kaçırmayın' : 'Zayıf tuşlarınıza göre 5 dakikalık karışık tur';
    }
  };
  document.addEventListener('DOMContentLoaded', function () { $('#daily-open').addEventListener('click', open); });
})();
