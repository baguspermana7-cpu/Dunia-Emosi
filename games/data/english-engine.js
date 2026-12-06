/* ============================================================================
 * english-engine.js — window.EnglishEngine (and module.exports under node).
 * PRD-60 "English Adventure": the PURE engine. No DOM, no storage, no network,
 * no clock: the day number and the random seed are always given by the caller,
 * so every function is deterministic and testable (tools/test-english-engine.mjs).
 *
 * What it does
 *   - LEVEL_PLAN: 30 levels per mode (kecil / sd / dewasa); each level is one
 *     everyday situation (unit) at one grammar tier (1..3).
 *   - spaced repetition: 5 Leitner boxes per sentence, per child.
 *   - session selection: due repeats first, then new sentences of the level.
 *   - level stars + unlock; placement for adults.
 *   - exercise generation: spell / choose / cloze / order / reply.
 *   - grading with normalisation and a "close" (one-letter) verdict.
 *
 * State is IMMUTABLE: every function that changes progress returns a new object.
 *
 * Corpus rows (games/data/english-corpus/<unit>.js):
 *   [en, id, level, kw, cls, pat, replyEn?, replyId?]
 * ==========================================================================*/
(function (root) {
  'use strict'

  var MODES = ['kecil', 'sd', 'dewasa']
  var DIFFS = ['mudah', 'sedang', 'sulit']
  var MAX_LEVEL = 30
  var BOX_MAX = 5
  /* days until due, indexed by the box the item just moved INTO */
  var INTERVALS = [0, 0, 1, 3, 7, 16]

  /* ── level plan ──────────────────────────────────────────────────────── */
  var SLOTS = [
    [['greetings'], 'Salam'], [['family'], 'Keluarga'], [['feelings'], 'Perasaan'], [['school'], 'Sekolah'],
    [['food'], 'Makan'], [['home'], 'Rumah'], [['shopping'], 'Belanja'], [['health'], 'Sehat'],
    [['transport'], 'Perjalanan'], [['time', 'weather'], 'Waktu dan cuaca']
  ]
  var UAE = [
    ['supermarket', 'Supermarket'], ['taxi', 'Taksi'], ['doctor', 'Dokter'], ['schooloffice', 'Kantor sekolah'],
    ['landlord', 'Pemilik rumah'], ['bank', 'Bank'], ['government', 'Kantor pemerintah']
  ]
  function cells (units, tier) { return units.map(function (u) { return { unit: u, tier: tier } }) }
  function band (mode, tier) {
    if (mode === 'dewasa') return ['A1', 'A2', 'B1'][tier - 1]
    if (mode === 'sd') return ['kelas 2-3', 'kelas 4-5', 'kelas 6'][tier - 1]
    return ['mudah', 'lebih panjang', 'bercakap'][tier - 1]
  }
  function entry (mode, level, name, cs) {
    return { level: level, name: name, tier: cs[0].tier, band: band(mode, cs[0].tier), cells: cs, units: cs.map(function (c) { return c.unit }) }
  }
  function childPlan (mode) {
    var out = []
    for (var tier = 1; tier <= 3; tier++) {
      for (var i = 0; i < 10; i++) out.push(entry(mode, (tier - 1) * 10 + i + 1, SLOTS[i][1], cells(SLOTS[i][0], tier)))
    }
    return out
  }
  function adultPlan () {
    var out = []
    for (var i = 0; i < 10; i++) out.push(entry('dewasa', i + 1, SLOTS[i][1], cells(SLOTS[i][0], 1)))
    for (var j = 0; j < 7; j++) out.push(entry('dewasa', 11 + j, UAE[j][1], cells([UAE[j][0]], 2)))
    out.push(entry('dewasa', 18, 'Keluarga dan rumah', cells(['family', 'home'], 2)))
    out.push(entry('dewasa', 19, 'Makan dan belanja', cells(['food', 'shopping'], 2)))
    out.push(entry('dewasa', 20, 'Perjalanan dan waktu', cells(['transport', 'time', 'weather'], 2)))
    for (var k = 0; k < 7; k++) out.push(entry('dewasa', 21 + k, UAE[k][1], cells([UAE[k][0]], 3)))
    out.push(entry('dewasa', 28, 'Percakapan ringan', cells(['greetings', 'family', 'feelings'], 3)))
    out.push(entry('dewasa', 29, 'Kesehatan dan sekolah', cells(['health', 'school'], 3)))
    out.push(entry('dewasa', 30, 'Hidup sehari-hari di UAE', cells(['food', 'shopping', 'home', 'transport'], 3)))
    return out
  }
  var LEVEL_PLAN = { kecil: childPlan('kecil'), sd: childPlan('sd'), dewasa: adultPlan() }

  function levelInfo (mode, level) {
    var p = LEVEL_PLAN[mode]
    return p && level >= 1 && level <= MAX_LEVEL ? p[level - 1] : null
  }
  /* the (unit, tier) cell -> level, per mode */
  function levelOfCell (mode, unit, tier) {
    var p = LEVEL_PLAN[mode]
    for (var i = 0; i < p.length; i++) for (var c = 0; c < p[i].cells.length; c++) {
      if (p[i].cells[c].unit === unit && p[i].cells[c].tier === tier) return p[i].level
    }
    return 0
  }

  /* ── helpers ─────────────────────────────────────────────────────────── */
  function assign (a, b) {
    var o = {}, k
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) o[k] = a[k]
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) o[k] = b[k]
    return o
  }
  function hash32 (s) {                                  // FNV-1a
    var h = 0x811c9dc5
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0 }
    return h >>> 0
  }
  function sid (mode, en) { var s = hash32(mode + '|' + en).toString(36); while (s.length < 7) s = '0' + s; return s }
  function rng (seed) {                                  // mulberry32
    var a = (typeof seed === 'string' ? hash32(seed) : (seed >>> 0)) || 1
    return function () {
      a = (a + 0x6D2B79F5) >>> 0
      var t = a
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  function shuffle (arr, rnd) {
    var a = arr.slice()
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t }
    return a
  }
  function dayNumber (date) {                            // local calendar day, as an integer
    var d = date || new Date()
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
  }
  function tokenize (en) { return en.split(/\s+/).filter(Boolean) }
  function stripPunct (t) { return t.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '') }

  /* ── grading ─────────────────────────────────────────────────────────── */
  function normalize (s) {
    return String(s == null ? '' : s)
      .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"')
      .toLowerCase()
      .replace(/[.,!?;:"()]/g, ' ')
      .replace(/\s+/g, ' ').trim()
  }
  function editDistance (a, b) {
    var m = a.length, n = b.length, i, j, prev = [], cur
    for (j = 0; j <= n; j++) prev[j] = j
    for (i = 1; i <= m; i++) {
      cur = [i]
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = cur
    }
    return prev[n]
  }
  /* response: string, or array of letters/tiles. Returns {correct, close, expected}. */
  function grade (ex, response) {
    var joined = Array.isArray(response) ? response.join(ex.type === 'spell' ? '' : ' ') : response
    var got = normalize(joined)
    var accept = (ex.accept && ex.accept.length ? ex.accept : [ex.answer]).map(function (x) { return normalize(Array.isArray(x) ? x.join(' ') : x) })
    var expected = typeof ex.answer === 'string' ? ex.answer : (ex.answer || []).join(' ')
    if (got && accept.indexOf(got) >= 0) return { correct: true, close: false, expected: expected }
    var close = false
    if ((ex.type === 'spell' || ex.type === 'cloze') && got && got.indexOf(' ') < 0) {
      for (var i = 0; i < accept.length; i++) if (accept[i].length >= 5 && accept[i].indexOf(' ') < 0 && editDistance(got, accept[i]) === 1) close = true
    }
    return { correct: false, close: close, expected: expected }
  }

  /* ── corpus index ────────────────────────────────────────────────────── */
  /* corpus = { units: { <unit>: { kecil: [rows], sd: [rows], dewasa: [rows] } } } */
  function indexCorpus (corpus) {
    var idx = { rows: [], bySid: {}, byLevel: {}, byUnitMode: {}, sentences: {}, left: {}, proper: {}, count: 0 }
    MODES.forEach(function (m) { idx.byLevel[m] = []; for (var l = 0; l <= MAX_LEVEL; l++) idx.byLevel[m][l] = []; idx.byUnitMode[m] = {} })
    var units = (corpus && corpus.units) || {}
    Object.keys(units).sort().forEach(function (unit) {
      MODES.forEach(function (mode) {
        var list = units[unit][mode] || []
        list.forEach(function (r) {
          var row = { sid: sid(mode, r[0]), en: r[0], id: r[1], level: r[2], kw: r[3], cls: r[4], pat: r[5], reply: r[6] || null, replyId: r[7] || null, unit: unit, mode: mode }
          idx.rows.push(row); idx.bySid[row.sid] = row
          if (row.level >= 1 && row.level <= MAX_LEVEL) idx.byLevel[mode][row.level].push(row)
          ;(idx.byUnitMode[mode][unit] = idx.byUnitMode[mode][unit] || []).push(row)
          idx.sentences[mode + '|' + normalize(row.en)] = 1
          // the word that stands before the key word, in every sentence of every mode: two key words that share one
          // (the ___, is ___, to the ___) fit the same gap, so one is never offered as the wrong answer for the other
          var ki = kwIndex(row)
          if (ki > 0 && /^[A-Z]/.test(stripPunct(tokenize(row.en)[ki])) && !/[.!?]$/.test(tokenize(row.en)[ki - 1])) idx.proper[row.kw] = 1   // a name or a city: shown with its capital
          if (ki >= 0) { var tk = tokenize(row.en), left = ki === 0 ? '^' : leftKind(stripPunct(tk[ki - 1]).toLowerCase()); (idx.left[row.kw] = idx.left[row.kw] || {})[left] = 1 }
        })
      })
    })
    idx.count = idx.rows.length
    return idx
  }

  /* ── progress state (immutable) ──────────────────────────────────────── */
  function newState (mode, diff) {
    return { v: 1, mode: mode || 'sd', diff: diff || 'sedang', items: {}, levels: {}, placed: {} }
  }
  function itemOf (state, id) { return state.items[id] || { box: 0, due: 0, seen: 0, right: 0, wrong: 0, last: 0 } }
  /* outcome: 'right' | 'hint' | 'wrong' */
  function review (state, id, outcome, today) {
    var it = itemOf(state, id), box = it.box
    var n = { box: box, due: today, seen: it.seen + 1, right: it.right, wrong: it.wrong, last: today }
    if (outcome === 'right') {                         // a new item (box 0) jumps to box 2; otherwise one box up
      n.box = box === 0 ? 2 : Math.min(BOX_MAX, box + 1); n.right++; n.due = today + INTERVALS[n.box]
    } else if (outcome === 'hint') {                   // helped: no promotion, back tomorrow
      n.box = Math.max(1, box); n.right++; n.due = today + 1
    } else {                                           // wrong: box 1, due today
      n.box = 1; n.wrong++; n.due = today
    }
    var items = assign(state.items, {}); items[id] = n
    return assign(state, { items: items })
  }
  function dueIds (state, today, mode, idx) {
    return Object.keys(state.items).filter(function (id) {
      var it = state.items[id]
      if (!it || it.box < 1 || it.due > today) return false
      var row = idx && idx.bySid[id]
      return !mode || !row || row.mode === mode
    }).sort(function (a, b) {
      var x = state.items[a], y = state.items[b]
      return (x.due - y.due) || (y.wrong - x.wrong) || (a < b ? -1 : 1)
    })
  }

  /* ── levels, stars, unlock ───────────────────────────────────────────── */
  function starsFor (correct, total, hints) {
    if (!total) return 0
    var p = correct / total
    if (p >= 0.95 && !hints) return 3
    if (p >= 0.8) return 2
    if (p >= 0.6) return 1
    return 0
  }
  function levelKey (mode, level) { return mode + ':' + level }
  function starsOf (state, mode, level) { var l = state.levels[levelKey(mode, level)]; return l ? l.stars : 0 }
  function levelResult (state, mode, level, res) {
    var s = starsFor(res.correct, res.total, res.hints), k = levelKey(mode, level)
    var prev = state.levels[k] || { stars: 0, runs: 0 }
    var levels = assign(state.levels, {})
    levels[k] = { stars: Math.max(prev.stars, s), runs: prev.runs + 1 }
    return assign(state, { levels: levels })
  }
  function isUnlocked (state, mode, level) {
    if (level < 1 || level > MAX_LEVEL) return false
    if (level === 1) return true
    var placed = (state.placed && state.placed[mode]) || 0
    return level - 1 <= placed || starsOf(state, mode, level - 1) >= 1
  }
  function highestUnlocked (state, mode) {
    var h = 1
    for (var l = 2; l <= MAX_LEVEL; l++) if (isUnlocked(state, mode, l)) h = l
    return h
  }
  /* answers: [{level, correct:boolean}]. Walk the levels upward: a level counts when it has >= 2 answers and
     at least 75% of ITS OWN answers are right; the first level that fails stops the climb (a strong low level
     must never average a weak high level into a pass). Returns the highest level reached, 0 if none. */
  function placement (answers) {
    var by = {}
    answers.forEach(function (a) { var b = by[a.level] = by[a.level] || { n: 0, r: 0 }; b.n++; if (a.correct) b.r++ })
    var placed = 0, levels = Object.keys(by).map(Number).sort(function (a, b) { return a - b })
    for (var i = 0; i < levels.length; i++) {
      var l = by[levels[i]]
      if (l.n < 2) continue
      if (l.r / l.n >= 0.75) placed = levels[i]; else break
    }
    return placed
  }
  function applyPlacement (state, mode, answers) {
    var p = placement(answers), placedMap = assign(state.placed, {})
    placedMap[mode] = Math.max(placedMap[mode] || 0, p)
    return assign(state, { placed: placedMap })
  }

  /* ── session selection ───────────────────────────────────────────────── */
  var DIFF_CFG = {
    mudah:  { options: 3, size: 8,  hints: 99, showId: 'always', firstLetter: true,  typed: false },
    sedang: { options: 4, size: 10, hints: 3,  showId: 'onhelp', firstLetter: false, typed: false },
    sulit:  { options: 0, size: 12, hints: 1,  showId: 'never',  firstLetter: false, typed: true }
  }
  /* opts: { mode, level, diff, today, size, seed }. Returns rows (no duplicates). */
  function pickSession (idx, state, opts) {
    var mode = opts.mode, level = opts.level, cfg = DIFF_CFG[opts.diff || 'sedang'], today = opts.today || 0
    var size = opts.size || cfg.size, rnd = rng(opts.seed == null ? 1 : opts.seed)
    var cur = idx.byLevel[mode][level] || [], taken = {}, out = []
    function add (row) { if (row && !taken[row.sid] && out.length < size) { taken[row.sid] = 1; out.push(row) } }
    var unseen = cur.filter(function (r) { return !state.items[r.sid] })
    var maxDue = Math.max(1, Math.floor(size * 0.4))
    var due = dueIds(state, today, mode, idx).map(function (id) { return idx.bySid[id] }).filter(function (r) { return r && r.level <= level })
    var dueTake = unseen.length >= size - maxDue ? maxDue : size - Math.min(size, unseen.length)
    due.slice(0, dueTake).forEach(add)
    shuffle(unseen, rnd).forEach(add)
    if (out.length < size) {                           // seen, not due: weakest box first
      cur.filter(function (r) { return state.items[r.sid] }).sort(function (a, b) {
        return (state.items[a.sid].box - state.items[b.sid].box) || (a.sid < b.sid ? -1 : 1)
      }).forEach(add)
    }
    for (var l = level - 1; l >= 1 && out.length < size; l--) shuffle(idx.byLevel[mode][l] || [], rnd).forEach(add)
    return out
  }

  /* ── exercise generation ─────────────────────────────────────────────── */
  /* compose: 1 = on. Its weight is not a number of its own: it takes COMPOSE_SHARE of the draw (see pickType) */
  var WEIGHTS = {
    kecil:   { mudah: { choose: 4, cloze: 3, order: 1, spell: 2, reply: 1, compose: 1 }, sedang: { choose: 3, cloze: 3, order: 2, spell: 2, reply: 1, compose: 1 }, sulit: { choose: 2, cloze: 3, order: 2, spell: 3, reply: 2, compose: 1 } },
    sd:      { mudah: { choose: 3, cloze: 3, order: 2, spell: 2, reply: 1, compose: 1 }, sedang: { choose: 2, cloze: 3, order: 3, spell: 2, reply: 2, compose: 1 }, sulit: { choose: 1, cloze: 3, order: 3, spell: 3, reply: 3, compose: 1 } },
    dewasa:  { mudah: { choose: 2, cloze: 3, order: 3, spell: 1, reply: 3, compose: 1 }, sedang: { choose: 1, cloze: 3, order: 3, spell: 2, reply: 3, compose: 1 }, sulit: { choose: 0, cloze: 3, order: 3, spell: 2, reply: 4, compose: 1 } }
  }
  /* ── compose ("Rangkai", PRD-66A): the Indonesian sentence is shown, the English one is built from word tiles ──
     tier by level band: 1-6 R1-R2, 7-14 R2-R3, 15-22 R3-R4, 23-30 R4-R5, the upper half of a band on the higher tier;
     kecil stops at R3. A sentence too short for its tier falls to the nearest lower tier it fits; none: not offered */
  var COMPOSE_BANDS = [[1, 6, 1], [7, 14, 2], [15, 22, 3], [23, 30, 4]]
  var COMPOSE_WORDS = [null, [3, 4], [3, 6], [5, 7], [6, 9], [6, 9]]           // words in the sentence, per tier
  var COMPOSE_SHARE = [0.3, 0.45]                                              // of the exercises: levels 1-6, from 7
  var WRONG_FORM = { is: 'are', are: 'is', am: 'is', was: 'were', were: 'was', has: 'have', have: 'has', do: 'does', does: 'do', go: 'goes', goes: 'go', a: 'an', an: 'a' }
  var ORDER_WORDS = 'what where when who why how which always never often usually sometimes today tomorrow yesterday here there now'.split(' ')
  function composeBand (level) {
    for (var i = 0; i < COMPOSE_BANDS.length; i++) if (level >= COMPOSE_BANDS[i][0] && level <= COMPOSE_BANDS[i][1]) return COMPOSE_BANDS[i]
    return null
  }
  function composeTarget (mode, level) {
    var b = composeBand(level)
    if (!b) return 0
    var t = b[2] + (level - b[0] >= (b[1] - b[0] + 1) / 2 ? 1 : 0)
    return mode === 'kecil' ? Math.min(3, t) : t
  }
  function composeFits (row, t) {
    var n = tokenize(row.en).length
    return n >= COMPOSE_WORDS[t][0] && n <= COMPOSE_WORDS[t][1] && (t < 5 || kwIndex(row) >= 0)
  }
  function composeTier (row) {
    for (var t = composeTarget(row.mode, row.level); t >= 1; t--) if (composeFits(row, t)) return t
    return 0
  }
  function capLike (src, w) { return /^[A-Z]/.test(src) ? w.charAt(0).toUpperCase() + w.slice(1) : w }
  /* a wrong form of one answer word (is/are, a/an, go/goes, the key noun with or without its plural s), or null */
  function wrongForm (row, words, rnd) {
    var lows = words.map(function (w) { return stripPunct(w).toLowerCase() })
    var order = shuffle(lows.map(function (w, i) { return i }), rnd)
    for (var k = 0; k < order.length; k++) {
      var i = order[k], w = lows[i], f = WRONG_FORM[w]
      if (!f && w === row.kw && /\.n$/.test(row.cls) && /^[a-z]{3,}$/.test(w)) f = /[^s]s$/.test(w) ? w.slice(0, -1) : /s$/.test(w) ? '' : w + 's'
      if (f && lows.indexOf(f) < 0) return capLike(stripPunct(words[i]), f)
    }
    return null
  }
  function composeDistractors (idx, row, words, tier, rnd) {
    var want = tier === 1 ? 0 : tier === 2 ? 1 : 3, out = [], used = {}, b = composeBand(row.level)
    words.forEach(function (w) { used[stripPunct(w).toLowerCase()] = 1 })
    function add (w) { var k = stripPunct(w || '').toLowerCase(); if (k && !used[k] && out.length < want) { used[k] = 1; out.push(stripPunct(w)) } }
    if (tier >= 3) add(wrongForm(row, words, rnd))
    if (tier >= 4) add(shuffle(ORDER_WORDS, rnd).filter(function (w) { return !used[w] })[0])
    for (var tries = 0; tries < 60 && out.length < want; tries++) {
      var list = idx.byLevel[row.mode][b[0] + Math.floor(rnd() * (b[1] - b[0] + 1))] || []
      var r = list[Math.floor(rnd() * list.length)]
      if (!r || r.sid === row.sid) continue
      var t = tokenize(r.en), j = Math.floor(rnd() * t.length), w = stripPunct(t[j])
      add(w === 'I' || (j > 0 && /^[A-Z]/.test(w)) ? w : w.toLowerCase())                     // a name keeps its capital
    }
    return out
  }
  function buildCompose (idx, row, ex, rnd) {
    var tier = composeTier(row), words = tokenize(row.en), last = words[words.length - 1], endP = /[.?!]$/.test(last) ? last.slice(-1) : ''
    if (endP) words[words.length - 1] = last.slice(0, -1)
    var fixed = tier === 1 ? 1 : 0, typeAt = tier === 5 ? kwIndex(row) : -1
    var own = words.filter(function (w, i) { return i >= fixed && i !== typeAt })
    var distract = composeDistractors(idx, row, words, tier, rnd), tiles = own.concat(distract), tries = 0
    do { tiles = shuffle(own.concat(distract), rnd); tries++ } while (tries < 12 && tiles.slice(0, own.length).join(' ') === own.join(' ') && own.length > 1)
    ex.prompt = { id: row.id }
    ex.tier = tier; ex.tiles = tiles; ex.answer = words; ex.accept = [words.join(' ')]; ex.endPunct = endP
    ex.fixed = fixed; ex.typeKw = typeAt >= 0; ex.typeAt = typeAt; ex.distractors = distract
  }
  function kwIndex (row) {
    var t = tokenize(row.en)
    for (var i = 0; i < t.length; i++) if (stripPunct(t[i]).toLowerCase() === row.kw) return i
    return -1
  }
  function typesFor (mode, diff, row) {
    var out = [], w = WEIGHTS[mode][diff], n = tokenize(row.en).length
    if (kwIndex(row) >= 0) {
      if (w.cloze) out.push('cloze')
      if (w.choose) out.push('choose')
      if (w.spell && row.kw.length >= 2 && row.kw.length <= 12) out.push('spell')
    }
    if (w.order && n >= 3 && (mode !== 'kecil' || n <= 5)) out.push('order')
    if (w.reply && row.reply) out.push('reply')
    if (w.compose && composeTier(row)) out.push('compose')
    return out
  }
  function pickType (mode, diff, row, rnd) {
    var types = typesFor(mode, diff, row), w = WEIGHTS[mode][diff], total = 0, wt = {}
    if (!types.length) return null
    types.forEach(function (t) { if (t !== 'compose') total += w[t] })
    // compose takes its share of the draw by level band (PRD-66 4.3), whatever the other weights add up to
    var s = COMPOSE_SHARE[row.level <= 6 ? 0 : 1]
    types.forEach(function (t) { wt[t] = t !== 'compose' ? w[t] : total ? total * s / (1 - s) : 1 })
    total = 0; types.forEach(function (t) { total += wt[t] })
    var r = rnd() * total
    for (var i = 0; i < types.length; i++) { r -= wt[types[i]]; if (r < 0) return types[i] }
    return types[types.length - 1]
  }
  /* words that open the same kind of gap count as one: after any of the first group comes a thing, after any of the
     second a state */
  var LEFT_KIND = {}
  'a an the my your his her our their this that these those some any no one two three four five six seven eight nine ten many'.split(' ').forEach(function (w) { LEFT_KIND[w] = 'DET' })
  'is are am was were be been feel feels felt feeling look looks seem seems get gets getting got become becomes not very so too really quite more less'.split(' ').forEach(function (w) { LEFT_KIND[w] = 'BE' })
  function leftKind (w) { return LEFT_KIND[w] || w }
  function sameGap (idx, a, b) {
    var x = idx.left[a] || {}, y = idx.left[b] || {}
    for (var k in x) if (y[k]) return true
    return false
  }
  /* wrong kw candidates: other class, other word, a word that never stands after the same word as the answer (so it
     does not also fit the gap); never makes a sentence that exists in the corpus */
  function distractorWords (idx, row, n, rnd, check) {
    var pool = shuffle((idx.byUnitMode[row.mode][row.unit] || []), rnd).concat(shuffle(idx.byLevel[row.mode][row.level] || [], rnd))
    var out = [], seen = {}
    seen[row.kw] = 1
    for (var i = 0; i < pool.length && out.length < n; i++) {
      var c = pool[i]
      if (!c.kw || seen[c.kw] || c.cls === row.cls) continue
      if (check && sameGap(idx, row.kw, c.kw)) continue                                 // a gap in a sentence: the wrong word must not fit it
      if ((c.kw.slice(-1) === 's') !== (row.kw.slice(-1) === 's')) continue          // same number shape
      if (check && !check(c.kw)) continue
      seen[c.kw] = 1; out.push(c.kw)
    }
    var off = Math.floor(rnd() * idx.rows.length)                                      // not the same few words every time
    for (var j = 0; j < idx.rows.length && out.length < n; j += 7) {                   // wider net when a unit is small
      var d = idx.rows[(off + j * 31) % idx.rows.length]
      if (d.mode === row.mode && d.kw && !seen[d.kw] && d.cls !== row.cls && (!check || (!sameGap(idx, row.kw, d.kw) && check(d.kw)))) { seen[d.kw] = 1; out.push(d.kw) }
    }
    return out
  }
  function substitute (row, word) {
    var t = tokenize(row.en), i = kwIndex(row)
    var tok = t[i], core = stripPunct(tok), pre = tok.slice(0, tok.indexOf(core)), post = tok.slice(tok.indexOf(core) + core.length)
    t[i] = pre + (i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word) + post
    return t.join(' ')
  }
  function makeExercise (idx, row, type, diff, seed) {
    var rnd = rng(String(seed == null ? 1 : seed) + '|' + row.sid + '|' + type), cfg = DIFF_CFG[diff || 'sedang']
    var ex = { type: type, sid: row.sid, mode: row.mode, level: row.level, diff: diff, en: row.en, id: row.id, kw: row.kw,
               help: { showId: cfg.showId, firstLetter: cfg.firstLetter && type === 'spell', hints: cfg.hints } }
    var nOpt = cfg.options || 4
    if (type === 'choose') {
      var wrong = distractorWords(idx, row, nOpt - 1, rnd, null)
      ex.answer = row.kw; ex.accept = [row.kw]
      ex.options = shuffle([row.kw].concat(wrong), rnd)
      ex.prompt = { pic: row.kw, id: row.id, audio: row.sid }
    } else if (type === 'cloze') {
      var toks = tokenize(row.en), i = kwIndex(row), core = stripPunct(toks[i])
      var blank = toks.slice(); blank[i] = toks[i].replace(core, '___')
      ex.text = blank.join(' '); ex.answer = core; ex.accept = [row.kw]
      ex.typed = cfg.typed && row.mode !== 'kecil'
      if (!ex.typed) {
        var bad = distractorWords(idx, row, nOpt - 1, rnd, function (w) { return !idx.sentences[row.mode + '|' + normalize(substitute(row, w))] })
        ex.options = shuffle([core].concat(bad.map(function (w) { return idx.proper[w] ? w.charAt(0).toUpperCase() + w.slice(1) : w })), rnd)
      }
    } else if (type === 'spell') {
      var letters = row.kw.split(''), decoys = diff === 'sulit' ? 'etaoinsrhl'.split('').filter(function (c) { return letters.indexOf(c) < 0 }).slice(0, 2) : []
      ex.answer = row.kw; ex.accept = [row.kw]
      ex.letters = shuffle(letters.concat(decoys), rnd)
      ex.prompt = { pic: row.kw, id: row.id, audio: row.sid }
    } else if (type === 'order') {
      var words = tokenize(row.en).map(function (t) { return t }), last = words[words.length - 1], endP = /[.?!]$/.test(last) ? last.slice(-1) : ''
      if (endP) words[words.length - 1] = last.slice(0, -1)
      var tiles = words.slice(), tries = 0
      do { tiles = shuffle(words, rnd); tries++ } while (tries < 12 && tiles.join(' ') === words.join(' ') && words.length > 1)
      if (diff === 'sulit') {
        var other = (idx.byLevel[row.mode][row.level] || []).filter(function (r) { return r.sid !== row.sid })
        if (other.length) {
          var o = tokenize(other[Math.floor(rnd() * other.length)].en).map(stripPunct).filter(function (w) { return w && words.map(function (x) { return x.toLowerCase() }).indexOf(w.toLowerCase()) < 0 })
          if (o.length) tiles = shuffle(tiles.concat([o[0].toLowerCase()]), rnd)
        }
      }
      ex.tiles = tiles; ex.answer = words; ex.accept = [words.join(' ')]; ex.endPunct = endP
    } else if (type === 'reply') {
      function repliesFrom (list) { return shuffle(list || [], rnd).filter(function (r) { return r.reply && r.pat !== row.pat && r.reply !== row.reply }) }
      var seen = {}, rep = []
      function take (r) { if (rep.length < nOpt - 1 && !seen[r.reply]) { seen[r.reply] = 1; rep.push(r.reply) } }
      repliesFrom(idx.byUnitMode[row.mode][row.unit]).forEach(take)                  // same situation first
      if (rep.length < nOpt - 1) repliesFrom(idx.byLevel[row.mode][row.level]).forEach(take)
      if (rep.length < nOpt - 1) repliesFrom(idx.rows.filter(function (r) { return r.mode === row.mode })).forEach(take)
      ex.prompt = { en: row.en, id: row.id, audio: row.sid }
      ex.answer = row.reply; ex.accept = [row.reply]; ex.answerId = row.replyId
      ex.options = shuffle([row.reply].concat(rep), rnd)
    } else if (type === 'compose') {
      buildCompose(idx, row, ex, rnd)
    }
    return ex
  }

  var API = {
    MODES: MODES, DIFFS: DIFFS, MAX_LEVEL: MAX_LEVEL, INTERVALS: INTERVALS, BOX_MAX: BOX_MAX, DIFF_CFG: DIFF_CFG, WEIGHTS: WEIGHTS,
    LEVEL_PLAN: LEVEL_PLAN, levelInfo: levelInfo, levelOfCell: levelOfCell,
    sid: sid, rng: rng, shuffle: shuffle, dayNumber: dayNumber, tokenize: tokenize, stripPunct: stripPunct,
    normalize: normalize, editDistance: editDistance, grade: grade,
    indexCorpus: indexCorpus, newState: newState, review: review, dueIds: dueIds,
    starsFor: starsFor, starsOf: starsOf, levelResult: levelResult, isUnlocked: isUnlocked, highestUnlocked: highestUnlocked,
    placement: placement, applyPlacement: applyPlacement,
    pickSession: pickSession, typesFor: typesFor, pickType: pickType, makeExercise: makeExercise, substitute: substitute, kwIndex: kwIndex,
    composeTier: composeTier, composeTarget: composeTarget, composeFits: composeFits
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = API
  else root.EnglishEngine = API
})(typeof window !== 'undefined' ? window : globalThis)
