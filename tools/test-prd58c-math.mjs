#!/usr/bin/env node
/* PRD-63 63C gate: grade-1 shapes (C3), money (C4) and measurement (C5) in the Kereta quiz.
 * Pure node: asset-index.js, soal-engine.js, soal-pack-kereta.js and soal-pack-kelas1-mat.js are run with `new Function`
 * against a fake window. Every table below is written here, independently of the pack: the pack is checked against it.
 *   node tools/test-prd58c-math.mjs            one PASS/FAIL line per law, exit 1 on any failure
 *   node tools/test-prd58c-math.mjs --mutate   corrupts one C4 answer (+100) in memory: must exit 1 (red-first proof) */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MUTATE = process.argv.includes('--mutate')

const W = {}
for (const f of ['games/data/asset-index.js', 'games/data/soal-engine.js', 'games/data/soal-pack-kereta.js', 'games/data/soal-pack-kelas1-mat.js']) {
  new Function('window', 'location', fs.readFileSync(path.join(ROOT, f), 'utf8'))(W, { pathname: '/' })
}
const SE = W.SoalEngine, AI = W.AssetIndex
const all = [].concat(...['sinyal', 'loket', 'muat'].map(p => W.KeretaQuestions.items[p])).filter(q => String(q.id).startsWith('k1m-'))
const kind = k => all.filter(q => q.kind.startsWith(k))

if (MUTATE) {
  const q = kind('uang-')[0]
  const total = q.coins.reduce((s, c) => s + c, 0)
  q.answer = 'Rp' + String(total + 100).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  console.log('MUTATE: first C4 item answer is now ' + q.answer + ' (true total ' + total + ')')
}

const fails = []
function law (name, errors, detail) {
  const bad = errors.length
  console.log((bad ? 'FAIL' : 'PASS') + '  ' + name + (detail ? '  [' + detail + ']' : '') + (bad ? '  -> ' + errors.slice(0, 4).join(' | ') + (bad > 4 ? ' (+' + (bad - 4) + ' more)' : '') : ''))
  if (bad) fails.push(name)
}
const exists = key => { const p = AI.path(key); return !!p && fs.existsSync(path.join(ROOT, p.replace(/^\//, ''))) }
const distinct = (items, f) => new Set(items.map(f)).size
const dkey = q => [q.prompt, q.pic || '', q.shape || '', q.picA || '', q.picB || '', JSON.stringify(q.coins || ''), JSON.stringify(q.choicePics ? Object.keys(q.choicePics).sort().map(k => k + '=' + q.choicePics[k]) : ''), q.answer].join('|')

/* ── tables, independent of the pack ─────────────────────────────────────────────────────────────── */
const SIDES = { segitiga: 3, persegi: 4, 'persegi-panjang': 4, 'segi lima': 5, 'segi enam': 6, 'belah ketupat': 4 }   // lingkaran: no sides
const CORNERS = { lingkaran: 0, segitiga: 3, persegi: 4, 'persegi-panjang': 4, 'segi lima': 5, 'segi enam': 6, 'belah ketupat': 4 }
const E = 'mojo-chase/edu/'
const SPRITE_SHAPE = {
  [E + 'blue-circle']: 'lingkaran', [E + 'red-circle']: 'lingkaran', [E + 'yellow-circle']: 'lingkaran',
  [E + 'blue-square']: 'persegi', [E + 'red-square']: 'persegi', [E + 'yellow-square']: 'persegi',
  [E + 'blue-triangle']: 'segitiga', [E + 'red-triangle']: 'segitiga', [E + 'yellow-triangle']: 'segitiga',
  [E + 'blue-rectangle']: 'persegi-panjang', [E + 'orange-hexagon']: 'segi enam', [E + 'green-diamond']: 'belah ketupat'
}
const OBJECT_SHAPE = {
  'real/toys/soccer-ball': 'lingkaran', 'real/toys/basketball': 'lingkaran', 'toys/beach-ball': 'lingkaran', 'real/things/wall-clock': 'lingkaran',
  'mojo-chase/items/coin': 'lingkaran', 'game/coin-star': 'lingkaran', 'real/indonesia/bola-takraw': 'lingkaran',
  'real/things/tablet': 'persegi-panjang', 'real/things/smartphone': 'persegi-panjang', 'real/things/envelope': 'persegi-panjang',
  'real/things/tv-remote': 'persegi-panjang', 'real/school/dictionary': 'persegi-panjang',
  'mojo-prop/sign-yield': 'segitiga', 'mojo-chase/signs/warning': 'segitiga'
}
const RANK = {
  berat: { 'animals/bee': 1, 'animals/ladybug': 1, 'animals/butterfly': 1, 'animals/snail': 1, 'animals/frog': 2, 'animals/clownfish': 2, 'animals/duckling': 2,
    'animals/cat': 3, 'animals/rabbit': 3, 'animals/chicken': 3, 'animals/owl': 3, 'animals/monkey': 3, 'animals/golden-retriever': 4,
    'animals/pig': 5, 'animals/panda': 5, 'animals/lion': 5, 'animals/cow': 6, 'animals/zebra': 6, 'animals/elephant': 7 },
  tinggi: { 'animals/bee': 1, 'animals/ladybug': 1, 'animals/butterfly': 1, 'animals/snail': 1, 'animals/frog': 1,
    'animals/duckling': 2, 'animals/rabbit': 2, 'animals/cat': 2, 'animals/chicken': 2, 'animals/owl': 2,
    'animals/golden-retriever': 3, 'animals/pig': 3, 'real/things/table': 3, 'animals/cow': 4, 'animals/zebra': 4, 'real/things/step-ladder': 4,
    'animals/elephant': 5, 'animals/giraffe': 6, 'park/tree': 6 },
  panjang: { 'real/things/spoon': 1, 'real/things/toothbrush': 1, 'real/things/broom': 2, 'vehicles/bicycle': 3, 'vehicles/motorcycle': 3, 'vehicles/car-red': 4,
    'vehicles/school-bus': 5, 'vehicles/fire-truck': 5, 'vehicles/dump-truck': 5, 'vehicles/airplane': 6, 'mojo-train/malivlak-rake': 7 }
}
const WORD = { berat: { berat: 1, ringan: -1 }, tinggi: { tinggi: 1, pendek: -1 }, panjang: { panjang: 1, pendek: -1 } }   // 1: higher rank answers
const fmt = n => 'Rp' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const sum = a => a.reduce((s, x) => s + x, 0)

/* ── Law 1: C3 shapes ────────────────────────────────────────────────────────────────────────────── */
{
  const c3 = all.filter(q => q.topic === 'bentuk'), e = []
  const shapeOf = q => q.shape || SPRITE_SHAPE[q.pic]
  for (const q of c3) {
    const id = q.id
    if (q.pic && !exists(q.pic)) e.push(id + ' pic missing on disk ' + q.pic)
    for (const k of Object.values(q.choicePics || {})) if (!exists(k)) e.push(id + ' choicePic missing ' + k)
    if (q.kind === 'shape-benda') { if (OBJECT_SHAPE[q.pic] !== q.answer) e.push(id + ' object ' + q.pic + ' answer ' + q.answer + ' expected ' + OBJECT_SHAPE[q.pic]) }
    else if (q.kind === 'shape-nama') { const sh = q.pic ? SPRITE_SHAPE[q.pic] : q.shape; if (sh !== q.answer) e.push(id + ' picture ' + (q.pic || q.shape) + ' answer ' + q.answer + ' expected ' + sh) }
    else if (q.kind === 'shape-sisi' || q.kind === 'shape-sudut') {
      const sh = shapeOf(q), side = q.kind === 'shape-sisi', want = side ? SIDES[sh] : CORNERS[sh]
      if (!/^Berapa (sisi|sudut) bangun ini\?$/.test(q.prompt) || (side ? 'sisi' : 'sudut') !== q.prompt.split(' ')[1]) e.push(id + ' prompt/kind mismatch: ' + q.prompt)
      if (want === undefined) e.push(id + ' no table row for shape ' + sh)
      else if (String(want) !== q.answer) e.push(id + ' ' + sh + ' ' + q.kind + ' answer ' + q.answer + ' expected ' + want)
      if (side && sh === 'lingkaran') e.push(id + ' asks the sides of a circle')
    } else if (q.kind === 'shape-pilih') {
      const m = /^Mana yang berbentuk (.+)\?$/.exec(q.prompt)
      if (!m) { e.push(id + ' prompt ' + q.prompt); continue }
      const right = Object.keys(q.choicePics).filter(l => SPRITE_SHAPE[q.choicePics[l]] === m[1])
      if (right.length !== 1 || right[0] !== q.answer) e.push(id + ' shapes matching "' + m[1] + '": ' + right.join(',') + ', answer ' + q.answer)
    } else e.push(id + ' unknown kind ' + q.kind)
  }
  const d = distinct(c3, dkey), kinds = {}
  c3.forEach(q => { kinds[q.kind] = (kinds[q.kind] || 0) + 1 })
  if (d < 80) e.push('only ' + d + ' distinct (need >= 80)')
  law('1 C3 bangun datar: >= 80 distinct, pics on disk, answers equal the test table', e, d + ' distinct of ' + c3.length + '; ' + JSON.stringify(kinds))
}

/* ── Law 1b (v66.0g): every drawn shape has its own drawing; the card drew any unknown name as the rectangle ── */
{
  const qsrc = fs.readFileSync(new URL('../games/kereta-quiz.js', import.meta.url), 'utf8')
  const m = qsrc.match(/function shapeSvg \(s\) \{[\s\S]*?\n  \}/)
  const draw = m ? new Function('return ' + m[0])() : () => ''
  const drawn = [...new Set(all.filter(q => q.shape).map(q => q.shape))].sort(), e = [], seen = {}
  for (const sh of drawn) { const svg = draw(sh); if (!svg) e.push('no drawer'); else if (seen[svg]) e.push(sh + ' is drawn the same as ' + seen[svg]); else seen[svg] = sh }
  const penta = all.filter(q => q.topic === 'bentuk' && (q.shape === 'segi lima' || q.answer === 'segi lima')).length
  if (penta < 5) e.push('segi lima asked ' + penta + ' times (need >= 5)')
  law('1b each drawn shape has its own picture; segi lima is asked', e, drawn.join(', ') + '; segi lima ' + penta + ' questions')
}

/* ── Law 2: C4 money ─────────────────────────────────────────────────────────────────────────────── */
{
  const c4 = kind('uang-'), e = []
  for (const q of c4) {
    const id = q.id, t = Array.isArray(q.coins) ? sum(q.coins) : NaN
    if (!Array.isArray(q.coins) || q.coins.length < 1 || q.coins.length > 4) e.push(id + ' coins ' + JSON.stringify(q.coins))
    else {
      if (q.coins.length === 1 && q.coins[0] !== 1000) e.push(id + ' a single coin that is not the note')
      if (q.coins.length > 1 && q.coins.some(c => c === 1000)) e.push(id + ' note mixed with coins')
      for (const c of q.coins) if (![100, 200, 500, 1000].includes(c)) e.push(id + ' bad coin ' + c)
    }
    if (!(t <= 1000)) e.push(id + ' total ' + t + ' > 1000')
    if (q.answer !== fmt(t)) e.push(id + ' coins ' + q.coins + ' sum ' + fmt(t) + ' but answer ' + q.answer)
    if (q.choices.filter(c => c === q.answer).length !== 1) e.push(id + ' answer ' + q.answer + ' appears ' + q.choices.filter(c => c === q.answer).length + 'x in ' + q.choices)
    if (q.choices.some(c => !/^Rp\d{1,3}(\.\d{3})*$/.test(c))) e.push(id + ' choice format ' + q.choices)
  }
  const d = distinct(c4, dkey), sets = distinct(c4, q => q.coins.slice().sort((a, b) => a - b).join())
  if (d < 40) e.push('only ' + d + ' distinct (need >= 40)')
  law('2 C4 uang: >= 40 distinct, answer = sum of coins, totals <= 1000, coins in {100,200,500,1000}', e, d + ' distinct by prompt+picture+answer, ' + sets + ' distinct coin multisets')
}

/* ── Law 3: C5 measurement ───────────────────────────────────────────────────────────────────────── */
{
  const c5 = all.filter(q => q.topic === 'ukur'), e = []
  for (const q of c5) {
    const id = q.id, attr = q.attr, R = RANK[attr]
    if (!R) { e.push(id + ' unknown attr ' + attr); continue }
    if (!exists(q.picA)) e.push(id + ' picA missing ' + q.picA)
    if (!exists(q.picB)) e.push(id + ' picB missing ' + q.picB)
    const ra = R[q.picA], rb = R[q.picB]
    if (ra === undefined || rb === undefined) { e.push(id + ' sprite not in the ' + attr + ' table'); continue }
    if (Math.abs(ra - rb) < 2) { e.push(id + ' rank diff ' + Math.abs(ra - rb) + ' (' + q.picA + ' vs ' + q.picB + ')'); continue }
    const m = /^Mana yang lebih (\w+)\?$/.exec(q.prompt), dir = m && WORD[attr][m[1]]
    if (!dir) { e.push(id + ' prompt "' + q.prompt + '" does not fit attr ' + attr); continue }
    const winKey = (ra > rb) === (dir > 0) ? q.picA : q.picB
    if (q.choicePics[q.answer] !== winKey) e.push(id + ' ' + q.prompt + ' ' + q.picA + '(' + ra + ') vs ' + q.picB + '(' + rb + ') expected ' + winKey + ' got ' + q.choicePics[q.answer])
    if (q.picA === q.picB) e.push(id + ' same picture twice')
  }
  const d = distinct(c5, dkey), by = {}
  c5.forEach(q => { by[q.attr] = (by[q.attr] || 0) + 1 })
  if (d < 50) e.push('only ' + d + ' distinct (need >= 50)')
  law('3 C5 ukur: >= 50 distinct, pics on disk, answer recomputed from the rank table, no pair with rank diff < 2', e, d + ' distinct; ' + JSON.stringify(by))
}

/* ── Law 4: no emoji, no duplicate choices, schema-valid, served by the engine ───────────────────────── */
{
  const e = [], EMO = /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|⃣|️/u
  for (const q of all) {
    const texts = [q.prompt, q.answer, q.hint1, q.explain, ...q.choices, ...Object.keys(q.choicePics || {})]
    for (const t of texts) if (EMO.test(String(t))) e.push(q.id + ' emoji in "' + t + '"')
    if (new Set(q.choices).size !== q.choices.length) e.push(q.id + ' duplicate choices ' + q.choices)
    if (!q.choices.includes(q.answer)) e.push(q.id + ' answer not in choices')
    if (q.level !== 1 || q.grade !== 1 || !q.hint1 || !['bentuk', 'uang', 'ukur'].includes(q.topic)) e.push(q.id + ' missing level/grade/hint1/topic')
  }
  if (EMO.test(fs.readFileSync(path.join(ROOT, 'games/data/soal-pack-kelas1-mat.js'), 'utf8'))) e.push('emoji in the pack source file')
  for (const place of ['sinyal', 'loket', 'muat']) {
    for (const n of SE.items('kereta-' + place)) if (String(n.id).startsWith('k1m-') && (n.invalid || n.unsafe)) e.push(n.id + ' quarantined by the engine (invalid=' + n.invalid + ' unsafe=' + n.unsafe + ')')
  }
  law('4 no emoji, no duplicate choices, valid + safe in SoalEngine (' + all.length + ' items)', e)
}

/* ── Law 5: reach: SoalEngine.pick() for each place serves the new topics ────────────────────────────── */
{
  const e = [], want = { sinyal: 'bentuk', loket: 'uang', muat: 'ukur' }, seen = {}
  for (const place of Object.keys(want)) {
    seen[place] = 0
    for (let i = 0; i < 300; i++) {
      const q = SE.pick({ game: 'kereta', packs: ['kereta-' + place], count: 1, avatar: null, pictures: 'sprite', seed: i + 1 })[0]
      if (q && String(q.id).startsWith('k1m-')) { seen[place]++; if (q.choices.length > 3) e.push(q.id + ' ' + q.choices.length + ' choices') }
    }
    if (seen[place] < 20) e.push(place + ': only ' + seen[place] + ' of 300 picks were grade-1 ' + want[place] + ' items')
  }
  law('5 reach: 300 seeded kereta picks per place include the new questions', e, JSON.stringify(seen) + ' of 300 each')
}

if (fails.length) { console.log('\n' + fails.length + ' law(s) FAILED: ' + fails.join('; ')); process.exit(1) }
console.log('\nALL LAWS PASS')
