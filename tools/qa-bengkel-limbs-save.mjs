// qa-bengkel-limbs-save.mjs: v66.23, owner 2026-12-20.
//   M1 limbs have a shape: every arm and leg is thin at the joint and swells to a round end (end width >= 1.8 x the
//      joint width), the end bulb is filled, not ink.
//   M2 limb colour follows the block it grows from: a body with a red left column and a blue right column has red
//      left limbs and blue right limbs (pixel at each limb's end).
//   M3 seven places: the Karya sheet shows 7 cards; "Kertas baru" opens the first empty place and keeps the work.
//   M4 full: with all 7 full, "Kertas baru" asks which to replace; one tap only marks (nothing lost), a second tap
//      replaces it; the 6 others are byte-for-byte unchanged, also after a reload.
//   M5 compatible + per child: a save in the old 3-place shape still opens; an old page rewriting places 1-3 leaves
//      places 4-7 alone; another child sees none of it.
//   M6 layout: the sheet at 390x844 and 1280x800, no sideways scroll, every button >= 48 px, screenshots.
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-limbs-save')
await mkdir(shots, { recursive: true })
const url = base + '/games/bengkel-balok.html'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push('pageerror ' + error.message))
page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()) })
const results = []
async function law(id, title, run) {
  if (process.env.QA_ONLY && !process.env.QA_ONLY.split(',').includes(id)) return
  try { const evidence = await run(); results.push([id, true]); console.log('PASS ' + id + ' - ' + title + ': ' + evidence) } catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message || error).slice(0, 400)) }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))

const block = (x, y, hue = 0) => ({ key: 'unit', vector: 'block', x, y, hue, brightness: 0, cells: [[0, 0]] })
const face = (x, y) => ({ key: 'face-3', vector: 'face-3', x, y, hue: 0, brightness: 0, cells: [[0, 0]] })
const work = n => JSON.stringify({ v: 1, stamps: Array.from({ length: n }, (_, i) => block(i, 0, (n * 7) % 60)) })
const ready = () => page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)

async function boot({ w = 1000, h = 657, child = 'qa-alpha', reduced = true } = {}) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }])
  await page.goto(url)
  await page.evaluate(child => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: child }, { animal: 'qa-beta' }]))
    localStorage.setItem('dunia-active-slot', '[0]')
    localStorage.setItem('dunia-emosi-sound', 'off')
  }, child)
}
async function seed(v1, extra, opts) {
  await boot(opts)
  await page.goto(url); await ready()
  await page.evaluate((v1, extra) => {
    if (v1) avatarScopedSet('bengkel-balok-v1', JSON.stringify(v1))
    if (extra) avatarScopedSet('bengkel-balok-extra', JSON.stringify(extra))
  }, v1, extra)
  await page.reload(); await ready(); await sleep(400)
}
const store = () => page.evaluate(() => ({ v1: JSON.parse(avatarScopedGet('bengkel-balok-v1', 'null')), extra: JSON.parse(avatarScopedGet('bengkel-balok-extra', 'null')) }))
const allSlots = st => [...(st.v1?.slots || [null, null, null]), ...(st.extra?.slots || [null, null, null, null])]
const tapSel = async sel => { const el = await page.$(sel); need(el, sel + ' missing'); await el.tap(); await sleep(300) }
const openSheet = () => tapSel('#save')
const cardCount = () => page.$$eval('#karya-cards .karya-card', cards => cards.length)

// ---- M1 / M2 limbs ------------------------------------------------------------------------------------------------
const RED = 0, BLUE = 60   // slider hue 60 = 215 degrees (blue)
const BODY = [block(0, 0, RED), block(1, 0, BLUE), block(0, 1, RED), block(1, 1, BLUE), block(0, 2, RED), block(1, 2, BLUE), face(0, 0)]
async function limbPixels() {
  return page.evaluate(() => {
    const view = globalThis.BengkelView?.limbShapes ? BengkelView.limbShapes()[0] : null
    if (!view) return null
    const c = document.getElementById('world'), g = c.getContext('2d'), k = c.width / c.getBoundingClientRect().width
    const px = ([x, y]) => [...g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3)
    return view.map(l => ({ ...l, end: px(l.to) }))
  })
}
await law('M1', 'limbs have a shape: thin at the joint, a round end 1.8 x wider, filled (not ink)', async () => {
  await seed({ slot: 0, slots: [JSON.stringify({ v: 1, stamps: BODY }), null, null] })
  const limbs = await limbPixels()
  need(limbs, 'BengkelView.limbShapes missing (limbs are still lines)')
  need(limbs.filter(l => l.kind === 'arm').length === 2 && limbs.filter(l => l.kind === 'leg').length === 2, 'limbs ' + limbs.map(l => l.kind + ' ' + l.side))
  for (const l of limbs) {
    need(l.w1 >= l.w0 * 1.8, l.kind + ' ' + l.side + ' end ' + l.w1 + ' px vs joint ' + l.w0 + ' px')
    need(Math.max(...l.end) > 90, l.kind + ' ' + l.side + ' end pixel ' + l.end + ' is ink')
  }
  await page.screenshot({ path: path.join(shots, 'limbs-1000x657.png') })
  return limbs.map(l => l.kind + ' ' + l.side + ' ' + l.w0 + '->' + l.w1 + ' px').join(', ')
})
await law('M2', 'limb colour follows its block: red column = red limbs, blue column = blue limbs', async () => {
  for (const [w, h] of [[1000, 657], [390, 844]]) {
    await seed({ slot: 0, slots: [JSON.stringify({ v: 1, stamps: BODY }), null, null] }, null, { w, h })
    const limbs = await limbPixels()
    need(limbs, 'BengkelView.limbShapes missing')
    for (const l of limbs) {
      const [r, g, b] = l.end, red = r > g + 40 && r > b + 40, blue = b > r + 40
      need(l.side === 'left' ? red : blue, w + 'x' + h + ' ' + l.kind + ' ' + l.side + ' end pixel ' + l.end + ' (want ' + (l.side === 'left' ? 'red' : 'blue') + ')')
    }
    await page.screenshot({ path: path.join(shots, 'limbs-two-colour-' + w + 'x' + h + '.png') })
  }
  return 'left limbs red, right limbs blue at 1000x657 and 390x844'
})

// ---- M3 seven places, Kertas baru -----------------------------------------------------------------------------------
await law('M3', 'seven places; Kertas baru opens the first empty place and keeps the work', async () => {
  await seed({ slot: 0, slots: [work(3), work(4), null] })
  await openSheet()
  const n = await cardCount()
  need(n === 7, n + ' cards')
  await tapSel('#karya-new')
  const s = await S(), st = await store(), slots = allSlots(st)
  need(slots[0] === work(3) && slots[1] === work(4), 'works 1-2 changed')
  need(s.stamps.length === 0, 'new paper has ' + s.stamps.length + ' stamps')
  need(st.v1.slot === 2, 'open place ' + st.v1.slot + ' (want 3)')
  return '7 cards; new paper in place 3, works 1-2 kept'
})

// ---- M4 full: replace ---------------------------------------------------------------------------------------------
await law('M4', 'all 7 full: Kertas baru asks; 1 tap marks, 2nd tap replaces; the 6 others unchanged after reload', async () => {
  const W = [1, 2, 3, 4, 5, 6, 7].map(work)
  await seed({ slot: 0, slots: W.slice(0, 3) }, { cur: null, slots: W.slice(3) })
  await openSheet()
  await tapSel('#karya-new')
  const asked = await page.evaluate(() => ({ hint: !document.getElementById('karya-sheet-hint').hidden, open: document.getElementById('save-dialog').open }))
  need(asked.open && asked.hint, 'full: sheet open ' + asked.open + ', hint shown ' + asked.hint)
  await tapSel('.karya-card[data-slot="4"]')
  const once = allSlots(await store())
  need(once[4] === W[4], 'one tap already replaced work 5')
  need(await page.evaluate(() => document.getElementById('save-dialog').open), 'one tap closed the sheet')
  await tapSel('.karya-card[data-slot="4"]')
  const s = await S()
  need(s.stamps.length === 0, 'replaced place has ' + s.stamps.length + ' stamps')
  await page.reload(); await ready(); await sleep(300)
  const after = allSlots(await store()), s2 = await S()
  need(after[4] === null || JSON.parse(after[4]).stamps.length === 0, 'place 5 after reload: ' + String(after[4]).slice(0, 60))
  for (const i of [0, 1, 2, 3, 5, 6]) need(after[i] === W[i], 'work ' + (i + 1) + ' changed')
  need(s2.stamps.length === 0, 'reload opened a work with ' + s2.stamps.length + ' stamps (want the new paper in place 5)')
  return 'hint shown; 1 tap kept work 5; 2nd tap replaced it; works 1-4, 6, 7 byte-identical after reload, place 5 open'
})

// ---- M5 compatible, per child -------------------------------------------------------------------------------------
await law('M5', 'old 3-place save opens; an old page rewriting places 1-3 keeps 4-7; another child sees nothing', async () => {
  await seed({ slot: 1, slots: [work(2), work(5), null] })
  const s = await S()
  need(s.stamps.length === 5, 'old save opened ' + s.stamps.length + ' stamps (want work 2, 5 stamps)')
  // the new page saves a work in place 4, then an old cached page writes its 3-place key alone
  await openSheet(); await tapSel('.karya-card[data-slot="3"]')
  await page.evaluate(w => avatarScopedSet('bengkel-balok-extra', JSON.stringify({ cur: 3, slots: [w, null, null, null] })), work(6))
  await page.evaluate(w => avatarScopedSet('bengkel-balok-v1', JSON.stringify({ slot: 0, slots: [w, w, w] })), work(1))   // an old page
  await page.reload(); await ready(); await sleep(300)
  const st = await store(), slots = allSlots(st)
  need(slots[3] === work(6), 'place 4 lost after an old-page write: ' + String(slots[3]).slice(0, 60))
  await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[1]'))
  await page.reload(); await ready(); await sleep(300)
  const other = allSlots(await store()).filter(Boolean).filter(v => JSON.parse(v).stamps.length)
  need(other.length === 0, 'the other child sees ' + other.length + ' works')
  return 'old save opened (5 stamps); place 4 kept after an old-page write; child 2 sees 0 works'
})

// ---- M6 layout ------------------------------------------------------------------------------------------------------
await law('M6', 'sheet at 390x844 and 1280x800: no sideways scroll, buttons >= 48 px, screenshots', async () => {
  const W = [1, 2, 3, 4, 5, 6, 7].map(work), notes = []
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    await seed({ slot: 0, slots: W.slice(0, 3) }, { cur: null, slots: W.slice(3) }, { w, h, reduced: false })
    await openSheet(); await tapSel('#karya-new'); await sleep(500)
    const m = await page.evaluate(() => {
      const d = document.getElementById('save-dialog'), all = [...d.querySelectorAll('button')].filter(e => e.offsetWidth)
      const hint = document.getElementById('karya-sheet-hint').getBoundingClientRect(), box = d.getBoundingClientRect()
      return { scroll: document.documentElement.scrollWidth - innerWidth, dscroll: d.scrollWidth - d.clientWidth, min: Math.min(...all.map(e => Math.min(e.offsetWidth, e.offsetHeight))), cards: d.querySelectorAll('.karya-card').length,
        hint: hint.height > 0 && hint.top >= box.top && hint.bottom <= box.bottom && document.getElementById('karya-sheet-hint').contains(document.elementFromPoint(hint.left + hint.width / 2, hint.top + hint.height / 2)) }
    })
    need(m.hint, w + 'x' + h + ' the "tempat penuh" hint is out of view after Kertas baru')
    need(m.scroll <= 0 && m.dscroll <= 0, w + 'x' + h + ' sideways scroll ' + m.scroll + '/' + m.dscroll)
    need(m.min >= 48, w + 'x' + h + ' smallest button ' + m.min + ' px')
    need(m.cards === 7, w + 'x' + h + ' ' + m.cards + ' cards')
    await page.screenshot({ path: path.join(shots, 'karya-full-' + w + 'x' + h + '.png') })
    notes.push(w + 'x' + h + ' min ' + m.min + ' px')
  }
  return notes.join('; ')
})

await law('M7', '0 page errors', async () => { need(errors.length === 0, errors.slice(0, 3).join(' | ')); return '0 errors' })
await browser.close()
const failed = results.filter(r => !r[1])
console.log((failed.length ? 'FAIL' : 'PASS') + ' Bengkel limbs + 7 places: ' + (results.length - failed.length) + '/' + results.length + ' laws green')
process.exit(failed.length ? 1 : 0)
