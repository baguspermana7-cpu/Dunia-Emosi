/* PRD-107: "Latihan tes jalan" on the Jalan SIM page. Top-view SVG of each road-test situation from
   reloc-road-data.js (UAERoad): the car follows its path on a smooth timeline, the dashboard shows gear, brake,
   parking brake, signal, where the eyes are and the speed, the ordered step list is tappable (jumps to that
   moment), and a quiz mode stops before every step with three choices. "Rute campuran" plays several scenarios in a
   row. Reduced motion: nothing starts by itself, playback runs at 0.7x and the signal blinks slower.
   Sources are shown as plain links (not reloc-ui tips: reloc-sim redraws and resets that shared tip list). */
(function () {
  'use strict'
  var D = window.UAERoad, host = document.getElementById('road')
  if (!D || !host) return
  var NS = 'http://www.w3.org/2000/svg'
  var RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  var byId = {}
  D.scenarios.forEach(function (s, i) { s.idx = i; byId[s.id] = s; s.st = cumulate(s.steps) })
  var SIZE = { rb: { w: 10, h: 18, gaze: 34 }, rbf: { w: 10, h: 18, gaze: 34 }, road: { w: 16, h: 30, gaze: 50 } }
  var OTHER = { car: { w: 1, h: 1 }, truck: { w: 1.25, h: 1.55 }, amb: { w: 1.1, h: 1.25 }, bus: { w: 1.35, h: 2.5 } }
  var LOOK = { front: [0, 1], center: [16, 0.55], mirL: [-62, 0.8], mirR: [56, 0.8], shL: [-142, 0.9], shR: [142, 0.9], left: [-90, 1], right: [90, 1] }

  // every step carries the full state: keys a step leaves out keep the value of the step before
  function cumulate(steps) {
    var cur = { l: 'front', s: '0', g: 'P', b: 0, hb: 0, v: 0 }
    return steps.map(function (x) { var o = {}; for (var k in cur) o[k] = x[k] == null ? cur[k] : x[k]; cur = o; return o })
  }

  // monotone cubic (Fritsch-Carlson) through the keyframes: smooth speed, never backwards, stops where kf is flat
  function curve(kf, len) {
    var xs = kf.map(function (k) { return k[0] }), ys = kf.map(function (k) { return k[1] < 0 ? len : Math.min(k[1], len) })
    var n = xs.length
    if (n === 1) return function () { return ys[0] }
    var dl = [], m = []
    for (var i = 0; i < n - 1; i++) dl.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]))
    m[0] = dl[0]; m[n - 1] = dl[n - 2]
    for (i = 1; i < n - 1; i++) m[i] = dl[i - 1] * dl[i] <= 0 ? 0 : (dl[i - 1] + dl[i]) / 2
    for (i = 0; i < n - 1; i++) {
      if (dl[i] === 0) { m[i] = 0; m[i + 1] = 0; continue }
      var a = m[i] / dl[i], b = m[i + 1] / dl[i], s = a * a + b * b
      if (s > 9) { var tau = 3 / Math.sqrt(s); m[i] = tau * a * dl[i]; m[i + 1] = tau * b * dl[i] }
    }
    return function (t) {
      if (t <= xs[0]) return ys[0]
      if (t >= xs[n - 1]) return ys[n - 1]
      var k = 0; while (t > xs[k + 1]) k++
      var h = xs[k + 1] - xs[k], u = (t - xs[k]) / h, u2 = u * u, u3 = u2 * u
      return (2 * u3 - 3 * u2 + 1) * ys[k] + (u3 - 2 * u2 + u) * h * m[k] + (-2 * u3 + 3 * u2) * ys[k + 1] + (u3 - u2) * h * m[k + 1]
    }
  }

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag)
    for (var k in attrs) e.setAttribute(k, attrs[k])
    if (parent) parent.appendChild(e)
    return e
  }

  // ---------- scenes ----------
  function sceneRb(g, filter, feat) {
    el('rect', { x: 0, y: 0, width: 400, height: 400, class: 'rd-sand' }, g)
    el('rect', { x: 154, y: 0, width: 92, height: 400, class: 'rd-asph' }, g)
    el('rect', { x: 0, y: 154, width: 400, height: 92, class: 'rd-asph' }, g)
    if (filter) {
      el('path', { d: 'M253 400 L253 300 C253 272 266 253 300 253 L330 253 C343 253 343 246 356 246 L420 246', class: 'rd-slip' }, g)
      el('path', { d: 'M262 400 L262 306 C262 284 272 262 306 262 L420 262 L420 400 Z', class: 'rd-sand' }, g)
      el('path', { d: 'M334 246 L334 260', class: 'rd-yield' }, g)
    }
    el('circle', { cx: 200, cy: 200, r: 88, class: 'rd-asph' }, g)
    ;[[196, 288, 8, 112], [196, 0, 8, 112], [0, 196, 112, 8], [288, 196, 112, 8]].forEach(function (r) { el('rect', { x: r[0], y: r[1], width: r[2], height: r[3], class: 'rd-median' }, g) })
    ;[218, 232, 182, 168].forEach(function (x) {
      el('path', { d: 'M' + x + ' 290 L' + x + ' 400 M' + x + ' 0 L' + x + ' 110', class: 'rd-dash' }, g)
      el('path', { d: 'M290 ' + x + ' L400 ' + x + ' M0 ' + x + ' L110 ' + x, class: 'rd-dash' }, g)
    })
    ;[60, 74].forEach(function (r) { el('circle', { cx: 200, cy: 200, r: r, class: 'rd-dash rd-nofill' }, g) })
    el('circle', { cx: 200, cy: 200, r: 46, class: 'rd-island' }, g)
    ;['M204 290 L246 290', 'M154 110 L196 110', 'M290 154 L290 196', 'M110 204 L110 246'].forEach(function (d) { el('path', { d: d, class: 'rd-yield' }, g) })
    // solid lane lines on the south approach: no lane change between y solid[0] and solid[1]
    if (feat.solid) [218, 232].forEach(function (x) { el('path', { d: 'M' + x + ' ' + feat.solid[0] + ' L' + x + ' ' + feat.solid[1], class: 'rd-solid' }, g) })
    var bx = filter ? 266 : 250
    if (feat.board) { el('rect', { x: bx, y: feat.board - 6, width: 12, height: 12, rx: 2, class: 'rd-board' }, g); el('rect', { x: bx + 5, y: feat.board + 6, width: 2, height: 8, class: 'rd-post' }, g) }
  }
  function sceneRoad(g, feat) {
    el('rect', { x: 0, y: 0, width: 400, height: 400, class: 'rd-sand' }, g)
    el('rect', { x: 230, y: 0, width: 170, height: 400, class: 'rd-walk' }, g)
    el('rect', { x: 80, y: 0, width: 150, height: 400, class: 'rd-asph' }, g)
    el('rect', { x: 80, y: 0, width: 56, height: 400, class: 'rd-asph rd-other-way' }, g)
    el('rect', { x: 136, y: 0, width: 10, height: 400, class: 'rd-median' }, g)
    ;[174, 202, 108].forEach(function (x) { el('path', { d: 'M' + x + ' 0 L' + x + ' 400', class: 'rd-dash' }, g) })
    el('path', { d: 'M230 0 L230 400', class: 'rd-kerb' }, g)
    if (feat.bay) {
      el('rect', { x: 230, y: feat.bay[0], width: 28, height: feat.bay[1] - feat.bay[0], class: 'rd-asph' }, g)
      el('path', { d: 'M258 ' + feat.bay[0] + ' L258 ' + feat.bay[1], class: 'rd-kerb' }, g)
    }
    // a building entrance crossing the pavement and the parking bay: no stopping in front of it
    if (feat.drive) {
      el('rect', { x: 230, y: feat.drive[0], width: 170, height: feat.drive[1] - feat.drive[0], class: 'rd-drive' }, g)
      el('path', { d: 'M230 ' + feat.drive[0] + ' L258 ' + feat.drive[0] + ' M230 ' + feat.drive[1] + ' L258 ' + feat.drive[1], class: 'rd-kerb' }, g)
    }
    // a cross road with a STOP line for my direction at y = cross + 46 (my front must stay behind it)
    if (feat.cross != null) {
      el('rect', { x: 0, y: feat.cross - 40, width: 400, height: 80, class: 'rd-asph' }, g)
      el('path', { d: 'M0 ' + feat.cross + ' L400 ' + feat.cross, class: 'rd-dash' }, g)
      el('rect', { x: 146, y: feat.cross + 44, width: 84, height: 4, class: 'rd-stopline' }, g)
      var tx = el('text', { x: 188, y: feat.cross + 66, class: 'rd-stoptxt', 'text-anchor': 'middle' }, g); tx.textContent = 'STOP'
      el('path', { d: 'M236 ' + (feat.cross + 56) + ' l4 -4 h6 l4 4 v6 l-4 4 h-6 l-4 -4 Z', class: 'rd-stopsign' }, g)
    }
    if (feat.hump != null) {
      el('rect', { x: 146, y: feat.hump - 4, width: 84, height: 8, class: 'rd-hump' }, g)
      el('path', { d: 'M146 ' + feat.hump + ' L230 ' + feat.hump, class: 'rd-hump-mark' }, g)
    }
    if (feat.zebra != null) for (var x = 84; x < 230; x += 10) el('rect', { x: x, y: feat.zebra - 10, width: 5, height: 20, class: 'rd-zebra' }, g)
    if (feat.sign != null) { el('path', { d: 'M244 ' + (feat.sign - 7) + ' L252 ' + (feat.sign + 6) + ' L236 ' + (feat.sign + 6) + ' Z', class: 'rd-sign' }, g); el('rect', { x: 243, y: feat.sign + 6, width: 2, height: 8, class: 'rd-post' }, g) }
  }

  function car(g, w, h, mine, ind) {
    var c = el('g', { class: mine ? 'rd-car rd-mine' : 'rd-car' }, g)
    if (mine) c.gaze = el('path', { class: 'rd-gaze', d: '' }, c)
    el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: w * 0.28, class: 'rd-body' }, c)
    el('rect', { x: -w / 2 + w * 0.14, y: -h / 2 + h * 0.2, width: w * 0.72, height: h * 0.2, rx: w * 0.1, class: 'rd-glass' }, c)
    el('rect', { x: -w / 2 + w * 0.16, y: h / 2 - h * 0.2, width: w * 0.68, height: h * 0.11, rx: w * 0.08, class: 'rd-glass' }, c)
    if (!mine && !ind) return c
    var r = w * 0.15
    c.ind = { L: [el('circle', { cx: -w / 2 + r, cy: -h / 2 + r, r: r, class: 'rd-ind' }, c), el('circle', { cx: -w / 2 + r, cy: h / 2 - r, r: r, class: 'rd-ind' }, c)],
      R: [el('circle', { cx: w / 2 - r, cy: -h / 2 + r, r: r, class: 'rd-ind' }, c), el('circle', { cx: w / 2 - r, cy: h / 2 - r, r: r, class: 'rd-ind' }, c)] }
    c.brk = [el('rect', { x: -w / 2 + w * 0.2, y: h / 2 - h * 0.05, width: w * 0.2, height: h * 0.05, class: 'rd-brake' }, c), el('rect', { x: w / 2 - w * 0.4, y: h / 2 - h * 0.05, width: w * 0.2, height: h * 0.05, class: 'rd-brake' }, c)]
    c.dx = -w * 0.2; c.dy = -h * 0.04
    return c
  }

  // ---------- page ----------
  var ZOOM = 1.5
  var S = { id: 'rb-kanan', mix: false, part: 0, t: 0, playing: false, quiz: false, pending: null, asked: {}, right: 0, total: 0, last: -1, zoom: !RM.matches }
  var V = {}            // current scene: svg nodes, lengths, curves
  var raf = 0, prev = 0

  function scn() { return byId[S.mix ? D.mix.parts[S.part] : S.id] }

  function build() {
    host.innerHTML =
      '<span class="rx-choice-l" id="rd-pick-l">Pilih situasi</span>' +
      '<div class="rx-choice rd-pick" role="group" aria-labelledby="rd-pick-l">' +
        D.scenarios.map(function (s) { return '<button type="button" class="u-chip" data-rdscn="' + s.id + '" aria-pressed="false">' + esc(s.t) + '</button>' }).join('') +
        '<button type="button" class="u-chip" data-rdscn="' + D.mix.id + '" aria-pressed="false">' + esc(D.mix.t) + '</button>' +
      '</div>' +
      '<div class="u-panel rd-panel">' +
        '<div class="rd-head"><h3 id="rd-title"></h3><span class="rd-part" id="rd-part"></span></div>' +
        '<p class="rd-warn" id="rd-warn" hidden></p>' +
        '<div class="rd-grid">' +
          '<div class="rd-stage u-noprint"><svg id="rd-svg" viewBox="0 0 400 400" role="img" aria-labelledby="rd-svg-t"><title id="rd-svg-t"></title></svg>' +
            '<p class="rd-legend"><span><i class="rd-k rd-k-gaze"></i>Arah mata/kepala</span><span><i class="rd-k rd-k-ind"></i>Sein</span><span><i class="rd-k rd-k-brk"></i>Lampu rem</span><span><i class="rd-k rd-k-route"></i>Jalur</span></p></div>' +
          '<div class="rd-side">' +
            '<dl class="rd-dash-b" id="rd-dash"></dl>' +
            '<div class="rd-ctl u-noprint" role="group" aria-label="Kontrol animasi">' +
              '<button type="button" class="u-btn u-btn-primary" id="rd-play">Putar</button>' +
              '<button type="button" class="u-btn" id="rd-prev" aria-label="Langkah sebelumnya">Sebelumnya</button>' +
              '<button type="button" class="u-btn" id="rd-next" aria-label="Langkah berikutnya">Berikutnya</button>' +
              '<button type="button" class="u-btn" id="rd-again">Ulangi</button>' +
              '<button type="button" class="u-btn" id="rd-quiz" aria-pressed="false">Mode tebak</button>' +
              '<button type="button" class="u-btn" id="rd-zoom" aria-pressed="' + S.zoom + '">Ikuti mobil</button>' +
            '</div>' +
            '<p class="rd-now" id="rd-now" aria-live="polite"></p>' +
            '<div class="rd-q" id="rd-q" hidden></div>' +
          '</div>' +
        '</div>' +
        '<h4 class="rd-sub">Urutan tindakan</h4><ol class="rd-steps" id="rd-steps"></ol>' +
        '<div id="rd-src"></div>' +
      '</div>' +
      '<div class="rd-cards">' +
        '<div class="u-panel"><h3>Istilah</h3><dl class="rd-terms">' + D.terms.map(function (x) { return '<dt>' + esc(x.t) + '</dt><dd>' + esc(x.d) + '</dd>' }).join('') + '</dl></div>' +
        '<div class="u-panel"><h3>Aturan resmi tes praktik</h3><p>' + esc(D.rules.pass) + '</p><h4 class="rd-sub">Gagal otomatis bila</h4><ul>' + D.rules.danger.map(function (x) { return '<li>' + esc(x) + '</li>' }).join('') + '</ul>' +
          '<details><summary>15 hal yang dinilai (Pasal 66)</summary><ol>' + D.rules.criteria.map(function (x) { return '<li>' + esc(x) + '</li>' }).join('') + '</ol></details>' +
          links([D.rules.src, 'gn27']) + '</div>' +
        '<div class="u-panel"><h3>Kesalahan yang sering menggagalkan</h3><ul>' + D.mistakes.list.map(function (x) { return '<li>' + esc(x) + '</li>' }).join('') + '</ul>' + links(D.mistakes.src) + '</div>' +
        '<div class="u-panel"><h3>Cara tes dinilai</h3><ul>' + D.facts.map(function (f) { return '<li>' + esc(f.t) + links(f.src) + '</li>' }).join('') + '</ul></div>' +
      '</div>'
  }
  function links(ids) {
    // one link per row, each a full-height tap target
    return '<div class="rd-srcs"><span class="rd-srcl">Sumber</span><ul>' + [].concat(ids).map(function (id) { var s = D.src[id]; return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.n) + ' <span class="rd-date">(' + esc(s.d) + ')</span></a></li>' }).join('') + '</ul></div>'
  }

  function load() {
    var s = scn(), svg = document.getElementById('rd-svg'), sz = SIZE[s.scene]
    while (svg.lastChild && svg.lastChild.nodeName !== 'title') svg.removeChild(svg.lastChild)
    var g = el('g', {}, svg)
    if (s.scene === 'road') sceneRoad(g, s.feat); else sceneRb(g, s.scene === 'rbf', s.feat)
    var route = el('path', { d: s.p, class: 'rd-route' }, g)
    V = { s: s, sz: sz, svg: svg, route: route, len: route.getTotalLength(), others: [] }
    V.d = curve(s.kf, V.len)
    ;(s.others || []).forEach(function (o) {
      var p = el('path', { d: o.p, class: 'rd-ghost' }, g), k = OTHER[o.k]
      var node = o.k === 'ped' ? el('circle', { r: 5, class: 'rd-ped' }, g) : car(g, sz.w * k.w, sz.h * k.h, false)
      if (o.k === 'truck') node.classList.add('rd-truck')
      var len = p.getTotalLength()
      V.others.push({ o: o, p: p, len: len, d: curve(o.kf, len), node: node, w: o.k === 'ped' ? 10 : sz.w * k.w, h: o.k === 'ped' ? 10 : sz.h * k.h })
    })
    V.car = car(g, sz.w, sz.h, true)
    document.getElementById('rd-title').textContent = s.t
    document.getElementById('rd-svg-t').textContent = 'Animasi tampak atas: ' + s.t + '. Urutan tindakan ada di daftar di bawahnya.'
    document.getElementById('rd-part').textContent = S.mix ? D.mix.t + ', bagian ' + (S.part + 1) + ' dari ' + D.mix.parts.length : ''
    var w = document.getElementById('rd-warn'); w.hidden = !s.warn; w.textContent = s.warn || ''
    document.getElementById('rd-steps').innerHTML = s.steps.map(function (x, i) {
      return '<li><button type="button" data-rdstep="' + i + '"><b>' + esc(x.a) + '</b><span>' + esc(x.d) + '</span></button></li>'
    }).join('')
    document.getElementById('rd-src').innerHTML = links(s.src)
    ;[].forEach.call(host.querySelectorAll('[data-rdscn]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.rdscn === (S.mix ? D.mix.id : S.id))) })
    S.last = -1; S.pending = null; S.asked = {}
    hideQ()
    render()
  }

  // position of a point along a path, heading in degrees clockwise from north
  function pose(path, len, d) {
    var a = path.getPointAtLength(Math.max(0, Math.min(len, d)))
    var d2 = d + 1.5 <= len ? d + 1.5 : Math.max(0, d - 1.5)
    var b = path.getPointAtLength(d2)
    var dx = b.x - a.x, dy = b.y - a.y
    if (d2 < d) { dx = -dx; dy = -dy }
    return { x: a.x, y: a.y, ang: Math.atan2(dx, -dy) * 180 / Math.PI }
  }
  function stepAt(s, t) { var i = 0; while (i + 1 < s.steps.length && s.steps[i + 1].t <= t + 1e-6) i++; return i }
  function at(t) {
    var s = V.s, p = pose(V.route, V.len, V.d(t)), i = stepAt(s, t)
    return { x: p.x, y: p.y, ang: p.ang, w: V.sz.w, h: V.sz.h, i: i, st: s.st[i],
      others: V.others.map(function (o) {
        var kf = o.o.kf, on = kf.length === 1 || (t >= kf[0][0] && t <= kf[kf.length - 1][0])
        var q = pose(o.p, o.len, o.d(t)); q.w = o.w; q.h = o.h; q.k = o.o.k; q.on = on; return q
      }) }
  }
  function gazePath(look, sz, c) {
    var L = LOOK[look] || LOOK.front, len = sz.gaze * L[1], half = 17 * Math.PI / 180, a = L[0] * Math.PI / 180
    var x0 = c.dx, y0 = c.dy
    var p = function (ang) { return (x0 + Math.sin(ang) * len).toFixed(1) + ' ' + (y0 - Math.cos(ang) * len).toFixed(1) }
    return 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' L' + p(a - half) + ' L' + p(a + half) + ' Z'
  }

  var GEARS = ['P', 'R', 'N', 'D']
  function render() {
    var s = V.s, a = at(S.t), st = a.st
    // camera: follow the car at 1.5x (the car stays readable on a phone) or show the whole scene
    var W = S.zoom ? 400 / ZOOM : 400, clamp = function (v) { return Math.max(W / 2, Math.min(400 - W / 2, v)) }
    V.svg.setAttribute('viewBox', S.zoom ? (clamp(a.x) - W / 2).toFixed(1) + ' ' + (clamp(a.y) - W / 2).toFixed(1) + ' ' + W.toFixed(1) + ' ' + W.toFixed(1) : '0 0 400 400')
    V.car.setAttribute('transform', 'translate(' + a.x.toFixed(2) + ' ' + a.y.toFixed(2) + ') rotate(' + a.ang.toFixed(1) + ')')
    V.car.gaze.setAttribute('d', gazePath(st.l, V.sz, V.car))
    ;['L', 'R'].forEach(function (k) { var on = st.s === k || st.s === 'H'; V.car.ind[k].forEach(function (n) { n.classList.toggle('is-on', on) }) })
    V.car.brk.forEach(function (n) { n.classList.toggle('is-on', !!st.b) })
    V.others.forEach(function (o, j) {
      var q = a.others[j]
      o.node.style.visibility = q.on ? '' : 'hidden'
      o.node.setAttribute('transform', 'translate(' + q.x.toFixed(2) + ' ' + q.y.toFixed(2) + ')' + (q.k === 'ped' ? '' : ' rotate(' + q.ang.toFixed(1) + ')'))
    })
    if (a.i !== S.last) {
      S.last = a.i
      document.getElementById('rd-dash').innerHTML =
        cell('Gigi', '<span class="rd-gears">' + GEARS.map(function (g) { return '<i' + (g === st.g ? ' class="is-on" aria-current="true"' : '') + '>' + g + '</i>' }).join('') + '</span>') +
        cell('Rem kaki', st.b ? '<b class="rd-on-brk">Diinjak</b>' : 'Lepas') +
        cell('Rem tangan', st.hb ? '<b>Terpasang</b>' : 'Turun') +
        cell('Sein', '<b class="rd-sig rd-sig-' + st.s + '">' + esc(D.sig[st.s]) + '</b>') +
        cell('Mata', '<b>' + esc(D.look[st.l]) + '</b>') +
        cell('Kecepatan', '<b>' + st.v + '</b> km/j')
      var x = s.steps[a.i]
      document.getElementById('rd-now').innerHTML = '<span class="rd-n">Langkah ' + (a.i + 1) + ' dari ' + s.steps.length + '</span> <b>' + esc(x.a) + '.</b> ' + esc(x.d)
      ;[].forEach.call(document.querySelectorAll('#rd-steps li'), function (li, k) { li.classList.toggle('is-now', k === a.i); li.classList.toggle('is-done', k < a.i) })
    }
  }
  function cell(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>' }

  // ---------- playback ----------
  function rate() { return RM.matches ? 0.7 : 1 }
  function setPlay(on) {
    S.playing = on
    var b = document.getElementById('rd-play'); b.textContent = on ? 'Jeda' : 'Putar'
    host.classList.toggle('is-playing', on)
    if (on && !raf) { prev = 0; raf = requestAnimationFrame(tick) }
  }
  function tick(now) {
    raf = 0
    if (!S.playing) return
    var dt = prev ? Math.min(0.1, (now - prev) / 1000) : 0
    prev = now
    var s = V.s, nt = S.t + dt * rate()
    if (S.quiz) {
      var nx = stepAt(s, S.t) + 1
      if (nx < s.steps.length && nt >= s.steps[nx].t && !S.asked[nx]) { S.t = s.steps[nx].t - 1e-3; render(); ask(nx); return }
    }
    S.t = Math.min(nt, s.dur)
    render()
    if (S.t >= s.dur) {
      if (S.mix && S.part < D.mix.parts.length - 1) { S.part++; S.t = 0; load() }
      else { setPlay(false); document.getElementById('rd-play').textContent = 'Putar lagi'; return }
    }
    raf = requestAnimationFrame(tick)
  }
  function seek(i) {
    var s = V.s; i = Math.max(0, Math.min(s.steps.length - 1, i))
    S.t = s.steps[i].t; S.last = -1; hideQ(); render()
  }

  // ---------- quiz ----------
  function ask(i) {
    setPlay(false)
    var s = V.s, good = s.steps[i].a, prevA = s.steps[i - 1].a
    var same = s.steps.map(function (x) { return x.a }).filter(function (a, k, all) { return a !== good && a !== prevA && all.indexOf(a) === k })
    var d1 = same.length ? same[(i * 5 + s.idx) % same.length] : D.wrong[(i + 3) % D.wrong.length]
    var pool = D.wrong.filter(function (w) { return w !== good && w !== d1 })
    var d2 = pool[(i * 3 + s.idx) % pool.length]
    var opts = [d1, d2], at3 = (i * 7 + s.idx) % 3
    opts.splice(at3, 0, good)
    S.pending = { i: i, good: good }
    var q = document.getElementById('rd-q')
    q.innerHTML = '<p class="rd-qh">Apa tindakan berikutnya?</p><div class="rd-qo">' + opts.map(function (o) { return '<button type="button" class="u-btn" data-rdans="' + esc(o) + '">' + esc(o) + '</button>' }).join('') + '</div><p class="rd-qf" id="rd-qf" aria-live="assertive"></p>'
    q.hidden = false
    q.querySelector('button').focus({ preventScroll: true })
  }
  function answer(txt) {
    var p = S.pending; if (!p) return
    var ok = txt === p.good, s = V.s
    S.asked[p.i] = true; S.total++; if (ok) S.right++
    ;[].forEach.call(document.querySelectorAll('[data-rdans]'), function (b) { b.disabled = true; if (b.dataset.rdans === p.good) b.classList.add('is-good'); else if (b.dataset.rdans === txt) b.classList.add('is-bad') })
    document.getElementById('rd-qf').innerHTML = (ok ? '<b>Benar.</b> ' : '<b>Belum tepat.</b> Yang benar: <b>' + esc(p.good) + '</b>. ') + esc(s.steps[p.i].d) +
      ' <span class="rd-score">Benar ' + S.right + ' dari ' + S.total + '.</span> <button type="button" class="u-btn u-btn-primary" id="rd-go">Lanjut</button>'
    S.pending = null
    document.getElementById('rd-go').focus({ preventScroll: true })
  }
  function hideQ() { var q = document.getElementById('rd-q'); if (q) { q.hidden = true; q.innerHTML = '' } }

  // ---------- input ----------
  host.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !host.contains(b)) return
    if (b.dataset.rdscn) {
      S.mix = b.dataset.rdscn === D.mix.id; if (!S.mix) S.id = b.dataset.rdscn
      S.part = 0; S.t = 0; setPlay(false); load()
      if (!RM.matches) setPlay(true)
      var again = host.querySelector('[data-rdscn="' + b.dataset.rdscn + '"]'); if (again) again.focus({ preventScroll: true })
    } else if (b.dataset.rdstep) { setPlay(false); seek(+b.dataset.rdstep) }
    else if (b.dataset.rdans != null) answer(b.dataset.rdans)
    else if (b.id === 'rd-go') { hideQ(); S.t = V.s.steps[stepAt(V.s, S.t) + 1] ? V.s.steps[stepAt(V.s, S.t) + 1].t : S.t; render(); setPlay(true) }
    else if (b.id === 'rd-play') {
      if (S.playing) setPlay(false)
      else { if (S.t >= V.s.dur) { if (S.mix) { S.part = 0; S.t = 0; load() } else S.t = 0; S.asked = {} } hideQ(); S.pending = null; setPlay(true) }
    } else if (b.id === 'rd-again') { setPlay(false); if (S.mix) { S.part = 0; S.t = 0; load() } else { S.t = 0; S.asked = {}; S.last = -1; hideQ(); render() } setPlay(true) }
    else if (b.id === 'rd-prev') { setPlay(false); seek(stepAt(V.s, S.t) - (S.t - V.s.steps[stepAt(V.s, S.t)].t > 0.4 ? 0 : 1)) }
    else if (b.id === 'rd-next') { setPlay(false); seek(stepAt(V.s, S.t) + 1) }
    else if (b.id === 'rd-zoom') { S.zoom = !S.zoom; b.setAttribute('aria-pressed', String(S.zoom)); render() }
    else if (b.id === 'rd-quiz') { S.quiz = !S.quiz; b.setAttribute('aria-pressed', String(S.quiz)); S.asked = {}; S.right = 0; S.total = 0; hideQ(); S.pending = null }
  })

  // shared drawing kit for reloc-road-vs.js (the side-by-side wrong/right view on the same page)
  window.UAERoadKit = { el: el, curve: curve, cumulate: cumulate, pose: pose, car: car, gazePath: gazePath, sceneRb: sceneRb, sceneRoad: sceneRoad, links: links, esc: esc, SIZE: SIZE, OTHER: OTHER, GEARS: GEARS, RM: RM }
  build()
  load()
  // test seam for tools/qa-prd107-road.mjs: geometry and state at any time of any scenario, no timers involved
  window.UAERoadUI = {
    ids: function () { return D.scenarios.map(function (s) { return s.id }) },
    open: function (id) { setPlay(false); S.mix = id === D.mix.id; if (!S.mix) S.id = id; S.part = 0; S.t = 0; load(); var e = V.route.getPointAtLength(V.len); return { dur: V.s.dur, len: V.len, end: { x: e.x, y: e.y }, scene: V.s.scene } },
    at: function (t) { return at(t) },
    seek: function (t) { setPlay(false); S.t = t; S.last = -1; render() },
    state: function () { return { id: V.s.id, mix: S.mix, part: S.part, t: S.t, playing: S.playing, quiz: S.quiz, zoom: S.zoom, pending: S.pending && S.pending.i, right: S.right, total: S.total } }
  }
})()
