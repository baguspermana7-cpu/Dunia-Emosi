# PRD-70: English untuk dewasa, cepat sampai mahir

Pemilik, 2026-12-06: "Kosakata kok masih 649. Kan saya bilang harus ada 15000-20000. Dan ada level orang dewasa
(untuk istri saya rancang metode belajar yg cocok dan agar bisa ahli dalam waktu cepat)".

## 1. Keadaan sekarang (diukur)

- Kosakata: 649 kata yang punya gambar dan klip (`english-adventure.html` ubin Kosakata). Bank 20.000 (PRD-66B)
  belum dibangun. Data dewasa di mesin pelajaran: 5.083 kalimat, 3.221 cocok untuk Rangkai.
- Tingkat "Dewasa" hari ini hanya memilih kalimat percakapan di UAE. Belum ada tes awal, belum ada target, belum ada
  jadwal harian, belum ada ukuran kemajuan.
- Aturan pemilik, diperbarui 2026-12-06 sore: suara bahasa Inggris boleh ("Saya berubah pikiran iya ada TTS" dan
  "Yg butuh tts itu english aja"). Klipnya dibuat lebih dulu dan diperiksa (PRD-71), diputar lewat `DuniaVoice`, bisa
  dibisukan per anggota keluarga, dengan kecepatan 0,8x untuk latihan dengar. Tidak ada suara Indonesia.

## 2. Anggapan (pemilik boleh mengubah)

- Pengguna: orang dewasa Indonesia yang pindah ke Abu Dhabi. Tujuannya hidup sehari-hari dan berurusan dengan
  sekolah, klinik, bank, pemilik rumah, toko, taksi, dan kantor.
- Waktu: 20 menit sehari, 6 hari seminggu.
- Target "mahir": tahu 3.000 kata paling sering (menutup sekitar 90-95 % kata dalam percakapan sehari-hari).
  Itu cukup untuk B1. Lanjutannya menuju B2 dengan 8.000 kata. Kecepatan 20 kata baru per hari berarti 3.000 kata
  dalam sekitar 5 bulan.

## 3. Metode (dasar: penelitian pemerolehan kosakata dan pengulangan berjarak)

| # | Bagian | Isi | Kenapa |
|---|---|---|---|
| M1 | Tes awal 5 menit | Tes ukuran kosakata ya/tidak per pita frekuensi (1k, 2k, 3k, 5k, 8k, 11k, 14k, 20k). Ada kata palsu untuk mengoreksi tebakan. Hasilnya perkiraan jumlah kata dikenal dan titik mulai. | Tidak membuang waktu pada kata yang sudah dikenal |
| M2 | Inti harian | 20 kata baru sesuai urutan frekuensi dari titik mulai, ditambah ulangan yang jatuh tempo (penjadwal pengulangan berjarak, interval tumbuh dari tingkat ingat) | Kata paling sering = manfaat paling besar per jam |
| M3 | Kata dalam kalimat | Tiap kata punya contoh kalimat dan terjemahannya. Kartu ulangan berupa kalimat dengan kata rumpang (isi kata yang hilang), bukan kata lepas. | Mengingat makna dan pemakaian sekaligus |
| M4 | Dua arah | Mengenali (Inggris ke arti) lalu menghasilkan (Indonesia ke Inggris, mengetik). Kata dianggap kuat bila benar di arah menghasilkan. | Menghasilkan lebih sulit dan lebih tahan lama |
| M5 | Merangkai | 5 kalimat Rangkai tingkat R4-R5 per hari dari kata yang sedang dipelajari | Latihan membuat kalimat |
| M6 | Situasi UAE | Paket percakapan: sekolah, klinik, apotek, bank, sewa rumah, supermarket, taksi, kantor, visa. Tiap paket: 30 kata kunci, 15 kalimat, satu dialog untuk disusun. | Langsung terpakai |
| M7 | Tata bahasa ringkas | 40 pola kalimat paling sering (kala, tanya, perbandingan, kata depan). Tiap pola: satu penjelasan pendek dalam bahasa Indonesia dan 5 contoh. Diuji lewat Rangkai. | Hanya yang dibutuhkan untuk berbicara |
| M8 | Bacaan bertingkat | Teks pendek yang 95 % katanya sudah dikenal. Ketuk kata untuk melihat artinya, dan kata itu masuk antrean ulangan. | Masukan yang dapat dipahami |
| M9 | Ukur | Perkiraan jumlah kata dikenal, pita CEFR (A1 sampai B2), menit belajar, hari beruntun. Tes ulang mingguan 3 menit. | Kemajuan terlihat |

Sesi 20 menit: ulangan (8 menit), 20 kata baru (6 menit), Rangkai 5 kalimat (3 menit), satu bacaan atau satu dialog
situasi (3 menit). Sesi bisa dihentikan kapan saja dan dilanjutkan.

## 4. Data yang dibutuhkan

- Bank kata PRD-66B. Tahap B1 (3.000 kata) adalah syarat jalur dewasa. B2 sampai B4 (20.000 kata) menambah pita
  lanjutan.
- Contoh kalimat: pasangan Inggris-Indonesia berlisensi bebas (Tatoeba, CC BY 2.0 FR), dicatat sumbernya. Bila
  tidak ada pasangan, kalimat ditulis dan disepakati dua sumber, sama seperti arti kata (PRD-66 §5.3 langkah 3-4).
- Tes awal: 8 pita x 10 kata nyata, ditambah 20 kata palsu yang dibuat dari pola ejaan bahasa Inggris dan
  dipastikan tidak ada di kamus.

## 4b. Satu sumber bersama (pemilik 2026-12-06: "Integrate to soal engine ... scalable dan shared")

- Bank kata = `games/data/english-bank.js` (`window.EnglishBank`), berkas tingkat `games/data/vocab/level-NN.js`
  dimuat malas. Tidak ada daftar kata per game.
- Soal kata (arti Inggris ke Indonesia, sebaliknya, kalimat rumpang) dibuat lewat `SoalEngine`
  (`registerPack`/`registerGenerator`), sehingga ikut aturan bersama: validasi, tanpa ulang per anggota keluarga,
  dan profil per game. Kosakata, jalur dewasa, Ejaan, dan game arkade membaca sumber yang sama.
- Penjadwal ulangan (M2) dibuat sekali sebagai modul bersama dan dipakai Kosakata serta jalur dewasa.
- Menambah 20.000 kata = menambah berkas tingkat, tanpa mengubah kode.

## 5. Hukum

| Hukum | Bukti |
|---|---|
| D1 tes awal: jawaban "tahu semua" pada pita 1k-3k lalu "tidak" setelahnya memberi perkiraan 2.500-3.500 dan titik mulai di pita 3k; jawaban "ya" untuk kata palsu menurunkan perkiraan | uji node dengan jawaban buatan |
| D2 penjadwal: kata yang benar tiga kali beruntun muncul lagi paling cepat 6 hari kemudian; kata yang salah muncul lagi di sesi yang sama | uji node dengan jam palsu |
| D3 sesi harian berisi 20 kata baru, ulangan yang jatuh tempo, 5 Rangkai, 1 bacaan; selesai dalam 15-25 menit pada pengguna simulasi | gate browser dengan ketukan sungguhan |
| D4 bacaan: bagian kata yang belum dikenal <= 5 % untuk pengguna dengan 1.000 kata dikenal | uji node atas teks dan kata |
| D5 kemajuan tersimpan per anggota keluarga dan tetap ada setelah dimuat ulang serta saat luring | gate browser |
| D6 suara hanya lewat `DuniaVoice` (0 panggilan `speechSynthesis`), bisu dihormati, 0 permintaan audio 404 | gate browser (`qa-prd71-voice` diperluas ke layar dewasa) |
| D7 a11y: target >= 48 px, kontras >= 4,5, tidak ada geser ke samping di 390x844, 844x390, 1280x800 | qa-game-a11y + gate baru |

## 6. Tahap

1. 70A: tes awal, penjadwal, dan sesi harian di atas bank yang sudah ada (649 kata ditambah kata kalimat dewasa),
   supaya jalur bisa dipakai segera.
2. 66B-B1: bank 3.000 kata (lihat PRD-66). Jalur dewasa memakai bank ini begitu lolos.
3. 70B: paket situasi UAE dan 40 pola tata bahasa.
4. 70C: bacaan bertingkat.
5. 66B-B2 sampai B4: 8.000, 14.000, lalu 20.000 kata. Tiap tahap rilis sendiri dan hanya bila hukumnya hijau di CI.

## 6b. Hasil 70A (2026-12-06)

- Kosakata, pilihan "Dewasa": panel tes ukuran kosakata muncul setelah bank termuat. Sejak PRD-70A2 (2026-12-07)
  tes menanyakan arti: 4 pilihan arti bahasa Indonesia ditambah "Belum tahu", 8 kata per tingkat, berhenti cepat
  bila dua tingkat terakhir di bawah 0,3. Skor per tingkat `(benar - salah / 3) / 8`. Hasilnya: perkiraan kata
  dikenal dan titik mulai (tingkat pertama di bawah 0,8). Tes ulang bisa kapan saja.
- Sesi hari ini: 20 kata baru bank yang belum pernah dilihat, urut peringkat dari titik mulai. Tiap tiga kata:
  kenal (arti, contoh kalimat), lalu dicek; lalu putaran kalimat rumpang, mengetik, atau memilih kata Inggris.
  Kata masuk penjadwal ulangan Kosakata yang sama (kotak 1-5). Ulangan yang jatuh tempo memakai tombol Ulangan
  yang sudah ada.
- Kode: `games/data/adult-plan.js` (logika murni), `games/english/kosakata.js` (layar), tahap 5 "Dewasa" di
  `english-vocab-engine.js` (tangga anak tidak berubah).
- Bukti: `tools/test-prd70-adult.mjs` 6/0 (mutasi tanpa koreksi tebakan 5/1; 20 kata buatan dicek pada 104.306 kata
  kamus); `tools/qa-prd70-adult.mjs` 8/0 di 390x844 dan 844x390 dengan ketukan sungguhan (pohon lama: merah, panel
  tidak ada).
- Belum: Rangkai 5 kalimat dalam sesi (M5), bacaan (M8, 70C), situasi UAE (70B), tes ulang mingguan otomatis (M9).
  D3 (sesi 15-25 menit) belum diukur pada pengguna sungguhan.

## 7. Batas yang jujur

- Latihan mendengar memakai klip kata (595 lolos uji Whisper hari ini); klip kalimat dan bank kata menyusul di
  PRD-71B dan 71C. Sampai klip kalimat ada, latihan dengar dewasa memakai kata saja. Berbicara tetap dilatih di luar
  aplikasi, misalnya membaca kalimat dengan suara keras: aplikasi tidak merekam suara.
- "Mahir dalam waktu cepat" di sini berarti 3.000 kata dan pola dasar dalam sekitar 5 bulan bila belajar 20 menit
  sehari. Itu target, bukan janji. Tes mingguan menunjukkan apakah target itu tercapai.
