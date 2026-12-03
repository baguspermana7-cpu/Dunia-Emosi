// PRD-58G: a game that ends while the "Ganti Pokemon" sheet is open must not leave the sheet over the result card.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd58g-result-sheet.mjs
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
try {
  for (const [w, h] of [[390, 844], [844, 390]]) for (const [screen, open] of [['screen-game10', 'openPartyPicker'], ['screen-game13b', 'openG13bPartyPicker']]) {
    const p = await b.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
    await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
    await p.goto(BASE + '/index.html', { waitUntil: 'load', timeout: 60000 })
    await p.waitForFunction(() => typeof showScreen === 'function' && typeof showGameResult === 'function' && typeof openPartyPicker === 'function', { timeout: 30000 })
    await sleep(600)
    const r = await p.evaluate(async (screen, open) => {
      const wait = ms => new Promise(r => setTimeout(r, ms))
      showScreen(screen); await wait(200)
      try { window[open]() } catch (e) { return { crash: String(e).slice(0, 100) } }
      await wait(300)
      const sheet = document.getElementById('g10-party-overlay'), was = sheet.classList.contains('open') && sheet.getBoundingClientRect().height > 0
      let tapped = 0
      showGameResult({ emoji: '', title: 'Selesai', stars: 3, msg: 'uji', buttons: [{ label: 'Lanjut', action: () => { tapped++ } }, { label: 'Menu', action: () => {} }] })
      await wait(700)
      const card = document.getElementById('game-result-overlay'), btn = card.querySelector('.gr-btn'), q = btn ? btn.getBoundingClientRect() : null
      const top = q ? document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) : null
      return { was, open: sheet.classList.contains('open') && sheet.getBoundingClientRect().height > 0, card: card.getBoundingClientRect().height > 0, onTop: !!top && card.contains(top), topIs: top ? (top.id || top.className || top.tagName).toString().slice(0, 40) : 'none' }
    }, screen, open)
    ok(!r.crash && r.was && !r.open && r.card && r.onTop && errs.length === 0, `${screen} ${w}x${h}: sheet was open ${r.was}; after the result card shows the sheet is open ${r.open}, card visible ${r.card}, the first result button is on top ${r.onTop} (top element: ${r.topIs})${r.crash ? ' CRASH ' + r.crash : ''}, errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e && e.stack || e).slice(0, 300)) }
await b.close()
console.log(`qa-prd58g-result-sheet: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
