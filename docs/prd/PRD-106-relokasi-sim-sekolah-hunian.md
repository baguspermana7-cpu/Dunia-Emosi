# PRD-106: Tiga sub-aplikasi Relokasi UAE -- jalan SIM, sekolah anak, dan tempat tinggal

Induk: `PRD-59-orang-tua-abudhabi.md`, `PRD-59B-persiapan-sim.md`, `PRD-79-progress-uae-tersimpan.md`, `PRD-80-tiket-bento-relokasi.md`.

## 0. Permintaan pemilik (verbatim)

"Utk yg sim dive deep carikan dan urutan proses dari cari school drive apa yg harus saya siapkan dan golden chance itu sendiri dll sampai dapat sim. Harus lengkap school drive juga cari email dan kontak person. Taruh di apps relocation uae. Dan ada 3 sub apps lagi yaitu kasih detail komparasi 5 sekolah anak ada comparison side by side dan harga ada kontak dan saat di klik ada detail syarat2 dan ada checklist dll ... dan harus accurate, terus juga ada research daerah komparasi 6-8 daerah utk saya cari apartment atau flat atau rumah. Budget max 100000/year tapi klw bisa 70ribu aja. Ada 2 opsi saat ada keluarga butuh 2BR dan saat sendiri furnished studio or 1BR ada detail komparasi. Pastikan comparisonnya itu bagus dan side by side ada tooltip utk detail dll."

Lanjutan: "Pastikan match jangan kamu cari apartment jauh dari sekolah yg direkomendasikan atau daerah apartment dll. Sehingga saat dipilih itu ada cost total gabungan sekolah dan residential dll."

## 0A. Yang dibangun (v66.30, menggantikan bagian di bawah yang bertentangan)

Rancangan awal di bawah ditulis sebelum riset selesai. Keputusan implementasi:

1. **Tiga halaman, bukan empat.** Rencana gabungan ada di halaman Tempat Tinggal (`#plan`), bukan di
   `rencana-gabungan-uae.html`. Halaman Sekolah Anak punya tombol "Hitung total dengan tempat tinggal". Pilihan anak,
   sekolah, daerah, dan mode disimpan bersama, jadi pilihan di satu halaman terbawa ke halaman lain.
2. **Tab bawah tetap 6.**
   - `uae-nav.js` punya peta `SUB`: Jalan SIM menyalakan tab "Tes SIM"; Sekolah Anak dan Tempat Tinggal menyalakan
     "Beranda".
   - Tab Beranda selalu kembali ke hub.
   - Tidak ada `data-nav-as`.
3. **Satu kunci simpan:** `dunia-uae-reloc-v1`, yang menggantikan `dunia-uae-simpath-v1`. Isinya: langkah dan dokumen
   SIM, jalur, sekolah mengemudi, anak dan kelasnya, centang dokumen per sekolah, mode keluarga atau sendiri, daerah,
   sekolah, sewa sendiri per daerah, bus, agen, dan kurs.
4. **Warna.**
   - Sekolah: emas `#8A7300` (deep `#6B5800`). Rona ~50°, sedikitnya 30° dari merah Dilarang (PRD-67 F2); amber
     `#A35F00` di rancangan awal gagal F2.
   - Hunian: hijau zaitun `#4D7C0F` (deep `#3A5E0B`).
   - Jalan SIM memakai hijau SIM.
   - `#1B4F72` (biru tua) dibuang karena navy dilarang pemilik.
5. **Data.**
   - Satu modul `games/uae/reloc-data.js` (`window.UAEReloc`), dibangkitkan dari berkas riset.
   - Setiap angka membawa URL sumber dan tanggal baca (2026-12-26), atau `est: true` (tampil "Perkiraan").
   - Helper bersama: `games/uae/reloc-ui.js` (`window.RX`), berisi format AED/IDR, tooltip ketuk, `plan()`, dan
     `pairs()`.
   - Skrip per halaman: `reloc-sim.js`, `reloc-school.js`, `reloc-home.js`.
   - Gaya: `reloc.css`.
6. **Aturan cocok.**
   - Hanya pasangan daerah–sekolah dengan waktu tempuh 20 menit atau kurang yang ditawarkan, diurutkan dari total
     tahunan termurah. Waktu tempuh diukur OSRM tanpa macet.
   - Pasangan di luar batas yang tetap dipilih memunculkan peringatan merah.
   - 20 pasangan lolos. Contoh: MBZ + Cambridge High 8 menit; Khalifa City + Yasmina 7 menit; Al Nahyan + Pearl
     3 menit.
7. **Rumus.**
   - Tahunan = sewa + municipality 5% (minimum AED 450) + listrik/air (nilai tengah, perkiraan) + internet AED 287 × 12
     + uang sekolah per anak + bus per anak (AED 5.000, angka grup Aldar, perkiraan).
   - Awal = jaminan 5% (kosong) atau 10% (berperabot) + agen 5% (opsional, perkiraan) + Tawtheeq AED 50 + deposit ADDC
     AED 1.000.
   - Biaya pendaftaran sekolah 5% hanya dicatat, tidak dijumlahkan, karena dipotong dari uang sekolah term pertama.
   - Koreksi: municipality untuk penyewa ekspat adalah 5%, bukan 3% (Property Finder 2026, Bayut Tawtheeq).
8. **Gate.** Satu berkas `tools/qa-prd106-reloc.mjs` (R1–R6) menggantikan rencana 12 gate `qa-prd106-*`. Gate ini masuk
   `ci-verify.sh` dan matriks responsif.
9. **Kebenaran yang belum pasti, ditampilkan apa adanya.**
   - Kelayakan Golden Chance untuk SIM Indonesia belum terverifikasi. TAMM memutuskannya saat traffic file dibuka.
   - Harga EDC berasal dari arsip situs Okt 2025, karena situs EDC hanya bisa dibuka dari UAE.
   - Harga bus per rute dan jam sekolah tidak dipublikasikan. Diskon saudara hanya dipublikasikan GEMS World.
   - Sekolah Indonesia di UAE belum terkonfirmasi.

## 0B. Putaran 2 (v66.31, 2026-12-26)

1. **Aturan usia selesai.** Keputusan federal (WAM, 17 Des 2025): batas usia KG dan Grade 1 adalah 31 Desember tahun
   masuk, mulai 2026-27, untuk semua sekolah yang mulai Agustus/September. Ini menggantikan 31 Agustus di kebijakan
   ADEK v1.2 (Sept 2025). Halaman menampilkan tahun lahir untuk 2026-27 dan 2027-28. `ageRule.verified = true`.
2. **Biaya 2027-28.**
   - Yasmina, Yas American, dan Pearl sudah menerbitkan tab 2027-28. Angkanya sama persis dengan 2026-27 (tab diklik
     di peramban headless).
   - Cambridge High dan GEMS World belum menerbitkan biaya 2027-28.
   - Halaman Sekolah Anak punya baris "Biaya 2027-28". Rencana menyebut status sekolah yang dipilih dan cara tagih bila
     masuk di tengah tahun (per term yang tersisa).
   - Sekolah Aldar menagih 40% / 30% / 30% per term, walau kebijakan ADEK menulis cicilan sama besar. Halaman memakai
     angka tagihan sekolah.
3. **Diskon saudara.** GEMS World: anak ke-3 mendapat potongan 10% uang sekolah (halaman biaya sekolah). Potongan masuk
   ke rencana (baris negatif `sib`) dan ke total perbandingan. Sekolah lain tidak mempublikasikan diskon, jadi tidak
   ada potongan.
4. **Ketahanan.** Data tersimpan yang rusak dibersihkan per bagian di `RX.load()`: id tidak dikenal, daftar anak
   kosong atau berisi sampah, kurs di luar 1.000–20.000, dan sewa sendiri di luar 10.000–1.000.000. Sebelumnya Jalan
   SIM crash (TypeError `packs`) dan Sekolah Anak menampilkan AED 0.
5. **Ekspor mandiri.** `export-relocation.py` kini menyalin `dunia-palette.css`. `qa-relocation-export` memeriksa font
   yang benar-benar dipakai body dan heading (Nunito), bukan daftar tetap yang masih menyebut "Fredoka One".
6. **Gate.** `qa-prd106-reloc` ditambah:
   - R7: data tersimpan rusak.
   - R8: aturan usia dan tahun biaya.
   - R9: input nyata (sewa sendiri, kurs, agen, bus, mode sendiri, bahasa Inggris).
   - R10: diskon saudara.

   Setiap tambahan terbukti merah lebih dulu, pada kode lama atau lewat mutasi.
7. **Golden Chance tetap.** Sumber resmi (YDA, TAMM) menyatakan kelayakan diputuskan sistem saat traffic file dibuka.
   Daftar negara dari situs komersial saling bertentangan, jadi tidak dipakai.

## 0C. Putaran 3 (v66.32, 2026-12-27)

1. **Tooltip panjang terbaca di layar kecil.** `.u-tipbox` menempel ke bawah layar tanpa batas tinggi. Tooltip
   "Aturan usia masuk" setinggi 786 px pada layar 320x640, jadi judulnya hilang 215 px di atas layar dan tidak bisa
   digulir. Hal yang sama terjadi pada landscape 844x390. Sekarang `max-height` mengikuti tinggi layar dikurangi jarak
   tepi dan tab bar, dan isinya bergulir di dalam kotak. Perbaikan di `uae.css`, berlaku untuk semua halaman UAE.
2. **Halaman Sekolah Anak berbahasa Indonesia.** 216 teks riset (langkah pendaftaran, checklist dokumen,
   syarat, biaya lain, cara bayar, kalender, EAL/SEN, pertanyaan terbuka, dua tooltip putaran 2) masih berbahasa
   Inggris dan ditandai `lang="en"`. Sekarang diterjemahkan lewat peta `id_map.py` di generator data. Angka memakai
   pemisah ribuan titik. Email, telepon, URL, dan nama resmi tidak diubah. Generator gagal bila ada kunci peta yang
   tidak lagi cocok dengan sumber, jadi perubahan teks sumber tidak bisa diam-diam kembali ke bahasa Inggris. Yang
   tetap seperti di situs sekolah (dengan `lang="en"`) hanya nama kurikulum dan alamat.
3. **Gate.** `qa-prd106-reloc` ditambah:
   - R11: semua tooltip (105) menampilkan judul dan tombol Tutup di dalam layar pada 320x640 dan 844x390.
   - R12: tidak ada kalimat Inggris di teks halaman, tooltip, atau lima lembar detail sekolah.

   Keduanya merah pada kode lama: R11 dua halaman gagal, R12 17 temuan tooltip. R12 versi pertama melewatkan lembar
   detail karena mengecualikan `lang="en"`; pengecualian itu kini hanya berlaku untuk kurikulum dan alamat.
4. **Riset yang tidak mengubah aplikasi.**
   - Sekolah Indonesia di Abu Dhabi: tidak ditemukan di Wikipedia (13 sekolah, tanpa UEA) maupun di hasil pencarian
     yang bisa dibuka. Klaim "SIAD" dari ringkasan pencarian tidak punya sumber. Tetap: tanyakan KBRI.
   - Bahasa Arab dan Pendidikan Islam: laporan inspeksi ADEK Yasmina dan Yas American menilai kedua pelajaran itu.
     Dokumen aturan wajib dan pengecualiannya tidak bisa dibuka (ADEK 302, u.ae 404). Teks checklist menyebut ini.
   - Navigasi keyboard (urutan Tab lengkap, cincin fokus di semua kontrol), lembar detail (`<dialog>` modal), dan
     layar 320/360 px tanpa geser samping sudah benar; tidak diubah.

## 0D. Putaran 4 (v66.33, 2026-12-29)

Riset ulang item terbuka dari semua sumber yang bisa dibaca: situs resmi (ADEK, KBRI lewat headless browser,
Abu Dhabi Mobility, SIR), arsip web, mesin pencari semantik Exa, blog WNI, transkrip YouTube WNI di Abu Dhabi, dan
media (The National, Khaleej Times, Emarat Al Youm, detikEdu). Item yang dibaca putaran ini membawa `asOf: 2026-12-29`,
jadi tooltip-nya menulis tanggal baca yang benar.

1. **Golden Chance untuk SIM Indonesia.** Sebelumnya "belum terverifikasi". Sekarang "kemungkinan besar boleh",
   tetap ditandai Perkiraan dan tetap diputuskan TAMM. Buktinya:
   - seorang WNI menulis SIM A Indonesia diproses lewat Golden Chance di Abu Dhabi (birumuda.home.blog, 2019);
   - panduan drivinginstructor.ae (Mar 2026) menulis semua SIM asing yang masih berlaku boleh ikut.
   Item baru: SIM Indonesia tidak bisa ditukar langsung (Abu Dhabi Mobility: tukar langsung hanya GCC dan negara
   tertentu; daftar RTA 24 Nov 2026 tidak memuat Indonesia).
2. **Peringatan "6 jam".** Halaman kursus Golden Chance YDA menampilkan langkah "External Road Training, minimal
   6 jam". Kalimatnya sama dengan halaman Beginner dan Expert, dan langkah simulatornya menulis tiga sesi padahal
   paketnya dua, jadi kemungkinan besar salinan templat. FAQ YDA (dibaca live) menulis teori + 2 simulator lalu tes
   jalan. Panduan Wathim (Agu 2026) menyebutnya wajib. Aplikasi mempertahankan "tidak ada praktik wajib" (sumber FAQ)
   dan menambah peringatan agar ditanyakan tertulis sebelum membayar.
3. **Surat Keterangan SIM KBRI.** Sumber diganti ke halaman resmi kemlu.go.id/abudhabi, berisi jam layanan,
   telepon, dan email. Tarif AED 75 dari daftar KJRI Dubai; halaman KBRI tidak menulis tarif, dan PDF-nya 0 KB.
   Pengalaman WNI 2019: polisi hanya menerima terjemahan KBRI.
4. **Bahasa Arab dan Pendidikan Islam.** Dijawab dari dokumen resmi:
   - Kebijakan Kurikulum ADEK v1.2, pasal 7.2-7.4: wajib di semua sekolah, pengecualian tidak diizinkan.
   - Kebijakan Mata Pelajaran MoE di KG (Juli 2025):
     - Bahasa Arab B: 200 menit per minggu, naik ke 300 menit mulai 2027-28.
     - Pendidikan Islam untuk Muslim non-Arab: 90 menit per minggu, dalam bahasa pengantar.
     - Pre-KG: Pendidikan Islam tidak wajib.
   Pertanyaan ini keluar dari daftar "belum terjawab".
5. **Bus sekolah.** Langkah "Urus bus" memuat aturan Kebijakan Transportasi ADEK:
   - perjalanan paling lama 60 menit;
   - anak di bawah 11 tahun harus diterima orang dewasa di titik turun;
   - pulang-pergi tanpa bus sekolah hanya untuk Cycle 3;
   - kakak 15 tahun ke atas boleh menjemput dengan surat izin;
   - harga diusulkan operator berdasarkan kerangka ITC lalu disetujui ADEK.
   The National (Agu 2026) menyebut rentang umum di UAE AED 3.000-10.000 per tahun. Harga per zona tetap tidak
   diterbitkan sekolah mana pun (juga tidak di PDF kebijakan transportasi CHS 2026-27).
6. **Sekolah Indonesia.** Sekolah Indonesia belum ada di UEA: KBRI Abu Dhabi dan PP Muhammadiyah baru menjajaki
   pendiriannya (16 Okt 2026). Rumor "SIAD" dihapus. Jalur resmi kurikulum Indonesia adalah Pembelajaran Jarak Jauh
   Sekolah Indonesia Riyadh:
   - TK A sampai kelas 12, berizin Kemdikbud sejak 2021;
   - murid dari Dubai dan Abu Dhabi;
   - formulir meminta NIK, KK, NISN, akta, dan ijazah;
   - kontak resmi tercantum.
   Belum terverifikasi: biaya PJJ, dan apakah ADEK menerima PJJ sebagai pengganti sekolah.
7. **Dua bug lama ditemukan gate baru.**
   - Tooltip dengan sumber kosong menampilkan link bernama "null": `String(null)` lolos `filter(Boolean)`.
   - Tooltip "Waktu tempuh" dan "Sekolah dekat" memakai teks deskripsi OSRM sebagai href.
   Perbaikan: `srcs()` di `reloc-school.js`; `pairsSrc` sekarang `https://project-osrm.org/` dan deskripsinya pindah
   ke `pairsNote`. Daftar "Sekolah lain" kini punya tooltip sumber.
8. **Gate.**
   - R13: setiap link sumber tooltip adalah http(s); setiap "Sekolah lain" punya tooltip sumber; tooltip Arab
     menulis "Dicek 2026-12-29".
   - R14: data riset putaran 4 ada beserta sumber dan tanggalnya.
   Keduanya merah pada kode lama (9 gagal: R14 tujuh, R13 dua halaman), lalu 101/0. Mutasi yang menghapus `asOf`
   membuat cek tanggal gagal lagi.

## 1. Tujuan dan batas

### 1.1 Tujuan
Tiga sub-aplikasi baru di hub Relokasi UAE (`games/relokasi-uae.html`), ditambah mesin rencana gabungan:

1. **Jalan ke SIM Abu Dhabi** (`games/jalan-sim-abudhabi.html`): urutan langkah dari memilih sekolah mengemudi sampai SIM di tangan. Golden Chance dijelaskan (kelayakan pemegang SIM Indonesia, apa yang termasuk, jalur saat gagal). Daftar periksa dokumen dengan status. Direktori sekolah mengemudi dengan kontak (telepon, WhatsApp, email, alamat, tautan peta). Paket dan harga berdampingan. Total biaya. Menautkan ke (tidak menggandakan) aplikasi teori yang sudah ada (`ujian-sim-abudhabi.html`).
2. **Sekolah Anak** (`games/sekolah-anak-uae.html`): 5 sekolah berdampingan (kurikulum, peringkat ADEK, biaya per tingkat KG1..G6, biaya lain, transportasi, jarak ke daerah kandidat, kontak). Tooltip di setiap sel untuk detail/sumber. Klik sekolah -- lembar detail (syarat, dokumen, langkah pendaftaran, tenggat) dengan daftar periksa per sekolah yang tersimpan.
3. **Cari Tempat Tinggal** (`games/tempat-tinggal-uae.html`): 6-8 daerah berdampingan, tombol skenario Keluarga 2BR vs Sendiri studio/1BR berperabot, garis anggaran 70.000 / 100.000 AED/tahun, rentang sewa, chiller, komuter, sekolah terdekat, kelebihan/kekurangan, tooltip. Biaya pindah sekali (deposit, agen, Tawtheeq, deposit utilitas) dan bulanan (utilitas, chiller, internet, biaya kotapraja).
4. **Rencana gabungan** (mesin lintas-aplikasi, di `games/rencana-gabungan-uae.html`): pilih daerah + jenis hunian + sekolah + jumlah anak dengan tingkat -- total tahunan (sewa + SPP per anak + biaya sekolah lain + bus + utilitas + biaya kotapraja + internet) dan total pindah sekali, dalam AED dengan konversi IDR (kurs dapat diubah). Aturan pencocokan: pasangan daerah-sekolah menampilkan menit berkendara; pasangan di atas ambang (> 20 menit) ditandai; UI merekomendasikan pasangan yang cocok lebih dulu.

### 1.2 Batas (tidak dikerjakan)
- Tidak menggandakan aplikasi teori SIM yang sudah ada. "Jalan ke SIM" menautkan ke `ujian-sim-abudhabi.html` untuk latihan teori.
- Tidak mengganti mesin alur yang sudah ada (`uae-flow.js`). Sub-aplikasi baru memakai `UAEFlow` yang sama untuk langkah berstatus.
- Tidak menambah autentikasi atau sinkronisasi awan. Penyimpanan tetap di perangkat (localStorage), dengan cadangan/pulihkan seperti PRD-79.
- Tidak mencari apartemen spesifik (nama gedung, nomor unit). Hanya daerah dengan rentang harga.
- Tidak memvalidasi kelayakan visa atau mengajukan pendaftaran sekolah. Alat ini memetakan persyaratan, bukan mengajukan.

## 2. Arsitektur informasi dan navigasi

### 2.1 Hub
`games/relokasi-uae.html` sudah punya lima kartu menu (Dokumen, Visa, Koper, Dilarang, Tes SIM). Tiga kartu baru ditambahkan ke `<nav class="u-menu">`:

| Kartu | Tautan | Warna token |
|---|---|---|
| Jalan ke SIM | `jalan-sim-abudhabi.html` | `--rl-simpath: #1F8A44` (hijau SIM, varian lebih gelap) |
| Sekolah Anak | `sekolah-anak-uae.html` | `--rl-school: #0E7C7B` (teal gelap) |
| Tempat Tinggal | `tempat-tinggal-uae.html` | `--rl-home: #B45309` (amber gelap) |
| Rencana Gabungan | `rencana-gabungan-uae.html` | `--rl-plan: #1B4F72` (biru tua) |

Warna token ditambahkan ke `body.rl` di `rl.css` dan ke pemetaan `#menu-*` / `[data-mod="*"]` yang sudah ada. Tidak ada warna violet/navy/neon. Tidak ada outline putih.

### 2.2 Navigasi tab bawah
`games/uae/uae-nav.js` memakai larik `TOOLS`. Empat entri baru ditambahkan:

```
['jalan-sim-abudhabi.html', 'Jalan SIM', '<path .../>'],
['sekolah-anak-uae.html', 'Sekolah', '<path .../>'],
['tempat-tinggal-uae.html', 'Hunian', '<path .../>'],
['rencana-gabungan-uae.html', 'Gabungan', '<path .../>']
```

Larik `TOOLS` sekarang berisi 6 entri. Menambah keempat alat baru menjadi 10 tab, dan 10 tab tidak muat di 390 px dengan target >= 48 px. Rancangan yang dipakai: tab bawah hanya bertambah satu, "Rencana" (`rencana-gabungan-uae.html`), jadi 7 tab (7 x 48 = 336 px, muat di 390 px). Halaman Rencana memuat kartu ke Jalan SIM, Sekolah, dan Hunian. Tiga alat itu juga dibuka dari hub. Di halaman ketiga alat itu, tab "Rencana" bertanda `aria-current="page"` lewat atribut `data-nav-as="rencana"` di `<body>`. Alternatif (10 tab dengan tab bar digulir mendatar) ada di butir terbuka 2.

Larik `TOOLS` yang ditambah hanya satu entri:
```
['rencana-gabungan-uae.html', 'Rencana', '<path .../>']
```
Tiga halaman lain menandai tab "Rencana" sebagai `aria-current="page"` melalui atribut `data-nav-as="rencana"` di `<body>`.

### 2.3 Peta alur dan tracker
`games/uae/uae-tracker.js` menghitung progres dari semua alat. Tiga alat baru ditambahkan:
- Jalan SIM: progres dari `UAEFlow.progress(UAESimPath.steps, saved)`.
- Sekolah: hitungan daftar periksa per sekolah yang selesai.
- Hunian: tidak ada langkah berstatus; tidak masuk tracker langkah, tetapi pilihan daerah/hunian/sekolah di rencana gabungan terbaca untuk tampilan ringkasan.

### 2.4 Offline
Tiga halaman HTML baru + modul data JS baru ditambahkan ke larik `SHELL` di `sw.js` (satu entri per berkas, dipasang satu per satu seperti entri lain). `games/data/offline-manifest.json` tidak perlu diubah (itu untuk beranda anak, bukan alat orang tua).

## 3. UI/UX per sub-aplikasi

### 3.1 Jalan ke SIM Abu Dhabi (`games/jalan-sim-abudhabi.html`)

#### 3.1.1 Struktur halaman
```
body.rl
  header.u-top (Kembali ke relokasi-uae.html)
  main.u-wrap
    hero: "Jalan ke SIM Abu Dhabi"
    bagian Golden Chance (kotak penjelasan)
    bagian Langkah (daftar periksa berstatus, UAEFlow)
    bagian Sekolah mengemudi (direktori + tabel paket)
    bagian Total biaya
    tautan ke ujian-sim-abudhabi.html (latihan teori)
    cadangan/pulihkan
```

#### 3.1.2 Golden Chance
Kotak penjelasan (`<section class="u-panel">`) dengan empat blok: apa itu, syarat kelayakan, yang termasuk, jalur saat gagal.

PENTING: isi keempat blok TIDAK ditulis dari PRD ini. Pada saat PRD ditulis, `sim.json` dari agen riset belum ada, dan PRD-59B bagian 2.1 mencatat bahwa jalur penukaran SIM Indonesia di Abu Dhabi "ditentukan riset". Syarat seperti usia SIM, jumlah percobaan teori, dan jenis SIM yang diterima harus diambil dari `sim.json` dan dari halaman resmi TAMM / Polisi Abu Dhabi, bukan dari ingatan. Aturan isi:
- Setiap pernyataan satu baris, dengan `source` + `asOf`.
- Pernyataan yang tidak dinyatakan oleh sumber resmi diberi badge "Perkiraan" (`<span class="u-tag u-tag-est">perkiraan</span>`) beserta alasannya.
- Bila sumber resmi dan sumber sekunder bertentangan, tampilkan keduanya dan tandai "belum pasti" (pola PRD-59B bagian 2.2: jawaban yang salah lebih buruk daripada tidak ada).
- Blok "jalur saat gagal" memuat: berapa kali teori boleh diulang, biaya ulang, dan kapan kursus penuh diwajibkan, semuanya dari sumber.
- Bila Golden Chance tidak dapat dibuktikan dari sumber resmi, blok itu tetap tampil dengan label "Belum terverifikasi" dan tautan ke halaman TAMM, tidak dihapus dan tidak ditulis seolah pasti.

#### 3.1.3 Langkah (daftar periksa berstatus)
Memakai `UAEFlow` yang sama dengan `uae-docs-data.js`. Kerangka urutan (id indikatif; isi, bawaan, dan biaya diambil dari `sim.json`, bukan dari tabel ini):

| # | id | Langkah | Bawaan, biaya |
|---|---|---|---|
| 1 | choose-school | Pilih sekolah mengemudi (dari direktori di 3.1.4) | dari `sim.json` |
| 2 | check-eligibility | Cek kelayakan Golden Chance (3.1.2) | dari `sim.json` |
| 3 | traffic-file | Buka Traffic File | dari `sim.json` |
| 4 | eye-test | Tes mata | dari `sim.json` |
| 5 | theory-exam | Ujian teori (latihan: `ujian-sim-abudhabi.html`) | dari `sim.json` |
| 6 | practical | Praktik / tes jalan bila diwajibkan | dari `sim.json` |
| 7 | licence | SIM terbit | dari `sim.json` |

Jumlah dan urutan langkah akhir mengikuti `sim.json`. Langkah yang sudah ada di `UAESim.process.steps` (PRD-59B) tidak diduplikasi: bila berkasnya sama, langkah baru menautkan ke id yang ada dan tidak membuat id kedua (satu sumber kebenaran, hukum L15).

Setiap langkah: `{id, phase, title, issuer, where:{name, address, hours, map, online, phone, whatsapp, email}, bring:[{id, text, copies}], cost:{min, max, cur, asOf, est, note}, payer, result, sources:[], checked}`.

Status per langkah: belum / sedang / selesai + tanggal + biaya sebenarnya + catatan. Tersimpan memakai `UAEStore` dengan kunci baru `dunia-uae-simpath-v1`.

#### 3.1.4 Direktori sekolah mengemudi
Tabel berdampingan dengan kolom:
| Sekolah | Telepon | WhatsApp | Email | Alamat | Peta | Paket termurah | Paket Golden Chance |

Pada 390 px: tabel horizontally scrollable, kolom pertama (nama sekolah) sticky kiri (`position: sticky; left: 0; z-index: 1; background: var(--rl-paper)`). Scroll indicator (bayangan tepi) menunjukkan ada konten tersembunyi.

Pada 800x1280 / 1280x800: tabel penuh terlihat, tidak perlu gulir.

Setiap sel kontak dapat diketuk: telepon membuka `tel:`, WhatsApp membuka `https://wa.me/`, email membuka `mailto:`, peta membuka Google Maps. Target sentuh >= 48 px (sel diberi `min-height: 48px; padding: 12px`).

#### 3.1.5 Tautan ke aplikasi teori
Bagian bawah: kartu tautan ke `ujian-sim-abudhabi.html` -- "Latihan ujian teori" dengan progres tersimpan (dibaca dari `UAEStore.KEYS.sim`). Bukan duplikasi; satu tombol "Buka latihan teori".

#### 3.1.6 Status kosong / belum terverifikasi
- Data belum dimuat: "Memuat data jalan SIM..." dengan skeleton (`<div class="u-skel">`).
- Angka belum terverifikasi: badge "Perkiraan" (`u-tag-est`) + tooltip (`data-tooltip`) yang menjelaskan alasannya.
- Tidak ada sekolah dalam radius: "Belum ada data sekolah. Lihat sumber resmi TAMM."

### 3.2 Sekolah Anak (`games/sekolah-anak-uae.html`)

#### 3.2.1 Struktur halaman
```
body.rl
  header.u-top
  main.u-wrap
    hero: "Sekolah Anak di Abu Dhabi"
    tombol urut: [Semua] [Curriculum] [ADEK] [Biaya] [Jarak] (urutkan)
    tabel komparasi 5 sekolah (sticky kolom pertama)
    klik sekolah -> lembar detail (slide-in atau bagian terbuka)
    daftar periksa per sekolah (tersimpan)
    cadangan/pulihkan
```

#### 3.2.2 Tabel komparasi
Kolom tetap: Sekolah (sticky kiri). Baris atribut:

| Atribut | Tooltip |
|---|---|
| Kurikulum | "Sistem pembelajaran: British, American, IB, Indian, UAE Ministry" |
| Peringkat ADEK | "Penilaian Abu Dhabi Department of Education and Knowledge: Outstanding/Good/Acceptable/Weak" |
| SPP KG1 | "Biaya tahunan tingkat KG1, AED/tahun" |
| SPP KG2 | "..." |
| SPP G1-G6 | "Biaya tahunan per tingkat, AED/tahun" |
| Biaya lain | "Pendaftaran, penempatan, seragam, buku, ekstrakurikuler" |
| Transportasi | "Bus sekolah, AED/tahun (rentang)" |
| Jarak ke daerah kandidat | "Menit berkendara ke daerah hunian yang dipilih (dari Rencana gabungan)" |
| Kontak | Telepon, email, situs, alamat, peta |

Setiap sel punya `data-tooltip` (atribut) atau tombol info kecil yang membuka tooltip. Tooltip berisi: nilai sel + sumber + asOf + catatan.

Pada 390 px: tabel horizontally scrollable, kolom "Sekolah" sticky kiri. Header baris (atribut) sticky atas (`position: sticky; top: 0`) saat menggulir vertikal. Lebar minimum kolom 120 px supaya angka tidak terpotong.

Pada 800x1280: tabel terlihat penuh, 5 kolom sekolah + 1 kolom atribut.

Pada 1280x800: sama, dengan font lebih besar dan sel lebih lega.

#### 3.2.3 Lembar detail sekolah
Klik nama sekolah -> bagian detail terbuka di bawah tabel (atau slide-in panel dari kanan pada layar lebar). Isi:
- Nama, logo (jika ada, dari situs sekolah), alamat, peta.
- Kurikulum detail (penerapan, bahasa pengantar, ujian eksternal).
- Syarat pendaftaran (usia minimum, penilaian masuk, wawancara).
- Dokumen yang harus dibawa (akta kelahiran tersumpah, rapor 2 tahun terakhir, paspor + visa, foto, formulir pendaftaran, biaya pendaftaran).
- Langkah pendaftaran (urutan: isi formulir, bayar pendaftaran, jadwalkan penilaian, terima tawaran, bayar SPP).
- Tenggat (penyerahan dokumen, awal tahun ajaran, pendaftaran terbuka).
- Biaya lengkap (SPP per tingkat, biaya lain, total tahunan).
- Daftar periksa per sekolah: setiap dokumen/langkah dapat dicentang. Status tersimpan di `dunia-uae-school-v1` dengan struktur `{[schoolId]: {steps: {[stepId]: {status, date, note}}}}`.

#### 3.2.4 Tooltip
Implementasi tooltip:
- Elemen: `<button class="u-tip-btn" aria-describedby="tip-<id>" aria-label="Detail">` dengan ikon info.
- Tooltip: `<div role="tooltip" id="tip-<id>" class="u-tip">` tersembunyi, ditampilkan saat tombol diketuk/ difokuskan.
- Buka: ketuk (sentuh) atau fokus keyboard (`focusin`). Tutup: ketuk di luar, tekan Escape, atau fokus keluar.
- `aria-describedby` menghubungkan tombol ke tooltip. Tooltip punya `role="tooltip"`.
- Pada 390 px: tooltip tampil sebagai bottom sheet ringan (`position: fixed; bottom: 0; left: 0; right: 0`) supaya tidak terpotong tepi layar. Animasi: `transform: translateY(100%) -> translateY(0)`, 200 ms, `prefers-reduced-motion`: langsung tampil tanpa animasi.
- Pada layar lebar: tooltip tampil sebagai popover (`position: absolute`) di dekat sel.

### 3.3 Cari Tempat Tinggal (`games/tempat-tinggal-uae.html`)

#### 3.3.1 Struktur halaman
```
body.rl
  header.u-top
  main.u-wrap
    hero: "Cari Tempat Tinggal"
    toggle skenario: [Keluarga 2BR] [Sendiri studio/1BR berperabot]
    garis anggaran: [70.000 AED/tahun] [100.000 AED/tahun] [kustom]
    tabel komparasi 6-8 daerah
    bagian biaya pindah sekali
    bagian biaya bulanan
    cadangan/pulihkan
```

#### 3.3.2 Toggle skenario
Dua tombol segmen (`.u-seg` seperti di `ujian-sim-abudhabi.html` baris 44-49):
- "Keluarga 2BR": menampilkan rentang sewa 2 kamar tidur, tidak berperabot (family typical).
- "Sendiri studio/1BR berperabot": menampilkan rentang sewa furnished studio atau 1BR.

Toggle mengubah data yang ditampilkan di tabel (menyaring `area.rent[scenario]`). Tersimpan pilihan terakhir di `dunia-uae-housing-v1`.

#### 3.3.3 Garis anggaran
Tiga pilihan: 70.000, 100.000, atau input kustom (AED/tahun). Daerah dengan rentang sewa di atas anggaran diberi label "Di atas anggaran" (badge kuning). Daerah di bawah diberi label "Dalam anggaran" (badge hijau). Penyaringan: tombol "Hanya dalam anggaran" menyembunyikan daerah di atas.

#### 3.3.4 Tabel komparasi daerah
Kolom: Daerah (sticky kiri). Baris:

| Atribut | Tooltip |
|---|---|
| Rentang sewa tahunan | "AED/tahun, rentang min-maks untuk skenario dipilih" |
| Chiller | "Biaya pendinginan: termasuk / terpisah (chiller-free), perkiraan AED/bulan" |
| Komuter ke pusat | "Menit berkendara ke Abu Dhabi Island / tempat kerja" |
| Sekolah terdekat | "Nama sekolah dari daftar Sekolah Anak dalam < 20 menit berkendara" |
| Konektivitas | "Stasiun metro/bus terdekat" |
| Kelebihan | "Fasilitas: kolam, pusat kebugaran, taman, keamanan 24 jam" |
| Kekurangan | "Lalu lintas, bising, jauh dari sekolah, limited parking" |

Setiap sel dengan tooltip (sumber + asOf + catatan). Pada 390 px: horizontally scrollable, sticky kolom pertama. Pola yang sama dengan tabel sekolah.

#### 3.3.5 Biaya pindah sekali
Tabel kecil (bukan komparasi, satu kolom per daerah terpilih atau ringkasan umum):

| Item | Biaya (AED) | Tooltip |
|---|---|---|
| Deposit sewa (1-2 bulan) | ... | "Biasanya 1 bulan untuk furnished, 1-2 bulan untuk unfurnished" |
| Biaya agen | ... | "2-5% dari sewa tahunan + VAT" |
| Tawtheeq (registrasi kontrak) | ... | "Biaya registrasi kotapraja" |
| Deposit utilitas (water/electric) | ... | "Deposit ADDC + Emirates Water" |
| Total sekali | jumlah | "Penjumlahan otomatis" |

#### 3.3.6 Biaya bulanan
| Item | Biaya (AED/bulan) | Tooltip |
|---|---|---|
| Sewa (dibagi 12) | ... | "Sewa tahunan / 12" |
| Utilitas (listrik + air) | ... | "Perkiraan ADDC + Emirates Water" |
| Chiller (AC) | ... | "Jika tidak chiller-free" |
| Internet | ... | "Etisalat/du paket dasar" |
| Biaya kotapraja | ... | "Tawtheeq housing fee, % dari sewa" |
| Total bulanan | jumlah | "Penjumlahan otomatis" |

### 3.4 Rencana Gabungan (`games/rencana-gabungan-uae.html`)

#### 3.4.1 Struktur halaman
```
body.rl
  header.u-top
  main.u-wrap
    hero: "Rencana Gabungan"
    formulir pilihan:
      - Daerah (dari data hunian)
      - Jenis hunian (Keluarga 2BR / Sendiri furnished)
      - Sekolah (dari data sekolah, bisa > 1)
      - Jumlah anak + tingkat masing-masing
    hasil: total tahunan + total pindah sekali (AED + IDR)
    rincian baris per baris
    peringatan pasangan daerah-sekolah
    simpan + cadangan/pulihkan
```

#### 3.4.2 Formulir
- Daerah: `<select>` diisi dari `housingData.areas`.
- Jenis hunian: tombol segmen (Keluarga / Sendiri).
- Sekolah: `<select multiple>` atau deretan checkbox dari `schoolData.schools`. Pilihan lebih dari satu anak.
- Jumlah anak: `<input type="number" min="0" max="6">`. Per anak: `<select>` tingkat (KG1, KG2, G1..G6).
- Kurs AED->IDR: `<input type="number">` dengan default dari `uae-docs-data.js` `fx.aedToIdr`. Dapat diubah, tersimpan.

#### 3.4.3 Hasil
Dua angka besar (pola bento dari PRD-80, `font-size: 36px+`, `font-weight: 900`):
- **Total tahunan** (AED + IDR): sewa tahunan + SPP per anak + biaya sekolah lain + bus + utilitas tahunan + chiller tahunan + internet tahunan + biaya kotapraja tahunan.
- **Total pindah sekali** (AED + IDR): deposit sewa + biaya agen + Tawtheeq + deposit utilitas.

Rincian tabel baris per baris, setiap angka dengan sumber + asOf.

#### 3.4.4 Aturan pencocokan daerah-sekolah
- Setiap pasangan daerah-sekolah punya `driveMinutes` (data). UI menampilkan matriks: daerah (baris) x sekolah (kolom), sel = menit berkendara.
- Pasangan > 20 menit: badge merah "Jauh". Pasangan <= 20 menit: badge hijau "Dekat".
- Saat pemilih daerah, sekolah terdekat (<= 20 menit) disorot di `<select>`. Sekolah > 20 menit diberi label "(Jauh)".
- Saat pemilih sekolah, daerah terdekat disorot terlebih dahulu.
- UI merekomendasikan pasangan cocok: urutkan daftar daerah berdasarkan jumlah sekolah terdekat (descending).

## 4. Mesin rencana gabungan (rumus)

### 4.1 Notasi
- `rentYearly`: sewa tahunan daerah terpilih, skenario terpilih (AED/tahun). Jika rentang, ambil `min` untuk "total minimum" dan `max` untuk "total maksimum". Tampilkan keduanya.
- `tuitionPerChild(grade)`: SPP sekolah terpilih per tingkat (AED/tahun).
- `otherSchoolFees`: biaya pendaftaran + penempatan + seragam + buku (AED/tahun, perkiraan atau aktual dari data).
- `busYearly`: biaya bus sekolah (AED/tahun). Per anak.
- `utilitiesMonthly`: listrik + air (AED/bulan).
- `chillerMonthly`: pendinginan (AED/bulan, 0 jika chiller-free).
- `internetMonthly`: internet (AED/bulan).
- `municipalityFeeYearly`: biaya kotapraja, biasanya 3% dari sewa tahunan (AED/tahun). `rentYearly * 0.03` jika tidak ada data eksplisit.
- `depositRent`: 1-2 bulan sewa (`rentMonthly * depositMonths`).
- `agencyFee`: 2-5% dari `rentYearly` + VAT 5%.
- `tawtheeqFee`: biaya tetap dari data.
- `utilityDeposit`: biaya tetap dari data.
- `fx`: kurs AED->IDR (dapat diubah).

### 4.2 Rumus total tahunan
```
rentYearly = area.rent[scenario].yearly.min  // atau .max
tuitionTotal = sum(tuitionPerChild(child.grade) for each child)
otherFeesTotal = otherSchoolFees * numberOfChildren
busTotal = busYearly * numberOfChildren
utilitiesYearly = utilitiesMonthly * 12
chillerYearly = chillerMonthly * 12
internetYearly = internetMonthly * 12
municipalityYearly = rentYearly * 0.03  // atau data eksplisit

totalYearlyAED = rentYearly + tuitionTotal + otherFeesTotal + busTotal
               + utilitiesYearly + chillerYearly + internetYearly + municipalityYearly
totalYearlyIDR = totalYearlyAED * fx
```

### 4.3 Rumus total pindah sekali
```
depositRent = (rentYearly / 12) * depositMonths
agencyFee = rentYearly * agencyRate * 1.05  // +VAT
tawtheeqFee = data.tawtheeq
utilityDeposit = data.utilityDeposit

oneTimeAED = depositRent + agencyFee + tawtheeqFee + utilityDeposit
oneTimeIDR = oneTimeAED * fx
```

### 4.4 Pembulatan
- AED: bulatkan ke bilangan bulat terdekat. Tampilkan dengan pemisah ribuan (`toLocaleString('id-ID')`).
- IDR: bulatkan ke ribuan terdekat (`Math.round(n / 1000) * 1000`). Tampilkan "Rp " + `toLocaleString('id-ID')`.
- Rentang: jika `min != max`, tampilkan "AED min - maks" dan "Rp minIDR - maksIDR". Jika `min == max`, satu angka.

### 4.5 Angka yang merupakan rentang
`rentYearly`, `utilitiesMonthly`, `chillerMonthly`, `agencyFee` (karena persentase rentang), `busYearly` adalah rentang. Tampilkan low/high. Total tahunan ditampilkan sebagai rentang `[totalMin, totalMax]` dengan menjumlahkan min masing-masing dan max masing-masing.

### 4.6 Verifikasi internal
Total tahunan harus sama dengan jumlah setiap komponen dalam 1 AED (pembulatan). Gate memverifikasi: `assert(abs(totalYearlyAED - sum(components)) <= 1)`.

## 5. Skema data

### 5.1 Gaya umum (mengikuti `uae-docs-data.js`)
Setiap modul data: IIFE yang menempelkan ke `window`. Setiap angka punya `source` (URL atau nama sumber) dan `asOf` (tanggal ISO `YYYY-MM-DD`). Angka yang tidak terkonfirmasi dari sumber resmi diberi `est: true` dengan `note` yang menjelaskan alasannya. UI menampilkan badge "Perkiraan" untuk `est: true`.

### 5.2 `games/uae/sim-path-data.js` (Jalan ke SIM)
```js
(function (root) {
  var D = '2026-12-26'  // asOf
  var U = { tamm: 'https://...', abudhabiPolice: 'https://...', ... }
  var data = {
    goldenChance: {
      eligible: true,
      conditions: ['SIM Indonesia masih berlaku', 'diterbitkan >= 2 tahun', 'visa residensi UAE'],
      includes: ['traffic-file', 'eye-test', 'theory-exam', 'licence'],
      onFail: 'daftar ulang teori (biaya ulang), maks 3 percobaan lalu kursus singkat',
      sources: [U.tamm], checked: D, est: false
    },
    steps: [
      { id: 'traffic-file', phase: 'start', title: 'Buka Traffic File',
        issuer: 'Sekolah mengemudi atau pusat TAMM',
        where: { name: '...', address: '...', hours: '...', map: map('...'), online: '...', phone: '+971...', whatsapp: 'https://wa.me/971...', email: '...' },
        bring: [{ id: 'passport', text: 'Paspor', copies: '1 asli' }, ...],
        cost: { min: 200, max: 315, cur: 'AED', asOf: D, est: false, note: '...' },
        payer: 'self', result: 'Traffic File terbuka',
        sources: [U.tamm], checked: D }
      // ... lebih banyak langkah
    ],
    schools: [
      { id: 'al-ain', name: 'Al Ain Driving School',
        phone: '+971...', whatsapp: 'https://wa.me/971...', email: 'info@...',
        address: '...', map: map('...'),
        packages: [
          { name: 'Paket standar', price: { min: 2500, max: 2500, cur: 'AED', asOf: D, est: false }, includes: ['theory', 'practical 20 jam', 'road-test'] },
          { name: 'Golden Chance', price: { min: 600, max: 800, cur: 'AED', asOf: D, est: true, note: 'biaya terpisah jika teori diulang' }, includes: ['traffic-file', 'eye-test', 'theory', 'licence'] }
        ]
      }
      // ... lebih banyak sekolah
    ]
  }
  root.UAESimPath = data
})(typeof window !== 'undefined' ? window : globalThis)
```

### 5.3 `games/uae/school-data.js` (Sekolah Anak)
```js
(function (root) {
  var D = '2026-12-26'
  var U = { adek: 'https://...', schoolSite: 'https://...', ... }
  var map = function (q) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) }
  var data = {
    schools: [
      { id: 'brighton-college', name: 'Brighton College Abu Dhabi',
        curriculum: 'British',
        adekRating: 'Outstanding', adekRatedAt: '2024-2025',
        fees: {
          kg1: { min: 55000, max: 65000, cur: 'AED', asOf: D, est: false, source: U.schoolSite },
          kg2: { ... },
          g1: { ... }, g2: { ... }, g3: { ... }, g4: { ... }, g5: { ... }, g6: { ... }
        },
        otherFees: { registration: 500, placement: 1000, uniform: 1200, books: 1800, asOf: D, est: false, source: U.schoolSite },
        transport: { min: 6000, max: 9000, cur: 'AED', asOf: D, est: true, note: 'tergantung jarak', source: U.schoolSite },
        contact: { phone: '+971...', email: 'admissions@...', site: 'https://...', address: '...', map: map('...') },
        admission: {
          requirements: ['Usia minimum 3 tahun 8 bulan untuk KG1', 'Assessment masuk', 'Wawancara orang tua'],
          documents: ['Akta kelahiran tersumpah', 'Rapor 2 tahun terakhir', 'Paspor + visa', 'Foto', 'Formulir pendaftaran'],
          steps: ['Isi formulir online', 'Bayar biaya pendaftaran', 'Jadwalkan assessment', 'Terima tawaran', 'Bayar SPP'],
          deadlines: 'Pendaftaran terbuka Oktober, tahun ajaran September'
        },
        sources: [U.adek, U.schoolSite], checked: D
      }
      // ... 4 sekolah lagi
    ]
  }
  root.UAESchools = data
})(typeof window !== 'undefined' ? window : globalThis)
```

### 5.4 `games/uae/housing-data.js` (Tempat Tinggal)
```js
(function (root) {
  var D = '2026-12-26'
  var U = { bayut: 'https://...', propertyFinder: 'https://...', tadweer: 'https://...', addc: 'https://...' }
  var data = {
    areas: [
      { id: 'khalifa-city', name: 'Khalifa City A',
        rent: {
          family2br: { yearly: { min: 70000, max: 95000, cur: 'AED', asOf: D, est: false, source: U.bayut } },
          soloStudio: { yearly: { min: 45000, max: 65000, cur: 'AED', asOf: D, est: false, source: U.propertyFinder } },
          solo1brFurnished: { yearly: { min: 55000, max: 80000, cur: 'AED', asOf: D, est: false, source: U.propertyFinder } }
        },
        chiller: { included: true, monthly: 0, asOf: D, source: U.bayut, note: 'chiller-free' },
        commute: { minutes: 25, to: 'Abu Dhabi Island', asOf: D, est: true, source: 'Google Maps perkiraan' },
        nearbySchools: ['brighton-college', 'aldar-academy'], driveMinutes: { 'brighton-college': 12, 'aldar-academy': 8 },
        connectivity: 'Bus 54, 56',
        pros: ['Sekolah terdekat banyak', 'Hunian keluarga luas'],
        cons: ['Jauh dari pusat kota', 'Lalu lintas pagi'],
        sources: [U.bayut, U.propertyFinder], checked: D
      }
      // ... 5-7 daerah lagi (total 6-8)
    ],
    oneTimeCosts: {
      depositMonths: { min: 1, max: 2, asOf: D, source: 'umum pasar' },
      agencyRate: { min: 0.02, max: 0.05, asOf: D, source: U.bayut, note: '+ VAT 5%' },
      tawtheeq: { min: 250, max: 500, cur: 'AED', asOf: D, est: true, source: 'Tawtheeq portal' },
      utilityDeposit: { min: 2000, max: 4000, cur: 'AED', asOf: D, est: true, source: U.addc }
    },
    monthlyCosts: {
      utilities: { min: 350, max: 600, cur: 'AED', asOf: D, est: true, source: U.addc },
      internet: { min: 350, max: 500, cur: 'AED', asOf: D, est: false, source: 'Etisalat/du' },
      municipalityRate: 0.03, asOf: D, source: 'Tawtheeq housing fee 3% dari sewa'
    }
  }
  root.UAEHousing = data
})(typeof window !== 'undefined' ? window : globalThis)
```

### 5.5 Data riset (dari agen riset)
Agen riset menghasilkan JSON di `/tmp/claude-1000/-home-baguspermana7/a238e02f-dc84-4433-82d2-f824a5e649b7/scratchpad/reloc/` (`sim.json`, `schools.json`, `areas.json`). Saat PRD ini ditulis (2026-12-26) folder itu masih kosong, jadi skema 5.2 sampai 5.4 BELUM dicocokkan dengan bentuk berkas riset. Semua nilai dalam contoh kode di atas (nama sekolah, angka AED, menit, nomor telepon berupa `+971...`) adalah tempat kosong untuk menunjukkan bentuk, BUKAN data. Tidak satu pun boleh disalin ke produk.

Langkah pertama implementasi: baca ketiga berkas, tulis pemetaan field (berkas riset ke skema), dan bila bentuknya berbeda, ubah pemuat (`build-reloc-data.mjs`), bukan skema. Skema berikut wajib bertahan: setiap angka = `{min, max, cur, asOf, est, source}`; setiap kontak = `{value, source, asOf}`; `est: true` selalu disertai `note`.

Data jarak daerah-sekolah (`driveMinutes`) berada di satu tempat saja, matriks `UAEHousing.driveMinutes[areaId][schoolId]`, bukan di dua modul, supaya daerah dan sekolah tidak saling menyalin.

## 6. Penyimpanan dan cadangan

### 6.1 Kunci penyimpanan baru
Ditambahkan ke `UAEStore.KEYS` di `games/uae/uae-store.js`:

```js
KEYS: {
  docs: 'dunia-uae-docs-v1',
  sim: 'dunia-uae-sim-v1',
  family: 'dunia-uae-family-v1',
  familyMeta: 'dunia-uae-family-meta-v1',
  koper: 'dunia-uae-koper-v1',
  simPath: 'dunia-uae-simpath-v1',   // BARU
  school: 'dunia-uae-school-v1',     // BARU
  housing: 'dunia-uae-housing-v1',  // BARU
  plan: 'dunia-uae-plan-v1'         // BARU
}
```

### 6.2 Struktur tersimpan
- `simPath`: `{steps: {[stepId]: {status, started, date, actual, note, bring}}}` (sama dengan pola `UAEFlow`).
- `school`: `{[schoolId]: {steps: {[stepId]: {status, date, note}}}}` (daftar periksa per sekolah).
- `housing`: `{scenario: 'family2br'|'soloStudio'|'solo1brFurnished', budget: 70000|100000|number, selectedArea: 'area-id'|null}`.
- `plan`: `{area: 'area-id', housingType: 'family2br'|'solo', schools: ['school-id'], children: [{grade: 'g1'}, ...], fx: 4500}`.

### 6.3 Sinkronisasi (PRD-79)
`UAEStore.sync()` dipanggil di setiap halaman baru supaya perubahan dari tab lain dimuat ulang sebelum interaksi pengguna. Pola yang sama dengan `uae-sim.js` baris 367-369.

### 6.4 Cadangan/pulihkan
Setiap halaman punya tombol "Unduh cadangan" dan "Pulihkan" (`UAEStore.backup` / `UAEStore.restore`). File cadangan memakai nama alat (`simpath-cadangan-YYYY-MM-DD.json`, `school-cadangan-...`, `housing-cadangan-...`, `plan-cadangan-...`). `restore` menolak berkas dari alat lain (kecuali `legacy` callback seperti yang sudah ada). Halaman rencana gabungan mencadangkan semua empat kunci sekaligus (`pack` dengan `extraKeys`).

### 6.5 Persistensi permanen
`UAEStore.keep()` sudah meminta `navigator.storage.persist()` pada simpanan pertama. Berlaku untuk kunci baru juga (sudah otomatis karena `write` memanggil `keep`).

## 7. Hukum (L1..L19)

Setiap hukum merah pada `origin/main` saat ini (belum ada kode), lalu hijau setelah implementasi.

| Hukum | Isi | Bukti (gate) |
|---|---|---|
| L1 | Hub `relokasi-uae.html` punya 4 kartu menu baru (Jalan SIM, Sekolah, Hunian, Gabungan) yang membuka halaman yang benar. | `tools/qa-prd106-nav.mjs` |
| L2 | Setiap angka di 3 sub-aplikasi + rencana gabungan punya `source` + `asOf`. Angka `est: true` menampilkan badge "Perkiraan" di UI. | `tools/qa-prd106-data.mjs` |
| L3 | Tabel komparasi (sekolah + hunian) pada 390 px: horizontally scrollable, kolom pertama sticky, 0 `scrollX` pada body. | `tools/qa-prd106-tables.mjs` |
| L4 | Tooltip: terbuka dengan ketuk (sentuh) dan fokus keyboard, tertutup dengan Escape/ketuk di luar. `aria-describedby` menghubungkan tombol ke tooltip. | `tools/qa-prd106-tooltips.mjs` |
| L5 | Target sentuh semua tombol, tautan, sel kontak, tombol tooltip, dan tab >= 48 x 48 px di 390x844 (diukur dengan `getBoundingClientRect`). | `tools/qa-prd106-tap.mjs` |
| L6 | 0 emoji di semua 4 halaman baru (grep file HTML + JS). | `tools/qa-prd106-emoji.mjs` |
| L7 | 0 galat konsol di 390x844, 800x1280, 1280x800 untuk 4 halaman baru. | `tools/qa-prd106-render.mjs` |
| L8 | 0 geser horizontal (`scrollX === 0`) di 3 ukuran layar untuk 4 halaman baru. | `tools/qa-prd106-render.mjs` |
| L9 | Total tahunan rencana gabungan = jumlah setiap komponen dalam 1 AED (`abs(total - sum(parts)) <= 1`). | `tools/qa-prd106-totals.mjs` |
| L10 | Total pindah sekali = jumlah (deposit + agen + tawtheeq + utilitas) dalam 1 AED. | `tools/qa-prd106-totals.mjs` |
| L11 | Aturan pencocokan: pasangan daerah-sekolah > 20 menit diberi badge "Jauh"; <= 20 menit "Dekat". Daftar daerah diurutkan berdasarkan jumlah sekolah terdekat. | `tools/qa-prd106-match.mjs` |
| L12 | Penyimpanan: centang daftar periksa (SIM path + sekolah) bertahan setelah muat ulang; cadangan JSON dapat dipulihkan. | `tools/qa-prd106-save.mjs` |
| L13 | Tidak ada warna violet (`#8B5CF6` atau hue 260-280), navy gelap, glassmorphism, neon, outline putih, atau hover lift di 4 halaman baru. | `tools/qa-prd106-design.mjs` |
| L14 | 4 halaman baru + 3 modul data ditambahkan ke `SHELL` di `sw.js` (offline). | `tools/qa-prd106-offline.mjs` |
| L15 | Tidak ada duplikasi: id langkah SIM baru tidak sama dengan id di `UAESim.process.steps`; aplikasi teori tetap satu (`ujian-sim-abudhabi.html`). | `tools/qa-prd106-data.mjs` |
| L16 | Isi Golden Chance dan semua kontak (telepon, email, WhatsApp) bukan karangan: setiap kontak punya `source` yang dapat dibuka dan `asOf`; kontak tanpa sumber tidak ditampilkan. Gate mensimulasikan satu kontak tanpa sumber dan memastikan UI menolak menampilkannya. | `tools/qa-prd106-data.mjs` |
| L17 | Setiap pasangan daerah-sekolah di rencana gabungan punya `driveMinutes` dari data (bukan dihitung acak); pasangan tanpa data tampil "belum ada data jarak" dan tidak dihitung sebagai "Dekat". | `tools/qa-prd106-match.mjs` |
| L18 | Mata uang: mengubah kurs di rencana gabungan mengubah semua angka IDR secara proporsional, AED tidak berubah. | `tools/qa-prd106-totals.mjs` |
| L19 | Screenshot 390x844, 800x1280, 1280x800 untuk 4 halaman dibuat dan dilihat langsung (bukan hanya gate lolos). | `tools/qa-prd106-render.mjs` (menulis berkas PNG; pelaksana membukanya) |

## 8. Nama berkas gate

```
tools/qa-prd106-nav.mjs       -- L1: kartu menu + tautan
tools/qa-prd106-data.mjs      -- L2: source+asOf per angka, badge Perkiraan
tools/qa-prd106-tables.mjs    -- L3: tabel sticky + scroll
tools/qa-prd106-tooltips.mjs   -- L4: tooltip sentuh+keyboard
tools/qa-prd106-tap.mjs        -- L5: target sentuh
tools/qa-prd106-emoji.mjs      -- L6: 0 emoji
tools/qa-prd106-render.mjs     -- L7+L8: 0 galat + 0 scrollX di 3 ukuran
tools/qa-prd106-totals.mjs     -- L9+L10: total = jumlah bagian
tools/qa-prd106-match.mjs      -- L11: aturan pencocokan daerah-sekolah
tools/qa-prd106-save.mjs       -- L12: penyimpanan + cadangan
tools/qa-prd106-design.mjs     -- L13: tidak ada warna dilarang
tools/qa-prd106-offline.mjs    -- L14: SHELL sw.js
```
L15 dan L16 diperiksa oleh `qa-prd106-data.mjs`, L17 oleh `qa-prd106-match.mjs`, L18 oleh `qa-prd106-totals.mjs`, L19 oleh `qa-prd106-render.mjs`.
Setiap gate ditulis dan dijalankan merah dulu pada `origin/main` (berkas halaman belum ada, jadi gagal), baru kode ditulis (proof-law langkah 3).

## 9. Langkah rilis

1. Tambah 4 kunci baru ke `UAEStore.KEYS` di `games/uae/uae-store.js`.
2. Buat 3 modul data: `games/uae/sim-path-data.js`, `games/uae/school-data.js`, `games/uae/housing-data.js` (isi dari hasil riset, setiap angka dengan sumber + asOf).
3. Buat 4 halaman HTML: `games/jalan-sim-abudhabi.html`, `games/sekolah-anak-uae.html`, `games/tempat-tinggal-uae.html`, `games/rencana-gabungan-uae.html` (semua `body.rl`, muat `uae.css` + `rl.css` + `uae-store.js` + `uae-flow.js` + modul data masing-masing).
4. Tambah 4 entri ke `TOOLS` di `games/uae/uae-nav.js` + 4 kartu ke `<nav class="u-menu">` di `relokasi-uae.html`.
5. Tambah token warna baru (`--rl-simpath`, `--rl-school`, `--rl-home`, `--rl-plan`) ke `body.rl` di `rl.css` + pemetaan `#menu-*` / `[data-mod="*"]`.
6. Tambah 4 halaman HTML + 3 modul data JS ke larik `SHELL` di `sw.js`.
7. Perbarui `games/uae/uae-tracker.js` untuk membaca progres 3 alat baru (jalan SIM + sekolah; hunian tidak punya langkah).
8. Tulis 12 berkas gate di `tools/qa-prd106-*.mjs` (merah dulu pada `origin/main`, lalu hijau setelah implementasi).
9. Jalankan semua gate pada kode baru di 390x844, 800x1280, 1280x800.
10. Bump versi (`js/rz-version.js` + `CHANGELOG.md` + `build-changelog-html.py --apply`).
11. Jalankan audit yang sudah ada: `audit-script-tags.py`, `audit-js-syntax.py`, `audit-mobile-responsive.py`, `audit-responsive-layout.mjs`, `audit-dark-coverage.mjs`, `audit-a11y.mjs`.
12. Push. Jalankan `indexnow-submit.py --since HEAD~1`.

## 10. Batas jujur
Butir terbuka untuk pemilik ada di bagian 11.

- **Harga berubah.** Sewa, SPP sekolah, biaya sekolah mengemudi, dan biaya utilitas berubah. Setiap angka membawa tanggal cek dan sumber. Halaman menampilkan "dicek per <tanggal>". Angka yang lebih dari 6 bulan lalu harus diperiksa ulang sebelum dipercaya (pola `UAEFlow.stale`).
- **Hubungi sebelum membayar.** Sekolah, sekolah mengemudi, dan pemilik hunian harus dihubungi langsung sebelum membayar. Alat ini memetakan biaya, bukan menjamin.
- **Belum terverifikasi ditandai.** Angka dengan `est: true` menampilkan badge "Perkiraan" dengan alasan. Pengguna tahu mana yang sudah dicek dari sumber resmi dan mana yang perkiraan.
- **Tidak ada apartemen spesifik.** Alat hunian menampilkan daerah dengan rentang harga, bukan unit spesifik. Pencarian unit aktual dilakukan di Bayut/PropertyFinder (tautan sumber).
- **Golden Chance bisa berubah.** Kebijakan TAMM tentang penukaran SIM asing dapat berubah. Hubungi sekolah mengemudi atau TAMM untuk konfirmasi terbaru sebelum mendaftar.
- **Jarak adalah perkiraan.** Menit berkendara dari Google Maps berubah tergantung lalu lintas. Gunakan sebagai panduan, bukan jaminan.
- **Kurs AED/IDR berubah.** Default dari `uae-docs-data.js` `fx.aedToIdr` adalah patokan tetap. Pengguna dapat mengubah ke kurs hari ini. Konversi IDR adalah perkiraan.

## 11. Butir terbuka untuk pemilik

1. **Empat halaman atau tiga.** Permintaan menyebut 3 sub-aplikasi. PRD ini menambah halaman keempat, Rencana Gabungan, karena total gabungan butuh satu tempat yang melihat data sekolah dan hunian sekaligus. Alternatif: menaruh rencana gabungan sebagai panel di bawah halaman Hunian. Default PRD: halaman sendiri.
2. **Tab bawah.** Default: satu tab baru "Rencana" (7 tab). Alternatif: 10 tab dengan tab bar yang bisa digulir mendatar.
3. **Ambang jarak.** Default 20 menit berkendara (dari permintaan "jangan jauh dari sekolah"). Apakah 15 atau 25 menit lebih cocok untuk keluarga?
4. **Pilihan 5 sekolah dan 6-8 daerah.** Daftar akhir ditentukan data riset. Pemilik perlu menyetujui daftar itu sebelum data dikunci, terutama bila ada sekolah yang sudah dipertimbangkan.
5. **Anggaran 70.000 / 100.000 AED/tahun.** Diartikan sebagai batas SEWA tahunan. Bila yang dimaksud batas TOTAL (sewa + sekolah + lain-lain), garis anggaran dipindah ke rencana gabungan. Default PRD: batas sewa di halaman Hunian, dan rencana gabungan menampilkan total beserta selisih terhadap 100.000 sebagai informasi.
6. **Kontak sekolah mengemudi.** Pemilik meminta email dan nama kontak. Bila sumber publik hanya memberi telepon atau formulir, kolom itu tampil "tidak dipublikasikan", bukan diisi tebakan (L16).
7. **Skenario Sendiri.** "Studio berperabot atau 1BR" ditampilkan sebagai dua baris terpisah; pemilik dapat memilih satu saja.
