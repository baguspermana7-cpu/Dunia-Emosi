# PRD-93: Bengkel Balok, wajah gambar dari lembar pemilik

Owner 2026-12-19: "Crop wajah ini dengan sempurna, masukkan ke pilihan wajah di Bengkel Balok"; "lebih dari 100, misal
96 ada versi a dan b"; "harus animated, mata kedip, mulut"; "hilangkan angkanya, di game ada indikasi nomor berapa tapi
di gameplay tidak muncul"; "filter 1-25, 26-50 dst, dan versi A, B, C"; "wajah yang sekarang di game anggap versi A,
jangan dihilangkan"; "jangan terpotong atau ada sisa garis, pastikan clean"; "warna jangan berubah"; "super halus".

## Isi

- **Versi A**: 72 wajah gambar-vektor yang sudah ada (PRD-82, PRD-88), tetap, diberi nomor 1-72 di pemilih.
- **Versi B**: lembar bergaris tepi gelap, 124 wajah.
- **Versi C**: lembar mengkilap, 138 wajah.
- Sel bertanda G (wajah gabungan puluhan + satuan) berisi dua wajah: `51a` wajah puluhan, `51b` wajah satuan.
  - C: semua 38 sel G dipecah.
  - B: hanya sel G yang menggambar dua wajah dengan dua mulut (24 sel). Sel G yang menggambar satu wajah gabungan
    dengan satu mulut tetap satu wajah.

## Pemotongan (`tools/bengkel-faces/`)

- `cut-b.py` dan `cut-c.py`: piksel lembar sendiri.
  - Angka label dan tanda G dihapus.
  - Garis grid dan kabut latar (alfa 1-40) dihapus: garis = deretan abu-abu tipis >= 41 px.
  - Bentuk abu-abu yang tebal (kepala kucing C45, rambut C90) tetap.
  - Tiap wajah membawa tepi antialias aslinya (1-2 px).
- Label 63 di lembar C tercetak di atas mulutnya. Ujung mulut yang terlihat memberi lebar dan letaknya, lalu bibir
  diambil dari wajah 54 (bibir merah muda yang sama). Hanya wajah ini yang memakai donor.
- `parts.py`: lapisan animasi.
  - **base**: wajah apa adanya. Di bawah pupil yang bisa melirik, putih mata diisi dari putih di sekitarnya
    (inpainting), karena putihnya bergradasi dan isian datar tampak sebagai cakram.
  - **pupil**: pupil beserta kilaunya. Bergeser sejauh putih di kiri dan kanannya (`room`). Pupil yang menyentuh garis
    tepi mata tidak melirik; mata itu hanya berkedip.
  - **kelopak**: warna bingkai mata itu sendiri dan garis bulu mata dari tinta wajah itu. Turun dari atas saat berkedip.
  - **mulut**:
    - komponen terpisah terbawah di tengah (kacamata hitam di atas mulut tidak terpilih);
    - atau lidah merah muda yang ditumbuhkan lewat garis mulutnya (mulut B yang menyatu dengan garis mata).
    - Mulut memanjang ke bawah dari tepi atasnya saat bicara, tertawa atau menguap, jadi selalu menutupi dirinya sendiri.
- Atlas `games/assets/bengkel-faces/faces-{b,c}.webp` WebP lossless. Pembuktian round-trip: setiap piksel yang terlihat
  sama persis (`exact True`).
- Data: `games/data/bengkel-faces.js`.

## Di game

- Pemilih wajah, tab Siap pakai:
  - tombol versi A B C dan nomor 1-25 / 26-50 / 51-75 / 76-100;
  - rentang kosong mati (A tidak punya 76-100);
  - nomor tampil di pojok tiap kartu.
- Wajah gambar disimpan sebagai `parts.pic` (mis. `C51a`). `core.validParts` menerima `pic` yang cocok dengan
  `^[BC](100|[1-9][0-9]?)[ab]?$`.
- Jadwal hidup sama dengan wajah lain (`faceState`): kedip, lirik, bicara, menguap, kaget, senang, mengantuk.
- Nomor tidak pernah digambar di balok.

## Hukum dan bukti

Gate: `tools/qa-bengkel-pic-faces.mjs`, 9/9. Pada pohon lama 1/9 merah.
- P1: tombol filter >= 48 px.
- P2: A 72, B 124, C 138. Tiap kartu B/C bernomor dan gambarnya berbeda.
- P3: rentang mati, isi rentang sesuai nomornya.
- P4: muat di 390x844, 844x390 dan 1280x800, tanpa gulir samping.
- P5: C51a menempel dengan ketukan sungguhan dan tetap ada setelah muat ulang.
- P6: 79 frame berbeda dalam 8 s, dan 0 angka ditulis di kanvas. Pohon lama: 1 frame.
- P7: 0 galat.

Gate lama yang menghitung 72 preset sekaligus (K1 PRD-82, N28 PRD-88) kini menghitung lintas rentang.

## Fase 2 (v66.10): lebih seru

Owner 2026-12-19: "Tambahkan feature2 atau improve uiux agar lebih bagus dan seru".

- **Tertawa saat menempel.** Wajah yang baru ditempel tertawa selama 1,3 s: mata menyipit dan mulut buka-tutup cepat.
  Berlaku untuk wajah gambar dan wajah vektor. Dengan gerak dikurangi, tawanya hanya wajah senang (ganti keadaan), tanpa buka-tutup.
- **Terakhir dipakai.** Baris di atas lembar wajah memuat maksimal 8 wajah yang terakhir ditempel anak itu, yang
  terbaru di depan. Simpanannya per anak (`avatarScopedSet('bengkel-face-recent')`). Baris bergulir ke samping.
  - Kartunya menulis versi dan nomor (misalnya C51a), karena barisnya campuran versi.
  - Wajah racikan tidak masuk karena tidak punya nomor.
- **Acak.** Tombol "Acak" memilih satu wajah secara acak dari versi dan rentang nomor yang sedang tampil.

Hukum di gate yang sama:
- P8: wajah yang baru menempel `happy` dengan minimal 3 bukaan mulut berbeda dalam 0,8 s, lalu tenang lagi.
- P9: baris Terakhir urut terbaru dulu, tetap ada setelah muat ulang, dan ketukannya memilih wajah itu.
- P10: Acak memberi minimal 3 wajah berbeda dalam 8 ketukan, semuanya C 51-75, dan tombolnya >= 48 px.
