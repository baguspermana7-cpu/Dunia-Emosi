# PRD-108: Situasi membingungkan di tes jalan -- animasi salah vs benar berdampingan

Induk: `PRD-107-latihan-tes-jalan.md` (halaman Jalan SIM, engine `reloc-road.js`).

## 0. Permintaan pemilik (verbatim)

"Sempurnakan dan deep research bnyk scenario2 ygkadang membingungkn misal sedang di lane kiri suruh ke kanan didepan
ada roundabout atau suruh stop tapi titip stop penuh gmn."

Lanjutan: "Ada bnyk scenarion2. Kasih tahu animasi split kiri yg sala kanan ygbenar dan kasih soe dan penjelasan"

"soe" dibaca sebagai sumber, dan juga sebagai akibat pada nilai tes. Keduanya ditampilkan.

## 1. Apa yang dibangun

Bagian baru "Situasi membingungkan: salah vs benar" di bawah "Latihan tes jalan" pada `games/jalan-sim-abudhabi.html`.

- 8 situasi. Setiap situasi punya dua animasi tampak atas yang berjalan pada satu jam yang sama:
  - kiri: reaksi yang salah (berlabel Salah, bingkai merah);
  - kanan: reaksi yang benar (berlabel Benar, bingkai hijau).
- Di sisi salah, cincin merah muncul di mobil tepat saat bahaya terjadi.
- Di bawah setiap animasi: langkah yang sedang berjalan, lalu satu baris gigi, sein, rem, arah mata, dan kecepatan.
- Di bawah pasangan animasi:
  - "Kenapa salah": label akibat (Gagal tes atau Mengurangi nilai), alasannya, dan daftar langkah sisi salah;
  - "Yang benar": pegangan satu kalimat dan daftar langkah sisi benar;
  - sumber.
- Mengetuk langkah mana pun memindahkan kedua sisi ke detik yang sama.
- Kontrol: Putar/Jeda, Ulangi, Ikuti mobil (kamera 1,5x).
- Gerak dikurangi: tidak jalan sendiri, kamera menampilkan seluruh adegan, diputar 0,7x, kedip lebih lembut.
- Di layar 390 px kedua animasi tetap berdampingan, masing-masing sekitar 153 px. Kamera ikuti-mobil membuat
  mobilnya tetap terbaca.

| Situasi | Salah (kiri) | Benar (kanan) | Akibat sisi salah |
|---|---|---|---|
| Lajur kiri, disuruh belok kanan, roundabout dekat | Sein lalu memotong dua lajur di garis utuh; mobil di lajur tengah mengerem | Cek kaca, spion, bahu. Terlambat, jadi tetap di lajur kiri dan ambil arah sah dari lajur itu (kiri). Penguji mengarahkan kembali. | Gagal (bahaya, Pasal 68) |
| Disuruh berhenti, tepi penuh | Sein langsung, berhenti di depan pintu masuk gedung | Sein ditahan sampai tempat jelas, berhenti di tempat sah pertama, 0,39 m dari tepi, P, rem tangan, hazard | Mengurangi nilai; bahaya bila menghalangi |
| Terlewat pintu keluar | Keluar juga, memotong mobil di lajur luar | Tetap di lajur dalam, satu putaran lagi, lalu keluar | Gagal (pindah lajur di roundabout dilarang; bahaya) |
| Sein mobil lain menipu | Masuk karena mobil dari kiri bersein kanan; ternyata ia terus | Tunggu sampai mobil itu lewat; lihat arahnya, bukan seinnya | Gagal (masuk di depan mobil di roundabout) |
| Ambulans dari belakang | Rem mendadak, berhenti di lajur, hazard; ambulans tertahan | Cek, sein, pindah ke kanan dengan halus, pelankan | Gagal (bahaya) |
| Bus sekolah berhenti | Menyalip saat lengan STOP terbuka; anak muncul di depan bus | Berhenti penuh lebih dari 5 m di belakang bus sampai lengan dilipat | Gagal; di jalan AED 1.000 dan 10 poin hitam |
| Rambu STOP di jalan kosong | Hanya melambat, roda melewati garis; mobil dari kiri mengerem | Berhenti penuh sebelum garis, 3 detik, kiri-kanan-kiri-kanan | Gagal otomatis (melanggar rambu) |
| Pejalan kaki menuju zebra | Jalan terus karena zebra kosong; orang turun ke jalan | Berhenti sebelum zebra, hazard, tunggu sampai seberang | Gagal (bahaya) |

## 2. Riset (dibaca 2 Jan 2027)

| Sumber | Isi yang dipakai |
|---|---|
| Instruktur Dubai, DrivePrime (ocwZ6V4oPeM, 14 Des 2026, transkrip) | STOP: berhenti penuh 3 detik sebelum garis, roda di atas garis sudah kesalahan, melewati STOP = gagal. Sirene di belakang: beri jalan, minggir ke kanan, pelankan. Zebra: ada orang menyeberang atau berjalan menuju zebra, berhenti. Bus sekolah dengan lengan STOP: berhenti dan tunggu, melewatinya = gagal. Roundabout: yang sudah di dalam jalan lebih dulu; "masuk di depan mobil yang sudah di roundabout" dan "salah lajur" disebut kesalahan. Diminta parkir: cek dulu apakah boleh berhenti di situ; persimpangan dan pintu masuk gedung tidak boleh; ambil tempat kosong pertama atau kedua, melewati yang kedua kesalahan. Setelah berhenti: P, rem tangan, hazard. Ada kesalahan: tetap jalan, jangan panik. |
| Dubai Road Test Guide (7qgZCSv8FBs, 23 Agu 2026) | STOP: berhenti penuh, tidak cukup melambat. Jangan melintasi garis utuh. Jangan rem tanpa perlu. |
| Dubai Royal Drive (M2CVbF8O1EQ, 16 Nov 2025) | Garis STOP: selalu berhenti minimal 3 detik walau jalan kosong. Jangan masuk roundabout bila ada kendaraan dari kiri. |
| Gulf News, 1 Nov 2026 (Keputusan Kabinet 174/2026 Pasal 20-21) | Menyalip dan pindah lajur dilarang di persimpangan, roundabout, dekat zebra cross, dan di lajur bergaris utuh. |
| Gulf News, 19 Apr 2026 | Lengan STOP bus sekolah: berhenti penuh di kedua arah, jarak minimal 5 m; denda AED 1.000 dan 10 poin hitam. |
| Gulf News, Apr 2021 (aturan roundabout) | Pilih lajur sebelum masuk dan tetap di lajur itu. |
| GOV.UK, "What happens during the test" (Inggris, dibaca 2 Jan 2027) | Salah belok tidak diberi nilai kesalahan; penguji membantu kembali ke rute. Dipakai sebagai prinsip umum dan diberi label Inggris. |
| Keputusan Kabinet 174/2026 Pasal 68 (dari PRD-107) | Bahaya atau campur tangan penguji = gagal walau nilai di atas 75%; melanggar rambu termasuk bahaya. |

Catatan riset:
- Video instruktur Abu Dhabi tidak bisa ditranskrip kali ini; YouTube membatasi unduhan teks (HTTP 429).
- Pencarian web memblokir skrip. Karena itu sumber bertumpu pada instruktur Dubai, Gulf News, dan GOV.UK.
- Aturan lajur roundabout Dubai sama dengan yang dipakai app untuk Abu Dhabi: kanan dari lajur kanan; kiri dan
  U-turn dari lajur kiri.
- Dua instruktur Dubai menyalakan sein sebelum spion. Instruktur Abu Dhabi (PRD-107) menyalakan sein terakhir, dan
  app tetap memakai urutan Abu Dhabi.
- Denda karena tidak memberi jalan ambulans tidak dicantumkan: tidak ada halaman primer yang bisa dibuka untuk
  memastikannya.

## 3. Hukum dan bukti (gate `tools/qa-prd108-road-vs.mjs`)

- **L1 data.** Minimal 8 situasi. Setiap sisi memenuhi semua syarat berikut:
  - langkah mulai di 0 dengan semua kunci dan naik terus;
  - nilainya sah dan keyframe tidak mundur;
  - hanya sisi salah yang punya detik bahaya;
  - level akibat gagal atau nilai;
  - minimal 2 sumber https.
- **L2 hukum per situasi, diukur pada geometri animasi asli setiap 0,02 detik.** Sisi benar menaatinya. Sisi salah
  melanggarnya sekitar detik bahayanya.

  Tidak ada sisi yang bertabrakan: sisi salah selalu nyaris, tidak menabrak. Pindah lajur di sisi benar mengikuti urutan
  app.

  | Hukum | Yang diukur |
  |---|---|
  | solid | tidak bergeser ke samping di zona garis utuh (y 292-350) |
  | stop | berhenti di luar pintu gedung dan mobil parkir, 0-60 cm dari tepi |
  | ring | tidak melintasi garis lajur roundabout saat ada mobil di lajur luar dalam 45 px |
  | yield | saat masuk, tidak ada mobil di lingkaran yang datang dalam 100 derajat |
  | amb | ambulans berhasil lewat dan tidak pernah dekat di belakang mobil di lajurnya |
  | bus | selama lengan STOP terbuka: tidak melewati bus, berhenti minimal 5 m (38,5 px) di belakangnya |
  | stopline | diam minimal 3 detik dengan hidung di belakang garis STOP sebelum melintasinya |
  | zebra | tidak berada di zebra saat pejalan kaki di jalan atau di tepinya |

  **Merah sebelum hijau.** Delapan mutasi sisi benar ke perilaku salah. Masing-masing harus tertangkap oleh hukum
  situasinya sendiri, bukan hanya oleh cek tabrakan.
- **L3 UI** pada 390x844, 800x1280, 1280x800, 844x390:
  - 0 galat, tidak ada geser samping, tombol dan tautan minimal 48 px;
  - Salah di kiri dan Benar di kanan, berdampingan;
  - chip memuat judul, akibat, dan sumber;
  - ketuk langkah memindahkan kedua sisi;
  - Putar menggerakkan kedua mobil, Jeda menghentikan jam;
  - cincin merah hanya di sisi salah, dekat detik bahayanya.
- **L4 gerak dikurangi:** tidak jalan sendiri, seluruh adegan, 0,7x.

## 4. Batas

- Animasinya skematis. Jarak dan kecepatan tidak berskala, dan rute ditentukan penguji.
- Dua hal adalah kebiasaan menurut instruktur, bukan peraturan tertulis, dan teksnya menyebut begitu: hazard saat
  berhenti untuk pejalan kaki, dan hazard setelah parkir.
- "Salah arah bukan kesalahan" bersumber dari GOV.UK (Inggris) dan saran instruktur Dubai, bukan dari teks resmi UAE.
