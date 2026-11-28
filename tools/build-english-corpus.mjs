#!/usr/bin/env node
/* PRD-60: build games/data/english-corpus/<unit>.js from templates + vocabulary.
 *   node tools/build-english-corpus.mjs            build + report sizes
 *   node tools/build-english-corpus.mjs --sample 200   also print N random sentences to read
 *   node tools/build-english-corpus.mjs --check    build in memory only (no write), exit 1 on any error
 * Deterministic: the same sources always give the same files. Grammar helpers are in
 * tools/english-corpus/grammar.mjs; a template that cannot be filled correctly THROWS. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import E from '../games/data/english-engine.js'
import { render, tidy, slotWord } from './english-corpus/grammar.mjs'
import { POOLS } from './english-corpus/lexicon.mjs'
import { FRAMES, FIXED } from './english-corpus/frames-common.mjs'
import './english-corpus/frames-uae.mjs'
import './english-corpus/frames-boost.mjs'
import './english-corpus/frames-sd.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(here, '..', 'games', 'data', 'english-corpus')
const MODE_OF = { k: 'kecil', s: 'sd', a: 'dewasa' }
const DEFAULT_CAP = 40
const STOP = new Set(('a an the i you he she it we they is am are was were be do does did have has had my your his her our their this that these those ' +
  'to of in on at for with and or but not no yes please can could would will should may from by as so too very there here what who where when why how ' +
  'past up me us him them mr mrs ms dr any some one two three four five six seven eight nine ten dirhams dirham').split(' '))

const tagsMatch = (a, b) => !(a.tg && b.tg) || [...a.tg].some((t) => b.tg.includes(t))
const visible = (e, mode) => (mode === 'kecil' ? e.k : mode === 'sd' ? !e.a : !e.c)
const modeSubject = (mode) => (mode === 'kecil' ? 'S.kid' : mode === 'sd' ? 'S.sd' : 'S.ad')

function poolFor (name, unit, mode) {
  const real = name === 'S*' ? modeSubject(mode) : name.startsWith('$.') ? unit + name.slice(1) : name
  const pool = POOLS[real]
  if (!pool) throw new Error(`unknown pool "${name}" (${real})`)
  return { real, list: pool.filter((e) => visible(e, mode)) }
}
const slotsIn = (tpl) => [...tpl.matchAll(/\{(\w+)(?::([\w+]*))?\}/g)].map((m) => ({ name: m[1], form: m[2] || '' }))
const norm = (s) => E.normalize(s)

function pickKw (en) {
  const toks = en.split(/\s+/).map((t) => E.stripPunct(t)).filter(Boolean)
  const words = toks.filter((t) => KW_RE.test(t) && !STOP.has(t))
  const lower = toks.filter((t) => KW_RE.test(t) && !STOP.has(t) && t === t.toLowerCase())
  const initial = toks[0] && KW_RE.test(toks[0].toLowerCase()) && !STOP.has(toks[0].toLowerCase()) ? [toks[0].toLowerCase()] : []
  const anyWord = toks.map((t) => t.toLowerCase()).filter((t) => KW_RE.test(t))
  const pool = lower.length ? lower : words.length ? words : initial.length ? initial : anyWord
  return pool.sort((a, b) => b.length - a.length || (en.indexOf(a) - en.indexOf(b)))[0] || null
}
const KW_RE = /^[a-z]+(-[a-z]+)*$/
function kwOk (kw, en) {
  if (!kw || !KW_RE.test(kw)) return false
  return en.split(/\s+/).some((t) => E.stripPunct(t).toLowerCase() === kw)
}
function chooseKw (frame, vals, en) {
  const order = slotsIn(frame.en).filter((s) => frame.s[s.name])
  let slot = frame.kw && frame.s[frame.kw] ? frame.kw : null
  if (!frame.kw) slot = (order.find((s) => ['n', 'v', 'a', 'x'].includes(vals[s.name].kind)) || {}).name
  let kw = null
  if (slot) {
    const form = (order.find((s) => s.name === slot) || {}).form || ''
    const v = vals[slot]
    let words = slotWord(v, form, vals).toLowerCase()
    if (!KW_RE.test(words)) { const parts = words.split(' ').filter((w) => KW_RE.test(w) && !STOP.has(w)); words = parts[0] || words }
    kw = words
    if (v.kind === 'x' || v.kind === 's') {                  // names, titles, phrases: prefer the content word
      const w = v.en.split(' ').map((x) => x.toLowerCase()).filter((x) => KW_RE.test(x) && !STOP.has(x))
      if (v.kind === 'x' && w.length) kw = /^[A-Z]/.test(v.en) ? null : w[w.length - 1]
      if (v.kind === 's') kw = null
    }
  } else if (frame.kw && !frame.s[frame.kw]) kw = frame.kw
  if (!kwOk(kw, en) || STOP.has(kw)) kw = pickKw(en)
  return { kw, slot }
}

function seededShuffle (arr, seed) { return E.shuffle(arr, E.rng(seed)) }

function* product (lists) {
  const idx = lists.map(() => 0)
  if (lists.some((l) => !l.length)) return
  for (;;) {
    yield idx.map((i, k) => lists[k][i])
    let k = lists.length - 1
    while (k >= 0 && ++idx[k] === lists[k].length) { idx[k] = 0; k-- }
    if (k < 0) return
  }
}

const seen = new Map()                                    // normalised en -> unit/mode (global uniqueness)
const byUnit = {}                                          // unit -> mode -> rows
const warnings = []
let dropped = 0

function push (unit, mode, row) {
  const key = norm(row[0])
  if (seen.has(key)) { dropped++; return false }
  seen.set(key, `${unit}/${mode}`)
  ;((byUnit[unit] = byUnit[unit] || {})[mode] = byUnit[unit][mode] || []).push(row)
  return true
}

function expandFrame (frame, fi) {
  for (const mc of frame.m) {
    const mode = MODE_OF[mc]
    for (const tc of frame.t) {
      const tier = +tc
      const level = E.levelOfCell(mode, frame.u, tier)
      if (!level) throw new Error(`frame #${fi} ${frame.u} ${mode} tier ${tier} is not in LEVEL_PLAN: ${frame.en}`)
      const slotDefs = { ...frame.s, ...(frame.slotsR || {}) }
      const names = Object.keys(slotDefs)
      const pools = names.map((n) => poolFor(slotDefs[n], frame.u, mode))
      if (pools.some((p) => !p.list.length)) { warnings.push(`skipped (empty pool) ${frame.u}/${mode}/t${tier}: ${frame.en}`); continue }
      let combos = [...product(pools.map((p) => p.list))]
      combos = combos.filter((c) => { for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (c[i] === c[j] || c[i].en === c[j].en || !tagsMatch(c[i], c[j])) return false; return true })
      const cap = frame.cap || DEFAULT_CAP
      combos = seededShuffle(combos, `${frame.u}|${mode}|${tier}|${fi}|${frame.en}`)
      const pat = `${frame.u}.${mc}${tier}.${fi}`
      let taken = 0
      for (const c of combos) {
        if (taken >= cap) break
        const vals = {}; names.forEach((n, i) => { vals[n] = c[i] })
        const fr = { ...frame, s: slotDefs }
        const en = tidy(render(frame.en, vals, 'en'))
        const id = tidy(render(frame.id, vals, 'id'))
        const { kw, slot } = chooseKw(fr, vals, en)
        if (!kw) { warnings.push(`no key word: ${en}`); continue }
        const cls = slot ? pools[names.indexOf(slot)].real : `fx:${pat}`
        const row = [en, id, level, kw, cls, pat]
        if (frame.r) { row.push(tidy(render(frame.r[0], vals, 'en')), tidy(render(frame.r[1], vals, 'id'))) }
        if (push(frame.u, mode, row)) taken++
      }
    }
  }
}

function expandFixed () {
  FIXED.forEach((f, i) => {
    const [unit, modes, tier, en, id, kw, rEn, rId] = f
    for (const mc of modes) {
      const mode = MODE_OF[mc], level = E.levelOfCell(mode, unit, +tier)
      if (!level) throw new Error(`fixed row ${unit} ${mode} tier ${tier} not in LEVEL_PLAN: ${en}`)
      if (!kwOk(kw.toLowerCase(), en) && !kwOk(pickKw(en), en)) throw new Error(`fixed row has no usable key word: ${en}`)
      const key = kwOk(kw.toLowerCase(), en) ? kw.toLowerCase() : pickKw(en)
      const row = [en, id, level, key, `fx:${unit}`, `${unit}.${mc}${tier}.f${i}`]
      if (rEn) row.push(rEn, rId)
      push(unit, mode, row)
    }
  })
}

/* ── run ───────────────────────────────────────────────────────────────── */
FRAMES.forEach((f, i) => expandFrame(f, i))
expandFixed()

const args = process.argv.slice(2)
const check = args.includes('--check')
const units = Object.keys(byUnit).sort()
let total = 0
const sizes = []
const perLevel = { kecil: {}, sd: {}, dewasa: {} }
for (const unit of units) {
  const lines = []
  for (const mode of E.MODES) {
    const rows = (byUnit[unit][mode] || []).slice().sort((a, b) => a[2] - b[2] || (a[5] < b[5] ? -1 : a[5] > b[5] ? 1 : 0) || (a[0] < b[0] ? -1 : 1))
    total += rows.length
    rows.forEach((r) => { perLevel[mode][r[2]] = (perLevel[mode][r[2]] || 0) + 1 })
    lines.push(`  ${mode}: [\n${rows.map((r) => '    ' + JSON.stringify(r)).join(',\n')}\n  ]`)
  }
  const body = `/* GENERATED by tools/build-english-corpus.mjs — do not edit by hand (PRD-60).
 * unit: ${unit} · row: [en, id, level, kw, cls, pat, replyEn?, replyId?] */
(function (g) {
  var C = g.EnglishCorpus = g.EnglishCorpus || { units: {} }
  C.units[${JSON.stringify(unit)}] = {
${lines.join(',\n')}
  }
})(typeof window !== 'undefined' ? window : globalThis)
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.EnglishCorpus
`
  sizes.push([unit, Buffer.byteLength(body)])
  if (!check) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `${unit}.js`), body) }
}

console.log(`english corpus: ${total} sentences, ${units.length} unit files, ${dropped} duplicates dropped, ${warnings.length} warnings`)
for (const m of E.MODES) {
  const counts = Object.values(perLevel[m]); const n = counts.reduce((a, b) => a + b, 0)
  const lv = Array.from({ length: 30 }, (_, i) => perLevel[m][i + 1] || 0)
  console.log(`  ${m}: ${n} sentences, per level min ${Math.min(...lv)} max ${Math.max(...lv)}`)
  if (args.includes('--levels')) console.log('    ' + lv.join(' '))
}
const totalBytes = sizes.reduce((a, s) => a + s[1], 0)
console.log(`sizes: ${sizes.map(([u, b]) => `${u} ${(b / 1024).toFixed(0)}KB`).join(', ')}; total ${(totalBytes / 1024).toFixed(0)}KB`)
warnings.slice(0, 25).forEach((w) => console.log('  warn: ' + w))

const si = args.indexOf('--sample')
if (si >= 0) {
  const n = +args[si + 1] || 200
  const all = []
  for (const unit of units) for (const mode of E.MODES) for (const r of byUnit[unit][mode] || []) all.push([mode, unit, r])
  E.shuffle(all, E.rng(+args[si + 2] || 7)).slice(0, n).forEach(([mode, unit, r]) => {
    console.log(`${mode.padEnd(6)} L${String(r[2]).padStart(2)} ${unit.padEnd(12)} ${r[0]}  |  ${r[1]}${r[6] ? '   => ' + r[6] : ''}  [${r[3]}]`)
  })
}
