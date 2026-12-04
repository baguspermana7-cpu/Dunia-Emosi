#!/usr/bin/env node
// PRD-59 section 8.27: the menu "Dilarang Dibawa" (what may not be brought into the UAE).
//   B1 loads at 390x844 and 844x390, 0 page errors, text >= 14 px, controls >= 48 px
//   B4 search finds tramadol, rokok, drone, uang; a nonsense word shows the contact line
//   B5 level chips show only their level and the counts add up
//   B6 cash checker: thresholds AED 60,000 per adult (a child's money is added), Rp 100 juta
//   B7 sixth tab + landing card + link from Isi Koper; tabs >= 48 px and labels not cut at 390 px
//   B8 English leaves no Indonesian row text
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd59-ban.mjs
import puppeteer from 'puppeteer'
const ROOT = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '') + '/games/'
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })
async function open (w, h, file = 'larangan-uae.html') {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
  await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
  const r = await p.goto(ROOT + file, { waitUntil: 'load', timeout: 60000 }); await sleep(900)
  return { p, errs, ctx, status: r.status() }
}
const rows = p => p.evaluate(() => [...document.querySelectorAll('#groups .u-kps > li')].filter(e => e.getClientRects().length).map(e => ({ lv: e.dataset.lv, t: e.textContent.replace(/\s+/g, ' ').trim() })))
const find = async (p, q) => { await p.evaluate(q => { const e = document.getElementById('u-find'); e.value = q; e.dispatchEvent(new Event('input', { bubbles: true })) }, q); await sleep(700); return rows(p) }
try {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const { p, errs, ctx, status } = await open(w, h)
    const m = await p.evaluate(() => {
      const vis = e => e.getClientRects().length > 0
      const small = [...document.querySelectorAll('main *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim().length > 1) && parseFloat(getComputedStyle(e).fontSize) < 14).map(e => e.textContent.trim().slice(0, 20))
      const tiny = [...document.querySelectorAll('main button, main input, main a[href], main summary, .u-tabs a')].filter(vis).map(e => { const r = e.getBoundingClientRect(); return { n: (e.id || e.textContent.trim().slice(0, 14)), h: Math.round(r.height), w: Math.round(r.width) } }).filter(x => x.h < 48 && x.n !== 'sumber 1' && !/^sumber/.test(x.n))
      return { n: document.querySelectorAll('#groups .u-kps > li').length, small, tiny, side: document.documentElement.scrollWidth > innerWidth + 1, h1: (document.querySelector('h1') || {}).textContent }
    })
    ok(status === 200 && m.n >= 35 && m.small.length === 0 && m.tiny.length === 0 && !m.side && errs.length === 0, `B1 ${w}x${h}: status ${status}, ${m.n} rows, text under 14 px ${m.small.length} ${m.small.slice(0, 2).join('|')}, controls under 48 px ${m.tiny.length} ${JSON.stringify(m.tiny.slice(0, 3))}, sideways scroll ${m.side}, errors ${errs.length} ${errs[0] || ''}`)
    await ctx.close()
  }
  {
    const { p, errs, ctx } = await open(390, 844)
    const all = await rows(p)
    const hits = {}; for (const q of ['tramadol', 'rokok', 'drone', 'uang']) hits[q] = (await find(p, q)).filter(r => r.t.toLowerCase().includes(q)).length
    const none = await find(p, 'zzqxw'); const msg = await p.evaluate(() => { const e = document.getElementById('bn-none'); return e && e.getClientRects().length ? e.textContent.trim() : '' })
    await find(p, ''); const back = (await rows(p)).length
    ok(Object.values(hits).every(n => n >= 1) && none.length === 0 && /800 111 11/.test(msg) && back === all.length, `B4 search hits ${JSON.stringify(hits)}; nonsense word shows ${none.length} rows and "${msg.slice(0, 70)}"; cleared shows ${back} of ${all.length}`)
    // B5
    const chips = await p.evaluate(() => [...document.querySelectorAll('[data-lv-f]')].map(e => ({ id: e.dataset.lvF, n: +(e.querySelector('.u-chip-n') || {}).textContent, h: Math.round(e.getBoundingClientRect().height) })))
    const per = {}
    for (const c of chips.filter(c => c.id !== 'all')) { await p.evaluate(id => document.querySelector('[data-lv-f="' + id + '"]').click(), c.id); await sleep(250); const r = await rows(p); per[c.id] = { n: r.length, foreign: r.filter(x => x.lv !== c.id).length } }
    await p.evaluate(() => document.querySelector('[data-lv-f="all"]').click()); await sleep(250)
    const sum = chips.filter(c => c.id !== 'all').reduce((a, c) => a + c.n, 0)
    ok(chips.length === 5 && sum === all.length && chips.find(c => c.id === 'all').n === all.length && chips.every(c => c.h >= 48) && Object.entries(per).every(([id, v]) => v.foreign === 0 && v.n === chips.find(c => c.id === id).n), `B5 chips ${chips.map(c => c.id + ' ' + c.n).join(', ')}; shown per chip ${JSON.stringify(per)}; sum ${sum} of ${all.length}`)
    // B6
    const cash = async (a, k, i) => p.evaluate((a, k, i) => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })) }; set('cash-adult', a); set('cash-kid', k); set('cash-idr', i); return { uae: document.getElementById('cash-uae').textContent.trim(), id: document.getElementById('cash-id').textContent.trim() } }, a, k, i)
    const c0 = await cash('', '', ''), c1 = await cash('59999', '', '99999999'), c2 = await cash('60.001', '', '100.000.000'), c3 = await cash('40000', '25000', ''), c4 = await cash('60000', '0', '')
    ok(c0.uae === '' && c0.id === '' && /^Tidak perlu lapor/.test(c1.uae) && /^Tidak perlu lapor/.test(c1.id) && /^Wajib lapor/.test(c2.uae) && /Bea Cukai/.test(c2.id) && /Bank Indonesia/.test(c2.id) && /^Wajib lapor/.test(c3.uae) && /^Tidak perlu lapor/.test(c4.uae) && errs.length === 0, `B6 cash: empty "${c0.uae}"; 59999 "${c1.uae}" / Rp 99.999.999 "${c1.id}"; 60.001 "${c2.uae}" / Rp 100 juta "${c2.id.slice(0, 60)}"; adult 40000 + child 25000 "${c3.uae}"; exactly 60000 "${c4.uae}"; errors ${errs.length}`)
    // tip box carries reason, source, grade
    const tip = await p.evaluate(() => { document.querySelector('#groups [data-tip="tunai"]').click(); const bx = document.getElementById('u-tipbox'); return { p: document.getElementById('u-tipbox-p').textContent, g: document.getElementById('u-tipbox-g').textContent, links: [...bx.querySelectorAll('a[href^="https://"]')].length } })
    ok(/Afseh/.test(tip.p) && /Sumber resmi/.test(tip.g) && /2026-12-05/.test(tip.g) && tip.links >= 1, `B2 the cash row's tip: reason "${tip.p.slice(0, 50)}", grade "${tip.g}", ${tip.links} source links`)
    // B8
    await p.evaluate(() => { const x = document.getElementById('u-tipbox-x'); if (x) x.click(); window.UAEI18N.set('en') }); await sleep(600)
    const en = await rows(p); const left = en.filter(r => /\b(dan|yang|atau|tidak|dilarang|izin|bawa|uang)\b/i.test(r.t)).map(r => r.t.slice(0, 40))
    const h1 = await p.evaluate(() => document.querySelector('h1').textContent.trim())
    ok(left.length === 0 && !/tidak|dibawa/i.test(h1) && en.length === all.length, `B8 English: ${left.length} rows still Indonesian ${left.slice(0, 2).join(' | ')}; heading "${h1}"`)
    await ctx.close()
  }
  { // B7 menu wiring
    const { p, ctx } = await open(390, 844)
    const tabs = await p.evaluate(() => [...document.querySelectorAll('.u-tabs a')].map(e => { const s = e.querySelector('span'), r = e.getBoundingClientRect(); return { t: s.textContent.trim(), h: Math.round(r.height), cut: s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().width > r.width + 0.5, cur: e.getAttribute('aria-current') || '', href: e.getAttribute('href') } }))
    ok(tabs.length === 6 && tabs.every(t => t.h >= 48 && !t.cut) && tabs.filter(t => t.cur === 'page').map(t => t.href).join() === 'larangan-uae.html', `B7 tabs ${tabs.map(t => t.t + ' ' + t.h + (t.cut ? ' CUT' : '') + (t.cur ? '*' : '')).join(' | ')}`)
    await ctx.close()
    const land = await open(390, 844, 'relokasi-uae.html'); const card = await land.p.evaluate(() => { const a = document.getElementById('menu-ban'); return a ? { href: a.getAttribute('href'), t: a.querySelector('h2').textContent.trim(), h: Math.round(a.getBoundingClientRect().height) } : null }); await land.ctx.close()
    const kp = await open(390, 844, 'koper-uae.html'); const link = await kp.p.evaluate(() => { const a = document.querySelector('a[href="larangan-uae.html"]:not(.u-tabs a)'); return a ? { t: a.textContent.trim(), h: Math.round(a.getBoundingClientRect().height) } : null }); await kp.ctx.close()
    ok(card && card.href === 'larangan-uae.html' && card.h >= 48 && link && link.h >= 48, `B7 landing card ${JSON.stringify(card)}; link on Isi Koper ${JSON.stringify(link)}`)
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e && e.stack || e).slice(0, 300)) }
await b.close()
console.log(`qa-prd59-ban: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
