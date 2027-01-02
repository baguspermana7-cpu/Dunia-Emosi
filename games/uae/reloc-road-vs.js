/* PRD-108: "Situasi membingungkan: salah vs benar". Two top-view animations side by side on one clock, left the
   wrong reaction and right the correct one, for each situation in reloc-road-vs-data.js (UAERoadVS). Drawing comes
   from reloc-road.js (window.UAERoadKit), so the scenes, cars and gaze look the same as "Latihan tes jalan".
   Below the pair: why the left one is wrong and what it costs on the test, the rule of thumb, both step lists
   (tap a step to jump both sides to that moment) and the sources.
   Reduced motion: nothing starts by itself, playback runs at 0.7x, the follow camera is off, blinking is slow. */
(function () {
  'use strict'
  var K = window.UAERoadKit, D = window.UAERoadVS, R = window.UAERoad, host = document.getElementById('road-vs')
  if (!K || !D || !R || !host) return
  var el = K.el, esc = K.esc
  var SRC = {}
  ;[R.src, D.src].forEach(function (m) { for (var k in m) SRC[k] = m[k] })
  var byId = {}
  D.list.forEach(function (s) {
    byId[s.id] = s
    ;['bad', 'good'].forEach(function (side) {
      var x = s[side]
      x.st = K.cumulate(x.steps)
      // parked cars and the school bus are the same on both sides
      var shared = (s.parked || []).map(function (y) { return { k: 'car', p: 'M247 ' + y + ' L247 ' + (y - 10), kf: [[0, 0]] } })
      if (s.bus) shared.push({ k: 'bus', p: s.bus.p, kf: s.bus.kf, arm: s.bus.arm })
      x.all = shared.concat(x.others || [])
    })
  })
  var LOOK_SHORT = { front: 'depan', center: 'kaca tengah', mirL: 'spion kiri', mirR: 'spion kanan', shL: 'bahu kiri', shR: 'bahu kanan', left: 'kiri', right: 'kanan' }
  var ZOOM = 1.5
  var S = { id: D.list[0].id, t: 0, playing: false, zoom: !K.RM.matches }
  var V = {}
  var raf = 0, prev = 0

  function build() {
    host.innerHTML =
      '<span class="rx-choice-l" id="vs-pick-l">Pilih situasi</span>' +
      '<div class="rx-choice rd-pick" role="group" aria-labelledby="vs-pick-l">' +
        D.list.map(function (s) { return '<button type="button" class="u-chip" data-vsscn="' + s.id + '" aria-pressed="false">' + esc(s.t) + '</button>' }).join('') +
      '</div>' +
      '<div class="u-panel rd-panel rd-vs">' +
        '<h4 class="rd-vs-title" id="vs-title"></h4>' +
        '<p class="rd-vs-q" id="vs-q"></p>' +
        '<div class="rd-vs-pair">' + side('bad', 'Salah') + side('good', 'Benar') + '</div>' +
        '<div class="rd-ctl u-noprint" role="group" aria-label="Kontrol animasi salah dan benar">' +
          '<button type="button" class="u-btn u-btn-primary" id="vs-play">Putar</button>' +
          '<button type="button" class="u-btn" id="vs-again">Ulangi</button>' +
          '<button type="button" class="u-btn" id="vs-zoom" aria-pressed="' + S.zoom + '">Ikuti mobil</button>' +
        '</div>' +
        '<div class="rd-vs-why">' +
          '<div class="rd-vs-col rd-vs-colbad"><h5 class="rd-sub">Kenapa salah</h5><p class="rd-vs-cost" id="vs-cost"></p><ol class="rd-steps" id="vs-steps-bad"></ol></div>' +
          '<div class="rd-vs-col rd-vs-colgood"><h5 class="rd-sub">Yang benar</h5><p class="rd-vs-key" id="vs-key"></p><ol class="rd-steps" id="vs-steps-good"></ol></div>' +
        '</div>' +
        '<div id="vs-src"></div>' +
      '</div>'
  }
  function side(k, label) {
    return '<div class="rd-vs-side rd-vs-' + k + '" data-vsside="' + k + '">' +
      '<p class="rd-vs-tag">' + label + '</p>' +
      '<svg id="vs-svg-' + k + '" viewBox="0 0 400 400" role="img" aria-labelledby="vs-svg-' + k + '-t"><title id="vs-svg-' + k + '-t"></title></svg>' +
      '<p class="rd-vs-now" id="vs-now-' + k + '" aria-live="polite"></p>' +
      '<p class="rd-vs-dash" id="vs-dash-' + k + '"></p>' +
    '</div>'
  }
  function links(ids) {
    return '<div class="rd-srcs"><span class="rd-srcl">Sumber</span><ul>' + ids.map(function (id) { var s = SRC[id]; return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.n) + ' <span class="rd-date">(' + esc(s.d) + ')</span></a></li>' }).join('') + '</ul></div>'
  }

  function loadSide(s, k) {
    var x = s[k], svg = document.getElementById('vs-svg-' + k), sz = K.SIZE[s.scene]
    while (svg.lastChild && svg.lastChild.nodeName !== 'title') svg.removeChild(svg.lastChild)
    var g = el('g', {}, svg)
    if (s.scene === 'road') K.sceneRoad(g, s.feat); else K.sceneRb(g, s.scene === 'rbf', s.feat)
    var route = el('path', { d: x.p, class: 'rd-route' }, g)
    var v = { x: x, svg: svg, sz: sz, route: route, len: route.getTotalLength(), others: [], last: -1 }
    v.d = K.curve(x.kf, v.len)
    x.all.forEach(function (o) {
      var p = el('path', { d: o.p, class: 'rd-ghost' }, g), m = K.OTHER[o.k] || { w: 1, h: 1 }
      var w = o.k === 'ped' ? 10 : sz.w * m.w, h = o.k === 'ped' ? 10 : sz.h * m.h
      var node = o.k === 'ped' ? el('circle', { r: 5, class: 'rd-ped' }, g) : K.car(g, w, h, false, !!(o.sig || o.brk))
      if (o.k !== 'ped') node.classList.add('rd-' + o.k)
      if (o.k === 'amb') el('rect', { x: -w / 2 + 2, y: -h * 0.12, width: w - 4, height: h * 0.1, class: 'rd-siren' }, node)
      if (o.arm) node.arm = el('path', { d: 'M' + (-w / 2) + ' ' + (-h * 0.32) + ' l-9 0 l0 8 l9 0 Z', class: 'rd-arm' }, node)
      var len = p.getTotalLength()
      v.others.push({ o: o, p: p, len: len, d: K.curve(o.kf, len), node: node, w: w, h: h })
    })
    v.car = K.car(g, sz.w, sz.h, true)
    if (x.hit != null) v.hit = el('g', { class: 'rd-vs-hit' }, g)
    if (v.hit) { el('circle', { r: sz.h * 1.2, class: 'rd-vs-ring' }, v.hit) }
    document.getElementById('vs-svg-' + k + '-t').textContent = (k === 'bad' ? 'Cara yang salah: ' : 'Cara yang benar: ') + s.t + '. Urutannya ada di daftar di bawah.'
    V[k] = v
  }
  function load() {
    var s = byId[S.id]
    V = { s: s }
    loadSide(s, 'bad'); loadSide(s, 'good')
    document.getElementById('vs-title').textContent = s.t
    document.getElementById('vs-q').innerHTML = '<b>Situasi.</b> ' + esc(s.q)
    document.getElementById('vs-cost').innerHTML = '<span class="rd-vs-lv rd-vs-lv-' + s.cost.lv + '">' + esc(D.lv[s.cost.lv]) + '</span> ' + esc(s.cost.t)
    document.getElementById('vs-key').innerHTML = '<b>Pegangan.</b> ' + esc(s.key)
    ;['bad', 'good'].forEach(function (k) {
      document.getElementById('vs-steps-' + k).innerHTML = s[k].steps.map(function (x, i) {
        return '<li><button type="button" data-vsstep="' + k + ':' + i + '"><b>' + esc(x.a) + '</b><span>' + esc(x.d) + '</span></button></li>'
      }).join('')
    })
    document.getElementById('vs-src').innerHTML = links(s.src)
    ;[].forEach.call(host.querySelectorAll('[data-vsscn]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.vsscn === S.id)) })
    render()
  }

  function stepAt(x, t) { var i = 0; while (i + 1 < x.steps.length && x.steps[i + 1].t <= t + 1e-6) i++; return i }
  function inWin(w, t) { return !!w && t >= w[0] && t <= w[1] }
  function at(k, t) {
    var v = V[k], x = v.x, p = K.pose(v.route, v.len, v.d(t)), i = stepAt(x, t)
    return { x: p.x, y: p.y, ang: p.ang, w: v.sz.w, h: v.sz.h, i: i, st: x.st[i],
      hit: x.hit != null && t >= x.hit - 0.2 && t <= x.hit + 1.6,
      others: v.others.map(function (o) {
        var kf = o.o.kf, on = kf.length === 1 || (t >= kf[0][0] && t <= kf[kf.length - 1][0])
        var q = K.pose(o.p, o.len, o.d(t)); q.w = o.w; q.h = o.h; q.k = o.o.k; q.on = on; q.arm = inWin(o.o.arm, t); q.brk = inWin(o.o.brk, t); return q
      }) }
  }
  function renderSide(k) {
    var v = V[k], a = at(k, S.t), st = a.st
    var W = S.zoom ? 400 / ZOOM : 400, clamp = function (c) { return Math.max(W / 2, Math.min(400 - W / 2, c)) }
    v.svg.setAttribute('viewBox', S.zoom ? (clamp(a.x) - W / 2).toFixed(1) + ' ' + (clamp(a.y) - W / 2).toFixed(1) + ' ' + W.toFixed(1) + ' ' + W.toFixed(1) : '0 0 400 400')
    v.car.setAttribute('transform', 'translate(' + a.x.toFixed(2) + ' ' + a.y.toFixed(2) + ') rotate(' + a.ang.toFixed(1) + ')')
    v.car.gaze.setAttribute('d', K.gazePath(st.l, v.sz, v.car))
    ;['L', 'R'].forEach(function (s) { var on = st.s === s || st.s === 'H'; v.car.ind[s].forEach(function (n) { n.classList.toggle('is-on', on) }) })
    v.car.brk.forEach(function (n) { n.classList.toggle('is-on', !!st.b) })
    v.others.forEach(function (o, j) {
      var q = a.others[j]
      o.node.style.visibility = q.on ? '' : 'hidden'
      o.node.setAttribute('transform', 'translate(' + q.x.toFixed(2) + ' ' + q.y.toFixed(2) + ')' + (q.k === 'ped' ? '' : ' rotate(' + q.ang.toFixed(1) + ')'))
      if (o.node.ind) ['L', 'R'].forEach(function (s) { var on = o.o.sig === s || o.o.sig === 'H'; o.node.ind[s].forEach(function (n) { n.classList.toggle('is-on', on) }) })
      if (o.node.brk) o.node.brk.forEach(function (n) { n.classList.toggle('is-on', q.brk) })
      if (o.node.arm) o.node.arm.style.visibility = q.arm ? '' : 'hidden'
    })
    if (v.hit) {
      v.hit.style.visibility = a.hit ? '' : 'hidden'
      if (a.hit) v.hit.setAttribute('transform', 'translate(' + a.x.toFixed(2) + ' ' + a.y.toFixed(2) + ')')
    }
    if (a.i !== v.last) {
      v.last = a.i
      var x = v.x.steps[a.i]
      document.getElementById('vs-now-' + k).innerHTML = '<b>' + esc(x.a) + '</b>'
      document.getElementById('vs-dash-' + k).textContent = 'Gigi ' + st.g + ' · Sein ' + R.sig[st.s].toLowerCase() + ' · Rem ' + (st.b ? 'diinjak' : 'lepas') + ' · Mata ' + LOOK_SHORT[st.l] + ' · ' + st.v + ' km/j'
      ;[].forEach.call(document.querySelectorAll('#vs-steps-' + k + ' li'), function (li, n) { li.classList.toggle('is-now', n === a.i); li.classList.toggle('is-done', n < a.i) })
    }
    v.a = a
  }
  function render() { renderSide('bad'); renderSide('good') }

  function rate() { return K.RM.matches ? 0.7 : 1 }
  function setPlay(on) {
    S.playing = on
    document.getElementById('vs-play').textContent = on ? 'Jeda' : (S.t >= V.s.dur ? 'Putar lagi' : 'Putar')
    host.classList.toggle('is-playing', on)
    if (on && !raf) { prev = 0; raf = requestAnimationFrame(tick) }
  }
  function tick(now) {
    raf = 0
    if (!S.playing) return
    var dt = prev ? Math.min(0.1, (now - prev) / 1000) : 0
    prev = now
    S.t = Math.min(S.t + dt * rate(), V.s.dur)
    render()
    if (S.t >= V.s.dur) { setPlay(false); return }
    raf = requestAnimationFrame(tick)
  }
  function seek(t) { S.t = Math.max(0, Math.min(V.s.dur, t)); V.bad.last = -1; V.good.last = -1; render() }

  host.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !host.contains(b)) return
    if (b.dataset.vsscn) {
      S.id = b.dataset.vsscn; S.t = 0; setPlay(false); load()
      if (!K.RM.matches) setPlay(true)
    } else if (b.dataset.vsstep) {
      var p = b.dataset.vsstep.split(':'); setPlay(false); seek(V.s[p[0]].steps[+p[1]].t)
    } else if (b.id === 'vs-play') {
      if (S.playing) setPlay(false)
      else { if (S.t >= V.s.dur) S.t = 0; setPlay(true) }
    } else if (b.id === 'vs-again') { setPlay(false); seek(0); setPlay(true) }
    else if (b.id === 'vs-zoom') { S.zoom = !S.zoom; b.setAttribute('aria-pressed', String(S.zoom)); render() }
  })

  build()
  load()
  // test seam for tools/qa-prd108-road-vs.mjs: geometry and state of either side at any time, no timers involved
  window.UAERoadVSUI = {
    ids: function () { return D.list.map(function (s) { return s.id }) },
    open: function (id) { setPlay(false); S.id = id; S.t = 0; load(); return { dur: V.s.dur, scene: V.s.scene, rule: V.s.rule, lenBad: V.bad.len, lenGood: V.good.len } },
    at: function (k, t) { return at(k, t) },
    seek: function (t) { setPlay(false); seek(t) },
    state: function () { return { id: S.id, t: S.t, playing: S.playing, zoom: S.zoom } }
  }
})()
