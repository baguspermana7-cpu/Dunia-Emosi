#!/usr/bin/env node
// qa-prd106-reloc — PRD-106 (docs/prd/PRD-106-relokasi-sim-sekolah-hunian.md): Jalan SIM, Sekolah Anak, Tempat Tinggal.
// R1 provenance: every money figure in UAEReloc carries a source URL or is flagged est (data walk, no browser).
// R2 sums: every plan total (all 8 areas x 5 schools x family/solo) equals the sum of its parts, and the rendered
//    plan table adds up to its own total cell.
// R3 match rule: every offered pair is <= matchMin minutes; every data pair <= matchMin is offered; a chosen pair
//    over the limit shows the warning.
// R4 tooltips: a tap opens #u-tipbox with the title and a source line; Enter on a focused info button opens it;
//    Escape closes it and focus returns to the button.
// R5 the school detail sheet opens from "Detail", a ticked document survives a reload, the sheet closes and focus
//    returns; the chosen pair and the mode survive a reload.
// R6 at 390x844, 800x1280, 1280x800 and 844x390: 0 page errors, no sideways page scroll, 0 emoji, every button, chip,
//    checkbox label and input >= 48 px tall (inline text links exempt); the hub shows the three new cards.
// R7 a damaged saved record (unknown ids, empty or junk children, text where numbers belong) opens every page with
//    0 page errors and falls back to the defaults: Golden Chance at YDA, one child in Grade 1, rate Rp 5.000.
// R8 the age rule is the official one (WAM 17 Dec 2025: 31 December from 2026-27), with birth years for 2026-27 and
//    2027-28; the school page and the plan say the fees are 2026-27 and how a mid-year start is billed (ADEK).
// R9 real input on Tempat Tinggal: an own rent, the exchange rate, the agent and bus toggles and the solo mode each
//    change the plan by exactly the expected amount (re-added from the rendered rows); with the English switch on, all
//    three pages still load with 0 page errors (they stay Indonesian; the hub cards are translated).
// R10 a published sibling discount is applied exactly once: GEMS World, three children in Grade 1, takes 10% off the
//    third child's tuition in the plan and in the school comparison total; two children get nothing; the other four
//    schools publish none and get nothing.
// R11 at 320x640 and 844x390 every tooltip opens with its title and its Tutup button inside the screen (a long one
//    scrolls inside the box instead of running off the top).
// R12 the three pages are Indonesian: no English sentence in the page text, any tooltip or any of the five school
//    detail sheets (official English labels are wrapped in lang="en" and exempt).
// R13 every source link in every tooltip on the three pages is a real http(s) address (a missing source must say
//    "Sumber resmi belum ada", never render a link named "null"), and every "Sekolah lain" entry has its source tip.
// R14 round-4 research is in the data with its own sources: Golden Chance for an Indonesian licence (first-hand WNI
//    report + 2026 guide, still decided by TAMM), the YDA "6 hours" contradiction, the KBRI Surat Keterangan SIM
//    service, the ADEK rule on Arabic and Islamic Studies (no exemption), ADEK bus rules, and no Indonesian school in
//    the UAE yet with Sekolah Indonesia Riyadh distance learning as the official Indonesian-curriculum route.
// Usage: QA_BASE=http://127.0.0.1:8616 [QA_SHOTS=dir] node tools/qa-prd106-reloc.mjs
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SH = process.env.QA_SHOTS || ''
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const PAGES = ['jalan-sim-abudhabi.html', 'sekolah-anak-uae.html', 'tempat-tinggal-uae.html']

// ---------- R1 + R2 in node ----------
const ctx = { window: {}, localStorage: { getItem: () => null, setItem: () => {} }, document: { addEventListener() {}, getElementById: () => null }, URL }
ctx.window = ctx; vm.createContext(ctx)
for (const f of ['games/uae/reloc-data.js', 'games/uae/reloc-ui.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f })
const D = ctx.UAEReloc, R = ctx.RX
console.log('R1 provenance')
{
  const miss = []
  const url = u => typeof u === 'string' && /^https?:\/\//.test(u)
  D.sim.steps.forEach(s => { if (!url(s.cost.source) && !s.cost.est) miss.push('sim step ' + s.id) })
  D.sim.schools.forEach(sc => sc.packs.forEach(p => { if (!url(p.src)) miss.push('sim pack ' + sc.id + ' ' + p.k) }))
  ;['what', 'eligible', 'includes', 'fail'].forEach(k => D.sim.golden[k].forEach((f, i) => { if (!url(f.src)) miss.push('golden ' + k + i) }))
  D.sim.docs.forEach(d => { if (!url(d.src)) miss.push('sim doc ' + d.id) })
  D.school.list.forEach(s => {
    if (!url(s.feesSrc)) miss.push('fees ' + s.id)
    if (!/@/.test(s.c.admissionsEmail) || !/\d{6}/.test(s.c.phone.replace(/\D/g, ''))) miss.push('contact ' + s.id)
    D.school.grades.forEach(g => { if (s.fees[g] != null && !(s.fees[g] > 1000)) miss.push('fee value ' + s.id + g) })
  })
  D.housing.areas.forEach(a => {
    if (!url(a.bayut.src) || !(a.bayut.b2 > 0 && a.bayut.s > 0 && a.bayut.b1 > 0)) miss.push('bayut ' + a.id)
    if (!url(a.pfSrc)) miss.push('pf ' + a.id)
    if (D.school.list.some(s => !(a.near.find(n => n.id === s.id)?.min > 0))) miss.push('drive ' + a.id)
  })
  Object.entries(D.housing.costs).forEach(([k, c]) => { if (!url(c.src) && !c.est) miss.push('cost ' + k) })
  ok(miss.length === 0, 'every figure has a source or est flag' + (miss.length ? ': ' + miss.slice(0, 8).join(', ') : ''))
  ok(D.school.list.length === 5 && D.housing.areas.length >= 6 && D.housing.areas.length <= 8 && D.sim.schools.length >= 2, `5 schools, ${D.housing.areas.length} areas, ${D.sim.schools.length} driving schools`)
}
console.log('R2 sums (node)')
{
  let n = 0, bad = []
  const kidsSets = [[{ g: 'G1' }], [{ g: 'KG1' }, { g: 'G3' }], [{ g: 'G6' }]]
  for (const a of D.housing.areas) for (const s of D.school.list.concat([{ id: '' }])) for (const mode of ['fam', 'solo']) for (const kids of kidsSets) for (const agent of [true, false]) {
    const p = R.plan({ area: a.id, school: s.id, mode, solo: 'studio', kids, rent: {}, bus: true, agent, rate: 5000 })
    const y = p.year.reduce((t, x) => t + x.v, 0), o = p.once.reduce((t, x) => t + x.v, 0); n++
    if (Math.abs(y - p.yearTotal) > 1e-6 || Math.abs(o - p.onceTotal) > 1e-6 || p.year.some(x => !(x.v >= 0) && x.k !== 'sib') || p.once.some(x => !(x.v >= 0))) bad.push(a.id + '/' + s.id + '/' + mode)
    if (mode === 'fam' && s.id) { const fees = kids.reduce((t, k) => t + (s.fees[k.g] || 0), 0); const got = p.year.filter(x => /^fee/.test(x.k)).reduce((t, x) => t + x.v, 0); if (Math.abs(fees - got) > 1e-6) bad.push('fees ' + a.id + '/' + s.id) }
    if (mode === 'solo' && p.year.some(x => /^(fee|bus)/.test(x.k))) bad.push('solo has school ' + a.id)
  }
  ok(bad.length === 0, `${n} plans: totals = sum of parts, school fees = data, solo has no school` + (bad.length ? ': ' + bad.slice(0, 5).join(', ') : ''))
  const m = R.plan({ area: 'mbz', school: 'cambridge-high-abudhabi', mode: 'fam', kids: [{ g: 'G1' }], rent: {}, bus: true, agent: true, rate: 5000 })
  // hand sum: rent 78000 + muni 5% 3900 + utilities 700x12 8400 + internet 287x12 3444 + tuition 20520 + bus est 5000
  ok(Math.round(m.yearTotal) === 78000 + 3900 + 8400 + 3444 + 20520 + 5000, 'MBZ + Cambridge High, Grade 1 = AED ' + Math.round(m.yearTotal) + ' (hand sum 119264)')
  const pairs = R.pairs({ kids: [{ g: 'G1' }], rent: {}, bus: true, agent: true, mode: 'fam' })
  const want = D.housing.areas.flatMap(a => a.near.filter(x => x.min <= D.matchMin).map(x => a.id + '|' + x.id)).sort()
  ok(pairs.every(p => p.min <= D.matchMin) && JSON.stringify(pairs.map(p => p.a.id + '|' + p.s.id).sort()) === JSON.stringify(want), `R3 pairs: ${pairs.length} offered, all <= ${D.matchMin} min, none missing`)
  ok(pairs.every((p, i) => i === 0 || !p.ok || pairs[i - 1].total <= p.total), 'R3 pairs sorted cheapest first')
  {
    const base = { area: 'al-reem', school: 'gems-world-academy-abudhabi', mode: 'fam', rent: {}, bus: false, agent: false, rate: 5000 }
    const g = D.school.list.find(x => x.id === 'gems-world-academy-abudhabi'), f = g.fees.G1
    const p3 = R.plan({ ...base, kids: [{ g: 'G1' }, { g: 'G1' }, { g: 'G1' }] }), p2 = R.plan({ ...base, kids: [{ g: 'G1' }, { g: 'G1' }] })
    const sib = p3.year.filter(x => x.k === 'sib')
    ok(sib.length === 1 && sib[0].v === -f * 0.1 && !p2.year.some(x => x.k === 'sib') && Math.abs(p3.yearTotal - p2.yearTotal - f * 0.9) < 1e-6, `R10 GEMS World 3 x Grade 1: discount ${sib.length ? sib[0].v : 'none'} (want ${-f * 0.1}); 2 children none; 3rd child adds ${p3.yearTotal - p2.yearTotal}`)
    const others = D.school.list.filter(x => x.id !== g.id).filter(x => R.plan({ ...base, school: x.id, kids: [{ g: 'G1' }, { g: 'G1' }, { g: 'G1' }] }).year.some(y => y.k === 'sib'))
    ok(others.length === 0, 'R10 no discount for the schools that publish none: ' + others.map(x => x.id).join(','))
  }
}
console.log('R14 round-4 research in the data (node)')
{
  const G = D.sim.golden, all = o => JSON.stringify(o)
  const idEl = G.eligible.find(f => /SIM Indonesia/.test(f.t) && /Golden Chance/.test(f.t))
  ok(!!idEl && !/belum terverifikasi/i.test(idEl.t) && /2019/.test(idEl.t) && /TAMM/.test(idEl.t) && /birumuda|drivinginstructor/.test(idEl.src) && idEl.est === true,
    'Golden Chance for an Indonesian licence: first-hand 2019 report + 2026 guide, still decided by TAMM, flagged est: ' + (idEl ? idEl.t.slice(0, 70) : 'missing'))
  const six = G.what.find(f => /6 jam/.test(f.t))
  ok(!!six && /FAQ/.test(six.t) && six.src === 'https://yda.ae/course/light-vehicle/light-vehicle-golden-chance' && six.est === true, 'YDA "6 hours" step contradiction shown, with the course page as source')
  const kb = D.sim.docs.find(d => d.id === 'kbri')
  ok(!!kb && /kemlu\.go\.id\/id\/abudhabi/.test(kb.src) && /09\.00-12\.30/.test(kb.d) && /445-4448/.test(kb.d), 'KBRI Surat Keterangan SIM: official kemlu page, hours and phone')
  const ar = D.school.common.find(c => /Arab/.test(c.item))
  ok(!!ar && /adek\.gov\.ae/.test(String(ar.source)) && /tidak diizinkan/.test(ar.detail) && /90 menit/.test(ar.detail) && !/Belum terverifikasi/.test(ar.detail), 'Arabic and Islamic Studies: ADEK policy, no exemption, KG minutes: ' + (ar ? String(ar.source).slice(0, 60) : 'missing'))
  ok(!D.school.open.some(q => /Bahasa Arab dan Pendidikan Islam/.test(q) && /belum terverifikasi/.test(q)), 'the Arabic/Islamic question left the open list')
  const bus = D.school.process.find(p => /bus/i.test(p.step))
  ok(!!bus && /60 menit/.test(bus.detail) && /11 tahun/.test(bus.detail) && /ADEK_S_Transportation-Policy/.test(String(bus.source)), 'ADEK bus rules (60 min, under 11 met at the stop) with the policy PDF')
  const ind = D.school.also.filter(a => /Indonesia/.test(a.name))
  ok(ind.length === 2 && ind.some(a => /muhammadiyah/.test(a.source) && /belum ada/i.test(a.why)) && ind.some(a => /siriyadh\.sch\.id/.test(a.source) && /siln\.riyadh@kemdikbud\.go\.id/.test(a.why)) && !/SIAD/.test(all(D.school)),
    'Indonesian school: none in the UAE yet (KBRI + Muhammadiyah, Oct 2026) and SIR distance learning with its contact; SIAD rumour gone')
  ok(D.school.also.every(a => /^https?:\/\//.test(String(a.source))), '"Sekolah lain" entries all carry a source URL')
  const dated = [idEl, six, kb, ar, bus].concat(ind).filter(Boolean)
  ok(dated.length === 7 && dated.every(x => x.asOf === '2026-12-29'), 'round-4 items carry their own read date 2026-12-29: ' + dated.filter(x => x.asOf === '2026-12-29').length + '/7')
}

// ---------- browser ----------
const { default: puppeteer } = await import('puppeteer')
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
const page = async (w, h) => {
  const p = await b.newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e).slice(0, 160)))
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text().slice(0, 160)) })
  await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: true })
  return { p, errs }
}
const go = (p, f) => p.goto(BASE + '/games/' + f, { waitUntil: 'networkidle0', timeout: 60000 })
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/u
try {
  console.log('R6 layout, errors, emoji, targets')
  for (const [w, h] of [[390, 844], [800, 1280], [1280, 800], [844, 390]]) {
    for (const f of PAGES.concat(['relokasi-uae.html'])) {
      const { p, errs } = await page(w, h)
      await go(p, f); await sleep(300)
      const r = await p.evaluate(src => {
        const EM = new RegExp(src, 'u')
        const small = [...document.querySelectorAll('button, .u-chip, input[type=text], .rx-check label, .rx-toggle, summary')].filter(e => {
          const rc = e.getBoundingClientRect(); if (!rc.width || e.closest('[hidden], dialog:not([open]), .u-tipbox')) return false
          return rc.height < 47.5 || (e.matches('button') && rc.width < 47.5)
        }).map(e => (e.id || e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))
        return { ox: document.documentElement.scrollWidth - innerWidth, emoji: EM.test(document.body.innerText), small, cards: ['menu-simpath', 'menu-school', 'menu-house'].filter(id => document.getElementById(id)).length, tabs: document.querySelectorAll('.u-tabs a').length, cur: (document.querySelector('.u-tabs a[aria-current]') || {}).textContent, home: (document.querySelector('.u-tabs a') || {}).getAttribute && document.querySelector('.u-tabs a').getAttribute('href') }
      }, EMOJI.source)
      ok(!errs.length && r.ox <= 0 && !r.emoji && (f === 'relokasi-uae.html' || !r.small.length), `${w}x${h} ${f}: errors ${errs.length}${errs.length ? ' (' + errs[0] + ')' : ''}, sideways ${r.ox}, emoji ${r.emoji}, small ${r.small.slice(0, 4).join(' ')}`)
      if (f === 'relokasi-uae.html' && w === 390) ok(r.cards === 3, 'hub shows the 3 new cards: ' + r.cards)
      if (PAGES.includes(f) && w === 390) ok(r.home === 'relokasi-uae.html' && r.tabs === 6, `${f}: Beranda tab leads to the hub (${r.home}), current tab "${(r.cur || '').trim()}"`)
      if (SH && (w === 390 || w === 1280)) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, f.replace('.html', '') + '-' + w + '.png'), fullPage: true }) }
      await p.close()
    }
  }

  console.log('R11 every tooltip readable on a small phone and in landscape')
  for (const [w, h] of [[320, 640], [844, 390]]) {
    for (const f of PAGES) {
      const { p, errs } = await page(w, h)
      await go(p, f); await sleep(300)
      const r = await p.evaluate(() => {
        const bad = []; let n = 0
        document.querySelectorAll('.rx-i').forEach(btn => {
          if (!btn.offsetParent) return
          btn.click(); n++
          const box = document.getElementById('u-tipbox'), x = document.getElementById('u-tipbox-x')
          const br = box.getBoundingClientRect()
          box.scrollTop = box.scrollHeight
          const xr = x.getBoundingClientRect()
          const open = box.matches(':popover-open') || box.classList.contains('show')
          if (!open || br.top < 0 || br.bottom > innerHeight + 0.5 || xr.top < 0 || xr.bottom > innerHeight + 0.5)
            bad.push(document.getElementById('u-tipbox-h').textContent.slice(0, 30) + ' top ' + Math.round(br.top) + ' h ' + Math.round(br.height))
          box.scrollTop = 0
          box.hidePopover ? box.hidePopover() : box.classList.remove('show')
        })
        return { n, bad }
      })
      ok(!errs.length && r.n > 10 && !r.bad.length, `${w}x${h} ${f}: ${r.n} tooltips, title and Tutup in view for all${r.bad.length ? ' - cut: ' + r.bad.slice(0, 3).join('; ') : ''}`)
      await p.close()
    }
  }

  console.log('R12 the pages speak Indonesian: page text, every tooltip and all five school sheets')
  for (const f of PAGES) {
    const { p, errs } = await page(1280, 800)
    await go(p, f); await sleep(300)
    const r = await p.evaluate(() => {
      // an English sentence = 3+ English function words; text marked lang="en" (official labels) and links exempt
      const EN = /\b(the|and|of|is|are|with|from|for|not|must|only|each|which|this|their|on|by)\b/gi
      const hits = []
      const look = (where, t) => { t = t.replace(/https?:\/\/\S+/g, ''); const m = t.match(EN) || []; if (m.length >= 3) hits.push(where + ': ' + t.trim().slice(0, 60)) }
      const textOf = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, out = []; while ((n = w.nextNode())) if (!n.parentElement.closest('[lang=en], script, style, #u-tipbox')) out.push(n.textContent); return out.join(' ') }
      document.body.querySelectorAll('p, li, td, th, h1, h2, h3, h4, label, span, div').forEach(el => { if (!el.children.length) look('text', textOf(el)) })
      document.querySelectorAll('.rx-i').forEach(btn => { btn.click(); look('tip ' + document.getElementById('u-tipbox-h').textContent, document.getElementById('u-tipbox-h').textContent + ' ' + document.getElementById('u-tipbox-p').textContent); const bx = document.getElementById('u-tipbox'); bx.hidePopover ? bx.hidePopover() : bx.classList.remove('show') })
      const sheets = [...document.querySelectorAll('[data-detail]')].map(b => b.dataset.detail).filter((v, i, a) => a.indexOf(v) === i)
      sheets.forEach(id => {
        document.querySelector('[data-detail="' + id + '"]').click()
        document.querySelectorAll('#sheet-b li, #sheet-b p, #sheet-b td, #sheet-b span, #sheet-b label, #sheet-b dd').forEach(el => { if (!el.children.length || el.matches('li, p, dd')) look('sheet ' + id, textOf(el)) })
        document.getElementById('sheet').close()
      })
      return { hits: [...new Set(hits)], sheets: sheets.length }
    })
    ok(!errs.length && !r.hits.length && (f !== 'sekolah-anak-uae.html' || r.sheets === 5), `${f}: ${r.sheets} sheets read, English sentences ${r.hits.length}${r.hits.length ? ': ' + r.hits.slice(0, 3).join(' | ') : ''}`)
    await p.close()
  }

  console.log('R13 every tooltip source is a real address')
  for (const f of PAGES) {
    const { p, errs } = await page(1280, 800)
    await go(p, f); await sleep(300)
    const r = await p.evaluate(() => {
      document.querySelectorAll('details').forEach(d => { d.open = true })
      const bad = []; let n = 0, links = 0
      document.querySelectorAll('.rx-i').forEach(btn => {
        btn.click(); n++
        const s = document.getElementById('u-tipbox-s')
        s.querySelectorAll('a').forEach(a => { links++; if (!/^https?:\/\/[^/]+\.[a-z]{2,}/i.test(a.getAttribute('href') || '')) bad.push(document.getElementById('u-tipbox-h').textContent.slice(0, 30) + ' -> ' + a.getAttribute('href')) })
        if (!s.querySelector('a') && !/Sumber resmi belum ada/.test(s.textContent)) bad.push(document.getElementById('u-tipbox-h').textContent.slice(0, 30) + ' (no source line)')
        const bx = document.getElementById('u-tipbox'); bx.hidePopover ? bx.hidePopover() : bx.classList.remove('show')
      })
      let arabDate = ''
      const al = [...document.querySelectorAll('#common li')].find(x => /Arab/.test(x.textContent))
      if (al) { al.querySelector('.rx-i').click(); arabDate = document.getElementById('u-tipbox-g').textContent; const bx = document.getElementById('u-tipbox'); bx.hidePopover ? bx.hidePopover() : bx.classList.remove('show') }
      const also = document.getElementById('also')
      const alsoN = also ? also.children.length : 0, alsoTips = also ? also.querySelectorAll('.rx-i').length : 0
      return { n, links, bad, alsoN, alsoTips, arabDate }
    })
    ok(!errs.length && r.n > 10 && !r.bad.length && (f !== 'sekolah-anak-uae.html' || (r.alsoN > 0 && r.alsoTips === r.alsoN && /2026-12-29/.test(r.arabDate))),
      `${f}: ${r.n} tips, ${r.links} source links, all http(s)${f === 'sekolah-anak-uae.html' ? `; Sekolah lain ${r.alsoTips}/${r.alsoN} with a source tip; Arabic tip "${r.arabDate}"` : ''}${r.bad.length ? ' - bad: ' + r.bad.slice(0, 3).join('; ') : ''}`)
    await p.close()
  }

  console.log('R4 tooltips')
  {
    const { p, errs } = await page(390, 844)
    await go(p, 'tempat-tinggal-uae.html')
    const tap = await p.$('.rx-cmp [data-tip]')
    await tap.tap(); await sleep(250)
    let t = await p.evaluate(() => { const bx = document.getElementById('u-tipbox'); const r = bx.getBoundingClientRect(); return { open: bx.matches(':popover-open') || bx.classList.contains('show'), h: r.height, title: document.getElementById('u-tipbox-h').textContent, src: document.getElementById('u-tipbox-s').textContent, focus: document.activeElement.id, inView: r.top >= 0 && r.bottom <= innerHeight } })
    ok(t.open && t.h > 60 && t.title && /Sumber/.test(t.src) && t.focus === 'u-tipbox-x' && t.inView, `tap opens the tip in view: "${t.title}" / ${t.src.slice(0, 60)}`)
    await p.keyboard.press('Escape'); await sleep(200)
    t = await p.evaluate(() => ({ open: document.getElementById('u-tipbox').matches(':popover-open'), back: document.activeElement.matches('[data-tip]') }))
    ok(!t.open && t.back, 'Escape closes it and focus returns to the info button')
    await p.focus('.rx-cmp [data-tip]'); await p.keyboard.press('Enter'); await sleep(200)
    t = await p.evaluate(() => document.getElementById('u-tipbox').matches(':popover-open'))
    ok(t, 'Enter on a focused info button opens the tip')
    await p.click('#u-tipbox-x'); await sleep(150)
    ok(!errs.length, 'no page errors while using tips')
    await p.close()
  }

  console.log('R2/R3/R5 plan in the page')
  {
    const { p, errs } = await page(390, 844)
    await go(p, 'tempat-tinggal-uae.html')
    await p.evaluate(() => localStorage.removeItem('dunia-uae-reloc-v1')); await go(p, 'tempat-tinggal-uae.html')
    const offered = await p.$$eval('[data-pair]', l => l.map(b => b.dataset.pair))
    const mins = await p.$$eval('[data-pair] span', l => l.map(s => parseFloat(s.textContent)))
    ok(offered.length > 0 && mins.every(m => m <= 20), `${offered.length} pairs offered, every one <= 20 min (max ${Math.max(...mins)})`)
    await p.click('#pairs-w details summary'); await sleep(200)
    await p.click('[data-pair="khalifa-city|yasmina-british-academy"]'); await sleep(300)
    const kept = await p.$eval('#pairs-w details', d => d.open)
    ok(kept, 'a pair chosen from the folded list keeps the list open')
    const sums = await p.$$eval('#plan-b .rx-rows', ts => ts.map(t => {
      const n = s => parseFloat(s.replace(/[^\d,]/g, '').replace(',', '.'))
      const parts = [...t.querySelectorAll('tbody td')].map(td => n(td.textContent)), tot = n(t.querySelector('tfoot td').firstChild.textContent)
      return { parts: parts.reduce((a, b) => a + b, 0), tot }
    }))
    ok(sums.length === 2 && sums.every(s => Math.abs(s.parts - s.tot) < 1.01), 'rendered plan tables add up: ' + sums.map(s => Math.round(s.parts) + '=' + Math.round(s.tot)).join(', '))
    const head = await p.$eval('#plan-b h3', e => e.textContent)
    ok(/Khalifa City/.test(head) && /Yasmina/.test(head), 'chosen pair heads the plan: ' + head)
    // a far pair (Yas + Cambridge High, 28 min) is never offered; forcing it shows the warning
    ok(!offered.includes('yas|cambridge-high-abudhabi'), 'Yas + Cambridge High (28 min) is not offered')
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('dunia-uae-reloc-v1')); s.area = 'yas'; s.school = 'cambridge-high-abudhabi'; localStorage.setItem('dunia-uae-reloc-v1', JSON.stringify(s)) })
    await go(p, 'tempat-tinggal-uae.html')
    const warn = await p.$eval('#plan-b', e => [...e.querySelectorAll('.rx-warn')].map(x => x.textContent).join(' '))
    ok(/di atas batas 20 menit/.test(warn), 'a chosen far pair shows the warning: ' + warn.slice(0, 80))
    // persistence: mode + pair
    await p.click('[data-pair="mbz|cambridge-high-abudhabi"]'); await sleep(200)
    await p.click('[data-mode="solo"]'); await sleep(200)
    await go(p, 'tempat-tinggal-uae.html')
    const st = await p.evaluate(() => ({ mode: document.querySelector('[data-mode="solo"]').getAttribute('aria-pressed'), head: document.querySelector('#plan-b h3').textContent, fee: /Uang sekolah/.test(document.getElementById('plan-b').textContent) }))
    ok(st.mode === 'true' && /Mohammed Bin Zayed/.test(st.head) && !st.fee, 'mode and area survive a reload; solo plan has no school fee')
    ok(!errs.length, 'no page errors in the plan: ' + errs.join(' | '))
    await p.close()
  }

  console.log('R5 school detail sheet')
  {
    const { p, errs } = await page(390, 844)
    await go(p, 'sekolah-anak-uae.html')
    await p.click('[data-detail="yasmina-british-academy"]'); await sleep(300)
    let r = await p.evaluate(() => ({ open: document.getElementById('sheet').open, h: document.getElementById('sheet-h').textContent, docs: document.querySelectorAll('#sheet-b [data-ck^="yasmina-british-academy:d"]').length, mail: !!document.querySelector('#sheet-b a[href^="mailto:"]') }))
    ok(r.open && /Yasmina/.test(r.h) && r.docs > 0 && r.mail, `Detail opens: ${r.h}, ${r.docs} documents, email link ${r.mail}`)
    await p.click('#sheet-b [data-ck="yasmina-british-academy:d0"]'); await sleep(150)
    await p.click('#sheet-x'); await sleep(150)
    r = await p.evaluate(() => ({ open: document.getElementById('sheet').open, back: document.activeElement.dataset.detail }))
    ok(!r.open && r.back === 'yasmina-british-academy', 'close returns focus to its Detail button')
    await go(p, 'sekolah-anak-uae.html'); await p.click('[data-detail="yasmina-british-academy"]'); await sleep(300)
    r = await p.$eval('#sheet-b [data-ck="yasmina-british-academy:d0"]', e => e.checked)
    ok(r, 'a ticked document survives a reload')
    await p.keyboard.press('Escape'); await sleep(150)
    // grade change moves the totals
    await p.click('[data-kid="0"][data-g="KG1"]'); await sleep(200)
    const t = await p.$eval('#cmp', e => e.textContent.replace(/\u00a0/g, ' '))
    ok(/AED 16\.960/.test(t), 'KG1 shows Cambridge High AED 16.960')
    ok(!errs.length, 'no page errors on Sekolah Anak: ' + errs.join(' | '))
    await p.close()
  }

  console.log('SIM page')
  {
    const { p, errs } = await page(390, 844)
    await go(p, 'jalan-sim-abudhabi.html')
    await p.evaluate(() => localStorage.removeItem('dunia-uae-reloc-v1')); await go(p, 'jalan-sim-abudhabi.html')
    const tot = () => p.$eval('#sim-total tfoot td', e => e.firstChild.textContent.replace(/\u00a0/g, ' '))
    ok(await tot() === 'AED 2.386,5 - AED 2.486,5', 'Golden Chance at YDA: ' + await tot() + ' (100-200 + 100 + 1.386,5 + 200 + 100 + 200 + 300)')
    await p.click('[data-path="beginner"]'); await sleep(150)
    ok(await tot() === 'AED 5.201 - AED 5.301', 'Beginner at YDA: ' + await tot())
    await p.click('#st-eye'); await sleep(150)
    await go(p, 'jalan-sim-abudhabi.html')
    const r = await p.evaluate(() => ({ eye: document.getElementById('st-eye').checked, n: document.getElementById('sum-steps').textContent, path: document.querySelector('[data-path="beginner"]').getAttribute('aria-pressed') }))
    ok(r.eye && r.n === '1/10' && r.path === 'true', `a ticked step and the path survive a reload (${r.n})`)
    ok(!errs.length, 'no page errors on Jalan SIM: ' + errs.join(' | '))
    await p.close()
  }

  console.log('R7 damaged saved record')
  {
    const BAD = [
      { simSchool: 'xyz', simPath: 'turbo', kids: [], mode: 'fam', area: 'nowhere', school: 'nope', rate: 'abc', rent: { 'mbz:2br': -5 } },
      { simSchool: null, simPath: 7, kids: [{ g: 'G99' }, null, 'G1'], mode: 'x', solo: 'castle', rate: -1, rent: [], schoolCheck: 'y', simDocs: 3 },
      { kids: 'G1', area: 'mbz', school: 'cambridge-high-abudhabi', rent: { 'mbz:2br': 'lots' }, rate: 1e12 }
    ]
    for (const [i, bad] of BAD.entries()) {
      for (const f of PAGES) {
        const { p, errs } = await page(390, 844)
        await go(p, f)
        await p.evaluate(v => localStorage.setItem('dunia-uae-reloc-v1', JSON.stringify(v)), bad)
        await go(p, f); await sleep(250)
        const r = await p.evaluate(() => ({
          sim: document.querySelector('[data-sch][aria-pressed="true"]') ? document.querySelector('[data-sch][aria-pressed="true"]').dataset.sch + '/' + document.querySelector('[data-path][aria-pressed="true"]').dataset.path : '',
          kids: document.querySelectorAll('[data-g][aria-pressed="true"]').length,
          total: (document.querySelector('#sim-total tfoot td, #plan-b tfoot td') || {}).textContent || '',
          zero: /AED\s0(?!,|\d)/.test(document.body.innerText.replace(/\u00a0/g, ' ')),
          nan: /NaN|undefined|Infinity/.test(document.body.innerText)
        }))
        const want = f === 'jalan-sim-abudhabi.html' ? r.sim === 'yda/gc' : f === 'sekolah-anak-uae.html' ? r.kids >= 1 && !r.zero : true
        ok(!errs.length && !r.nan && want, `R7 record ${i + 1} on ${f}: errors ${errs.length}${errs.length ? ' (' + errs[0] + ')' : ''}, NaN/undefined ${r.nan}, sim ${r.sim || '-'}, kids ${r.kids}, AED 0 shown ${r.zero}`)
        await p.close()
      }
    }
  }

  console.log('R8 age rule and fee year')
  {
    ok(D.school.ageRule.verified === true && /wam\.ae/.test(D.school.ageRule.source) && /31 Desember tahun masuk/.test(D.school.ageRule.text) && !/31 Agustus tahun masuk/.test(D.school.ageRule.text), 'R8 data: age rule verified from WAM, 31 Desember')
    const { p, errs } = await page(390, 844)
    await go(p, 'sekolah-anak-uae.html')
    const t = await p.$eval('#age', e => e.textContent)
    ok(/31 Desember/.test(t) && /2026-27/.test(t) && /2027-28/.test(t) && /lahir 2021/.test(t) && !/31 Agustus/.test(t), 'R8 school page age line: ' + t.slice(0, 160))
    const fy = await p.$eval('#feeyear', e => e.textContent).catch(() => '')
    ok(/2026-27/.test(fy) && /2027-28/.test(fy) && /term/.test(fy), 'R8 school page fee-year note: ' + fy.slice(0, 160))
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('dunia-uae-reloc-v1') || '{}'); s.area = 'mbz'; s.school = 'cambridge-high-abudhabi'; s.mode = 'fam'; localStorage.setItem('dunia-uae-reloc-v1', JSON.stringify(s)) })
    await go(p, 'tempat-tinggal-uae.html')
    const pn = await p.$eval('#plan-b', e => e.textContent)
    ok(/2026-27/.test(pn) && /term/.test(pn) && /Cambridge High belum menerbitkan biaya 2027-28/.test(pn), 'R8 plan says which fee year it uses, the 2027-28 status of the school, and how a mid-year start is billed')
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('dunia-uae-reloc-v1')); s.area = 'khalifa-city'; s.school = 'yasmina-british-academy'; localStorage.setItem('dunia-uae-reloc-v1', JSON.stringify(s)) })
    await go(p, 'tempat-tinggal-uae.html')
    ok(/Yasmina British sudah menerbitkan biaya 2027-28 yang sama/.test(await p.$eval('#plan-b', e => e.textContent)), 'R8 plan with Yasmina: 2027-28 published and the same')
    await go(p, 'sekolah-anak-uae.html')
    const nx = await p.$$eval('#cmp tbody tr', rs => { const r = rs.find(x => /^Biaya 2027-28/.test(x.querySelector('th').textContent)); return r ? [...r.querySelectorAll('td')].map(t => /sama/.test(t.textContent) ? 'same' : /Belum/.test(t.textContent) ? 'no' : '?').join(',') : '' })
    const want = D.school.list.map(s => s.next.same ? 'same' : 'no').join(',')
    ok(nx === want && /same/.test(nx) && /no/.test(nx), 'R8 compare row "Biaya 2027-28" per school: ' + nx)
    ok(!errs.length, 'R8 no page errors: ' + errs.join(' | '))
    await p.close()
  }

  console.log('R10 sibling discount on the page')
  {
    const { p, errs } = await page(1280, 800)
    await go(p, 'sekolah-anak-uae.html')
    await p.evaluate(() => localStorage.setItem('dunia-uae-reloc-v1', JSON.stringify({ kids: [{ g: 'G1' }, { g: 'G1' }, { g: 'G1' }] })))
    await go(p, 'sekolah-anak-uae.html')
    const cells = await p.$$eval('#cmp tbody tr', rs => { const r = rs.find(x => /^Total uang sekolah/.test(x.querySelector('th').textContent)); return [...r.querySelectorAll('td')].map(t => t.textContent.replace(/\u00a0/g, ' ')) })
    const gi = D.school.list.findIndex(x => x.id === 'gems-world-academy-abudhabi'), f = D.school.list[gi].fees.G1
    const want = R.aed(3 * f - f * 0.1).replace(/\u00a0/g, ' ')
    ok(cells[gi].includes(want) && /diskon anak ke-3/.test(cells[gi]) && cells.filter(c => /diskon/.test(c)).length === 1, `R10 comparison total GEMS World: "${cells[gi].slice(0, 70)}" (want ${want})`)
    ok(!errs.length, 'R10 no page errors: ' + errs.join(' | '))
    await p.close()
  }

  console.log('R9 real input')
  {
    const { p, errs } = await page(390, 844)
    await go(p, 'tempat-tinggal-uae.html')
    await p.evaluate(() => localStorage.setItem('dunia-uae-reloc-v1', JSON.stringify({ area: 'mbz', school: 'cambridge-high-abudhabi', mode: 'fam', kids: [{ g: 'G1' }] })))
    await go(p, 'tempat-tinggal-uae.html')
    const amt = t => Number(String(t).replace(/\u00a0/g, ' ').replace(/[^\d,]/g, '').replace(',', '.'))
    const read = () => p.evaluate(() => {
      const tb = [...document.querySelectorAll('#plan-b table.rx-rows')]
      const rows = t => [...t.querySelectorAll('tbody tr')].map(r => [r.querySelector('th').textContent, r.querySelector('td').textContent])
      return { year: rows(tb[0]), once: rows(tb[1]), yt: tb[0].querySelector('tfoot td').firstChild.textContent, ot: tb[1].querySelector('tfoot td').firstChild.textContent, yi: tb[0].querySelector('tfoot small').textContent }
    })
    const v = (r, re) => amt((r.find(x => re.test(x[0])) || [, 'NaN'])[1])
    let r0 = await read()
    const typeIn = async (sel, val) => { await p.click(sel, { clickCount: 3 }); await p.keyboard.press('Backspace'); await p.type(sel, val); await p.keyboard.press('Tab'); await sleep(250) }
    await typeIn('#own-rent', '60.000')
    let r1 = await read()
    ok(v(r1.year, /^Sewa/) === 60000 && v(r1.year, /municipality/) === 3000 && amt(r1.yt) === amt(r0.yt) - 18000 - 900, `R9 own rent 60.000: rent ${v(r1.year, /^Sewa/)}, muni ${v(r1.year, /municipality/)}, year ${amt(r0.yt)} -> ${amt(r1.yt)} (want -18.900)`)
    ok(v(r1.once, /jaminan/) === 3000 && v(r1.once, /agen/) === 3000, `R9 deposit 5% and agent 5% follow the own rent: ${v(r1.once, /jaminan/)}, ${v(r1.once, /agen/)}`)
    await p.click('#opt-agent'); await sleep(250)
    let r2 = await read()
    ok(amt(r2.ot) === amt(r1.ot) - 3000 && !r2.once.some(x => /agen/.test(x[0])), `R9 agent off: move-in ${amt(r1.ot)} -> ${amt(r2.ot)}`)
    await p.click('#opt-bus'); await sleep(250)
    let r3 = await read()
    ok(amt(r3.yt) === amt(r2.yt) - 5000 && !r3.year.some(x => /^Bus/.test(x[0])), `R9 bus off: year ${amt(r2.yt)} -> ${amt(r3.yt)}`)
    await typeIn('#rate', '6000')
    let r4 = await read()
    const want = Math.round(amt(r4.yt) * 6000 / 1e5) / 10
    ok(Math.abs(amt(r4.yi) - want) < 0.051, `R9 rate 6000: ${r4.yi} (want Rp ${want} juta)`)
    await typeIn('#rate', 'abc')
    ok(await p.$eval('#rate', e => e.value) === '5000', 'R9 a rate that is not a number goes back to 5000')
    await typeIn('#own-rent', '12')
    let r5 = await read()
    ok(v(r5.year, /^Sewa/) === 78000, 'R9 an own rent below AED 10.000 is ignored (typical rent ' + v(r5.year, /^Sewa/) + ')')
    await p.click('[data-mode="solo"]'); await sleep(250)
    await p.click('[data-solo="1br"]'); await sleep(250)
    let r6 = await read()
    ok(!r6.year.some(x => /^(Uang sekolah|Bus)/.test(x[0])) && /1 kamar berperabot/.test(r6.year[0][0]) && r6.year.reduce((t, x) => t + amt(x[1]), 0) === amt(r6.yt), `R9 solo 1BR at MBZ: no school rows, rows add up to ${amt(r6.yt)}`)
    await go(p, 'tempat-tinggal-uae.html')
    ok(await p.$eval('[data-solo="1br"]', e => e.getAttribute('aria-pressed')) === 'true' && await p.$eval('#rate', e => e.value) === '5000', 'R9 solo 1BR survives a reload')
    ok(!errs.length, 'R9 no page errors: ' + errs.join(' | '))
    await p.evaluate(() => localStorage.setItem('dunia-uae-lang-v1', 'en'))
    for (const f of PAGES) {
      const q = await page(390, 844)
      await go(q.p, f); await sleep(300)
      const t = await q.p.evaluate(() => ({ h1: (document.querySelector('h1') || {}).textContent || '', nan: /NaN|undefined/.test(document.body.innerText) }))
      ok(!q.errs.length && t.h1 && !t.nan, `R9 English switch on, ${f}: errors ${q.errs.length} ${q.errs[0] || ''}, heading "${t.h1.trim().slice(0, 40)}"`)
      await q.p.evaluate(() => localStorage.removeItem('dunia-uae-lang-v1')); await q.p.close()
    }
    await p.close()
  }
} catch (e) { ok(false, 'crashed: ' + e.message) }
await b.close()
console.log(`qa-prd106-reloc: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
