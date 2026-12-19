# PRD-95: Mojo Swoptops kejar-kejaran lebih seru

Owner 2026-12-19: "... juga mojo buat lebih seru super keren".

## Isi

Semua tambahan ada di `games/mojo-chase.js` dan `games/mojo-chase.css`. Kontrol tidak berubah. Animasi hanya memakai
transform dan opacity.

- **Beruntun.** Lencana "BERUNTUN" menghitung bintang berturut-turut.
  - Setiap 5 bintang ada hadiah besar: 3 bintang, turbo pendek, dan semburan sinar.
  - Tabrakan mengembalikan hitungan ke 0.
- **Nyaris berantai.** Nyaris kedua dalam 5 s menampilkan "Nyaris x2!", dengan percikan di sisi yang dilewati dan
  dorongan kamera kecil.
- **Kata besar** di tengah jalan: NGEBUT, BERUNTUN, SALIP, TANGKAP, HEBAT.
  - Ukurannya tidak pernah melebihi lebar layar (`min(..., 11vw)`).
  - Sebelumnya "BERUNTUN 10!" terpotong di ponsel 390 px.
- **Dorongan kamera** (zoom kecil) saat turbo, nyaris, dan finis.
- **Jejak per kendaraan** saat turbo, dan bintang emas setelah beruntun 3.
- **Finis pelan.** Finis dan tangkapan berjalan lambat sejenak, dengan kipas sinar (alpha 0,3) dan hujan bintang.
- **Gerak dikurangi:** tanpa zoom, guncang, atau jeda pukulan. Lencana dan kata besar tetap ada sebagai pudar.

## Hukum dan bukti

Gate `tools/qa-mojo-seru.mjs` ada di CI.
- Kode lama: merah ("slows undefined", "celT NaN", tanpa lencana).
- Kode baru: 63/0.

| Hukum | Isi | Bukti |
|---|---|---|
| L1 | Fitur teramati dalam permainan nyata di 390x844, 844x390 dan 1280x800 | 5 dari 6 per ukuran; jejak turbo dicek terpisah |
| L2 | Kualitas | 0 galat, 0 emoji, tanpa kata "bounce/spring" |
| L3 | Kelancaran | median 59,9 fps saat main di ketiga ukuran (idle 59,9) |
| L4 | Gerak dikurangi | zoom 0, guncang 0, hitStop 0; lencana tampil; ketukan tetap pindah jalur |
| L5 | Tampilan | screenshot dilihat; lencana di kartu hasil dan kata yang menabrak HUD lanskap sudah diperbaiki |

Gate Mojo lama dibandingkan pada pohon lama dan baru:
- `qa-mojo-jump`: lulus 33/33 di 6 run.
- `qa-mojo-chase`, `qa-mojo-fx`, `qa-mojo-scene-life`: gagal sama persis di kedua pohon. Penyebabnya beban mesin
  (pemeriksaan frame 4x CPU dan timeout).
- `qa-mojo-chase-atmos` (orphan): pohon lama timeout sebelum sampai ke cek "no DOM layer", jadi belum bisa dibandingkan.

## Perbaikan v66.12: tombol suara menutup jam

Di layar mendatar (844x390 dan 1280x800), tombol suara mengambang dari `data/page-mute.js` menutup jam, sehingga "00:"
terpotong.
- Penyebab: lapisan HUD Mojo memakai `pointer-events:none`. Uji `elementFromPoint` di `onScreen()` menembus lapisan
  itu, jadi jam tidak dianggap tampil.
- Perbaikan: elemen dalam daftar `data-avoid` cukup diuji tampil, tanpa uji `elementFromPoint`. Halaman Mojo kini
  mendaftarkan `.mc-timer` dan `.mc-streak`.
- Hukum HUD di `tools/qa-mojo-seru.mjs`: tombol suara tidak menimpa jam atau lencana di ketiga ukuran. Pohon lama merah
  di 844x390 dan 1280x800.
