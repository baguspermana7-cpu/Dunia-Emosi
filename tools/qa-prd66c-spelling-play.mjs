#!/usr/bin/env node
// qa-prd66c-spelling-play — PRD-66C S1 law C5, in a real browser: a child opens two of the new Spelling Adventure
// categories (Park, Tools) on a phone held upright (390x844) and on its side (844x390), taps the first word, sees
// its picture (naturalWidth > 0) and spells it with finger drags until the celebration opens. 0 page errors and no
// response >= 400.
// Usage: QA_BASE=http://127.0.0.1:<port>/ node tools/qa-prd66c-spelling-play.mjs     Exit 1 on any failure.
import puppeteer from 'puppeteer'

const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8081/').replace(/\/?$/, '/')
const URL = BASE + 'games/ejaan-inggris.html'
const CATS = ['park', 'tools']
const VIEWS = [{ w: 390, h: 844 }, { w: 844, h: 390 }]
const IGNORE = /favicon\.ico/
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const law = (ok, msg) => { console.log(`  ${ok ? 'ok' : '✗'} ${msg}`); ok ? pass++ : fail++ }

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

async function dragLetter (page, letter, slot) {
  const tiles = await page.$$('#tray .tile:not(.used)')
  let from = null
  for (const t of tiles) if ((await t.evaluate(e => e.textContent)) === letter.toUpperCase()) { from = t; break }
  if (!from) return false
  const to = (await page.$$('#slots .slot'))[slot]
  const a = await from.boundingBox(), b = await to.boundingBox()
  if (!a || !b) return false
  const ax = a.x + a.width / 2, ay = a.y + a.height / 2, bx = b.x + b.width / 2, by = b.y + b.height / 2
  await page.touchscreen.touchStart(ax, ay)
  for (let i = 1; i <= 10; i++) await page.touchscreen.touchMove(ax + (bx - ax) * i / 10, ay + (by - ay) * i / 10)
  await page.touchscreen.touchEnd()
  await sleep(260)
  return true
}

try {
  for (const v of VIEWS) {
    const tag = `${v.w}x${v.h}`
    const page = await browser.newPage()
    const cdp = await page.createCDPSession()
    await cdp.send('Network.setBypassServiceWorker', { bypass: true })
    await page.emulate({
      viewport: { width: v.w, height: v.h, deviceScaleFactor: 1, isMobile: true, hasTouch: true, isLandscape: v.w > v.h },
      userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',
    })
    const errors = [], bad = []
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 140)))
    page.on('console', m => { if (m.type() === 'error' && !IGNORE.test(m.text()) && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 140)) })
    page.on('response', r => { if (r.status() >= 400 && !IGNORE.test(r.url())) bad.push(r.url().replace(BASE, '') + ' ' + r.status()) })
    page.on('requestfailed', r => { if (!IGNORE.test(r.url())) bad.push(r.url().replace(BASE, '') + ' failed') })
    // the new words have no voice (owner 2026-12-06: no TTS): the page must not ask for any of their clips
    const clipReq = []
    page.on('request', r => { const m = /assets\/spelling\/audio\/(?:words|definitions|sentences)\/([a-z]+)\.webm/.exec(r.url()); if (m) clipReq.push(m[1]) })
    await page.goto(URL, { waitUntil: 'load', timeout: 120000 })
    await page.waitForFunction(() => typeof window.__g27 === 'object', { timeout: 25000 })
    await page.evaluate(() => window.__g27.reset())
    await sleep(800)
    await page.tap('#btn-play'); await sleep(600)
    for (const cat of CATS) {
      await page.evaluate(() => { window.__g27.closeAll(); window.__g27.show('scr-category') })
      await sleep(400)
      const card = await page.$(`#cat-grid .card.cat-${cat}`)
      law(!!card, `${tag} ${cat}: the menu has its card`)
      if (!card) continue
      await card.scrollIntoView(); await sleep(200)
      await card.tap()
      await page.waitForFunction(() => document.body.getAttribute('data-scr') === 'scr-words', { timeout: 8000 }).catch(() => {})
      await sleep(600)
      const first = await page.$('#word-grid .wcard:not(.soon)')
      law(!!first, `${tag} ${cat}: the word list opens`)
      if (!first) continue
      await first.tap(); await sleep(1100)
      const st = await page.evaluate(() => window.__g27.state())
      await page.waitForFunction(() => { const i = document.getElementById('word-pic'); return i && i.complete }, { timeout: 15000 }).catch(() => {})
      const pic = await page.evaluate(() => { const i = document.getElementById('word-pic'); return { w: i.naturalWidth, src: i.getAttribute('src') } })
      law(st.cat === cat && !!st.word, `${tag} ${cat}: a round starts (${st.word})`)
      law(pic.w > 0, `${tag} ${cat}: the picture of "${st.word}" loads (naturalWidth ${pic.w}, ${pic.src.replace(/^.*\/assets\//, 'assets/')})`)
      for (let i = 0; i < (st.word || '').length; i++) {
        const now = await page.evaluate(() => window.__g27.state())
        if (now.placed[i]) continue
        await dragLetter(page, st.word[i], i)
      }
      await page.waitForFunction(() => document.getElementById('ov-ok').classList.contains('show'), { timeout: 8000 }).catch(() => {})
      const done = await page.evaluate(() => ({ st: window.__g27.state(), ok: document.getElementById('ov-ok').classList.contains('show') }))
      law(done.ok && done.st.placed.join('') === st.word,
        `${tag} ${cat}: "${st.word}" spelled by finger drags (${done.st.placed.map(c => c || '_').join('')}), the celebration ${done.ok ? 'opens' : 'did NOT open'}`)
      await page.evaluate(() => window.__g27.closeAll())
      await sleep(500)
    }
    await sleep(500)
    law(errors.length === 0, `${tag}: 0 page errors${errors.length ? ': ' + errors.join(' | ') : ''}`)
    law(bad.length === 0, `${tag}: 0 failed requests (no response >= 400, none aborted)${bad.length ? ': ' + bad.slice(0, 8).join(', ') : ''}`)
    const silent = new Set(await page.evaluate(() => window.SpellingData.WORDS.filter(x => x.clip === false).map(x => x.w)))
    const asked = [...new Set(clipReq.filter(w => silent.has(w)))]
    law(silent.size >= 250 && asked.length === 0, `${tag}: 0 clip requests for the ${silent.size} words without a voice${asked.length ? ': ' + asked.slice(0, 8).join(', ') : ''}`)
    await page.close()
  }
} finally {
  await browser.close()
}
console.log(`qa-prd66c-spelling-play: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
