#!/usr/bin/env node
// PRD-73 (owner 2026-12-07: "Klw level anak itu juga kasih gambar atau dekorasi agar menarik", "Polish more"):
// Kosakata lessons for children are decorated, the adult's stay plain. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd73-kid-deco.mjs
//   C1 a child's lesson card carries its unit's scene band (the picture loads, 0 failed requests); an adult's has none
//   C2 a child's example sentence carries its picture INSIDE the sentence box (Kata umum 2: at least 2 of the first 3
//      new words, visible in portrait); the word's own picture slot never shows a sentence picture ("to" is not a
//      school); where the sentence is hidden (short landscape card) its picture is hidden with it
//   C3 the band never sits under text: the English word and the meaning start below the band's solid part
//   C4 0 page errors, 0 sideways scroll; at 390x844 and 844x390
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })

async function lesson (w, h, mode, unitRe) {
  const p = await b.newPage(), errs = [], bad = []
  p.on('pageerror', e => errs.push(String(e.message).slice(0, 120)))
  p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().split('/').slice(-2).join('/')) })
  await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
  await p.goto(BASE + '/games/english-kosakata.html', { waitUntil: 'load' })
  await p.click(`[data-mode="${mode}"]`)
  await p.waitForFunction(() => { const k = window.__kosakata, s = window.EnglishBankShipped; return k.bank && s && k.bank().loaded.length === s.levels.length }, { timeout: 30000 })
  const n = await p.evaluate(re => { const n = [...document.querySelectorAll('.kv-node:not([disabled])')].find(n => new RegExp(re).test(n.getAttribute('aria-label'))); return n ? +n.dataset.level : 0 }, unitRe)
  await p.click(`.kv-node[data-level="${n}"]`); await sleep(300); await p.click('#kv-start'); await sleep(900)
  return { p, errs, bad, n }
}
const look = p => p.evaluate(() => {
  const st = document.querySelector('.kv-stage'), be = getComputedStyle(st, '::before'), sr = st.getBoundingClientRect()
  const url = (be.backgroundImage.match(/url\("?([^")]+)/) || [])[1] || ''
  const solid = be.content !== 'none' && url ? sr.top + parseFloat(be.height) * 0.55 : sr.top
  const text = ['.kv-en', '.kv-id'].map(s => st.querySelector(s)).filter(Boolean).map(e => Math.round(e.getBoundingClientRect().top))
  const s = window.__kosakata.step(), w = s && s.en ? window.EnglishBank.lookup(s.en) : null
  return { url, solid: Math.round(solid), textTop: text.length ? Math.min(...text) : 9e9, t: s && s.t, en: s && s.en, ex: !!st.querySelector('.kv-ex .kv-ex-art'), exShown: !!(st.querySelector('.kv-ex .kv-ex-art') || {}).offsetHeight,
    inSlot: !!st.querySelector('.kv-art .kv-ex-art, .kv-art.kv-ex-art'), letter: !!st.querySelector('.kv-letter'),
    plan: w && window.EnglishArt ? window.EnglishArt.plan(w.ex || '', window.EnglishPics || {}).length : 0, sx: document.documentElement.scrollWidth - innerWidth }
})

try {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const tag = `${w}x${h}`
    const k = await lesson(w, h, 'sd', 'Kata umum 2, bagian 1,')
    const seen = [], under = []
    for (let i = 0; i < 4; i++) {   // 3 new-word cards, then the first question (its word sits mid-card)
      const s = await look(k.p); if (i < 3) seen.push(s)
      if (s.textTop < s.solid) under.push(`${s.t} ${s.en} text at ${s.textTop} < band ${s.solid}`)
      if (i < 3) { await k.p.click('#kv-go'); await sleep(450) }
    }
    const loaded = seen[0].url ? await k.p.evaluate(u => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = u }), seen[0].url) : 0
    ok(!!seen[0].url && loaded > 0 && !k.bad.length, `C1 ${tag} child: scene band ${seen[0].url.split('/').pop() || 'none'} (${loaded} px wide), failed requests ${k.bad.length} ${k.bad[0] || ''}`)
    const meet = seen.filter(s => s.t === 'meet'), ex = meet.filter(s => s.ex).length, missed = meet.filter(s => !s.ex && s.plan > 0).map(s => s.en)
    const shown = meet.filter(s => s.exShown).length, slot = meet.filter(s => s.inSlot).map(s => s.en), tall = h > 520
    ok(ex >= 2 && !missed.length && !slot.length && (tall ? shown === ex : shown === 0),
      `C2 ${tag} child: ${ex} of the first 3 sentences carry a picture (${meet.map(s => s.en + (s.ex ? ':pic' : '')).join(' ')}), visible ${shown} (want ${tall ? ex : 0}); sentence picture in the word slot: ${slot.join(' ') || 'none'}; sentence with a picture left bare: ${missed.join(' ') || 'none'}`)
    ok(!under.length, `C3 ${tag} child: text starts below the band's solid part on ${4 - under.length} of 4 cards ${under[0] || ''}`)
    ok(!k.errs.length && seen.every(s => s.sx <= 0), `C4 ${tag} child: page errors ${k.errs.length} ${k.errs[0] || ''}, sideways scroll ${Math.max(...seen.map(s => s.sx))}`)
    await k.p.close()
    const a = await lesson(w, h, 'dewasa', 'Kata umum 2, bagian 1,')
    const s = await look(a.p)
    ok(!s.url && !s.ex, `C1 ${tag} adult: scene band ${s.url || 'none'}, example picture ${s.ex}`)
    await a.p.close()
  }
} finally { await b.close() }
console.log(`qa-prd73-kid-deco: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
