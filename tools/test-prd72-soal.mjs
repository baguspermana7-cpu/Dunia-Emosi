#!/usr/bin/env node
/* PRD-72 P0 + P1 node gate (pure node, < 1 s).
 *   P0b  extendGame: the 'kereta' profile after soal-pack-kereta + kelas1 + kelas1-mat (and without kelas1, as
 *        test-prd58c-math loads it) deep-equals the profile the three defineGame calls made before PRD-72
 *        (tools/fixtures/prd72-kereta-profile.json, recorded from the old code); one defineGame('kereta') in the packs
 *   P0e  extendGame semantics: arrays union, objects merge, inherited values count, contexts merge, undefined id = define
 *   P1c  the answer contract: DuniaBus fills item, skill (<- kind <- topic <- domain), chosen, hintsUsed, ms; old fields kept
 *   P1b  1,000 simulated answers -> stored JSON < 120 kB; 2,500 distinct items -> 2,000 kept, oldest dropped; one write per burst
 *   P1r  report: a planted too-easy, too-hard and ambiguous item are flagged; a clean set flags nothing
 *   P1p  DuniaItemStats.record p95 (node, no throttle; the 4x-CPU browser figure comes from the PRD-72 browser gate, qa-prd72-answers)
 *   node tools/test-prd72-soal.mjs            one PASS/FAIL line per law, exit 1 on any failure
 *   node tools/test-prd72-soal.mjs --mutate   plants a changed weight in the fixture copy and a clean-set ambiguity: must exit 1 */
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MUTATE = process.argv.includes('--mutate')
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
const fails = []
function law (name, ok, detail) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${detail}`); if (!ok) fails.push(name) }
function deepEq (a, b) { try { assert.deepStrictEqual(a, b); return '' } catch (e) { return e.message.split('\n').slice(0, 6).join(' ') } }

// a fake page: window with localStorage + timers we control
function page () {
  const store = new Map(), timers = []
  const W = {
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => { W.writes++; store.set(k, String(v)) }, removeItem: k => store.delete(k) },
    writes: 0, addEventListener () {}, dispatchEvent () {}, CustomEvent: function () {}, console
  }
  W.window = W
  W.setTimeout = (fn) => { timers.push(fn); return timers.length }
  W.clearTimeout = () => {}
  W.runTimers = () => { while (timers.length) timers.shift()() }
  W._store = store
  return W
}
function run (W, files) {
  for (const f of files) new Function('window', 'location', 'setTimeout', 'clearTimeout', 'CustomEvent', rd(f))(W, { pathname: '/games/test.html' }, W.setTimeout, W.clearTimeout, W.CustomEvent)
}

/* ── P0b: the kereta profile ── */
{
  const want = JSON.parse(rd('tools/fixtures/prd72-kereta-profile.json'))
  if (MUTATE) want.full.weights.uang = 26
  const got = {}
  for (const [k, files] of Object.entries({ full: ['soal-pack-kereta.js', 'soal-pack-kelas1.js', 'soal-pack-kelas1-mat.js'], noK1: ['soal-pack-kereta.js', 'soal-pack-kelas1-mat.js'] })) {
    const W = {}
    for (const f of ['asset-index.js', 'soal-engine.js', ...files]) new Function('window', 'location', rd('games/data/' + f))(W, { pathname: '/' })
    got[k] = W.SoalEngine.profile('kereta')
  }
  const d1 = deepEq(got.full, want.full), d2 = deepEq(got.noK1, want.noK1)
  law('P0b kereta profile deep-equal (3 packs)', !d1, d1 || `deep-equal: true (topics ${got.full.topics.join(',')}; weights ${JSON.stringify(got.full.weights)})`)
  law('P0b kereta profile deep-equal (without kelas1)', !d2, d2 || 'deep-equal: true')
  const defs = ['soal-pack-kereta.js', 'soal-pack-kelas1.js', 'soal-pack-kelas1-mat.js'].map(f => (rd('games/data/' + f).match(/defineGame\('kereta'/g) || []).length)
  law('P0b one defineGame(\'kereta\'), the rest extendGame', defs.join() === '1,0,0', `defineGame per file ${defs.join('/')}`)
}

/* ── P0e: extendGame semantics ── */
{
  const W = {}
  new Function('window', 'location', rd('games/data/soal-engine.js'))(W, { pathname: '/' })
  const SE = W.SoalEngine, e = []
  SE.defineGame('t1', { topics: ['a', 'b'], weights: { a: 1, b: 2 } })
  let P = SE.extendGame('t1', { topics: ['b', 'c'], weights: { b: 5, c: 3 }, pictures: 'none', contexts: { gate: { maxWords: 9 } } })
  if (P.topics.join() !== 'a,b,c') e.push('topics ' + P.topics)
  if (JSON.stringify(P.weights) !== '{"a":1,"b":5,"c":3}') e.push('weights ' + JSON.stringify(P.weights))
  if (P.pictures !== 'none') e.push('scalar replace')
  if (P.contexts.gate.maxWords !== 9 || P.contexts.gate.without.join() !== 'letters,listen') e.push('contexts ' + JSON.stringify(P.contexts.gate))
  P = SE.extendGame('t1', { without: ['islam'] })                       // inherited from default ([]) -> union
  if (P.without.join() !== 'islam' || P.topics.join() !== 'a,b,c') e.push('inherited array ' + P.without)
  P = SE.extendGame('t2', { topics: ['x'] })                              // not defined yet -> defined
  if (P.topics.join() !== 'x' || P.id !== 't2') e.push('undefined id')
  const d = SE.profile('default')
  if (d.topics !== null || d.without.length) e.push('default profile touched')
  law('P0e extendGame merges (union, merge, inherit, contexts, define)', !e.length, e.join('; ') || '6 cases')
}

/* ── P1c: the answer contract on the bus ── */
{
  const W = page()
  run(W, ['games/data/dunia-bus.js'])
  const seen = []
  W.DuniaBus.on('answer', ev => seen.push(ev))
  W.DuniaBus.emit('answer', { domain: 'matematika', kind: 'add', item: 'q1', ok: true, tries: 1 })
  W.DuniaBus.emit('answer', { domain: 'bahasa', skill: 'suku', item: 'q2', chosen: 'ba', hintsUsed: 2, ok: false, tries: 2, ms: 900, review: { a: 1 } })
  W.DuniaBus.emit('answer', { domain: 'umum', ok: true, ms: NaN })
  W.DuniaBus.emit('level:start', { level: 1 })
  const e = []
  const [a, b, c] = seen
  if (a.skill !== 'add' || a.chosen !== null || a.hintsUsed !== 0 || a.ms !== null || a.item !== 'q1') e.push('fallbacks ' + JSON.stringify(a))
  if (b.skill !== 'suku' || b.chosen !== 'ba' || b.hintsUsed !== 2 || b.ms !== 900 || !b.review || b.tries !== 2) e.push('kept ' + JSON.stringify(b))
  if (c.skill !== 'umum' || c.item !== '' || c.ms !== null) e.push('domain fallback ' + JSON.stringify(c))
  if (seen.length !== 3) e.push('non-answer events touched')
  law('P1c answer events carry item, skill, chosen, hintsUsed, ms', !e.length, e.join('; ') || '3 events: fallbacks filled, given fields kept')
  // every direct emitter names chosen (games/english/english-page.js is another session's file: the bus fallback covers it)
  const EMIT = ['games/ayo-berhitung.html', 'games/kuis-matematika.html', 'games/mojo-chase-quiz.js', 'games/mojo-learn.js', 'games/tk-quiz.js',
    'games/kereta-quiz.js', 'games/data/soal-arcade.js', 'games/quiz-engine.js']
  const miss = EMIT.filter(f => { const s = rd(f), i = s.search(/(DuniaBus\.emit\('answer'|DuniaAnswer\(\{)/); return i < 0 || !/chosen\s*:/.test(s.slice(i, i + 400)) || !/hintsUsed\s*:/.test(s.slice(i, i + 400)) })
  law('P1c every answer emitter passes chosen + hintsUsed', !miss.length, miss.length ? 'missing in ' + miss.join(', ') : EMIT.length + ' emitters')
}

/* ── P1b: size, LRU, one write per burst ── */
const IS_FILES = ['games/data/dunia-bus.js', 'games/data/item-stats.js']
{
  const W = page()
  run(W, IS_FILES)
  // 1,000 answers over 400 real-looking ids (SoalEngine ids and question texts), wrong picks spread over 3 distractors
  let r = 1
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 1000; i++) {
    const k = Math.floor(rnd() * 400), ok = rnd() < 0.7
    W.DuniaBus.emit('answer', { domain: 'matematika', skill: 'add', item: k % 2 ? 'g23m-' + k : 'Ada ' + k + ' peti di kapal. 2 lagi dimuat. Berapa semuanya?', ok,
      chosen: ok ? String(k) : String(k + 1 + Math.floor(rnd() * 3)), hintsUsed: 0, tries: 1, ms: 1500 + Math.floor(rnd() * 4000) })
  }
  const writesBefore = W.writes
  W.runTimers()
  const raw = W._store.get('dunia-item-stats') || ''
  const bytes = Buffer.byteLength(raw)
  law('P1b 1,000 answers -> item-stats JSON < 120 kB', bytes > 0 && bytes < 120 * 1024, `${bytes} bytes (${(bytes / 1024).toFixed(1)} kB), ${W.DuniaItemStats.size()} items`)
  law('P1b one debounced write per burst', writesBefore === 0 && W.writes === 1, `writes during 1,000 answers ${writesBefore}, after the timer ${W.writes}`)
  for (let i = 0; i < 2500; i++) W.DuniaItemStats.record({ item: 'lru-' + i, ok: true, ms: 1000 })
  W.runTimers()
  const kept = JSON.parse(W._store.get('dunia-item-stats')).items
  law('P1b LRU cap 2,000', kept.length === 2000 && kept[0][0] === 'lru-500' && kept[1999][0] === 'lru-2499' && !W.DuniaItemStats.get('lru-499'),
    `${kept.length} items kept, oldest ${kept[0][0]}, newest ${kept[kept.length - 1][0]}`)
  const W2 = page(); W2._store.set('dunia-item-stats', '{broken'); run(W2, IS_FILES)
  law('P1b broken storage starts empty, never throws', W2.DuniaItemStats.record({ item: 'x', ok: false, chosen: '3' }) === true && W2.DuniaItemStats.size() === 1, 'size ' + W2.DuniaItemStats.size())
}

/* ── P1r: the report ── */
{
  const W = page()
  run(W, IS_FILES)
  const S = W.DuniaItemStats
  const ans = (item, ok, chosen) => S.record({ item, ok, chosen: ok ? 'R' : chosen, ms: 2000 })
  // clean set: 20 items, p between .5 and .9, wrong picks spread evenly over 3 distractors
  for (let k = 0; k < 20; k++) { let w = 0; for (let i = 0; i < 12; i++) { const ok = i < 6 + (k % 5); ans('clean-' + k, ok, 'D' + (ok ? 0 : w++ % 3)) } }
  if (MUTATE) for (let i = 0; i < 6; i++) ans('clean-0', false, 'D0')
  const clean = S.report()
  law('P1r a clean set flags nothing', !clean.tooEasy.length && !clean.tooHard.length && !clean.ambiguous.length,
    `easy ${clean.tooEasy.length}, hard ${clean.tooHard.length}, ambiguous ${clean.ambiguous.length} of ${clean.items}`)
  for (let i = 0; i < 20; i++) ans('plant-easy', true)
  for (let i = 0; i < 10; i++) ans('plant-hard', i < 2, 'D' + (i % 3))
  for (let i = 0; i < 10; i++) ans('plant-ambig', i < 5, i < 9 ? 'D7' : 'D1')
  ans('plant-few', true); ans('plant-few', false, 'D1')                 // n 2: never flagged
  const rep = S.report(), ids = l => l.map(v => v.id).join(',')
  law('P1r planted items flagged, nothing else', ids(rep.tooEasy) === 'plant-easy' && ids(rep.tooHard) === 'plant-hard' && ids(rep.ambiguous) === 'plant-ambig' && rep.ambiguous[0].distractor === 'D7',
    `easy [${ids(rep.tooEasy)}] hard [${ids(rep.tooHard)}] ambiguous [${ids(rep.ambiguous)}] (${rep.ambiguous[0] && rep.ambiguous[0].distractor} ${rep.ambiguous[0] && rep.ambiguous[0].share})`)
  const easyB = S.get('plant-easy').b, hardB = S.get('plant-hard').b
  law('P1r Elo b: the easy item below 0, the hard one above', easyB < 0 && hardB > 0, `b easy ${easyB}, hard ${hardB}`)
  // the author tool reads the same export
  const tmp = path.join(ROOT, 'tools/fixtures/.prd72-item-stats-export.json')
  fs.writeFileSync(tmp, S.export())
  const { execFileSync } = await import('node:child_process')
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools/report-item-stats.mjs'), tmp], { encoding: 'utf8' })
  fs.unlinkSync(tmp)
  law('P1r report-item-stats.mjs prints the three lists', /too easy \(1\):\n {2}plant-easy/.test(out) && /too hard \(1\):\n {2}plant-hard/.test(out) && /ambiguous \(1\):\n {2}plant-ambig/.test(out),
    out.split('\n').filter(l => /^\S/.test(l)).slice(1).join(' | '))
}

/* ── P1p: record cost (node) ── */
{
  const W = page()
  run(W, IS_FILES)
  for (let i = 0; i < 2000; i++) W.DuniaItemStats.record({ item: 'warm-' + i, ok: i % 3 > 0, chosen: '4', ms: 1000 })
  const t = []
  for (let i = 0; i < 2000; i++) { const a = performance.now(); W.DuniaItemStats.record({ item: 'warm-' + (i * 7 % 2000), ok: i % 4 > 0, chosen: String(i % 5), ms: 1200 }); t.push(performance.now() - a) }
  t.sort((x, y) => x - y)
  const p95 = t[Math.floor(t.length * 0.95)]
  law('P1p item-stats record p95 (node) < 0.5 ms', p95 < 0.5, p95.toFixed(4) + ' ms over 2,000 records at the 2,000-item cap')
}

console.log(fails.length ? `FAIL test-prd72-soal: ${fails.length} law(s) failed (${fails.join(', ')})` : 'PASS test-prd72-soal: every law holds')
process.exit(fails.length ? 1 : 0)
