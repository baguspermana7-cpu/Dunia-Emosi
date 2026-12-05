#!/usr/bin/env node
// test-prd63d-review — PRD-63 63D D3: wrong letters and words enter the review queue (games/data/review-queue.js).
// Pure node: the module runs through `new Function` against a fake window + fake localStorage; "today" moves with
// window.__reviewOffsetDays (the module's own test seam). No browser, no server.
//   L1 wrong letter -> one 'huruf' item; wrong word -> one 'kata' item; "dengar KUCING" stores KUCING; digits / >12 chars ignored
//   L2 day 0 wrong -> nextItem('kata') null on day 0, the item on day 1; right -> +3, right -> +7, right -> gone
//   L3 arithmetic unchanged: same events against the last version without nextItem -> identical items() and next()
//   L4 MAX 60 holds with mixed items
//   L5 --mutate: the "dengar " strip removed from the module copy -> L1 must FAIL (exit 1)
//   L6 game.js still 10283 lines and `node --check` passes
// Usage: node tools/test-prd63d-review.mjs [--mutate]
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FILE = 'games/data/review-queue.js'
const SRC = fs.readFileSync(path.join(ROOT, FILE), 'utf8')
const MUTATE = process.argv.includes('--mutate')
const STRIP = "ev.item.replace(/^dengar\\s+/i, '')"
const MUTANT = SRC.replace(STRIP, 'ev.item')
if (MUTANT === SRC) { console.log('FAIL setup: the dengar strip text was not found, the mutation would be inert'); process.exit(1) }

let failed = 0
const check = (c, m) => { if (!c) failed++; console.log((c ? 'PASS ' : 'FAIL ') + m) }

// a fresh module instance: own storage, own pacing counters, own day offset
function load (src) {
  const store = {}
  const win = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) } }, __reviewOffsetDays: 0 }
  new Function('window', 'localStorage', src)(win, win.localStorage)
  return { R: win.DuniaReview, day: n => { win.__reviewOffsetDays = n } }
}
const ans = (item, ok, o = {}) => ({ game: 'g8', domain: 'bahasa', skill: 'susun', item, ok, ...o })

// ---- L1
function law1 (src, label) {
  const { R } = load(src)
  R.record(ans('B', false)); R.record(ans('B', false))
  const a = Object.values(R.items())
  let ok = a.length === 1 && a[0].k === 'huruf' && a[0].item === 'B' && a[0].d === 'bahasa' && a[0].step === 0
  R.record(ans('kucing', false))
  const kata = Object.values(R.items()).filter(i => i.k === 'kata')
  ok = ok && kata.length === 1 && kata[0].item === 'KUCING'
  R.record(ans('dengar KUCING', false))
  R.record(ans('dengar sapi', false, { skill: 'susun' }))
  const ids = Object.keys(R.items()).sort()
  ok = ok && JSON.stringify(ids) === JSON.stringify(['bahasa:huruf:B', 'bahasa:kata:KUCING', 'bahasa:kata:SAPI'])
  const before = JSON.stringify(R.items())
  for (const bad of ['A1', '3+4', 'ABCDEFGHIJKLM', 'B b', '', '   ', 'dengar ', 'dengar 12', null, 7]) R.record(ans(bad, false))
  R.record({ game: 'g3', domain: 'umum', skill: 'x', item: 'KUCING2', ok: false }); R.record(ans('ZEBRA', true))
  ok = ok && JSON.stringify(R.items()) === before
  R.record(ans('ABCDEFGHIJKL', false))   // exactly 12 letters is allowed
  ok = ok && !!R.items()['bahasa:kata:ABCDEFGHIJKL']
  check(ok, `L1 wrong letter -> huruf, wrong word -> kata, "dengar X" stores X, digits/>12/space ignored ${label}`)
  return ok
}
if (MUTATE) {
  law1(MUTANT, '(MUTANT: dengar strip removed)')
  console.log(failed ? 'mutation caught: L1 fails as it must' : 'MUTATION NOT CAUGHT')
  process.exit(failed ? 1 : 2)
}
law1(SRC, '')

// ---- L2
{
  const { R, day } = load(SRC)
  day(0); const T0 = R._today(); R.record(ans('KUCING', false))
  check(R.nextItem('kata') === null, 'L2 day 0: nextItem(kata) null, not due yet')
  check(R.nextItem('huruf') === null, 'L2 day 0: nextItem(huruf) null, no such item')
  day(1)
  const it = R.nextItem('kata')
  check(!!it && it.item === 'KUCING' && it.k === 'kata', 'L2 day 1: nextItem(kata) returns KUCING')
  check(R.nextItem('kata') === null, 'L2 same day: never twice (also paced)')
  R.record(ans('KUCING', true))
  let x = R.items()['bahasa:kata:KUCING']
  check(x && x.step === 1 && x.due === T0 + 1 + 3, 'L2 right once: step 1, due day 4 (+3)')
  day(4); R.record(ans('dengar KUCING', true))
  x = R.items()['bahasa:kata:KUCING']
  check(x && x.step === 2 && x.due === T0 + 4 + 7, 'L2 right twice: step 2, due day 11 (+7)')
  day(11); R.record(ans('KUCING', true))
  check(!R.items()['bahasa:kata:KUCING'], 'L2 right three times: item leaves the queue')
  // wrong on a queued item goes back to tomorrow
  day(20); R.record(ans('API', false)); day(22); R.record(ans('API', true)); R.record(ans('API', false))
  x = R.items()['bahasa:kata:API']
  check(x && x.step === 0 && x.due === T0 + 23, 'L2 wrong on a queued item: back to tomorrow')
  // pacing: after one is shown, two questions pass before the next
  const p = load(SRC); p.R.record(ans('A', false)); p.R.record(ans('B', false)); p.R.record(ans('C', false)); p.day(1)
  const seq = [1, 2, 3, 4].map(() => p.R.nextItem('huruf'))
  check(!!seq[0] && seq[1] === null && seq[2] === null && !!seq[3], 'L2 pacing: one in every three questions')
  // fits: a refusing or throwing fits never uses the item up
  const f = load(SRC); f.R.record(ans('X', false)); f.day(1)
  check(f.R.nextItem('huruf', () => false) === null && f.R.nextItem('huruf', () => { throw new Error('boom') }) === null, 'L2 fits false / throwing -> null, no crash')
  check(f.R.nextItem('huruf', i => i.item === 'X').item === 'X', 'L2 the refused item was not used up')
  // next('bahasa', fits) also sees it, and a math-style fits that dereferences op does not take it
  const g = load(SRC); g.R.record(ans('ZOO', false)); g.day(1)
  check(g.R.next('bahasa', x => x.op.length > 0) === null, 'L2 math-style fits throws on a word item -> treated as false')
  check(g.R.next('bahasa').item === 'ZOO', 'L2 next(bahasa) returns the word item')
}

// ---- L3
function gitOld () {
  const log = execFileSync('git', ['log', '--format=%H', '--', FILE], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
  for (const h of log) {
    const s = execFileSync('git', ['show', `${h}:${FILE}`], { cwd: ROOT, encoding: 'utf8' })
    if (!s.includes('nextItem')) return { h, s }
  }
  return null
}
{
  const old = gitOld()
  check(!!old, `L3 found the arithmetic-only version in git (${old ? old.h.slice(0, 8) : 'none'})`)
  if (old) {
    const run = src => {
      const { R, day } = load(src), trace = []
      const ev = (a, b, op, ok, dom) => ({ game: 'k', domain: dom || 'matematika', item: a + op + b, ok, review: { a, b, op } })
      const evs = [
        [0, ev(3, 4, '+', false)], [0, ev(9, 2, '-', false)], [0, ev(3, 4, '+', true)], [1, ev(3, 4, '+', true)], [1, ev(5, 5, '+', true)],
        [1, ev(2, 3, '*', false)], [4, ev(3, 4, '+', true)], [4, ev(9, 2, '-', false)], [5, ev(1, 1, '+', true)], [5, { domain: 'matematika', ok: false }],
        [5, { review: { a: 1, b: 2 }, ok: false }], [6, ev(7, 1, '+', false, 'umum')], [11, ev(3, 4, '+', true)]
      ]
      for (let i = 0; i < 70; i++) evs.push([2 + (i % 5), ev(10 + i, i % 7 + 1, '+', false)])
      for (const [d, e] of evs) {
        day(d); R.record(e)
        trace.push(JSON.stringify(R.items()))
        trace.push(JSON.stringify(R.next('matematika', x => x.op === '+')) + JSON.stringify(R.due('matematika')) + JSON.stringify(R.next('umum')))
      }
      return trace
    }
    const a = run(old.s), b = run(SRC)
    check(a.length === b.length && a.every((v, i) => v === b[i]), `L3 arithmetic: items()/next()/due() identical over ${a.length / 2} events (old ${old.h.slice(0, 8)})`)
  }
}

// ---- L4
{
  const { R } = load(SRC)
  for (let i = 0; i < 45; i++) R.record({ game: 'k', domain: 'matematika', item: 'm', ok: false, review: { a: 20 + i, b: 1, op: '+' } })
  for (let i = 0; i < 45; i++) R.record(ans(String.fromCharCode(65 + (i % 26)) + 'ABCDEFGHIJ'.slice(0, i % 10), false))
  const n = Object.keys(R.items()).length
  check(n === 60, `L4 mixed items capped at MAX 60 (got ${n})`)
}

// ---- L5 (self-check of the mutation gate)
{
  const before = failed
  const out = console.log; console.log = () => {}
  const ok = law1(MUTANT, '')
  console.log = out
  failed = before
  check(ok === false, 'L5 mutant (dengar strip removed) makes L1 fail: the check can fail (run with --mutate for exit 1)')
}

// ---- L6
{
  const lines = fs.readFileSync(path.join(ROOT, 'game.js'), 'utf8').split('\n').length - 1
  check(lines === 10283, `L6 game.js has ${lines} lines (ceiling 10283)`)
  let syn = true
  try { execFileSync('node', ['--check', path.join(ROOT, 'game.js')], { stdio: 'pipe' }) } catch (e) { syn = false }
  check(syn, 'L6 node --check game.js')
}
console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
process.exit(failed ? 1 : 0)
