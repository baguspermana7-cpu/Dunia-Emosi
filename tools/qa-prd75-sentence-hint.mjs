#!/usr/bin/env node
// PRD-75 (owner 2026-12-07 on "Susun dalam bahasa Inggris": "soalnya sulit perlu di kasih hint tapi bentuknya suara
// aja. Jadi sekalian belajar listening"): a compose question offers its English sentence as sound only.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd75-sentence-hint.mjs
//   H1 every compose seam question (tiers 1-5) whose sentence has a clip shows "Dengar kalimatnya"; a tap plays
//      assets/english/audio/sentences/<sha1-12 of the sentence>.webm (200), also while the voice is muted
//   H2 the hint is sound only: the English sentence is nowhere in the page text before "Periksa"
//   H3 the hint is free and stays: "Bantuan" keeps its count after taps, the button is still there after the answer
//   H4 a sentence without a clip shows no button (index emptied)
//   H5 the index is current (tools/build-english-sentence-audio.mjs --check) and every listed clip exists,
//      matches its sha1 and is <= 40 kB (PRD-71 S8)
//   H7 (owner 2026-12-14 "Suara itu harusnya utk 1 kalimat") after the answer, the result box offers "Dengar kalimatnya"
//      for a sentence with a clip, and a tap plays that sentence's clip (not the key word)
//   H6 0 page errors, 0 sideways scroll at 390x844 and 844x390
import puppeteer from 'puppeteer'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const PAGE = BASE + '/games/english-adventure.html'
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sha12 = t => crypto.createHash('sha1').update(t, 'utf8').digest('hex').slice(0, 12)

// H5 (static)
let check = ''
try { check = execFileSync('node', ['tools/build-english-sentence-audio.mjs', '--check'], { encoding: 'utf8' }).trim() } catch (e) { check = String(e.stdout || e.message).trim() }
const w = {}; new Function('window', fs.readFileSync('games/data/english-sentence-audio.js', 'utf8'))(w)
const keys = (w.EnglishSentenceAudio || '').match(/.{12}/g) || []
const man = JSON.parse(fs.readFileSync('assets/english/audio/sentences.json', 'utf8'))
const badClip = keys.filter(k => { const p = 'assets/english/audio/sentences/' + k + '.webm'; if (!fs.existsSync(p)) return true; const b = fs.readFileSync(p); return b.length > 40000 || crypto.createHash('sha1').update(b).digest('hex') !== (man[k] || {}).sha1 })
ok(/current/.test(check) && keys.length > 0 && !badClip.length, `H5 index: ${check}; listed ${keys.length}, missing/changed/too big ${badClip.length} ${badClip.slice(0, 3).join(' ')}`)
const have = new Set(keys)

const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
async function open (q, w, h, empty) {
  const p = await b.newPage(), errs = [], got = []
  p.on('pageerror', e => errs.push(String(e.message).slice(0, 120)))
  p.on('response', r => { if (/\/sentences\/[0-9a-f]{12}\.webm/.test(r.url())) got.push(r.status() + ' ' + r.url().split('/').pop().split('?')[0]) })
  await p.evaluateOnNewDocument(e => {
    window.__played = []
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () { window.__played.push(this.currentSrc || this.src); return play.call(this) }
    if (e) Object.defineProperty(window, 'EnglishSentenceAudio', { value: '', writable: false })   // H4: no clips at all
  }, !!empty)
  await p.setViewport({ width: w, height: h, isMobile: w < 1000, hasTouch: true })
  await p.goto(PAGE + q, { waitUntil: 'load' })
  await p.waitForFunction(() => window.__english && window.__english.lesson() && window.__english.lesson().q && window.__english.lesson().q.kind === 'compose', { timeout: 20000 })
  await p.waitForFunction(() => typeof window.EnglishSentenceAudio === 'string', { timeout: 10000 })
  await sleep(400)
  return { p, errs, got }
}
const cur = p => p.evaluate(() => { const L = window.__english.lesson(); return { en: L.list[L.i].row.en, i: L.i, help: L.helpLeft, btn: !!document.querySelector('#en-listen[data-sent]'), key: (document.querySelector('#en-listen[data-sent]') || {}).dataset?.sent || '', text: document.body.innerText, sx: document.documentElement.scrollWidth - innerWidth } })

try {
  for (const [vw, vh] of [[390, 844], [844, 390]]) {
    const tag = `${vw}x${vh}`, seen = [], missed = [], leaked = [], played = [], kept = [], helps = [], fbBad = []
    let fbOk = 0
    let errs = 0, sx = 0, tested = 0
    for (let tier = 1; tier <= 5; tier++) {
      const o = await open('?ex=compose&tier=' + tier, vw, vh)
      await o.p.evaluate(() => window.DuniaVoice.setMuted(true))
      for (let n = 0; n < 3; n++) {
        const s = await cur(o.p)
        const want = have.has(sha12(s.en))
        if (want !== s.btn || (s.btn && s.key !== sha12(s.en))) missed.push(`${s.en} (clip ${want}, button ${s.btn})`)
        const sentence = s.en.replace(/[.?!]$/, '')
        if (s.text.includes(sentence)) leaked.push(s.en)
        if (s.btn) {
          tested++
          await o.p.click('#en-listen'); await sleep(700); await o.p.click('#en-listen'); await sleep(500)
          const pl = await o.p.evaluate(() => window.__played.slice(-1)[0] || '')
          if (!pl.includes('/sentences/' + s.key + '.webm')) played.push(`${s.en}: played ${pl.split('/').pop() || 'nothing'}`)
          const after = await cur(o.p); if (after.help !== s.help) helps.push(`${s.en}: Bantuan ${s.help} -> ${after.help}`)
          // answer it (right), then the button must still be there
          await o.p.evaluate(() => { const L = window.__english.lesson(), ex = L.list[L.i].ex
            const need = ex.answer.slice(ex.fixed).filter((x, k) => k + ex.fixed !== ex.typeAt)
            for (const word of need) { const t = [...document.querySelectorAll('#en-bank [data-tile]:not(:disabled)')].find(t => t.textContent === word.replace(/[.?!,]$/, '')); if (t) t.click() }
            if (L.q.inp) { L.q.inp.value = ex.answer[ex.typeAt]; L.q.inp.dispatchEvent(new Event('input', { bubbles: true })) }
            document.getElementById('en-check').click() })
          await sleep(400)
          if (!(await o.p.$('#en-listen[data-sent]'))) kept.push(s.en)
          const fbBtn = await o.p.$('#en-fb #en-hear-s[data-sent="' + s.key + '"]'), closed = !!(await o.p.$('#en-next:not([hidden])'))
          if (!closed) { /* the scripted answer did not close the question (a retry is open): nothing to offer yet */ }
          else if (!fbBtn) fbBad.push(s.en + ': no "Dengar kalimatnya" after the answer')
          else { await fbBtn.click(); await sleep(400); const pl2 = await o.p.evaluate(() => window.__played.slice(-1)[0] || ''); if (pl2.includes('/sentences/' + s.key + '.webm')) fbOk++; else fbBad.push(s.en + ': played ' + (pl2.split('/').pop() || 'nothing')) }
        } else {
          await o.p.evaluate(() => { const L = window.__english.lesson(); L.q.built = []; document.getElementById('en-check').disabled = false; document.getElementById('en-check').click() })
          await sleep(300)
        }
        seen.push(s.en); sx = Math.max(sx, s.sx)
        const nx = await o.p.$('#en-next:not([hidden])'); if (!nx || n === 2) break
        await nx.click(); await sleep(500)
        if (!(await o.p.evaluate(() => window.__english.lesson().q.kind === 'compose'))) break
      }
      const bad = o.got.filter(g => !g.startsWith('200') && !g.startsWith('206'))
      if (bad.length) played.push('requests ' + bad.join(' '))
      errs += o.errs.length
      await o.p.close()
    }
    ok(tested >= 5 && !missed.length && !played.length, `H1 ${tag}: ${seen.length} compose questions, ${tested} with a clip played while muted; button without clip or clip without button ${missed.length} ${missed[0] || ''}; wrong or failed play ${played.length} ${played[0] || ''}`)
    ok(!leaked.length, `H2 ${tag}: English sentence shown as text before checking ${leaked.length} ${leaked[0] || ''}`)
    ok(!helps.length && !kept.length, `H3 ${tag}: Bantuan used by the hint ${helps.length} ${helps[0] || ''}; button gone after the answer ${kept.length} ${kept[0] || ''}`)
    ok(fbOk >= 5 && !fbBad.length, `H7 ${tag}: after the answer ${fbOk} sentences offered and played whole from the result box; bad ${fbBad.length} ${fbBad[0] || ''}`)
    ok(!errs && sx <= 0, `H6 ${tag}: page errors ${errs}, sideways scroll ${sx}`)
  }
  const e = await open('?ex=compose&tier=1', 390, 844, true)
  const s = await cur(e.p)
  ok(!s.btn, `H4 no clip: "${s.en}" shows a listen button ${s.btn}`)
  await e.p.close()
} finally { await b.close() }
console.log(`qa-prd75-sentence-hint: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
