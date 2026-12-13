# PRD-60 English Adventure: belajar Inggris terstruktur dari kata ke kalimat ke percakapan

- **Status:** rancangan 2026-11-28. Gelombang 60A (data + mesin + uji) dikerjakan lebih dulu; 60B-60E menyusul, satu gelombang = satu rilis.
- **Sumber (owner, 2026-11-28, kata demi kata):**
  1. "spelling learning juga improve dengan kata2 yang common dipakai untuk percakapan, dan mungkin bisa dikembangkan jadi
     selain kata2 ke kalimat2 misalnya melengkapi kalimat, buat sekitar 10-30 level, kalimat itu dibagi percakapan2
     sehari2 buat enginenya, dan ada 3 mode easy-medium-hard itu pemilihannya pada halaman awal game"
  2. "bener2 terstruktur model belajarnya super comprehensive, buat enginenya 10000-50000 kalimat yang kaya, agar nggak
     terlihat banyak dibagi perlevel atau kategory, rancang metodenya agar sangat mudah diikuti oleh anak SD kelas 2 ke
     atas dan ada mode anak kecil dan dewasa (istri saya, persiapan relokasi ke UAE)"
  3. Gambar/ikon harus akurat, tidak pernah emoji. Suara harus alami (TTS).
- **Game yang diperluas:** G27 Spelling Adventure (`games/ejaan-inggris.html/.js`, kata + gambar + suara + simpanan per anak)
  dan G28 Stinky & Dirty (`games/stinky-dirty.html/.js`, kartu cerita + pertanyaan). Mesin, simpanan, dan seni mereka
  dipakai ulang, tidak ditulis ulang.
- **Pembaca:** owner (keputusan), sesi pelaksana (langkah, berkas, bukti).

## 0. Aturan yang berlaku di semua gelombang

1. **Hukum dulu, bukti merah dulu.** Setiap butir punya hukum yang bisa dicek dengan satu perintah (bagian 12). Hukum
   harus gagal pada mutasi yang disengaja sebelum dianggap benar.
2. **Tanpa emoji** di antarmuka, data, dan gambar. Ikon dan gambar adalah berkas (webp/svg) yang akurat untuk kata yang
   diajarkan, bukan glif emoji.
3. **Tanpa jaringan** di aplikasi. Semua data dan suara dimuat dari berkas lokal; luring penuh (service worker).
4. **Per anak / per profil.** Simpanan memakai `avatarScopedGet/Set` (save-engine), seperti G27 dan G28.
5. **Tanpa pustaka baru.** Vanilla JS, nol build. Pembangkit korpus adalah skrip Node di `tools/`, hasilnya berkas `.js` statis.
6. **Tidak menyentuh** `games/uae/*` dan halaman relokasi yang sudah ada. Isi UAE di PRD ini adalah korpus kalimat baru,
   bukan perubahan halaman itu.
7. **Anak SD kelas 2+ harus bisa mengikutinya sendiri:** satu jalur, satu tombol "Lanjut", tanpa menu kategori.
8. Hasil dilaporkan dengan bukti (keluaran perintah), bukan kata-kata. Hukum yang tidak terbukti dilaporkan PERTAMA.

## 1. Masalah dan tujuan

**Sekarang.** G27 mengajarkan ejaan kata (330 kata, per kategori, tanpa kunci level). G28 menyajikan kartu cerita. Tidak ada
jalur dari kata ke kalimat ke percakapan, tidak ada pengulangan berjarak, dan tidak ada isi untuk orang dewasa.

**Tujuan.** Satu jalur belajar Inggris yang terstruktur:
kata sehari-hari -> kalimat -> melengkapi kalimat -> menyusun kalimat -> membalas percakapan, dengan:
- 30 level per mode; setiap level punya satu situasi percakapan sehari-hari;
- korpus 10.000+ kalimat (target jangka panjang 50.000) dengan terjemahan Indonesia, supaya jarang bertemu soal yang sama;
- tiga mode pengguna: **Anak kecil**, **Anak SD (kelas 2-6)**, **Dewasa** (A1-B1, persiapan hidup di UAE);
- tiga tingkat bantuan (**mudah / sedang / sulit**) yang dipilih di halaman awal;
- pengulangan berjarak (spaced repetition) per anak.

## 2. Metode belajar (inti PRD)

### 2.1 Satu jalur, bukan daftar kategori
Anak tidak memilih "kategori" dari menu. Halaman jalur menampilkan satu peta level 1-30 dan satu tombol besar
**Lanjut**. Tombol itu memilih sesi: sekitar 60% kalimat baru dari level sekarang, 40% ulangan dari level-level sebelumnya
yang sudah jatuh tempo. Situasi (unit) ditampilkan kecil sebagai nama level ("Level 5: Makan"), bukan sebagai pintu
masuk. Hasilnya: isi terasa tidak terbagi-bagi, padahal datanya terstruktur.

### 2.2 Spiral tiga putaran
Setiap situasi dikunjungi tiga kali dengan tata bahasa makin kaya (tier 1, 2, 3):

| Tier | Level (SD / anak kecil) | Isi | Contoh (unit Makan) |
|---|---|---|---|
| 1 | 1-10 | kalimat inti: "This is", "I like", "I have", "It is" | "I like rice." |
| 2 | 11-20 | kalimat lebih panjang: sifat, jumlah, tempat, kebiasaan, pertanyaan | "She eats a big egg every morning." |
| 3 | 21-30 | tanya-jawab, bentuk lampau/akan, permintaan sopan | "Can I have a glass of milk, please?" |

Dewasa mengikuti CEFR: level 1-10 = A1, 11-20 = A2, 21-30 = B1.

### 2.3 Peta level (sumber tunggal: `LEVEL_PLAN` di `games/data/english-engine.js`)

Anak kecil dan SD (10 slot x 3 tier). Slot 10 menggabungkan dua unit kecil:

| Slot | Unit | Nama level |
|---|---|---|
| 1 | greetings | Salam |
| 2 | family | Keluarga |
| 3 | feelings | Perasaan |
| 4 | school | Sekolah |
| 5 | food | Makan |
| 6 | home | Rumah |
| 7 | shopping | Belanja |
| 8 | health | Sehat |
| 9 | transport | Perjalanan |
| 10 | time + weather | Waktu dan cuaca |

Level n = slot ((n-1) mod 10) + 1, tier floor((n-1)/10) + 1.

Dewasa (18 unit; unit UAE di tier 2 dan 3):

| Level | Isi |
|---|---|
| 1-10 (A1) | sebelas unit harian dengan register dewasa (salam, keluarga, perasaan, waktu+cuaca, makan, rumah, belanja, transportasi, kesehatan, sekolah anak) |
| 11-17 (A2) | tujuh unit UAE tier 2: supermarket, taksi, dokter, kantor sekolah, pemilik rumah, bank, kantor pemerintah |
| 18-20 (A2) | unit harian tier 2 (keluarga+rumah, makan+belanja, transportasi+waktu) |
| 21-27 (B1) | tujuh unit UAE tier 3 (urutan sama) |
| 28-30 (B1) | unit harian tier 3: percakapan ringan, kesehatan+perasaan, ulangan hidup di UAE |

### 2.4 Pengulangan berjarak (Leitner, 5 kotak)
Setiap kalimat per anak punya `{box, due, seen, right, wrong}`.
- Jawaban benar tanpa bantuan: kalimat baru (belum pernah dijawab) langsung ke kotak 2; selain itu kotak + 1 (maks 5);
  jatuh tempo = hari ini + interval[kotak].
- Interval (hari): kotak 1 = 0 (ulang di sesi yang sama), 2 = 1, 3 = 3, 4 = 7, 5 = 16.
- Benar dengan bantuan: kotak tetap, jatuh tempo besok.
- Salah: kotak kembali ke 1, jatuh tempo hari ini.
- Sesi: item jatuh tempo lebih dulu (paling lama terlambat, paling banyak salah), lalu kalimat baru dari level
  sekarang, lalu pengisi dari level sebelumnya.
- Fungsi murni, hari diberikan pemanggil (`today` = bilangan bulat), supaya bisa diuji tanpa jam.

### 2.5 Level dan bintang
- 1 bintang >= 60% benar, 2 bintang >= 80%, 3 bintang >= 95% tanpa bantuan.
- Level n+1 terbuka bila level n >= 1 bintang. Level yang sudah terbuka selalu bisa diulang (tetap semangat "drill, bukan
  kunci" milik G27).
- **Tes penempatan** (dewasa, dan anak SD lewat orang tua): 12 soal lintas level. Level naik satu per satu bila >= 75%
  jawabannya sendiri benar (>= 2 soal); level pertama yang gagal menghentikan kenaikan, jadi level rendah yang kuat tidak
  merata-ratakan level tinggi yang lemah. Hasilnya membuka level sampai tingkat yang dikuasai, supaya istri owner tidak mengulang A1 yang sudah ia kuasai.
- Anak kecil: tidak ada gagal. Salah dua kali berarti jawaban benar ditampilkan dan item dijadwalkan ulang.

## 3. Tiga mode pengguna

| | Anak kecil (4-7 th) | Anak SD (kelas 2-6) | Dewasa (A1-B1) |
|---|---|---|---|
| Kalimat | 2-6 kata, benda nyata | 3-12 kata | 5-18 kata |
| Isi utama | gambar + suara | membaca + mengetik | situasi nyata (UAE) |
| Jenis latihan | pilih kata dari gambar, eja kata, lengkapi (pilihan), susun (<=5 kata) | semua 5 jenis | semua 5 jenis, balas dialog sejak level 1 |
| Terjemahan | selalu terlihat | tergantung tingkat | tergantung tingkat |
| Suara | otomatis, kalimat dibacakan | tombol dengar | tombol dengar + kecepatan 0,8x |
| Antarmuka | tombol sangat besar, tanpa pengetikan panjang | tombol 56 px, papan huruf | huruf lebih kecil, daftar kemajuan |
| Kosakata | kata ber-gambar | kata sekolah dan rumah | UAE: supermarket, dokter, bank, taksi, sewa rumah, kantor pemerintah, kantor sekolah |

Pemilihan mode ada di halaman awal (bagian 5) dan dapat diganti per profil.

## 4. Jenis latihan

| Kode | Latihan | Soal | Jawaban | Sumber data |
|---|---|---|---|---|
| `spell` | Eja kata | gambar/terjemahan + suara | mengetik atau menyusun huruf `kw` | `kw` tiap kalimat |
| `choose` | Pilih kata | gambar/terjemahan | satu dari 3-4 kata | `kw` + pengecoh kelas lain |
| `cloze` | Lengkapi kalimat | kalimat dengan satu kata kosong | pilih atau ketik | `kw` pada kalimat |
| `order` | Susun kata | kata acak (+ pengecoh di level sulit) | urutan kata | seluruh kalimat |
| `reply` | Pilih balasan | pertanyaan/ucapan | satu dari 3-4 balasan | baris dialog (`reply`) |

Aturan benar-by-construction:
- **Pengecoh tidak boleh benar.** Pengecoh cloze berasal dari kelas semantik (`cls`) yang berbeda, dan ada hukum yang
  memeriksa bahwa mengganti kata kosong dengan pengecoh tidak pernah menghasilkan kalimat yang ada di korpus.
- Pengecoh balasan berasal dari pola dialog (`pat`) yang berbeda.
- Jawaban diterima dengan normalisasi: kapital, spasi ganda, tanda baca akhir, apostrof, dan daftar jawaban alternatif.
- Salah ketik satu huruf (kata >= 5 huruf) dilaporkan "hampir benar", bukan benar, dan tidak menghukum kotak SR.

### 4.1 Tingkat mudah / sedang / sulit (dipilih di halaman awal)

| | Mudah | Sedang | Sulit |
|---|---|---|---|
| Pilihan | 3 | 4 | tanpa pilihan (mengetik) pada cloze; pengecoh ditambahkan pada susun kata |
| Terjemahan | selalu | muncul setelah salah atau minta bantuan | tersembunyi sampai selesai |
| Huruf pertama | diberikan pada `spell` | tidak | tidak |
| Bantuan | tidak terbatas | 3 per sesi | 1 per sesi |
| Suara | otomatis | tombol | tombol, satu kali putar ulang |
| Jenis soal | `choose`, `cloze` pilihan, `order` | campuran | campuran dengan `spell`, `order` pengecoh, `reply` |
| Panjang sesi | 8 soal | 10 soal | 12 soal |

Tingkat adalah **bantuan**, bukan level. Level (isi) naik lewat bintang; tingkat dapat diganti kapan saja di halaman awal.

## 5. Halaman awal game (alur)

1. **Siapa yang belajar?** Kartu mode: Anak kecil / Anak SD / Dewasa (gambar akurat, tanpa emoji).
2. **Tingkat:** tiga tombol Mudah / Sedang / Sulit (default sesuai mode: kecil = Mudah, SD = Sedang, dewasa = Sedang).
3. **Lanjut** (satu tombol besar) membuka sesi berikutnya. "Peta level" adalah tombol sekunder.
4. Pengulangan hari ini ditampilkan sebagai satu angka kecil ("12 kalimat menunggu diulang"), bukan daftar.

Kerangka halaman memakai ulang `ejaan-inggris.html` (judul, tombol clay `.pill`, tokoh truk/digger) dan token
`DESIGN.md`. Layar baru: `scr-mode`, `scr-path`, `scr-lesson`. Tidak ada dialog native.

## 6. Korpus (10.000+ kalimat)

### 6.1 Bentuk data
Satu berkas per unit: `games/data/english-corpus/<unit>.js`, mendaftarkan `EnglishCorpus.units['<unit>']`:

```
{ kecil: [row, ...], sd: [row, ...], dewasa: [row, ...] }
row = [en, id, level, kw, cls, pat, replyEn?, replyId?]
```
- `en`: kalimat Inggris. `id`: terjemahan Indonesia. `level`: 1-30 di dalam mode.
- `kw`: kata kunci (huruf kecil, satu kata) untuk `spell`, `choose`, `cloze`.
- `cls`: kelas semantik `kw` (untuk pengecoh). `pat`: id pola pembangkit (untuk pengecoh balasan dan diagnosis).
- `replyEn`/`replyId`: balasan dialog bila baris ini sebuah tanya-jawab.
- ID kalimat stabil = hash FNV-1a 32-bit dari `mode|en`, tidak bergantung urutan, sehingga simpanan SR tetap berlaku
  saat korpus dibangun ulang.

### 6.2 Pembangkit (`tools/build-english-corpus.mjs`)
Kalimat dibangkitkan dari **templat + kosakata + tata bahasa**, benar menurut konstruksi:
- artikel a/an menurut bunyi (hour, university, one, dst. sebagai pengecualian tertulis);
- jamak teratur dan tidak teratur (tabel pengecualian), kata massa tidak pernah memakai a/an atau jamak;
- kata kerja orang ketiga tunggal (-s/-es/-ies, has, does, goes), bentuk -ing (penggandaan konsonan), lampau teratur dan tidak
  teratur;
- kata ganti (I/you/we/they/he/she + nama) dengan be/have/do dan kata ganti milik yang sepakat;
- terjemahan Indonesia lewat kelas penggolong (seekor, sebuah, seorang) dan urutan nomina-sifat;
- tier menentukan tata bahasa yang boleh muncul; kosakata mengurut dari yang paling umum.
Setiap slot memakai kolam kata dengan tipe, sehingga "The cat drinks a red bus" tidak dapat dibangkitkan. Slot kosong atau
bentuk yang tidak ada (mis. jamak kata massa) menghentikan pembangkit dengan galat, bukan menghasilkan teks aneh.
Pembangkit deterministik (benih tetap), jadi keluaran sama di setiap mesin.

Pemeriksaan manusia: pembangkit mencetak 200 kalimat acak; semuanya dibaca dan templat yang menghasilkan kalimat janggal
diperbaiki sebelum rilis.

### 6.3 Ukuran dan skala
- Gelombang 60A: >= 10.000 kalimat berbeda; tiap (mode, level) >= 100 kalimat.
- Ke 50.000: menambah kolam kata dan templat (data), tanpa mengubah mesin. Anggaran ukuran per unit diukur setelah gzip
  (<= 40 KB per unit); dimuat per unit sesuai level (bukan semua sekaligus), dan di-precache oleh service worker saat luring.

## 7. Gambar dan ikon (akurat, tanpa emoji)

- Setiap `kw` pada mode anak kecil wajib punya gambar yang tepat mewakili kata itu. Sumber berurutan:
  (1) gambar G27 yang sudah ada (`assets/spelling/**`, lembar aset owner), (2) gambar Fluent Emoji (MIT) yang sudah
  dirender menjadi berkas webp seperti yang sudah dilakukan G27, (3) gambar yang digambar sendiri bila tidak ada.
- Tidak boleh karakter emoji di UI: gambar selalu `<img>`/svg.
- Kata abstrak (verb, sifat) memakai gambar adegan, bukan ikon asal-asalan; kata yang tidak bisa digambar dengan akurat
  tidak masuk mode anak kecil.
- Hukum cakupan (60D): setiap `kw` anak kecil punya berkas gambar; dilaporkan sejak 60A, digate di 60D.

## 8. Suara (rencana saja)

PRD-55 menghapus TTS bawaan peramban (suara beda di tiap perangkat). Suara baru adalah **audio pra-render** dari model
sumber terbuka yang alami:
- Kandidat: Kokoro-82M (Apache-2.0, kualitas tinggi, kecil) atau Piper (MIT, ringan, CPU). Dipilih di 60C lewat tes dengar.
- Alur: skrip `tools/render-english-audio.*` membaca korpus, merender `en` per kalimat (kecepatan normal; dewasa tambahan 0,8x),
  mengompres ke `.webm` (opus), menaruh di `assets/english/audio/<mode>/<hash>.webm`, dan membuat `verified.json` (ASR memeriksa
  teks == audio, seperti G27 `assets/spelling/audio/verified.json`).
- Ukuran: ~12.000 kalimat x ~8 KB = ~100 MB, terlalu besar untuk diunduh sekaligus. Strateginya: audio per unit, dimuat
  malas dan dipanaskan hanya untuk level yang terbuka; kalimat tier 3 dan level yang belum terbuka tidak diunduh.
- **Tidak ada model yang dipasang atau diunduh di 60A.** Tidak ada permintaan jaringan oleh aplikasi.
- Tanpa audio: soal tetap dapat diselesaikan dari teks dan gambar (tombol bisu PRD-55 tetap berlaku).

## 9. Simpanan dan profil

- Kunci: `dunia-g27-english-v1` lewat `avatarScopedGet/Set` (per anak), terpisah dari `dunia-g27-spelling` supaya kemajuan ejaan
  lama tetap utuh. Bentuk:
  `{ v:1, mode, diff, items:{sid:{box,due,seen,right,wrong,last}}, levels:{'sd:5':{stars,runs}}, placement:{...} }`.
- Profil dewasa bukan avatar anak: memakai avatar yang sama dengan nama "Dewasa" (disepakati di 60B), tanpa tokoh anak.
- Pelaporan kemajuan ke peta dunia lewat `saveLevelProgress` memakai ID game baru (diputuskan di 60B; ID `g27` sudah dipakai
  indeks kata).
- Bus jawaban (PRD-48) dan log belajar menerima hasil latihan, sehingga dasbor orang tua melihat bahasa Inggris per mode.

## 10. Integrasi dengan G27 dan G28

- **G27:** 330 kata yang sudah ada menjadi `kw` pada kalimat tier 1 (jembatan kata -> kalimat); gambar, suara kata/huruf, dan
  mesin tarik-letak huruf dipakai ulang untuk `spell`.
- **G28:** kartu cerita yang ada tetap. Latihan `reply` memakai gaya pertanyaan G28 (tokoh bertanya, anak memilih balasan).
- Tidak ada penulisan ulang mesin lama; mesin baru (`english-engine.js`) murni dan berdiri sendiri.

## 11. Gelombang

| Gelombang | Isi | Status |
|---|---|---|
| **60A** | PRD, mesin murni, pembangkit korpus 10.000+, uji (hukum 1-13) | dikerjakan |
| 60B | halaman awal (mode, tingkat), jalur, layar latihan, simpanan per anak, gate layar 390x844 / 844x390 / 800x1280 | selesai v65.31 (bagian 15) |
| 60C | pra-render audio (Kokoro/Piper), kemasan per unit, gate luring | belum |
| 60D | gambar akurat untuk `kw` anak kecil, gate cakupan gambar | tahap 1 selesai v65.43 (bagian 16); tahap 2 belum |
| 60E | tinjauan isi UAE oleh pemilik (istri) + perbaikan; tes penempatan dewasa | tes penempatan selesai v65.50 (bagian 20); tinjauan isi oleh istri owner belum |

Satu gelombang = satu rilis (token `?v=`, manifest luring, CI, cek live).

## 12. Hukum (tiap hukum punya perintah)

Semua dijalankan dengan `node tools/test-english-engine.mjs` (keluar 1 bila ada yang gagal). Setiap pemeriksaan sudah
dibuktikan merah pada mutasi sengaja (lihat bagian 13).

| # | Hukum | Cek |
|---|---|---|
| L1 | Korpus >= 10.000 kalimat berbeda | `corpus: count >= 10000` |
| L2 | Tanpa duplikat kalimat (tidak peka kapital) dan tanpa tabrakan ID hash | `corpus: no duplicate sentences`, `corpus: ids unique` |
| L3 | Setiap baris punya en, id (bukan salinan en), level 1-30, mode, unit, kw valid, cls, pat | `corpus: required fields` |
| L4 | a/an benar pada semua kalimat dan balasan | `corpus: a/an correct` |
| L5 | Tanpa slot kosong, `undefined`, spasi ganda, tanda baca terpisah; huruf pertama kapital; berakhir . ? atau ! | `corpus: no empty slots` |
| L6 | Tiap (mode, level) >= 100 kalimat; setiap unit di peta level punya kalimat | `corpus: per-level size` |
| L7 | Tanpa emoji di korpus dan mesin | `corpus: no emoji` |
| L8 | SR: benar menaikkan kotak dan jadwal, salah mengembalikan ke kotak 1, jatuh tempo diutamakan | `engine: repetition` |
| L9 | Level n+1 terbuka hanya setelah level n >= 1 bintang; penempatan membuka sampai tingkat yang dikuasai | `engine: level unlock` |
| L10 | Penilaian: kapital, spasi, tanda baca, apostrof; salah satu huruf = hampir benar; urutan kata | `engine: grading` |
| L11 | Pengecoh tidak pernah benar (tidak membentuk kalimat korpus); pengecoh balasan beda pola | `engine: distractors` |
| L12 | Mesin murni dan deterministik: tanpa `document`/`window`/jaringan, hasil sama untuk benih sama | `engine: pure` |
| L13 | Tiap `kw` valid (huruf kecil, satu kata) dan ada dalam kalimat (atau bentuk dasarnya) | `corpus: kw in sentence` |
| L14 | Gambar akurat untuk tiap `kw` anak kecil | dilaporkan di 60A (`report: picture coverage`), digate di 60D |

## 13. Hasil 60A (bukti merah-ke-hijau)

Perintah: `node tools/build-english-corpus.mjs --levels` (pembangkit) dan `node tools/test-english-engine.mjs --mutate`
(14 pemeriksaan: tiap pemeriksaan dibuat gagal oleh mutasi sengaja, lalu dijalankan pada keadaan sebenarnya).

**Korpus:** 20.388 kalimat berbeda (kecil 7.271, sd 8.014, dewasa 5.103), 18 berkas unit, 0 peringatan pembangkit. Tiap
(mode, level) memuat 104 sampai 914 kalimat. Ukuran: 2,55 MB mentah, 263 KB gzip seluruhnya; unit terbesar (greetings) 292 KB
mentah, 25 KB gzip. Setiap kalimat punya terjemahan Indonesia; 6.313 artikel a/an diperiksa.

**Fase merah (mutasi sengaja, semuanya gagal sebagaimana mestinya):**

| Pemeriksaan | Mutasi | Baris keluaran |
|---|---|---|
| count >= 10000 | 40 kalimat per unit | `only 1600 sentences` |
| no duplicate sentences | kalimat sama, huruf besar | `duplicate "I WOULD LIKE TO OPEN A SAVINGS ACCOUNT."` |
| ids unique | semua ID dijadikan satu | `20387 sentence ids collide` |
| required fields | terjemahan dikosongkan | `empty en/id at bank/dewasa` |
| a/an correct | "a account" | `"a account" should be "an account"` |
| no empty slots | `{n}` tertinggal | `unfilled slot at bank/dewasa field 0: "Where is {n} nearest ATM?"` |
| per-level size | semua sd level 7 dihapus | `sd L7 has only 0 sentences` |
| no emoji | senyum ditambahkan | `emoji in bank/dewasa` |
| kw in sentence | kw `zebra` | `kw "zebra" is not a word of:` |
| engine: repetition | kalimat baru tetap di kotak 0 | `new item right should be box 2 due 101, got box 0 due 100` |
| engine: level unlock | buka tanpa bintang | `only level 1 starts unlocked` |
| engine: grading | penilaian peka kapital | `case must not matter` |
| engine: distractors | pengecoh boleh sekelas | `distractor "money" shares the answer's class` |
| engine: pure | acak memakai `Math.random` | `engine touches the outside world: Math.random` |

Fase hijau: `ALL 14 CHECKS PASS`.

**Temuan nyata dari uji (sudah diperbaiki di mesin):** (1) penempatan merata-ratakan semua level, sehingga 1 benar dari 4
di level 9 tetap menempatkan di level 9; kini tiap level dinilai sendiri. (2) soal balasan di beberapa unit hanya punya 1
pilihan karena pengecoh hanya diambil dari unit yang sama; kini melebar ke level lalu ke seluruh mode.

**Laporan, bukan gerbang:** `report: picture coverage` menunjukkan 2.710 dari 7.271 kalimat mode kecil (37%), dan 116 dari
462 kata kunci kecil, sudah punya gambar di `SpellingData`. Sisanya dikerjakan di 60D; sampai gambar akurat tersedia,
kalimat mode kecil yang `kw`-nya tanpa gambar tidak boleh memakai latihan `spell`/`choose` bergambar.

**Dari 200 kalimat acak yang dibaca** (tujuh putaran, benih berbeda) templat berikut diperbaiki: lampau tak beraturan
(`sweeped`), ketidakcocokan kendaraan-tempat ("by plane to the hospital"), warna tidak wajar ("The sun is pink"),
kata massa/jamak ("Is the noodles good?"), pasangan waktu-kegiatan ("have lunch at half past four"), nama sama dua kali,
"a expensive", dan "Take a storm". Pembangkit kini menolak kata kerja tak beraturan tanpa bentuk lampau eksplisit.

## 14. Risiko dan keputusan untuk owner

1. **Isi UAE untuk dewasa:** terjemahan dan situasi dibangkitkan dari templat; sebelum rilis 60E sebaiknya dibaca istri owner
   (register bahasa Indonesia, kosakata yang berlaku di UAE).
2. **ID game untuk peta dunia** (bagian 9) dan nama menu baru "English Adventure" akan disebut ke owner saat 60B.
3. **Ukuran audio** (~100 MB bila semua): tergantung model dan kompresi; dipilih di 60C dengan tes dengar dan anggaran
   unduhan (PRD-34).
4. Hukum yang belum dapat dibuktikan di 60A: kualitas suara (60C), akurasi gambar (60D), tampilan layar (60B).

## 15. Hasil 60B (v65.31): halaman game

Sebab ditulis: mesin dan korpus 60A hanya ada di cabang `worktree-agent-af5cb95bc88cc7080` dan tidak pernah digabung,
jadi tidak ada yang bisa dimainkan. Owner 2026-12-01: "jangan lupa improvement yang saya bilang pada game spelling
learning adventure dan game stinky and dirty untuk belajar inggris".

Yang dibuat:
- `games/english-adventure.html` + `games/english/english-page.js` + `games/english/english.css`. Kerangka dan token
  memakai `games/uae/uae.css` (sama dengan Relocation to UAE), bukan kerangka G27, supaya mode dewasa dan anak satu rupa.
- Halaman awal: tiga kartu mode, tiga tombol tingkat bantuan dengan satu kalimat penjelasan, satu tombol "Lanjut: level
  N, nama", "Peta level", dan jumlah kalimat yang menunggu diulang hari ini.
- Peta level: 30 level, bintang per level, level terkunci tidak bisa dibuka.
- Latihan: `cloze` (pilihan), `cloze` diketik (sulit), `spell`, `order`, `reply`. Panel hasil selalu menampilkan kalimat
  Inggris lengkap dan terjemahannya. Anak kecil mendapat satu kesempatan lagi dan pilihan yang salah diambil.
- Simpanan `dunia-g27-english-v1` per anak (`avatarScopedGet/Set`); `where[sid]` mencatat unit tiap kalimat supaya
  pengulangan yang jatuh tempo memuat berkas unitnya sendiri (paling banyak 3 unit tambahan per sesi).
- Korpus dimuat per unit saat level dibuka (bukan 2,6 MB sekaligus).
- Pintu masuk: tombol "Sentences" di Spelling Adventure (G27) dan "Kalimat Inggris" di Stinky & Dirty (G28).

Keputusan yang diambil di 60B (dapat diubah owner):
- Satu halaman bersama untuk G27 dan G28, nama "English Adventure", tanpa ubin sendiri di peta dunia.
- Mode dewasa memakai profil yang sama; pilihan mode disimpan per profil.
- Belum melapor ke peta dunia (`saveLevelProgress` butuh ID game; belum diberi).

Penyimpangan dari rancangan, dengan alasan:
- `choose` (pilih kata dari gambar) ditanyakan sebagai kalimat berlubang dengan pilihan, sampai gambar per kata ada (60D).
- Tidak ada suara (60C). Semua soal dapat diselesaikan dari teks.
- Tes penempatan dewasa belum ada (60E).

Hukum (gate `tools/qa-prd60-english.mjs`, ketuk nyata, 21 pemeriksaan):
- L1: halaman awal dan peta di 390x844, 844x390, 800x1280: 3 mode, 3 tingkat, 30 level, 1 terbuka, tidak melebar,
  tidak ada sasaran di bawah 44 px, tidak ada emoji, 0 galat.
- L2: satu level penuh dijawab benar di 4 gabungan mode x tingkat x ukuran: 8/10/12 soal, 3 bintang, tersimpan,
  level 2 ditawarkan, bertahan setelah muat ulang; kelima jenis latihan termainkan; jawaban yang disusun tetap terlihat.
- L3: jawaban salah menampilkan kalimat yang benar dan turun ke kotak 1; 9 dari 10 = 2 bintang; anak kecil: salah
  pertama mengambil satu pilihan, benar kedua dicatat "dibantu".
- L4: tingkat sedang menyembunyikan terjemahan sampai "Bantuan"; hitungan 3 lalu 2.
- L5: tombol kembali dari latihan ke halaman awal; level terkunci tidak terbuka.

v65.32, tiga cacat mode anak kecil (L7, merah dulu: tingkat bawaan "sulit", terjemahan hilang di 10 dari 10 soal, tombol
pertama di bawah layar pada 4 soal di 844x390): memilih mode kini memasang tingkat bawaannya (kecil = mudah, SD dan
dewasa = sedang); anak kecil selalu melihat terjemahan; pada layar mendatar pilihan dua kolom dan kotak soal dipadatkan.
L6: tombol di G27 dan G28 membuka halaman ini dan tombol kembali pulang ke game asal.

Merah terbukti:
- Cacat nyata: susunan jawaban hilang setelah diperiksa (4 gagal, "0 of 7 built tiles still visible"), lalu diperbaiki.
- Mutasi "tidak menyimpan": 4 gagal. Mutasi "jawaban benar dinilai salah": 10 gagal.

Belum ada: main luring. Halaman ini tidak punya ubin di peta dunia, jadi tidak masuk `offline-manifest.json` dan tidak
di-precache; korpus dimuat dari jaringan (kemasan luring per unit adalah bagian 60C).

Belum terbukti: HP asli; isi kalimat belum ditinjau manusia di luar 200 contoh 60A; mode anak kecil tanpa gambar dan
tanpa suara belum cocok untuk anak yang belum bisa membaca.

## 16. Hasil 60D tahap 1 (v65.43): latihan bergambar untuk kata yang sudah punya gambar

- Latihan "Pilih kata untuk gambar ini" (`choose`) menyala untuk mode anak kecil. Sebelumnya selalu diganti kalimat rumpang.
- Sumber gambar: daftar kata G27 (`games/data/spelling-data.js`). `tools/build-english-pics.mjs` membuat
  `games/data/english-pics.js` (kata -> berkas gambar + arti Indonesia), hanya bila berkasnya ada. `--check` masuk
  `tools/ci-verify.sh`, jadi peta yang basi menggagalkan CI.
- Cakupan terukur: 116 dari 462 kata kunci anak kecil, 2710 dari 7271 kalimat (37%). Kata tanpa gambar tetap kalimat rumpang.
- Gambar tanpa teks alt (alt = jawabannya). Bantuan menampilkan arti kata dalam bahasa Indonesia. Sesudah menjawab,
  kalimat lengkapnya ditampilkan (jembatan kata ke kalimat).
- Hukum (`tools/qa-prd60-english.mjs`, merah dulu): gambar termuat, 160 px, terlihat di layar, teks soal tidak memuat
  jawaban, salah lalu benar berjalan, tidak ada soal `choose` tanpa gambar. 27 lulus.

**Belum (tahap 2):**
- 346 kata tanpa gambar. Per level: level 1, 3, 11, 21, 23 tidak punya gambar sama sekali (0 dari 290 kalimat di level 1),
  jadi anak yang baru mulai belum melihat latihan bergambar. Level 4 adalah level pertama yang kaya gambar (228 dari 343).
- Kata benda yang bisa digambar diambil dari Fluent Emoji (MIT) seperti G27; kata abstrak tidak mendapat `choose`.
- Game ini belum punya ubin di peta beranda, sehingga tidak masuk manifest luring: main tanpa internet belum terbukti.

## 17. Hasil 60D tahap 2a (v65.44): kata jamak

- Kata benda jamak ("apples", "beds") memakai gambar kata tunggalnya, digambar tiga kali; bantuannya "banyak apel".
- Hanya kata yang di semua kalimatnya berkelas kata benda (`.n`, `.cn`, `.need`), supaya kata kerja "drinks" tidak
  mendapat tiga gelas. Dibuat oleh `tools/build-english-pics.mjs`, tanpa berkas gambar baru.
- Cakupan: 116 menjadi 180 dari 462 kata kunci (64 jamak); 2710 menjadi 3046 dari 7271 kalimat (42%).
- Hukum (merah dulu): peta memuat >= 40 kata jamak, "apples" memakai gambar "apple", tidak ada kata kerja; soal jamak
  menampilkan 3 gambar termuat, tidak keluar layar. `qa-prd60-english` 29 lulus. Layar tegak dan mendatar dilihat.
- Masih tanpa gambar: 282 kata. Level 1, 3, 11, 21, 23 tetap nol. Itu tahap 2b (gambar baru, Fluent Emoji MIT).

## 18. Hasil 60D tahap 2b (v65.45): 27 gambar baru dan 6 kata berbagi gambar

- 27 gambar baru dari Fluent Emoji 3D (MIT, lisensi di `assets/english/pics/FLUENT-EMOJI-LICENSE.txt`), 228 KB, dibuat
  `tools/english_fluent_pics.py` dengan perlakuan yang sama seperti G27 (garis tepi gelap, 192 px, webp).
- Daftar tunggal `tools/english-pics-extra.json` dibaca kedua alat: `new` (gambar baru), `same` (tv, bike, sunny,
  cloudy, rainy memakai gambar G27), `many` (teeth = tiga gigi).
- 30 kandidat dilihat di lembar kontak; 3 ditolak: foggy (kotak putih kosong), station (trem dengan tanda halte),
  tram (terbaca sebagai kereta).
- Cakupan: 180 menjadi 222 dari 462 kata kunci; 3046 menjadi 3953 dari 7271 kalimat (54%). Level tanpa gambar
  tinggal 11 dan 21.
- Hukum (merah dulu): >= 215 kata, >= 25 gambar baru, setiap berkas di peta menjawab 200, kata yang ditolak tidak ada.
  `qa-prd60-english` 30 lulus.
- Masih tanpa gambar: 240 kata. Sebagian besar tidak bisa digambar dengan akurat (nama orang dan kota, salam, kata
  kerja, bulan, sifat abstrak); kata itu tetap kalimat rumpang. Yang masih bisa: anggota keluarga, pekerjaan, ruangan.

## 19. Main tanpa internet (v65.49)

- **Celah terukur:** dengan server dimatikan, halaman terbuka tetapi pelajaran tidak mulai (kotak galat) di keempat
  percobaan, dan 145 dari 145 gambar tidak tampil. Service worker hanya menyimpan berkas yang pernah diminta, dan
  berkas kalimat dimuat per level.
- Uji pertama saya dengan saklar "offline" halaman memberi hasil lulus palsu: permintaan service worker tidak ikut
  terputus. Gate memakai server sendiri yang dimatikan.
- **Perbaikan:** saat halaman menganggur, halaman mengunduh semua berkas kalimat (18 berkas, 2,6 MB) dan semua gambar
  (1141 KB), tiga sekaligus, supaya tersimpan oleh service worker. Dilewati bila peramban meminta hemat data.
- **Hukum** (`tools/qa-prd60-offline.mjs`, masuk `tools/ci-verify.sh`), merah dulu (3 gagal), sekarang 5 lulus:
  163 dari 163 berkas terunduh; server mati: halaman terbuka; pelajaran mulai di anak kecil level 4 dan 16, SD level 9,
  dewasa level 12 (level yang tidak pernah dibuka saat daring); 0 dari 145 gambar gagal.
- **Batas:** rilis baru mengosongkan simpanan, jadi halaman perlu dibuka sekali saat daring sesudah tiap rilis.
  Belum diuji di HP sungguhan. Game ini belum ada di "Unduh semua game" milik orang tua (tidak punya ubin di peta).

## 20. Hasil 60E bagian tes penempatan (v65.50)

- Tombol "Tes penempatan (12 soal)" di halaman awal untuk Anak SD dan Dewasa. Anak kecil tidak diuji (tidak ada gagal).
- 12 soal kalimat rumpang pilihan ganda, dua per level: 3, 6, 9, 12, 15, 18. Satu level dihitung bila kedua soalnya
  benar. Level pertama yang tidak dihitung menghentikan tes. Tanpa bantuan, tanpa terjemahan, satu kali jawab.
- Hasil: level 1 sampai level yang lulus dianggap dikuasai, tombol "Mulai level N". Tes kedua tidak pernah menurunkan
  penempatan. Jawaban tes tidak masuk kotak pengulangan.
- Hukum (`tools/qa-prd60-english.mjs`, merah dulu): P1 tombol 56 px untuk SD dan dewasa, tersembunyi untuk anak kecil;
  P2 enam benar lalu salah = 8 soal di level 3,3,6,6,9,9,12,12, penempatan 9, tombol "Mulai level 10", kotak
  pengulangan 0 tetap 0; P3 tombol hasil memulai level 10, tes kedua dengan jawaban pertama salah berhenti setelah
  2 soal dan penempatan tetap 9. 33 lulus. Tiga layar dilihat di 390x844.
- **Batas:** dua soal per level dengan empat pilihan; peluang lolos satu level dengan menebak 1 dari 16. Langkah tiga
  level: hasil bisa terlalu rendah sampai dua level. Pengecoh dibangkitkan mesin; satu soal yang dilihat
  ("I am not ___ this afternoon.") punya pengecoh yang juga terdengar wajar, jadi mutu pengecoh belum diperiksa orang.
- Tinjauan isi UAE oleh istri owner tetap terbuka: itu pekerjaan manusia.

## 21. 60D tahap 3: gambar keluarga, pekerjaan, benda (v65.51)

- 16 gambar baru (Fluent Emoji 3D, lisensi MIT): grandfather, grandmother, teacher, cook, officer, game, grape, pancake,
  knife, mask, bath, hat, toy, van, wall, fever. Dengan bentuk jamaknya: 243 dari 462 kata kunci bergambar
  (sebelumnya 222).
- 23 kandidat dilihat di lembar kontak; 7 ditolak: phone (terbaca tablet, sudah ditolak di tahap 2b; gate menangkapnya), nurse (terbaca dokter, dan "doctor" kata kunci), birthday (kue,
  "cake" kata kunci), stop (rambu bergambar bus, "bus" kata kunci), windy (sama dengan "wind"), hot (terbaca takut
  atau lelah), park (terbaca danau gunung).
- **Masih tanpa gambar (219):** kata kerja, kata sifat, nama orang dan kota, bulan, hari, dan kata yang tidak punya
  emoji yang tepat (mother, father, brother, sister, kitchen, garden, sweater, blanket). Kata itu tetap memakai soal
  kalimat rumpang.

## 22. 60C tahap 1: suara kata kunci (v65.52)

- Sesudah jawaban, kata kunci diucapkan sekali dan tombol "Dengar: <kata>" (48 px) muncul di kotak jawaban. Tombol
  suara ada di bilah atas beranda, peta dan pelajaran; pilihan mati disimpan dan bertahan setelah muat ulang.
- 616 dari 734 kata kunci punya klip: 127 dipakai ulang dari G27, 489 baru (`tools/english_tts.py`, suara, kecepatan
  dan kalimat pembawa sama dengan G27). Setiap klip baru lulus pengenal ucapan (Whisper small) sebelum ditulis;
  yang tidak dikenali sebagai katanya TIDAK ditulis dan kata itu tidak punya tombol.
- Daftar `games/data/english-audio.js` dibangun `tools/build-english-audio.mjs` (hanya klip yang sha1-nya cocok dengan
  catatan verifikasi); `--check` di `tools/ci-verify.sh`.
- Hukum (`tools/qa-prd60-english.mjs`, merah dulu): A1 tombol suara 48 px di tiga layar, 390x844 dan 844x390;
  A2 klip menjawab 200, diputar sekali sendiri, diputar lagi saat tombol diketuk; A3 suara mati = tidak ada tombol,
  0 pemutaran, bertahan setelah muat ulang; A4 minimal 600 klip terdaftar dan semuanya menjawab 200.
- Tanpa internet (`tools/qa-prd60-offline.mjs`): O6 tiga klip dimuat dengan server mati. O5: English Adventure masuk
  `games/data/offline-manifest.json`, jadi "Unduh semua game" di Dasbor ikut mengambilnya (sebelumnya tidak,
  karena game ini tidak punya ubin di beranda).
- **Batas:** hanya kata, bukan kalimat (20.388 kalimat, sekitar 120 MB, tidak dikerjakan). Mutu klip diperiksa
  pengenal ucapan, belum didengar orang. Kata yang ditolak pengenal antara lain nama Indonesia (Budi, Dewi, Sari,
  Bali, Medan), "niece" (terdengar "nice"), "bought", "sings", "sinks", "earache", "halal": tanpa tombol.
  Sisa kata masih dirender; hasilnya masuk rilis berikut.

## 23. Pengecoh soal rumpang (v65.53)

- **Cacat yang ditemukan:** pengecoh soal rumpang dipilih hanya dari "kelas lain". 30 soal contoh dilihat: banyak
  pengecoh yang juga benar ("Budi is ___." jawaban shy, pengecoh cute dan nice; "The ___ is white." jawaban
  motorbike, pengecoh hospital dan station). Anak disalahkan untuk bahasa Inggris yang benar. Berlaku di semua
  pelajaran dan di tes penempatan.
- **Perbaikan** (`games/data/english-engine.js`): indeks mencatat kata yang berdiri tepat sebelum setiap kata kunci di
  seluruh korpus. Dua kata kunci yang pernah berdiri sesudah kata yang sama (atau sesudah kata sejenis: kata sandang
  dan bilangan satu kelompok, is/are/feel/very satu kelompok) dianggap mengisi rumpang yang sama, dan tidak dipakai
  sebagai pengecoh satu sama lain. Jaring cadangan kini mulai dari tempat acak, bukan selalu kata yang sama.
- **Hukum** (`tools/test-english-engine.mjs`, "engine: gap distractors do not fit", mutasi merah): dari 900 soal
  rumpang, tidak ada pengecoh yang di korpus berdiri sesudah kata yang sama dengan jawaban; jumlah pilihan tetap
  penuh; 379 kata pengecoh berbeda.
- **Batas:** ini aturan tetangga kiri, bukan pemeriksa tata bahasa. Dari 15 soal yang dilihat sesudah perbaikan,
  masih ada pengecoh yang bisa diterima: "I want a delicious ___." (egg) dengan breakfast dan dinner; "to the ___"
  dengan stop. Soal bergambar (pilih kata dari gambar) tidak diubah.
- **Suara, lanjutan (v65.53):** render selesai. 715 dari 734 kata kunci punya klip. Homofon sejati, ejaan lain dan
  angka kini diterima pengenal (aunt/ant, cheque/check, flour/flower, sell/cell, favorite/favourite, "forty-five"
  ditulis 45). 19 kata tetap tanpa klip karena tidak dikenali: andi, bali, bayu, budi, dewi, lina, medan, rina, sari,
  wati (nama Indonesia), books, bought, earache, halal, niece, sings, sinks, toy, wants. Hukum A4 naik ke 700 klip.

## 24. Soal susun huruf tidak bisa dijawab, tampilan polos (owner 2026-12-05)

Owner, dengan foto tablet (Level 1 Salam, "Please sit down, ___." dan lima huruf lepas): "ini tolol sih mana orang
tahu kata apa yang dimaksud. perbaiki game dan rancang prdnya dan ini tampilan uiuxnya alignkan dengan dunia emosi
dan antivibecode dan bener2 bagus dan intuitive. dan juga ada gambarnya jangan plain gini".

### 24.1 Sebab (dibaca di kode)

- `games/english/english-page.js` `ask()`: terjemahan Indonesia hanya tampil bila mode anak kecil atau tingkat mudah.
  Di sedang dan sulit, soal "susun huruf" dan "ketik kata" hanya menampilkan kalimat rumpang. Kata yang hilang bisa
  apa saja; tidak ada petunjuk makna. Soal itu memang tidak bisa dijawab.
- Gambar hanya dipakai jenis "pilih kata untuk gambar". Soal lain tanpa gambar walau kata kuncinya punya gambar
  (243 kata) dan klip suara (715 kata).
- Jalur jawaban satu kotak kosong: jumlah huruf tidak terlihat. Sesudah salah, huruf sisa tetap berserakan.
- Layar pelajaran memakai gaya halaman relokasi (kolom teks krem). Di tablet mendatar setengah layar kosong.

### 24.2 Perubahan

1. **Makna selalu ada** di soal susun huruf dan ketik kata, semua mode dan tingkat: kalimat Indonesia tampil di bawah
   kalimat Inggris. Tombol Bantuan untuk dua jenis ini tinggal memberi huruf pertama.
2. **Gambar** kata kunci tampil di soal susun huruf dan ketik kata bila kata itu punya gambar.
3. **Dengar dulu:** tombol "Dengar" ada di soal susun huruf dan ketik kata sebelum menjawab (bila klip ada dan suara
   menyala). Mengeja dari suara adalah latihan yang sah.
4. **Kotak per huruf:** satu kotak untuk setiap huruf jawaban. Ketuk huruf mengisi kotak kosong pertama; ketuk kotak
   mengembalikan hurufnya. Sesudah salah, kotak diisi kata yang benar.
5. **Tampilan Dunia Emosi:** kartu soal dengan gambar di kiri (atau di atas pada layar tegak), huruf sebagai ubin
   tebal seperti G27, lencana gambar topik di kepala pelajaran untuk 18 topik, lebar isi mengikuti layar tablet.
   Tidak ada emoji, tidak ada gradien hias, tidak ada kartu kaca.

### 24.3 Hukum (`tools/qa-prd60-english.mjs`, merah dulu)

- S1 soal susun huruf dan ketik kata di sedang dan sulit, mode SD dan dewasa: terjemahan terlihat sebelum menjawab.
- S2 soal susun huruf: jumlah kotak = jumlah huruf jawaban; sesudah semua ubin benar diketuk, kotak membaca jawabannya.
- S3 kata kunci bergambar: gambar dimuat (naturalWidth > 0) di soal susun huruf.
- S4 tombol Dengar ada sebelum menjawab, 48 px, memutar klip saat diketuk; suara mati: tidak ada.
- S5 sesudah jawaban salah: kotak berisi kata yang benar, bank huruf kosong.
- U1 di 390x844, 844x390 dan 1000x657 (tablet owner, diukur dari foto 2000x1314 pada DPR 2): tombol jawaban pertama terlihat tanpa menggulir, sasaran ketuk minimal 48 px,
  0 galat halaman, lencana topik dimuat. Di 1000x657 ubin huruf minimal 64 px.
- Foto tiga ukuran dilihat sebelum rilis.

### 24.4 Batas

- 219 kata kunci tanpa gambar tetap tanpa gambar; soal itu memakai makna, suara dan kotak huruf.
- Lencana topik adalah hiasan, bukan jawaban.

### 24.5 Tambahan sesudah dua foto owner berikutnya (2026-12-05)

Owner: "Hello, Rina. My ___ is Andi." (pilihan name, morning, medan, friend) "saya aja pasti ngiranya name"; dan
"My name is Dewi. What is your name, Tono?" "sekali sudah tahu namanya Tono kenapa tanya namanya".

1. Arti kalimat selalu tampil juga di soal isi rumpang dan susun kata, di semua tingkat bantuan. "Bantuan" pada soal
   huruf memberi huruf pertama.
2. Nama orang dan kota di pilihan jawaban ditulis dengan huruf besar ("Medan", bukan "medan").
3. Semua 692 kerangka kalimat dibaca. Yang diperbaiki di `tools/english-corpus/`:
   - "What is your name, {P}?" tanpa nama; "My friend is {M}" menjadi "This is my friend, {M}".
   - "Excuse me, {P}. Are you {M}?" tanpa {P}; "{T}, {P}! Please sit down, {M}." tanpa {M}.
   - "This is my {n}. {S} is {A}." menjadi "This is my {n}. My {n} is {A}." (dulu: "This is my mother. Andi is funny.")
   - Cuaca diberi tag (panas, hujan, dingin, angin, sejuk); kegiatan dan barang bawaan hanya dipasangkan dengan cuaca
     bertag sama (dulu: "When it is stormy, I go to the beach.", "It will be stormy tomorrow. Take a hat.").
   - Perkenalan diri memakai kolam `greetings.new` tanpa Mom, Dad, friend (dulu: "Good afternoon, Mom. Nice to meet
     you. I am Budi."). Rutinitas anak memakai nama anak (dulu: "Mom does homework at four o'clock.").
   - Kalimat kedua diawali huruf besar (dulu: "Look! he is nervous.").
   Korpus: 20.191 kalimat. Kalimat yang berubah kehilangan catatan ulangannya (id = hash teks).
4. HP mendatar (tinggi di bawah 480 px): soal di kiri, jawaban di kanan, supaya ubin pertama terlihat.

Hukum: `tools/test-english-engine.mjs` cek "corpus: sentences make sense" (8 cacat yang pernah ada, 20.191 kalimat,
mutasi "What is your name, Tono?" memerahkan). S1-S5 dan U1 di `tools/qa-prd60-english.mjs`.

Hasil: kode lama 40 lulus 12 gagal (semua S dan U); kode baru 52 lulus 0 gagal. Mesin 16/16, mutasi 16/16 merah.

Batas: cek kalimat adalah daftar cacat yang sudah ditemukan, bukan pemeriksa makna. Dari 170 kalimat acak yang dibaca
sesudah perbaikan masih ada yang kaku tetapi tidak salah ("My face hurts at home.", "The bike is twenty thousand
rupiah."). Jawaban umum petugas ("You can do that at the front desk.") masih dipakai lintas unit.

## 25. Gambar dibangun dari kalimatnya, dan bergerak (owner 2026-12-05)

Owner: "Yg colourful seru full animated", "Bukan gambar static tetap gitu. Tapi relevan dengan soal atau kalimat
accurat presisi".

### 25.1 Ukuran sebelum

Aturan lama: gambar hanya bila kata kunci punya foto; selain itu lencana topik yang sama untuk satu unit (guru untuk
semua kalimat Salam). Dari 20.191 kalimat, 43,4 % punya foto kata kunci; 56,6 % melihat lencana yang sama terus.
Pustaka gambar bernama hanya punya 38 berkas senama kata yang belum bergambar, kebanyakan salah arti ("walk" =
kura-kura berjalan, "big" = kendaraan), jadi tidak dipakai.

### 25.2 Perubahan (`games/english/english-art.js`)

`EnglishArt.plan(kalimat)` memberi maksimal tiga "pelaku" menurut urutan kata:

| Pelaku | Dari kata | Presisi |
|---|---|---|
| foto | setiap kata kalimat yang punya foto (bukan hanya kata kunci) | "six oranges" = enam jeruk, tanpa gambar angka kedua; "an orange" = buah, "is orange" = warna |
| jam | "seven o'clock", "half past four", "a quarter to nine" | jarum menunjuk jam itu (4.30 = 135 dan 180 derajat) |
| cuaca | sunny, rainy, stormy, windy, snowy, foggy dan sejenisnya | matahari berputar, hujan jatuh, petir, angin, salju, kabut |
| langit | morning, afternoon, evening, night | matahari terbit, tinggi, terbenam; bulan dan bintang |
| kalender | Monday sampai Sunday, today, tomorrow, yesterday | lembar bertulis Indonesia ("Besok") |
| wajah | kata perasaan tanpa foto | 10 raut |
| orang | sister, cousin, neighbor, nurse dan sejenisnya | sosok dengan nama peran Indonesia |
| warna | red, green dan sejenisnya tanpa foto | gumpalan cat warna itu |
| lambai | hello, hi, goodbye | tangan melambai |

Semua pelaku masuk dengan lompatan dan terus bergerak; gerak dikurangi = diam. Tidak ada pelaku yang menulis kata
Inggris, jadi gambar tidak mengeja jawaban. Kalimat tanpa pelaku tetap memakai lencana topik: tanpa gambar lebih baik
daripada gambar yang salah.

### 25.3 Hukum

- `tools/test-english-art.mjs` (6 cek): jam tepat untuk lima kalimat; angka mengulang gambar; jeruk buah bukan warna;
  tiap jenis pelaku; tidak ada kata Inggris kalimat yang tercetak; cakupan minimal 84 % (aturan lama 43,4 % gagal
  di ambang itu).
- `qa-prd60-english` S1 diperluas (R2): adegan di layar sama dengan rencana untuk kalimat itu, dan punya minimal satu
  animasi tak berakhir; minimal 8 adegan per ukuran layar.

### 25.4 Batas

- 84,7 % kalimat mendapat gambar sendiri; 15,3 % (kebanyakan kalimat dewasa abstrak: "renew my insurance",
  "open a savings account") masih lencana topik.
- Sosok orang generik: "sepupu" dan "tetangga" dibedakan oleh tulisan, bukan oleh gambar.
- Aturan buah/warna untuk "orange" memakai kata di depannya; bukan pemahaman kalimat.


## 26. Layar pelajaran mengisi layar (owner 2026-12-05)

Owner: "banyak white space itu optimalkan, yang bagus uiuxnya", "positioning harus dinamis dan responsive based on
device optimize".

Ukuran sebelum (v65.58): isi pelajaran berhenti di 54 % tinggi layar pada 390x844 dan 68 % pada 1000x657; sisanya
kertas kosong.

Perubahan (hanya CSS, tinggi layar minimal 560 px):
- Halaman menjadi kolom: bilah atas, lalu pelajaran yang mengambil seluruh sisa tinggi perangkat. Tidak ada angka
  tinggi tetap; safe-area bawah dihormati.
- Kartu soal mengambil ruang lebih; jawaban dan tombol Periksa duduk di tepi bawah (dekat ibu jari).
- Gambar diukur dari panelnya sendiri (container query): satu pelaku hampir memenuhi panel, tiga pelaku berbagi lebar.
- Layar lebar: panel gambar 42 % kartu, teks soal 30 px.
- HP mendatar (tinggi di bawah 560 px) tetap tata letak dua kolom bagian 24.

Hukum W1 (`qa-prd60-english`, di setiap soal): pelajaran mencapai minimal 93 % tinggi layar tanpa gulir, dan gambar
mengambil minimal 38 % panelnya (ukuran tata letak, bukan kotak saat animasi masuk).
Merah di v65.58: 54 % dan 68 %, 28 dan 36 cacat. Hijau: 94 % dan 98 %, 0 cacat, dua run berturut 52/0.

Batas: HP mendatar 844x390 masih 62 % (dua kolom pendek); belum diubah.

## 27. Kosakata: tangga kosakata bertingkat (owner 2026-12-05)

Kata owner: "sempurnakan juga ada module utk belajar kosakata yang banyak dan kaya", "per level harus ada
peningkatan, rancang module dan gamenya", "positioning harus dinamis dan responsive based on device optimize",
"beljar dari uiux duolingo atau apps2 aaa utk education", "adopt".

### 27.1 Isi
- Bank: `games/data/english-vocab.js`, dibangun oleh `tools/build-english-vocab.mjs` dari leksikon korpus
  (`tools/english-corpus/lexicon.mjs`). 649 kata, 20 topik, 627 kata punya kalimat contoh dua bahasa.
- Tiga pelajar: anak kecil (376 kata bergambar, 62 level), anak SD (456 kata, 77 level), dewasa (649 kata, 110 level).
- Satu level = 6 kata baru dari satu topik. Berkas hasil bangun tidak diedit tangan (`--check` di CI).

### 27.2 Kenaikan per level
| Tahap | Level | Jenis soal | Pilihan | Kata lama diulang | Kilat (detik per kartu) |
|---|---|---|---|---|---|
| 1 Kenal | 1-3 | kenal, Inggris ke Indonesia, Indonesia ke Inggris, pasangkan | 3 | 0 | tidak ada |
| 2 Dengar | 4-8 | tambah dengar dan kalimat rumpang | 3 | 2 | 5 |
| 3 Eja | 9-16 | tambah susun huruf | 4 | 3 | 4 |
| 4 Ingat | 17+ | tambah ketik sendiri | 4 | 4 | 3 |

Anak kecil berhenti di tahap 3 (tidak mengetik). Tahap tidak pernah turun dari satu level ke level berikutnya.

### 27.3 Permainan di dalam pelajaran
- Kenal: gambar, kata, tombol dengar, arti, kalimat contoh.
- Pilih arti, pilih kata Inggris, dengar lalu pilih, lengkapi kalimat.
- Susun huruf (ketuk ubin), ketik kata.
- Pasangkan: dua kolom, ketuk kata lalu artinya.
- Kilat: kartu "kata = arti", jawab benar atau salah sebelum garis waktu habis; kartu yang tidak dijawab dihitung
  salah dan ronde selesai sendiri.

### 27.4 Ingatan jangka panjang
Kotak Leitner 0-5 per kata, jarak ulang 0, 1, 2, 4, 8, 16 hari. Kata yang salah turun kotak dan muncul lebih cepat.
Bintang: 3 pada 90 %, 2 pada 75 %, 1 pada 50 %. Satu bintang membuka level berikutnya; percobaan lebih buruk tidak
menurunkan bintang. Simpanan per anak (`avatarScopedGet/Set`, kunci `english-kosakata-v1`).

**Ulangan hari ini (v65.61).** Peta menampilkan tombol "Ulangan hari ini: N kata" bila minimal 3 kata sudah jatuh
tempo. Satu sesi paling banyak 10 kata, yang terlemah dulu; kata di kotak lebih tinggi mendapat jenis soal lebih
sulit; ditutup permainan pasangan. Ulangan tidak mengubah bintang level. Hukum K6 (browser): hari belajar 0 kata
jatuh tempo dan tombol tidak ada; dua hari kemudian "10 kata (dari 12)", selesai "Ulangan selesai", sisa 2, bintang
level 1 tetap 3. Hukum node ke-8 di `test-english-vocab` (mutasi 3/3).

### 27.5 Pola antarmuka yang diadopsi
Dari aplikasi belajar bahasa kelas atas diambil POLANYA saja: jalur level berkelok per topik dengan bintang dan
gembok, gelembung "Mulai" di level saat ini, satu tugas per layar, garis kemajuan di atas, satu tombol besar di tepi
bawah, lembar umpan balik hijau atau merah yang menyebut jawaban benar, poin dan hari beruntun, layar hasil dengan
empat ubin angka. Tidak ada maskot, gambar, nama, atau kalimat milik produk lain.

### 27.6 Posisi dinamis
Halaman adalah kolom setinggi layar: panggung mengambil sisa tinggi, jawaban dan tombol menempel di bawah.
Ukuran gambar dan huruf memakai `dvh` dan `cqw`. Catatan: `cqh` bernilai 0 di panggung (tinggi dari flex dianggap
tak tentu), gambar sempat jatuh ke 96 px; itu sebabnya `dvh`. HP mendatar: pilihan dua kolom, papan pasangan tiga
kolom, contoh kalimat disembunyikan.

### 27.7 Hukum
- `tools/test-english-vocab.mjs` (node, 7 hukum + mutasi 2/2): bank bersih, pelajar, level, kenaikan, sesi bisa
  dijawab, jenis soal naik, kemajuan.
- `tools/qa-prd60-kosakata.mjs` (browser, 390x844, 1000x657, 844x390): K1 peta, K2 level 1 dimainkan penuh (tombol
  di layar dan >= 48 px, pelajaran mencapai >= 93 % tinggi layar tanpa gulir, gambar >= 30 % panggung), K3 jawaban
  salah, K4 simpanan dan ganti pelajar, K5 level terakhir (eja atau ketik, kilat selesai sendiri).
- Merah dulu: run pertama 10 lulus 2 gagal (HP mendatar: papan pasangan keluar layar, level tidak selesai).
  Hijau: 12 lulus 0 gagal.

### 27.8 Batas jujur
- 22 kata tanpa kalimat contoh; kata tanpa foto memakai gambar aktor atau ubin huruf.
- 389 dari 649 kata punya klip suara. Suara mesin dimatikan di seluruh aplikasi (PRD-55), jadi 260 kata lain
  tanpa suara: tombol dengar tidak ditampilkan dan soal "dengar" tidak dibuat untuk kata itu.
- Belum diuji di HP atau tablet sungguhan. Arti kata belum ditinjau penutur asli (lihat 60E).

## 28. Gambar kata jamak, dan gate yang berganti tiap hari (2026-12-11)

CI rilis v65.85 merah di dua cek English padahal kode English tidak berubah. Penyebabnya, soal pelajaran dipilih
berdasarkan hari kalender (`dayNumber` di `english-engine.js`). Pada 2026-12-11 muncul kata jamak "erasers", dan rilis
sebelumnya juga gagal pada hari itu. Cek yang gagal ternyata menemukan dua cacat sungguhan:

| Ukuran | Sebelum | Sesudah |
|---|---|---|
| 390x844 | tiga gambar 83 px berjajar di panel 320x415, sebagian besar panel kosong | 2 + 1, masing-masing 125 px |
| 844x390, 740x360 | tiga gambar 80 px di kolom 112 px, meluap ke luar panel dan menimpa "banyak penghapus" | kolom gambar 224 px, tiga gambar 64 px di dalam panel |

Gate:
- `qa-prd60-english` sekarang berjalan pada hari tetap (2026-12-10; `QA_DAY` untuk mengganti) dengan jam yang tetap
  berjalan, supaya hasilnya tidak bergeser tiap hari.
- Hukum baru 60D-P berjalan pada 2026-12-11, hari yang memang memunculkan kata jamak. Di kode lama gagal 3 dari 3
  ukuran (83 px; di luar panel; menimpa teks). Di kode baru 61/0.
- Batas: hukum S1 (minimal 8 adegan bergerak) hanya dibuktikan untuk draw tanggal 2026-12-10. Draw 2026-12-11 hanya
  menghasilkan 6 adegan dari 11 soal karena kalimat yang bisa digambar lebih sedikit; tidak ada adegan yang salah.

## Kosakata: memperbaiki ejaan (v65.99c, pemilik 2026-12-13)

Pemilik: "nggak ada tombol clear atau mau kembalikan huruf yang salah, itu kan bisa fitur diketuk hurufnya."

Pada langkah "Susun hurufnya":
- Kotak jawaban sekarang berupa tombol. Mengetuk huruf di kotak mengembalikannya ke bank, dan huruf sesudahnya bergeser
  maju.
- Tombol "Hapus" (72x52 px) mengosongkan kata. Tombol ini mati selama kata masih kosong.
- Tombol Periksa terkunci lagi sampai kata penuh.

Gate qa-prd60 K8:
- urutan "a, p" diketuk menjadi "p" saja;
- Hapus mengosongkan semua kotak dan bank.

Merah di v65.99b (`#kv-clear` tidak ada), hijau 16/0 di 390x844, 1000x657 dan 844x390.
