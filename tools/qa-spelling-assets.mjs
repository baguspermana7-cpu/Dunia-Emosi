// G27 asset + audio coverage. The gate that would have caught the two files
// the Film installer never downloaded, applied before the game ships rather
// than after a child finds the gap:
//   1. every asset the PAGE and the LOGIC reference exists on disk
//   2. every word has a picture AND a pronunciation clip
//   3. every letter a-z has a clip (the tray can offer any of them)
//   4. no clip is silent or a duplicate of another
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const ROOT = path.resolve(new URL('.', import.meta.url).pathname, '..')
const fails = []
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails.push(msg) }
const exists = p => fs.existsSync(path.join(ROOT, p))

// ---- 1. references in the page + logic --------------------------------
const html = fs.readFileSync(path.join(ROOT, 'games/ejaan-inggris.html'), 'utf8')
const js = fs.readFileSync(path.join(ROOT, 'games/ejaan-inggris.js'), 'utf8')
const refs = new Set()
for (const m of html.matchAll(/\.\.\/(assets\/spelling\/[A-Za-z0-9._/-]+\.(?:webp|ttf))/g)) refs.add(m[1])
// url('ui/x.webp') style references in the logic
for (const m of js.matchAll(/url\('([A-Za-z0-9._/-]+\.webp)'\)/g)) refs.add('assets/spelling/' + m[1])
const missingRefs = [...refs].filter(p => !exists(p))
check(refs.size > 20, `page and logic reference ${refs.size} assets`)
check(missingRefs.length === 0,
  `every referenced asset exists${missingRefs.length ? ' — MISSING: ' + missingRefs.join(', ') : ''}`)

// ---- 2 + 3. word pictures, word clips, letter clips --------------------
global.window = global
const D = (await import(path.join(ROOT, 'games/data/spelling-data.js'))).default || global.SpellingData
const noPic = D.WORDS.filter(w => !exists(D.picPath(w))).map(w => w.w)
// the 2026-10-06 categories carry an owner-art icon (iconSrc); the first ones keep assets/spelling/cat/<icon>.webp
const noIco = D.CATEGORIES.filter(c => !exists(c.iconSrc || `assets/spelling/cat/${c.icon}.webp`)).map(c => c.key)
check(noIco.length === 0, `every category has its icon${noIco.length ? ' — MISSING: ' + noIco.join(', ') : ''}`)
const noTxt = D.WORDS.filter(w => !w.clue || !w.say || !w.id || w.say.toLowerCase().indexOf(w.w) < 0).map(w => w.w)
check(noTxt.length === 0, `every word has a meaning, a definition and a sentence that says it${noTxt.length ? ' — BAD: ' + noTxt.join(', ') : ''}`)
const dup = D.WORDS.map(w => w.w).filter((w, i, a) => a.indexOf(w) !== i)
check(dup.length === 0, `no word appears twice${dup.length ? ' — ' + dup.join(', ') : ''}`)
// PRD-66C S1: a word with clip:false has no voice (owner 2026-12-06: no new TTS); the page asks for none of its clips
const VOICED = D.WORDS.filter(w => w.clip !== false)
const noAud = VOICED.filter(w => !exists(`assets/spelling/audio/words/${w.w}.webm`)).map(w => w.w)
check(D.WORDS.length >= 30, `word list has ${D.WORDS.length} words`)
check(noPic.length === 0, `every word has a picture${noPic.length ? ' — MISSING: ' + noPic.join(', ') : ''}`)
check(noAud.length === 0, `every voiced word (${VOICED.length} of ${D.WORDS.length}) has a pronunciation clip${noAud.length ? ' — MISSING: ' + noAud.join(', ') : ''}`)
const letters = 'abcdefghijklmnopqrstuvwxyz'.split('')
const noL = letters.filter(l => !exists(`assets/spelling/audio/letters/${l}.webm`))
check(noL.length === 0, `every letter a-z has a clip${noL.length ? ' — MISSING: ' + noL.join(', ') : ''}`)

// every category the data offers as ready must actually have words
const emptyReady = D.CATEGORIES.filter(c => c.ready && D.list(c.key).length === 0).map(c => c.key)
check(emptyReady.length === 0,
  `no category is offered with zero words${emptyReady.length ? ' — EMPTY: ' + emptyReady.join(', ') : ''}`)

// the owner asked for every "Segera Hadir" card to be built: none may remain
const soon = D.CATEGORIES.filter(c => !c.ready).map(c => c.key)
check(soon.length === 0, `no category is still "Segera Hadir"${soon.length ? ' — ' + soon.join(', ') : ''}`)

// ---- 3b. every clip on disk is one that PASSED the ASR check -----------
// tools/spelling_tts.py renders each clip, round-trips it through Whisper and
// records the sha1 of every clip that came back as the right letter/word. A
// clip whose bytes are not in that manifest was never verified -- the old
// clips said "uh-BEE" for B and failed 29 of 58 checks while every gate here
// stayed green, because a gate that checks a file EXISTS cannot hear it.
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/spelling/audio/verified.json'), 'utf8'))
const unverified = []
const POSES = [...new Set(D.WORDS.map(w => w.pos))]
const missingAsk = D.WORDS.filter(w => !w.pos || !w.say || !w.clue).map(w => w.w)
check(missingAsk.length === 0, `every word answers the spelling-bee asks (definition, part of speech, sentence)${missingAsk.length ? ' — ' + missingAsk.join(', ') : ''}`)
const spoil = D.WORDS.filter(w => new RegExp('\\b' + w.w, 'i').test(w.clue)).map(w => w.w)
check(spoil.length === 0, `no definition says its own word${spoil.length ? ' — ' + spoil.join(', ') : ''}`)
const noWordInSay = D.WORDS.filter(w => !new RegExp('\\b' + w.w + '\\b', 'i').test(w.say)).map(w => w.w)
check(noWordInSay.length === 0, `every sentence uses its word${noWordInSay.length ? ' — ' + noWordInSay.join(', ') : ''}`)
const TEXT = { definitions: w => D.find(w).clue, sentences: w => D.find(w).say }
for (const [dir, keys] of [['letters', letters], ['words', VOICED.map(w => w.w)], ['definitions', VOICED.map(w => w.w)],
  ['sentences', VOICED.map(w => w.w)], ['pos', POSES]]) {
  for (const k of keys) {
    const f = path.join(ROOT, `assets/spelling/audio/${dir}/${k}.webm`)
    if (!fs.existsSync(f)) { unverified.push(`${dir}/${k} (missing)`); continue }
    const h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex')
    const m = manifest[`${dir}/${k}`]
    if (!m || m.sha1 !== h) unverified.push(`${dir}/${k}`)
    else if (TEXT[dir] && m.text !== TEXT[dir](k)) unverified.push(`${dir}/${k} (text changed since render)`)
  }
}
check(unverified.length === 0,
  `every clip passed the ASR pronunciation check${unverified.length ? ' — UNVERIFIED: ' + unverified.join(', ') : ''}`)

// ---- 4. clips must not be empty or duplicates --------------------------
const clipDir = p => fs.readdirSync(path.join(ROOT, p)).map(f => path.join(ROOT, p, f))
const all = ['letters', 'words', 'definitions', 'sentences', 'pos'].filter(d => fs.existsSync(path.join(ROOT, 'assets/spelling/audio', d))).flatMap(d => clipDir('assets/spelling/audio/' + d))
const tiny = all.filter(f => fs.statSync(f).size < 700).map(f => path.basename(f))
check(tiny.length === 0, `no clip is suspiciously small${tiny.length ? ' — ' + tiny.join(', ') : ''}`)
const byHash = new Map()
for (const f of all) {
  const h = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex')
  if (!byHash.has(h)) byHash.set(h, [])
  byHash.get(h).push(path.basename(f))
}
const dupes = [...byHash.values()].filter(v => v.length > 1)
check(dupes.length === 0, `no two clips are byte-identical${dupes.length ? ' — ' + dupes.map(d => d.join('=')).join(' | ') : ''}`)

console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASS')
process.exit(fails.length ? 1 : 0)
