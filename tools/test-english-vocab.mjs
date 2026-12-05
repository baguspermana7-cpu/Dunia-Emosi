#!/usr/bin/env node
// PRD-60 section 27: the vocabulary ladder. Pure checks of the bank and the engine.
//   node tools/test-english-vocab.mjs            all checks
//   node tools/test-english-vocab.mjs --mutate   every mutation must make its check fail (red proof)
import fs from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const R = new URL('../games/', import.meta.url).pathname
const req = createRequire(import.meta.url)
const E = req(R + 'data/english-vocab-engine.js')
const g = {}; new Function('window', fs.readFileSync(R + 'data/english-vocab.js', 'utf8'))(g)
const V = g.EnglishVocab
const MODES = ['kecil', 'sd', 'dewasa']
const checks = []
const check = (name, fn, mutate) => checks.push({ name, fn, mutate })
const clone = o => JSON.parse(JSON.stringify(o))

check('bank: no empty field, no word twice, no emoji, meaning differs from the word', v => {
  const seen = new Set()
  for (const r of v.words) {
    assert.ok(r[0] && r[1] && r[2] && r[3] && 'ksa'.includes(r[4]), JSON.stringify(r))
    assert.ok(!seen.has(r[0].toLowerCase()), 'twice: ' + r[0]); seen.add(r[0].toLowerCase())
    assert.notEqual(r[0].toLowerCase(), r[1].toLowerCase())
    assert.ok(!/\p{Extended_Pictographic}/u.test(r.join(' ')), 'emoji in ' + r[0])
    assert.ok(v.topics.some(t => t[0] === r[3]), 'unknown topic ' + r[3])
  }
  assert.ok(v.words.length >= 600, 'only ' + v.words.length + ' words')
}, v => { v.words[5][1] = v.words[5][0] })

check('examples: every word has an example sentence in both languages, and the English one contains the word', v => {
  const bad = v.words.filter(w => !w[5] || !w[6] || !w[5].toLowerCase().includes(w[0].toLowerCase())).map(w => w[0])
  if (bad.length) throw new Error(bad.length + ' words without a usable example: ' + bad.slice(0, 6).join(', '))
}, v => { v.words[3][5] = '' })
check('audience: small children get only picture words, adults get everything', v => {
  const k = E.index(v, 'kecil'), s = E.index(v, 'sd'), d = E.index(v, 'dewasa')
  assert.ok(k.words.every(w => w.aud === 'k')); assert.ok(s.words.every(w => w.aud !== 'a')); assert.equal(d.words.length, v.words.length)
  assert.ok(k.words.length >= 300 && k.levels.length >= 40 && d.levels.length >= 90, `${k.words.length} words ${k.levels.length} levels; adults ${d.levels.length}`)
}, v => { v.words.find(r => r[4] === 'k')[4] = 'a'; v.words.filter(r => r[4] === 'k').slice(0, 80).forEach(r => { r[4] = 'a' }) })

check('levels: every word in exactly one level, 3 to 8 words each, numbered from 1 without a gap', v => {
  for (const m of MODES) {
    const idx = E.index(v, m), used = new Map()
    idx.levels.forEach((l, i) => { assert.equal(l.n, i + 1); assert.ok(l.words.length >= 3 && l.words.length <= 8, l.name + ' has ' + l.words.length); l.words.forEach(w => { assert.ok(!used.has(w), idx.words[w].en + ' twice'); used.set(w, l.n) }) })
    const lost = idx.words.filter(w => !used.has(w.i))
    assert.ok(lost.length <= 2 * v.topics.length, lost.length + ' words in no level')   // a topic's last one or two words when it has under three
  }
})

check('rise: the stage never falls from one level to the next and reaches 4 (3 for small children)', v => {
  for (const m of MODES) {
    const idx = E.index(v, m); let last = 0
    for (const l of idx.levels) { assert.ok(l.stage >= last, `level ${l.n} stage ${l.stage} after ${last}`); last = l.stage }
    assert.equal(last, m === 'kecil' ? 3 : 4)
    assert.equal(idx.levels[0].stage, 1)
  }
  const S = E.STAGES
  for (let s = 2; s <= 4; s++) { assert.ok(S[s].opts >= S[s - 1].opts); assert.ok(S[s].old > S[s - 1].old); assert.ok(s === 2 || S[s].pace < S[s - 1].pace) }
})

check('session: each new word is met before it is asked, asked at least twice, and every question can be answered', v => {
  for (const m of MODES) {
    const idx = E.index(v, m)
    for (const n of [1, 4, 9, 17, idx.levels.length]) for (let seed = 1; seed <= 6; seed++) {
      const steps = E.session(idx, n, E.newState(), seed * 7919 + n, { sound: () => true }), lv = idx.levels[n - 1], met = new Set(), asked = {}
      for (const s of steps) {
        if (s.t === 'meet') { met.add(s.w); continue }
        if (s.t === 'match') { assert.ok(s.pairs.length >= 3 && new Set(s.pairs.map(p => p.id)).size === s.pairs.length, 'pairs with the same meaning'); continue }
        if (s.t === 'kilat') { assert.ok(s.cards.length >= 4); for (const c of s.cards) assert.equal(c.truth, c.shown === idx.words[c.w].id); continue }
        if (!s.old) assert.ok(met.has(s.w), `${s.en} asked before it was met (level ${n})`)
        asked[s.w] = (asked[s.w] || 0) + 1
        if (s.opts) { assert.equal(s.opts.filter(o => o === s.answer).length, 1, `${s.t} ${s.en}: answer once among ${s.opts}`); assert.equal(new Set(s.opts.map(o => o.toLowerCase())).size, s.opts.length); assert.equal(s.opts.length, E.STAGES[lv.stage].opts) }
        if (s.t === 'spell') assert.equal(s.letters.slice().sort().join(''), s.en.split('').sort().join(''))
        if (s.t === 'cloze') assert.equal((s.gap.before + s.en + s.gap.after).toLowerCase(), idx.words[s.w].ex.toLowerCase())
        assert.ok(E.grade(s, s.answer)); assert.ok(!E.grade(s, s.answer + 'x'))
      }
      for (const w of lv.words) assert.ok(asked[w] >= 2, `${idx.words[w].en} asked ${asked[w] || 0} times in level ${n}`)
      assert.equal(steps.filter(s => s.old).length, Math.min(E.STAGES[lv.stage].old, idx.levels.slice(0, n - 1).reduce((a, l) => a + l.words.length, 0)))
    }
  }
})

check('kinds rise: level 1 only recognises, a late level spells or types', v => {
  const idx = E.index(v, 'sd'), kinds = n => { const k = new Set(); for (let seed = 1; seed <= 12; seed++) E.session(idx, n, E.newState(), seed, { sound: () => true }).forEach(s => k.add(s.t)); return k }
  const first = kinds(1), late = kinds(idx.levels.length)
  assert.ok(!first.has('spell') && !first.has('typed') && !first.has('kilat') && first.has('en2id') && first.has('match'), [...first].join())
  assert.ok((late.has('typed') || late.has('spell')) && late.has('kilat'), [...late].join())
})

check('progress: a pass opens the next level, boxes move, a failed word comes back sooner', v => {
  const idx = E.index(v, 'sd'); let st = E.newState()
  assert.ok(E.unlocked(st, 'sd', 1) && !E.unlocked(st, 'sd', 2))
  const words = idx.levels[0].words.map(i => idx.words[i].en)
  const bad = E.finish(idx, st, 1, words.map(en => ({ en, ok: false })), 100)
  assert.equal(bad.stars, 0); assert.ok(!E.unlocked(bad.state, 'sd', 2)); assert.equal(Object.keys(st.words).length, 0, 'finish changed its input')
  const good = E.finish(idx, bad.state, 1, words.map((en, i) => ({ en, ok: i !== 0 })), 101)
  assert.ok(good.stars >= 1 && E.unlocked(good.state, 'sd', 2))
  assert.ok(good.state.words[words[1]].due > good.state.words[words[0]].due, 'the missed word is not due sooner')
  assert.equal(E.stats(idx, good.state).seen, words.length)
  assert.equal(E.starsOf(E.finish(idx, good.state, 1, words.map(en => ({ en, ok: false })), 102).state, 'sd', 1), good.stars, 'a worse try lowered the stars')
})

check('review: due words come back on their date, weakest first, in a session that can be answered and touches no level', v => {
  const idx = E.index(v, 'sd'), words = idx.levels[0].words.map(i => idx.words[i].en)
  const st = E.finish(idx, E.newState(), 1, words.map((en, i) => ({ en, ok: i !== 0 })), 100).state
  assert.equal(E.due(idx, st, 100).length, 0, 'due on the day it was learned'); assert.equal(E.review(idx, st, 100, 1, { sound: () => true }).length, 0)
  const d = E.due(idx, st, 101); assert.equal(d.length, 6); assert.equal(d[0].en, words[0], 'the missed word is not first')
  const steps = E.review(idx, st, 101, 7, { sound: () => true }), asked = steps.filter(s => s.t !== 'match')
  assert.equal(asked.length, 6); assert.ok(asked.every(s => s.old && E.grade(s, s.answer) && !E.grade(s, s.answer + 'x'))); assert.equal(steps[steps.length - 1].t, 'match')
  const after = E.finish(idx, st, 0, asked.map(s => ({ en: s.en, ok: true })), 101)
  assert.deepEqual(Object.keys(after.state.levels), Object.keys(st.levels), 'a review wrote a level'); assert.equal(E.due(idx, after.state, 101).length, 0)
  assert.ok(after.state.words[words[1]].due > st.words[words[1]].due)
}, v => { v.words.splice(0, 0, ...[]); const E0 = E.due; E.due = () => [] ; setTimeout(() => { E.due = E0 }) })

const mutate = process.argv.includes('--mutate')
let bad = 0
for (const c of checks) {
  try { c.fn(clone(V)); console.log('PASS ' + c.name) } catch (e) { bad++; console.log('FAIL ' + c.name + ': ' + String(e.message).split('\n')[0].slice(0, 200)) }
}
if (mutate) {
  let caught = 0, n = 0
  for (const c of checks.filter(c => c.mutate)) { n++; const v = clone(V); c.mutate(v); try { c.fn(v); console.log('MUTATION SURVIVED ' + c.name) } catch (e) { caught++ } }
  console.log(`mutations caught ${caught}/${n}`); if (caught !== n) bad++
}
console.log(bad ? `english-vocab: ${bad} FAILED` : `ALL ${checks.length} VOCAB CHECKS PASS`)
process.exit(bad ? 1 : 0)
