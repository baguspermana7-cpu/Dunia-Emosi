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
    if (Math.abs(y - p.yearTotal) > 1e-6 || Math.abs(o - p.onceTotal) > 1e-6 || p.year.some(x => !(x.v >= 0)) || p.once.some(x => !(x.v >= 0))) bad.push(a.id + '/' + s.id + '/' + mode)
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
} catch (e) { ok(false, 'crashed: ' + e.message) }
await b.close()
console.log(`qa-prd106-reloc: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
