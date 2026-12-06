// sw-reload.js must never swallow a navigation. After an SW_UPDATED message the helper reloads the page the next
// time it is hidden; leaving the page by a link also hides it, and a reload fired there replaced the navigation:
// CI v65.65 asked for visa-keluarga-uae.html and stayed on relokasi-uae.html ("__uaeFamily missing").
// Law N1: with an update pending, following a link (and a goto) lands on the target page. N2: a real hide still reloads.
// Usage: QA_BASE=http://127.0.0.1:8089 node tools/qa-sw-reload-nav.mjs
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const { default: puppeteer } = await import('puppeteer')
let pass = 0, fail = 0
const ok = (c, m) => { console.log((c ? '  ok ' : '  ✗ ') + m); c ? pass++ : fail++ }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
try {
  const p = await b.newPage()
  await p.setViewport({ width: 390, height: 844 })
  await p.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' })
  await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, { timeout: 20000 }).catch(() => {})
  await p.reload({ waitUntil: 'load' })   // the helper only listens when the page loaded under a controller
  const ctl = await p.evaluate(() => !!navigator.serviceWorker.controller)
  const pend = () => p.evaluate(() => { sessionStorage.clear(); navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'SW_UPDATED', version: 'qa-' + Math.random() } })) })
  for (const how of ['link', 'goto']) {
    await pend()
    if (how === 'link') {
      await p.evaluate(() => { const a = document.createElement('a'); a.href = 'visa-keluarga-uae.html'; a.id = 'qa-go'; a.textContent = 'go'; document.body.appendChild(a) })
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }).catch(() => {}), p.click('#qa-go')])
    } else {
      await p.goto(BASE + '/games/visa-keluarga-uae.html', { waitUntil: 'load' })
    }
    await sleep(1500)
    const url = await p.evaluate(() => location.pathname.split('/').pop())
    ok(ctl && url === 'visa-keluarga-uae.html', `N1 ${how}: update pending, navigation lands on ${url} (controller ${ctl})`)
    await p.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' })
  }
  // N2: the update is still applied when the page is really hidden (tab switch), not on a navigation
  await pend()
  await p.evaluate(() => { window.__mark = 1 })
  const cdp = await p.createCDPSession()
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false }).catch(() => {})
  const p2 = await b.newPage(); await p2.bringToFront(); await sleep(800); await p.bringToFront(); await sleep(1500)
  const kept = await p.evaluate(() => window.__mark === 1).catch(() => false)
  ok(!kept, `N2 a real hide after an update reloads the page (old page state gone: ${!kept})`)
  await p2.close()
} finally { await b.close() }
console.log(`qa-sw-reload-nav: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
