#!/usr/bin/env node
// PRD-63 E2 (PRD-58 F4): timer work in a hidden tab, on EVERY game page (the list comes from readdirSync).
// qa-hidden-timers.mjs watches 3 pages by file; this one watches all of them by page:
//   the page's setInterval / setTimeout callbacks are wrapped, document.hidden is forced true, and for 3 s every DOM
//   read made from inside a timer callback counts as one unit of hidden work.
//   requestAnimationFrame is not counted: a real browser stops it in a hidden tab, a forced `hidden` does not.
// Ratchet (tools/hidden-timers-baseline.json): a page not in the list must do at most LIMIT units; a listed page may
// improve. A page that leaves the list must be removed from it (the list only shrinks).
//   QA_BASE=http://127.0.0.1:<port> node tools/qa-hidden-timers-all.mjs            gate
//   ... --baseline                                                               rewrite the list from this run
import fs from 'node:fs'
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const ROOT = new URL('..', import.meta.url).pathname, LIST = ROOT + 'tools/hidden-timers-baseline.json'
const LIMIT = 30                                   // units in 3 s: a clock that reads one node each second stays under it
const sleep = ms => new Promise(r => setTimeout(r, ms))
const pages = ['index.html'].concat(fs.readdirSync(ROOT + 'games').filter(n => n.endsWith('.html') && n !== 'blippi.html').sort().map(n => 'games/' + n))   // blippi frames another repo

function probe () {
  let H = false, depth = 0
  const work = { n: 0, by: {} }; window.__qaHidden = work
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => H })
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (H ? 'hidden' : 'visible') })
  window.__qaSetHidden = h => { H = h; document.dispatchEvent(new Event('visibilitychange')) }
  const wrap = name => {
    const real = window[name]
    window[name] = function (fn, ms) {
      if (typeof fn !== 'function') return real.apply(this, arguments)
      const where = ((new Error().stack || '').split('\n')[2] || '').replace(/^.*\//, '').replace(/\?[^:]*/, '').replace(/\)$/, '').slice(0, 60)
      const run = function () { depth++; run.where = where; const prev = window.__qaCur; window.__qaCur = where; try { return fn.apply(this, arguments) } finally { depth--; window.__qaCur = prev } }
      const a = [].slice.call(arguments); a[0] = run
      return real.apply(this, a)
    }
  }
  wrap('setInterval'); wrap('setTimeout')
  const spy = (o, name) => { const f = o[name]; if (typeof f !== 'function') return; o[name] = function () { if (H && depth > 0) { work.n++; const k = window.__qaCur || '?'; work.by[k] = (work.by[k] || 0) + 1 } return f.apply(this, arguments) } }
  spy(Document.prototype, 'getElementById'); spy(Document.prototype, 'querySelector'); spy(Document.prototype, 'querySelectorAll')
  spy(Element.prototype, 'querySelector'); spy(Element.prototype, 'querySelectorAll'); spy(Element.prototype, 'getAttribute')
  spy(Element.prototype, 'getBoundingClientRect'); spy(window, 'getComputedStyle')
}

const known = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')).pages : {}
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
const got = {}; let crashed = 0
for (const pg of pages) {
  const c = await b.createBrowserContext(), p = await c.newPage()
  try {
    await p.setViewport({ width: 390, height: 844 })
    await p.evaluateOnNewDocument(probe)
    await p.goto(BASE + '/' + pg, { waitUntil: 'load', timeout: 45000 })
    await sleep(2500)
    await p.evaluate(() => window.__qaSetHidden(true)); await sleep(400)       // let the page react to the event first
    await p.evaluate(() => { window.__qaHidden.n = 0; window.__qaHidden.by = {} })
    await sleep(3000)
    const w = await p.evaluate(() => window.__qaHidden)
    got[pg] = { n: w.n, top: Object.entries(w.by).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k, v]) => k + ' ' + v).join('; ') }
  } catch (e) { crashed++; got[pg] = { n: -1, top: String(e.message).slice(0, 80) } }
  await c.close()
}
await b.close()

const over = pages.filter(pg => got[pg].n > LIMIT)
if (process.argv.includes('--baseline')) {
  const out = {}; over.forEach(pg => { out[pg] = got[pg].n })
  fs.writeFileSync(LIST, JSON.stringify({ note: 'pages that still do timer work in a hidden tab (units in 3 s); the list may only shrink (PRD-63 E2)', limit: LIMIT, pages: out }, null, 2) + '\n')
  console.log(`baseline written: ${over.length} of ${pages.length} pages over ${LIMIT} units`)
}
let fail = 0
const fresh = over.filter(pg => !(pg in known)), healed = Object.keys(known).filter(pg => got[pg] && got[pg].n >= 0 && got[pg].n <= LIMIT), gone = Object.keys(known).filter(pg => !got[pg])
for (const pg of pages) if (got[pg].n > LIMIT || got[pg].n < 0) console.log(`  ${pg in known ? 'listed' : '✗ NEW '} ${pg}: ${got[pg].n} units (${got[pg].top})`)
const say = (c, m) => { if (!c) fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
say(pages.length >= 28 && crashed === 0, `E2a ${pages.length} pages watched (need 28), ${crashed} could not be loaded`)
say(fresh.length === 0, `E2b pages over ${LIMIT} units that are not on the list: ${fresh.length} ${fresh.join(', ')}`)
say(healed.length === 0 && gone.length === 0, `E2c listed pages that are now clean or gone (remove them from the list): ${healed.concat(gone).join(', ') || 'none'}`)
console.log(`qa-hidden-timers-all: ${fail ? fail + ' failed' : 'passed'}; ${over.length} of ${pages.length} pages still work while hidden, ${pages.length - over.length} clean`)
process.exit(fail ? 1 : 0)
