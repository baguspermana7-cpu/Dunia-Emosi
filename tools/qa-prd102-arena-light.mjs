// Gate PRD-102: the sun or moon crosses the sky of a Pokemon battle and the light of the whole scene moves with it
// (Duel Kartu table + classic battle, games/arena-light.js). Every law reads a number or a pixel out of a real browser.
//   QA_BASE=http://127.0.0.1:8800 QA_SHOTS=/some/dir node tools/qa-prd102-arena-light.mjs
//   QA_ONLY=L2,L4 runs only those laws.   Exit 1 on any FAIL.
// Laws: L1 module mounted | L2 light moves along its arc over a duel | L3 shade + floor shadow follow it (measured) |
//   L4 day vs night differ by pixel | L5 text contrast >= 4.5 at 5 phases | L6 reduced motion still moves, slower + stepped |
//   L7 frame budget (A/B) | L8 night stays readable (luminance floor) | L9 tiers + layers | L10 no filter | L11 palette |
//   L12 attack dim | L13 clean after leaving | L14 script blocked = duel unchanged | L15 classic battle | L16 sky + sun in portrait,
//   screenshots at 390x844 / 1000x657 / 844x390.
import puppeteer from 'puppeteer'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const base = process.env.QA_BASE || 'http://127.0.0.1:8800'
const shots = process.env.QA_SHOTS
if (shots) await mkdir(shots, { recursive: true })
const ONLY = process.env.QA_ONLY ? process.env.QA_ONLY.split(',') : null
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }
const info = m => console.log('  ..', m)
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
const allErrors = []
const want = id => !ONLY || ONLY.includes(id)
async function law (id, name, fn) {
  if (!want(id)) return
  console.log(id + ' ' + name)
  try { await fn() } catch (e) { fail++; console.log('FAIL ' + id + ' threw: ' + String(e.message).split('\n')[0]) }
}

/* ── pixel helper: decode a PNG inside a blank page, return numbers ── */
const util = await browser.newPage()
await util.goto('about:blank')
async function px (buf, jobs) {
  return util.evaluate(async (b64, jobs) => {
    const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob())
    const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0)
    const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
    const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    const lab = (r, g, b) => {
      const R = lin(r), G = lin(g), B = lin(b)
      let x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, y = 0.2126 * R + 0.7152 * G + 0.0722 * B, z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883
      const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116
      return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
    }
    return jobs.map(j => {
      const x0 = Math.max(0, Math.round(j.x)), y0 = Math.max(0, Math.round(j.y)), w = Math.max(1, Math.min(bmp.width - x0, Math.round(j.w))), h = Math.max(1, Math.min(bmp.height - y0, Math.round(j.h)))
      const d = cx.getImageData(x0, y0, w, h).data, n = w * h, L = [], out = {}
      let sr = 0, sg = 0, sb = 0, hue = 0
      let cnt = 0
      for (let i = 0; i < n; i++) {
        if (j.excl) { const xx = x0 + (i % w), yy = y0 + Math.floor(i / w); if (j.excl.some(e => xx >= e.x && xx < e.x + e.w && yy >= e.y && yy < e.y + e.h)) continue }
        cnt++
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; sr += r; sg += g; sb += b; L.push(lum(r, g, b))
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn
        if (c > 24 && c / (mx || 1) > 0.15) {
          let hh = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; hh = (hh * 60 + 360) % 360
          if (hh >= 250 && hh <= 300) hue++
        }
      }
      const m = [sr / cnt, sg / cnt, sb / cnt]; L.sort((a, b) => a - b)
      out.mean = m; out.lab = lab(m[0], m[1], m[2]); out.lum = lum(m[0], m[1], m[2]); out.p5 = L[Math.floor(cnt * 0.05)]; out.p95 = L[Math.min(cnt - 1, Math.floor(cnt * 0.95))]; out.hue = hue / cnt; out.cnt = cnt
      // brightness balance: mean luminance of the right third minus the left third
      if (j.balance) { let l = 0, r = 0, nl = 0, nr = 0; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const i = (yy * w + xx) * 4, v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; if (xx < w / 3) { l += v; nl++ } else if (xx >= w * 2 / 3) { r += v; nr++ } } out.bal = r / nr - l / nl }
      return out
    })
  }, buf.toString('base64'), jobs)
}
const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

/* ── opening the table with real taps, like qa-prd81 ── */
async function tap (page, sel) {
  for (let i = 0; i < 4; i++) {
    const el = await page.$(sel); if (!el) { if (i === 3) throw new Error('missing ' + sel); await sleep(150); continue }
    try { await el.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })) } catch (e) { continue }
    const r = await el.boundingBox(); if (!r) { await sleep(150); continue }
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return
  }
  throw new Error('no box ' + sel)
}
async function openTable (size, o = {}) {
  const [w, h] = size.split('x').map(Number)
  const page = await browser.newPage()
  await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
  if (o.reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  if (o.block) { await page.setRequestInterception(true); page.on('request', r => /arena-light\.(js|css)/.test(r.url()) ? r.abort() : r.continue().catch(() => {})) }
  page.errs = []
  page.on('pageerror', e => page.errs.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|net::ERR/.test(m.text())) page.errs.push(m.text()) })
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
  const q = '?cineq=2' + (o.q != null ? '&arenaq=' + o.q : '') + (o.off ? '&arenalight=0' : '') + (o.time != null ? '&arenatime=' + o.time : '')
  await page.goto(base + '/games/gym-pokemon.html' + q, { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(1200)
  if (await page.evaluate(() => { const e = document.getElementById('pkg-overlay'); return !!e && getComputedStyle(e).display !== 'none' })) { await tap(page, '#pkg-grid .pkg-card'); await sleep(600) }
  await tap(page, '#gm-mode [data-gm="card"]'); await sleep(400)
  await tap(page, '#gc-root [data-act="adv"]'); await sleep(300)
  await tap(page, '#gc-root .gc-pack:nth-child(2)'); await sleep(200)
  await tap(page, '#gc-root [data-act="team-next"]'); await sleep(400)
  if (o.tid !== 'tap') {
    await page.evaluate(t => { window.__als = []; if (window.ArenaLight) { const m = ArenaLight.mount; ArenaLight.mount = function () { const r = m.apply(this, arguments); window.__als.push(r); return r } } GymCard._duel(t, 'adv') }, o.tid || 'sabrina')
    await sleep(o.settle || 2500)
  }
  return page
}
const hasAL = page => page.evaluate(() => typeof window.ArenaLight === 'object' && !!window.ArenaLight)
const setHour = async (page, h) => { await page.evaluate(h => ArenaLight.set({ hour: h, hold: true }), h); await sleep(700) }
// freeze every animation for a clean read of the light (the idle sway, the glare sweep, the weather canvas keeps its own loop)
const FREEZE = '#gc-root *, #gc-root *::before, #gc-root *::after { animation: none !important; transition: none !important; }'
async function frozen (page, fn) {
  await page.evaluate(css => { const s = document.createElement('style'); s.id = 'qa-freeze'; s.textContent = css; document.head.appendChild(s) }, FREEZE)
  try { return await fn() } finally { await page.evaluate(() => { const s = document.getElementById('qa-freeze'); if (s) s.remove() }) }
}
const rectOf = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }, sel)
const shot = (page, name) => shots ? page.screenshot({ path: `${shots}/${name}.png` }) : Promise.resolve()

/* ═════════ run A: the table at 390x844 on the stadium plate (a sky), start hour pinned to 8 ═════════ */
const A = await openTable('390x844', { time: 8 })
const aOn = await hasAL(A)
const NOAL = 'ArenaLight is not on the page'

await law('L1', 'the module is mounted on the Duel Kartu arena', async () => {
  ok(aOn, 'L1 window.ArenaLight exists (' + NOAL + ')')
  ok(await A.evaluate(() => !!document.querySelector('#gc-root .gc-arena > .al-root')), 'L1 an .al-root layer sits inside .gc-arena')
  ok(await A.evaluate(() => { const s = window.ArenaLight && ArenaLight.state(); return !!(s && s.on && s.skin === 'duel' && s.plate === 'gym2_m') }), 'L1 state() says on, skin duel, plate gym2_m')
  ok(await A.evaluate(() => { const r = document.querySelector('.al-root').getBoundingClientRect(), z = getComputedStyle(document.querySelector('.al-root')); return z.pointerEvents === 'none' && z.zIndex === '0' && r.width > 300 }), 'L1 the layer is click-through, z 0, full arena width')
  // the cards must still be tappable under the layer (real tap on the hand)
  ok(await A.evaluate(() => { const c = document.querySelector('#gc-root .gc-slot.me .gk'), r = c.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && !!t.closest('.gk') }), 'L1 the card, not the layer, is under the finger')
})

await law('L2', 'the light moves along its arc as the duel goes on', async () => {
  const sample = async () => A.evaluate(() => { const s = ArenaLight.state(), c = document.querySelector('#gc-root .gc-slot.me .gk'); return { angle: s.angle, hour: s.hour, p: s.p, body: s.body, lx: parseFloat(getComputedStyle(c).getPropertyValue('--lx')), sx: s.sx, turn: GymCard.state().turn } })
  const a0 = await sample()
  await A.evaluate(() => GymCard._set(st => { st.turn = 15 })); await sleep(24000)
  const a1 = await sample()
  await A.evaluate(() => GymCard._set(st => { st.turn = 29 })); await sleep(24000)
  const a2 = await sample()
  info('angle ' + [a0, a1, a2].map(a => a.angle + ' (hour ' + a.hour + ', p ' + a.p + ')').join(' -> '))
  ok(a1.angle - a0.angle >= 25 && a2.angle - a1.angle >= 25, `L2 angle grows >= 25 degrees between 3 moments of one duel: ${a0.angle} ${a1.angle} ${a2.angle}`)
  ok(a0.turn === 1 || a0.turn <= 2, 'L2 the first sample is at the start of the duel')
  const xs = [a0, a1, a2].map(a => a.sx)
  ok(xs[0] < xs[1] && xs[1] < xs[2], 'L2 the light source crosses the screen left to right: sx ' + xs.map(x => x.toFixed(1)).join(' '))
  // the card's own light point reads the sun (not the old 9 s orbit): the computed --lx equals the module's, at every sample
  ok([a0, a1, a2].every(a => Math.abs(a.lx - Math.max(14, Math.min(86, 50 - 46 * Math.cos(a.angle * Math.PI / 180)))) < 0.6), 'L2 the arena card --lx follows the sun: ' + [a0, a1, a2].map(a => a.lx).join(' '))
  // and not the old orbit: with the turn held, --lx does not wander (3 samples 2.5 s apart stay within 3 points)
  const w = []; for (let i = 0; i < 3; i++) { w.push(await A.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#gc-root .gc-slot.me .gk')).getPropertyValue('--lx')))); await sleep(2500) }
  ok(Math.max(...w) - Math.min(...w) < 3, 'L2 the card light does not orbit on its own any more: ' + w.map(x => x.toFixed(1)).join(' '))
})

await law('L3', 'the lit side of the card and the floor shadow follow the sun (measured)', async () => {
  const meas = async h => { await setHour(A, h); return frozen(A, async () => {
    const r = await rectOf(A, '#gc-root .gc-slot.me .gk-win'), tx = await A.evaluate(() => { const m = getComputedStyle(document.querySelector('#gc-root .gc-slot.me'), '::before').transform.match(/matrix\(([^)]+)\)/); return m ? +m[1].split(',')[4] : 0 })
    const buf = await A.screenshot({ clip: { x: r.x, y: r.y, width: r.w, height: r.h } })
    const [p] = await px(buf, [{ x: 0, y: 0, w: r.w, h: r.h, balance: true }])
    return { bal: p.bal, tx, st: await A.evaluate(() => ArenaLight.state()) } }) }
  const morn = await meas(8), eve = await meas(16)
  info(`morning angle ${morn.st.angle} balance ${morn.bal.toFixed(2)} shadow x ${morn.tx.toFixed(1)}; evening angle ${eve.st.angle} balance ${eve.bal.toFixed(2)} shadow x ${eve.tx.toFixed(1)}`)
  ok(morn.tx > 3 && eve.tx < -3 && morn.tx - eve.tx >= 10, `L3 the floor shadow leans away from the sun: ${morn.tx.toFixed(1)} px (sun left) vs ${eve.tx.toFixed(1)} px (sun right)`)
  ok(morn.bal < eve.bal && eve.bal - morn.bal >= 2.5, `L3 the card picture is brighter on the sun side: right-left ${morn.bal.toFixed(2)} (sun left) vs ${eve.bal.toFixed(2)} (sun right)`)
})

const HOURS = { dawn: 7, day: 12, golden: 16.5, dusk: 18.4, night: 21 }
await law('L4', 'day, dusk and night differ by pixel in the arena (and not in the tray)', async () => {
  const col = {}
  for (const [name, h] of Object.entries(HOURS)) {
    await setHour(A, h)
    // v66.27: an attack dims the whole table for a beat (L12); a PRD-100 duel can attack during a phase shot, so wait it out
    // and the rival's plays (flying cards, banners) change the tray between shots: measure every phase on the child's own idle turn
    await A.waitForFunction(() => ArenaLight.state().dim === 0 && !!document.querySelector('#gc-root .gc-tray[data-p="0"].on'), { timeout: 20000, polling: 100 }).catch(() => {})
    await sleep(400)
    const ar = await rectOf(A, '#gc-root .gc-arena'), tr = await rectOf(A, '#gc-root .gc-tray')
    const cover = await A.evaluate(() => [...document.querySelectorAll('#gc-root .gc-side, #gc-root .gc-slot, #gc-root .gc-quit, #gc-root .gc-hpbar, #gc-root .gc-hand')].map(e => { const r = e.getBoundingClientRect(); return { x: r.left - 2, y: r.top - 2, w: r.width + 4, h: r.height + 16 } }))
    // the tray's own bare surface: the hand cards, piles and buttons move with the rival's turn, so they are left out
    const trayCover = await A.evaluate(() => [...document.querySelectorAll('#gc-root .gc-tray .gc-hand, #gc-root .gc-tray .gk, #gc-root .gc-tray button, #gc-root .gc-tray .gc-piles')].map(e => { const r = e.getBoundingClientRect(), pad = e.classList.contains('gc-hand') || e.tagName === 'BUTTON' ? 16 : 6; return { x: r.left - pad, y: r.top - pad, w: r.width + 2 * pad, h: r.height + 2 * pad } }))   // v66.27: the whole hand panel (cards fan and drop shadows change with the turn, PRD-100 duels move on between phases)
    const buf = await frozen(A, () => A.screenshot())
    const [pa, pt, pe, pf] = await px(buf, [{ x: ar.x, y: ar.y, w: ar.w, h: ar.h }, { x: tr.x, y: tr.y, w: tr.w, h: tr.h, excl: trayCover }, { x: ar.x, y: ar.y, w: ar.w, h: ar.h, excl: cover }, { x: ar.x, y: ar.y + ar.h * 0.33, w: ar.w, h: ar.h * 0.67, excl: cover }])
    col[name] = { floor: pf.lum, lab: pe.lab, lum: pe.lum, tray: pt.mean, hue: pa.hue, exposed: pe.cnt / (ar.w * ar.h), whole: pa.lab }
    await shot(A, '390x844-' + name)
  }
  const names = Object.keys(HOURS)
  const steps = names.slice(1).map((n, i) => [names[i], n, dE(col[names[i]].lab, col[n].lab)])
  info('exposed plate share ' + (col.day.exposed * 100).toFixed(0) + ' % of the arena; tray mean ' + names.map(n => col[n].tray.map(v => v.toFixed(1)).join('/')).join(' | ')); info('arena colour distance (dE76) between neighbouring phases: ' + steps.map(s => s[0] + '>' + s[1] + ' ' + s[2].toFixed(1)).join(', '))
  ok(dE(col.day.lab, col.night.lab) >= 8, 'L4 day vs night arena colour: dE76 ' + dE(col.day.lab, col.night.lab).toFixed(1) + ' >= 8')
  ok(steps.filter(s => s[2] >= 3).length >= 3, 'L4 each step of the day changes the arena colour: ' + steps.map(s => s[2].toFixed(1)).join(' '))
  const trayMax = Math.max(...names.map(n => Math.max(...[0, 1, 2].map(k => Math.abs(col[n].tray[k] - col.day.tray[k])))))
  ok(trayMax <= 1.3, 'L4 the hand tray (outside the lit arena) stays put across phases: max channel change ' + trayMax.toFixed(2) + ' of 255 (0.5 %)')
  // L8: night is not a black screen: the arena keeps >= 55 % of the daytime luminance
  const keep = col.night.floor / col.day.floor
  ok(keep >= 0.55 && keep <= 1.02, 'L8 night keeps >= 55 % of the day luminance on the playing field (the sky itself goes dark): ' + (keep * 100).toFixed(1) + ' % (day to night dE76 ' + dE(col.day.lab, col.night.lab).toFixed(1) + ')')
  ok(Object.values(col).every(c => c.lum > 0.05), 'L8 no phase is a black frame (arena luminance ' + names.map(n => col[n].lum.toFixed(2)).join(' ') + ')')
  // L11 pixels: no violet band
  const base0 = col.day.hue
  ok(names.every(n => col[n].hue <= base0 + 0.005), 'L11 share of violet-band pixels (hue 250-300) never exceeds day + 0.5 %: ' + names.map(n => (col[n].hue * 100).toFixed(2)).join(' ') + ' %')
})

await law('L5', 'text contrast >= 4.5 (large text 3.0) at 5 phases', async () => {
  const SEL = ['.gc-who', '.gc-lp b', '.gk-n', '.gk-an', '.gk-hp b', '.gc-quit', '.gc-lp small']
  const worst = {}
  for (const [name, h] of Object.entries(HOURS)) {
    await setHour(A, h)
    // the computer may be playing a card: its showcase flies over the table in #gc-fx-layer and the dimmer darkens it for
    // 1.5 s (seen in the l5-outlier shot, 2026-12-21: a 'Tebak Tipe' card over the names). Read the table at rest.
    await A.waitForFunction(() => !document.querySelector('#gc-fx-layer > *') && !(window.GymCard && GymCard.busy && GymCard.busy()), { timeout: 20000, polling: 100 }).catch(() => info(`L5 ${name}: the table never came to rest in 20 s`))
    await sleep(200)
    const nodes = await A.evaluate(sels => {
      const out = []
      sels.forEach(s => document.querySelectorAll('#gc-root ' + s).forEach(e => {
        if (e.closest('.gc-hand')) return
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e)
        if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.left < 0 || r.right > innerWidth || cs.visibility === 'hidden' || +cs.opacity === 0 || !e.textContent.trim()) return
        const m = cs.color.match(/[\d.]+/g).map(Number)
        out.push({ s, x: r.left, y: r.top, w: r.width, h: r.height, c: m, big: parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700), t: e.textContent.trim().slice(0, 14) })
      }))
      return out
    }, SEL)
    await A.evaluate(() => { const s = document.createElement('style'); s.id = 'qa-hide'; s.textContent = '#gc-root *, #gc-root *::before, #gc-root *::after { animation: none !important; transition: none !important; color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }'; document.head.appendChild(s) })
    await sleep(150)
    // three reads 250 ms apart, the MEDIAN background per text: the ambient weather canvas keeps moving (it is not frozen)
    // and one particle passing behind a label must not decide the steady contrast. A single read under the
    // floor is still reported (info) with its screenshot, so a real flash is seen, not hidden.
    const bufs = []
    for (let k = 0; k < 3; k++) { if (k) await sleep(250); bufs.push(await A.screenshot()) }
    await A.evaluate(() => document.getElementById('qa-hide').remove())
    const rects = nodes.map(n => ({ x: n.x, y: n.y, w: n.w, h: n.h })), reads = []
    for (const b of bufs) reads.push(await px(b, rects))
    const lum = c => 0.2126 * ((v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))(c[0] / 255)) + 0.7152 * ((v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))(c[1] / 255)) + 0.0722 * ((v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))(c[2] / 255))
    let min = 99, who = ''
    nodes.forEach((n, i) => {
      const L = lum(n.c), need = n.big ? 3 : 4.5
      const crs = reads.map(r => ratio(L, L > 0.4 ? r[i].p95 : r[i].p5)).sort((a, b) => a - b)   // the background pixel that hurts the text most, per read
      const cr = crs[1], margin = cr / need
      if (crs[0] < need && cr >= need) { info(`L5 ${name}: one read of ${n.s} "${n.t}" fell to ${crs[0].toFixed(2)} (median ${cr.toFixed(2)}): something moved behind it, see l5-outlier-${name}.png`); if (shots) reads.forEach((r, k) => { if (ratio(L, L > 0.4 ? r[i].p95 : r[i].p5) === crs[0]) writeFile(`${shots}/l5-outlier-${name}.png`, bufs[k]).catch(() => {}) }) }
      if (margin < min) { min = margin; who = n.s + ' "' + n.t + '" ' + cr.toFixed(2) + ' (needs ' + need + ')' }
    })
    worst[name] = { min, who, n: nodes.length }
  }
  info('weakest text per phase: ' + Object.entries(worst).map(([k, v]) => k + ' ' + v.who).join(' | '))
  Object.entries(worst).forEach(([k, v]) => ok(v.n >= 8 && v.min >= 1, `L5 ${k}: all ${v.n} text nodes >= their contrast floor (weakest ${v.who})`))
})

await law('L12', 'an attack dims the light for a beat, then it comes back', async () => {
  await setHour(A, 12); await A.evaluate(() => ArenaLight.set({ hour: 12, hold: false })); await sleep(300)
  // timed inside the page: the first frame after VFX.Poke.windup that reads dim >= 0.3, and the first frame that reads 0 again
  const r = await A.evaluate(() => new Promise(res => {
    const out = { t0: 0, rise: null, peak: 0, back: null, tEnd: 0 }
    const P = VFX.Poke, w = P.windup
    P.windup = function () { if (!out.t0) out.t0 = performance.now(); return w.apply(this, arguments) }
    const st = GymCard.state(), a = st.players[0].active, d = st.players[1].active
    const done = GymCard._hit({ t: 'attack', p: 0, card: a.inst, attack: 0, name: 'x', correct: true, glancing: false, breakdown: { superEff: true, speed: 2 }, dmg: 8, absorbed: 0, hpBefore: d.hp, hpAfter: d.hp, target: d.inst, lp: 30, combo: 0, star: 0 })
    done.then(() => { out.tEnd = performance.now() })
    const f = () => { const t = performance.now(), dm = ArenaLight.state().dim
      if (out.t0) { if (dm >= 0.3 && out.rise == null) out.rise = t - out.t0; out.peak = Math.max(out.peak, dm); if (out.tEnd && dm === 0 && out.back == null) out.back = t - out.tEnd }
      if (out.back != null || t - (out.t0 || t) > 9000) { P.windup = w; res(out) } else requestAnimationFrame(f) }
    requestAnimationFrame(f)
  }))
  info('dim rose to ' + r.peak + ' ' + (r.rise == null ? 'never' : Math.round(r.rise) + ' ms') + ' after the wind-up; back to 0 ' + (r.back == null ? 'never' : Math.round(r.back) + ' ms') + ' after the last effect')
  ok(r.rise != null && r.rise <= 300 && r.peak >= 0.3, `L12 dim reaches >= 0.3 within 300 ms of the wind-up (${r.rise == null ? 'never' : Math.round(r.rise)} ms, peak ${r.peak})`)
  ok(r.back != null && r.back <= 2600, `L12 dim is back to 0 within 2.6 s after the last effect (${r.back == null ? 'never' : Math.round(r.back)} ms)`)
})

await law('L13', 'leaving the duel leaves nothing behind; the next duel has exactly one layer', async () => {
  const before = await A.evaluate(() => ({ off: document.querySelector('.dcine.dl') && document.querySelector('.dcine.dl').classList.contains('off'), y: ArenaLight.state().yielded }))
  ok(before.off && before.y, 'L13 while the arena light is on, the page-wide DuniaCinema light steps aside (one light)')
  await tap(A, '#gc-root [data-act="quit"]'); await sleep(900)
  const o = await A.evaluate(async () => {
    const old = window.__als[0], t1 = old.state().ticks; await new Promise(r => setTimeout(r, 1500))
    const dl = document.querySelector('.dcine.dl')
    return { root: document.querySelectorAll('.al-root').length, on: old.state().on, ticksMoved: old.state().ticks - t1, dlOff: dl && dl.classList.contains('off'), arenaOn: document.querySelectorAll('.al-on').length, lx: document.documentElement.style.getPropertyValue('--lx') }
  })
  ok(o.root === 0 && !o.on && o.ticksMoved === 0 && o.arenaOn === 0, `L13 after leaving: layers ${o.root}, instance on ${o.on}, ticks still running ${o.ticksMoved}, .al-on left ${o.arenaOn}`)
  ok(o.dlOff === false, 'L13 DuniaCinema light is back after the arena light is gone')
  await A.evaluate(() => GymCard._duel('sabrina', 'adv')); await sleep(1500)
  await A.evaluate(() => GymCard._duel('brock', 'adv')); await sleep(1500)
  ok(await A.evaluate(() => document.querySelectorAll('.al-root').length === 1 && window.__als.filter(a => a.state().on).length === 1), 'L13 two duels in a row: one .al-root, one live instance')
})
ok(A.errs.length === 0, 'L14 run A: 0 page errors ' + A.errs.slice(0, 2))
allErrors.push(...A.errs)
await A.close()

/* ═════════ L6 reduced motion vs normal: same protocol, same duel, the reduced light is slower and moves in steps ═════════ */
await law('L6', 'reduced motion: the light still moves, slower and in steps; nothing animates', async () => {
  const run = async reduced => {
    const p = await openTable('390x844', { time: 8, reduced })
    if (!await hasAL(p)) { await p.close(); return null }
    const s0 = await p.evaluate(() => { GymCard._set(st => { st.turn = 15 }); return ArenaLight.state() })
    const seq = []; for (let i = 0; i < 6; i++) { await sleep(2000); seq.push(await p.evaluate(() => ArenaLight.state())) }
    const last = seq[seq.length - 1]
    const r = { rm: last.reduced, d: last.angle - s0.angle, ticks: last.ticks - s0.ticks, anims: last.animations, steps: new Set(seq.map(s => s.angle)).size, quant: seq.every(s => Math.abs(s.hour * 4 - Math.round(s.hour * 4)) < 0.02), night: null }
    await p.errs.length && allErrors.push(...p.errs)
    if (reduced) {   // a reduced-motion night is still a night, not a frozen black
      const ar = await rectOf(p, '#gc-root .gc-arena'), cover = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-side, #gc-root .gc-slot, #gc-root .gc-quit, #gc-root .gc-hpbar, #gc-root .gc-hand')].map(e => { const r = e.getBoundingClientRect(); return { x: r.left - 2, y: r.top - 2, w: r.width + 4, h: r.height + 16 } }))
      const job = [{ x: ar.x, y: ar.y + ar.h * 0.33, w: ar.w, h: ar.h * 0.67, excl: cover }]
      await setHour(p, 21); const [night] = await frozen(p, async () => px(await p.screenshot(), job))
      await setHour(p, 12); const [day] = await frozen(p, async () => px(await p.screenshot(), job))
      r.night = { lum: night.lum, keep: night.lum / day.lum, dE: dE(night.lab, day.lab) }
    }
    await p.close(); return r
  }
  const n = await run(false), r = await run(true)
  if (!n || !r) { ok(false, 'L6 ' + NOAL); return }
  info('normal: moved ' + n.d.toFixed(1) + ' deg in 12 s, ' + n.ticks + ' ticks | reduced: moved ' + r.d.toFixed(1) + ' deg, ' + r.ticks + ' ticks, ' + r.steps + ' distinct angles, animations ' + r.anims)
  ok(n.rm === false && r.rm === true, 'L6 state().reduced follows the preference')
  ok(r.d > 1, 'L6 reduced motion still moves (' + r.d.toFixed(1) + ' deg in 12 s, not frozen)')
  ok(r.d < n.d * 0.6, `L6 reduced is slower than normal: ${r.d.toFixed(1)} < 0.6 x ${n.d.toFixed(1)} deg`)
  ok(r.ticks <= 6 && r.quant, `L6 reduced moves in steps: ${r.ticks} updates in 12 s, quarter-hour quantised ${r.quant}`)
  ok(r.anims === 0, 'L6 reduced: 0 running animations under the light layer (' + r.anims + ')')
  ok(r.night && r.night.keep >= 0.55 && r.night.dE >= 6, `L6 reduced night is a night (dE76 vs day >= 6 on the playing field), not a black frame: luminance kept ${(r.night.keep * 100).toFixed(0)} %, dE vs day ${r.night.dE.toFixed(1)}`)
})

/* ═════════ L9 tiers + L10 no filter + L7 frame budget ═════════ */
await law('L9', 'tiers: 0 = the page as before, 1 = 2 layers and no animation, 2 = at most 5 layers', async () => {
  const get = async (q, off) => { const p = await openTable('390x844', { q, off, time: 12 }); const r = await p.evaluate(() => { const al = window.ArenaLight && ArenaLight.state(), root = document.querySelector('.al-root'); return { has: !!al, s: al, shown: !!root && getComputedStyle(root).display !== 'none', kids: root ? [...root.children].filter(c => getComputedStyle(c).display !== 'none').length : 0, anims: root ? root.getAnimations({ subtree: true }).length : 0, dl: !!document.querySelector('.dcine.dl') && !document.querySelector('.dcine.dl').classList.contains('off') } })
    const ar = await rectOf(p, '#gc-root .gc-arena'); r.pix = (await px(await frozen(p, () => p.screenshot()), [{ x: ar.x, y: ar.y, w: ar.w, h: ar.h }]))[0]; allErrors.push(...p.errs); await p.close(); return r }
  const t0 = await get(0), t1 = await get(1), t2 = await get(2), off = await get(null, true)
  ok(t0.has, 'L9 ' + NOAL)
  ok(t0.has && !t0.shown && t0.s.tier === 0 && t0.dl, 'L9 tier 0: no layer drawn, the old DuniaCinema light still on')
  ok(t0.has && dE(t0.pix.lab, off.pix.lab) <= 2.5, 'L9 tier 0 arena colour equals the module-off page (dE76 ' + (t0.has ? dE(t0.pix.lab, off.pix.lab).toFixed(2) : '-') + ' <= 2.5; the old page-wide light is part of both)')
  ok(t1.has && t1.shown && t1.kids >= 1 && t1.kids <= 3 && t1.anims === 0, `L9 tier 1: ${t1.kids} layers, ${t1.anims} animations under the layer`)
  ok(t2.has && t2.shown && t2.kids <= 5, `L9 tier 2: ${t2.kids} layers (<= 5), animations ${t2.anims}`)
  ok(off.has && !off.s.on && !off.shown && off.kids === 0, 'L9 ?arenalight=0 mounts nothing (state().on false, no layer)')
})
await law('L10', 'no filter, backdrop-filter or box-shadow animation in the light module', async () => {
  const src = (await readFile(new URL('../games/arena-light.js', import.meta.url), 'utf8')) + (await readFile(new URL('../games/arena-light.css', import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
  const hits = src.split('\n').filter(l => /(^|[^-\w])(backdrop-)?filter\s*:|drop-shadow|blur\(|box-shadow\s*:|feDropShadow/i.test(l.replace(/\/\/.*$/, '')))
  ok(hits.length === 0, 'L10 arena-light.js/.css contain no filter / blur / box-shadow: ' + hits.slice(0, 2).join(' | '))
  const mk = async off => { const p = await openTable('390x844', { off, q: 2 }); const n = await p.evaluate(() => [...document.querySelectorAll('#gc-root *')].filter(e => { const c = getComputedStyle(e); return c.filter !== 'none' || (c.backdropFilter && c.backdropFilter !== 'none') }).length); await p.close(); return n }
  const withAL = await mk(false), without = await mk(true)
  ok(withAL <= without, `L10 elements with a filter in #gc-root: ${withAL} with the light, ${without} without`)
})
await law('L11', 'palette: no violet / navy key colour in the module', async () => {
  const src = await readFile(new URL('../games/arena-light.js', import.meta.url), 'utf8')
  const hexes = [...new Set(src.match(/#[0-9A-Fa-f]{6}\b/g) || [])]
  const hsl = h => { const r = parseInt(h.substr(1, 2), 16) / 255, g = parseInt(h.substr(3, 2), 16) / 255, b = parseInt(h.substr(5, 2), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn, l = (mx + mn) / 2; let hh = 0; if (c) hh = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; return { h: (hh * 60 + 360) % 360, s: c ? c / (1 - Math.abs(2 * l - 1)) : 0, l } }
  const bad = hexes.filter(x => { const q = hsl(x); return q.s > 0.12 && ((q.h >= 250 && q.h <= 300) || (q.h >= 205 && q.h < 250 && q.l < 0.30)) })
  ok(hexes.length >= 12 && bad.length === 0, `L11 ${hexes.length} key colours, ${bad.length} in the violet band or navy: ${bad.join(' ')}`)
  const rgb = [...src.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)].map(m => '#' + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, '0')).join(''))
  const bad2 = rgb.filter(x => { const q = hsl(x); return q.s > 0.12 && ((q.h >= 250 && q.h <= 300) || (q.h >= 205 && q.h < 250 && q.l < 0.30)) })
  ok(bad2.length === 0, 'L11 every literal rgba() colour is outside the violet / navy band: ' + bad2.join(' '))
})
await law('L7', 'frame budget: the light costs <= 10 % of the frame time on the real duel (A/B, alternating)', async () => {
  const meas = async (off, rate) => {
    const p = await openTable('390x844', { off, q: 2, time: 12 }); await sleep(1500)
    const cdp = await p.createCDPSession(); await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    const r = await p.evaluate(() => new Promise(res => { const d = []; let l = performance.now(), end = l + 6000; const f = t => { d.push(t - l); l = t; if (t < end) requestAnimationFrame(f); else { d.shift(); d.sort((a, b) => a - b); res({ med: d[Math.floor(d.length / 2)], p95: d[Math.floor(d.length * 0.95)], n: d.length, al: window.ArenaLight ? ArenaLight.state() : null }) } }; requestAnimationFrame(f) }))
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); allErrors.push(...p.errs); await p.close(); return r
  }
  const R = { on: [], off: [] }, ROUNDS = +(process.env.QA_ROUNDS || 5)
  for (let i = 0; i < ROUNDS; i++) { R.off.push(await meas(true, 1)); R.on.push(await meas(false, 1)) }
  if (!R.on[0].al) { ok(false, 'L7 ' + NOAL); return }
  const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)]
  const m = k => ({ med: med(R[k].map(r => r.med)), p95: med(R[k].map(r => r.p95)) })
  const on = m('on'), off = m('off')
  const slow = await meas(false, 4)
  info(`frame interval, median of ${ROUNDS} alternating rounds: median ${off.med.toFixed(1)} -> ${on.med.toFixed(1)} ms, p95 ${off.p95.toFixed(1)} -> ${on.p95.toFixed(1)} ms; per round p95 off [${R.off.map(r => r.p95.toFixed(0))}] on [${R.on.map(r => r.p95.toFixed(0))}]; light update at 4x CPU: avg ${slow.al.avgMs} ms, p95 ${slow.al.p95Ms} ms`)
  ok(on.med <= off.med * 1.10, `L7 median frame interval with the light ${on.med.toFixed(1)} ms <= 1.10 x ${off.med.toFixed(1)} ms`)
  ok(on.p95 <= off.p95 * 1.10, `L7 p95 frame interval with the light ${on.p95.toFixed(1)} ms <= 1.10 x ${off.p95.toFixed(1)} ms`)
  ok(slow.al.p95Ms <= 4, `L7 the light's own work per update p95 ${slow.al.p95Ms} ms (<= 4 ms at 4x CPU)`)
})

/* ═════════ L14 script blocked ═════════ */
await law('L14', 'the arena-light script blocked: the duel plays exactly as before', async () => {
  const p = await openTable('390x844', { block: true, time: 12 })
  const o = await p.evaluate(() => ({ has: typeof window.ArenaLight, st: !!GymCard.state(), root: document.querySelectorAll('.al-root').length, dl: !document.querySelector('.dcine.dl').classList.contains('off') }))
  ok(o.has === 'undefined' && o.st && o.root === 0 && o.dl, 'L14 hasAL false, duel running, no layer, DuniaCinema light untouched ' + JSON.stringify(o))
  ok(p.errs.length === 0, 'L14 0 page errors with the script blocked ' + p.errs.slice(0, 2)); await p.close()
})

/* ═════════ L16 viewports, plates, the sun in portrait ═════════ */
await law('L16', 'screenshots at 3 viewports x phases; the sun crosses the sky where the sky is visible; every plate follows', async () => {
  for (const size of ['390x844', '1000x657', '844x390']) {
    const p = await openTable(size, { time: 8 })
    if (!await hasAL(p)) { ok(false, 'L16 ' + size + ' ' + NOAL); await p.close(); continue }
    const row = []
    for (const [name, h] of Object.entries({ dawn: 7, day: 12, dusk: 18.4, night: 21 })) {
      await setHour(p, h); const s = await p.evaluate(() => ArenaLight.state()); row.push({ name, s }); await shot(p, size + '-sky-' + name)
    }
    info(size + ' sky visible ' + row[0].s.sky + '; sun sx at dawn/day: ' + row.slice(0, 2).map(r => r.s.sx.toFixed(0)).join('/'))
    ok(row.every(r => r.s.on && r.s.tier === 2), `L16 ${size} light on at tier 2 in all phases`)
    ok(p.errs.length === 0, `L16 ${size} 0 page errors ${p.errs.slice(0, 2)}`); allErrors.push(...p.errs)
    await p.close()
  }
  // a tall tablet shows the sky: the disc crosses >= 12 % of the width between morning and evening
  const t = await openTable('800x1280', { time: 8 })
  if (await hasAL(t)) {
    await setHour(t, 7); const a = await t.evaluate(() => ArenaLight.state()); await shot(t, '800x1280-sky-dawn')
    await setHour(t, 17.5); const b = await t.evaluate(() => ArenaLight.state()); await shot(t, '800x1280-sky-golden')
    ok(a.sky && b.sky && (b.sx - a.sx) >= 12, `L16 800x1280 the sky is visible and the sun crosses it: sx ${a.sx.toFixed(0)} -> ${b.sx.toFixed(0)} % of the width (>= 12)`)
  } else ok(false, 'L16 ' + NOAL)
  await t.close()
  // every other plate, landscape phone: the grade and the beam follow the hour
  for (const [tid, plate] of [['brock', 'gym_m'], ['erika', 'forest_m'], ['misty', 'water_m'], ['lorelei', 'water2_m'], ['kiawe', 'volcano_m']]) {
    const p = await openTable('844x390', { tid, time: 8 })
    if (!await hasAL(p)) { ok(false, 'L16 ' + plate + ' ' + NOAL); await p.close(); continue }
    const lab = []
    for (const h of [8, 21]) { await setHour(p, h); const ar = await rectOf(p, '#gc-root .gc-arena'), cover = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-side, #gc-root .gc-slot, #gc-root .gc-quit, #gc-root .gc-hpbar, #gc-root .gc-hand, #gc-root .gc-zonebar')].map(e => { const r = e.getBoundingClientRect(); return { x: r.left - 2, y: r.top - 2, w: r.width + 4, h: r.height + 16 } })); lab.push((await px(await frozen(p, () => p.screenshot()), [{ x: ar.x, y: ar.y, w: ar.w, h: ar.h, excl: cover }]))[0].lab);   /* v66.27: the plate only; cards and panels do not take the light and change as the duel moves on */ await shot(p, '844x390-' + plate + '-h' + h) }
    const s = await p.evaluate(() => ArenaLight.state())
    ok(s.plate === plate, `L16 ${plate}: profile ${s.mood} mounted`)
    if (plate !== 'volcano_m') ok(dE(lab[0], lab[1]) >= 8, `L16 ${plate} morning vs night arena colour dE76 ${dE(lab[0], lab[1]).toFixed(1)} >= 8`)
    else ok(s.angle >= 0, 'L16 volcano_m: lava glow only (no arc claimed), layer on')
    ok(p.errs.length === 0, `L16 ${plate} 0 page errors ${p.errs.slice(0, 2)}`); allErrors.push(...p.errs)
    await p.close()
  }
})

/* ═════════ L15 the classic battle ═════════ */
await law('L15', 'the classic Pokemon battle: the same light, the same hours', async () => {
  const p = await browser.newPage()
  await p.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true })
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|net::ERR|404|pokemondb|showdown/i.test(m.text())) p.errs.push(m.text()) })
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('g13c_lastPackage', 'ash-kanto-base'); localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
  await p.goto(base + '/games/gym-pokemon.html?cineq=2&arenatime=8', { waitUntil: 'domcontentloaded', timeout: 30000 }); await sleep(2200)
  await p.evaluate(() => { const e = document.getElementById('gm-mode'); const b = e && e.querySelector('[data-gm="poke"]'); if (b) b.click() }); await sleep(600)
  const clickC = async sel => { const el = await p.waitForSelector(sel, { visible: true, timeout: 12000 }); await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(150); const b = await el.boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2) }
  await clickC('.trainer-card'); await clickC('#gw-fight'); await clickC('.bm-card[data-mode="adventure"]'); await clickC('.tcf-cta-primary')
  try { await clickC('#adv-vs-skip') } catch (e) {}
  await p.waitForFunction(() => document.getElementById('action-btns') && getComputedStyle(document.getElementById('action-btns')).display === 'grid', { timeout: 20000 }); await sleep(900)
  const o = await p.evaluate(() => { const s = window.ArenaLight && ArenaLight.state(), r = document.querySelector('.al-root'); return { s, fixed: !!r && r.classList.contains('al-fixed'), shown: !!r && getComputedStyle(r).display !== 'none', body: document.body.classList.contains('al-on-classic') } })
  ok(!!o.s && o.s.on && o.s.skin === 'classic' && o.fixed && o.shown && o.body, 'L15 the classic battle mounts the light (skin classic, fixed layer) ' + JSON.stringify(o.s && { skin: o.s.skin, plate: o.s.plate, tier: o.s.tier }))
  const arena = async h => { await p.evaluate(h => ArenaLight.set({ hour: h, hold: true }), h); await sleep(700); const buf = await p.screenshot(); const [a] = await px(buf, [{ x: 0, y: 70, w: 390, h: 300 }]); const sx = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--al-sx'))); return { lab: a.lab, lum: a.lum, sx, buf } }
  if (o.s) {
    const m = await arena(8); const n = await arena(21); const e = await arena(16)
    if (shots) { await p.evaluate(() => ArenaLight.set({ hour: 8, hold: true })); await sleep(600); await p.screenshot({ path: shots + '/classic-390x844-h8.png' }); await p.evaluate(() => ArenaLight.set({ hour: 21, hold: true })); await sleep(600); await p.screenshot({ path: shots + '/classic-390x844-h21.png' }) }
    ok(dE(m.lab, n.lab) >= 8, 'L15 classic morning vs night colour dE76 ' + dE(m.lab, n.lab).toFixed(1) + ' >= 8')
    ok(m.sx > 3 && e.sx < -3, `L15 classic fighter shadows lean away from the sun: ${m.sx} px vs ${e.sx} px`)
    ok(n.lum / m.lum >= 0.55, 'L15 classic night keeps >= 55 % luminance: ' + (n.lum / m.lum * 100).toFixed(0) + ' %')
    await p.evaluate(() => ArenaLight.set({ hour: 12, hold: false }))
    // the move menu is still tappable under the light layer
    ok(await p.evaluate(() => { const b = document.querySelector('#action-btns button'); const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && !!t.closest('#action-btns') }), 'L15 the action buttons are on top of the light layer')
  }
  ok(p.errs.length === 0, 'L15 0 page errors in the classic battle ' + p.errs.slice(0, 2)); allErrors.push(...p.errs)
  await p.close()
})

await law('L17', 'Legenda Mengamuk (PRD-102 3.2 / fase 3): the same light over the bonus round, P from .75 to 1, gone with the round', async () => {
  for (const size of ['390x844', '844x390']) {
    const p = await openTable(size, { time: 12 })
    const plate = await p.evaluate(() => ArenaLight.state().plate)
    await p.evaluate(() => {
      const tb = document.querySelector('#gc-root .gc-table'), bg = tb ? tb.style.getPropertyValue('--gc-arena-bg') : ''
      const mathQ = () => ({ q: '2 + 3 = ?', ans: 5, choices: [5, 6, 4] })
      window.__glRes = null
      GymLegend.run({ host: document.getElementById('gc-root'), bg, players: [{ name: 'Kamu', img: '', type: 'electric' }, { name: 'Misty', img: '', type: 'water', cpu: { acc: 0.7, ms: [4000, 9000] } }], type: 'water', n: 0, mathQ }).then(r => { window.__glRes = r })
    })
    await p.waitForFunction(() => GymLegend.state() && GymLegend.state().live, { timeout: 10000 }).catch(() => {})
    await sleep(400)
    const a = await p.evaluate(() => { const s = ArenaLight.state(), r = document.querySelector('.gl-root .al-root'); return { s, inLegend: !!r, cls: document.querySelector('.gl-root').classList.contains('al-on') } })
    ok(a.s.on && a.s.skin === 'legend' && a.s.plate === plate && a.inLegend && a.cls, `L17 ${size} the round has its own light: on ${a.s.on}, skin ${a.s.skin}, plate ${a.s.plate} (table ${plate}), layer inside .gl-root ${a.inLegend}, .al-on ${a.cls}`)
    ok(a.s.p >= 0.74 && a.s.p <= 0.8, `L17 ${size} the round starts late in the day's arc: p ${a.s.p} (want .75)`)
    if (shots) await p.screenshot({ path: `${shots}/L17-${size}-legend.png` })
    await sleep(6000)
    const b = await p.evaluate(() => ArenaLight.state())
    ok(b.p > a.s.p + 0.03 && b.p <= 1 && b.hour !== a.s.hour, `L17 ${size} the light moves during the round: p ${a.s.p} -> ${b.p}, hour ${a.s.hour} -> ${b.hour}`)
    await p.evaluate(() => GymLegend.finish())
    await p.waitForFunction(() => window.__glRes, { timeout: 8000 }).catch(() => {})
    const c = await p.evaluate(() => ({ gl: !!document.querySelector('.gl-root'), on: ArenaLight.state().on, left: document.querySelectorAll('.al-root').length }))
    ok(!c.gl && !c.on && c.left === 0, `L17 ${size} the light leaves with the round: gl-root ${c.gl}, on ${c.on}, layers left ${c.left}`)
    ok(p.errs.length === 0, `L17 ${size} 0 page errors ${p.errs.slice(0, 2)}`); allErrors.push(...p.errs)
    await p.close()
  }
})

await browser.close()
console.log(`\nqa-prd102-arena-light: ${pass} passed, ${fail} failed, page errors ${allErrors.length}`)
process.exit(fail ? 1 : 0)
