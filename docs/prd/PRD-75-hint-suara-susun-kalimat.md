# PRD-75: Hint suara untuk "Susun dalam bahasa Inggris"

Pemilik, 2026-12-07, dengan screenshot soal "Kamu lapar karena makan siang terlambat." yang tersusun salah ("You are
hungry because lunch she"): "Ini soalnya sulit perlu di kasih hint tapi bentuknya suara aja. Jadi sekalian belajar
listening".

## 1. Masalah

- Soal Susun (PRD-66A) hanya memberi kalimat Indonesia. Bantuan yang ada membuka terjemahan, yang di soal ini sudah
  terlihat. Untuk anak, tidak ada jalan tengah antara menebak dan menyerah.
- Suara yang ada hanya klip per kata kunci (595 kata). Belum ada klip kalimat. Soal Susun memakai 14.982 kalimat
  unik:
  - kecil: 6.154
  - sd: 5.607
  - dewasa: 3.221

## 2. Rancangan

| # | Bagian | Isi |
|---|---|---|
| H1 | Tombol "Dengar kalimatnya" | Di gelembung soal, di bawah kalimat Indonesia. Hanya suara: kalimat Inggris tidak pernah tampil sebagai teks sebelum dijawab. Ketukan memutar klip walau suara dibisukan (permintaan langsung, PRD-71 K2) dan mengikuti kecepatan 0,8x bila dipilih. |
| H2 | Gratis dan tetap | Tidak memakai jatah "Bantuan", boleh diputar berulang. Setelah menjawab tombol tetap ada, jadi kalimat yang benar bisa didengar lagi. |
| H3 | Jujur | Tombol hanya muncul bila kalimat punya klip yang lolos uji dengar Whisper. Tanpa klip, tidak ada tombol. |
| H4 | Klip | Kokoro `af_heart` dengan kecepatan 0,85, Opus mono, sama dengan klip kata. Setiap klip didengar ulang oleh Whisper `small`: minimal 85 % kata harus terdengar berurutan. Nama orang dikecualikan dari pencocokan karena Whisper mengeja nama dengan caranya sendiri. Kata majemuk yang ditulis terpisah atau disambung ("lunch box" atau "lunchbox") dianggap sama. |
| H5 | Nama Indonesia | Kokoro membaca nama Indonesia dengan gaya Inggris: "Budi" terdengar "beauty", "Dewi" terdengar "Dewey", "Eko" terdengar "Eco". 10 nama diberi lafal Indonesia: Budi, Andi, Bayu, Dewi, Wati, Eko, Medan, Bandung, Agus, Sari. Ejaan Indonesia fonemik, dan tekanannya di suku kedua dari akhir. Klip lama yang memuat nama-nama ini dibuat ulang. |
| H6 | Muat | Nama berkas klip = 12 hex pertama sha1 dari teks kalimat. Indeks `games/data/english-sentence-audio.js` dimuat async. Klip tidak masuk paket luring (rata-rata 11 kB); diambil saat diketuk. |

## 3. Hukum

| Hukum | Bukti |
|---|---|
| H1 setiap soal Susun (seam tier 1-5) yang kalimatnya punya klip menampilkan tombol; ketukan memutar `sentences/<key>.webm` (200), juga saat dibisukan | `tools/qa-prd75-sentence-hint.mjs` |
| H2 kalimat Inggris tidak ada di teks halaman sebelum Periksa | sama |
| H3 Bantuan tidak berkurang; tombol tetap ada setelah menjawab | sama |
| H4 tanpa klip, tanpa tombol | sama |
| H5 indeks sesuai manifest; setiap klip ada, sha1 cocok, <= 40 kB | sama + `node tools/build-english-sentence-audio.mjs --check` |
| H6 0 galat, 0 geser ke samping, 390x844 dan 844x390 | sama |

## 4. Hasil (2026-12-07)

- Kode lama: merah (indeks dan tombol tidak ada).
- Kode baru: H1-H4 dan H6 lolos di 390x844 dan 844x390. Ada 11 soal Susun, dan 11 klip diputar saat dibisukan.
- Screenshot 390 dan 1280 dilihat.
- Uji lafal nama: Whisper mendengar "Here is Andi", "Here is Medan". "Budi" ditulis Whisper "booty": lafal Indonesianya
  benar, tetapi pendengar Inggris mengejanya begitu.

## 5. Batas

- Pembuatan klip lambat di CPU, sekitar 6-13 detik per kalimat termasuk uji Whisper. Urutannya: per level, sd dan
  kecil bersama dari level 1, dewasa terakhir. Rilis pertama memuat klip yang sudah selesai. Klip berikutnya ikut di
  rilis-rilis setelahnya. Kalimat yang belum punya klip belum punya tombol.
- 14.982 klip x 11 kB ≈ 165 MB di repositori.
- Lafal nama hanya dicek lewat transkrip Whisper, belum didengar manusia.
