/* PRD-106: shared helpers for the three Relocation sub-apps (Jalan SIM, Sekolah Anak, Tempat Tinggal).
   - money and number formats (AED, IDR at a rate the parent can change)
   - tap tooltips: every figure carries a small info button that opens the page's #u-tipbox with the source and date
   - one saved record per device (UAEStore key dunia-uae-reloc-v1)
   - plan(): the combined yearly and move-in cost of one area + one home + one school + the children's grades.
     Every total is the sum of its listed parts; the gate qa-prd106 re-adds them. */
(function (root) {
  'use strict'
  var D = root.UAEReloc
  var KEY = 'dunia-uae-reloc-v1'
  var RATE = { aedIdr: 5000, src: 'https://open.er-api.com/v6/latest/AED', asOf: '2026-12-26', note: 'Kurs pasar 26 Des 2026: 1 AED = Rp 5.018, dibulatkan ke Rp 5.000. Ubah sesuai kurs hari ini.' }
  function $(id) { return document.getElementById(id) }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function num(n, dec) { return Number(n).toLocaleString('id-ID', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec == null ? 2 : dec }) }
  function aed(n) { return n == null ? '-' : 'AED\u00a0' + num(Math.round(n * 100) / 100) }   // no break inside an amount
  function aedK(n) { return n == null ? '-' : 'AED ' + num(Math.round(n / 1000 * 10) / 10, 1).replace(/,0$/, '') + ' rb' }
  function idr(n, rate) {
    var v = n * (rate || RATE.aedIdr)
    if (v >= 1e9) return 'Rp ' + num(Math.round(v / 1e7) / 100, 2) + ' miliar'
    if (v >= 1e6) return 'Rp ' + num(Math.round(v / 1e5) / 10, 1) + ' juta'
    return 'Rp ' + num(Math.round(v))
  }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, '') } catch (e) { return 'sumber' } }

  // ---------- saved record ----------
  var BLANK = function () { return { simDocs: {}, simSteps: {}, simPath: 'gc', simSchool: 'yda', kids: [{ g: 'G1' }], schoolCheck: {}, mode: 'fam', solo: 'studio', area: '', school: '', rent: {}, bus: true, agent: true, rate: RATE.aedIdr } }
  var S = BLANK()
  function load() {
    var v = root.UAEStore ? root.UAEStore.read(KEY, null) : null
    S = Object.assign(BLANK(), v || {})
    // a damaged or hand-edited record falls back field by field, never to a crash or a blank total
    if (!Array.isArray(S.kids)) S.kids = []
    S.kids = S.kids.filter(function (k) { return k && D.school.grades.indexOf(k.g) >= 0 }).map(function (k) { return { g: k.g } }).slice(0, 4)
    if (!S.kids.length) S.kids = [{ g: 'G1' }]
    if (['fam', 'solo'].indexOf(S.mode) < 0) S.mode = 'fam'
    if (['studio', '1br'].indexOf(S.solo) < 0) S.solo = 'studio'
    if (['gc', 'expert', 'beginner'].indexOf(S.simPath) < 0) S.simPath = 'gc'
    if (!D.sim.schools.some(function (x) { return x.id === S.simSchool })) S.simSchool = 'yda'
    if (!area(S.area)) S.area = ''
    if (!school(S.school)) S.school = ''
    if (!(typeof S.rate === 'number' && S.rate >= 1000 && S.rate <= 20000)) S.rate = RATE.aedIdr
    S.bus = S.bus !== false; S.agent = S.agent !== false
    ;['simDocs', 'simSteps', 'schoolCheck', 'rent'].forEach(function (k) { if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {} })
    Object.keys(S.rent).forEach(function (k) { var v = S.rent[k]; if (!(typeof v === 'number' && v >= 10000 && v <= 1000000)) delete S.rent[k] })
    return S
  }
  function save() { if (root.UAEStore) root.UAEStore.write(KEY, S) }

  // ---------- tap tooltips ----------
  var TIPS = []
  var INFO = '<svg aria-hidden="true" class="u-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>'
  // t: title; body: text; src: url or [urls]; o: { est, asOf }
  function tip(t, body, src, o) {
    o = o || {}
    TIPS.push({ t: t, body: body, src: [].concat(src || []).filter(Boolean), est: !!o.est, asOf: o.asOf || D.asOf })
    return '<button type="button" class="rx-i" data-tip="' + (TIPS.length - 1) + '" aria-label="Penjelasan: ' + esc(t) + '">' + INFO + '</button>'
  }
  function resetTips() { TIPS.length = 0 }
  function est(on) { return on ? ' <span class="u-tag u-tag-est">Perkiraan</span>' : '' }
  function srcLinks(list) {
    return [].concat(list || []).filter(Boolean).map(function (u) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(host(u)) + '</a>' }).join(', ')
  }
  function openTip(btn) {
    var r = TIPS[+btn.getAttribute('data-tip')], box = $('u-tipbox')
    if (!r || !box) return
    $('u-tipbox-h').textContent = r.t
    $('u-tipbox-p').textContent = r.body
    $('u-tipbox-g').textContent = (r.est ? 'Perkiraan, bukan angka resmi. ' : '') + 'Dicek ' + r.asOf
    $('u-tipbox-s').innerHTML = r.src.length ? 'Sumber: ' + srcLinks(r.src) : 'Sumber resmi belum ada; tanyakan langsung.'
    if (box.showPopover) { try { box.showPopover() } catch (e) {} } else box.classList.add('show')
    box._from = btn
    $('u-tipbox-x').focus({ preventScroll: true })
  }
  function closeTip() {
    var bx = $('u-tipbox'); if (!bx) return
    if (bx.hidePopover) { try { bx.hidePopover() } catch (e) {} } else bx.classList.remove('show')
    if (bx._from) bx._from.focus({ preventScroll: true })
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tip]')
    if (b) { e.preventDefault(); openTip(b); return }
    if (e.target.closest('#u-tipbox-x')) closeTip()
    if (e.target.closest('[data-print]')) window.print()
  })
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('u-tipbox') && $('u-tipbox').classList.contains('show')) closeTip() })

  // ---------- lookups ----------
  function school(id) { return D.school.list.filter(function (s) { return s.id === id })[0] }
  function area(id) { return D.housing.areas.filter(function (a) { return a.id === id })[0] }
  function drive(areaId, schoolId) { var a = area(areaId); var r = a && a.near.filter(function (n) { return n.id === schoolId })[0]; return r ? r.min : null }
  function gradeLabel(s, g) { var u = gradeShort(g); return s.yearLabel[g] === g || s.yearLabel[g] === u ? u : s.yearLabel[g] + ' (' + u + ')' }
  function gradeShort(g) { return g.replace(/^G/, 'Grade ') }

  // a published sibling discount (only GEMS World: 10% off the 3rd child's tuition); 0 when it does not apply
  function sibOff(s, kids) {
    var d = s && s.sibDisc, k = d && kids[d.nth - 1], f = k && s.fees[k.g]
    return f ? Math.round(f * d.pct) / 100 : 0
  }

  // the typical yearly rent for an area and a home type, with what it is based on
  // kind: '2br' | 'studio' | '1br' (studio/1br = furnished, for one person)
  function rentOf(a, kind) {
    var C = D.housing
    if (kind === '2br') return { v: a.bayut.b2, basis: 'Rata-rata Bayut 12 bulan, 2 kamar', src: a.bayut.src, est: false, range: a.pf2, rangeSrc: a.pfSrc, fur: false }
    if (kind === 'studio') {
      if (a.pfFs && a.pfFs.n >= 5) return { v: a.pfFs.med, basis: 'Median iklan studio berperabot (' + a.pfFs.n + ' iklan)', src: a.pfSrc, est: false, range: a.pfFs, rangeSrc: a.pfSrc, fur: true }
      return { v: a.bayut.s, basis: 'Rata-rata Bayut studio tanpa perabot; iklan berperabot terlalu sedikit, biasanya lebih mahal', src: a.bayut.src, est: true, range: a.pfFs, rangeSrc: a.pfSrc, fur: true }
    }
    if (a.pfF1 && a.pfF1.n >= 4) return { v: a.pfF1.med, basis: 'Median iklan 1 kamar berperabot (' + a.pfF1.n + ' iklan)', src: a.pfSrc, est: false, range: a.pfF1, rangeSrc: a.pfSrc, fur: true }
    return { v: a.bayut.b1, basis: 'Rata-rata Bayut 1 kamar tanpa perabot; iklan berperabot terlalu sedikit, biasanya lebih mahal', src: a.bayut.src, est: true, range: a.pfF1, rangeSrc: a.pfSrc, fur: true }
  }
  function kindOf(st) { return st.mode === 'fam' ? '2br' : st.solo }
  function budgetBand(v) { var b = D.housing.budget; return v <= b.ideal ? 'ideal' : v <= b.max ? 'ok' : 'over' }
  var BAND_TXT = { ideal: 'Di bawah AED 70 rb', ok: 'AED 70-100 rb', over: 'Di atas AED 100 rb' }

  // ---------- the combined plan ----------
  // st: saved record; returns { year: [parts], once: [parts], yearTotal, onceTotal, notes: [] }; part = { k, t, v, est, src, info }
  function plan(st) {
    var C = D.housing.costs, a = area(st.area), year = [], once = [], notes = []
    if (!a) return null
    var kind = kindOf(st), r = rentOf(a, kind), own = Number(st.rent && st.rent[a.id + ':' + kind])
    var rent = own > 0 ? own : r.v
    year.push({ k: 'rent', t: 'Sewa ' + (kind === '2br' ? '2 kamar' : kind === 'studio' ? 'studio berperabot' : '1 kamar berperabot'), v: rent, est: own > 0 ? false : r.est, src: own > 0 ? [] : [r.src], info: own > 0 ? 'Angka sewa yang Anda isi sendiri.' : r.basis + '.' })
    var muni = Math.max(rent * C.municipalityPct.pct / 100, C.municipalityPct.minAed)
    year.push({ k: 'muni', t: 'Biaya municipality 5%', v: muni, est: false, src: [C.municipalityPct.src, C.municipalityPct.src2], info: C.municipalityPct.t })
    var u = st.mode === 'fam' ? C.utilities.fam : C.utilities.solo, um = (u[0] + u[1]) / 2
    year.push({ k: 'util', t: 'Listrik dan air (' + aed(um) + ' x 12)', v: um * 12, est: true, src: [C.utilities.src], info: C.utilities.t + ' Dipakai nilai tengah ' + aed(u[0]) + '-' + aed(u[1]) + ' per bulan.' })
    year.push({ k: 'net', t: 'Internet rumah (' + aed(C.internet.aed[0]) + ' x 12)', v: C.internet.aed[0] * 12, est: false, src: [C.internet.src, C.internet.src2], info: C.internet.t })
    var s = st.mode === 'fam' ? school(st.school) : null
    if (s) {
      st.kids.forEach(function (k, i) {
        var f = s.fees[k.g]
        if (f == null) { notes.push(s.short + ' tidak punya ' + gradeShort(k.g) + '. Pilih sekolah lain untuk anak ke-' + (i + 1) + '.'); return }
        year.push({ k: 'fee' + i, t: 'Uang sekolah anak ' + (i + 1) + ', ' + gradeLabel(s, k.g), v: f, est: false, src: [s.feesSrc], info: 'Biaya resmi 2026-27 dari situs sekolah (disetujui ADEK).' })
        if (st.bus) {
          var bus = s.bus && s.bus.aed
          year.push({ k: 'bus' + i, t: 'Bus sekolah anak ' + (i + 1), v: bus || 5000, est: true, src: [s.bus && s.bus.src].filter(Boolean), info: bus ? 'AED 5.000 per tahun pulang-pergi adalah angka grup Aldar (Emirates Transport), bukan harga per rute sekolah ini; harga akhir tergantung rute. ' + (s.bus.note || '') : 'Harga bus tidak dipublikasikan untuk sekolah ini. Dipakai AED 5.000 per tahun (harga bus sekolah Aldar) sebagai perkiraan. ' + (s.bus && s.bus.note ? s.bus.note : '') })
        }
      })
      var sd = sibOff(s, st.kids)
      if (sd) year.push({ k: 'sib', t: 'Diskon saudara: anak ke-' + s.sibDisc.nth + ' ' + s.sibDisc.pct + '%', v: -sd, est: false, src: [s.feesSrc], info: 'Dari halaman biaya sekolah: anak ketiga mendapat potongan ' + s.sibDisc.pct + '% uang sekolah (2026-27). Dihitung dari uang sekolah anak ke-' + s.sibDisc.nth + ' di daftar Anda; tanyakan sekolah untuk anak keempat.' })
      if (year.some(function (p) { return /^fee/.test(p.k) })) notes.push('Uang sekolah memakai biaya resmi 2026-27, dibayar per term. ' + (s.next && s.next.same ? s.short + ' sudah menerbitkan biaya 2027-28 yang sama.' : s.short + ' belum menerbitkan biaya 2027-28; kenaikan harus disetujui ADEK.') + ' Masuk di tengah tahun: sekolah menagih term yang tersisa.')
      var reg = st.kids.reduce(function (t, k) { return t + (s.fees[k.g] || 0) * 0.05 }, 0)
      if (reg) notes.push('Saat menerima tawaran kursi, sekolah menagih biaya pendaftaran 5% (' + aed(reg) + '). Biaya ini dipotong dari uang sekolah term pertama, jadi tidak ditambahkan ke total.')
      var d = drive(a.id, s.id)
      if (d > D.matchMin) notes.push('Jarak ' + a.name + ' ke ' + s.short + ' ' + num(d, 0) + ' menit tanpa macet, di atas batas ' + D.matchMin + ' menit. Pilih pasangan dari daftar "Pasangan cocok".')
    }
    var dep = rent * (r.fur ? C.depositPct.fur : C.depositPct.unf) / 100
    once.push({ k: 'dep', t: 'Uang jaminan ' + (r.fur ? C.depositPct.fur : C.depositPct.unf) + '% (kembali di akhir sewa)', v: dep, est: false, src: [C.depositPct.src], info: C.depositPct.t })
    if (st.agent) once.push({ k: 'agent', t: 'Komisi agen 5% (bila lewat agen)', v: rent * C.agencyPct.max / 100, est: true, src: [], info: C.agencyPct.t })
    once.push({ k: 'taw', t: 'Pendaftaran Tawtheeq', v: C.tawtheeq.aed, est: false, src: [C.tawtheeq.src], info: C.tawtheeq.t })
    once.push({ k: 'addc', t: 'Deposit listrik dan air ADDC', v: C.addcDeposit.aed, est: false, src: [C.addcDeposit.src], info: C.addcDeposit.t })
    var sum = function (l) { return l.reduce(function (t, p) { return t + p.v }, 0) }
    return { area: a, school: s, kind: kind, rent: rent, rentBase: r, year: year, once: once, yearTotal: sum(year), onceTotal: sum(once), notes: notes }
  }

  // all area-school pairs within the drive limit, cheapest yearly total first (family mode)
  function pairs(st) {
    var out = []
    D.housing.areas.forEach(function (a) {
      a.near.forEach(function (n) {
        if (n.min > D.matchMin) return
        var s = school(n.id), ok = st.kids.every(function (k) { return s.fees[k.g] != null })
        var p = plan(Object.assign({}, st, { area: a.id, school: n.id, mode: 'fam' }))
        out.push({ a: a, s: s, min: n.min, ok: ok, total: p.yearTotal, once: p.onceTotal, rent: p.rent })
      })
    })
    return out.sort(function (x, y) { return (y.ok - x.ok) || (x.total - y.total) })
  }

  root.RX = { D: D, KEY: KEY, RATE: RATE, $: $, esc: esc, num: num, aed: aed, aedK: aedK, idr: idr, host: host, srcLinks: srcLinks,
    load: load, save: save, get S() { return S }, tip: tip, resetTips: resetTips, est: est, school: school, area: area, drive: drive,
    gradeLabel: gradeLabel, gradeShort: gradeShort, rentOf: rentOf, kindOf: kindOf, budgetBand: budgetBand, BAND_TXT: BAND_TXT, plan: plan, pairs: pairs, sibOff: sibOff }
})(typeof window !== 'undefined' ? window : this)
