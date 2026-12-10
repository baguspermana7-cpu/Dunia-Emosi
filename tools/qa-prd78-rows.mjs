#!/usr/bin/env node
// PRD-78 (owner 2026-12-10 "Continue improve more"): wide-screen rows on the UAE pages reach their list's edge, and
// the Peta alur schedule bars are filled.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd78-rows.mjs
//   R1 at 1280x800 and 1000x800: every list row (li) that holds a button, link, input or card face spans its list's
//      content width (within 2 px). A 72ch cap meant for prose cut rows short, so the info buttons and the right
//      edge of each list zig-zagged against the section header
//   R2 prose bullet lists (ul/ol without a class) keep the 72ch reading measure
//   R4 a step that is only waiting for an earlier step (SIM journey 'Menunggu', Dokumen/Visa 'Menunggu langkah') is
//      not painted in the error red: red means something is wrong, and 8 red tags on a fresh journey read as 8 problems
//   R3 0 page errors, 0 sideways scroll
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const PAGES = [['relokasi', '/games/relokasi-uae.html'], ['dokumen', '/games/pindah-abudhabi.html'], ['visa', '/games/visa-keluarga-uae.html'],
  ['koper', '/games/koper-uae.html'], ['larangan', '/games/larangan-uae.html'], ['sim', '/games/ujian-sim-abudhabi.html']]
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
try {
  for (const [vw, vh] of [[1280, 800], [1000, 800]]) {
    for (const [name, url] of PAGES) {
      const tag = `${name} ${vw}x${vh}`, p = await b.newPage(), errs = []
      p.on('pageerror', e => errs.push(String(e.message).slice(0, 100)))
      await p.setViewport({ width: vw, height: vh })
      await p.goto(BASE + url, { waitUntil: 'load' }); await sleep(1200)
      // open every folded group so their rows are measured too
      await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true })); await sleep(200)
      const r = await p.evaluate(() => {
        const short = [], prose = []; let rows = 0
        for (const li of document.querySelectorAll('.u-wrap li')) {
          const list = li.parentElement, lr = list.getBoundingClientRect(), r = li.getBoundingClientRect()
          if (!r.width || !lr.width || getComputedStyle(li).display === 'none') continue
          if (getComputedStyle(list).display.includes('grid') && getComputedStyle(list).gridTemplateColumns.split(' ').length > 1) continue
          if (getComputedStyle(list).display.includes('flex') && getComputedStyle(list).flexDirection.startsWith('row')) continue
          const cs = getComputedStyle(list), inner = lr.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth)
          if (!list.className) { if (li.querySelector('button, input, a, label')) { rows++; if (r.right < inner - 2) short.push(li.textContent.trim().slice(0, 40)) } else prose.push(getComputedStyle(li).maxWidth); continue }
          if (!li.querySelector('button, input, a, label, .u-tag, .u-step, .u-chip')) continue
          rows++
          if (r.right < inner - 2) short.push(`${list.className.split(' ')[0]}: ${li.textContent.trim().slice(0, 40)} (${Math.round(inner - r.right)} px short)`)
        }
        const red = c => { const m = c.match(/[\d.]+/g); if (!m) return false; const [r, g, b] = m.slice(0, 3).map(v => v / 255), M = Math.max(r, g, b), n = Math.min(r, g, b), d = M - n, l = (M + n) / 2
          if (!d) return false; const s = d / (1 - Math.abs(2 * l - 1)); let h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return s > .4 && (h < 20 || h > 340) }
        const waits = [...document.querySelectorAll('.u-jk-wait, .u-wait')].filter(e => e.getClientRects().length)
        const waitRed = waits.filter(e => red(getComputedStyle(e).color)).length
        return { rows, short, prose, waits: waits.length, waitRed, waitC: waits[0] && getComputedStyle(waits[0]).color, sx: document.documentElement.scrollWidth - innerWidth }
      })
      ok(r.rows > 0 && !r.short.length, `R1 ${tag}: ${r.rows} list rows, ${r.short.length} cut short ${r.short.slice(0, 2).join(' | ')}`)
      if (r.prose.length) ok(r.prose.every(m => m !== 'none'), `R2 ${tag}: ${r.prose.length} prose bullets keep a reading measure (${r.prose[0]})`)
      if (r.waits) ok(!r.waitRed, `R4 ${tag}: ${r.waits} waiting labels, ${r.waitRed} in error red (${r.waitC})`)
      ok(!errs.length && r.sx <= 0, `R3 ${tag}: page errors ${errs.length} ${errs[0] || ''}, sideways scroll ${r.sx}`)
      await p.close()
    }
  }
} finally { await b.close() }
console.log(`qa-prd78-rows: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
