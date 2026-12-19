// Gate: Bengkel Balok picture faces (owner 2026-12-19). Versions A (72 drawn faces), B (124) and C (138) from the owner's
// sheets, 25 numbers at a time; a picture face sticks with real taps, keeps its picture after a reload, lives (blinks,
// glances, talks) and never shows its number on the block.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 900 /tmp/claude-1000/kereta-browser.lock timeout 900 \
//     env QA_BASE=http://127.0.0.1:<port> node tools/qa-bengkel-pic-faces.mjs
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-bengkel-pic')
await mkdir(shots, { recursive: true })
const url = base + '/games/bengkel-balok.html'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push('pageerror ' + error.message))
page.on('console', message => { if (message.type() === 'error') errors.push('console ' + message.text()) })
page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()) })

const results = []
async function law(id, title, run) {
  try { const evidence = await run(); results.push([id, true]); console.log('PASS ' + id + ' - ' + title + ': ' + evidence) }
  catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0]) }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }

async function fresh(w = 1000, h = 657, keep = false) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
  await page.goto(url)
  if (!keep) {
    await page.evaluate(() => {
      localStorage.clear()
      localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }]))
      localStorage.setItem('dunia-active-slot', '[0]')
      localStorage.setItem('dunia-emosi-sound', 'off')
    })
    await page.goto(url)
  }
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(200)
}
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
async function centre(cx, cy) {
  const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON()), { camera } = await S()
  return [r.left + camera.x + (cx + .5) * camera.zoom, r.top + camera.y + (cy + .5) * camera.zoom]
}
async function tap(cx, cy) { const [x, y] = await centre(cx, cy); await page.touchscreen.tap(x, y); await sleep(80) }
async function openSheet() {
  await (await page.$('#wajah')).tap()
  await page.waitForFunction(() => document.getElementById('face-dialog').open)
  await sleep(250)
}
async function choose(version, range) {
  await page.$eval('#face-version button[data-v="' + version + '"]', b => b.click()); await sleep(80)
  await page.$eval('#face-range button:nth-child(' + (range + 1) + ')', b => b.click()); await sleep(80)
}
// every card of a version, across its ranges, once its atlas has loaded
async function cards(version) {
  const out = []
  for (let r = 0; r < 4; r++) {
    await choose(version, r)
    if (await page.$eval('#face-range button:nth-child(' + (r + 1) + ')', b => b.disabled)) continue
    if (version !== 'A') {   // the atlas has arrived and the sheet has been redrawn with it
      await page.waitForFunction(v => performance.getEntriesByType('resource').filter(e => e.name.includes('faces-' + v.toLowerCase() + '-') && e.responseEnd > 0).length >= 2, { timeout: 15000 }, version)
      await sleep(500)
    }
    out.push(...await page.$$eval('#face-presets button', bs => bs.map(b => ({ no: b.querySelector('.face-no')?.textContent || '', label: b.getAttribute('aria-label'), png: b.querySelector('canvas').toDataURL() }))))
  }
  return out
}

try {
  await fresh()
  await openSheet()
  await law('P1', 'filters: versions A B C and 1-25 / 26-50 / 51-75 / 76-100, every button >= 48 px', async () => {
    const boxes = await page.$$eval('#face-version button, #face-range button', bs => bs.map(b => { const r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.width), Math.round(r.height)] }))
    need(boxes.map(b => b[0]).join() === 'A,B,C,1-25,26-50,51-75,76-100', 'buttons ' + boxes.map(b => b[0]).join())
    const small = boxes.filter(b => b[1] < 48 || b[2] < 48)
    need(!small.length, 'small: ' + JSON.stringify(small))
    return boxes.map(b => b[0] + ' ' + b[1] + 'x' + b[2]).join(', ')
  })
  const all = {}
  await law('P2', 'A has 72 faces, B 124, C 138; each card shows its sheet number; no two pictures alike', async () => {
    for (const v of ['A', 'B', 'C']) all[v] = await cards(v)
    const n = Object.fromEntries(Object.entries(all).map(([v, c]) => [v, c.length]))
    need(n.A === 72 && n.B === 124 && n.C === 138, 'counts ' + JSON.stringify(n))
    for (const v of ['B', 'C']) {
      need(all[v].every(c => /^\d{1,3}[ab]?$/.test(c.no) && c.label === 'Wajah versi ' + v + ' nomor ' + c.no), v + ' card without its number')
      const same = all[v].length - new Set(all[v].map(c => c.png)).size
      need(!same, v + ': ' + same + ' cards draw the same picture')
    }
    const g = all.C.filter(c => /[ab]$/.test(c.no)).length
    return JSON.stringify(n) + '; C split faces (a/b) ' + g + '; every B/C card distinct'
  })
  await law('P3', 'version A has no 76-100 (disabled); the ranges hold only their numbers', async () => {
    await choose('A', 0)
    const dis = await page.$$eval('#face-range button', bs => bs.map(b => b.disabled))
    need(dis.join() === 'false,false,false,true', 'A disabled ' + dis)
    await choose('C', 2)
    const nos = await page.$$eval('#face-presets .face-no', ns => ns.map(n => parseInt(n.textContent, 10)))
    need(nos.length && nos.every(x => x >= 51 && x <= 75), 'C 51-75 shows ' + nos.join())
    return 'A ranges disabled ' + dis + '; C 51-75 holds ' + nos.length + ' faces, ' + Math.min(...nos) + '..' + Math.max(...nos)
  })
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    await law('P4-' + w + 'x' + h, 'the sheet fits at ' + w + 'x' + h + ' (no sideways scroll, targets >= 48 px)', async () => {
      await page.setViewport({ width: w, height: h, hasTouch: true }); await sleep(250)
      await choose('C', 3); await sleep(300)
      const m = await page.evaluate(() => {
        const d = document.getElementById('face-dialog'), f = document.getElementById('face-filter')
        const small = [...d.querySelectorAll('button')].filter(b => b.offsetParent && (b.getBoundingClientRect().width < 48 || b.getBoundingClientRect().height < 48)).map(b => (b.id || b.getAttribute('aria-label') || b.textContent) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height))
        return { over: d.scrollWidth - d.clientWidth, filter: f.scrollWidth - f.clientWidth, small }
      })
      await page.screenshot({ path: path.join(shots, 'sheet-C76-' + w + 'x' + h + '.png') })
      need(m.over <= 1 && m.filter <= 1 && !m.small.length, JSON.stringify(m))
      return JSON.stringify(m)
    })
  }

  await fresh()
  await law('P5', 'a C face sticks to a block with real taps and keeps its picture after a reload', async () => {
    await tap(1, 2); await tap(2, 2)
    await openSheet(); await choose('C', 2)
    await (await page.$('#face-presets button[aria-label="Wajah versi C nomor 51a"]')).tap()
    await page.waitForFunction(() => !document.getElementById('face-dialog').open)
    await sleep(250)
    await tap(1, 2); await sleep(300)
    let s = await S()
    need(s.faces.length === 1 && s.faces[0].parts.pic === 'C51a', 'faces ' + JSON.stringify(s.faces.map(f => f.parts)))
    await page.screenshot({ path: path.join(shots, 'placed-C51a.png') })
    await sleep(900)
    await fresh(1000, 657, true)
    s = await S()
    need(s.faces.length === 1 && s.faces[0].parts.pic === 'C51a', 'after reload ' + JSON.stringify(s.faces.map(f => f.parts)))
    return 'placed C51a; after reload faces ' + JSON.stringify(s.faces.map(f => f.parts.pic))
  })
  await law('P6', 'the face lives: its pixels change over 8 s (blink, glance, talk), and no number is ever written on the block', async () => {
    await page.evaluate(() => {
      globalThis.__digits = 0
      const fill = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) { if (/\d/.test(String(t))) globalThis.__digits++; return fill.call(this, t, ...rest) }
    })
    const [x, y] = await centre(1, 2), { camera } = await S()
    const z = Math.round(camera.zoom), frames = new Set()
    for (let i = 0; i < 80; i++) {
      const png = await page.screenshot({ clip: { x: x - z / 2, y: y - z / 2, width: z, height: z }, encoding: 'base64' })
      frames.add(png)
      if (i === 40) await page.screenshot({ path: path.join(shots, 'live-C51a.png'), clip: { x: x - z, y: y - z, width: 2 * z, height: 2 * z } })
      await sleep(100)
    }
    const digits = await page.evaluate(() => globalThis.__digits)
    need(frames.size >= 3, 'only ' + frames.size + ' different frames in 8 s')
    need(digits === 0, digits + ' numbers written on the canvas')
    return frames.size + ' different frames in 8 s; numbers written on the canvas ' + digits
  })
  // v66.10 (owner 2026-12-19 "tambahkan fitur agar lebih seru"): the face laughs when it sticks, the sheet remembers the
  // faces a child used last, and Acak picks one at random from what the sheet shows
  await law('P8', 'a face that has just been stuck on laughs (happy, mouth going), then calms down', async () => {
    await openSheet(); await choose('B', 0)
    const key = await page.$eval('#face-presets button', b => b.dataset.face)
    await (await page.$('#face-presets button')).tap()
    await page.waitForFunction(() => !document.getElementById('face-dialog').open)
    await sleep(150)
    await tap(2, 2)
    const moods = [], opens = new Set()
    for (let i = 0; i < 7; i++) {
      const f = (await S()).faces.find(x => x.x === 2 && x.y === 2)
      need(f, 'no face at 2,2')
      moods.push(f.mood); opens.add(f.open)
      await sleep(110)
    }
    await sleep(1400)
    const after = (await S()).faces.find(x => x.x === 2 && x.y === 2).mood
    need(moods.every(m => m === 'happy') && opens.size >= 3 && after !== 'happy', 'moods ' + moods.join() + ', ' + opens.size + ' mouth openings, after ' + after)
    globalThis.__p8 = key
    return 'stuck ' + key + ': moods ' + moods.join(',') + ', ' + opens.size + ' different mouth openings in 0.8 s, 1.4 s later ' + after
  })
  await law('P9', 'Terakhir dipakai: newest first, kept after a reload, a tap picks the face again', async () => {
    await fresh(390, 844, true)
    await openSheet()
    const row = await page.$$eval('#face-recent:not([hidden]) #face-recent-row button', bs => bs.map(b => b.dataset.face + ':' + b.querySelector('.face-no').textContent))
    await page.screenshot({ path: path.join(shots, 'recent-390x844.png') })
    need(row.length === 2 && row[0].startsWith(globalThis.__p8 + ':' + globalThis.__p8) && row[1] === 'C51a:C51a', 'row ' + row.join())
    await (await page.$('#face-recent-row button:nth-child(2)')).tap()
    await page.waitForFunction(() => !document.getElementById('face-dialog').open)
    const pending = (await S()).pending
    need(pending === 'C 51a', 'picked ' + pending)
    return 'row after reload ' + row.join(' ') + '; its 2nd card picks "' + pending + '"'
  })
  await law('P10', 'Acak picks at random, only from the version and numbers shown, button >= 48 px', async () => {
    const names = new Set()
    let box
    for (let i = 0; i < 8; i++) {
      await openSheet(); await choose('C', 2)
      box = await page.$eval('#face-random', b => { const r = b.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) })
      await (await page.$('#face-random')).tap()
      await page.waitForFunction(() => !document.getElementById('face-dialog').open)
      names.add((await S()).pending)
    }
    const bad = [...names].filter(n => !/^C (5[1-9]|6\d|7[0-5])[ab]?$/.test(n))
    const [w, h] = box.split('x').map(Number)
    need(!bad.length && names.size >= 3 && w >= 48 && h >= 48, 'names ' + [...names].join() + ', button ' + box)
    return names.size + ' different faces in 8 taps, all C 51-75 (' + [...names].join(', ') + '); button ' + box
  })
  await law('P7', 'no page errors', async () => {
    need(!errors.length, errors.slice(0, 3).join(' | '))
    return '0 errors'
  })
} finally {
  await browser.close()
}
const failed = results.filter(r => !r[1]).length
console.log((failed ? 'FAIL' : 'PASS') + ' qa-bengkel-pic-faces ' + (results.length - failed) + '/' + results.length + ' (shots ' + shots + ')')
process.exit(failed ? 1 : 0)
