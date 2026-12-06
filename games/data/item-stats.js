/**
 * DuniaItemStats — how each question behaves on this device (PRD-72 P1). Listens to DuniaBus 'answer' events and
 * keeps, per item id, [n, firstTryOk, msSum, b, choiceHist]:
 *   n           answers recorded
 *   firstTryOk  answers right on the first try (the event's `ok`)
 *   msSum       summed answer time in ms (each answer capped at 60 s; answers without a time add nothing)
 *   b           Elo difficulty in logits (0 = average; a right answer lowers it, a wrong one raises it)
 *   choiceHist  { wrongValue: count } of the WRONG first picks (`chosen`), at most 6 values per item
 *
 * Stored per device (not per child: an item's difficulty is the item's, PRD-72 section 3) in localStorage
 * 'dunia-item-stats' = { v: 1, items: [[id, n, firstTryOk, msSum, b, choiceHist], ...] } oldest first. At most
 * CAP (2,000) items; the least recently answered item is dropped first. One debounced write per burst of answers,
 * plus a write when the page is hidden. Nothing here ever throws into a game.
 *
 *   DuniaItemStats.record(ev)          stores one answer (what the bus listener calls) -> true | false
 *   DuniaItemStats.get(id)             -> { id, n, ok, p, avgMs, b, hist } | null
 *   DuniaItemStats.size()              -> number of items kept
 *   DuniaItemStats.export()            -> the stored JSON string (for the author tool: tools/report-item-stats.mjs)
 *   DuniaItemStats.report([data])      -> { tooEasy, tooHard, ambiguous } (see analyze below)
 *   DuniaItemStats.analyze(data, opts) -> the same, pure: data = the stored object or its JSON string
 *   DuniaItemStats.flush()             writes now (tests; page hide)
 *
 * The report never changes a question by itself: the author reads it and edits the bank by hand (PRD-72 section 5).
 * Also require()-able in node (the author tool), where nothing is stored.
 */
(function (root) {
  'use strict'
  var KEY = 'dunia-item-stats', CAP = 2000, MS_CAP = 60000, HIST_MAX = 6, ID_MAX = 48, VAL_MAX = 24, WAIT = 400
  // report thresholds (PRD-72 section 3): too easy p > .95, too hard p < .25, ambiguous >= 40 % of the wrong answers
  // on one distractor; all need n >= 8. Ambiguous also needs >= 4 wrong answers AND the distractor to draw at least
  // twice as many as the next one, and at least 3 times: by pigeonhole a 3-choice item (2 distractors) always has one
  // with >= 50 % of the wrong answers, and 4 wrong answers over 3 distractors always put 2 (50 %) on one, so 40 %
  // alone flags noise (a 2-1-1 split is chance, a 4-1 split is a pattern).
  var RULES = { minN: 8, easy: 0.95, hard: 0.25, ambiguous: 0.4, minWrong: 4, lead: 2, minTop: 3 }

  function clip (v, n) { return v == null ? '' : String(v).slice(0, n) }
  function round2 (x) { return Math.round(x * 100) / 100 }

  // the stored object -> Map id -> [n, ok, msSum, b, hist] in LRU order (oldest first)
  function toMap (data) {
    var m = new Map()
    try {
      if (typeof data === 'string') data = JSON.parse(data)
      if (!data || data.v !== 1 || !Array.isArray(data.items)) return m
      data.items.forEach(function (r) {
        if (!Array.isArray(r) || typeof r[0] !== 'string' || !(r[1] > 0)) return
        var h = r[5] && typeof r[5] === 'object' && !Array.isArray(r[5]) ? r[5] : {}
        m.set(r[0], [Math.floor(r[1]), Math.max(0, Math.floor(+r[2] || 0)), Math.max(0, +r[3] || 0), +r[4] || 0, h])
      })
    } catch (e) {}
    return m
  }
  function toData (m) {
    var items = []
    m.forEach(function (s, id) { items.push([id, s[0], s[1], s[2], s[3], s[4]]) })
    return { v: 1, items: items }
  }

  // Elo update of the item only (P2 adds the child's rating; until then the child is taken as average, theta 0).
  // K shrinks as the item collects answers, so a well-known item moves slowly.
  function elo (b, n, ok) {
    var p = 1 / (1 + Math.exp(b))          // chance of a right answer for theta = 0
    var k = 0.4 / (1 + 0.05 * n)
    return round2(Math.max(-4, Math.min(4, b - k * ((ok ? 1 : 0) - p))))
  }

  function add (m, ev) {
    if (!ev || typeof ev.ok !== 'boolean') return false
    var id = clip(ev.item, ID_MAX)
    if (!id) return false
    var s = m.get(id) || [0, 0, 0, 0, {}]
    m.delete(id)                           // re-insert = most recently answered
    s = [s[0], s[1], s[2], s[3], s[4]]
    s[3] = elo(s[3], s[0], ev.ok)
    s[0]++
    if (ev.ok) s[1]++
    if (typeof ev.ms === 'number' && isFinite(ev.ms) && ev.ms >= 0) s[2] += Math.min(MS_CAP, Math.round(ev.ms))
    if (!ev.ok && ev.chosen != null && ev.chosen !== '') {
      var v = clip(ev.chosen, VAL_MAX), h = {}, k
      for (k in s[4]) h[k] = s[4][k]
      if (h[v] != null || Object.keys(h).length < HIST_MAX) h[v] = (h[v] || 0) + 1
      s[4] = h
    }
    m.set(id, s)
    while (m.size > CAP) m.delete(m.keys().next().value)
    return true
  }

  function view (id, s) {
    return { id: id, n: s[0], ok: s[1], p: s[0] ? s[1] / s[0] : 0, avgMs: s[0] ? Math.round(s[2] / s[0]) : null, b: s[3], hist: s[4] }
  }

  // the author report: pure, works on the stored object or its JSON
  function analyze (data, opts) {
    var R = {}, k
    for (k in RULES) R[k] = opts && opts[k] != null ? opts[k] : RULES[k]
    var out = { tooEasy: [], tooHard: [], ambiguous: [], items: 0, rules: R }
    var m = data instanceof Map ? data : toMap(data)
    out.items = m.size
    m.forEach(function (s, id) {
      if (s[0] < R.minN) return
      var v = view(id, s)
      if (v.p > R.easy) out.tooEasy.push(v)
      if (v.p < R.hard) out.tooHard.push(v)
      var wrong = s[0] - s[1], top = null, topN = 0, nextN = 0
      for (var c in s[4]) { var x = s[4][c]; if (x > topN) { nextN = topN; top = c; topN = x } else if (x > nextN) nextN = x }
      if (wrong >= R.minWrong && top != null && topN / wrong >= R.ambiguous && topN >= R.lead * nextN && topN >= R.minTop) { v.distractor = top; v.share = round2(topN / wrong); out.ambiguous.push(v) }
    })
    out.tooEasy.sort(function (a, b) { return b.p - a.p || b.n - a.n })
    out.tooHard.sort(function (a, b) { return a.p - b.p || b.n - a.n })
    out.ambiguous.sort(function (a, b) { return b.share - a.share || b.n - a.n })
    return out
  }

  var API = { KEY: KEY, CAP: CAP, RULES: RULES, analyze: analyze, toMap: toMap, toData: toData, add: add, elo: elo, VERSION: '1.0.0' }

  var W = typeof window !== 'undefined' ? window : null
  if (W && !W.DuniaItemStats) {
    var mem = null, timer = null
    var load = function () {
      if (mem) return mem
      var raw = null
      try { raw = W.localStorage.getItem(KEY) } catch (e) {}
      mem = toMap(raw)
      return mem
    }
    var flush = function () {
      if (timer) { clearTimeout(timer); timer = null }
      if (!mem) return false
      try { W.localStorage.setItem(KEY, JSON.stringify(toData(mem))); return true } catch (e) { return false }
    }
    API.record = function (ev) {
      try {
        if (!add(load(), ev)) return false
        if (!timer) timer = setTimeout(flush, WAIT)   // one write per burst of answers
        return true
      } catch (e) { return false }
    }
    API.get = function (id) { var s = load().get(clip(id, ID_MAX)); return s ? view(clip(id, ID_MAX), s) : null }
    API.size = function () { return load().size }
    API['export'] = function () { return JSON.stringify(toData(load())) }
    API.report = function (data, opts) { return analyze(data == null ? load() : data, opts) }
    API.flush = flush
    API.reset = function () { mem = new Map(); try { W.localStorage.removeItem(KEY) } catch (e) {} }
    W.DuniaItemStats = API
    try {
      W.addEventListener('pagehide', flush)
      W.addEventListener('visibilitychange', function () { if (W.document && W.document.visibilityState === 'hidden') flush() })
    } catch (e) {}
    if (W.DuniaBus) W.DuniaBus.on('answer', API.record)
  }
  if (typeof module === 'object' && module.exports) module.exports = API
})(typeof window !== 'undefined' ? window : globalThis)
