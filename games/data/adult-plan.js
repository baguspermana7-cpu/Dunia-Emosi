/* AdultPlan (PRD-70A): the adult track's placement test and daily plan over the shared word bank (PRD-66B).
 * Owner 2026-12-06: an adult level "untuk istri saya, rancang metode belajar yg cocok dan agar bisa ahli dalam waktu
 * cepat". Pure logic (no DOM), so node tests drive it with made-up answers.
 *
 *   AdultPlan.items(bank, shipped, seed)   placement items: 10 real words per shipped bank level, in rank order bands,
 *                                          plus the 20 made-up words, shuffled. [{ en, real, level }]
 *   AdultPlan.estimate(items, yes, shipped)   yes = { word: true } for "Saya tahu artinya". Returns
 *                                          { known, falseYes, perLevel: [{ level, hit, p }], start }.
 *                                          A yes on a made-up word is a guess: the hit rate of every level is
 *                                          corrected with it, p = (hit - f) / (1 - f) (the usual yes/no correction).
 *                                          known = sum of p x words in the level; start = first level with p < 0.8.
 *   AdultPlan.daily(words, isSeen, start, n)   the next n unseen bank words from level `start`, in rank order.
 *   AdultPlan.PSEUDO                       the made-up words (checked absent from two English dictionaries,
 *                                          the bank and the topic words by tools/test-prd70-adult.mjs)
 */
(function (g) {
  var PSEUDO = ['brintle', 'clomper', 'dwisk', 'flurnish', 'glimmock', 'hostrel', 'jandery', 'krepple', 'lorvish', 'mendle',
    'nupper', 'ostrage', 'plindish', 'quarrow', 'snoddle', 'tremish', 'vospery', 'wendock', 'zarvel', 'grobish']
  var PER = 10, ENOUGH = 0.8

  function rng (seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  function shuffle (a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t } return a }

  function items (bank, shipped, seed) {
    var rnd = rng(seed || 1), out = []
    for (var l = 1; l <= shipped.length; l++) {
      var pool = bank.words({ level: l, audience: 'dewasa' }).filter(function (w) { return /^[a-z]+$/.test(w.en) })   // single plain words: a phrase is not a yes/no item
      shuffle(pool, rnd).slice(0, PER).forEach(function (w) { out.push({ en: w.en, real: true, level: l }) })
    }
    PSEUDO.forEach(function (w) { out.push({ en: w, real: false, level: 0 }) })
    return shuffle(out, rnd)
  }

  function estimate (list, yes, shipped) {
    var fake = list.filter(function (x) { return !x.real }), f = fake.length ? fake.filter(function (x) { return yes[x.en] }).length / fake.length : 0
    var per = [], known = 0, start = 0
    for (var l = 1; l <= shipped.length; l++) {
      var mine = list.filter(function (x) { return x.real && x.level === l })
      var hit = mine.length ? mine.filter(function (x) { return yes[x.en] }).length / mine.length : 0
      var p = f >= 1 ? 0 : Math.max(0, Math.min(1, (hit - f) / (1 - f)))
      per.push({ level: l, hit: hit, p: p })
      known += p * shipped[l - 1]
      if (!start && p < ENOUGH) start = l
    }
    return { known: Math.round(known), falseYes: f, perLevel: per, start: start || shipped.length }
  }

  function daily (words, isSeen, start, n) {
    var out = []
    for (var i = 0; i < words.length && out.length < (n || 20); i++) {
      var w = words[i]
      if (w.level >= start && !isSeen(w.en)) out.push(w)
    }
    return out
  }

  g.AdultPlan = { items: items, estimate: estimate, daily: daily, PSEUDO: PSEUDO, PER: PER, ENOUGH: ENOUGH }
})(typeof window !== 'undefined' ? window : globalThis)
