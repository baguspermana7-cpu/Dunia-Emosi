# PRD-76: Material, cahaya, dan tekstur untuk English Adventure dan Relokasi UAE

Pemilik, 2026-12-08: "Game inggris itu dan relokasi dll itu kurang detail texture, shader, lighting dll. Kurang".

## 1. Masalah

- English Adventure dan semua halaman UAE (Relokasi, Dokumen, Visa, Koper, Dilarang, SIM) adalah DOM/CSS tanpa WebGL.
  Semuanya memakai kit `u-*` dari `games/uae/uae.css`.
- PRD-67 sudah memberi warna per tool, scene skyline, dan tepi bawah tebal. Tetapi:
  - setiap permukaan masih satu warna rata, tanpa arah cahaya;
  - latar halaman polos;
  - scene skyline digambar dengan satu warna per bentuk: tanpa sisi terang atau gelap, tanpa kabut, tanpa pantulan.
- Bahasa visual yang sudah disetujui pemilik adalah clay terang di peta hub (DESIGN.md, "claymorphism"). Yang kurang
  hanya cahaya dan tekstur. Tidak dibuat dunia visual baru.

## 2. Rancangan

| # | Bagian | Isi |
|---|---|---|
| D1 | Tekstur | Satu tile noise 160 px (SVG `feTurbulence`, data URI), dirasterisasi sekali. Dipasang sebagai lapisan latar `body` dan bar atas/bawah, ikut menggulir. Tidak memakai lapisan fixed (pelajaran blank-on-scroll v3.23). Di atas scene, butirannya netral (grayscale) supaya warna gedung tidak bergeser. |
| D2 | Cahaya di clay terang | Kartu, panel, langkah, opsi, tombol, dan tile kata diberi kilau putih dari atas yang memudar (`--u-lit`), tepi atas terang, dan garis gelap tipis di bawah (`--u-rim`). Kedalaman tetap dari tepi bawah solid, bukan dari tumpukan blur. |
| D3 | Cahaya di permukaan gelap | Tombol aksi, kartu "Lanjut", dan chip jenis soal diberi bayangan di bagian bawah (`--u-shade`), tidak diterangi di atas. Teks putih tetap >= 4,5:1. |
| D4 | Lingkaran ikon | Titik specular di kiri atas (`--u-spec`) dan bayangan di bawah, seperti tombol clay di hub. |
| D5 | Scene UAE | Matahari bergradien dengan pendar radial. Lapisan gedung jauh di belakang kabut (perspektif udara). Setiap gedung: fasad bergradien (lebih gelap ke tanah), sisi yang membelakangi matahari berbayang, tepi yang menghadap matahari bersinar, kaca dengan pita pantulan, garis lantai. Awan dengan perut berbayang. Bukit pasir dengan puncak terang. Batang palem bergradien, palem punya bayangan di tanah. Jalan bergradien. |
| D6 | Spesifisitas | Aturan bersama memakai `:where()` sehingga bobotnya satu kelas. Wajah milik halaman (kartu "Lanjut" juga `.u-btn`) selalu menang. |
| D7 | Aksesibilitas | `prefers-contrast: more` membuang butiran. Cetak membuang cahaya dan bayangan. |

## 3. Hukum

| Hukum | Bukti |
|---|---|
| M1 latar setiap halaman (English, soal English, Relokasi, Dokumen, SIM) memuat butiran | `tools/qa-prd76-material.mjs` |
| M2 setiap permukaan clay yang terlihat punya lapisan cahaya dan tepi atas terang; setiap lingkaran ikon punya titik specular | sama |
| M3 scene: >= 10 gedung bergradien, >= 10 tepi sisi matahari, pendar matahari, kabut jauh | sama |
| M4 teks putih di permukaan gelap >= 4,5:1, diukur dari pixel render di dalam kotak teks | sama |
| M5 `prefers-contrast: more` tanpa butiran; 0 galat; 0 geser ke samping; 390x844 dan 1280x800 | sama |

## 4. Hasil (2026-12-08)

- Kode lama: merah, M1-M3 gagal di semua halaman. Kode baru: 47/0.
- M4 menangkap regresi sungguhan selama pengerjaan. Kartu "Lanjut" turun dari 6,1:1 ke 2,56:1 karena aturan kilau
  tombol terang (spesifisitas 0,3,0) menimpa kartu teal yang juga `.u-btn`. Diperbaiki dengan D6.
- `qa-prd67-uae-depth` F2 (layar pertama >= 3 kelompok warna) sempat gagal di 844x390. Penyebabnya diukur per lapisan:
  - pola jendela dan gradien fasad menurunkan bucket biru 180 derajat dari 2,42 % ke 1,41 %;
  - bayangan palem dan sorot rumput yang kecoklatan menggeser hue hijau.

  Diperbaiki: jendela dan fasad disetel ulang, bayangan dibuat hijau tua, butiran scene netral, sorot rumput dibuang.
  Hasilnya 64/0, bucket biru 1,75 %.
- Regresi lolos:

  | Gate | Hasil |
  |---|---|
  | `qa-prd69-uae-ui` | 49/0 |
  | `qa-prd69-english-ui` | 30/0 |
  | `qa-prd67-english-depth` | 21/0 |
  | `qa-prd59-uae` | 176/0 |
  | `qa-prd59-ux` | 36/0 |
  | `qa-prd59-audit` | 123/0 |
  | `qa-prd59-ban` | 9/0 |
  | `qa-prd65f-exam` | 64/0 |
  | `qa-prd65-sim-feedback` | 51/0 |
  | `qa-prd60-english` | 58/0 |
  | `qa-prd66a-compose-page` | 35/0 |
  | `qa-prd74-shell-palette` | 60/0 |

- Screenshot 390 dan 1280 dilihat.

## 5. Batas

- Ini cahaya dan tekstur pada UI 2D, bukan shader WebGL. Halaman-halaman ini adalah alat (daftar langkah, soal); layar 3D
  akan membebani tablet ter-throttle tanpa menambah kegunaan.
- Ilustrasi kelas di English Adventure adalah gambar raster yang sudah ada dan tidak diubah.
