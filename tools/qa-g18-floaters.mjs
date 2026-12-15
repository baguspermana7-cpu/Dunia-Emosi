#!/usr/bin/env node
// Museum Kereta (G18) in the hub: what floats over the screen must not hide or lose a control (PRD-58G, open note
// "G18 844x390 stall", looked at 2026-12-05).
//   F1 every round button of the right-hand column (#g18-extra-fab) is whole on screen and is the top element at its centre
//   F2 the "Kata Hari Ini" pill (#ts-wod) does not lie over a button of the museum's top bar
//   F3 no page error
//   F5 a finger scrolls the gallery and a tapped card opens its info card
//   F4 the pill does not lie over the first block of the gallery (the station heading) when the screen opens
// Sizes 844x390 and 390x844. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-g18-floaters.mjs
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 30000, args: ['--no-sandbox', '--disable-audio-output'] })
try {
  for (const [w, h] of [[844, 390], [390, 844]]) {
    const c = await b.createBrowserContext(), p = await c.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 120)))
    await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
    await p.evaluateOnNewDocument(() => { if (sessionStorage.__m) return; localStorage.clear(); localStorage.setItem('dunia-emosi-sound', 'off'); localStorage.setItem('dunia-players', JSON.stringify([{ name: 'Ana', animal: 'x', ageTier: 'tumbuh' }])); localStorage.setItem('dunia-active-slot', '[0]'); sessionStorage.__m = 1 })
    await p.goto(BASE + '/index.html?nocine=1', { waitUntil: 'load', timeout: 120000 })
    await p.waitForFunction(() => typeof window.startGameWithLevel === 'function' && typeof window.openLevelSelect === 'function', { timeout: 60000 })
    await p.evaluate(() => { state.players = [{ name: 'Ana', animal: 'x', ageTier: 'tumbuh', stars: 0 }]; state.mode = 'solo'; state.currentPlayer = 0; state.currentGame = 18; openLevelSelect(18); startGameWithLevel(1) })
    await sleep(3500)
    const m = await p.evaluate(() => {
      const fab = [...document.querySelectorAll('#g18-extra-fab button')].map(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        return { on: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth, top: !!t && (t === e || e.contains(t)), y: Math.round(r.top), x: Math.round(r.left), s: Math.round(Math.min(r.width, r.height)) } })
      const pill = document.getElementById('ts-wod'), pr = pill && getComputedStyle(pill).display !== 'none' ? pill.getBoundingClientRect() : null
      const head = [...document.querySelectorAll('#screen-game18 .game-header button')].filter(e => e.getClientRects().length)
      const under = pr ? head.filter(e => { const r = e.getBoundingClientRect(); return !(r.right <= pr.left || r.left >= pr.right || r.bottom <= pr.top || r.top >= pr.bottom) }).map(e => (e.getAttribute('onclick') || e.className).slice(0, 22)) : []
      const first = document.querySelector('#g18-gallery > *'), fr = first ? first.getBoundingClientRect() : null
      const overFirst = !!(pr && fr && !(fr.right <= pr.left || fr.left >= pr.right || fr.bottom <= pr.top || fr.top >= pr.bottom))
      return { overFirst, fab, pill: pr ? Math.round(pr.left) + ',' + Math.round(pr.top) + ' ' + Math.round(pr.width) + 'x' + Math.round(pr.height) : 'none', head: head.length, under, scr: (document.querySelector('.screen.active') || {}).id }
    })
    const off = m.fab.filter(f => !f.on), hid = m.fab.filter(f => f.on && !f.top)
    ok(m.scr === 'screen-game18' && m.fab.length === 7 && off.length === 0 && hid.length === 0 && m.fab.every(f => f.s >= 48), `F1 ${w}x${h}: ${m.fab.length} round buttons, ${off.length} not whole on screen (top edges ${off.map(f => f.y).join(',') || 'none'}), ${hid.length} covered, smallest ${Math.min(...m.fab.map(f => f.s))} px`)
    ok(m.head >= 3 && m.under.length === 0, `F2 ${w}x${h}: the word pill at ${m.pill} lies over ${m.under.length} of ${m.head} top-bar buttons ${m.under.join(' | ')}`)
    // F6 (PRD-63 63F): a card never lies under the column of round buttons, and the last top-bar chip is whole
    const f6 = await p.evaluate(() => { const fab = [...document.querySelectorAll('#g18-extra-fab button')].map(e => e.getBoundingClientRect()); const hit = [...document.querySelectorAll('#g18-gallery .g18-card')].filter(c => { const r = c.getBoundingClientRect(); return fab.some(f => !(r.right <= f.left || r.left >= f.right || r.bottom <= f.top || r.top >= f.bottom)) }).length
      const chips = [...document.querySelectorAll('#screen-game18 .game-header > *')].filter(e => e.offsetWidth); return { hit, cards: document.querySelectorAll('#g18-gallery .g18-card').length, chipRight: Math.round(Math.max(...chips.map(e => e.getBoundingClientRect().right))), vw: innerWidth } })
    ok(f6.cards > 0 && f6.hit === 0 && f6.chipRight <= f6.vw, `F6 ${w}x${h}: ${f6.hit} of ${f6.cards} cards lie under a round button; the top bar ends at ${f6.chipRight} of ${f6.vw} px`)
    // F7 (PRD-63 63F): the game's name is readable in the top bar (it had 9 px of room at 390 px)
    const f7 = await p.evaluate(() => { const t = document.querySelector('#screen-game18 .gh-title'); return { w: t.offsetWidth, need: t.scrollWidth, h: document.querySelector('#screen-game18 .game-header').offsetHeight } })
    ok(f7.w >= f7.need && f7.h <= 110, `F7 ${w}x${h}: title has ${f7.w} px for ${f7.need} px of text; top bar ${f7.h} px high`)
    // F8 (PRD-63 63F): the first screen shows cards to tap: at 844x390 the first card started at y 318 of 390 (the
    // monkey bot found 0 things to tap there); at least 2 cards have their middle on screen and on top
    const f8 = await p.evaluate(() => [...document.querySelectorAll('#g18-gallery .g18-card')].filter(c => { const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (y < 0 || y > innerHeight - 1 || x < 0 || x > innerWidth - 1) return false; const t = document.elementFromPoint(x, y); return !!t && (t === c || c.contains(t)) }).length)
    ok(f8 >= 2, `F8 ${w}x${h}: ${f8} cards have their middle on the first screen`)
    ok(!m.overFirst, `F4 ${w}x${h}: the word pill lies over the first block of the gallery (the station heading): ${m.overFirst}`)
    // F5: the cards sit below the fold on a phone on its side; a finger scrolls the gallery and a tapped card opens
    const g0 = await p.evaluate(() => { const g = document.getElementById('g18-gallery'), r = g.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.75, h: r.height, top: g.scrollTop } })
    await p.touchscreen.touchStart(g0.x, g0.y); for (let k = 1; k <= 10; k++) await p.touchscreen.touchMove(g0.x, g0.y - g0.h * 0.6 * k / 10); await p.touchscreen.touchEnd()
    // the fling must have stopped: a tap on a moving list only stops it (CI: tap landed mid-fling, no card opened)
    for (let k = 0, last = -1; k < 30; k++) { await sleep(150); const y = await p.evaluate(() => document.getElementById('g18-gallery').scrollTop); if (y === last) break; last = y }
    await sleep(300)
    const card = await p.evaluate(() => { const g = document.getElementById('g18-gallery'), gr = g.getBoundingClientRect()
      for (const e of document.querySelectorAll('#g18-card-grid > .g18-card')) { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (y < gr.top + 10 || y > gr.bottom - 10) continue; const t = document.elementFromPoint(x, y); if (t && (t === e || e.contains(t))) return { x, y, top: g.scrollTop } }
      return { top: g.scrollTop } })
    if (card.x) { await p.touchscreen.tap(card.x, card.y); await p.waitForFunction(() => (document.getElementById('g18-modal-name') || {}).textContent, { timeout: 4000 }).catch(() => {}); await sleep(300) }
    const modal = await p.evaluate(() => { const m = document.getElementById('g18-modal'); if (!m) return null; const r = m.getBoundingClientRect(), s = getComputedStyle(m); return { on: s.display !== 'none' && r.height > 50, name: (document.getElementById('g18-modal-name') || {}).textContent || '' } })
    ok(card.top > g0.top + 40 && !!card.x && modal && modal.on && modal.name.trim().length > 2, `F5 ${w}x${h}: a finger scrolls the gallery ${g0.top} -> ${card.top} px, a free card ${card.x ? 'is tapped' : 'is not found'}, the info card opens (${!!(modal && modal.on)}) "${modal ? modal.name.trim().slice(0, 30) : ''}"`)
    ok(errs.length === 0, `F3 ${w}x${h}: page errors ${errs.length} ${errs[0] || ''}`)
    await c.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e && e.stack || e).slice(0, 300)) }
await b.close()
console.log(`qa-g18-floaters: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
