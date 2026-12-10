#!/usr/bin/env node
// PRD-77 (owner 2026-12-10: "lebih immerse", "Buat warnanya lebih cheerful jangan theme coklat atau cream semacamnya"):
// English Adventure and the UAE pages wear the "Langit Cerah" palette, the UAE scene has volume, the classroom is lit.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd77-cheerful.mjs
//   C1 no brown or cream: on the first screen, pixels in the brown/cream band (hue 15-50 deg, HSL saturation 12-70 %: brown and cream are muted; a bright coral at 75 % is not,
//      lightness 18-97 %, raster pictures hidden) cover <= 3 % (the sand and palm trunks of the scene are allowed for); the page background
//      and the card surface are sky or white (hue 190-230 deg, or saturation < 8 %)
//   C2 the scene has volume: >= 10 towers show a receding side face and >= 4 flat roofs a lit top face
//   C3 the classroom is lit: the hero carries a light-shaft layer (screen blend) and a light pool; the shafts drift,
//      and stand still under prefers-reduced-motion
//   C4 wide screen English home is two columns: the picture left, the Lanjut card right at the top, the tiles under
//      it with no gap > 24 px between the right column's blocks, everything within the first 800 px
//   C5 0 page errors, 0 sideways scroll, 390x844 and 1280x800
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const PAGES = [['english', '/games/english-adventure.html'], ['relokasi', '/games/relokasi-uae.html'], ['dokumen', '/games/pindah-abudhabi.html'],
  ['visa', '/games/visa-keluarga-uae.html'], ['koper', '/games/koper-uae.html'], ['larangan', '/games/larangan-uae.html'], ['sim', '/games/ujian-sim-abudhabi.html'], ['kosakata', '/games/english-kosakata.html']]
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
const band = async (p, png) => p.evaluate(async src => {
  const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode()
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data
  let n = 0, hit = 0
  for (let i = 0; i < d.length; i += 16) {
    const r = d[i] / 255, gg = d[i + 1] / 255, bb = d[i + 2] / 255, M = Math.max(r, gg, bb), m = Math.min(r, gg, bb), l = (M + m) / 2, dd = M - m
    n++; if (!dd) continue
    const s = dd / (1 - Math.abs(2 * l - 1)); let h = M === r ? ((gg - bb) / dd) % 6 : M === gg ? (bb - r) / dd + 2 : (r - gg) / dd + 4; h = (h * 60 + 360) % 360
    if (h >= 15 && h <= 50 && s >= .12 && s <= .7 && l >= .18 && l <= .97) hit++
  }
  return +(hit / n * 100).toFixed(2)
}, png)
try {
  for (const [vw, vh] of [[390, 844], [1280, 800]]) {
    for (const [name, url] of PAGES) {
      const tag = `${name} ${vw}x${vh}`, p = await b.newPage(), errs = []
      p.on('pageerror', e => errs.push(String(e.message).slice(0, 100)))
      await p.setViewport({ width: vw, height: vh, isMobile: vw < 900, hasTouch: vw < 900 })
      await p.goto(BASE + url, { waitUntil: 'load' }); await sleep(1500)
      // raster pictures (the classroom painting, photos) keep their own colours: a wooden desk is not the theme. The
      // band is measured on the page with img hidden, the way PRD-74 excludes pictures
      await p.addStyleTag({ content: 'img { visibility: hidden !important; }' }); await sleep(100)
      const pct = await band(p, await p.screenshot({ encoding: 'base64' }))
      await p.evaluate(() => document.querySelectorAll('style').forEach(s => { if (s.textContent.startsWith('img { visibility: hidden')) s.remove() }))
      const r = await p.evaluate(() => {
        const hsl = c => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b] = m.slice(0, 3).map(v => v / 255), M = Math.max(r, g, b), n = Math.min(r, g, b), l = (M + n) / 2, d = M - n
          if (!d) return { h: 0, s: 0 }; const s = d / (1 - Math.abs(2 * l - 1)); let h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (h * 60 + 360) % 360, s } }
        const sky = c => { const x = hsl(c); return !!x && (x.s < .08 || (x.h >= 190 && x.h <= 230)) }
        const bg = getComputedStyle(document.body).backgroundColor, card = document.querySelector('.u-panel, .u-card-link, .en-tile-go, .u-step, .u-opt')
        const cs = card ? getComputedStyle(card).backgroundColor : null
        const svg = document.querySelector('.u-scene-art'), sc = svg ? svg.innerHTML : ''
        return { bg, bgOk: sky(bg), cs, csOk: !cs || sky(cs), sides: (sc.match(/l-?12 -7V/g) || []).length, roofs: (sc.match(/h-?\d+(\.\d+)?l-?12 -7h-/g) || []).length, scene: !!svg, sx: document.documentElement.scrollWidth - innerWidth }
      })
      ok(pct <= 3 && r.bgOk && r.csOk, `C1 ${tag}: brown/cream pixels ${pct} %, page ${r.bg} ${r.bgOk ? 'sky' : 'NOT sky'}, card ${r.cs} ${r.csOk ? 'sky/white' : 'NOT sky'}`)
      if (r.scene) ok(r.sides >= 10 && r.roofs >= 4, `C2 ${tag}: tower side faces ${r.sides}, lit roofs ${r.roofs}`)
      if (name === 'english') {
        const h = await p.evaluate(() => { const e = document.querySelector('.en-hero'); if (!e) return null; const a = getComputedStyle(e, '::before'), z = getComputedStyle(e, '::after')
          return { blend: a.mixBlendMode, shaft: /linear-gradient/.test(a.backgroundImage), anim: a.animationName, pool: /radial-gradient/.test(z.backgroundImage) } })
        ok(!!h && h.blend === 'screen' && h.shaft && h.pool && h.anim !== 'none', `C3 ${tag}: light shafts ${h && h.shaft} (${h && h.blend}), light pool ${h && h.pool}, drift ${h && h.anim}`)
        if (vw >= 1000) {
          const L = await p.evaluate(() => { const g = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, b: r.bottom, r: r.right } }
            return { hero: g('.en-hero'), cont: g('#en-go'), who: g('#en-who'), tiles: g('.en-tiles') } })
          const gaps = L.cont && L.who && L.tiles ? [L.who.t - L.cont.b, L.tiles.t - L.who.b] : [999]
          const two = L.hero && L.cont && L.cont.l > L.hero.r && Math.abs(L.cont.t - L.hero.t) < 4
          ok(two && Math.max(...gaps) <= 24 && L.tiles.b <= 800, `C4 ${tag}: picture left, Lanjut right ${!!two}; right column gaps ${gaps.map(Math.round).join('/')} px; tiles end ${L.tiles && Math.round(L.tiles.b)} px`)
        }
      }
      ok(!errs.length && r.sx <= 0, `C5 ${tag}: page errors ${errs.length} ${errs[0] || ''}, sideways scroll ${r.sx}`)
      await p.close()
    }
  }
  const p = await b.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.goto(BASE + '/games/english-adventure.html', { waitUntil: 'load' }); await sleep(800)
  const an = await p.evaluate(() => { const e = document.querySelector('.en-hero'); return e ? getComputedStyle(e, '::before').animationName : 'missing' })
  ok(an === 'none', `C3 reduced motion: light shaft drift ${an}`)
  await p.close()
} finally { await b.close() }
console.log(`qa-prd77-cheerful: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
