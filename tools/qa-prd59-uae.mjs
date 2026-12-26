#!/usr/bin/env node
// qa-prd59-uae — PRD-59 L1, L3, L5, L6 (docs/prd/PRD-59-orang-tua-abudhabi.md), in a real browser.
// L1 the first page shows "Relocation to UAE", reachable (in first view at 390x844 and 800x1280; by scrolling at 844x390, where the hub menu scrolls) and on top, >= 48 px tall, and it
//    opens the landing page; the landing page's two menus open the two tools and show saved progress.
// L3 marking a step, typing the real cost and a note survive a reload; a downloaded backup restored into an empty
//    profile gives the same state.
// L5 a mock exam uses the format from the data, finishing it saves history, wrong answers land in the redo list.
// L6 all three pages: 0 page errors, no sideways scroll at 390 px, every button >= 44 px, print shows every step.
// Usage: QA_BASE=http://127.0.0.1:8089 [QA_SHOTS=dir] node tools/qa-prd59-uae.mjs
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SH = process.env.QA_SHOTS || ''
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const { default: puppeteer } = await import('puppeteer')
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })
const shot = async (p, n) => { if (SH) { fs.mkdirSync(SH, { recursive: true }); await p.screenshot({ path: path.join(SH, n + '.png'), fullPage: true }) } }
const page = async (w, h, ctx) => {
  const p = await (ctx || b).newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e).slice(0, 160)))
  p.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text().slice(0, 160)) })
  await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: true })
  return { p, errs }
}
const audit = p => p.evaluate(() => {
  const small = [...document.querySelectorAll('button, a, input, textarea, [role="radio"]')].filter(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width && r.height && cs.visibility !== 'hidden' && !e.closest('[hidden]') && !e.closest('.u-dl') && !e.closest('.u-hist') && !e.closest('.u-muted') && r.height < 44 }).map(e => (e.id || e.textContent).trim().slice(0, 20))
  return { ox: document.documentElement.scrollWidth - innerWidth, small }
})
try {
  // ---- L1 home link ----
  for (const [w, h] of [[390, 844], [844, 390], [800, 1280]]) {
    const { p, errs } = await page(w, h)
    await p.evaluateOnNewDocument(() => localStorage.setItem('dunia-emosi-sound', 'off'))
    await p.goto(BASE + '/index.html?nocine=1', { waitUntil: 'load', timeout: 90000 })
    await p.waitForSelector('#home-uae-link', { timeout: 30000 }).catch(() => {})
    await sleep(2500)
    const r = await p.evaluate(() => {
      const a = document.getElementById('home-uae-link'); if (!a) return null
      // the hub menu itself scrolls on a phone held sideways (844x390: "Pilih Game" is already cut), so the law is
      // "reachable": bring it into view the way a finger would, then it must be the thing under the finger
      const first = a.getBoundingClientRect(), wasInView = first.top >= 0 && first.bottom <= innerHeight
      a.scrollIntoView({ block: 'center', behavior: 'instant' })   // html has scroll-behavior: smooth; measure after the scroll, not during it
      const q = a.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)
      return { h: q.height, wasInView, inView: q.top >= 0 && q.bottom <= innerHeight, onTop: !!t && a.contains(t), text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href') }
    })
    ok(r && r.inView && (r.wasInView || w > h) && r.onTop && r.h >= 48 && /Relocation to UAE/.test(r.text), `L1 ${w}x${h}: home link "Relocation to UAE" reachable ${r && r.inView} (in first view ${r && r.wasInView}), on top ${r && r.onTop}, ${r && Math.round(r.h)} px`)
    if (w === 390) {
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.tap('#home-uae-link')])
      ok(/relokasi-uae\.html$/.test(p.url()), `L1: the link opens the landing page (${p.url().split('/').pop()})`)
      for (const [sel, want] of [['#menu-docs', 'pindah-abudhabi.html'], ['#menu-sim', 'ujian-sim-abudhabi.html']]) {
        await p.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' })
        await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.tap(sel)])
        ok(p.url().endsWith(want), `L1: landing ${sel} opens ${want}`)
      }
    }
    ok(!errs.length, `L1 ${w}x${h}: home page errors ${errs.length} ${errs.slice(0, 2).join(' | ')}`)
    await p.close()
  }

  // ---- L3 documents: save, reload, backup, restore ----
  const dl = fs.mkdtempSync(path.join(os.tmpdir(), 'uae-dl-'))
  const ctxA = await b.createBrowserContext()
  const { p, errs } = await page(390, 844, ctxA)
  // a download in a non-default browser context needs that context's id, or it silently goes nowhere
  const cdp = await p.createCDPSession(); await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl, browserContextId: ctxA.id, eventsEnabled: true })
  await p.goto(BASE + '/games/pindah-abudhabi.html', { waitUntil: 'load' })
  const first = await p.evaluate(() => document.querySelector('.u-step').dataset.id)
  await p.tap(`#step-${first} .u-step-head`)
  // L9 an item tick moves todo -> doing; the step stays open (status is never auto-done)
  await p.tap(`#step-${first} input[data-act="item"]`)
  const it = await p.evaluate(id => ({ st: document.getElementById('step-' + id).dataset.status, n: Object.keys(window.__uaeDocs.state().steps[id].bring).length }), first)
  ok(it.st === 'doing' && it.n === 1, `L9: ticking the first item marks the step doing (${it.st}, ${it.n} item)`)
  await p.tap(`#step-${first} [data-act="status"][data-v="done"]`)
  await p.type(`#step-${first} input[data-act="actual"]`, '150000')
  await p.type(`#step-${first} textarea[data-act="note"]`, 'antrean 12')
  await shot(p, 'prd59-docs-390')
  const a1 = await audit(p)
  ok(a1.ox <= 0 && !a1.small.length, `L6 docs 390: sideways ${a1.ox}, small targets ${a1.small.slice(0, 4).join(', ') || 'none'}`)
  await p.reload({ waitUntil: 'load' })
  const s1 = await p.evaluate(id => ({ st: document.getElementById('step-' + id).dataset.status, sum: document.getElementById('sum-actual').textContent, saved: window.__uaeDocs.state().steps[id] }), first)
  ok(s1.st === 'done' && s1.saved.actual === '150000' && s1.saved.note === 'antrean 12' && /150\.000/.test(s1.sum), `L3: after reload step done, real cost and note kept (${JSON.stringify(s1.saved)}, sum ${s1.sum})`)
  const t = await p.evaluate(() => window.__uaeDocs.money())
  ok(t.max > 0 && t.min <= t.max, `L2 page: money to prepare ${Math.round(t.min)}..${Math.round(t.max)} IDR`)
  await p.tap('#btn-backup'); await sleep(1500)
  const file = fs.readdirSync(dl).find(f => f.endsWith('.json'))
  ok(!!file, `L3: backup file downloaded (${file})`)
  // print shows every step body
  await p.emulateMediaType('print')
  const pr = await p.evaluate(() => [...document.querySelectorAll('.u-step-body')].filter(e => getComputedStyle(e).display !== 'none').length + '/' + document.querySelectorAll('.u-step').length)
  const [vis, all] = pr.split('/').map(Number)
  ok(vis === all && all > 0, `L6: print shows every step (${pr})`)
  await p.emulateMediaType('screen')
  ok(!errs.length, `L6 docs: page errors ${errs.length} ${errs.slice(0, 2).join(' | ')}`)
  await ctxA.close()
  if (file) {
    const ctxB = await b.createBrowserContext()
    const { p: q } = await page(390, 844, ctxB)
    await q.goto(BASE + '/games/pindah-abudhabi.html', { waitUntil: 'load' })
    const before = await q.evaluate(id => document.getElementById('step-' + id).dataset.status, first)
    const input = await q.$('#file-restore'); await input.uploadFile(path.join(dl, file)); await sleep(800)
    const after = await q.evaluate(id => ({ st: document.getElementById('step-' + id).dataset.status, s: window.__uaeDocs.state().steps[id] }), first)
    ok(before === 'todo' && after.st === 'done' && after.s.note === 'antrean 12', `L3: restore into an empty profile (${before} -> ${after.st}, note ${after.s && after.s.note})`)
    // landing shows progress
    await q.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' })
    const stat = await q.$eval('#stat-docs', e => e.textContent)
    ok(/^1 dari 21 selesai/.test(stat), `L1: landing shows saved document progress ("${stat}")`)
    await ctxB.close()
  }

  // ---- L5 exam ----
  for (const [w, h] of [[390, 844], [844, 390], [800, 1280]]) {
    const ctx = await b.createBrowserContext()
    const { p: s, errs: e2 } = await page(w, h, ctx)
    await s.goto(BASE + '/games/ujian-sim-abudhabi.html', { waitUntil: 'load' })
    const fmt = await s.evaluate(() => window.UAESim.format)
    await shot(s, `prd59-sim-home-${w}x${h}`)
    await s.tap('[data-act="exam"]'); await s.waitForSelector('#d-exam[open]', { timeout: 5000 }); await s.tap('#exam-go')   // PRD-65F: mode chooser (Belajar)
    const n = await s.evaluate(() => window.__uaeSim.run().qs.length)
    ok(n === fmt.count, `L5 ${w}x${h}: exam has ${n} questions (data says ${fmt.count})`)
    const timer = await s.$eval('#q-timer', e => !e.hidden && e.textContent)
    ok(!!timer, `L5 ${w}x${h}: exam timer shows (${timer})`)
    // answer the first question wrong on purpose, the rest by tapping the first option
    for (let i = 0; i < n; i++) {
      const wrongOi = await s.evaluate(() => { const r = window.__uaeSim.run(), q = r.qs[r.i].q; return (q.a + 1) % q.opts.length })
      if (i === 0) await s.tap(`.u-opt[data-oi="${wrongOi}"]`); else await s.tap('.u-opt')
      if (i === 1) await shot(s, `prd59-sim-q-${w}x${h}`)
      if (i === 0 && w === 390) { const a = await audit(s); ok(a.ox <= 0 && !a.small.length, `L6 sim quiz 390: sideways ${a.ox}, small ${a.small.slice(0, 4).join(', ') || 'none'}`) }
      await s.tap('#q-next')
    }
    await s.waitForSelector('#d-submit[open]', { timeout: 5000 }); await s.tap('#submit-yes')   // PRD-65F: submitting asks first
    const res = await s.evaluate(() => ({ score: document.getElementById('r-score').textContent, st: window.__uaeSim.state() }))
    ok(res.st.history.length === 1 && res.st.history[0].total === n, `L5 ${w}x${h}: finishing saves history (${JSON.stringify(res.st.history[0])})`)
    ok(await s.$eval('#q-timer', e => e.hidden), `L5 ${w}x${h}: the exam timer is gone on the result screen`)
    const nw = Object.values(res.st.q || {}).filter(x => x.box === 0).length
    ok(nw >= 1, `L5 ${w}x${h}: wrong answers go to the redo list (${nw})`)
    const bt = await s.$$eval('#r-topics tr', r => r.length)
    ok(bt >= 1 && res.st.history[0].byTopic, `L5 ${w}x${h}: result lists score per topic (${bt} rows)`)
    await shot(s, `prd59-sim-result-${w}x${h}`)
    await s.reload({ waitUntil: 'load' })
    const kept = await s.evaluate(() => ({ h: window.__uaeSim.state().history.length, btn: document.getElementById('btn-wrong').disabled }))
    ok(kept.h === 1 && kept.btn === false, `L3 sim ${w}x${h}: history and redo list survive reload`)
    // practice mode shows the explanation after a pick
    await s.tap('[data-act="topic"]'); await s.tap('.u-opt')
    const ex = await s.$eval('#q-explain', e => !e.hidden && e.textContent.length > 20)
    ok(ex, `L5 ${w}x${h}: practice shows the explanation after a pick`)
    // leaving a practice run is one tap; an exam needs two (not counted)
    await s.tap('#q-quit')
    ok(await s.$eval('#v-home', e => !e.hidden), `L5 ${w}x${h}: quit from practice returns home`)
    // PRD-65F: leaving an exam asks in an in-page dialog; "Keluar tanpa menyimpan (tidak dihitung)" leaves uncounted
    await s.tap('[data-act="exam"]'); await s.waitForSelector('#d-exam[open]', { timeout: 5000 }); await s.tap('#exam-go'); await s.tap('#q-quit'); await s.waitForSelector('#d-quit[open]', { timeout: 5000 })
    const armed = await s.$eval('#quit-drop', e => e.textContent)
    await s.tap('#quit-drop')
    const back = await s.evaluate(() => ({ home: !document.getElementById('v-home').hidden, h: window.__uaeSim.state().history.length }))
    ok(/tidak dihitung/.test(armed) && back.home && back.h === 1, `L5 ${w}x${h}: exam quit asks once, then leaves uncounted ("${armed}", history ${back.h})`)
    const rd = await s.evaluate(() => ({ pct: document.getElementById('ready-pct').textContent, t: document.getElementById('ready-text').textContent }))
    ok(/^\d+%$/.test(rd.pct) && rd.t.length > 10, `L5 ${w}x${h}: readiness shown (${rd.pct}, "${rd.t.slice(0, 50)}")`)
    await s.tap('[data-act="signs"]')
    // L12 (PRD-59B §8): every gallery card shows one sign, real artwork loads from this site, every card has an Indonesian name
    await s.waitForFunction(() => [...document.querySelectorAll('#s-grid img.u-sign-img')].every(i => i.complete), { timeout: 20000 }).catch(() => {})
    const sg = await s.evaluate(() => {
      const figs = [...document.querySelectorAll('#s-grid figure')], imgs = [...document.querySelectorAll('#s-grid img.u-sign-img')]
      return { figs: figs.length, one: figs.filter(f => f.querySelectorAll('img.u-sign-img, svg.u-sign').length === 1).length, imgs: imgs.length,
        broken: imgs.filter(i => !i.naturalWidth).map(i => i.getAttribute('src')).slice(0, 3), foreign: imgs.filter(i => new URL(i.src).origin !== location.origin).length,
        credited: Object.keys(window.UAESignCredits || {}).length, id: figs.filter(f => /\S/.test((f.querySelector('figcaption .u-muted') || {}).textContent || '')).length }
    })
    ok(sg.figs > 0 && sg.one === sg.figs && sg.id === sg.figs, `L5 ${w}x${h}: every gallery card shows one sign with an Indonesian name (${sg.one}/${sg.figs}, id ${sg.id})`)
    ok(sg.imgs >= 100 && sg.imgs === sg.credited && !sg.broken.length && !sg.foreign, `L12 ${w}x${h}: ${sg.imgs} real signs (credited ${sg.credited}) load from this site, broken ${sg.broken.join(', ') || 'none'}, foreign ${sg.foreign}`)
    if (w === 390) await shot(s, 'prd59-sim-signs-390x844')
    await s.tap('#v-signs [data-act="home"]'); await s.tap('[data-act="process"]')
    await s.tap('#p-list [data-act="pstatus"][data-v="doing"]')
    const ps = await s.evaluate(() => Object.values(window.__uaeSim.state().process.steps).map(x => x.status).join(','))
    ok(ps === 'doing', `L8 sim: licence step status saved by the workflow engine (${ps})`)
    await shot(s, `prd59-sim-process-${w}x${h}`)
    const a = await audit(s)
    ok(a.ox <= 0, `L6 sim process ${w}x${h}: sideways ${a.ox}`)
    // L13 (PRD-59B §9): the journey map on the home screen shows every stage, step and exam category, with saved status
    await s.tap('#v-process [data-act="home"]')
    const jm = await s.evaluate(() => {
      const steps = [...document.querySelectorAll('#journey .u-jstep')]
      return { stages: document.querySelectorAll('#journey .u-jstage').length, steps: steps.length, want: window.UAESim.process.steps.length,
        first: steps[0] && steps[0].dataset.k, cats: document.querySelectorAll('#journey .u-jcat').length, tagged: document.querySelectorAll('#journey .u-jcat .u-tag[class*="u-stage-"]').length,
        topics: window.UAESim.topics.length, nextN: document.querySelectorAll('#journey .u-jstep.is-next').length }
    })
    ok(jm.stages === 3 && jm.steps === jm.want && jm.cats === jm.topics && jm.tagged === jm.topics, `L13 ${w}x${h}: journey map ${jm.stages} stages, ${jm.steps}/${jm.want} steps, ${jm.cats}/${jm.topics} categories with a level`)
    ok(jm.first === 'doing' && jm.nextN === 1, `L13 ${w}x${h}: map status matches the saved step (${jm.first}), one next step (${jm.nextN})`)
    if (w === 390) await shot(s, 'prd59-sim-journey-390x844', '#journey')
    await s.tap('#journey .u-jstep:nth-child(2) [data-act="pgo"]')
    const go = await s.evaluate(() => { const v = !document.getElementById('v-process').hidden, ids = window.UAESim.process.stages[0].steps, e = document.getElementById('ps-' + ids[1]); const r = e && e.getBoundingClientRect(); return { v, top: r ? Math.round(r.top) : -1 } })
    ok(go.v && go.top >= 0 && go.top < 200, `L13 ${w}x${h}: tapping a step on the map opens that step (top ${go.top})`)
    ok(!e2.length, `L6 sim ${w}x${h}: page errors ${e2.length} ${e2.slice(0, 2).join(' | ')}`)
    // L14 (PRD-59B §8): after one online visit the page and its real signs open with no network (root SW, runtime cache)
    if (w === 390) {
      await s.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 8000))]).then(() => 0))
      await s.reload({ waitUntil: 'load' })   // home screen, and the SW now controls the page
      await s.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 8000))]).then(() => 0))
      await s.tap('[data-act="signs"]')
      await s.waitForFunction(() => [...document.querySelectorAll('#s-grid img.u-sign-img')].every(i => i.complete), { timeout: 30000 }).catch(() => {})
      await sleep(1500)
      await s.setOfflineMode(true)
      await s.reload({ waitUntil: 'load' }).catch(() => {})
      const off = await s.evaluate(async () => {
        const home = !!document.getElementById('v-home'); document.querySelector('[data-act="signs"]').click()
        const imgs = [...document.querySelectorAll('#s-grid img.u-sign-img')]
        await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r })))
        return { home, n: imgs.length, ok: imgs.filter(i => i.naturalWidth > 0).length, ctl: !!navigator.serviceWorker.controller }
      }).catch(e => ({ err: String(e).slice(0, 80) }))
      await s.setOfflineMode(false)
      ok(off.home && off.n >= 100 && off.ok === off.n, `L14 ${w}x${h}: offline after one visit, page opens and ${off.ok}/${off.n} signs show (sw ${off.ctl}) ${off.err || ''}`)
    }
    await ctx.close()
  }
  // PRD-59C L17 + L21 + L22 in the browser: the family page builds per child, keeps it after reload, explains every field
  {
    const ctx = await b.createBrowserContext()
    const { p: f, errs: e5 } = await page(390, 844, ctx)
    await f.goto(BASE + '/games/visa-keluarga-uae.html', { waitUntil: 'load' })
    const f0 = await f.evaluate(() => ({ ...window.__uaeFamily, li: document.querySelectorAll('.u-step').length, want: window.UAEChecklist.data.steps.length, ow: document.documentElement.scrollWidth, sum: document.getElementById('tl-sum').textContent }))
    ok(f0.li === f0.want && f0.li >= 30 && f0.kids.length === 2 && f0.total[1] > 0 && f0.ow <= 390 && /berangkat/.test(f0.sum), `L17: family page ${f0.li} steps for ${f0.kids}, plan ${f0.total} days, width ${f0.ow}`)
    // the second child is not at school yet: school steps disappear and stay gone after reload
    await f.select('[data-kid-stage="1"]', 'pre'); await f.waitForNavigation({ waitUntil: 'load' }).catch(() => {})
    const f1 = await f.evaluate(() => ({ kids: window.__uaeFamily.kids, school2: !!document.getElementById('step-c-school-docs-2'), school1: !!document.getElementById('step-c-school-docs-1') }))
    ok(f1.kids[1] === 'Anak 2:pre' && !f1.school2 && f1.school1, `L17: a child set to "belum sekolah" loses the school steps after reload (${JSON.stringify(f1)})`)
    // L22: every field of an opened step has an info button that opens a written explanation
    const tip = await f.evaluate(() => {
      const li = document.getElementById('step-w-nikah-kemenag'); li.querySelector('.u-step-head').click()
      const btns = [...li.querySelectorAll('.u-tip')], dts = li.querySelectorAll('dt').length
      const texts = btns.map(x => { x.click(); const bx = document.getElementById('u-tipbox'); return bx && bx.matches(':popover-open') ? bx.textContent.length : 0 })
      const term = li.querySelector('.u-term'); if (term) term.click()
      return { dts, btns: btns.length, open: texts.filter(n => n > 40).length, term: term ? document.getElementById('u-tipbox-h').textContent : null }
    })
    ok(tip.btns >= tip.dts + 3 && tip.open === tip.btns && tip.term, `L22: ${tip.btns} info buttons for ${tip.dts} fields + status/biaya/catatan, ${tip.open} open an explanation, term ${tip.term}`)
    await shot(f, 'prd59c-family-tip-390x844')
    ok(!e5.length, `L17: family page errors ${e5.length} ${e5.slice(0, 2).join(' | ')}`)
    await ctx.close()
  }
  // L15 (PRD-59 §6): the tracker is the sum of both tools, it follows saved status, its links open the named step
  {
    const ctx = await b.createBrowserContext()
    const { p: t, errs: e4 } = await page(390, 844, ctx)
    await t.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' })
    const t0 = await t.evaluate(() => ({ ...window.__uaeTracker, want: window.UAEDocs.steps.length + window.UAESim.process.steps.length + window.__uaeTracker.fam, items: window.UAEDocs.steps.reduce((a, s) => a + s.bring.length, 0) + window.UAEFamily.build([{ name: 'a', stage: 'g2' }, { name: 'b', stage: 'g2' }]).steps.reduce((a, s) => a + s.bring.length, 0), rows: document.querySelectorAll('#tr-journey li').length, wantRows: 4 + 5 + 3 }))
    ok(t0.done === 0 && t0.n === t0.want && t0.left === t0.items && t0.rows === t0.wantRows && t0.next[0] && t0.next[1] && t0.next[2] && t0.fam >= 30, `L15: fresh tracker 0 of ${t0.n} (want ${t0.want}), ${t0.left}/${t0.items} papers to prepare, ${t0.rows} journey rows, next ${t0.next}`)
    // save one finished document step and one finished licence step the way the tools do, then reload
    await t.evaluate(() => {
      const d = window.UAEFlow.apply(window.UAEFlow.migrate(window.UAEStore.read(window.UAEStore.KEYS.docs, {})), window.UAEDocs.steps[0].id, { status: 'done' })
      window.UAEStore.write(window.UAEStore.KEYS.docs, d)
      const s = window.UAEQuiz.migrate(window.UAEStore.read(window.UAEStore.KEYS.sim, {})); s.process = window.UAEFlow.apply(s.process || { steps: {} }, window.UAESim.process.steps[0].id, { status: 'done' })
      window.UAEStore.write(window.UAEStore.KEYS.sim, s)
    })
    await t.reload({ waitUntil: 'load' })
    const t1 = await t.evaluate(() => ({ ...window.__uaeTracker, pct: document.getElementById('tr-total').textContent, doneRows: document.querySelectorAll('#tr-journey li[data-k="doing"], #tr-journey li[data-k="done"]').length }))
    ok(t1.done === 2 && t1.money[1] < t0.money[1] && t1.next[0] !== t0.next[0] && t1.doneRows >= 2, `L15: after 1 document + 1 licence step, tracker ${t1.done} done (${t1.pct}), money left ${t0.money[1]} -> ${t1.money[1]}, next ${t1.next}`)
    await shot(t, 'prd59-tracker-390x844')
    const hrefs = await t.$$eval('#tr-next a', a => a.map(x => x.getAttribute('href')))
    for (const h of hrefs) {
      await t.goto(BASE + '/games/' + h, { waitUntil: 'load' })
      const id = h.split('#')[1]
      const v = await t.evaluate(id => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return { open: e.classList.contains('open'), top: Math.round(r.top), vis: !!e.offsetParent } }, id)
      ok(v && v.open && v.vis && v.top >= 0 && v.top < 220, `L15: tracker link ${h} opens that step on screen (${JSON.stringify(v)})`)
    }
    ok(!e4.length, `L15: page errors ${e4.length} ${e4.slice(0, 2).join(' | ')}`)
    await ctx.close()
  }
  // L24 landing v2: "Mulai dari sini" = first open step of the family critical path; the departure is never in the past
  {
    const ctx = await b.createBrowserContext(), { p: l, errs: e6 } = await page(390, 844, ctx)
    await l.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' })
    const want = await l.evaluate(() => { const fm = window.UAEFamily.build([{ name: 'Anak 1', stage: 'g2' }, { name: 'Anak 2', stage: 'g2' }]); return UAEFlow.schedule(fm.steps, {}).critical[0] })
    const s0 = await l.evaluate(() => ({ lead: window.__uaeTracker.lead, shown: !document.getElementById('start').hidden, h: document.getElementById('start-h').textContent, href: document.getElementById('start-go').getAttribute('href'), plan: document.getElementById('hero-plan').textContent, meta: document.getElementById('start-meta').textContent }))
    ok(s0.shown && s0.lead === want && s0.href === 'visa-keluarga-uae.html#step-' + want && s0.h.length > 10 && /hari/.test(s0.meta), `L24: start card = critical-path step ${s0.lead} (want ${want}), "${s0.h.slice(0, 50)}", ${s0.meta}`)
    ok(/berangkat sekitar .*20\d\d/.test(s0.plan) && /Target 90 hari/.test(s0.plan), `L24: hero plan "${s0.plan}"`)
    await l.click('#start-go'); await l.waitForFunction(() => location.pathname.endsWith('visa-keluarga-uae.html'))
    await new Promise(r => setTimeout(r, 400))
    const op = await l.evaluate(id => { const li = document.getElementById('step-' + id), b = li && li.getBoundingClientRect(); return { open: !!li && li.querySelector('[aria-expanded]') ? li.querySelector('[aria-expanded]').getAttribute('aria-expanded') === 'true' : false, vis: !!b && b.top >= 0 && b.top < innerHeight } }, want)
    ok(op.open && op.vis, `L24: "Buka langkah ini" opens ${want} on screen (${JSON.stringify(op)})`)
    // a start date 4 months back with nothing done: dates run from today, the 90-day target has passed
    await l.evaluate(() => { const k = UAEStore.KEYS.familyMeta, m = UAEStore.read(k, {}); const d = new Date(); d.setDate(d.getDate() - 120); m.start = d.toISOString().slice(0, 10); UAEStore.write(k, m) })
    await l.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' })
    const s1 = await l.evaluate(() => ({ plan: document.getElementById('hero-plan').textContent, late: window.__uaeTracker.late }))
    const lost = []; l.on('requestfailed', r => lost.push(r.url().split('/').pop() + ' ' + (r.failure() ? r.failure().errorText : ''))); l.on('console', m => { if (m.type() === 'error') lost.push('console ' + m.text().slice(0, 120)) }); l.on('pageerror', e => lost.push('pageerror ' + String(e).slice(0, 120)))
    await l.goto(BASE + '/games/visa-keluarga-uae.html', { waitUntil: 'load' })
    // CI stopped here twice (v65.28, v65.33): the handle never came within 15 s; locally it always does, also in UTC.
    // Cause unproven. One more load is tried, and a second miss now reports what the page was missing.
    // listeners now sit BEFORE the load above (v65.65: CI lost the handle a third time with an empty list)
    try { await l.waitForFunction(() => window.__uaeFamily, { timeout: 15000 }) } catch (e) {
      console.log('  note: __uaeFamily missing after 15 s; ' + JSON.stringify(await l.evaluate(() => ({ ready: document.readyState, scripts: [...document.scripts].length, store: typeof UAEStore, flow: typeof UAEFlow, list: typeof UAEChecklist, fam: typeof UAEFamily, sum: (document.getElementById('tl-sum') || {}).textContent ? 'filled' : 'empty', kids: (document.getElementById('kid-list') || {}).children ? document.getElementById('kid-list').children.length : -1, sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller), url: location.href, meta: localStorage.getItem(UAEStore.KEYS.familyMeta) })).catch(x => String(x))) + ' lost ' + JSON.stringify(lost.slice(0, 6)))
      await l.reload({ waitUntil: 'load' })
      await l.waitForFunction(() => window.__uaeFamily, { timeout: 30000 }).catch(async () => { throw new Error('__uaeFamily missing after a second load; lost: ' + JSON.stringify(lost.slice(0, 8)) + ' state: ' + JSON.stringify(await l.evaluate(() => ({ ready: document.readyState, scripts: [...document.scripts].length, store: typeof UAEStore, flow: typeof UAEFlow, list: typeof UAEChecklist, fam: typeof UAEFamily, sum: (document.getElementById('tl-sum') || {}).textContent ? 'filled' : 'empty', kids: (document.getElementById('kid-list') || {}).children ? document.getElementById('kid-list').children.length : -1, sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller), url: location.href, meta: localStorage.getItem(UAEStore.KEYS.familyMeta) })).catch(x => String(x))).slice(0, 700)) })
    }
    const f1 = await l.evaluate(() => ({ anchor: window.__uaeFamily.anchor, late: window.__uaeFamily.late, sum: document.getElementById('tl-sum').textContent }))
    const td = await l.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') })
    ok(s1.late === true && /melewati target/.test(s1.plan) && f1.anchor === td && f1.late && /dihitung dari hari ini/.test(f1.sum), `L24: start 120 days back -> late ${s1.late}, family anchor ${f1.anchor} (today ${td}): "${f1.sum.slice(0, 90)}"`)
    ok(!e6.length, `L24: errors ${e6.length} ${e6.slice(0, 2).join(' | ')}`)
    await ctx.close()
  }
  // landing at 3 sizes
  for (const [w, h] of [[390, 844], [844, 390], [800, 1280]]) {
    const { p: l, errs: e3 } = await page(w, h)
    await l.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' })
    // PRD-59 8.27: with six tools the cards need a third row on a phone. Every tool must still be reachable without
    // scrolling: its card is in view, or its entry in the bottom bar is (the bar came with 8.26).
    // PRD-106 added three research sub-apps (Jalan SIM, Sekolah Anak, Tempat Tinggal) below the five move tools: they
    // are planning aids, not steps of the move, so they may sit below the fold; they must exist and open their page.
    const r = await l.evaluate(() => { const inView = e => { if (!e) return false; const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight }; const SUB = { 'menu-simpath': 'jalan-sim-abudhabi.html', 'menu-school': 'sekolah-anak-uae.html', 'menu-house': 'tempat-tinggal-uae.html' }; const all = [...document.querySelectorAll('.u-menu .u-card-link')], cards = all.filter(e => !SUB[e.id]), subs = all.filter(e => SUB[e.id] && e.getAttribute('href') === SUB[e.id]); return { n: all.length, both: cards.length === 5 && subs.length === 3 && inView(document.getElementById('start-go')) && cards.every(e => inView(e) || inView(document.querySelector('.u-tabs a[href="' + e.getAttribute('href') + '"]'))), ox: document.documentElement.scrollWidth - innerWidth } })
    ok(r.both && r.ox <= 0 && !e3.length, `L1 landing ${w}x${h}: all ${r.n} menus reachable (card or bottom bar) and the start button in view ${r.both}, sideways ${r.ox}, errors ${e3.length}`)
    await shot(l, `prd59-landing-${w}x${h}`)
    await l.close()
  }
  // L23 (PRD-59 8.3): Indonesian / English in place. No reload, the open step and the scroll position stay, nothing
  // readable is left in Indonesian, and switching back restores the page text exactly.
  {
    // words that only Indonesian text has; a node whose text is unchanged from ID mode and still carries one was not
    // translated (unchanged is part of the test: English text may quote an Indonesian office name)
    const IDW = '(yang|dan|atau|untuk|dengan|tidak|belum|sudah|dari|pada|bisa|harus|oleh|akan|juga|tanpa|tiap|bila|jika|karena|lalu|sebelum|setelah|dalam|langkah|biaya|selesai|lembar|sumber|dicek|sampai|buka|tutup|siap|perkiraan|gratis|asli|fotokopi|istri|lihat|simpan|hapus|catatan|pilih|semua|barang|orang|berkas|sekolah|kantor|surat|hari|kerja|ibu|anak|saya|suami|koper|akta|nikah|obat|uang|tas|baju|sepatu|ujian|soal|rambu|jalan)'
    // kept on purpose, each with its reason
    const KEEP = [
      /^Anak \d+(, Anak \d+)*$/,                       // nothing: the gate types no names, so this never matches; names the owner types stay
      /Direktorat Pembelajaran dan Kemahasiswaan/,     // official office names are not translated
      /^Kementerian Luar Negeri, Direktorat Konsuler$/,
      /^Abu Dhabi \(DARI \/ TAMM, Tawtheeq\)$/,        // three system names
      /^(STEMPEL ASLI|Kantor Imigrasi .*|Jl\. .*)$/,   // an application name, office names, street addresses
    ]
    for (const f of ['relokasi-uae.html', 'pindah-abudhabi.html', 'visa-keluarga-uae.html', 'koper-uae.html', 'larangan-uae.html', 'ujian-sim-abudhabi.html']) {
      const { p, errs } = await page(390, 844)
      await p.goto(BASE + '/games/' + f, { waitUntil: 'load' })
      await p.waitForSelector('.u-lang button[data-lang="en"]', { timeout: 15000 }).catch(() => {})
      await sleep(400)
      const pre = await p.evaluate(() => {
        window.__noReload = 1
        const h = document.querySelector('.u-step-head'); if (h) { h.click(); h.scrollIntoView({ block: 'center' }) }
        if (!h) scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) / 2))   // mid page: at the very bottom a page cannot scroll further, so nothing can hold the anchor there
        window.__anc = document.elementFromPoint(innerWidth / 2, innerHeight / 2)
        window.__idText = new Set(); { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) window.__idText.add(n.data.trim().replace(/\s+/g, ' ')) }
        for (const e of document.querySelectorAll('[aria-label],[placeholder],[title]')) for (const a of ['aria-label', 'placeholder', 'title']) if (e.getAttribute(a)) window.__idText.add(e.getAttribute(a))
        return { text: document.body.innerText, y: Math.round(window.__anc.getBoundingClientRect().top), open: document.querySelectorAll('.u-step.open, li.open').length, btn: !!document.querySelector('.u-lang button[data-lang="en"]') }
      })
      await p.evaluate(() => { const b = document.querySelector('.u-lang button[data-lang="en"]'); if (b) b.click() })
      await sleep(300)
      const en = await p.evaluate((IDW, KEEP) => {
        const re = new RegExp('\\b' + IDW + '\\b', 'i'), keep = KEEP.map(k => new RegExp(k.source, k.flags)), left = []
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n
        while ((n = w.nextNode())) {
          const pe = n.parentElement; if (!pe || pe.closest('[data-noi18n],script,style,textarea')) continue
          const t = n.data.trim().replace(/\s+/g, ' ')
          if (t && window.__idText.has(t) && re.test(t) && !keep.some(k => k.test(t))) left.push(t.slice(0, 200))
        }
        for (const e of document.querySelectorAll('[aria-label],[placeholder],[title]')) { if (e.closest('[data-noi18n]')) continue; for (const a of ['aria-label', 'placeholder', 'title']) { const v = e.getAttribute(a); if (v && window.__idText.has(v) && re.test(v) && !keep.some(k => k.test(v))) left.push('@' + a + ' ' + v.slice(0, 200)) } }
        return { left: [...new Set(left)], marker: window.__noReload === 1, y: Math.round(window.__anc.getBoundingClientRect().top), open: document.querySelectorAll('.u-step.open, li.open').length, lang: document.documentElement.lang, pressed: document.querySelector('.u-lang button[data-lang="en"]').getAttribute('aria-pressed'), text: document.body.innerText, ox: document.documentElement.scrollWidth - innerWidth, saved: localStorage.getItem('dunia-uae-lang-v1') }
      }, IDW, KEEP.map(k => ({ source: k.source, flags: k.flags })))
      ok(pre.btn && en.marker && en.lang === 'en' && en.pressed === 'true' && en.saved === 'en', `L23 ${f}: switch to EN with no reload (marker ${en.marker}, lang ${en.lang}, saved ${en.saved})`)
      ok(en.open === pre.open && Math.abs(en.y - pre.y) < 4, `L23 ${f}: open steps ${pre.open} -> ${en.open}, the element at screen centre stays at y ${pre.y} -> ${en.y}`)
      ok(en.text !== pre.text && en.left.length === 0, `L23 ${f}: Indonesian text left in EN mode ${en.left.length} ${en.left.slice(0, 4).join(' | ')}`)
      ok(en.ox <= 0, `L23 ${f}: no sideways scroll in EN (${en.ox})`)
      // a page at its top stays at its top; the switch is 2 buttons of 48 px inside the screen
      await p.evaluate(() => { document.querySelector('.u-lang button[data-lang="id"]').click(); scrollTo(0, 0) }); await sleep(150)
      const top = await p.evaluate(() => { document.querySelector('.u-lang button[data-lang="en"]').click(); const g = document.querySelector('.u-lang').getBoundingClientRect(); return { y: scrollY, right: g.right, min: Math.min(...[...document.querySelectorAll('.u-lang button')].map(x => Math.min(x.getBoundingClientRect().width, x.getBoundingClientRect().height))) } })
      ok(top.y === 0 && top.right <= 390 && top.min >= 48, `L23 ${f}: at the top the page stays at scroll ${top.y}; switch ends at x ${Math.round(top.right)}, buttons ${Math.round(top.min)} px`)
      if (process.env.QA_L23_OUT) fs.appendFileSync(process.env.QA_L23_OUT, en.left.join('\n') + '\n')
      await shot(p, 'prd59-en-' + f.replace('.html', ''))
      await p.evaluate(() => document.querySelector('.u-lang button[data-lang="id"]').click())
      await sleep(300)
      const back = await p.evaluate(() => ({ text: document.body.innerText, marker: window.__noReload === 1, lang: document.documentElement.lang }))
      ok(back.marker && back.lang === 'id' && back.text === pre.text, `L23 ${f}: back to ID restores the page text exactly (${back.text === pre.text}), still no reload`)
      // the choice follows to the next page
      await p.evaluate(() => document.querySelector('.u-lang button[data-lang="en"]').click())
      await p.reload({ waitUntil: 'load' }); await sleep(400)
      const kept = await p.evaluate(() => ({ lang: document.documentElement.lang, h1: (document.querySelector('h1') || {}).textContent || '' }))
      ok(kept.lang === 'en' && errs.length === 0, `L23 ${f}: EN kept after a reload ("${kept.h1.slice(0, 40)}"), errors ${errs.length} ${errs[0] || ''}`)
      await p.evaluate(() => localStorage.removeItem('dunia-uae-lang-v1'))
      await p.close()
    }
  }
  // L20 + L22 (PRD-59D, 8.5 no. 3): packing ticks are saved and counted everywhere; every item explains itself with a
  // sourced tooltip, also in English (a text that only exists after a tap).
  {
    const { p, errs } = await page(390, 844)
    await p.goto(BASE + '/games/koper-uae.html', { waitUntil: 'load' }); await sleep(400)
    await p.evaluate(() => { localStorage.removeItem('dunia-uae-koper-v1'); localStorage.removeItem('dunia-uae-lang-v1') })
    await p.reload({ waitUntil: 'load' }); await sleep(400)
    const k0 = await p.evaluate(() => ({ ...window.__uaeKoper, boxes: document.querySelectorAll('.u-kp input[type=checkbox]').length, tips: document.querySelectorAll('.u-kp .u-tip').length, rows: document.querySelectorAll('.u-kp').length, noBoxInBanned: [...document.querySelectorAll('.u-kp-no')].every(li => !li.querySelector('input')) }))
    ok(k0.done === 0 && k0.boxes === k0.n && k0.rows === k0.items && k0.tips === k0.items && k0.no > 0 && k0.noBoxInBanned, `L20: ${k0.n} items to pack each with a tick box, ${k0.no} "do not bring" rows without one; L22: ${k0.tips} of ${k0.items} rows have a tooltip button`)
    for (const i of [0, 3]) await p.evaluate(i => document.querySelectorAll('.u-kp input[type=checkbox]')[i].click(), i)   // each tick redraws the list
    await sleep(200)
    await p.reload({ waitUntil: 'load' }); await sleep(400)
    const k1 = await p.evaluate(() => ({ done: window.__uaeKoper.done, checked: document.querySelectorAll('.u-kp input:checked').length, head: document.getElementById('kp-done').textContent }))
    ok(k1.done === 2 && k1.checked === 2 && /^2 dari /.test(k1.head), `L20: 2 ticks survive a reload (done ${k1.done}, checked ${k1.checked}, "${k1.head}")`)
    await p.evaluate(() => document.querySelector('[data-loc-f="jangan"]').click()); await sleep(150)
    const kf = await p.evaluate(() => ({ rows: document.querySelectorAll('.u-kp').length, other: document.querySelectorAll('.u-kp:not([data-loc="jangan"])').length, no: window.__uaeKoper.no }))
    ok(kf.rows === kf.no && kf.other === 0, `L20: filter "do not bring" shows its ${kf.rows} rows only`)
    await p.evaluate(() => document.querySelector('[data-loc-f="all"]').click()); await sleep(150)
    // every tooltip: explanation, grade + check date, at least one https source
    const tips = await p.evaluate(async () => {
      const bad = []; let n = 0
      for (const b of document.querySelectorAll('.u-kp .u-tip')) {
        b.click(); n++
        const t = document.getElementById('u-tipbox-p').textContent.trim(), g = document.getElementById('u-tipbox-g').textContent, src = [...document.querySelectorAll('#u-tipbox-s a')].map(a => a.href)
        // advice with no rule behind it says so and may cite nothing; a row graded official or secondary must cite a source
        const advice = /^Saran, belum ada aturan/.test(g)
        if (t.length < 20 || !/20\d\d-\d\d-\d\d/.test(g) || !src.every(u => /^https:\/\//.test(u)) || (!advice && !src.length)) bad.push(b.dataset.tip)
        if (advice) window.__advice = (window.__advice || 0) + 1
        document.getElementById('u-tipbox-x').click()
      }
      return { n, bad, advice: window.__advice || 0 }
    })
    ok(tips.n === k0.items && tips.bad.length === 0, `L22: ${tips.n} packing tooltips each carry an explanation and a grade with its check date; ${tips.n - tips.advice} graded rows cite https sources, ${tips.advice} are marked advice with no rule (bad: ${tips.bad.slice(0, 4).join(', ')})`)
    await p.evaluate(() => document.querySelector('.u-lang button[data-lang="en"]').click()); await sleep(200)
    const tipEn = await p.evaluate(async () => {
      const left = []
      for (const b of document.querySelectorAll('.u-kp .u-tip')) {
        const idText = window.UAEKoper.groups.flatMap(g => g.items).find(x => x.id === b.dataset.tip)
        b.click(); await new Promise(r => setTimeout(r, 0)); await new Promise(r => requestAnimationFrame(r))
        const t = document.getElementById('u-tipbox-p').textContent.trim(), h = document.getElementById('u-tipbox-h').textContent.trim(), g = document.getElementById('u-tipbox-g').textContent
        if (t === idText.tip || /dicek/.test(g)) left.push(b.dataset.tip)   // the title may be the same in both languages ("Hand sanitizer")
        document.getElementById('u-tipbox-x').click()
      }
      return left
    })
    ok(tipEn.length === 0 && errs.length === 0, `L22/L23: in EN every packing tooltip (text made on tap) is English; left in Indonesian ${tipEn.length} ${tipEn.slice(0, 4).join(', ')}; errors ${errs.length}`)
    await p.evaluate(() => { localStorage.removeItem('dunia-uae-lang-v1') })
    // the landing counts the same ticks
    await p.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' }); await sleep(400)
    const ls = await p.evaluate(() => document.getElementById('stat-koper').textContent)
    ok(/^2 dari \d+ siap/.test(ls), `L20: the landing shows the same count ("${ls}")`)
    await p.evaluate(() => localStorage.removeItem('dunia-uae-koper-v1'))
    await p.close()
  }
  // L23 states (PRD-59 8.6): English through the states the starting page never shows: a step set to done and its
  // toast, every filter, every tooltip and glossary term, a late family plan, a practice run to its result with wrong
  // answers, a mock test and quitting it, the sign catalogue, the packing reset toast.
  {
    const { p, errs } = await page(390, 844)
    p.on('dialog', d => d.accept())
    await p.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-uae-lang-v1', 'en') } catch (e) {} })
    // English text that quotes an Indonesian or system name on purpose
    const KEEP2 = ['Direktorat Pembelajaran dan Kemahasiswaan', 'DARI', '\\(surat [a-z ]+\\)']
    const left = new Map(), seen = new Set(), reached = {}
    const scan = async tag => {
      seen.add(tag)
      const r = await p.evaluate(KEEP => {
        const keep = KEEP.map(k => new RegExp(k)), re = /\b(yang|dan|atau|untuk|dengan|tidak|belum|sudah|dari|pada|bisa|harus|oleh|akan|juga|tanpa|tiap|bila|jika|karena|lalu|sebelum|setelah|dalam|langkah|biaya|selesai|lembar|sumber|dicek|sampai|buka|tutup|siap|perkiraan|gratis|fotokopi|istri|lihat|simpan|hapus|catatan|pilih|semua|barang|orang|berkas|sekolah|surat|hari|soal|ujian|benar|salah|jawaban|lulus|tersimpan|ulang|keluar|lanjut|kembali|mulai|berikutnya|sebelumnya|terjawab|dikuasai|latihan|rambu|topik|waktu|menit|ibu|anak)\b/i
        const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n
        while ((n = w.nextNode())) { const pe = n.parentElement; if (!pe || pe.closest('[data-noi18n],script,style,textarea')) continue; const t = n.data.trim().replace(/\s+/g, ' '); if (t && re.test(t) && !keep.some(k => k.test(t))) out.push(t.slice(0, 160)) }
        for (const e of document.querySelectorAll('[aria-label],[placeholder],[title]')) { if (e.closest('[data-noi18n]')) continue; for (const a of ['aria-label', 'placeholder', 'title']) { const v = e.getAttribute(a); if (v && re.test(v) && !keep.some(k => k.test(v))) out.push('@' + a + ' ' + v.slice(0, 120)) } }
        return out
      }, KEEP2)
      for (const t of r) if (!left.has(t)) left.set(t, tag)
    }
    const click = (sel, i = 0) => p.evaluate((sel, i) => { const e = document.querySelectorAll(sel)[i]; if (e) { e.click(); return true } return false }, sel, i)
    // docs: status toast, done step, filters, tips, terms
    await p.goto(BASE + '/games/pindah-abudhabi.html', { waitUntil: 'load' }); await sleep(500)
    await click('.u-step-head'); await sleep(100)
    await click('[data-act="status"][data-v="done"]'); await sleep(150); await scan('docs done+toast')
    await click('[data-act="status"][data-v="doing"]', 1); await sleep(150); await scan('docs doing')
    for (const v of ['done', 'doing', 'todo', 'all']) { await click(`[data-act="filter"][data-v="${v}"]`); await sleep(120); await scan('docs filter ' + v) }
    await click('#btn-open-all'); await sleep(150); await scan('docs open all')
    const nt = await p.evaluate(() => document.querySelectorAll('[data-act="tip"]').length)
    for (let i = 0; i < Math.min(nt, 40); i++) { await click('[data-act="tip"]', i); await sleep(30); await scan('docs tip ' + i); await click('[data-act="tipclose"]') }
    const nterm = await p.evaluate(() => document.querySelectorAll('[data-act="term"]').length)
    for (let i = 0; i < Math.min(nterm, 60); i += 3) { await click('[data-act="term"]', i); await sleep(30); await scan('docs term ' + i); await click('[data-act="tipclose"]') }
    await p.evaluate(() => { const i = document.querySelector('[data-act="actual"]'); if (i) { i.value = '650000'; i.dispatchEvent(new Event('change', { bubbles: true })) } }); await sleep(150); await scan('docs actual')
    // family: late start, kids
    await p.goto(BASE + '/games/visa-keluarga-uae.html', { waitUntil: 'load' }); await sleep(500)
    await p.evaluate(() => { const d = new Date(Date.now() - 120 * 864e5), i = document.getElementById('tl-start'); i.value = d.toISOString().slice(0, 10); i.dispatchEvent(new Event('change', { bubbles: true })) }); await sleep(200); await scan('family late')
    await click('.u-step-head'); await click('[data-act="status"][data-v="done"]'); await sleep(150); await scan('family done')
    const nterm2 = await p.evaluate(() => document.querySelectorAll('[data-act="term"]').length)
    for (let i = 0; i < Math.min(nterm2, 90); i += 2) { await click('[data-act="term"]', i); await sleep(30); await scan('family term ' + i); await click('[data-act="tipclose"]') }
    // landing with progress + late
    await p.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' }); await sleep(500); await scan('landing late')
    // sim: practice, wrong answer, result, exam, quit, signs, process
    await p.goto(BASE + '/games/ujian-sim-abudhabi.html', { waitUntil: 'load' }); await sleep(500)
    await click('[data-act="pstatus"][data-v="done"]'); await sleep(150); await scan('sim process done')
    await click('[data-act="topic"]'); await sleep(300); await scan('sim question')
    for (let q = 0; q < 60; q++) {
      const more = await p.evaluate(() => !!document.querySelector('[data-act="pick"]') && getComputedStyle(document.getElementById('q-opts')).display !== 'none' && !document.querySelector('#s-result.on, #result:not([hidden])'))
      if (!(await click('[data-act="pick"]', q % 2))) break
      await sleep(60); if (q < 3) await scan('sim answered ' + q)
      if (!(await click('[data-act="next"]'))) break
      await sleep(60)
      if (await p.evaluate(() => { const r = document.getElementById('r-verdict'); return r && r.offsetParent !== null })) break
    }
    await sleep(200); await scan('sim practice result')
    reached.result = await p.evaluate(() => { const r = document.getElementById('r-verdict'); return r && r.offsetParent !== null ? r.textContent : '' })
    await click('[data-act="home"]'); await sleep(200)
    await click('[data-act="exam"]'); await sleep(200); await click('#exam-go'); await sleep(300); await scan('sim exam q1')
    await click('[data-act="pick"]'); await click('[data-act="next"]'); await sleep(100); await scan('sim exam q2')
    await click('[data-act="quit"]'); await sleep(200); await click('#quit-drop'); await sleep(300); await scan('sim after quit')
    await click('[data-act="signs"]'); await sleep(300); await scan('sim signs')
    reached.signs = await p.evaluate(() => ({ n: document.querySelectorAll('.u-sign-grid figure').length, idShown: [...document.querySelectorAll('.u-id-only')].filter(e => e.offsetParent !== null).length }))
    await click('[data-act="home"]'); await sleep(200); await click('[data-act="process"]'); await sleep(300); await scan('sim process')
    // koper: reset toast
    await p.goto(BASE + '/games/koper-uae.html', { waitUntil: 'load' }); await sleep(400); await click('.u-kp input'); await click('#kp-reset'); await sleep(150); await scan('koper reset toast')
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('dunia-uae-')) localStorage.removeItem(k) })
    ok(seen.size >= 50 && /topic|once more/i.test(reached.result) && reached.signs.n > 100 && reached.signs.idShown === 0, `L23 states: ${seen.size} states reached; practice result "${reached.result}"; ${reached.signs.n} signs, Indonesian sign lines shown in EN ${reached.signs.idShown}`)
    ok(left.size === 0 && errs.length === 0, `L23 states: Indonesian text left in EN: ${left.size} ${[...left].slice(0, 3).map(([t, s]) => '[' + s + '] ' + t.slice(0, 60)).join(' | ')}; errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  // L26-L28 (PRD-59 8.7): easy to read on a phone and on a tablet. No text under 14 px, no control under 44 x 44 px,
  // no sideways scroll; a tablet gets larger text (17 px, 18 px when wide) and the wide tablet a wider column.
  for (const [w, h, font, col] of [[390, 844, 16, 0], [800, 1280, 17, 0], [1280, 800, 18, 900]]) {
    const bad = []
    for (const f of ['relokasi-uae', 'pindah-abudhabi', 'visa-keluarga-uae', 'koper-uae', 'ujian-sim-abudhabi']) {
      const { p, errs } = await page(w, h)
      await p.goto(BASE + '/games/' + f + '.html', { waitUntil: 'load' }); await sleep(400)
      await p.evaluate(() => { const h = document.querySelector('.u-step-head'); if (h) h.click(); const a = document.getElementById('btn-open-all'); if (a) a.click() }); await sleep(300)
      const m = await p.evaluate(() => {
        let small = 0, tiny = 0, eg = ''
        for (const e of document.querySelectorAll('body *')) { if (e.offsetParent && !e.closest('svg') && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14) { small++; eg = eg || e.tagName + '.' + e.className } }
        for (const e of document.querySelectorAll('button,a,input,select,summary,[role="button"]')) { const r = e.getBoundingClientRect(); if (e.offsetParent && r.width > 0 && getComputedStyle(e).display !== 'inline' && (r.height < 44 || r.width < 44)) { tiny++; eg = eg || e.tagName + '.' + e.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) } }
        const wrap = document.querySelector('.u-wrap')
        return { small, tiny, eg, font: parseFloat(getComputedStyle(document.body).fontSize), col: wrap ? wrap.getBoundingClientRect().width : 0, ox: document.documentElement.scrollWidth - innerWidth }
      })
      if (m.small || m.tiny || m.ox > 0 || m.font !== font || m.col < col || errs.length) bad.push(`${f}: small ${m.small} tiny ${m.tiny} overflow ${m.ox} font ${m.font} column ${Math.round(m.col)} ${m.eg}`)
      await p.close()
    }
    ok(bad.length === 0, `L26-L28 ${w}x${h}: 5 pages with every step open, text >= 14 px, controls >= 44 px, no sideways scroll, body ${font} px${col ? ', column >= ' + col + ' px' : ''}; failing ${bad.length} ${bad.slice(0, 2).join(' | ')}`)
  }
  // L29 (PRD-59 8.8): long explanations are folded. At rest no paragraph over 140 characters is on screen, every fold
  // is closed, its handle is >= 44 px, a tap opens it and shows the text, and print opens them all.
  {
    const rows = []
    for (const f of ['relokasi-uae', 'pindah-abudhabi', 'visa-keluarga-uae', 'koper-uae', 'ujian-sim-abudhabi']) {
      const { p, errs } = await page(390, 844)
      await p.goto(BASE + '/games/' + f + '.html', { waitUntil: 'load' }); await sleep(500)
      const m = await p.evaluate(async () => {
        const hidden = e => !e.offsetParent || e.closest('.u-step-body,[hidden],.u-tip') || (e.closest('details:not([open])') && !e.closest('summary'))
        const long = [...document.querySelectorAll('main p, .u-wrap p')].filter(e => !hidden(e) && e.textContent.trim().replace(/\s+/g, ' ').length > 140).map(e => e.textContent.trim().slice(0, 50))
        const folds = [...document.querySelectorAll('details.u-more')], shut = folds.filter(d => !d.open).length
        const small = folds.filter(d => d.querySelector('summary').getBoundingClientRect().height < 44).length
        let opened = 0, text = 0
        for (const d of folds) { d.querySelector('summary').click(); await new Promise(r => setTimeout(r, 30)); if (d.open) opened++; if ([...d.children].some(c => c.tagName !== 'SUMMARY' && c.getBoundingClientRect().height > 10)) text++; d.querySelector('summary').click() }
        window.dispatchEvent(new Event('beforeprint')); const printOpen = folds.filter(d => d.open).length; window.dispatchEvent(new Event('afterprint'))
        return { long, n: folds.length, shut, small, opened, text, printOpen, after: folds.filter(d => d.open).length }
      })
      rows.push({ f, ...m, errs: errs.length }); await p.close()
    }
    const folds = rows.reduce((a, r) => a + r.n, 0), bad = rows.filter(r => r.long.length || r.shut !== r.n || r.small || r.opened !== r.n || r.text !== r.n || r.printOpen !== r.n || r.after || r.errs)
    ok(folds >= 12 && bad.length === 0, `L29: ${folds} folded explanations on 5 pages, all closed at rest, handle >= 44 px, each opens and shows its text, print opens all; paragraphs over 140 characters on screen 0; failing ${bad.length} ${bad.slice(0, 2).map(r => r.f + ' ' + JSON.stringify(r).slice(0, 160)).join(' | ')}`)
  }
  // L30-L32 (PRD-59 8.9, 8.10)
  //  L30 every step says where it happens: In Indonesia / In Abu Dhabi / Online, in its head (visible while closed).
  //  L31 the info button of a field inside a step lists THAT step's facts as rows (never a definition of the field);
  //      its heading names the step; the "Lokasi" rows equal the step's own place, and in EN no Indonesian is left.
  //  L32 a school child has the attestation chain as steps in Indonesia, before school registration.
  for (const f of ['pindah-abudhabi', 'visa-keluarga-uae']) {
    const { p, errs } = await page(390, 844)
    await p.goto(BASE + '/games/' + f + '.html', { waitUntil: 'load' }); await sleep(400)
    await p.evaluate(() => window.UAEI18N.set('id')); await sleep(400)
    const m = await p.evaluate(async () => {
      const steps = [...document.querySelectorAll('.u-step')], tags = {}, noTag = [], flat = x => x.replace(/\s+/g, ' ').trim()
      for (const s of steps) { const t = s.querySelector('.u-step-head [class*="u-at-"]'); if (!t || !t.getBoundingClientRect().height) noTag.push(s.dataset.id); else tags[t.textContent] = (tags[t.textContent] || 0) + 1 }
      const tips = [...document.querySelectorAll('.u-step-body .u-tip[data-k]')].filter(x => !/^(status|actual|note|terms)$/.test(x.dataset.k))
      const generic = [], wrongHead = [], wrongPlace = []
      for (const t of tips) {
        t.click(); const dl = document.getElementById('u-tipbox-dl'), st = t.closest('.u-step'), title = st.querySelector('.u-step-title').textContent
        if (!dl || dl.hidden || !dl.children.length) generic.push(st.dataset.id + '/' + t.dataset.k)
        if (!document.getElementById('u-tipbox-h').textContent.includes(title)) wrongHead.push(st.dataset.id + '/' + t.dataset.k)
        if (t.dataset.k === 'where') { const dd = flat(t.closest('div').querySelector('dd').innerText.split('\n')[0]); if (dd && !flat(dl.textContent).includes(dd.slice(0, 24))) wrongPlace.push(st.dataset.id + ' [' + dd.slice(0, 30) + ']') }
      }
      const ids = steps.map(s => s.dataset.id), at = id => { const s = steps.find(x => x.dataset.id === id); return s ? s.querySelector('[class*="u-at-"]').textContent : null }
      return { n: steps.length, noTag, tags, tips: tips.length, generic, wrongHead, wrongPlace, ids, chain: ['c-school-docs-1', 'c-school-dinas-1', 'c-school-ahu-1', 'c-school-kemlu-1', 'c-school-uae-1'].map(at), reg: at('f-school') }
    })
    ok(m.n >= 20 && m.noTag.length === 0 && Object.keys(m.tags).every(k => /^(Di Indonesia|Di Abu Dhabi|Online)$/.test(k)) && m.tags['Di Indonesia'] >= 5 && m.tags['Di Abu Dhabi'] >= 5, `L30 ${f}: ${m.n} steps, each tagged with its place ${JSON.stringify(m.tags)}; untagged ${m.noTag.length} ${m.noTag.slice(0, 3).join(', ')}`)
    ok(m.tips >= 150 && m.generic.length === 0 && m.wrongHead.length === 0 && m.wrongPlace.length === 0, `L31 ${f}: ${m.tips} field tooltips inside steps, each lists its own step's facts; generic ${m.generic.length} ${m.generic.slice(0, 3).join(', ')}, heading without the step ${m.wrongHead.length}, place not the step's ${m.wrongPlace.length} ${m.wrongPlace.slice(0, 3).join(', ')}`)
    if (f === 'visa-keluarga-uae') {
      const i = id => m.ids.indexOf(id)
      ok(m.chain.every(x => x === 'Di Indonesia') && m.reg === 'Di Abu Dhabi' && i('c-school-docs-1') < i('c-school-dinas-1') && i('c-school-dinas-1') < i('c-school-ahu-1') && i('c-school-ahu-1') < i('c-school-kemlu-1') && i('c-school-kemlu-1') < i('c-school-uae-1') && i('c-school-uae-1') < i('f-school'),
        `L32: school papers are attested in Indonesia in order (school, Dinas, Kemenkum, Kemlu, UAE Embassy: ${m.chain.join(', ')}) before registration (${m.reg})`)
    }
    // EN: tooltip of every 7th step, no Indonesian word left
    await p.evaluate(() => window.UAEI18N.set('en')); await sleep(500)
    const en = await p.evaluate(async () => {
      const W = /\b(yang|dan|atau|untuk|dengan|tidak|belum|sudah|dari|pada|bisa|harus|oleh|akan|tiap|bila|lewat|biaya|berkas|langkah|tempat|alamat|sumber|dicek|perkiraan|sendiri)\b/i
      const tips = [...document.querySelectorAll('.u-step-body .u-tip[data-k]')].filter((x, i) => !/^(status|actual|note|terms|sources)$/.test(x.dataset.k) && i % 7 === 0), left = []
      for (const t of tips) { t.click(); await new Promise(r => setTimeout(r, 60)); const box = document.getElementById('u-tipbox'), body = t.closest('.u-step').textContent, bad = [box.querySelector('strong'), ...box.querySelectorAll('dt,dd')].map(e => e.textContent).find(x => W.test(x) && !body.includes(x.replace(/ \([^)]*\)$/, ''))); if (bad) left.push(t.closest('.u-step').dataset.id + '/' + t.dataset.k + ': ' + bad.slice(0, 60)) }
      return { n: tips.length, left, tag: [...new Set([...document.querySelectorAll('.u-step-head [class*="u-at-"]')].map(e => e.textContent))] }
    })
    ok(en.n >= 20 && en.left.length === 0 && en.tag.every(x => /^(In Indonesia|In Abu Dhabi|Online)$/.test(x)), `L31 ${f} EN: ${en.n} tooltips sampled, Indonesian left in ${en.left.length} ${en.left.slice(0, 3).join(' | ')}; place tags ${en.tag.join(', ')}`)
    ok(errs.length === 0, `L30-L32 ${f}: page errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  // L33 (PRD-59 8.12): the step list comes sooner and can be filtered by place.
  //  - on a phone the first step of the family page starts within two screens of the top (it was 3371 px down);
  //  - a place chip shows only steps with that tag, its number is the count of steps not done, the choice survives
  //    a reload, and "Semua tempat" brings every step back.
  for (const f of ['pindah-abudhabi', 'visa-keluarga-uae']) {
    const { p, errs } = await page(390, 844)
    await p.goto(BASE + '/games/' + f + '.html', { waitUntil: 'load' }); await sleep(400)
    await p.evaluate(() => window.UAEI18N.set('id')); await sleep(400)
    const m = await p.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), tagsOf = () => [...document.querySelectorAll('.u-step .u-step-head [class*="u-at-"]')].map(e => e.textContent)
      const all = tagsOf().length, y = Math.round(document.querySelector('.u-step').getBoundingClientRect().top + scrollY), out = { all, y, rows: [] }
      for (const v of ['ae', 'id', 'on']) {
        const c = document.querySelector('[data-act="place"][data-v="' + v + '"]'); if (!c) { out.rows.push({ v, missing: true }); continue }
        const label = c.textContent.replace(/ \(\d+\)$/, ''), n = +(c.textContent.match(/\((\d+)\)$/) || [])[1], h = c.getBoundingClientRect().height
        c.click(); await wait(150); const t = tagsOf()
        out.rows.push({ v, label, n, h: Math.round(h), shown: t.length, pure: t.every(x => x === label), pressed: document.querySelector('[data-act="place"][data-v="' + v + '"]').getAttribute('aria-pressed'), empty: document.querySelectorAll('.u-phase').length ? [...document.querySelectorAll('.u-phase')].filter(s => !s.querySelector('.u-step')).length : 0 })
      }
      return out
    })
    await p.reload({ waitUntil: 'load' }); await sleep(600)
    const kept = await p.evaluate(async () => { const on = document.querySelector('[data-act="place"][aria-pressed="true"]'), v = on && on.dataset.v; document.querySelector('[data-act="place"][data-v="all"]').click(); await new Promise(r => setTimeout(r, 150)); return { v, back: document.querySelectorAll('.u-step').length } })
    const bad = m.rows.filter(r => r.missing || r.shown !== r.n || !r.pure || r.pressed !== 'true' || r.h < 44 || r.empty)
    ok(bad.length === 0 && m.rows.reduce((a, r) => a + r.shown, 0) === m.all && kept.v === 'on' && kept.back === m.all, `L33 ${f}: place chips ${m.rows.map(r => `${r.label} ${r.shown}/${r.n}`).join(', ')} of ${m.all} steps, only their own tag, no empty section; choice kept after reload (${kept.v}), all ${kept.back} back; failing ${bad.length} ${JSON.stringify(bad[0] || '')}`)
    if (f === 'visa-keluarga-uae') ok(m.y <= 1700, `L33: first step of the family page starts at ${m.y} px on a 390x844 phone (two screens = 1688)`)
    ok(errs.length === 0, `L33 ${f}: page errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  // L34 (PRD-59 8.13): packing list has a group map, folding groups and a "not packed yet" filter;
  // the licence page opens with its four actions and practice comes before the long step map.
  {
    const { p, errs } = await page(390, 844)
    await p.goto(BASE + '/games/koper-uae.html', { waitUntil: 'load' }); await sleep(500)
    await p.evaluate(() => { localStorage.removeItem('dunia-uae-koper-v1'); window.UAEI18N.set('id') }); await p.reload({ waitUntil: 'load' }); await sleep(600)
    const k = await p.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), q = s => [...document.querySelectorAll(s)]
      const nav = q('#kg-nav a'), secs = q('#groups .u-kg'), o = { nav: nav.length, secs: secs.length, small: nav.filter(a => a.getBoundingClientRect().height < 44).length }
      const id = secs[0].id.slice(3), items = q('#' + secs[0].id + ' .u-kp').length
      o.navCount = nav[0].textContent.includes('0 dari ' + q('#' + secs[0].id + ' input[type=checkbox]').length)
      document.querySelector('[data-kg="' + id + '"]').click(); await wait(120)
      const h = document.querySelector('[data-kg="' + id + '"]')
      o.folded = h.getAttribute('aria-expanded') === 'false' && q('#kg-' + id + ' .u-kp').every(e => e.getBoundingClientRect().height === 0); o.headH = Math.round(h.getBoundingClientRect().height)
      o.id = id; o.items = items; return o
    })
    await p.reload({ waitUntil: 'load' }); await sleep(600)
    const k2 = await p.evaluate(async id => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), q = s => [...document.querySelectorAll(s)], o = {}
      o.kept = document.querySelector('[data-kg="' + id + '"]').getAttribute('aria-expanded') === 'false'
      document.querySelector('[data-kg-go="' + id + '"]').click(); await wait(150)
      o.opened = q('#kg-' + id + ' .u-kp').some(e => e.getBoundingClientRect().height > 0)
      const all = q('#groups .u-kp').length, box = document.querySelector('#kg-' + id + ' input[type=checkbox]'), bid = box.id
      box.click(); await wait(120); o.navOne = document.querySelector('[data-kg-go="' + id + '"]').textContent.includes('1 dari ')
      document.getElementById('kp-todo').click(); await wait(120)
      o.hidden = !document.getElementById(bid) && q('#groups .u-kp').length === all - 1 && document.getElementById('kp-todo').getAttribute('aria-pressed') === 'true'
      document.getElementById('kp-todo').click(); await wait(120); o.back = q('#groups .u-kp').length === all && document.getElementById(bid).checked
      document.getElementById(bid).click(); return o
    }, k.id)
    ok(k.nav === k.secs && k.nav >= 8 && k.small === 0 && k.navCount, `L34 koper: group map ${k.nav} entries for ${k.secs} groups, each 44 px or more (${k.small} smaller), count matches the group`)
    ok(k.folded && k.headH >= 44 && k2.kept && k2.opened, `L34 koper: a group folds (${k.items} rows gone, head ${k.headH} px), stays folded after reload (${k2.kept}), the map opens it again (${k2.opened})`)
    ok(k2.navOne && k2.hidden && k2.back, `L34 koper: a ticked row counts in the map (${k2.navOne}), "Belum siap saja" hides it (${k2.hidden}) and brings it back (${k2.back})`)
    ok(errs.length === 0, `L34 koper: page errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  {
    const { p, errs } = await page(390, 844), vis = id => p.evaluate(id => { const e = document.getElementById(id); return !!e && e.getBoundingClientRect().height > 0 }, id)
    const open = async () => { await p.goto(BASE + '/games/ujian-sim-abudhabi.html', { waitUntil: 'load' }); await sleep(600); await p.evaluate(() => window.UAEI18N.set('id')); await sleep(300) }
    await open()
    const m = await p.evaluate(() => { const q = [...document.querySelectorAll('.u-quick > *')], y = e => Math.round(e.getBoundingClientRect().top + scrollY); return { n: q.length, small: q.filter(e => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44).length, quickY: y(document.querySelector('.u-quick')), topicsY: y(document.getElementById('topics-h')), journeyY: y(document.getElementById('journey-h')), wide: document.documentElement.scrollWidth > innerWidth } })
    ok(m.n === 4 && m.small === 0 && m.quickY < 844 && !m.wide, `L34 SIM: ${m.n} start actions on the first screen (y ${m.quickY}), ${m.small} under 44 px, no sideways scroll`)
    ok(m.topicsY < m.journeyY && m.topicsY <= 1688, `L34 SIM: practice by topic at ${m.topicsY} px, before the step map at ${m.journeyY} px (it was after it, at about 1900)`)
    await p.click('.u-quick a'); await sleep(500)
    const near = await p.evaluate(() => Math.round(document.getElementById('topics-h').getBoundingClientRect().top))
    const res = [`topics ${near >= 0 && near < 400}`]
    for (const [act, view] of [['exam', 'v-quiz'], ['process', 'v-process'], ['signs', 'v-signs']]) { await open(); await p.click('.u-quick [data-act="' + act + '"]'); await sleep(500); if (act === 'exam') { await p.click('#exam-go'); await sleep(400) } res.push(act + ' ' + (await vis(view))) }
    ok(res.every(r => r.endsWith('true')), `L34 SIM: each start action leads to its screen: ${res.join(', ')}`)
    ok(errs.length === 0, `L34 SIM: page errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  // L35 (PRD-59 8.14): page title readable in full, the quiz's Next button always on screen, the phase map in
  // one row on a tablet, page tools after the step list.
  {
    const cut = []
    for (const f of ['relokasi-uae', 'pindah-abudhabi', 'visa-keluarga-uae', 'koper-uae', 'ujian-sim-abudhabi']) for (const lang of ['id', 'en']) {
      const { p } = await page(390, 844); await p.goto(BASE + '/games/' + f + '.html', { waitUntil: 'load' }); await sleep(400); await p.evaluate(l => window.UAEI18N.set(l), lang); await sleep(350)
      const t = await p.evaluate(() => { const e = document.querySelector('.u-top-title'), r = e.getBoundingClientRect(), bar = document.querySelector('.u-top').getBoundingClientRect(); return { cut: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1, h: Math.round(bar.height), txt: e.textContent, in: r.top >= bar.top && r.bottom <= bar.bottom + 1 } })
      if (t.cut || !t.in || t.h > 76) cut.push(f + ' ' + lang + ' "' + t.txt + '" bar ' + t.h); await p.close()
    }
    ok(cut.length === 0, `L35: page title shown in full in the top bar, 5 pages x 2 languages at 390 px; cut: ${cut.length} ${cut.join(' | ')}`)
    const { p, errs } = await page(390, 844); await p.goto(BASE + '/games/ujian-sim-abudhabi.html', { waitUntil: 'load' }); await sleep(600); await p.evaluate(() => window.UAEI18N.set('id')); await sleep(300)
    await p.evaluate(() => document.querySelector('#topics button, #topics [data-act]').click()); await sleep(700)
    const seen = () => p.evaluate(() => { const r = document.getElementById('q-next').getBoundingClientRect(); return r.top >= 60 && r.bottom <= innerHeight && r.height >= 44 })
    const before = await seen()
    await p.evaluate(() => document.querySelector('#q-opts button, #q-opts [role="radio"]').click()); await sleep(600)
    const after = await seen(), dis = await p.evaluate(() => document.getElementById('q-next').disabled)
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await sleep(300)
    const clear = await p.evaluate(() => { const n = document.querySelector('.u-qnav').getBoundingClientRect(), e = document.getElementById('q-explain').getBoundingClientRect(); return e.bottom <= n.top + 1 })
    ok(before && after && !dis && clear, `L35 SIM quiz: Next on screen before an answer (${before}) and after it (${after}, enabled ${!dis}); at the page end the explanation is not under the bar (${clear})`)
    ok(errs.length === 0, `L35 SIM quiz: page errors ${errs.length} ${errs[0] || ''}`); await p.close()
    const t = await page(800, 1280); await t.p.goto(BASE + '/games/visa-keluarga-uae.html', { waitUntil: 'load' }); await sleep(700)
    const rows = await t.p.evaluate(() => ({ tops: new Set([...document.querySelectorAll('#pmap li')].map(e => Math.round(e.getBoundingClientRect().top))).size, n: document.querySelectorAll('#pmap li').length, spill: [...document.querySelectorAll('#pmap .u-pmap-t')].filter(e => e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).overflowWrap !== 'normal').length, hs: new Set([...document.querySelectorAll('#pmap a')].map(e => Math.round(e.getBoundingClientRect().height))).size, tools: document.getElementById('btn-open-all').getBoundingClientRect().top > document.querySelector('.u-step').getBoundingClientRect().top, wide: document.documentElement.scrollWidth > innerWidth }))
    ok(rows.tops === 1 && !rows.wide && rows.spill === 0 && rows.hs === 1, `L35: tablet 800 px, the ${rows.n} phases of the family page sit in ${rows.tops} row, no sideways scroll, names that split a word or spill ${rows.spill}, card heights ${rows.hs}`)
    ok(rows.tools, `L35: page tools (open all, backup, restore) come after the first step (${rows.tools})`)
    await t.p.close()
  }
} finally { await b.close() }
console.log(`qa-prd59-uae: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
