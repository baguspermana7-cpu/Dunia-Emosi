#!/usr/bin/env node
// PRD-60 section 25: the picture beside a question is built from its sentence. Pure checks of the plan.
//   node tools/test-english-art.mjs
import fs from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const R = new URL('../games/', import.meta.url).pathname
const A = createRequire(import.meta.url)(R + 'english/english-art.js')
const w = { EnglishCorpus: { units: {} } }; w.window = w
for (const f of fs.readdirSync(R + 'data/english-corpus/')) new Function('window', 'globalThis', fs.readFileSync(R + 'data/english-corpus/' + f, 'utf8'))(w, w)
new Function('window', fs.readFileSync(R + 'data/english-pics.js', 'utf8'))(w)
const P = w.EnglishPics, plan = s => A.plan(s, P), kinds = s => plan(s).map(a => a.t).join(' ')
let n = 0
const law = (name, fn) => { fn(); n++; console.log('PASS ' + name) }

law('clock shows the time said', () => {
  for (const [s, h, m] of [['I clean my room at half past four.', 4, 30], ['Dad walks to school at a quarter to nine.', 8, 45], ['They go to bed at nine o\'clock.', 9, 0], ['I eat breakfast at a quarter past eight.', 8, 15], ['It is a quarter to one.', 12, 45]]) {
    const c = plan(s).find(a => a.t === 'clock'); assert.ok(c, s); assert.deepEqual([c.h, c.m], [h, m], s)
    const html = A.html([c]); assert.ok(html.includes('--to:' + ((h % 12) * 30 + m * 0.5) + 'deg') && html.includes('--to:' + m * 6 + 'deg'), 'hands of ' + s)
  }
})
law('a number in front repeats the picture that many times, without a second picture of the numeral', () => {
  const p = plan('I see six oranges.'); assert.equal(p.length, 1); assert.equal(p[0].n, 6)
  assert.equal((A.html(p).match(/<img/g) || []).length, 6)
  assert.equal(plan('I see seven brown chairs.').find(a => /chair/.test(a.src)).n, 7)
})
law('orange the fruit and orange the colour are different pictures', () => {
  const fruit = plan('Do you want an orange or an apple?')[0].src, colour = plan('My rabbit is orange.').find(a => a.t === 'pic' && /orange/.test(a.src)).src
  assert.match(fruit, /food\/orange\.webp$/); assert.notEqual(fruit, colour); assert.ok(fs.existsSync(new URL('../' + fruit, import.meta.url)))
})
law('weather, time of day, day, feeling, person, colour and greeting each get their own actor (words without a photo)', () => {
  const bare = s => A.plan(s, {})
  assert.deepEqual(bare('It will be stormy tomorrow.').map(a => a.v), ['storm', 'Besok'])
  assert.deepEqual(bare('Good evening, Sari.').map(a => a.t + ' ' + a.v), ['sky evening'])
  assert.deepEqual(bare('My cousin is nervous.').map(a => a.v), ['sepupu', 'wavy'])
  assert.deepEqual(bare('Hello, neighbor!').map(a => a.t), ['wave', 'person'])
  assert.deepEqual(bare('The board is green.').map(a => a.t), ['colour'])
  assert.deepEqual(plan('It will be stormy tomorrow.').map(a => a.t), ['pic', 'day'])   // a word with a photo uses the photo
})
law('no actor prints an English word of its sentence (a picture never spells the answer)', () => {
  let checked = 0
  for (const u of Object.values(w.EnglishCorpus.units)) for (const m of Object.values(u)) for (const r of m.slice(0, 40)) {
    const text = A.html(plan(r[0])).replace(/<[^>]+>/g, ' ').toLowerCase().split(/[^a-z]+/).filter(x => x.length > 2), words = new Set(A.words(r[0]))
    for (const t of text) assert.ok(!words.has(t) || t === 'ipar', `"${t}" printed for "${r[0]}"`)
    checked++
  }
  assert.ok(checked > 1500)
})
law('most sentences get a picture of their own; with the key word alone (the old rule) it was under half', () => {
  let all = 0, got = 0, old = 0
  for (const u of Object.values(w.EnglishCorpus.units)) for (const m of Object.values(u)) for (const r of m) { all++; if (plan(r[0]).length) got++; if (P[String(r[3]).toLowerCase()]) old++ }
  assert.ok(old / all < 0.5, 'old rule ' + old / all)   // red: the old rule fails the bar below
  assert.ok(got / all >= 0.84, 'coverage ' + got / all)
  console.log(`     ${got} of ${all} sentences (${(100 * got / all).toFixed(1)} %); key-word rule alone ${(100 * old / all).toFixed(1)} %`)
})
console.log(`ALL ${n} ART CHECKS PASS`)
