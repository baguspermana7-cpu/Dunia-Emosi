/* AdultPlan (PRD-70A, PRD-70A2): the adult track's placement test and daily plan over the shared word bank (PRD-66B).
 * Owner 2026-12-06: an adult level "untuk istri saya, rancang metode belajar yg cocok dan agar bisa ahli dalam waktu
 * cepat". Owner 2026-12-07 on the yes/no test: "Lgsung aja opsi jawabannya arti indo" -> the test asks the meaning.
 * Pure logic (no DOM), so node tests drive it with made-up answers.
 *
 *   AdultPlan.items(bank, shipped, seed, spoken?)   PER words per shipped level, level 1 first (shuffled inside a level). Each
 *                                          item: { en, level, answer, opts: [4 Indonesian meanings] }. The 3 wrong
 *                                          options are meanings of other words of the same level (same part of speech
 *                                          when there are enough) sharing no word with the answer or each other.
 *   AdultPlan.estimate(items, ans, shipped)   ans = { en: 'right' | 'wrong' | 'skip' } (missing = not reached = skip).
 *                                          Per level p = max(0, (right - wrong / 3) / asked): a blind pick among 4 is
 *                                          right 1 time in 4, so 3 wrong picks cancel one lucky one. "Belum tahu"
 *                                          costs nothing. known = sum p x words in the level; start = first p < ENOUGH.
 *   AdultPlan.stopAfter(items, ans, i)     true when item i closes a level and the last two levels both scored < LOW:
 *                                          the harder levels left would only be guessed.
 *   AdultPlan.daily(words, isSeen, start, n)   the next n unseen bank words from level `start`, in rank order.
 */
(function (g) {
  var PER = 8, ENOUGH = 0.8, LOW = 0.3, OPTS = 4

  function rng (seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  function shuffle (a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t } return a }
  function toks (s) { return String(s).toLowerCase().split(/[^a-zÀ-ɏ]+/).filter(function (t) { return t.length >= 3 }) }
  function shares (a, b) { var x = toks(a); return toks(b).some(function (t) { return x.indexOf(t) >= 0 }) }

  function options (w, pool, rnd) {
    var out = [w.id], same = shuffle(pool.filter(function (o) { return o.pos === w.pos }), rnd), rest = shuffle(pool, rnd)
    ;[same, rest].forEach(function (list) {
      for (var i = 0; i < list.length && out.length < OPTS; i++) {
        var o = list[i]
        if (o.en === w.en || out.some(function (x) { return x === o.id || shares(x, o.id) })) continue
        out.push(o.id)
      }
    })
    return out.length === OPTS ? shuffle(out, rnd) : null
  }

  function items (bank, shipped, seed, spoken) {
    var rnd = rng(seed || 1), out = []
    for (var l = 1; l <= shipped.length; l++) {
      var pool = bank.words({ level: l, audience: 'dewasa' }).filter(function (w) { return /^[a-z]+$/.test(w.en) && w.id })   // single plain words: a phrase gives itself away
      // owner 2026-12-14: every test word can be heard. The question word comes from the level's spoken sample
      // (tools/vocab/10-place-audio-words.mjs) when it has enough words; the wrong options still use the whole level.
      var heard = spoken ? pool.filter(function (w) { return spoken(w.en) }) : []
      var picked = 0, cand = shuffle(heard.length >= PER * 2 ? heard : pool, rnd)
      for (var i = 0; i < cand.length && picked < PER; i++) {
        var o = options(cand[i], pool, rnd)
        if (o) { out.push({ en: cand[i].en, level: l, answer: cand[i].id, opts: o }); picked++ }
      }
    }
    return out
  }

  function levelScore (list, ans, l) {
    var mine = list.filter(function (x) { return x.level === l }), r = 0, w = 0
    mine.forEach(function (x) { if (ans[x.en] === 'right') r++; else if (ans[x.en] === 'wrong') w++ })
    return { level: l, right: r, wrong: w, asked: mine.length, p: mine.length ? Math.max(0, Math.min(1, (r - w / (OPTS - 1)) / mine.length)) : 0 }
  }

  function estimate (list, ans, shipped) {
    var per = [], known = 0, start = 0, right = 0, done = 0
    for (var l = 1; l <= shipped.length; l++) {
      var s = levelScore(list, ans, l)
      per.push(s); known += s.p * shipped[l - 1]; right += s.right; done += s.right + s.wrong
      if (!start && s.p < ENOUGH) start = l
    }
    return { known: Math.round(known), perLevel: per, start: start || shipped.length, right: right, answered: done }
  }

  function stopAfter (list, ans, i) {
    var it = list[i], next = list[i + 1]
    if (!it || !next || next.level === it.level || it.level < 2) return false
    return levelScore(list, ans, it.level).p < LOW && levelScore(list, ans, it.level - 1).p < LOW
  }

  function daily (words, isSeen, start, n) {
    var out = []
    for (var i = 0; i < words.length && out.length < (n || 20); i++) {
      var w = words[i]
      if (w.level >= start && !isSeen(w.en)) out.push(w)
    }
    return out
  }

  g.AdultPlan = { items: items, estimate: estimate, stopAfter: stopAfter, daily: daily, PER: PER, ENOUGH: ENOUGH, LOW: LOW, OPTS: OPTS }
})(typeof window !== 'undefined' ? window : globalThis)
