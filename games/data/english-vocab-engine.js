/* PRD-60 section 27: Kosakata, the vocabulary ladder of English Adventure. Pure logic (no DOM), also run by node tests.
 *
 *   VocabEngine.index(EnglishVocab, mode)      -> { words, levels }   mode = kecil | sd | dewasa
 *   VocabEngine.session(idx, n, state, seed)   -> steps of level n (meet cards, questions, a pairs game, a speed round)
 *   VocabEngine.grade(step, response)          -> true | false
 *   VocabEngine.finish(idx, state, n, log, today) -> { stars, right, total, state }   (state is a new object)
 *
 * What rises from level to level (owner 2026-12-05: "per level harus ada peningkatan"):
 *   1. the words: each topic is ordered most common first, picture words before abstract ones
 *   2. the stage (1-4) of a level: recognise -> hear -> spell and use in a sentence -> type from memory
 *   3. the number of choices (3 then 4), the share of old words that come back, and the speed round's pace
 */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.VocabEngine = factory()
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict'
  var PER_LEVEL = 6, AUD = { kecil: 'k', sd: 'ks', dewasa: 'ksa' }, GAP = [0, 1, 2, 4, 8, 16]   // days until a word in box n is due again
  // per stage: first check after meeting, second check in the mixed round, choices, old words that return, speed round seconds per card
  var STAGES = [null,
    { name: 'Kenal', a: ['en2id'], b: ['id2en'], opts: 3, old: 0, pace: 0 },
    { name: 'Dengar', a: ['en2id'], b: ['listen', 'id2en'], opts: 4, old: 2, pace: 5 },
    { name: 'Eja', a: ['id2en'], b: ['spell', 'cloze'], opts: 4, old: 3, pace: 4 },
    { name: 'Ingat', a: ['listen', 'cloze'], b: ['typed', 'spell'], opts: 4, old: 4, pace: 3 },
    // 5: the adult daily session (PRD-70A M3/M4): recognise, then the word in its sentence or produced; no old words
    // (due reviews have their own session) and no speed round. stageOf never returns 5: the children's ladder is unchanged
    { name: 'Dewasa', a: ['en2id'], b: ['cloze', 'typed', 'id2en'], opts: 4, old: 0, pace: 0 }]

  function rng (seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  function shuffle (arr, rnd) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t } return a }
  function stageOf (n, mode) { var s = n <= 3 ? 1 : n <= 8 ? 2 : n <= 16 ? 3 : 4; return mode === 'kecil' ? Math.min(s, 3) : s }   // small children never type

  function index (vocab, mode) {
    var allow = AUD[mode] || AUD.sd, words = [], levels = []
    vocab.words.forEach(function (r) { if (allow.indexOf(r[4]) >= 0) words.push({ i: words.length, en: r[0], id: r[1], kind: r[2], topic: r[3], aud: r[4], ex: r[5], exId: r[6] }) })
    vocab.topics.forEach(function (t) {
      var mine = words.filter(function (w) { return w.topic === t[0] }), chunks = []
      for (var k = 0; k < mine.length; k += PER_LEVEL) chunks.push(mine.slice(k, k + PER_LEVEL))
      if (chunks.length > 1 && chunks[chunks.length - 1].length < 3) chunks[chunks.length - 2] = chunks[chunks.length - 2].concat(chunks.pop())
      chunks.forEach(function (c, part) {
        if (c.length < 3) return
        var n = levels.length + 1
        levels.push({ n: n, topic: t[0], name: t[1] + (chunks.length > 1 ? ' ' + (part + 1) : ''), words: c.map(function (w) { return w.i }), stage: stageOf(n, mode) })
      })
    })
    return { mode: mode, words: words, levels: levels, stages: STAGES }
  }

  function newState () { return { v: 1, words: {}, levels: {} } }
  function wordOf (state, en) { return state.words[en] || { box: 0, due: 0, seen: 0, right: 0, wrong: 0 } }
  function starsOf (state, mode, n) { var l = state.levels[mode + ':' + n]; return l ? l.stars : 0 }
  function unlocked (state, mode, n) { return n <= 1 || starsOf(state, mode, n - 1) >= 1 }
  function stats (idx, state) {
    var seen = 0, strong = 0
    idx.words.forEach(function (w) { var s = state.words[w.en]; if (s && s.seen) seen++; if (s && s.box >= 3) strong++ })
    return { total: idx.words.length, seen: seen, strong: strong }
  }

  // wrong choices: same word class first, same topic first, never the same text as the answer or as each other
  function choices (idx, w, n, rnd, field) {
    var pool = shuffle(idx.words.filter(function (x) { return x.i !== w.i && x[field].toLowerCase() !== w[field].toLowerCase() }), rnd)
    pool.sort(function (a, b) { return (b.kind === w.kind) + (b.topic === w.topic) - (a.kind === w.kind) - (a.topic === w.topic) })
    var out = [w[field]], seen = {}; seen[w[field].toLowerCase()] = 1
    for (var i = 0; i < pool.length && out.length < n; i++) { var v = pool[i][field]; if (!seen[v.toLowerCase()]) { seen[v.toLowerCase()] = 1; out.push(v) } }
    return shuffle(out, rnd)
  }
  function blank (w) {   // the example with the word taken out, or null when the word is not in it as written
    if (!w.ex) return null
    var re = new RegExp('(^|[^A-Za-z])(' + w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![A-Za-z])', 'i'), m = re.exec(w.ex)
    return m ? { before: w.ex.slice(0, m.index + m[1].length), after: w.ex.slice(m.index + m[0].length), id: w.exId } : null
  }
  function ask (idx, w, kinds, st, rnd, has) {
    var kind = kinds[Math.floor(rnd() * kinds.length)]
    if (kind === 'listen' && has && !has.sound(w)) kind = 'en2id'
    if (kind === 'cloze' && !blank(w)) kind = 'id2en'
    if ((kind === 'spell' || kind === 'typed') && (/[^A-Za-z]/.test(w.en) || w.en.length > 9)) kind = 'id2en'   // phrases and long words are chosen, not spelled
    var step = { t: kind, w: w.i, en: w.en, id: w.id }
    if (kind === 'en2id' || kind === 'listen') { step.opts = choices(idx, w, st.opts, rnd, 'id'); step.answer = w.id }
    else if (kind === 'id2en') { step.opts = choices(idx, w, st.opts, rnd, 'en'); step.answer = w.en }
    else if (kind === 'cloze') { step.opts = choices(idx, w, st.opts, rnd, 'en'); step.answer = w.en; step.gap = blank(w) }
    else { step.answer = w.en; if (kind === 'spell') step.letters = shuffle(w.en.split(''), rnd) }
    return step
  }

  function session (idx, n, state, seed, has) {
    var lv = idx.levels[n - 1]; if (!lv) return []
    var rnd = rng(seed || 1), st = STAGES[lv.stage], mine = lv.words.map(function (i) { return idx.words[i] }), steps = []
    for (var k = 0; k < mine.length; k += 3) {             // meet three, check three
      var trio = mine.slice(k, k + 3)
      trio.forEach(function (w) { steps.push({ t: 'meet', w: w.i, en: w.en, id: w.id, ex: w.ex, exId: w.exId }) })
      shuffle(trio, rnd).forEach(function (w) { steps.push(ask(idx, w, st.a, st, rnd, has)) })
    }
    // old words come back: the weakest boxes of earlier levels first
    var earlier = []
    idx.levels.slice(0, n - 1).forEach(function (l) { l.words.forEach(function (i) { earlier.push(idx.words[i]) }) })
    earlier = shuffle(earlier, rnd).sort(function (a, b) { return wordOf(state, a.en).box - wordOf(state, b.en).box }).slice(0, st.old)
    shuffle(mine.concat(earlier), rnd).forEach(function (w) { var s = ask(idx, w, st.b, st, rnd, has); if (earlier.indexOf(w) >= 0) s.old = true; steps.push(s) })
    steps.push({ t: 'match', pairs: shuffle(mine, rnd).slice(0, 6).map(function (w) { return { w: w.i, en: w.en, id: w.id } }) })
    if (st.pace) {                                          // speed round: is this pair right? half of the cards are
      var cards = shuffle(mine.concat(earlier), rnd).slice(0, 8).map(function (w) {
        var truth = rnd() < 0.5, other = choices(idx, w, 2, rnd, 'id').filter(function (v) { return v !== w.id })[0]
        return { w: w.i, en: w.en, shown: truth || !other ? w.id : other, truth: truth || !other }
      })
      steps.push({ t: 'kilat', cards: cards, pace: st.pace })
    }
    return steps
  }

  /* ── review: the words whose box date has come, weakest first (PRD-60 section 27.4) ──────────────────────── */
  function due (idx, state, today) {
    return idx.words.filter(function (w) { var s = state.words[w.en]; return s && s.seen && s.due <= today })
      .sort(function (a, b) { var x = wordOf(state, a.en), y = wordOf(state, b.en); return x.box - y.box || x.due - y.due })
  }
  // up to 10 due words; a word in a higher box gets a harder kind of question. Under 3 due words: no session.
  function review (idx, state, today, seed, has) {
    var rnd = rng(seed || 1), words = due(idx, state, today).slice(0, 10), steps = [], top = idx.mode === 'kecil' ? 3 : 4
    if (words.length < 3) return steps
    shuffle(words, rnd).forEach(function (w) { var st = STAGES[Math.min(top, Math.max(2, wordOf(state, w.en).box))], s = ask(idx, w, st.b, st, rnd, has); s.old = true; steps.push(s) })
    var ids = {}, pairs = shuffle(words, rnd).filter(function (w) { if (ids[w.id]) return false; ids[w.id] = 1; return true }).slice(0, 6)
    if (pairs.length >= 3) steps.push({ t: 'match', pairs: pairs.map(function (w) { return { w: w.i, en: w.en, id: w.id } }) })
    return steps
  }

  function norm (s) { return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' ') }
  function grade (step, response) { return norm(response) === norm(step.answer) }

  // log: [{ en, ok }] one entry per graded answer (a pairs or speed mistake counts against its word)
  function finish (idx, state, n, log, today) {
    var next = { v: 1, words: {}, levels: {} }, k
    for (k in state.words) next.words[k] = state.words[k]
    for (k in state.levels) next.levels[k] = state.levels[k]
    var right = 0, per = {}
    log.forEach(function (e) { if (e.ok) right++; (per[e.en] = per[e.en] || []).push(e.ok) })
    Object.keys(per).forEach(function (en) {
      var w = wordOf(next, en), all = per[en].every(Boolean)
      var box = all ? Math.min(5, w.box + 1) : Math.max(1, w.box - 1)
      next.words[en] = { box: box, due: today + GAP[box], seen: w.seen + 1, right: w.right + per[en].filter(Boolean).length, wrong: w.wrong + per[en].filter(function (x) { return !x }).length }
    })
    var total = log.length, share = total ? right / total : 0, stars = share >= 0.9 ? 3 : share >= 0.75 ? 2 : share >= 0.5 ? 1 : 0
    if (!n) return { stars: stars, right: right, total: total, state: next }   // a review session belongs to no level
    var key = idx.mode + ':' + n, old = next.levels[key]
    next.levels[key] = { stars: Math.max(stars, old ? old.stars : 0), best: Math.max(right, old ? old.best : 0), tries: (old ? old.tries : 0) + 1 }
    return { stars: stars, right: right, total: total, state: next }
  }

  return { index: index, session: session, grade: grade, finish: finish, newState: newState, starsOf: starsOf, unlocked: unlocked, stats: stats, due: due, review: review, stageOf: stageOf, blank: blank, STAGES: STAGES, PER_LEVEL: PER_LEVEL, rng: rng, shuffle: shuffle }
})
