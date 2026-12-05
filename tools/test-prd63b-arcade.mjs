// PRD-63 B3 (E3 G22 Monster Candy, E4 G16 Selamatkan Kereta): both pages draw their questions from SoalArcade.
// Pure node, no browser. Loads the shared stack with new Function and a fake window.
//   L1  10 seeds x 20 questions at mixed levels, per game id (g22, g16) -> >= 100 different questions
//   L2  at level 1 no question is of the hardest tier (field used: q.grade, hardest = 4)
//   L3  each page loads the boot script with the page's own ?v= token and asks SoalArcade first, page list as fallback
// "level" is the child's DuniaMastery tier: the only level-like input SoalArcade.next consumes (it takes no level argument).
// --mutate  ignores the level (tier is forced to 4 for every level): L2 must then FAIL (red run).
// Run: node tools/test-prd63b-arcade.mjs [--mutate]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MUTATE = process.argv.includes('--mutate')
const HARDEST = 4
const FILES = ['emoji-map', 'super-quiz-data', 'question-super-engine', 'kids-questions', 'g23-question-engine', 'soal-engine',
  'soal-gen-matematika', 'dunia-bus', 'learning-log', 'soal-arcade'].map(f => 'games/data/' + f + '.js')
const PAGES = { g22: 'games/monster-candy.html', g16: 'games/selamatkan-kereta.html' }
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
const fails = []

function mem () {
  const m = new Map()
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }
}
// level 1-8 -> tier 1, 9-16 -> 2, 17-24 -> 3, 25+ -> 4 (the selamatkan-kereta getDifficulty bands)
const tierOfLevel = l => (MUTATE ? HARDEST : l <= 8 ? 1 : l <= 16 ? 2 : l <= 24 ? 3 : 4)

function load () {
  const win = { console: { log () {}, warn () {}, error () {} }, localStorage: mem(), sessionStorage: mem(),
    location: { pathname: '/games/x.html' }, CustomEvent: function () {}, dispatchEvent () {}, level: 1 }
  win.window = win; win.globalThis = win; win.self = win
  win.DuniaProfile = { ageTier: () => 'pintar' }            // lifts the age cap so grades 3-4 are reachable
  win.DuniaMastery = { tierNow: () => tierOfLevel(win.level) }
  for (const f of FILES) {
    new Function('window', 'globalThis', 'self', 'localStorage', 'sessionStorage', 'location', 'console',
      read(f) + '\n//# sourceURL=' + f)
      .call(win, win, win, win, win.localStorage, win.sessionStorage, win.location, win.console)
  }
  return win
}
const win = load()
if (!win.SoalArcade) { console.log('FAIL L0 soal-arcade.js did not define SoalArcade'); process.exit(1) }
const SA = win.SoalArcade

const LEVELS = [1, 3, 8, 9, 12, 16, 17, 20, 24, 25, 30]
const seen = {}
for (const g of Object.keys(PAGES)) {
  const ids = new Set()
  for (let s = 1; s <= 10; s++) {
    for (let i = 0; i < 20; i++) {
      win.level = LEVELS[(s + i) % LEVELS.length]
      const q = SA.next(g, { seed: s * 1000 + i, history: false })
      if (q) ids.add(q.id)
    }
  }
  seen[g] = ids.size
}
const minDistinct = Math.min(...Object.values(seen))
const l1 = minDistinct >= 100
console.log(`${l1 ? 'PASS' : 'FAIL'} L1 distinct questions over 10 seeds x 20 at mixed levels: ${JSON.stringify(seen)} (need >= 100)`)
if (!l1) fails.push('L1')

const grades = {}
let hardAtL1 = 0, n1 = 0
for (const g of Object.keys(PAGES)) {
  for (let s = 1; s <= 10; s++) {
    for (let i = 0; i < 20; i++) {
      win.level = 1
      const q = SA.next(g, { seed: s * 1000 + i, history: false })
      if (!q) continue
      n1++; grades[q.grade] = (grades[q.grade] || 0) + 1
      if (q.grade >= HARDEST) hardAtL1++
    }
  }
}
const l2 = n1 >= 100 && hardAtL1 === 0
console.log(`${l2 ? 'PASS' : 'FAIL'} L2 level 1: field q.grade, hardest=${HARDEST}, served ${n1}, hardest-tier ${hardAtL1}, grade histogram ${JSON.stringify(grades)}${MUTATE ? ' [MUTATED: level ignored]' : ''}`)
if (!l2) fails.push('L2')

const problems = []
for (const [g, f] of Object.entries(PAGES)) {
  const h = read(f)
  if (!/<script src="data\/soal-arcade-boot\.js\?v=[^"]+"><\/script>/.test(h)) problems.push(f + ': boot script missing or without ?v=')
  const tok = (/src="data\/speak\.js\?v=([^"]+)"/.exec(h) || [])[1], bt = (/soal-arcade-boot\.js\?v=([^"]+)"/.exec(h) || [])[1]
  if (tok && bt && tok !== bt) problems.push(f + ': boot token ' + bt + ' differs from the page token ' + tok)
  if (!h.includes("SoalArcade.next('" + g + "')")) problems.push(f + ": no SoalArcade.next('" + g + "')")
  if (!/window\.SoalArcade && SoalArcade\.next/.test(h)) problems.push(f + ': no guard for a missing SoalArcade')
  if (!/SoalArcade\.answer\(/.test(h)) problems.push(f + ': answers not reported')
}
const l3 = problems.length === 0
console.log(`${l3 ? 'PASS' : 'FAIL'} L3 both pages load boot (same ?v= token), ask SoalArcade first, keep page list as fallback${problems.length ? ': ' + problems.join('; ') : ''}`)
if (!l3) fails.push('L3')

process.exit(fails.length ? 1 : 0)
