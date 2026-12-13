# OWNER_RULES_ALL_GAMES.md — aturan pemilik yang berlaku lintas game

Dokumen ini menyaring komentar pemilik (sampai 2026-12-13) menjadi aturan. Dasarnya kalimat pemilik:
"semua comment general untuk improvement itu berlaku untuk semua game yang sedang dikerjakan".

- **Bagian A:** aturan umum. Wajib untuk setiap game, baru maupun lama, setiap kali game itu disentuh.
- **Bagian B:** matriks. Untuk tiap game: aturan mana yang berlaku, sudah dipenuhi, atau tidak relevan.
- **Bagian C:** aturan yang khusus satu game. Jangan dipaksakan ke game lain.

Setiap aturan mencantumkan asal komentarnya. Jika ada gate, gate-nya juga dicantumkan. Aturan tanpa gate harus
dibuktikan dengan tangkapan layar yang benar-benar dilihat, ditambah hukum yang merah dulu sebelum hijau
(lihat `adr-0005-gates-are-the-proof.md`).

Dokumen terkait yang tetap berlaku:
- `DESIGN.md` (token, tipografi, yang dilarang);
- `documentation and standarization/GAME_LAYOUT_STANDARD.md`;
- `COLOR-PALETTE.md`;
- `TRAIN_PVP_LAYOUT.md` (khusus Balapan Kereta);
- `VFX_ENGINE_STANDARD.md`;
- `docs/prd/PRD-87-duel-kartu-material.md` (brief material, sumber aturan A5).

---

## A. Aturan umum

### A1. Larangan visual (berlaku mutlak, mengalahkan brief apa pun)
- Tidak ada emoji di antarmuka atau isi permainan. Gate: `tools/audit-no-emoji.mjs`.
- Tidak ada garis putih (white outline atau ring) di sekeliling sprite, kartu, bar atau gambar.
- Tidak ada ungu atau violet, cast navy, glassmorphism, hijau neon, aurora, atau angka di petak kaca. Rona dicek per
  rentang hue, bukan per string hex.
- Tidak ada efek terangkat saat hover (hover lift). Umpan balik sentuh memakai keadaan tekan (pressed).
- Perempuan dan anak perempuan hanya tampil berhijab, termasuk avatar, foto, dan wajah pilihan pemain.
- Wajah pilihan pemain di Duel Kartu hanya trainer laki-laki. Pemilik 2026-12-13: "nggak perlu ada pilihan avatar
  perempuan".
- Asal: aturan pemilik di PRD-PRD sebelumnya; ditegaskan lagi 2026-12-13.

### A2. Pemain dua orang di satu layar: kursi tidak pernah berpindah
- Setiap pemain punya tempat tetap selama satu permainan. Saat giliran berganti, hanya penanda giliran yang pindah
  (panel menyala, kartu dan soal menghadap pemain aktif). Pemain tidak pernah bertukar tempat duduk.
- Tidak ada layar "berikan HP ke X" di antara giliran.
- Dua kartu atau jagoan yang beradu harus berhadapan lurus: satu kolom di layar tegak, satu baris di layar lebar.
  Diagonal hanya untuk babak bonus Legenda.
- Tata letak mengikuti game masing-masing:
  - meja berhadapan atas-bawah, dengan sisi atas diputar 180 derajat, untuk game kartu atau papan (contoh: Garasi
    Tempur, Duel Kartu);
  - berdampingan untuk balapan (`TRAIN_PVP_LAYOUT.md`).
- Asal: "pemain 1 tetap di bawah dan pemain 2 di atas ... pelajari Garasi Tempur" (2026-12-13).
- Gate: `tools/qa-prd81-gym-card.mjs` (hukum kursi tetap).

### A3. Alur masuk: mode dulu, lalu nama, lalu pilihan
- Urutannya: pilih mode (Petualangan atau Lawan Teman) lebih dulu.
- Lawan Teman: isi nama pemain 1 dan pemain 2 (maksimal 12 huruf) dan pilih wajah, lalu tiap pemain memilih
  tim/paket.
- Petualangan: pilih tim, lalu level atau lawan.
- Nama dan wajah disimpan per anak.
- Asal: "setelah pemilihan mode langsung pilihan pvp atau adventure, pvp ada isian nama" (2026-12-13).

### A4. Setiap kejadian penting diumumkan, dan urutannya benar
- Kejadian yang mengubah papan harus diumumkan dengan pita lewat yang besar: kalah atau K.O., pergantian jagoan,
  serangan sangat efektif, serangan yang ditahan perisai, kombo, bangkit, bonus, cuaca, tidur.
  - Kata besar, satu baris keterangan, selebar layar, sekitar 1,4 detik.
  - Easing dipasang per segmen, jangan satu kurva untuk seluruh timeline.
- Tampilan mengikuti urutan kejadian, bukan keadaan akhir mesin:
  - yang kalah tetap terlihat (HP 0) sampai pengumumannya selesai, baru penggantinya maju;
  - perubahan yang tak terlihat (HP tidak turun karena perisai) harus dijelaskan dengan kata-kata.
- Asal: "kartu saya tiba-tiba ganti", "harusnya saat kalah ada notifnya", "banner lewat K.O. atau event lainnya",
  "kena serangan tapi healthbar tidak berkurang" (2026-12-13).
- Gate: `qa-prd81` (pita K.O. di tengah waktu, jagoan pingsan masih HP 0 saat K.O.).

### A4b. Akhir pertandingan dan pilihan pemain
- Kalau ada babak bonus, pertandingan selesai sesudah babak itu. Langkahnya:
  1. hitungan akhir (skor utama + bonus) menentukan pemenang;
  2. perayaan pemenang 2-3 detik;
  3. kembali sendiri ke menu awal.
- Tidak ada tombol "main lagi" yang melanjutkan permainan.
- Kalau kehilangan jagoan meninggalkan lebih dari satu pilihan, pemain sendiri yang memilih penggantinya. Komputer
  memakai aturan lamanya.
- Soal babak bonus untuk dua pemain berdiri sendiri-sendiri: banyak-banyakan, tidak saling rebut.
- Asal: komentar pemilik 2026-12-13 (Duel Kartu). Berlaku untuk setiap game dengan babak bonus atau tim jagoan.

### A4c. Ruang untuk bertahan
- Satu pukulan tidak boleh menumbangkan jagoan yang masih penuh, walau jawabannya benar dan cepat.
- Evolusi, naik level, atau penguatan harus sempat terjadi selama satu duel.
- Bukti: simulasi mesin game itu, dengan hukum merah sebelum hijau.
- Asal: pemilik 2026-12-13 (Duel Kartu, "HP dan serangan sama"). Berlaku untuk setiap game dengan HP dan serangan.

### A4d. Huruf yang sudah ditaruh bisa diambil lagi
- Setiap game susun huruf atau kata yang menerima huruf salah ke kotak jawaban wajib punya dua cara memperbaiki:
  - ketuk huruf di kotak untuk mengembalikannya ke bank;
  - tombol "Hapus" (minimal 48 px) untuk mengosongkan semuanya.
- Game yang menolak huruf salah sebelum ditaruh boleh tanpa tombol ini.
- Status 2026-12-13:
  - Kosakata: ditambah di v65.99c, gate qa-prd60 K8.
  - tk-quiz: sudah ada, ketuk kotak.
  - Ejaan Inggris dan Mojo: menolak huruf salah.
- Asal: pemilik 2026-12-13, "nggak ada tombol clear atau kembalikan huruf yang salah".

### A4e. Selalu ada jalan ke Beranda
- Setiap halaman game dan halaman menu game punya tombol Beranda (ikon rumah, 48 px) di bilah atas, di samping
  tombol kembali. Tombol ini membuka `../index.html`.
- Judul yang tidak muat disembunyikan, bukan dipotong.
- Asal: pemilik 2026-12-13, English Adventure, "g ada tombol home".
- Ditambahkan di English Adventure dan Kosakata, v65.99d.

### A5. Material dan hierarki (brief PRD-87)
- Kerangka tata letak dan alur tidak diubah. Yang ditingkatkan hanya lapisan visual.
- Tidak ada ruang mati atau kotak kosong. Zona dek, tangan, HUD dan rel memakai wadah berbingkai.
- Fokus: kartu atau objek aktif, bar HP dan tombol utama di atas ornamen latar.
- Permukaan berlapis, dengan urutan: tekstur dasar, bevel atau bayangan dalam, bingkai ornamen, isi, cahaya aktif.
  - Tekstur dari CSS ditambah ornamen SVG buatan sendiri.
  - Tidak ada gambar dari luar.
- Tombol tebal ber-bevel dengan keadaan tekan yang jelas.
- Cahaya kelangkaan dan cahaya aktif dibedakan.
- Angka (serangan, HP, biaya) ada di lencana kontras tinggi: minimal 14 px di arena dan minimal 10 px di tangan.
- Semua nilai dari token bersama `games/data/dunia-material.css`. Tidak ada warna atau ukuran lepas per game.
- Asal: brief pemilik 2026-12-13 (PRD-87), dinyatakan berlaku untuk semua game.

### A6. Gerak: kecil, di dalam bingkai, ringan
- Objek tidak terbang keluar dari bingkainya saat beraksi. Yang dipakai gerak mikro: sentakan beberapa px dan skala
  sedikit.
- Gerak hanya memakai transform dan opacity. Tidak ada box-shadow atau filter yang dianimasikan tiap frame tanpa
  henti.
- `prefers-reduced-motion` dihormati: pakai fade pendek.
- Asal: "pokemon jangan keluar dari frame saat menyerang, micro movement animated aja" (2026-12-13).
- Gate: `qa-prd81` (0 klon terbang).

### A7. Ketepatan isi
- Bentuk atau gambar yang dinamai harus benar.
  - Evolusi harus mengganti gambar (spesies berikutnya, Mega atau Gigantamax dengan gambar resminya).
  - Tidak ada "Super X" atau "Mega X" yang memakai gambar biasa.
- Tahap tanpa bentuk baru disebut naik kekuatan, bukan evolusi.
- Keseimbangan permainan tidak boleh berubah diam-diam. Hukum kemenangan per level harus tetap di rentangnya.
- Asal: "evolusinya jangan sekedar super, bentuknya nggak berubah", "ada mega tapi gambar nggak berubah, cek semua,
  accurate" (2026-12-13).
- Gate: `tools/test-gym-card-engine.mjs` (K14, K2).

### A8. Suara latar
- Setiap layar permainan yang panjang punya musik latar.
  - Pakai trek yang sudah ada di game saudaranya.
  - Volume 20-30 %.
  - Ikuti setelan Suara orang tua.
  - Berhenti di layar hasil, saat keluar, dan saat tab disembunyikan.
- Asal: "tidak ada backsound, pakai backsound pertarungan gym, volume 20-30 %" (2026-12-13).
- Gate: `qa-prd81` (trek gym 20-30 %).

### A9. Tampilan wajah dan status
- Setiap pemain dan lawan punya wajah (avatar) di HUD.
- HP ditulis dengan angka ("HP x / y") dan bar yang cukup tebal.
- Status (perisai, tenaga) tampil di kedua sisi.
- Asal: "kenapa tidak ada gambar avatar trainer, healthbar sangat kurang" (2026-12-13).

### A10. Cara kerja
- Pemain dan orang tua tidak menguji. Saya yang menguji di browser untuk setiap ukuran: 390x844, 844x390, 1000x656,
  1280x800, 800x1280.
- Setiap keluhan menjadi hukum di gate yang merah dulu: pada kode lama, atau pada mutasi yang disengaja.
- Pakai ulang mesin dan modul yang ada. Jangan membuat ulang.
- Setiap rilis menaikkan token, membangun ulang manifest offline, lalu menjalankan CI statis dan gate browser.

---

## B. Matriks per game

Keterangan:
- **S** = sudah dipenuhi, dengan versi.
- **B** = berlaku, belum dikerjakan (masuk antrean).
- **-** = tidak relevan untuk game itu, dengan alasan singkat di bawah tabel.

| Aturan | Duel Kartu (gym-card) | Pertarungan Pokemon (gym lama) | Legenda Mengamuk | Garasi Tempur | Bengkel Balok | Balapan Kereta PvP | Blippi Race (game1) |
|---|---|---|---|---|---|---|---|
| A1 larangan visual | S (v65.96-97); B: warna tipe ungu, PRD-87 87a | B: audit rona | S | B: audit rona | B: pot ungu dan hijau neon (PRD-88) | B: audit | S |
| A2 kursi tetap | S v65.96 | - | S (dua panel tetap) | S (acuan) | - | S (TRAIN_PVP_LAYOUT) | - |
| A3 mode, nama, pilihan | S v65.96 | B: nama tidak ada | - | B: tanpa isian nama | - | B: cek nama | - |
| A4 pengumuman dan urutan | S v65.97, tanpa kilasan v65.99 | B: KO dan ganti jagoan | S (paling cepat) | B | B: umpan balik tiap ketukan, Jatuhkan | B | - |
| A5 material PRD-87 | B: 87a-87f | B | B | B | B: PRD-88 | B | - |
| A6 gerak mikro dalam bingkai | S v65.97 | B: audit serangan | S | B: audit | S (Jatuhkan transform saja) | - | - |
| A7 ketepatan isi | S v65.97 | B: Mega dan evolusi | S | B | - | - | - |
| A8 musik latar | S v65.96 | S (sumber trek) | B: ikut trek duel | B: cek | B: cek | B: cek | B: cek |
| A9 wajah dan status | S v65.96 | S | S | B: cek | - | S | - |
| A10 cara kerja | berlaku semua | berlaku semua | berlaku semua | berlaku semua | berlaku semua | berlaku semua | berlaku semua |

Alasan sel yang tidak relevan:
- **A2/A3 tidak berlaku untuk Pertarungan Pokemon lama dan Bengkel Balok:** keduanya hanya untuk satu pemain.
- **A3 tidak berlaku untuk Legenda:** Legenda adalah ronde bonus di dalam duel, jadi nama sudah ada dari duel.
- **A4-A7 tidak berlaku untuk Blippi Race:** balapan tanpa kartu atau jagoan. Lapisan cuacanya diatur di game1
  (`qa-blippi-race-weather.mjs`).
- **A6/A7 tidak berlaku untuk Balapan Kereta:** gerak balapan memang melintasi layar, dan tidak ada evolusi.
- **A9 tidak berlaku untuk Bengkel Balok:** tidak ada lawan dan tidak ada HP.

---

## C. Aturan khusus satu game (jangan dipaksakan ke game lain)

### Duel Kartu
- Soal Legenda: masing-masing pemain punya soal sendiri, banyak-banyakan (menggantikan soal bersama, 2026-12-13).
- Bingkai mengikuti tahap evolusi: perunggu, perak, emas, Mega, Gigantamax.
- Nama jurus di tangan disembunyikan; tampil saat kartu dibuka.
- Lagu gym Pertarungan Pokemon.

### Bengkel Balok
- Jatuhkan: satu langkah urungkan, deterministik, dengan garis tanah.
- Rel alat satu kolom di HP tegak, sehingga alat kesembilan masuk ke rel kanan.

### Balapan Kereta
- Tata letak berdampingan sesuai `TRAIN_PVP_LAYOUT.md`, bukan atas-bawah.

### Blippi Race
- Hujan hanya di Taman Air, angin di lintasan lain, dan lapisan cuaca di bawah HUD.

---

## Pemeliharaan
- Komentar umum baru dari pemilik masuk ke bagian A di rilis yang sama.
- Matriks B diperbarui saat aturan dipenuhi, dengan versi rilisnya.
- Komentar yang hanya untuk satu game masuk ke bagian C dan ke PRD game itu.
