#!/usr/bin/env node
// PRD-63 63D D2: DuniaMastery.startLevel — G3 G7 G8 G9 G11 start from the mastery tier after 10 answers, one step at most.
// Usage: node tools/test-prd63d-mastery-start.mjs [--mutate]   (--mutate drops the one-step limit; law 2 must then fail)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MUTATE = process.argv.includes('--mutate')
let failed = 0
const law = (name, c, detail = '') => { if (!c) failed++; console.log(`${c ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`) }

let src = fs.readFileSync(path.join(ROOT, 'games/data/mastery.js'), 'utf8')
if (MUTATE) {
  const limit = 'var lo = Math.max(0, ci - 1), hi = Math.min(2, ci + 1)'
  if (!src.includes(limit)) { console.log('FAIL mutate: one-step limit line not found'); process.exit(1) }
  src = src.replace(limit, 'var lo = 0, hi = 2')
}
const store = {}
const localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } }
const win = { localStorage }
new Function('window', 'localStorage', 'sessionStorage', src)(win, localStorage, localStorage)
const M = win.DuniaMastery
const seedDom = (score, n) => { store['dunia-mastery'] = JSON.stringify({ v: 1, d: { bahasa: [score, n] } }) }
const TIER_SCORE = { 1: 10, 2: 50, 3: 70, 4: 90 }
const LEVELS = ['easy', 'medium', 'hard']

// Law 1: fewer than 10 answers -> chosen level, every tier
{
  let bad = 0, cells = 0
  for (const n of [0, 1, 9]) for (const t of [1, 2, 3, 4]) for (const c of LEVELS) { seedDom(TIER_SCORE[t], n); cells++; if (M.startLevel('bahasa', c) !== c) bad++ }
  law('L1 count < 10 returns the chosen level', bad === 0, `${cells - bad}/${cells} cells; unknown domain count=${M.count('zzz')}`)
}

// Law 2: count >= 10 -> hand-written table, one step at most
const EXPECT = {
  easy:   { 1: 'easy',   2: 'medium', 3: 'medium', 4: 'medium' },
  medium: { 1: 'easy',   2: 'medium', 3: 'hard',   4: 'hard' },
  hard:   { 1: 'medium', 2: 'medium', 3: 'hard',   4: 'hard' }
}
{
  const diffs = []; let far = 0
  for (const c of LEVELS) for (const t of [1, 2, 3, 4]) {
    seedDom(TIER_SCORE[t], 10)
    const got = M.startLevel('bahasa', c)
    if (got !== EXPECT[c][t]) diffs.push(`${c}/t${t}=${got}`)
    if (Math.abs(LEVELS.indexOf(got) - LEVELS.indexOf(c)) > 1) far++
  }
  law('L2 count >= 10: 3x4 table equals the hand table, none > 1 step', diffs.length === 0 && far === 0, diffs.length || far ? `mismatch ${diffs.join(' ')}; too far ${far}` : '12/12 cells')
}

// Law 3: no storage writes
{
  seedDom(90, 25)
  const before = JSON.stringify(store)
  for (const c of LEVELS) M.startLevel('bahasa', c)
  M.count('bahasa')
  law('L3 startLevel writes nothing', JSON.stringify(store) === before)
}

// Law 5: five init sites call startLevel(
{
  const sites = []
  for (const f of ['game.js', 'games/hub/g11-kuis-sains.js']) {
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((l, i) => { if (l.includes('startLevel(')) sites.push(`${f}:${i + 1}`) })
  }
  law('L5 startLevel( at five init sites', sites.length === 5 && sites.filter(s => s.startsWith('game.js')).length === 4, sites.join(' '))
}

if (MUTATE) console.log(failed ? 'mutation caught (exit 1 expected)' : 'MUTATION SURVIVED')
process.exit(failed ? 1 : 0)
