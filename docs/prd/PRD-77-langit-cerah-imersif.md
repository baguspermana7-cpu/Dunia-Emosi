# PRD-77: Palet "Langit Cerah" dan tampilan lebih imersif untuk English Adventure dan Relokasi UAE

Pemilik, 2026-12-10:
- "Sempurnakan dulu uiux agar lebih bagus. Gunakan figcraft utk design."
- "Lebih detail, texturenya, shader, lightingnya lebih immerse. Dan UIUX implement all trick and best practice"
- "Buat warnanya lebih cheerful jangan theme coklat atau cream semacamnya"

## 1. Masalah

- Palet "Kebun Pagi" (PRD-69B) bertumpu pada kertas krem `#FAF6EE`, tinta coklat arang, bayangan coklat, dan tepi
  kuning-krem. Beranda Relokasi memakai coklat tua untuk judul, tombol, dan bingkai. Pemilik menolak coklat dan krem.
- Gedung di scene UAE hanya bidang depan. Sisi samping dan atapnya tidak tampak, jadi kota terasa seperti tempelan.
  Langitnya oranye di cakrawala.
- Ilustrasi kelas English hanya punya cahaya rata, tanpa sumber cahaya.
- Di layar lebar, beranda English adalah satu kolom 760 px, dan setengah layar bawahnya kosong.

## 2. Rancangan (mockup FigCraft dulu, lalu kode)

Mockup dibuat dengan `figcraft-cli` (frame relokasi-390, english-390, english-1280), dilihat, lalu dikirim ke pemilik.

| # | Bagian | Isi |
|---|---|---|
| P1 | Palet | `games/dunia-palette.css` menjadi "Langit Cerah". Satu sumber untuk 8 halaman: latar `#F2F8FF`, permukaan putih, tinta `#15314B` (12,5:1), tinta kedua `#4A6278` (5,9:1), aksi `#1866C7` (teks putih 5,6:1), dan aksen matahari, koral, berry, daun. Semua pasangan teks >= 4,5:1, diukur. |
| P2 | Bayangan | Semua bayangan coklat (`rgba(92,60,18)`, `rgba(90,60,20)`) menjadi biru dingin `rgba(30,80,140)`. Butiran kertas diwarnai biru keabu-abuan, bukan coklat. |
| P3 | Warna modul | Dokumen biru, Visa berry, Koper toska, Dilarang koral, SIM hijau, Beranda kuning. Teks dan tombol Beranda memakai biru aksi. Hue antarmodul tetap >= 30 derajat terpisah (PRD-67). |
| P4 | Volume scene | Gedung UAE punya sisi samping yang menjauh (gelap, di sisi yang membelakangi matahari) dan atap datar yang terang. Langit biru cerah sampai cakrawala, kabut kebiruan, awan putih, rumput hijau dengan sorot, jalan abu-abu. |
| P5 | Cahaya kelas | Dua berkas cahaya dari jendela melintasi gambar (blend screen) dan bergeser pelan; berhenti di `prefers-reduced-motion`. Ada genangan cahaya hangat di sisi jendela dan vignette lembut di sudut. `prefers-contrast: more` membuang semuanya. |
| P6 | Layar lebar | Beranda English >= 1000 px menjadi dua kolom: gambar dan judul di kiri; kartu Lanjut, profil, dan tile alat di kanan. Gambar meregang setinggi kolom kanan, jadi tidak ada celah. |
| P7 | Sentuhan | Tile yang ditekan turun ke tepinya (transform saja). Hover mengangkat tile hanya di pointer halus. Ikon sedikit berputar saat hover. Semuanya mati di reduced motion. |

## 3. Hukum

| Hukum | Bukti |
|---|---|
| C1 layar pertama 8 halaman: piksel coklat/krem (hue 15-50, saturasi 12-70 %, terang 18-97 %, gambar raster disembunyikan) <= 3 %; latar dan kartu langit atau putih | `tools/qa-prd77-cheerful.mjs` |
| C2 scene: >= 10 sisi gedung dan >= 4 atap terang | sama |
| C3 kelas: berkas cahaya (screen), genangan cahaya, bergeser; diam di reduced motion | sama |
| C4 English 1280: gambar kiri, Lanjut kanan di atas, celah kolom kanan <= 24 px, tile selesai dalam 800 px | sama |
| C5 0 galat, 0 geser ke samping, 390x844 dan 1280x800 | sama |

## 4. Hasil (2026-12-10)

- `qa-prd77-cheerful`: kode lama (v65.79) 17 lolos dan 31 gagal. Contohnya C1 English 390: 48,36 % piksel coklat/krem,
  dan latarnya `rgb(250, 246, 238)`. Kode baru: 48/0.
- Gate menangkap dua sisa krem selama pengerjaan:
  - latar Kosakata (`kosakata.css` punya gradien krem sendiri), 17,11 % lalu menjadi 0,1 %;
  - tab Beranda aktif, yang mencampur kuning matahari ke latar sehingga menjadi krem. Sekarang memakai biru aksi.
- `qa-prd67-uae-depth` F2 (>= 3 kelompok warna di layar pertama) sempat gagal di 5 tampilan:
  - Gedung biru punya hue yang sama dengan langit, jadi tidak menambah kelompok warna. Separuh gedung biru kini
    kuning matahari.
  - Koper lanskap (tanpa scene) kehilangan warna kedua setelah latar krem hilang. Tombol tanggal kuning kini mengisi
    seluruh area ketuk 48 px.

  Hasilnya 64/0.
- `qa-prd67-english-depth` F6 melarang hover yang mengangkat tile, jadi efek itu dibuang. Hanya ikon yang berputar
  saat hover. Hasilnya 21/0.
- Token uang/peringatan `#8A5300` terbaca coklat, diganti amber `#A94A08` (5,19:1 di latar kuningnya, 5,72:1 di putih).
- Regresi lolos:

  | Gate | Hasil |
  |---|---|
  | `qa-prd76-material` | 47/0 |
  | `qa-prd69-uae-ui` | 49/0 |
  | `qa-prd69-english-ui` | 30/0 |
  | `qa-prd59-uae` | 176/0 |
  | `qa-prd59-ux` | 36/0 |
  | `qa-prd59-audit` | 123/0 |
  | `qa-prd59-ban` | 9/0 |
  | `qa-prd60-english` | 58/0 |
  | `qa-prd66a-compose-page` | 35/0 |
  | `qa-prd74-shell-palette` | 60/0 |
  | `qa-prd65f-exam` | 64/0 |
  | `qa-prd65-sim-feedback` | 51/0 |
- Screenshot 390 dan 1280 dilihat: Relokasi, Dokumen, Visa, Koper, SIM, English, Kosakata.
- C1 mengukur dengan gambar raster disembunyikan (meja kayu di lukisan kelas bukan warna tema). Batas saturasinya
  70 %: koral cerah (75 %) bukan coklat.

## 5. Batas

- Cahaya kelas adalah lapisan CSS di atas gambar raster yang sudah ada; gambarnya sendiri tidak dilukis ulang.
- Pasir gurun dan batang palem tetap kuning dan coklat, karena memang begitu warna aslinya di UAE. C1 memberi ruang
  3 % untuk keduanya.
- Halaman lain Dunia Emosi (peta hub, game) tidak memuat palet ini dan tidak berubah.
