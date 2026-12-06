#!/usr/bin/env node
// PRD-72 P0: the SoalEngine inventory, measured by running the engine (not by grep).
// Loads every file that registers a pack, generator or profile into one fake page and prints
//   items per pack (quarantined), per topic, per grade; generators per topic; profiles; and the pages that load the engine.
// A REPORT (exit 0). The numbers in docs/prd/PRD-72-soal-engine-pintar.md section 1 come from this script.
// Run: node tools/report-soal-inventory.mjs [--json]
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
const D = 'games/data/'
const FILES = ['emoji-map.js', 'asset-index.js', 'math-rules.js', 'super-quiz-data.js', 'question-super-engine.js', 'kids-questions.js',
  'g23-question-engine.js', 'tk-questions.js', 'soal-engine.js', 'soal-gen-matematika.js', 'soal-pack-kapal.js', 'soal-pack-kereta.js',
  'soal-pack-kelas1.js', 'soal-pack-kelas1-mat.js', 'soal-pack-mojo.js', 'mojo-chases.js', 'soal-arcade.js', 'english-bank.js']
  .concat(fs.readdirSync(path.join(ROOT, D, 'vocab')).filter(f => /^level-\d+\.js$/.test(f)).sort().map(f => 'vocab/' + f))

const ctx = { Math, Date, JSON, console: { log () {}, warn () {}, error () {} }, performance: { now: () => Date.now() }, location: { pathname: '/inventory' } }
ctx.window = ctx; ctx.globalThis = ctx
vm.createContext(ctx)
const loadErrors = []
for (const f of FILES) {
  try { vm.runInContext(rd(D + f), ctx, { filename: f }) } catch (e) { loadErrors.push(f + ': ' + e.message) }
}
const SE = ctx.SoalEngine
const items = SE.items()
const tally = (list, key) => list.reduce((m, o) => { const k = key(o); m[k] = (m[k] || 0) + 1; return m }, {})
const packs = SE.packs().map(id => {
  const l = SE.items(id)
  return { id, items: l.length, quarantined: l.filter(o => o.invalid).length, unsafe: l.filter(o => o.unsafe).length }
})
const servable = items.filter(o => !o.invalid && !o.unsafe)
const gens = {}
for (const id of SE.generators()) { const t = id; gens[t] = 1 }
const genByTopic = {}
for (const topic of [...new Set(items.map(o => o.topic)).values(), 'matematika', 'bahasa', 'sains', 'emosi', 'umum', 'logika', 'bentuk', 'waktu', 'inggris']) {
  const g = SE.generators(topic)
  if (g.length) genByTopic[topic] = g
}
const pages = fs.readdirSync(path.join(ROOT, 'games')).filter(f => f.endsWith('.html')).sort()
const loaders = pages.filter(f => /soal-engine\.js|soal-arcade-boot\.js/.test(rd('games/' + f)))
const rootPages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && /soal-engine\.js|soal-arcade-boot\.js/.test(rd(f)))
const engineLines = rd(D + 'soal-engine.js').split('\n').length
const report = {
  engine: { file: D + 'soal-engine.js', lines: engineLines, version: SE.VERSION },
  loadErrors,
  totals: { items: items.length, servable: servable.length, quarantined: items.filter(o => o.invalid).length, unsafe: items.filter(o => o.unsafe).length },
  packs,
  byTopic: tally(servable, o => o.topic),
  byGrade: tally(servable, o => o.grade),
  generators: { count: SE.generators().length, byTopic: genByTopic },
  callers: { gamePages: pages.length, loadEngine: loaders, rootPages }
}
if (process.argv.includes('--json')) { console.log(JSON.stringify(report, null, 2)); process.exit(0) }
console.log(`engine ${report.engine.file}: ${engineLines} lines, VERSION ${SE.VERSION}`)
if (loadErrors.length) console.log('load errors: ' + loadErrors.join(' | '))
console.log(`items: ${items.length} registered, ${servable.length} servable, ${report.totals.quarantined} quarantined, ${report.totals.unsafe} unsafe`)
console.log(`packs (${packs.length}): ` + packs.map(p => `${p.id} ${p.items}${p.quarantined ? ' (' + p.quarantined + ' q)' : ''}`).join(', '))
console.log(`topics (${Object.keys(report.byTopic).length}, servable): ` + Object.entries(report.byTopic).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '))
console.log('grades (servable): ' + Object.entries(report.byGrade).map(([k, v]) => 'kelas ' + k + ' ' + v).join(', '))
console.log(`generators (${report.generators.count}): ` + Object.entries(genByTopic).map(([t, g]) => t + ' [' + g.join(', ') + ']').join('; '))
console.log(`callers: ${loaders.length} of ${pages.length} games/*.html load the engine: ${loaders.join(', ')}${rootPages.length ? '; root pages: ' + rootPages.join(', ') : ''}`)
