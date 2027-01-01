// tools/qa-prd91-kit.mjs — PRD-91 control motion (games/dunia-kit.js) on the real pages, by real input.
//   M1 no jump    every transition passes through >= 8 sampled values, no frame moves more than 40 % of the way
//   M2 spring     switch / magnet / tilt settle on their own, with a small overshoot (switch 1-15 %) and a stretch
//   M3 no jank    while the switch and the magnet move (CPU 2x slower): slow frames <= resting + 5 %, median <= resting + 4 ms
//                 (best of up to three resting/moving pairs: a noisy runner, not the springs, failed single pairs)
//   M4 behaviour  hold < 1.2 s never confirms and drains back smoothly, hold >= 1.2 s confirms once; the pause menu
//                 grows from the tapped point; the slider still sets the volume; the tab indicator's leading edge
//                 moves first; a slow picture shows a skeleton that morphs into the card
//   M5 access     pause menu: no emoji, buttons >= 48 px, role dialog; the hold button keeps its words
//   M6 reduced    prefers-reduced-motion: the switch is at its end at once and no kit animation runs
// Usage: QA_BASE=http://127.0.0.1:8089 node tools/qa-prd91-kit.mjs [shotsDir]
import puppeteer from 'puppeteer'
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8097'
const SHOTS = process.argv[2] || ''
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23F8}-\u{23FA}\u{25B6}]/u

// sample a value every animation frame for ms; fn runs in the page and returns a number
async function sample (page, fn, ms) {
  return page.evaluate((src, ms) => new Promise(res => {
    const f = new Function('return (' + src + ')()'), out = [], t0 = performance.now()
    const step = () => { out.push(f()); if (performance.now() - t0 < ms) requestAnimationFrame(step); else res(out) }
    requestAnimationFrame(step)
  }), fn.toString(), ms)
}
function motion (vals, from, to) {
  const total = Math.abs(to - from) || 1, distinct = new Set(vals.map(v => v.toFixed(2))).size
  let jump = 0; for (let i = 1; i < vals.length; i++) jump = Math.max(jump, Math.abs(vals[i] - vals[i - 1]) / total)
  const over = to > from ? (Math.max(...vals) - to) / total : (to - Math.min(...vals)) / total
  return { distinct, jump: +jump.toFixed(3), over: +over.toFixed(3), end: +vals[vals.length - 1].toFixed(2) }
}
async function open (b, path, size, reduced) {
  const [w, h] = size.split('x').map(Number), page = await b.newPage(), errors = []
  await page.setViewport({ width: w, height: h })
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.on('pageerror', e => errors.push(e.message))
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
  await page.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 60000 })
  await page.waitForFunction(() => !!window.DuniaKit, { timeout: 15000 }).catch(() => {})
  await sleep(800)
  return { page, errors }
}

// the machine's real GPU (as the 'good device' gates do): with software compositing the hub itself paints at 100 ms a
// frame at 1280 on the OLD tree too, which measures the headless renderer, not the springs
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output', '--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] })
try {
  /* ── hub: switch, hold, magnet, fps ───────────────────────────────────────────────────────────────────────── */
  for (const size of ['390x844', '1280x800']) {
    const { page, errors } = await open(b, '/index.html', size)
    ok(await page.evaluate(() => !!window.DuniaKit), `${size} hub loads DuniaKit`)
    await page.evaluate(() => { openSettingsFromPause()   /* the real opener: it syncs the switches with the stored setting (pages share localStorage) */ })
    await sleep(200)
    const sw = '#settings-sound-btn'
    const travel = await page.evaluate(s => { const e = document.querySelector(s), c = getComputedStyle(e, '::after'); return e.clientWidth - 2 * parseFloat(c.left) - parseFloat(c.width) }, sw)
    const on0 = await page.evaluate(s => document.querySelector(s).getAttribute('aria-checked') === 'true', sw)
    await page.click(sw)
    const xs = await sample(page, () => parseFloat(getComputedStyle(document.querySelector('#settings-sound-btn')).getPropertyValue('--dk-x')) || 0, 800)
    const m = motion(xs, on0 ? travel : 0, on0 ? 0 : travel)
    ok(m.distinct >= 8 && m.jump <= 0.4, `${size} M1 switch knob travels ${Math.round(travel)} px through ${m.distinct} values, largest frame step ${Math.round(m.jump * 100)} % (on ${on0}, first ${xs.slice(0, 3).map(v => v.toFixed(1))}, ${xs.length} frames)`)
    ok(m.over >= 0.01 && m.over <= 0.15 && Math.abs(m.end - (on0 ? 0 : travel)) < 0.5, `${size} M2 switch overshoots ${Math.round(m.over * 100)} % and settles at ${m.end} px`)
    // the stretch: sample --dk-sx on the way back
    await page.click(sw)
    const sxs = await sample(page, () => parseFloat(getComputedStyle(document.querySelector('#settings-sound-btn')).getPropertyValue('--dk-sx')) || 1, 600)
    const sys = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#settings-sound-btn')).getPropertyValue('--dk-sy')) || 1)
    ok(Math.max(...sxs) >= 1.08 && Math.abs(sys - 1) < 0.01, `${size} M2 the knob stretches to scaleX ${Math.max(...sxs).toFixed(2)} on the way and is round again at rest (scaleY ${sys})`)

    // M3 frames while the switch and the magnet move, CPU 2x slower. v66.0j CI: a runner without a GPU paints this page
    // at a 33 ms median with nothing moving, so an absolute 34 ms bar measured the machine, not the springs. The law
    // compares the same page on the same machine: frames while the knob runs against frames while it rests.
    const cdp = await page.target().createCDPSession(); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 2 })
    const frames = click => page.evaluate(click => new Promise(res => {
      const out = []; let last = performance.now(), n = 0
      const btn = document.querySelector('#settings-sound-btn')
      const loop = t => { out.push(t - last); last = t; if (click && ++n % 20 === 0) btn.click(); else if (!click) n++; if (n < 150) requestAnimationFrame(loop); else res(out.slice(1)) }
      requestAnimationFrame(loop)
    }), click)
    // red check: QA_HEAVY=1 adds 30 ms of work to every frame in which the knob's style changes (only while it moves)
    if (process.env.QA_HEAVY) await page.evaluate(() => { new MutationObserver(() => { const t = performance.now(); while (performance.now() - t < 30); }).observe(document.querySelector('#settings-sound-btn'), { attributes: true, subtree: true }) })
    // v66.34 CI: after 15 min of other gates on the same runner, one resting window and one moving window measured in a
    // row differed by 16 vs 9 % slow frames with equal medians (33.4 vs 33.3 ms), three runs out of three; locally 3/3
    // pass. Up to three resting/moving pairs, the first pair that meets the law passes; QA_HEAVY still fails all three.
    const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], over = (a, ms) => a.filter(g => g > ms).length / a.length
    let m3 = null
    for (let pair = 1; pair <= 3; pair++) {
      const idle = await frames(false), gaps = await frames(true)
      const bar = Math.max(34, med(idle) * 1.5), slow = over(gaps, bar), slow0 = over(idle, bar)
      m3 = { pair, idle, gaps, bar, slow, slow0, pass: slow <= slow0 + 0.05 && med(gaps) <= med(idle) + 4 }
      if (m3.pass) break
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    const { idle, gaps, bar, slow, slow0 } = m3
    ok(m3.pass, `${size} M3 ${gaps.length} frames while the knob runs (CPU 2x): ${Math.round(slow * 100)} % over ${bar.toFixed(0)} ms (resting ${Math.round(slow0 * 100)} %), median ${med(gaps).toFixed(1)} ms (resting ${med(idle).toFixed(1)} ms), pair ${m3.pair} of 3`)
    await page.evaluate(() => { document.getElementById('settings-overlay').style.display = 'none' })

    // hold to confirm: a fixture button through the same kit call the reset button uses (pressing the real one wipes the save)
    ok(await page.evaluate(() => { const r = document.getElementById('dash-reset-btn'); return !!r && r.hasAttribute('data-dk-hold') && !!r.__dkHold && /Tahan/.test(r.textContent) }), `${size} M5 the hub's reset button is hold-to-confirm and says so ("Tahan untuk hapus data")`)
    await page.evaluate(() => {
      const t = document.createElement('button'); t.id = 'qa-hold'; t.textContent = 'Tahan'; t.style.cssText = 'position:fixed;left:20px;bottom:20px;z-index:99999;width:200px;height:56px'
      document.body.appendChild(t); window.__qaConf = 0; t.addEventListener('dk-confirm', () => window.__qaConf++); DuniaKit.hold(t, { ms: 1200 })
    })
    const hb = await (await page.$('#qa-hold')).boundingBox()
    await page.mouse.move(hb.x + 100, hb.y + 28); await page.mouse.down(); await sleep(600)
    const mid = await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('#qa-hold .dk-hold-fill')).transform).a)
    await page.mouse.up()
    const drain = await sample(page, () => new DOMMatrix(getComputedStyle(document.querySelector('#qa-hold .dk-hold-fill')).transform).a, 900)
    const dm = motion([mid, ...drain], mid, 0), conf = await page.evaluate(() => window.__qaConf)
    // v66.15: jump and confirms printed too; CI run 50519098614 failed this law with every printed value in range
    ok(mid > 0.35 && mid < 0.65 && conf === 0 && dm.distinct >= 8 && dm.jump <= 0.4 && dm.end < 0.02,
      `${size} M4 hold 0.6 s: fill ${mid.toFixed(2)}, ${conf} confirms, drains through ${dm.distinct} values to ${dm.end}, largest step ${dm.jump.toFixed(2)}`)
    await page.mouse.down(); await sleep(1500); await page.mouse.up(); await sleep(200)
    ok((await page.evaluate(() => window.__qaConf)) === 1, `${size} M4 hold 1.5 s confirms once (${await page.evaluate(() => window.__qaConf)})`)

    // magnet: the main button leans toward the pointer and comes back
    await page.evaluate(() => {
      const t = document.createElement('button'); t.id = 'qa-mag'; t.textContent = 'Main'; t.setAttribute('data-dk-magnet', '')
      t.style.cssText = 'position:fixed;left:50%;top:40%;width:180px;height:64px;margin-left:-90px;z-index:99999'; document.body.appendChild(t)
    })
    await sleep(100)
    ok(await page.evaluate(() => { const h = document.querySelector('.home-btn-gold'); return !!h && h.hasAttribute('data-dk-magnet') && !!h.__dkMag }), `${size} the hub's MAIN SEKARANG button is magnetic`)
    const mb = await (await page.$('#qa-mag')).boundingBox()
    await page.mouse.move(mb.x + mb.width + 60, mb.y + mb.height / 2, { steps: 4 })
    const lean = await sample(page, () => parseFloat((document.querySelector('#qa-mag').style.translate || '0').split(' ')[0]) || 0, 500)
    const rot = await page.evaluate(() => parseFloat(document.querySelector('#qa-mag').style.rotate) || 0)
    await page.mouse.move(5, 5, { steps: 2 })
    const back = await sample(page, () => parseFloat((document.querySelector('#qa-mag').style.translate || '0').split(' ')[0]) || 0, 900)
    const lm = motion(lean, 0, lean[lean.length - 1])
    ok(lean[lean.length - 1] > 1 && lean[lean.length - 1] <= 8 && rot > 0 && rot <= 4 && lm.distinct >= 6 && Math.abs(back[back.length - 1]) < 0.05,
      `${size} M2 magnet leans ${lean[lean.length - 1].toFixed(1)} px / ${rot.toFixed(1)} deg toward the pointer through ${lm.distinct} values, back to ${back[back.length - 1].toFixed(2)} px`)
    ok(errors.length === 0, `${size} hub page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    await page.close()
  }

  /* ── pause menu of a train game: grows from the tapped point, warm card, tilting sliders ─────────────────── */
  for (const size of ['390x844', '1280x800']) {
    const { page, errors } = await open(b, '/games/balapan-kereta.html', size)
    await page.evaluate(() => { if (window.GamePause && !document.getElementById('gp-overlay')) GamePause.init({}) })
    await page.waitForFunction(() => !!window.DuniaKit, { timeout: 8000 }).catch(() => {})
    const [tx, ty] = size === '390x844' ? [350, 40] : [1240, 40]
    await page.mouse.click(tx, ty)
    await page.evaluate(() => GamePause.show())
    // transform-origin is in the card's own untransformed box; the bounding rect is the scaled one mid-animation
    const org = await page.evaluate(() => { const c = document.querySelector('#gp-overlay .gp-card'), o = getComputedStyle(c).transformOrigin.split(' ').map(parseFloat); let x = 0, y = 0, e = c; while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent } const op = c.offsetParent && getComputedStyle(c.offsetParent).position === 'fixed' ? c.offsetParent.getBoundingClientRect() : null; if (op) { x = op.left + c.offsetLeft; y = op.top + c.offsetTop } return { x: x + o[0], y: y + o[1], anims: c.getAnimations().length } })
    await sleep(120); if (SHOTS) await page.screenshot({ path: `${SHOTS}/91-pause-grow-${size}.png` })
    await sleep(600); if (SHOTS) await page.screenshot({ path: `${SHOTS}/91-pause-${size}.png` })
    ok(org.anims >= 1 && Math.abs(org.x - tx) < 30 && Math.abs(org.y - ty) < 30, `${size} M4 pause menu grows from the tapped point (${tx},${ty}) -> origin (${Math.round(org.x)},${Math.round(org.y)}), ${org.anims} animations`)
    const acc = await page.evaluate(src => { const o = document.getElementById('gp-overlay'), re = new RegExp(src, 'u')
      return { emoji: re.test(o.innerText), small: [...o.querySelectorAll('button')].filter(x => { const r = x.getBoundingClientRect(); return r.width < 47.5 || r.height < 47.5 }).length, role: o.getAttribute('role'), title: o.querySelector('.gp-title').textContent,
        bg: getComputedStyle(o.querySelector('.gp-card')).backgroundImage.slice(0, 40), blur: getComputedStyle(o).backdropFilter } }, EMOJI.source)
    ok(!acc.emoji && acc.small === 0 && acc.role === 'dialog' && acc.title === 'Jeda' && (!acc.blur || acc.blur === 'none'), `${size} M5 pause menu: emoji ${acc.emoji}, small buttons ${acc.small}, role ${acc.role}, title "${acc.title}", backdrop blur ${acc.blur || 'none'}`)
    // the slider thumb tilts with a quick drag and stands up again
    const sl = await (await page.$('#gp-vol-master')).boundingBox()
    const v0 = await page.evaluate(() => +document.getElementById('gp-vol-master').value)
    const x0 = sl.x + sl.width * (v0 / 100), y0 = sl.y + sl.height / 2
    await page.mouse.move(x0, y0); await page.mouse.down()
    const tiltP = sample(page, () => parseFloat(getComputedStyle(document.getElementById('gp-vol-master')).getPropertyValue('--dk-tilt')) || 0, 1300)
    await page.mouse.move(sl.x + sl.width * 0.15, y0, { steps: 4 }); await page.mouse.up()
    const tilt = await tiltP
    const v1 = await page.evaluate(() => +document.getElementById('gp-vol-master').value)
    const peak = Math.max(...tilt.map(Math.abs))
    ok(peak >= 3 && peak <= 18 && Math.abs(tilt[tilt.length - 1]) < 0.3 && v1 < v0 - 30 && new Set(tilt.map(t => t.toFixed(1))).size >= 8,
      `${size} M2 slider thumb tilts to ${peak.toFixed(1)} deg on a fast drag and stands up (${tilt[tilt.length - 1].toFixed(2)} deg); volume ${v0} -> ${v1}`)
    // closing shrinks back into the same point
    await page.evaluate(() => GamePause.hide()); await sleep(80)
    const closing = await page.evaluate(() => document.querySelector('#gp-overlay .gp-card').getAnimations().length)
    await sleep(500)
    ok(closing >= 1 && await page.evaluate(() => !document.getElementById('gp-overlay').classList.contains('show')), `${size} M1 pause menu shrinks back (${closing} animation) and closes`)
    ok(errors.length === 0, `${size} pause page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    await page.close()
  }

  /* ── Buku Kartu: tab indicator leading edge first, skeleton morph on a slow picture ───────────────────────── */
  {
    const { page, errors } = await open(b, '/games/gym-pokemon.html', '1280x800')
    // thumbnails answer 900 ms late, so the skeleton shows and then morphs
    await page.setRequestInterception(true)
    page.on('request', r => /pokemondb_hd_alt2\/thumb\//.test(r.url()) ? setTimeout(() => r.continue().catch(() => {}), 900) : r.continue().catch(() => {}))
    if (await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); return !!o && getComputedStyle(o).display !== 'none' })) { await page.click('#pkg-grid .pkg-card'); await sleep(600) }
    await page.evaluate(() => GymCard.open({})); await page.waitForSelector('#gc-root [data-act="album"]')
    await page.evaluate(() => { window.__qaMorph = new Set(); new MutationObserver(ms => ms.forEach(m => { if (m.target.classList && m.target.classList.contains('dk-morph')) window.__qaMorph.add(m.target) })).observe(document.getElementById('gc-root'), { subtree: true, attributes: true, attributeFilter: ['class'] }) })
    await page.click('#gc-root [data-act="album"]'); await page.waitForSelector('#gc-root .gc-gen'); await sleep(150)
    const sk = await page.evaluate(() => document.querySelectorAll('#gc-root .gc-alb-slot.dk-skel').length)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/91-skeleton-1280x800.png` })
    await page.waitForFunction(() => !document.querySelector('#gc-root .gc-alb-slot.dk-skel') || document.querySelectorAll('#gc-root .gc-alb-slot.dk-morph').length > 0, { timeout: 5000 }).catch(() => {})
    await sleep(1500)
    const morph = await page.evaluate(() => window.__qaMorph.size)
    ok(sk >= 6 && morph >= 6, `M4 slow pictures: ${sk} skeleton slots, ${morph} morphed into the card when the picture arrived`)
    await sleep(1500)
    // leading edge first: going right, the right edge has covered more of its way than the left edge after 4 frames
    await page.evaluate(() => document.querySelector('#gc-root .gc-gen[data-g="5"]').scrollIntoView({ block: 'nearest', inline: 'nearest' })); await sleep(100)
    // in the row's own content coordinates: tapping a tab may scroll the row
    const at = sel => page.evaluate(q => { const bx = document.querySelector('#gc-root .gc-gens'), b = bx.getBoundingClientRect(), i = document.querySelector(q).getBoundingClientRect(); return [i.left - b.left + bx.scrollLeft, i.right - b.left + bx.scrollLeft] }, sel)
    const r0 = await at('#gc-root .dk-seg-ind'), t5 = await at('#gc-root .gc-gen[data-g="5"]')
    const edgesP = sample(page, () => { const bx = document.querySelector('#gc-root .gc-gens'), b = bx.getBoundingClientRect(), i = document.querySelector('#gc-root .dk-seg-ind').getBoundingClientRect(); return [i.left - b.left + bx.scrollLeft, i.right - b.left + bx.scrollLeft] }, 1600)
    await page.click('#gc-root .gc-gen[data-g="5"]')
    const edges = (await edgesP).filter(e => Math.abs(e[0] - r0[0]) > 0.5 || Math.abs(e[1] - r0[1]) > 0.5)   // from the first frame that moved
    // v66.0k: where it ENDS is read once it has stopped (up to 5 s): under a loaded machine the 1.6 s sample ended before
    // the spring settled and failed the old tree too (380-604 vs 514-606, load 7.7)
    let fin = await at('#gc-root .dk-seg-ind')
    for (let i = 0, still = 0; i < 50 && still < 3; i++) { await sleep(100); const f = await at('#gc-root .dk-seg-ind'); still = Math.abs(f[0] - fin[0]) < 0.5 && Math.abs(f[1] - fin[1]) < 0.5 ? still + 1 : 0; fin = f }
    const L = edges.map(e => e[0]).concat(fin[0]), R = edges.map(e => e[1]).concat(fin[1])
    const k = Math.min(3, L.length - 1), fl = (L[k] - r0[0]) / (t5[0] - r0[0]), fr = (R[k] - r0[1]) / (t5[1] - r0[1])
    ok(fr > fl + 0.1 && Math.abs(L[L.length - 1] - t5[0]) < 2 && Math.abs(R[R.length - 1] - t5[1]) < 2, `M4 tab indicator: after ${k} frames the leading (right) edge is ${Math.round(fr * 100)} % of its way, the trailing edge ${Math.round(fl * 100)} %; it ends on the tab (${Math.round(L[L.length - 1])}-${Math.round(R[R.length - 1])} vs ${Math.round(t5[0])}-${Math.round(t5[1])})`)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/91-tabs-1280x800.png` })
    ok(errors.length === 0, `gym page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    await page.close()
  }

  /* ── reduced motion ───────────────────────────────────────────────────────────────────────────────────────── */
  {
    const { page } = await open(b, '/index.html', '390x844', true)
    await page.evaluate(() => { openSettingsFromPause()   /* the real opener: it syncs the switches with the stored setting (pages share localStorage) */ })
    await sleep(150)
    const travel = await page.evaluate(() => { const e = document.querySelector('#settings-sound-btn'), c = getComputedStyle(e, '::after'); return e.clientWidth - 2 * parseFloat(c.left) - parseFloat(c.width) })
    const on0 = await page.evaluate(() => document.querySelector('#settings-sound-btn').getAttribute('aria-checked') === 'true')
    await page.click('#settings-sound-btn')
    const x1 = await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(parseFloat(getComputedStyle(document.querySelector('#settings-sound-btn')).getPropertyValue('--dk-x')) || 0))))
    const live = await page.evaluate(() => DuniaKit._live())
    ok(Math.abs(x1 - (on0 ? 0 : travel)) < 0.5 && live === 0, `M6 reduced motion: the knob is at ${x1.toFixed(1)} px (want ${on0 ? 0 : Math.round(travel)}) on the next frame, ${live} springs running`)
    await page.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + (e && e.stack || e)) }
await b.close()
console.log(`qa-prd91-kit: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
