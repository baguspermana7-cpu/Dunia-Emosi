#!/usr/bin/env node
/* PRD-66B gate: the shared English word bank (games/data/english-bank.js + games/data/vocab/level-NN.js) and its
 * SoalEngine pack.
 *   node tools/test-prd66b-vocab.mjs            the laws on the shipped bank
 *   node tools/test-prd66b-vocab.mjs --mutate   also break copies on purpose; every break must turn its law red
 * B1 no duplicate word, no empty meaning, meaning != word; >= 5,500 words; exact count per level (every level below the
 *    highest full: 500/500/1000/1500/2000; levels 1-5 always full; the highest level 1..its range, L6 <= 2500)
 * B2 every shipped word has two agreeing meaning sources in tools/vocab/provenance.json (one is the shipped meaning)
 * B3 the example holds the word or a recorded inflection, and has an Indonesian translation
 * B4 tools/vocab/sample-b1.txt and sample-b2.txt: 200 seeded rows "word | pos | meaning | example | terjemahan" each,
 *    B2's rows from levels 5-6 only (human check); sample-b2b.txt: a second 200 from levels 5-6, none in sample-b2.txt
 * OV every hand correction in tools/vocab/overrides.json ships as written and is a 'periksa-tangan (sesi utama)'
 *    source in provenance.json
 * B5 no banned word (tools/vocab/ban.txt), no proper name (a word the system dictionary knows only capitalised)
 * SZ every level file <= 250 kB
 * S1 SoalEngine.pick({game:'english-bank', topic:'inggris', count:50, avatar, seed}) gives 50 valid, distinct questions;
 *    3 consecutive picks for one avatar share no question
 * S2 every pack item: 4 choices, the answer once, every distractor has the answer's part of speech and no meaning in common
 * S3 load() twice (and a level file run twice) adds nothing
 * S4 a synthetic 20,000-word bank: warm pick() of 50 < 50 ms, lookup O(1) (time per lookup flat from 3k to 20k)
 * Exit 1 on any failed law or on a mutation that is not caught. */
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const DATA = path.join(root, 'games/data')
const MUTATE = process.argv.includes('--mutate')
const ms = (t) => Number(process.hrtime.bigint() - t) / 1e6

let pass = 0, fail = 0
function law (name, ok, detail) {
  if (ok) { pass++; console.log(`  ok  ${name}${detail ? ' — ' + detail : ''}`) } else { fail++; console.log(`  ✗  ${name}${detail ? ' — ' + detail : ''}`) }
}
const clone = (o) => JSON.parse(JSON.stringify(o))

// ── the shipped bank, loaded the way a page or node caller loads it ──
require(path.join(DATA, 'soal-engine.js'))
const EB = require(path.join(DATA, 'english-bank.js'))
const SE = globalThis.SoalEngine
const LEVEL_FILES = fs.readdirSync(path.join(DATA, 'vocab')).filter((f) => /^level-\d\d\.js$/.test(f)).sort()
const SHIPPED = LEVEL_FILES.map((f) => +f.slice(6, 8))
const ALL_FILES = fs.readdirSync(path.join(DATA, 'vocab')).filter((f) => /^level-\d\d(-\d+)?\.js$/.test(f)).sort()   // with the part files of a split level
for (const n of SHIPPED) await EB.load(n)
const rows = EB.words()                                   // {en, id, pos, ex, exId, aud, pic, level, rank}
const prov = JSON.parse(fs.readFileSync(path.join(root, 'tools/vocab/provenance.json'), 'utf8')).words
const ban = new Set(fs.readFileSync(path.join(root, 'tools/vocab/ban.txt'), 'utf8').split('\n').map((l) => l.replace(/#.*/, '').trim().toLowerCase()).filter(Boolean))
const DICT = '/usr/share/dict/american-english'
const dict = fs.existsSync(DICT) ? fs.readFileSync(DICT, 'utf8').split('\n') : null
const lowerDict = dict ? new Set(dict.filter((w) => /^[a-z]/.test(w))) : null

// ── the checks (each returns a list of problems; a law is green on an empty list) ──
const norm = (s) => String(s).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()
function checkB1 (ws) {
  const p = [], seen = new Set()
  for (const w of ws) {
    if (seen.has(w.en)) p.push('duplicate ' + w.en); seen.add(w.en)
    if (!norm(w.id)) p.push('empty meaning ' + w.en)
    else if (norm(w.id).split(/\s*[,;/]\s*/).includes(w.en.toLowerCase())) p.push('meaning = word ' + w.en)
  }
  const per = {}; for (const w of ws) per[w.level] = (per[w.level] || 0) + 1
  // every shipped level below the highest is full (its whole rank range); the highest holds 1..its range;
  // levels 1-5 are full since stage B2 (5,500 words)
  const top = Math.max(...Object.keys(per).map(Number))
  for (let l = 1; l <= top; l++) {
    const room = EB.LEVELS[l].to - EB.LEVELS[l].from + 1
    if (l < top || l <= 5) { if (per[l] !== room) p.push(`level ${l} has ${per[l]} words, not ${room}`) }
    else if (!(per[l] > 0 && per[l] <= room)) p.push(`level ${l} has ${per[l]} words, not 1..${room}`)
  }
  if (ws.length < 5500) p.push(`total ${ws.length} < 5500`)
  return p
}
const HAND = 'periksa-tangan (sesi utama)'
const OVERRIDES = JSON.parse(fs.readFileSync(path.join(root, 'tools/vocab/overrides.json'), 'utf8')).words
// OV: every hand correction of a shipped word is what ships (meaning, and example/translation when given), and
// provenance records it as a source
function checkOV (ws, pv, ov) {
  const p = [], by = new Map(ws.map((w) => [w.en, w]))
  for (const [k, o] of Object.entries(ov)) {
    const w = by.get(k)
    if (!w) continue
    if (w.id !== o.id) p.push(`${k} ships "${w.id}", not the correction "${o.id}"`)
    if (o.ex && w.ex !== o.ex) p.push(`${k} example is not the corrected one`)
    if (o.exId && w.exId !== o.exId) p.push(`${k} translation is not the corrected one`)
    if (!(pv[k] && pv[k].sources.some((x) => x.id === HAND))) p.push(`${k} provenance has no ${HAND} source`)
  }
  return p
}
function checkB2 (ws, pv) {
  const p = []
  for (const w of ws) {
    const s = pv[w.en] && pv[w.en].sources
    if (!s || s.length < 2) { p.push('fewer than two sources ' + w.en); continue }
    if (new Set(s.map((x) => x.id)).size < 2) p.push('two sources with one id ' + w.en)
    if (s.some((x) => !norm(x.m))) p.push('a source without a meaning ' + w.en)
    const shipped = norm(w.id).split(/\s*[,;/]\s*/)
    // the shipped meaning is pass B's, or a hand correction (tools/vocab/overrides.json) recorded as its own source
    if (!s.some((x) => (x.id === 'B' && shipped.includes(norm(x.m))) || (x.id === HAND && norm(x.m) === norm(w.id)))) p.push('the agreeing meaning is not in the shipped meaning ' + w.en)
  }
  return p
}
const tokens = (s) => String(s).toLowerCase().replace(/n't\b/g, ' ').replace(/'s\b/g, ' ').split(/[^a-z]+/).filter(Boolean)
function checkB3 (ws, pv) {
  const p = []
  for (const w of ws) {
    const forms = new Set((pv[w.en] && pv[w.en].forms) || [w.en]), t = tokens(w.ex)
    if (!t.some((x) => forms.has(x))) p.push('example without the word ' + w.en + ': ' + w.ex)
    if (!String(w.exId || '').trim() || w.exId === w.ex) p.push('no translation ' + w.en)
  }
  return p
}
function checkB5 (ws) {
  const p = []
  for (const w of ws) {
    if (ban.has(w.en)) p.push('banned ' + w.en)
    if (lowerDict && !lowerDict.has(w.en)) p.push('proper name or unknown word ' + w.en)
  }
  return p
}
function checkS2 (items, lookup) {
  const p = []
  for (const q of items) {
    if (q.choices.length !== 4) p.push(q.id + ' has ' + q.choices.length + ' choices')
    if (q.choices.filter((c) => c === q.answer).length !== 1) p.push(q.id + ' answer not exactly once')
    if (q.kind === 'cloze' && !['n', 'v', 'adj'].includes(q.pos)) p.push(q.id + ' cloze for a ' + q.pos)
    const a = lookup(q.words[q.answer])
    for (const c of q.choices) {
      if (c === q.answer) continue
      const d = lookup(q.words[c])
      if (!d) { p.push(q.id + ' distractor not in the bank ' + c); continue }
      if (d.pos !== a.pos) p.push(`${q.id} distractor ${d.en} is ${d.pos}, answer ${a.pos}`)
      const ta = new Set(norm(a.id).split(/\s*[,;/]\s*/)), td = norm(d.id).split(/\s*[,;/]\s*/)
      if (td.some((x) => ta.has(x))) p.push(`${q.id} distractor ${d.en} shares a meaning with ${a.en}`)
    }
  }
  return p
}
function checkS1 (picks) {
  const p = [], all = new Set()
  picks.forEach((qs, i) => {
    if (qs.length !== 50) p.push(`pick ${i + 1} gave ${qs.length}`)
    const ids = new Set(qs.map((q) => q.id))
    if (ids.size !== qs.length) p.push(`pick ${i + 1} repeats inside itself`)
    for (const q of qs) { const v = SE.validate(q).concat(SE.validateItem(q)); if (v.length) p.push(q.id + ': ' + v.join(', ')) }
    for (const id of ids) { if (all.has(id)) p.push(`pick ${i + 1} repeats ${id} from an earlier pick`); all.add(id) }
  })
  return p
}

// ── B laws ──
const per = {}; for (const w of rows) per[w.level] = (per[w.level] || 0) + 1
const b1 = checkB1(rows)
law('B1 no duplicate, no empty meaning, meaning != word, count per level', !b1.length, `${rows.length} words, per level ${JSON.stringify(per)}${b1.length ? '; ' + b1.slice(0, 3).join('; ') : ''}`)
const b2 = checkB2(rows, prov)
law('B2 two agreeing sources per word', !b2.length, `words without two sources: ${b2.length}${b2.length ? '; ' + b2.slice(0, 3).join('; ') : ''}`)
const b3 = checkB3(rows, prov)
law('B3 example holds the word or a recorded inflection, with a translation', !b3.length, `${rows.length - b3.length}/${rows.length}${b3.length ? '; ' + b3.slice(0, 3).join('; ') : ''}`)
// one sample per stage: B1 = any shipped word (levels 1-4), B2 = words of levels 5-6 only; a second sample after a
// rejected hand check (sample-b2b.txt) shares no word with the first
const sampleWords = {}
for (const [stage, lo, hi] of [['b1', 1, 4], ['b2', 5, 6], ['b2b', 5, 6]]) {
  const sample = fs.readFileSync(path.join(root, 'tools/vocab/sample-' + stage + '.txt'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#'))
  sampleWords[stage] = sample.map((l) => l.split(' | ')[0])
  const sampleBad = sample.filter((l) => { const f = l.split(' | '), w = EB.lookup(f[0]); return f.length !== 5 || !w || w.level < lo || w.level > hi })
  const again = stage === 'b2b' ? sampleWords.b2b.filter((w) => sampleWords.b2.includes(w)) : []
  law(`B4 ${stage.toUpperCase()} seeded sample of 200 (levels ${lo}-${hi}) for a human check (not self-graded)`, sample.length === 200 && !sampleBad.length && !again.length, `${sample.length} rows, ${sampleBad.length} malformed or outside levels ${lo}-${hi}${stage === 'b2b' ? `, ${again.length} already in sample-b2` : ''} -> tools/vocab/sample-${stage}.txt`)
}
const ov = checkOV(rows, prov, OVERRIDES)
law('OV every hand correction ships and is recorded in provenance', !ov.length, `${Object.keys(OVERRIDES).filter((k) => EB.lookup(k)).length} corrections applied${ov.length ? '; ' + ov.slice(0, 3).join('; ') : ''}`)
const b5 = checkB5(rows)
law('B5 no banned word, no proper name', !b5.length, `banned ${b5.filter((x) => x.startsWith('banned')).length}, proper names ${b5.filter((x) => !x.startsWith('banned')).length}${lowerDict ? '' : ' (no system dictionary: name check by ban list only)'}`)
const sizes = ALL_FILES.map((f) => [f, fs.statSync(path.join(DATA, 'vocab', f)).size])
law('SZ every level file <= 250 kB', sizes.every(([, s]) => s <= 250 * 1024), sizes.map(([f, s]) => `${f} ${(s / 1024).toFixed(1)} kB`).join(', '))

// ── S laws ──
const items = SE.items('english-bank')
const s2 = checkS2(items, EB.lookup)
law('S2 distractors share pos, differ in meaning; answer once', items.length === rows.length && !s2.length, `${items.length} items for ${rows.length} words${s2.length ? '; ' + s2.slice(0, 3).join('; ') : ''}`)
const gradeOk = items.every((q) => q.grade === EB.GRADE[q.bankLevel] && q.level === undefined)
law('grade from level (L1->1, L2->2, L3-4->3, L5+->4), bank level never stored as `level`', gradeOk, '')
{
  const VE = require(path.join(DATA, 'english-vocab-engine.js')), v = EB.asVocab(1), idx = VE.index(v, 'dewasa')
  const shape = v.words.every((r) => r.length === 7 && typeof r[0] === 'string' && 'nvax'.includes(r[2]) && 'ksa'.includes(r[4]))
  law('asVocab adapter feeds VocabEngine unchanged', shape && idx.words.length === v.words.length && idx.levels.length > 0, `${v.words.length} rows -> ${idx.levels.length} Kosakata levels`)
}
const avatar = 'prd66b-s1-' + process.pid
const picks = [1, 2, 3].map((seed) => SE.pick({ game: 'english-bank', topic: 'inggris', count: 50, avatar, seed }))
const s1 = checkS1(picks)
law('S1 pick 50 valid distinct, no repeat across 3 picks for one avatar', !s1.length, `${picks.map((p) => p.length).join('+')} questions, ${new Set(picks.flat().map((q) => q.id)).size} distinct${s1.length ? '; ' + s1.slice(0, 3).join('; ') : ''}`)
const before = [EB.size(), SE.items('english-bank').length]
for (const n of SHIPPED) { await EB.load(n); await EB.load(n) }
require(path.join(DATA, 'vocab', LEVEL_FILES[0]))                       // the module cache makes this a no-op…
vm.runInThisContext(fs.readFileSync(path.join(DATA, 'vocab', LEVEL_FILES[0]), 'utf8'))   // …so run the file once more for real
const after = [EB.size(), SE.items('english-bank').length]
law('S3 load() twice and a level file run twice add nothing', before[0] === after[0] && before[1] === after[1], `size ${before[0]} -> ${after[0]}, items ${before[1]} -> ${after[1]}`)

// S4: a synthetic 20,000-word bank in its own context (the shipped bank + generated words up to 20,000)
function freshContext (bankSrc, only) {
  const ctx = vm.createContext({ console })
  vm.runInContext(fs.readFileSync(path.join(DATA, 'soal-engine.js'), 'utf8'), ctx)
  vm.runInContext(bankSrc || fs.readFileSync(path.join(DATA, 'english-bank.js'), 'utf8'), ctx)
  for (const f of ALL_FILES) if (!only || only.includes(+f.slice(6, 8))) vm.runInContext(fs.readFileSync(path.join(DATA, 'vocab', f), 'utf8'), ctx)
  return ctx
}
{
  // a full level is loaded from its file; a short or missing level = its shipped words + generated words up to its range
  const full = SHIPPED.filter((l) => EB.words({ level: l }).length === EB.LEVELS[l].to - EB.LEVELS[l].from + 1)
  const ctx = freshContext(null, full), B = ctx.EnglishBank, S = ctx.SoalEngine
  const lookupTime = () => { const ws = B.words().map((w) => w.en); const t = process.hrtime.bigint(); let hit = 0; for (let k = 0; k < 200000; k++) if (B.lookup(ws[k % ws.length])) hit++; return ms(t) * 1000 / 200000 }
  const l3k = lookupTime()
  const P = ['n', 'v', 'adj', 'adv']; let k = 0
  for (let l = 1; l <= 10; l++) {
    if (full.includes(l)) continue
    const own = EB.words({ level: l }).map((w) => [w.en, w.id, w.pos, w.ex, w.exId, w.aud])
    const room = B.LEVELS[l].to - B.LEVELS[l].from + 1 - own.length
    for (let i = 0; i < room; i++) { k++; own.push(['zw' + k, 'arti' + k, P[k % 4], 'The zw' + k + ' is here.', 'Ini zw' + k + '.', 'a']) }
    B.add(l, own)
  }
  const l20k = lookupTime()
  let t = process.hrtime.bigint(); S.items('english-bank'); const build = ms(t)
  t = process.hrtime.bigint(); S.pick({ game: 'english-bank', topic: 'inggris', count: 50, avatar: 's4', seed: 0 }); const cold = ms(t)
  const warm = []
  for (let i = 1; i <= 10; i++) { t = process.hrtime.bigint(); const q = S.pick({ game: 'english-bank', topic: 'inggris', count: 50, avatar: 's4', seed: i }); warm.push(ms(t)); if (q.length !== 50) warm.push(Infinity) }
  warm.sort((a, b) => a - b)
  law('S4 20k bank: warm pick() of 50 median < 50 ms (max < 200), lookup O(1)', B.size() === 20000 && warm[5] < 50 && warm[warm.length - 1] < 200 && l20k < l3k * 3 + 0.5,   // median: one GC pause on a busy CI runner failed the max (26/1, v65.66)
    `size ${B.size()}; one-time item build ${build.toFixed(0)} ms, first pick ${cold.toFixed(1)} ms, warm picks median ${warm[5].toFixed(1)} ms max ${warm[warm.length - 1].toFixed(1)} ms; lookup ${l3k.toFixed(3)} µs at ${rows.length} vs ${l20k.toFixed(3)} µs at 20k`)
}

// ── mutations: each break must turn its law red ──
if (MUTATE) {
  const m = []
  { const c = clone(rows); c.push(clone(c[10])); m.push(['B1 duplicate word', checkB1(c).length > 0]) }
  { const c = clone(rows); c[20].id = c[20].en; m.push(['B1 meaning = word', checkB1(c).length > 0]) }
  { const c = clone(rows); c.splice(0, 1); m.push(['B1 level 1 one short', checkB1(c).length > 0]) }
  { const c = clone(rows), i = c.findIndex((w) => w.level === 5); c.splice(i, 1); m.push(['B1 level 5 one short', checkB1(c).length > 0]) }
  { const c = clone(rows), w = c.find((x) => x.level === 5); m.push(['B2 a level-5 word without provenance', checkB2([w], {}).length > 0]) }
  { const pv = clone(prov); pv[rows[5].en].sources.pop(); m.push(['B2 one source dropped', checkB2(rows, pv).length > 0]) }
  { const c = clone(rows), w = c.find((x) => x.en === 'ounce'); w.id = 'ons'; m.push(['OV ounce shipped without its hand correction', checkOV(c, prov, OVERRIDES).length > 0]) }
  { const pv = clone(prov); pv.ounce.sources = pv.ounce.sources.filter((x) => x.id !== HAND); m.push(['OV hand correction missing from provenance', checkOV(rows, pv, OVERRIDES).length > 0]) }
  { const c = clone(rows); c[30].ex = 'It is here.'; m.push(['B3 example without the word', checkB3(c, prov).length > 0]) }
  { const c = clone(rows); c[31].exId = ''; m.push(['B3 no translation', checkB3(c, prov).length > 0]) }
  { const c = clone(rows); c.push({ en: [...ban][0], id: 'x', pos: 'n', ex: '', exId: '', level: 4 }); m.push(['B5 banned word added', checkB5(c).length > 0]) }
  if (lowerDict) { const c = clone(rows); c.push({ en: 'jakarta', id: 'x', pos: 'n', level: 4 }); m.push(['B5 proper name added', checkB5(c).length > 0]) }
  {
    const its = clone(items.slice(0, 50)), q = its.find((x) => x.kind === 'en2id')
    const syn = q.choices.find((c) => c !== q.answer); q.words[syn] = q.words[q.answer]   // a distractor that is the answer's own word = a synonym
    m.push(['S2 synonym distractor', checkS2(its, EB.lookup).length > 0])
    const q2 = its.find((x) => x.kind === 'id2en'), wrong = q2.choices.find((c) => c !== q2.answer)
    q2.words[wrong] = rows.find((w) => w.pos !== EB.lookup(q2.words[q2.answer]).pos).en
    m.push(['S2 distractor of another part of speech', checkS2(its, EB.lookup).length > 0])
    const q3 = its[5]; q3.choices = q3.choices.concat([q3.answer]); m.push(['S2 answer twice', checkS2(its, EB.lookup).length > 0])
    const its2 = clone(items.slice(0, 50)), q4 = its2.find((x) => x.pos === 'pron'); q4.kind = 'cloze'
    m.push(['S2 cloze for a pronoun', checkS2(its2, EB.lookup).length > 0])
  }
  {
    const broken = [1, 2, 3].map(() => SE.pick({ game: 'english-bank', topic: 'inggris', count: 50, seed: 7, history: false }))   // no history = repeats
    m.push(['S1 three picks without the avatar history', checkS1(broken).length > 0])
    const p0 = clone(picks[0]); p0[1] = p0[0]; m.push(['S1 a question twice in one pick', checkS1([p0]).length > 0])
  }
  {
    const src = fs.readFileSync(path.join(DATA, 'english-bank.js'), 'utf8')
      .replace('if (byLevel[n]) return 0', 'if (false) return 0').replace('if (map[r[0]]) continue', 'if (false) continue')
    const ctx = freshContext(src), a = ctx.EnglishBank.size()
    vm.runInContext(fs.readFileSync(path.join(DATA, 'vocab', LEVEL_FILES[0]), 'utf8'), ctx)
    m.push(['S3 bank copy without the idempotence guard', ctx.EnglishBank.size() !== a])
  }
  for (const [name, red] of m) law('mutation: ' + name + ' -> red', red, red ? 'caught' : 'NOT caught')
}

console.log(`test-prd66b-vocab: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
