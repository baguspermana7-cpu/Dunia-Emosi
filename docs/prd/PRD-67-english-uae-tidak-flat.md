# PRD-67: English dan halaman UAE terlalu flat

Status: dikerjakan, 2026-12-06.

## 1. Komentar pemilik (2026-12-06, apa adanya)

"uiux yang bahasa inggris, ujian sim relocation uae terlalu flat"

## 2. Yang terlihat (tangkapan 390x844 dan 1280x800, 2026-12-06)

| Halaman | Yang membuatnya flat |
|---|---|
| English Adventure (beranda) | satu warna latar krem, judul + 4 tombol bertumpuk, tidak ada gambar, tidak ada tanda tempat anak berada; sepertiga bawah layar kosong |
| Kosakata | peta node abu-abu di atas krem, kepala unit berupa pita warna datar tanpa gambar, jarak antar node lebar tanpa isi |
| Relokasi UAE (beranda) | kartu putih bergaris tipis di atas krem, ikon 24 px dalam kotak krem, tidak ada suasana Abu Dhabi sama sekali |
| Persiapan SIM | kartu soal putih, pilihan putih, tidak ada gambar jalan |

Penyebab bersama: hanya dua lapis warna (latar krem + permukaan putih), tidak ada ilustrasi, tidak ada lapisan kedalaman
(bayangan, cahaya), ikon kecil satu warna.

## 3. Arah (dipakai bersama PRD-64 Step 1-2 untuk kelas K4)

PRD-64 menulis K4 (halaman belajar/formulir) hanya mendapat tata letak dan token warna. Komentar ini mengubahnya:
K4 juga mendapat **ilustrasi adegan dan kedalaman**, tetapi tetap tanpa tekstur kotor di belakang teks.

| Lapisan | Isi |
|---|---|
| Adegan kepala | tiap halaman punya ilustrasi adegan di bagian atas (SVG inline atau WebP <= 60 kB): UAE = cakrawala kota Abu Dhabi generik (gedung, palem, matahari, bukit pasir), tanpa logo atau gedung bermerek; SIM = jalan dari kursi pengemudi (dasar untuk PRD-65B); English = adegan dari `assets/spelling/scenes` yang sudah ada |
| Warna per bagian | tiap modul/unit punya warna sendiri yang jenuh (seperti unit Kosakata), dipakai untuk kepala kartu, ikon, dan bilah kemajuan; bukan hanya ungu |
| Kedalaman | kartu dengan bayangan berlapis lembut dan tepi bawah tebal (gaya tombol yang sudah ada), latar dengan gradasi cahaya dari atas, bukan satu warna rata |
| Ikon | 40-56 px, dua warna, dalam lingkaran berwarna bagian |
| Gambar di isi | kartu unit/modul membawa gambar (pustaka `assets/db/lib`, gambar ejaan, rambu asli UAE) |

Tidak boleh (selera pemilik yang tercatat): aurora, rona navy, hijau neon, huruf serif tampilan, ubin kaca, ticker,
angkat saat hover, cincin putih di sekeliling gambar, emoji sebagai teks.

## 4. Hukum

| Hukum | Bukti |
|---|---|
| F1 tiap halaman punya adegan kepala yang terlihat di layar pertama (>= 18 % tinggi layar di 390x844) | gate browser, kotak elemen |
| F2 layar pertama memuat >= 3 rona berbeda (selisih >= 30°) dengan saturasi >= 35 %, diukur dari piksel tangkapan | gate browser menghitung histogram rona; merah di halaman sekarang |
| F3 kontras teks tetap >= 4,5 (axe/gate a11y yang ada), target sentuh >= 48 px, tanpa gulir samping di 390x844, 844x390, 1280x800 | gate yang ada + baru |
| F4 berat tambahan per halaman <= 120 kB, semua dari origin sendiri, masuk precache | ukur jaringan + manifest |
| F5 tangkapan sebelum/sesudah dilihat sesi utama sebelum rilis | daftar berkas di laporan |
