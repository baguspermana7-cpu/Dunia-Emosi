# PRD-59 Orang Tua: Pindah ke Abu Dhabi + Latihan Ujian SIM Abu Dhabi

Owner, 2026-11-28: "Pada dunia emosi, buat di hal paling awal itu menu landing page relocation to abudhabi. Deep
research kelengkapan yg dibutuhkan bener2 detail sampai berapa lembar dan biaya yg diperlukan jadi bisa saya pakai utk
checklist dan urutannya dan ada lokasinya yg misal harus ke kemenlu itu ada dimana dokumen, harus sangat comprehensive
dan lengkap dan estimasi biaya masing2 jadi saya bisa prepare uangnya ... dan ada lagi apps utk simulasi ujian SIM agar
saya sebagai orang indo bisa latihan ujian sim, harus sangat accurate presisi dan valid dan update ... jadi ada 2 menu
ya dan harus bisa di save".

## 1. Keputusan owner (2026-11-28)
- Profil: **owner sendiri, visa kerja** yang disponsori pemberi kerja di Abu Dhabi (tanpa keluarga ikut).
- Letak (owner, diperjelas 2026-11-28: "Di menu paling awal ... ada tombol relocation to UAE. Saat di klik ada 2 menu
  landing page yg kelengkapan dokument dan yg sim preparation"): **satu tombol "Relocation to UAE"** di halaman paling
  awal Dunia Emosi (baris kecil "Orang Tua" di bawah tombol main). Tombol membuka **landing page**
  `games/relokasi-uae.html` dengan **dua menu**: "Kelengkapan Dokumen" dan "Persiapan SIM".
- Latihan SIM: **bahasa Indonesia + teks Inggris asli** di setiap soal, dan satu mode "Inggris saja" seperti ujian
  sebenarnya.

## 1b. PRD rinci per menu (owner 2026-11-28: "panduan utama dan satu2nya ... ada status progressnya per masing2 ...
Rancang detail PRD masing2 PRD UIUX, system, skema dll. WF engine semuanya masing2")
- `PRD-59A-kelengkapan-dokumen.md`: UI/UX, sistem, skema data + simpanan, mesin alur kerja (status per langkah dan per
  item bawaan, ketergantungan, langkah berikutnya, uang), hukum L2/L3/L6/L8/L9, status progres.
- `PRD-59B-persiapan-sim.md`: UI/UX, sistem, skema bank soal + simpanan, mesin kuis (Leitner per soal, status per
  topik, kesiapan ujian, susun ujian), alur SIM berstatus, hukum L3/L4/L5/L6/L10, status progres.
- Bagian 2 di bawah adalah ringkasan; bila berbeda, PRD-59A/59B yang berlaku.

## 2. Dua halaman baru
### 2.1 `games/pindah-abudhabi.html` (menu "Pindah ke Abu Dhabi")
- Daftar periksa berurutan per fase: (1) Persiapan di Indonesia, (2) Legalisasi dokumen, (3) Berangkat,
  (4) Setelah tiba di Abu Dhabi. Setiap langkah: dokumen, penerbit, lokasi + alamat lengkap + tautan peta, yang harus
  dibawa (jumlah asli / fotokopi / lembar), waktu proses, biaya (IDR atau AED, tanggal berlaku, sumber), siapa yang
  biasanya membayar (owner / pemberi kerja), dan catatan.
- Ketergantungan terlihat: langkah yang menunggu langkah lain ditandai ("butuh langkah 4 dulu").
- Ringkasan uang: total perkiraan rendah-tinggi per fase dan keseluruhan; kolom "biaya sebenarnya" yang diisi owner;
  kurs AED->IDR yang bisa diubah owner (default ditulis dengan tanggal).
- Status per langkah: belum / sedang / selesai, catatan bebas, tanggal selesai.
- **Simpan**: otomatis di perangkat (localStorage, kunci sendiri, bukan per anak); tombol "Unduh cadangan" (file
  JSON) dan "Pulihkan dari cadangan"; tombol "Cetak / PDF" (tata letak cetak rapi, satu langkah per blok).
- Setiap angka yang belum terkonfirmasi dari sumber resmi diberi label "Perkiraan" dengan alasannya; setiap langkah
  punya tautan sumber dan tanggal cek.

### 2.2 `games/ujian-sim-abudhabi.html` (menu "Latihan Ujian SIM")
- Alur resmi SIM Abu Dhabi untuk pemegang SIM Indonesia (bisa ditukar langsung atau harus kursus; tahapan, jam
  pelajaran, biaya per tahap) sebagai halaman "Alur & biaya" dengan daftar periksa yang tersimpan.
- Bank soal teori disusun dari aturan resmi UAE / Abu Dhabi (UU Lalu Lintas Federal No. 14/2024, buku panduan,
  rambu): setiap soal punya teks Indonesia, teks Inggris, 3-4 pilihan, jawaban, penjelasan singkat, sumber + tanggal.
  Bukan bank soal resmi (tidak dipublikasikan); halaman menyatakannya dengan jujur.
- Mode: Latihan per topik (rambu, prioritas jalan, kecepatan, bundaran, jalur, parkir, cuaca, darurat, denda & black
  points), Ujian simulasi (jumlah soal, batas waktu dan nilai lulus sesuai format resmi yang terverifikasi), Ulang soal
  yang salah, mode bahasa (ID+EN / EN saja).
- **Simpan**: riwayat ujian (tanggal, nilai, lulus/tidak), soal yang salah, kemajuan per topik; cadangan JSON.

### 2.3 Halaman pertama dan landing page
- Halaman pertama, di bawah `.home-buttons`: label kecil "Orang Tua" dan **satu** tombol "Relocation to UAE" (ikon
  gambar, bukan emoji bawaan), sentuh >= 48 px, kontras >= 4.5, tidak menutupi kereta / dekorasi.
- `games/relokasi-uae.html`: judul, ringkasan kemajuan kedua menu (langkah dokumen selesai x/y, uang disiapkan,
  ujian latihan terakhir + nilai), dua kartu besar "Kelengkapan Dokumen" -> `pindah-abudhabi.html` dan "Persiapan SIM"
  -> `ujian-sim-abudhabi.html`, tombol kembali ke Dunia Emosi.

## 3. Hukum (merah dulu, lalu hijau)
- L1 Halaman pertama punya tombol "Relocation to UAE", terlihat tanpa menggulir di 390x844, 844x390 dan 800x1280,
  target >= 48 px, membuka landing page; landing page punya dua menu yang membuka halaman yang benar dan menampilkan
  kemajuan tersimpan keduanya (merah: belum ada).
- L2 Data relokasi: setiap langkah punya penerbit, lokasi, bawaan, biaya (angka + mata uang + tanggal) dan >= 1 URL
  sumber; urutan ketergantungan tidak melingkar dan setiap langkah yang ditunggu muncul lebih dulu; jumlah ringkasan
  = jumlah per langkah (uji node).
- L3 Simpan: mencentang langkah, mengisi biaya sebenarnya dan catatan bertahan setelah muat ulang; cadangan JSON
  diunduh lalu dipulihkan di profil bersih memberi keadaan yang sama (uji browser).
- L4 Bank soal: setiap soal punya teks ID dan EN, tepat satu jawaban benar di antara pilihan, penjelasan, sumber +
  tanggal; tidak ada soal kembar; setiap topik >= 10 soal (uji node).
- L5 Ujian simulasi memakai jumlah soal / waktu / nilai lulus yang tercatat di data beserta sumbernya; menyelesaikan
  ujian menyimpan riwayat; soal salah masuk daftar ulang (uji browser).
- L6 Kedua halaman: 0 error halaman, 0 emoji bawaan sebagai gambar, tanpa geser horizontal di 390 px, cetak/PDF
  berisi semua langkah (uji browser + foto dilihat).
- L7 Tidak ada regresi: qa-app-sweep (halaman dienumerasi dari folder), qa-local-refs, manifest offline, audit-no-emoji.

## 4. Batas jujur
- Biaya dan aturan berubah; setiap angka membawa tanggal dan sumber, dan halaman menampilkan "dicek per <tanggal>".
- Biaya yang dibayar pemberi kerja berbeda per perusahaan; ditampilkan sebagai "biasanya dibayar pemberi kerja".
- Bank soal latihan bukan bank soal resmi; disusun dari aturan dan rambu resmi.

## 5. Hasil riset (2026-11-28; sumber per langkah dan per soal ada di data)
### 5.1 Dokumen (PRD-59A, `uae-docs-data.js`)
- UAE bukan anggota Konvensi Apostille (status HCCH). Rantai ijazah dan transkrip tetap: kampus, Kementerian Hukum
  (AHU, legalisasi biasa, bukan Apostille), Kemlu (Jl. Taman Pejambon 6, Senin-Kamis 08.30-15.30 sejak 13 April 2026),
  lalu satu permohonan digital MOFA UAE (atestasi Kedutaan + MOFA, lewat UAE Pass, serah dokumen di VFS atau BLS).
- 21 langkah dalam 4 fase. Biaya sendiri sekitar Rp2,2 juta sampai Rp8,2 juta (kurs AED 4.500); bagian pemberi kerja
  sekitar Rp22,6 juta (izin kerja MOHRE, asuransi, medical, Emirates ID). Decree-Law 33/2021 melarang pemberi kerja
  membebankan biaya rekrutmen kepada pekerja.
- Belum terkonfirmasi dari sumber resmi (ditandai "perkiraan" di halaman): tarif Kemlu per dokumen, biaya Kedutaan UAE
  dan VFS/BLS, lokasi loket AHU, alamat kantor imigrasi per kota, kewajiban lapor Disnaker/KP2MI untuk profesional
  kontrak langsung, kewajiban SKCK, jam layanan KBRI Abu Dhabi.

### 5.2 SIM (PRD-59B, `uae-sim-bank.js`)
- SIM A Indonesia tidak ada di daftar tukar langsung UAE (57 negara, RTA Januari 2026; Gulf News Mei 2026). Daftar
  TAMM Abu Dhabi sendiri tidak terbaca, jadi kepastian ada saat membuka traffic file. Jalur: tes mata, terjemahan SIM,
  traffic file TAMM (AED 200), sekolah (YDA resmi: Golden Chance AED 1.386,50, Expert 3.277, Beginner 4.201), teori,
  praktik, tes yard, booking (AED 100), tes jalan (AED 200), terbit SIM (AED 300).
- Ujian teori: 45 soal, 30 menit, lulus 36 (YDA). Sumber lain 32/45 atau 45 menit; mulai 1 Januari 2027 lulus 75 %.
  Bahasa ujian: Inggris atau Arab, tidak ada bahasa Indonesia. Karena itu halaman ini punya mode "Inggris saja".
- Batas 120 km/jam minimum E311 dicabut 14 April 2025; E11 turun dari 160 ke 140. Radar Abu Dhabi tanpa toleransi.
- Belum terverifikasi: kelayakan Golden Chance untuk SIM Indonesia, angka lulus resmi ITC, denda dan poin dari teks
  resmi (semua dari pers/agregator, disebut di penjelasan soal), harga 6 jam latihan eksternal.

## 6. Tracker persiapan di halaman Relocation to UAE (owner 2026-11-28)
Owner: "agar mudah diikuti dan sebagai tracker saya apa yang perlu saya siapkan ke uae semuanya".
- Halaman `relokasi-uae.html` dibuka dengan **Tracker persiapan**: satu angka total (langkah selesai dari semua
  langkah: 21 dokumen + 11 SIM), lalu **Yang dikerjakan sekarang**: langkah berikutnya dari dokumen dan dari SIM
  (judul, kantor, biaya), masing-masing langsung membuka langkah itu.
- **Seluruh perjalanan** dalam satu daftar: 4 fase dokumen lalu 3 tahap SIM, masing-masing x dari y selesai dengan
  bilah, ditandai mana yang sedang berjalan. Ketuk membuka fase/tahap itu.
- **Berkas belum siap**: jumlah berkas yang belum dicentang dari semua langkah dokumen, dan biaya sendiri yang masih
  harus disiapkan (sisa, bukan total).
- Data dari mesin yang sama (`UAEFlow.progress/next/money`), tidak ada salinan angka.
- Tautan dalam: `pindah-abudhabi.html#step-<id>` membuka dan menggulir ke langkah itu;
  `ujian-sim-abudhabi.html#ps-<id>` membuka alur SIM pada langkah itu.
- **L15** tracker = jumlah dari kedua alat (status yang disimpan diubah di browser, angka tracker ikut), tautan
  langkah berikutnya membuka langkah itu di halaman tujuan (terbuka, di layar), 3 ukuran layar, 0 error, foto dilihat.

## 7. Rencana induk v2 (owner 2026-11-28, permintaan berturut-turut)
Verbatim: "setiap item parameter, checklist ada tooltip yang bener2 accurate dan mudah dipahami, bisa switch to
indonesia dan english ada toggelnya seamless tanpa reload ulang, bener2 sempurnakan terus prdnya planning yang
sangat2 lengkap, target saya 3 bulan keluarga saya bisa relokasi starting". Sebelumnya: tracker semua persiapan
(§6), visa keluarga per orang (PRD-59C), menu koper (PRD-59D), UI imersif + estimasi timeline, super akurat,
lengkap tanpa ada yang terlewat, terupdate.

### 7.1 Target
- **Hari 0 = hari owner mulai memakai tracker (2026-11-28).** Target: keluarga (istri + anak) mendarat di Abu Dhabi
  paling lambat **hari 90 (2027-02-26)**. Owner berangkat lebih dulu.
- Tracker menghitung dari data: jalur kritis owner (visa kerja, Emirates ID, kontrak sewa Tawtheeq, sertifikat
  gaji) → syarat sponsor keluarga → entry permit istri dan anak; paralel di Indonesia: legalisasi buku nikah dan akta
  kelahiran, paspor anak, dokumen sekolah. Bila jadwal paling lambat melewati hari 90, tracker menulis langkah mana
  yang membuatnya lewat dan berapa hari (bukan hanya merah).

### 7.2 Menu (halaman Relocation to UAE)
1. **Tracker** (§6): total, yang dikerjakan sekarang, seluruh perjalanan, garis waktu menuju target 90 hari.
2. **Kelengkapan Dokumen**: per orang. Saya (visa kerja, 59A), Istri, Anak 1..n (59C). Langkah sponsor ada di Saya.
3. **Persiapan SIM** (59B).
4. **Isi Koper** (59D): per orang, kabin/bagasi.

### 7.3 Bahasa: Indonesia / English, tanpa reload
- Satu tombol bahasa di bilah atas setiap halaman relokasi (ID | EN), pilihan tersimpan dan berlaku di semua
  halaman relokasi.
- Semua teks UI dan isi data punya `{id, en}`; ganti bahasa = render ulang dari state yang sama (tidak ada reload,
  posisi gulir dan langkah yang terbuka tetap).
- Nama resmi (ICP, TAMM, Tawtheeq, Emirates ID, KUA, AHU) tidak diterjemahkan.
- Ujian SIM tetap punya mode "Inggris saja, seperti ujian" sendiri (59B), terpisah dari bahasa UI.

### 7.4 Tooltip di setiap butir
- Setiap langkah, butir bawaan, biaya, istilah (attestation, legalisasi, entry permit, Tawtheeq, medical fitness,
  Emirates ID, black points) punya penjelasan singkat: apa, kenapa perlu, di mana diurus, satu sumber.
- Bentuk: tombol "i" kecil (48 px area ketuk) yang membuka panel; HP: lembar bawah; tablet: popover. Bisa dibuka
  dengan keyboard, tutup dengan Esc/ketuk luar. Bukan atribut `title` (tidak muncul di layar sentuh).
- Isi tooltip dari data (`tip: {id, en}`) dan glosarium bersama (`uae-glossary.js`), tidak ditulis di HTML.
- **L22** setiap langkah dan setiap butir bawaan punya tooltip ID dan EN; setiap istilah glosarium yang muncul di teks
  bisa dibuka; tooltip terbuka penuh di layar pada 390x844 dan 844x390.
- **L23** ganti bahasa: 0 reload (penanda di `window` bertahan), semua teks berubah (tidak ada sisa teks bahasa lain
  di luar nama resmi), langkah yang terbuka dan posisi gulir tetap.

### 7.5 Akurat dan terupdate
- Sumber resmi dulu (ICP, TAMM, u.ae, MoFA UAE, DoH, ADEK, Kemlu, Kemenkum AHU, Kemenag, Imigrasi, Dukcapil,
  Kedutaan UAE Jakarta); sekunder hanya bila resmi diam, ditandai; pertentangan ditulis, bukan dipilih diam-diam.
- Setiap butir membawa `asOf`. Butir yang dicek lebih dari 6 bulan lalu ditandai "perlu dicek ulang" (L18).
- Riset ulang terjadwal sebelum rilis besar; tanggal riset di §5.

### 7.6 Urutan kerja
| No | Bagian | Bukti selesai |
|---|---|---|
| 1 | Tracker landing (§6) + tautan langkah | L15 |
| 2 | Riset visa keluarga sisi UAE + sisi Indonesia + koper (3 agen, sumber resmi) | berkas riset, diperiksa ulang sendiri |
| 3 | Data 59C per orang + mesin jadwal `UAEFlow.schedule` | L16, L17, L21 |
| 4 | Halaman per orang + garis waktu 90 hari | L17, L21, foto |
| 5 | i18n ID/EN tanpa reload di 4 halaman | L23 |
| 6 | Tooltip + glosarium | L22 |
| 7 | Menu Isi Koper | L19, L20 |
| 8 | Gate penuh, rilis, cek live | CI + token live |

## Landing v2 dan rencana yang tidak mundur (owner 2026-11-28: "fix, and improve, no mistake", "gunakan figcraft")
- Desain dibuat dulu di FigCraft (`~/Documents/figcraft/relokasi/gen.py`, angka dari engine), dilihat, dua cacat
  diperbaiki di mockup (angka biaya keluar dari baris, celah di kartu), baru dibangun.
- Kartu "Mulai dari sini": langkah terbuka pertama di jalur terpanjang visa keluarga (yang menentukan tanggal
  berangkat), bukan langkah pertama di daftar. Sebelumnya daftar menunjuk izin tinggal sponsor, padahal akta anak yang
  paling lama dan bisa dikerjakan sekarang. Daftar "Yang dikerjakan sekarang" memakai langkah yang sama.
- Empat menu sebagai kisi 2x2 dengan hitungan dan bilah, juga di angka 0. Di HP miring: hero dan kartu di kiri, menu
  di kanan.
- Bug yang ditutup: perkiraan berangkat dihitung dari tanggal "mulai mengurus". Bila tanggal itu sudah lewat dan
  langkah belum selesai, tanggal berangkat bisa tampil di masa lalu. `UAEFamily.plan()` kini menghitung langkah yang
  tersisa dari hari ini (langkah selesai = 0 hari); target 90 hari tetap dari tanggal mulai.
- Hukum: L21b (`test-uae-data`, 6 uji, merah sebelum `plan()` ada), L24 (`qa-prd59-uae`: kartu = langkah jalur
  terpanjang, tombol membuka langkah itu, mulai 120 hari lalu -> dihitung dari hari ini dan "melewati target"),
  L1 diperluas: empat menu dan tombol "Buka langkah ini" di layar pertama pada 390x844, 844x390, 800x1280.

## 8. Rencana eksekusi v3 (owner 2026-11-28: "sempurnakan prd dan eksekusi", "ensure all deliver on best, refined uiux and process, valid, super valid, sangat comprehensive", "ini long term, taruh di OUT_COUNTRY_RE")

### 8.1 Status tiap hukum (apa yang sudah terbukti, apa yang belum)
| Hukum | Isi | Status | Bukti / perintah |
|---|---|---|---|
| L1 | Landing: 4 menu dan tombol "Buka langkah ini" di layar pertama pada 390x844, 844x390, 800x1280; tautan dari beranda | hijau lokal | `qa-prd59-uae` |
| L2-L14 | Dokumen kerja dan SIM (59A, 59B): data, simpan, cadangan, cetak, kuis, rambu | hijau, live v65.00 di repo mandiri | `test-uae-data`, `test-uae-engines`, `qa-prd59-uae` |
| L15 | Tracker: hitungan, uang, tautan yang membuka langkah | hijau lokal | `qa-prd59-uae` |
| L16-L18 | Visa keluarga: tiap langkah lengkap, per anak, jenjang sekolah, fakta lama ditandai | hijau | `test-uae-data` |
| L19-L20 | Isi koper: aturan bersumber, centang tersimpan | hijau (v65.03): 50 butir bercentang, 6 baris "jangan dibawa" tanpa centang, 2 centang bertahan setelah reload dan terhitung di landing | `qa-prd59-uae` |
| L21, L21b | Jadwal dari `needs`; langkah tersisa dihitung dari hari ini | hijau (6 uji merah dulu) | `test-uae-data` |
| L22 | Tooltip di setiap parameter + glosarium | hijau di dokumen, keluarga, koper (56 tooltip: 38 bersumber https, 18 bertanda saran tanpa aturan; juga dalam EN). Landing tidak punya tooltip: isinya hitungan dan tautan | `qa-prd59-uae` |
| L23 | Bahasa ID/EN tanpa reload | hijau (v65.02): 5 halaman, 1.1k teks + aturan berpola; merah dulu dengan kamus belum lengkap (17-121 teks tersisa per halaman) | `qa-prd59-uae` (30 cek L23), `test-uae-data` (6 cek L23) |
| L24 | "Mulai dari sini" = langkah jalur terpanjang; tanggal tidak mundur | hijau lokal (merah pada mutasi) | `qa-prd59-uae` |
| L25 | Repo mandiri `OUT_COUNTRY_RE` selalu sama dengan sumber | hijau: `qa-relocation-export` 16/0; versi live = ekspor (merah sebelum push: live `79a5d5e1070b`) | `tools/qa-relocation-export.mjs --live <url>` |

### 8.2 Repo mandiri `OUT_COUNTRY_RE` (jangka panjang)
- **Satu sumber.** Halaman dan data hidup di Dunia Emosi (`games/*.html`, `games/uae/`), tempat semua gate jalan.
  `tools/export-relocation.py <dir>` menyalinnya menjadi aplikasi mandiri: `index.html` (landing), service worker
  sendiri (offline setelah satu kunjungan), manifest dan ikon koper sendiri, dua font, uji, workflow Pages yang
  menjalankan uji sebelum deploy. Repo itu tidak pernah diedit tangan (berkas `SOURCE` mencatat commit asal).
- **Simpanan sama.** Kedua situs berada di `baguspermana7-cpu.github.io`, jadi `localStorage` sama: centang di salah
  satu muncul di yang lain. Custom domain akan memutus ini; jangan dipasang tanpa rencana migrasi (ekspor/impor JSON).
- **L25**: (a) ekspor dua kali = versi service worker yang sama; (b) di hasil ekspor: `test-uae-data` dan
  `test-uae-engines` 0 gagal, 5 halaman 0 error dan 0 permintaan gagal, tidak ada jalur `../`, semua halaman terbuka
  setelah server dimatikan; (c) versi `sw.js` live = versi ekspor terakhir. Perintah: `tools/qa-relocation-export.mjs`
  (dibuat di 8.5 no. 2), dijalankan setiap rilis yang menyentuh `games/uae/` atau 5 halaman.
- Token GitHub hanya untuk repo itu, disimpan owner di `~/.config/out-country-re.token` (600), tidak pernah dicetak.

### 8.3 Bahasa ID/EN tanpa reload (L23), rancangan
- **Ukuran kerja (diukur):** 969 teks data (47.884 karakter): dokumen 319, keluarga 310, glosarium 54, koper 175,
  alur SIM 106, lain 5; ditambah teks antarmuka 5 halaman dan 7 skrip.
- **Cara:** data tetap satu sumber berbahasa Indonesia. Kamus `games/uae/uae-i18n-en.js` berbentuk
  `{ "teks Indonesia": "English text" }` ditambah aturan berpola untuk kalimat berangka
  (`/^(\d+) dari (\d+) selesai$/` -> `$1 of $2 done`). `uae-i18n.js` menerjemahkan simpul teks dan atribut
  (`aria-label`, `placeholder`, `title` dokumen) di tempat, menyimpan teks asli per simpul, dan mengamati perubahan
  DOM (pengamat dilepas selama menulis agar tidak berputar). Ganti bahasa = tukar teks di tempat: tanpa reload,
  langkah yang terbuka dan posisi gulir tetap. Renderer tidak diubah.
- **Tidak diterjemahkan:** nama resmi (ICP, TAMM, Tawtheeq, Emirates ID, KUA, Kemenag, Kemenkum, AHU, Kemlu,
  Disdukcapil, M-Paspor), nama anak, isi yang diketik owner, angka dan mata uang, nama jalan.
- **Tombol:** `ID | EN` di bilah atas tiap halaman (48 px), tersimpan di `dunia-uae-lang-v1`, berlaku di 5 halaman.
  Mode ujian SIM "Inggris saja" tetap terpisah.
- **Hukum L23** (`qa-prd59-uae`, merah dulu dengan kamus kosong):
  1. penanda `window.__noReload` bertahan setelah ganti bahasa dua arah di 5 halaman;
  2. langkah yang terbuka tetap terbuka dan `scrollY` berubah kurang dari 4 px;
  3. dalam mode EN, tidak ada simpul teks terlihat yang masih sama dengan teks Indonesianya, kecuali daftar nama
     resmi dan isi ketikan (daftar pengecualian tertulis di gate, tiap butir beralasan);
  4. kembali ke ID mengembalikan teks persis seperti semula (bandingkan seluruh `innerText`);
  5. `test-uae-data`: setiap teks data punya padanan EN, tidak ada kunci kamus yang yatim.
- **Mutu terjemahan:** dikerjakan per berkas oleh subagen dengan glosarium tetap (legalisation, attestation, entry
  permit, residence permit, marriage certificate, birth certificate, sponsor), lalu saya baca ulang seluruhnya:
  angka, nama kantor, dan syarat tidak boleh berubah. Uji: setiap angka dan nama resmi di teks ID muncul sama di EN.

### 8.4 Fakta yang belum terkonfirmasi (tidak dibulatkan jadi "benar")
| Fakta | Yang diketahui | Cara memastikan |
|---|---|---|
| Biaya ICP entry permit dan izin tinggal per orang | ICP 100+100+100; sumber sekunder lebih tinggi | layar pembayaran ICP saat mengajukan |
| Deposit sponsor keluarga AED 5.025 | hanya sumber sekunder | tanya PRO perusahaan atau ICP 600522222 |
| Terjemahan Arab buku nikah | MoFA menerima Inggris; sekunder menyebut Arab | email JakartaCVO@mofa.gov.ae |
| Pembayar asuransi tanggungan | DoH 2016 vs 2021 berbeda | HR pemberi kerja |
| Tarif legalisasi Kemenkum | Rp 50.000 vs Rp 70.000 | layar pembayaran AHU Online |
| Jatah bagasi Etihad CGK-AUH | tergantung tarif | e-tiket tiap orang |
| Langkah izin obat MOHAP | lampiran MOHAP di MoFA | portal MOHAP saat mengajukan |
| Listrik 230 V tipe G | sekunder | tidak kritis; adaptor universal |
| Jumlah pas foto sekolah | belum ada sumber | sekolah tujuan |
Di aplikasi: tiap butir ini bertanda "perkiraan" atau masuk daftar "Perlu dikonfirmasi"; owner mengisi angka nyata di
kolom "biaya yang dibayar" dan catatan.

### 8.5 Urutan eksekusi
| No | Pekerjaan | Hukum | Selesai bila |
|---|---|---|---|
| 1 | Rilis v65.01: landing v2 + `plan()`; CI GitHub hijau; tombol relokasi live di beranda Dunia Emosi | L1, L21b, L24 | token live v65.01, `home-uae-link` ada di `index.html` live |
| 2 | `tools/qa-relocation-export.mjs` + ekspor ulang + push ke `OUT_COUNTRY_RE` | L25 | versi `sw.js` live = ekspor |
| 3 | Blok browser koper (L20) dan tooltip di landing/koper (L22) | L20, L22 | `qa-prd59-uae` |
| 4 | ID/EN tanpa reload | L23 | 8.3 butir 1-5 |
| 5 | Laporan ke owner: tiap hukum dengan bukti; yang belum terbukti ditulis lebih dulu | semua | - |

### 8.6 Hasil L23 (v65.02)
- Sumber terjemahan: `games/uae/i18n/*.json` (teks Indonesia -> Inggris) dan `rules.js` (aturan berpola); `tools/build-uae-i18n.py`
  menulis `uae-i18n-en.js` (`--check` gagal bila basi). Mesin: `uae-i18n.js`.
- Urutan cari: teks persis, lalu templat angka (`3 dari 21 selesai` -> `{0} dari {1} selesai`), lalu aturan (tanggal,
  "Tunggu langkah ...", gabungan `A, B` yang hanya diterjemahkan bila setiap bagian punya padanan).
- Saat ganti bahasa, elemen di tengah layar dijaga di tempatnya; halaman yang sedang di puncak tetap di puncak.
- Isi soal ujian SIM memakai mode bahasanya sendiri (`data-noi18n`).
- v65.04: gate L23 juga menjalani 117 keadaan dalam EN (langkah selesai dan toast, tiap saringan, tiap tooltip dan istilah,
  rencana keluarga yang terlambat, latihan sampai hasil dengan jawaban salah, ujian simulasi dan keluar, katalog 125
  rambu, toast reset koper): 0 teks Indonesia tersisa. Kuis SIM ikut bahasa situs; baris Indonesia di katalog rambu
  disembunyikan dalam EN. Merah dulu: 72 temuan, 50 di antaranya isi kuis dan katalog rambu.
- Batas jujur: halaman hasil yang sudah tergambar tidak digambar ulang saat bahasa diganti (awalan diterjemahkan, isi
  soal mengikuti bahasa saat dijawab). Teks baru di data tanpa padanan menggagalkan `test-uae-data`.
- v65.03: gate koper menemukan satu butir berperingkat "sumber sekunder" tanpa sumber (adaptor colokan tipe G). Sumber
  ditambahkan setelah dibaca: worldstandards.eu, Abu Dhabi = tipe G, 230 V, 50 Hz (sekunder).

### 8.7 Mudah dibaca di HP dan tablet (owner 2026-11-28: "lebih baguskan uiux, dan mudah dilihat pakai tab atau hp")

Diukur dulu di 5 halaman, 390x844, 800x1280, 1280x800:
- teks di bawah 14 px: 27 (dokumen), 34 (keluarga), 56 (koper), 26 (SIM) elemen;
- kotak centang 24 x 24 px: 50 di koper, 68 di dokumen, 107 di keluarga (semua langkah dibuka);
- tablet mendatar 1280 px: kolom isi tetap 760 px, 520 px kosong, teks sama kecilnya dengan HP (16 px).

| Hukum | Isi | Bukti (v65.06) |
|---|---|---|
| L26 | Tidak ada teks di bawah 14 px (semua langkah dibuka) | `qa-prd59-uae` L26-L28, 5 halaman x 3 ukuran: 0 |
| L27 | Setiap kontrol minimal 44 x 44 px; kotak centang digambar sendiri 44 px, kotak 28 px, tanda centang jelas | sama: 0 |
| L28 | Tablet: teks isi 17 px (>= 700 px) dan 18 px (>= 1000 px); kolom 940 px di layar >= 1000 px; paragraf maksimal 72 karakter; tanpa geser samping | sama |

Batas jujur: ini ukuran dan keterbacaan, bukan rancang ulang tampilan. Keadaan yang diukur: halaman awal dengan semua
langkah dibuka; kuis SIM saat berjalan belum diukur untuk L26-L27.

### 8.8 Tanpa penjelasan berlebihan (owner 2026-11-28: "jangan ada kata2 penjelasan aneh yg over, jadi malah menyulitkan")

Diukur dulu (390x844, keadaan awal): kata terlihat 239 (dokumen), 345 (keluarga), 336 (koper), 241 (SIM); paragraf terpanjang
299 karakter (format ujian SIM), 204 (ringkasan jadwal), 173 (catatan fase).

| Hukum | Isi | Bukti (v65.08) |
|---|---|---|
| L29 | Penjelasan panjang dilipat di balik satu ketuk ("Catatan", "Asal kurs", "Sumber format ujian", "Tentang soal latihan", "Lihat daftar"); tidak ada paragraf di atas 140 karakter di layar awal; lipatan >= 44 px, terbuka saat diketuk, dan terbuka semua saat dicetak | `qa-prd59-uae` L29: 14 lipatan di 5 halaman, 0 paragraf panjang |

- Tidak ada isi yang dihapus: teks sumber dan peringatan tetap ada di dalam lipatan.
- Ringkasan jadwal keluarga: satu kalimat 204 karakter menjadi 3 baris (Keluarga berangkat, Semua selesai, Target 90 hari).
- Tracker di landing: rincian per menu dibuang dari kalimat (sudah ada di 4 kartu di atasnya).
- Kata terlihat sesudahnya: 154 (dokumen), 171 (SIM), 280 (koper sebelum daftar "Perlu dikonfirmasi" dilipat).
- Batas jujur: judul langkah dan isi langkah yang dibuka tidak disunting; kata-katanya berasal dari data bersumber.

### 8.9 Tooltip spesifik dan tanda negara (owner 2026-11-28)

Owner: "Lokasi tulisannya kantor yang didatangi, alamat dan jam layanan. Aneh general sekali, semua tooltip harus
specific dan detail" dan "banyak yang belum ada tandanya apakah itu di Indonesia atau proses di Abu Dhabi".

- Tombol info sebuah kolom di dalam langkah menampilkan data langkah ITU sebagai baris (tempat, alamat, jam, negara,
  situs, biaya, kurs, jenis angka, sumber, tanggal cek, langkah yang menunggu). Definisi kolom tidak dipakai lagi di
  dalam langkah. Judul tooltip memuat nomor dan nama langkah.
- Setiap langkah membawa tanda di kepalanya: Di Indonesia, Di Abu Dhabi, atau Online. Terlihat saat langkah tertutup.
- Hukum: L30 (tanda negara), L31 (tooltip per langkah, ID dan EN) di `tools/qa-prd59-uae.mjs`.

### 8.10 Sekolah anak lengkap sebelum berangkat (owner 2026-11-28)

Owner: "kelengkapan anak saya sekolah bagaimana?" dan "harus complete jangan sampai ada yang miss, apalagi saya
sudah di Abu Dhabi nggak bisa lagi bolak-balik".

Dibaca langsung 2026-11-28:
- ADEK Student Administrative Affairs Policy v1.2 (September 2025), 1.5: formulir, akta kelahiran, paspor anak,
  Emirates ID anak (boleh menyusul dengan surat pernyataan sampai akhir term), paspor dan bukti izin tinggal orang
  tua, berkas kesehatan sesuai DoH, dan untuk Grade 2 ke atas (juga Grade 1 yang masuk tengah tahun) laporan hasil
  belajar dan Transfer Certificate "attested if applicable to the country of transfer". 1.7: penempatan menurut
  umur per 31 Agustus dan kelas terakhir yang selesai. ADEK tidak menerbitkan daftar negara.
- Sumber sekunder (GEMS American Academy Abu Dhabi, lembar Transfer Certificate): untuk Asia wajib stempel
  sekolah, Kementerian Pendidikan, Kementerian Luar Negeri, dan Kedutaan UAE di negara asal; dokumen berbahasa
  Inggris atau Arab.

Perubahan:
- Rantai pengesahan rapor dan surat pindah menjadi empat langkah sendiri di Indonesia (Dinas Pendidikan, Kemenkum,
  Kemlu, Kedutaan UAE dan MoFA UAE), sebelum pendaftaran sekolah. Sebelumnya hanya catatan "bila diminta".
- Langkah "Pilih sekolah" berisi 8 jawaban tertulis yang diminta dari sekolah sebelum keluarga berangkat.
- Anak yang masuk kelas 1 juga mendapat langkah surat pindah (pindah di tengah tahun ajaran UAE).
- Hukum: L32 (urutan dan negara rantai), `test-uae-data` L21 (jalur terpanjang kini rantai sekolah).

Belum terbukti: loket, biaya dan lama di Dinas Pendidikan (tidak ada sumber resmi); apakah Dinas atau kementerian
pusat yang diterima sebagai "Ministry of Education"; tarif Kedutaan (halaman resmi tidak menampilkan angka).

### 8.11 Yang tidak bisa diambil lagi setelah berangkat (owner 2026-11-28: "sempurnakan semua jangan ada yang miss")

Audit: apa yang hanya bisa dikerjakan dari satu negara, dengan sponsor sudah di Abu Dhabi.

- Langkah baru `c-consent` (Di Abu Dhabi, per anak, sebelum paspor anak): surat pernyataan dan surat kuasa ayah,
  ditandatangani di Abu Dhabi, dilegalisasi KBRI bila Imigrasi meminta, lalu dikirim kurir. Sebelumnya hanya kalimat
  di dalam langkah paspor anak, tanpa waktu kurir di jadwal. Dasar: syarat Imigrasi (sumber lama) dan Putusan MA
  3038 K/Pdt/1981 lewat Hukumonline (dibaca 2026-11-28): surat kuasa yang dibuat di luar negeri harus dilegalisasi
  KBRI setempat.
- Isi Koper, 7 baris baru: rapor dan surat pindah yang sudah disahkan (menggantikan baris lama), buku KIA, SIM
  Indonesia asli (jalur Golden Chance, sumber sekolah mengemudi), KK dan KTP, dokumen asli suami yang tertinggal,
  surat kuasa untuk keluarga di Indonesia, rekam medis, nomor HP Indonesia untuk OTP bank. Baris tanpa aturan
  resmi diberi tingkat "Saran, belum ada aturan".

Belum terbukti: halaman resmi KBRI Abu Dhabi tentang legalisasi surat pernyataan tidak terbaca (tarif, jam,
syarat); alamat KBRI memakai data yang sudah ada (daftar misi MOFA UAE).

### 8.12 Daftar langkah lebih cepat terlihat, saring menurut tempat, KBRI terbaca (owner 2026-11-28)

Owner: "sempurnakan lagi uiux nya" dan, tentang halaman KBRI yang tidak terbaca, "harusnya bisa terbaca, cari cara".

UI/UX:
- Saring menurut tempat di kedua halaman langkah: Semua tempat, Di Abu Dhabi, Di Indonesia, Online, masing-masing
  dengan jumlah langkah yang belum selesai. Pilihan tersimpan. Bagian tanpa langkah tidak digambar saat disaring.
- Halaman visa keluarga: "Langkah berikutnya" naik ke bawah ringkasan; "Anak yang ikut" dan "Perkiraan waktu"
  pindah ke bawah daftar langkah; editor anak dan rincian jadwal dilipat; peta fase dua kolom di HP.
  Langkah pertama mulai di 1590 px (sebelumnya 3371 px) pada HP 390x844.
- Keterangan jadwal diperbaiki: rantai paling lama kini rantai sekolah, bukan penentu keberangkatan.
- Hukum L33 di `tools/qa-prd59-uae.mjs`.

KBRI Abu Dhabi (dibaca 2026-11-28):
- kemlu.go.id dan peduliwni.kemlu.go.id menjawab halaman "pemeliharaan terjadwal"; isi halaman lama dimuat lewat
  POST yang tidak ada di arsip. Yang terbaca: Buku Panduan Konsuler KBRI Abu Dhabi (gambar halaman 13, tarif SK
  001/KU/01/2022/SK): pengesahan tanda tangan atau legalisasi dokumen non-bisnis termasuk surat kuasa AED 95 per
  surat, syarat dokumen asli yang sudah dilegalisasi Kemlu PEA, Emirates ID, paspor, residence visa; Surat
  Keterangan pengganti SIM Indonesia AED 75. Hotline konsuler +971 56 511 5193.
- Halaman kontak Kemlu (arsip 2022-10-04): Villa No. 819, Sultan Bin Zayed Street (Str. 32), Al Bateen. Berbeda
  dari daftar misi MOFA UAE (42 Al Yaqout St, Al Rawdah). Keduanya ditulis di "Perlu dikonfirmasi".

Belum terbukti: tarif dan syarat tahun berjalan (buku tahun 2022); jam layanan; alamat mana yang berlaku.

### 8.13 Isi Koper dan Persiapan SIM: lebih mudah dipakai (owner 2026-11-28: "sempurnakan uiux isi koper dan persiapan SIM")

Isi Koper (57 barang, halaman 8892 px di HP):
- Peta kelompok di atas: 8 kelompok dengan jumlah siap; ketuk untuk loncat. Kelompok yang selesai bertanda centang.
- Tiap kelompok bisa dilipat; lipatan tersimpan. Ketuk di peta membuka kelompok yang terlipat.
- Saring "Belum siap saja" menyembunyikan barang yang sudah dicentang.
- "Lima hal yang paling sering salah" dilipat.

Persiapan SIM:
- Empat tombol mulai di layar pertama: Latihan per topik, Ujian simulasi, Langkah dan biaya, Galeri rambu.
- Latihan per topik naik ke 969 px (sebelumnya sekitar 1900 px, di bawah peta 11 langkah). Peta langkah pindah ke bawah.

Hukum L34 di `tools/qa-prd59-uae.mjs`. Ditemukan gate: lipatan hilang setelah muat ulang (state tidak dibaca saat
memuat), diperbaiki.

Batas jujur: barang pertama Isi Koper kini mulai di sekitar 1080 px (sebelumnya 912 px), karena peta kelompok
menambah tinggi; gantinya loncat ke kelompok dengan satu ketukan. Layar kuis saat berjalan tidak diubah.

### 8.14 Polesan: judul utuh, tombol kuis selalu terlihat, peta fase rapi di tablet (owner 2026-11-29: "berbaiki uiux lebih baik dan bagus", "improve and polish more")

Ditemukan dari tangkapan layar, masing-masing merah dulu di hukum L35:
- Judul halaman terpotong di HP ("Kelengkapan..."): kini dua baris, utuh, di 5 halaman x 2 bahasa.
- Kuis SIM: tombol Berikutnya di bawah lipatan setelah menjawab. Kini bar Sebelumnya / Keluar / Berikutnya menempel
  di bawah layar. Di layar pendek (HP mendatar, tinggi <= 520 px) bar ikut gulir, karena dua bar tetap menutup soal.
- Tablet 800 px: 5 fase visa keluarga terbagi 4 + 1 dan nama terpotong di tengah kata. Kini satu baris, tinggi sama,
  kata tidak pernah dipotong.
- Tombol alat (Buka semua, Unduh cadangan, Pulihkan) pindah ke bawah daftar langkah.

Batas jujur: isi langkah yang terbuka (12 bagian) dan layar hasil ujian tidak diubah di putaran ini.


### 8.15 Audit penuh: tanpa bug, tanpa error (owner 2026-11-29: "full audit, ensure no bug no error")

Gate baru `tools/qa-prd59-audit.mjs` (masuk `ci-verify.sh`), 72 pemeriksaan:
- A1: setiap tombol, chip, kotak centang dan lipatan diketuk di 5 halaman x 3 ukuran x 2 bahasa. Gagal bila ada
  page error, console error, permintaan gagal, geser samping, id ganda, kontrol tanpa nama, gambar rusak, atau
  teks "undefined"/"NaN".
- A2: tiap halaman dimuat dengan 6 macam data tersimpan yang rusak (bukan JSON, null, tipe salah, id hantu, nama
  berisi skrip).
- A3: bug dari tinjauan kode independen, masing-masing dibuktikan merah dulu.

Bug yang ditemukan dan diperbaiki:
| Bug | Akibat | Perbaikan |
|---|---|---|
| Riwayat ujian / daftar anak rusak di penyimpanan | Halaman SIM, Isi Koper, beranda relokasi jatuh | `UAEStore.read` memperbaiki bentuk data |
| "Buka langkah" saat saringan tempat menyembunyikan langkah | TypeError, tidak terjadi apa-apa | saringan dilepas, elemen dijaga |
| Cadangan Kelengkapan Dokumen diterima halaman Visa Keluarga (dan sebaliknya) | status langkah tertimpa diam-diam | nama cadangan per halaman; cadangan keluarga lama diterima hanya bila semua langkahnya langkah keluarga |
| Cadangan keluarga tanpa daftar anak | kemajuan anak ke-3+ hilang di perangkat baru | daftar anak ikut dicadangkan dan dipulihkan |
| Hapus anak pertama | kemajuan anak pertama menempel ke anak kedua | status digeser bersama anaknya; anak baru mulai kosong |
| "Uang yang disiapkan" menghitung langkah selesai | angka tidak turun, beda dengan beranda | hanya langkah belum selesai |
| Status langkah SIM diketuk | halaman loncat ke atas, fokus hilang | posisi dan fokus dipertahankan |
| Langkah SIM memakai kurs bawaan | total beda dengan halaman lain | memakai kurs tersimpan |
| Ujian dikumpulkan dengan soal kosong | tanpa peringatan; soal kosong masuk daftar salah | ketukan pertama bertanya, soal kosong tidak dicatat |
| Peta kelompok Isi Koper ke kelompok yang disaring | ketukan tidak berbuat apa-apa | saringan dilepas |
| Tanggal selesai memakai UTC | 00:00-07:00 WIB tercatat kemarin | tanggal lokal |
| Elemen tergulir ke bawah bar atas | pilihan jawaban/fokus tertutup di HP mendatar | `scroll-margin` |

Batas jujur: tidak diuji di Safari sungguhan (aturan cadangan untuk peramban tanpa popover ditambahkan, belum
terbukti di perangkat); Isi Koper masih menulis "x dari N siap" untuk seluruh kelompok saat disaring; fokus setelah
menjawab soal kuis belum dikembalikan ke pilihan.

### 8.16 Peta alur: seluruh proses dalam satu gambar (owner 2026-11-29: "alurnya dan timeline dibuat gambar flowchart semacamnya agar terlihat keseluruhan proses")

Bagian baru "Peta alur" di beranda relokasi (`games/uae/uae-alur.js`), dibangun dari data langkah yang sama dengan
daftar periksa (`needs`, tempat, `days`, status tersimpan); tidak ada yang diketik dua kali.
- Tiga tab: Visa keluarga, Dokumen kerja, SIM, masing-masing dengan jumlah selesai.
- Jadwal per bagian (hanya Visa keluarga, satu-satunya yang punya data lama langkah): satu garis per bagian dari
  paling cepat mulai sampai paling lambat selesai; garis tebal = rantai paling lama. Jadwal 42 langkah dilipat.
- Urutan langkah: dua jalur (Di Indonesia, Di Abu Dhabi), satu baris per tingkat ketergantungan, satu panah per
  `needs`. Tiap kotak menulis "Setelah langkah 5, 12" karena panah bisa bersilangan. Kotak membuka langkahnya.
- Aturan tempat (`placeOf`) pindah ke `uae-flow.js` supaya dipakai bersama.

Dibuang setelah dilihat di tangkapan layar: gambar panah antar-bagian. Ia terbaca "Anak dulu, baru Istri",
padahal tanggalnya Anak 18 Jan dan Istri 28 Des; bagian berjalan bersamaan, hanya langkah tertentu yang menunggu.

Hukum A4 di `tools/qa-prd59-audit.mjs` (3 ukuran x 3 tab): jumlah kotak = jumlah langkah, jumlah panah = jumlah
`needs`, semua panah mengarah ke bawah, kotak tidak bertumpuk, angka "Setelah langkah" sama dengan panah, garis
jadwal mengikuti urutan, status tersimpan tampil, tautan membuka langkah yang benar. Merah terbukti dengan mutasi
(satu angka dibuang: 3 gagal).

Batas jujur: di jalur yang berisi banyak kotak, panah lewat di belakang kotak dan bersilangan; angka di kotak yang
pasti. Dokumen kerja dan SIM belum punya data lama langkah, jadi tanpa jadwal. Gambar keluarga 3827 px di HP.

### 8.17 Peta alur digambar ulang sebagai rel (owner 2026-11-29: "peta alurnya berantakan panah-panahnya")

8.16 menggambar satu kurva per `needs`: 48 kurva bersilangan di belakang 42 kotak. Diganti:
- Satu kartu per bagian (Saya, Istri, Anak 1, Anak 2, Berangkat). Di dalamnya langkah disusun sebagai rel: tiap
  langkah di rel menunggu langkah tepat di atasnya, jadi garisnya pendek dan lurus. Tidak ada kurva.
- Syarat lain ditulis di langkahnya: "Setelah langkah 5, 12". Tiap `needs` tampil tepat satu kali.
- Kartu berjajar di layar lebar, bertumpuk di HP. Tag tempat ada di tiap langkah.

Hukum A4 diperbarui: tiap rel menghubungkan dua langkah yang bersebelahan, tidak ada langkah bertumpuk, jumlah rel +
jumlah yang tertulis = jumlah `needs` (keluarga 48 = 28 + 20). Merah terbukti dengan mutasi (3 gagal).

## 8.18 Easier on a phone: folding parts and "send the tasks in Indonesia" (v65.24, 2026-11-30)

Owner, 2026-11-30: "Continue improve more uiux dan fature2 agar mudah saya".

Found by looking at the landing page at 390x844: the page was 8,696 px tall, 5,992 px of it the flow map. The owner
is in Abu Dhabi and the wife does the steps in Indonesia, but the app had no way to hand her the list.

1. **Parts fold.** Each part of the flow map is a `<details>`. At load only the first unfinished part is open. One
   button opens or closes all. What the reader opened survives a tab switch.
2. **Send the tasks in Indonesia.** One button builds plain text: every step done in Indonesia that is not finished,
   in step order, with its map number. It goes to the phone's share sheet; without one it is copied; without a
   clipboard it is shown in a text box to copy by hand. Always Indonesian (it is for the family). Nothing is sent by
   the app itself. Hidden on the licence tab (no step in Indonesia).

Laws (gate `tools/qa-prd59-audit.mjs` A5, red on v65.23: 3 failed):
- A5 fold, 390x844: 5 parts, 1 open at load (the first), headers at least 48 px, open all and close all work,
  42 of 42 steps kept, section 1,929 px folded against 5,978 px open.
- A5 send: the copied text is exactly the 29 open steps in Indonesia, in order.
- A5 send follows saved status: one step marked done, 29 lines become 28.
- A5 licence tab: button hidden, nothing copied.
- A4 unchanged (measured with the parts open): 3 sizes, 3 tabs.

Not proven: the share sheet on a real phone (the gate uses a stand-in clipboard); real Safari.

## 8.19 One link carries all the notes to another phone (v65.25, 2026-11-30)

Owner, 2026-11-30: "Continue improve more uiux dan fature2 agar mudah saya".

Everything is saved on one phone only. The owner is in Abu Dhabi and the wife in Indonesia; to see the same progress
she had to receive four backup files, one per tool, and restore each on its own page.

1. **Send.** The landing page has a section "Pindah ke HP lain" with one button. It packs the documents, family
   visa, list of children, suitcase and licence steps into one link (`relokasi-uae.html#bawa=...`), compressed when
   the browser can. The link goes to the share sheet; without one it is copied; without a clipboard it is shown in a
   text box. Quiz practice history stays on its own phone.
2. **Receive.** Opening the link shows a panel at the top: the date the notes were saved, "Ganti catatan di HP ini"
   and "Batal". Nothing is written before the tap. After it the link part is removed from the address.
3. **Private.** The notes sit after `#`, which a browser never sends to a server. The app sends nothing itself.
4. **Damaged link.** A link that cannot be read says so and changes nothing.

Laws (gate `tools/qa-prd59-audit.mjs` A6, red on v65.24):
- A6 send, 390x844: the copied text holds one link to this page; buttons at least 44 px; 0 page errors.
- A6 receive: on a clean phone the link shows the panel and writes nothing; "Batal" writes nothing; "Ganti" makes
  the 4 stores and the licence steps equal to the sender's; the address has no `#bawa` after either.
- A6 quiz history of the receiving phone survives.
- A6 damaged link: message shown, nothing written, no page error.
- A6 without compression (`CompressionStream` removed): the link still round-trips.

Not proven: the share sheet and a long link inside WhatsApp on a real phone; real Safari.

## 8.20 Two phones merge instead of overwrite (v65.26, 2026-11-30)

Owner, 2026-11-30: "CONTINUE". Found in 8.19: the received link replaced everything, so when both phones had ticked
steps, the one who sent last erased the other's work.

1. **Merge is the first button** on the receive panel: "Gabung dengan catatan di HP ini". "Ganti semua" stays as
   the second button, "Batal" as the third.
2. **Rule** (`UAEStore.merge`, this phone = a, the link = b): per step the further status wins (todo, doing, done)
   with its date and cost; the earlier start date is kept; checked papers and packed suitcase items add up; both
   notes are kept, once; a step only one phone knows is kept; a setting both phones hold stays this phone's; the list
   of children comes over only when this phone has none.
3. **What merge cannot do:** carry an un-tick. A step set back to "belum" on one phone returns to "selesai" after a
   merge with a phone that still has it finished. "Ganti semua" is for that.

Laws:
- `tools/test-uae-data.mjs` L8.20, 13 checks: status, dates, papers, notes (no repeat on a second merge), unknown
  steps, settings, inputs unchanged, same link twice changes nothing, same finished steps whoever sends first,
  suitcase, children, damaged input. Red: with "this phone always wins" 3 fail; on the v65.25 store 1 fails.
- `tools/qa-prd59-audit.mjs` A7, 390x844: three buttons at least 44 px, focus on merge, no sideways scroll; after
  merge the sender's finished step and this phone's own finished step are both finished, suitcase of both, licence
  steps of both, quiz history kept, address clean.
- A6 unchanged (replace still equals the sender).

Not proven: on a real phone; real Safari.

## 8.21 Search box for the long lists (v65.27, 2026-12-01)

Owner, 2026-11-30: "Continue improve more uiux dan fature2 agar mudah saya" (renewed 2026-12-01: "CONTINUE").

Found by looking at 390x844: Visa Keluarga is 11,682 px (42 steps), Isi Koper 9,211 px (63 lines), Kelengkapan Dokumen
6,620 px (21 steps). To find one step ("akta", "KBRI") the reader had to scroll and read every card.

1. **One search box** above the list on the three pages (`games/uae/uae-find.js`). Every word typed must be in the
   item. Capital letters and accents do not matter.
2. **A step is found by its head** (title, office, place, cost), not by the folded text inside it. First version
   searched the folded text too: "akta" returned 17 steps, 7 of them without the word on screen. Rejected after
   looking at the screenshot. Now 10, each showing the word.
3. **It reads the text on screen**, so it works in Indonesian and English and together with the status and place
   filters. Groups with no result disappear. A folded packing group still gives up its items.
4. **Count and clear.** "10 cocok" or "Tidak ada yang cocok. Coba kata lain."; one "Hapus" button (the browser's own
   small x is hidden, two clear buttons were one too many); Escape clears; a tap on the phase map clears, so the
   map still leads to its group.
5. Nothing is saved. A reload shows the whole list. Not printed.

Laws (gate `tools/qa-prd59-audit.mjs` A8, 18 checks; red before the feature: 9 failed; red again for the visible-word
rule: 4 failed; red again for three code-review findings: 3 failed):
- A8 word, each page at 390x844: box at least 48 px high, font at least 16 px (no zoom on iOS), fewer items shown
  than all, every shown item has the word in its visible text, page shorter, count said, clear button at least 44 px.
  Measured: visa 10 of 42 (11,778 to 4,912 px), documents 1 of 21, packing 2 of 63 (9,307 to 1,853 px).
- A8 no match: 0 items, 0 group headings, a sentence without a number.
- A8 clear: all items back, same page height, no message.
- A8 English: the English word finds the items, the count says "found".
- A8 packing: a folded group still shows its results; a tick keeps the search and is saved; a map tap ends it.
- A8 review findings (all three reproduced before the fix): "Buka langkah" during a search ends the search and shows
  the step; a status tap during a search keeps the focus on its button (the item worked on is never hidden); a folded
  packing group shown by a search says `aria-expanded="true"`.
- Paper always carries the whole list (the hiding rule is `@media screen`). Not gated.
- 0 page errors.

Not proven: a real phone keyboard; real Safari. Limit: a word that is only inside a step (a document in its list) is
not found; the reader opens the step for that.

## 8.22 Mark the step done on the landing page; licence notes survive on a new phone (v65.28, 2026-12-01)

Owner, 2026-11-30: "Continue improve more uiux dan fature2 agar mudah saya" (renewed 2026-12-01: "CONTINUE").

1. **"Tandai selesai" on the landing page.** The landing page names the step to do now (one "Mulai dari sini" card,
   three "Yang dikerjakan sekarang" cards), but finishing it meant: open the tool page, find the step, open it, tap
   "Selesai". Each of the four cards now has a "Tandai selesai" button. The step is saved as done with today's date
   and the page is read again from the saved data, so every number on it follows.
2. **One tap takes it back.** After the tap a bar at the bottom says "Ditandai selesai: (step)" with "Batalkan".
   "Batalkan" puts back the saved text exactly as it was. The bar is offered once and leaves after 20 seconds.
3. **Bug found while building this, live since v65.25.** Licence (SIM) steps written without `"v": 1` were read as
   the first saved shape and dropped. "Pindah ke HP lain" wrote exactly that on a phone with no licence data yet, so
   the sender's licence steps did not show there, and opening the licence page then saved the empty list.
   `UAEQuiz.migrate` now keeps steps that already have the v1 shape. A phone that already opened its licence page
   after receiving cannot get those steps back; sending the link again repairs it.

Laws (gate `tools/qa-prd59-audit.mjs` A9 and A7, `tools/test-uae-data.mjs` L8.22; red first: A9 crashed with 0 buttons,
A7 new phone 2 failed, L8.22 1 failed on the old reader):
- A9 buttons at 390x844: 4 buttons, each at least 44 px, no sideways scroll.
- A9 each of the three "now" cards: done count +1, the next step changes, the bar names the step, undo at least 44 px.
- A9 undo: the saved data is identical to before the tap, the bar is gone.
- A9 "start here": the lead step is saved as done with a date, the lead moves on.
- A9 a second load shows no bar.
- A7 new phone, replace and merge: the licence step that arrived is read as done by the reader the pages use.
- L8.22: `migrate` keeps v1 steps saved without "v", and still reads the first shape.

Not proven: a real phone; real Safari. Limit: marking a step done here does not tick its papers; the paper count stays.

## 8.23 Search finds words inside a step (v65.29)

Limit left by 8.21: a step was found by its head only. The papers, the reason and the address sit inside the folded
part, so "materai", "sponsor" or a street name found nothing.

Design:
- `games/uae/uae-find.js`: a word that is not in the head is looked for inside the step (its text and the reader's own
  note; not the status and print buttons). All words must be found in head + inside.
- The 8.21 rule stays: a result shows the word that found it. A step found by its inside gets one line under the head,
  "Di dalam langkah: ..." with about 100 characters around the word. The line goes when the step is opened (the text
  itself is then on screen), when the search ends, and on paper.
- Packing items have no folded part: unchanged.

Laws (gate `tools/qa-prd59-audit.mjs` A8, one check per step page; red on the 8.21 module: 2 failed, 0 steps shown):
- A word that is in no head (picked from the page) shows more than 0 and fewer than all steps.
- Every shown step has the word on screen (`innerText`), one place line per shown step, each line under 160 characters.
- The label is English in English mode ("Inside the step:").
- Page width stays 390 px; after Escape 0 lines are left.

Seen in a screenshot (390x844, "akta"): 17 steps, 10 by head, 7 with a place line.

Not proven: a real phone. Limit: only the first place inside a step is shown.

## 8.24 Jump links on the landing page (v65.30)

The landing page is 5,006 px at 390x844: "Yang dikerjakan sekarang" starts at 2,857 px, below the flow map, and
"Pindah ke HP lain" at 4,750 px. Nothing on the first screens says these parts exist.

Design: one row of four links under the four tools (`#u-jump` in `games/relokasi-uae.html`): "Dikerjakan sekarang",
"Peta alur", "Tracker", "Pindah ke HP lain". Plain anchors, no script. The order of the page is unchanged (the flow
map was asked for by the owner in 8.16 and stays where it is). Not printed.

Laws (gate `tools/qa-prd59-audit.mjs` A10, Indonesian and English; red before the row: 2 failed, 0 links):
- 4 links, each 44 px or taller, inside the first 1,100 px of the page, page width 390.
- After a tap the heading of that part is on screen, below the top bar.
- English mode shows English labels.
- 0 page errors.

Seen in screenshots at 390x844 (two rows) and 800x1280 (one row).

Not proven: a real phone.

## 8.25 Isi Koper per person: husband first, then wife and two children (owner 2026-12-04, DRAFT, not built)

Owner: "Yg isi koper relokasi uae. Itu pisah antara suami, istri dan 2 anak. Karena kan saya akan berangkat dulu."

### Today (read in the code, v65.32)
- `games/koper-uae.html` + `uae/uae-koper-data.js`: one list, 8 groups, written as "what the wife packs for herself
  and the children". Tags: `who` = ibu 26, anak 18, semua 22. There is no list for the husband.
- One tick per item (`saved.got[id]`). An item for "Anak (2)" or "Semua" has one tick for everybody, so nobody can
  see that child 1 is packed and child 2 is not.
- One trip is assumed. The husband flies first and alone; the wife flies later with two children and no second adult.

### Goal
Each traveller opens their own suitcase list and ticks their own items. The two departures are separate: what the
husband takes ahead is no longer on the wife's list, and the wife sees only what she must carry for herself and
each child.

### Design
1. **Two departures.** `Keberangkatan 1: Suami` and `Keberangkatan 2: Istri dan anak`. Each has its own date (optional,
   typed by the parent; with a date the page shows "H-n").
2. **Four travellers.** Suami, Istri, Anak 1, Anak 2. Children's names and ages come from the family page
   (`uae-family-data`); with no saved child the labels are "Anak 1", "Anak 2". More or fewer children follow the saved
   list, nothing is hardcoded to two.
3. **Chooser on top:** one button per traveller plus `Semua`. The choice is remembered. Each button shows that
   person's count ("Suami 12/31").
4. **Tick per person.** Saved as `got[person][itemId]`. An item for several people shows one row in each person's
   list. In `Semua` the row shows one small tick box per person, with the name.
5. **Data.** `who` becomes a list of roles: `suami`, `istri`, `anak`, or several. A new field `trip` is derived from
   the roles (suami = 1, others = 2).
   - Shared family items (one per family, for example the document folder, power adapters, medicine box) get
     `carrier`: the person who carries it by default. The parent can move a shared item to another traveller with
     one tap ("Dibawa oleh: Suami / Istri"). This is how the husband takes weight off the later trip.
   - Child items may carry `minAge` / `maxAge` (months), so a 3-year-old and an 8-year-old do not get the same list.
6. **New content for the husband** (same source rule as the rest: every item has a source and a grade; no source =
   grade `belum`, shown as a precaution):
   - documents he needs to sponsor the family (already researched in `uae-docs-data.js`; linked, not copied);
   - first weeks alone: work clothes, a small first-night kit, what to buy there instead of carrying;
   - `Titipan untuk keberangkatan 2`: items the family will need on arrival that he can bring or buy ahead.
7. **Wife travels with two children and no second adult.** Her list gets a short block "Sendirian dengan 2 anak":
   what goes in the bag under the seat, one change of clothes per child in the cabin, documents in one folder she
   holds. Airline rules for children come from the sources already in the file (`ETI_KIDS`).
8. **Baggage count per person.** Each traveller's header shows cabin and checked pieces as the parent types them
   (pieces and kg per ticket; no default is invented, the field starts empty with a link to the airline page).
9. **Old ticks are kept.** Migration: an old tick on an `ibu` item goes to Istri; on an `anak` or `semua` item it goes
   to every traveller of departure 2. Nothing is lost, nothing is ticked for Suami.
10. **Sync, print, search, English** keep working: two phones merge per person and per item (8.20), print gives one
    page block per traveller, search (8.21, 8.23) searches the chosen traveller, all new text goes through `ui3.json`.

### Laws (each red on v65.32 first)
- K1 The chooser shows one button per saved traveller (2 children saved = 4 + Semua; 1 child = 3 + Semua), each
  >= 48 px, on screen at 390x844 and 844x390.
- K2 Ticking an item as Anak 1 leaves the same item unticked for Anak 2; both survive a reload.
- K3 Suami's list has 0 items tagged only for istri or anak; Istri's list has 0 items tagged only for suami.
- K4 Moving a shared item from Istri to Suami removes it from her list, adds it to his, and both counts change by 1.
- K5 Migration: a saved state from v65.32 with n ticks gives the same n items ticked for Istri/children after the
  update, and 0 for Suami.
- K6 Every new item has `src` with at least one https link or grade `belum`; `test-uae-data.mjs` fails otherwise.
- K7 A child aged 36 months and a child aged 96 months get different lists where an item has an age limit.
- K8 Two phones: a tick for Suami on phone A and a tick for Anak 2 on phone B both exist after a merge.
- K9 English: 0 untranslated strings on the page in English mode; print shows one block per traveller.
- K10 No regression: `qa-prd59-audit`, `qa-prd59-uae`, `test-uae-data`, export to OUT_COUNTRY_RE and its live gate.

### Open decisions (owner)
- D1 Shared items: default carrier Suami (he goes first, lighter second trip) or Istri?
- D2 Does the husband's list also cover the first flat (bedding, kitchen basics to buy there), or the suitcase only?
- D3 Dates of both departures: typed in the app, or not needed?

### Limits
- The husband's content is new research; anything without a page I have read is marked `belum`.
- Baggage allowance depends on the ticket; the app records what the parent types and does not guess.

## 8.26 More interactive, easier to use (owner 2026-12-04: "improve uiux relokasi uae, lebih interactive dan mudah pemakaiannya, best practice design")

### Measured on a phone (390x844, v65.32, screenshots read)
| Page | Height in screens | Things to tap | Words |
|---|---|---|---|
| relokasi-uae | 6.1 | 132 | 582 |
| pindah-abudhabi | 8.0 | 54 | 719 |
| visa-keluarga-uae | 14.0 | 90 | 1353 |
| koper-uae | 11.0 | 155 | 1075 |
| ujian-sim-abudhabi | 4.2 | 40 | 310 |

Findings:
1. Moving between the five tools always goes through the landing page (back, then a card): 2 taps and a page load.
2. On the long lists the progress count, the filters and the search box scroll away after the first screen. After a
   tick 8 screens down nothing on screen says how far the parent is or what is next.
3. A tick gives no answer: no count, no undo, a finished group stays open at full height.
4. In Isi Koper the first item starts on the second screen (153 words and an 8-tile map come first).
5. In the step lists a step that waits for another step looks like one that can be done today.

### Design (standard mobile patterns, no library)
- **A. Bottom bar with the five tools** on every relocation page (Beranda, Dokumen, Visa, Koper, SIM): icon + word,
  the current page marked (`aria-current="page"`), each target >= 48 px, safe-area padding, hidden in print. Module
  `uae/uae-nav.js`, one place.
- **B. "Berikutnya" bar.** When the page progress card is off screen, a thin bar above the bottom bar shows the
  count ("12 dari 57") and one button `Berikutnya`: it scrolls to the first unfinished item that is shown, opens its
  group when folded, and marks it for 2 s. Works on Koper, Dokumen and Visa.
- **C. A tick answers.** Koper: a toast "Siap: <item>. 13 dari 57" with `Urungkan` (5 s). A group whose items are all
  ticked folds itself once and shows a tick in its header.
- **D. "Bisa dikerjakan sekarang"** filter on Dokumen and Visa: only steps that are not done and do not wait for
  another step.
- **E. Koper first screen:** the group map becomes one row that scrolls sideways; the first item is on the first
  screen.
- Motion: transform/opacity only, <= 200 ms, none under `prefers-reduced-motion`.

### Laws (each red on v65.32 first; gate `tools/qa-prd59-ux.mjs`, 390x844 and 844x390)
- U1 Every relocation page has the bottom bar: 5 links, each >= 48 px high, exactly one `aria-current`, a tap opens
  the right page, the bar never covers the last item of the page (page bottom padding >= bar height).
- U2 After scrolling 3 screens on Koper, Dokumen and Visa the count is visible and equals the page's own count; a tap
  on `Berikutnya` puts the first unfinished shown item inside the screen.
- U3 Koper: a tick shows the toast with the new count; `Urungkan` restores the tick and the count; ticking the last
  item of a group folds it.
- U4 "Bisa dikerjakan sekarang" shows n steps, all of them not done and none with a "Tunggu langkah" tag; n > 0 on a
  fresh state.
- U5 Koper at 390x844: the first tick box starts above 844 px on first load.
- U6 English mode: 0 untranslated new strings. Print: bars hidden.
- U7 No regression: `qa-prd59-audit` (63), `qa-prd59-uae`, `test-uae-data`, export + live gate.

### Order
Release 1: A + B. Release 2: C + E. Release 3: D. Then 8.25 (per-person suitcases) on the new base.

### 8.26 result, release 1 (v65.33): A + B
- `uae/uae-nav.js` + CSS: bottom bar on the five pages; "Berikutnya" bar (`.u-gobar`) on Koper, Dokumen, Visa.
- Gate `tools/qa-prd59-ux.mjs`, in `ci-verify.sh`: red on v65.32 (0 passed, 11 failed), now 28 passed, 0 failed at
  390x844 and 844x390. Screenshots read.
- Caught on the way: my bar first used the class `.u-next`, the name of the page's own "Langkah berikutnya" card, which
  pinned that card to the bottom (seen in the 844x390 screenshot; the gate now checks the card's position). Tab labels
  were 12 px, under the 14 px law of `qa-prd59-uae` (3 failed, then 169 passed).
- The quiz bar, the undo bar and the tooltip sheet sit above the bottom bar.
- Not done: C (tick answers), D ("Bisa dikerjakan sekarang"), E (Koper first screen). Not proven: a real phone.

### 8.26 result, release 2 (v65.34): C + E
- Koper: a tick shows "Siap: <barang>. n dari 57" with `Urungkan` for 5 s; a group folds when its last item is ticked
  and opens again on a tap; undo reopens it.
- Koper on a phone (< 600 px): group map and filter chips are one row each that scrolls sideways, summary panels and
  the tips panel are tighter, the group note moved under its list, the empty search-result line keeps no room.
  First tick box: 1343 px before, 729 to 773 px now; the bottom bar starts at 787 px.
- Gate: U3 and U5 red first (3 failed), now `qa-prd59-ux` 31 passed. Regression: audit 113/0, uae 169/0,
  test-uae-data 1729/0. Screenshots read.
- Not done: D ("Bisa dikerjakan sekarang"). Not proven: a real phone.

### 8.26 result, release 3 (v65.35): D
- Dokumen and Visa: chip "Bisa sekarang" (filter value `ready`): steps not done and waiting for no other step.
  Fresh state: Dokumen 7 of 21, Visa 11 of 42. Gate U4 red first (2 failed), `qa-prd59-ux` 33 passed.
  Regression: audit 113/0, uae 169/0, data 1729/0.
- v65.34 proven on the live standalone site (OUT_COUNTRY_RE, 390x844, cache off): bottom bar on the landing page
  marks "./", a tap opens Koper, a tick shows "Siap: Paspor, ... 1 dari 57" with Urungkan, undo gives "0 dari 57",
  "Berikutnya" marks the first item, the home tab returns to index.html, 0 page errors. Screenshot read.
  The first deploy of v65.33 there failed in `actions/deploy-pages` (no artifact found); a rerun was started and the
  next push deployed.

### 8.25 result, step 1 (v65.36): one suitcase per traveller
Built with these defaults, because D1 to D3 are not answered yet: nothing in step 1 depends on them.
- `uae-koper.js`: travellers = Suami, Istri and every saved child; buttons `#kp-who` (family view "Istri dan anak" first,
  the old list). Ticks saved per traveller in `gotp['<orang>:<barang>']`; `got[barang]` stays "the wife and every child
  have it", so the landing card and the tracker keep their meaning. A family-view tick sets all of them; a partly
  ticked item shows the half state.
- Suami sees the 18 packable items tagged for everyone and none tagged only for the wife or a child.
- Old ticks migrate to the wife and children, none to Suami. `UAEStore.merge` merges `gotp` (two phones).
- On a phone the "Anak yang ikut" panel is hidden (the buttons name the children); the first tick box stays on the
  first screen (727 to 771 px, bar at 787).
- Gate `tools/qa-prd59-koper-who.mjs` in `ci-verify.sh`: red before (1 passed, 4 failed), 8 passed now (K1 at two
  sizes, K2, K3, K4, K5, K8). Regression: audit 113/0, uae 169/0, ux 33/0, data 1729/0. Screenshots read.
- Not built: items only for the husband (needs sourced research), shared-item carrier (K4 of the plan), baggage
  per person, the two departure dates, age limits per child (K7), print per traveller, English check of the new
  headings (K9). The group title "dipegang ibu" also shows in the husband's view. The landing card counts the
  family trip only.

### v65.37: tick boxes 48 px, the partly-ticked state is drawn
- CI of v65.35 stopped at `qa-game-a11y`: Koper rose to 1 small target. The 44 px tick box had come onto the first
  screen (8.26 E) and that gate asks 48 px. Tick boxes are 48 px now (K2 checks the smallest one).
- The family view marked a partly ticked item only as `indeterminate`, which draws nothing on a restyled box. It now
  draws a bar; K2 checks the drawn bar. Screenshot read.
- a11y 3/0, audit 113/0, uae 169/0, ux 33/0, koper-who 9/0, instruction 2/0, static set green.

### 8.25 result, step 2 (v65.38): the husband's own items
- New group "Suami: berkas kerja (tas kabin)", 3 items tagged `who: 'suami'`: attested degree and transcript, signed
  contract, first money. They repeat the bring list of the step "Tiket, uang awal, dan berkas yang dibawa di kabin" in
  Kelengkapan Dokumen; no new research. Grade `belum` (the linked u.ae page does not state the list).
- They show only in Suami's suitcase (21 rows now); the family view and the landing card still count 57.
- In Suami's view the group title drops "dipegang ibu".
- `__uaeKoper.items` now counts the rows of the chosen traveller (the old gate read the whole data: 3 failed, then
  169 passed).
- Gate K3b red first (0 items of his own), `qa-prd59-koper-who` 10 passed; ux 33/0, audit 113/0, uae 169/0,
  data 1738/0.
- Still open: first weeks alone (clothes, what to buy there), "titipan" for the second trip, shared-item carrier,
  baggage per person, departure dates, age limits per child, print per traveller. D1 to D3 unanswered.

### 8.25 result, step 3 (v65.39): count per traveller, optional departure date
- K9: every chooser button carries that suitcase's own count ("Suami 1/21"), whichever view is open.
- K10: one optional date per trip (Suami; wife and children share one). A text button in the summary panel shows
  "Atur tanggal" or the countdown ("12 hari lagi", "Hari ini", "Sudah berangkat") and opens the date field. Saved in
  `saved.dates = { suami, keluarga }`. Default of D3 (dates optional) taken; the owner has not answered.
- A separate date row was tried first: it pushed the first tick box under the bottom bar (U5 red, 799 px against
  787). The button form keeps it at 737 to 785 px. Margin is 2 px: any new row above the list will break U5.
- Print per traveller needed no change: measured, the print of Suami's view is titled "Isi koper suami" and lists
  his 24 rows with folded groups opened (PDF read).
- Gates red first (K9, K10), then `qa-prd59-koper-who` 13 passed; ux 33/0.

## 8.27 New menu "Dilarang Dibawa" (owner, 2026-12-05)

Owner: "Tambah 1 menu tambahan utk yg gak boleh di bawa, deep research pastikan valid dan lengkap misal list obat yg
gk boleh, uang cash sebesar xxx yg gak boleh di bawa. Rancang prdnya."

### Today
Isi Koper holds 6 "jangan dibawa" rows at the end of a 66-row list. There is no place that answers "may I bring X?"
and no amounts (cash, cigarettes, gift value, months of medicine) in one view.

### Research (2026-12-05). What was read, and what could not be read
Read in full, text quoted in the data file:
| Source | What it gives |
|---|---|
| Abu Dhabi Customs, Restricted and Banned Commodities (adcustoms.gov.ae) | 12 prohibited groups; 28 restricted groups with the authority that gives the permit |
| Dubai Airports, Arrivals prohibited items (dubaiairports.ae) | prohibited list; duty-free limits: gifts AED 3,000, 400 cigarettes or 50 cigars or 500 g tobacco, alcohol 4 litres or 2 cartons of beer; cash rule; no cigarettes or alcohol for under 18; e-cigarettes and medicines must be declared; no seedlings with soil; no food in commercial quantity |
| ICP (federal customs authority) news release on cash | every traveller over 18 may carry up to AED 60,000 or its equivalent without disclosure; above it, disclose in the "Afseh" system; fine or referral for not disclosing |
| UAE Embassy, Bringing medication into the UAE | controlled medicine needs MOHAP approval before the trip; a prescription for the quantity carried; other medicines need no prior approval |
| Etihad, Prohibited items and dangerous goods | one power bank per passenger, 100 Wh or less, not used on board; liquids 100 ml in the cabin; knives, scissors over 6 cm and tools only in checked baggage; stun devices and gun-shaped lighters nowhere |
| Setkab (PP 99/2016) | cash or bearer instruments of Rp 100 million or more, in or out of Indonesia, must be reported to Bea Cukai; rupiah cash of Rp 100 million or more going out needs a Bank Indonesia permit; fine 10 %, at most Rp 300 million |

Could not be opened from this network (connection reset, 401, 404 or timeout, tried by curl, by a reader service,
by a fetch agent and by headless Chrome): the MOHAP permit page, the MOHAP "Annex to travellers guidelines" PDF (the
list of controlled medicines by name), the Dubai Customs passenger guide PDF, the u.ae customs pages, the federal
travellers guide. Consequences, stated on the page itself:
- **Medicine names are not a closed list here.** The page names the groups the embassy and the earlier research
  (8.9, MOFA copy of the annex) give (codeine, tramadol, sleeping pills, ADHD medicine, diazepam, alprazolam), grades
  them, and tells the reader to check each medicine by its active ingredient in the MOHAP list (link) or at
  800 111 11. It must never say "everything else is fine".
- Quantity of medicine: sources differ (3 months ordinary, 1 month controlled; one annex text says 3 months). Shown
  as a conflict, with the cautious figure first.
- Kratom, CBD, poppy seeds, pork, home-cooked food: only secondary sources found. Listed with grade "sekunder" or
  left out; never graded "resmi".

### Design
One new page `games/larangan-uae.html`, title "Dilarang Dibawa", sixth entry of the relocation menu (landing card and
bottom bar), in both the Dunia Emosi copy and OUT_COUNTRY_RE.

1. **Four levels, one colour word each, never colour alone:** "Dilarang" (never, no permit exists), "Perlu izin"
   (allowed only with a permit obtained before flying, with the authority named), "Ada batas" (allowed up to an
   amount), "Aturan pesawat" (airline cabin and baggage rules).
2. **The answer first.** Every row is one line: the thing, then the rule in at most 12 words, with the number in
   bold ("Uang tunai: lapor bila lebih dari **AED 60.000** per orang dewasa"). Why, penalty, source link, grade and
   check date sit behind the info button (same tip box as Isi Koper).
3. **Find by typing.** The search box of 8.21 on top: "paracetamol", "rokok", "drone". No result says so and
   shows the MOHAP and customs contacts instead of an empty screen.
4. **Level chips** filter the list; counts on each chip.
5. **Cash checker** (the owner's own example). Two fields per trip: amount in AED-equivalent carried by each adult,
   amount carried by each child. Output in words: "Tidak perlu lapor" or "Wajib lapor di Afseh sebelum terbang",
   computed as: a child's amount is added to the accompanying adult's; threshold AED 60,000 per adult. A second
   field for rupiah cash: Rp 100 juta or more means report to Bea Cukai and, for rupiah notes, a Bank Indonesia
   permit. No exchange rate is guessed: the UAE field is typed in AED-equivalent, the Indonesia field in rupiah.
6. **Conflicts and limits of the research** in a folded block at the end, as on Isi Koper.
7. Isi Koper keeps its 6 rows and gains one link "Daftar lengkap yang dilarang".
8. English through the same dictionary; print lists everything unfolded.

### Laws
- B1 The page loads at 390x844 and 844x390 with 0 page errors; text at least 14 px, controls at least 48 px.
- B2 Every row has a level, a rule text, at least one https source or the grade "belum", a grade and the check date.
- B3 Every number shown in a rule (60.000, 3.000, 400, 50, 500, 4, 100 Wh, 100 ml, 100 juta, 10 %) is found in the
  quoted source sentence stored with the row (data test, not eyeballing).
- B4 Search "tramadol", "rokok", "drone", "uang" each shows a matching row; a nonsense word shows the contact line.
- B5 Level chips: each shows only its level, counts add up to the total.
- B6 Cash checker: adult 59,999 says no report; 60,001 says report; adult 40,000 plus child 25,000 says report;
  rupiah 99,999,999 no report, 100,000,000 report plus Bank Indonesia permit.
- B7 The page is the sixth tab and a landing card; Isi Koper links to it; all six tabs stay at least 48 px high and
  their labels are not cut at 390 px.
- B8 English: no Indonesian text left after switching; the data test finds an English text for every data text.
- B9 The exported standalone site has the page and passes `qa-relocation-export --live`.
- B10 No row is graded "resmi" unless its source was read in this research or in 8.9.

## 8.28 Isi Koper: what was still open (owner, 2026-12-05: "Rancang prd dan sempurnakan. Kerjakan")

Owner did not answer D1 and D2; the defaults below are taken and can be reversed in the data file.
| Item | Decision | Law |
|---|---|---|
| Shared items carrier (D1) | Items needed once per family (not per person) get `per: 'keluarga'` and show in the family view only; the tip says who carries it ("dipegang ibu"). Suami has his own copies where the rule is per person. | K11 a family-once item appears once, not in a child's suitcase |
| "Beli di sana" (D2) | Suitcase list only. A folded note per traveller lists what is better bought in Abu Dhabi; no tick boxes. | K12 the note has no tick box and does not change any count |
| Husband's first weeks alone | A group "Suami: minggu pertama" (clothes for work, adapter, SIM plan, copies of family documents for the sponsor file). Only items with a source or marked "belum". | K13 the group shows only for Suami |
| "Titipan" for the second trip | A tick in Suami's view "dititipkan ke keberangkatan kedua" moves the item to the family view with a mark. | K14 a handed-over item leaves Suami's count and appears marked in the family view |
| Baggage per person | No number can be read without a booking (8.9 conflict). One optional field per traveller "jatah bagasi (kg)" typed from the e-ticket, shown on the chooser. No guess. | K15 empty field shows nothing; a typed value survives reload |
| Items by child age | Each child item may carry `min`/`max` age in months; a child's age is read from Visa Keluarga when given, else every item shows. | K16 an item outside the age range is hidden for that child only |

Order of work: 8.27 first (new page), then K11 to K16 one release each.

### 8.27 result (v65.40)
- Built: `games/larangan-uae.html`, `uae/uae-ban-data.js` (41 rows: 14 banned, 13 permit, 8 limit, 6 airline),
  `uae/uae-ban.js`, sixth tab "Dilarang", landing card, link from Isi Koper, export lists.
- Gate `tools/qa-prd59-ban.mjs` red first (404), then 9 passed. Data laws B2, B3, B10 in `test-uae-data.mjs`: they
  rejected three of my own rows (a number in the rule that was not in the quoted sentence; a rule of 15 words).
- Law L1 of the landing page changed, on purpose: five cards need a third row on a phone, so "all menus in view"
  now means the card or its bottom-bar entry is in view. The bar did not exist when L1 was written.
- Tab labels: six tabs are 65 px wide at 390 px. "Dokumen" was cut by 0.6 px until the 8 px gap of an older
  `.u-tabs` rule was removed on phones.
- Bold number inside the rule (design point 2) was dropped: the dictionary translates whole text nodes. The rule
  line is bold as a whole.

### 8.28 result, first batch (v65.41): K12, K13, K15, K16 in one release
Batched against the "one release each" plan: every push waits about 55 minutes in the CI queue.
- **K13 found a real gap.** Suami's suitcase held only the 18 "everyone" items and his 3 papers: no clothes, no
  cards, no adapter, no power bank, no ticket. 16 items tagged for the wife are for both adults; they are now tagged
  `who: 'dewasa'` (husband and wife). Suami has 36 items; the family view still counts 57.
- **K15** one optional field per traveller, "Jatah bagasi di e-tiket (kg)", in the row the date button opens; the
  button then reads "12 hari lagi · 30 kg". Not offered in the family view (an allowance belongs to one ticket).
- **K12** a panel "Lebih baik dibeli di Abu Dhabi" lists the do-not-bring rows whose reason says to buy there (school
  uniform; bicycle, drone, remote-control toys). No tick boxes, no count.
- **K16** school items (school report, uniform, school shoes, stationery) are hidden for a child whose stage in Visa
  Keluarga is "belum sekolah": 30 items instead of 33. Age in months was not used: the app stores a school stage,
  not a birth date.
- **K11** needs no new code: an item kept once for the family is tagged for the wife and never shows in a child's
  suitcase (law K3).
- **K14 ("titipan") not built.** It needs a second state per item (handed over) and its own design for the family
  view; left open.
- Gate: K12, K13, K15, K16 red first, then `qa-prd59-koper-who` 17 passed; ux 36/0; data 1862/0.

### 8.28 result, second batch (v65.42): K14 "titipan"
- In Suami's suitcase the info box of a packable item has a button "Titipkan ke keberangkatan kedua". The item
  leaves his list and his count (36 becomes 35) and his tick on it is dropped.
- A panel "Titipan suami" sits under the groups. Suami sees the handed-over items with "Batal titip"; Istri and
  "Istri dan anak" see them with their own tick boxes and a count ("0 dari 1"). A child's view has no panel.
- The hand-over ticks are kept apart from the suitcase counts: Istri stays 42, the family view 57, so the landing
  page and the tracker need no change.
- Gate: K14 red first (button missing), then `qa-prd59-koper-who` 18 passed. First build drew the husband's row in
  the tick-box grid (text one word wide, button over it); seen on the screenshot, row redrawn, panel moved up.

### 8.29 (v65.47) Electronic birth certificate on the to-confirm list
- Source: the family's real papers were scanned in another session (2026-12-05). One child's birth certificate is an
  electronic one (electronically signed, printed on plain paper). No official source read so far says whether AHU
  legalises such a print without Dukcapil certifying it first.
- Added to "Perlu dikonfirmasi" on Visa Keluarga, with whom to ask (the issuing Dukcapil and AHU). No names, dates
  or document numbers are in the app: both sites are public.
- The KUA step already reads "KUA kecamatan tempat menikah", which matches the family's case; no change.
- Law L19b in `tools/test-uae-data.mjs`, red first; data 1863 passed.
