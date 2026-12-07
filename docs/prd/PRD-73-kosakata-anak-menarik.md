# PRD-73: Kosakata anak diberi gambar dan dekorasi

Pemilik, 2026-12-07: "Klw level anak itu juga kasih gambar atau dekorasi agar menarik", lalu "Polish more".

## 1. Masalah (diukur)

- Bank kata yang dikirim: 6.415 kata. 336 punya gambar sendiri. 1.738 lainnya bisa diberi gambar yang dibuat dari kalimat
  contohnya (`EnglishArt.plan`, misal "The cat is sleeping" memberi kucing). 4.341 tidak punya apa-apa.
- Kata tanpa gambar tampil sebagai ubin huruf besar ("W" untuk wonderful) di kartu putih polos. Untuk anak, kartu ini
  terasa datar.

## 2. Rancangan

| # | Bagian | Isi |
|---|---|---|
| K1 | Gambar kalimat | Khusus anak, langkah "Kata baru": kalimat contoh membawa gambarnya sendiri DI DALAM kotak kalimat ("We go to school" memberi gambar sekolah). Tidak pernah di tempat gambar kata: "to" bukan sekolah. Percobaan pertama menaruhnya di tempat kata dan screenshot memperlihatkan salah arti ("trial" dengan daun kalender "Hari ini" di lanskap, saat kalimatnya tersembunyi). Bila kotak kalimat disembunyikan (kartu pendek, lanskap), gambarnya ikut tersembunyi. |
| K2 | Pita adegan | Kartu pelajaran anak (Anak kecil, Anak SD) diberi pita adegan di bagian atas: taman, matahari terbit, kota, kelas, kamar. Satu adegan per unit, memudar ke permukaan kartu, bergeser pelan (diam bila pengguna memilih gerak dikurangi). Hanya dekorasi: tidak ada teks di atasnya. Adegan malam dan adegan ramai tidak dipakai (langit malam di belakang gambar matahari terbaca salah). |
| K3 | Stiker huruf | Ubin huruf pada mode anak menjadi stiker: bingkai putih tebal, titik terang, bayangan. |
| K4 | Dewasa | Tidak berubah: tanpa pita, tanpa gambar kalimat. |

## 3. Hukum

| Hukum | Bukti |
|---|---|
| C1 kartu anak memuat pita adegan unitnya (gambar termuat, 0 permintaan gagal); kartu dewasa tidak | `tools/qa-prd73-kid-deco.mjs` |
| C2 kalimat contoh anak membawa gambarnya di dalam kotak kalimat (Kata umum 2: minimal 2 dari 3 kata pertama, terlihat di potret); tempat gambar kata tidak pernah memuat gambar kalimat; di lanskap gambar ikut tersembunyi | sama; v65.73 merah (gambar di tempat kata) |
| C3 pita tidak pernah berada di bawah teks: kata Inggris dan artinya mulai di bawah bagian pekat pita, termasuk pada soal pertama | sama; mutasi pita 90 % membuatnya merah |
| C4 0 galat halaman, 0 geser ke samping, di 390x844 dan 844x390 | sama |

## 4. Hasil (2026-12-07)

`qa-prd73-kid-deco` 10/0. Merah dulu: v65.72 6/4 (C1, C2), v65.73 8/2 (C2: gambar kalimat di tempat kata), mutasi
tinggi pita 90 %: C3 merah, aturan grid yang menimpa `display: none` lanskap: C2 merah. Screenshot Anak SD
(potret dan lanskap) dan Anak kecil dilihat.
