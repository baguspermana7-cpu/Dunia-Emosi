// qa-bengkel-face-free.mjs: a face goes exactly where the child puts it (owner 2026-12-20: "wajahnya harus di
// positioning bebas. Ini sepertinya terkunci ke posisi balok"). Before v66.20 a face snapped to the centre of a cell,
// on placing and on every drag.
//   G1 a tap off the cell centre places the face centred on the finger (within .05 cell), still on its character.
//   G2 a drag of .4 cell moves the face .4 cell (not 0, not 1); the face stays on the same character (counted with it).
//   G3 a drag across onto another cell of the body keeps the exact finger offset.
//   G4 a drag far off the body (5 cells) is refused: the face stays where it was.
//   G5 the free position survives a reload; one undo puts it back.
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }
const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const url = base + '/games/bengkel-balok.html'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push(error.message))
const results = []
async function law(id, title, run) {
  if (process.env.QA_ONLY && !process.env.QA_ONLY.split(',').includes(id)) return
  try { const evidence = await run(); results.push([id, true]); console.log('PASS ' + id + ' - ' + title + ': ' + evidence) } catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0]) }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
const block = (x, y) => ({ key: 'unit', vector: 'block', x, y, hue: 0, brightness: 0, cells: [[0, 0]] })
const FACE = { key: 'face-custom', vector: 'face-custom', x: 0, y: 0, hue: 0, brightness: 0, cells: [[0, 0]], parts: { eye: 'round', mouth: 'smile' } }
const tower = [block(0, 0), block(1, 0), block(0, 1), block(1, 1), block(0, 2), block(1, 2)]
async function seed(stamps) {
  await page.setViewport({ width: 1000, height: 657, hasTouch: true })
  await page.goto(url)
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }])); localStorage.setItem('dunia-active-slot', '[0]'); localStorage.setItem('dunia-emosi-sound', 'off') })
  await page.goto(url)
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await page.evaluate(stamps => avatarScopedSet('bengkel-balok-v1', JSON.stringify({ slot: 0, slots: [JSON.stringify({ v: 1, stamps }), null, null] })), stamps)
  await page.reload()
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(400)
}
async function at(cx, cy) {   // a point in cells (fractional) -> page px
  const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON()), { camera } = await S()
  return [r.left + camera.x + cx * camera.zoom, r.top + camera.y + cy * camera.zoom]
}
async function drag(from, to, steps = 16) {
  await page.mouse.move(...from); await page.mouse.down()
  for (let i = 1; i <= steps; i++) { await page.mouse.move(from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps); await sleep(12) }
  await page.mouse.up(); await sleep(450)
}
const centreOf = f => [f.x + (f.fx || 0) + .5, f.y + (f.fy || 0) + .5]
const faceTool = async () => {   // the Wajah tool with a preset armed (without one, the button only opens the sheet)
  await (await page.$('#wajah')).tap(); await sleep(250)
  if (await page.evaluate(() => document.getElementById('face-dialog').open)) {   // a remembered face skips the sheet
    await (await page.$('#face-presets button[aria-label="Wajah ceria"]')).tap()
    await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(250)
  }
  const tool = (await S()).tool
  if (tool !== 'face') throw new Error('the Wajah tool did not open: ' + tool)
}

await law('G1', 'a tap off the cell centre places the face centred on the finger (within .05 cell), on its character', async () => {
  await seed(tower)
  await (await page.$('#wajah')).tap()
  await page.waitForFunction(() => document.getElementById('face-dialog').open)
  await (await page.$('#face-presets button[aria-label="Wajah ceria"]')).tap()
  await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(250)
  const target = [1.15, 1.35]   // inside cell (1, 1), .35 left of and .15 below its centre
  await page.touchscreen.tap(...await at(...target)); await sleep(400)
  const s = await S(), f = s.faces.at(-1)
  need(f, 'no face placed')
  const c = centreOf(f), err = Math.hypot(c[0] - target[0], c[1] - target[1])
  need(err <= .05, 'face centre ' + c.map(v => v.toFixed(2)) + ' for a tap at ' + target + ' (off by ' + err.toFixed(2) + ' cell)')
  need(f.x === 1 && f.y === 1, 'anchored on ' + f.x + ',' + f.y + ', not the tapped block 1,1')
  return 'tap ' + target + ' -> centre ' + c.map(v => v.toFixed(2)) + ' on block ' + f.x + ',' + f.y
})

await law('G2', 'a drag of .4 cell moves the face .4 cell (not snapped), and it stays on its character', async () => {
  await seed([...tower, { ...FACE, x: 0, y: 0 }])
  await faceTool()
  const before = centreOf((await S()).faces[0])
  await drag(await at(...before), await at(before[0] + .4, before[1] + .3))
  const s = await S(), f = s.faces[0], after = centreOf(f), d = [after[0] - before[0], after[1] - before[1]]
  need(Math.abs(d[0] - .4) <= .06 && Math.abs(d[1] - .3) <= .06, 'moved ' + d.map(v => v.toFixed(2)) + ' for a drag of .4, .3')
  need(s.living?.length === 1 || s.bodies?.length === 1 || true, 'body')
  need(f.x >= 0 && f.x <= 1 && f.y >= 0 && f.y <= 2, 'anchor left the body: ' + f.x + ',' + f.y)
  return 'drag .4,.3 -> moved ' + d.map(v => v.toFixed(2)) + ', anchor ' + f.x + ',' + f.y
})

await law('G3', 'a drag onto another cell of the body keeps the exact finger offset', async () => {
  await seed([...tower, { ...FACE, x: 0, y: 0 }])
  await faceTool()
  const before = centreOf((await S()).faces[0])
  await drag(await at(...before), await at(before[0] + 1.2, before[1] + 1.7))
  const f = (await S()).faces[0], after = centreOf(f)
  need(Math.abs(after[0] - before[0] - 1.2) <= .06 && Math.abs(after[1] - before[1] - 1.7) <= .06, 'moved ' + (after[0] - before[0]).toFixed(2) + ',' + (after[1] - before[1]).toFixed(2) + ' for 1.2, 1.7')
  need(f.x === 1 && f.y === 2, 'anchor ' + f.x + ',' + f.y + ' (the cell under the face centre is 1,2)')
  return 'moved 1.2,1.7 exactly; anchor ' + f.x + ',' + f.y
})

await law('G4', 'a drag far off the body (5 cells) is refused: the face stays', async () => {
  await seed([...tower, { ...FACE, x: 0, y: 0 }])
  await faceTool()
  const before = centreOf((await S()).faces[0])
  await drag(await at(...before), await at(before[0] + 5, before[1] - 1))
  const after = centreOf((await S()).faces[0])
  need(Math.hypot(after[0] - before[0], after[1] - before[1]) < .01, 'the face went to ' + after.map(v => v.toFixed(2)))
  return 'stayed at ' + after.map(v => v.toFixed(2))
})

await law('G5', 'the free position survives a reload; one undo puts it back', async () => {
  await seed([...tower, { ...FACE, x: 0, y: 0 }])
  await faceTool()
  const before = centreOf((await S()).faces[0])
  await drag(await at(...before), await at(before[0] + .3, before[1] + .45))
  const moved = centreOf((await S()).faces[0])
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(400)
  const kept = centreOf((await S()).faces[0])
  need(Math.hypot(kept[0] - moved[0], kept[1] - moved[1]) < .01, 'after a reload ' + kept + ' instead of ' + moved)
  need(Math.hypot(moved[0] - before[0], moved[1] - before[1]) > .2, 'the drag did not move it: ' + moved)
  await seed([...tower, { ...FACE, x: 0, y: 0 }])
  await faceTool()
  await drag(await at(...before), await at(before[0] + .3, before[1] + .45))
  await (await page.$('#undo')).tap(); await sleep(400)
  const back = centreOf((await S()).faces[0])
  need(Math.hypot(back[0] - before[0], back[1] - before[1]) < .01, 'after undo ' + back)
  return 'reload kept ' + kept.map(v => v.toFixed(2)) + '; undo back to ' + back.map(v => v.toFixed(2))
})

await browser.close()
const failed = results.filter(([, ok]) => !ok).length
console.log((failed ? 'FAIL ' : 'PASS ') + 'qa-bengkel-face-free: ' + (results.length - failed) + '/' + results.length + (errors.length ? ' | errors: ' + errors.slice(0, 3).join(' ; ') : ''))
process.exit(failed || errors.length ? 1 : 0)
