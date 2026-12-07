# PRD-74: Shell aplikasi satu bahasa desain (Kebun Pagi)

Pemilik, 2026-12-07: audit UI/UX menyeluruh, "substantial transformation", sistem desain yang konsisten, WCAG 2.2 AA,
keyboard, reduced motion, tanpa mengubah fungsi.

## 1. Audit (diukur, 35 halaman game + hub, 390x844 dan 1280x800)

- Dua sistem warna bertabrakan:
  - Palet "Kebun Pagi" (`games/dunia-palette.css`, keputusan pemilik 2026-12-06, ungu dan panel navy dilarang) baru
    dipakai 8 halaman.
  - Tombol bersama `games/du-buttons.css` (15 halaman) masih ungu `#8B5CF6` dengan hijau neon `#22c55e`.
  - Hub `style.css`: token `--brand` ungu, 167 literal ungu.
- Shell (layar yang dilewati setiap anak dan orang tua) paling parah:
  - Mode dan Nama: panel navy-ungu dengan pilihan ungu.
  - Pengaturan: panel navy-ungu dengan tombol ON ungu.
  - Gerbang orang tua: panel slate navy.
  - Peta: tombol Beranda ungu, kartu "main berikutnya" ungu, zona Menara Memori lila.
  - Cek Kemampuan: tinta ungu, pilihan dan isian ungu.
- Label peta terpotong di tengah kata: "Kemampua / n", "Pertarunga / n", "Matematika", "Petualangan", "Selamatkan".
- 40 elemen yang bisa diketuk (33 ubin peta, 2 kartu mode, dll.) adalah `div onclick`, tidak bisa diraih keyboard.
- Lapisan sinema `.dcine` (z-index 2147483000, cahaya dan daun jatuh) tergambar di atas dialog Pengaturan dan gerbang
  orang tua.
- Pilihan umur di Cek Kemampuan terbungkus 2 + 1.

## 2. Rancangan

| # | Bagian | Isi |
|---|---|---|
| D1 | Token | `--brand*` di hub menjadi teal Kebun Pagi. Variabel `--du-purple*` tetap bernama sama (semua halaman tetap jalan) tetapi nilainya teal; `--du-green*` menjadi hijau daun (label putih >= 4,9:1, dulu 2,3:1); `--du-ink` menjadi arang hangat. |
| D2 | Mode dan Nama | Layar kertas hangat, kartu putih bergaris tipis, pilihan teal; judul Main Sendiri teal, Main Berdua berry. |
| D3 | Pengaturan | Lembar kertas dengan judul, tombol tutup, dua kelompok baris, saklar sungguhan (`role="switch"`, `aria-checked`, kata ON/OFF tetap), tombol Selesai. Fokus pindah ke lembar; Escape menutup. Warna saklar dari CSS, bukan gaya inline. |
| D4 | Gerbang orang tua | Kartu kertas, tombol tahan dengan isian teal muda, pilihan jawaban kartu putih. |
| D5 | Peta | Tombol Beranda dan suara: kartu kertas bergaris. Kartu "main berikutnya": tinta arang, tombol main teal. Menara Memori: clay teal-mint (bentuk clay dari mockup pemilik tetap). Nama ubin hanya patah di antara kata. |
| D6 | Keyboard | Setiap `div onclick` mendapat `role="button" tabindex="0"`; Enter dan Spasi menekannya; satu cincin fokus teal untuk keyboard saja. |
| D7 | Dialog di atas sinema | Selama Pengaturan atau gerbang orang tua terbuka, lapisan `.dcine` disembunyikan. |
| D8 | Cek Kemampuan | Semua ungu ke Kebun Pagi; umur satu baris tiga. |

Dunia game (Pokemon, kereta, film) tetap memakai seni dan warnanya sendiri; ini bukan shell.

## 3. Hukum

| Hukum | Bukti |
|---|---|
| S1 tidak ada permukaan shell yang ungu (teks, latar, garis, gradien; rona 235-300, saturasi >= 25 %, alfa >= .15; gambar dan latar layar penuh tidak dihitung) | `tools/qa-prd74-shell-palette.mjs`, 7 keadaan x 2 ukuran |
| S2 tidak ada kata yang terpotong di dua baris pada label peta dan tombol | sama |
| S3 target sentuh >= 44 px, 0 geser ke samping, 0 galat halaman | sama |
| S4 semua yang bisa diketuk bisa diraih keyboard | sama |
| S5 selama dialog terbuka tidak ada lapisan sinema di atasnya | sama |

## 4. Hasil (2026-12-07)

- Kode lama (HEAD v65.76): 47/13. Merah di S1 (7 keadaan), S2 (5 kata), S4 (35 dan 26 ubin, 2 kartu mode), S5 (3).
- Kode baru: 60/0.
- Screenshot dilihat: hub (peta, mode, nama, pengaturan, gerbang orang tua), Cek Kemampuan, Selamatkan Kereta,
  Museum Kereta, Balapan Kereta.

## 5. Belum (sengaja)

- Kulit game sendiri masih memakai ungu di beberapa layar menu game, misalnya:
  - kartu terpilih dan chip di Selamatkan Kereta;
  - chip Pengaturan di Balapan Kereta;
  - tombol cari di Museum;
  - latar Film Anak.

  Ini dunia game, bukan shell. Bila pemilik mau, satu PRD per game.
- `style.css` masih memuat ungu di layar dalam game hub (G1-G24). Gate S1 hanya mengukur shell.
