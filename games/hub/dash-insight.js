/**
 * DashInsight — four blocks under "Belajar 7 Hari Terakhir" on the parent dashboard (PRD-63 63D D5):
 * the 4-week trend, the last 10 wrong answers, reviews due today, and skills never practised.
 * Reads LearningLog (weeks, recent, summary, skills, label) and DuniaReview (items); both optional.
 *   DashInsight.model()  -> plain data, no DOM: { weeks, wrong, due, dueItems, never }
 *   DashInsight.render() -> builds the blocks with createElement/textContent only, into #dash-insight
 * game.js calls render() from renderDashLearning's caller. Nothing here throws into the dashboard.
 */
(function () {
  'use strict'
  var W = window
  if (W.DashInsight) return

  function weeks () {
    try { return W.LearningLog && W.LearningLog.weeks ? W.LearningLog.weeks(4) : [] } catch (e) { return [] }
  }
  function wrong () {
    var L = W.LearningLog, out = []
    try {
      var rows = L ? L.recent(100) : []
      for (var i = rows.length - 1; i >= 0 && out.length < 10; i--) {
        var r = rows[i]
        if (r.ok === false) out.push({ t: r.t, game: r.game, skill: L.label(r.skill, r.domain), item: r.item })
      }
    } catch (e) {}
    return out
  }
  function dueNow () {
    var R = W.DuniaReview, count = 0, texts = []
    try {
      if (!R) return { n: 0, items: [] }
      var all = R.items(), t = R._today ? R._today() : null
      var ids = t === null ? R.due() : Object.keys(all).filter(function (k) { return all[k].due <= t })
      ids.sort(function (p, q) { return all[p].due - all[q].due })
      count = ids.length
      texts = ids.slice(0, 5).map(function (k) { var it = all[k]; return it.item ? (it.k === 'huruf' ? 'huruf ' : 'kata ') + it.item : it.a + ' ' + it.op + ' ' + it.b })
    } catch (e) {}
    return { n: count, items: texts }
  }
  function never () {
    var L = W.LearningLog, out = [], seen = {}
    try {
      var tried = {}
      L.summary({ days: 90 }).forEach(function (r) { if (r.n > 0) tried[L.label(r.skill, r.domain)] = 1 })
      L.skills().forEach(function (s) {
        if (!tried[s.label] && !seen[s.label]) { seen[s.label] = 1; out.push(s.label) }
      })
    } catch (e) {}
    return out
  }
  function model () {
    var d = dueNow()
    return { weeks: weeks(), wrong: wrong(), due: d.n, dueItems: d.items, never: never() }
  }

  /* ── DOM ─────────────────────────────────────────────────────────────────────────────────────────────────── */
  var CSS = '.dash-ins{display:flex;flex-direction:column;gap:8px;width:100%;max-width:500px}' +
    '.dash-ins-block{background:#18142B;border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:12px 14px;color:#F1F5F9}' +
    '.dash-ins-h{font-weight:800;font-size:16px;margin:0 0 8px}' +
    '.dash-ins-empty{font-size:14px;color:#CBD5E1}' +
    '.dash-ins-bar-row{display:flex;align-items:center;gap:10px;margin:6px 0;font-size:14px}' +
    '.dash-ins-bar-name{flex:0 0 96px}' +
    '.dash-ins-bar{flex:1;height:8px;border-radius:100px;background:rgba(255,255,255,0.12);overflow:hidden}' +
    '.dash-ins-bar>i{display:block;height:100%;border-radius:100px;background:#FCD34D}' +
    '.dash-ins-bar-pct{flex:0 0 auto;min-width:72px;text-align:right;font-weight:800}' +
    '.dash-ins-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px;font-size:14px}' +
    '.dash-ins-sub{font-size:12px;color:#CBD5E1}'

  function el (tag, cls, text) {
    var n = document.createElement(tag)
    if (cls) n.className = cls
    if (text !== undefined) n.textContent = text
    return n
  }
  function block (title, body) {
    var b = el('div', 'dash-ins-block')
    b.appendChild(el('h4', 'dash-ins-h', title))
    b.appendChild(body)
    return b
  }
  function empty (text) { return el('div', 'dash-ins-empty', text) }

  var WEEK_NAME = ['3 minggu lalu', '2 minggu lalu', 'Minggu lalu', 'Minggu ini']
  function trendBody (ws) {
    if (!ws.some(function (w) { return w.answers > 0 })) return empty('Belum ada data 4 minggu')
    var box = el('div')
    ws.forEach(function (w, i) {
      var row = el('div', 'dash-ins-bar-row'), bar = el('div', 'dash-ins-bar'), fill = el('i')
      fill.style.width = (w.rate === null ? 0 : Math.round(w.rate * 100)) + '%'
      bar.appendChild(fill)
      row.appendChild(el('span', 'dash-ins-bar-name', WEEK_NAME[i + 4 - ws.length] || ('Minggu ' + (i + 1))))
      row.appendChild(bar)
      row.appendChild(el('span', 'dash-ins-bar-pct', w.rate === null ? 'belum ada' : Math.round(w.rate * 100) + '% (' + w.right + ' dari ' + w.answers + ')'))
      box.appendChild(row)
    })
    return box
  }
  function wrongBody (rows) {
    if (!rows.length) return empty('Tidak ada jawaban salah')
    var ul = el('ul', 'dash-ins-list')
    rows.forEach(function (r) { ul.appendChild(el('li', '', r.skill + (r.item ? ': ' + r.item : '') + ' (' + r.game + ')')) })
    return ul
  }
  function dueBody (m) {
    if (!m.due) return empty('Tidak ada ulangan jatuh tempo')
    var box = el('div')
    box.appendChild(el('div', 'dash-ins-h', m.due + ' soal siap diulang hari ini'))
    if (m.dueItems.length) box.appendChild(el('div', 'dash-ins-sub', m.dueItems.join(', ')))
    return box
  }
  function neverBody (names) {
    if (!names.length) return empty('Semua keterampilan sudah dicoba')
    return el('div', 'dash-ins-sub', names.join(', '))
  }

  function render () {
    try {
      var anchor = document.getElementById('dash-learn')
      if (!anchor || !anchor.parentNode) return
      if (!document.getElementById('dash-insight-css')) {
        var st = el('style', '', CSS); st.id = 'dash-insight-css'; document.head.appendChild(st)
      }
      var host = document.getElementById('dash-insight')
      if (!host) {
        host = el('div', 'dash-ins'); host.id = 'dash-insight'
        anchor.parentNode.insertBefore(host, anchor.nextSibling)
      }
      while (host.firstChild) host.removeChild(host.firstChild)
      var m = model()
      host.appendChild(block('Tren 4 minggu', trendBody(m.weeks)))
      host.appendChild(block('10 jawaban salah terakhir', wrongBody(m.wrong)))
      host.appendChild(block('Ulangan jatuh tempo', dueBody(m)))
      host.appendChild(block('Keterampilan yang belum pernah dicoba', neverBody(m.never)))
    } catch (e) {}
  }

  W.DashInsight = { render: render, model: model }
})()
