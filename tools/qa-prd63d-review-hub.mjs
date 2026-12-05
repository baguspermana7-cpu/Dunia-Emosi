#!/usr/bin/env node
// PRD-63 63D D3 in the hub: a wrong word enters the review queue, does not return the same day, returns once two
// days later, never for a round whose pool lacks it; the parent dashboard counts and names it.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd63d-review-hub.mjs
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] }), p = await b.newPage(), errs = []
p.on('pageerror', e => errs.push(e.message.slice(0, 120)))
await p.goto(BASE + '/index.html', { waitUntil: 'load' })
await p.waitForFunction(() => window.DuniaReview && window.DuniaBus && typeof duniaRevPick === 'function', { timeout: 15000 }).catch(() => {})
const r = await p.evaluate(() => {
  if (!window.DuniaReview) return 'DuniaReview missing'
  const pool = [{ word: 'BOLA' }, { word: 'KUCING' }, { word: 'IKAN' }], m = (w, K) => w.word === K
  window.DuniaBus.emit('answer', { game: 'g7', domain: 'bahasa', skill: 'gambar', item: 'KUCING', ok: false, tries: 1, ms: 900 })
  const stored = Object.values(window.DuniaReview.items()).map(i => (i.k || 'math') + ':' + (i.item || ''))
  const today = duniaRevPick('kata', pool, m)
  const RealDate = Date, shift = 2 * 864e5
  window.Date = class extends RealDate { constructor (...a) { if (a.length) super(...a); else super(RealDate.now() + shift) } static now () { return RealDate.now() + shift } }
  const picks = []
  for (let i = 0; i < 5; i++) { const r = duniaRevPick('kata', pool, m); picks.push(r ? r.word : null); window.DuniaBus.emit('answer', { game: 'g7', domain: 'bahasa', skill: 'gambar', item: 'BOLA', ok: true, tries: 1, ms: 500 }) }
  const outside = duniaRevPick('kata', [{ word: 'BOLA' }], m)
  const dm = window.DashInsight.model(); return { stored, today: today && today.word, picks, outside, due: dm.due, dueText: dm.dueItems }
})
const good = r && r.stored && r.stored.join() === 'kata:KUCING' && r.today === null && r.picks.join() === 'KUCING,,,,' && r.outside === null && r.due === 1 && String(r.dueText) === 'kata KUCING' && errs.length === 0
console.log((good ? '  ok ' : '  ✗ ') + 'D3 hub: ' + JSON.stringify(r) + ' page errors ' + errs.length + ' ' + (errs[0] || ''))
await b.close()
console.log(`qa-prd63d-review-hub: ${good ? 1 : 0} passed, ${good ? 0 : 1} failed`)
process.exit(good ? 0 : 1)
