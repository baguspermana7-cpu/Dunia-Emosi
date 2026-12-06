#!/usr/bin/env node
// PRD-67 (owner 2026-12-06: "uiux yang bahasa inggris ... terlalu flat"): English home and Kosakata get a scene, pictures
// and depth. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd67-english-depth.mjs
//   F1 English home: a header scene in the first screen, >= 18 % of the height at 390x844.
//      Kosakata: every unit head carries a picture that loaded (naturalWidth > 0, or an inline svg).
//   F2 the first screen of each page holds >= 3 hue buckets (30 deg wide), each >= 1.5 % of the pixels, counting only
//      pixels with saturation >= 35 % and lightness 20-85 % (read from the screenshot, not from the CSS).
//   F3 0 page errors, no horizontal scroll, every visible button >= 44 px tall.
//   F4 the continue card names the current unit and shows its picture; tapping it starts the level the old
//      "Lanjut" button started (EnglishEngine.highestUnlocked for the chosen learner).
//   F5 locked Kosakata nodes are not grey: their background hue is the unit hue within 15 deg.
//   F6 no forbidden pattern in the page code: backdrop-filter, transition: all, translate on hover, emoji.
// at 390x844, 844x390 and 1280x800
import puppeteer from 'puppeteer'
import fs from 'node:fs'
import path from 'node:path'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const SIZES = [[390, 844], [844, 390], [1280, 800]]

// hue buckets of the first screen, measured from a screenshot drawn into a canvas
async function hues (p) {
  const png = await p.screenshot({ encoding: 'base64' })
  return p.evaluate(async b64 => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode()
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height
    const g = c.getContext('2d'); g.drawImage(im, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, bins = new Array(12).fill(0)
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, gg = d[i + 1] / 255, bb = d[i + 2] / 255, mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb), l = (mx + mn) / 2
      if (mx === mn || l < 0.2 || l > 0.85) continue
      const s = (mx - mn) / (1 - Math.abs(2 * l - 1)); if (s < 0.35) continue
      let h = mx === r ? ((gg - bb) / (mx - mn)) % 6 : mx === gg ? (bb - r) / (mx - mn) + 2 : (r - gg) / (mx - mn) + 4
      h = (h * 60 + 360) % 360; bins[Math.floor(h / 30) % 12]++
    }
    return bins.map((v, k) => ({ deg: k * 30, pct: +(100 * v / n).toFixed(2) }))
  }, png)
}
const busy = bins => bins.filter(b => b.pct >= 1.5)
const showBins = bins => busy(bins).map(b => b.deg + ':' + b.pct + '%').join(' ') || 'none' + ' (top ' + [...bins].sort((a, b) => b.pct - a.pct).slice(0, 3).map(b => b.deg + ':' + b.pct + '%').join(' ') + ')'

// F3 measures shared by both pages
const layout = p => p.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
  const btn = [...document.querySelectorAll('button, a.u-btn, [role="button"]')].filter(vis)
  return { sx: document.documentElement.scrollWidth - innerWidth, small: btn.filter(e => e.getBoundingClientRect().height < 44).map(e => (e.id || e.className || e.textContent).slice(0, 24)) }
})
const rgbHsl = s => {
  const m = s.match(/[\d.]+/g).map(Number), r = m[0] / 255, g = m[1] / 255, b = m[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2
  if (mx === mn) return { h: 0, s: 0, l }
  const s2 = (mx - mn) / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4
  return { h: (h * 60 + 360) % 360, s: s2, l }
}
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d) }

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
async function open (url, w, h) {
  const ctx = await browser.createBrowserContext()
  const p = await ctx.newPage(); const errs = []
  p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 120)))
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 })
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 30000 })
  await sleep(1200)
  return { p, ctx, errs }
}
try {
  for (const [w, h] of SIZES) {
    const tag = w + 'x' + h
    /* ── English home ── */
    {
      const { p, ctx, errs } = await open(`${BASE}/games/english-adventure.html`, w, h)
      const sc = await p.evaluate(() => {
        const e = document.querySelector('.en-hero'); if (!e) return null
        const r = e.getBoundingClientRect(), im = e.querySelector('img')
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), hgt: Math.round(r.height), img: !!im && im.complete && im.naturalWidth > 0 }
      })
      const minH = w === 390 ? 0.18 * h : 1
      ok(!!sc && sc.img && sc.top < h && sc.bottom > 0 && sc.hgt >= minH, `F1 ${tag} English: header scene in the first screen ${sc ? sc.hgt + ' px tall, top ' + sc.top + ', picture ' + (sc.img ? 'loaded' : 'missing') : 'missing'} (need >= ${Math.round(minH)} px)`)
      const bins = await hues(p)
      ok(busy(bins).length >= 3, `F2 ${tag} English: ${busy(bins).length} hue buckets >= 1.5 % [${showBins(bins)}]`)
      const lo = await layout(p)
      ok(errs.length === 0 && lo.sx <= 0 && !lo.small.length, `F3 ${tag} English: errors ${errs.length}${errs.length ? ' ' + errs[0] : ''}, horizontal scroll ${lo.sx}, buttons < 44 px: ${lo.small.join(', ') || 'none'}`)
      if (w === 390) {
        // F4: give the learner some progress, so the card must follow it, then tap the card
        // PRD-69A: the learner is chosen in the settings sheet (gear in the top bar)
        const chooseSd = async () => { await p.click('#en-set'); await sleep(320); await p.click('[data-mode="sd"]'); await p.click('#en-set-done'); await sleep(120) }
        await chooseSd()
        await p.evaluate(() => { const st = window.__english.state(); st.placed = Object.assign({}, st.placed, { sd: 5 }) })
        await chooseSd(); await sleep(300)
        const c = await p.evaluate(() => {
          const E = window.EnglishEngine, st = window.__english.state(), lv = E.highestUnlocked(st, 'sd'), card = document.getElementById('en-go')
          const im = card.querySelector('img'), bar = card.querySelector('.en-cont-bar')
          return { lv, name: E.levelInfo('sd', lv).name, text: card.textContent, img: !!im && im.complete && im.naturalWidth > 0, bar: !!bar && bar.getBoundingClientRect().width > 0 }
        })
        await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 }).catch(() => {})
        const got = await p.evaluate(() => (window.__english.lesson() || {}).level || 0)
        ok(c.text.includes(c.name) && c.img && c.bar && got === c.lv, `F4 continue card: unit "${c.name}" ${c.text.includes(c.name) ? 'named' : 'NOT named'}, picture ${c.img ? 'loaded' : 'missing'}, progress bar ${c.bar ? 'drawn' : 'missing'}; tap started level ${got}, the old button started ${c.lv}`)
      }
      await ctx.close()
    }
    /* ── Kosakata map ── */
    {
      const { p, ctx, errs } = await open(`${BASE}/games/english-kosakata.html`, w, h)
      await p.waitForFunction(() => document.querySelectorAll('.kv-node').length > 10, { timeout: 15000 })
      await p.evaluate(async () => { for (const i of document.querySelectorAll('.kv-unit img')) { i.loading = 'eager'; try { await i.decode() } catch (e) {} } })
      const u = await p.evaluate(() => [...document.querySelectorAll('.kv-unit')].map(e => { const im = e.querySelector('img'); return !!e.querySelector('svg') || (!!im && im.naturalWidth > 0) }))
      ok(u.length > 0 && u.every(Boolean), `F1 ${tag} Kosakata: ${u.filter(Boolean).length} of ${u.length} unit heads carry a loaded picture`)
      const bins = await hues(p)
      ok(busy(bins).length >= 3, `F2 ${tag} Kosakata: ${busy(bins).length} hue buckets >= 1.5 % [${showBins(bins)}]`)
      const lo = await layout(p)
      ok(errs.length === 0 && lo.sx <= 0 && !lo.small.length, `F3 ${tag} Kosakata: errors ${errs.length}${errs.length ? ' ' + errs[0] : ''}, horizontal scroll ${lo.sx}, buttons < 44 px: ${lo.small.join(', ') || 'none'}`)
      if (w === 390) {
        const locks = await p.evaluate(() => [...document.querySelectorAll('.kv-node.kv-lock')].map(e => ({ bg: getComputedStyle(e).backgroundColor, h: parseFloat(getComputedStyle(e.closest('.kv-row')).getPropertyValue('--h')) })))
        const bad = locks.filter(x => { const c = rgbHsl(x.bg); return c.s < 0.2 || hueGap(c.h, x.h) > 15 })
        ok(locks.length > 0 && bad.length === 0, `F5 Kosakata: ${locks.length} locked nodes, ${bad.length} grey or off the unit hue${bad.length ? ' (e.g. ' + bad[0].bg + ' vs hue ' + bad[0].h + ')' : ''}`)
      }
      await ctx.close()
    }
  }
} finally { await browser.close() }

/* F6: static scan of the page code */
const files = ['games/english-adventure.html', 'games/english-kosakata.html', ...fs.readdirSync(path.join(ROOT, 'games/english')).filter(f => /\.(css|js)$/.test(f)).map(f => 'games/english/' + f)]
const hits = []
for (const f of files) {
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8')
  for (const [name, re] of [['backdrop-filter', /backdrop-filter/g], ['transition: all', /transition\s*:\s*all\b/g], ['hover translate', /:hover[^{}]*\{[^}]*translate/g], ['emoji', /\p{Extended_Pictographic}/gu]]) {
    const m = src.match(re); if (m) hits.push(f + ' ' + name + ' x' + m.length)
  }
}
ok(hits.length === 0, `F6 forbidden patterns in ${files.length} page files: ${hits.length}${hits.length ? ' - ' + hits.join(', ') : ''}`)

console.log(`qa-prd67-english-depth: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
