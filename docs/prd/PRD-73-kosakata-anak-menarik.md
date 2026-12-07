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
| K1 | Rantai gambar | Gambar kata sendiri, lalu gambar bank, lalu gambar yang digambar dari kata itu, lalu (khusus anak, langkah "Kata baru") gambar dari kalimat contoh yang tercetak tepat di bawahnya. Ubin huruf hanya bila semua itu kosong. |
| K2 | Pita adegan | Kartu pelajaran anak (Anak kecil, Anak SD) diberi pita adegan di bagian atas: taman, matahari terbit, kota, kelas, kamar. Satu adegan per unit, memudar ke permukaan kartu, bergeser pelan (diam bila pengguna memilih gerak dikurangi). Hanya dekorasi: tidak ada teks di atasnya. Adegan malam dan adegan ramai tidak dipakai (langit malam di belakang gambar matahari terbaca salah). |
| K3 | Stiker huruf | Ubin huruf yang tersisa pada mode anak menjadi stiker: bingkai putih, miring sedikit, titik terang. |
| K4 | Dewasa | Tidak berubah: tanpa pita, tanpa gambar kalimat. |

## 3. Hukum

| Hukum | Bukti |
|---|---|
| C1 kartu anak memuat pita adegan unitnya (gambar termuat, 0 permintaan gagal); kartu dewasa tidak | `tools/qa-prd73-kid-deco.mjs` |
| C2 kata bank tanpa gambar sendiri menampilkan gambar kalimat contohnya (Kata umum 2: minimal 2 dari 3 kata pertama), tidak pernah ubin huruf bila kalimatnya punya gambar | sama |
| C3 pita tidak pernah berada di bawah teks: kata Inggris dan artinya mulai di bawah bagian pekat pita, termasuk pada soal pertama | sama; mutasi pita 90 % membuatnya merah |
| C4 0 galat halaman, 0 geser ke samping, di 390x844 dan 844x390 | sama |

## 4. Hasil (2026-12-07)

`qa-prd73-kid-deco` 10/0 (pohon live: 6/4, C1 dan C2 merah; mutasi tinggi pita 90 %: C3 merah). Screenshot Anak SD
(potret dan lanskap) dan Anak kecil dilihat.
