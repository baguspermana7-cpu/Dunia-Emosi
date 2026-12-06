// PRD-68A performance census: one row per game page, CPU slowed 4x, 390x844, fresh profile.
// Usage: QA_BASE=http://127.0.0.1:8089 node tools/perf-census.mjs [out.json] [page.html ...]
// Measures load (LCP, bytes, JS bytes, requests), 10 s of running (fps median/p5, long tasks),
// tap latency (Event Timing, median of 10 taps in the play area), JS heap, DOM size, running animations.
// Headless + software compositing: compare before/after on this machine, never read as phone numbers.
import { readdirSync, writeFileSync } from 'node:fs'

const BASE = process.env.QA_BASE || 'http://127.0.0.1:8089'
const RUN_MS = Number(process.env.CENSUS_MS || 10000)
const [outArg, ...only] = process.argv.slice(2)
const out = outArg || 'perf-census.json'
const pages = only.length ? only : readdirSync('games').filter(f => f.endsWith('.html') && !f.startsWith('_')).sort()

const PROBE = () => {
  const s = window.__census = { lcp: 0, long: [], ev: [], frames: [] }
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) s.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true }) } catch (e) {}
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) s.long.push(e.duration) }).observe({ type: 'longtask', buffered: true }) } catch (e) {}
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'pointerdown' || e.name === 'click' || e.name === 'pointerup') s.ev.push(e.duration) }).observe({ type: 'event', durationThreshold: 16, buffered: true }) } catch (e) {}
}

const q = (a, p) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))] }

const { default: puppeteer } = await import('puppeteer')
const rows = []
for (const p of pages) {
  const GPU = process.env.CENSUS_GPU ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=' + process.env.CENSUS_GPU] : []
  const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output', ...GPU] })
  const row = { page: p }
  try {
    const pg = await b.newPage()
    await pg.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
    const cdp = await pg.createCDPSession()
    await cdp.send('Network.enable')
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    let bytes = 0, js = 0, reqs = 0
    const types = new Map()
    cdp.on('Network.responseReceived', e => types.set(e.requestId, e.type))
    cdp.on('Network.loadingFinished', e => { reqs++; bytes += e.encodedDataLength; if (types.get(e.requestId) === 'Script') js += e.encodedDataLength })
    const errs = []
    pg.on('pageerror', e => errs.push(String(e.message).slice(0, 120)))
    await pg.evaluateOnNewDocument(PROBE)
    await pg.goto(`${BASE}/games/${p}`, { waitUntil: 'load', timeout: 60000 }); await new Promise(r => setTimeout(r, 2500))
    row.lcp = Math.round(await pg.evaluate(() => window.__census.lcp))
    row.kb = Math.round(bytes / 1024); row.jsKb = Math.round(js / 1024); row.reqs = reqs
    await pg.evaluate(() => { window.__census.long = [] })
    // frame times over RUN_MS
    const frames = await pg.evaluate(ms => new Promise(res => {
      const t = []; let last = performance.now(); const end = last + ms
      const f = now => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(t) }
      requestAnimationFrame(f)
    }), RUN_MS)
    const fps = frames.filter(d => d > 0).map(d => 1000 / d)
    row.fpsMed = Math.round(q(fps, 0.5)); row.fpsP5 = Math.round(q(fps, 0.05))
    const long = await pg.evaluate(() => window.__census.long)
    row.longN = long.length; row.longMs = Math.round(long.reduce((a, c) => a + c, 0))
    // 10 taps in the middle band of the screen (play area), then read Event Timing durations
    await pg.evaluate(() => { window.__census.ev = []; addEventListener('beforeunload', () => {}, { once: true }) })
    const url0 = pg.url()
    for (let i = 0; i < 10 && pg.url() === url0; i++) {
      try { await pg.touchscreen.tap(60 + ((i * 97) % 270), 330 + ((i * 53) % 260)) } catch (e) { row.note = 'tap: ' + String(e.message).slice(0, 60); break }
      await new Promise(r => setTimeout(r, 350))
    }
    if (pg.url() === url0) {
      const ev = await pg.evaluate(() => window.__census.ev)
      row.tapMed = Math.round(q(ev, 0.5)); row.tapN = ev.length
      Object.assign(row, await pg.evaluate(() => ({
        heapMb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
        dom: document.getElementsByTagName('*').length,
        anims: document.getAnimations ? document.getAnimations().filter(a => a.playState === 'running').length : null
      })))
    } else row.note = 'a tap navigated away'
    row.errors = errs.length
  } catch (e) {
    row.fail = String(e.message || e).slice(0, 160)
  } finally { await b.close() }
  rows.push(row)
  console.log(JSON.stringify(row))
}
writeFileSync(out, JSON.stringify({ base: BASE, cpu: 4, viewport: '390x844', runMs: RUN_MS, at: new Date().toISOString(), rows }, null, 1))
const failed = rows.filter(r => r.fail)
console.log(`perf-census: ${rows.length} pages, ${failed.length} failed to measure`)
process.exit(failed.length ? 1 : 0)
