// tools/qa-prd90-flow.mjs — PRD-90 DuniaFlow: painted water made to flow, proven per technique on the real pictures.
//   W1 on the water   every spot in games/data/flow-spots.js, fall and pool, lies on painted water (>= 70 %)
//   W2 flows down     the fall's texture moves downward between two moments (vertical shift > 0, sideways < half)
//   W3 each technique the frame changes when that one technique is switched off (10 switches + drops in W6; 'plane'
//                     is the base), measured inside the box around the spots
//   W4 soft edges     alpha at the fall's side edges < 30 % of the alpha in its middle
//   W5 depth          the pool is lighter at the impact than at its far rim (3 steps, falling)
//   W6 particles      <= 240 droplets alive; none with drops switched off
//   W7 palette        no violet pixel (hue 255-320 deg, saturation > .25, alpha > .05) anywhere in the layer
//   W8 cheap          avg draw <= 6 ms; reduced motion draws one still frame and stops
//   W9 safe           without WebGL: mount() returns null, no canvas, no error
//   W10 in the game   Duel Kartu vs Misty (water) and Kiawe (lava, phase 3): the flow canvas sits in the table, under
//                     every card, and draws; vs Brock (rock gym, no spots): no canvas
//   W12 caustics (Bawah Laut): deterministic and moving, each of pan/uv/opacity/wave/depth matters, brighter at the floor,
//                     no violet, cheap, one still frame on reduced motion; in the game under the HUD, gone without WebGL
//   W11 Garasi Tempur Gunung Api: lava flow canvas inside the parallax layer, same box as the picture, no pixel lava
//                     band; turning the screen re-mounts it for the portrait picture; Salju keeps its snow, no flow;
//                     Bawah Laut: caustics on its sand floor, no pixel wave band; Pelabuhan keeps its wave band (v66.6)
//   W13 sea (phase 5, Timmy Kapal home): deterministic and moving, each of pan/uv/edge/opacity/depth/wave matters, the
//                     picture's posts and hulls stay unlit (mask), glints gather in the sun's column, no violet, cheap,
//                     one still frame on reduced motion; in the game inside the sky layer under every button, a turn
//                     of the screen swaps picture and sea, without WebGL the picture alone and no error
//   W14 Timmy Kapal play screen (phase 5b): one flow canvas inside the breathing painting where the painting has a
//                     spot, none where it has not; every tk-scene spot entry is mounted on some board and every spot
//                     shows >= 15 % clear of the board and panels at 1280x800, 390x844 or 800x1280 (the jungle falls,
//                     0 % at all three, and the landscape island-cliff bay, 10 %, were dropped); a moving sea replaces the css glints; held under a question;
//                     no canvas left behind after 10 boards; without WebGL the css glints come back, no error
//   W1 runs on EVERY picture in flow-spots.js (the first version only read the two Mojo fixtures, so the gym spots
//   were never checked); W2-W8 run on the two Mojo fixtures and the lava picture (lavafall: no bow, so no 'prism')
// Usage: QA_BASE=http://127.0.0.1:8089 node tools/qa-prd90-flow.mjs [shotsDir]
import puppeteer from 'puppeteer'
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8097'
const SHOTS = process.argv[2] || ''
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }

// where a flow-spots key's picture lives: 'gym/<name>' = the Duel Kartu gym paintings, anything else = the asset library
const picUrl = key => key.indexOf('gym/') === 0 ? BASE + '/assets/background/Gym%20pokemon/' + key.slice(4) + '.webp' : BASE + '/assets/db/lib/' + key + '.webp'
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
async function harness (key, size, reduced) {
  const [w, h] = size.split('x').map(Number), page = await b.newPage(), errors = []
  await page.setViewport({ width: w, height: h })
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(BASE + '/games/data/flow-spots.js', { waitUntil: 'load' })   // same origin, so the canvases stay readable
  await page.setContent(`<!doctype html><html><body style="margin:0;background:#000"><div id="h" style="position:fixed;inset:0;background:url(${picUrl(key)}) center/cover no-repeat"></div>
    <script src="${BASE}/games/data/flow-spots.js"></script><script src="${BASE}/games/dunia-flow.js"></script></body></html>`, { waitUntil: 'networkidle0' })
  return { page, errors }
}
// reduced motion: wait until the still frame(s) are drawn and nothing more comes for 0.5 s (a late layout resize may
// legitimately redraw the still frame once; a loaded machine delayed it past the old fixed 0.4 s wait and failed W8)
async function settle (page) { let last = -1, same = 0; for (let i = 0; i < 50 && same < 5; i++) { const f = await page.evaluate(() => fx.state().frames); same = f >= 1 && f === last ? same + 1 : 0; last = f; await sleep(100) } }
// pixels of the next frame at a fixed time with some techniques off
const snap = (page, t, off) => page.evaluate((t, off) => new Promise(res => { fx.set({ off: off || {}, t }); fx.snap(s => res(s ? { w: s.w, h: s.h, d: Array.from(s.data), map: s.map } : null)) }), t, off)
// mean channel difference inside box B (the spots and their mist), or the whole frame
let BOX = null
function diff (a, b) { const x0 = BOX ? BOX.x0 : 0, x1 = BOX ? BOX.x1 : a.w, y0 = BOX ? BOX.y0 : 0, y1 = BOX ? BOX.y1 : a.h; let s = 0, n = 0
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * a.w + x) * 4; s += Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) + Math.abs(a.d[i + 3] - b.d[i + 3]); n += 4 }
  return s / Math.max(1, n) }
function rect (S, sp) { const m = S.map, X = f => m.ox + f * m.iw * m.s, Y = f => m.oy + f * m.ih * m.s; return { x0: Math.round(X(Math.min(sp.top[0], sp.bottom[0]))), x1: Math.round(X(Math.max(sp.top[1], sp.bottom[1]))), y0: Math.round(Y(sp.top[2])), y1: Math.round(Y(sp.bottom[2])) } }
function lum (S, x, y) { const i = (y * S.w + x) * 4; return S.d[i] + S.d[i + 1] + S.d[i + 2] }

async function W1 (src, sp) {
  const img = new Image(); img.crossOrigin = 'anonymous'; img.src = src
  await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0)
  const d = x.getImageData(0, 0, c.width, c.height).data
  return sp.spots.map(s => { let n = 0, wet = 0
    // caustics light a picture that is under water: the upper half of its rect (open water above the floor) must be
    // blue-dominant (b > r + 10) in >= 60 % of 900 samples. Measured: Bawah Laut .90 land / .65 port, Pelabuhan .37,
    // Gunung Api .09 (a caustic net on a harbour or a volcano would be a lie)
    // sea: the quad's samples read as water by the shader's own mask rule (blue-dominant, or bright in the sun column)
    if (s.kind === 'sea') { const Q = s.quad, L = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
      for (let j = 0; j < 10; j++) for (let i = 0; i < 20; i++) {
        const u = 0.06 + i / 20 * 0.88, v = 0.1 + j / 10 * 0.8, top = L(Q[0], Q[1], u), bot = L(Q[3], Q[2], u), P = L(top, bot, v)
        const p = (Math.round(P[1] * (c.height - 1)) * c.width + Math.round(P[0] * (c.width - 1))) * 4, r = d[p], g = d[p + 1], bl = d[p + 2]
        n++; if ((bl - r * 0.8) / 255 > 0.07 || (Math.max(r, g) / 255 > 0.735 && s.sun != null && Math.abs(P[0] - s.sun) < 0.07)) wet++ }
      return [+(wet / n).toFixed(2), 1, 'sea'] }
    if (s.kind === 'caustics') { const R = s.rect || [0, 0, 1, 1]
      for (let j = 0; j < 30; j++) for (let i = 0; i < 30; i++) {
        const xx = Math.round((R[0] + (R[2] - R[0]) * (0.02 + i / 30 * 0.96)) * (c.width - 1)), y = Math.round((R[1] + (R[3] - R[1]) * 0.5 * (j + 0.5) / 30) * (c.height - 1))
        const p = (y * c.width + xx) * 4; n++; if (d[p + 2] > d[p] + 10) wet++ }
      return [+(wet / n).toFixed(2), 1, 'caustics'] }
    for (let j = 0; j < 20; j++) for (let i = 0; i < 10; i++) {
      const v = 0.08 + j / 20 * 0.84, u = 0.15 + i / 10 * 0.7, y = (s.top[2] + (s.bottom[2] - s.top[2]) * v) * c.height
      const xl = s.top[0] + (s.bottom[0] - s.top[0]) * v, xr = s.top[1] + (s.bottom[1] - s.top[1]) * v, xx = (xl + (xr - xl) * u) * c.width
      const p = (Math.round(y) * c.width + Math.round(xx)) * 4, r = d[p], g = d[p + 1], bl = d[p + 2]
      n++; if (s.kind === 'lavafall' ? (r > 190 && r > bl + 70) : (bl > 150 && bl > r + 15 && g > 120)) wet++ }
    // the pool ellipse must lie on painted water or foam, on its own (a pool over a tree reads as a grey smear;
    // the first land pool sat on the tree at 0.725 and was hidden inside the fall's score)
    let pn = 0, pw = 0
    if (s.pool) for (let k = 0; k < 40; k++) { const an = k / 40 * Math.PI * 2, rr = (k % 2 ? 0.45 : 0.85)
      const px = Math.round((s.pool[0] + Math.cos(an) * s.pool[2] * rr) * c.width), py = Math.round((s.pool[1] + Math.sin(an) * s.pool[3] * rr) * c.height)
      const p = (py * c.width + px) * 4, r = d[p], g = d[p + 1], bl = d[p + 2]; pn++
      if (s.kind === 'lavafall' ? r > 170 : ((bl > 150 && bl > r + 15 && g > 120) || Math.min(r, g, bl) > 200)) pw++ }
    return [+(wet / n).toFixed(2), pn ? +(pw / pn).toFixed(3) : 1] })
}

try {
  // W1 on every picture the spot table knows
  {
    const { page } = await harness('mojo-bg/waterfall-land', '390x844')
    const keys = await page.evaluate(() => Object.keys(DuniaFlowSpots))
    await page.close()
    for (const key of keys) if (!['mojo-bg/waterfall-land', 'mojo-bg/waterfall-port', 'gym/volcano_m'].includes(key)) {
      const { page: pg } = await harness(key, '390x844'), sp = await pg.evaluate(k => DuniaFlowSpots[k], key)
      const cv = await pg.evaluate(W1, picUrl(key), sp)
      ok(cv.every(c => c[2] === 'caustics' || c[2] === 'sea' ? c[0] >= 0.6 : (c[0] >= 0.7 && c[1] >= 0.8)), `${key} W1 falls (>= .7) and pools (>= .8) on the painted surface, caustics over open water and sea quads on water (>= .6): ${cv.map(c => c.join('/')).join(', ')}`)
      await pg.close()
    }
  }
  for (const [key, size] of [['mojo-bg/waterfall-land', '1280x800'], ['mojo-bg/waterfall-port', '390x844'], ['gym/volcano_m', '390x844'], ['gt-arena/gunung-api-land', '1280x800']]) {
    const { page, errors } = await harness(key, size)
    const spots = await page.evaluate(k => DuniaFlowSpots[k], key)
    // W1: the spots lie on painted water (the picture read in the page)
    const cover = await page.evaluate(W1, picUrl(key), spots)
    ok(cover.every(c => c[0] >= 0.7 && c[1] >= 0.8), `${key} W1 falls (>= .7) and pools (>= .8) on painted water: ${cover.map(c => c.join('/')).join(', ')}`)
    ok(await page.evaluate(sp => { window.fx = DuniaFlow.mount(document.getElementById('h'), { spots: sp.spots, img: sp.img }); return !!window.fx }, spots), `${key} mounted (${await page.evaluate(() => DuniaFlow.error())})`)
    await sleep(600)
    if (SHOTS) { await page.screenshot({ path: `${SHOTS}/90-${key.split('/')[1]}-${size}.png` }) }
    const A = spots.spots[0], noP = { drops: true }
    const base = await snap(page, 10, noP), again = await snap(page, 10, noP)
    ok(base && diff(base, again) < 0.05, `${key} the same moment draws the same frame (diff ${base ? diff(base, again).toFixed(3) : 'none'})`)
    // W2: vertical shift of the fall between t and t + .25 s
    { const rs = spots.spots.map(sp => rect(base, sp)), pad = 40
      BOX = { x0: Math.max(0, Math.min(...rs.map(r => r.x0)) - pad), x1: Math.min(base.w, Math.max(...rs.map(r => r.x1)) + pad), y0: Math.max(0, Math.min(...rs.map(r => r.y0)) - pad), y1: Math.min(base.h, Math.max(...rs.map(r => r.y1)) + pad) } }
    const fall0 = await snap(page, 10, { drops: true, mist: true }), later = await snap(page, 10.1, { drops: true, mist: true }), R = rect(base, A)
    let best = { s: 1e18, dy: 0, dx: 0 }
    for (let dy = -4; dy <= 40; dy++) for (let dx = -6; dx <= 6; dx += 2) {
      let s = 0; for (let y = R.y0 + 30; y < R.y1 - 30; y += 2) for (let x = R.x0 + 4; x < R.x1 - 4; x += 2) s += Math.abs(lum(fall0, x, y) - lum(later, x + dx, y + dy))
      if (s < best.s) best = { s, dy, dx } }
    ok(best.dy > 0 && Math.abs(best.dx) <= best.dy / 2, `${key} W2 flows down: best match ${best.dy} px down, ${best.dx} px sideways in 0.1 s`)
    // W3: every technique is real
    const techs = ['pan', 'uv', 'curve', 'edge', 'opacity', 'wave', 'depth', 'flow', 'mist'].concat(spots.spots.some(x => x.prism) ? ['prism'] : []), res = []
    for (const t of techs) { const o = Object.assign({}, noP, { [t]: true }); const s = await snap(page, 10, o); res.push([t, +diff(base, s).toFixed(3)]) }
    ok(res.every(([, d]) => d > 0.05), `${key} W3 switching each technique off changes the frame: ${res.map(([t, d]) => t + ' ' + d).join(', ')}`)
    // W6: drops
    await page.evaluate(() => fx.set({ off: {}, t: null })); await sleep(700)
    const parts = await page.evaluate(() => fx.state().particles)
    await page.evaluate(() => fx.set({ off: { drops: true } })); await sleep(300)
    const none = await page.evaluate(() => fx.state().particles)
    ok(parts > 0 && parts <= 240 && none === 0, `${key} W6 ${parts} droplets alive (<= 240), ${none} with drops off`)
    // W4 edges and W5 depth on the still frame
    const bare = await snap(page, 10, { drops: true, mist: true, wave: true }), m4 = bare.map, X4 = f => m4.ox + f * m4.iw * m4.s
    const yMid = Math.round((R.y0 + R.y1) / 2), aAt = x => bare.d[(yMid * bare.w + Math.round(x)) * 4 + 3]
    const xl = X4((A.top[0] + A.bottom[0]) / 2), xr = X4((A.top[1] + A.bottom[1]) / 2), wd = xr - xl
    const eL = aAt(xl + wd * 0.03), eR = aAt(xr - wd * 0.03), mid = aAt((xl + xr) / 2)
    ok(mid > 100 && eL < mid * 0.3 && eR < mid * 0.3, `${key} W4 soft edges: alpha left ${eL}, middle ${mid}, right ${eR}`)
    const AP = spots.spots.find(sp => sp.pool)
    ok(!!AP, `${key} W5 has a pool to check`)
    if (AP) {
      const m = base.map, cx = Math.round(m.ox + AP.pool[0] * m.iw * m.s), cy = Math.round(m.oy + AP.pool[1] * m.ih * m.s), ry = AP.pool[3] * m.ih * m.s
      const L = [-0.6, 0, 0.6].map(k => { let s = 0, n = 0; for (let dx = -6; dx <= 6; dx++) { s += lum(base, cx + dx, Math.round(cy + k * ry)); n++ } return Math.round(s / n) })
      ok(L[0] > L[1] && L[1] > L[2], `${key} W5 pool lighter at the impact than at the far rim: ${L.join(' > ')}`)
    }
    // W7: no violet anywhere (with everything on)
    const full = await snap(page, 10, {})
    let violet = 0; for (let i = 0; i < full.d.length; i += 4) { const a = full.d[i + 3]; if (a < 13) continue
      const r = full.d[i] / a, g = full.d[i + 1] / a, bb = full.d[i + 2] / a, mx = Math.max(r, g, bb), mn = Math.min(r, g, bb); if (mx - mn < 0.25 * mx || mx === 0) continue
      let h = mx === r ? ((g - bb) / (mx - mn)) % 6 : mx === g ? (bb - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h = (h * 60 + 360) % 360; if (h >= 255 && h <= 320) violet++ }
    ok(violet === 0, `${key} W7 violet pixels in the layer: ${violet}`)
    await page.evaluate(() => fx.set({ off: {}, t: null, stats: true })); await sleep(2200)
    const st = await page.evaluate(() => fx.state())
    ok(st.avgMs <= 6, `${key} W8 avg draw ${st.avgMs} ms over ${st.frames} frames (quality ${st.quality})`)
    ok(errors.length === 0, `${key} page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    await page.close()
  }
  // W8 reduced motion: one still frame
  {
    const { page } = await harness('mojo-bg/waterfall-land', '1280x800', true)
    await page.evaluate(() => { const sp = DuniaFlowSpots['mojo-bg/waterfall-land']; window.fx = DuniaFlow.mount(document.getElementById('h'), { spots: sp.spots, img: sp.img }) })
    await settle(page); const f0 = await page.evaluate(() => fx.state().frames); await sleep(700); const f1 = await page.evaluate(() => fx.state().frames)
    ok(f0 >= 1 && f1 === f0, `W8 reduced motion: ${f0} frame drawn, ${f1 - f0} more after 0.7 s`)
    await page.close()
  }
  // W10 the real game: Duel Kartu against Misty (water gym) and Brock (no flowing water in his picture)
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const page = await b.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message))
    await page.setViewport({ width: w, height: h })
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
    await page.goto(BASE + '/games/gym-pokemon.html', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(900)
    await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); if (o && getComputedStyle(o).display !== 'none') document.querySelector('#pkg-grid .pkg-card').click() })
    await sleep(300); await page.evaluate(() => GymCard.open({})); await sleep(300)
    await page.evaluate(() => GymCard._duel('misty')); await sleep(3500)
    for (let i = 0; i < 3; i++) await page.evaluate(() => { const x = document.querySelector('#gc-root .gc-over .gc-btn'); if (x) x.click() })
    await sleep(800)
    const r = await page.evaluate(() => { const cv = document.querySelector('#gc-root .gc-table > canvas.dflow'), tb = document.querySelector('#gc-root .gc-table')
      if (!cv) return { cv: false }
      const cz = +getComputedStyle(cv).zIndex, iso = getComputedStyle(tb).isolation
      // under every card: a hand card's centre hits the card, not the canvas
      const card = document.querySelector('#gc-root .gc-hand .gk, #gc-root .gc-hand button'), rc = card && card.getBoundingClientRect()
      const top = rc ? document.elementFromPoint(rc.x + rc.width / 2, rc.y + rc.height / 2) : null
      return { cv: true, cz, iso, under: !!(top && top !== cv), w: cv.width, h: cv.height } })
    const s1 = await page.evaluate(() => new Promise(res => setTimeout(() => { const c = document.querySelector('canvas.dflow'); res(c ? 1 : 0) }, 50)))
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-gym-misty-${w}x${h}.png` })
    ok(r.cv && r.cz === -1 && r.iso === 'isolate' && r.under && s1, `W10 ${w}x${h} vs Misty: flow canvas in the table ${r.cv} (z ${r.cz}, ${r.iso}, ${r.w}x${r.h}), a hand card stays on top ${r.under}`)
    // phase 3: the fire gym's lava flows the same way
    await page.evaluate(() => GymCard._duel('kiawe')); await sleep(3500)
    for (let i = 0; i < 3; i++) await page.evaluate(() => { const x = document.querySelector('#gc-root .gc-over .gc-btn'); if (x) x.click() })
    await sleep(800)
    const lava = await page.evaluate(() => { const cv = document.querySelectorAll('#gc-root .gc-table > canvas.dflow'); return { n: cv.length, z: cv[0] ? +getComputedStyle(cv[0]).zIndex : null, wx: document.querySelectorAll('#gc-root canvas[data-dunia-weather]').length } })
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-gym-kiawe-${w}x${h}.png` })
    // the pixel lava band of dunia-weather is not mounted where the painted lava flows (it covered the falls)
    ok(lava.n === 1 && lava.z === -1 && lava.wx === 0, `W10 ${w}x${h} vs Kiawe (lava): flow canvases ${lava.n}, z ${lava.z}, pixel weather canvases ${lava.wx}`)
    if (w === 390) {
      // without WebGL the band comes back, so the fire gym keeps moving lava
      const fb = await page.evaluate(async () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : g.apply(this, arguments) }
        GymCard._duel('kiawe'); await new Promise(r => setTimeout(r, 2500)); HTMLCanvasElement.prototype.getContext = g
        return { flow: document.querySelectorAll('#gc-root canvas.dflow').length, wx: document.querySelectorAll('#gc-root canvas[data-dunia-weather]').length } })
      ok(fb.flow === 0 && fb.wx === 1, `W10 ${w}x${h} vs Kiawe without WebGL: flow ${fb.flow}, the pixel lava band is back ${fb.wx}`)
    }
    await page.evaluate(() => GymCard._duel('brock')); await sleep(1500)
    const none = await page.evaluate(() => document.querySelectorAll('#gc-root canvas.dflow').length)
    ok(none === 0 && errors.length === 0, `W10 ${w}x${h} vs Brock: flow canvases ${none}, page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    await page.close()
  }
  // W11 Garasi Tempur (phase 3, v66.3): the Gunung Api arena's lava falls flow inside the parallax layer, exactly over the
  // picture, with no pixel lava band; turning the screen re-mounts them for the portrait picture; Salju keeps its snow
  {
    const page = await b.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message))
    await page.setViewport({ width: 1280, height: 800 })
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
    await page.goto(BASE + '/games/garasi-tempur.html', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(800)
    const look = () => page.evaluate(() => { const cv = document.querySelector('#bt-scene .px-bg > canvas.dflow'), im = document.querySelector('#bt-scene .px-img')
      const a = cv && cv.getBoundingClientRect(), c = im && im.getBoundingClientRect()
      return { n: document.querySelectorAll('#bt-scene canvas.dflow').length, inLayer: !!cv, same: !!(a && c && Math.abs(a.x - c.x) < 1.5 && Math.abs(a.y - c.y) < 1.5 && Math.abs(a.width - c.width) < 1.5 && Math.abs(a.height - c.height) < 1.5),
        wx: document.querySelectorAll('#bt-scene canvas[data-dunia-weather]').length, pic: im ? (getComputedStyle(im).backgroundImage.match(/gunung-api-(land|port)/) || [])[1] : null } })
    const go = arena => page.evaluate(a => { __gt.setTut(true); return __gt.start('adv', __gt.stages.findIndex(s => s.arena === a)) }, arena)
    await go('gunung-api'); await sleep(2500)
    const l = await look()
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-gt-gunung-api-1280x800.png` })
    ok(l.n === 1 && l.inLayer && l.same && l.wx === 0 && l.pic === 'land', `W11 1280x800 Gunung Api: flow canvases ${l.n}, in the parallax layer ${l.inLayer}, same box as the picture ${l.same}, pixel weather ${l.wx}, picture ${l.pic}`)
    await page.setViewport({ width: 390, height: 844 })
    // the rotation is applied on the resize event: wait for it (a fixed 1.5 s read the landscape picture on a loaded machine)
    await page.waitForFunction(() => { const im = document.querySelector('#bt-scene .px-img'); return im && /gunung-api-port/.test(getComputedStyle(im).backgroundImage) && document.querySelector('#bt-scene .px-bg > canvas.dflow') }, { timeout: 10000 }).catch(() => {}); await sleep(300)
    const p2 = await look()
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-gt-gunung-api-390x844.png` })
    ok(p2.n === 1 && p2.inLayer && p2.same && p2.wx === 0 && p2.pic === 'port', `W11 turned to 390x844: flow canvases ${p2.n}, same box ${p2.same}, pixel weather ${p2.wx}, picture ${p2.pic}`)
    // phase 4b (v66.6): Bawah Laut's sand floor carries the caustic net instead of the pixel wave band; Pelabuhan (a
    // harbour, almost no sea in the picture) keeps its wave band and gets no flow
    await page.setViewport({ width: 1280, height: 800 })
    await go('bawah-laut')
    await page.waitForFunction(() => { const im = document.querySelector('#bt-scene .px-img'); return im && /bawah-laut-land/.test(getComputedStyle(im).backgroundImage) && document.querySelector('#bt-scene .px-bg > canvas.dflow') }, { timeout: 10000 }).catch(() => {}); await sleep(600)
    const bl = await look()
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-gt-bawah-laut-1280x800.png` })
    ok(bl.n === 1 && bl.inLayer && bl.same && bl.wx === 0, `W11 Bawah Laut 1280x800: caustics canvases ${bl.n}, in the parallax layer ${bl.inLayer}, same box ${bl.same}, pixel weather ${bl.wx}`)
    // v66.7: Kanyon Lava's three lava falls flow in landscape (no pixel lava band); its portrait picture has none
    await go('kanyon-lava')
    await page.waitForFunction(() => { const im = document.querySelector('#bt-scene .px-img'); return im && /kanyon-lava-land/.test(getComputedStyle(im).backgroundImage) && document.querySelector('#bt-scene .px-bg > canvas.dflow') }, { timeout: 10000 }).catch(() => {}); await sleep(600)
    const kl = await look()
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-gt-kanyon-lava-1280x800.png` })
    ok(kl.n === 1 && kl.inLayer && kl.same && kl.wx === 0, `W11 Kanyon Lava 1280x800: lava flow canvases ${kl.n}, in the parallax layer ${kl.inLayer}, same box ${kl.same}, pixel weather ${kl.wx}`)
    await go('pelabuhan'); await sleep(2000)
    const pl = await look()
    ok(pl.n === 0 && pl.wx === 1, `W11 Pelabuhan: flow canvases ${pl.n}, pixel wave band ${pl.wx}`)
    await go('salju'); await sleep(2000)
    const sj = await look()
    ok(sj.n === 0 && sj.wx === 1 && errors.length === 0, `W11 Salju: flow canvases ${sj.n}, snow weather ${sj.wx}, page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    await page.close()
  }
  // W12 caustics (phase 4, Bawah Laut): a code-drawn screen with no picture, so the rect maps onto the host itself
  for (const reduced of [false, true]) {
    const { page, errors } = await harness('mojo-bg/waterfall-land', '390x844', reduced)
    await page.evaluate(() => { const h = document.createElement('div'); h.style.cssText = 'position:fixed;inset:0;background:#0a4f8a'; document.body.appendChild(h)
      document.getElementById('h').remove(); window.fx = DuniaFlow.mount(h, { img: 'host', spots: [{ kind: 'caustics', rect: [0, 0, 1, 1], floor: 0.87, rays: 5, gain: 0.8 }] }) })
    if (reduced) {
      await settle(page); const f0 = await page.evaluate(() => fx.state().frames); await sleep(700); const f1 = await page.evaluate(() => fx.state().frames)
      ok(f0 >= 1 && f1 === f0 && errors.length === 0, `W12 caustics, reduced motion: ${f0} frame drawn, ${f1 - f0} more after 0.7 s`)
      await page.close(); continue
    }
    BOX = null
    const a = await snap(page, 4), a2 = await snap(page, 4), b = await snap(page, 4.5)
    ok(diff(a, a2) === 0 && diff(a, b) > 0.3, `W12 caustics: the same moment draws the same frame (${diff(a, a2).toFixed(3)}), half a second later it has moved (${diff(a, b).toFixed(3)})`)
    const sw = []
    for (const t of ['pan', 'uv', 'opacity', 'wave', 'depth']) { const c = await snap(page, 4, { [t]: true }); sw.push([t, +diff(a, c).toFixed(3)]) }
    ok(sw.every(([, d]) => d > 0.05), `W12 caustics: switching each technique off changes the frame: ${sw.map(x => x.join(' ')).join(', ')}`)
    // light gathers on the floor: mean alpha near the floor (y 80-95 %) at least twice that of the open water (15-45 %)
    const band = (y0, y1) => { let s = 0, n = 0; for (let y = Math.round(a.h * y0); y < a.h * y1; y++) for (let x = 0; x < a.w; x++) { s += a.d[(y * a.w + x) * 4 + 3]; n++ } return s / n }
    const fl = band(0.8, 0.95), wa = band(0.15, 0.45)
    ok(fl > 2 * wa && fl > 4, `W12 caustics: brighter at the floor than in open water: alpha ${fl.toFixed(1)} vs ${wa.toFixed(1)}`)
    let vio = 0; for (let i = 0; i < a.d.length; i += 4) { const r = a.d[i], g = a.d[i + 1], bl = a.d[i + 2], al = a.d[i + 3]; if (al < 13) continue
      const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl); if (mx - mn < 0.25 * mx) continue
      let h = mx === r ? (g - bl) / (mx - mn) : mx === g ? 2 + (bl - r) / (mx - mn) : 4 + (r - g) / (mx - mn); h = (h * 60 + 360) % 360; if (h >= 255 && h <= 320) vio++ }
    ok(vio === 0, `W12 caustics: violet pixels ${vio}`)
    await page.evaluate(() => fx.set({ t: null, off: {}, stats: true })); await sleep(1500)
    const st = await page.evaluate(() => fx.state())
    ok(st.frames >= 10 && st.avgMs <= 6 && errors.length === 0, `W12 caustics: avg draw ${st.avgMs} ms over ${st.frames} frames, page errors ${errors.length}`)
    await page.close()
  }
  // W12 in the game: Bawah Laut lights its sea under every sprite and the HUD; without WebGL nothing is left behind
  for (const gl of [true, false]) {
    const page = await b.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message))
    await page.setViewport({ width: 390, height: 844 })
    await page.evaluateOnNewDocument(gl => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {}
      if (!gl) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) && this.className === 'dflow' ? null : g.apply(this, arguments) } } }, gl)
    await page.goto(BASE + '/games/pokemon-bawah-laut.html', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(2000)
    await page.evaluate(() => { try { swim() } catch (e) {} }); await sleep(2000)
    const r = await page.evaluate(() => { const h = document.getElementById('sea-light'), cv = h && h.querySelector('canvas.dflow'), hud = document.getElementById('hud-top')
      return { host: !!h, cv: !!cv, z: h ? +getComputedStyle(h).zIndex : null, pe: h ? getComputedStyle(h).pointerEvents : null, hudZ: hud ? +getComputedStyle(hud).zIndex : null, running: window.__seaLight ? window.__seaLight.state().running : null } })
    if (gl) {
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-sea-light-390x844.png` })
      ok(r.cv && r.z === 1 && r.pe === 'none' && r.hudZ > r.z && r.running && errors.length === 0, `W12 Bawah Laut: light layer ${r.cv} at z ${r.z} (HUD ${r.hudZ}), taps pass through (${r.pe}), running ${r.running}, page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    } else ok(!r.host && errors.length === 0, `W12 Bawah Laut without WebGL: no light host left (${r.host}), page errors ${errors.length}`)
    await page.close()
  }
  // W13 sea (phase 5, v66.6): Timmy Kapal's home harbour, laid out 'center bottom / cover', masked by its own picture
  for (const reduced of [false, true]) {
    const key = 'tk-scene/sunset-port-land', { page, errors } = await harness(key, '1280x800', reduced)
    await page.evaluate((k, url) => { const h = document.getElementById('h'); h.style.backgroundPosition = 'center bottom'; const sp = DuniaFlowSpots[k]
      window.fx = DuniaFlow.mount(h, { spots: sp.spots, img: sp.img, pos: 'bottom', mask: url }) }, key, picUrl(key))
    if (reduced) {
      await settle(page); const f0 = await page.evaluate(() => fx.state().frames); await sleep(700); const f1 = await page.evaluate(() => fx.state().frames)
      ok(f0 >= 1 && f1 === f0 && errors.length === 0, `W13 sea, reduced motion: ${f0} still frame(s), ${f1 - f0} more after 0.7 s`)
      await page.close(); continue
    }
    // the sea waits for its mask: poll until a frame carries any light
    let a = null; for (let i = 0; i < 30; i++) { a = await snap(page, 4); if (a && a.d.some((v, j) => j % 4 === 3 && v > 0)) break; await sleep(200) }
    BOX = null
    const a2 = await snap(page, 4), b2 = await snap(page, 4.5)
    ok(diff(a, a2) === 0 && diff(a, b2) > 0.02, `W13 sea: the same moment draws the same frame (${diff(a, a2).toFixed(3)}), half a second later it has moved (${diff(a, b2).toFixed(3)})`)
    const sw = []
    for (const t of ['pan', 'uv', 'edge', 'opacity', 'depth', 'wave']) { const c = await snap(page, 4, { [t]: true }); sw.push([t, +diff(a, c).toFixed(3)]) }
    ok(sw.every(([, d]) => d > 0.01), `W13 sea: switching each technique off changes the frame: ${sw.map(x => x.join(' ')).join(', ')}`)
    // per canvas pixel inside the quad: the picture pixel under it, classified water / not water by the mask's own rule
    const m = await page.evaluate(async (url, sp, a) => {
      const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0)
      const P = x.getImageData(0, 0, c.width, c.height).data, M = a.map, Q = sp.quad, sun = sp.sun
      let wa = 0, wn = 0, da = 0, dn = 0, ca = 0, cn = 0, oa = 0, on = 0, cg = 0, og = 0
      for (let yy = 0; yy < a.h; yy += 2) for (let xx = 0; xx < a.w; xx += 2) {
        const fx = (xx - M.ox) / (M.iw * M.s), fy = (yy - M.oy) / (M.ih * M.s)
        if (fx < Q[0][0] + 0.02 || fx > Q[1][0] - 0.02) continue
        const u = (fx - Q[0][0]) / (Q[1][0] - Q[0][0]), yt = Q[0][1] + (Q[1][1] - Q[0][1]) * u, yb = Q[3][1] + (Q[2][1] - Q[3][1]) * u
        if (fy < yt + 0.01 || fy > yb - 0.012) continue
        const pi = (Math.round(fy * (c.height - 1)) * c.width + Math.round(fx * (c.width - 1))) * 4, r = P[pi], g = P[pi + 1], bl = P[pi + 2], al = a.d[(yy * a.w + xx) * 4 + 3]
        const water = (bl - r * 0.8) / 255 > 0.02, sunny = Math.max(r, g) / 255 > 0.62 && Math.abs(fx - sun) < 0.07, dark = (bl - r * 0.8) / 255 < -0.05 && Math.max(r, g) / 255 < 0.5
        if (water || sunny) { wa += al; wn++ } else if (dark) { da += al; dn++ }
        if (Math.abs(fx - sun) < 0.04) { ca += al; cn++; if (al > 25) cg++ } else { oa += al; on++; if (al > 25) og++ } }
      return { water: wa / Math.max(1, wn), dark: da / Math.max(1, dn), nDark: dn, col: ca / Math.max(1, cn), other: oa / Math.max(1, on), gCol: cg / Math.max(1, cn), gOther: og / Math.max(1, on) } }, picUrl(key), await page.evaluate(k => DuniaFlowSpots[k].spots[0], key), a)
    ok(m.nDark > 50 && m.dark < 0.15 * m.water, `W13 sea: posts and hulls stay unlit: mean alpha on dark wood ${m.dark.toFixed(2)} (${m.nDark} px) vs water ${m.water.toFixed(2)}`)
    // glints = pixels with alpha > 25 (a swell line peaks at 0.16 x 255 x gain, about 20); their share in the sun's column vs elsewhere
    ok(m.gCol > 2 * m.gOther && m.gCol > 0.002, `W13 sea: glints gather in the sun's column: ${(m.gCol * 100).toFixed(2)} % of its pixels vs ${(m.gOther * 100).toFixed(2)} % elsewhere (mean alpha ${m.col.toFixed(2)} vs ${m.other.toFixed(2)})`)
    let vio = 0; for (let i = 0; i < a.d.length; i += 4) { const r = a.d[i], g = a.d[i + 1], bl = a.d[i + 2], al = a.d[i + 3]; if (al < 13) continue
      const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl); if (mx - mn < 0.25 * mx) continue
      let h = mx === r ? (g - bl) / (mx - mn) : mx === g ? 2 + (bl - r) / (mx - mn) : 4 + (r - g) / (mx - mn); h = (h * 60 + 360) % 360; if (h >= 255 && h <= 320) vio++ }
    await page.evaluate(() => fx.set({ t: null, off: {}, stats: true })); await sleep(1500)
    const st = await page.evaluate(() => fx.state())
    ok(vio === 0 && st.frames >= 10 && st.avgMs <= 6 && errors.length === 0, `W13 sea: violet pixels ${vio}, avg draw ${st.avgMs} ms over ${st.frames} frames, page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    await page.close()
  }
  // W13 in the game: Timmy Kapal's home, landscape then turned to portrait; and without WebGL
  for (const gl of [true, false]) {
    const page = await b.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message))
    await page.setViewport({ width: 1280, height: 800 })
    await page.evaluateOnNewDocument(gl => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {}
      if (!gl) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) && this.className === 'dflow' ? null : g.apply(this, arguments) } } }, gl)
    await page.goto(BASE + '/games/timmy-kapal.html', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(2000)
    const look = () => page.evaluate(() => { const sky = document.getElementById('home-sky'), cv = sky && sky.querySelector('canvas.dflow'), f = __tk.homeFlow(), bt = document.getElementById('btn-start')
      const r = bt.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      return { cv: !!cv, n: document.querySelectorAll('canvas.dflow').length, pe: cv ? getComputedStyle(cv).pointerEvents : null, running: f ? f.state().running : null,
        pic: (getComputedStyle(sky).backgroundImage.match(/sunset-port-(land|port)/) || [])[1], btn: !!(top && bt.contains(top)) } })
    if (gl) {
      await page.waitForFunction(() => __tk.homeFlow() && __tk.homeFlow().state().frames > 2, { timeout: 10000 }).catch(() => {})
      const l = await look()
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-tk-home-1280x800.png` })
      ok(l.cv && l.n === 1 && l.pe === 'none' && l.running && l.pic === 'land' && l.btn, `W13 Timmy Kapal home 1280x800: sea canvas in the sky layer ${l.cv} (${l.n}), taps pass (${l.pe}), running ${l.running}, picture ${l.pic}, the start button on top ${l.btn}`)
      await page.setViewport({ width: 390, height: 844 })
      await page.waitForFunction(() => { const s = document.getElementById('home-sky'); return /sunset-port-port/.test(getComputedStyle(s).backgroundImage) && s.querySelector('canvas.dflow') }, { timeout: 10000 }).catch(() => {}); await sleep(300)
      const p = await look()
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-tk-home-390x844.png` })
      ok(p.cv && p.n === 1 && p.pic === 'port' && p.btn && errors.length === 0, `W13 turned to 390x844: sea canvas ${p.cv} (${p.n}), picture ${p.pic}, the start button on top ${p.btn}, page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
    } else {
      const l = await look()
      ok(!l.cv && l.n === 0 && l.pic === 'land' && errors.length === 0, `W13 Timmy Kapal home without WebGL: sea canvas ${l.cv}, the picture alone (${l.pic}), page errors ${errors.length}`)
    }
    await page.close()
  }
  // W14 Timmy Kapal's play screen (phase 5b, v66.8): the painting's water moves under the board, where it is SEEN
  {
    const W14 = [['kontiki'], ['calypso'], ['vasa'], ['nautilus'], ['mayflower'], ['cuttysark'], ['missouri'], ['britannic']]
    const vis = {}, mounted = new Set(); let bad = [], glint = [], keep = [], noSpot = null
    for (const [w, h] of [[1280, 800], [390, 844], [800, 1280]]) {
      const page = await b.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message))
      await page.setViewport({ width: w, height: h })
      await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
      await page.goto(BASE + '/games/timmy-kapal.html', { waitUntil: 'domcontentloaded', timeout: 60000 })
      await page.waitForFunction(() => window.__tk && window.TKBoardLook, { timeout: 20000 }); await sleep(800)
      await page.evaluate(() => { __tk.unlockAll(); __tk.fast(true) })
      for (const [wid, chapScene] of W14) {
        // the world's first grid level; for a chapter world, the first grid step played in that scene
        const go = await page.evaluate((id, sc) => { const L = TKWorlds.get(id).levels
          if (!sc) { const k = L.findIndex(l => l.type === 'grid'); if (k < 0) return 'none'; __tk.start(id, k); return 'level ' + k }
          for (let n = 0; n < L.length; n++) { const st = L[n].steps || []; for (let i = 0; i < st.length; i++) if (st[i].type === 'grid' && (st[i].scene || L[n].scene) === sc) { __tk.chapter(n + 1, i, id); return 'chapter ' + (n + 1) + ' step ' + i } }
          return 'none' }, wid, chapScene)
        await page.waitForFunction(() => document.querySelector('.tkg.tkb-on .tkb-paint'), { timeout: 10000 }).catch(() => {}); await sleep(1800)
        const r = await page.evaluate(() => {
          const st = TKBoardLook.state(), root = document.querySelector('.tkg.tkb-on'); if (!root) return null
          const bg = root.querySelector('.tkb-bg'), paint = bg.querySelector('.tkb-paint'), cv = paint.querySelectorAll('canvas.dflow'), f = TKBoardLook.flow()
          const glints = bg.querySelectorAll('.tkb-glint').length, pic = (getComputedStyle(paint).backgroundImage.match(/tk-scene\/([a-z0-9-]+)/) || [])[1]
          if (!st.flow) return { key: '', pic, cv: cv.length, glints, parts: st.parts }
          const b = root.getBoundingClientRect(), sp = DuniaFlowSpots[st.flow]
          const s = Math.max(b.width / sp.img[0], b.height / sp.img[1]), ox = b.left + (b.width - sp.img[0] * s) / 2, oy = b.top + b.height - sp.img[1] * s
          const alpha = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return 0; const v = m[1].split(',').map(Number); return v.length > 3 ? v[3] : 1 }
          // a point is seen when what lies over the painting there is (nearly) transparent: panels, glass, art cover it
          const seen = (x, y) => { if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return 0; let cover = 0
            for (const e of document.elementsFromPoint(x, y)) { if (e === root || bg.contains(e)) break
              const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue
              if (e.tagName === 'IMG' || e.tagName === 'CANVAS' || e.closest('svg') || cs.backgroundImage !== 'none') { cover = 1; break }
              cover = 1 - (1 - cover) * (1 - alpha(cs.backgroundColor)); if (cover > 0.9) break }
            return cover < 0.2 ? 1 : 0 }
          const L = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]
          const share = sp.spots.map(q => { let n = 0, v = 0
            for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { const u = (i + 0.5) / 10, t = (j + 0.5) / 10
              const P = q.kind === 'sea' ? L(L(q.quad[0], q.quad[1], u), L(q.quad[3], q.quad[2], u), t) : q.kind === 'caustics' ? [u, 0.45 + t * 0.55]
                : [L([q.top[0], q.top[2]], [q.bottom[0], q.bottom[2]], t)[0] + (L([q.top[1], 0], [q.bottom[1], 0], t)[0] - L([q.top[0], 0], [q.bottom[0], 0], t)[0]) * u, q.top[2] + (q.bottom[2] - q.top[2]) * t]
              n++; v += seen(ox + P[0] * sp.img[0] * s, oy + P[1] * sp.img[1] * s) }
            return +(v / n).toFixed(2) })
          return { key: st.flow, pic, cv: cv.length, pe: cv[0] ? getComputedStyle(cv[0]).pointerEvents : null, running: f ? f.state().running : false,
            sea: sp.spots.some(q => q.kind === 'sea'), glints, parts: st.parts, share }
        })
        const tag = `${w}x${h} ${wid} (${go})`
        if (!r) { bad.push(tag + ': no board'); continue }
        if (!r.key) { if (wid === 'britannic' && w === 1280) noSpot = r; if (r.cv) bad.push(tag + ': a canvas with no spot'); continue }
        mounted.add(r.key); (vis[r.key] = vis[r.key] || []).push(r.share)
        if (r.cv !== 1 || r.pe !== 'none' || !r.running || r.key !== 'tk-scene/' + r.pic) bad.push(`${tag}: ${r.key} canvases ${r.cv}, taps ${r.pe}, running ${r.running}, picture ${r.pic}`)
        if (r.sea && r.glints) glint.push(`${tag}: ${r.glints} css glints over a moving sea`)
        if (r.key === 'tk-scene/underwater-land' && !r.parts) keep.push(`${tag}: no bubbles`)
      }
      if (w === 1280) {
        // held while the board pauses (a question opens: tkg--ask), runs on after; then no canvas is left behind
        await page.evaluate(() => { const k = TKWorlds.get('kontiki').levels.findIndex(l => l.type === 'grid'); __tk.start('kontiki', k) })
        await page.waitForFunction(() => TKBoardLook.flow() && TKBoardLook.flow().state().frames > 3, { timeout: 10000 }).catch(() => {})
        await page.evaluate(() => document.querySelector('.tkg.tkb-on').classList.add('tkg--ask')); await sleep(1200)
        const h0 = await page.evaluate(() => TKBoardLook.flow().state()); await sleep(700); const h1 = await page.evaluate(() => TKBoardLook.flow().state())
        await page.evaluate(() => document.querySelector('.tkg.tkb-on').classList.remove('tkg--ask')); await sleep(1200)
        const h2 = await page.evaluate(() => TKBoardLook.flow().state())
        ok(!h0.running && h1.frames === h0.frames && h2.running && h2.frames > h1.frames, `W14 held under a question: running ${h0.running}, frames ${h0.frames} -> ${h1.frames} in 0.7 s; after it: running ${h2.running}, frames ${h2.frames}`)
        const left = await page.evaluate(() => document.querySelectorAll('canvas.dflow').length)
        ok(left <= 2 && errors.length === 0, `W14 after ${W14.length + 1} boards: canvases in the page ${left} (the home sea + this board), page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`)
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/90-tk-play-kontiki-1280x800.png` })
      }
      await page.close()
    }
    const tkKeys = await (async () => { const { page } = await harness('mojo-bg/waterfall-land', '390x844'); const k = await page.evaluate(() => Object.keys(DuniaFlowSpots).filter(x => /^tk-scene\//.test(x) && !/sunset-port/.test(x))); await page.close(); return k })()
    // sunset-port is the home picture (W13): no grid board plays in 'harbor-dawn' (counted in tk-worlds.js), so it is
    // not asked of the play screen
    const unused = tkKeys.filter(k => !mounted.has(k))
    ok(bad.length === 0 && unused.length === 0, `W14 every board with a spot shows one flow canvas inside the painting (taps pass, running, the painting's own picture); every tk-scene spot entry is mounted on some play screen: ${[...mounted].length} keys${unused.length ? ', NEVER mounted: ' + unused.join(' ') : ''}${bad.length ? ' | ' + bad.join(' | ') : ''}`)
    const low = Object.keys(vis).flatMap(k => vis[k][0].map((_, i) => [k, i, Math.max(...vis[k].map(a => a[i]))]).filter(x => x[2] < 0.15))
    ok(low.length === 0, `W14 every spot is seen: its best share clear of the board and panels over 1280x800, 390x844, 800x1280 is >= 15 %: ${Object.keys(vis).map(k => k.slice(9) + ' ' + vis[k][0].map((_, i) => Math.max(...vis[k].map(a => a[i]))).join('/')).join(', ')}${low.length ? ' | TOO HIDDEN: ' + low.map(x => x[0] + '#' + x[1] + ' ' + x[2]).join(', ') : ''}`)
    ok(glint.length === 0 && keep.length === 0, `W14 a moving sea replaces the css glints; underwater keeps its bubbles${glint.concat(keep).length ? ': ' + glint.concat(keep).join(' | ') : ''}`)
    ok(noSpot && noSpot.cv === 0 && !noSpot.key, `W14 a painting with no spot (Britannic, ${noSpot && noSpot.pic}) gets no flow canvas: ${noSpot && noSpot.cv}`)
    // without WebGL: the board and its css life only, no error, the css glints come back
    {
      const page = await b.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message))
      await page.setViewport({ width: 1280, height: 800 })
      await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {}
        const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) && this.className === 'dflow' ? null : g.apply(this, arguments) } })
      await page.goto(BASE + '/games/timmy-kapal.html', { waitUntil: 'domcontentloaded', timeout: 60000 })
      await page.waitForFunction(() => window.__tk && window.TKBoardLook, { timeout: 20000 }); await sleep(800)
      await page.evaluate(() => { __tk.unlockAll(); __tk.fast(true); __tk.start('calypso', TKWorlds.get('calypso').levels.findIndex(l => l.type === 'grid')) }); await sleep(2500)
      const r = await page.evaluate(() => ({ cv: document.querySelectorAll('.tkb-paint canvas').length, flow: TKBoardLook.state().flow, glints: document.querySelectorAll('.tkb-bg .tkb-glint').length }))
      ok(r.cv === 0 && !r.flow && r.glints > 0 && errors.length === 0, `W14 without WebGL: flow canvases ${r.cv}, css glints back ${r.glints}, page errors ${errors.length}`)
      await page.close()
    }
  }
  // W9 no WebGL
  {
    const { page, errors } = await harness('mojo-bg/waterfall-land', '1280x800')
    const r = await page.evaluate(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k) { return /webgl/.test(k) ? null : g.apply(this, arguments) }
      const sp = DuniaFlowSpots['mojo-bg/waterfall-land'], fx = DuniaFlow.mount(document.getElementById('h'), { spots: sp.spots, img: sp.img }); return { fx: !!fx, canvases: document.querySelectorAll('canvas.dflow').length } })
    ok(!r.fx && r.canvases === 0 && errors.length === 0, `W9 without WebGL: mount ${r.fx}, canvases ${r.canvases}, errors ${errors.length}`)
    await page.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + (e && e.stack || e)) }
await b.close()
console.log(`qa-prd90-flow: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
