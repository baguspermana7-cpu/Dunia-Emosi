#!/usr/bin/env node
/* PRD-66A gate: the "Rangkai" (compose-from-Indonesian) exercise in the English lesson engine.
 *   node tools/test-prd66a-compose.mjs            laws A1-A6 on the real corpus + engine
 *   node tools/test-prd66a-compose.mjs --mutate   also break built exercises on purpose; each break must be caught
 * A1 every compose exercise can be answered: tiles + pre-placed + typed words hold every answer word
 * A2 no second answer: no distractor equals an answer word, no substitution or other arrangement matches `accept`
 * A3 share: compose >= 25 % of eligible exercises at levels 1-6 and >= 40 % from level 7 (500 sessions/mode/band)
 * A4 the target tier of a level never goes down as the level rises (kecil never above R3); an exercise sits
 *    below its target only when its word count does not fit
 * A5 the prompt carries the Indonesian sentence only: no English text, no audio id
 * A6 the other English tests still pass
 * Exit 1 on any failed law, or on a mutation that is not caught. */
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const ENGINE_PATH = path.join(root, 'games', 'data', 'english-engine.js')
const CORPUS_DIR = path.join(root, 'games', 'data', 'english-corpus')
const require = createRequire(import.meta.url)

function loadEngine (src) {
  const mod = { exports: {} }
  vm.runInNewContext(`(function (module) { ${src}\n})(module)`, { module: mod, Math, Date, Object, Array, String, Number, JSON }, { filename: 'english-engine.js' })
  return mod.exports
}
for (const f of fs.readdirSync(CORPUS_DIR).filter((n) => n.endsWith('.js')).sort()) require(path.join(CORPUS_DIR, f))
const E = loadEngine(fs.readFileSync(ENGINE_PATH, 'utf8'))
const idx = E.indexCorpus({ units: JSON.parse(JSON.stringify(globalThis.EnglishCorpus.units)) })
const MODES = ['kecil', 'sd', 'dewasa']
const DIFFS = ['mudah', 'sedang', 'sulit']

let pass = 0, fail = 0
function law (name, ok, detail) {
  if (ok) { pass++; console.log(`  ok  ${name}${detail ? ' — ' + detail : ''}`) } else { fail++; console.log(`  ✗  ${name}${detail ? ' — ' + detail : ''}`) }
}

const low = (w) => E.stripPunct(String(w)).toLowerCase()
const eligible = (row) => (E.typesFor(row.mode, 'sedang', row) || []).indexOf('compose') >= 0
function bag (words) { const b = {}; for (const w of words) { const k = low(w); b[k] = (b[k] || 0) + 1 } return b }
/* the words the learner has without tapping a tile: the pre-placed first word(s) and the typed key word */
function givenWords (ex) {
  const g = (ex.answer || []).slice(0, ex.fixed || 0)
  if (ex.typeKw) g.push(ex.answer[ex.typeAt])
  return g
}
function tileWords (ex) {
  const need = (ex.answer || []).filter((w, i) => i >= (ex.fixed || 0) && !(ex.typeKw && i === ex.typeAt))
  const left = bag(need), extra = []
  for (const t of ex.tiles || []) { const k = low(t); if (left[k] > 0) left[k]--; else extra.push(t) }
  return { need, extra }
}

/* A1 check: every answer word is reachable */
function checkA1 (ex) {
  if (!Array.isArray(ex.answer) || !ex.answer.length || !Array.isArray(ex.tiles)) return 'no answer/tiles'
  const have = bag((ex.tiles || []).concat(givenWords(ex)))
  for (const [k, n] of Object.entries(bag(ex.answer))) if ((have[k] || 0) < n) return `missing "${k}"`
  return null
}
/* A2 check: no distractor is an answer word; no substitution of a distractor and no other accepted sentence can be
   built from what the learner holds */
function checkA2 (ex) {
  const ans = ex.answer.map(low), ansSet = new Set(ans)
  const { extra } = tileWords(ex)
  for (const d of extra) if (ansSet.has(low(d))) return `distractor "${d}" is an answer word`
  // with every answer word placed, any extra tile equal to an answer word would be a second copy: caught above
  const accept = new Set((ex.accept || []).map((s) => E.normalize(s)))
  const target = E.normalize(ex.answer.join(' '))
  if (!accept.has(target)) return 'answer not in accept'
  for (let i = 0; i < ex.answer.length; i++) {
    for (const d of extra) {
      const alt = ex.answer.slice(); alt[i] = d
      if (accept.has(E.normalize(alt.join(' ')))) return `substituting "${d}" gives an accepted sentence`
    }
  }
  const hold = bag((ex.tiles || []).concat(givenWords(ex)))
  for (const s of accept) {
    if (s === target) continue
    const b = bag(s.split(' ')); let ok = true
    for (const [k, n] of Object.entries(b)) if ((hold[k] || 0) < n) ok = false
    if (ok) return `second accepted sentence "${s}" can be built`
  }
  return null
}

/* ── build every eligible exercise ── */
const built = []
for (const row of idx.rows) {
  if (!eligible(row)) continue
  for (let seed = 1; seed <= 3; seed++) built.push({ row, ex: E.makeExercise(idx, row, 'compose', 'sedang', seed) })
}
const eligibleCount = {}
for (const m of MODES) eligibleCount[m] = idx.rows.filter((r) => r.mode === m && eligible(r)).length
console.log(`compose-eligible rows: ${MODES.map((m) => m + ' ' + eligibleCount[m] + '/' + idx.rows.filter((r) => r.mode === m).length).join(', ')}`)

/* A1 */
{
  const bad = built.map((b) => [b, checkA1(b.ex)]).filter((x) => x[1])
  law('A1 tiles + pre-placed + typed words hold every answer word', built.length > 0 && bad.length === 0,
    `${built.length} exercises checked, ${bad.length} failed${bad.length ? ': ' + bad[0][0].row.en + ' (' + bad[0][1] + ')' : ''}`)
}
/* A2 */
{
  const bad = built.map((b) => [b, checkA2(b.ex)]).filter((x) => x[1])
  const withDistr = built.filter((b) => tileWords(b.ex).extra.length).length
  law('A2 no distractor is an answer word, no second accepted sentence can be built', built.length > 0 && bad.length === 0,
    `${built.length} checked (${withDistr} with distractors), ${bad.length} failed${bad.length ? ': ' + bad[0][0].row.en + ' (' + bad[0][1] + ')' : ''}`)
}
/* A3 — the page's lesson builder: pickSession, then pickType per row with one rnd seeded by the session seed */
{
  const bands = [['1-6', 1, 6, 0.25], ['7-30', 7, 30, 0.40]]
  const out = [], bads = []
  for (const mode of MODES) {
    for (const [name, lo, hi, min] of bands) {
      for (const diff of DIFFS) {
        let n = 0, c = 0
        for (let s = 0; s < 500; s++) {
          const level = lo + (s % (hi - lo + 1)), seed = 1000 + s, rnd = E.rng(seed)
          for (const row of E.pickSession(idx, E.newState(mode, diff), { mode, level, diff, today: 0, seed })) {
            const type = E.pickType(mode, diff, row, rnd)
            if (!type || (E.typesFor(mode, diff, row) || []).indexOf('compose') < 0) continue
            n++; if (type === 'compose') c++
          }
        }
        const share = n ? c / n : 0
        out.push(`${mode}/${diff}/L${name} ${(share * 100).toFixed(1)}%`)
        if (share < min) bads.push(`${mode}/${diff}/L${name} ${(share * 100).toFixed(1)}% < ${min * 100}%`)
      }
    }
  }
  console.log('     shares: ' + out.join(', '))
  law('A3 compose share >= 25 % at levels 1-6 and >= 40 % from level 7, per mode and difficulty', bads.length === 0, bads.join('; ') || '18 cells')
}
/* A4 (1) the level's target tier never goes down as the level rises; kecil stops at R3
      (2) no built exercise sits above its level's target, and one sits below only when its word count does not fit */
{
  const has = typeof E.composeTarget === 'function' && typeof E.composeFits === 'function'
  const bads = [], targets = {}
  for (const mode of MODES) {
    let prev = 0; targets[mode] = []
    for (let l = 1; l <= E.MAX_LEVEL; l++) {
      const t = has ? E.composeTarget(mode, l) : 0
      targets[mode].push(t)
      if (!t) bads.push(`${mode} L${l} has no target tier`)
      if (t < prev) bads.push(`${mode} L${l} target R${t} < R${prev}`)
      if (mode === 'kecil' && t > 3) bads.push(`kecil L${l} target R${t}`)
      prev = Math.max(prev, t)
    }
  }
  for (const m of MODES) console.log(`     target tier ${m}: ${targets[m].join('')}`)
  law('A4.1 target tier never goes down as the level rises; kecil stops at R3', bads.length === 0, bads.slice(0, 3).join('; ') || '90 levels')
  const bad2 = [], below = {}
  for (const { row, ex } of built) {
    const target = has ? E.composeTarget(row.mode, row.level) : 0
    if (!ex.tier || ex.tier > target) { bad2.push(`${row.mode} L${row.level} R${ex.tier} > target R${target}: ${row.en}`); continue }
    if (!E.composeFits(row, ex.tier)) bad2.push(`${row.mode} L${row.level} R${ex.tier} does not fit: ${row.en}`)
    for (let t = ex.tier + 1; t <= target; t++) if (E.composeFits(row, t)) bad2.push(`${row.mode} L${row.level} fell to R${ex.tier} though R${t} fits: ${row.en}`)
    if (ex.tier < target) below[row.mode] = (below[row.mode] || 0) + 1
  }
  law('A4.2 no exercise above its level target; below it only when the word count does not fit', built.length > 0 && bad2.length === 0,
    `${built.length} exercises, below target: ${MODES.map((m) => m + ' ' + (below[m] || 0)).join(', ')}${bad2.length ? '; ' + bad2.length + ' bad: ' + bad2[0] : ''}`)
}
/* A5 */
{
  const bad = built.filter(({ row, ex }) => {
    const p = ex.prompt || {}, s = JSON.stringify(p)
    return !p.id || p.id !== row.id || 'en' in p || 'audio' in p || s.indexOf(row.sid) >= 0 || s.toLowerCase().indexOf(E.normalize(row.en)) >= 0
  })
  law('A5 prompt is the Indonesian sentence only (no English text, no audio id)', built.length > 0 && bad.length === 0,
    `${built.length} prompts, ${bad.length} leak${bad.length ? ': ' + JSON.stringify(bad[0].ex.prompt) : ''}`)
}
/* A6 */
if (!process.argv.includes('--no-a6')) {
  const tests = fs.readdirSync(here).filter((n) => /^test-.*english.*\.mjs$/.test(n)).sort()
  const bads = []
  for (const t of tests) {
    let outp = '', code = 0
    try { outp = execFileSync('node', [path.join(here, t)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { outp = String(e.stdout || ''); code = e.status || 1 }
    const last = outp.trim().split('\n').pop()
    console.log(`     ${t}: ${last}`)
    if (code) bads.push(t)
  }
  law('A6 existing English tests still pass', tests.length > 0 && bads.length === 0, `${tests.length} tests${bads.length ? ', failing: ' + bads.join(', ') : ''}`)
}

/* ── mutations: break copies of built exercises; each law check must catch it ── */
if (process.argv.includes('--mutate')) {
  const sample = built.slice(0, 600)
  const clone = (o) => JSON.parse(JSON.stringify(o))
  const m1 = sample.filter(({ ex }) => {
    const c = clone(ex); const need = tileWords(c).need; if (!need.length) return true
    const k = c.tiles.map(low).indexOf(low(need[0])); c.tiles.splice(k, 1)
    return checkA1(c) !== null
  }).length
  law('mutation: drop one answer tile -> A1 red', sample.length > 0 && m1 === sample.length, `${m1}/${sample.length} caught`)
  const m2 = sample.filter(({ ex }) => {
    const c = clone(ex); c.tiles = c.tiles.concat([c.answer[c.answer.length - 1].toLowerCase()])
    return checkA2(c) !== null
  }).length
  law('mutation: inject an answer word as distractor -> A2 red', sample.length > 0 && m2 === sample.length, `${m2}/${sample.length} caught`)
}

console.log(`test-prd66a-compose: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
