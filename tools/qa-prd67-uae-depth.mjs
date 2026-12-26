#!/usr/bin/env node
// qa-prd67-uae-depth — PRD-67 §4 (docs/prd/PRD-67-english-uae-tidak-flat.md), UAE half: the six Relocation to UAE
// pages are no longer flat. Real browser, 390x844, 844x390 and 1280x800, all six pages.
// F1 a header scene (.u-scene) in the first screen, sized so the first-screen usability laws (PRD-59 U5, A10) hold:
//    landing >= 15 % of 390x844; tool pages a 64-80 px strip at 390x844; Koper no scene below 1000 px wide (asserted
//    absent); every shown scene >= 12 % at 844x390, and >= 12 % at 1280x800 on all six.
// F2 first-screen screenshot: >= 3 hue buckets (30° wide) each covering >= 1.5 % of the pixels with saturation
//    >= 35 % and lightness 20-85 %. Landing page: the five module cards carry five icon-circle hues >= 30° apart.
// F3 0 page errors, no horizontal scroll, every visible button/link >= 44 px tall.
// F4 bytes the scene adds per page <= 120 kB (scene markup + every file the scene loads).
// F5 no forbidden pattern in games/uae/uae.css, uae-nav.js, games/uae/art/*: backdrop-filter, transition: all,
//    a :hover rule with translate, scale(0), emoji code points.
// F6 SIM quiz: the A-D letters sit in a circle; a question with a sign shows it >= 180 px at 390x844.
// PRD-80 (owner 2026-12-10: the kids-game skin incl. the skyline is "slop sekali"): on pages with body.rl the scene is
//    retired. F1 there asserts NO scene, F4 is skipped (no scene bytes). F2: the landing needs >= 2 hue buckets (blue
//    pass + module stub), a tool page one hue >= 5 % of the first screen (its module-colour head; a flat white page
//    has 0); icon hues are read from the tile's gradient.
// Usage: QA_BASE=http://127.0.0.1:8095 node tools/qa-prd67-uae-depth.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE = (process.env.QA_BASE || 'http://localhost:8081').replace(/\/$/, '')
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const PAGES = ['relokasi-uae.html', 'pindah-abudhabi.html', 'visa-keluarga-uae.html', 'koper-uae.html', 'larangan-uae.html', 'ujian-sim-abudhabi.html']
const SIZES = [[390, 844], [844, 390], [1280, 800]]
// what F1 expects: null = no scene shown, else [min px, max px]
const want = (pg, w, h) => pg === 'koper-uae.html' && w < 1000 ? null
  : w === 390 ? (pg === 'relokasi-uae.html' ? [0.15 * h, h] : [64, 80]) : [0.12 * h, h]

// ---- F5 static ----
{
  const files = ['games/uae/uae.css', 'games/uae/uae-nav.js']
  const art = path.join(ROOT, 'games/uae/art')
  if (fs.existsSync(art)) fs.readdirSync(art).forEach(n => files.push('games/uae/art/' + n))
  const hits = []
  for (const f of files) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8')
    if (/backdrop-filter/i.test(s)) hits.push(f + ': backdrop-filter')
    if (/transition\s*:\s*all\b/i.test(s)) hits.push(f + ': transition: all')
    if (/scale\(\s*0\s*\)/.test(s)) hits.push(f + ': scale(0)')
    for (const m of s.matchAll(/([^{}]*:hover[^{}]*)\{([^}]*)\}/g)) if (/translate/i.test(m[2])) hits.push(f + ': hover translate in ' + m[1].trim().slice(0, 60))
    const emo = s.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/u)
    if (emo) hits.push(f + ': emoji U+' + emo[0].codePointAt(0).toString(16))
  }
  ok(!hits.length, `F5 forbidden patterns in ${files.length} files: ${hits.length ? hits.join('; ') : 'none'}`)
}

const { default: puppeteer } = await import('puppeteer')
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })

// hue buckets of a PNG, decoded in a blank page's canvas
async function hues(png) {
  const p = await b.newPage()
  try {
    return await p.evaluate(async src => {
      const img = new Image(); img.src = src; await img.decode()
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
      const x = c.getContext('2d'); x.drawImage(img, 0, 0)
      const d = x.getImageData(0, 0, c.width, c.height).data, n = d.length / 4, bk = new Array(12).fill(0)
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, bl = d[i + 2] / 255, mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), l = (mx + mn) / 2
        if (mx === mn || l < 0.2 || l > 0.85) continue
        const s = (mx - mn) / (1 - Math.abs(2 * l - 1)); if (s < 0.35) continue
        let h = mx === r ? ((g - bl) / (mx - mn)) % 6 : mx === g ? (bl - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4
        h = (h * 60 + 360) % 360; bk[Math.floor(h / 30)]++
      }
      return bk.map(v => +(v / n * 100).toFixed(2))
    }, 'data:image/png;base64,' + png)
  } finally { await p.close() }
}

try {
  for (const pg of PAGES) {
    for (const [w, h] of SIZES) {
      const ctx = await b.createBrowserContext()
      const p = await ctx.newPage(), errs = [], bytes = {}
      p.on('pageerror', e => errs.push(String(e).slice(0, 160)))
      p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text().slice(0, 160)) })
      p.on('response', async r => { try { const u = new URL(r.url()); if (u.origin === new URL(BASE).origin) bytes[u.pathname] = (await r.buffer()).length } catch (e) {} })
      await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: true })
      await p.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-emosi-sound', 'off') } catch (e) {} })
      await p.goto(`${BASE}/games/${pg}`, { waitUntil: 'networkidle2', timeout: 60000 })
      await p.evaluate(() => window.UAEI18N && window.UAEI18N.set('id')); await sleep(700)
      await p.evaluate(() => scrollTo(0, 0)); await sleep(200)
      const r = await p.evaluate(() => {
        const s = document.querySelector('.u-scene'), rc = s && s.getBoundingClientRect()
        const vis = e => { const q = e.getBoundingClientRect(), cs = getComputedStyle(e); return q.width > 0 && q.height > 0 && cs.visibility !== 'hidden' && !e.closest('[hidden]') }
        const small = [...document.querySelectorAll('button, a[href]')].filter(vis).filter(e => e.getBoundingClientRect().height < 44).map(e => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height))
        const used = s ? [...s.querySelectorAll('image, img')].map(e => new URL(e.getAttribute('href') || e.getAttribute('src'), location.href).pathname) : []
        const ico = [...document.querySelectorAll('.u-menu .u-card-ico')].map(e => { const cs = getComputedStyle(e), m = cs.backgroundImage.match(/rgba?\([^)]*\)/); return (e.closest('a').id || '') + '=' + (m ? m[0] : cs.backgroundColor) })
        return { rl: document.body.classList.contains('rl'), has: !!s, top: rc ? rc.top : -1, bottom: rc ? rc.bottom : -1, hgt: rc ? rc.height : 0, markup: s ? s.outerHTML.length : 0, used, small, ico,
          ox: document.documentElement.scrollWidth - innerWidth }
      })
      const tag = `${pg} ${w}x${h}`
      const wf = r.rl ? null : want(pg, w, h), shown = r.has && r.hgt > 0
      if (!wf) ok(!shown, `F1 ${tag}: no scene here (first-screen room kept for PRD-59 U5): ${shown ? 'shown, height ' + Math.round(r.hgt) : 'none'}`)
      else ok(shown && r.top >= 0 && r.top < h && r.bottom <= h + 1 && r.hgt >= wf[0] && r.hgt <= wf[1], `F1 ${tag}: scene ${r.has ? `top ${Math.round(r.top)} height ${Math.round(r.hgt)} (${(r.hgt / h * 100).toFixed(1)} %), need ${Math.round(wf[0])}-${Math.round(wf[1])} px` : 'missing'}`)
      const bk = await hues(await p.screenshot({ encoding: 'base64' }))
      const big = bk.map((v, i) => [i * 30, v]).filter(x => x[1] >= 1.5)
      // with a scene: >= 3 hues. Where F1 keeps the scene off (Koper below 1000 px), the page still carries its own
      // tool colour: >= 2 hues and the tool's hue bucket (Koper teal 188 deg -> 180) among them.
      if (wf) ok(big.length >= 3, `F2 ${tag}: ${big.length} hue buckets >= 1.5 % [${big.map(x => x[0] + '°:' + x[1] + '%').join(' ')}] (all: ${bk.join(' ')})`)
      else if (r.rl && pg !== 'relokasi-uae.html') ok(big.some(x => x[1] >= 5), `F2 ${tag} (PRD-80 tool page: the module-colour head, not flat paper): ${big.length} hue buckets, largest ${Math.max(0, ...big.map(x => x[1]))} %, need >= 5 %`)
      else if (r.rl) ok(big.length >= 2, `F2 ${tag} (PRD-80, no scene): ${big.length} hue buckets >= 1.5 % [${big.map(x => x[0] + '°:' + x[1] + '%').join(' ')}]`)
      else ok(big.length >= 2 && big.some(x => x[0] === 180), `F2 ${tag} (no scene): ${big.length} hue buckets >= 1.5 %, tool colour 180° ${bk[6]}% [${big.map(x => x[0] + '°:' + x[1] + '%').join(' ')}]`)
      if (pg === 'relokasi-uae.html' && w === 390) {
        // PRD-106: Jalan SIM is part of the SIM family and shares its hue on purpose; the other two sub-apps need their own
        const idOf = r.ico.map(c => c.split('=')[0]), hue = c => { const [R, G, B] = c.match(/\d+/g).map(Number).map(v => v / 255), mx = Math.max(R, G, B), mn = Math.min(R, G, B); if (mx - mn < 0.15) return null; let x = mx === R ? ((G - B) / (mx - mn)) % 6 : mx === G ? (B - R) / (mx - mn) + 2 : (R - G) / (mx - mn) + 4; return Math.round((x * 60 + 360) % 360) }, all = r.ico.map(c => hue(c.split('=')[1]))
        const hs = all.filter((h, i) => idOf[i] !== 'menu-simpath'), core = all.filter((h, i) => !/^menu-(simpath|school|house)$/.test(idOf[i])), simH = all[idOf.indexOf('menu-sim')], spH = all[idOf.indexOf('menu-simpath')]
        let minGap = 360
        hs.forEach((a, i) => hs.forEach((c, j) => { if (i < j && a != null && c != null) { const d = Math.abs(a - c); minGap = Math.min(minGap, d, 360 - d) } }))
        ok(core.length === 5 && hs.length === 7 && hs.every(x => x != null) && minGap >= 30 && Math.abs(simH - spH) <= 12, `F2 ${tag}: module icon hues [${hs.join(', ')}] (5 tools + Sekolah + Hunian), smallest gap ${hs.every(x => x != null) ? minGap : '-'}°; Jalan SIM ${spH}° beside SIM ${simH}°`)
      }
      ok(!errs.length && r.ox <= 0 && !r.small.length, `F3 ${tag}: errors ${errs.length}${errs.length ? ' ' + errs[0] : ''}, sideways ${r.ox}, under 44 px ${r.small.length}${r.small.length ? ' ' + r.small.slice(0, 4).join(' ') : ''}`)
      if (w === 390) {
        const fileBytes = r.used.reduce((s, u) => s + (bytes[u] || 0), 0) + Object.keys(bytes).filter(u => u.includes('/games/uae/art/') && !r.used.includes(u)).reduce((s, u) => s + bytes[u], 0)
        const tot = r.markup + fileBytes
        if (!r.rl) ok(r.has && tot <= 120 * 1024, `F4 ${tag}: scene adds ${(tot / 1024).toFixed(1)} kB (markup ${(r.markup / 1024).toFixed(1)} kB + files ${(fileBytes / 1024).toFixed(1)} kB)`)
      }
      await ctx.close()
    }
  }
  // ---- F6 SIM quiz ----
  {
    const ctx = await b.createBrowserContext()
    const p = await ctx.newPage()
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
    await p.goto(`${BASE}/games/ujian-sim-abudhabi.html`, { waitUntil: 'load' }); await sleep(600)
    await p.evaluate(() => window.UAEI18N && window.UAEI18N.set('id')); await sleep(300)
    await p.tap('[data-act="exam"]'); await sleep(200); await p.tap('#exam-go'); await sleep(200)   // PRD-65F: mode chooser
    const k = await p.evaluate(() => { const e = document.querySelector('#q-opts .u-k'), cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { w: r.width, h: r.height, rad: parseFloat(cs.borderTopLeftRadius), bg: cs.backgroundColor } })
    ok(k.rad >= k.w / 2 - 0.5 && Math.abs(k.w - k.h) < 1 && !/rgba\(0, 0, 0, 0\)/.test(k.bg), `F6 SIM letter: ${Math.round(k.w)}x${Math.round(k.h)} radius ${k.rad} background ${k.bg}`)
    let sign = null, side = false
    for (let i = 0; i < 40 && !sign; i++) {
      sign = await p.evaluate(() => { const e = document.querySelector('#q-sign img, #q-sign svg'); return e ? Math.round(e.getBoundingClientRect().width) : null })
      side = await p.evaluate(() => getComputedStyle(document.getElementById('q-sign')).float === 'left')
      if (sign) break
      const a = await p.evaluate(() => { const r = window.__uaeSim.run(); return r.qs[r.i].q.a })
      await p.tap(`.u-opt[data-oi="${a}"]`); await sleep(120)
      const more = await p.evaluate(() => { const n = document.getElementById('q-next'); return !!n && !n.hidden && !n.disabled })
      if (!more) break
      await p.tap('#q-next'); await sleep(120)
    }
    // PRD-65F F2: on a phone the sign sits BESIDE the question so a sign question and its four options fit one screen;
    // there it must stay >= 120 px; the >= 180 px rule holds where the sign has its own row (side-by-side not active)
    const minSign = side ? 120 : 180
    ok(sign != null && sign >= minSign, `F6 SIM question sign: ${sign == null ? 'no sign question found' : sign + ' px wide'} (${side ? 'beside the question' : 'own row'}, law >= ${minSign})`)
    await ctx.close()
  }
} catch (e) {
  ok(false, 'crash: ' + String(e).slice(0, 200))
} finally { await b.close() }
console.log(`qa-prd67-uae-depth: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
