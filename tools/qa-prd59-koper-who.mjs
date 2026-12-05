#!/usr/bin/env node
// PRD-59 section 8.25, step 1: Isi Koper has one suitcase per traveller (the husband flies first).
//   K1 one button per traveller: family view + Suami + Istri + every saved child, each >= 48 px, on screen
//   K2 a tick for child 1 leaves the same item unticked for child 2; both survive a reload
//   K3 Suami's list holds no item meant only for the wife or the children; Istri's list holds none meant only for a child
//   K4 the family view (wife and children) still ticks an item for all of them, and shows "partly" when only some have it
//   K5 ticks saved by the old version are kept for the wife and children, none appear for Suami
//   K8 two phones: a tick for Suami and a tick for child 2 both survive UAEStore.merge
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd59-koper-who.mjs
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '') + '/games/koper-uae.html'
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })
const KEY = 'dunia-uae-koper-v1'
async function open (w, h, seed) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
  await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
  if (seed) await p.evaluateOnNewDocument((k, v) => { if (!sessionStorage.__s) { localStorage.setItem(k, v); sessionStorage.__s = 1 } }, KEY, JSON.stringify(seed))
  await p.goto(BASE, { waitUntil: 'load', timeout: 60000 }); await sleep(900)
  return { p, errs, ctx }
}
const who = (p, id) => p.evaluate(id => { const e = document.querySelector('[data-who="' + id + '"]'); if (!e) return false; e.click(); return true }, id).then(async r => { await sleep(250); return r })
const list = p => p.evaluate(() => ({ ids: [...document.querySelectorAll('.u-kp input[type=checkbox]')].map(e => e.dataset.id), checked: [...document.querySelectorAll('.u-kp input[type=checkbox]:checked')].map(e => e.dataset.id), part: [...document.querySelectorAll('.u-kp input[type=checkbox]')].filter(e => e.indeterminate && getComputedStyle(e, '::after').content !== 'none' && parseFloat(getComputedStyle(e, '::after').height) >= 3).map(e => e.dataset.id), box: Math.min(...[...document.querySelectorAll('.u-kp input[type=checkbox]')].map(e => Math.round(Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)))), count: document.getElementById('kp-done').textContent.trim() }))
try {
  const key = await (async () => { const { p, ctx } = await open(390, 844); const k = await p.evaluate(() => UAEStore.KEYS.koper); const tags = await p.evaluate(() => { const o = {}; UAEKoper.groups.forEach(g => g.items.forEach(i => { o[i.id] = i.who })); return o }); await ctx.close(); return { k, tags } })()
  ok(key.k === KEY, `the saved key is ${key.k}`)
  const T = key.tags
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const { p, errs, ctx } = await open(w, h)
    const k1 = await p.evaluate(() => [...document.querySelectorAll('[data-who]')].map(e => { const r = e.getBoundingClientRect(); return { id: e.dataset.who, h: Math.round(r.height), on: r.top >= 0 && r.bottom <= innerHeight, pressed: e.getAttribute('aria-pressed'), text: e.textContent.replace(/\s+/g, ' ').trim() } }))
    ok(k1.map(x => x.id).join(',') === 'keluarga,suami,istri,anak1,anak2' && k1.every(x => x.h >= 48 && x.on) && k1.filter(x => x.pressed === 'true').map(x => x.id).join() === 'keluarga' && errs.length === 0, `K1 ${w}x${h}: buttons ${k1.map(x => x.text + ' ' + x.h + 'px' + (x.on ? '' : ' OFF') + (x.pressed === 'true' ? '*' : '')).join(' | ') || 'none'}; errors ${errs.length}`)
    await ctx.close()
  }
  {
    const { p, errs, ctx } = await open(390, 844)
    await who(p, 'suami'); const su = await list(p)
    await who(p, 'istri'); const is = await list(p)
    await who(p, 'anak1'); const a1 = await list(p)
    const bad = (l, allowed) => l.ids.filter(id => !allowed.includes(T[id]))
    const own = su.ids.filter(id => T[id] === 'suami'), famNow = await (async () => { await who(p, 'keluarga'); const f = await list(p); await who(p, 'anak1'); return f })()
    ok(own.length >= 3 && famNow.ids.every(id => T[id] !== 'suami') && is.ids.every(id => T[id] !== 'suami') && /dari 57$/.test(famNow.count), `K3b Suami has ${own.length} items of his own (${own.join(', ')}); the family view holds ${famNow.ids.filter(id => T[id] === 'suami').length} of them and counts "${famNow.count}"`)
    ok(su.ids.length > 5 && bad(su, ['semua', 'suami', 'dewasa']).length === 0 && bad(is, ['semua', 'ibu', 'dewasa']).length === 0 && is.ids.some(id => T[id] === 'ibu') && bad(a1, ['semua', 'anak']).length === 0 && a1.ids.some(id => T[id] === 'anak'), `K3 Suami ${su.ids.length} items (foreign ${bad(su, ['semua', 'suami', 'dewasa']).length}), Istri ${is.ids.length} (foreign ${bad(is, ['semua', 'ibu', 'dewasa']).length}), Anak 1 ${a1.ids.length} (foreign ${bad(a1, ['semua', 'anak']).length}); counts "${su.count}" / "${is.count}" / "${a1.count}"`)
    // K2
    const kid = a1.ids.find(id => T[id] === 'anak')
    await p.evaluate(id => document.getElementById('kp-' + id).click(), kid); await sleep(250)
    await p.reload({ waitUntil: 'load' }); await sleep(900)
    const stay = await p.evaluate(() => document.querySelector('[data-who][aria-pressed="true"]').dataset.who)
    const r1 = await list(p); await who(p, 'anak2'); const r2 = await list(p)
    await who(p, 'keluarga'); const fam = await list(p)
    ok(fam.box >= 48, `K2 the smallest tick box is ${fam.box} px (48 asked)`)
    ok(stay === 'anak1' && r1.checked.includes(kid) && !r2.checked.includes(kid) && fam.part.includes(kid) && !fam.checked.includes(kid), `K2 "${kid}" ticked for Anak 1: after a reload the view is ${stay}, ticked for Anak 1 ${r1.checked.includes(kid)}, for Anak 2 ${r2.checked.includes(kid)}; the family view draws the partly-ticked bar ${fam.part.includes(kid)}`)
    // K4 the family view ticks for wife and children together
    const shared = fam.ids.find(id => T[id] === 'semua')
    await p.evaluate(id => document.getElementById('kp-' + id).click(), shared); await sleep(250)
    const f2 = await list(p); const per = {}
    for (const x of ['suami', 'istri', 'anak1', 'anak2']) { await who(p, x); per[x] = (await list(p)).checked.includes(shared) }
    ok(f2.checked.includes(shared) && per.istri && per.anak1 && per.anak2 && !per.suami && errs.length === 0, `K4 "${shared}" ticked in the family view: Istri ${per.istri}, Anak 1 ${per.anak1}, Anak 2 ${per.anak2}, Suami ${per.suami}; errors ${errs.length} ${errs[0] || ''}`)
    // K8
    const m = await p.evaluate(() => { const a = { v: 1, got: {}, gotp: { 'suami:passport': 1 } }, c = { v: 1, got: {}, gotp: { 'anak2:passport': 1 } }; const o = UAEStore.merge(a, c); return Object.keys(o.gotp || {}).sort().join(',') })
    ok(m === 'anak2:passport,suami:passport', `K8 merge of two phones keeps ${m || 'nothing'}`)
    await ctx.close()
  }
  { // K9 every chooser button shows that traveller's own count; K10 an optional departure date per trip
    const { p, errs, ctx } = await open(390, 844)
    await who(p, 'suami'); await p.evaluate(() => document.getElementById('kp-passport').click()); await sleep(250)
    const chips = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-who]')].map(e => [e.dataset.who, (e.querySelector('.u-chip-n') || {}).textContent || ''])))
    ok(chips.suami === '1/36' && chips.keluarga === '0/57' && /^0\/\d+$/.test(chips.istri) && /^0\/\d+$/.test(chips.anak1), `K9 chooser counts after one tick for Suami: ${JSON.stringify(chips)}`)
    const day = n => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
    const setDate = v => p.evaluate(v => { const e = document.getElementById('kp-date'); if (!e) return false; e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); return true }, v).then(async r => { await sleep(250); return r })
    const when = () => p.evaluate(() => { const w = document.getElementById('kp-when'); if (w) w.hidden = false; const e = document.getElementById('kp-date'), t = document.getElementById('kp-date-t'), l = document.querySelector('label[for="kp-date"]'); return e ? { v: e.value, t: t.textContent.replace(/\s+/g, ' ').trim(), l: l ? l.textContent.trim() : '', h: Math.round(e.getBoundingClientRect().height), fs: parseFloat(getComputedStyle(e).fontSize) } : null })
    const btn = () => p.evaluate(() => { const b = document.getElementById('kp-date-b'), w = document.getElementById('kp-when'); return b ? { h: Math.round(b.getBoundingClientRect().height), open: !w.hidden, exp: b.getAttribute('aria-expanded') } : null })
    const shut0 = await btn(); await p.evaluate(() => document.getElementById('kp-date-b') && document.getElementById('kp-date-b').click()); await sleep(250); const open1 = await btn()
    const empty = await when(); const had = await setDate(day(12)); const su = await when()
    ok(shut0 && shut0.h >= 48 && !shut0.open && open1.open && open1.exp === 'true', `K10 the date button is ${shut0 && shut0.h} px, the date field is hidden first (${shut0 && !shut0.open}) and shown after a tap (${open1 && open1.open}, aria-expanded ${open1 && open1.exp})`)
    await who(p, 'keluarga'); const famEmpty = await when(); await setDate(day(40))
    await p.reload({ waitUntil: 'load' }); await sleep(900)
    const fam = await when(); await who(p, 'istri'); const is = await when(); await who(p, 'suami'); const su2 = await when()
    await setDate(day(-3)); const gone = await when(); await setDate(''); const cleared = await when()
    ok(had && empty && empty.v === '' && empty.t === 'Atur tanggal' && empty.h >= 48 && empty.fs >= 16 && /suami/i.test(empty.l) && su.t === '12 hari lagi' && famEmpty.v === '' && /istri dan anak/i.test(famEmpty.l) && fam.t === '40 hari lagi' && is.v === fam.v && su2.t === '12 hari lagi' && gone.t === 'Sudah berangkat' && cleared.t === 'Atur tanggal' && errs.length === 0, `K10 departure date: empty "${empty && empty.t}" (${empty && empty.h} px, ${empty && empty.fs} px text, "${empty && empty.l}"); Suami "${su && su.t}", family "${fam && fam.t}" after a reload ("${famEmpty && famEmpty.l}"), Istri shares the family date ${is && fam && is.v === fam.v}, Suami kept "${su2 && su2.t}", past "${gone && gone.t}", cleared "${cleared && cleared.t}"; errors ${errs.length}`)
    await ctx.close()
  }
  { // K13 the husband's suitcase holds the adult items (clothes, cards, adapter); K15 optional baggage allowance; K12 "buy there" note
    const { p, errs, ctx } = await open(390, 844)
    await who(p, 'suami'); const su = await list(p)
    const need = ['tops', 'bottoms', 'cards', 'adapter', 'powerbank', 'ticket'], miss = need.filter(id => !su.ids.includes(id)), wifeOnly = ['modest', 'nikah', 'laptop'].filter(id => su.ids.includes(id))
    await who(p, 'anak1'); const a1 = await list(p); await who(p, 'keluarga'); const fam = await list(p)
    ok(miss.length === 0 && wifeOnly.length === 0 && !a1.ids.includes('tops') && /dari 57$/.test(fam.count), `K13 Suami's suitcase: adult items missing ${miss.length} (${miss.join(', ')}), wife-only items present ${wifeOnly.length}; a child holds adult clothes ${a1.ids.includes('tops')}; family view "${fam.count}"; Suami "${su.count}"`)
    await who(p, 'suami')
    const kg = v => p.evaluate(v => { const w = document.getElementById('kp-when'); if (w) w.hidden = false; const e = document.getElementById('kp-kg'); if (!e) return null; e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); return true }, v).then(async r => { await sleep(250); return r })
    const kgT = () => p.evaluate(() => { const e = document.getElementById('kp-kg'), t = document.getElementById('kp-kg-t'); return e ? { v: e.value, t: t ? t.textContent.replace(/\s+/g, ' ').trim() : null, h: Math.round(e.getBoundingClientRect().height) } : null })
    await p.evaluate(() => { document.getElementById('kp-when').hidden = false }); const k0 = await kgT(); const set = await kg('30'); const k1 = await kgT()
    await p.reload({ waitUntil: 'load' }); await sleep(900); await p.evaluate(() => { document.getElementById('kp-when').hidden = false }); const k2 = await kgT()
    await who(p, 'istri'); await p.evaluate(() => { document.getElementById('kp-when').hidden = false }); const k3 = await kgT()
    ok(set && k0 && k0.v === '' && k0.t === '' && k0.h >= 48 && k1.t === '30 kg' && k2.v === '30' && k2.t === '30 kg' && k3.v === '' && k3.t === '', `K15 baggage allowance: empty shows "${k0 && k0.t}" (${k0 && k0.h} px), typed 30 shows "${k1 && k1.t}", after a reload "${k2 && k2.t}", Istri's own field "${k3 && k3.v}"`)
    const buy = await p.evaluate(() => { const d = document.getElementById('kp-buy'); return d ? { n: d.querySelectorAll('li').length, boxes: d.querySelectorAll('input').length, t: d.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) } : null })
    ok(buy && buy.n >= 2 && buy.boxes === 0 && /Seragam/.test(buy.t) && errs.length === 0, `K12 "buy there" note: ${buy ? buy.n + ' lines, ' + buy.boxes + ' tick boxes, "' + buy.t + '"' : 'missing'}; errors ${errs.length}`)
    await ctx.close()
  }
  { // K16 a child not yet at school has no school items; the other child keeps them
    const ctx = await b.createBrowserContext(), p = await ctx.newPage()
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
    await p.evaluateOnNewDocument(() => { if (!sessionStorage.__s) { localStorage.setItem('dunia-uae-family-meta-v1', JSON.stringify({ kids: [{ name: 'Kakak', stage: 'g2' }, { name: 'Adik', stage: 'pre' }] })); sessionStorage.__s = 1 } })
    await p.goto(BASE, { waitUntil: 'load', timeout: 60000 }); await sleep(900)
    const key = await p.evaluate(() => UAEStore.KEYS.familyMeta)
    await who(p, 'anak1'); const big = await list(p); await who(p, 'anak2'); const small = await list(p)
    const SCH = ['school', 'school-shoes', 'stationery']
    ok(key === 'dunia-uae-family-meta-v1' && SCH.every(id => big.ids.includes(id)) && SCH.every(id => !small.ids.includes(id)) && small.ids.includes('kid-tops') && small.ids.length < big.ids.length, `K16 (meta key ${key}) school child has ${SCH.filter(id => big.ids.includes(id)).length} of 3 school items, the child not yet at school has ${SCH.filter(id => small.ids.includes(id)).length}; counts "${big.count}" / "${small.count}"`)
    await ctx.close()
  }
  { // K14 the husband hands an item over to the second trip: it leaves his suitcase and waits, with its own tick, for the wife
    const { p, errs, ctx } = await open(390, 844)
    await who(p, 'suami'); const before = await list(p)
    const hand = await p.evaluate(() => { document.querySelector('#groups [data-tip="warm"]').click(); const b = document.getElementById('kp-titip-b'); if (!b || b.hidden) return null; const h = Math.round(b.getBoundingClientRect().height); b.click(); return h }); await sleep(300)
    const main = () => p.evaluate(() => ({ ids: [...document.querySelectorAll('#groups input[type=checkbox]')].map(e => e.dataset.id), count: document.getElementById('kp-done').textContent.trim() }))
    const panel = () => p.evaluate(() => { const d = document.getElementById('kp-titip'); return !d || d.hidden ? null : { t: d.textContent.replace(/\s+/g, ' ').trim().slice(0, 120), boxes: [...d.querySelectorAll('input[type=checkbox]')].map(e => e.checked), undo: [...d.querySelectorAll('[data-untitip]')].map(e => Math.round(e.getBoundingClientRect().height)) } })
    const su = await main(), suP = await panel()
    await who(p, 'istri'); const is = await main(), isP = await panel()
    await p.evaluate(() => document.querySelector('#kp-titip input[type=checkbox]').click()); await sleep(250)
    await p.reload({ waitUntil: 'load' }); await sleep(900); const isP2 = await panel(), is2 = await main()
    await who(p, 'anak1'); const kidP = await panel()
    await who(p, 'keluarga'); const fam = await main(), famP = await panel()
    await who(p, 'suami'); await p.evaluate(() => document.querySelector('#kp-titip [data-untitip]').click()); await sleep(250); const back = await main(), backP = await panel()
    await who(p, 'anak1'); const kidTip = await p.evaluate(() => { document.querySelector('#groups [data-tip]').click(); const b = document.getElementById('kp-titip-b'); return !b || b.hidden })
    ok(hand >= 48 && before.ids.includes('warm') && !su.ids.includes('warm') && su.count === '0 dari 35' && suP && suP.boxes.length === 0 && suP.undo.length === 1 && suP.undo[0] >= 48 &&
      isP && isP.boxes.length === 1 && isP.boxes[0] === false && is.count === '0 dari 42' && isP2 && isP2.boxes[0] === true && is2.count === '0 dari 42' && kidP === null && famP && famP.boxes[0] === true && /dari 57$/.test(fam.count) &&
      back.ids.includes('warm') && back.count === '0 dari 36' && backP === null && kidTip && errs.length === 0,
      `K14 hand-over button ${hand} px; Suami after "${su.count}" (warm listed ${su.ids.includes('warm')}), his panel ${JSON.stringify(suP)}; Istri "${is.count}" panel boxes ${isP && JSON.stringify(isP.boxes)}, after a tick and reload ${isP2 && JSON.stringify(isP2.boxes)}; child sees panel ${kidP !== null}; family "${fam.count}" boxes ${famP && JSON.stringify(famP.boxes)}; undone "${back.count}" panel ${backP !== null}; child tip offers hand-over ${!kidTip}; errors ${errs.length}`)
    await ctx.close()
  }
  { // K5 old saved state
    const { p, errs, ctx } = await open(390, 844, { v: 1, got: { passport: 1, nikah: 1 }, loc: 'all' })
    const fam = await list(p); const per = {}
    for (const x of ['suami', 'istri', 'anak1', 'anak2']) { await who(p, x); per[x] = (await list(p)).checked }
    ok(fam.checked.includes('passport') && fam.checked.includes('nikah') && fam.count.startsWith('2 dari') && per.istri.includes('passport') && per.istri.includes('nikah') && per.anak1.includes('passport') && per.anak2.includes('passport') && per.suami.length === 0 && errs.length === 0, `K5 old ticks (passport, nikah): family view "${fam.count}", Istri ${per.istri.join('+')}, Anak 1 ${per.anak1.join('+')}, Anak 2 ${per.anak2.join('+')}, Suami ${per.suami.length} ticks; errors ${errs.length}`)
    await ctx.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e && e.stack || e).slice(0, 300)) }
await b.close()
console.log(`qa-prd59-koper-who: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
