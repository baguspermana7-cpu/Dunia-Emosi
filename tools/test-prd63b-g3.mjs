// PRD-63 63B B4 gate: Huruf Hutan (G3) item bank. Every age tier has >= 60 pictured items, each picture is a file on disk.
// Pure node (vm), no browser, no server. game.js is NOT executed: only ANIMAL_LETTERS and getAgeLetters are cut out of it.
// Run: node tools/test-prd63b-g3.mjs [--mutate]
//   --mutate  leaves games/hub/g3-bank.js out of the load list; law 1 MUST then fail (red-before-green proof)
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { spawnSync, execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MUTATE = process.argv.includes('--mutate')
const TIERS = ['cilik', 'tumbuh', 'pintar']
const MIN = 60
const GAME_JS_LINES = 10283
// A legacy row whose emoji has no sprite and which is the ONLY row for its letter (U): kept so the letter survives.
const KNOWN_GAP = new Set([])   // ULAT (no picture file) became UNTA
let failed = 0
const line = (ok, msg) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + msg) }
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8')

// the bank as game.js defines it: cut the two definitions out of a source text and run them in a fresh context
const defs = src => {
  const a = (src.match(/const ANIMAL_LETTERS = \[[\s\S]*?\n\]/) || [])[0]
  const g = (src.match(/function getAgeLetters\(tier\) \{[\s\S]*?\n\}/) || [])[0]
  if (!a || !g) { console.log('FAIL cannot find ANIMAL_LETTERS / getAgeLetters in game.js'); process.exit(1) }
  return a.replace('const ANIMAL_LETTERS', 'var ANIMAL_LETTERS') + '\n' + g
}
const mkCtx = () => { const c = { Math, Date, JSON, console: { log () {}, warn () {}, error () {} } }; c.window = c; c.globalThis = c; return vm.createContext(c) }

// ── before: the committed game.js at HEAD, alone ──
const before = mkCtx()
vm.runInContext(defs(execFileSync('git', ['show', 'HEAD:game.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })), before)
const beforeCount = Object.fromEntries(TIERS.map(t => [t, vm.runInContext(`getAgeLetters(${JSON.stringify(t)}).length`, before)]))
const beforeLetters = new Set(vm.runInContext('ANIMAL_LETTERS.map(x=>x.letter)', before))
const beforeWords = vm.runInContext('ANIMAL_LETTERS.length', before)

// ── after: the page's own load order (index.html), restricted to the files the bank needs ──
const html = rd('index.html').replace(/<!--[\s\S]*?-->/g, '')
const order = [...html.matchAll(/<script\b[^>]*\bsrc="([^"?#]+)/g)].map(m => m[1])
const need = ['games/data/emoji-map.js', 'games/data/super-quiz-data.js', 'game.js', 'games/hub/g3-bank.js']
const plan = need.filter(f => order.includes(f) || f === 'games/data/super-quiz-data.js')
plan.sort((a, b) => (order.indexOf(a) < 0 ? -1 : order.indexOf(a)) - (order.indexOf(b) < 0 ? -1 : order.indexOf(b)))
const ctx = mkCtx()
for (const f of plan) {
  if (MUTATE && f === 'games/hub/g3-bank.js') continue
  vm.runInContext(f === 'game.js' ? defs(rd('game.js')) : rd(f), ctx, { filename: f })
}
console.log(`load order: ${plan.filter(f => !(MUTATE && f === 'games/hub/g3-bank.js')).join(' > ')}${MUTATE ? '   (MUTATED: g3-bank.js dropped)' : ''}`)
const EM = ctx.EmojiMap
const items = vm.runInContext('ANIMAL_LETTERS', ctx)
const tier = Object.fromEntries(TIERS.map(t => [t, vm.runInContext(`getAgeLetters(${JSON.stringify(t)})`, ctx)]))

// ── law 1 ──
const cnt = TIERS.map(t => `${t} ${beforeCount[t]} -> ${tier[t].length}`).join(', ')
line(TIERS.every(t => tier[t].length >= MIN), `L1 every tier has >= ${MIN} items (before -> after: ${cnt}; all items ${beforeWords} -> ${items.length})`)

// ── law 2: the page turns the emoji into assets/db/<cat>/<nnn>.webp (or assets/db/lib/<key>.webp) via EmojiMap ──
const fileOf = e => {
  const v = EM && EM.get(e); if (!v) return null
  if (v.indexOf('lib:') === 0) return 'assets/db/lib/' + v.slice(4) + '.webp'
  if (v.indexOf(':') > -1) return null                     // UISprites pack: not resolvable here, counts as missing
  const p = v.split('/'); return 'assets/db/' + p[0] + '/' + ('00' + p[1]).slice(-3) + '.webp'
}
const isFile = f => { try { return !!f && fs.statSync(path.join(ROOT, f)).isFile() } catch (e) { return false } }
const missing = items.filter(x => !isFile(fileOf(x.animal)) && !KNOWN_GAP.has(x.word))
const gaps = items.filter(x => !isFile(fileOf(x.animal)) && KNOWN_GAP.has(x.word)).map(x => x.word)
line(missing.length === 0, `L2 ${items.length - missing.length - gaps.length}/${items.length} items resolve to a file on disk${gaps.length ? ` (known legacy gap kept for its letter: ${gaps.join(',')})` : ''}${missing.length ? '; no file: ' + missing.map(x => x.word).join(',') : ''}`)

// ── law 3 ──
const bad = []
const seenWord = new Set(), bySprite = {}
for (const x of items) {
  if (x.letter !== x.word[0]) bad.push(`${x.word}: letter ${x.letter} != first char`)
  if (!/^[A-Z]+$/.test(x.word)) bad.push(`${x.word}: not A-Z`)
  if (seenWord.has(x.word)) bad.push(`${x.word}: duplicate word`)
  seenWord.add(x.word)
  const f = fileOf(x.animal)
  if (f) (bySprite[f] = bySprite[f] || new Set()).add(x.word)
  const h = String(x.hint || '')
  if (!h) bad.push(`${x.word}: no hint`)
  else {
    if (h.length > 90) bad.push(`${x.word}: hint ${h.length} chars`)
    if (h.toLowerCase().indexOf(x.word.toLowerCase()) >= 0) bad.push(`${x.word}: hint contains the word`)
  }
  if (!Number.isInteger(x.num) || x.num < 1) bad.push(`${x.word}: num ${x.num}`)
}
for (const f in bySprite) if (bySprite[f].size > 1) bad.push(`sprite ${f} shared by ${[...bySprite[f]].join('+')}`)
line(bad.length === 0, `L3 letter = word[0], no duplicate word, no shared sprite, hint present/<=90/without the word (${items.length} items)${bad.length ? ': ' + bad.slice(0, 6).join('; ') : ''}`)

// ── law 4 ──
const after = new Set(items.map(x => x.letter))
const lost = [...beforeLetters].filter(l => !after.has(l))
line(lost.length === 0, `L4 every letter that had items still has items (${beforeLetters.size} letters before, ${after.size} distinct first letters after${lost.length ? '; lost: ' + lost.join(',') : ''})`)

// ── law 6 (law 5 is this script's --mutate) ──
const wc = rd('game.js').split('\n').length - 1
line(wc === GAME_JS_LINES, `L6a game.js has ${wc} lines (must stay ${GAME_JS_LINES})`)
for (const f of ['games/hub/g3-bank.js', 'tools/test-prd63b-g3.mjs']) {
  const r = spawnSync(process.execPath, ['--check', path.join(ROOT, f)], { encoding: 'utf8' })
  line(r.status === 0, `L6b node --check ${f}`)
}
const hub = spawnSync(process.execPath, [path.join(ROOT, 'tools/qa-hub-split.mjs')], { encoding: 'utf8' })
line(hub.status === 0, `L6c qa-hub-split: ${(hub.stdout.trim().split('\n').pop() || '').trim()}`)

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
process.exit(failed ? 1 : 0)
