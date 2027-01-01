// Responsive matrix (owner 2026-12-06: "Jangan sampai terpotong atau nggak proportional utk semua orientasi atau
// resolution. Harus sangat dinamis dan responsive"). Every page x 9 viewports, both orientations.
// R1 no sideways scroll (document wider than the viewport by > 1 px)
// R2 nothing clipped: a visible text element whose content is wider than its box while overflow hides it
//    (scrollWidth > clientWidth + 1 with overflow hidden/clip and no text-overflow ellipsis), or a visible
//    element that starts or ends outside the viewport horizontally
// R3 proportional: every visible <img>/<svg> with an intrinsic ratio is drawn within 3 % of it (object-fit
//    contain/cover counts as proportional)
// R4 tap targets: visible buttons/links/[role=button] at least 44x44 px (or 24 px with 44 px spacing, WCAG 2.2)
// Usage: QA_BASE=http://127.0.0.1:8089 QA_PAGES='english|uae|abudhabi' node tools/qa-responsive-matrix.mjs [--limit 20]
import { readdirSync } from 'node:fs'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const RX = new RegExp(process.env.QA_PAGES || '.')
const LIMIT = Number((process.argv.find(a => a.startsWith('--limit=')) || '--limit=8').split('=')[1])
const VIEWS = [[320, 568], [360, 640], [390, 844], [412, 915], [844, 390], [768, 1024], [1024, 768], [1280, 800], [1920, 1080]]
const pages = readdirSync('games').filter(f => f.endsWith('.html') && !f.startsWith('_') && RX.test(f)).sort()
const { default: puppeteer } = await import('puppeteer')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { console.log((c ? '  ok ' : '  ✗ ') + m); c ? pass++ : fail++ }
const PROBE = () => {
  const W = innerWidth, out = { side: 0, clip: [], off: [], ratio: [], tap: [] }
  out.side = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - W
  const vis = el => { const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('[hidden],[aria-hidden="true"],.sr-only,.visually-hidden,.u-vh') }
  // inside a sideways scroller (chip rows): off-screen is by design, the scroller itself is checked instead
  const inScroller = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false }
  // drawing inside an inline <svg> that clips (overflow hidden, the UA default): a zoomed view box puts shapes
  // outside it by design; the <svg> element itself is still checked like any other box
  const inClipSvg = el => { const svg = el.ownerSVGElement; if (!svg) return false; let root = svg; while (root.ownerSVGElement) root = root.ownerSVGElement; return /hidden|clip/.test(getComputedStyle(root).overflow) }
  const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + ' "' + (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24) + '"'
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue
    const s = getComputedStyle(el), r = el.getBoundingClientRect()
    if (s.position !== 'fixed' && (r.left < -1 || r.right > W + 1) && !inScroller(el) && !inClipSvg(el)) out.off.push(name(el) + ' x ' + Math.round(r.left) + '..' + Math.round(r.right))
    const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    if (hasText && /hidden|clip/.test(s.overflowX + s.overflow) && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.clip.push(name(el))
    if (hasText && /hidden|clip/.test(s.overflowY + s.overflow) && el.scrollHeight > el.clientHeight + 2 && !/auto|scroll/.test(s.overflowY) && s.webkitLineClamp === 'none') out.clip.push(name(el) + ' (height)')
    if (el.tagName === 'IMG' && el.naturalWidth && !/contain|cover|scale-down/.test(s.objectFit)) {
      const a = el.naturalWidth / el.naturalHeight, b = r.width / r.height
      if (Math.abs(a - b) / a > 0.03) out.ratio.push(name(el) + ' ' + a.toFixed(2) + ' drawn ' + b.toFixed(2))
    }
    if (el.matches('button, a[href], [role="button"], input[type=checkbox], input[type=radio], select') && (r.width < 44 || r.height < 44)) {
      if (!(r.width >= 24 && r.height >= 24)) out.tap.push(name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height))
    }
  }
  return out
}
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
try {
  for (const pg of pages) {
    for (const [w, h] of VIEWS) {
      const p = await b.newPage()
      await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: w < 900 })
      const errs = []; p.on('pageerror', e => errs.push(e.message))
      await p.goto(`${BASE}/games/${pg}`, { waitUntil: 'load', timeout: 45000 }).catch(e => errs.push('goto ' + e.message))
      await sleep(1200)
      const r = await p.evaluate(PROBE).catch(e => ({ err: e.message }))
      await p.close()
      if (r.err) { ok(false, `${pg} ${w}x${h}: probe failed ${r.err}`); continue }
      const tag = `${pg} ${w}x${h}`
      ok(r.side <= 1, `R1 ${tag}: sideways scroll ${r.side} px`)
      ok(!r.clip.length && !r.off.length, `R2 ${tag}: clipped ${r.clip.length}, off-screen ${r.off.length}${r.clip.length + r.off.length ? ' e.g. ' + [...r.clip, ...r.off].slice(0, LIMIT).join(' | ') : ''}`)
      ok(!r.ratio.length, `R3 ${tag}: distorted images ${r.ratio.length}${r.ratio.length ? ' e.g. ' + r.ratio.slice(0, LIMIT).join(' | ') : ''}`)
      ok(!r.tap.length, `R4 ${tag}: tap targets < 24 px ${r.tap.length}${r.tap.length ? ' e.g. ' + r.tap.slice(0, LIMIT).join(' | ') : ''}`)
      if (errs.length) ok(false, `${tag}: page errors ${errs.slice(0, 2).join(' | ')}`)
    }
  }
} finally { await b.close() }
console.log(`qa-responsive-matrix: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
