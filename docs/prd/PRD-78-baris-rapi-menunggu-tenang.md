# PRD-78: Baris daftar UAE rapi di layar lebar, status "menunggu" tidak merah

Pemilik, 2026-12-10: "Continue improve more" (lanjutan PRD-77).

## 1. Masalah (ditemukan dari screenshot 1280 dan 1000)

- `games/uae/uae.css` membatasi `.u-wrap p, .u-wrap li` ke 72ch di layar >= 1000 px. Batas baca itu dimaksudkan
  untuk prosa, tetapi juga mengenai setiap baris daftar: langkah Dokumen dan Visa, barang Koper, aturan Dilarang,
  tahap Peta SIM, dan jadwal Peta alur. Hasilnya 238 baris berhenti 130 px sebelum tepi daftarnya. Tombol info tidak
  sejajar dengan angka di judul bagian, dan kartu tahap SIM lebih sempit dari kartu di atasnya.
- Langkah yang hanya menunggu langkah sebelumnya ditulis dengan merah galat `#B3261E`: label "Menunggu" di Peta SIM
  dan "Tunggu langkah N dulu" di Dokumen dan Visa. Perjalanan yang baru dimulai tampak seperti 9 sampai 31 masalah.

## 2. Rancangan

| # | Isi |
|---|---|
| P1 | Batas 72ch hanya untuk `p` dan butir daftar prosa (`ul`/`ol` tanpa kelas). Baris daftar berkelas membentang selebar daftarnya. |
| P2 | Status menunggu memakai tinta kedua `#4A6278` (5,56:1 di `#E8F1FB`, 6,35:1 di putih). Label "Menunggu" di SIM diberi garis putus-putus, jadi terbaca "belum waktunya", bukan "salah". Merah tetap untuk peringatan sungguhan. |

## 3. Hukum

| Hukum | Bukti |
|---|---|
| R1 di 1280x800 dan 1000x800, setiap baris daftar yang memuat tombol, tautan, input, atau tag membentang selebar daftarnya (selisih <= 2 px) | `tools/qa-prd78-rows.mjs` |
| R2 butir daftar prosa tetap punya batas baca | sama |
| R4 label menunggu tidak berwarna merah (hue < 20 atau > 340 derajat, saturasi > 40 %) | sama |
| R3 0 galat halaman, 0 geser ke samping | sama |

## 4. Hasil (2026-12-10)

- Kode lama: R1 gagal di 12 dari 12 tampilan (238 baris terpotong 130 px). R4 gagal di 6 tampilan: Dokumen 14, Visa 31,
  SIM 9 label merah `rgb(179, 38, 30)`. Kode baru: 30/0.
- Satu hukum awal dibuang: "garis jadwal Peta alur berisi warna". Hukum itu sudah lolos di kode lama (garisnya sudah
  berisi warna pucat), jadi tidak membuktikan apa-apa.
- Screenshot dilihat: Dilarang 1280, Peta SIM 1280 dan 390, Visa 390.

## 5. Batas

- R2 hanya berjalan bila halaman punya daftar prosa tanpa kelas. Di 6 halaman ini belum ada, jadi R2 belum pernah
  diuji pada isi nyata.
- Baris panjang di 1280 sekarang bisa sampai sekitar 95 karakter per baris. Itu judul langkah, bukan paragraf.
