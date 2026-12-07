// PRD-66B step 04: a word passes only when two independent meaning sources agree.
//   A present (step 02): pass when a meaning of B equals, shares a stem with, or contains / is contained in a
//     meaning of A after normalising (case, brackets, Indonesian affixes me-/ber-/di-/-kan/-i ...).
//   A absent: B is checked against the blind second pass B2 the same way; no B2 yet -> listed in
//     work/b2-needed.txt for a fresh batch.
//   Disagreements, unsafe text (SoalEngine.UNSAFE) and examples without the word go to
//   tools/vocab/periksa-tangan.json, never into the bank.
// Output: $VOCAB_WORK/passed.json (rank order) and tools/vocab/periksa-tangan.json
// Run: node tools/vocab/04-agree.mjs
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, readJSON, writeJSON, work, normMeaning, meaningParts, frozenWords } from './lib.mjs'
import { inflections, exampleForm } from './forms.mjs'

const cands = readJSON(work('candidates.json'))
const A = readJSON(work('meaning-a.json'))
const B = readJSON(work('meaning-b.json'))
const B2 = readJSON(work('meaning-b2.json'))
const g = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'games/data/soal-engine.js'), 'utf8'))(g)
const UNSAFE = g.SoalEngine.UNSAFE

const STOP = new Set(['yang', 'itu', 'ini', 'di', 'ke', 'dari', 'dan', 'atau', 'orang', 'sangat', 'tidak', 'untuk', 'dengan', 'se', 'ada', 'lagi', 'sudah', 'akan', 'bisa'])
const PRE = /^(meny|meng|mem|men|me|ber|be|ter|per|pe|di|ke)/
function stems (w) {
  const out = new Set([w])
  const base = w.replace(/(kan|nya|an|i)$/, '')
  for (const x of [w, base]) {
    out.add(x)
    const m = x.match(PRE)
    if (m && x.length - m[0].length >= 3) {
      const r = x.slice(m[0].length); out.add(r)
      if (m[0] === 'meny') out.add('s' + r)
      if (m[0] === 'mem') out.add('p' + r)
      if (m[0] === 'men') out.add('t' + r)
      if (m[0] === 'meng') out.add('k' + r)
    }
  }
  return [...out].filter(s => s.length >= 3)
}
function agree1 (a, b) {
  if (!a || !b) return false
  if (a === b) return true
  const ta = a.split(' '), tb = b.split(' ')
  if (ta.length === 1 && tb.length === 1) { const sa = stems(a); return stems(b).some(s => sa.includes(s)) }
  const sub = (x, y) => x.join(' ').length >= 4 && !x.every(t => STOP.has(t)) && (' ' + y.join(' ') + ' ').includes(' ' + x.join(' ') + ' ')
  return sub(ta, tb) || sub(tb, ta)
}
export function agree (aParts, bParts) {
  for (const b of bParts) for (const a of aParts) if (agree1(a, b)) return [a, b]
  return null
}

const FROZEN = frozenWords()
const passed = [], queue = [], needB2 = [], skipped = [], extraInfl = {}
for (const [w, b] of Object.entries(B)) if (b.pos === 'x' && b.m.startsWith('=')) (extraInfl[b.m.slice(1)] = extraInfl[b.m.slice(1)] || []).push(w)
let compared = 0, agreedA = 0
for (const c of cands) {
  if (FROZEN.has(c.w)) { passed.push(FROZEN.get(c.w)); continue }   // shipped in an earlier stage: kept as shipped
  const b = B[c.w]
  if (!b) continue
  if (b.pos === 'x') { skipped.push({ w: c.w, why: b.m }); continue }
  const text = [b.m, b.ex, b.exId].join(' ')
  if (UNSAFE.test(text)) { queue.push({ w: c.w, why: 'unsafe text (SoalEngine.UNSAFE)', b: b.m }); continue }
  const forms = inflections(c.w, c.infl.concat(extraInfl[c.w] || []))
  const exForm = exampleForm(b.ex, forms)
  if (!exForm) { queue.push({ w: c.w, why: 'example does not contain the word', b: b.ex }); continue }
  // a meaning part that IS the English word (loanword "bank", "normal") is dropped: the word may not be its own
  // meaning (law B1) and agreement must rest on the remaining parts
  const kept = b.m.split(/[,;/]/).map(s => s.trim()).filter(s => s && normMeaning(s) !== c.w)
  if (!kept.length) { queue.push({ w: c.w, why: 'meaning equals the word', b: b.m }); continue }
  const a = A[c.w]
  const aSrc = a ? ['own', 'wikt', 'idwikt', 'tatoeba'].filter(k => a[k].length) : []
  const bParts = kept.flatMap(meaningParts)
  const rec = { w: c.w, rank0: c.rank, pos: b.pos, m: kept.join(', '), ex: b.ex, exId: b.exId, exForm, forms }
  if (aSrc.length) {
    compared++
    const aParts = aSrc.flatMap(k => a[k].flatMap(meaningParts)).filter(p => p !== c.w)
    const hit = agree(aParts, bParts)
    if (hit) {
      agreedA++
      const src = aSrc.find(k => a[k].flatMap(meaningParts).includes(hit[0]))
      passed.push({ ...rec, sources: [{ id: 'A:' + src, m: hit[0] }, { id: 'B', m: hit[1] }] })
      continue
    }
    // 2026-12-07: A is often a rare synonym or a wrong gloss (lightweight "pahat jet", demolish "ini akan bangunan"),
    // so a disagreement is settled by the blind second pass: B and B2 agreeing pass, A's gloss is recorded
    const b2d = B2[c.w]
    if (!b2d) { needB2.push(c.w); continue }
    const hd = b2d.pos !== 'x' && agree(meaningParts(b2d.m).filter(p => p !== c.w), bParts)
    // A's other gloss is recorded only when A has one (a word A does not know reaches here too: an empty source fails law B2)
    if (hd) passed.push({ ...rec, sources: [{ id: 'B', m: hd[1] }, { id: 'B2', m: hd[0] }].concat(aParts.length ? [{ id: 'A-lain', m: aParts.slice(0, 4).join(', ') }] : []) })
    else queue.push({ w: c.w, why: 'source A and B disagree, B2 does not settle it', a: aParts.slice(0, 8).join(', '), b: b.m, b2: b2d.m })
    continue
  }
  const b2 = B2[c.w]
  if (!b2) { needB2.push(c.w); continue }
  const hit = b2.pos !== 'x' && agree(meaningParts(b2.m).filter(p => p !== c.w), bParts)
  if (hit) passed.push({ ...rec, sources: [{ id: 'B', m: hit[1] }, { id: 'B2', m: hit[0] }] })
  else queue.push({ w: c.w, why: 'no source A; blind passes B and B2 disagree', b: b.m, b2: b2.m })
}
writeJSON(work('passed.json'), passed)
writeJSON(work('skipped.json'), skipped)
fs.writeFileSync(work('b2-needed.txt'), needB2.join('\n') + '\n')
// entries of an earlier stage whose batch is not in this run stay on the list (their work/B files are gone, the record is not)
const PT = path.join(ROOT, 'tools/vocab/periksa-tangan.json'), done = new Set(queue.map(q => q.w).concat(passed.map(p => p.w)))
const keep = fs.existsSync(PT) ? JSON.parse(fs.readFileSync(PT, 'utf8')).words.filter(q => !done.has(q.w) && !B[q.w]) : []
const held = keep.concat(queue)
writeJSON(PT, { note: 'PRD-66B: words held back from the bank until a person checks them. Not served.', count: held.length, words: held }, true)
const viaB2 = passed.filter(p => p.sources[1].id === 'B2').length
console.log(`passed ${passed.length} (A+B ${passed.length - viaB2}, B+B2 ${viaB2}); A-B agreement ${agreedA}/${compared} = ${(100 * agreedA / Math.max(1, compared)).toFixed(1)}%; hand-check queue ${queue.length}; need B2 ${needB2.length}; skipped ${skipped.length}`)
