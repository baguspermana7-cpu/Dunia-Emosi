// qa-bengkel-idle-alive.mjs — PRD-104 (owner 2026-12-21 tablet photo "Kok static dan tidak bergoyang2 kecil?").
// Measured before (v66.28, 1000x657, 51 px a cell): sideways 0 px for every character under 6 tall; reduced motion 0 px.
// Every shape stands on the floor: its bottom row is y 2 (the first gate version put them at y 6-10, under the floor,
// and measured an empty canvas). Viewport 1000x1200 so the 5x10 tower is whole on screen.
//   I1 1x1, 2x3, 1x5, 5x10 with a face: the top of the body sways sideways, peak to peak, >= .08 cell and <= .5 cell over
//      4 s (the top moves at most .22 cell each way); the bottom block row stays put (<= 2 px)
//   I2 reduced motion is not frozen: sideways >= 2 px and <= 50 % of normal; the face blinks within 10 s
//   I3 a 1x5 with a guitar: the guitar's grips (BengkelView.hands target) move >= 4 px and each hand stays <= 2 px from
//      its grip in every sample
//   I4 fidgets (BengkelView.fidget, simulated 30 s): each character >= 2, two characters never in the same frame;
//      reduced motion: 0
//   I5 a selected face holds the character still (canvas identical 1 s); let go, it moves again within 500 ms with no
//      jump > 2 px between frames
//   I6 0 page errors
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }
const base = process.env.QA_BASE || 'http://127.0.0.1:8616', url = base + '/games/bengkel-balok.html', shots = process.env.QA_SHOTS
const ONLY = process.env.QA_ONLY ? process.env.QA_ONLY.split(',') : null, want = id => !ONLY || ONLY.includes(id)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] }), page = await browser.newPage()
const errors = []
page.on('pageerror', e => errors.push(e.message))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  FAIL ' + m) } }
const block = (x, y) => ({ key: 'unit', vector: 'block', x, y, hue: 0, brightness: 0, cells: [[0, 0]] })
const FACE = (x, y) => ({ key: 'face-custom', vector: 'face-custom', x, y, hue: 0, brightness: 0, cells: [[0, 0]], parts: { eye: 'round', mouth: 'smile' } })
const acc = (id, x, y, ox, oy) => ({ key: 'acc', vector: 'acc', acc: id, x, y, hue: 0, brightness: 0, cells: [[0, 0]], ox, oy, s: 1, rot: 0, flip: false, z: 0, color: '#c2410c' })
const FLOOR = 2   // the row that rests on the ground line
const rect = (x0, w, h) => { const y0 = FLOOR + 1 - h, o = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.push(block(x0 + x, y0 + y)); return o.concat([FACE(x0, y0)]) }

async function seed (stamps, reduce = false) {
  await page.setViewport({ width: 1000, height: 1200, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await page.goto(url)
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }])); localStorage.setItem('dunia-active-slot', '[0]'); localStorage.setItem('dunia-emosi-sound', 'off') })
  await page.goto(url); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await page.evaluate(s => avatarScopedSet('bengkel-balok-v1', JSON.stringify({ slot: 0, slots: [JSON.stringify({ v: 1, stamps: s }), null, null] })), stamps)
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(1500)
  return page.evaluate(() => JSON.parse(render_game_to_text()).camera.zoom)
}
// per frame from the canvas: the left edge of the body's top band and of its bottom block row, the guitar's centre
async function sample (n = 40, every = 100) {
  return page.evaluate(async (n, every) => {
    const c = document.querySelector('#world canvas') || document.querySelector('canvas'), g = c.getContext('2d'), out = [], dpr = devicePixelRatio
    const z = JSON.parse(render_game_to_text()).camera.zoom * dpr
    for (let i = 0; i < n; i++) {
      await new Promise(r => setTimeout(r, every))
      const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height
      const red = (x, y) => { const k = (y * W + x) * 4; return d[k] > 170 && d[k + 1] < 90 && d[k + 2] < 90 }
      let top = -1, bot = -1
      for (let y = 0; y < H && top < 0; y++) { let run = 0; for (let x = 0; x < W; x++) { run = red(x, y) ? run + 1 : 0; if (run > z * 0.5) { top = y; break } } }
      // the bottom block row: the lowest row where the red run is at least half a cell wide (legs are thinner)
      for (let y = H - 1; y >= 0 && bot < 0; y--) { let run = 0, best = 0; for (let x = 0; x < W; x++) { run = red(x, y) ? run + 1 : 0; best = Math.max(best, run) } if (best > z * 0.5) bot = y }
      // the body's left edge in a band: the start of a red run at least half a cell wide (an arm is the block's colour too,
      // but thin: counting it read a swinging arm as 29 px of sway on a 1x1)
      const leftAt = y0 => { let m = 1e9; const need = Math.round(z * 0.5); for (let y = Math.max(0, y0); y < Math.min(H, y0 + Math.round(z * 0.25)); y++) { let run = 0; for (let x = 0; x < W; x++) { run = red(x, y) ? run + 1 : 0; if (run >= need) { m = Math.min(m, x - need + 1); break } } } return m }
      const hs = (globalThis.BengkelView && BengkelView.hands ? BengkelView.hands() : []).flat().filter(h => h.target)
      out.push({ topL: leftAt(top) / dpr, botL: leftAt(bot - Math.round(z * 0.25)) / dpr, grips: hs.map(h => h.target), hands: hs.map(h => Math.hypot(h.hand[0] - h.target[0], h.hand[1] - h.target[1])) })
    }
    return out
  }, n, every)
}
const span = a => Math.max(...a) - Math.min(...a)

if (want('I1') || want('I2')) {
  const normal = {}
  for (const [label, w, h] of [['1x1', 1, 1], ['2x3', 2, 3], ['1x5', 1, 5], ['5x10', 5, 10]]) {
    const z = await seed(rect(6, w, h))
    const s = await sample()
    const side = span(s.map(f => f.topL)), feet = span(s.map(f => f.botL))
    normal[label] = side
    if (want('I1')) ok(side >= 0.08 * z && side <= 0.5 * z && feet <= 2, `I1 ${label}: the top sways ${side.toFixed(1)} px peak to peak (${(side / z).toFixed(3)} cell, want .08-.5), the bottom row ${feet.toFixed(1)} px (<= 2)`)
  }
  if (want('I2')) for (const label of ['1x5', '2x3']) {
    const [w, h] = label.split('x').map(Number), z = await seed(rect(6, w, h), true)
    const s = await sample()
    const side = span(s.map(f => f.topL))
    ok(side >= 2 && side <= 0.5 * (normal[label] || 1e9) + 1, `I2 ${label} reduced motion: sways ${side.toFixed(1)} px (>= 2, <= 50 % of normal ${(normal[label] || 0).toFixed(1)} + 1 px: edges are read in whole pixels)`)
    if (label === '1x5') {
      const blinks = await page.evaluate(async () => { let low = 1; for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 100)); const f = JSON.parse(render_game_to_text()).faces[0]; low = Math.min(low, f.blink) } return low })
      ok(blinks < 0.6, `I2 reduced motion: the face blinks within 10 s (lowest eye opening ${blinks})`)
    }
  }
}

if (want('I3')) {
  const z = await seed(rect(6, 1, 5).concat([acc('guitar-star', 6, 0, 0, 0.2)]))
  const s = await sample()
  const g = s.filter(f => f.grips.length), mv = g.length ? Math.max(...g[0].grips.map((_, j) => Math.hypot(span(g.map(f => f.grips[j][0])), span(g.map(f => f.grips[j][1]))))) : 0, worst = Math.max(0, ...s.flatMap(f => f.hands))
  ok(g.length > 30 && mv >= 4 && worst <= 2 && s.every(f => f.hands.length >= 1), `I3 1x5 with a guitar: its grips move ${mv.toFixed(1)} px (>= 4), the hands stay ${worst.toFixed(2)} px from their grips (<= 2), hands holding ${s[0].hands.length}`)
  if (shots) await page.screenshot({ path: `${shots}/idle-1x5-guitar-${process.env.QA_TAG || "a"}.png` })
}

if (want('I4')) {
  await seed(rect(2, 2, 3).concat(rect(7, 1, 4)).concat(rect(11, 2, 3)))
  const r = await page.evaluate(() => { const n = JSON.parse(render_game_to_text()).faces.length, count = [0, 0, 0]; let both = 0, prev = [false, false, false]
    for (let t = 0; t < 30000; t += 50) { const on = [0, 1, 2].map(i => !!(BengkelView.fidget && BengkelView.fidget(i, t))); on.forEach((v, i) => { if (v && !prev[i]) count[i]++ }); if (on.filter(Boolean).length > 1) both++; prev = on }
    return { n, count, both } })
  ok(r.count.every(c => c >= 2) && r.both === 0, `I4 fidgets over 30 s: ${JSON.stringify(r.count)} (each >= 2), frames with two at once ${r.both}`)
  await seed(rect(2, 2, 3), true)
  const rr = await page.evaluate(() => { let c = 0; if (!BengkelView.fidget) return -1; for (let t = 0; t < 30000; t += 50) if (BengkelView.fidget(0, t)) c++; return c })
  ok(rr === 0, `I4 reduced motion: no fidget (-1 = no fidget schedule at all) (${rr} frames)`)
}

if (want('I5')) {
  const z = await seed(rect(6, 1, 5))
  const S = async () => JSON.parse(await page.evaluate(() => render_game_to_text()))
  const at = async (cx, cy) => { const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON()), { camera } = await S(); return [r.left + camera.x + cx * camera.zoom, r.top + camera.y + cy * camera.zoom] }
  // select the face the way a child does (as qa-bengkel-nudge-hold): Wajah tool, close the face picker if it opens, tap the face
  await (await page.$('#wajah')).tap(); await sleep(250)
  if (await page.evaluate(() => document.getElementById('face-dialog').open)) { await (await page.$('#face-presets button[aria-label="Wajah ceria"]')).tap(); await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(250) }
  const f = (await S()).faces[0]
  await page.touchscreen.tap(...await at(f.x + (f.fx || 0) + .5, f.y + (f.fy || 0) + .5)); await sleep(400)
  const opened = await page.evaluate(() => !document.getElementById('face-handle').hidden)
  const held = await sample(10, 100), heldSpan = span(held.map(f => f.topL))
  ok(opened && heldSpan === 0, `I5 a selected face holds the character still: handle open ${opened}, ${heldSpan} px over 1 s`)
  // let go (pick the Cap tool) and watch every animation frame for 600 ms
  await (await page.$('#stamp')).tap()   // let go: another tool clears the face selection (bengkel-balok.js: tool !== 'face')
  const fr = await sample(36, 16)
  let jump = 0; for (let i = 1; i < fr.length; i++) jump = Math.max(jump, Math.abs(fr[i].topL - fr[i - 1].topL))
  const moving = span(fr.slice(0, 32).map(f => f.topL))
  ok(moving > 0 && jump <= 2, `I5 let go: it moves again within 500 ms (${moving.toFixed(1)} px), the largest step between frames ${jump.toFixed(1)} px (<= 2)`)
}

ok(errors.length === 0, `I6 0 page errors ${errors.slice(0, 2)}`)
await browser.close()
console.log(`\nqa-bengkel-idle-alive: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
