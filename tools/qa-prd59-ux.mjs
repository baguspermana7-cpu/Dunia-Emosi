#!/usr/bin/env node
// PRD-59 section 8.26: the relocation app is easier to move in.
//   U1 every relocation page has the bottom bar: 6 links >= 48 px, exactly one aria-current, a tap opens the right page,
//      the bar never covers the end of the page
//   U2 3 screens down on Koper, Dokumen and Visa the count is visible and equals the page's own count; "Berikutnya" puts
//      the first unfinished shown item inside the screen, also when its group is folded
//   U6 English mode leaves none of the new strings in Indonesian; print hides both bars
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd59-ux.mjs
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '') + '/games/'
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const PAGES = ['relokasi-uae', 'pindah-abudhabi', 'visa-keluarga-uae', 'koper-uae', 'larangan-uae', 'ujian-sim-abudhabi']
const LISTS = { 'koper-uae': ['kp-done', '.u-kp input[type=checkbox]:not(:checked)'], 'pindah-abudhabi': ['sum-done', '.u-step:not([data-status="done"])'], 'visa-keluarga-uae': ['sum-done', '.u-step:not([data-status="done"])'] }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })
try {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    for (const pg of PAGES) {
      const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = []
      p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
      await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
      await p.goto(BASE + pg + '.html', { waitUntil: 'load', timeout: 60000 }); await sleep(900)
      const u1 = await p.evaluate(() => {
        const nav = document.querySelector('nav.u-tabs'); if (!nav) return null
        const as = [...nav.querySelectorAll('a')], r = nav.getBoundingClientRect()
        scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
        const last = document.querySelector('main').getBoundingClientRect()   // not the last child: a folded block clips its own content
        const out = { n: as.length, minH: Math.min(...as.map(a => Math.round(a.getBoundingClientRect().height))), minW: Math.min(...as.map(a => Math.round(a.getBoundingClientRect().width))), cur: as.filter(a => a.getAttribute('aria-current') === 'page').map(a => a.getAttribute('href')), bottom: Math.round(r.bottom), vh: innerHeight, clear: last.bottom <= nav.getBoundingClientRect().top + 1, wide: document.documentElement.scrollWidth > innerWidth + 1 }
        scrollTo(0, 0); return out
      })
      ok(!!u1 && u1.n === 6 && u1.minH >= 48 && u1.minW >= 48 && u1.cur.length === 1 && u1.cur[0] === pg + '.html' && u1.bottom === u1.vh && u1.clear && !u1.wide && errs.length === 0,
        `U1 ${pg} ${w}x${h}: ` + (u1 ? `${u1.n} links, smallest ${u1.minW}x${u1.minH} px, current ${u1.cur.join(',') || 'none'}, bar ends at ${u1.bottom} of ${u1.vh}, page end clear of the bar ${u1.clear}, sideways scroll ${u1.wide}, errors ${errs.length} ${errs[0] || ''}` : 'no bottom bar'))
      if (u1 && LISTS[pg]) {
        const [countId, sel] = LISTS[pg]
        await p.evaluate(h => scrollTo(0, h * 3), h); await sleep(500)
        const before = await p.evaluate((countId) => { const e = document.querySelector('.u-gobar'); if (!e) return null; const r = e.getBoundingClientRect(), t = document.getElementById('u-next-n'); return { vis: r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).visibility !== 'hidden' && !e.hidden, text: t ? t.textContent.trim() : '', own: document.getElementById(countId).textContent.trim() } }, countId)
        let after = null
        if (before && before.vis) {
          // fold every group first: the button must open the one it needs
          await p.evaluate(() => { document.querySelectorAll('.u-kg-head[aria-expanded="true"]').forEach(x => x.click()) }); await sleep(200)
          await p.tap('#u-next-go'); await sleep(1100)
          after = await p.evaluate(sel => { const e = [...document.querySelectorAll(sel)].find(x => x.getBoundingClientRect().height > 0); if (!e) return { none: true }; const row = e.closest('.u-kp, .u-step') || e, r = row.getBoundingClientRect(), nav = document.querySelector('.u-gobar').getBoundingClientRect(), top = document.querySelector('.u-top').getBoundingClientRect(); return { top: Math.round(r.top), inside: r.top >= top.bottom - 1 && r.top < nav.top, marked: row.classList.contains('u-next-mark') } }, sel)
        }
        // the page's own "Langkah berikutnya" card stays in the page flow (a class name clash once pinned it to the bottom)
        const card = await p.evaluate(() => { const e = document.getElementById('next'); return e ? getComputedStyle(e).position : 'none' })
        ok(card === 'none' || card === 'static' || card === 'relative', `U2 ${pg} ${w}x${h}: the page's own next-step card is positioned ${card}`)
        ok(!!before && before.vis && before.text === before.own && before.text.length > 0 && !!after && !after.none && after.inside && after.marked,
          `U2 ${pg} ${w}x${h}: ` + (before ? `3 screens down the count is visible ${before.vis}: "${before.text}" (page says "${before.own}"); after "Berikutnya" the first unfinished item starts at ${after ? after.top : '-'} px, inside the screen ${after ? after.inside : '-'}, marked ${after ? after.marked : '-'}` : 'no "Berikutnya" bar'))
      }
      if (u1 && w === 390) {
        const target = PAGES[(PAGES.indexOf(pg) + 1) % 5]
        await p.evaluate(() => scrollTo(0, 0)); await sleep(100)
        await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.tap(`nav.u-tabs a[href="${target}.html"]`)])
        const at = await p.evaluate(() => location.pathname.split('/').pop())
        ok(at === target + '.html', `U1 ${pg}: a tap on the bar opens ${at} (asked ${target}.html)`)
      }
      await p.close(); await ctx.close()
    }
  }
  { // U3 a tick answers, U5 the first item is on the first screen
    const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
    await p.goto(BASE + 'koper-uae.html', { waitUntil: 'load', timeout: 60000 }); await sleep(900)
    const first = await p.evaluate(() => { const e = document.querySelector('.u-kp input[type=checkbox]'), r = e.getBoundingClientRect(), bar = Math.round(document.querySelector('nav.u-tabs').getBoundingClientRect().top), m = document.getElementById('kg-nav').getBoundingClientRect(); return { top: Math.round(r.top), id: e.dataset.id, text: e.closest('.u-kp').querySelector('label').textContent.trim().slice(0, 18), mapH: Math.round(m.height), bar, bottom: Math.round(r.bottom), wide: document.documentElement.scrollWidth > innerWidth + 1 } })
    ok(first.bottom <= first.bar && !first.wide, `U5 Koper 390x844: the first tick box is at ${first.top} to ${first.bottom} px, the bottom bar starts at ${first.bar}, the group map is ${first.mapH} px high, sideways page scroll ${first.wide}`)
    const st = () => p.evaluate(id => { const u = document.getElementById('kp-undo'), c = document.getElementById('kp-' + id); return { undo: !!u && !u.hidden && u.getBoundingClientRect().height > 0 ? u.textContent.replace(/\s+/g, ' ').trim() : '', checked: c.checked, count: document.getElementById('kp-done').textContent.trim() } }, first.id)
    await p.evaluate(id => document.getElementById('kp-' + id).click(), first.id); await sleep(300)
    const a1 = await st()
    if (a1.undo) { await p.tap('#kp-undo-b'); await sleep(300) }
    const a2 = await st()
    ok(a1.checked && a1.undo.includes(first.text) && a1.undo.includes('1 dari 57') && !a2.checked && a2.count === '0 dari 57' && !a2.undo, `U3 Koper: after a tick the bar says "${a1.undo}"; after "Urungkan" the box is ticked ${a2.checked}, the count is "${a2.count}", the bar is ${a2.undo ? 'still shown' : 'gone'}`)
    const fold = await p.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), g = 'kg-shoes'
      const ids = [...document.querySelectorAll('#' + g + ' input[type=checkbox]')].map(e => e.id)
      for (let i = 0; i < ids.length; i++) { document.getElementById(ids[i]).click(); await wait(80); if (i === ids.length - 2 && document.getElementById(g).classList.contains('u-kg-shut')) return { early: true } }
      await wait(200)
      const shut = document.getElementById(g).classList.contains('u-kg-shut'), head = document.querySelector('#' + g + ' .u-kg-head').textContent.replace(/\s+/g, ' ').trim()
      document.querySelector('#' + g + ' .u-kg-head').click(); await wait(150)
      const reopened = !document.getElementById(g).classList.contains('u-kg-shut')
      return { n: ids.length, shut, head, reopened }
    })
    ok(!fold.early && fold.shut && fold.reopened && errs.length === 0, `U3 Koper: ticking the last of ${fold.n} items folds the group ${fold.shut} ("${fold.head}"), not before the last ${!fold.early}; a tap opens it again ${fold.reopened}; errors ${errs.length} ${errs[0] || ''}`)
    await ctx.close()
  }
  for (const pg of ['pindah-abudhabi', 'visa-keluarga-uae']) { // U4 "Bisa sekarang": steps that can be done today
    const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
    await p.goto(BASE + pg + '.html', { waitUntil: 'load', timeout: 60000 }); await sleep(900)
    const read = () => p.evaluate(() => { const st = [...document.querySelectorAll('.u-step')]; return { n: st.length, wait: st.filter(e => e.querySelector('.u-wait')).length, done: st.filter(e => e.dataset.status === 'done').length } })
    const all = await read(), chip = await p.$('[data-act="filter"][data-v="ready"]')
    let r = null, back = null, h = 0
    if (chip) {
      await p.evaluate(() => document.querySelector('[data-act="filter"][data-v="ready"]').click()); await sleep(300); r = await read()
      h = await p.evaluate(() => Math.round(document.querySelector('[data-act="filter"][data-v="ready"]').getBoundingClientRect().height))
      await p.evaluate(() => document.querySelector('[data-act="filter"][data-v="all"]').click()); await sleep(300); back = await read()
    }
    ok(!!r && r.n > 0 && r.n === all.n - all.wait - all.done && r.wait === 0 && r.done === 0 && back.n === all.n && h >= 44 && errs.length === 0, `U4 ${pg}: ` + (r ? `of ${all.n} steps (${all.wait} waiting, ${all.done} done) "Bisa sekarang" shows ${r.n}, waiting among them ${r.wait}, done ${r.done}; chip ${h} px; "Semua" brings back ${back.n}; errors ${errs.length}` : 'no "Bisa sekarang" chip'))
    await ctx.close()
  }
  { // U6
    const ctx = await b.createBrowserContext(), p = await ctx.newPage()
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
    await p.goto(BASE + 'koper-uae.html', { waitUntil: 'load', timeout: 60000 }); await sleep(900)
    await p.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'EN'); if (e) e.click() }); await sleep(700)
    await p.evaluate(() => scrollTo(0, 2600)); await sleep(500)
    const en = await p.evaluate(() => { const n = document.querySelector('nav.u-tabs'), x = document.querySelector('.u-gobar'); return n && x ? { tabs: [...n.querySelectorAll('a')].map(a => a.textContent.trim()), next: x.textContent.replace(/\s+/g, ' ').trim() } : null })
    await p.emulateMediaType('print')
    const pr = await p.evaluate(() => ['nav.u-tabs', '.u-gobar'].map(s => { const e = document.querySelector(s); return e ? getComputedStyle(e).display : 'missing' }))
    ok(!!en && en.tabs.join('|') === 'Home|Documents|Visa|Suitcase|Banned|Licence' && /Next/.test(en.next) && !/dari|Berikutnya/.test(en.next) && pr.every(d => d === 'none'), `U6 English: tabs ${en ? en.tabs.join('|') : 'none'}; bar "${en ? en.next : ''}"; in print the bars are ${pr.join(', ')}`)
    await ctx.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e && e.stack || e).slice(0, 300)) }
await b.close()
console.log(`qa-prd59-ux: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
