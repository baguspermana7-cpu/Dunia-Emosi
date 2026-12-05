/**
 * DuniaReview — missed questions come back on later days, in any game that can ask them
 * (docs/prd/PRD-11-antrean-pengulangan-lintas-game.md).
 *
 * Fed by DuniaBus 'answer' events that carry `review: {a, b, op}` (Kuis Matematika, Mojo chase). Stored per child
 * through save-engine ('dunia-avatar-<slug>-review').
 *   wrong                    -> the item is due tomorrow (step 0)
 *   right on a queued item   -> due in 3 days, then 7, then it leaves the queue
 *   wrong on a queued item   -> back to tomorrow
 *   DuniaReview.next(domain, fits) -> a due item {a, b, op} the calling game can ask (fits(item) says whether it can),
 *                                     at most one of every three questions, never the same item twice in a day
 * PRD-63 63D: a wrong letter or word answer (domain 'bahasa') is queued too, as {k:'huruf'|'kata', item, skill};
 *   DuniaReview.nextItem('huruf'|'kata', fits) -> the due one or null, same pacing. A fits that throws counts as "no".
 * window.__reviewOffsetDays (tests only) moves "today". Nothing here throws into a game.
 */
(function () {
  'use strict'
  var W = window
  if (W.DuniaReview) return
  var KEY = 'dunia-review', STEPS = [1, 3, 7], MAX = 60

  function today () {
    var d = new Date(Date.now() + (W.__reviewOffsetDays || 0) * 86400000)
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
  }
  function read () {
    try {
      var raw = W.avatarScopedGet ? W.avatarScopedGet(KEY) : localStorage.getItem(KEY)
      var d = JSON.parse(raw || 'null')
      return d && d.v === 1 && d.items ? d : { v: 1, items: {} }
    } catch (e) { return { v: 1, items: {} } }
  }
  function write (d) {
    try { var s = JSON.stringify(d); if (W.avatarScopedSet) W.avatarScopedSet(KEY, s); else localStorage.setItem(KEY, s) } catch (e) {}
  }
  function idOf (dom, x) { return dom + ':' + x.a + x.op + x.b }

  // a missed letter or word (domain 'bahasa'): single letter -> 'huruf', 2-12 letters -> 'kata'. A listen round reports
  // "dengar KUCING": the word is what the child missed. Digits, spaces and long strings are not review items.
  function wordOf (ev) {
    if (!ev || ev.domain !== 'bahasa' || typeof ev.item !== 'string') return null
    var w = ev.item.replace(/^dengar\s+/i, '').trim()
    return /^[A-Za-z]{1,12}$/.test(w) ? w.toUpperCase() : null
  }

  function record (ev) {
    try {
      var x = ev && ev.review, id, dom, make, wrong
      if (x && x.a !== undefined && x.b !== undefined && x.op) {
        dom = String(ev.domain || 'matematika'); id = idOf(dom, x); wrong = !ev.ok
        make = function (it, t) { return { d: dom, a: +x.a, b: +x.b, op: String(x.op), step: 0, due: t + STEPS[0], shown: it ? it.shown : -1 } }
      } else {
        var w = wordOf(ev), k = w && (w.length === 1 ? 'huruf' : 'kata')
        if (!w) return
        dom = 'bahasa'; id = dom + ':' + k + ':' + w; wrong = ev.ok === false
        make = function (it, t) { return { d: dom, k: k, item: w, skill: String(ev.skill || ''), step: 0, due: t + STEPS[0], shown: it ? it.shown : -1 } }
      }
      var d = read(), it = d.items[id], t = today()
      if (wrong) {
        d.items[id] = make(it, t)
      } else if (it && ev.ok) {
        if (it.step + 1 >= STEPS.length) delete d.items[id]
        else { it.step += 1; it.due = t + STEPS[it.step] }
      } else return
      // keep the queue small: drop the items due latest
      var ids = Object.keys(d.items)
      if (ids.length > MAX) ids.sort(function (p, q) { return d.items[p].due - d.items[q].due }).slice(MAX).forEach(function (k) { delete d.items[k] })
      write(d)
    } catch (e) {}
  }

  var since = {}   // questions asked per counter key since the last review item, this page
  function pub (it) { return it.op ? { a: it.a, b: it.b, op: it.op } : { k: it.k, item: it.item, skill: it.skill } }
  function ok (fits, it) { try { return !fits || !!fits(pub(it)) } catch (e) { return false } }
  function pick (dom, ckey, kind, fits) {
    try {
      var n = since[ckey] === undefined ? 2 : since[ckey]
      if (n < 2) { since[ckey] = n + 1; return null }
      var d = read(), t = today(), best = null
      for (var k in d.items) {
        var it = d.items[k]
        if (it.d !== dom || it.due > t || it.shown === t) continue
        if (kind && it.k !== kind) continue
        if (!ok(fits, it)) continue
        if (!best || it.due < best.due) best = it
      }
      if (!best) { since[ckey] = n + 1; return null }
      best.shown = t; write(d); since[ckey] = 0
      return pub(best)
    } catch (e) { return null }
  }
  function next (domain, fits) { return pick(String(domain), String(domain), null, fits) }
  // the due 'huruf' or 'kata' item, or null; fits (optional) lets the game refuse an item it cannot ask without using it up
  function nextItem (kind, fits) { return kind === 'huruf' || kind === 'kata' ? pick('bahasa', 'bahasa:' + kind, kind, fits) : null }
  function due (domain) {
    var d = read(), t = today(), out = []
    for (var k in d.items) { var it = d.items[k]; if ((!domain || it.d === domain) && it.due <= t) out.push(k) }
    return out
  }

  W.DuniaReview = { record: record, next: next, nextItem: nextItem, due: due, items: function () { return read().items }, STEPS: STEPS, KEY: KEY, _today: today }
  if (W.DuniaBus) W.DuniaBus.on('answer', record)
})()
