#!/usr/bin/env node
// PRD-81b in a real browser: Buku Kartu (album), Paket Kartu (the prize of a won gym) and Tim Buatanku (a team built
// from the album). Laws:
//   B1 the album holds every species of the game's database (>= 1000, owner 2026-12-16); a fresh child owns exactly
//      the cards of the team in use, and the mode screen shows "n / N"
//   B2 a won gym (result() of a finished duel) opens a pack of 6 face-down cards (PRD-99, owner 2026-12-20): 3 from the
//      gym's team, the ones the child did not have first, and 3 wild cards from the whole database (not owned yet);
//      new = min(3, team cards not owned) + 3, and the album grows by exactly that many (Lawan Teman stays 3, B18)
//   B3 a real tap turns each card over; new ones say BARU; after the last, Selesai + Buku Kartu appear
//   B4 the album survives a reload; prizes of one gym give every card of its team before any copy, and the wild card
//      is a species not owned yet
//   B5 the album lists every catalog card once; owned = a button >= 48 px that opens the large card, not owned = a
//      silhouette that is still a button (v66.0k)
//   B6 Susun timmu: Simpan only at 6 picks; the next duel's jagoan are exactly those 6 and have the same numbers as
//      every card (fair: hp MON_HP, the attack damage of GCCards.ATTACKS)
//   B8 (v66.0j) the pack comes sealed; a tap tears it and the 3 cards rise. A legendary (tier 4, 79 species) is a rare
//      card: gold foil, LANGKA tag, gold rays when turned, and exactly the numbers of a common card
//   B9 the album has one tab per region with "owned / total", each seen whole and taking its own tap; a tab shows
//      exactly that region's cards (Johto = #152-#251)
//   B11 (PRD-91) search: the magnifier opens into a field; name and number filter the album; Esc closes
//   B12 (PRD-91) favourite: a heart fills with red liquid; the Favorit tab lists the card
//   B13 (v66.0k) a card not owned yet opens on a stage: face down from its slot, grows and turns to its face, Esc back
//   B14 (v66.0k) Susun timmu: a tap toggles in place, team row + Simpan in the bar, region tabs filter
//   B17 (v66.1) Susun timmu type chips: several on at once, the grid = the owned cards of the chosen types
//   B15 (v66.0k) Lawan Teman result: the winner on a wide ribbon for each side of the table
//   B16 card names are plain text (no HTML entity)
//   B18 (v66.9) a Lawan Teman duel opens a 3-card pack too, labelled for the winner, added to the album
//   B10 an attack shows its English name, and the Indonesian one under it at 40-50 % of that size, both uncut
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
  root.querySelectorAll('.gm-plate b, .gm-plate small, .gc-alb-slot b, .gc-pk-new, .gc-bar h2, .gc-bar .gc-muted, .gc-btn, .gc-pack b, .gc-gen b, .gc-gen small, .gk-en, .gk-id, .gc-rare-tag, .gc-seal-body b').forEach(e => {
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
      // v66.0k (owner 2026-12-18): a card not owned yet is still a button: it opens its card on the stage (B13)
      const a = await p.evaluate(() => { const slots = [...document.querySelectorAll('#gc-root .gc-alb > *')], own = slots.filter(e => e.matches('button.own')), not = slots.filter(e => !e.matches('.own'))
        return { n: slots.length, own: own.length, not: not.length, small: slots.filter(e => e.getBoundingClientRect().height && e.getBoundingClientRect().height < 48).length, notFocus: not.every(e => e.matches('button') && / belum punya$/.test(e.getAttribute('aria-label') || '')), uniq: new Set(own.map(e => e.dataset.slug)).size, cat: GymCard.catalog().length, owned: Object.keys(GymCard.save().album).length } })
      await tap(p, '#gc-root .gc-alb-slot.own')
      await p.waitForSelector('#gc-root .gc-over.landed .gk', { timeout: 4000 }).catch(() => {})   // measured once it has landed (v66.0k flight)
      const big = await p.evaluate(() => { const g = document.querySelector('#gc-root .gc-over .gk'); return g ? { label: g.getAttribute('aria-label'), w: Math.round(g.getBoundingClientRect().width) } : null })
      const first = await p.evaluate(() => document.querySelector('#gc-root .gc-alb-slot.own').getAttribute('aria-label'))
      await look('album-card')
      await tap(p, '#gc-root .gc-over .gc-peek-row [data-act="close"]'); await sleep(900)
      const closed = await p.evaluate(() => !document.querySelector('#gc-root .gc-over'))
      ok(a.n === a.cat && a.own === a.owned && a.own + a.not === a.n && !a.small && a.notFocus && big && big.label.startsWith(first + ',') && big.w > 150 && closed,
        `B5 album: ${a.n} slots for ${a.cat} catalog cards, ${a.own} owned buttons (${a.small} under 48 px), ${a.not} silhouettes, each a button "belum punya"; tap opens "${big && big.label}" ${big && big.w} px wide; Tutup closes: ${closed}`)
    }
    // B13 (v66.0k, owner 2026-12-18) a card not owned yet opens on a stage: it leaves its slot face down (back showing,
    // centre within 24 px of the slot), grows to the centre, turns to its face (identity at rest, >= 1.8x the slot),
    // says "Belum punya" without covering the picture, and Esc sends it back and gives the focus to its slot
    {
      const sel = '#gc-root .gc-alb button.gc-alb-slot:not(.own)'
      const el = await p.$(sel)
      if (!el) ok(false, `B13 ${w}x${h} stage: no tappable slot for a card not owned yet`)
      else {
      await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(150)
      const sr = await el.evaluate(e => { const q = (e.querySelector('.gc-alb-win') || e).getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width } })
      // the start is read by a MutationObserver in the microtask right after the card is inserted, before any frame is
      // drawn: reading it after the click returned measured a card already in flight (CI 2026-12-18: 66 px off the slot)
      await p.evaluate(() => { window.__b13 = null; const mo = new MutationObserver(() => { const c = document.querySelector('#gc-root .gc-show-card'), i = document.querySelector('#gc-root .gc-show-in')
        if (!c || !i) return; mo.disconnect(); const q = c.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(i).transform); window.__b13 = { x: q.left + q.width / 2, y: q.top + q.height / 2, back: m.m11 < -0.9 } })
        mo.observe(document.getElementById('gc-root'), { childList: true, subtree: true }) })
      const r = await el.boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2)
      await p.waitForFunction(() => window.__b13, { timeout: 4000 }).catch(() => {})
      const s0 = await p.evaluate(() => window.__b13)
      // landing is awaited, not timed: a fixed 1.3 s read a card still turning at 6x CPU
      await p.waitForFunction(() => { const o = document.querySelector('#gc-root .gc-over'), i = document.querySelector('#gc-root .gc-show-in'); return o && o.classList.contains('landed') && i && new DOMMatrix(getComputedStyle(i).transform).isIdentity }, { timeout: 6000 }).catch(() => {})
      await sleep(150)
      const s1 = await p.evaluate(() => { const c = document.querySelector('#gc-root .gc-show-card'), i = document.querySelector('#gc-root .gc-show-in'), tag = document.querySelector('#gc-root .gc-lock-tag'), win = document.querySelector('#gc-root .gc-show .gk-win'); if (!c) return null
        const q = c.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(i).transform), t = tag && tag.getBoundingClientRect(), w = win && win.getBoundingClientRect()
        return { w: q.width, cx: q.left + q.width / 2, face: m.isIdentity, landed: document.querySelector('#gc-root .gc-over').classList.contains('landed'), tag: tag && tag.textContent, cover: !!(t && w && t.bottom > w.top + 2), label: document.querySelector('#gc-root .gc-show').getAttribute('aria-label') } })
      await p.keyboard.press('Escape')
      await p.waitForFunction(() => !document.querySelector('#gc-root .gc-over'), { timeout: 4000 }).catch(() => {})   // the card flies back (520 ms; longer on a loaded machine)
      const s2 = await p.evaluate(() => ({ gone: !document.querySelector('#gc-root .gc-over'), focus: !!(document.activeElement && document.activeElement.matches('button.gc-alb-slot:not(.own)')) }))
      ok(!!s0 && s0.back && Math.hypot(s0.x - sr.x, s0.y - sr.y) <= 24 && !!s1 && s1.face && s1.landed && s1.w >= Math.min(1.8 * sr.w, 0.6 * Math.min(w, h)) && Math.abs(s1.cx - w / 2) <= w * 0.3 && s1.tag === 'Belum punya' && !s1.cover && / belum punya$/.test(s1.label) && s2.gone && s2.focus,
        `B13 ${w}x${h} stage: starts on its slot face down (${s0 && Math.round(Math.hypot(s0.x - sr.x, s0.y - sr.y))} px, back ${s0 && s0.back}), lands face up ${s1 && s1.face} ${s1 && Math.round(s1.w)} px (slot ${Math.round(sr.w)}), tag "${s1 && s1.tag}" covers picture ${s1 && s1.cover}; Esc closes ${s2.gone}, focus back on the slot ${s2.focus}`)
      }
    }
    if (full) {
      // B16 a name is plain text: POKEMON_DB stores "Farfetch&#39;d" for its own innerHTML; the album showed the entity
      const ent = await p.evaluate(() => (window.GCDex || []).filter(r => /&#?\w+;/.test(r[2])).map(r => r[2]))
      ok(ent.length === 0, `B16 card names carry no HTML entity (${ent.length}: ${ent.slice(0, 3).join(' ')})`)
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
    await p.waitForSelector('#gc-root [data-scr="pack"]', { timeout: 12000 })
    await look('pack-sealed')
    const sealed = await p.evaluate(() => ({ seal: !!document.querySelector('#gc-root .gc-seal'), cards: document.querySelectorAll('#gc-root .gc-pk-card').length }))
    await tap(p, '#gc-root .gc-seal')
    await p.waitForFunction(() => document.querySelectorAll('#gc-root .gc-pk-card').length === 6, { timeout: 5000 }).catch(() => {})
    await look('pack')
    if (full) ok(sealed.seal && sealed.cards === 0, `B8a the prize comes sealed: booster ${sealed.seal}, cards before the tear ${sealed.cards}`)
    const pk = await p.evaluate(() => ({ cards: document.querySelectorAll('#gc-root .gc-pk-card').length, down: document.querySelectorAll('#gc-root .gc-pk-card:not(.open)').length, owned: Object.keys(GymCard.save().album).length }))
    const want = Math.min(3, before.unowned) + 3   // PRD-99 (owner 2026-12-20): a won gym opens 6 cards = 3 of its team + 3 wild
    if (full) ok(pk.cards === 6 && pk.down === 6 && pk.owned - before.owned === want, `B2 won gym ${tid}: pack of ${pk.cards}, ${pk.down} face down; album ${before.owned} -> ${pk.owned} (+${pk.owned - before.owned}, team cards not owned ${before.unowned}, want +${want})`)
    for (let i = 0; i < 6; i++) { await tap(p, `#gc-root .gc-pk-card[data-i="${i}"]`); await sleep(260) }
    await p.waitForSelector('#gc-root [data-scr="pack"] [data-act="pk-done"]', { timeout: 4000 }).catch(() => {})
    await sleep(900)
    await look('pack-open')
    const fl = await p.evaluate(() => ({ open: document.querySelectorAll('#gc-root .gc-pk-card.open').length, news: document.querySelectorAll('#gc-root .gc-pk-card.new').length, baru: [...document.querySelectorAll('#gc-root .gc-pk-new')].filter(e => e.textContent === 'BARU').length,
      done: !!document.querySelector('#gc-root [data-act="pk-done"]'), alb: !!document.querySelector('#gc-root .gc-dock [data-act="album"]'),
      faces: [...document.querySelectorAll('#gc-root .gc-pk-face .gk')].filter(g => { const r = g.getBoundingClientRect(); return r.width > 60 }).length }))
    const bi = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-pk-face .gk-an')].map(an => {
      const en = an.querySelector('.gk-en'), id = an.querySelector('.gk-id')
      return en && id ? { en: en.textContent, id: id.textContent, r: +(parseFloat(getComputedStyle(id).fontSize) / parseFloat(getComputedStyle(en).fontSize)).toFixed(2) } : { one: an.textContent }
    }))
    const known = await p.evaluate(() => new Set([].concat(...Object.values(GCCards.MOVE_EN))).size)
    if (full) ok(bi.length === 12 && bi.every(x => x.en && x.r >= 0.4 && x.r <= 0.5 && x.en !== x.id), `B10 attack names: ${bi.length} rows, English big + Indonesian small at ${[...new Set(bi.map(x => x.r))].join('/')} of its size (${bi.slice(0, 2).map(x => x.en + ' / ' + x.id).join(', ')}); ${known} fallback English names`)
    if (full) ok(fl.open === 6 && fl.news === want && fl.baru === want && fl.done && fl.alb && fl.faces === 6, `B3 taps: ${fl.open} turned, ${fl.baru} BARU (want ${want}), faces drawn ${fl.faces}, Selesai ${fl.done}, Buku Kartu ${fl.alb}`)

    if (full) {
      // B8b a legendary as the wild card
      const rare = await p.evaluate(() => { const a = GymCard.save().album, r = GCDex.filter(x => x[5] === 4); const pick = r.find(x => !a[x[1]]); return { slug: pick[1], n: r.length } })
      await p.evaluate((t, s) => GymCard._reward(t, s), tid, rare.slug)
      await tap(p, '#gc-root .gc-seal')
      await p.waitForSelector('#gc-root .gc-pk-card[data-i="3"]', { timeout: 5000 })
      await sleep(700)
      await tap(p, '#gc-root .gc-pk-card[data-i="3"]'); await sleep(1500)
      await look('pack-rare')
      const rr = await p.evaluate(() => { const c = document.querySelector('#gc-root .gc-pk-card[data-i="3"]'), ray = c.querySelector('.gc-pk-rays'), C = GCCards
        const m = c.querySelector('.gk'), mon = s => C.mon({ slug: s, name: s, type: 'psychic' }, 1, 0)
        return { rare: c.classList.contains('rare'), foil: !!c.querySelector('.gk-rare .gk-foil'), tag: (c.querySelector('.gc-rare-tag') || {}).textContent, rays: ray ? +getComputedStyle(ray).opacity : -1,
          cat: GymCard.catalog().length, fair: JSON.stringify(mon('mewtwo').attacks.map(a => [a.dmg, a.cost])) === JSON.stringify(mon('abra').attacks.map(a => [a.dmg, a.cost])) && mon('mewtwo').hp === mon('abra').hp } })
      ok(rr.rare && rr.foil && rr.tag === 'LANGKA' && rr.rays > 0.9 && rare.n === 79 && rr.fair, `B8b ${rare.slug} as the wild card: rare ${rr.rare}, gold foil ${rr.foil}, tag "${rr.tag}", rays opacity ${rr.rays}; ${rare.n} legendaries in the database; same numbers as a common card ${rr.fair}`)
      // B9 region tabs
      await p.evaluate(() => GymCard.open({})); await p.waitForSelector('#gc-root [data-scr="mode"]')
      await tap(p, '#gc-root [data-act="album"]'); await p.waitForSelector('#gc-root .gc-gen')
      const tabs = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-gen')].map(t => t.textContent))
      // every tab is seen whole and takes the tap itself (v66.0j: the row shrank to 14 px and album cards covered it)
      const tabHit = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-gen')].filter(t => { t.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        const r = t.getBoundingClientRect(), row = t.parentNode.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        return r.height < 47.5 || row.height < r.height - 1 || !e || !t.contains(e) }).map(t => t.dataset.g))
      await tap(p, '#gc-root .gc-gen[data-g="2"]'); await sleep(300)
      await look('album-johto')
      const jo = await p.evaluate(() => { const sl = [...document.querySelectorAll('#gc-root .gc-alb > *')], nums = sl.map(e => (e.querySelector('.gc-alb-no') || e.querySelector('b')).textContent)
        return { n: sl.length, first: nums[0], last: nums[nums.length - 1], on: (document.querySelector('#gc-root .gc-gen.on') || {}).dataset.g } })
      const sumOk = tabs.length === 11 && /Favorit/.test(tabs[10]) && /\/ 1031$/.test(tabs[0]) && /Johto.*\/ 100$/.test(tabs[2]) && /Kanto.*\/ 151$/.test(tabs[1])
      // B11 search: the magnifier opens into a field; "pika" leaves Pikachu-named cards only, "#25" the card no. 25
      await tap(p, '#gc-root .gc-gen[data-g="0"]'); await sleep(250)
      await tap(p, '#gc-root .dk-search-btn'); await sleep(450)
      const sOpen = await p.evaluate(() => { const w = document.querySelector('#gc-root .gc-alb-search'); return { open: w.classList.contains('open'), focus: document.activeElement === w.querySelector('input'), fw: Math.round(w.querySelector('.dk-search-frame').getBoundingClientRect().width), ww: Math.round(w.getBoundingClientRect().width) } })
      await p.keyboard.type('pika'); await sleep(500)
      const sPika = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-alb > .gc-alb-slot')].map(e => e.getAttribute('aria-label') || (e.querySelector('b') || {}).textContent))
      const sNames = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-alb > .gc-alb-slot')].map(e => (e.querySelector('.gc-alb-no') || e.querySelector('b')).textContent))
      await p.evaluate(() => { const i = document.querySelector('#gc-root .gc-alb-search input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })) })
      await p.keyboard.type('#25'); await sleep(500)
      const s25 = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-alb > .gc-alb-slot')].map(e => (e.querySelector('.gc-alb-no') || e.querySelector('b')).textContent))
      await p.keyboard.press('Escape'); await sleep(450)
      const sShut = await p.evaluate(() => ({ open: document.querySelector('#gc-root .gc-alb-search').classList.contains('open'), n: document.querySelectorAll('#gc-root .gc-alb > .gc-alb-slot').length }))
      ok(sOpen.open && sOpen.focus && sOpen.fw >= sOpen.ww - 2 && sPika.length >= 1 && sPika.length <= 12 && sNames.includes('#025') && JSON.stringify(s25) === '["#025"]' && !sShut.open && sShut.n === 1031,
        `B11 search opens (${JSON.stringify(sOpen)}), "pika" -> ${sPika.length} cards (${sNames.slice(0, 4).join(' ')}), "#25" -> ${JSON.stringify(s25)}, Esc closes and shows ${sShut.n}`)
      // B12 favourite: the heart on an owned card fills with liquid and the Favorit tab lists that card
      await tap(p, '#gc-root .gc-alb-slot.own'); await p.waitForSelector('#gc-root .gc-fav'); await sleep(200)
      const favSlug = await p.evaluate(() => document.querySelector('#gc-root .gc-fav').getAttribute('data-slug'))
      await tap(p, '#gc-root .gc-fav'); await sleep(900)
      await look('album-fav')
      const hv = await p.evaluate(() => { const b = document.querySelector('#gc-root .gc-fav'), l = b.querySelector('.dk-liq'); return { pressed: b.getAttribute('aria-pressed'), liq: l ? l.getAttribute('transform') : null } })
      await tap(p, '#gc-root .gc-over .gc-peek-row [data-act="close"]'); await sleep(900)
      await tap(p, '#gc-root .gc-gen[data-g="10"]'); await sleep(300)
      const favList = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-alb > .gc-alb-slot')].map(e => e.getAttribute('data-slug')))
      ok(hv.pressed === 'true' && /translate\(0 [0-9.]+\)/.test(hv.liq || '') && favList.length === 1 && favList[0] === favSlug,
        `B12 heart on ${favSlug}: pressed ${hv.pressed}, liquid ${hv.liq}; Favorit tab lists ${JSON.stringify(favList)}`)
      await tap(p, '#gc-root .gc-gen[data-g="2"]'); await sleep(300)
      ok(sumOk && tabHit.length === 0 && jo.n === 100 && jo.first === '#152' && jo.last === '#251' && jo.on === '2', `B9 tabs ${tabs.length}: ${tabs.slice(0, 3).join(' | ')}; tabs hidden or covered ${JSON.stringify(tabHit)}; Johto shows ${jo.n} cards ${jo.first}-${jo.last}`)
      await p.evaluate(() => GymCard.open({})); await p.waitForSelector('#gc-root [data-scr="mode"]')
      // B4 reload keeps the album; one gym's prizes give its whole team before any copy
      const n0 = await p.evaluate(() => Object.keys(GymCard.save().album).length)
      await openCards(p)
      const n1 = await p.evaluate(() => Object.keys(GymCard.save().album).length)
      const ex = await p.evaluate(t => { const out = []
        for (let k = 0; k < 6; k++) { const a0 = { ...GymCard.save().album }, r = GymCard._reward(t); out.push(r.cards.map(c => (c.isNew ? 'N' : 'o') + (a0[c.slug] ? 1 : 0) + (c.wild ? 'w' : '')).join('')) }
        return out }, tid)
      // a card marked new must not have been owned, and once a prize has an old card every later prize has no new card
      // team part = the first three cards (PRD-99: a won gym is 3 team + 3 wild); the wild cards (w) must always be new species while the database has some left
      const team = ex.map(s => s.replace(/(..w){3}$/, '')), firstOld = team.findIndex(s => s.includes('o'))
      const lawful = ex.every(s => !/N1|o0/.test(s) && /(N0w){3}$/.test(s)) && (firstOld < 0 || team.slice(firstOld + 1).every(s => !s.includes('N')))
      ok(n1 === n0 && n1 > s1.own && lawful, `B4 reload: album ${n0} -> ${n1} after reload; 6 prizes of ${tid}: ${ex.join(' ')} (N new / o copy, digit = owned before, w = wild card)`)
      await p.evaluate(() => GymCard.open({}))
      await p.waitForSelector('#gc-root [data-scr="mode"]')
    } else {
      await tap(p, '#gc-root [data-act="pk-done"]'); await p.waitForSelector('#gc-root [data-scr="mode"]')
    }

    // B6 own team
    await tap(p, '#gc-root [data-act="adv"]'); await p.waitForSelector('#gc-root [data-scr="team"]')
    await tap(p, '#gc-root [data-act="mine"]'); await p.waitForSelector('#gc-root [data-scr="mine"]')
    // B14 (v66.0k, owner 2026-12-18 "simpan tim tidak bisa, not responding"; 1,031 cards need region tabs): a tap
    // toggles the card IN PLACE (the grid is the same node, no rebuild), the team row shows it, Simpan stays in the bar and
    // says how many are missing; the region tabs list only regions with owned cards and filter the grid
    {
      await p.evaluate(() => { window.__grid = document.querySelector('#gc-root [data-scr="mine"] .gc-alb') })
      const sl0 = await p.evaluate(() => document.querySelector('#gc-root .gc-alb .gc-alb-slot.own:not(.on)').dataset.slug)
      const before = await p.evaluate(() => ({ n: document.querySelectorAll('#gc-root .gc-team button').length, save: document.querySelector('#gc-root .gc-bar [data-act="mine-save"]') ? document.querySelector('#gc-root [data-act="mine-save"]').textContent : null }))
      const t0 = Date.now(); await tap(p, `#gc-root .gc-alb [data-slug="${sl0}"]`); const ms = Date.now() - t0
      const after = await p.evaluate(sl => { const g = document.querySelector('#gc-root [data-scr="mine"] .gc-alb'), b = g.querySelector(`[data-slug="${sl}"]`)
        return { same: g === window.__grid, on: b.classList.contains('on') && b.getAttribute('aria-pressed') === 'true', team: [...document.querySelectorAll('#gc-root .gc-team button')].map(e => e.dataset.slug), save: document.querySelector('#gc-root [data-act="mine-save"]').textContent, inBar: !!document.querySelector('#gc-root .gc-bar [data-act="mine-save"]') } }, sl0)
      const tabs = await p.evaluate(() => [...document.querySelectorAll('#gc-root [data-scr="mine"] .gc-gen')].map(t => ({ g: +t.dataset.g, name: t.querySelector('b').textContent })))
      // the tab row appears only when the owned cards span 2+ regions (Semua + one region would be the same list twice)
      const regions = await p.evaluate(() => { const a = GymCard.save().album; return new Set((window.GCDex || []).filter(r => a[r[1]]).map(r => r[4])).size })
      const kanto = tabs.find(t => t.g === 1)
      let filt = null
      if (kanto) { await tap(p, '#gc-root [data-scr="mine"] .gc-gen[data-g="1"]'); await sleep(200)
        filt = await p.evaluate(() => { const ids = [...document.querySelectorAll('#gc-root .gc-alb .gc-alb-slot')].map(e => +(e.querySelector('.gc-alb-no') || {}).textContent?.replace('#', '')); return { n: ids.length, all1: ids.every(x => x >= 1 && x <= 151) } })
        await tap(p, '#gc-root [data-scr="mine"] .gc-gen[data-g="0"]'); await sleep(200) }
      await tap(p, `#gc-root .gc-alb [data-slug="${sl0}"]`); await sleep(100)
      const undo = await p.evaluate(() => document.querySelectorAll('#gc-root .gc-team button').length)
      ok(after.same && after.on && after.team.includes(sl0) && after.inBar && /^Pilih \d+ lagi$/.test(after.save) && (tabs.length ? tabs[0].name === 'Semua' : regions <= 1) && (!kanto || (filt && filt.n > 0 && filt.all1)) && undo === before.n,
        `B14 ${w}x${h} Susun timmu: tap ${ms} ms, same grid ${after.same}, card on ${after.on}, team row ${after.team.length}, Simpan in the bar "${after.save}"; tabs ${tabs.map(t => t.name).join(',')} (owned regions ${regions}), Kanto ${JSON.stringify(filt)}; tap again removes (${undo})`)
    }
    // B17 (v66.1, owner 2026-12-18 "button utk sort based on type ... atau suatu kombinasi"): one chip per owned type,
    // several on at once; the grid holds exactly the owned cards of the chosen types; Semua tipe clears; chips >= 48 px
    {
      // every owned catalogue card, forms included: a pack can give a form that GCDex does not list (CI 2026-12-18: 9 of 8)
      const own = await p.evaluate(() => { const a = GymCard.save().album, t = GymCard.catalogTypes(), by = {}; Object.keys(t).forEach(sl => { if (a[sl]) by[sl] = t[sl] }); return by })
      const types = [...new Set(Object.values(own))]
      if (types.length >= 2) {
        const [t1, t2] = types
        const grid = () => p.evaluate(() => [...document.querySelectorAll('#gc-root [data-scr="mine"] .gc-alb [data-act="mine-pick"]')].map(e => e.dataset.slug))
        const chip = async t => { await p.evaluate(t => document.querySelector(`#gc-root .gc-tchip[data-t="${t}"]`).scrollIntoView({ inline: 'center', block: 'nearest' }), t); await tap(p, `#gc-root .gc-tchip[data-t="${t}"]`); await sleep(120) }
        await chip(t1); const g1 = await grid()
        await chip(t2); const g2 = await grid()
        const chips = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-tchip')].map(c => { const q = c.getBoundingClientRect(); return { t: c.dataset.t, on: c.getAttribute('aria-pressed') === 'true', h: q.height, w: q.width, cut: [...c.querySelectorAll('b')].some(b => b.scrollWidth > b.clientWidth + 1) } }))
        const want = s => Object.keys(own).filter(k => s.includes(own[k])).sort().join()
        await chip(''); const g0 = await grid()
        const okSet = g1.slice().sort().join() === want([t1]) && g2.slice().sort().join() === want([t1, t2]) && g0.length === Object.keys(own).length
        const okChips = chips.filter(c => c.on).map(c => c.t).sort().join() === [t1, t2].sort().join() && chips.every(c => c.h >= 47.5 && c.w >= 47.5 && !c.cut)
        ok(okSet && okChips, `B17 ${w}x${h} type chips: ${t1} ${g1.length}, ${t1}+${t2} ${g2.length}, Semua tipe ${g0.length} of ${Object.keys(own).length}; on ${chips.filter(c => c.on).map(c => c.t)}; every chip >= 48 px and uncut ${chips.every(c => c.h >= 47.5 && c.w >= 47.5 && !c.cut)}`)
      } else ok(false, `B17 ${w}x${h} the seed owns ${types.length} type(s): the chip law cannot run`)
    }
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

    // B15 (v66.0k, owner 2026-12-18 "banner besar pemenangnya player berapa nggak kelihatan"): the Lawan Teman result
    // shows the winner on a wide ribbon, once for each side of the table (one turned 180 deg), name >= 28 px, uncut
    {
      await p.evaluate(() => { window.GymLegend = null; GymCard._duel((window.TRAINERS || [])[0] ? TRAINERS[0].id : 'brock', 'pvp') })
      await p.waitForFunction(() => { const st = GymCard.state(); return !!(st && st.players) }, { timeout: 8000 }).catch(() => {}); await sleep(1500)
      await p.evaluate(() => { const st = GymCard.state(); [...document.querySelectorAll('#gc-root .gc-over')].forEach(o => o.remove()); st.winner = 1; st.players[0].lp = 0; st.players[1].lp = 12; st.phase = 'over'; window.__alb0 = Object.values(GymCard.save().album || {}).reduce((a, b) => a + b, 0); GymCard._result() })
      // awaited, not timed: a fixed 0.9 s found no ribbon once on a loaded machine (v66.2 local run)
      await p.waitForFunction(() => { const r = [...document.querySelectorAll('#gc-root .gc-winban')].map(e => e.getBoundingClientRect())
        const key = JSON.stringify(r.map(q => [Math.round(q.top), Math.round(q.left)])), ok = r.length === 2 && r.every(q => q.top >= -1 && q.bottom <= innerHeight + 1 && q.left >= -1 && q.right <= innerWidth + 1)
        const same = window.__b15 === key; window.__b15 = key; return ok && same }, { timeout: 6000, polling: 150 }).catch(() => {})
      const rb = await p.evaluate(() => [...document.querySelectorAll('#gc-root .gc-winban')].map(e => { const b = e.querySelector('b'), r = e.getBoundingClientRect()
        return { text: b.textContent, fs: parseFloat(getComputedStyle(e).fontSize), flip: getComputedStyle(e).rotate === '180deg', cut: b.scrollWidth > b.clientWidth + 1, inView: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1, face: !!e.querySelector('img') } }))
      const want = await p.evaluate(() => GymCard.state().players[1].name + ' menang!')
      ok(rb.length === 2 && rb.filter(x => x.flip).length === 1 && rb.every(x => x.text === want && x.fs >= 28 && !x.cut && x.inView && x.face),
        `B15 ${w}x${h} winner ribbons: ${JSON.stringify(rb)} (want "${want}" twice, one turned)`)
    }
    // B18 (owner 2026-12-19 "Buku kartu juga bisa dapat baru walau main pvp"): after the Lawan Teman result a sealed
    // pack opens on its own; torn and turned with real taps it adds 3 cards to the album, labelled for the winner
    if (full || w === 1280) {
      const got = await p.waitForSelector('#gc-root [data-scr="pack"]', { timeout: 9000 }).then(() => true).catch(() => false)
      const lab = got ? await p.evaluate(() => document.querySelector('#gc-root [data-scr="pack"] .gc-bar .gc-muted').textContent) : ''
      const want = 'Hadiah untuk ' + await p.evaluate(() => GymCard.state() ? GymCard.state().players[1].name : (GymCard.save().pvp || {}).names[1])
      if (got) { await tap(p, '#gc-root .gc-seal'); await p.waitForSelector('#gc-root [data-act="pk-all"]', { timeout: 4000 }).catch(() => {}); await tap(p, '#gc-root [data-act="pk-all"]'); await sleep(1600) }
      const pk = await p.evaluate(() => ({ open: document.querySelectorAll('#gc-root .gc-pk-card.open').length, sum: Object.values(GymCard.save().album || {}).reduce((a, b) => a + b, 0), before: window.__alb0 }))
      await look('pvp-pack')
      ok(got && lab === want && pk.open === 3 && pk.sum === pk.before + 3,
        `B18 ${w}x${h} Lawan Teman pack: shown ${got}, label "${lab}" (want "${want}"), ${pk.open} cards turned, album ${pk.before} -> ${pk.sum}`)
    }
    ok(!lay.length && !errs.length, `B7 ${w}x${h}: layout defects ${lay.length} ${lay.slice(0, 3).join(' | ')}; page errors ${errs.length} ${errs[0] || ''}`)
    await c.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e.stack || e).slice(0, 400)) }
await b.close()
console.log(`qa-prd81b-album: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
