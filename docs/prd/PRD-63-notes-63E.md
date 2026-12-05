# PRD-63 gelombang 63E: tiga pengukuran statis

Tanggal ukur: 2026-12-05. Semua angka dari skrip node murni, tanpa browser, tanpa server, tanpa mengubah atau menghapus berkas.

## E3. Gambar di atas 1 MB

Skrip: `tools/test-heavy-image-ratchet.mjs`. Menghitung berkas .png .webp .jpg .jpeg .gif di atas 1 MiB.
Folder yang dilewati: node_modules, .git, .hallmark, .claude.

- Jumlah hari ini: 75 berkas, 127,8 MB bersama.
- Batas (baseline) disimpan sebagai konstanta `BASELINE = 75` di dalam skrip. Angka ini hanya boleh turun.
- Bila jumlah naik, skrip keluar dengan kode 1. Bendera `--baseline N` menimpa konstanta, dipakai untuk membuktikan cek ini bisa gagal.
- Terbesar: mecha-rust-vulture-idle.webp 2,26 MB, mecha-cactus-marshal-idle.webp 2,19 MB, mecha-amber-wasp-idle.webp 2,09 MB. Sebagian besar ada di `assets/monster-anim/` dan `games/film/`.
- Skrip tidak mengonversi dan tidak menghapus apa pun. Pengecilan gambar adalah pekerjaan terpisah.

## E5. Gerbang yatim (gate yang tidak dijalankan CI)

Skrip: `tools/test-orphan-gates.mjs`, daftar: `tools/orphan-gates.json`.
Gerbang = `tools/qa-*.mjs`, `test-*.mjs`, `audit-*.mjs`, `test-*.py`.
Masuk CI = namanya muncul di `tools/ci-verify.sh`, di skrip yang disebut ci-verify.sh (satu tingkat), atau di `.github/workflows/*.yml`.

- Total gerbang: 288. Masuk CI: 85. Yatim: 203.
- `tools/run-gates.mjs` ada, tetapi tidak dipanggil ci-verify.sh maupun workflow, jadi tidak dihitung sebagai jalur CI.
- Semua 203 yatim ada di `orphan-gates.json` dengan keputusan `archive` atau `add-later`.
  Hanya 7 diberi alasan khusus (skrip tangkap layar, laporan, atau fixture, terbaca dari komentar kepala berkas) dan ditandai `archive`.
  Sisanya `add-later` dengan alasan "not reviewed". Belum ada yang ditinjau satu per satu.
- Cek gagal (kode 1) bila himpunan yatim di disk berbeda dari isi JSON, dan mencetak selisihnya.
  Gerbang baru yang tidak masuk CI harus didaftarkan atau dipasang ke ci-verify.sh. Gerbang yang dipasang harus keluar dari JSON.
- Dibuktikan: berkas kosong `tools/qa-zz-probe.mjs` membuat cek gagal dan menyebut nama berkasnya; setelah dihapus, cek lulus.
- Peringatan: kecocokan memakai nama berkas di teks, termasuk di komentar. Nama yang hanya disebut di komentar ci-verify.sh dihitung masuk CI.

## E8. Muatan skrip hub (index.html)

Skrip: `tools/report-hub-payload.mjs`. Hanya laporan, selalu keluar 0.

- 53 skrip lokal, total 2.105.046 byte (2055,7 KB).
- Semua 53 memakai `defer`. Yang memblokir parsing: 0 skrip, 0 byte.
- Lima terbesar:
  1. game.js, 589.310 byte
  2. games/data/battle-modes.js, 278.374 byte
  3. games/hub/g14-g16-trains.js, 248.757 byte
  4. games/data/poke-packages.js, 97.308 byte
  5. games/data/vfx-db.js, 77.631 byte
- Artinya: tidak ada skrip yang menahan render awal, tetapi 2 MB harus diunduh dan dijalankan sebelum hub interaktif.
  game.js sendiri sekitar 28 persen dari total.

## Pemasangan

`tools/ci-verify.sh` bagian statis menjalankan dua ratchet (E3 dan E5) tepat setelah `test-important-ratchet.mjs`. Laporan E8 tidak dipasang.
