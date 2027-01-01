# PRD-107: Latihan tes jalan Abu Dhabi -- animasi tampak atas, urutan tindakan, dan mode tebak langkah

Induk: `PRD-106-relokasi-sim-sekolah-hunian.md` (halaman Jalan SIM), `PRD-59B-persiapan-sim.md`.

## 0. Permintaan pemilik (verbatim)

"Ujian akhir praktek ini yg susah, saya bnyk lihat video tiktok. Ini salah satunya buatkan animasi top view beberapa
kondisi mix atau semacamnya dan urutan sata harus apa misal gearnya, brake, double sign, sign, spion, kaca tengah (apa
ini yg dsebut shoulder?), dll. Deep research kasih implemnt di apps relocation to uae"

Lanjutan (dengan video TikTok terlampir): "Deep research sempurnakan cari2 video ata sumber2lain"

## 1. Jawaban singkat untuk pertanyaan pemilik

- **Kaca tengah bukan shoulder.** Kaca tengah adalah spion dalam di atas kaca depan.
- **Shoulder check** berarti memutar kepala ke arah bahu kiri atau kanan untuk melihat titik buta, yaitu bagian yang
  tidak tampak di kaca mana pun.
- **"Double sign"** adalah lampu hazard: kedua sein berkedip bersamaan.

## 2. Riset (dibaca 2 Jan 2027)

| Sumber | Isi yang dipakai |
|---|---|
| Keputusan Kabinet 174/2026, Pasal 66 dan 68 (uaelegislation.gov.ae, resmi, berlaku 1 Jan 2027) | 15 kriteria tes praktik. Lulus minimal 75%. Gagal walau di atas 75% bila membahayakan atau penguji harus turun tangan. Lima tindakan yang dianggap bahaya potensial untuk mobil (satu lagi khusus motor). |
| Gulf News, 28 Okt 2026 | Penjelasan Pasal 68 oleh dua konsultan hukum. |
| Khaleej Times, 7 Mar 2023 (Tatweer, mobil tes pintar) | 9 kamera. Kamera depan memantau arah mata dan gerak kepala saat pindah lajur dan masuk roundabout. Sistem merekam sejak pintu dibuka, termasuk penyetelan kursi dan kaca. |
| Blog YDA, Nov 2026 | Shoulder check sebelum pindah lajur, keluar dari parkir, atau berbelok. Cek kaca setiap 5-8 detik dengan gerak kepala yang terlihat. Di roundabout beri jalan ke kendaraan dari kiri; sein kanan saat keluar. |
| drivinginstructor.ae, 2026 | Tes berlangsung 15-20 menit dan selalu ada minimal satu parkir. Sein 3-4 detik sebelum manuver. |
| Gulf News, Apr 2021 (aturan roundabout UAE) | Pilih lajur sejak awal. Beri jalan ke kiri. Tetap di lajur yang sama saat mengitari dan keluar. Sein kanan setelah melewati pintu keluar sebelum pintu keluar Anda. |
| Video instruktur Abu Dhabi Bilal, Okt 2022 (Mw-bwHe8lK0, transkrip) | Lajur latihan = paling kanan. Roundabout per arah: kanan butuh 2 lajur kosong dari kiri, lurus dan kiri butuh 3. Papan 100 m. Urutan kaca tengah, spion, titik buta, sein. Berhenti saat diminta: kaca tengah lalu hazard. Parkir di pinggir maksimal 2 kaki. Polisi tidur 10 km/j. Hazard saat berhenti untuk penyeberang. Dilarang pindah lajur di depan persimpangan, pintu parkir, atau halte. |
| Video instruktur Riaz, Jan 2024 (y6wXSrZEkYw, diterjemahkan dari Urdu) | Aturan tes baru: lurus di roundabout memakai sein kiri dari papan biru, lalu sein kanan sebelum keluar. Berhenti saat diminta: sein kanan dulu, hazard setelah menepi. |
| Video instruktur Mohib, Des 2023 (8bpVu5hZ0NI, dari Urdu) | Sein dinyalakan terakhir, setelah kaca dan bahu. Satu lajur satu kali. Jangan melambat saat pindah lajur. Dilarang pindah lajur di garis utuh, dekat polisi tidur, atau di depan parkir. Kembali ke kanan setelah truk terlihat di kaca tengah. |
| Video instruktur Heryat, Des 2022 (6D15i-cN3_Q, dari Hindi) | Tujuh kesalahan umum: sein telat atau sambil mengerem; menoleh tanpa sampai bahu; tidak kembali ke lajur setelah menyalip; berhenti dua kali; berhenti di atas garis; terlalu pelan atau terlalu cepat; terlalu dekat garis. |
| Video pemohon Golden Chance Kiran, Apr 2025 (JFN6Q2KVSXo) | Di EDC, Golden Chance butuh minimal 6 kelas praktik. Tes 5-6 menit, hasil keluar 10-15 menit. |
| Video TikTok pemilik (@asmazehra_12, Sharjah) | Filter kanan: sein kanan dulu. Polisi tidur 20 dan 10 km/j. U-turn penuh dari lajur kiri. Lajur kiri hanya untuk ke kiri. Setelah itu kembali ke lajur kanan. |

**Ditolak.**
- WebSearch bawaan memberi ringkasan tanpa URL yang bertentangan dengan video instruktur (misalnya "lajur kanan hanya
  untuk belok kanan" dan "LiDAR").
- alwafae.com menulis "cek kanan" dan "sein kiri saat mendekati pintu keluar", terbalik untuk UAE.

**Pertentangan yang ditampilkan di app.** Untuk lurus di roundabout, Bilal (2022) mengajarkan tanpa sein saat masuk,
sedangkan Riaz (2024) menyebut aturan baru: sein kiri. App mengikuti yang lebih baru dan menampilkan peringatan agar
pemilik menanyakannya ke instruktur.

## 3. Yang dibangun

Bagian baru `#tes-jalan` di `jalan-sim-abudhabi.html`. Tidak ada halaman baru, jadi daftar halaman dewasa, export,
dan hub tidak berubah.

- **Data:** `games/uae/reloc-road-data.js` (`window.UAERoad`). Ditulis tangan, setiap skenario punya sumbernya.
- **Mesin:** `games/uae/reloc-road.js`, berisi SVG, lini waktu, dasbor, daftar langkah, dan mode tebak.
- **Skenario:**
  1. Sebelum jalan
  2. Keluar dari parkir
  3. Pindah lajur
  4. Polisi tidur dan zebra cross (hazard)
  5. Menyalip truk lambat
  6. Roundabout kanan
  7. Roundabout lurus
  8. Roundabout kiri
  9. Roundabout U-turn
  10. Filter kanan
  11. Berhenti saat diminta
  12. Parkir di pinggir
  13. Rute campuran: tujuh skenario berurutan
- **Dasbor:** gigi (P R N D), rem, rem tangan, sein (mati/kiri/kanan/hazard), arah mata, dan kecepatan.
- **Mobil di SVG:** kerucut arah pandang dari kursi kiri, sein berkedip, dan lampu rem.
- **Daftar langkah:** setiap langkah bisa diketuk untuk melompat ke waktunya.
- **Mode tebak:** animasi berhenti sebelum setiap langkah dan menawarkan 3 pilihan. Pengecoh diambil dari kesalahan
  yang disebut instruktur.
- **Kartu tambahan:** kamus istilah (kaca tengah, spion, shoulder check, double sign, filter, lajur latihan, papan
  100 m), aturan Pasal 66 dan 68, dan kesalahan umum.
- **Gerak lebih halus:** dengan `prefers-reduced-motion` animasi tidak berputar sendiri, berjalan pada 0,7x, dan sein
  berkedip lebih lambat.
- **Data Golden Chance:** kartu "Cara tes dinilai" memuat pengalaman pemohon EDC (Apr 2025): minimal 6 kelas praktik
  sebelum tes. Peringatan "6 jam" di data PRD-106 tidak diubah, karena itemnya hanya memuat satu sumber.

## 4. Hukum (masing-masing merah dulu di tree lama)

1. **L1 data:** tiap skenario punya langkah berurutan waktu dengan nilai yang sah, minimal satu sumber http(s), dan
   kerangka waktu gerak yang naik dan tidak melewati panjang jalurnya.
2. **L2 aturan di animasi (geometri nyata di browser):**
   - Setiap perpindahan lajur yang terlihat didahului kaca tengah, spion sisi itu, bahu sisi itu, dan sein sisi itu.
     Untuk menepi, kaca tengah, spion, dan sein saja.
   - Masuk roundabout: sein kanan untuk belok kanan; sein kiri untuk lurus, kiri, dan U-turn.
   - Keluar roundabout selalu dengan sein kanan.
   - Tidak ada tabrakan dengan kendaraan lain (uji kotak berputar) sepanjang lini waktu.
3. **L3 berhenti dan parkir:** mobil berhenti tanpa menyentuh trotoar atau batas, dan jaraknya ke tepi paling jauh
   60 cm (skala 1 px = 0,13 m).
4. **L4 tampilan:** di 390x844, 800x1280, 1280x800, dan 844x390:
   - tiap skenario diputar sampai selesai dan posisi mobil berakhir di ujung jalurnya;
   - dasbor sama dengan keadaan langkah;
   - mengetuk langkah memindahkan mobil ke waktunya;
   - 0 galat halaman;
   - semua tombol minimal 48 px;
   - screenshot dilihat sendiri.
5. **L5 mode tebak:** jawaban salah menampilkan jawaban benar; jawaban benar melanjutkan. Rute campuran memutar tujuh
   bagian berurutan.
6. **L6 gerak lebih halus:** tidak berputar sendiri, tetapi tombol Putar tetap menggerakkan mobil.
7. **L7 tanpa regresi:** qa-prd106-reloc (R6 ukuran target dan R12 bahasa juga menilai bagian baru), qa-prd59-uae,
   qa-game-a11y, ci-verify static.

## 5. Batas yang jujur

- Animasi adalah skema, bukan peta rute tes sungguhan. Rute tes ditentukan penguji.
- Aturan sein lurus di roundabout berasal dari instruktur, bukan dokumen resmi. App menandainya.
- Hazard saat berhenti untuk penyeberang dan kecepatan 10 km/j di polisi tidur berasal dari instruktur, tidak tertulis
  di peraturan. App menandainya sebagai kebiasaan penguji.
