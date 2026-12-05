// PRD-58 A4 gate: G3 and G8 get a second, SILENT round kind in the slot that used to be the listen round.
// Pure node (vm), no browser, no server. game.js is not executed: only G8's slot/tap/backspace handlers are cut out of it.
// Run: node tools/test-prd58a-kinds.mjs [--mutate]
//   --mutate  makes kindFor always return 'normal' in this test's copy; law 2 MUST then fail (exit 1)
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MUTATE = process.argv.includes('--mutate')
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
let failed = 0
const line = (ok, msg) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + msg) }

const load = () => {
  const c = { Math, console: { log () {} } }; c.window = c; vm.createContext(c)
  vm.runInContext(rd('games/hub/round-kinds.js'), c)
  if (MUTATE) c.RoundKinds.kindFor = () => 'normal'
  return c
}
const ctx = load(), RK = ctx.RoundKinds
const seeded = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

// ── law 1: the pure helpers ──
const rnd = seeded(58)
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const words = []
for (let n = 0; n < 300; n++) {
  let w = ''; const len = 3 + Math.floor(rnd() * 7)
  for (let i = 0; i < len; i++) w += AZ[Math.floor(rnd() * 26)]
  if (n % 25 === 0) w = w.slice(0, 3) + '-' + w.slice(3)   // KUPU-KUPU style
  words.push(w)
}
let bad8 = [], bad3 = []
for (const w of words) {
  const r = RK.g8Missing(w, rnd)
  const gaps = r.filled.filter(x => x === null).length
  const done = r.filled.map(x => x === null ? r.answer : x).join('')
  const ok = gaps === 1 && r.filled[r.pos] === null && r.tray.length === 4 && new Set(r.tray).size === 4 &&
    r.tray.filter(x => x === r.answer).length === 1 && done === w && r.answer !== '-' && r.filled.length === w.length
  if (!ok) bad8.push(w)
  const g = RK.g3Last(w.replace('-', 'X'), rnd, 3 + (w.length % 4)), w2 = w.replace('-', 'X')
  const gok = g.filled.filter(x => x === null).length === 1 && g.filled[w2.length - 1] === null && g.answer === w2[w2.length - 1] &&
    g.tray.filter(x => x === g.answer).length === 1 && new Set(g.tray).size === g.tray.length && g.filled.map(x => x === null ? g.answer : x).join('') === w2
  if (!gok) bad3.push(w)
}
line(bad8.length === 0, `L1a g8Missing over ${words.length} seeded words: exactly one gap, 4 distinct tray letters with the answer once, answer completes the word${bad8.length ? ' (bad: ' + bad8.slice(0, 5) + ')' : ''}`)
line(bad3.length === 0, `L1b g3Last over ${words.length} seeded words: last letter blanked, tray has the answer once, answer completes the word${bad3.length ? ' (bad: ' + bad3.slice(0, 5) + ')' : ''}`)

// ── law 2: kindFor ──
const LV = ['easy', 'medium', 'hard'], span = (g, lv, listen) => [...new Set([0, 1, 2, 3, 4, 5].map(i => RK.kindFor(g, i, lv, listen)))]
for (const g of ['g8', 'g3']) for (const lv of LV) {
  const s = span(g, lv, false)
  line(s.length >= 2, `L2 ${g} ${lv} canListen=false rounds 0-5: ${s.join(',')}`)
}
for (const g of ['g8', 'g3']) {
  const s = span(g, 'easy', true)
  line(s.includes('listen'), `L2 ${g} easy canListen=true keeps listen: ${s.join(',')}`)
}

// ── law 3: static ──
const rk = rd('games/hub/round-kinds.js')
line(!/speechSynthesis/.test(rk), `L3 speechSynthesis count in round-kinds.js = ${(rk.match(/speechSynthesis/g) || []).length}`)
const gl = rd('game.js').split('\n'), sites = []
gl.forEach((l, i) => { if (/RoundKinds\.kindFor\('g[38]'/.test(l)) sites.push(`game.js:${i + 1}`) })
line(sites.length === 2, `L3 game.js calls RoundKinds.kindFor at the G3 and G8 round sites: ${sites.join(' ')}`)

// ── law 5b: G8's real handlers take the pre-filled state and finish through the normal path ──
const src = rd('game.js')
const fn = n => (src.match(new RegExp('function ' + n + '\\([\\s\\S]*?\\n\\}')) || [])[0]
const code = ['renderG8Slots', 'g8TapLetter', 'g8Backspace'].map(fn)
if (code.some(x => !x)) { console.log('FAIL cannot cut renderG8Slots/g8TapLetter/g8Backspace out of game.js'); process.exit(1) }
const run = (word, tapPick) => {
  const els = {}, el = id => els[id] || (els[id] = { id, innerHTML: '', textContent: '', classList: { add () {}, remove () {}, contains: () => false } })
  const timers = [], reports = [], calls = { next: 0, stars: 0 }
  const c = {
    Math, console, document: { getElementById: el, querySelectorAll: () => [] },
    setTimeout: (f) => { timers.push(f); return 0 }, clearTimeout () {},
    playClick () {}, playWrong () {}, playCorrect () {}, spawnWrongShake () {}, spawnSparkles () {}, addStars () { calls.stars++ },
    nextG8Round () { calls.next++ }, duniaReport: (...a) => reports.push(a),
    g8State: { kind: 'missing', currentWord: word, userInput: [], shuffled: [], round: 1, wrongs: 0, answered: false }
  }
  c.window = c; vm.createContext(c)
  vm.runInContext(rd('games/hub/round-kinds.js'), c)
  vm.runInContext(code.join('\n'), c)
  c.RoundKinds.g8Apply(c.g8State); vm.runInContext('renderG8Slots()', c)
  const st = c.g8State, btn = { classList: { add () {}, contains: () => false } }
  const before = st.currentWord.split('').map((_, i) => (el('g8-slot-' + i).innerHTML || '') ).length
  const slotsHtml = el('g8-slots').innerHTML
  const filledBefore = (slotsHtml.match(/g8-slot filled/g) || []).length
  const answer = word[st.gap], tray = st.missingTray
  const pick = tapPick(answer, tray)
  for (const L of pick) { vm.runInContext(`g8TapLetter(${JSON.stringify(L)},0,{classList:{add(){},contains(){return false}}})`, c); while (timers.length) timers.shift()() }
  vm.runInContext('g8Backspace()', c)
  return { st, calls, reports, filledBefore, n: word.length, answer, tray, slotsAfter: el('g8-slots').innerHTML, before }
}
const right = run('KUPU-KUPU', a => [a])
line(right.filledBefore === right.n - 1 && right.tray.length === 4 && right.st.answered === true && right.st.userInput.join('') === 'KUPU-KUPU' && right.reports.length === 1 && right.reports[0][4] === true && right.calls.stars === 1,
  `L5b G8 missing: ${right.filledBefore}/${right.n} slots pre-filled, one tap of "${right.answer}" completes ${right.st.userInput.join('')}, answered=${right.st.answered}, report ok=${right.reports[0] && right.reports[0][4]}, stars=${right.calls.stars}, backspace after completion keeps it`)
const wrongFirst = run('AYAM', (a, t) => [t.find(x => x !== a), a])
line(wrongFirst.st.answered && wrongFirst.reports.length === 1 && wrongFirst.reports[0][4] === false && wrongFirst.st.wrongs === 1,
  `L5b G8 missing: a wrong tile first is counted (wrongs=${wrongFirst.st.wrongs}), the right tile still completes, report ok=${wrongFirst.reports[0] && wrongFirst.reports[0][4]}`)
const noBack = run('BUKU', () => [])
line(noBack.st.userInput.length === noBack.st.gap && noBack.st.userInput.join('') === 'BUKU'.slice(0, noBack.st.gap) && !/g8Backspace/.test(noBack.slotsAfter),
  `L5b G8 missing: backspace is inert and no slot offers it (userInput=${noBack.st.userInput.join('')}, gap=${noBack.st.gap})`)

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
process.exit(failed ? 1 : 0)
