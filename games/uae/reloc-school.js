/* PRD-106 §4: the page "Sekolah Anak". Five Abu Dhabi schools side by side for the children's grades: tuition per
   child and in total (cheapest marked), ADEK rating, start grade, bus, sibling discount, drive minutes to the
   candidate areas, admissions contacts. "Detail" opens a sheet with requirements, documents (a saved checklist per
   school), admission steps, calendar, every fee and the sources. Research notes from school sites stay in English,
   as written by the school, and are labelled so. */
(function () {
  'use strict'
  var R = window.RX, D = R.D.school, H = R.D.housing, $ = R.$, esc = R.esc, tip = R.tip
  var S = R.load()
  var GR = D.grades
  function total(s) { var t = 0; for (var i = 0; i < S.kids.length; i++) { var f = s.fees[S.kids[i].g]; if (f == null) return null; t += f } return t - R.sibOff(s, S.kids) }
  function sib(s) { return /not published/i.test(s.sib || '') ? 'Tidak dipublikasikan' : s.sib }

  function drawKids() {
    $('kids').innerHTML = S.kids.map(function (k, i) {
      return '<span class="rx-choice-l" id="kid-l' + i + '">Anak ' + (i + 1) + ', kelas saat masuk</span><div class="rx-choice" role="group" aria-labelledby="kid-l' + i + '">' +
        GR.map(function (g) { return '<button type="button" class="u-chip" data-kid="' + i + '" data-g="' + g + '" aria-pressed="' + (k.g === g) + '">' + R.gradeShort(g) + '</button>' }).join('') +
        (S.kids.length > 1 ? '<button type="button" class="u-chip" data-kid-del="' + i + '">Hapus anak ' + (i + 1) + '</button>' : '') + '</div>'
    }).join('') + (S.kids.length < 4 ? '<div class="rx-choice"><button type="button" class="u-btn" id="kid-add">Tambah anak</button></div>' : '')
    $('age').innerHTML = 'Usia dihitung pada 31 Desember tahun masuk (keputusan resmi UEA, berlaku mulai 2026-27). Tahun ajaran 2026-27: KG1 = lahir 2022, Grade 1 = lahir 2020. Tahun ajaran 2027-28: KG1 = lahir 2023, Grade 1 = lahir 2021. ' +
      tip('Aturan usia masuk', D.ageRule.text, String(D.ageRule.source).split(' ; '), { asOf: '2026-12-26' })
    $('feeyear').innerHTML = 'Biaya di bawah adalah biaya resmi 2026-27. Untuk 2027-28, Yasmina, Yas American dan Pearl sudah menerbitkan biaya yang sama; Cambridge High dan GEMS World belum. Uang sekolah dibayar per term (3 term); anak yang masuk di tengah tahun ditagih untuk term yang tersisa, tanyakan jumlahnya ke sekolah. ' +
      tip('Tahun biaya dan cara bayar', D.feeTerms.text, D.feeTerms.source)
  }

  function drawCmp() {
    var L = D.list, tots = L.map(total), min = Math.min.apply(null, tots.filter(function (v) { return v != null }))
    var row = function (h, f, info) { return '<tr><th scope="row">' + h + (info ? ' ' + info : '') + '</th>' + L.map(function (s, i) { return f(s, i) }).join('') + '</tr>' }
    var td = function (x) { return '<td>' + x + '</td>' }
    var html = '<thead><tr><th scope="col">Sekolah</th>' + L.map(function (s) {
      var pick = S.school === s.id
      return '<th scope="col"' + (pick ? ' class="rx-pick"' : '') + '>' + esc(s.short) + '<small>' + esc(s.area.split(',')[0]) + '</small><button type="button" class="u-btn" data-detail="' + s.id + '">Detail</button></th>'
    }).join('') + '</tr></thead><tbody>'
    S.kids.forEach(function (k, ki) {
      html += row('Anak ' + (ki + 1) + ': ' + R.gradeShort(k.g), function (s) {
        var f = s.fees[k.g]
        return td(f == null ? '<span class="rx-far">Tidak ada kelas ini</span>' : '<span class="rx-big">' + R.aed(f) + '</span><span class="rx-sub">' + esc(s.yearLabel[k.g]) + ', per tahun</span>' + tip(s.short + ' ' + s.yearLabel[k.g], 'Uang sekolah 2026-27, disetujui ADEK, dibayar per term.' + (s.next.same ? ' Biaya 2027-28 sudah terbit dan sama.' : ' Biaya 2027-28 belum terbit.'), s.feesSrc))
      })
    })
    html += row('Total uang sekolah', function (s, i) {
      var t = tots[i]
      return '<td class="' + (t === min && S.kids.length ? 'rx-best' : '') + '">' + (t == null ? '<span class="rx-far">Tidak lengkap</span>' : '<span class="rx-big">' + R.aed(t) + '</span><span class="rx-sub">' + R.idr(t, S.rate) + ' per tahun</span>' + (R.sibOff(s, S.kids) ? '<span class="rx-sub">Sudah dipotong diskon anak ke-3 (' + R.aed(R.sibOff(s, S.kids)) + ')</span>' : '')) + '</td>'
    }, tip('Total uang sekolah', 'Jumlah uang sekolah semua anak yang dipilih untuk satu tahun ajaran. Belum termasuk bus, seragam, buku.', []))
    html += row('Biaya 2027-28', function (s) { return td(s.next.same ? 'Sudah terbit, sama dengan 2026-27' : '<span class="rx-far">Belum terbit</span>') },
      tip('Biaya 2027-28', D.feeTerms.text, D.feeTerms.source))
    html += row('Kurikulum', function (s) { return td(esc(s.cur)) })
    html += row('Rating ADEK', function (s) { return td('<span class="rx-big">' + esc(s.adek) + '</span><span class="rx-sub">' + esc(s.adekYear) + '</span>') },
      tip('Rating ADEK (Irtiqaa)', 'Hasil inspeksi sekolah oleh ADEK, otoritas pendidikan Abu Dhabi. Urutan: Outstanding, Very Good, Good, Acceptable, Weak.', ['https://www.adek.gov.ae/en/Education-System/Private-Schools']))
    html += row('Kelas termuda dan tertua', function (s) {
      var have = GR.filter(function (g) { return s.fees[g] != null })
      return td(esc(s.yearLabel[have[0]]) + ' sampai ' + esc(s.yearLabel[have[have.length - 1]]) + (s.id === 'pearl-british-academy' ? '<span class="rx-sub">Sekolah berhenti di Year 6</span>' : ''))
    })
    html += row('Bus sekolah', function (s) { return td(s.bus.aed ? R.aed(s.bus.aed) + R.est(true) + '<span class="rx-sub">angka grup, tergantung rute</span>' : 'Ada, harga tidak dipublikasikan' + tip('Bus ' + s.short, s.bus.note || '', s.bus.src)) })
    html += row('Diskon saudara', function (s) { return td(esc(sib(s))) })
    html += row('Daerah dekat (20 menit atau kurang)', function (s) {
      var near = H.areas.map(function (a) { return { a: a, m: R.drive(a.id, s.id) } }).filter(function (x) { return x.m <= R.D.matchMin }).sort(function (x, y) { return x.m - y.m })
      return td(near.length ? '<ul>' + near.map(function (x) { return '<li>' + esc(x.a.name) + ', ' + R.num(x.m, 0) + ' menit</li>' }).join('') + '</ul>' : '<span class="rx-far">Tidak ada dari 8 daerah</span>')
    }, tip('Waktu tempuh', 'Waktu mengemudi tanpa macet, dihitung dengan peta jalan OpenStreetMap (OSRM). Jam sibuk pagi bisa 1,5 sampai 2 kali lebih lama.', [H.pairsSrc], { est: true }))
    html += row('Kontak admisi', function (s) {
      return td('<a href="mailto:' + esc(s.c.admissionsEmail) + '">' + esc(s.c.admissionsEmail) + '</a><span class="rx-sub"><a href="tel:' + esc(s.c.phone.replace(/[^+\d]/g, '')) + '">' + esc(s.c.phone) + '</a></span>')
    }, tip('Kontak', 'Email dan telepon dari halaman kontak resmi sekolah. Tidak ada nomor WhatsApp atau nama petugas yang dipublikasikan.', []))
    html += row('Kelebihan', function (s) { return td('<ul>' + s.pros.map(function (p) { return '<li>' + esc(p) + '</li>' }).join('') + '</ul>') })
    html += row('Kekurangan', function (s) { return td('<ul>' + s.cons.map(function (p) { return '<li>' + esc(p) + '</li>' }).join('') + '</ul>') })
    html += row('Pilih untuk rencana', function (s) { return td('<button type="button" class="u-btn' + (S.school === s.id ? ' u-btn-primary' : '') + '" data-pick="' + s.id + '" aria-pressed="' + (S.school === s.id) + '">' + (S.school === s.id ? 'Dipilih' : 'Pilih') + '</button>') })
    $('cmp').innerHTML = html + '</tbody>'
  }

  // research sources are 'url ; url'; a missing one stays empty so the tip says no official source (never a link named null)
  function srcs(v) { return v ? String(v).split(' ; ') : [] }
  function drawStatic() {
    $('proc').innerHTML = D.process.map(function (p) { return '<li><b>' + esc(p.step) + '</b>. <span>' + esc(p.detail) + '</span> ' + tip(p.step, p.detail, srcs(p.source), { asOf: p.asOf }) + '</li>' }).join('')
    $('common').innerHTML = D.common.map(function (c, i) {
      var on = !!S.schoolCheck['common:' + i]
      return '<li><label><input type="checkbox" data-ck="common:' + i + '"' + (on ? ' checked' : '') + '><span><b>' + esc(c.item) + '</b><span class="rx-d">' + esc(c.detail) + '</span></span>' + tip(c.item, c.detail, srcs(c.source), { asOf: c.asOf }) + '</label></li>'
    }).join('')
    $('open').innerHTML = D.open.map(function (q) { return '<li>' + esc(q) + '</li>' }).join('')
    $('also').innerHTML = D.also.map(function (a) { return '<li><b>' + esc(a.name) + '</b>. <span>' + esc(a.why) + '</span> ' + tip(a.name, a.why, srcs(a.source), { est: a.verified === false, asOf: a.asOf }) + '</li>' }).join('')
  }

  // ---------- detail sheet ----------
  function list(a) { return '<ul class="rx-facts">' + a.map(function (x) { return '<li>' + esc(typeof x === 'string' ? x : x.item + (x.detail ? ': ' + x.detail : '') + (x.note ? ': ' + x.note : '')) + '</li>' }).join('') + '</ul>' }
  function detail(id) {
    var s = R.school(id), c = s.c, ck = function (k) { return S.schoolCheck[s.id + ':' + k] }
    $('sheet-h').textContent = s.name
    var docsDone = s.docs.filter(function (d, i) { return ck('d' + i) }).length
    $('sheet-b').innerHTML =
      '<p class="rx-note">Nama kurikulum dan alamat ditulis seperti di situs sekolah; teks lain diterjemahkan dari situs sekolah dan ADEK.</p>' +
      '<div class="rx-contact"><a href="mailto:' + esc(c.admissionsEmail) + '">Email admisi</a><a href="tel:' + esc(c.phone.replace(/[^+\d]/g, '')) + '">Telepon ' + esc(c.phone) + '</a><a href="' + esc(c.admissionsUrl) + '" target="_blank" rel="noopener">Halaman pendaftaran</a><a href="' + esc(s.map) + '" target="_blank" rel="noopener">Peta</a></div>' +
      '<h3>Ringkas</h3><dl class="rx-dl"><dt>Kurikulum</dt><dd lang="en">' + esc(s.curEn) + '</dd><dt>Rating ADEK</dt><dd>' + esc(s.adek) + '<span class="rx-sub">' + esc(s.adekYear) + '</span></dd><dt>Alamat</dt><dd lang="en">' + esc(s.addr) + '</dd>' +
      '<dt>Email lain</dt><dd>' + esc([c.email, c.other && c.other.financeEmail].filter(function (x, i, a) { return x && a.indexOf(x) === i && x !== c.admissionsEmail }).join(', ') || '-') + '</dd>' +
      (c.other && c.other.transportDesk ? '<dt>Bus</dt><dd>' + esc(c.other.transportDesk) + '</dd>' : '') +
      '<dt>Catatan kontak</dt><dd>' + esc(c.note || '-') + '</dd></dl>' +
      '<h3>Uang sekolah per kelas (2026-27)</h3><table class="rx-rows"><tbody>' + GR.map(function (g) { return '<tr><th scope="row">' + esc(R.gradeLabel(s, g)) + '</th><td>' + (s.fees[g] == null ? 'Tidak ada' : R.aed(s.fees[g])) + '</td></tr>' }).join('') + '</tbody></table>' +
      '<p class="rx-note">' + (s.next.terms ? 'Dibayar per term: 40% di term 1, 30% di term 2, 30% di term 3. ' : '') + (s.next.same ? 'Biaya 2027-28 sudah terbit dan sama. ' : 'Biaya 2027-28 belum terbit. ') + 'Sumber: ' + R.srcLinks([s.feesSrc]) + '</p>' +
      '<h3>Biaya lain</h3>' + list(s.other) +
      '<h3>Cara bayar</h3><p>' + esc(s.pay || '-') + '</p>' +
      '<h3>Syarat</h3>' + list(s.req) +
      '<h3>Dokumen untuk sekolah ini (' + docsDone + '/' + s.docs.length + ')</h3><ul class="rx-check">' + s.docs.map(function (d, i) {
        return '<li><label><input type="checkbox" data-ck="' + s.id + ':d' + i + '"' + (ck('d' + i) ? ' checked' : '') + '><span><b>' + esc(d.item) + '</b><span>' + esc(d.detail || '') + '</span></span></label></li>'
      }).join('') + '</ul>' +
      '<h3>Langkah pendaftaran</h3><ol class="rx-check">' + s.steps.map(function (t, i) {
        return '<li><label><input type="checkbox" data-ck="' + s.id + ':s' + i + '"' + (ck('s' + i) ? ' checked' : '') + '><span><span class="rx-d">' + esc(t.replace(/^\d+\.\s*/, '')) + '</span></span></label></li>'
      }).join('') + '</ol>' +
      '<h3>Batas waktu dan daftar tunggu</h3>' + list([s.deadline, s.wait].filter(Boolean)) +
      '<h3>Kalender</h3><p>' + esc(s.cal || '-') + '</p>' +
      '<h3>Bahasa Inggris tambahan dan kebutuhan khusus</h3>' + list([s.eal, s.sen].filter(Boolean)) +
      '<h3>Sumber</h3><p>' + R.srcLinks(s.src) + '</p>'
    var dlg = $('sheet'); dlg._id = id
    if (!dlg.open) { dlg._from = document.activeElement; dlg.showModal() }
  }

  function draw() { R.resetTips(); drawKids(); drawCmp(); drawStatic(); $('checked').textContent = D.asOf; if ($('sheet').open) detail($('sheet')._id) }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kid],[data-kid-del],#kid-add,[data-detail],[data-pick],#sheet-x'); if (!b) return
    if (b.id === 'sheet-x') { $('sheet').close(); return }
    if (b.dataset.detail) { detail(b.dataset.detail); return }
    var focus = null
    if (b.dataset.g) { S.kids[+b.dataset.kid].g = b.dataset.g; focus = '[data-kid="' + b.dataset.kid + '"][data-g="' + b.dataset.g + '"]' }
    else if (b.dataset.kidDel) { S.kids.splice(+b.dataset.kidDel, 1); focus = '#kid-add' }
    else if (b.id === 'kid-add') { S.kids.push({ g: 'G1' }); focus = '[data-kid="' + (S.kids.length - 1) + '"][data-g="G1"]' }
    else if (b.dataset.pick) { S.school = S.school === b.dataset.pick ? '' : b.dataset.pick; focus = '[data-pick="' + b.dataset.pick + '"]' }
    R.save(); draw()
    var f = focus && document.querySelector(focus); if (f) f.focus({ preventScroll: true })
  })
  document.addEventListener('change', function (e) {
    var k = e.target.dataset.ck; if (!k) return
    if (e.target.checked) S.schoolCheck[k] = true; else delete S.schoolCheck[k]
    R.save()
    if (/:d\d+$/.test(k) && $('sheet').open) { var h = [].slice.call($('sheet-b').querySelectorAll('h3')).filter(function (x) { return /^Dokumen/.test(x.textContent) })[0]; if (h) h.textContent = h.textContent.replace(/\(\d+\//, '(' + Object.keys(S.schoolCheck).filter(function (x) { return x.indexOf($('sheet')._id + ':d') === 0 }).length + '/') }
  })
  $('sheet').addEventListener('close', function () { var f = this._from; if (f && document.contains(f)) f.focus({ preventScroll: true }) })
  $('sheet').addEventListener('click', function (e) { if (e.target === this) this.close() })
  if (window.UAEStore) window.UAEStore.sync([R.KEY], function () { S = R.load() }, draw)
  draw()
})()
