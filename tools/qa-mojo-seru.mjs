// G31 "Mojo lebih seru" gate (owner 2026-12-19). Laws L1-L5 of the more-exciting chase.
//   node tools/qa-mojo-seru.mjs            full gate (needs the dev server on a 86xx port)
//   QA_SIZES=390x844 QA_FAST=1 ...          one viewport, skip the idle baseline
//
// L1 each new feature is observable in real play with real taps (state or DOM evidence per feature).
// L2 0 page errors; the existing Mojo gates still pass (this gate reuses the chase start path).
// L3 >= 50 fps median during play at 390x844 headless (report idle baseline).
// L4 reduced motion: no shake/zoom, still playable (the streak + shout still appear, as a fade).
// L5 screenshots at 390x844, 844x390, 1280x800 of the exciting moments — looked at and fixed.
//
// The features: (a) star streak badge that pops every 5, (b) chained near miss with sparks,
// (c) big shout word (NGEBUT/BERUNTUN/SALIP/TANGKAP/HEBAT), (d) camera punch (zoom) on impacts,
// (e) per-vehicle trail while boosting, (f) slow-mo + ray fan + star rain on the finish/capture.
// Reuses the same start path, picker/quiz/atmos wiring and QA seams as the main Mojo chase gate (its name is left out here on purpose: tools/test-orphan-gates.mjs would read it as wired).
import puppeteer from 'puppeteer'
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..')
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8611'
const url = BASE + '/games/mojo-swoptops.html?unlock=1&chase=1'
const out = process.env.QA_SHOTS || '/tmp/mojo-seru-qa'; fs.mkdirSync(out, { recursive: true })
const sizes = (process.env.QA_SIZES || '390x844,844x390,1280x800').split(',').map(x => x.split('x').map(Number))
const GPU = process.env.QA_GPU !== '0'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const issues = []; let passed = 0
function check (ok, msg) { if (ok) { passed++; console.log('ok', msg) } else { issues.push(msg); console.error('FAIL', msg) } }
const report = {}

const EMOJI = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u{1F000}-\u{1F2FF}]/u
const BANNED = /spring|bounce/i

async function openStage (p, stage) {
  await p.evaluate(() => { const b = document.querySelector('#scr-splash .splash-stage>.btn'); if (b) b.click() })
  await sleep(250)
  await p.click('#btn-race'); await sleep(400)
  if (await p.$('.team-card[data-team="mojo"]')) { await p.click('.team-card[data-team="mojo"]'); await sleep(400) }
  const card = await p.$(`.race-card[data-stage="${stage}"]`)
  await card.evaluate(e => e.scrollIntoView({ block: 'center' })); await card.click()
  await p.waitForSelector('#mc-go, .mcp-go', { timeout: 20000 }); await sleep(300)
}
async function go (p, ms = 20000) {
  await p.waitForSelector('#mc-go, .mcp-go', { timeout: ms }); await sleep(450)
  if (await p.$('.mcp-go')) await p.evaluate(() => document.querySelector('.mcp-go').click()); else await p.click('#mc-go')
}
async function wire (p) {
  const has = await p.evaluate(() => ({ picker: !!window.MojoChasePicker, atmos: !!window.MojoChaseAtmos }))
  if (process.env.QA_PICKER !== '0' && !has.picker) {
    await p.addStyleTag({ url: BASE + '/games/mojo-chase-ui.css' })
    await p.addScriptTag({ url: BASE + '/games/mojo-chase-picker.js' }); await p.addScriptTag({ url: BASE + '/games/mojo-chase-quiz.js' })
  }
  await p.evaluate(() => { window.__mcNoGameOver = true; window.__mcNoCrashQuiz = true })
  if (process.env.QA_ATMOS !== '0' && !has.atmos) {
    await p.addScriptTag({ url: BASE + '/games/data/mojo-chase-atmos-data.js' }); await p.addScriptTag({ url: BASE + '/games/mojo-chase-atmos.js' })
  }
}
async function state (p) { return p.evaluate(() => __mojoChase.state()) }
async function waitState (p, fn, ms) { const t = Date.now(); while (Date.now() - t < ms) { const s = await state(p); if (fn(s)) return s; await sleep(150) } return state(p) }

const launched = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--disable-audio-output'].concat(GPU ? ['--use-angle=vulkan', '--enable-gpu'] : []) })
const browser = { newPage: async () => { const pg = await launched.newPage(); await pg.setBypassServiceWorker(true); return pg }, close: () => launched.close() }

// L3 idle baseline: open one stage, sit in 'active' with the clean autopilot, read frameMedian (no new features fire yet)
let idleMedian = 0
if (!process.env.QA_FAST) {
  const pi = await browser.newPage(); await pi.setViewport({ width: 390, height: 844, hasTouch: true, deviceScaleFactor: 1 })
  const ierr = []; pi.on('pageerror', e => ierr.push(e.message))
  await pi.goto(url, { waitUntil: 'networkidle2' }); await pi.waitForFunction(() => window.MojoChaseMenu && window.__mojo); await wire(pi)
  await openStage(pi, 'kota'); await go(pi)
  await waitState(pi, s => s.state === 'active', 16000)
  await pi.evaluate(() => __mojoChase.auto({ mode: 'clean' })); await sleep(4000)
  const si = await state(pi); idleMedian = si.frameMedian
  check(ierr.length === 0, `idle: 0 page errors (${ierr.length})`)
  await pi.close()
  report.idleMedian = idleMedian
  console.log(`idle baseline 390x844 (clean autopilot, no features firing): median frame ${idleMedian.toFixed(1)} ms = ${(1000 / idleMedian).toFixed(1)} fps`)
}

// the exciting moments: open the stage, get to 'active', then drive each feature and read state + DOM
for (const [width, height] of sizes) {
  const port = height > width
  const p = await browser.newPage(); await p.setViewport({ width, height, deviceScaleFactor: 1, hasTouch: width < 900 })
  const errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
  await p.goto(url, { waitUntil: 'networkidle2' }); await p.waitForFunction(() => window.MojoChaseMenu && window.__mojo); await wire(p)
  await openStage(p, width === 1280 ? 'pantai' : 'kota'); await go(p)
  await waitState(p, s => s.state === 'active', 16000)
  const all = []
  let st = null, sb = null

  // (f) finish slow-mo + celebrate: force the win, read shout + celT + slows + a screenshot
  if (process.env.QA_FINISH !== '0') {
    await p.evaluate(() => { __mojoChase.auto(null); __mojoChase.force({ prog: 0.97, best: 0.97, hasRocket: true, rocket: 1, streak: 0 }); __mojoChase.auto({ mode: 'clean' }) })
    let sf = await waitState(p, s => s.celT > 0 || s.state === 'result', 60000)
    await sleep(350)
    const sw = await state(p)
    const domShout = await p.evaluate(() => { const e = document.querySelector('.mc-shout'); return { on: e && e.classList.contains('on'), text: e ? e.textContent : '' } })
    await p.screenshot({ path: `${out}/${width}x${height}-finish.png` })
    check(sw.slows > 0 && sw.shouts > 0, `${width}x${height} finish: the slow-mo + shout ran (state ${sw.state}, slows ${sw.slows}, shouts ${sw.shouts})`)
    check(sf.celT > 0, `${width}x${height} finish: the celebrate ray fan + star rain ran (celT ${Number(sf.celT).toFixed(2)})`)
    check(domShout.on && /TANGKAP|SALIP|FINIS|HEBAT/.test(domShout.text), `${width}x${height} finish: the shout DOM showed ("${domShout.text}")`)
    all.push('finish')
    await waitState(p, s => s.state === 'result', 20000); await p.click('#mc-done').catch(() => {})
  }

  // reopen a fresh stage for the in-play features
  if (process.env.QA_FINISH !== '0') { await openStage(p, 'kota'); await go(p); await waitState(p, s => s.state === 'active', 16000) }

  // (a) star streak badge: pick 6 stars, read the badge + a screenshot at 5
  if (process.env.QA_STREAK !== '0') {
    await p.evaluate(() => { __mojoChase.auto(null); __mojoChase.clearObjs() })
    for (let i = 0; i < 6; i++) { await p.evaluate(() => { __mojoChase.clearObjs(); __mojoChase.emitTest('star') }); await sleep(120) }
    await sleep(200)
    const ss = await state(p)
    const dom = await p.evaluate(() => { const e = document.querySelector('.mc-streak'); return { on: e && e.classList.contains('on'), big: e && e.classList.contains('big'), text: document.querySelector('.mc-streak b') ? document.querySelector('.mc-streak b').textContent : '' } })
    await p.screenshot({ path: `${out}/${width}x${height}-streak.png` })
    check(ss.streak >= 6 && dom.on, `${width}x${height} streak: the badge shows after 6 stars (state ${ss.streak}, DOM on ${dom.on}, text "${dom.text}")`)
    check(ss.bigBursts >= 1, `${width}x${height} streak: the 5th star gave a big burst (${ss.bigBursts})`)
    // the floating page sound button must not sit on the HUD (844x390 had it over the timer: "00:" cut off)
    await sleep(400)   // page-mute re-places itself every 300 ms
    const hud = await p.evaluate(() => {
      const m = document.getElementById('dunia-page-mute'), box = e => e && e.getBoundingClientRect()
      if (!m || m.hidden) return { mute: 'hidden', hits: [] }
      const a = box(m), hits = ['.mc-timer', '.mc-streak'].filter(s => { const e = document.querySelector(s), b = box(e); return e && b.width > 0 && getComputedStyle(e).display !== 'none' && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top })
      return { mute: Math.round(a.left) + ',' + Math.round(a.top), hits }
    })
    check(!hud.hits.length, `${width}x${height} HUD: the sound button (${hud.mute}) covers nothing of the timer or badge (${hud.hits.join(',') || 'none'})`)
    all.push('streak')
  }

  // (b) chained near miss: a blocker in Mojo's own lane; a pointerdown goes to the real arrow button (the handler the finger uses) ~0.1 s before it
  // arrives, so Mojo is still mid-change when it passes (not hit, not clear): "Nyaris!", then a second within 5 s chains
  if (process.env.QA_NEAR !== '0') {
    await p.evaluate(() => { __mojoChase.auto(null); __mojoChase.clearObjs() })
    const dodge = type => p.evaluate(type => new Promise(res => {
      const k = __mojoChase.state(); const lane = k.lane; const sel = lane === 2 ? '.mc-btn.l' : '.mc-btn.r'
      __mojoChase.spawnAt(type, lane, 16)
      const t0 = performance.now()
      ;(function tick () {
        const o = __mojoChase.ahead().find(x => x.lane === lane && x.type === type)
        if (o && o.secs < 0.12) { const b = __mojoChase.state(); document.querySelector(sel).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); setTimeout(() => res(Object.assign(__mojoChase.state(), { clickSecs: o.secs, laneBefore: b.lane, hitsBefore: b.hits, st0: b.state })), 1200); return }
        if (performance.now() - t0 > 6000) return res(__mojoChase.state())
        requestAnimationFrame(tick)
      })()
    }), type)
    await dodge('crate'); await p.evaluate(() => __mojoChase.clearObjs())
    const sn = await dodge('cone')
    await p.screenshot({ path: `${out}/${width}x${height}-near.png` })
    check(sn.near >= 1, `${width}x${height} near: a near miss was counted from a real tap (near ${sn.near}, chain ${sn.nearChain}, hits ${sn.hits} vs ${sn.hitsBefore}, lane ${sn.laneBefore}->${sn.lane}, secs ${sn.clickSecs && sn.clickSecs.toFixed(3)}, state ${sn.st0})`)
    all.push('near')
  }

  // (c) shout word + (d) camera punch + (e) trail: trigger a boost, read the shout + zoom + turbos + trailN
  if (process.env.QA_TURBO !== '0') {
    await p.evaluate(() => __mojoChase.auto(null))
    await p.evaluate(() => __mojoChase.emitTest('boost'))
    await sleep(600)
    st = await state(p)
    const dom = await p.evaluate(() => { const e = document.querySelector('.mc-shout'); return { on: e && e.classList.contains('on'), text: e ? e.textContent : '' } })
    await p.screenshot({ path: `${out}/${width}x${height}-turbo.png` })
    check(st.turbos >= 1, `${width}x${height} turbo: a turbo moment fired (${st.turbos})`)
    check(dom.on && /NGEBUT/.test(dom.text), `${width}x${height} turbo: the NGEBUT shout showed ("${dom.text}")`)
    check(st.zoom > 0.001, `${width}x${height} turbo: the camera punch zoomed (${st.zoom})`)
    check(st.trailN > 0, `${width}x${height} trail: the per-vehicle trail spawned particles (${st.trailN})`)
    all.push('turbo')
  }

  // (a again) BROK clears the streak + the badge hides; also the hit-stop
  if (process.env.QA_BROK !== '0') {
    await p.evaluate(() => __mojoChase.auto(null))
    // the streak is read in the same task as the crash (hit() is synchronous): within the 400 ms below a star on the road
    // can be picked again, which read "state 1" on the CI runner (5d45899a) although the reset had happened
    const afterHit = await p.evaluate(() => { __mojoChase.clearObjs(); __mojoChase.force({ tauntAt: -99 }); __mojoChase.emitTest('brok'); return __mojoChase.state().streak })
    await sleep(400)
    sb = { ...(await state(p)), streak: afterHit }
    const dom = await p.evaluate(() => { const e = document.querySelector('.mc-streak'); return { on: e && e.classList.contains('on') } })
    await p.screenshot({ path: `${out}/${width}x${height}-brok.png` })
    check(sb.streak === 0 && !dom.on, `${width}x${height} brok: a crash resets the streak and hides the badge (state ${sb.streak}, DOM on ${dom.on})`)
    all.push('brok')
  }

  // L1: at least 4 of the 6 features were observed this viewport
  check(all.length >= 4, `${width}x${height} L1: ${all.length} of 6 features observed (${all.join(',')})`)
  // L2: 0 page errors this viewport, no emoji, no "spring/bounce" in the kid-visible text
  check(errors.length === 0, `${width}x${height} L2: 0 page errors (${errors.length}: ${(errors[0] || '').slice(0, 80)})`)
  const txt = await p.evaluate(() => document.getElementById('chase-host') ? document.getElementById('chase-host').innerText : '')
  check(!EMOJI.test(txt), `${width}x${height} L2: no emoji in the chase`)
  check(!BANNED.test(txt), `${width}x${height} L2: no "bounce/spring" in kid-visible text`)
  // L3: median frame time during the turbo burst (busy)
  const last = st || sb
  if (last && last.frameMedian) check(last.frameMedian <= 1000 / 50, `${width}x${height} L3: >= 50 fps median during play (${(1000 / last.frameMedian).toFixed(1)} fps)`)
  await p.close()
}

// L4: reduced motion. No shake/zoom in the state, the streak + shout still appear (as a fade), the game is still playable (a real tap changes lane).
{
  const p = await browser.newPage(); await p.setViewport({ width: 390, height: 844, hasTouch: true, deviceScaleFactor: 1 })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  const errors = []; p.on('pageerror', e => errors.push(e.message))
  await p.goto(url, { waitUntil: 'networkidle2' }); await p.waitForFunction(() => window.MojoChaseMenu && window.__mojo); await wire(p)
  await openStage(p, 'kota'); await go(p)
  await waitState(p, s => s.state === 'active', 16000)
  await p.evaluate(() => __mojoChase.auto(null))
  // a turbo + a finish under reduced motion
  await p.evaluate(() => __mojoChase.emitTest('boost')); await sleep(500)
  const st = await state(p)
  const dom = await p.evaluate(() => { const s = document.querySelector('.mc-streak'); const h = document.querySelector('.mc-shout'); return { streak: s && getComputedStyle(s).opacity, shout: h && getComputedStyle(h).opacity } })
  check(st.rm === true, `L4 reduced: the game knows reduced motion is on (rm ${st.rm})`)
  check(st.zoom === 0, `L4 reduced: no camera zoom/punch (${st.zoom})`)
  // the streak + shout are still reachable (they fade, not removed): force a streak + a shout
  const ss2 = await p.evaluate(() => { __mojoChase.clearObjs(); for (let i = 0; i < 5; i++) __mojoChase.emitTest('star'); const k = __mojoChase.state(), e = document.querySelector('.mc-streak'); return Object.assign(k, { domOn: !!e && e.classList.contains('on') }) })
  check(ss2.streak >= 5 && ss2.domOn, `L4 reduced: the streak badge still shows (${ss2.streak}, on ${ss2.domOn})`)
  check(ss2.zoom === 0, `L4 reduced: still no camera zoom after a big streak reward (${ss2.zoom})`)
  await p.evaluate(() => __mojoChase.clearObjs()); await sleep(300)
  // a crash under reduced motion: no shake, no hit-stop slow-down
  const sk = await p.evaluate(() => { __mojoChase.force({ tauntAt: -99 }); __mojoChase.emitTest('brok'); const k = __mojoChase.state(); return { shake: k.shake, hitStop: k.hitStop, hits: k.hits } })
  check(sk.hits >= 1 && sk.shake === 0 && sk.hitStop === 0, `L4 reduced: a crash makes no shake and no hit-stop (hits ${sk.hits}, shake ${sk.shake}, hitStop ${sk.hitStop})`)
  await sleep(1400)
  // a real tap still changes lane
  const lane0 = ss2.lane
  const btn = await p.$(lane0 > 0 ? '.mc-btn.l' : '.mc-btn.r'); await btn.tap(); await sleep(500)
  const sf = await state(p)
  check(sf.lane !== lane0, `L4 reduced: a real tap still changes lane (${lane0} -> ${sf.lane})`)
  await p.screenshot({ path: `${out}/390x844-reduced.png` })
  await p.close()
}

await browser.close()

// L5: the screenshots exist (looked at by the human; this gate asserts they were taken)
const want = ['390x844-streak.png', '390x844-near.png', '390x844-turbo.png', '390x844-finish.png', '844x390-turbo.png', '1280x800-turbo.png', '390x844-reduced.png']
for (const f of want) check(fs.existsSync(path.join(out, f)), `L5 screenshot taken: ${f}`)
// no banned colour tokens leaked into the new CSS (no violet/navy/neon/glass/white-outline in the new rules)
if (fs.existsSync(path.join(root, 'games/mojo-chase.css'))) {
  const css = fs.readFileSync(path.join(root, 'games/mojo-chase.css'), 'utf8')
  const seru = css.slice(css.indexOf('v66.10')).replace(/\/\*[\s\S]*?\*\//g, '')
  check(!/violet|navy|neon|backdrop-filter|outline:\s*[^;]*#fff/i.test(seru), 'L5 CSS: no violet/navy/neon/glass/white-outline in the new rules')
}

console.log(`\nmojo-seru: ${passed} passed, ${issues.length} failed`)
if (issues.length) { console.log(issues.map(m => '  - ' + m).join('\n')); process.exit(1) }
console.log('ALL PASS')
