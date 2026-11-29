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
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
  function fmt(iso) { return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) }
  function tick(iso) { return new Date(iso + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'numeric' }) }
  function track() { return TRACKS.filter(function (t) { return t.id === cur })[0] }
  // dependency level: 0 for a step that waits for nothing, else one more than the deepest step it waits for
  function levels(steps) {
    var by = {}, lv = {}; steps.forEach(function (s) { by[s.id] = s })
    function L(id, seen) { if (lv[id] != null) return lv[id]; if (seen[id]) return 0; seen[id] = 1; var m = -1; (by[id].needs || []).forEach(function (n) { if (by[n]) m = Math.max(m, L(n, seen)) }); return (lv[id] = m + 1) }
    steps.forEach(function (s) { L(s.id, {}) }); return lv
  }
  function laneOf(t, s) { var p = t.lane || F.placeOf(s); return p === 'id' ? 'id' : 'ae' }

  // ---- one drawing routine for both pictures: boxes in rows by level, an arrow for every edge
  // spec: { lanes: ['id','ae'] | null, nodes: [{ id, level, lane, html }], edges: [[from, to]] }
  function draw(boxId, spec) {
    var box = $(boxId), max = 0, lanes = spec.lanes
    spec.nodes.forEach(function (n) { if (n.level > max) max = n.level })
    var html = lanes ? '<div class="u-fl-head" style="--lanes:' + lanes.length + '">' + lanes.map(function (l) { return '<span class="u-fl-lane u-at-' + l + '">' + F.PLACE[l] + '</span>' }).join('') + '</div>' : ''
    for (var r = 0; r <= max; r++) {
      var row = spec.nodes.filter(function (n) { return n.level === r })
      html += lanes ? '<div class="u-fl-row" style="--lanes:' + lanes.length + '">' + lanes.map(function (l) { return '<div class="u-fl-cell">' + row.filter(function (n) { return n.lane === l }).map(function (n) { return n.html }).join('') + '</div>' }).join('') + '</div>'
        : '<div class="u-fl-row u-fl-free" style="--lanes:' + row.length + '">' + row.map(function (n) { return n.html }).join('') + '</div>'
    }
    box.innerHTML = '<svg class="u-fl-lines" aria-hidden="true"></svg>' + html
    box._edges = spec.edges; lines(box)
  }
  // from the bottom of the earlier box to the top of the later one, drawn behind the boxes
  function lines(box) {
    var svg = box.querySelector('.u-fl-lines'); if (!svg || !box._edges || !box.offsetHeight) return
    var o = box.getBoundingClientRect(), el = {}, out = '', mk = box.id + '-arrow'
    box.querySelectorAll('.u-fl-node').forEach(function (n) { el[n.dataset.id] = n.getBoundingClientRect() })
    box._edges.forEach(function (e) {
      var a = el[e[0]], b = el[e[1]]; if (!a || !b) return
      var x1 = a.left + a.width / 2 - o.left, y1 = a.bottom - o.top, x2 = b.left + b.width / 2 - o.left, y2 = b.top - o.top - 5, my = (y1 + y2) / 2
      out += '<path data-from="' + esc(e[0]) + '" data-to="' + esc(e[1]) + '" d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' C' + x1.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" marker-end="url(#' + mk + ')"/>'
    })
    var w = box.scrollWidth, h = box.scrollHeight
    svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
    svg.innerHTML = '<defs><marker id="' + mk + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>' + out
  }
  function sched(t) { if (!t.timed) return null; var start = meta.start || today(), pl = FM.plan(F, t.steps, t.saved, start, today()); return { r: pl.schedule, base: pl.anchor, total: Math.max(1, pl.schedule.total[1]) } }
  // the parts of a track: its phases (documents, family) or its stages (licence), each with the steps inside
  function parts(t) {
    if (t.id === 'sim') return S.process.stages.map(function (g) { return { id: g.id, title: g.title, steps: t.steps.filter(function (s) { return g.steps.indexOf(s.id) >= 0 }) } })
    return t.phases.map(function (p) { return { id: p.id, title: p.title.replace(/^\d+\.\s*/, ''), steps: t.steps.filter(function (s) { return s.phase === p.id }) } })
  }
  // No picture of part-to-part arrows: the parts run side by side and only single steps wait for each other, so
  // such arrows read as "children first, then wife" while the dates say the opposite (seen on a screenshot, removed).
  // the picture: every step, in two lanes by place, a row per dependency level
  function renderChart() {
    var t = track(), lv = levels(t.steps), num = {}, edges = []
    t.steps.forEach(function (s, i) { num[s.id] = i + 1; (s.needs || []).forEach(function (n) { edges.push([n, s.id]) }) })
    var lanes = ['id', 'ae'].filter(function (l) { return t.steps.some(function (s) { return laneOf(t, s) === l }) })
    draw('alur-chart', { lanes: lanes, edges: edges, nodes: t.steps.map(function (s) {
      var st = F.state(t.saved, s.id).status, place = t.lane || F.placeOf(s), waits = (s.needs || []).filter(function (n) { return num[n] }).map(function (n) { return num[n] }).sort(function (x, y) { return x - y })
      return { id: s.id, level: lv[s.id], lane: laneOf(t, s), html: '<a class="u-fl-node" data-id="' + esc(s.id) + '" data-k="' + st + '" href="' + t.href + (t.hash ? '#step-' + esc(s.id) : '') + '">' +
        '<span class="u-fl-n">' + num[s.id] + '</span><span class="u-fl-t">' + esc(s.title) + '</span>' +
        // the arrows can cross; the numbers say exactly which steps this one waits for
        (waits.length || place === 'on' || st !== 'todo' ? '<span class="u-fl-meta">' + (place === 'on' ? '<span class="u-tag u-at-on">' + F.PLACE.on + '</span>' : '') + (st !== 'todo' ? '<span class="u-tag u-fl-st">' + STATUS[st] + '</span>' : '') + (waits.length ? '<span class="u-muted u-fl-w">Setelah langkah <b>' + waits.join(', ') + '</b></span>' : '') + '</span>' : '') + '</a>' }
    }) })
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
    renderChart(); renderTime()
    var t = track()
    window.__uaeAlur = { track: cur, steps: t.steps.length, parts: parts(t).length, edges: t.steps.reduce(function (a, s) { return a + (s.needs || []).filter(function (n) { return t.steps.some(function (x) { return x.id === n }) }).length }, 0) }
  }
  $('alur-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-alur]'); if (!b) return; cur = b.dataset.alur; render(); var again = document.querySelector('[data-alur="' + cur + '"]'); if (again) again.focus({ preventScroll: true }) })
  var raf = 0, redraw = function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { lines($('alur-chart')) }) }
  window.addEventListener('resize', redraw)
  if (window.ResizeObserver) new ResizeObserver(redraw).observe($('alur-chart'))
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw)
  render()
})()
