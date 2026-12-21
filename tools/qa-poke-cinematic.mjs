// Gate: Duel Kartu cinematic attacks in the REAL duel table (owner 2026-12-19). Run under the shared browser lock:
//   TMPDIR=~/.cache/qa-tmp flock -w 900 /tmp/claude-1000/kereta-browser.lock timeout 900 env QA_BASE=http://127.0.0.1:<port> node tools/qa-poke-cinematic.mjs
//   QA_SHOTS=<dir>   writes mid-attack screenshots (fire / grass / flying, big + K.O.) at both sizes
//   QA_FAST=1        only the first size (390x844), the 4 listed types for fps
// L3  reduced motion (emulated), PRD-105 v66.29 gentle: every type is a gentle flight (kind 'gentle', <= 900 ms), no
//     signature cinematic node (sig*) animates, nothing left behind. Before v66.29: a <= 450 ms fade, nothing moved.
// L4  390x844, full cinematic attack: >= 50 fps, effect nodes before == after, 0 page errors
import puppeteer from 'puppeteer'
import { mkdir } from 'node:fs/promises'

const BASE = process.env.QA_BASE || 'http://127.0.0.1:8081'
const SHOTS = process.env.QA_SHOTS
if (SHOTS) await mkdir(SHOTS, { recursive: true })
const TYPES = ['fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy','normal']
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })

async function tap (page, sel) {
  for (let i = 0; i < 30; i++) {   // up to ~6 s: the start screen is slow on a loaded machine
    const el = await page.$(sel); if (!el) { await sleep(200); continue }
    try { await el.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })); await el.click(); return } catch (e) { await sleep(150) }
  }
  throw new Error('cannot tap ' + sel)
}
async function table (w, h, reduced) {
  // its own browser context: the first table opens a pack and saves progress, and the next table then never sees the
  // start screen ("cannot tap [data-act=adv]")
  const page = await (await browser.createBrowserContext()).newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument(() => { try { Object.defineProperty(navigator, 'serviceWorker', { configurable: true, get: () => ({ register: () => Promise.reject(new Error('blocked')), addEventListener () {}, ready: Promise.resolve({}) }) }) } catch (_) {} })
  await page.goto(BASE + '/games/gym-pokemon.html', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(1200)
  await tap(page, '#gm-mode [data-gm="card"]'); await sleep(500)
  await tap(page, '#gc-root [data-act="adv"]'); await sleep(400)
  await tap(page, '#gc-root .gc-pack:nth-child(2)'); await sleep(200)
  await tap(page, '#gc-root [data-act="team-next"]'); await sleep(400)
  await tap(page, '#gc-root .gc-tcard[aria-disabled="false"]'); await sleep(500)
  await tap(page, '#gc-root [data-act="start"]'); await sleep(3500)
  for (let i = 0; i < 3; i++) { if (await page.$('#gc-root .gc-over .gc-btn')) { await tap(page, '#gc-root .gc-over .gc-btn'); await sleep(250) } }
  await page.waitForSelector('#gc-root .gc-slot.me .gk', { timeout: 20000 }); await page.waitForSelector('#gc-root .gc-slot.op .gk', { timeout: 20000 })
  await page.waitForFunction(() => window.VFX && VFX.Poke && VFX.Poke.ready(), { timeout: 20000 })
  await page.evaluate(() => { VFX.Poke.prime() }); await sleep(1500)
  return { page, errors }
}
// the same two cards + arena on an otherwise empty page: measures what the EFFECT costs, without the duel table's own load
async function isolated (w, h, reduced) {
  const page = await browser.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.goto(BASE + '/games/vfx-poke.js', { waitUntil: 'load' })
  for (const u of ['/games/vfx-engine.js', '/games/data/vfx-db.js', '/games/vfx-poke.js']) await page.addScriptTag({ url: BASE + u })
  await page.evaluate((w, h) => {
    document.body.style.cssText = 'margin:0;background:#1c2a3a;overflow:hidden'
    const card = (cls, x, y) => '<div class="gc-slot ' + cls + '" style="position:absolute;left:' + x + 'px;top:' + y + 'px"><div class="gk" style="width:' + Math.round(w * 0.38) + 'px;height:' + Math.round(h * 0.26) + 'px;border-radius:14px;background:linear-gradient(160deg,#f4efe2,#cfc6b0);box-shadow:0 4px 14px rgba(0,0,0,.45)"></div></div>'
    document.body.innerHTML = '<div id="gc-root"><div class="gc-arena" style="position:fixed;inset:0">' + card('op', w * 0.52, h * 0.1) + card('me', w * 0.08, h * 0.58) + '</div></div>'
  }, w, h)
  await page.waitForFunction(() => window.VFX && VFX.Poke && VFX.Poke.ready(), { timeout: 20000 })
  await page.evaluate(() => { VFX.Poke.prime() }); await sleep(1500)
  return { page, errors }
}
// plays one signature attack on the real cards and reports what it did
const attack = (page, type, o) => page.evaluate((type, o) => new Promise(res => {
  const me = document.querySelector('#gc-root .gc-slot.me .gk'), op = document.querySelector('#gc-root .gc-slot.op .gk')
  const fxCount = () => document.querySelectorAll('[data-vfx]').length
  const before = fxCount(), t0 = performance.now(); let frames = 0, worst = 0, last = t0, maxNodes = 0, tf = false
  const r = VFX.Poke.signature(type, me, op, Object.assign({ arena: document.querySelector('#gc-root .gc-arena') }, o))
  if (!r) return res({ none: true })
  const stop = t0 + r.ms + 150
  ;(function tick (now) {
    frames++; worst = Math.max(worst, now - last); last = now; maxNodes = Math.max(maxNodes, fxCount())
    document.querySelectorAll('[data-vfx^="sig"]').forEach(n => { if (n.style.transform && n.style.transform !== 'none') tf = true })
    if (now < stop) requestAnimationFrame(tick)
    else setTimeout(() => {
      const gone = performance.now() - t0
      res({ kind: r.kind, landMs: r.landMs, ms: r.ms, frames, fps: frames / ((now - t0) / 1000), worst, maxNodes, before, after: fxCount(), inlineTransform: tf, gone })
    }, 1200)
  })(t0)
}), type, o)

const SIZES = process.env.QA_SIZE ? [process.env.QA_SIZE.split('x').map(Number)] : (process.env.QA_FAST ? [[390, 844]] : [[390, 844], [1280, 800]])
for (const [w, h] of SIZES) {
  const { page, errors } = await table(w, h, false)
  const tag = w + 'x' + h
  if (w === 390) {
    // control: the same table with NO effect, and with the old single-projectile launch(): what this headless setup can do at all
    const fpsOf = (page, run) => page.evaluate(run => new Promise(res => {
      const t0 = performance.now(); let n = 0
      if (run === 'launch') VFX.Poke.launch('fire', document.querySelector('#gc-root .gc-slot.me .gk'), document.querySelector('#gc-root .gc-slot.op .gk'), { duration: 300, big: true, superEff: true })
      ;(function tick (now) { n++; if (now - t0 < 1500) requestAnimationFrame(tick); else res(n / ((now - t0) / 1000)) })(t0)
    }), run)
    // the control is the median of 3 runs: one 1.5 s sample swung 17-30 fps on the same idle table (v66.10 runs)
    const idle = await fpsOf(page, 'idle'); await sleep(800)
    const olds = []; for (let k = 0; k < 3; k++) { olds.push(await fpsOf(page, 'launch')); await sleep(1200) }
    const old = olds.slice().sort((x, y) => x - y)[1]
    console.log('  control fps: idle table', idle.toFixed(1), '| old launch() big hit, median of', olds.map(x => x.toFixed(1)).join('/'), '=', old.toFixed(1))
    // L4: every type, the full cinematic (K.O.) version
    const rows = []
    for (const t of TYPES) { rows.push([t, await attack(page, t, { big: true, ko: true })]); await sleep(300) }
    console.log('  IN THE DUEL TABLE (the table alone idles at ' + idle.toFixed(1) + ' fps here):')
    for (const [t, r] of rows) console.log(('  ' + t).padEnd(11), r.kind, 'ms', r.ms, 'fps', r.fps && r.fps.toFixed(1), 'worst frame', r.worst && r.worst.toFixed(0), 'peak nodes', r.maxNodes, 'before', r.before, 'after', r.after)
    const leak = rows.filter(([, r]) => r.after !== r.before).map(([t, r]) => t + ' ' + r.before + '->' + r.after)
    ok(leak.length === 0, `L4 ${tag} table: effect nodes before == after for every type (leaks: ${leak.join(', ') || 'none'})`)
    const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1]
    ok(med(rows.map(([, r]) => r.fps)) >= old, `L4 ${tag} table: the median K.O. attack is not slower than the old launch() big hit (${med(rows.map(([, r]) => r.fps)).toFixed(1)} vs ${old.toFixed(1)} fps)`)
    // the effect itself, isolated (60 fps page): the law
    const iso = await isolated(w, h, false), r2 = []
    const base = await fpsOf(iso.page, 'idle'); await sleep(500)
    for (const t of TYPES) { r2.push([t, await attack(iso.page, t, { big: true, ko: true })]); await sleep(300) }
    console.log('  ISOLATED (page idles at ' + base.toFixed(1) + ' fps):')
    for (const [t, r] of r2) console.log(('  ' + t).padEnd(11), r.kind, 'ms', r.ms, 'fps', r.fps && r.fps.toFixed(1), 'worst frame', r.worst && r.worst.toFixed(0), 'peak nodes', r.maxNodes, 'before', r.before, 'after', r.after)
    const slowT = r2.filter(([, r]) => r.none || r.fps < 50).map(([t, r]) => t + ' ' + (r.fps && r.fps.toFixed(1)))
    ok(slowT.length === 0, `L4 ${tag} isolated: a full cinematic attack keeps >= 50 fps for every type (below: ${slowT.join(', ') || 'none'}; min ${Math.min(...r2.map(([, r]) => r.fps)).toFixed(1)}, page idle ${base.toFixed(1)})`)
    const leak2 = r2.filter(([, r]) => r.after !== r.before).map(([t, r]) => t + ' ' + r.before + '->' + r.after)
    ok(leak2.length === 0, `L4 ${tag} isolated: effect nodes before == after for every type (leaks: ${leak2.join(', ') || 'none'})`)
    ok(iso.errors.length === 0, 'isolated 0 page errors (' + iso.errors.slice(0, 2).join(' | ') + ')')
    await iso.page.close()
  }
  if (SHOTS) for (const t of (process.env.QA_SHOT_TYPES === 'all' ? TYPES : (process.env.QA_SHOT_TYPES || 'fire,grass,flying').split(','))) {
    // freeze every effect timeline at fixed fractions of the landing time, so each frame is exact (not a race with the screenshot)
    for (const [name, o, fr] of (process.env.QA_SHOT_FRAMES ? [['ko', { big: true, ko: true }, process.env.QA_SHOT_FRAMES.split(',').map(Number)]] : [['ko', { big: true, ko: true }, [0.3, 0.6, 0.92]], ['normal', {}, [0.7]]])) for (const f of fr) {
      // one frame per call: the effect nodes are removed by real-time timers, so a slow multi-shot sequence would outlive them
      const L = await page.evaluate((type, o) => {
        const me = document.querySelector('#gc-root .gc-slot.me .gk'), op = document.querySelector('#gc-root .gc-slot.op .gk')
        const r = VFX.Poke.signature(type, me, op, Object.assign({ arena: document.querySelector('#gc-root .gc-arena') }, o))
        window.__fz = document.getAnimations().filter(a => { const t = a.effect && a.effect.target; return t && t.getAttribute && /^sig/.test(t.getAttribute('data-vfx') || '') })
        window.__fz.forEach(a => a.pause())
        return r.landMs
      }, t, o)
      await page.evaluate(ms => { window.__fz.forEach(a => { try { a.currentTime = ms } catch (e) {} }) }, f * L)
      await sleep(+process.env.QA_SHOT_SETTLE || 120)
      await page.screenshot({ path: `${SHOTS}/${t}-${name}-${Math.round(f * 100)}-${tag}.png` })
      await sleep(2800)
    }
  }
  ok(errors.length === 0, `${tag} 0 page errors (${errors.slice(0, 2).join(' | ')})`)
  await page.close()
}
// L3: reduced motion, real browser
{
  const { page, errors } = await table(390, 844, true)
  const rows = []
  for (const t of TYPES) rows.push([t, await attack(page, t, { big: true, ko: true })])
  // nothing left behind = no more effect nodes after than before (the first attack may clear 2 from the table's opening)
  const bad = rows.filter(([, r]) => r.none || r.kind !== 'gentle' || r.ms > 900 || r.after > r.before)
  console.log('  reduced:', rows.map(([t, r]) => t + ' ' + r.ms + 'ms').join(', '))
  ok(bad.length === 0, `L3 reduced motion: every type is a gentle flight (<= 900 ms), nothing left behind (bad: ${bad.map(([t, r]) => t + JSON.stringify({ kind: r.kind, ms: r.ms, b: r.before, a: r.after })).join(' ') || 'none'})`)
  // no transform animation on any effect node while a reduced attack runs
  const sweep = await page.evaluate(() => new Promise(res => {
    const me = document.querySelector('#gc-root .gc-slot.me .gk'), op = document.querySelector('#gc-root .gc-slot.op .gk'); let n = 0
    VFX.Poke.signature('flying', me, op, { big: true, ko: true })
    const iv = setInterval(() => { document.getAnimations().forEach(a => { const e = a.effect, t = e && e.target; if (t && t.getAttribute && /^sig/.test(t.getAttribute('data-vfx') || '') && e.getKeyframes().some(k => k.transform && k.transform !== 'none')) n++ }) }, 30)
    setTimeout(() => { clearInterval(iv); res(n) }, 900)
  }))
  ok(sweep === 0, `L3 reduced motion: 0 signature-cinematic (sig*) transform animations while a flying K.O. plays gently (${sweep})`)
  ok(errors.length === 0, 'reduced 0 page errors (' + errors.slice(0, 2).join(' | ') + ')')
  await page.close()
}
await browser.close()
console.log(fail ? `\n${fail} FAILED, ${pass} passed` : `\nALL ${pass} CHECKS PASS`)
process.exit(fail ? 1 : 0)
