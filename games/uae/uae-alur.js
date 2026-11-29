/* PRD-59 8.16 flow map on relokasi-uae.html: the whole process as a picture. Built from the same step data the
   checklists use (needs, place, days, saved status); nothing is typed twice.
   - Flowchart: two lanes (in Indonesia, in Abu Dhabi), one row per dependency level, an arrow for every "needs".
   - Schedule: one bar per step from the family schedule engine (only the family steps carry days). */
(function () {
  'use strict'
  var F = window.UAEFlow, D = window.UAEDocs, S = window.UAESim, Q = window.UAEQuiz, FM = window.UAEFamily
  var $ = function (id) { return document.getElementById(id) }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  if (!F || !D || !S || !FM || !$('alur')) return
  var meta = UAEStore.read(UAEStore.KEYS.familyMeta, {})
  var fam = FM.build(Array.isArray(meta.kids) && meta.kids.length ? meta.kids : [{ name: 'Anak 1', stage: 'g2' }, { name: 'Anak 2', stage: 'g2' }])
  var TRACKS = [
    { id: 'family', title: 'Visa keluarga', steps: fam.steps, phases: fam.phases, saved: F.migrate(UAEStore.read(UAEStore.KEYS.family, {})), href: 'visa-keluarga-uae.html', hash: true, timed: true },
    { id: 'docs', title: 'Dokumen kerja', steps: D.steps, phases: D.phases, saved: F.migrate(UAEStore.read(UAEStore.KEYS.docs, {})), href: 'pindah-abudhabi.html', hash: true },
    { id: 'sim', title: 'SIM', steps: S.process.steps, phases: [], saved: (Q.migrate(UAEStore.read(UAEStore.KEYS.sim, {})).process) || { steps: {} }, href: 'ujian-sim-abudhabi.html', lane: 'ae' }
  ]
  var cur = 'family', STATUS = { todo: 'Belum', doing: 'Sedang', done: 'Selesai' }
  var opened = {} // 8.18: which parts the reader has open, per track; unset = the first unfinished part
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
  function fmt(iso) { return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) }
  function tick(iso) { return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'numeric' }) }
  function track() { return TRACKS.filter(function (t) { return t.id === cur })[0] }
  // ---- the picture (8.17): one card per part, inside it the steps as rails. A rail is a chain: each step on it
  // waits for the one above, so the only lines drawn are short and straight. Every other "needs" is written on
  // the step as "Setelah langkah 5, 12". (8.16 drew a curve per "needs": 48 curves crossed behind 42 boxes.)
  // rail link: the last in-part need not already continued by another step
  function rails(ps) {
    var inP = {}, taken = {}, prev = {}, next = {}
    ps.forEach(function (s) { inP[s.id] = 1 })
    ps.forEach(function (s) {
      var c = (s.needs || []).filter(function (n) { return inP[n] && !taken[n] })
      if (c.length) { var n = c[c.length - 1]; taken[n] = 1; prev[s.id] = n; next[n] = s.id }
    })
    var by = {}; ps.forEach(function (s) { by[s.id] = s })
    return { prev: prev, chains: ps.filter(function (s) { return !prev[s.id] }).map(function (s) { var c = []; for (var k = s.id; k; k = next[k]) c.push(by[k]); return c }) }
  }
  function sched(t) { if (!t.timed) return null; var start = meta.start || today(), pl = FM.plan(F, t.steps, t.saved, start, today()); return { r: pl.schedule, base: pl.anchor, total: Math.max(1, pl.schedule.total[1]) } }
  // the parts of a track: its phases (documents, family) or its stages (licence), each with the steps inside
  function parts(t) {
    if (t.id === 'sim') return S.process.stages.map(function (g) { return { id: g.id, title: g.title, steps: t.steps.filter(function (s) { return g.steps.indexOf(s.id) >= 0 }) } })
    return t.phases.map(function (p) { return { id: p.id, title: p.title.replace(/^\d+\.\s*/, ''), steps: t.steps.filter(function (s) { return s.phase === p.id }) } })
  }
  function renderChart() {
    var t = track(), num = {}, need = {}
    t.steps.forEach(function (s, i) { num[s.id] = i + 1 })
    var ps = parts(t), first = -1
    ps.forEach(function (p, i) { var pr = F.progress(p.steps, t.saved); if (first < 0 && pr.done < pr.n) first = i })
    if (!opened[cur]) { opened[cur] = {}; if (ps[Math.max(first, 0)]) opened[cur][ps[Math.max(first, 0)].id] = 1 }
    $('alur-chart').innerHTML = ps.map(function (p, pi) {
      var r = rails(p.steps), pr = F.progress(p.steps, t.saved)
      return '<details class="u-rl-part" data-part="' + esc(p.id) + '"' + (opened[cur][p.id] ? ' open' : '') + '><summary><span>' + esc(p.title) + '</span> <span class="u-muted" data-noi18n>' + pr.done + '/' + pr.n + '</span></summary>' +
        '<span class="u-progress"><i style="--p:' + (pr.n ? pr.done / pr.n : 0) + '"></i></span>' +
        r.chains.map(function (c) {
          return '<ol class="u-rl">' + c.map(function (s) {
            var st = F.state(t.saved, s.id).status, place = t.lane || F.placeOf(s), all = (s.needs || []).filter(function (n) { return num[n] })
            var waits = all.filter(function (n) { return n !== r.prev[s.id] }).map(function (n) { return num[n] }).sort(function (x, y) { return x - y })
            need[s.id] = all.map(function (n) { return num[n] }).sort(function (x, y) { return x - y })
            return '<li data-k="' + st + '"><a class="u-fl-node" data-id="' + esc(s.id) + '" data-k="' + st + '"' + (r.prev[s.id] ? ' data-prev="' + esc(r.prev[s.id]) + '"' : '') + ' href="' + t.href + (t.hash ? '#step-' + esc(s.id) : '') + '">' +
              '<span class="u-fl-n">' + num[s.id] + '</span><span class="u-fl-t">' + esc(s.title) + '</span>' +
              '<span class="u-fl-meta"><span class="u-tag u-at-' + place + '">' + F.PLACE[place] + '</span>' + (st !== 'todo' ? '<span class="u-tag u-fl-st">' + STATUS[st] + '</span>' : '') +
              (waits.length ? '<span class="u-muted u-fl-w">Setelah langkah <b>' + waits.join(', ') + '</b></span>' : '') + '</span></a></li>'
          }).join('') + '</ol>'
        }).join('') + '</details>'
    }).join('')
    syncAll()
    return need
  }
  // 8.18: fold and unfold. The button says what a tap will do.
  function partsEl() { return [].slice.call($('alur-chart').querySelectorAll('details.u-rl-part')) }
  function syncAll() { var d = partsEl(), all = d.length && d.every(function (x) { return x.open }); $('alur-all').firstElementChild.textContent = all ? 'Tutup semua' : 'Buka semua'; $('alur-all').setAttribute('aria-expanded', String(!!all)) }
  // 8.18: the open steps done in Indonesia, as plain text for the person there. Always Indonesian: it is for the family.
  function tasks() {
    var t = track(), out = []
    t.steps.forEach(function (s, i) { if ((t.lane || F.placeOf(s)) === 'id' && F.state(t.saved, s.id).status !== 'done') out.push((i + 1) + '. ' + s.title) })
    return out
  }
  function say(m) { $('alur-share-msg').firstElementChild.textContent = m }
  function send() {
    var list = tasks(); if (!list.length) return
    var text = 'Tugas di Indonesia, ' + track().title + ' (' + list.length + ' langkah belum selesai):\n' + list.join('\n')
    if (navigator.share) { navigator.share({ text: text }).then(function () { say('Daftar dikirim.') }, function () {}); return }
    var done = function () { say('Daftar disalin. Tempel di WhatsApp atau pesan lain.') }
    var manual = function () { var a = $('alur-share-text'); a.hidden = false; a.value = text; a.focus(); a.select(); say('Salin teks di bawah ini.') }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, manual); else manual()
  }
  // schedule bars. rows: [{ id, label html, s, e, k, place, crit }]
  function bars(sc, rows) {
    var step = 7; while (sc.total / step > 6) step += 7
    var ticks = []; for (var d = 0; d <= sc.total; d += step) ticks.push(d)
    var pct = function (v) { return (v / sc.total * 100).toFixed(2) + '%' }
    return '<div class="u-gt-axis" aria-hidden="true">' + ticks.map(function (d) { return '<span style="left:' + pct(d) + '">' + esc(tick(F.addDays(sc.base, d))) + '</span>' }).join('') + '</div>' +
      '<ol class="u-gt">' + rows.map(function (x) {
        return '<li data-id="' + esc(x.id) + '" data-k="' + x.k + '"' + (x.crit ? ' class="u-gt-crit"' : '') + ' data-s="' + x.s + '" data-e="' + x.e + '">' + x.label +
          '<span class="u-gt-lane"><i class="u-at-' + x.place + '" style="left:' + pct(x.s) + ';width:' + pct(Math.max(x.e - x.s, sc.total * 0.012)) + '"></i></span>' +
          '<span class="u-muted u-small">' + (x.k === 'done' ? 'Selesai' : esc(fmt(F.addDays(sc.base, x.s)) + ' sampai ' + fmt(F.addDays(sc.base, x.e)))) + '</span></li>'
      }).join('') + '</ol>'
  }
  function renderTime() {
    var t = track(), sc = sched(t)
    $('alur-time-wrap').hidden = !sc; $('alur-none').hidden = !!sc
    if (!sc) { $('alur-time').innerHTML = ''; $('alur-time-all').innerHTML = ''; return }
    var num = {}, crit = {}; t.steps.forEach(function (s, i) { num[s.id] = i + 1 }); sc.r.critical.forEach(function (id) { crit[id] = 1 })
    $('alur-time').innerHTML = bars(sc, parts(t).map(function (p, i) {
      var pr = F.progress(p.steps, t.saved), s0 = p.steps.reduce(function (m, s) { return Math.min(m, sc.r.steps[s.id].start[0]) }, sc.total), e1 = p.steps.reduce(function (m, s) { return Math.max(m, sc.r.steps[s.id].end[1]) }, 0)
      var ae = p.steps.filter(function (s) { return F.placeOf(s) !== 'id' }).length * 2 >= p.steps.length
      return { id: p.id, s: s0, e: e1, k: pr.n && pr.done === pr.n ? 'done' : 'todo', place: ae ? 'ae' : 'id', crit: p.steps.some(function (s) { return crit[s.id] }),
        label: '<a class="u-gt-t" href="' + t.href + '#phase-' + esc(p.id) + '"><span class="u-fl-n">' + (i + 1) + '</span><span>' + esc(p.title) + '</span></a>' }
    }))
    var rows = t.steps.slice().sort(function (a, b) { return sc.r.steps[a.id].start[1] - sc.r.steps[b.id].start[1] || sc.r.steps[a.id].end[1] - sc.r.steps[b.id].end[1] || num[a.id] - num[b.id] })
    $('alur-time-all').innerHTML = bars(sc, rows.map(function (s) {
      var x = sc.r.steps[s.id]
      return { id: s.id, s: x.start[0], e: x.end[1], k: F.state(t.saved, s.id).status, place: F.placeOf(s), crit: crit[s.id],
        label: '<a class="u-gt-t" href="' + t.href + '#step-' + esc(s.id) + '"><span class="u-fl-n">' + num[s.id] + '</span><span>' + esc(s.title) + '</span></a>' }
    }))
  }
  function render() {
    $('alur-tabs').innerHTML = TRACKS.map(function (t) { var p = F.progress(t.steps, t.saved); return '<button type="button" class="u-chip" data-alur="' + t.id + '" aria-pressed="' + (t.id === cur) + '">' + '<span>' + esc(t.title) + '</span> <span data-noi18n>(' + p.done + '/' + p.n + ')</span></button>' }).join('')
    var need = renderChart(); renderTime()
    var t = track()
    $('alur-share').hidden = !tasks().length; say(''); $('alur-share-text').hidden = true
    window.__uaeAlur = { track: cur, steps: t.steps.length, parts: parts(t).length, need: need }
  }
  $('alur-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-alur]'); if (!b) return; cur = b.dataset.alur; render(); var again = document.querySelector('[data-alur="' + cur + '"]'); if (again) again.focus({ preventScroll: true }) })
  $('alur-all').addEventListener('click', function () { var d = partsEl(), open = !d.every(function (x) { return x.open }); d.forEach(function (x) { x.open = open }) })
  $('alur-chart').addEventListener('toggle', function (e) { var d = e.target; if (!d.dataset || !d.dataset.part) return; if (d.open) opened[cur][d.dataset.part] = 1; else delete opened[cur][d.dataset.part]; syncAll() }, true)
  $('alur-share').addEventListener('click', send)
  render()
})()
