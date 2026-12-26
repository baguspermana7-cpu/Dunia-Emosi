#!/usr/bin/env node
// PRD-80 "Tiket" (owner 2026-12-10: "Taste uiux apps relokasi uae ... slop sekali", then "Ok yg tickets tapi saya mau
// yg lbh bagus"): the six UAE pages drop the kids-game skin; the landing page opens with a boarding pass.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd80-ticket.mjs
//   T1 Beranda: one boarding pass with CGK and AUH, three dates filled from the plan, a number of days, the total
//      "done / n" equal to the tracker's own count, and one readiness segment per track (4)
//   T2 the six pages: no cartoon skyline, headings in Nunito (no Fredoka), and no clay: no paper grain, and cards and
//      buttons carry no hard coloured bottom edge (a box-shadow with a y offset > 2 px and no blur). Gradients are
//      allowed: the owner rejected the flat version too ("Flat hambar designnya")
//   T3 the tracks are a bento (owner's reference video, 2026-12-10): five cards, none overlapping, each >= 64 px tall;
//      the four tracks with progress show a big percent (>= 24 px) that equals their saved count
//   T4 every text in the pass head reaches 4.5:1 on the darkest and the lightest stop of its gradient (large route
//      codes: 3:1)
//   T5 English: the pass labels are translated
//   T7 tool pages open with a head in the module colour (a gradient, not flat paper); its text, and the text on the
//      boarding card's stub, reach 4.5:1 on every stop of their gradient
//   T6 0 page errors, 0 sideways scroll, 390x844 and 1280x800
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const PAGES = [['relokasi', '/games/relokasi-uae.html'], ['dokumen', '/games/pindah-abudhabi.html'], ['visa', '/games/visa-keluarga-uae.html'],
  ['koper', '/games/koper-uae.html'], ['larangan', '/games/larangan-uae.html'], ['sim', '/games/ujian-sim-abudhabi.html']]
const L = h => { const v = h.match(/\d+/g).slice(0, 3).map(x => x / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] }
const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
try {
  for (const [vw, vh] of [[390, 844], [1280, 800]]) {
    for (const [name, url] of PAGES) {
      const tag = `${name} ${vw}x${vh}`, p = await b.newPage(), errs = []
      p.on('pageerror', e => errs.push(String(e.message).slice(0, 100)))
      await p.setViewport({ width: vw, height: vh, isMobile: vw < 900, hasTouch: vw < 900 })
      await p.goto(BASE + url, { waitUntil: 'load' }); await sleep(1200)
      const r = await p.evaluate(() => {
        const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'
        const scene = [...document.querySelectorAll('.u-scene, .u-scene-art')].filter(vis).length
        const bodyGrain = /feTurbulence|svg\+xml/.test(getComputedStyle(document.body).backgroundImage)
        const fred = [...document.querySelectorAll('h1, h2, h3, .u-top-title')].filter(vis).filter(e => /Fredoka/i.test(getComputedStyle(e).fontFamily.split(',')[0])).map(e => e.textContent.trim().slice(0, 30))
        const clay = []
        for (const e of document.querySelectorAll('.u-panel, .u-step, .u-card-link, .u-start, .u-tr-next, .u-btn, .u-chip, .u-icon-btn, .u-card-ico, .u-num, .u-pmap a, .u-pmap-n')) {
          if (!vis(e)) continue
          const cs = getComputedStyle(e)
          if (/feTurbulence|svg\+xml/.test(cs.backgroundImage)) clay.push('grain ' + e.className.split(' ')[0])
          const edges = (cs.boxShadow.match(/rgba?\([^)]*\)\s*-?[\d.]+px\s+([\d.]+)px\s+([\d.]+)px/g) || []).filter(s => { const m = s.match(/(-?[\d.]+)px\s+([\d.]+)px\s+([\d.]+)px/); return +m[2] > 2 && +m[3] === 0 })
          if (edges.length) clay.push('edge ' + e.className.split(' ')[0])
        }
        const stopsOf = el => ((getComputedStyle(el).backgroundImage.match(/linear-gradient\((.*)\)$/) || ['', ''])[1].match(/rgb\([^)]*\)/g) || [])
        const heads = []
        const hero = [...document.querySelectorAll('.u-hero')].find(vis), stub = document.querySelector('#start:not([hidden]) .rl-bc-stub')
        for (const box of [hero, stub]) if (box && (box !== hero || !document.body.classList.contains('rl-home'))) heads.push({ stops: stopsOf(box), texts: [...box.querySelectorAll('h1, p, small, b, i')].filter(vis).filter(e => e.textContent.trim()).map(e => ({ c: getComputedStyle(e).color, t: e.textContent.trim().slice(0, 18) })) })
        const tk = document.querySelector('.rl-tk'), out = { heads, bodyGrain, scene, fred, clay: [...new Set(clay)], sx: document.documentElement.scrollWidth - innerWidth }
        if (tk) {
          const t = id => (document.getElementById(id) || {}).textContent || ''
          out.tk = { codes: [...tk.querySelectorAll('.rl-tk-city b')].map(e => e.textContent), dates: ['tk-dep', 'tk-late', 'tk-stay'].map(t), days: t('tk-days'), total: t('tk-total'), segs: tk.querySelectorAll('.rl-tk-seg i').length,
            trText: t('tr-total-text'), head: [...tk.querySelectorAll('.rl-tk-head .rl-tk-k, .rl-tk-head small, .rl-tk-head h1, .rl-tk-city b')].map(e => ({ c: getComputedStyle(e).color, big: parseFloat(getComputedStyle(e).fontSize) >= 24, t: e.textContent.trim().slice(0, 20) })),
            stops: (getComputedStyle(tk.querySelector('.rl-tk-head')).backgroundImage.match(/linear-gradient\((.*)\)$/) || ['', ''])[1].match(/rgb\([^)]*\)/g) }
          const rows = [...document.querySelectorAll('.u-menu .u-card-link')].filter(e => !/^menu-(simpath|school|house)$/.test(e.id)).map(e => e.getBoundingClientRect())   // PRD-106 sub-app cards are not move tracks
          const over = rows.some((a, i) => rows.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1))
          const pcts = ['docs', 'family', 'koper', 'sim'].map(k => { const c = document.getElementById('menu-' + k), pc = c && c.querySelector('.rl-pct'), m = c && /(\d+) dari (\d+)/.exec(c.querySelector('.u-card-stat').textContent)
            return { k, ok: !!pc && !!m && parseFloat(getComputedStyle(pc).fontSize) >= 24 && parseInt(pc.textContent) === Math.round(m[1] / m[2] * 100), t: pc ? pc.textContent : 'none' } })
          out.rows = { n: rows.length, over, pcts, minH: Math.min(...rows.map(x => x.height)) }
        }
        return out
      })
      ok(!r.scene && !r.fred.length && !r.clay.length && !r.bodyGrain, `T2 ${tag}: skyline ${r.scene}, paper grain ${r.bodyGrain}, Fredoka headings ${r.fred.length} ${r.fred.slice(0, 2).join('|')}, clay ${r.clay.length} ${r.clay.slice(0, 4).join(', ')}`)
      for (const h of r.heads) {
        const lows = h.texts.map(x => ({ ...x, r: h.stops.length ? Math.min(...h.stops.map(st => cr(x.c, st))) : 0 }))
        const bad = lows.filter(x => x.r < 4.5)
        ok(h.stops.length >= 2 && h.texts.length && !bad.length, `T7 ${tag}: coloured head, ${h.stops.length} stops, ${h.texts.length} texts, lowest ${lows.length ? Math.min(...lows.map(x => x.r)).toFixed(2) : '-'}:1 ${bad.map(x => x.t + ' ' + x.r.toFixed(2)).join(', ')}`)
      }
      if (name !== 'relokasi' && !r.heads.length) ok(false, `T7 ${tag}: no page head`)
      if (name === 'relokasi' && !r.tk) ok(false, `T1 ${tag}: no boarding pass on the landing page`)
      if (r.tk) {
        const m = r.tk.trText.match(/^(\d+) dari (\d+)/), tot = m ? `${m[1]} / ${m[2]}` : '?'
        ok(r.tk.codes.join() === 'CGK,AUH' && r.tk.dates.every(d => /^\d{1,2} \w{3}/.test(d)) && /^\d+$|^Siap$/.test(r.tk.days) && r.tk.total === tot && r.tk.segs === 4,
          `T1 ${tag}: ${r.tk.codes.join('-')}, dates ${r.tk.dates.join(' / ')}, days ${r.tk.days}, total "${r.tk.total}" (tracker ${tot}), segments ${r.tk.segs}`)
        const worst = r.tk.head.map(h => ({ ...h, r: Math.min(...r.tk.stops.map(s => cr(h.c, s))) }))
        const bad = worst.filter(h => h.r < (h.big ? 3 : 4.5))
        ok(r.tk.stops.length >= 2 && !bad.length, `T4 ${tag}: pass head text, lowest ${Math.min(...worst.map(h => h.r)).toFixed(2)}:1 over ${r.tk.stops.length} stops ${bad.map(h => h.t + ' ' + h.r.toFixed(2)).join(', ')}`)
        ok(r.rows.n === 5 && !r.rows.over && r.rows.minH >= 64 && r.rows.pcts.every(x => x.ok), `T3 ${tag}: ${r.rows.n} track cards, overlap ${r.rows.over}, shortest ${Math.round(r.rows.minH)} px, percents ${r.rows.pcts.map(x => x.k + ' ' + x.t + (x.ok ? '' : ' WRONG')).join(', ')}`)
        if (vw === 390) {
          await p.evaluate(() => window.UAEI18N && window.UAEI18N.set('en')); await sleep(500)
          const en = await p.evaluate(() => [...document.querySelectorAll('.rl-tk dt, .rl-tk-k, .rl-menu-k, .rl-tk-total span')].map(e => e.textContent.trim()))
          ok(en.length >= 6 && !en.some(t => /Berangkat|Paling lambat|Menetap|relokasi keluarga|Jalur|langkah selesai/.test(t)), `T5 English pass labels: ${en.join(' | ')}`)
          await p.evaluate(() => window.UAEI18N && window.UAEI18N.set('id'))
        }
      }
      ok(!errs.length && r.sx <= 0, `T6 ${tag}: page errors ${errs.length} ${errs[0] || ''}, sideways scroll ${r.sx}`)
      await p.close()
    }
  }
  // T3 with real progress: three Dokumen steps done must read 14 % (3 of 21), not the 0 % every empty card shows
  {
    const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
    await p.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' }); await sleep(800)
    const want = await p.evaluate(() => { let d = UAEFlow.migrate(UAEStore.read(UAEStore.KEYS.docs, {})); UAEDocs.steps.slice(0, 3).forEach(s => { d = UAEFlow.apply(d, s.id, { status: 'done' }) }); UAEStore.write(UAEStore.KEYS.docs, d); return Math.round(3 / UAEDocs.steps.length * 100) })
    await p.reload({ waitUntil: 'load' }); await sleep(800)
    const got = await p.evaluate(() => { const pc = document.querySelector('#menu-docs .rl-pct'); return pc ? parseInt(pc.textContent) : null })
    ok(got === want && want > 0, `T3 relokasi 390x844 with 3 Dokumen steps done: big percent ${got} %, want ${want} %`)
    // the other three tracks with progress: Visa 3 steps, Koper 5 items, SIM 2 steps
    const wants = await p.evaluate(() => {
      const F = UAEFlow, K = UAEStore.KEYS, out = {}
      const fd = UAEFamily.build([{ name: 'Anak 1', stage: 'g2' }, { name: 'Anak 2', stage: 'g2' }])
      let f = F.migrate(UAEStore.read(K.family, {})); fd.steps.slice(0, 3).forEach(s => { f = F.apply(f, s.id, { status: 'done' }) }); UAEStore.write(K.family, f)
      out.family = Math.round(3 / fd.steps.length * 100)
      const items = [].concat(...UAEKoper.groups.map(g => g.items)).filter(x => x.loc !== 'jangan' && x.who !== 'suami')
      const kv = UAEStore.read(K.koper, {}) || {}, got = Object.assign({}, kv.got); items.slice(0, 5).forEach(x => { got[x.id] = true })
      UAEStore.write(K.koper, Object.assign({}, kv, { got })); out.koper = Math.round(5 / items.length * 100)
      const sv = UAEQuiz.migrate(UAEStore.read(K.sim, {})); let sp = sv.process || { steps: {} }
      UAESim.process.steps.slice(0, 2).forEach(s => { sp = F.apply(sp, s.id, { status: 'done' }) })
      UAEStore.write(K.sim, Object.assign({}, sv, { process: sp })); out.sim = Math.round(2 / UAESim.process.steps.length * 100)
      return out
    })
    await p.reload({ waitUntil: 'load' }); await sleep(800)
    for (const k of ['family', 'koper', 'sim']) {
      const g = await p.evaluate(k => { const pc = document.querySelector('#menu-' + k + ' .rl-pct'); return pc ? parseInt(pc.textContent) : null }, k)
      ok(g === wants[k] && wants[k] > 0, `T3 relokasi 390x844 with progress on ${k}: big percent ${g} %, want ${wants[k]} %`)
    }
    await p.close()
  }
  // T8 tool pages show progress as one huge numeral (owner's reference video: "80 %", "5/5"), the total small beside it;
  // the whole text still reads "N dari M" (the go-bar and screen readers copy it) and "N of M" in English
  for (const [pg, id] of [['pindah-abudhabi', 'sum-done'], ['visa-keluarga-uae', 'sum-done'], ['koper-uae', 'kp-done']]) for (const [vw, vh] of [[320, 700], [390, 844]]) {
    const p = await b.newPage(); await p.setViewport({ width: vw, height: vh, isMobile: true, hasTouch: true })
    const errs = []; p.on('pageerror', e => errs.push(e.message))
    await p.goto(BASE + '/games/' + pg + '.html', { waitUntil: 'load' }); await sleep(900)
    const r = await p.evaluate(id => {
      const el = document.getElementById(id), n = el && el.querySelector('.rl-n'), tile = el && el.closest('.u-panel')
      const t = el ? el.textContent.replace(/\s+/g, ' ').trim() : ''
      const tr = tile && tile.getBoundingClientRect(), nr = n && n.getBoundingClientRect()
      return { t, px: n ? parseFloat(getComputedStyle(n).fontSize) : 0, n: n ? n.textContent.trim() : null, inTile: !!(tr && nr && nr.right <= tr.right + .5 && nr.left >= tr.left - .5), sx: document.scrollingElement.scrollWidth - innerWidth }
    }, id)
    const m = /^(\d+) dari (\d+)/.exec(r.t)
    ok(!!m && r.n === m[1] && r.px >= 36 && r.inTile && r.sx <= 0 && !errs.length, `T8 ${pg} ${vw}x${vh}: "${r.t}", numeral "${r.n}" ${r.px} px, inside its tile ${r.inTile}, sideways ${r.sx}, errors ${errs.length}`)
    if (vw === 390) {
      await p.evaluate(() => window.UAEI18N && window.UAEI18N.set('en')); await sleep(500)
      const en = await p.evaluate(id => document.getElementById(id).textContent.replace(/\s+/g, ' ').trim(), id)
      ok(/^\d+ of \d+/.test(en) && !/dari/.test(en), `T8 ${pg} EN: "${en}"`)
      await p.evaluate(() => window.UAEI18N && window.UAEI18N.set('id'))
    }
    await p.close()
  }
} finally { await b.close() }
console.log(`qa-prd80-ticket: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
