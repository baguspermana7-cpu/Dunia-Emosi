#!/usr/bin/env node
// Bengkel Balok feeds the shared reward book, in a real browser. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-bengkel-reward.mjs
//   R1 the first block placed by a tap on the canvas adds exactly one bengkel_* badge to the book and says so on screen;
//      clearing the canvas and placing a block again (also after a reload) adds none
//   R2 0 page errors at 390x844
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })

// the book module arrives lazily with the first DuniaEmit; wait for it, then read this game's entries
const book = async p => {
  await p.waitForFunction(() => window.RewardBook, { timeout: 4000 }).catch(() => {})
  // no emit on this page load (after a reload): bring the book in through the page's own loader to read it
  await p.evaluate(() => window.RewardBook || !window.DuniaLoad ? null : new Promise(r => window.DuniaLoad('reward-book.js', r)))
  return p.evaluate(() => (window.RewardBook ? window.RewardBook.list() : []).filter(e => e.src === 'bengkel').map(e => e.id + '|' + e.title))
}
const ready = p => p.waitForFunction(() => { const n = document.getElementById('stamp-name'); return n && n.textContent && n.textContent !== 'Memuat katalog' && window.render_game_to_text }, { timeout: 15000 })
async function tap (p, dx) {
  const r = await p.evaluate(() => { document.getElementById('notice').textContent = ''   /* an earlier line stays 2.7 s */; const c = document.getElementById('world').getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height / 2 } })
  await p.mouse.click(r.x + dx, r.y)
  await sleep(250)
  return p.evaluate(() => document.getElementById('notice').textContent)
}

try {
  const c = await b.createBrowserContext(), p = await c.newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e.message).slice(0, 140)))
  await p.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true })
  await p.goto(BASE + '/games/bengkel-balok.html', { waitUntil: 'load' })
  await ready(p)
  const before = await book(p)
  const said1 = await tap(p, 0)
  const placed = await p.evaluate(() => JSON.parse(window.render_game_to_text()).stamps.length)
  const got1 = await book(p)
  const said2 = await tap(p, 60)                       // a second block: not a first any more
  await p.click('#clear'); await p.click('#clear'); await sleep(200)
  const said3 = await tap(p, 0)                        // the first block again on an empty canvas
  await p.reload({ waitUntil: 'load' }); await ready(p)
  await p.click('#clear'); await p.click('#clear'); await sleep(200)
  const said4 = await tap(p, 0)
  const got2 = await book(p)
  const first = got2.filter(e => /^bengkel_balok_pertama\|/.test(e))
  ok(before.length === 0 && placed === 1 && got1.length === 1 && /^bengkel_/.test(got1[0]) && /Lencana baru di buku koleksi/.test(said1) &&
    first.length === 1 && got2.length === 1 && ![said2, said3, said4].some(s => /Lencana baru/.test(s)),
  `R1: badges before ${before.length}; after the first block (${placed} placed): ${got1.join(' ; ') || 'none'}; screen said "${said1}"; after a second block, a cleared canvas and a reload: ${got2.join(' ; ') || 'none'} (screen: "${said2}" / "${said3}" / "${said4}")`)
  ok(errs.length === 0, `R2 390x844: page errors ${errs.length} ${errs[0] || ''}`)
  await c.close()
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e.stack || e).slice(0, 400)) }
await b.close()
console.log(`qa-bengkel-reward: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
