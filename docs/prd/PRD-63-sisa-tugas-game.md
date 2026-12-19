# PRD-63: Sisa tugas semua game, satu daftar, sampai habis

- **Status:** rancangan 2026-12-05; dikerjakan per gelombang (63A … 63F), satu gelombang = satu rilis.
- **Sumber:** owner 2026-12-05 "selesaikan semua game task2 lainnya juga, create prd". Sebelumnya: "Rancang prd dan
  sempurnakan. Kerjakan", "continue and improve more".
- **Isi:** semua butir PRD-58 (58A-2, 58B-2, 58C … 58G) dan audit gambar yang BELUM terbukti selesai. PRD-58 tetap
  menjadi sumber rincian tiap butir; PRD ini adalah daftar kerja dan catatan hasilnya.
- **Di luar PRD ini:** relokasi UAE (PRD-59), English Adventure (PRD-60), tombol suara (PRD-61). Bengkel Balok
  (PRD-62) dihidupkan lagi owner 2026-12-05; lihat PRD-62 bagian 10.

## 0. Aturan

1. Status diambil dari kode hari ini, bukan dari catatan lama (lihat tabel 1, kolom "Ukuran hari ini").
2. Setiap butir punya hukum yang bisa dicek perintah. Cek baru harus merah di keadaan sekarang atau di mutasi.
3. Yang terlihat anak difoto dan fotonya dilihat, 390x844 dan 844x390.
4. Butir yang ternyata sudah benar ditutup dengan buktinya, tidak dikerjakan ulang.
5. Butir yang tidak bisa dikerjakan jujur (perlu gambar baru, perlu tablet asli) ditulis sebagai batas, bukan dibuat
   asal jadi.
6. Aturan pustaka tetap: pustaka bernama (`assets/db/lib`) tidak dipakai di halaman Pokemon.

## 1. Ukuran hari ini (2026-12-05, perintah di pohon `feat/dunia-cinema`)

| Butir | Ukuran | Arti |
|---|---|---|
| B3 tema sinema per layar | `grep -c DuniaCinema.set game.js` = 0 | belum |
| B5 gambar bernapas | 1 aturan di `style.css` | sebagian, perlu dicek per game |
| B7 G8 ubin salah bergoyang | `wrongShakeAnim` 0 di `game.js` | belum |
| B7 G18 kirim `DuniaAnswer` | 0 di `g14-g16-trains.js` | belum |
| B7 partikel `.sparkle` tanpa emoji | 0 emoji | selesai |
| B8 silang-pudar pindah layar | 0 aturan di `style.css` | belum |
| C3-C8 kurikulum | `tools/test-prd58c-curriculum.mjs` tidak ada | belum (C1, C2, C9 selesai v64.97-98) |
| D2 game membaca penguasaan | 4 berkas | sebagian |
| D3 ulang terjadwal huruf/kata | 0 di `review-queue.js` | belum |
| D5 dasbor tren | 0 | belum |
| E3 Monster Candy lewat `SoalArcade` | 0 | belum |
| E10 Stinky kartu level 2-3 | 0 | belum |
| F4 timer tersembunyi semua halaman | `readdirSync` 0 | belum |
| F7 gambar di atas 1 MB | 65 berkas; PNG 38 | belum (PNG turun dari 873) |
| F8 `!important` | 1.267 (dulu 1.669) | ratchet belum ada |
| F9 halaman dev ikut terbit | 7 berkas di akar, 0 di langkah prune | belum |
| F10 CI | satu job, sekitar 55 menit; 2 run gagal karena gate goyah (v65.49, v65.51) | belum |
| Gate | 281 berkas, 81 baris `node tools/` di `ci-verify.sh` | F3 belum |

## 2. Gelombang

### 63A Rasa main yang tertinggal [ANAK]

| Butir | Perubahan | Hukum |
|---|---|---|
| A1 (B7) G8 | ubin huruf yang salah bergoyang | sesudah ketukan salah, ubin itu punya animasi goyang dalam 100 ms; reduced motion: tidak ada |
| A2 (B7) G18 | jawaban kuis kereta mengirim `DuniaAnswer` | spy menerima 1 event per jawaban, benar dan salah |
| A3 (B8) pindah layar | silang-pudar 180 ms, satu deklarasi `screenIn` | 90 ms sesudah `showScreen` layar lama punya opacity di antara 0 dan 1; reduced motion: langsung |
| A4 (B5) napas | pembungkus gambar soal G3/G4/G7/G8 bernapas 2,4 s | dua bingkai berjarak 500 ms berbeda; reduced motion: sama |
| A5 (B3) tema sinema | hanya bila foto membuktikan lapisan sinema terlihat di layar game | foto dulu; bila tidak terlihat, butir ditutup "tidak berguna" dengan fotonya |

Gate: `tools/qa-prd63a-feel.mjs`.

### 63B Isi yang tipis [ANAK]

| Butir | Perubahan | Hukum |
|---|---|---|
| B1 (E2) G7 mudah | 30 % soal `word2img` di level 1-7 | kedua jenis muncul dalam 200 soal level 1-7 |
| B2 (E10) Stinky | kartu level 2 dan 3 | minimal 24 kartu per level; setiap kartu punya gambar yang ada |
| B3 (E3, E4) Monster Candy, Selamatkan | soal lewat `SoalArcade` bertingkat | minimal 100 soal berbeda dalam 10 x 20 seed; level 1 tidak pernah soal kelas 3 |
| B4 (E1) G3 | isi per tingkat ditambah dari gambar berlabel | minimal 60 butir per tingkat, setiap butir punya gambar yang ada |
| B5 (E5) Mario 11-20 | tata letak remix, bos di 10 dan 20 | hash level 11 berbeda dari level 10 |
| B6 (E7) buku koleksi | hadiah level selesai di lebih banyak game | diukur dulu: 11 berkas sudah mengirim `reward` |

### 63C Kurikulum kelas 1 (C3 … C8) [ANAK]

Seperti PRD-58 tabel 58C: bangun datar, uang fase A, pengukuran, suku kata, kalimat pendek, emosi bergambar.
Gate `tools/test-prd58c-curriculum.mjs`. Butir tanpa gambar yang tepat tidak dibuat; jumlahnya dilaporkan.

### 63D Penguasaan dan dasbor

D2 (lima game mulai dari tingkat penguasaan), D3 (huruf dan kata masuk antrean ulang), D5 (dasbor: tren 4 minggu,
10 salah terakhir, ulangan jatuh tempo, keterampilan yang belum dilatih). Gate `tools/qa-prd58d-mastery.mjs`.

### 63E Mesin dan CI

| Butir | Perubahan | Hukum |
|---|---|---|
| E1 (F9) halaman dev | 7 berkas akar + `proposals/` masuk langkah prune deploy | URL live menjawab 404 |
| E2 (F4) timer tersembunyi | daftar halaman dari `readdirSync` | minimal 28 halaman diperiksa |
| E3 (F7) gambar berat | laporan dulu; konversi hanya yang tidak dipakai sebagai lembar animasi | 0 berkas baru di atas 1 MB (ratchet) |
| E4 (F8) ratchet | `!important` hanya boleh turun dari 1.267 | cek statis |
| E5 (F3) gate yatim | daftar tertulis: masuk CI atau diarsip, dengan alasan | daftar di disk sama dengan daftar tertulis |
| E6 (F10) waktu CI | shard browser paralel | dinding verify di bawah 25 menit pada 3 run |
| E7 (F5) simpanan global | empat kunci global lewat helper per anak + migrasi | `qa-avatar-scoped-saves` di CI |
| E8 (F6) muatan hub | diukur dulu | angka JS awal dilaporkan; target ditetapkan sesudah ukuran |

### 63F Temuan bot dan audit gambar yang terbuka

- G18 844x390 "stall 1" dari bot monyet (PRD-58 bagian 6.8): direproduksi dulu.
- Lembar "Ganti Pokemon" tertinggal terbuka saat permainan selesai: sudah punya cek di `qa-g18-floaters`; butir lain
  dari 6.8 direproduksi satu per satu.
- Audit gambar G-02, B-03, G-04, G-05, G-06, E-01: perlu gambar baru. Dikerjakan hanya bila pustaka punya gambar
  yang tepat; sisanya dicatat sebagai batas.
- 58A-2 (A2, A4: variasi ronde G3 dan G8).

## 3. Urutan

63E-E1/E2/E4 (kecil, tanpa risiko untuk anak) bersama 63A; lalu 63B, 63C, 63D, sisa 63E, 63F.

## 4. Batas jujur

- Daftar ini besar: enam gelombang, tidak selesai dalam satu rilis. Kemajuan dicatat di bagian 5.
- Uji tetap di emulasi; HP dan tablet asli belum.
- Kurikulum diukur dari jumlah dan sebaran soal, bukan dari hasil belajar anak.

## 5. Hasil (diisi per gelombang)

| Gelombang | Rilis | Merah lalu hijau | Status |
|---|---|---|---|
| 63A | v65.56 | `qa-prd63a-feel`: kode v65.55 3 lulus 6 gagal (A1, A2, A4 di kedua keadaan gerak); kode baru 9 lulus 0 gagal | A1, A2, A4 selesai; A3 sudah ada; A5 belum |
| 63B | | B1 sudah benar sebelum PRD ini: `game.js` `g7State.mode`, tingkat mudah memberi `word2img` di setiap ronde ketiga (33 %), commit `1b623f9c` | B1 ditutup. v65.59: B3 (`test-prd63b-arcade`, Monster Candy dan Selamatkan Kereta lewat `SoalArcade`), B5 (`test-prd63b-mario`, level 11-20 remix; halaman tidak punya mekanisme bos), `qa-prd63b-smoke` 3 lulus. B2, B4, B6 belum |
| 63C | v65.59 | `test-prd58c-curriculum` (7 hukum, mutasi exit 1): suku kata 103, kalimat 64, emosi 34 dari 48 (14 tanpa wajah: bangga, cinta, kaget; kaget diberi wajah terkejut v66.0h, kini 37). `test-prd58c-math` (5 hukum, mutasi exit 1): bentuk 83, uang 45 (22 susunan koin berbeda), ukuran 182. `qa-prd63c-kelas1` (browser): 6 keluarga tampil di kartu kuis di 390x844 dan 1000x657, 0 gambar rusak | C3-C8 selesai. Batas: uang hanya 22 susunan koin; segi lima ditambah v66.0g; soal hanya sampai ke kuis Kereta |
| 63D | v65.59 | D3: `test-prd63d-review` (mutasi exit 1) + `qa-prd63d-review-hub` (browser): merah tanpa `review-queue.js` di hub ("DuniaReview missing"), hijau: kata salah tersimpan, tidak muncul hari itu, muncul sekali dua hari kemudian. D5: `test-prd63d-dash` 12 lulus, mutasi exit 1; di browser 4 blok tampil | D3, D5 selesai. D2 belum. Temuan: hub tidak memuat `review-queue.js`, diperbaiki |
| 63E | v65.56 (E4 saja) | `test-important-ratchet`: satu aturan tambahan = exit 1; baseline 1708 tanpa komentar | E4 selesai (v65.56). v65.59: E3 (`test-heavy-image-ratchet`, baseline 75), E5 (`test-orphan-gates`, 203 yatim terdaftar), E7 (`test-prd63e-saves`: merah di kode lama 10 situs langsung, hijau 0; empat kunci per anak, migrasi memindahkan nilai lama ke anak pertama yang membaca), E8 (`report-hub-payload`: 2055,7 KB, 53 skrip). E1 live 404 (2026-12-16), E2 selesai, E6 dibagi menurut waktu (v66.0g) |
| 63F | | | belum |

### 5.1 Catatan 63A (2026-12-05)

- A1: ubin huruf G8 yang salah memakai `spawnWrongShake` (animasi `wrongShakeAnim`); gerak dikurangi = diam.
- A2: `g18AnswerQuestion` mengirim `duniaReport('g18','pengetahuan','kereta', soal, benar)`; gate menerima tepat 2
  kejadian untuk 2 jawaban (satu benar, satu salah).
- A3: layar baru SUDAH masuk dengan `screenIn` (opacity 0 ke 1, 250 ms di layar game). Silang-pudar penuh (layar
  lama ikut memudar) tidak dibuat: perlu dua layar tertata bersamaan di 30 lebih layar, risikonya lebih besar dari
  gunanya. Hukum A3 menjaga yang ada dan membaca animasinya sendiri (`getAnimations`, lalu menunggu `finished`):
  versi pertama menunggu 700 ms jam dinding dan gagal 2 dari 4 run, karena halaman headless yang sibuk menggambar
  sedikit bingkai. A3 bukan bukti merah; ia sudah benar sebelum gelombang ini.
- A4: gambar soal G7 (`#g7-display > img`) dan G8 (`#g8-hint-img > span`) bernapas 2,4 detik, skala 1 ke 1,04. Tombol
  dengar dan kata tertulis tidak. G3 sudah melayang (`g3AnimalHover`); yang ditemukan: animasi itu TIDAK berhenti
  saat gerak dikurangi (singkatan `!important` mengalahkan aturan umum), kini berhenti. G4 sengaja tidak: benda yang
  dihitung harus diam.
- A5 (tema sinema) belum: perlu foto lapisan sinema di layar game dulu.
- E4: angka 1.267 di tabel 1 salah hitung saya; hitungan tanpa komentar adalah 1.707 di v65.55.
- E1 (dikerjakan sesudah v65.56, ikut rilis berikutnya): yang dibuang dari artefak terbit adalah 7 draf akar
  (`plan`, `plan-pokemon-parallax`, `planb`, `planb-3d`, `planb-true3d`, `pokemon-3d`, `svg-asset-engine`) dan
  `proposals/`. `plb.html` dan `secondbrain.html` TIDAK dibuang: `games/kuis-matematika.html`, `math-cloud.js` dan
  `index.html` memuatnya (daftar "7 berkas dev" di tabel 1 keliru untuk dua itu). Merah hari ini: ketiga URL contoh
  menjawab 200 di live. Hijau baru bisa dibuktikan sesudah deploy berikutnya (harus 404, dan `plb.html` tetap 200).
- E2 diukur, hukumnya DIGANTI, gate baru tidak dibuat. Alat percobaan (semua 34 halaman dari `readdirSync`, hitung
  detak `setInterval` dan bingkai `requestAnimationFrame` selama 3 detik dengan `document.hidden` dipaksa) memberi
  25 halaman "gagal". Itu artefak alat, bukan temuan: (1) memaksa `document.hidden` tidak menghentikan rAF seperti tab
  yang sungguh tersembunyi; (2) 180 bingkai per 3 detik di halaman diam (English Adventure, Film Anak) berasal dari
  `freeze-watchdog.js`, detak jantung yang sengaja dibuat untuk mendeteksi layar beku. Jumlah detak bukan ukuran
  kerja. Bentuk yang benar tetap `qa-hidden-timers.mjs` (kerja DOM per berkas); memperluasnya ke semua halaman perlu
  daftar berkas per halaman, belum dikerjakan. 9 halaman tanpa pengatur waktu sama sekali: blippi, koper-uae,
  larangan-uae, pindah-abudhabi, relokasi-uae, ujian-sim-abudhabi, visa-keluarga-uae, mojo-chase-embed, _shell-smoke.


### 5.2 Catatan v65.60 (2026-12-05)
- **A5 ditutup "tidak berguna".** Foto G7 di 1000x657 dengan dan tanpa `?nocine=1`: lapisan sinema ada di DOM
  (`dcine dl` opasitas 0,85) tetapi kedua foto sama selain isi soal (3,6 % piksel beda, semuanya gambar dan pilihan
  yang acak). Tema sinema per layar game tidak dibuat.
- **B4 selesai.** `games/hub/g3-bank.js`: G3 dari 41 menjadi 116 butir bergambar; per tingkat cilik 64, tumbuh 108,
  pintar 116 (`test-prd63b-g3`, mutasi exit 1). `getAgeLetters` kini menyaring panjang kata (5, 7, semua).
  7 butir lama tanpa gambar atau bergambar ganda dibuang; ULAT (tanpa berkas gambar) diganti UNTA.
  Browser: 130 ronde tingkat pintar, 30 ronde cilik dan tumbuh, 0 gambar rusak.
- **D2 selesai.** `DuniaMastery.startLevel(domain, pilihan)`: setelah 10 jawaban, tingkat awal mengikuti penguasaan,
  paling jauh satu langkah dari pilihan anak (`test-prd63d-mastery-start`, mutasi exit 1). Batas: belum ada bukti
  browser khusus; `qa-prd63a-feel` (G3, G7, G8 dimainkan) tetap 9 lulus.
- **Temuan dari foto, diperbaiki:** di tablet 1000x657 kotak gambar G7 diperas dari 300 px ke 132 px dan memotong
  gambar 190 px atas dan bawah (30 px tiap sisi); bilah atas game dibatasi 640 px dan menempel kiri. Sesudah:
  gambar utuh, bilah 1000 px. Kalimat G3 "nama hewannya" menjadi "nama gambarnya" (isi kini bukan hanya hewan).
- **E6 dibuat.** 53 gate browser di `tools/ci-verify.sh` lewat `run()`; `CI_SHARD=k/3` menjalankan setiap gate
  ketiga. Workflow: tiga job `verify` sejajar, `deploy` menunggu ketiganya. `test-ci-shards`: 18 + 18 + 17 = 53,
  tidak ada yang hilang atau ganda; mutasi (satu gate melewati `run()`) exit 1. Belum terbukti: lama run di CI
  sesudah dipecah (diukur pada run pertama).
- **63F museum potret.** Di 390x844 kartu koleksi kanan tertutup kolom tombol bulat dan cip "0 / 36" keluar layar.
  Hukum F6 di `qa-g18-floaters`: merah di halaman lama (3 dari 36 kartu tertutup, bilah atas 392 dari 390 px), hijau
  sekarang (0 kartu, 382 px). Sisa: judul "Museum Kereta Ambarawa" tidak tampil di bilah 390 px (tempatnya habis);
  nama stasiun ada tepat di bawahnya.
- **B6 diukur lalu dikerjakan satu.** Pengirim `reward` yang nyata: hub (lencana pencapaian), `obstacle-engine.js`
  (stiker dan lencana kereta), Timmy Kapal, Mojo, Lokomotif, Balapan Kereta. Tambahan: Kosakata memberi satu lencana
  per topik yang semua levelnya berbintang (sumber `kosakata`). Hukum K7 di `qa-prd60-kosakata`: 0 lencana sebelum,
  1 sesudah level terakhir topik, lulus kedua tidak menambah. Game lain belum ditambah.
- **E2 selesai.** `qa-hidden-timers-all`: 35 halaman dari `readdirSync`, kerja DOM dari `setInterval`/`setTimeout`
  saat tab tersembunyi dihitung 3 detik. Merah: 6 halaman di atas 30 unit, semuanya dari `page-mute.js` (sampai 540
  unit di Selamatkan Kereta). Sesudah timer itu berhenti saat tersembunyi: 0 dari 35. Daftar ratchet kosong.
  Batas: rAF tidak dihitung (browser asli menghentikannya sendiri; `hidden` paksaan tidak).
- **E6 terukur sebagian.** Run `794f04da`: tiga pecahan jalan sejajar; pecahan 2 selesai dalam 10 menit 23 detik dan
  gagal sah di `qa-game-a11y` (Kosakata belum punya entri ratchet; 3 teks kontras rendah). Diperbaiki: lightness
  per rona topik, 0 teks kontras rendah, entri ditambahkan.
- **58A-2 A2 selesai.** `diffRow()` di `game.js`: paruh atas satu tingkat main 2 ronde lebih (mudah: 4 pilihan).
  `test-prd58a-levels` 5 hukum, mutasi exit 1. Browser: G3 level 1 = 6 ronde dan 3 pilihan, level 7 = 8 dan 4;
  G8 6 lawan 8; G7 level 7 = 8 (level 1 tidak terbaca dalam 0,9 detik, belum diperiksa kenapa). A4 (ronde tanpa suara
  untuk G3 dan G8) belum.
- **58A-2 A4 selesai.** `games/hub/round-kinds.js`: slot ketiga tanpa suara. G8 "huruf hilang" (kata lengkap kecuali
  satu huruf, 4 ubin, satu ketuk selesai lewat jalur biasa); G3 mudah "huruf akhir". `test-prd58a-kinds` (mutasi 8
  gagal). Browser 390x844: G8 ronde 3 `RU_A`, ketuk S, bintang 4 ke 6, ronde 4 normal; G3 ronde 3 `KUCIN_`, pilihan
  P G X. Tombol hapus disembunyikan dan gelembung berganti teks pada ronde huruf hilang. Batas: G3 sedang dan sulit
  tetap dua ragam (normal, pasangan); keterampilan "huruf akhir" dicatat di bawah label `awal`.
- Garis progres dan titik ronde G3, G4, G7, G8 di tablet 1000 px: dari 220 px di kiri tengah menjadi 0.
- **63F judul museum.** Di 390 px judul hanya dapat 9 px dari 198; kini baris sendiri di bawah tombol (374 px, bilah 82 px). Hukum F7 di `qa-g18-floaters`, merah lalu hijau.
- **B2 selesai.** `games/data/sd-cards-l23.js`: 48 kartu level 2 dan 24 kartu level 3 (8 dan 4 per dunia), total 144.
  Gerbang di `SDSession.build`: level N terbuka sesudah 75 % kartu level N-1 dunia itu benar, paling banyak 8 (8 dari
  12, lalu 6 dari 8). `test-prd63b-stinky` (mutasi exit 1) dan `sd-validate-cards` lulus. Diperiksa tangan: 72 cerita,
  soal dan jawaban dibaca satu per satu. Dua temuan sendiri: jawaban benar ada di tempat pertama pada 17 dari 22
  kartu pilihan level 2 (mesin tidak mengacak), kini digeser tetap menurut id (10, 6, 6); `qa-sd-play` terpaku ke
  `localhost:8081` sehingga tidak pernah menguji tree ini, kini memakai `QA_BASE`. Gate itu lalu menemukan 15 cacat
  tata letak di 390x844 (jawaban keempat di bawah tombol); perbaikan: gambar panggung menyusut lebih dulu saat tegak
  (31 % ke 18 %), dan dua kartu seret dipangkas ke 3 pilihan. Batas: kartu baru tanpa suara; peta dunia tetap
  menghitung 12 kartu level 1; `qa-sd-play` terlalu lama untuk CI (144 kartu x 2 ukuran).
- **E6 terukur.** Run `ac2c5fe5`: pecahan 0 = 21 menit 53 detik, pecahan 2 = 21 menit 44 detik, keduanya lulus;
  pecahan 1 gagal di menit ke-12 pada ratchet `instruction-baseline.json` (Kosakata belum terdaftar, kini 0).
  Target di bawah 25 menit tercapai pada 2 pecahan dari 1 run; belum 3 run.
- **D2 terbukti di browser.** Anak baru (0 jawaban): G3 level 1 = `easy`, 6 ronde, 3 pilihan. Sesudah 30 jawaban
  benar di domain bahasa (tingkat 4): `startLevel('bahasa','easy')` = `medium`; G3, G7, G8 level 1 = 10 ronde, G3 4
  pilihan; 0 galat halaman.
- **B6 English Adventure.** Level 1 dan setiap level kelipatan 5 yang berbintang memberi satu lencana (sumber
  `english`); buku menolak ulangan. Hukum L2b di `qa-prd60-english`: merah 4 (0 lencana), hijau 56 dari 56.
  Halaman belajar yang masih tanpa hadiah: `bengkel-balok`.
- **E5 ditinjau.** 196 gate "belum ditinjau" diganti fakta terukur: 26 statis dijalankan (23 lulus, 3 gagal), 17 yang
  lulus di bawah 3 detik masuk CI (104 ke 121 gate di CI, yatim 203 ke 186). 170 gate browser dibaca, tidak
  dijalankan: 90 terpaku ke `localhost:8081` (port proyek lain) sehingga tidak bisa menguji tree ini. Tiga yang
  gagal: `qa-asset-index` (1 berkas `face-chip.webp` di luar indeks, dipakai lewat path), `qa-train-sprites`
  (butuh artefak build), `qa-g27-pics` (92 gambar di bawah 128 px, hutang gambar lama).
- **Kosakata: contoh kalimat lengkap.** 22 kata tanpa contoh (tidak muncul di korpus) diberi contoh tulisan tangan di `tools/build-english-vocab.mjs` (`EXTRA`); 649 dari 649 kini punya contoh dua bahasa yang memuat katanya. Hukum baru di `test-english-vocab` (9 cek, mutasi 4/4); data lama gagal 22.
- **Bot monyet atas ronde baru.** `qa-prd58g-monkey` G3, G7, G8 (mudah dan sulit, 390x844): 16 dari 17 lulus, 0 galat, 0 macet. Satu gagal: G8 sulit tidak selesai dalam 240 detik; dengan batas 600 detik selesai di 260 detik (378 ketukan). Itu batas bot (G8 hanya menerima huruf benar per posisi), bukan macet. Bot belum masuk CI.
- **E6 run ketiga.** Run `f1835c37` (v65.63): tiga pecahan lulus, 22 menit 12 detik, 23 menit 1 detik, 31 menit 8 detik; deploy sukses. Satu pecahan di atas 25 menit, jadi matriks naik ke 4 pecahan (14 + 14 + 13 + 13 gate; `test-ci-shards` merah dulu). Waktu 4 pecahan belum terukur.
- **B5 bos (v66.0d).** Level 10 dan 20 Mario Pokémon kini punya bos di depan bendera: goomba 2,4 kali (155 px), warna
  lebih hangat (tanpa ungu), 3 nyawa, berjalan di arenanya sendiri 4 petak di depan bendera. Injak atau petir
  mengurangi 1 nyawa; sesudahnya bos berkedip 45 bingkai dan tidak bisa kena, lalu sedikit lebih cepat. Bendera redup
  dan tertutup selama bos hidup ("KALAHKAN BOS DULU!", anak terdorong mundur); nyawa terakhir membuka bendera ("BOS
  KALAH! BENDERA TERBUKA", +1000). Data level tidak berubah (`test-prd63b-mario` (e) tetap hijau). Gate
  `qa-prd63b-mario-boss` (CI): merah di v66.0c 1 dari 5 (B5a, B5b, B5c, B5d gagal: tidak ada bos, bendera menang),
  hijau 5 dari 5. Dilihat di 1000x657 dan 390x844. Regresi: `qa-prd63b-smoke` 3/0, `qa-prd37-juice` 17/0,
  `qa-mario-parallax`, `qa-answer-marks` 48/48, `qa-prd08c-bus` 42/0.
- **63F G18 "stall 1" di 844x390 (v66.0e).** Direproduksi 3 dari 3 run bot monyet: 0 ketukan. Sebabnya bukan macet:
  grid koleksi dikunci 2 kolom selebar 440 px dan kartu trivia selebar penuh di atas judul seksi, jadi kartu pertama
  mulai di y 318 dari 390 dan tidak ada kartu yang tengahnya di layar. Perbaikan (`style.css` `.g18-grid`,
  `.g18-trivia`, gaya inline grid dipindah ke kelas): di layar landscape pendek (tinggi <= 480 px) grid 4 kolom,
  128 px kanan dikosongkan untuk kolom tombol bulat, trivia (2 kolom) pindah ke akhir galeri. Hukum F8 di
  `qa-g18-floaters` (CI): merah di v66.0d 0 kartu, hijau 4 kartu di 844x390 dan 390x844. Bot monyet G18 844x390
  mudah dan sulit: 102 dan 95 ketukan, stall 0. Regresi: `qa-g18-floaters` 16/0, `qa-museum-drive`, `qa-game-a11y`
  3/0. Temuan samping: kartu trivia dulu cocok dengan penanda judul seksi (`gridColumn === '1/-1'` dan `color`) di
  `g18MakeSectionsCollapsible`; dengan kelas itu ia tidak lagi terbaca sebagai judul. `qa-museum-art` (yatim, di
  luar CI) gagal 4 sama di v66.0d dan sesudahnya: harapan 33 kartu bergambar asli sudah basi (kini 60).
- **E1 terbukti live (2026-12-16, token v66.0-20261215f).** `plan.html`, `planb.html`, `planb-3d.html`,
  `planb-true3d.html`, `plan-pokemon-parallax.html`, `pokemon-3d.html`, `svg-asset-engine.html` dan `proposals/`
  menjawab 404; `plb.html` dan `secondbrain.html` tetap 200. Merahnya tercatat di atas (200 di live sebelum prune).
- **E6 merah lagi, lalu dibagi menurut waktu (v66.0g).** Tiga run terakhir (e3940d6a, 0b24eddd, b502b30e): pecahan 0
  40,5 / 42,2 / 39,2 menit, pecahan 1 sekitar 22 menit. Pembagian "setiap gate keempat" tidak melihat lama gate.
  Langkah 1 (2f3439c8): `run()` mencatat detik per gate (`CI_TIMES`), workflow mengirimnya sebagai satu notice per
  pecahan (terbaca lewat API publik). Langkah 2: `tools/ci-shard-plan.mjs` membagi gate menurut detik terukur
  (`tools/ci-gate-seconds.json`, gate terlama dulu ke pecahan teringan) dan pecahannya naik dari 4 ke 6 (5.446 s terukur + 162 s statis per pecahan tidak muat 25 menit di 4); `test-ci-shards` hukum 4 kini menuntut
  selisih pecahan <= gate terlama dan >= 80 % gate terukur (merah tanpa data: 0 dari 88; hijau 72 dari 88 dari run 49684601769, prediksi 990-996 s per pecahan).
- **E6 terukur sesudah v66.0g (run 49696870689, 3fa7abec).** Enam pecahan: 20,7 / 20,9 / 19,4 / 27,6 / 22,6 /
  21,1 menit, deploy sukses (dulu 39-42). Pecahan 3 di atas 25 menit: 16 gate yang belum terukur dihitung median 32 s,
  padahal lebih lama. Run ini mengukur 88 dari 88; v66.0h membagi ulang (prediksi 1.112-1.116 s gate per pecahan).
  Sesudah menambah gate baru: `node tools/ci-gate-seconds-update.mjs <run id>` dari run hijau berikutnya.
- **E6 hijau (v66.0h, run 49703060098, 7fa73623).** Enam pecahan 21,4 / 21,6 / 21,7 / 22,1 / 23,0 / 23,2 menit,
  semua di bawah 25; deploy sukses, token live v66.0-20261215h. Dua run sebelumnya (v66.0g 27,6 menit terlama,
  v66.0f 39,2) merah untuk hukum ini.
- **E6 v66.12: 12 pecahan, gate statis sekali.** Owner 2026-12-19: "CI nya help agar cepet live". Run 0c9607b6 (v66.11)
  menunjukkan enam pecahan masing-masing sekitar 25 menit di langkah Gates, dan setiap pecahan mengulang blok statis
  (sekitar 5 menit).
  - Kini blok statis hanya berjalan di pecahan 0. Lokal, tanpa `CI_SHARD`, blok itu tetap berjalan.
  - Matriks naik ke 12 pecahan. `ci-shard-plan.mjs` membebani pecahan 0 dengan `static-block` (307 s) dan
    `soal-engine-step` sebelum membagi gate browser.
  - Prediksi: 677-713 s gate per pecahan, yaitu sekitar 12 menit (dulu sekitar 25). Gate terpanjang,
    `qa-landscape-choices` (713 s), sendirian di satu pecahan.
  - `ci-gate-seconds-update.mjs` kini menyimpan `static-block` (nilai terbesar, karena pecahan lain melapor 0 s).
  - `test-ci-shards`: 5/5 hijau.
- **`qa-museum-art` diperbaiki dan masuk CI (v66.0g).** Hitungan beku 36/33/3 diganti invarian: setiap kartu punya
  gambar atau SVG, semua gambar termuat dan menghadap kanan, kartu membuka detail bergambar (`#g18-modal` atau
  `#g18-light-modal`). Hijau: 60 kartu, 60 gambar, modal `001.webp`. Merah pada mutasi (satu gambar ke berkas yang
  tidak ada): "unmirrored art imgs", exit 1.
- **K13 1280x800 "size handle sticks out" (CI v66.0b) tidak bisa direproduksi.** 32 run lokal di 4 ukuran, termasuk
  wajah di kolom paling kanan, dengan perekam setiap posisi pegangan: semua di dalam kertas. Temuan samping: pegangan
  diukur selagi `hidden` (lebar 0, tebakan 230x62; nyata 290x60, di 390x844 258x112), tetapi pembaruan kedua terjadi
  di tugas yang sama sebelum digambar. Kode tidak diubah tanpa bukti merah; gate tetap di CI.
- **63C segi lima (v66.0g).** Batas "segi lima tidak ada" ditutup: pustaka tidak punya gambarnya, jadi kartu kuis
  Kereta menggambarnya sendiri (`kereta-quiz.js` `shapeSvg`, segi lima beraturan). 9 soal baru di akhir
  `soal-pack-kelas1-mat.js` (3 "Bangun apa ini?", 3 sisi, 3 sudut; id lama tidak bergeser). Temuan: `shapeSvg`
  menggambar nama bentuk yang tidak dikenal sebagai persegi panjang. Hukum baru 1b di `test-prd58c-math`: setiap
  bentuk yang digambar punya gambar sendiri. Merah dengan soal baru dan drawer lama ("segi lima is drawn the same as
  persegi-panjang"), hijau sesudahnya. Dilihat di 390x844 dan 844x390.
- **63C emosi: kaget memakai wajah terkejut (v66.0h).** 3 skenario "kaget" (balon meletus, pintu berdebum, ledakan)
  dulu dilewati karena tidak ada wajah bernama kaget; kaget dan terkejut satu arti, jadi `SAME_FACE` memberi kaget
  gambar `emo/005`. Item ditambah di akhir (id lama tetap), dan grup NEAR menjauhkan terkejut serta takut dari soal
  kaget. Hukum L3 `test-prd58c-curriculum` kini juga menuntut setiap pilihan punya wajah sendiri: merah pada mutasi
  (kaget dikeluarkan dari NEAR: "k1-emosi-204 two choices show the same face"), hijau 37 dari 48 skenario (dulu 34).
  Sisa: bangga dan cinta (11 skenario) tetap dilewati, pustaka tidak punya wajahnya.
- **`qa-game-a11y` di CI 2f3439c8: `selamatkan-kereta` kontras rendah 1 (baseline 0)**, sesudah ukur ulang juga.
  Kali kelima di CI (v64.56, v64.64, v64.66), lokal tetap 0: 4 run biasa dan 3 run dengan CPU 6x lebih lambat. Baris
  FAIL kini menyebut teks dan rasionya (anotasi CI hanya membawa baris itu), supaya kegagalan berikutnya bisa dilacak.
- Sisa PRD-63 yang tidak bisa ditutup dari sini: audit gambar G-02, B-03, G-04, G-05, G-06, E-01 butuh gambar baru
  (batas, lihat 63F).

**v66.0i (2026-12-16), pemilik: "Improve tampilannya agar smooth, lebih detail dan lebih bagus"** (kartu soal Kereta):
- Gambar soal duduk di sumur kertas (bayangan ke dalam dari atas). Bentuk (persegi, segitiga, segi lima, ...) kini tanah
  liat bercahaya dari kiri atas dengan bayangan di lantai, garis tepinya tergambar sekali saat kartu muncul. Koin dan
  uang kertas kini logam timbul: tengah terang (angka tetap kontras), tepi gelap, cincin dalam, kilap; uang kertas
  berbingkai dalam. Gambar tunggal (satu bentuk atau benda) minimal 80 px, dulu sekitar 40 px.
- Pilihan masuk bergiliran (50 ms), tekan = pelat turun 3 px (tanpa angkat saat hover), warna benar/salah memudar
  masuk sebagai lapisan (dulu melompat), benar diberi cincin emas dan cahaya hijau. Gerak dikurangi: tanpa semua itu.
- Hukum di `qa-prd63c-kelas1.mjs`: sumur, tanah liat (isi gradien), koin logam (radialGradient), gambar tunggal >= 80
  px, pilihan bertransisi `transform` dan punya lapisan status. Merah di v66.0h ("uang flat: well,metal,eased,layer"),
  hijau sesudahnya pada 390x844 dan 1000x657. `test-prd58c-math` hukum 1b (tiap bentuk SVG unik) tetap hijau.
