// Shared helpers for the PRD-66B word-bank pipeline (tools/vocab/0N-*.mjs).
// Inputs and intermediate files live OUTSIDE the repo (never committed):
//   VOCAB_SRC  (default ~/.cache/qa-tmp/vocab-src)   downloaded sources, one dir per source
//   VOCAB_WORK (default tools/vocab/work, git-ignored)  intermediate files of steps 01-07, incl. the
//              meaning-B batches (work/B/*.txt) and the blind second pass (work/B2/*.txt)
// Stage range: VOCAB_MAX_LEVEL (default 4). A later stage (B2..B4) is a re-run with a bigger level.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
export const SRC = process.env.VOCAB_SRC || path.join(os.homedir(), '.cache/qa-tmp/vocab-src')
export const WORK = process.env.VOCAB_WORK || path.join(ROOT, 'tools/vocab/work')
export const MAX_LEVEL = +(process.env.VOCAB_MAX_LEVEL || 4)
fs.mkdirSync(WORK, { recursive: true })

// PRD-66 §5.3 step 05: level by rank in the filtered list (upper bound of each level)
export const LEVEL_TOP = [0, 500, 1000, 2000, 3500, 5500, 8000, 11000, 14000, 17000, 20000]
export function levelOfRank (r) { for (let l = 1; l < LEVEL_TOP.length; l++) if (r <= LEVEL_TOP[l]) return l; return null }

// Stage growth (2026-12-07): the words already shipped are FROZEN. Their meaning, example, level, rank, sources, forms,
// audience and picture are read back from the level files and provenance.json, so a later stage only appends new
// words after them: a learner's unit never changes under them, and the intermediate files of an earlier stage
// (work/B, lost with the agent worktree that wrote them) are not needed again. Map word -> record.
export function frozenWords () {
  const out = new Map(), dir = path.join(ROOT, 'games/data/vocab'), pf = path.join(ROOT, 'tools/vocab/provenance.json')
  if (!fs.existsSync(pf)) return out
  const prov = JSON.parse(fs.readFileSync(pf, 'utf8')).words
  const g = { EnglishBank: { add (n, rows) { rows.forEach(r => { const p = prov[r[0]]; if (!p) throw new Error('shipped word without provenance: ' + r[0]); out.set(r[0], { w: r[0], m: r[1], pos: r[2], ex: r[3], exId: r[4], aud: r[5], art: r[6], level: n, rank: p.rank, rank0: p.freqRank, sources: p.sources, forms: p.forms, frozen: true }) }) } } }
  for (const f of fs.readdirSync(dir).filter(f => /^level-\d+\.js$/.test(f)).sort()) new Function('window', fs.readFileSync(path.join(dir, f), 'utf8'))(g)
  return out
}

export function readJSON (f) { return JSON.parse(fs.readFileSync(f, 'utf8')) }
export function writeJSON (f, v, pretty) { fs.writeFileSync(f, JSON.stringify(v, null, pretty ? 1 : 0) + '\n') }
export function work (name) { return path.join(WORK, name) }

// ban list: one word per line, '#' comments; sections are labels only
export function readBan (file = path.join(ROOT, 'tools/vocab/ban.txt')) {
  const out = new Set()
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const w = line.replace(/#.*/, '').trim().toLowerCase()
    if (w) out.add(w)
  }
  return out
}

// a meaning normalised for comparison: lower case, no brackets, no "ber-/me-" noise kept as is
export function normMeaning (s) {
  return String(s || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z\s,;/-]/g, ' ').replace(/\s+/g, ' ').trim()
}
export function meaningParts (s) {
  return normMeaning(s).split(/[,;/]/).map(x => x.trim()).filter(Boolean)
}
