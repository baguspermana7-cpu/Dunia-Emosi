#!/usr/bin/env node
// qa-prd69-uae-ui — PRD-69B: the six Relocation to UAE pages read like one app. Real browser, all six pages.
// U1a every .u-btn-primary (plus a probe primary added to <main>) takes its page's module shade (body --m-deep), never the old shared purple
//     (#6d28d9 / #8b5cf6), and its text contrast is >= 4.5:1. Each page has at least one primary.
// U1b the ID/EN switch (.u-lang) is neutral: its pressed button is not filled with purple or the module colour.
// U1c SIM home 390x844: the question-language control is one row (both options on one line), inside a
//     role=radiogroup or carrying aria-pressed; the readiness card holds a meter and exactly one primary action.
// U1d SIM home: the four mode entries (.u-quick > *) are full-width rows, each with an icon (svg) and a subtitle.
// U1e Dokumen and Visa stat cards: cards in one row have equal height (+-2 px); an empty value is a calm dash
//     with a hint (not the bold words "belum diisi"); values use tabular numerals.
// U1f no text in a chip or tag (.u-chip, .u-tag) wraps to a second line at 390x844 (Dilarang, Koper, Dokumen, SIM).
// U1g list rows on Dilarang and Koper are >= 48 px tall and their icon/checkbox sits in its own column left of the title.
// U1h zero sideways scroll at 390x844, 844x390, 1280x800 on all six pages; 0 page errors.
// Usage: QA_BASE=http://127.0.0.1:8095 node tools/qa-prd69-uae-ui.mjs
const BASE = (process.env.QA_BASE || 'http://localhost:8081').replace(/\/$/, '')
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const PAGES = ['relokasi-uae.html', 'pindah-abudhabi.html', 'visa-keluarga-uae.html', 'koper-uae.html', 'larangan-uae.html', 'ujian-sim-abudhabi.html']
const SIZES = [[390, 844], [844, 390], [1280, 800]]
const PURPLES = ['rgb(109, 40, 217)', 'rgb(139, 92, 246)']

const { default: puppeteer } = await import('puppeteer')
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
async function open(pg, w, h) {
  const p = await b.newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 120)))
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 })
  await p.goto(BASE + '/games/' + pg, { waitUntil: 'load' }); await sleep(700)
  await p.evaluate(() => { try { window.UAEI18N && window.UAEI18N.set('id') } catch (e) { /* page without i18n */ } }); await sleep(300)
  return { p, errs }
}
// contrast helpers run in the page
const HELP = `
  window.__rgb = s => (s.match(/[\\d.]+/g) || []).slice(0, 3).map(Number)
  window.__lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]) }
  window.__cr = (a, b) => { const x = __lum(__rgb(a)), y = __lum(__rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  window.__resolve = v => { const d = document.createElement('i'); d.style.color = v; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c }`

for (const pg of PAGES) {
  const { p, errs } = await open(pg, 390, 844)
  await p.evaluate(HELP)
  // U1a
  const pr = await p.evaluate(() => {
    const mod = __resolve(getComputedStyle(document.body).getPropertyValue('--m-deep').trim() || 'transparent')
    // a probe primary proves the page's token even where the page has no primary action of its own (Dilarang)
    const probe = document.createElement('button'); probe.className = 'u-btn u-btn-primary'; probe.id = 'qa-probe'; probe.textContent = 'probe'
    document.querySelector('main').appendChild(probe)
    return { mod, list: [...document.querySelectorAll('.u-btn-primary')].map(e => { const s = getComputedStyle(e); return { id: e.id || e.textContent.trim().slice(0, 24), bg: s.backgroundColor, cr: __cr(s.backgroundColor, s.color) } }) }
  })
  const bad = pr.list.filter(x => PURPLES.includes(x.bg) || x.bg !== pr.mod || x.cr < 4.5)
  ok(pr.list.length > 0 && !bad.length, `U1a ${pg}: ${pr.list.length} primary buttons in module shade ${pr.mod}${bad.length ? '; wrong: ' + bad.slice(0, 3).map(x => x.id + ' ' + x.bg + ' ' + x.cr.toFixed(2)).join(', ') : ', min contrast ' + Math.min(...pr.list.map(x => x.cr)).toFixed(2)}`)
  await p.evaluate(() => document.getElementById('qa-probe').remove())
  // U1b
  const lg = await p.evaluate(mod => { const on = document.querySelector('.u-lang button[aria-pressed="true"]'); if (!on) return null; const bg = getComputedStyle(on).backgroundColor; return { bg, purple: ['rgb(109, 40, 217)', 'rgb(139, 92, 246)'].includes(bg) || bg === mod } }, pr.mod)
  ok(!!lg && !lg.purple, `U1b ${pg}: language switch pressed option ${lg ? lg.bg : 'missing'} is neutral`)
  // U1i (owner 2026-12-06 colour): no violet. 0 computed colours (text, background, borders, outline, svg fill and
  // stroke) with hue 250-300 deg and HSL saturation > 35 %, on every element of the page, hidden ones included
  const vio = await p.evaluate(() => {
    const hsl = s => {
      const m = (s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null
      const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); if (a === 0) return null
      const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn, l = (mx + mn) / 2
      if (!d) return { h: 0, s: 0 }
      const h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4
      return { h: (h * 60 + 360) % 360, s: d / (1 - Math.abs(2 * l - 1)) }
    }
    const props = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'fill', 'stroke']
    const hits = []
    for (const e of document.querySelectorAll('body, body *')) {
      const cs = getComputedStyle(e)
      for (const k of props) { const c = hsl(cs[k]); if (c && c.h >= 250 && c.h <= 300 && c.s > 0.35) { hits.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.')) + ' ' + k + ' ' + cs[k]); break } }
    }
    return hits
  })
  ok(!vio.length, `U1i ${pg}: violet computed colours (hue 250-300, sat > 35 %): ${vio.length}${vio.length ? ' (' + vio.slice(0, 3).join(' | ') + ')' : ''}`)
  // U1f
  for (const lang of ['id', 'en']) {
    await p.evaluate(l => { try { window.UAEI18N && window.UAEI18N.set(l) } catch (e) { /* no i18n */ } }, lang); await sleep(300)
    const wrap = await p.evaluate(() => {
      const out = []
      for (const e of document.querySelectorAll('.u-chip, .u-tag')) {
        const r = e.getBoundingClientRect(); if (!r.height || getComputedStyle(e).visibility === 'hidden') continue
        const rg = document.createRange(); rg.selectNodeContents(e)
        // a second line starts at least half a line below the first; inline parts of one line differ by a pixel or two
        const tops = [...rg.getClientRects()].filter(x => x.width > 1).map(x => x.top).sort((a, c) => a - c)
        const lh = parseFloat(getComputedStyle(e).fontSize) * 0.6
        if (tops.length && tops[tops.length - 1] - tops[0] > lh) out.push(e.textContent.trim().slice(0, 30))
        // text beside a chip in a row's metadata line never wraps back underneath the chip (an orphan under it)
        const meta = e.parentElement && e.parentElement.matches('.u-kp-meta') ? e.parentElement : null
        if (meta) {
          for (const sib of meta.children) {
            if (sib === e) continue
            const rs = [...sib.getClientRects()].filter(x => x.width > 1)
            if (rs.some(x => x.top > r.top + r.height * 0.6 && x.left < r.right - 2) && rs.some(x => x.left >= r.right - 2)) out.push('under chip: ' + sib.textContent.trim().slice(0, 24))
          }
        }
      }
      return out
    })
    ok(!wrap.length, `U1f ${pg} ${lang}: chips/tags wrapping, or text orphaned under a chip, at 390: ${wrap.length}${wrap.length ? ' (' + wrap.slice(0, 4).join(' | ') + ')' : ''}`)
  }
  await p.evaluate(() => { try { window.UAEI18N && window.UAEI18N.set('id') } catch (e) { /* no i18n */ } }); await sleep(300)
  // U1g
  if (pg === 'larangan-uae.html' || pg === 'koper-uae.html') {
    const rows = await p.evaluate(() => [...document.querySelectorAll('.u-kp')].filter(e => e.getBoundingClientRect().height).slice(0, 40).map(e => {
      const t = e.querySelector('.u-kp-t'), lead = e.querySelector('.u-kp-mark, input[type="checkbox"]'), r = e.getBoundingClientRect(), tr = t.getBoundingClientRect(), lr = lead ? lead.getBoundingClientRect() : null
      const first = t.firstElementChild ? t.firstElementChild.getBoundingClientRect() : tr
      // the leading icon is its own column, top-aligned with the title's first line (not centred on the whole row)
      return { h: r.height, col: !!lr && lr.right <= tr.left + 1, top: !!lr && Math.abs((lr.top + lr.height / 2) - (first.top + Math.min(first.height, 26) / 2)) <= 14 }
    }))
    const short = rows.filter(r => r.h < 48).length, nocol = rows.filter(r => !r.col).length, off = rows.filter(r => !r.top).length
    ok(rows.length > 0 && !short && !nocol && !off, `U1g ${pg}: ${rows.length} rows; under 48 px ${short}, icon not in its own column ${nocol}, icon not on the title line ${off}`)
  }
  // U1e
  if (pg === 'pindah-abudhabi.html' || pg === 'visa-keluarga-uae.html') {
    for (const [w, h] of [[390, 844], [1280, 800]]) {
      await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 }); await sleep(300)
      const st = await p.evaluate(() => {
        const cards = [...document.querySelectorAll('.u-summary > .u-panel')].filter(e => e.getBoundingClientRect().height)
        const rows = {}; cards.forEach(c => { const t = Math.round(c.getBoundingClientRect().top); (rows[t] = rows[t] || []).push(Math.round(c.getBoundingClientRect().height)) })
        const spread = Object.values(rows).map(hs => Math.max(...hs) - Math.min(...hs))
        const a = document.getElementById('sum-actual'), s = getComputedStyle(a)
        const hint = document.getElementById('sum-actual-h')
        return { n: cards.length, spread, actual: a.textContent.trim(), w: +s.fontWeight, hint: !!hint && hint.getBoundingClientRect().height > 0 && hint.textContent.trim().length > 0,
          tab: [...document.querySelectorAll('.u-summary b')].every(x => getComputedStyle(x).fontVariantNumeric.includes('tabular-nums')) }
      })
      ok(st.n >= 4 && st.spread.every(d => d <= 2), `U1e ${pg} ${w}: ${st.n} stat cards, height spread per row ${st.spread.join('/')} px`)
      ok(st.actual === '—' && st.w < 700 && st.hint && st.tab, `U1e ${pg} ${w}: empty "spent" shows "${st.actual}" weight ${st.w} with hint ${st.hint}; tabular numerals ${st.tab}`)
    }
  }
  // U1c + U1d
  if (pg === 'ujian-sim-abudhabi.html') {
    const s = await p.evaluate(() => {
      const opts = [...document.querySelectorAll('[data-act="lang"]')], tops = new Set(opts.map(e => Math.round(e.getBoundingClientRect().top)))
      const grp = opts[0] && opts[0].closest('[role="radiogroup"]'), pressed = opts.every(e => e.hasAttribute('aria-pressed') || e.getAttribute('role') === 'radio')
      const card = document.querySelector('.u-ready'), cw = card.getBoundingClientRect().width
      const quick = document.querySelector('.u-quick'), qw = quick.getBoundingClientRect().width
      const rows = [...quick.children].map(e => ({ w: e.getBoundingClientRect().width, icon: !!e.querySelector('svg'), sub: !!(e.querySelector('.u-lrow-sub') && e.querySelector('.u-lrow-sub').textContent.trim()), primary: e.classList.contains('u-btn-primary') }))
      return { n: opts.length, oneRow: tops.size === 1, a11y: !!grp || pressed, sw: document.documentElement.scrollWidth, meter: !!card.querySelector('.u-progress'), prim: card.querySelectorAll('.u-btn-primary').length, cw, qw, rows }
    })
    ok(s.n === 2 && s.oneRow && s.a11y && s.sw <= 390, `U1c SIM 390: language options ${s.n} on one row ${s.oneRow}, radiogroup/aria-pressed ${s.a11y}, page width ${s.sw}`)
    ok(s.meter && s.prim === 1, `U1c SIM: readiness card has a meter ${s.meter} and ${s.prim} primary action (want 1)`)
    const rowsOk = s.rows.length === 4 && s.rows.every(r => r.w >= s.qw - 2 && r.icon && r.sub && !r.primary)
    ok(rowsOk, `U1d SIM: ${s.rows.length} mode entries as full-width rows with icon + subtitle: ${s.rows.map(r => Math.round(r.w) + (r.icon ? '+ico' : '') + (r.sub ? '+sub' : '') + (r.primary ? '+PRIMARY' : '')).join(', ')} (list ${Math.round(s.qw)} px)`)
  }
  await p.close()
  // U1h
  const side = []
  for (const [w, h] of SIZES) {
    const o = await open(pg, w, h)
    const sw = await o.p.evaluate(() => document.documentElement.scrollWidth); if (sw > w) side.push(w + 'x' + h + ' ' + sw)
    errs.push(...o.errs); await o.p.close()
  }
  ok(!side.length && !errs.length, `U1h ${pg}: sideways scroll ${side.join(', ') || 'none'} at 390x844/844x390/1280x800; page errors ${errs.length} ${errs[0] || ''}`)
}
await b.close()
console.log(`\nqa-prd69-uae-ui: ${pass} pass, ${fail} fail`)
process.exit(fail ? 1 : 0)
