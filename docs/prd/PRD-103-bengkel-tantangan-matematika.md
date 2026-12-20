# PRD-103: Bengkel Balok, Tantangan menjadi mode belajar matematika sambil membangun

Status: dirancang, belum dikerjakan. Dokumen ini tidak mengubah kode. Tanggal: 2026-12-20. Basis: `origin/main` a9540e95 (v66.19).

## 0. Permintaan owner (2026-12-20)

> "Dan tantangan, itu sepertinya bagus untuk sambil belajar math. Improve dan develop. Saya perlu kamu untuk improve more."

Dibaca begini:
- Tantangan sudah ada dan owner menilainya arah yang benar. Yang diminta: lebih banyak, lebih dalam, lebih terarah.
- "Sambil belajar math" artinya anak tetap membangun dengan balok. Matematika muncul dari yang dibangun, bukan dari kuis di atas permainan.
- Anak usia 4 sampai 8 tahun. Sebagian belum bisa membaca. Satu kartu harus bisa dipahami lewat gambar dan angka.

## 1. Tujuan dan bukan tujuan

Tujuan:
1. Dari 5 kartu tetap (urutan sama, berputar) menjadi kurikulum 12 keluarga tantangan, tiap keluarga 4 tingkat.
2. Tingkat menyesuaikan per anak: naik bila lancar, turun pelan bila sering butuh bantuan, tidak pernah ada layar gagal.
3. Anak punya jejak kemajuan: peta, stiker. Orang tua punya tampilan kemajuan.
4. Pemeriksa jawaban memeriksa isi bangunan (jumlah, bentuk), bukan teks yang kebetulan keluar, dan tahan terhadap posisi, putaran, warna.
5. Memakai mesin yang sudah ada. Tidak ada pustaka baru.

Bukan tujuan:
- Tidak ada timer, skor lawan, papan peringkat, nyawa, atau kata "salah" dan "gagal" di layar anak.
- Tidak mengubah cara membangun, alat, wajah, aksesori, atau penyimpanan karya (PRD-62, 82, 84, 85, 86, 88, 96, 97).
- Tidak menambah suara bicara. PRD-55 melarangnya (bagian 2.4).
- Tidak meniru tokoh, warna, atau gambar acara televisi mana pun.

## 2. Temuan (kode v66.19, dibaca, belum dijalankan)

### 2.1 Cara kerja sekarang

| # | Temuan | Bukti |
|---|--------|-------|
| T1 | Tombol Tantangan ada di dialog "Main dengan balok", teks "Buat bentuk yang diminta". Dialog dibuka dari `#main-menu`. | `games/bengkel-balok.html:115`, `games/bengkel-balok.html:53` |
| T2 | Kartu tantangan hanya 5 string tetap: persegi 2x2, tangga 3, persegi panjang, "10 dengan dua tokoh", persegi 3x3. | `games/bengkel-balok.js:2110-2116` |
| T3 | Memilih target: `challenge = (challenge + 1) % CHALLENGES.length`. Urutan sama untuk semua anak, berputar tanpa akhir, tidak melihat kemampuan anak. | `games/bengkel-balok.js:2118-2119` |
| T4 | Memeriksa jawaban: mencocokkan regex pada teks label bentuk (`/^Persegi 2 x 2 = 4$/`), bukan memeriksa balok. | `games/bengkel-balok.js:2111-2115`, `games/bengkel-balok.js:2125-2126` |
| T5 | Pemeriksaan hanya dipanggil dari dua tempat: `checkShapes` (bentuk baru) dan `joinedFx` (dua tokoh bergabung). | `games/bengkel-balok.js:1219`, `games/bengkel-balok.js:2651` |
| T6 | Hadiah: satu pemberitahuan, satu semburan `burst`, dan satu lencana `tantangan_pertama` (sekali seumur hidup). Tidak ada hadiah per kartu atau per tingkat. | `games/bengkel-balok.js:2127-2129`, `games/bengkel-balok.js:1486`, `games/bengkel-balok.js:1491-1499` |
| T7 | Kemajuan tidak disimpan. `let challenge = -1` kembali ke -1 tiap halaman dibuka. Hanya lencana yang disimpan lewat `avatarScopedSet(BADGE_KEY, ...)`. | `games/bengkel-balok.js:2117`, `games/bengkel-balok.js:1488-1494` |
| T8 | Kartu adalah satu `<span>` 14 px di dalam kotak baca. Tidak bisa diketuk: tidak ada Petunjuk, Lewati, atau Periksa. Menekan Tantangan lagi memindahkan ke kartu berikutnya tanpa menyelesaikan. | `games/bengkel-balok.html:51`, `games/bengkel-balok.css:193`, `games/bengkel-balok.js:2118` |
| T9 | Perintah diucapkan lewat `say()`, yang hanya mengisi wilayah aria-live untuk pembaca layar. Tidak ada suara bicara. | `games/bengkel-balok.js:1434`, `games/bengkel-balok.js:2123` |
| T10 | Tidak ada gambar target (titik, bingkai sepuluh, bayangan bentuk). Anak yang belum membaca tidak tahu apa yang diminta. | `games/bengkel-balok.js:2120` (hanya teks) |
| T11 | Tidak ada petunjuk bertahap dan tidak ada hitungan percobaan. | `games/bengkel-balok.js:2125-2131` |
| T12 | Hasil belajar tidak dikirim ke sistem belajar bersama. `DuniaEmit('answer', ...)` tidak dipanggil dari tantangan, jadi LearningLog, Mastery, dan dasbor orang tua tidak melihat Bengkel. Hanya `DuniaEmit('reward', ...)` untuk lencana. | `games/bengkel-balok.js:1495`; bandingkan `games/data/dunia-bus.js:5`, `games/data/save-engine.js:260-275` |

### 2.2 Cacat yang terlihat dari membaca kode (harus dibuktikan merah di fase 1, hukum H2b)

- C1. Persegi kedua tidak menyelesaikan kartu. `checkShapes` berhenti bila `sh.text === lastShape` (`games/bengkel-balok.js:1213`). Anak yang baru membuat persegi 2x2, lalu menekan Tantangan "Buat persegi 2 x 2", lalu membuat persegi 2x2 kedua: label sama dengan `lastShape`, `challengeCheck` (`games/bengkel-balok.js:1219`) tidak dipanggil. Kartu menggantung.
- C2. Bentuk yang sudah ada sebelum kartu muncul tidak dihitung: `found` hanya berisi bentuk yang tanda tangannya belum ada di `shapesBefore` (`games/bengkel-balok.js:1203-1210`). Anak tidak bisa "menunjukkan" yang sudah dibuat.
- C3. Hanya `found[0]` yang diperiksa (`games/bengkel-balok.js:1212`). Dua bentuk baru dalam satu langkah: yang kedua diabaikan.
- C4. Kartu "10 dengan dua tokoh" cocok dengan `^\d+ \+ \d+ = 10$` (`games/bengkel-balok.js:2113`). Teks gabungan dibuat dari daftar bagian (`games/bengkel-balok.js:2641`), jadi tiga tokoh menjadi `a + b + c = 10` dan tidak lolos.
- C5. Tangga hanya dikenali mulai 3 anak tangga (`w >= 3`, `games/bengkel-balok.js:1193`). Tangga 1-2 tidak punya bentuk, jadi tidak ada kartu tangga tingkat awal.

### 2.3 Yang bisa dipakai ulang (tidak dibuat dua kali)

| Mesin | Kegunaan di Tantangan | Bukti |
|-------|----------------------|-------|
| `core.groups(state)`, kelompok balok terhubung 4 arah | dasar pemeriksa berbasis isi | `games/data/bengkel-balok-core.js:151-166` |
| `bodiesOf(st)`, tokoh = kelompok dengan wajah, `{n, cells, faces}` | Gabung, Pisah, Kembar | `games/bengkel-balok.js:2624-2630` |
| `shapeOf(cells)`, persegi, persegi panjang, tangga | keluarga Susun, Persegi, Pola | `games/bengkel-balok.js:1185-1200` |
| `joinBodies`, `joinedFx`, gabung tokoh: "5 + 3 = 8" | keluarga Gabung | `games/bengkel-balok.js:2632-2652` |
| `splitAt`, Belah: "8 = 4 + 4", memotong di tengah sisi terpanjang | keluarga Pisah | `games/bengkel-balok.js:2659-2705` |
| `startCount`, `drawCount`, hitung bersama dengan nada naik | Hitung, petunjuk | `games/bengkel-balok.js:1152-1182` |
| `placeValue(n)`, "1 puluhan 3 satuan" | Puluhan | `games/bengkel-balok.js:1151` |
| `showPairs`, pasangan dua-dua, "Genap" / "Ganjil, sisa 1"; tampilan saja, data tidak berubah | Genap/Ganjil, petunjuk | `games/bengkel-balok.js:2056-2071` |
| Alat Angka: label hidup menampilkan ukuran kelompok; label bebas 0-100 dengan - dan + | Angka, Bandingkan | `games/bengkel-balok.js:2141-2146`, `games/bengkel-balok.js:2190-2240` |
| `award`, `celebrate`, `addFx('sparkle'/'burst')`, `tone`, `cheer` | perayaan | `games/bengkel-balok.js:1491-1499`, `games/bengkel-balok.js:1732-1740`, `games/bengkel-balok.js:1076`, `games/bengkel-balok.js:1666`, `games/bengkel-balok.js:1520` |
| `notice` dan `place_notice` (menghindari bangunan) | letak kartu | `games/bengkel-balok.js:1409-1432` |
| `avatarScopedGet/Set`, penyimpanan per anak | kemajuan | `games/data/save-engine.js:146`; dipakai di `games/bengkel-balok.js:1442`, `games/bengkel-balok.js:1489` |
| `DuniaEmit('answer')` ke LearningLog, Mastery, DuniaReview (dimuat malas) | dasbor orang tua | `games/data/save-engine.js:260-275`; `games/data/learning-log.js:5-9` |
| Langkah ulang 1, 3, 7 hari | jadwal ulangan | `games/data/review-queue.js:20` |
| `DuniaMastery.update` (aturan murni) | pembanding simulasi | `games/data/mastery.js:29-33` |
| `parent-gate.js`, gerbang orang tua | tampilan orang tua | `games/data/parent-gate.js:42-43` |
| Gerbang yang ada (tidak boleh berubah) | H9 | `tools/qa-bengkel-accessories.mjs`, `qa-bengkel-bgm.mjs`, `qa-bengkel-hold.mjs`, `qa-bengkel-pic-faces.mjs`, `qa-bengkel-reward.mjs`, `qa-bengkel-stuck.mjs`, `qa-prd62-bengkel.mjs`, `qa-prd82-bengkel-wajah.mjs`, `qa-prd84-bengkel-polish.mjs`, `qa-prd85-bengkel-selesai.mjs`, `qa-prd86-bengkel-jatuh.mjs`, `qa-prd88-bengkel-material.mjs` |

### 2.4 Yang tidak ada dan tidak boleh diandaikan

- Warna per puluhan seperti pada acara televisi: tidak ada. Warna adalah pilihan anak per stempel (`core.place(state, stamp, x, y, hue, brightness, pattern, ...)`, `games/data/bengkel-balok-core.js:30`). Tidak ada kode yang mewarnai menurut jumlah. Untuk puluhan, usulnya tampilan saja (bagian 5.9), bukan mewarnai data.
- Suara bicara (Owi atau DuniaSpeak): tidak tersedia. `speak.js` menyatakan `say()` tidak mengucapkan apa pun sejak PRD-55 (`games/data/speak.js:19-21`, keputusan owner "Gak perlu ada suara. Itu aneh text indo dibaca dialek aneh"). Profesor Owi ada sebagai maskot di Cek Kemampuan (`docs/prd/PRD-53-cek-kemampuan.md:24`) tetapi tidak berbicara. Perintah harus berupa gambar, angka, dan kalimat pendek. Efek nada tetap boleh.
- Lebar kertas maksimum dalam petak belum diukur. Batas yang diketahui: 5.000 stempel (`games/data/bengkel-balok-core.js:8`). Target terbesar tiap tingkat ditentukan setelah pengukuran di fase 1 (H1 memeriksa muat).
- Jumlah slot karya: 3 (`games/bengkel-balok.js:12`). Karya anak harus tetap aman (bagian 5.7).

### 2.5 Kelemahan, ringkas

1. Kurikulum nol: 5 kartu, urutan tetap, berputar, tidak adaptif.
2. Pemeriksa rapuh: berbasis teks label, cacat C1 sampai C5.
3. Tidak ada ingatan: tidak ada kemajuan, tidak ada petunjuk, tidak ada gambar target, tidak ada data ke orang tua.

## 3. Riset

Catatan kejujuran: tabel disusun dari ringkasan hasil pencarian. Halaman penuh tidak dibaca (pembaca halaman diblokir hook di sesi ini). Kolom "Isi yang dipakai" ditulis sesuai ringkasan itu. Tidak ada klaim "terbukti menaikkan nilai".

| # | Topik | Sumber | Isi yang dipakai | Dipakai untuk |
|---|-------|--------|------------------|---------------|
| R1 | Bagian-bagian-keseluruhan | NCETM PRIMM 1.2 https://ncetm.org.uk/classroom-resources/primm-102-introducing-whole-and-parts-part-part-whole/ | Keseluruhan terdiri dari dua bagian atau lebih, dapat digabung lagi | Gabung, Pisah, Kurang |
| R2 | Komposisi bilangan 0-5 | NCETM PRIMM 1.3 https://ncetm.org.uk/classroom-resources/primm-103-composition-of-numbers-0-5/ | Susunan bilangan kecil sebagai dasar | tingkat 1 semua keluarga |
| R3 | Pasangan dalam 10 tanpa simbol | NCETM Mastering Number tahun 1 https://axis.ncetm.org.uk/media/zclpoezm/mastering-number-year-1-overview.pdf | Pasangan dalam 10 dilatih dengan angka tanpa tanda +, -, =; subitising konseptual pola 5-10 | kartu tanpa rumus di tingkat awal |
| R4 | Gabung dan pisah | NCETM PRIMM 1.5 https://ncetm.org.uk/classroom-resources/primm-105-additive-structures-introduction-to-aggregation-and-partitioning/ | Penjumlahan sebagai menggabung, pengurangan sebagai memisah | Gabung, Pisah, Kurang |
| R5 | Bilangan belasan | NCETM PRIMM 1.10 https://ncetm.org.uk/classroom-resources/primm-110-composition-of-numbers-11-19/ ; Oak National Academy https://www.thenational.academy/teachers/lessons/identify-the-quantity-shown-in-a-representation-of-numbers-11-to-19 | 11-19 = satu puluhan dan beberapa satuan; bingkai sepuluh | Puluhan |
| R6 | Puluhan dan 20-100 | NCETM PRIMM 1.8 https://www.ncetm.org.uk/classroom-resources/primm-108-composition-of-numbers-multiples-of-10-up-to-100 ; PRIMM 1.9 https://ncetm.org.uk/classroom-resources/primm-109-composition-of-numbers-20-100/ | Kelipatan 10, lalu 20-100 | Puluhan tingkat 3-4 |
| R7 | Kembar, separuh, tukar tempat | NCETM PRIMM 2.5 https://ncetm.org.uk/classroom-resources/primm-205-commutativity-part-2-doubling-and-halving/ | Menggandakan dan membelah dua sebagai lawan; komutatif | Kembar, Susun |
| R8 | Perkalian dan bilangan kuadrat | NCETM peta kemajuan perkalian https://www.ncetm.org.uk/media/xlgi4rku/3-progression-map-multiplication-and-division.pdf | Susunan baris-kolom (array) mendukung perkalian; bilangan kuadrat baru muncul di tahun 5 (usia 9-10) | Persegi sebagai bentuk, tanpa rumus kuadrat di bawah 8 tahun |
| R9 | Subitising | IES, Subitizing Developmental Progression https://ies.ed.gov/ncee/rel/math-young-children/pdf/TMYC_Mod1_Subitizing_Developmental_Progression.pdf | Perseptual sampai 4-5; konseptual: beberapa kelompok kecil dikenali sebagai satu jumlah | pola titik di kartu |
| R10 | Operasi bilangan | IES, Number Operations Progression https://ies.ed.gov/ncee/rel/math-young-children/pdf/TMYC_Number_Operations_Developmental_Progression.pdf | Subitising mendahului tambah-kurang tanpa kata | urutan tingkat |
| R11 | Lintasan belajar | Clements dan Sarama, ringkasan AMTE https://amte.net/node/2301 | Tujuan, urutan perkembangan, strategi mengajar; lintasan: subitising, berhitung, membandingkan, tambah-kurang awal, menyusun bilangan | struktur keluarga dan tingkat |
| R12 | Bahan pendamping acara balok-angka | NCETM Numberblocks support materials https://ncetm.org.uk/classroom-resources/ey-numberblocks-support-materials/ | NCETM menerbitkan bahan pendamping usia dini dan perluasan tahun 1 | rujukan pendekatan, tanpa meniru isi |
| R13 | Batang dan keping | Tinjauan sistematis Cuisenaire https://www.frontiersin.org/articles/10.3389/feduc.2022.902899 ; Northwestern https://multiplicitylab.northwestern.edu/iw-4-25-21 | Hasil banyak ditentukan kurikulum yang menyertai batang, bukan batangnya saja; batang menunjukkan bagian dan keseluruhan | kartu harus berurutan dan terarah, bukan sekadar benda |
| R14 | Numicon | EEF, uji pilot https://educationendowmentfoundation.org.uk/projects-and-evaluation/projects/early-number-with-numicon-2023-24-pilot | Hanya kelayakan dan kepercayaan guru; belum ada bukti hasil belajar | tidak dipakai sebagai bukti manfaat |
| R15 | Berhitung koleksi | EEF Counting Collections https://educationendowmentfoundation.org.uk/projects-and-evaluation/promising-programmes/counting-collections | Program Reception dengan benda sehari-hari, rating "Promising", 180 sekolah; rasa bilangan awal meramalkan prestasi matematika | berhitung benda nyata sebagai dasar |
| R16 | Membangun dan angka | MDPI, DUPLO dan numerasi https://www.mdpi.com/2079-3200/11/8/161 | Ada penelitian keterkaitan konstruksi balok dan numerasi anak kecil (hanya judul yang terbaca) | pendukung lemah, tidak dikutip sebagai bukti |

Kesimpulan riset yang dipakai:
- Urutan: berhitung dan subitising, bandingkan, gabung dan pisah (bagian-keseluruhan), kembar dan separuh, puluhan dan satuan, susunan baris-kolom, pola. Kuadrat sebagai bentuk, bukan rumus.
- Konkret dulu, lalu gambar, lalu simbol. Tingkat awal tanpa tanda +, -, =. Simbol muncul di tingkat 3 sebagai label hasil (sudah ada: "5 + 3 = 8").
- Bukti hasil belajar untuk alat sejenis tipis (R13, R14). PRD ini menjamin ketepatan isi dan mencatat kemajuan. PRD ini tidak menjanjikan nilai naik. Ukurannya adalah log kemajuan anak sendiri.
- Pencarian tidak menemukan studi hasil belajar untuk acara Numberblocks itu sendiri, hanya bahan pendamping (R12).
- Padanan Kurikulum Merdeka tidak diteliti. Urutan memakai NCETM sebagai rujukan, bukan klaim padanan.

## 4. Prinsip desain

1. Konkret dulu. Tiap kartu adalah sesuatu yang dibangun, dibelah, atau digabung dengan balok nyata di kertas.
2. Satu konsep per kartu. Satu kalimat, maksimal 7 kata, satu angka besar bila perlu, satu gambar target.
3. Tanpa gagal. Tidak ada timer, tidak ada kata salah. Jawaban belum tepat dijawab dengan selisih: "Hampir! Kurang 2".
4. Anak yang belum membaca cukup dengan gambar dan angka. Mengetuk gambar target menghitungnya dengan nada naik (memakai `startCount`).
5. Hasil bangunan yang dinilai, bukan cara membangunnya. Warna, posisi, putaran, jenis stempel tidak berpengaruh.
6. Pemeriksa murni dan bisa diuji tanpa browser.
7. Karya anak tidak pernah tertimpa.

## 5. Desain

### 5.1 Anatomi satu kartu

Satu kartu adalah objek data, bukan string:

```
{ id, family, level, seed,
  goal:   { type, ...parameter },         // lihat 5.3
  prompt: { words, numerals, picture },   // kalimat, angka besar, gambar target
  hints:  [ langkah1, langkah2, langkah3, langkah4 ],
  skill:  'count' | 'tambah' | 'kurang' | ... }   // nama keterampilan untuk LearningLog
```

Alur: kartu dipilih (5.5) dan ditampilkan, anak membangun. Setelah keadaan kertas stabil 600 ms dan `check` menerima, terjadi perayaan. Lalu kartu berikutnya ditawarkan ("Lagi?"), tidak dipaksakan.

### 5.2 Modul baru, murni

Satu berkas baru `games/data/bengkel-tantangan.js`, berbentuk UMD seperti `games/data/bengkel-balok-core.js:1-4`, bisa dimuat di Node dan di halaman:

- `generate(family, level, rng, recent) -> kartu`
- `solve(kartu) -> state`: satu susunan contoh yang pasti diterima; dipakai gerbang dan petunjuk 4
- `check(state, kartu, baseline) -> { ok, near, diff, why }`
- `adapt(record, outcome) -> record`
- `restore(raw) -> record`: validasi bentuk simpanan, seperti `core.restore` (`games/data/bengkel-balok-core.js:206`)
- PRNG berbiji (mulberry32) supaya 1.000 biji bisa diulang.

`bengkel-balok.js` hanya: menampilkan kartu, memanggil `check` sesudah `change()`, menyimpan, mengirim peristiwa. Tidak ada logika kurikulum di `bengkel-balok.js` (3.438 baris).

### 5.3 Keluarga tantangan dan tingkat

Kolom "Pemeriksa" menyebut apa yang dibaca dari `state`. Semua tahan terhadap geser, putar 90, cermin, dan warna (5.6).

| # | Keluarga | Tingkat 1 | Tingkat 2 | Tingkat 3 | Tingkat 4 | Pemeriksa | Dasar |
|---|----------|-----------|-----------|-----------|-----------|-----------|-------|
| 1 | Hitung: bangun N | N 1-5 | N 6-10 | N 11-20 | N 21-30, puluhan dikelompokkan (5.9) | ada kelompok baru (baseline) berisi N petak, terhubung | R9, R15 |
| 2 | Gabung | dua tokoh, jumlah <= 5 | jumlah <= 10 | jumlah <= 20 | tiga tokoh (a+b+c) | satu tokoh hasil gabung memuat wajah-wajah asal dan n = jumlah bagian | R1, R4 |
| 3 | Pisah (Belah) | belah 4 jadi dua sama | 6, 8, 10 jadi dua sama | ganjil: 7 jadi 3 dan 4 (sisa 1) | 12-20 jadi dua sama, sebut separuh | dua kelompok asal, ukuran sama (atau beda 1 untuk ganjil) | R4, R7 |
| 4 | Kembar | dua tokoh sama besar, N <= 3 | N <= 5 | "dua kali 4": satu tokoh 8 | N <= 10 | dua kelompok ukuran sama, atau satu kelompok 2N | R7 |
| 5 | Genap/Ganjil | buat tokoh ganjil atau genap, N <= 9 | N <= 20 | pilih yang ganjil dari tiga tokoh | "tambah 1 supaya genap" | paritas jumlah petak (tampilan pasangan dari `showPairs`) | R9, `games/bengkel-balok.js:2056` |
| 6 | Susun (persegi panjang, array) | 1 baris, N petak | 2 baris x 2-3 | a x b sampai 5 x 4, dua cara untuk 6 | "putar dan hitung lagi: 2 x 3 sama 3 x 2" | kotak pembatas w x h dalam {(a,b),(b,a)} dan petak = a*b | R7, R8 |
| 7 | Persegi | 2 x 2 | 3 x 3 | 4 x 4 | 5 x 5; "tambah berapa jadi persegi berikutnya" | w = h dan petak = w*w | R8 |
| 8 | Puluhan | satu menara 10 | 11-19 = 10 + satuan | 20-50: 2-5 puluhan | 32 = 3 puluhan 2 satuan | multiset ukuran kelompok = 10 x t + o | R5, R6 |
| 9 | Bandingkan | ketuk yang lebih banyak dari dua tokoh | buat tokoh lebih besar dari 5 | lebih sedikit; selisihnya | "lebih besar dari" dengan label hidup | ukuran kelompok sesuai relasi, atau pilihan yang diketuk | R11 |
| 10 | Kurang (ambil pergi) | 5 ambil 2, tinggal? (alat Hapus) | 10 ambil 3 | ambil sampai tersisa 4 | dua langkah | sesudah penghapusan, tersisa satu kelompok n - k | R1, R4 |
| 11 | Pola dan urutan | tangga 1-2-3 | tangga sampai 5 | lompat 2: 2, 4, 6, 8 | lompat 5 dan 10 | kelompok diurutkan menurut x membentuk deret yang diminta | R11 |
| 12 | Angka | tulis angka tokoh (label bebas = ukuran) | angka 0-20 | dua puluhan | cocokkan angka dan puluhan-satuan | label bebas dengan n = ukuran kelompok sebelah | alat Angka |

Catatan jujur tentang yang bisa dibangun sekarang:
- Belah memotong di tengah sisi terpanjang saja (`games/bengkel-balok.js:2665-2666`). Pembagian tak sama (2 dan 6 dari 8) belum bisa dipotong anak; dikerjakan sebagai Gabung terbalik (bangun 2 dan 6, gabung jadi 8). Alat "Pisah di sini" (pilih garis potong) dicatat sebagai fase 4, bukan syarat.
- Keluarga yang memerlukan tokoh siap-pakai (Pisah, Kurang, Bandingkan-ketuk) memerlukan kertas tantangan (5.7), jadi fase 2 atau lebih.

### 5.4 Prompt dan perintah

Anak 4-8 tahun mungkin belum membaca, dan suara bicara tidak tersedia (2.4). Tiap kartu punya tiga lapis, semua dari satu data kartu:
1. Gambar target: pola titik (subitising, R9), bingkai sepuluh untuk Puluhan, bayangan bentuk untuk Susun dan Persegi. Digambar di kanvas, tanpa berkas gambar.
2. Angka besar 28 px atau lebih.
3. Satu kalimat, 18 px atau lebih: "Buat 7 balok." "Gabung 3 dan 4." "Belah 8 jadi dua sama." "Buat tokoh ganjil."

Mengetuk gambar target menyalakan hitungan bersama: tiap titik menyala berurutan dengan nada naik (`startCount` dan `SCALE`, `games/bengkel-balok.js:1146-1158`). Nada lewat `tone()` yang menghormati tombol suara (`muted()`, `games/bengkel-balok.js:1633`). Wilayah aria-live tetap diisi `say()` untuk pembaca layar.

Kata terlarang di teks anak: "bounce", "spring", "salah", "gagal", "kalah", "waktu habis". Ditegakkan oleh H7 pada semua teks yang bisa dihasilkan.

### 5.5 Kesulitan menyesuaikan, per anak

Keadaan per keluarga: `{ L (1-4), run: [hasil terakhir], done, first, maxL, due: {kunci: {box, due}} }`.

Hasil sebuah kartu:
- bersih: selesai tanpa petunjuk
- dibantu: selesai sesudah petunjuk
- lewat: dilewati atau memakai langkah petunjuk 4

Aturan (sengaja sederhana dan bisa disimulasikan):
- Naik satu tingkat: 3 kartu bersih berturut-turut pada tingkat yang sama.
- Turun satu tingkat: 3 dari 4 kartu terakhir "dibantu" atau "lewat". Tidak pernah di bawah 1.
- Tingkat berubah paling banyak sekali per 3 kartu.
- "Dibantu" tidak pernah menaikkan tingkat.
- Tidak ada layar turun tingkat. Anak hanya melihat kartu yang lebih mudah.

Pemilihan kartu berikutnya (keputusan rancangan, bukan temuan riset):
- 60% keluarga yang sedang difokuskan, pada tingkat anak.
- 20% ulangan jatuh tempo (kotak 1, 3, 7 hari, langkah sama dengan `games/data/review-queue.js:20`).
- 20% keluarga tetangga atau tingkat lebih rendah, supaya percaya diri terjaga.
- Target sama tidak diulang dalam 3 kartu terakhir.
- Satu sesi = 5 kartu, lalu "Sudah 5! Mau lagi?" Anak boleh berhenti kapan saja.
- Anak boleh memilih keluarga sendiri dari Peta (5.8). Pilihan anak menang atas pilihan otomatis.

Biji PRNG berasal dari penghitung kartu per anak, sehingga 1.000 biji dapat diuji.

### 5.6 Aturan pemeriksa (tahan variasi)

`check(state, kartu, baseline)` murni:
- Memakai `core.groups` dan, untuk tokoh, `bodiesOf`. Tidak membaca teks label.
- Mengabaikan kelompok yang identik dengan `baseline` (kumpulan petak saat kartu dibuka). Ini memperbaiki C2 tanpa memunculkan C1: kelompok yang berubah dihitung baru, termasuk persegi kedua yang bentuknya sama di tempat lain.
- Memeriksa semua kelompok, bukan hanya yang pertama (C3).
- Menerima: geser, putar 90 derajat, cermin, warna apa pun, pola apa pun, stempel balok panjang atau satuan, dengan atau tanpa wajah (kecuali keluarga yang memerlukan tokoh).
- Menolak: N salah, berlubang, bentuk L dan bentuk mirip, kelompok terpisah bila satu diminta, persegi bila persegi panjang diminta, tangga dengan satu anak tangga hilang.
- Menjawab "hampir" dengan selisih dalam kata ramah: "Hampir! Kurang 2." "Hampir! Lebih 1." "Belum persegi: ada yang bolong."
- Tidak menilai saat jari masih menyeret. Penerimaan perlu keadaan stabil 600 ms sesudah `change()`, supaya anak yang membangun 12 tidak "selesai" saat melewati 7.
- Satu kelompok dipakai satu kartu saja. Sesudah diterima, kelompok itu masuk baseline kartu berikutnya.

Keluarga Gabung memakai peristiwa gabung yang ada (`joinBodies`) dan memeriksa daftar bagian sebagai himpunan, tidak lagi regex teks (memperbaiki C4).

### 5.7 Kertas tantangan dan karya anak

Keluarga yang menyiapkan adegan (tokoh siap-pakai) tidak boleh menimpa karya anak. Rancangan:
- Masuk Tantangan menyimpan karya aktif (`slots[slot]`) dan membuka kertas tantangan sendiri. Selama di sana `save()` menulis ke kunci terpisah `bengkel-tantangan-kertas`, tidak ke tiga slot (`games/bengkel-balok.js:1457-1460`).
- Keluar mengembalikan karya anak persis.
- H4c: serialisasi tiga slot sebelum masuk dan sesudah keluar sama persis.
- Fase 1 tidak memerlukan kertas tantangan (Hitung, Susun/Persegi, Gabung dibangun anak sendiri di kertas biasa, dengan baseline). Kertas tantangan masuk fase 2.

### 5.8 Petunjuk, perayaan, peta, orang tua

Petunjuk bertahap, dihitung dari "percobaan". Satu percobaan = ketukan tombol Periksa, atau 20 detik tanpa perubahan setelah kertas berisi:
1. Setelah 2 percobaan: petunjuk 1. Kalimat kedua yang lebih sederhana, dan alat yang relevan menyala (misal Cap untuk menghitung).
2. Setelah 3: petunjuk 2. Gambar target membesar dan hitungan nada berjalan sendiri.
3. Setelah 4: petunjuk 3. Bayangan satu petak berikutnya di kertas (garis putus-putus, bukan isi).
4. Setelah 5: petunjuk 4 "Ayo bangun bersama". Seluruh bayangan solusi (dari `solve`) muncul, anak mengetuk petak bayangan untuk mengisinya. Kartu ditandai "dibantu". Tidak ada layar gagal.

Perayaan memakai yang ada: label hasil (`shapeChip`), `addFx('sparkle')`, akord tiga nada seperti `joinedFx` (`games/bengkel-balok.js:2645-2652`), tokoh melompat (`cheer`). Gerak mengikuti `reduced()` (`games/bengkel-balok.js:709`): tanpa gerak, hanya label dan nada, pola yang sama dengan `showPairs`.

Hadiah: lencana per keluarga saat tingkat 1 selesai pertama kali, lencana tiap naik tingkat, dan buku stiker. Disimpan lewat `award()` dan `DuniaEmit('reward')` yang sudah ada (`games/bengkel-balok.js:1482-1499`). Daftar `BADGES` ditambah satu entri per keluarga dan tingkat, nama tanpa emoji.

Peta Tantangan (fase 2): satu dialog memakai pola dialog yang ada, 12 stasiun, tiap stasiun 4 titik tingkat. Mengetuk stasiun memulai kartu keluarga itu. "Pilihkan untukku" memakai 5.5. Stiker digambar di kanvas (bentuk balok, bukan berkas gambar).

Tampilan orang tua:
- Fase 1, otomatis lewat LearningLog: Tantangan mengirim `DuniaEmit('answer', {domain:'bengkel', skill, item, ok, tries, hintsUsed, ms})` per kartu (kontrak `answerContract`, `games/data/dunia-bus.js:32-38`). Dasbor "Belajar 7 Hari" yang ada (`games/hub/dash-insight.js:2-3`) menampilkannya setelah label ditambahkan di tabel `SKILL` dan `DOMAIN` (`games/data/learning-log.js:91-107`).
- Domain `bengkel` sengaja bukan `matematika`: `DuniaMastery.record` mengubah skor domain apa pun yang dikirim (`games/data/mastery.js:65-69`), jadi domain `matematika` akan menggeser tingkat Kuis Matematika dari permainan membangun. H10 membuktikannya.
- Fase 3, panel "Kemajuan" di balik gerbang orang tua (`games/data/parent-gate.js:42-43`): per keluarga tingkat, jumlah kartu, persen bersih, terakhir main, "perlu latihan" (jatuh tempo).

### 5.9 Puluhan terlihat (tampilan saja)

Prinsip `showPairs`: tampilan, bukan data (`games/bengkel-balok.js:2056-2057`). Pada kartu Puluhan dan Hitung tingkat 4, hitungan bersama (`drawCount`) menebalkan bingkai tiap petak kesepuluh dan menambah tanda kurung "1 puluhan" di tepi. Warna memakai palet yang ada (`GOLD`, `GREEN`, `SKY`, `ROSE`). Warna balok anak tidak diubah. Tidak ada pewarnaan per angka.

### 5.10 UI

- Kartu = satu bilah di atas kertas, di bawah kotak baca, memakai logika `place_notice` supaya tidak menutupi bangunan (`games/bengkel-balok.js:1420-1432`). Isi: gambar target 48 px, kalimat, angka, tombol Periksa 48 px, Lewati 48 px, Petunjuk 48 px. Di lebar 390 px, 48+8+flex+8+48+8+48 muat dalam gutter 16 px (diukur di H5).
- Semua target sentuh >= 48 px (`games/bengkel-balok.css:19`, `games/bengkel-balok.css:46`, `games/bengkel-balok.css:70`). Teks anak >= 18 px, angka >= 28 px. Kartu lama 14 px (`games/bengkel-balok.css:193`) diganti.
- Tanpa emoji. Ikon dari sistem `data-icon` yang ada.
- Tanpa ungu/violet, navy, kaca (glass), neon. Warna dari token `--bb-*` dan `--gc-*` yang ada.
- Tanpa efek angkat saat hover (`transform` pada `:hover` harus `none`).
- Gerak berkurang (`prefers-reduced-motion`, `games/bengkel-balok.css:140`): kartu muncul dengan opasitas saja, tanpa gerak. Nada tetap.
- `#tantang` dan `BengkelView.challenge()` tetap ada supaya gerbang lama tidak patah (`games/bengkel-balok.js:3408`; `tools/qa-bengkel-accessories.mjs:83`, `tools/qa-prd88-bengkel-material.mjs:62`).

### 5.11 Penyimpanan

Kunci baru `bengkel-tantangan-v1` lewat `avatarScopedGet/Set` (per anak, seperti `BADGE_KEY`, `games/bengkel-balok.js:1489`). Bentuk:

```
{ v:1, fam:{ hitung:{L,run,done,first,maxL,last,due:{}}, ... }, stick:[...], n:<penghitung kartu> }
```

`restore()` memvalidasi tipe dan batas. Simpanan rusak atau versi asing menjadi bawaan, tanpa galat. Hari memakai tanggal perangkat dengan pintu uji `__reviewOffsetDays` seperti `games/data/review-queue.js:22` (`today()`).

## 6. Hukum dan bukti

Tiap hukum diperiksa oleh perintah. Tiap hukum harus merah pada kode sekarang sebelum dipercaya hijau. Kolom terakhir menyebut cara membuatnya merah.

| H | Hukum | Perintah bukti | Merah pada kode sekarang karena |
|---|-------|----------------|-------------------------------|
| H1 | Tiap keluarga menghasilkan target sah untuk 1.000 biji x semua tingkat, dan tiap target dapat dipecahkan: `check(solve(k), k)` menerima, parameter dalam batas, target muat di kertas pada zoom bawaan | `node tools/qa-prd103-tantangan-logika.mjs` (cetak `H1 ok <keluarga> x 4 x 1000`) | modul belum ada, `Cannot find module`, keluar 1. Mutasi sengaja: selisih satu pada `solve` satu keluarga harus menghasilkan >= 1 target gagal |
| H2 | Pemeriksa menerima semua varian benar dan menolak semua nyaris-benar (tabel fixture: geser, putar 90, cermin, ganti warna dan pola, stempel panjang atau satuan, dengan atau tanpa wajah; tolak N+-1, berlubang, L, terpisah, persegi vs persegi panjang, tangga bolong) | sama; cetak fixture lulus per keluarga (>= 8 terima, >= 6 tolak tiap keluarga) | belum ada pemeriksa berbasis state; kode lama hanya regex teks |
| H2b | Cacat lama dibuktikan merah dulu pada kode sekarang lewat ketukan nyata: C1 (persegi 2x2 kedua tidak menyelesaikan kartu), C2, C4. Sesudah fase 1 menjadi hijau | `node tools/qa-prd103-tantangan-main.mjs --legacy` | diprediksi merah dari `games/bengkel-balok.js:1213`; wajib dijalankan merah sebelum kode fase 1 ditulis |
| H3 | Tingkat naik sesudah 3 kartu bersih berturut-turut, turun sesudah 3 dari 4 kartu dibantu atau lewat, selalu 1 sampai 4, paling banyak sekali per 3 kartu. Simulasi 10.000 anak berbiji: p=0,95 mencapai tingkat 4 dalam 30 kartu pada >= 95%; p=0,40 bertahan di tingkat <= 2 pada >= 90%; "dibantu" tidak pernah menaikkan | `node tools/qa-prd103-tantangan-logika.mjs` | `adapt` belum ada |
| H4 | Kemajuan bertahan per anak melewati muat ulang; dua anak terpisah; simpanan rusak menjadi bawaan tanpa galat halaman | `node tools/qa-prd103-tantangan-main.mjs` (puppeteer) | `let challenge = -1` kembali -1 saat muat ulang (`games/bengkel-balok.js:2117`) |
| H4c | Karya di 3 slot sama persis (serialisasi) sebelum masuk dan sesudah keluar Tantangan (fase 2) | sama | belum ada kertas tantangan |
| H5 | Main nyata di 390x844, 1000x657, 2000x1314: satu kartu tiap keluarga yang dikirim, diselesaikan dengan ketukan penunjuk sungguhan di kanvas (solusi `solve` diterjemahkan menjadi ketukan), kartu selesai, lencana atau stiker muncul, kartu berikutnya ditawarkan. Kartu tidak menutupi bangunan (irisan kotak). Tangkapan layar dilihat | sama; `QA_BASE` memakai port acak (`listen(0)`) dengan pemeriksaan identitas halaman, bukan 8081, 8166, 8616 | belum ada `#tantang-kartu` |
| H6 | Petunjuk bertahap: tidak muncul sebelum 2 percobaan, urut 1 sampai 4, solusi penuh tidak muncul sebelum percobaan ke-5, kartu "dibantu" tidak menaikkan tingkat | sama | belum ada |
| H7 | Tidak ada kata terlarang di semua teks yang dapat dihasilkan (1.000 biji): "bounce", "spring", "salah", "gagal", "kalah"; tidak ada emoji; kalimat <= 7 kata; tidak ada timer | `node tools/qa-prd103-tantangan-logika.mjs` | belum ada yang dipindai |
| H8 | UI: semua target >= 48 px, teks >= 18 px, angka >= 28 px, `:hover` tanpa `transform`, gerak berkurang tanpa animasi transform, tidak ada warna di pita hue ungu, navy, neon (pita hue, bukan grep hex) | `node tools/qa-prd103-tantangan-main.mjs` | belum ada |
| H9 | Gerbang Bengkel lama tidak berubah hasilnya: `qa-bengkel-*`, `qa-prd62`, `qa-prd82`, `qa-prd84`, `qa-prd85`, `qa-prd86`, `qa-prd88` sama hijau sebelum dan sesudah; `#tantang` dan `BengkelView.challenge()` tetap ada | jalankan semuanya di pohon bersih lalu di pohon fase | gerbang ini hijau sekarang; hukumnya adalah tidak berubah |
| H10 | Peristiwa jawaban sampai ke LearningLog dengan label bahasa Indonesia (bukan "Lainnya"), dan skor `matematika` di DuniaMastery tidak berubah oleh main Tantangan | puppeteer: baca `DuniaMastery.scores()` sebelum dan sesudah, dan `LearningLog.summary()` | tantangan tidak mengirim `answer` (`games/bengkel-balok.js:1495` hanya `reward`) |
| H11 | 0 galat halaman (`pageerror`) dan 0 kegagalan jaringan baru pada semua jalur di atas | di tiap skrip puppeteer | |

Aturan lingkungan gerbang (dari pelajaran sebelumnya): port bebas dan cek identitas pohon; satu peramban headless pada satu waktu (kunci `rz-lane`); profil puppeteer dibersihkan; tidak menyalakan server di 8081, 8166, 8616.

## 7. Fase rilis

Fase 1 (kecil, bisa dirilis sendiri). Satu versi, satu perubahan perilaku yang terlihat: Tantangan menjadi adaptif untuk tiga keluarga.
- Berkas baru `games/data/bengkel-tantangan.js` (generator, pemeriksa, adaptasi, restore) dan dua gerbang `tools/qa-prd103-tantangan-logika.mjs` dan `tools/qa-prd103-tantangan-main.mjs`.
- Keluarga: Hitung (tingkat 1-3), Susun dan Persegi (tingkat 1-3, menggantikan kartu bentuk lama), Gabung (tingkat 1-2). Lima kartu lama diganti. `#tantang` dan seam lama tetap.
- Kartu bilah baru (gambar target, kalimat, angka, Periksa, Lewati), petunjuk 1-3, kemajuan per anak, tingkat adaptif, lencana per keluarga.
- Peristiwa `answer` domain `bengkel` ke LearningLog; label di `learning-log.js` (satu entri di `SKILL`, satu di `DOMAIN`).
- Tidak ada kertas tantangan, Peta, atau panel orang tua di dalam game.
- Selesai bila H1, H2, H2b, H3, H4, H5 (tiga keluarga), H6, H7, H8, H9, H10, H11 hijau.

Fase 2: kertas tantangan (5.7) dan keluarga Pisah, Kembar, Genap/Ganjil, Puluhan, Kurang. Peta Tantangan dan buku stiker. Puluhan terlihat (5.9). H4c.

Fase 3: Bandingkan, Pola, Angka, kartu "pilih dengan ketukan". Panel Kemajuan di balik gerbang orang tua. Ulangan jatuh tempo mengirim `review:{a,b,op}` supaya Kuis Matematika dapat menanyakannya.

Fase 4: tingkat 4 semua keluarga, alat "Pisah di sini", penyetelan angka adaptif berdasarkan log nyata anak yang bermain.

## 8. Risiko

| R | Risiko | Peredam |
|---|--------|---------|
| K1 | Kartu menutupi bangunan di layar kecil | logika `place_notice`; H5 memeriksa irisan kotak di tiga ukuran |
| K2 | Penerimaan terlalu cepat saat anak melewati N | keadaan stabil 600 ms (5.6) |
| K3 | `bengkel-balok.js` sudah 3.438 baris; menambah kurikulum memperburuk | semua logika di modul baru; penghubung di `bengkel-balok.js` ditargetkan kurang dari 150 baris |
| K4 | Kertas tantangan menimpa karya anak (fase 2) | slot terpisah, H4c |
| K5 | Mengirim `answer` menggeser Mastery Kuis Matematika | domain `bengkel`, H10 |
| K6 | Berkas `.min` kembar tidak dibangun ulang, halaman menjalankan kode lama | bangun ulang dan cek versi cache-bust tiap rilis |
| K7 | Gerbang lama membaca teks kartu lama | seam `BengkelView.challenge()` dipertahankan; H9 |
| K8 | Ukuran kertas membatasi N besar | diukur di fase 1; N maksimum tiap tingkat ditentukan dari ukuran itu |
| K9 | Anak melewati terus | Lewati tidak menghukum; log mencatat "lewat" dan kartu berikutnya lebih mudah |
| K10 | Tabel kurikulum dibaca sebagai klaim padanan resmi | dicatat di bagian 3 dan 9 |
| K11 | Beberapa sesi Claude memakai checkout yang sama | commit hanya berkas sendiri; periksa `origin/main` sebelum dan sesudah |

## 9. Batas jujur

- Dokumen ini hasil membaca kode dan ringkasan pencarian. Halaman Bengkel tidak dijalankan untuk dokumen ini. Cacat C1 sampai C5 diprediksi dari kode. C1, C2, C4 wajib dibuktikan merah (H2b) sebelum fase 1 ditulis.
- Riset: halaman sumber tidak dibaca penuh. Bukti hasil belajar untuk batang dan keping tipis (R13, R14). Tidak ditemukan studi hasil belajar untuk acara Numberblocks. PRD ini menjanjikan ketepatan dan catatan kemajuan, bukan kenaikan nilai.
- Padanan Kurikulum Merdeka tidak diteliti. Urutan mengikuti NCETM (Inggris).
- Tidak ada suara bicara (PRD-55). Anak yang belum membaca bergantung pada gambar, angka, dan nada.
- Ukuran kertas, N maksimum, dan tata letak kartu di tiap layar belum diukur (K1, K8).
- Aturan adaptif (3 bersih naik, 3 dari 4 turun, 60/20/20) adalah keputusan rancangan yang diuji dengan simulasi, bukan temuan riset. Angkanya disetel di fase 4 dari log nyata.
- Alat Belah sekarang tidak bisa membelah tak sama rata (`games/bengkel-balok.js:2665-2666`).
- Ukuran kode fase 1 (modul 400-600 baris, penghubung < 150 baris) adalah perkiraan, bukan ukuran.

## 10. Pertanyaan terbuka untuk owner

1. Fase 1 seperti di bagian 7, atau mulai dari keluarga lain (misal Puluhan lebih dulu)?
2. Batas atas bilangan: usulan 10 untuk usia 4-5 dan 30 untuk 6-8. Setuju?
3. Boleh Tantangan memakai kertas sendiri (fase 2), atau harus selalu di karya yang sedang dibuka?

## Results, phase 1 (v66.23)
Built: `games/data/bengkel-tantangan.js` (generator, checker, adaptive level), `games/data/bengkel-tantangan-ui.js`
(card above the paper, built on the first Tantangan press), learning-log domain `bengkel`. Gates
`tools/qa-prd103-tantangan-logika.mjs` (H1-H4: 1,000 seeds per family and level all solvable; checker fixtures;
adaptive rule over 10,000 simulated children; damaged saves start fresh) and `tools/qa-prd103-tantangan-main.mjs`
(H5-H11: real-tap play per family at 390x844 / 1000x657 / 2000x1314, hints in order, 48 px, no violet/navy/hover lift,
learning log, 0 errors). Not built yet (phase 2): hint 4 (full answer), the 5-card session prompt, the Peta, the
challenge paper, the parent panel, level 4.
