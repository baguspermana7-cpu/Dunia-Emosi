/* PRD-106 §3: the page "Jalan SIM Abu Dhabi". Golden Chance explained with sources, the ordered steps from documents
   to the licence (each one ticked and saved), the documents checklist, the two Abu Dhabi driving schools side by side
   with contacts and packages, and the total cost for the chosen path and school. */
(function () {
  'use strict'
  var R = window.RX, D = R.D.sim, $ = R.$, esc = R.esc, tip = R.tip
  var S = R.load()
  var GOV = ['file', 'book', 'road', 'issue']          // government fees outside any school package
  var PATHS = [{ k: 'gc', t: 'Golden Chance' }, { k: 'expert', t: 'Expert' }, { k: 'beginner', t: 'Beginner' }]
  function step(id) { return D.steps.filter(function (s) { return s.id === id })[0] }
  function school(id) { return D.schools.filter(function (s) { return s.id === id })[0] }
  // the package a school sells for a path; EDC has no Expert/Beginner package on its archived page, its Regular course
  // (for foreign licence holders) stands in for both
  function pack(sc, path) {
    var m = sc.packs.filter(function (p) { return p.k === path })[0]
    if (!m && sc.id === 'edc' && path !== 'gc') m = sc.packs.filter(function (p) { return p.k === 'regular' })[0]
    return m
  }

  function facts(list) {
    return '<ul class="rx-facts">' + list.map(function (f) { return '<li>' + esc(f.t) + R.est(f.est) + ' ' + tip('Sumber', f.t, f.src, { est: f.est, asOf: f.asOf }) + '</li>' }).join('') + '</ul>'
  }
  function drawGolden() {
    var g = D.golden
    $('gc').innerHTML =
      '<h3>Apa itu</h3>' + facts(g.what) +
      '<h3>Siapa yang boleh</h3>' + facts(g.eligible) +
      '<h3>Isi paket dan biaya</h3>' + facts(g.includes) +
      '<h3>Kalau gagal</h3>' + facts(g.fail)
  }

  function drawTotal() {
    var sc = school(S.simSchool), p = pack(sc, S.simPath), lo = 0, hi = 0, rows = []
    var add = function (t, a, b, e, src, info) { lo += a; hi += b; rows.push('<tr><th scope="row">' + esc(t) + R.est(e) + ' ' + tip(t, info, src, { est: e }) + '</th><td>' + (a === b ? R.aed(a) : R.aed(a) + ' - ' + R.aed(b)) + '</td></tr>') }
    ;['translate', 'eye'].forEach(function (id) { var s = step(id); add(s.t, s.cost.min, s.cost.max, s.cost.est, s.cost.source, s.cost.note) })
    add(sc.name.replace(/ \(.*/, '') + ': ' + p.n, p.p, p.p, p.est, p.src, p.inc + '.')
    GOV.forEach(function (id) { var s = step(id); add(s.t.replace(/ \(.*/, ''), s.cost.min, s.cost.max, s.cost.est, s.cost.source, s.cost.note) })
    $('sim-total').innerHTML = '<table class="rx-rows"><tbody>' + rows.join('') + '</tbody><tfoot><tr><th scope="row">Total</th><td>' +
      (lo === hi ? R.aed(lo) : R.aed(lo) + ' - ' + R.aed(hi)) + '<small>' + R.idr(lo, S.rate) + (lo === hi ? '' : ' - ' + R.idr(hi, S.rate)) + '</small></td></tr></tfoot></table>' +
      (S.simPath === 'gc' ? '<p class="rx-note">Bila tes jalan Golden Chance gagal, tambah paket praktik di sekolah (lihat "Kalau gagal").</p>' : '') +
      (sc.id === 'edc' && S.simPath !== 'gc' ? '<p class="rx-note">EDC: paket Regular untuk pemegang SIM asing dipakai untuk Expert dan Beginner (arsip Okt 2025).</p>' : '')
    $('sum-total').textContent = lo === hi ? R.aed(lo) : R.aed(lo) + '-' + R.num(hi)
  }

  function drawChoices() {
    $('path-c').innerHTML = PATHS.map(function (p) { return '<button type="button" class="u-chip" data-path="' + p.k + '" aria-pressed="' + (S.simPath === p.k) + '">' + p.t + '</button>' }).join('')
    $('school-c').innerHTML = D.schools.map(function (s) { return '<button type="button" class="u-chip" data-sch="' + s.id + '" aria-pressed="' + (S.simSchool === s.id) + '">' + esc(s.name.replace(/ \(.*/, '')) + '</button>' }).join('')
  }

  function drawSteps() {
    var done = 0
    $('steps').innerHTML = D.steps.map(function (s) {
      var on = !!S.simSteps[s.id]; if (on) done++
      var c = s.cost, money = c.max === 0 ? (c.note ? 'Termasuk paket' : 'Gratis') : (c.min === c.max ? R.aed(c.min) : R.aed(c.min) + ' - ' + R.aed(c.max))
      return '<li class="rx-step' + (on ? ' is-done' : '') + '"><input type="checkbox" id="st-' + s.id + '" data-step="' + s.id + '"' + (on ? ' checked' : '') + ' aria-label="Selesai: ' + esc(s.t) + '">' +
        '<h3><label for="st-' + s.id + '">' + esc(s.t) + '</label></h3>' +
        '<p>' + esc(s.what) + '</p>' +
        '<p class="rx-meta"><span><b>Di mana:</b> ' + esc(s.where) + '</span><span><b>Waktu:</b> ' + esc(s.time) + '</span><span><b>Biaya:</b> ' + money + R.est(c.est) + ' ' + tip(s.t, (c.note || money) + (s.tips.length ? ' ' + s.tips.join(' ') : ''), c.source, { est: c.est }) + '</span></p>' +
        (s.tips.length ? '<p class="rx-note">' + esc(s.tips.join(' ')) + '</p>' : '') + '</li>'
    }).join('')
    $('sum-steps').textContent = done + '/' + D.steps.length
    $('bar-steps').style.transform = 'scaleX(' + (done / D.steps.length) + ')'
  }

  function drawDocs() {
    var done = 0
    $('docs').innerHTML = D.docs.map(function (d) {
      var on = !!S.simDocs[d.id]; if (on) done++
      return '<li><label><input type="checkbox" data-doc="' + d.id + '"' + (on ? ' checked' : '') + '><span><b>' + esc(d.t) + R.est(d.est) + '</b><span class="rx-d">' + esc(d.d) + '</span></span>' + tip(d.t, d.d, d.src, { est: d.est, asOf: d.asOf }) + '</label></li>'
    }).join('')
    $('sum-docs').textContent = done + '/' + D.docs.length
  }

  function cell(html) { return '<td>' + html + '</td>' }
  function drawSchools() {
    var L = D.schools, row = function (h, f, info) { return '<tr><th scope="row">' + h + (info ? ' ' + info : '') + '</th>' + L.map(function (s) { return cell(f(s)) }).join('') + '</tr>' }
    var prices = ['gc', 'expert', 'beginner'].map(function (k) { return L.map(function (s) { var p = pack(s, k); return p ? p.p : Infinity }) })
    var best = function (k, s) { var v = prices[k]; var m = Math.min.apply(null, v); return v[L.indexOf(s)] === m ? ' rx-best' : '' }
    var priceRow = function (h, k, i) {
      return '<tr><th scope="row">' + h + '</th>' + L.map(function (s) {
        var p = pack(s, k)
        return '<td class="' + best(i, s) + '"><span class="rx-big">' + R.aed(p.p) + '</span><span class="rx-sub">' + esc(p.n) + R.est(p.est) + '</span>' + tip(s.name + ': ' + p.n, p.inc + '.', p.src, { est: p.est }) + '</td>'
      }).join('') + '</tr>'
    }
    $('sch-cmp').innerHTML = '<thead><tr><th scope="col">Sekolah</th>' + L.map(function (s) { return '<th scope="col">' + esc(s.name) + (s.verified ? '' : '<small>Situs hanya bisa dibuka dari UAE</small>') + '</th>' }).join('') + '</tr></thead><tbody>' +
      priceRow('Golden Chance', 'gc', 0) + priceRow('Expert', 'expert', 1) + priceRow('Beginner', 'beginner', 2) +
      row('Telepon', function (s) { return '<a href="tel:' + s.tel + '">' + esc(s.phone) + '</a>' }) +
      row('Email', function (s) { return (s.email ? '<a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a>' : 'Tidak ada') + '<span class="rx-sub">' + esc(s.emailNote) + '</span>' }) +
      row('Formulir / situs', function (s) { return '<a href="' + esc(s.contactUrl) + '" target="_blank" rel="noopener">' + esc(R.host(s.contactUrl)) + '</a>' + (s.app ? '<span class="rx-sub">Aplikasi: ' + esc(s.app) + '</span>' : '') }) +
      row('Cabang', function (s) { return '<ul>' + s.branches.map(function (b) { return '<li><a href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(b.q) + '" target="_blank" rel="noopener">' + esc(b.n) + '</a>' + (b.h ? '<span class="rx-sub">' + esc(b.h) + '</span>' : '') + (b.est ? R.est(true) : '') + '</li>' }).join('') + '</ul>' }) +
      row('Bahasa kelas', function (s) { return s.langs ? esc(s.langs) : 'Tanyakan' }) +
      row('Catatan', function (s) { return esc(s.note) + (s.verifyNote ? '<span class="rx-sub">' + esc(s.verifyNote) + '</span>' : '') }) +
      '</tbody>'
    $('sch-other').innerHTML = esc(D.otherNote) + ' ' + tip('Sekolah lain', D.otherNote, D.otherSrc)
  }

  function draw() { R.resetTips(); drawGolden(); drawChoices(); drawTotal(); drawSteps(); drawDocs(); drawSchools(); $('checked').textContent = D.asOf }
  document.addEventListener('change', function (e) {
    var t = e.target
    if (t.dataset.step) { S.simSteps[t.dataset.step] = t.checked; if (!t.checked) delete S.simSteps[t.dataset.step]; R.save(); draw(); var n = $('st-' + t.dataset.step); if (n) n.focus({ preventScroll: true }) }
    else if (t.dataset.doc) { S.simDocs[t.dataset.doc] = t.checked; if (!t.checked) delete S.simDocs[t.dataset.doc]; R.save(); drawDocs() }
  })
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-path],[data-sch]'); if (!b) return
    if (b.dataset.path) S.simPath = b.dataset.path; else S.simSchool = b.dataset.sch
    R.save(); drawChoices(); drawTotal()
    var again = document.querySelector(b.dataset.path ? '[data-path="' + b.dataset.path + '"]' : '[data-sch="' + b.dataset.sch + '"]'); if (again) again.focus({ preventScroll: true })
  })
  if (window.UAEStore) window.UAEStore.sync([R.KEY], function () { S = R.load() }, draw)
  draw()
})()
