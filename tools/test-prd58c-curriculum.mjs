// PRD-63 63C gate: grade-1 syllable (C6), sentence (C7) and pictured-emotion (C8) questions of the Kereta quiz.
// Pure node (vm + a fake window), no browser, no server. Run: node tools/test-prd58c-curriculum.mjs [--mutate]
//   --mutate  corrupts one C6 item in memory (duplicate choice); the gate MUST then exit 1 (red-before-green proof)
// Sprite files are resolved the way the child's page does it: KeretaArt.src(key) -> url -> file under the repo root.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MUTATE = process.argv.includes('--mutate')
const FILES = ['games/data/asset-index.js', 'games/data/emoji-map.js', 'games/data/super-quiz-data.js', 'games/data/soal-engine.js',
  'games/data/soal-pack-kereta.js', 'games/data/soal-pack-kelas1.js', 'games/kereta-art.js']
let failed = 0
const line = (ok, msg) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + msg) }

const ctx = { Math, Date, JSON, console: { log () {}, warn () {}, error () {} }, performance: { now: () => Date.now() } }
ctx.window = ctx; ctx.globalThis = ctx
vm.createContext(ctx)
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f })
const SE = ctx.SoalEngine, K1 = ctx.KeretaKelas1, SQ = ctx.SQDATA, EM = ctx.EmojiMap, AI = ctx.AssetIndex, KA = ctx.KeretaArt
if (!SE || !K1 || !SQ || !KA) { console.log('FAIL pack did not load (SoalEngine / KeretaKelas1 / SQDATA / KeretaArt missing)'); process.exit(1) }

const fileOf = key => path.join(ROOT, path.normalize(String(KA.src(key)).split('?')[0]))
const exists = key => { try { return fs.statSync(fileOf(key)).isFile() } catch (e) { return false } }
const items = K1.items.map(o => JSON.parse(JSON.stringify(o)))   // gate works on copies: the served bank is never mutated
const kind = k => items.filter(o => o.kind === k)
const c6 = kind('suku-kata'), c7 = kind('kalimat'), c8 = kind('emosi')
if (MUTATE && c6.length) c6[0].choices = [c6[0].choices[0], c6[0].choices[0]].concat(c6[0].choices.slice(2))
const once = (arr, v) => arr.filter(x => x === v).length === 1
const dupFree = arr => new Set(arr).size === arr.length
const emojiRe = /(?:[\uD83C-\uD83E][\uDC00-\uDFFF]|[☀-➿]|[⬀-⯿]|[■-◿]|️|‍)/
const sample = (arr, n) => arr.slice(0, n).map(o => o.id).join(',')

// ── source of truth: the same rows the pack embeds, rebuilt from WORDBANK + EmojiMap ───────────────────────────────────
const WB = SQ.WORDBANK
const spriteKey = e => {
  const v = EM.get(e); if (!v) return null
  if (v.indexOf('lib:') === 0) return AI.path(v.slice(4)) ? v.slice(4) : null
  if (v.indexOf(':') > -1) return null                       // UISprites pack: not loaded on the maze page
  const p = v.split('/'), k = '../' + p[0] + '/' + ('00' + p[1]).slice(-3)
  return fs.existsSync(path.join(ROOT, 'assets/db', p[0], ('00' + p[1]).slice(-3) + '.webp')) ? k : null
}
const owners = {}
WB.forEach(x => { const k = spriteKey(x.e); if (k) (owners[k] = owners[k] || new Set()).add(x.w) })
const CLS = Object.keys(K1.rows)
const expected = WB.filter((x, i) => WB.findIndex(y => y.w === x.w) === i && CLS.indexOf(x.c) >= 0 && spriteKey(x.e) && owners[spriteKey(x.e)].size === 1)
const embedded = []
CLS.forEach(c => K1.rows[c].forEach(r => embedded.push(c + '|' + r[0] + '|' + r[1] + '|' + r[2])))
embedded.sort()
const fromSrc = expected.map(x => x.c + '|' + x.w + '|' + x.s.join('-') + '|' + spriteKey(x.e)).sort()
const emoOk = Object.keys(K1.face).filter(f => exists(K1.face[f])).concat(Object.keys(K1.sameFace || {}).filter(f => exists(K1.face[K1.sameFace[f]] || '')))
const wantScenes = SQ.EMO_SCENARIOS.map(s => s.s + '|' + s.e)
const haveScenes = K1.scenes.map(s => s[0] + '|' + s[1])

// ── Law 1: C6 suku kata ────────────────────────────────────────────────────────────────────────────────────────────────
{
  const bad = []
  c6.forEach(o => {
    const w = (K1.rows[CLS.find(c => K1.rows[c].some(r => r[0] === o.word))] || []).find(r => r[0] === o.word)
    const first = w ? w[1].split('-')[0] : null
    if (o.prompt !== 'Suku kata pertama gambar ini?') bad.push(o.id + ' prompt')
    if (!o.pic || !exists(o.pic)) bad.push(o.id + ' pic missing ' + o.pic)
    if (!once(o.choices, o.answer)) bad.push(o.id + ' answer not exactly once')
    if (!dupFree(o.choices)) bad.push(o.id + ' duplicate choice')
    if (o.answer !== first) bad.push(o.id + ' answer is not the first syllable')
    if (w) o.choices.forEach(c => { if (c !== o.answer && (w[0].indexOf(c) === 0 || c.indexOf(o.answer) === 0 || o.answer.indexOf(c) === 0)) bad.push(o.id + ' wrong choice ' + c + ' fits the word') })
    if (o.choices.length !== 4) bad.push(o.id + ' choices ' + o.choices.length)
  })
  line(c6.length >= 100 && bad.length === 0, 'L1 C6 suku kata: ' + c6.length + ' items (>=100), pic file, answer once, no dup, no look-alike wrong syllable' + (bad.length ? ' | ' + bad.slice(0, 4).join('; ') : ''))
}
// ── Law 2: C7 kalimat ──────────────────────────────────────────────────────────────────────────────────────────────────
{
  const bad = []
  c7.forEach(o => {
    const pics = o.choicePics || {}, files = o.choices.map(c => pics[c] ? fileOf(pics[c]) : null)
    const ok = o.choices.filter(c => c === o.answer).length
    if (ok !== 1) bad.push(o.id + ' correct choices ' + ok)
    if (o.choices.length < 3 || o.choices.length > 4) bad.push(o.id + ' choices ' + o.choices.length)
    if (o.choices.some(c => !pics[c] || !exists(pics[c]))) bad.push(o.id + ' choicePic missing')
    if (!dupFree(files)) bad.push(o.id + ' two choices share one picture file')
    const m = /^Baca: "(Ini (?:seekor|buah|sebuah) ([^"]+)\.)" Mana gambarnya\?$/.exec(o.prompt)
    if (!m) bad.push(o.id + ' prompt shape')
    else {
      const row = [].concat.apply([], CLS.map(c => K1.rows[c])).find(r => r[0] === o.word)
      if (!row || pics[o.answer] !== row[2]) bad.push(o.id + ' answer picture is not the named word')
      if (m[1].split(' ').length < 3 || m[1].split(' ').length > 4) bad.push(o.id + ' sentence length')
    }
  })
  line(c7.length >= 60 && bad.length === 0, 'L2 C7 kalimat: ' + c7.length + ' items (>=60), exactly 1 correct, 3-4 distinct pictures, files exist, answer picture = named word' + (bad.length ? ' | ' + bad.slice(0, 4).join('; ') : ''))
}
// ── Law 3: C8 emosi bergambar ──────────────────────────────────────────────────────────────────────────────────────────
{
  const bad = []
  c8.forEach(o => {
    const pics = o.choicePics || {}
    if (!/ Bagaimana perasaanmu\?$/.test(o.prompt)) bad.push(o.id + ' prompt')
    if (o.choices.length < 3 || !once(o.choices, o.answer) || !dupFree(o.choices)) bad.push(o.id + ' choices')
    o.choices.forEach(c => { if (!pics[c] || !exists(pics[c])) bad.push(o.id + ' no face file for ' + c) })
    // v66.0g: every choice its own face (a synonym shares its word's picture and must never sit beside it)
    if (new Set(o.choices.map(c => pics[c])).size !== o.choices.length) bad.push(o.id + ' two choices show the same face: ' + o.choices.map(c => c + '=' + pics[c]).join(' '))
  })
  const skippedExpected = SQ.EMO_SCENARIOS.filter(s => emoOk.indexOf(s.e) < 0).length
  const countOk = c8.length === SQ.EMO_SCENARIOS.length - skippedExpected && K1.counts.skipped === skippedExpected
  console.log('     C8: ' + c8.length + ' of ' + SQ.EMO_SCENARIOS.length + ' scenarios served, ' + K1.counts.skipped + ' skipped (feeling without a face: ' +
    [...new Set(SQ.EMO_SCENARIOS.filter(s => emoOk.indexOf(s.e) < 0).map(s => s.e))].join(', ') + ')')
  line(c8.length > 0 && countOk && bad.length === 0, 'L3 C8 emosi: ' + c8.length + ' items, a face file for every choice, no face twice, skipped count matches' + (bad.length ? ' | ' + bad.slice(0, 4).join('; ') : ''))
}
// ── Law 4: no emoji in any child-facing text ───────────────────────────────────────────────────────────────────────────
{
  const bad = []
  items.forEach(o => [o.prompt, o.answer, o.hint1, o.explain].concat(o.choices || []).forEach(t => { if (emojiRe.test(String(t))) bad.push(o.id + ' "' + t + '"') }))
  line(items.length > 0 && bad.length === 0, 'L4 no emoji in prompt/choices/answer/hint1/explain over ' + items.length + ' items' + (bad.length ? ' | ' + bad.slice(0, 3).join('; ') : ''))
}
// ── Law 5 (extra): the embedded tables equal their sources, so a WORDBANK / scenario edit cannot drift silently ──────
line(embedded.length > 0 && embedded.join('\n') === fromSrc.join('\n') && wantScenes.join('\n') === haveScenes.join('\n'),
  'L5 embedded rows (' + embedded.length + ') + scenes (' + haveScenes.length + ') equal WORDBANK/EmojiMap/EMO_SCENARIOS' +
  (embedded.join('\n') === fromSrc.join('\n') ? '' : ' | rows differ: -' + fromSrc.filter(x => embedded.indexOf(x) < 0).slice(0, 3) + ' +' + embedded.filter(x => fromSrc.indexOf(x) < 0).slice(0, 3)))
// ── Law 6 (extra): the child can actually be served them: not quarantined, inside the word limit, drawn by the kereta profile
{
  const all = SE.items('kereta-sinyal'), mine = all.filter(o => /^k1-/.test(o.id)), P = SE.profile('kereta')
  const quarantined = mine.filter(o => o.invalid || o.unsafe || o.nw > P.maxWords[1])
  const seen = {}, brokenServed = []
  for (let s = 1; s <= 1500; s++) {
    const q = (SE.pick({ game: 'kereta', packs: ['kereta-sinyal'], count: 1, pictures: 'sprite', seed: s }) || [])[0]
    if (!q) continue
    seen[q.kind] = (seen[q.kind] || 0) + 1
    if (/^k1-/.test(q.id || '')) {
      if (q.pic && !exists(q.pic)) brokenServed.push(q.id + ' pic')
      Object.keys(q.choicePics || {}).forEach(c => { if (!exists(q.choicePics[c])) brokenServed.push(q.id + ' ' + c) })
      if (q.choicePics && !q.choices.every(c => q.choicePics[c])) brokenServed.push(q.id + ' a choice lost its picture')
    }
  }
  const got = ['suku-kata', 'kalimat', 'emosi'].map(k => k + '=' + (seen[k] || 0))
  line(mine.length === items.length && quarantined.length === 0 && brokenServed.length === 0 && ['suku-kata', 'kalimat', 'emosi'].every(k => seen[k] > 0),
    'L6 served by profile kereta over 1500 picks: ' + got.join(' ') + '; bank ' + mine.length + ', quarantined ' + quarantined.length + ', broken served ' + brokenServed.length + (quarantined.length ? ' | ' + quarantined[0].id : ''))
}
// ── Law 7 (extra): parents' report names the new skills ─────────────────────────────────────────────────────────────
{
  const src = fs.readFileSync(path.join(ROOT, 'games/data/learning-log.js'), 'utf8'), lc = { Math, Date, JSON, console, localStorage: { getItem: () => null, setItem () {}, removeItem () {} } }
  lc.window = lc; lc.globalThis = lc; vm.createContext(lc)
  try { vm.runInContext(src, lc, { filename: 'learning-log.js' }) } catch (e) { /* the label check below reports it */ }
  const L = lc.LearningLog && lc.LearningLog.label
  const got = L ? [L('suku-kata', 'bahasa'), L('kalimat', 'bahasa'), L('emosi', 'emosi')] : []
  line(got.join('|') === 'Suku kata|Membaca kalimat|Mengenal perasaan', 'L7 skill labels: ' + (got.join(' | ') || 'LearningLog.label missing'))
}

console.log(failed ? '\n' + failed + ' law(s) FAILED' + (MUTATE ? ' (expected: --mutate corrupted one C6 item)' : '') : '\nALL LAWS PASS')
process.exit(failed ? 1 : 0)
