# PRD-89: Tanda jawaban yang sama di semua game

Pemilik, 2026-12-14: "Kamu itu sangat tidak konsisten." Setiap jawaban, di setiap game, harus diberi tanda hijau bila
benar dan merah bila salah dipilih.

## 1. Temuan (diukur, kode v65.99-20261214i)

Pengukuran memakai gate baru `tools/qa-answer-marks.mjs`. Gate ini membaca warna akhir tombol bertanda di halaman
pemilik kelasnya, setelah semua aturan CSS diterapkan. Hasilnya 20 dari 46 tanda lolos.

| Game | Masalah |
|---|---|
| Pokémon Birds, Pokémon Run, Pokémon Bawah Laut, Ducky Volley, Selamatkan Kereta | Tanda benar/salah hanya isi 30 %. Pilihan ke-2 bawaannya merah dan pilihan ke-3 hijau, jadi tanda lebih lemah dari warna pilihan. Pada soal warna, aturan `.qc-col:nth-child(n)` (spesifisitas 0,3,0) menutupi tanda (0,2,0) sepenuhnya |
| Boss round (Birds, Run, Bawah Laut) | Pilihan salah hanya memudar seperti pilihan lain, tidak merah. `qa-prd40-boss` L5: 0 dari 16 pilihan salah merah |
| Indeks: soal sains `.sci-choice` dan kuis `.mq-choice` (G25) | Benar hijau 18 %, salah oranye 16 % (sengaja "bukan merah keras") |
| Indeks: `.g7-choice-btn` | Tiga definisi bertentangan. Yang menang mint pucat, sementara label diwarnai putih |
| Indeks: `.g13c-move-btn`, `.g15-slot` | Isi 38-55 % di atas latar gelap |
| Gym, kuis Duel Kartu `.gc-choice` | Salah dipilih menjadi abu-abu (`.was`). Pada soal tipe, warna tipe inline (api merah, rumput hijau) menang atas tanda |
| Mojo Chase `.mcq-btn` | Tanda benar `#e8f5e8` sama persis dengan warna bawaan pilihan ke-3. Salah hanya bergoyang |
| Kosakata (tes ukuran) dan Cek Kemampuan | Tanpa tanda sama sekali, diperbaiki lebih dulu (PRD-70 A5, PRD-53 L12) |

## 2. Aturan

- Benar: isi PEKAT hijau `#15803d` (teks putih 5,0:1), tepi `#bbf7d0`, teks putih.
- Salah dipilih: isi PEKAT merah `#b3261e`, tepi `#fecaca`, teks putih.
- Pada soal yang salah dijawab, jawaban benar juga diberi tanda hijau.
- Tanda harus menang atas warna pilihan, warna soal warna, dan warna inline (soal tipe).
- Halaman terang (Cek Kemampuan, Kosakata, UAE) boleh memakai latar hijau/merah muda dengan tepi dan teks hijau/merah
  tua. Pilihan di sana putih, jadi tanda tetap paling menonjol.

## 3. Hukum

| Hukum | Klaim | Merah dulu |
|---|---|---|
| M1-M3 (`qa-answer-marks.mjs`) | 46 tanda di 15 kelas tombol jawaban (termasuk 8 pada pilihan warna dan chip tipe inline) diisi pekat (alpha >= 0,9) dengan rona hijau/merah | v65.99i: 20/46. Mutasi: `!important` dihapus dari tanda Gym -> 44/46 |
| L5 (`qa-prd40-boss.mjs`) | Setiap pilihan salah yang diterima boss round berwarna merah pekat, opacity 1 | v65.99i: 0/16 |
| A5 (`qa-prd70-adult.mjs`) | 40/40 jawaban tes ukuran Kosakata bertanda, setiap kata punya tombol dengar | v65.99i: 0/40 |
| L12 (`qa-prd53-cek.mjs`) | Tidak ada jawaban berskor Cek Kemampuan tanpa tanda hijau/merah | v65.99i: Pola, Bentuk, Ingat tanpa tanda |

Gate disambung di `tools/ci-verify.sh` dan tag `marks` di `tools/run-gates.mjs`.

## 4. Batas jujur

Gate membangun tombol dengan kelas halaman lalu membaca warnanya. Ia tidak memainkan setiap game sampai soal muncul.
Jalur tanda per game diuji oleh gate game masing-masing (prd40, prd53, prd70, gt-rules, math-adventure). Game yang
menandai jawaban di kanvas (tanpa tombol DOM) tidak tercakup.
