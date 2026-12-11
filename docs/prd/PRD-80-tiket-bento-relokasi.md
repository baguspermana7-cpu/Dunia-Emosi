# PRD-80: Relokasi UAE sebagai dokumen perjalanan: boarding pass, kartu boarding, dan bento

Pemilik, 2026-12-10:
- "Taste uiux apps relokasi uae bener2 nggk punya taste design kamu. Ini slop sekali"
- "Ok yg tickets tapi saya mau yg lbh bagus"
- "Awal2 aja yg ok model ticket seterusnya masih slop"
- "Flat hambar designnya"
- Ditambah video referensi "Routine Tracker": "Ok tapi masih kurang, pelajari uiux ini dan adopt. Combine"

## 1. Masalah

Enam halaman Relokasi UAE memakai kulit permainan anak, yaitu Fredoka, tombol clay, butiran kertas, dan skyline kartun.
Itu tidak cocok untuk alat yang dipakai orang tua mengurus visa. Versi pengganti pertama, permukaan putih datar,
ditolak sebagai "hambar". Yang diterima pemilik hanya tiket di bagian atas Beranda.

## 2. Rancangan

Mockup FigCraft dibuat lebih dulu (B2 tiket, B3 bagian bawah dan halaman Visa) lalu dikirim ke pemilik. Setelah itu
video referensi dipelajari frame per frame. Referensi itu punya ciri:
- kartu bento besar bersudut lembut;
- angka raksasa (80 %, 5/5, $1,120);
- bar bertumpuk berwarna dengan legenda titik;
- pil hitam untuk status aktif;
- checklist dengan centang bulat hijau.

| # | Bagian | Isi |
|---|---|---|
| D1 | Lapisan | `games/uae/rl.css`, dimuat setelah `uae.css` di enam halaman (`<body class="rl">`). Skyline dimatikan di `uae-nav.js`, judul memakai Nunito 900, dan butiran serta tepi clay dibuang. |
| D2 | Boarding pass | Rute CGK ke AUH, tiga tanggal dari rencana keluarga, sisa hari, dan "selesai / total". Bar bertumpuk per jalur, ditambah legenda titik "Dokumen 0/21, Visa 0/42, Koper 0/57, SIM 0/11". |
| D3 | Kartu boarding | "Mulai dari sini" punya stub gradien modul berisi "Langkah 24 dari 42" dan cip jalur, lalu garis sobek. Tombol tepat setelah judul, supaya "Buka langkah ini" muncul di layar pertama di atas bilah tab. |
| D4 | Bento jalur | Lima kartu: ubin ikon mengilap, persen besar (28 px), nama, bar warna jalur, dan hitungan. Dilarang selebar baris karena tidak punya progres. |
| D5 | Checklist | "Yang dikerjakan sekarang" jadi satu kartu. Tiap baris punya centang bulat 44 px (tombol "Tandai selesai"; teksnya tetap ada untuk pembaca layar dan terjemahan), titik warna jalur, dan judul langkah. |
| D6 | Halaman alat | Kepala halaman bergradien modul gelap (teks putih >= 5,15:1). Panel memakai permukaan bento, angka ringkasan besar, dan centang bulat yang hijau saat selesai. |
| D7 | Lanskap | Pada 844x390, tiket dan kartu boarding berdampingan, supaya tombol mulai tetap terlihat. |

## 3. Hukum

| Hukum | Bukti |
|---|---|
| T1 tiket: CGK/AUH, tiga tanggal terisi, hari, total sama dengan hitungan tracker, 4 segmen | `tools/qa-prd80-ticket.mjs` |
| T2 enam halaman: tanpa skyline, tanpa Fredoka, tanpa butiran, tanpa tepi clay (gradien boleh) | sama |
| T3 bento: 5 kartu tidak bertumpuk, tinggi >= 64 px; persen >= 24 px sama dengan hitungan; dengan progres nyata: Dokumen 3 langkah = 14 %, Visa 3 langkah = 7 %, Koper 5 barang = 9 %, SIM 2 langkah = 18 % | sama |
| T4 teks kepala tiket >= 4,5:1 di titik gradien tergelap dan terterang | sama |
| T5 label tiket diterjemahkan di EN | sama |
| T6 0 galat, 0 geser ke samping, 390x844 dan 1280x800 | sama |
| T7 kepala halaman alat bergradien modul; teksnya dan teks stub >= 4,5:1 di setiap titik | sama |
| T8 halaman alat (Dokumen, Visa, Koper): progres tampil sebagai satu angka raksasa (>= 36 px, di dalam ubinnya pada 320 px) dengan "dari N" kecil; teks lengkap tetap "N dari M", dan "N of M" di EN | sama |

## 4. Hasil

- `qa-prd80-ticket`: kode lama (v65.82) 12 lolos, 26 gagal. Kode baru lolos semua; angkanya ada di bagian 6.
- Temuan gate lama selama pengerjaan, semuanya diperbaiki di kode, bukan di gate:
  - `qa-prd59-uae` L24: tombol "Buka langkah ini" ada di bawah bilah tab, dan klik mengenai tab Koper. Tombol
    sekarang tepat di bawah judul.
  - L1 (lanskap): tombol mulai di luar layar. Diselesaikan dengan D7.
  - L23: "Langkah", "dari 42", dan aria-label segmen belum diterjemahkan.
  - L26-L28: label 11-13 px, sekarang semua >= 14 px.
  - L35: Nunito 900 terpotong oleh line-height 1,15.
  - `qa-prd59-audit` A2: data tersimpan yang rusak memunculkan "NaN" hari, sekarang "-".
  - A10: baris lompatan ada di 1.394 px, sekarang di bawah kartu boarding.
  - `qa-prd59-ux` U5: centang pertama di Koper tertutup bilah bawah, sekarang kepala halaman lebih ringkas.
- Hukum lama yang dicabut atau diubah, dengan alasan dari pemilik:
  - `qa-prd76-material` M1 (butiran kertas) dan M2 (muka clay) dicabut untuk halaman `body.rl`. Pemilik menolak kulit
    clay di Relokasi ("slop sekali"). Hukum itu tetap berlaku untuk English Adventure.
  - `qa-prd67-uae-depth` F1/F4 (scene skyline) dicabut untuk `body.rl` dengan alasan yang sama. F2 (keragaman warna)
    tetap diukur.

## 5. Batas

- Persen bento dihitung dari mesin yang sama dengan hitungan teks. Untuk SIM, persen hanya mencakup langkah, bukan
  skor latihan teori.
- Video referensi adalah aplikasi desktop. Yang diadopsi adalah bahasa visualnya (bento, angka besar, bar bertumpuk,
  centang bulat), bukan tata letak desktopnya.
- Persen Visa, Koper, dan SIM dengan progres nyata ditambahkan ke T3 pada 2026-12-11.
- T8 (2026-12-11): angka progres raksasa di halaman alat, ciri "angka besar" dari video referensi yang sebelumnya hanya ada di Beranda. Kode lama gagal 6 dari 6 cek ukuran.
- Selera pemilik belum terbukti sampai pemilik melihat hasilnya di HP.

## 6. Angka gate

Semua dijalankan pada kode baru (port 8097), 390x844, 844x390, dan 1280x800 sesuai gate masing-masing.

| Gate | Hasil |
|---|---|
| `qa-prd80-ticket` | 47/0 (kode lama v65.82: 12/26). Mutasi persen Koper ke 0 gagal: "0 %, want 9 %". |
| `qa-prd59-uae` | 176/0 |
| `qa-prd59-audit` | 123/0 |
| `qa-prd59-ux` | 36/0 |
| `qa-prd59-koper-who` | 18/0 |
| `qa-prd59-ban` | 9/0 |
| `qa-prd65f-exam` | 64/0 |
| `qa-prd65-sim-feedback` | 51/0 |
| `qa-prd67-uae-depth` | 58/0 |
| `qa-prd69-uae-ui` | 49/0 |
| `qa-prd74-shell-palette` | 60/0 |
| `qa-prd76-material` | 29/0 |
| `qa-prd77-cheerful` | 36/0 |
| `qa-prd78-rows` | 30/0 |
| `qa-prd79-save` | 19/0 |
| `qa-prd62-bengkel` | 25 PASS. Jendela sampel H-c ditambah karena flake yang memblok deploy v65.82 di CI (sekali 2 gambar, sekali 8 gambar pada kode yang sama). Hukumnya tetap. |

Setelah push v65.83, CI shard 1 menangkap `qa-responsive-matrix`, yang tidak saya jalankan lokal:
- "Rp 22.590.000" 24 px meluap di 320 px.
- Teks khusus pembaca layar ditulis dengan kelas buatan sendiri, bukan `.u-vh` yang dikenali gate.

Perbaikannya:
- angka mengecil dengan `clamp(18px, 5.6vw, 24px)` dan boleh pindah baris;
- teks tersembunyi memakai `.u-vh`.

Hasil `qa-responsive-matrix` untuk halaman UAE: 216/0. Kode v65.83 di CI: 16 gagal.

