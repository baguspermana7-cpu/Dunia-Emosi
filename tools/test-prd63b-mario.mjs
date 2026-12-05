// PRD-63 B5: Mario levels 11-20 are remixes. Pure node, no browser.
// Usage: node tools/test-prd63b-mario.mjs [html-path] [baseline-git-ref]
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const FILE = process.argv[2] || 'games/mario-pokemon.html'
const BASE = process.argv[3] || '1d17853e'   // commit before PRD-63 B5

// Extract LEVELS + (if present) remixLevel/levelFor from the page script and run them.
function load(html) {
  const grab = (re) => (html.match(re) || [''])[0]
  const src = [grab(/const TILE = \d+/), grab(/const LEVELS = \[[\s\S]*?\n\]\n/),
    grab(/function remixLevel[\s\S]*?\n}\n/), grab(/const LEVEL_COUNT[^\n]*\n/),
    grab(/function levelFor[\s\S]*?\n}\n/)].join('\n')
  return new Function(src + `
    return { LEVELS, TILE, levelFor: typeof levelFor === 'function' ? levelFor : null }`)()
}
// level n as the page builds it: levelFor when present, else HEAD behaviour (index clamped to 10 maps)
const build = (m, n) => m.levelFor ? m.levelFor(n) : m.LEVELS[Math.min(m.LEVELS.length - 1, n - 1)]
const hash = (o) => createHash('sha1').update(JSON.stringify(o)).digest('hex')
const enemies = (l) => l.goombas.length + l.mushrooms.length

const cur = load(readFileSync(FILE, 'utf8'))
// the page as it was at BASE, kept as a file: CI checks out without history, so `git show` of an old commit fails there
const base = load(readFileSync(new URL(`./fixtures/mario-pokemon.${BASE}.html.txt`, import.meta.url), 'utf8'))
const T = cur.TILE
const results = { a: [], b: [], c: [], d: [], e: [] }
for (let n = 1; n <= 10; n++) {
  if (hash(build(cur, n)) !== hash(base.LEVELS[n - 1])) results.e.push(`L${n} differs from ${BASE}`)
}
for (let n = 11; n <= 20; n++) {
  const L = build(cur, n), O = build(cur, n - 10), W = L.width
  if (hash(L) === hash(O)) results.a.push(`L${n} hash == L${n - 10}`)
  const pts = [...L.coins, ...L.goombas, ...L.mushrooms, ...L.stars, ...L.spikes, ...L.qBlocks]
  const inW = pts.every(p => p[0] >= 0 && p[0] < W) && [...L.platforms, ...L.ground].every(o => o.x >= 0 && o.x + o.len <= W)
    && L.pits.every(p => p[0] >= 0 && p[0] + p[1] <= W)
  if (!(L.spawn && L.goal) || !(L.spawn.x < L.goal.x) || !inW) results.b.push(`L${n} start/goal/bounds bad (inW=${inW})`)
  if (!(enemies(L) > enemies(O) && enemies(L) <= Math.ceil(enemies(O) * 1.5))) results.c.push(`L${n} enemies ${enemies(L)} vs ${enemies(O)}`)
  const sx = L.spawn.x / T, sy = L.spawn.y / T
  const near = [...L.goombas, ...L.mushrooms].filter(p => Math.max(Math.abs(p[0] - sx), Math.abs(p[1] - sy)) <= 4)
  if (near.length) results.d.push(`L${n} ${near.length} enemy within 4 tiles of start`)
}
const label = { a: 'layout differs from n-10', b: 'one start, one goal, start left, in bounds', c: 'enemies > n-10 and <= 1.5x', d: 'no enemy within 4 tiles of start', e: 'levels 1-10 identical to baseline' }
let bad = 0
for (const k of Object.keys(results)) {
  const r = results[k]
  console.log(`${r.length ? 'FAIL' : 'PASS'} (${k}) ${label[k]}${r.length ? ': ' + r.join('; ') : ''}`)
  bad += r.length ? 1 : 0
}
process.exit(bad ? 1 : 0)
