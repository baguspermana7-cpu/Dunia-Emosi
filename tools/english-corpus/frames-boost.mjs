/* PRD-60 breadth: action phrases per situation, "when" adjuncts, and the tier-2/3 frames
 * that keep every level above 100 sentences. Same conventions as frames-common.mjs.
 * Action phrases are whole verb phrases ("open an account"), so the verb and its object
 * always agree; an irregular verb must carry its own past form. */
import { V, X, N, S, A } from './grammar.mjs'
import { POOLS } from './lexicon.mjs'
import { FRAMES } from './frames-common.mjs'

const def = (name, make, list) => { POOLS[name] = list.map(make) }
const add = (u, m, t, en, id, s = {}, o = {}) => FRAMES.push({ u, m, t, en, id, s, ...o })

/* ── pools ─────────────────────────────────────────────────────────────── */
def('when.past', X, ['yesterday|kemarin|k', 'last night|tadi malam|k', 'this morning|pagi tadi|k', 'last Sunday|hari Minggu lalu|k', 'last week|minggu lalu|k'])
def('feelings.neg', A, ['sad|sedih|k', 'angry|marah|k', 'scared|takut|k', 'worried|khawatir|', 'nervous|gugup|', 'shy|malu|', 'bored|bosan|'])
def('family.act', V, ['cook dinner||memasak makan malam|k', 'watch TV||menonton televisi|k', 'go to the park|went to the park|pergi ke taman|k', 'eat lunch|ate lunch|makan siang|k', 'go to the market|went to the market|pergi ke pasar|k', 'play a game||bermain permainan|k', 'clean the house||membersihkan rumah|k', 'read a book|read a book|membaca buku|k', 'sing a song|sang a song|menyanyikan lagu|k'])
def('health.adv', V, ['rest at home||beristirahat di rumah|k', 'drink warm water|drank warm water|minum air hangat|k', 'sleep early|slept early|tidur lebih awal|k', 'see a doctor|saw a doctor|pergi ke dokter|k', 'take some medicine|took some medicine|minum obat|k', 'eat fruit|ate fruit|makan buah|k'])
def('health.sd', X, ['a headache|sakit kepala|', 'a backache|sakit punggung|a', 'a sore knee|lutut sakit|a', 'a migraine|migrain|a'])
def('home.vp.a', V, ['clean the window||membersihkan jendela|a'])
def('school.child', S, ['my son|anak laki-laki saya|a', 'my daughter|anak perempuan saya|a', 'my child|anak saya|a'])
def('family.adj.a', A, ['busy|sibuk|a', 'tired|lelah|a', 'happy|senang|a', 'well|sehat|a', 'late|terlambat|a', 'ready|siap|a'])

const ACT = {
  supermarket: ['buy fresh bread|bought fresh bread|membeli roti segar', 'pay by card|paid by card|membayar dengan kartu', 'return this item||mengembalikan barang ini', 'order groceries online||memesan belanjaan lewat internet', 'get a loyalty card|got a loyalty card|mendapatkan kartu member', 'check the price||memeriksa harga', 'ask about the discount||menanyakan diskon', 'weigh the vegetables||menimbang sayuran', 'find the halal section|found the halal section|menemukan bagian halal', 'buy some dates|bought some dates|membeli kurma'],
  taxi: ['book a taxi||memesan taksi', 'go to the airport|went to the airport|pergi ke bandara', 'pay by card|paid by card|membayar dengan kartu', 'get a receipt|got a receipt|meminta struk', 'change the destination||mengubah tujuan', 'wait for a few minutes||menunggu beberapa menit', 'go to the mall|went to the mall|pergi ke mal', 'get to the hospital|got to the hospital|sampai di rumah sakit', 'stop at the bank||berhenti di bank', 'go to my children\'s school|went to my children\'s school|pergi ke sekolah anak-anak saya'],
  doctor: ['make an appointment|made an appointment|membuat janji temu', 'see a doctor|saw a doctor|bertemu dokter', 'get a prescription|got a prescription|mendapatkan resep', 'have a blood test|had a blood test|melakukan tes darah', 'buy some medicine|bought some medicine|membeli obat', 'get a vaccine|got a vaccine|mendapatkan vaksin', 'ask about the results||menanyakan hasilnya', 'cancel my appointment||membatalkan janji temu saya', 'see a specialist|saw a specialist|bertemu dokter spesialis', 'renew my insurance||memperbarui asuransi saya'],
  schooloffice: ['register my child||mendaftarkan anak saya', 'pay the school fee|paid the school fee|membayar biaya sekolah', 'get the timetable|got the timetable|mendapatkan jadwal pelajaran', 'meet the principal|met the principal|bertemu kepala sekolah', 'buy the uniform|bought the uniform|membeli seragam', 'book the school bus||memesan bus sekolah', 'ask about the homework||menanyakan pekerjaan rumah', 'update my phone number||memperbarui nomor telepon saya', 'collect the report card||mengambil rapor', 'take my child to class|took my child to class|mengantar anak saya ke kelas'],
  landlord: ['renew the contract||memperpanjang kontrak', 'pay the rent|paid the rent|membayar sewa', 'report a problem||melaporkan masalah', 'see the apartment|saw the apartment|melihat apartemen', 'get a copy of the contract|got a copy of the contract|mendapatkan salinan kontrak', 'change the lock||mengganti kunci', 'ask about the deposit||menanyakan uang jaminan', 'park my car||memarkir mobil saya', 'pay the bill|paid the bill|membayar tagihan', 'cancel the contract||membatalkan kontrak'],
  bank: ['open an account||membuka rekening', 'close my account||menutup rekening saya', 'check my balance||memeriksa saldo saya', 'change my PIN||mengganti PIN saya', 'send money home|sent money home|mengirim uang ke kampung halaman', 'get a statement|got a statement|mendapatkan laporan rekening', 'order a new card||memesan kartu baru', 'cancel my card||membatalkan kartu saya', 'update my address||memperbarui alamat saya', 'exchange some money||menukar uang'],
  government: ['apply for a visa||mengajukan visa', 'renew my passport||memperpanjang paspor saya', 'get an Emirates ID|got an Emirates ID|mendapatkan Emirates ID', 'pay the fee|paid the fee|membayar biaya', 'book an appointment||memesan janji temu', 'submit my documents||menyerahkan dokumen saya', 'check my application||memeriksa permohonan saya', 'get a medical test|got a medical test|melakukan tes kesehatan', 'translate my certificate||menerjemahkan surat keterangan saya', 'collect my residence permit||mengambil izin tinggal saya']
}
const OFFICE = new Set(['doctor', 'schooloffice', 'landlord', 'bank', 'government'])
for (const [u, list] of Object.entries(ACT)) def(`${u}.act`, V, list.map((s) => s + '|a'))

for (const u of Object.keys(ACT)) {
  add(u, 'a', '2', 'I would like to {V:b}.', 'Saya ingin {V}.', { V: '$.act' }, { r: ['Of course. Please come this way.', 'Tentu. Silakan lewat sini.'] })
  add(u, 'a', '2', 'Can I {V:b} here?', 'Bisakah saya {V} di sini?', { V: '$.act' }, { r: ['Yes, you can do that here.', 'Ya, Anda bisa melakukannya di sini.'] })
  add(u, 'a', '2', 'Where can I {V:b}?', 'Di mana saya bisa {V}?', { V: '$.act' }, { r: ['You can do that at the front desk.', 'Anda bisa melakukannya di meja depan.'] })
  add(u, 'a', '2', 'How do I {V:b}?', 'Bagaimana cara saya {V}?', { V: '$.act' })
  add(u, 'a', '2', 'I need to {V:b} today.', 'Saya perlu {V} hari ini.', { V: '$.act' })
  add(u, 'a', '2', 'I want to {V:b} on {D}.', 'Saya ingin {V} pada hari {D}.', { V: '$.act', D: 'time.day' })
  add(u, 'a', '3', 'I am here to {V:b}.', 'Saya datang untuk {V}.', { V: '$.act' })
  add(u, 'a', '3', 'Could you help me {V:b}?', 'Bisakah Anda membantu saya {V}?', { V: '$.act' })
  add(u, 'a', '3', 'Could you tell me how to {V:b}?', 'Bisakah Anda memberi tahu saya cara {V}?', { V: '$.act' })
  add(u, 'a', '3', 'How long does it take to {V:b}?', 'Berapa lama waktu yang dibutuhkan untuk {V}?', { V: '$.act' }, { r: ['It usually takes about ten minutes.', 'Biasanya sekitar sepuluh menit.'] })
  if (u !== 'taxi') add(u, 'a', '3', 'Is it possible to {V:b} online?', 'Apakah mungkin {V} lewat internet?', { V: '$.act' })
  if (OFFICE.has(u)) {
    add(u, 'a', '3', 'I came yesterday to {V:b}, but the office was closed.', 'Kemarin saya datang untuk {V}, tetapi kantornya tutup.', { V: '$.act' })
    add(u, 'a', '3', 'Do I need an appointment to {V:b}?', 'Apakah saya perlu janji temu untuk {V}?', { V: '$.act' }, { r: ['Yes, please book one at the front desk.', 'Ya, silakan buat janji di meja depan.'] })
    add(u, 'a', '3', 'What do I need to {V:b}?', 'Apa yang saya butuhkan untuk {V}?', { V: '$.act' })
    add(u, 'a', '3', 'I would like to {V:b} before {M}.', 'Saya ingin {V} sebelum bulan {M}.', { V: '$.act', M: 'time.month' })
  }
}

/* ── kids and school-age: breadth for the thin cells ───────────────────── */
add('greetings', 'ks', '1', '{T}, {P}! My name is {M}.', '{T}, {P}! Nama saya {M}.', { T: '$.time', P: '$.name', M: '$.me' })
add('greetings', 'ks', '1', 'Hello, {P}! I am {M}.', 'Halo, {P}! Saya {M}.', { P: '$.name', M: '$.me' })
add('greetings', 'ks', '1', '{T}, {P}! How are you?', '{T}, {P}! Apa kabar?', { T: '$.time', P: '$.name' }, { r: ['I am fine, thank you.', 'Saya baik, terima kasih.'] })
add('greetings', 'ks', '1', '{M}, this is {P}.', '{M}, ini {P}.', { M: '$.me', P: '$.me' })
add('greetings', 'ks', '2', '{T}, {P}. I am {M}. I am from {C}.', '{T}, {P}. Saya {M}. Saya berasal dari {C}.', { T: '$.time', P: '$.name', M: '$.me', C: '$.country' })
add('greetings', 'ks', '2', 'Hi, {P}! This is my {w}, {M}.', 'Hai, {P}! Ini {w} saya, {M}.', { P: '$.name', w: '$.who', M: '$.me' })
add('greetings', 'ks', '2', '{T}, {P}! Please sit down, {M}.', '{T}, {P}! Silakan duduk, {M}.', { T: '$.time', P: '$.name', M: '$.me' })
add('greetings', 'ks', '3', '{T}, {P}. Nice to meet you. I am {M}.', '{T}, {P}. Senang bertemu denganmu. Saya {M}.', { T: '$.time', P: '$.name', M: '$.me' })
add('greetings', 'ks', '3', 'Please meet my {w}, {M}.', 'Perkenalkan {w} saya, {M}.', { w: '$.who', M: '$.me' }, { r: ['Nice to meet you, {M}.', 'Senang bertemu denganmu, {M}.'], kw: 'w' })
add('greetings', 'ks', '3', 'Thank you for your help, {P}. See you tomorrow!', 'Terima kasih atas bantuanmu, {P}. Sampai jumpa besok!', { P: '$.name' })
add('greetings', 'ks', '3', 'I am sorry, {P}. I am late today.', 'Maaf, {P}. Hari ini saya terlambat.', { P: '$.name' })
add('greetings', 'ks', '3', 'Please call me {M}, {P}.', 'Tolong panggil saya {M}, {P}.', { M: '$.me', P: '$.name' })
add('greetings', 'ks', '3', 'Happy birthday, {M}!', 'Selamat ulang tahun, {M}!', { M: '$.me' }, { r: ['Thank you very much, {P}.', 'Terima kasih banyak, {P}.'], kw: 'birthday', slotsR: { P: '$.name' } })
add('family', 'ks', '1', 'I {V:b} my {n}.', 'Saya {V} {n} saya.', { V: '$.verb', n: '$.n' })
add('family', 'ks', '3', 'I {V:b} with my {n}.', 'Saya {V} bersama {n} saya.', { V: '$.act', n: '$.n' })
add('family', 'ks', '3', 'My {n} and I {V:b} on Sunday.', '{n} saya dan saya {V} pada hari Minggu.', { V: '$.act', n: '$.n' })
add('family', 'ks', '3', 'My {n} {V:s3} on Sunday.', '{n} saya {V} pada hari Minggu.', { V: '$.act', n: '$.n' })
add('family', 'ks', '3', 'Last week, my {n} and I {V:p}.', 'Minggu lalu, {n} saya dan saya {V}.', { V: '$.act', n: '$.n' })
add('family', 'ks', '3', 'My {n} and my {m} {V:b} together.', '{n} saya dan {m} saya {V} bersama.', { V: '$.act', n: '$.n', m: '$.n' })
add('family', 'ks', '3', 'Do you {V:b} with your {n}?', 'Apakah kamu {V} bersama {n} kamu?', { V: '$.act', n: '$.n' }, { r: ['Yes, I {V:b} with my {n}.', 'Ya, saya {V} bersama {n} saya.'], kw: 'n' })
add('feelings', 'ks', '3', 'I was {F} {T}.', '{T} saya {F}.', { F: 'feel', T: 'when.past' })
add('feelings', 'ks', '3', 'Do not be {F}, {M}.', 'Jangan {F}, {M}.', { F: 'feelings.neg', M: 'greetings.me' })
add('feelings', 'ks', '3', 'Are you {F} {W}?', 'Apakah kamu {F} {W}?', { F: 'feel', W: 'when' }, { r: ['No, I am fine. Thank you.', 'Tidak, saya baik-baik saja. Terima kasih.'] })
add('feelings', 'ks', '3', '{S} was {F} {T}.', '{T} {S} {F}.', { S: 'S.3', F: 'feel', T: 'when.past' })
add('feelings', 'ks', '3', 'We were {F} {T}.', '{T} kami {F}.', { F: 'feel', T: 'when.past' })
add('feelings', 'ks', '2', '{S} {be} {F} {W}.', '{S} {F} {W}.', { S: 'S*', F: 'feel', W: 'when' })
add('feelings', 'a', '1', '{S} {be} {F} {W}.', '{S} {F} {W}.', { S: 'S.ad', F: 'feel', W: 'when' })
add('feelings', 'a', '1', 'How do you feel {W}?', 'Bagaimana perasaan Anda {W}?', { W: 'when', F: 'feel' }, { r: ['I feel {F}.', 'Saya merasa {F}.'], kw: 'feel' })
add('feelings', 'a', '1', 'I am not {F} {W}.', 'Saya tidak {F} {W}.', { F: 'feel', W: 'when' })
add('feelings', 'a', '3', 'I was {F} {T}.', '{T} saya {F}.', { F: 'feel', T: 'when.past' })
add('food', 'ks', '3', 'Can I have {n:a} and {f:some}, please?', 'Bolehkah saya minta {n:a} dan {f:some}?', { n: '$.n', f: '$.m' }, { r: ['Sure. Here you are.', 'Tentu. Ini untukmu.'] })
add('food', 'ks', '3', 'I ate {n:a} and drank {d} {T}.', '{T} saya makan {n:a} dan minum {d}.', { n: '$.n', d: '$.drink', T: 'when.past' }, { kw: 'd' })
add('food', 'ks', '3', 'For {M}, I ate {n:a}.', 'Untuk {M}, saya makan {n:a}.', { M: '$.meal', n: '$.n' })
add('food', 'ks', '3', 'Do you want {n:a} or {m:a}?', 'Apakah kamu mau {n:a} atau {m:a}?', { n: '$.snack', m: '$.snack' }, { r: ['I want {n:a}, please.', 'Saya mau {n:a}, tolong.'], kw: 'n' })
add('food', 'ks', '3', 'Please give {S:obj} {n:a}.', 'Tolong beri {S:obj} {n:a}.', { S: 'S.3', n: '$.n' })
add('food', 'ks', '3', '{S} {V:p} {f:gen} {T}.', '{T} {S} {V} {f}.', { S: 'S*', V: '$.verbe', f: '$.m', T: 'when.past' })
add('home', 'ks', '3', 'Is the {n} {A}?', 'Apakah {n} itu {A}?', { n: '$.n', A: '$.adj' }, { r: ['Yes, the {n} is {A}.', 'Ya, {n} itu {A}.'], kw: 'n' })
add('home', 'ks', '3', 'Please {V:b}, {M}.', 'Tolong {V}, {M}.', { V: '$.vp', M: 'greetings.me' })
add('home', 'ks', '3', '{S} {V:p} {T}.', '{T} {S} {V}.', { S: 'S*', V: '$.vp', T: 'when.past' })
add('home', 'ks', '3', 'Can you {V:b} {W}?', 'Bisakah kamu {V} {W}?', { V: '$.vp', W: 'when2' }, { r: ['Yes, I can.', 'Ya, saya bisa.'] })
add('transport', 'ks', '3', 'Which {n} goes to the {p}?', '{n} yang mana yang ke {p}?', { n: '$.pub', p: '$.land', N: 'N' }, { r: ['Take number {N}.', 'Naiklah nomor {N}.'], kw: 'p' })
add('transport', 'ks', '3', 'Please wait for the {n} at the {p}, {M}.', 'Tolong tunggu {n} di {p}, {M}.', { n: '$.pub', p: '$.stop', M: 'greetings.me' }, { kw: 'p' })
add('transport', 'ks', '3', 'Is the {n} {A}?', 'Apakah {n} itu {A}?', { n: '$.n', A: '$.adj' }, { r: ['Yes, it is {A}.', 'Ya, {n} itu {A}.'], kw: 'n' })
add('transport', 'ks', '3', '{S} {V:p} to the {p} {T}.', '{T} {S} {V} ke {p}.', { S: 'S*', V: '$.verb2', p: '$.land', T: 'when.past' }, { kw: 'p' })
add('health', 'ks', '1', 'My {n} hurts {W}.', '{n} saya sakit {W}.', { n: '$.body', W: 'when' })
add('health', 'ks', '1', 'Wash your {n}.', 'Cuci {n} kamu.', { n: '$.body' })
add('health', 'ks', '1', 'Show me your {n}.', 'Tunjukkan {n} kamu.', { n: '$.body' })
add('health', 'ks', '1', '{S} {have} {Y} {W}.', '{S} {Y} {W}.', { S: 'S*', Y: '$.ill', W: 'when' })
add('health', 'ks', '2', 'I go to the doctor because I have {Y}.', 'Saya pergi ke dokter karena saya {Y}.', { Y: '$.ill' })
add('health', 'ks', '2', 'You should {V:b}.', 'Kamu sebaiknya {V}.', { V: '$.adv' })
add('health', 'ks', '2', 'Please {V:b}, {M}.', 'Tolong {V}, {M}.', { V: '$.adv', M: 'greetings.me' })
add('health', 'ks', '2', 'Mom says I should {V:b}.', 'Ibu bilang saya sebaiknya {V}.', { V: '$.adv' })
add('health', 'ks', '2', 'I {V:p} {T}.', '{T} saya {V}.', { V: '$.adv', T: 'when.past' })
add('health', 'ks', '3', 'If you have {Y}, you should {V:b}.', 'Jika kamu {Y}, kamu sebaiknya {V}.', { Y: '$.ill', V: '$.adv' })
add('health', 'ks', '3', 'Yesterday I had {Y}, so I {V:p}.', 'Kemarin saya {Y}, jadi saya {V}.', { Y: '$.ill', V: '$.adv' })
add('health', 'ks', '3', 'What should I do if I have {Y}?', 'Apa yang harus saya lakukan jika saya {Y}?', { Y: '$.ill', V: '$.adv' }, { r: ['You should {V:b}.', 'Kamu sebaiknya {V}.'], kw: 'Y' })
add('health', 'a', '1', '{S} {have} {Y} {W}.', '{S} {Y} {W}.', { S: 'S.ad', Y: '$.ill', W: 'when' })
add('health', 'a', '1', 'My {n} hurts {W}.', '{n} saya sakit {W}.', { n: '$.body', W: 'when' })
add('health', 'a', '3', 'If you have {Y}, you should {V:b}.', 'Jika Anda {Y}, Anda sebaiknya {V}.', { Y: '$.ill', V: '$.adv' })
add('health', 'a', '3', 'Yesterday I had {Y}, so I {V:p}.', 'Kemarin saya {Y}, jadi saya {V}.', { Y: '$.ill', V: '$.adv' })
add('school', 'a', '1', '{S} {V:s} {B}.', '{S} {V} {B}.', { S: 'school.child', V: '$.vsub', B: '$.subj' })
add('school', 'a', '1', '{S} {be} good at {B}.', '{S} pandai {B}.', { S: 'school.child', B: '$.subj' })
add('school', 'a', '1', '{S} {have} {B} on {D}.', '{S} ada pelajaran {B} pada hari {D}.', { S: 'school.child', B: '$.subj', D: 'time.day' }, { kw: 'B' })
add('school', 'a', '3', 'The teacher says {S} {be} good at {B}.', 'Guru mengatakan {S} pandai {B}.', { S: 'school.child', B: '$.subj' })
add('school', 'a', '3', '{S} {be} {F} about {B}.', '{S} {F} tentang pelajaran {B}.', { S: 'school.child', F: 'feelings.move', B: '$.subj' }, { kw: 'B' })
add('family', 'a', '1', 'My {n} is {A}.', '{n} saya {A}.', { n: '$.ad', A: 'family.adj.a' })
add('family', 'a', '1', 'My {n} is {A}.', '{n} saya {A}.', { n: '$.n', A: 'family.adj.a' })
add('transport', 'a', '1', '{S} {V:s} the {n} to the {p}.', '{S} {V} {n} ke {p}.', { S: 'S.ad', V: '$.verb', n: '$.pub', p: '$.land' }, { kw: 'p' })
add('weather', 'a', '1', 'It is {A} {W}.', 'Cuacanya {A} {W}.', { A: '$.adj', W: 'when' })
add('weather', 'a', '1', 'Today is {D}. It is {A}.', 'Hari ini hari {D}. Cuacanya {A}.', { D: 'time.day', A: '$.adj' })
add('time', 'a', '1', '{S} {V:s} at {C}.', '{S} {V} {C}.', { S: 'S.ad', V: '$.act', C: '$.clock' }, { kw: 'C' })
add('time', 'a', '1', 'Today is {D}, and I {V:b} at {C}.', 'Hari ini hari {D}, dan saya {V} {C}.', { D: '$.day', V: '$.act', C: '$.clock' }, { kw: 'D' })

add('home', 'ks', '1', 'The {n} is {C}.', '{n} itu {C}.', { n: '$.cn', C: 'col' })
add('home', 'ks', '2', 'The {n} is {C}.', '{n} itu {C}.', { n: '$.cn', C: 'col' })
add('home', 'ks', '2', 'I see {n:q+C}.', 'Saya melihat {n:q+C}.', { n: '$.cn', C: 'col', N: 'N' })
add('home', 'ks', '3', 'What color is the {n}?', 'Apa warna {n} itu?', { n: '$.cn', C: 'col' }, { r: ['It is {C}.', 'Warnanya {C}.'], kw: 'n' })
add('greetings', 'ks', '1', 'Good night, {P}. Sleep well.', 'Selamat tidur, {P}. Tidur yang nyenyak.', { P: '$.name' })
add('greetings', 'ks', '2', 'Good night, {P}. See you tomorrow.', 'Selamat malam, {P}. Sampai besok.', { P: '$.name' })
add('home', 'a', '1', 'We need {n:a} for our home.', 'Kami butuh {n:a} untuk rumah kami.', { n: '$.n' })
add('home', 'a', '1', 'Do you have {n:a} at home?', 'Apakah Anda punya {n:a} di rumah?', { n: '$.n' }, { r: ['Yes, we have one.', 'Ya, kami punya satu.'] })
add('home', 'a', '1', 'I would like to buy {n:a} for our home.', 'Saya ingin membeli {n:a} untuk rumah kami.', { n: '$.n' })
add('home', 'a', '1', 'Our {n} is {A}.', '{n} kami {A}.', { n: '$.n', A: '$.adj' })
