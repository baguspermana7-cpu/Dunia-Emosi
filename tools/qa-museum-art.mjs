/* B-290 — Museum Ambarawa real character art probe.
   Verifies: gallery cards render the mapped TRAIN_WORLD sprites (natural-size
   loaded <img>s, mirrored to face right), detail modal + hero banner show real
   art, every card has art or the procedural-SVG fallback, and the page stays at
   0 non-asset console errors.
   v66.0g: the counts were fixed at 36 cards / 33 art / 3 SVG; the gallery has 60 cards, all with art, and a
   non-featured train opens #g18-light-modal, so the gate checks invariants instead of a frozen count.
   Screenshots: tools/qa-out/museum-gallery.png / museum-modal.png / museum-hero.png */
import puppeteer from 'puppeteer'
import fs from 'node:fs'
fs.mkdirSync('tools/qa-out', { recursive: true })   // a fresh CI checkout has no qa-out
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })
const p = await b.newPage(); await p.setViewport({ width: 820, height: 1180, deviceScaleFactor: 1 })
const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) }); p.on('pageerror', e => errs.push('PE:' + e.message))
await p.goto((process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '') + '/games/museum-kereta.html', { waitUntil: 'domcontentloaded', timeout: 30000 })
await new Promise(r => setTimeout(r, 2500))
// force lazy images in the grid to load
await p.evaluate(() => { document.querySelectorAll('.g18-card img').forEach(i => { i.loading = 'eager' }) })
await new Promise(r => setTimeout(r, 2500))

const stats = await p.evaluate(() => {
  const cards = [...document.querySelectorAll('.g18-card')]
  const imgs = [...document.querySelectorAll('.g18-card .g18-art img')]
  const loaded = imgs.filter(i => i.complete && i.naturalWidth > 10)
  const mirrored = imgs.filter(i => /scaleX\(-1\)/.test(i.getAttribute('style') || ''))
  const svgCards = cards.filter(c => c.querySelector('svg') && !c.querySelector('.g18-art'))
  return {
    cards: cards.length,
    artImgs: imgs.length,
    loaded: loaded.length,
    mirrored: mirrored.length,
    svgFallbackCards: svgCards.length,
    sampleSrcs: loaded.slice(0, 5).map(i => i.src.split('/').pop()),
    heroImg: (() => { const h = document.querySelector('#g18-gallery img[src*="252.webp"]'); return !!(h && h.complete && h.naturalWidth > 10) })()
  }
})
console.log('cards:', stats.cards, '| real-art imgs:', stats.artImgs, '| loaded:', stats.loaded,
  '| mirrored:', stats.mirrored, '| SVG-fallback cards:', stats.svgFallbackCards, '| hero art:', stats.heroImg)
console.log('sample srcs:', stats.sampleSrcs.join(' '))

let fail = 0
if (stats.cards < 36) { console.log('FAIL: expected at least 36 cards, got', stats.cards); fail++ }
if (stats.artImgs + stats.svgFallbackCards !== stats.cards) { console.log('FAIL: cards with neither art nor SVG:', stats.cards - stats.artImgs - stats.svgFallbackCards); fail++ }
if (stats.loaded !== stats.artImgs) { console.log('FAIL: broken art imgs:', stats.artImgs - stats.loaded); fail++ }
if (stats.mirrored !== stats.artImgs) { console.log('FAIL: unmirrored art imgs'); fail++ }
if (!stats.heroImg) { console.log('FAIL: hero banner art missing/broken'); fail++ }

await p.screenshot({ path: 'tools/qa-out/museum-hero.png' })
await p.evaluate(() => { const g = document.getElementById('g18-card-grid'); if (g) g.scrollIntoView() })
await new Promise(r => setTimeout(r, 600))
await p.screenshot({ path: 'tools/qa-out/museum-gallery.png' })

// open detail modal on B 2507 (index 0, mapped to w252) like a user click
const card = await p.$('.g18-card')
if (card) { const bb = await card.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2) }
await new Promise(r => setTimeout(r, 1200))
const modal = await p.evaluate(() => {
  // a featured train opens #g18-modal, the others #g18-light-modal (A-322)
  const m = document.querySelector('#g18-modal.open, #g18-light-modal.open')
  const img = m && m.querySelector('#g18-modal-emoji .g18-art img, #g18-light-hero img')
  return { open: !!m, img: !!(img && img.complete && img.naturalWidth > 10), src: img ? img.src.split('/').pop() : null }
})
console.log('modal open:', modal.open, '| modal real art:', modal.img, modal.src)
if (!modal.open || !modal.img) { console.log('FAIL: modal did not show real art'); fail++ }
await p.screenshot({ path: 'tools/qa-out/museum-modal.png' })

const realErrs = errs.filter(e => !/favicon|net::ERR|Failed to load resource/i.test(e))
console.log('non-asset console errors:', realErrs.length, realErrs.slice(0, 5))
if (realErrs.length) fail++
console.log(fail === 0 ? 'QA-MUSEUM-ART: PASS' : 'QA-MUSEUM-ART: FAIL (' + fail + ')')
await b.close()
process.exit(fail === 0 ? 0 : 1)
