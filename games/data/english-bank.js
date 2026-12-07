/* PRD-66B: EnglishBank, the ONE shared English word bank (EN -> ID). Pure logic (no DOM drawing); also runs in node.
 *
 *   EnglishBank.LEVELS                      [null, {from, to, grade}, ...]  levels 1..10 by frequency rank
 *   EnglishBank.load(n)                     Promise: level n loaded (browser: one lazy <script> games/data/vocab/level-NN.js;
 *                                           node: require). Idempotent: a second call adds nothing.
 *   EnglishBank.add(n, rows, part?, of?)    called ONLY by the level files; rows = [en, id, pos, ex, exId, aud, pic?]. A level over
 *                                           250 kB is split: level-NN.js is part 1 of `of`, level-NN-2.js part 2 ...; the level is
 *                                           added once every part is in, in part order (so ranks do not depend on load order)
 *   EnglishBank.loaded()                    [level numbers loaded]
 *   EnglishBank.words({level, pos, audience, hasPic})   word objects {en, id, pos, ex, exId, aud, pic, level, rank}
 *   EnglishBank.lookup(en)                  one word, O(1) map lookup (or null)
 *   EnglishBank.size()                      words loaded
 *   EnglishBank.asVocab(level)              EnglishVocab-shaped {topics, words}, rows [en, id, kind, topic, aud, ex, exId] (adapter; EnglishVocab
 *                                           and VocabEngine stay untouched: VocabEngine.index(EnglishBank.asVocab(n), mode))
 *   EnglishBank.question(word, kind)        one SoalEngine item: kind en2id | id2en | cloze (cloze: n/v/adj only; null when no fair question exists)
 *
 * SoalEngine: pack 'english-bank' (topic 'inggris', general:false) + game profile 'english-bank'. Load soal-engine.js
 * BEFORE this file. A pack item per loaded word; the kind is fixed per word (hash), so ids are stable for the no-repeat
 * history. Grade from level: L1 -> 1, L2 -> 2, L3-4 -> 3, L5-10 -> 4. The bank level is stored as bankLevel, never as
 * `level` (SoalEngine.validateItem allows level 1..4 only).
 * Distractors: same part of speech and the same level (nearest levels when a level is short), and NO meaning token
 * shared with the answer, so a synonym is never a wrong choice. The answer appears exactly once.
 * Scale: 20,000 words = more level files; nothing here changes. Standard: SOAL_ENGINE_STANDARD.md "English bank".
 */
;(function (root) {
  'use strict'
  var TOP = [0, 500, 1000, 2000, 3500, 5500, 8000, 11000, 14000, 17000, 20000]
  var GRADE = [0, 1, 2, 3, 3, 4, 4, 4, 4, 4, 4]
  var LEVELS = [null]
  for (var l = 1; l < TOP.length; l++) LEVELS.push({ level: l, from: TOP[l - 1] + 1, to: TOP[l], grade: GRADE[l] })
  var AUD = { k: 'k', s: 'ks', a: 'ksa' }
  var KIND = { n: 'n', v: 'v', adj: 'a' }
  var STOP = { yang: 1, dan: 1, atau: 1, di: 1, ke: 1, dari: 1, untuk: 1, dengan: 1, sangat: 1, sekali: 1, secara: 1, dalam: 1, kata: 1, orang: 1, benda: 1, sesuatu: 1, sedang: 1, akan: 1, pada: 1, itu: 1, ini: 1 }

  var byLevel = {}, map = {}, all = [], promises = {}, version = 0, pend = {}

  function add (n, rows, part, of) {
    if (byLevel[n]) return 0                         // a level file run twice adds nothing
    if (of > 1) {                                    // a split level waits for all its parts
      var pd = pend[n] = pend[n] || { of: of, got: {} }, k
      pd.got[part] = rows
      for (k = 1; k <= of; k++) if (!pd.got[k]) return 0
      rows = []
      for (k = 1; k <= of; k++) rows = rows.concat(pd.got[k])
      delete pend[n]
    }
    var list = []
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i]
      if (map[r[0]]) continue
      var w = { en: r[0], id: r[1], pos: r[2], ex: r[3], exId: r[4], aud: r[5], pic: r[6] || null, level: n, rank: (TOP[n - 1] || 0) + i + 1 }
      w.toks = toks(w.id)
      map[w.en] = w; list.push(w); all.push(w)
    }
    byLevel[n] = list
    version++
    return list.length
  }
  function isNode () { return typeof module === 'object' && module.exports && typeof window === 'undefined' }
  var BASE = null
  function base () {
    if (BASE != null) return BASE
    var s = typeof document !== 'undefined' && (document.currentScript || [].slice.call(document.getElementsByTagName('script')).filter(function (x) { return /english-bank\.js/.test(x.src) })[0])
    BASE = s && s.src ? s.src.replace(/english-bank\.js.*$/, '') : 'games/data/'
    return BASE
  }
  base()
  function file (n, part) { return 'vocab/level-' + (n < 10 ? '0' : '') + n + (part > 1 ? '-' + part : '') + '.js' }
  function rest (n) { var out = [], pd = pend[n]; if (pd) for (var k = 2; k <= pd.of; k++) if (!pd.got[k]) out.push(k); return out }   // parts still to fetch after part 1
  function load (n) {
    n = +n
    if (!(n >= 1 && n <= 10)) return Promise.reject(new Error('EnglishBank: level ' + n + ' outside 1..10'))
    if (byLevel[n]) return Promise.resolve(byLevel[n].length)
    if (promises[n]) return promises[n]
    promises[n] = new Promise(function (resolve, reject) {
      var done = function () { resolve(byLevel[n] ? byLevel[n].length : 0) }
      if (isNode()) {
        try {
          var P = require('path')
          require(P.join(__dirname, file(n)))
          rest(n).forEach(function (k) { require(P.join(__dirname, file(n, k))) })
          done()
        } catch (e) { delete promises[n]; reject(e) }
        return
      }
      var fail = function () { delete promises[n]; reject(new Error('EnglishBank: level ' + n + ' did not load')) }
      var one = function (k, then) {
        var s = document.createElement('script')
        s.src = base() + file(n, k)
        s.onload = then
        s.onerror = fail
        document.head.appendChild(s)
      }
      one(1, function next () { var k = rest(n)[0]; if (k) one(k, next); else done() })
    })
    return promises[n]
  }
  function loaded () { return Object.keys(byLevel).map(Number).sort(function (a, b) { return a - b }) }
  function words (o) {
    o = o || {}
    var src = o.level ? (byLevel[o.level] || []) : all, allow = o.audience ? AUD[o.audience] || o.audience : null
    return src.filter(function (w) {
      return (!o.pos || w.pos === o.pos) && (!allow || allow.indexOf(w.aud) >= 0) && (!o.hasPic || w.pic)
    }).map(pub)
  }
  function pub (w) { return { en: w.en, id: w.id, pos: w.pos, ex: w.ex, exId: w.exId, aud: w.aud, pic: w.pic, level: w.level, rank: w.rank } }
  function lookup (en) { var w = map[String(en || '').toLowerCase()]; return w ? pub(w) : null }
  function size () { return all.length }
  // EnglishVocab-shaped {topics, words}: one topic per bank level, rows [en, id, kind, topic, aud, ex, exId]
  function asVocab (n) {
    var src = n ? byLevel[n] || [] : all, topics = [], seen = {}
    var words = src.map(function (w) {
      var t = 'bank-' + w.level
      if (!seen[t]) { seen[t] = 1; topics.push([t, 'Kata level ' + w.level]) }
      return [w.en, w.id, KIND[w.pos] || 'x', t, w.aud, w.ex, w.exId]
    })
    return { topics: topics, words: words }
  }

  /* ── meanings: tokens for the synonym check ── */
  function parts (m) { return String(m).toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[,;/]/).map(function (s) { return s.trim() }).filter(Boolean) }
  function toks (m) {
    var o = {}
    parts(m).forEach(function (p) { o['=' + p] = 1; p.split(/[\s-]+/).forEach(function (t) { if (t.length >= 3 && !STOP[t]) o[t] = 1 }) })
    return o
  }
  function overlap (a, b) { for (var k in a) if (b[k]) return true; return false }
  function first (m) { return parts(m)[0] || String(m) }

  /* ── deterministic per word ── */
  function hash (s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
  function rng (seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

  // three wrong words: same pos, same level first, then the nearest loaded levels; no shared meaning token
  // with the answer or with each other; distinct choice labels
  var pools = {}, poolsVer = -1
  function poolOf (level, pos) {
    if (poolsVer !== version) { pools = {}; poolsVer = version }
    var k = level + ':' + pos
    return pools[k] || (pools[k] = (byLevel[level] || []).filter(function (x) { return x.pos === pos }))
  }
  function distractors (w, label) {
    var r = rng(hash(w.en)), out = [], seen = {}, order = [w.level]
    seen[label(w)] = 1
    for (var d = 1; d < 10; d++) { order.push(w.level - d, w.level + d) }
    for (var i = 0; i < order.length && out.length < 3; i++) {
      var pool = poolOf(order[i], w.pos)
      for (var t = 0; t < 40 && out.length < 3 && pool.length; t++) {
        var x = pool[Math.floor(r() * pool.length)]
        if (x === w || seen[label(x)] || overlap(x.toks, w.toks) || out.some(function (y) { return overlap(x.toks, y.toks) })) continue
        seen[label(x)] = 1; out.push(x)
      }
    }
    return out.length === 3 ? out : null
  }
  // the example with the word itself (not an inflection) blanked once, or null; no RegExp per word (20k words)
  function isLetter (c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') }
  function blank (w) {
    var s = w.ex, low = s.toLowerCase(), n = w.en.length, i = low.indexOf(w.en)
    while (i >= 0) {
      if (!isLetter(s.charAt(i - 1)) && !isLetter(s.charAt(i + n))) return s.slice(0, i) + '____' + s.slice(i + n)
      i = low.indexOf(w.en, i + 1)
    }
    return null
  }
  function question (w, kind) {
    w = typeof w === 'string' ? map[w] : (w && map[w.en])
    if (!w) return null
    var gap = kind === 'cloze' && CLOZE_POS[w.pos] ? blank(w) : null
    if (kind === 'cloze' && !gap) kind = 'id2en'
    var en = function (x) { return x.en }, idl = function (x) { return first(x.id) }
    var lab = kind === 'en2id' ? idl : en
    var ds = distractors(w, lab)
    if (!ds) return null
    var prompt = kind === 'en2id' ? 'Apa arti "' + w.en + '"?'
      : kind === 'id2en' ? 'Bahasa Inggrisnya "' + first(w.id) + '"?'
        : 'Kata yang tepat: ' + gap
    var ans = lab(w), src = {}
    src[ans] = w.en; ds.forEach(function (x) { src[lab(x)] = x.en })
    return {
      words: src,
      id: 'eb-' + w.en, topic: 'inggris', grade: GRADE[w.level] || 4, bankLevel: w.level, kind: kind, pos: w.pos,
      prompt: prompt, choices: [ans].concat(ds.map(lab)), answer: ans,
      explain: '"' + w.en + '" artinya ' + w.id + '. ' + w.ex + ' (' + w.exId + ')'
    }
  }
  // cloze only for nouns, verbs and adjectives: a blanked pronoun, determiner or adverb often has a second
  // grammatical fit among same-pos distractors ("Is ____ home?" anyone / everybody)
  var KINDS = ['en2id', 'id2en', 'cloze'], CLOZE_POS = { n: 1, v: 1, adj: 1 }
  function kindOf (w) { var k = KINDS[hash('k' + w.en) % 3]; return k === 'cloze' && !CLOZE_POS[w.pos] ? 'id2en' : k }

  // pack items: rebuilt only when the bank grows (SoalEngine caches by array identity + length)
  var items = [], itemsVer = -1
  function packItems () {
    if (itemsVer === version) return items
    var out = []
    for (var i = 0; i < all.length; i++) { var q = question(all[i], kindOf(all[i])); if (q) out.push(q) }
    items = out; itemsVer = version
    return items
  }
  function registerSoal (SE) {
    SE = SE || root.SoalEngine
    if (!SE || registerSoal.done === SE) return false
    registerSoal.done = SE
    SE.registerPack('english-bank', { items: packItems, meta: { topic: 'inggris', general: false } })
    SE.defineGame('english-bank', { packs: ['english-bank'], topics: ['inggris'], weights: { inggris: 1 }, pictures: 'none',
      maxWords: 24, grade: { mudah: 4, sulit: 4 }, choices: { easy: 4, normal: 4 }, sample: true })
    return true
  }

  var EB = {
    LEVELS: LEVELS, GRADE: GRADE, add: add, load: load, loaded: loaded, words: words, lookup: lookup, size: size,
    asVocab: asVocab, question: question, kindOf: kindOf, items: packItems, registerSoal: registerSoal, VERSION: '1.0.0'
  }
  root.EnglishBank = EB
  if (typeof module === 'object' && module.exports) module.exports = EB
  registerSoal()
})(typeof window !== 'undefined' ? window : globalThis)
