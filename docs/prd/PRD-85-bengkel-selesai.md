# PRD-85: Bengkel Balok, sisa butir "nanti" selesai

Menutup butir "Tetap nanti" PRD-84 yang masuk akal: memindah seluruh menara, membalik wajah, dan panah papan ketik di tab lembar wajah.
Gerbang: `tools/qa-prd85-bengkel-selesai.mjs`. Gerbang PRD-84 tetap berlaku.

## 1. Pindah menara
- Alat baru "Menara" di rel (id `menara`, `aria-pressed`), di samping "Pindah". Menyeret satu balok memindah semua balok yang bersambung dengannya
  (tetangga atas, bawah, kiri, kanan, berantai) beserta setiap wajah dan tanda yang menempel pada salah satunya. Balok yang terpisah tidak ikut.
- Satu gerakan = satu langkah urungkan (`core.move` dipanggil sekali). Alat "Pindah" lama tetap memindah satu balok saja.
- "Menara" = kelompok balok yang bersambung, bukan hanya yang ditumpuk di atas balok yang disentuh. Diambil dari balok mana pun, hasilnya sama.

## 2. Balik wajah
- Tombol "Balik wajah" (`face-flip`) di bilah ukuran wajah. Mencerminkan wajah kiri-kanan di sekitar pusatnya (`scale(-1, 1)` pada kanvas).
- Disimpan sebagai `flip: true` pada stempel wajah (tidak ditulis bila tidak dibalik). Lolos simpan dan muat ulang; satu langkah urungkan.
- Inti (`bengkel-balok-core.js`) tidak diubah: `patch` menyalin bidang, `validStamp` mengabaikan bidang yang tak dikenal, `serialise` menyimpan stempel utuh.
- Memutar wajah tidak dibuat: wajah punya atas dan bawah (mulut, topi), jadi putar 90 derajat hanya membuatnya tampak rusak.

## 3. Panah papan ketik di tab lembar
- Tab "Siap pakai" dan "Racik" kini pola tablist: Kiri dan Kanan berpindah dan berputar, Home ke tab pertama, End ke tab terakhir.
  Fokus dan pilihan bergerak bersama; hanya tab terpilih yang `tabindex=0`; `aria-controls` menunjuk panel.

## 4. Hukum (gerbang)
L1 menara: semua blok bergeser dengan selisih sama, wajah ikut, balok lepas tetap, satu urungkan memulihkan semua, Pindah lama masih satu balok.
L2 balik: bendera `flip` menyala; masker wajah (piksel yang berbeda dari balok kosong di bawahnya) setelah dibalik cocok dengan masker semula yang dicerminkan, IoU minimal 0,8 dan lebih tinggi dari IoU tanpa cermin; urungkan membatalkan; dibalik lagi lalu muat ulang, tetap terbalik. Riwayat urungkan memang tidak disimpan lintas muat ulang (PRD-62), dan urungkan melepas pilihan wajah, jadi anak memilih wajah lagi sebelum membalik.
L3 tab: Kanan, Kanan (berputar), Kiri, Home, End; fokus, `aria-selected`, panel, dan tabindex sepakat setiap kali.
L4 tiga ukuran (390x844, 844x390, 1280x800): semua tombol rel dan tombol balik berukuran minimal 48 px dan di dalam jendela; 0 galat halaman.

## 5. Batas jujur
- L2 hijau setelah gerbangnya diperbaiki (2026-12-13). Versi pertama membandingkan seluruh potongan termasuk bayangan balok yang tidak simetris,
  jadi angkanya 2,6 kali, bukan 3. Sekarang yang dibandingkan hanya masker wajah: IoU 0,846 tercermin. Merah dibuktikan dengan mematikan
  `g.scale(-1, 1)`: IoU tercermin 0,359, tanpa cermin 1,000, gagal. Dua kesalahan gerbang lain ikut diperbaiki: `flip === false` padahal
  urungkan mengembalikan stempel tanpa kolom `flip`, dan urungkan sesudah muat ulang (riwayat tidak disimpan).
- `restore()` kini menolak simpanan dengan `flip` yang bukan boolean (`games/data/bengkel-balok-core.js`).
- PRD-82 K4 menghitung tombol gagang: kini 4 (kecil, besar, hapus, balik), semua minimal 48 px.
- Alat kedelapan membuat rel kiri membungkus jadi dua kolom di HP tegak; CSS di bawah 430 px kini memakai tombol 48 px dengan jarak 4 px (satu kolom). Bilah ukuran wajah membungkus jadi dua baris di kertas sempit.
- Fisika roboh tidak dibuat. Balok menempel di kisi tanpa gaya, jadi "roboh" berarti menambah mesin baru (gravitasi, titik berat, animasi jatuh,
  aturan urungkan untuk keadaan yang berubah sendiri) yang membuat urungkan dan simpan tidak lagi deterministik. Bukan perubahan kecil, jadi ditunda.
- Menara yang dipindah boleh menimpa balok lain di tujuan, sama seperti Pindah satu balok sejak PRD-82.
- Seret diuji dengan mouse asli dan papan ketik asli di Chrome tanpa kepala; perangkat sentuh nyata belum.
- Berkas: `games/bengkel-balok.{html,js,css}`, `games/data/bengkel-balok-core.js`, `tools/qa-prd85-bengkel-selesai.mjs` (dipasang di `tools/ci-verify.sh`), `tools/qa-prd82-bengkel-wajah.mjs` (K4), `docs/prd/README.md`, PRD ini. Rilis v65.95-20261213a.
