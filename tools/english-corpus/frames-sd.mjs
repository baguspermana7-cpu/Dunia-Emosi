/* PRD-60: school-age (sd) frames for the cells that kecil would otherwise take whole.
 * Kecil and sd share frames, and a sentence belongs to one mode only, so sd needs templates
 * and non-picturable words of its own. Same conventions as frames-common.mjs. */
import { V, S } from './grammar.mjs'
import { POOLS } from './lexicon.mjs'
import { FRAMES } from './frames-common.mjs'

const add = (u, m, t, en, id, s = {}, o = {}) => FRAMES.push({ u, m, t, en, id, s, cap: 80, ...o })
POOLS['health.adv2'] = [
  'stay in bed|stayed in bed|tinggal di tempat tidur|', 'take a warm bath|took a warm bath|mandi air hangat|', 
  'take a short walk|took a short walk|berjalan sebentar|',
  'drink more water|drank more water|minum lebih banyak air|', 'sleep early|slept early|tidur lebih awal|', 'eat some soup|ate some soup|makan sup|'
].map(V)
POOLS['health.adv3'] = [
  'see the nurse|saw the nurse|menemui perawat|', 'call the doctor|called the doctor|menelepon dokter|', 'stay in bed|stayed in bed|tinggal di tempat tidur|', 'take a short rest|took a short rest|beristirahat sebentar|'
].map(V)
POOLS['S.sd2'] = ['my friend|teman saya', 'my sister|saudara perempuan saya', 'my brother|saudara laki-laki saya', 'my cousin|sepupu saya', 'my teacher|guru saya'].map(S)
POOLS['time.actme'] = [
  'brush my teeth|brushed my teeth|menyikat gigi saya|', 'do my homework|did my homework|mengerjakan PR saya|', 'help my mother|helped my mother|membantu ibu saya|',
  'clean my room|cleaned my room|membersihkan kamar saya|', 'pack my bag|packed my bag|menyiapkan tas saya|', 'wash my face|washed my face|mencuci wajah saya|'
].map(V)

/* greetings tier 1 (level 1) */
add('greetings', 's', '1', 'Good to see you, {P}.', 'Senang bertemu denganmu, {P}.', { P: '$.name' })
add('greetings', 's', '1', '{T}, {P}. I am {M}.', '{T}, {P}. Saya {M}.', { T: '$.time', P: '$.name', M: '$.me' })
add('greetings', 's', '1', '{T}, {P}. How are you today?', '{T}, {P}. Apa kabar hari ini?', { T: '$.time', P: '$.name' }, { r: ['I am fine, thank you. And you?', 'Saya baik, terima kasih. Dan kamu?'] })
add('greetings', 's', '1', 'Hi, {P}. I am {M}, and I am {A} years old.', 'Hai, {P}. Saya {M}, dan saya berumur {A} tahun.', { P: '$.name', M: '$.me', A: 'family.age' })
add('greetings', 's', '1', 'Hello, {P}. My friend is {M}.', 'Halo, {P}. Teman saya adalah {M}.', { P: '$.name', M: '$.me' })
add('greetings', 's', '1', 'Goodbye, {P}. See you tomorrow.', 'Sampai jumpa, {P}. Sampai besok.', { P: '$.name' })
add('greetings', 's', '1', 'Thank you, {P}. You are very kind.', 'Terima kasih, {P}. Kamu sangat baik.', { P: '$.name' })
add('greetings', 's', '1', 'Welcome, {P}. Please come in.', 'Selamat datang, {P}. Silakan masuk.', { P: '$.name' })
add('greetings', 's', '1', 'Excuse me, {P}. Are you {M}?', 'Permisi, {P}. Apakah kamu {M}?', { P: '$.name', M: '$.me' }, { r: ['Yes, I am.', 'Ya, benar.'] })
add('greetings', 's', '1', 'My name is {M}. What is your name, {P}?', 'Nama saya {M}. Siapa namamu, {P}?', { M: '$.me', P: '$.name' })
add('greetings', 's', '1', 'I am from {C}, {P}.', 'Saya berasal dari {C}, {P}.', { C: '$.country', P: '$.name' })
/* family tier 1 (level 2) */
add('family', 's', '1', 'My {n} is {A}.', '{n} saya {A}.', { n: '$.n', A: '$.adj' })
add('family', 's', '1', 'My {n} is very {A}.', '{n} saya sangat {A}.', { n: '$.n', A: '$.adj' })
add('family', 's', '1', 'I {V:b} my {n}.', 'Saya {V} {n} saya.', { V: '$.verb', n: '$.n' })
add('family', 's', '1', 'My {n} lives in {C}.', '{n} saya tinggal di {C}.', { n: '$.n', C: 'greetings.country' }, { kw: 'n' })
add('family', 's', '1', 'This is my {n}. {S} {be} {A}.', 'Ini {n} saya. {S} {A}.', { n: '$.n', S: 'S.3', A: '$.adj' }, { kw: 'n' })
add('family', 's', '1', 'My {n} is {A} years old.', '{n} saya berumur {A} tahun.', { n: '$.sib', A: '$.age' })
add('family', 's', '1', 'My {n} and my {m} are {A}.', '{n} saya dan {m} saya {A}.', { n: '$.n', m: '$.n', A: '$.adj' })
add('family', 's', '1', 'Do you have {n:a}?', 'Apakah kamu punya {n:a}?', { n: '$.n' }, { r: ['Yes, I do.', 'Ya, saya punya.'] })
add('family', 's', '1', 'I {V:b} my {n} every day.', 'Saya {V} {n} saya setiap hari.', { V: '$.verb', n: '$.n' })
/* time + weather tier 1 (level 10) */
add('time', 's', '1', 'I {V:b} at {C}.', 'Saya {V} pada {C}.', { V: '$.actme', C: '$.clock' }, { kw: 'V' })
add('time', 's', '1', 'I {V:b} at {C} every day.', 'Saya {V} pada {C} setiap hari.', { V: '$.act', C: '$.clock' }, { kw: 'V' })
add('time', 's', '1', '{S} {V:s} at {C}.', '{S} {V} pada {C}.', { S: 'S*', V: '$.act', C: '$.clock' }, { kw: 'V' })
add('time', 's', '1', 'It is {C} now.', 'Sekarang {C}.', { C: '$.clock' })
add('time', 's', '1', 'What time do you {V:b}?', 'Pukul berapa kamu {V}?', { V: '$.act', C: '$.clock' }, { r: ['I {V:b} at {C}.', 'Saya {V} pada {C}.'], kw: 'V' })
add('weather', 's', '1', 'It is {A} today.', 'Hari ini {A}.', { A: '$.adj' })
add('weather', 's', '1', 'It is very {A} in the morning.', 'Pagi hari sangat {A}.', { A: '$.adj' })
add('weather', 's', '1', 'The weather is {A} and {B}.', 'Cuacanya {A} dan {B}.', { A: '$.temp', B: '$.sky' })
add('weather', 's', '1', 'Is it {A} today?', 'Apakah hari ini {A}?', { A: '$.adj' }, { r: ['Yes, it is {A}.', 'Ya, hari ini {A}.'], kw: 'A' })
/* health tier 2 (level 18) and tier 3 (level 28) */
add('health', 's', '2', 'You should {V:b}.', 'Kamu sebaiknya {V}.', { V: '$.adv2' })
add('health', 's', '2', 'I have {Y}, so I {V:b}.', 'Saya {Y}, jadi saya {V}.', { Y: '$.ill', V: '$.adv2' })
add('health', 's', '2', 'Please {V:b}, {M}.', 'Tolong {V}, {M}.', { V: '$.adv2', M: 'greetings.me' })
add('health', 's', '2', 'I have {Y} {W}.', 'Saya {Y} {W}.', { Y: '$.ill', W: 'when' })
add('health', 's', '2', 'The doctor says I have {Y}.', 'Dokter berkata saya {Y}.', { Y: '$.ill' })
add('health', 's', '2', 'My {n} hurts, so I {V:b}.', '{n} saya sakit, jadi saya {V}.', { n: '$.body', V: '$.adv3' })
add('health', 's', '2', 'Do you have {Y}?', 'Apakah kamu {Y}?', { Y: '$.ill' }, { r: ['Yes, I have {Y}.', 'Ya, saya {Y}.'], kw: 'Y' })
add('health', 's', '3', 'Yesterday I had {Y}, so I {V:p}.', 'Kemarin saya {Y}, jadi saya {V}.', { Y: '$.ill', V: '$.adv2' })
add('health', 's', '3', 'If you have {Y}, you should {V:b}.', 'Jika kamu {Y}, kamu sebaiknya {V}.', { Y: '$.ill', V: '$.adv2' })
add('health', 's', '3', 'What should I do if I have {Y}?', 'Apa yang harus saya lakukan jika saya {Y}?', { Y: '$.ill', V: '$.adv2' }, { r: ['You should {V:b}.', 'Kamu sebaiknya {V}.'], kw: 'Y' })
add('health', 's', '3', 'My {n} hurts, and I need to {V:b}.', '{n} saya sakit, dan saya perlu {V}.', { n: '$.body', V: '$.adv3' })
add('health', 's', '3', 'The doctor told me to {V:b} {T}.', 'Dokter menyuruh saya {V} {T}.', { V: '$.adv2', T: 'when.past' })
add('health', 's', '3', 'I {V:p} because I had {Y}.', 'Saya {V} karena saya {Y}.', { V: '$.adv2', Y: '$.ill' })
/* time + weather tier 3 (level 30) */
add('time', 's', '3', 'Last week, I {V:p} at {C}.', 'Minggu lalu, saya {V} pada {C}.', { V: '$.act', C: '$.clock' }, { kw: 'V' })
add('time', 's', '3', 'Tomorrow I will {V:b} at {C}.', 'Besok saya akan {V} pada {C}.', { V: '$.act', C: '$.clock' }, { kw: 'V' })
add('time', 's', '3', 'What time did you {V:b} {T}?', 'Pukul berapa kamu {V} {T}?', { V: '$.act', T: 'when.past', C: '$.clock' }, { r: ['I {V:p} at {C}.', 'Saya {V} pada {C}.'], kw: 'V' })
add('weather', 's', '3', 'It was {A} {T}.', '{T} cuacanya {A}.', { A: '$.adj', T: 'when.past' })
add('weather', 's', '3', 'It will be {A} tomorrow.', 'Besok cuacanya akan {A}.', { A: '$.adj' })
add('weather', 's', '3', 'If it is {A}, we will stay at home.', 'Jika cuacanya {A}, kami akan tinggal di rumah.', { A: '$.adj' })

/* school tier 3 (level 24): whose things are where */
add('school', 's', '3', 'Where is {S:poss} {n}?', 'Di mana {n} {S:poss}?', { S: 'S.sd2', n: '$.n' }, { r: ['It is here.', 'Ada di sini.'] })
add('school', 's', '3', 'Where is {S:poss} {n}?', 'Di mana {n} {S:poss}?', { S: 'S.sd2', n: '$.sm', P: '$.ps' }, { r: ['It is {P}.', 'Ada {P}.'], kw: 'n' })
add('school', 's', '3', 'Where is {S:poss} {n}?', 'Di mana {n} {S:poss}?', { S: 'S.sd2', n: '$.lg', P: '$.pl' }, { r: ['It is {P}.', 'Ada {P}.'], kw: 'n' })
add('school', 's', '3', '{S} {have} {n:a} and {m:a}.', '{S} punya {n:a} dan {m:a}.', { S: 'S.sd2', n: '$.sm', m: '$.lg' })
add('school', 's', '3', '{S} {be} {A} {W}.', '{S} {A} {W}.', { S: 'S.sd2', A: 'feel', W: 'when' })
add('school', 's', '3', '{S} {V:p} {B} {T}.', '{T} {S} {V} {B}.', { S: 'S.sd2', V: '$.vsub', B: '$.subj', T: 'when.past' }, { kw: 'B' })
add('school', 's', '3', 'Is {S} good at {B}?', 'Apakah {S} pandai {B}?', { S: 'S.sd2', B: '$.subj' }, { r: ['Yes, {S} is very good at {B}.', 'Ya, {S} sangat pandai {B}.'], kw: 'B' })
