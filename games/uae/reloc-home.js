/* PRD-106 §5-6: the page "Tempat Tinggal". Family (2 bedrooms) or alone (furnished studio or 1 bedroom); eight areas
   as rent bars against the AED 70k / 100k lines and side by side in a table (commute, schools within the drive limit,
   pros and cons); then the combined plan: only area-school pairs within D.matchMin minutes are offered, cheapest
   yearly total first, and the chosen pair is broken down into yearly and move-in costs in AED and IDR. */
(function () {
  'use strict'
  var R = window.RX, H = R.D.housing, $ = R.$, esc = R.esc, tip = R.tip
  var S = R.load()
  var KIND_TXT = { '2br': '2 kamar', studio: 'studio berperabot', '1br': '1 kamar berperabot' }
  var HUBS = ['downtown', 'yas', 'airport', 'mussafah', 'dubaiMarina']

  function drawMode() {
    $('mode').innerHTML = [['fam', 'Keluarga: 2 kamar'], ['solo', 'Sendiri dulu']].map(function (m) { return '<button type="button" class="u-chip" data-mode="' + m[0] + '" aria-pressed="' + (S.mode === m[0]) + '">' + m[1] + '</button>' }).join('')
    $('solo').hidden = S.mode !== 'solo'
    $('solo').innerHTML = [['studio', 'Studio berperabot'], ['1br', '1 kamar berperabot']].map(function (m) { return '<button type="button" class="u-chip" data-solo="' + m[0] + '" aria-pressed="' + (S.solo === m[0]) + '">' + m[1] + '</button>' }).join('')
  }

  function drawBars() {
    var kind = R.kindOf(S), MIN = kind === '2br' ? 50000 : 20000, MAX = kind === '2br' ? 180000 : 130000
    var pct = function (v) { return Math.max(0, Math.min(100, (v - MIN) / (MAX - MIN) * 100)) }
    var rows = H.areas.map(function (a) { return { a: a, r: R.rentOf(a, kind) } }).sort(function (x, y) { return x.r.v - y.r.v })
    var line = function (v, cls, t) { return '<li class="rx-line ' + cls + '" aria-hidden="true" style="left:calc(124px + (100% - 208px) * ' + (pct(v) / 100) + ')"><span>' + t + '</span></li>' }
    $('bars-lead').textContent = 'Garis tegak: nilai tipikal ' + KIND_TXT[kind] + '. Garis tipis: rentang iklan (termurah sampai termahal). Garis putus-putus: AED 70 rb (ideal) dan AED 100 rb (maksimum). Sumbu mulai AED ' + MIN / 1000 + ' rb.'
    $('bars').innerHTML = rows.map(function (x) {
      var r = x.r, g = r.range && r.range.n ? r.range : null, band = R.budgetBand(r.v)
      return '<li class="rx-bar"><b>' + esc(x.a.name.replace(/ \(.*/, '')) + '</b><span class="rx-bar-t" role="img" aria-label="' + esc(x.a.name + ': ' + R.aed(r.v) + (g ? ', iklan ' + R.aed(g.min) + ' sampai ' + R.aed(g.max) : '')) + '">' +
        (g ? '<i class="rx-bar-r" style="left:' + pct(g.min) + '%;width:' + Math.max(1, pct(g.max) - pct(g.min)) + '%"></i>' : '') +
        '<i class="rx-bar-v" style="left:' + pct(r.v) + '%"></i></span><span class="rx-bar-n rx-band-' + band + '">' + R.aedK(r.v).replace('AED ', '') + (r.est ? '*' : '') + '</span></li>'
    }).join('') + line(H.budget.ideal, 'rx-line-ideal', '70 rb') + line(H.budget.max, 'rx-line-max', '100 rb')
  }

  function drawCmp() {
    var kind = R.kindOf(S), L = H.areas
    var rents = L.map(function (a) { return R.rentOf(a, kind).v }), min = Math.min.apply(null, rents)
    var row = function (h, f, info) { return '<tr><th scope="row">' + h + (info ? ' ' + info : '') + '</th>' + L.map(function (a, i) { return f(a, i) }).join('') + '</tr>' }
    var td = function (x) { return '<td>' + x + '</td>' }
    var html = '<thead><tr><th scope="col">Daerah</th>' + L.map(function (a) { return '<th scope="col"' + (S.area === a.id ? ' class="rx-pick"' : '') + '>' + esc(a.name) + '</th>' }).join('') + '</tr></thead><tbody>'
    html += row('Sewa tipikal, ' + KIND_TXT[kind], function (a, i) {
      var r = R.rentOf(a, kind), band = R.budgetBand(r.v)
      return '<td class="' + (rents[i] === min ? 'rx-best' : '') + '"><span class="rx-big">' + R.aed(r.v) + '</span><span class="rx-sub">' + R.idr(r.v, S.rate) + ' per tahun</span><span class="rx-band rx-band-' + band + '">' + R.BAND_TXT[band] + '</span>' + R.est(r.est) + tip(a.name + ': sewa tipikal', r.basis + '. ' + a.bayut.note, [r.src], { est: r.est }) + '</td>'
    })
    html += row('Rentang iklan', function (a) {
      var g = R.rentOf(a, kind).range
      var mo = kind === 'studio' ? a.pfFsM : kind === '1br' ? a.pfF1M : null
      return td((g && g.n ? R.aedK(g.min) + ' - ' + R.aedK(g.max) + '<span class="rx-sub">median ' + R.aedK(g.med) + ', ' + g.n + ' iklan</span>' : 'Tidak ada iklan') +
        (mo && mo.n ? '<span class="rx-sub">Sewa bulanan: ' + R.aed(mo.min) + ' - ' + R.aed(mo.max) + ' (' + mo.n + ' iklan)</span>' : '') +
        (kind === '2br' && a.dz2 ? '<span class="rx-sub">dubizzle: median ' + R.aedK(a.dz2.med) + ', ' + a.dz2.n + ' iklan</span>' : '') +
        tip(a.name + ': rentang iklan', a.pfNote + (g && g.n < 5 ? ' Sampel kecil, angka bisa jauh dari pasar.' : ''), [a.pfSrc, kind === '2br' && a.dz2 ? a.dz2.src : null]))
    })
    html += row('Sekolah dekat', function (a) {
      var near = a.near.filter(function (n) { return n.min <= R.D.matchMin })
      return td(near.length ? '<ul>' + near.map(function (n) { return '<li>' + esc(R.school(n.id).short) + ', ' + R.num(n.min, 0) + ' menit</li>' }).join('') + '</ul>' : '<span class="rx-far">Tidak ada dalam 20 menit</span>')
    }, tip('Sekolah dekat', 'Sekolah dari daftar lima yang bisa dicapai 20 menit atau kurang dengan mobil, tanpa macet (OSRM, peta OpenStreetMap).', [H.pairsSrc], { est: true }))
    HUBS.forEach(function (k) {
      html += row('Ke ' + H.hubNames[k], function (a) { var h = a.hub && a.hub[k]; return td(h ? R.num(h.min, 0) + ' menit<span class="rx-sub">' + R.num(h.km, 0) + ' km</span>' : '-') },
        k === 'downtown' ? tip('Waktu tempuh', 'Mengemudi tanpa macet (OSRM). Jam sibuk bisa 1,5 sampai 2 kali lebih lama.', [H.pairsSrc], { est: true }) : '')
    })
    html += row('Suasana', function (a) { return td(esc(a.char)) })
    html += row('Kelebihan', function (a) { return td('<ul>' + a.pros.map(function (p) { return '<li>' + esc(p) + '</li>' }).join('') + '</ul>') })
    html += row('Kekurangan', function (a) { return td('<ul>' + a.cons.map(function (p) { return '<li>' + esc(p) + '</li>' }).join('') + '</ul>') })
    html += row('Panduan daerah', function (a) { return td('<a href="' + esc(a.bayut.src) + '" target="_blank" rel="noopener">Bayut</a>, <a href="' + esc(a.pfSrc) + '" target="_blank" rel="noopener">Property Finder</a>') })
    html += row('Pilih untuk rencana', function (a) { return td('<button type="button" class="u-btn' + (S.area === a.id ? ' u-btn-primary' : '') + '" data-area="' + a.id + '" aria-pressed="' + (S.area === a.id) + '">' + (S.area === a.id ? 'Dipilih' : 'Pilih') + '</button>') })
    $('cmp').innerHTML = html + '</tbody>'
    $('excluded').innerHTML = H.excluded.map(function (x) { return 'Tidak dimasukkan: ' + esc(x.name) + '. ' + esc(x.why) + ' ' + tip(x.name, x.why, [x.src]) }).join(' ') + ' Tanda * = perkiraan.'
  }

  function drawPairs() {
    if (S.mode !== 'fam') { $('pairs-w').innerHTML = '<p class="rx-lead">Mode sendiri: rencana hanya menghitung hunian. Pilih daerah di tabel, atau ketuk salah satu di bawah.</p><div class="rx-choice">' + H.areas.map(function (a) { return '<button type="button" class="u-chip" data-area="' + a.id + '" aria-pressed="' + (S.area === a.id) + '">' + esc(a.name.replace(/ \(.*/, '')) + '</button>' }).join('') + '</div>'; return }
    var P = R.pairs(S)
    $('pairs-w').innerHTML = '<h3 id="pairs-h">Pasangan cocok: daerah dan sekolah 20 menit atau kurang</h3><p class="rx-lead">Untuk ' + S.kids.length + ' anak (' + S.kids.map(function (k) { return R.gradeShort(k.g) }).join(', ') + '). Diurutkan dari total per tahun termurah.</p><div class="rx-choice"><a class="u-btn" href="sekolah-anak-uae.html">Ubah anak dan kelas</a></div>' +
      li(P.slice(0, 8)) + (P.length > 8 ? '<details class="u-more"' + (P.slice(8).some(function (p) { return S.area === p.a.id && S.school === p.s.id }) ? ' open' : '') + '><summary>' + (P.length - 8) + ' pasangan lain yang lebih mahal</summary>' + li(P.slice(8)) + '</details>' : '')
    function li(list) {
      return '<ul class="rx-pairs" aria-labelledby="pairs-h">' + list.map(function (p) {
        var on = S.area === p.a.id && S.school === p.s.id, over = p.rent > H.budget.max
        return '<li><button type="button" data-pair="' + p.a.id + '|' + p.s.id + '" aria-pressed="' + on + '"' + (p.ok ? '' : ' disabled') + '><b>' + esc(p.a.name.replace(/ \(.*/, '')) + ' + ' + esc(p.s.short) + '</b><span>' + R.num(p.min, 0) + ' menit, sewa ' + R.aedK(p.rent) + (over ? ', di atas anggaran sewa' : '') + (p.ok ? '' : ', kelas anak tidak tersedia') + '</span><strong>' + R.aedK(p.total) + '<small>per tahun</small></strong></button></li>'
      }).join('') + '</ul>'
    }
  }

  function rowsHtml(parts) {
    return parts.map(function (p) { return '<tr><th scope="row">' + esc(p.t) + R.est(p.est) + ' ' + tip(p.t, p.info, p.src, { est: p.est }) + '</th><td>' + R.aed(p.v) + '</td></tr>' }).join('')
  }
  function drawPlan() {
    var p = R.plan(S), box = $('plan-b')
    if (!p) { box.innerHTML = '<p class="rx-lead">Pilih satu pasangan di atas, atau pilih daerah di tabel perbandingan.</p>'; return }
    var key = p.area.id + ':' + p.kind, own = S.rent[key] || ''
    box.innerHTML = '<h3>' + esc(p.area.name) + (p.school ? ' + ' + esc(p.school.name) : '') + '</h3>' +
      (S.mode === 'fam' && !p.school ? '<p class="rx-warn">Belum ada sekolah dipilih. Pilih pasangan di atas agar uang sekolah ikut dihitung.</p>' : '') +
      p.notes.map(function (n) { return /di atas batas|tidak punya/.test(n) ? '<p class="rx-warn">' + esc(n) + '</p>' : '<p class="rx-note">' + esc(n) + '</p>' }).join('') +
      '<div class="rx-field"><label for="own-rent">Sewa dari iklan nyata (AED per tahun)</label><input type="text" inputmode="numeric" id="own-rent" maxlength="7" autocomplete="off" placeholder="' + R.num(p.rentBase.v) + '" value="' + esc(own) + '"></div>' +
      '<label class="rx-toggle"><input type="checkbox" id="opt-agent"' + (S.agent ? ' checked' : '') + '>Lewat agen (komisi sampai 5%)</label> ' +
      (S.mode === 'fam' ? '<label class="rx-toggle"><input type="checkbox" id="opt-bus"' + (S.bus ? ' checked' : '') + '>Pakai bus sekolah</label>' : '') +
      '<h3>Biaya per tahun</h3><table class="rx-rows"><tbody>' + rowsHtml(p.year) + '</tbody><tfoot><tr><th scope="row">Total per tahun</th><td>' + R.aed(p.yearTotal) + '<small>' + R.idr(p.yearTotal, S.rate) + '</small></td></tr></tfoot></table>' +
      '<h3>Biaya awal pindah (sekali)</h3><table class="rx-rows"><tbody>' + rowsHtml(p.once) + '</tbody><tfoot><tr><th scope="row">Total awal</th><td>' + R.aed(p.onceTotal) + '<small>' + R.idr(p.onceTotal, S.rate) + '</small></td></tr></tfoot></table>' +
      '<dl class="rx-tot"><div><dt>Per bulan (rata-rata)</dt><dd>' + R.aed(Math.round(p.yearTotal / 12)) + '<small>' + R.idr(p.yearTotal / 12, S.rate) + '</small></dd></div><div><dt>Tahun pertama</dt><dd>' + R.aed(p.yearTotal + p.onceTotal) + '<small>' + R.idr(p.yearTotal + p.onceTotal, S.rate) + '</small></dd></div></dl>' +
      '<div class="rx-field"><label for="rate">Kurs: Rp per 1 AED</label><input type="text" inputmode="numeric" id="rate" maxlength="6" autocomplete="off" value="' + S.rate + '">' + tip('Kurs', R.RATE.note, [R.RATE.src], { asOf: R.RATE.asOf }) + '</div>' +
      '<p class="rx-note">' + esc(H.costs.chiller.t) + ' ' + esc(H.costs.freeze.t) + ' ' + tip('Kenaikan sewa', H.costs.freeze.t, [H.costs.freeze.src]) + '</p>'
  }

  function drawStatic() {
    $('ck').innerHTML = H.checklist.concat(H.flags).map(function (c) { return '<li>' + esc(c.t) + R.est(c.est) + ' ' + tip('Sebelum kontrak', c.t, [c.src], { est: c.est }) + '</li>' }).join('')
  }
  function draw() { R.resetTips(); drawMode(); drawBars(); drawCmp(); drawPairs(); drawPlan(); drawStatic(); $('checked').textContent = H.asOf }
  function redrawKeep(sel) { R.save(); draw(); var f = sel && document.querySelector(sel); if (f) f.focus({ preventScroll: true }) }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mode],[data-solo],[data-area],[data-pair]'); if (!b) return
    if (b.dataset.mode) { S.mode = b.dataset.mode; return redrawKeep('[data-mode="' + S.mode + '"]') }
    if (b.dataset.solo) { S.solo = b.dataset.solo; return redrawKeep('[data-solo="' + S.solo + '"]') }
    if (b.dataset.area) { S.area = S.area === b.dataset.area && b.closest('table') ? '' : b.dataset.area; redrawKeep('#plan-b h3'); return }
    var ab = b.dataset.pair.split('|'); S.area = ab[0]; S.school = ab[1]
    redrawKeep('[data-pair="' + b.dataset.pair + '"]')
    var pl = $('plan-b'); if (pl && pl.getBoundingClientRect().top > innerHeight) pl.scrollIntoView({ block: 'start' })
  })
  document.addEventListener('change', function (e) {
    var t = e.target
    if (t.id === 'opt-agent') { S.agent = t.checked; redrawKeep('#opt-agent') }
    else if (t.id === 'opt-bus') { S.bus = t.checked; redrawKeep('#opt-bus') }
    else if (t.id === 'own-rent' || t.id === 'rate') {
      var v = parseInt(String(t.value).replace(/\D/g, ''), 10), p = R.plan(S)
      if (t.id === 'rate') S.rate = v >= 1000 && v <= 20000 ? v : R.RATE.aedIdr
      else { var k = p.area.id + ':' + p.kind; if (v >= 10000 && v <= 1000000) S.rent[k] = v; else delete S.rent[k] }
      redrawKeep('#' + t.id)
    }
  })
  if (window.UAEStore) window.UAEStore.sync([R.KEY], function () { S = R.load() }, draw)
  draw()
})()
