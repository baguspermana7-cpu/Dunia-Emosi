// PRD-66B step 07: a picture only where a concrete noun ALREADY has art on disk. Allowed sources (owner decision
// 2026-12-06): the curated English picture map (games/data/english-pics.js) when its file lies in an allowed folder,
// then a file named exactly after the word in assets/english/pics, assets/spelling/{obj,shape,prop} or the real-object
// folders of assets/db/lib (game sprite folders are excluded: their file names are roles, "side", "joke", "cash").
// No emoji, no generated art, no TTS. Words without a picture get none.
// Run AFTER 05 (reads leveled.json); 06-audience reads the pictures. Output: $VOCAB_WORK/art.json {word: path}
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, readJSON, writeJSON, work } from './lib.mjs'

const ALLOWED = [/^assets\/english\/pics\//, /^assets\/spelling\/(obj|shape|prop)\//,
  /^assets\/db\/lib\/(animal|animals|food|nature|people|real|school|things|toys|vehicles|park|sd)\//]
const ok = p => ALLOWED.some(r => r.test(p)) && fs.existsSync(path.join(ROOT, p))

const g = {}
new Function('w', fs.readFileSync(path.join(ROOT, 'games/data/english-pics.js'), 'utf8').replace(/^\/\*[\s\S]*?\*\//, '').replace(/^\s*\(function \(w\) \{/, '').replace(/\}\)\([^)]*\);?\s*$/, ''))(g)
const curated = g.EnglishPics || {}

const files = {}
function walk (d) {
  for (const f of fs.readdirSync(path.join(ROOT, d))) {
    const p = d + '/' + f
    if (fs.statSync(path.join(ROOT, p)).isDirectory()) walk(p)
    else if (p.endsWith('.webp') && ok(p)) { const b = path.basename(p, '.webp'); (files[b] = files[b] || []).push(p) }
  }
}
for (const d of ['assets/english/pics', 'assets/spelling', 'assets/db/lib']) walk(d)

const art = {}
for (const w of readJSON(work('leveled.json'))) {
  if (w.pos !== 'n') continue
  const c = curated[w.w] && curated[w.w][0]
  const p = c && ok(c) ? c : (files[w.w] || []).sort()[0]
  if (p) art[w.w] = p
}
writeJSON(work('art.json'), art)
console.log(`pictures: ${Object.keys(art).length} nouns have art on disk`)
