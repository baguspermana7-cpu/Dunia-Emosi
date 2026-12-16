#!/usr/bin/env node
// PRD-81b in a real browser: Buku Kartu (album), Paket Kartu (the prize of a won gym) and Tim Buatanku (a team built
// from the album). Laws:
//   B1 the album holds every species of the game's database (>= 1000, owner 2026-12-16); a fresh child owns exactly
//      the cards of the team in use, and the mode screen shows "n / N"
//   B2 a won gym (result() of a finished duel) opens a pack of 3 face-down cards: 2 from the gym's team, the ones the
//      child did not have first, and 1 wild card from the whole database (not owned yet); new = min(2, team cards not
//      owned) + 1, and the album grows by exactly that many
//   B3 a real tap turns each card over; new ones say BARU; after the last, Selesai + Buku Kartu appear
//   B4 the album survives a reload; prizes of one gym give every card of its team before any copy, and the wild card
//      is a species not owned yet
//   B5 the album lists every catalog card once; owned = a button >= 48 px that opens the large card, not owned = a
//      silhouette that is not a button
//   B6 Susun timmu: Simpan only at 6 picks; the next duel's jagoan are exactly those 6 and have the same numbers as
//      every card (fair: hp MON_HP, the attack damage of GCCards.ATTACKS)
//   B7 at 390x844, 844x390, 1280x800 and 320x568 on every 81b screen: no cut text, no sideways scroll, targets >= 48 px,
//      0 emoji, 0 page errors
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd81b-album.mjs [shots dir]
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SHOTS = process.argv[2] || ''
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const EMOJI = /\p{Extended_Pictographic}/u

async function tap (p, sel) {
  for (let i = 0; i < 6; i++) {
    const el = await p.$(sel)
    if (el) { await el.evaluate(e => e.scrollIntoView({ block: 'center', inline: 'nearest' })); const r = await el.boundingBox(); if (r) { await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return true } }
    await sleep(150)
  }
  return false
}
async function openCards (p) {
  await p.goto(BASE + '/games/gym-pokemon.html', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(900)
  await p.evaluate(() => { const o = document.getElementById('pkg-overlay'); if (o && getComputedStyle(o).display !== 'none') document.querySelector('#pkg-grid .pkg-card').click() })
  await sleep(300)
  await p.evaluate(() => window.GymCard.open({}))
  await p.waitForSelector('#gc-root [data-scr="mode"]', { timeout: 8000 })
}
// layout probe of the screen on show (B7)
const probe = p => p.evaluate(src => {
  const root = document.getElementById('gc-root'), bad = []
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' }
  root.querySelectorAll('.gm-plate b, .gm-plate small, .gc-alb-slot b, .gc-pk-new, .gc-bar h2, .gc-bar .gc-muted, .gc-btn, .gc-pack b').forEach(e => {
    if (vis(e) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) bad.push('cut ' + e.className + ' "' + e.textContent.slice(0, 24) + '"')
  })
  // clipped by the frame around it (overflow hidden): the 844x390 poster cut "Lencana 0 / 105" to "Lencana 0 / 10"
  root.querySelectorAll('.gm-plate > *, .gc-alb-slot b, .gc-pack b').forEach(e => { const box = e.closest('.gc-mode, .gc-alb-slot, .gc-pack'); if (!vis(e) || !box) return
    const r = e.getBoundingClientRect(), R = box.getBoundingClientRect(); if (r.right > R.right + 1 || r.left < R.left - 1 || r.bottom > R.bottom + 1) bad.push('clipped ' + e.tagName + ' "' + e.textContent.slice(0, 24) + '"') })
  root.querySelectorAll('button').forEach(b => { if (!vis(b)) return; const r = b.getBoundingClientRect(); if (r.width < 47.5 || r.height < 47.5) bad.push('small ' + b.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)) })
  const sc = root.querySelector('.gc-screen'); if (sc && sc.scrollWidth > sc.clientWidth + 1) bad.push('sideways ' + sc.scrollWidth + '>' + sc.clientWidth)
  if (new RegExp(src, 'u').test(root.innerText)) bad.push('emoji')
  return bad
}, EMOJI.source)

const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
try {
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800], [320, 568]]) {
    const c = await b.createBrowserContext(), p = await c.newPage(), errs = [], lay = []
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 140)))
    await p.setViewport({ width: w, height: h })
    await p.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
    await openCards(p)
    const full = w === 390
    const look = async name => { await sleep(450); (await probe(p)).forEach(x => lay.push(name + ': ' + x)); if (SHOTS) await p.screenshot({ path: `${SHOTS}/81b-${name}-${w}x${h}.png` }) }
    await look('mode')

    // B1 seed
    const s1 = await p.evaluate(() => { const s = GymCard.save(), cat = GymCard.catalog(), own = Object.keys(s.album || {}), alb = document.querySelector('#gc-root .gc-mode-alb')
      return { own: own.length, inCat: own.every(x => cat.includes(x)), N: cat.length, dex: (window.GCDex || []).length, uniq: new Set(cat).size, text: alb ? alb.textContent : '' } })
    // owner 2026-12-16 "Buku kartu kok cuma 500an, harusnya database pokemon ada 1000an": every species of POKEMON_DB
    if (full) ok(s1.own >= 6 && s1.inCat && s1.dex >= 1000 && s1.N >= s1.dex && s1.uniq === s1.N && s1.text.includes(s1.own + ' / ' + s1.N), `B1 fresh album: ${s1.own} cards owned (all in the catalog of ${s1.N}, database ${s1.dex} species, ${s1.uniq} unique); poster says "${s1.text.replace(/\s+/g, ' ').trim()}"`)

    // B5 album
    await tap(p, '#gc-root [data-act="album"]'); await p.waitForSelector('#gc-root [data-scr="album"]')
    await look('album')
    if (full) {
      const a = await p.evaluate(() => { const slots = [...document.querySelectorAll('#gc-root .gc-alb > *')], own = slots.filter(e => e.matches('button.own')), not = slots.filter(e => !e.matches('button'))
        return { n: slots.length, own: own.length, not: not.length, small: own.filter(e => e.getBoundingClientRect().height < 48).length, notFocus: not.every(e => e.tabIndex < 0 && !e.querySelector('button')), uniq: new Set(own.map(e => e.dataset.slug)).size, cat: GymCard.catalog().length, owned: Object.keys(GymCard.save().album).length } })
      await tap(p, '#gc-root .gc-alb-slot.own')
      await p.waitForSelector('#gc-root .gc-over .gk', { timeout: 4000 }).catch(() => {})
      const big = await p.evaluate(() => { const g = document.querySelector('#gc-root .gc-over .gk'); return g ? { label: g.getAttribute('aria-label'), w: Math.round(g.getBoundingClientRect().width) } : null })
      const first = await p.evaluate(() => document.querySelector('#gc-root .gc-alb-slot.own').getAttribute('aria-label'))
      await look('album-card')
      await tap(p, '#gc-root .gc-over [data-act="close"]'); await sleep(200)
      const closed = await p.evaluate(() => !document.querySelector('#gc-root .gc-over'))
      ok(a.n === a.cat && a.own === a.owned && a.own + a.not === a.n && !a.small && a.notFocus && big && big.label.startsWith(first + ',') && big.w > 150 && closed,
        `B5 album: ${a.n} slots for ${a.cat} catalog cards, ${a.own} owned buttons (${a.small} under 48 px), ${a.not} silhouettes not buttons; tap opens "${big && big.label}" ${big && big.w} px wide; Tutup closes: ${closed}`)
    }
    await tap(p, '#gc-root [data-act="start-mode"]'); await p.waitForSelector('#gc-root [data-scr="mode"]')

    // B2 + B3: a real adventure duel against the first gym, finished as a win, then result()
    await tap(p, '#gc-root [data-act="adv"]'); await p.waitForSelector('#gc-root [data-scr="team"]')
    await look('team')
    await tap(p, '#gc-root [data-act="team-next"]'); await p.waitForSelector('#gc-root [data-scr="list"]')
    const tid = await p.evaluate(() => document.querySelector('#gc-root .gc-tcard[aria-disabled="false"]').dataset.tid)
    await tap(p, `#gc-root .gc-tcard[data-tid="${tid}"]`); await tap(p, '#gc-root [data-act="start"]')
    await p.waitForFunction(() => GymCard.state() && GymCard.state().players, { timeout: 8000 })
    // TRAINERS is a top-level const of gym-pokemon.html (global lexical scope, not a window property)
    const before = await p.evaluate(t => { const a = GymCard.save().album, team = [...new Set(TRAINERS.find(x => x.id === t).team.map(m => m.slug))]
      return { owned: Object.keys(a).length, unowned: team.filter(s => !a[s]).length } }, tid)
    await p.waitForFunction(() => !GymCard.busy(), { timeout: 15000 }).catch(() => {})
    await p.evaluate(() => { const st = GymCard.state(); st.phase = 'over'; st.winner = 0; st.players[0].right = 4; st.players[0].wrong = 0; GymCard._result() })
    await p.waitForSelector('#gc-root [data-scr="pack"]', { timeout: 8000 })
    await look('pack')
    const pk = await p.evaluate(() => ({ cards: document.querySelectorAll('#gc-root .gc-pk-card').length, down: document.querySelectorAll('#gc-root .gc-pk-card:not(.open)').length, owned: Object.keys(GymCard.save().album).length }))
    const want = Math.min(2, before.unowned) + 1
    if (full) ok(pk.cards === 3 && pk.down === 3 && pk.owned - before.owned === want, `B2 won gym ${tid}: pack of ${pk.cards}, ${pk.down} face down; album ${before.owned} -> ${pk.owned} (+${pk.owned - before.owned}, team cards not owned ${before.unowned}, want +${want})`)
    for (let i = 0; i < 3; i++) { await tap(p, `#gc-root .gc-pk-card[data-i="${i}"]`); await sleep(260) }
    await p.waitForSelector('#gc-root [data-scr="pack"] [data-act="pk-done"]', { timeout: 4000 }).catch(() => {})
    await sleep(900)
    await look('pack-open')
    const fl = await p.evaluate(() => ({ open: document.querySelectorAll('#gc-root .gc-pk-card.open').length, news: document.querySelectorAll('#gc-root .gc-pk-card.new').length, baru: [...document.querySelectorAll('#gc-root .gc-pk-new')].filter(e => e.textContent === 'BARU').length,
      done: !!document.querySelector('#gc-root [data-act="pk-done"]'), alb: !!document.querySelector('#gc-root .gc-dock [data-act="album"]'),
      faces: [...document.querySelectorAll('#gc-root .gc-pk-face .gk')].filter(g => { const r = g.getBoundingClientRect(); return r.width > 60 }).length }))
    if (full) ok(fl.open === 3 && fl.news === want && fl.baru === want && fl.done && fl.alb && fl.faces === 3, `B3 taps: ${fl.open} turned, ${fl.baru} BARU (want ${want}), faces drawn ${fl.faces}, Selesai ${fl.done}, Buku Kartu ${fl.alb}`)

    if (full) {
      // B4 reload keeps the album; one gym's prizes give its whole team before any copy
      const n0 = await p.evaluate(() => Object.keys(GymCard.save().album).length)
      await openCards(p)
      const n1 = await p.evaluate(() => Object.keys(GymCard.save().album).length)
      const ex = await p.evaluate(t => { const out = []
        for (let k = 0; k < 6; k++) { const a0 = { ...GymCard.save().album }, r = GymCard._reward(t); out.push(r.cards.map(c => (c.isNew ? 'N' : 'o') + (a0[c.slug] ? 1 : 0) + (c.wild ? 'w' : '')).join('')) }
        return out }, tid)
      // a card marked new must not have been owned, and once a prize has an old card every later prize has no new card
      // team part = the first two cards; the wild card (w) must always be a new species while the database has one left
      const team = ex.map(s => s.replace(/..w$/, '')), firstOld = team.findIndex(s => s.includes('o'))
      const lawful = ex.every(s => !/N1|o0/.test(s) && /N0w$/.test(s)) && (firstOld < 0 || team.slice(firstOld + 1).every(s => !s.includes('N')))
      ok(n1 === n0 && n1 > s1.own && lawful, `B4 reload: album ${n0} -> ${n1} after reload; 6 prizes of ${tid}: ${ex.join(' ')} (N new / o copy, digit = owned before, w = wild card)`)
      await p.evaluate(() => GymCard.open({}))
      await p.waitForSelector('#gc-root [data-scr="mode"]')
    } else {
      await tap(p, '#gc-root [data-act="pk-done"]'); await p.waitForSelector('#gc-root [data-scr="mode"]')
    }

    // B6 own team
    await tap(p, '#gc-root [data-act="adv"]'); await p.waitForSelector('#gc-root [data-scr="team"]')
    await tap(p, '#gc-root [data-act="mine"]'); await p.waitForSelector('#gc-root [data-scr="mine"]')
    const picks = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-alb-slot.own')].slice(-6).map(e => e.dataset.slug))
    const dis = []
    for (const sl of picks) { dis.push(await p.evaluate(() => document.querySelector('#gc-root [data-act="mine-save"]').disabled)); await tap(p, `#gc-root [data-slug="${sl}"]`); await sleep(60) }
    await look('mine')
    const en = await p.evaluate(() => !document.querySelector('#gc-root [data-act="mine-save"]').disabled)
    await tap(p, '#gc-root [data-act="mine-save"]'); await p.waitForSelector('#gc-root [data-scr="team"]')
    const tile = await p.evaluate(() => { const t = document.querySelector('#gc-root .gc-pack[data-pid="mine"]'); return t ? t.classList.contains('on') : null })
    await tap(p, '#gc-root [data-act="team-next"]'); await p.waitForSelector('#gc-root [data-scr="list"]')
    await tap(p, `#gc-root .gc-tcard[data-tid="${tid}"]`); await tap(p, '#gc-root [data-act="start"]')
    await p.waitForFunction(() => GymCard.state() && GymCard.state().players, { timeout: 8000 })
    const duel = await p.evaluate(() => { const st = GymCard.state(), C = window.GCCards, mons = Object.values(st.defs).filter(d => d.cat === 'mon' && d.id.startsWith('m:0:'))
      return { slugs: [...new Set(mons.map(d => d.slug))], fair: mons.every(d => d.hp === C.MON_HP && d.attacks.every((a, i) => a.dmg === C.ATTACKS[i].dmg && a.cost === C.ATTACKS[i].cost)), n: mons.length } })
    const same = duel.slugs.length === picks.length && picks.every(s => duel.slugs.includes(s))
    if (full || w === 1280) ok(dis.every(Boolean) && en && tile === true && same && duel.fair && duel.n === 6, `B6 own team: Simpan disabled before 6 (${dis.map(x => x ? 1 : 0).join('')}), enabled at 6 ${en}; tile selected ${tile}; duel jagoan ${duel.slugs.join(',')} = picks ${same}; same numbers as every card ${duel.fair}`)

    ok(!lay.length && !errs.length, `B7 ${w}x${h}: layout defects ${lay.length} ${lay.slice(0, 3).join(' | ')}; page errors ${errs.length} ${errs[0] || ''}`)
    await c.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e.stack || e).slice(0, 400)) }
await b.close()
console.log(`qa-prd81b-album: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
