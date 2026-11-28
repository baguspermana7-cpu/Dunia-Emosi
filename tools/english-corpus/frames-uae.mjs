/* PRD-60 templates for the adult UAE situations (A2 = tier 2, B1 = tier 3).
 * Same conventions as frames-common.mjs. Money is dirhams, shops are halal, and the
 * speaker is a newcomer: asking, confirming, politely complaining. */
import { FRAMES, FIXED } from './frames-common.mjs'

const add = (u, t, en, id, s = {}, o = {}) => FRAMES.push({ u, m: 'a', t, en, id, s, ...o })
const fix = (u, t, rows) => rows.forEach((r) => FIXED.push([u, 'a', t, ...r]))

/* ── supermarket ───────────────────────────────────────────────────────── */
add('supermarket', '2', 'Where can I find {f:gen}?', 'Di mana saya bisa menemukan {f}?', { f: '$.f', N: 'N' }, { r: ['It is in aisle {N}.', 'Ada di lorong {N}.'] })
add('supermarket', '2', 'Do you have any {f:any} today?', 'Apakah hari ini ada {f}?', { f: '$.f' }, { r: ['Yes, it is on the shelf by the window.', 'Ya, ada di rak dekat jendela.'] })
add('supermarket', '2', 'I would like a kilo of {f:gen}, please.', 'Saya mau satu kilo {f}, tolong.', { f: '$.kg' })
add('supermarket', '2', 'I would like half a kilo of {f:gen}, please.', 'Saya mau setengah kilo {f}, tolong.', { f: '$.kg' })
add('supermarket', '2', 'I would like a liter of {f:gen}, please.', 'Saya mau satu liter {f}, tolong.', { f: '$.l' })
add('supermarket', '2', 'How much is a kilo of {f:gen}?', 'Berapa harga satu kilo {f}?', { f: '$.kg', X: '$.price' }, { r: ['It is {X}.', 'Harganya {X}.'], kw: 'f' })
add('supermarket', '2', 'Is the {M} halal?', 'Apakah {M} ini halal?', { M: '$.meat' }, { r: ['Yes, all our meat is halal.', 'Ya, semua daging kami halal.'] })
add('supermarket', '2', 'Are these {f:pl} fresh?', 'Apakah {f} ini segar?', { f: '$.cnt' }, { r: ['Yes, they came in this morning.', 'Ya, baru datang pagi ini.'] })
add('supermarket', '2', 'Where is the {n}?', 'Di mana {n}?', { n: '$.n' }, { r: ['It is near the entrance.', 'Ada di dekat pintu masuk.'] })
add('supermarket', '2', 'I would like {n:q} of {f:gen}.', 'Saya mau {n:q} {f}.', { n: '$.pack', f: '$.l', N: 'N.s' }, { kw: 'f' })
add('supermarket', '3', 'Excuse me, is there a discount on {f:gen} today?', 'Permisi, apakah hari ini ada diskon untuk {f}?', { f: '$.f' }, { r: ['Yes, there is a ten percent discount.', 'Ya, ada diskon sepuluh persen.'] })
add('supermarket', '3', 'I cannot find {f:gen}. Can you help me?', 'Saya tidak bisa menemukan {f}. Bisakah Anda membantu saya?', { f: '$.f', N: 'N' }, { r: ['Of course. It is in aisle {N}.', 'Tentu. Ada di lorong {N}.'] })
add('supermarket', '3', 'I will take a kilo of {f:gen} and half a kilo of {g:gen}, please.', 'Saya ambil satu kilo {f} dan setengah kilo {g}, tolong.', { f: '$.kg', g: '$.kg' })
add('supermarket', '3', 'Could you weigh the {f:gen} for me, please?', 'Bisakah Anda menimbang {f} untuk saya?', { f: '$.kg' }, { r: ['Certainly. That is {X}.', 'Tentu. Totalnya {X}.'], kw: 'f', slotsR: { X: '$.price' } })
add('supermarket', '3', 'I bought {f:gen} here yesterday, and it was very good.', 'Kemarin saya membeli {f} di sini, dan sangat bagus.', { f: '$.f' })
add('supermarket', '3', 'Do you have fresh {f:gen} today?', 'Apakah Anda punya {f} segar hari ini?', { f: '$.meat' })
add('supermarket', '3', 'Does the shop deliver {f:gen} to my home?', 'Apakah toko ini mengantar {f} ke rumah saya?', { f: '$.f' }, { r: ['Yes, we deliver for free over one hundred dirhams.', 'Ya, kami antar gratis untuk belanja di atas seratus dirham.'] })
fix('supermarket', '2', [
  ['Can I have a bag, please?', 'Bolehkah saya minta kantong plastik?', 'bag', 'Of course. Here you are.', 'Tentu. Silakan.'],
  ['Do you accept credit cards?', 'Apakah Anda menerima kartu kredit?', 'cards', 'Yes, we accept all major cards.', 'Ya, kami menerima semua kartu utama.'],
  ['Where is the checkout?', 'Di mana kasirnya?', 'checkout', 'It is at the front of the shop.', 'Ada di bagian depan toko.'],
  ['Can you give me the receipt, please?', 'Bisakah Anda memberikan struknya?', 'receipt'],
  ['I think there is a mistake on the receipt.', 'Sepertinya ada kesalahan pada struk ini.', 'mistake'],
  ['Is this shop open on Friday?', 'Apakah toko ini buka pada hari Jumat?', 'Friday', 'Yes, we are open from eight until ten.', 'Ya, kami buka dari pukul delapan sampai pukul sepuluh.'],
  ['Do you have a bag for the frozen food?', 'Apakah Anda punya kantong untuk makanan beku?', 'frozen'],
  ['How much is the total, please?', 'Berapa totalnya?', 'total', 'The total is eighty-five dirhams.', 'Totalnya delapan puluh lima dirham.']
])
fix('supermarket', '3', [
  ['I would like to return this milk because it is past the date.', 'Saya ingin mengembalikan susu ini karena sudah lewat tanggal kedaluwarsa.', 'milk', 'I am very sorry. Let me give you a new one.', 'Mohon maaf. Biar saya berikan yang baru.'],
  ['Could you help me carry these bags to my car?', 'Bisakah Anda membantu saya membawa kantong-kantong ini ke mobil saya?', 'bags', 'Certainly. Please follow me.', 'Tentu. Silakan ikuti saya.'],
  ['I am looking for the halal section.', 'Saya sedang mencari bagian makanan halal.', 'halal'],
  ['Is there a loyalty card for new customers?', 'Apakah ada kartu member untuk pelanggan baru?', 'loyalty', 'Yes, you can sign up at the customer service desk.', 'Ya, Anda dapat mendaftar di meja layanan pelanggan.']
])

/* ── taxi ──────────────────────────────────────────────────────────────── */
add('taxi', '2', 'Please take me to {D}.', 'Tolong antar saya ke {D}.', { D: '$.dest' })
add('taxi', '2', 'I would like to go to {D}.', 'Saya ingin pergi ke {D}.', { D: '$.dest' }, { r: ['Of course. Please get in.', 'Tentu. Silakan masuk.'] })
add('taxi', '2', 'How much is the fare to {D}?', 'Berapa tarif ke {D}?', { D: '$.dest', X: '$.cost' }, { r: ['It is about {X}.', 'Sekitar {X}.'], kw: 'D' })
add('taxi', '2', 'How long does it take to get to {D}?', 'Berapa lama perjalanan ke {D}?', { D: '$.dest', T: '$.time' }, { r: ['It takes about {T}.', 'Sekitar {T}.'], kw: 'D' })
add('taxi', '2', 'Is it far from here to {D}?', 'Apakah jauh dari sini ke {D}?', { D: '$.dest', T: '$.time' }, { r: ['No, it is only {T}.', 'Tidak, hanya {T}.'], kw: 'D' })
add('taxi', '2', 'Could you stop at {D}, please?', 'Bisakah Anda berhenti di {D}?', { D: '$.dest' })
add('taxi', '2', 'The meter is not on.', 'Argonya tidak menyala.', {}, { kw: 'meter' })
add('taxi', '3', 'I need to get to {D} before {C}.', 'Saya harus tiba di {D} sebelum {C}.', { D: '$.dest', C: 'time.clock' }, { r: ['I will do my best. There is some traffic.', 'Saya akan berusaha. Ada sedikit macet.'], kw: 'D' })
add('taxi', '3', 'There is a lot of traffic. Is there a faster route to {D}?', 'Lalu lintas padat. Apakah ada rute yang lebih cepat ke {D}?', { D: '$.dest' })
add('taxi', '3', 'Could you wait here for {T}, please?', 'Bisakah Anda menunggu di sini selama {T}?', { T: '$.time' }, { r: ['Yes, but the meter will keep running.', 'Bisa, tetapi argo tetap berjalan.'], kw: 'T' })
add('taxi', '3', 'The fare was {X}, and the ride took {T}.', 'Tarifnya {X}, dan perjalanan memakan waktu {T}.', { X: '$.cost', T: '$.time' }, { kw: 'X' })
add('taxi', '3', 'I booked a taxi to {D} for {C}.', 'Saya memesan taksi ke {D} untuk {C}.', { D: '$.dest', C: 'time.clock' }, { kw: 'D' })
fix('taxi', '2', [
  ['Can you turn on the meter, please?', 'Bisakah Anda menyalakan argo?', 'meter', 'Yes, of course.', 'Ya, tentu.'],
  ['Please stop here.', 'Tolong berhenti di sini.', 'stop'],
  ['Can you open the trunk, please?', 'Bisakah Anda membuka bagasi?', 'trunk'],
  ['Please turn left at the next light.', 'Tolong belok kiri di lampu merah berikutnya.', 'left'],
  ['Please turn right at the corner.', 'Tolong belok kanan di sudut jalan.', 'right'],
  ['Can I pay by card?', 'Bisakah saya membayar dengan kartu?', 'card', 'Yes, you can pay by card.', 'Ya, Anda bisa membayar dengan kartu.'],
  ['Please keep the change.', 'Simpan saja kembaliannya.', 'change'],
  ['Could you put on the air conditioner, please?', 'Bisakah Anda menyalakan AC?', 'conditioner']
])
fix('taxi', '3', [
  ['I think we are going the wrong way.', 'Sepertinya kita berjalan ke arah yang salah.', 'wrong', 'I am sorry. I will turn around at the next exit.', 'Mohon maaf. Saya akan memutar balik di jalan keluar berikutnya.'],
  ['Could you slow down a little, please?', 'Bisakah Anda memperlambat sedikit?', 'slow'],
  ['Please wait here. I will be back in five minutes.', 'Tolong tunggu di sini. Saya kembali dalam lima menit.', 'wait'],
  ['Could you give me a receipt for the ride?', 'Bisakah Anda memberikan struk untuk perjalanan ini?', 'receipt', 'Yes, I will print it now.', 'Ya, saya cetak sekarang.']
])

/* ── doctor ────────────────────────────────────────────────────────────── */
add('doctor', '2', 'I have {Y}.', 'Saya mengalami {Y}.', { Y: '$.sym' }, { r: ['I am sorry to hear that. Please sit down.', 'Saya turut prihatin. Silakan duduk.'] })
add('doctor', '2', 'How long have you had {Y}?', 'Sudah berapa lama Anda mengalami {Y}?', { Y: '$.sym', Dur: '$.dur' }, { r: ['I have had {Y} {Dur}.', 'Saya mengalami {Y} {Dur}.'], kw: 'Y' })
add('doctor', '2', 'My young child has {Y}.', 'Anak kecil saya mengalami {Y}.', { Y: '$.csym' })
add('doctor', '2', 'Where is {P}?', 'Di mana {P}?', { P: '$.place' }, { r: ['It is on the second floor.', 'Ada di lantai dua.'] })
add('doctor', '2', 'I need {n:a}.', 'Saya membutuhkan {n:a}.', { n: '$.need' })
add('doctor', '2', 'Do I need {n:a}?', 'Apakah saya membutuhkan {n:a}?', { n: '$.need' }, { r: ['Yes, I will arrange it for you.', 'Ya, saya akan mengaturnya untuk Anda.'] })
add('doctor', '2', 'Take this medicine {Fr}.', 'Minum obat ini {Fr}.', { Fr: '$.freq' })
add('doctor', '2', 'You need to rest {R}.', 'Anda perlu beristirahat {R}.', { R: '$.dur' })
add('doctor', '2', 'I would like to see the doctor today.', 'Saya ingin bertemu dokter hari ini.', {})
add('doctor', '3', 'I have had {Y} {Dur}, and the medicine does not help.', 'Saya mengalami {Y} {Dur}, dan obatnya tidak membantu.', { Y: '$.sym', Dur: '$.dur' })
add('doctor', '3', 'Do I need to take the medicine {Fr}?', 'Apakah saya harus minum obat ini {Fr}?', { Fr: '$.freq' }, { r: ['Yes, please take it {Fr}.', 'Ya, silakan minum {Fr}.'] })
add('doctor', '3', 'My child has had {Y} {Dur}. What should I do?', 'Anak saya mengalami {Y} {Dur}. Apa yang harus saya lakukan?', { Y: '$.csym', Dur: '$.dur' }, { r: ['Please keep your child at home and give plenty of water.', 'Tolong biarkan anak Anda di rumah dan beri banyak air.'] })
add('doctor', '3', 'The doctor says I need {n:a}.', 'Dokter mengatakan saya membutuhkan {n:a}.', { n: '$.need' })
add('doctor', '3', 'I booked an appointment for {C} on {D}.', 'Saya membuat janji temu {C} pada hari {D}.', { C: 'time.clock', D: 'time.day' }, { kw: 'D' })
fix('doctor', '2', [
  ['I would like to make an appointment with the doctor.', 'Saya ingin membuat janji temu dengan dokter.', 'appointment', 'Certainly. What day is good for you?', 'Tentu. Hari apa yang cocok untuk Anda?'],
  ['Do you have any allergies?', 'Apakah Anda punya alergi?', 'allergies', 'Yes, I am allergic to penicillin.', 'Ya, saya alergi terhadap penisilin.'],
  ['Please fill in this form.', 'Tolong isi formulir ini.', 'form'],
  ['Here is my insurance card.', 'Ini kartu asuransi saya.', 'insurance'],
  ['You should drink a lot of water.', 'Anda sebaiknya minum banyak air.', 'water'],
  ['Please open your mouth and say ah.', 'Tolong buka mulut Anda dan ucapkan ah.', 'mouth'],
  ['I will check your blood pressure.', 'Saya akan memeriksa tekanan darah Anda.', 'pressure'],
  ['Where does it hurt?', 'Di mana yang sakit?', 'hurt', 'It hurts here, on my left side.', 'Sakit di sini, di sisi kiri saya.']
])
fix('doctor', '3', [
  ['I take medicine for high blood pressure every morning.', 'Saya minum obat tekanan darah tinggi setiap pagi.', 'pressure'],
  ['I need a medical report for my visa application.', 'Saya membutuhkan laporan medis untuk permohonan visa saya.', 'report', 'It will be ready tomorrow afternoon.', 'Laporannya siap besok sore.'],
  ['Please come back in a week if you do not feel better.', 'Silakan kembali seminggu lagi jika Anda belum merasa lebih baik.', 'week'],
  ['Does my insurance cover this treatment?', 'Apakah asuransi saya menanggung perawatan ini?', 'insurance', 'Yes, it covers eighty percent of the cost.', 'Ya, menanggung delapan puluh persen dari biayanya.']
])

/* ── school office ─────────────────────────────────────────────────────── */
add('schooloffice', '2', 'I would like to register my child for {G}.', 'Saya ingin mendaftarkan anak saya ke {G}.', { G: '$.grade' }, { r: ['Of course. Please fill in this form.', 'Tentu. Silakan isi formulir ini.'] })
add('schooloffice', '2', 'My child is in {G}.', 'Anak saya duduk di {G}.', { G: '$.grade' })
add('schooloffice', '2', 'Which documents do I need for {G}?', 'Dokumen apa yang saya butuhkan untuk {G}?', { G: '$.grade', n: '$.docs' }, { r: ['Please bring your child\'s {n}.', 'Tolong bawa {n} anak Anda.'], kw: 'G' })
add('schooloffice', '2', 'I have the {n} here.', 'Saya membawa {n} di sini.', { n: '$.docs' })
add('schooloffice', '2', 'Where can I get {n:a}?', 'Di mana saya bisa mendapatkan {n:a}?', { n: '$.docs' }, { r: ['You can get it at the front desk.', 'Anda bisa mendapatkannya di meja depan.'] })
add('schooloffice', '2', 'Can I make an appointment with the {P}?', 'Bisakah saya membuat janji temu dengan {P}?', { P: '$.staff', D: 'time.day' }, { r: ['Yes, you can see the {P} on {D}.', 'Ya, Anda dapat bertemu {P} pada hari {D}.'], kw: 'P' })
add('schooloffice', '2', 'The school bus picks up my child at {C}.', 'Bus sekolah menjemput anak saya {C}.', { C: 'time.clock' }, { kw: 'bus' })
add('schooloffice', '2', 'My child needs {n:a}.', 'Anak saya membutuhkan {n:a}.', { n: '$.need' })
add('schooloffice', '3', 'My child will start {G} next month.', 'Anak saya akan mulai {G} bulan depan.', { G: '$.grade' })
add('schooloffice', '3', 'When does {G} start?', 'Kapan {G} dimulai?', { G: '$.grade', D: 'time.day' }, { r: ['It starts on {D}.', 'Dimulai pada hari {D}.'], kw: 'G' })
add('schooloffice', '3', 'I forgot to bring the {n}. Can I bring it tomorrow?', 'Saya lupa membawa {n}. Bisakah saya membawanya besok?', { n: '$.docs' }, { r: ['Yes, but please bring it before {C}.', 'Ya, tetapi tolong bawa sebelum {C}.'], slotsR: { C: 'time.clock' } })
add('schooloffice', '3', 'I would like to speak to the {P} about my child.', 'Saya ingin berbicara dengan {P} tentang anak saya.', { P: '$.staff' }, { r: ['Please wait a moment. I will call the {P}.', 'Mohon tunggu sebentar. Saya akan memanggil {P}.'], kw: 'P' })
fix('schooloffice', '2', [
  ['How much is the school fee?', 'Berapa biaya sekolahnya?', 'fee', 'The fee is eight thousand dirhams a year.', 'Biayanya delapan ribu dirham per tahun.'],
  ['Can I pay the fee in three payments?', 'Bisakah saya membayar biaya dalam tiga kali cicilan?', 'payments', 'Yes, you can pay every four months.', 'Ya, Anda bisa membayar setiap empat bulan.'],
  ['What time does school start?', 'Pukul berapa sekolah dimulai?', 'start', 'School starts at seven thirty.', 'Sekolah dimulai pukul tujuh tiga puluh.'],
  ['Does the school have a bus service?', 'Apakah sekolah ini punya layanan bus?', 'bus', 'Yes, the bus stops near your building.', 'Ya, busnya berhenti dekat gedung Anda.'],
  ['Where can I buy the school uniform?', 'Di mana saya bisa membeli seragam sekolah?', 'uniform', 'You can buy it at the school shop.', 'Anda bisa membelinya di toko sekolah.'],
  ['Is my child required to wear a uniform?', 'Apakah anak saya wajib memakai seragam?', 'uniform']
])
fix('schooloffice', '3', [
  ['My son was absent yesterday because he had a fever.', 'Anak laki-laki saya tidak masuk kemarin karena demam.', 'absent', 'Please bring a note from the doctor.', 'Tolong bawa surat keterangan dari dokter.'],
  ['Can you send me the weekly timetable by email?', 'Bisakah Anda mengirimkan jadwal mingguan lewat email?', 'timetable'],
  ['I would like to know how my daughter is doing in class.', 'Saya ingin tahu bagaimana perkembangan anak perempuan saya di kelas.', 'daughter', 'She is doing very well, and she is making friends.', 'Dia berkembang sangat baik dan mulai berteman.'],
  ['My child does not speak much Arabic. Is there extra help?', 'Anak saya belum banyak berbicara bahasa Arab. Apakah ada bantuan tambahan?', 'Arabic', 'Yes, we have a support class twice a week.', 'Ya, kami punya kelas tambahan dua kali seminggu.']
])

/* ── landlord ──────────────────────────────────────────────────────────── */
add('landlord', '2', 'Excuse me, {Pb}.', 'Permisi, {Pb}.', { Pb: '$.problem' }, { r: ['I am sorry. I will send someone tomorrow.', 'Mohon maaf. Saya akan kirim orang besok.'] })
add('landlord', '2', '{Pb}. Can you send someone to fix it?', '{Pb}. Bisakah Anda mengirim orang untuk memperbaikinya?', { Pb: '$.problem' }, { r: ['Yes, I will send a technician today.', 'Ya, saya akan kirim teknisi hari ini.'] })
add('landlord', '2', 'When is the {n} due?', 'Kapan {n} jatuh tempo?', { n: '$.due' }, { r: ['It is due on the first of the month.', 'Jatuh tempo pada tanggal satu setiap bulan.'] })
add('landlord', '2', 'Can I pay the {n} by {P}?', 'Bisakah saya membayar {n} dengan {P}?', { n: '$.due', P: '$.pay' }, { r: ['Yes, you can pay by {P}.', 'Ya, Anda bisa membayar dengan {P}.'], kw: 'P' })
add('landlord', '2', 'Does the apartment have {n:a}?', 'Apakah apartemen ini punya {n:a}?', { n: '$.feat' }, { r: ['Yes, it has {n:a}.', 'Ya, ada {n:a}.'] })
add('landlord', '2', 'Is {n:a} included in the rent?', 'Apakah {n:a} termasuk dalam sewa?', { n: '$.feat' }, { r: ['Yes, it is included.', 'Ya, sudah termasuk.'] })
add('landlord', '2', 'I would like to renew the {n}.', 'Saya ingin memperpanjang {n}.', { n: '$.renew' }, { r: ['Certainly. I will prepare the papers.', 'Tentu. Saya akan menyiapkan berkasnya.'] })
add('landlord', '3', 'I reported that {Pb} last week, but nobody came.', 'Minggu lalu saya melaporkan bahwa {Pb}, tetapi belum ada yang datang.', { Pb: '$.problem' })
add('landlord', '3', 'Please let me know when the technician will come, because {Pb}.', 'Tolong beri tahu saya kapan teknisi akan datang, karena {Pb}.', { Pb: '$.problem' })
add('landlord', '3', 'I will pay the {n} on {D}.', 'Saya akan membayar {n} pada hari {D}.', { n: '$.due', D: 'time.day' }, { kw: 'n' })
add('landlord', '3', 'Who pays for the repair if the {n} is broken?', 'Siapa yang membayar perbaikan jika {n} rusak?', { n: '$.feat2' }, { r: ['The landlord pays for repairs, not the tenant.', 'Pemilik rumah yang membayar perbaikan, bukan penyewa.'] })
fix('landlord', '2', [
  ['How much is the monthly rent?', 'Berapa sewa bulanannya?', 'rent', 'The rent is six thousand dirhams a month.', 'Sewanya enam ribu dirham per bulan.'],
  ['How much is the deposit?', 'Berapa uang jaminannya?', 'deposit', 'The deposit is five percent of the yearly rent.', 'Uang jaminannya lima persen dari sewa tahunan.'],
  ['Can I see the apartment today?', 'Bisakah saya melihat apartemennya hari ini?', 'apartment', 'Yes, you can see it at four o\'clock.', 'Ya, Anda bisa melihatnya pukul empat.'],
  ['Can you give me a copy of the contract?', 'Bisakah Anda memberikan salinan kontrak?', 'contract'],
  ['Where is the parking space?', 'Di mana tempat parkirnya?', 'parking', 'It is on the ground floor, number twelve.', 'Ada di lantai dasar, nomor dua belas.'],
  ['Are pets allowed in the building?', 'Apakah hewan peliharaan boleh di gedung ini?', 'pets', 'No, pets are not allowed in the building.', 'Tidak, hewan peliharaan tidak diperbolehkan di gedung ini.']
])
fix('landlord', '3', [
  ['The contract says I must pay in four cheques.', 'Di kontrak tertulis saya harus membayar dengan empat cek.', 'cheques'],
  ['Can I leave early if I find a new job in another city?', 'Bisakah saya pindah lebih awal jika saya mendapat pekerjaan baru di kota lain?', 'leave', 'You must give two months\' notice in writing.', 'Anda harus memberi pemberitahuan tertulis dua bulan sebelumnya.'],
  ['My neighbor plays loud music late at night. Can you talk to him?', 'Tetangga saya memutar musik keras larut malam. Bisakah Anda berbicara dengannya?', 'neighbor', 'I will talk to him this week.', 'Saya akan berbicara dengannya minggu ini.'],
  ['I would like to know who pays the water and electricity bill.', 'Saya ingin tahu siapa yang membayar tagihan air dan listrik.', 'bill', 'The tenant pays the water and electricity bill.', 'Penyewa yang membayar tagihan air dan listrik.']
])

/* ── bank ──────────────────────────────────────────────────────────────── */
add('bank', '2', 'I would like to open {n:a}.', 'Saya ingin membuka {n:a}.', { n: '$.open' }, { r: ['Of course. Please sit down.', 'Tentu. Silakan duduk.'] })
add('bank', '2', 'I would like to send {Am} to Indonesia.', 'Saya ingin mengirim {Am} ke Indonesia.', { Am: '$.amount' }, { r: ['Please fill in this transfer form.', 'Tolong isi formulir transfer ini.'], kw: 'Indonesia' })
add('bank', '2', 'I would like to withdraw {Am}, please.', 'Saya ingin menarik {Am}.', { Am: '$.amount' }, { r: ['Of course. Please enter your PIN.', 'Tentu. Silakan masukkan PIN Anda.'], kw: 'withdraw' })
add('bank', '2', 'I would like to deposit {Am}.', 'Saya ingin menyetor {Am}.', { Am: '$.amount' }, { kw: 'deposit' })
add('bank', '2', 'Please bring your {n}.', 'Tolong bawa {n} Anda.', { n: '$.docs' })
add('bank', '2', 'My {n} is blocked.', '{n} saya diblokir.', { n: '$.blk' }, { r: ['I will unblock it for you now.', 'Saya akan membukanya untuk Anda sekarang.'] })
add('bank', '2', 'I forgot my {n}.', 'Saya lupa {n} saya.', { n: '$.forgot' }, { r: ['Do not worry. I can help you reset it.', 'Jangan khawatir. Saya bisa membantu Anda mengaturnya ulang.'] })
add('bank', '2', 'Where is the nearest {n}?', 'Di mana {n} terdekat?', { n: '$.near' }, { r: ['It is next to the supermarket.', 'Ada di sebelah supermarket.'] })
add('bank', '3', 'I would like to apply for {n:a}.', 'Saya ingin mengajukan {n:a}.', { n: '$.apply' }, { r: ['Please bring your salary certificate.', 'Tolong bawa surat keterangan gaji Anda.'] })
add('bank', '3', 'How long does it take to open {n:a}?', 'Berapa lama untuk membuka {n:a}?', { n: '$.open', T: 'government.time' }, { r: ['It takes about {T}.', 'Sekitar {T}.'], kw: 'n' })
add('bank', '3', 'My salary arrives on the twenty-fifth of every month.', 'Gaji saya masuk pada tanggal dua puluh lima setiap bulan.', {}, { kw: 'salary' })
add('bank', '3', 'I need a statement for the last {N} months.', 'Saya membutuhkan laporan rekening untuk {N} bulan terakhir.', { N: 'N.s' }, { r: ['It will be ready in a few minutes.', 'Akan siap dalam beberapa menit.'], kw: 'statement' })
fix('bank', '2', [
  ['What documents do I need to open an account?', 'Dokumen apa yang saya butuhkan untuk membuka rekening?', 'documents', 'You need your passport and your Emirates ID.', 'Anda memerlukan paspor dan Emirates ID Anda.'],
  ['What is my balance, please?', 'Berapa saldo saya?', 'balance', 'Your balance is two thousand dirhams.', 'Saldo Anda dua ribu dirham.'],
  ['Can I get a new card?', 'Bisakah saya mendapat kartu baru?', 'card', 'Yes, it will be ready in three days.', 'Ya, kartunya siap dalam tiga hari.'],
  ['I would like to change my PIN.', 'Saya ingin mengganti PIN saya.', 'PIN'],
  ['Can I use my card in Indonesia?', 'Bisakah saya memakai kartu saya di Indonesia?', 'Indonesia', 'Yes, but there is a small fee.', 'Bisa, tetapi ada biaya kecil.'],
  ['Is there a fee for this transfer?', 'Apakah ada biaya untuk transfer ini?', 'fee', 'Yes, the fee is fifteen dirhams.', 'Ya, biayanya lima belas dirham.'],
  ['Could you please explain the monthly fee?', 'Bisakah Anda menjelaskan biaya bulanannya?', 'fee']
])
fix('bank', '3', [
  ['There is a payment on my statement that I did not make.', 'Ada pembayaran di laporan rekening saya yang tidak saya lakukan.', 'payment', 'I will open an investigation right away.', 'Saya akan segera membuka penyelidikan.'],
  ['I would like to set up a standing order for the rent.', 'Saya ingin mengatur pembayaran otomatis untuk sewa.', 'order'],
  ['Can I speak to the bank manager about a loan?', 'Bisakah saya berbicara dengan manajer bank tentang pinjaman?', 'manager', 'Of course. Please wait a moment.', 'Tentu. Mohon tunggu sebentar.'],
  ['The ATM kept my card. What should I do?', 'ATM menelan kartu saya. Apa yang harus saya lakukan?', 'ATM', 'Please come to the branch with your passport.', 'Silakan datang ke kantor cabang membawa paspor Anda.']
])

/* ── government office ─────────────────────────────────────────────────── */
add('government', '2', 'I would like to apply for {n:a}.', 'Saya ingin mengajukan {n:a}.', { n: '$.apply' }, { r: ['Please fill in this form.', 'Silakan isi formulir ini.'] })
add('government', '2', 'Please bring your {n}.', 'Tolong bawa {n} Anda.', { n: '$.docs' })
add('government', '2', 'How much is the fee for {n:a}?', 'Berapa biaya untuk {n:a}?', { n: '$.apply', F: '$.fee' }, { r: ['The fee is {F}.', 'Biayanya {F}.'], kw: 'n' })
add('government', '2', 'How long does it take to get {n:a}?', 'Berapa lama untuk mendapatkan {n:a}?', { n: '$.apply', T: '$.time' }, { r: ['It takes about {T}.', 'Sekitar {T}.'], kw: 'n' })
add('government', '2', 'Where is counter {N}?', 'Di mana loket {N}?', { N: 'N' }, { r: ['It is on the left, next to the door.', 'Ada di sebelah kiri, di samping pintu.'], kw: 'counter' })
add('government', '2', 'Number {N}, please go to counter {M}.', 'Nomor {N}, silakan menuju loket {M}.', { N: 'N', M: 'N' }, { kw: 'counter' })
add('government', '2', 'I have {n:a} here.', 'Saya membawa {n:a} di sini.', { n: '$.docs' })
add('government', '3', 'My {n} expires in {M}.', '{n} saya berakhir pada bulan {M}.', { n: '$.apply', M: 'time.month' }, { r: ['Please renew it one month before.', 'Silakan perpanjang satu bulan sebelumnya.'], kw: 'n' })
add('government', '3', 'I need to renew my {n} before {M}.', 'Saya harus memperpanjang {n} saya sebelum bulan {M}.', { n: '$.apply', M: 'time.month' }, { kw: 'n' })
add('government', '3', 'I have an appointment at {C}.', 'Saya punya janji temu {C}.', { C: 'time.clock' }, { r: ['Please take a number and wait.', 'Silakan ambil nomor antrean dan tunggu.'], kw: 'appointment' })
add('government', '3', 'Is the {n} ready? I applied for it {T} ago.', 'Apakah {n} saya sudah siap? Saya mengajukannya {T} yang lalu.', { n: '$.apply', T: '$.time' }, { r: ['Not yet. Please come back next week.', 'Belum. Silakan kembali minggu depan.'], kw: 'n' })
add('government', '3', 'My sponsor will come with me to submit the {n}.', 'Sponsor saya akan datang bersama saya untuk menyerahkan {n}.', { n: '$.docs' })
fix('government', '2', [
  ['Excuse me, where do I take a ticket number?', 'Permisi, di mana saya mengambil nomor antrean?', 'ticket', 'The machine is at the entrance.', 'Mesinnya ada di pintu masuk.'],
  ['Do I need an appointment?', 'Apakah saya perlu janji temu?', 'appointment', 'Yes, you can book one online.', 'Ya, Anda bisa memesannya lewat internet.'],
  ['Can you check my application, please?', 'Bisakah Anda memeriksa permohonan saya?', 'application'],
  ['Is this form correct?', 'Apakah formulir ini sudah benar?', 'form', 'Please sign here and here.', 'Silakan tanda tangan di sini dan di sini.'],
  ['I do not speak Arabic. Can you speak English, please?', 'Saya tidak bisa bahasa Arab. Bisakah Anda berbicara bahasa Inggris?', 'Arabic', 'Yes, I can help you in English.', 'Ya, saya bisa membantu Anda dalam bahasa Inggris.'],
  ['Where can I make a copy of my passport?', 'Di mana saya bisa memfotokopi paspor saya?', 'copy', 'There is a copy shop next door.', 'Ada tempat fotokopi di sebelah.']
])
fix('government', '3', [
  ['My residence permit is ready, but I lost the receipt.', 'Izin tinggal saya sudah siap, tetapi saya kehilangan tanda terimanya.', 'receipt', 'Please bring your passport and we will check the system.', 'Tolong bawa paspor Anda dan kami akan memeriksa sistem.'],
  ['I would like to add my wife and my children to my residence visa.', 'Saya ingin menambahkan istri dan anak-anak saya ke visa tinggal saya.', 'wife', 'You will need the marriage certificate and the birth certificates.', 'Anda memerlukan akta nikah dan akta kelahiran.'],
  ['Can I track my application online?', 'Bisakah saya melacak permohonan saya secara daring?', 'track', 'Yes, you can use the application number on your receipt.', 'Ya, Anda dapat memakai nomor permohonan pada tanda terima Anda.'],
  ['The officer said my documents need an official translation.', 'Petugas mengatakan dokumen saya memerlukan terjemahan resmi.', 'translation']
])
