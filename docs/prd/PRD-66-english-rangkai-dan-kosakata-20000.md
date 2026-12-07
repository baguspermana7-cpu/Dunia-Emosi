# PRD-66: English — merangkai dari bahasa Indonesia, dan kosakata 20.000 kata

Status: rancangan, 2026-12-06. Belum ada kode.

## 1. Komentar pemilik (2026-12-06, apa adanya)

1. "Improve more yg game spelling dan bahasa inggris. Lebih intens."
2. "Banyakin tambahin soal yg typenya ada bahasa indonesia dan harus merangkai kata based on indonesia itu. Rancang
   detail prdnya. Disitulah nanti juga belajar vocab."
3. "Dan yg vocabulary banyak sekali pengulangannya. Jadi secara total vocabularynya kurang. Perbanyak vocabulary nya."
4. "Kata2 nya agar kaya seperti kata2 vain, havoc semuanya at least 20000 vocab harus ada dipelajari. Juga di kalimat
   atau vocab. Gambar bisa pakai stocks, gambar database asset, jika tidak ada pakai emoji atau kamu create."
5. "Yg orkestration itu fable, tapi yg mengerjakan itu harus opus 5.5 agar efisien dan hemat."

## 2. Keadaan sekarang (diukur 2026-12-06)

| Hal | Angka | Cara ukur |
|---|---|---|
| Kalimat korpus English Adventure | 20.191 dalam 18 unit | muat `games/data/english-corpus/*.js` |
| Bentuk kata Inggris yang berbeda di korpus | 1.121 | pecah kalimat, huruf kecil |
| Kalimat berbeda setelah nama orang disamarkan | 15.524; satu pola dipakai sampai 80 kali | ganti kata berhuruf besar |
| Kata di modul Kosakata | 649 | `games/data/english-vocab.js` |
| Kata Kosakata dengan klip suara | 389 dari 649 | catatan PRD-60 27 |
| Jenis soal mesin pelajaran | `choose`, `spell`, `cloze`, `order` | `games/data/english-engine.js:301-378` |
| Jenis soal Kosakata | kenal, dengar, pilih, eja, ketik, cocokkan, kilat | PRD-60 bagian 27 |

Kesimpulan: keluhan nomor 3 benar. Banyak kalimat, sedikit kata. Contoh `food.sd`: "Andi has an egg." lalu "Andi
has an onion." (pola sama, satu kata diganti). Target 20.000 kata berarti 31 kali isi sekarang.

## 3. Tujuan

- G1. Soal baru "Rangkai": kalimat Indonesia tampil, anak menyusun kalimat Inggris dari ubin kata. Jadi jenis soal
  yang paling sering muncul mulai level menengah.
- G2. Bank kata naik bertahap ke 20.000 kata yang arti Indonesianya sudah diperiksa, tiap kata punya tingkat,
  kelas kata, contoh kalimat dua bahasa, dan gambar atau pengganti gambar.
- G3. Pengulangan turun: kata baru per sesi naik, pola kalimat yang sama dibatasi.
- G4. Kata yang muncul di soal Rangkai masuk ke jadwal ulang Kosakata (satu catatan penguasaan untuk dua modul).

Bukan tujuan: suara untuk 20.000 kata (suara mati di seluruh aplikasi sejak PRD-55; klip hanya untuk kata yang sudah
ada), tata bahasa formal, ujian.

## 4. 66A — Soal "Rangkai dari bahasa Indonesia"

### 4.1 Bentuk soal

- Atas: kalimat Indonesia, besar, satu atau dua baris. Tidak ada teks Inggris.
- Tengah: garis jawaban kosong.
- Bawah: ubin kata Inggris, urutan acak tetap per soal.
- Ketuk ubin: pindah ke garis. Ketuk ubin di garis: kembali. Tombol "Periksa" aktif saat garis terisi.
- Salah: ubin yang salah tempat diberi tanda, kalimat benar tampil di bawah dengan arti per kata yang bisa diketuk.
- Benar: kalimat diwarnai, satu baris "kata baru" bila ada kata yang baru pertama kali dipakai anak.

### 4.2 Lima tingkat (per level harus naik)

| Tingkat | Ubin | Bantuan | Contoh |
|---|---|---|---|
| R1 | hanya kata yang benar, 3-4 ubin | kata pertama sudah terpasang | "Saya suka apel." → I / like / apples |
| R2 | kata benar + 1 pengecoh | tidak ada | pengecoh dari kelas kata sama |
| R3 | kata benar + 2-3 pengecoh, 5-7 kata | tidak ada | pengecoh termasuk bentuk salah (`go`/`goes`) |
| R4 | 6-9 kata, pengecoh urutan (kata tanya, kata keterangan) | tidak ada | "Di mana kamu tinggal?" |
| R5 | ketik sendiri kata kunci, sisanya ubin | huruf pertama bila salah dua kali | kata kunci dari bank 20.000 |

Level 1-6 memakai R1-R2, 7-14 R2-R3, 15-22 R3-R4, 23-30 R4-R5. Anak kecil berhenti di R3.

### 4.3 Aturan penilaian

- Jawaban diterima bila sama dengan salah satu kalimat benar yang tercatat (`alt` di korpus: kontraksi, urutan
  keterangan waktu). Huruf besar dan titik tidak dihitung.
- Satu soal salah muncul lagi di akhir sesi, sekali.
- Porsi per sesi: Rangkai minimal 40 % soal mulai level 7, minimal 25 % di level 1-6.

### 4.4 Sumber kalimat

- Korpus sekarang dipakai apa adanya (kolom 0 Inggris, kolom 1 Indonesia).
- Tambahan: 3.000 kalimat baru yang ditulis dari kata bank baru (66B), bukan dari pola ganti nama. Batas keras:
  satu pola (kalimat dengan kata kunci disamarkan) paling banyak 6 kali di seluruh korpus baru.

### 4.5 Hukum 66A

| Hukum | Bukti |
|---|---|
| A1 setiap soal Rangkai bisa dijawab: ubin memuat semua kata jawaban | uji node atas seluruh korpus, 0 gagal |
| A2 pengecoh tidak pernah membuat jawaban benar kedua | uji node: tidak ada permutasi ubin lain yang cocok `alt` |
| A3 porsi Rangkai per sesi memenuhi 4.3 | 500 sesi berbiji per mode, hitung |
| A4 tingkat tidak turun antar level | uji node atas 30 level x 3 mode |
| A5 di browser: ketuk, kembalikan, periksa, salah lalu benar; 390x844, 844x390, 1000x657; ubin >= 48 px, tidak ada gulir samping | gate browser + tangkapan layar yang dilihat |
| A6 mutasi: hapus satu kata dari ubin → A1 merah | `--mutate` |

## 5. 66B — Bank kata 20.000

### 5.1 Prinsip akurasi

Arti yang salah lebih buruk dari kata yang tidak ada. Tidak ada kata masuk tanpa dua pemeriksaan yang saling bebas.
Angka 20.000 adalah target akhir; yang dilaporkan selalu jumlah yang lolos pemeriksaan, bukan jumlah yang dibuat.

### 5.2 Sumber (diperiksa terjangkau 2026-12-06)

| Sumber | Dipakai untuk | Lisensi yang harus dicatat di `docs/sources` sebelum dipakai |
|---|---|---|
| Daftar frekuensi OpenSubtitles (`hermitdave/FrequencyWords` `en_50k.txt`) | urutan dan tingkat kata | diperiksa 2026-12-06: kode MIT, isi daftar CC BY-SA 4.0 (README repo, bagian License); atribusi wajib di halaman "Sumber" |
| Wiktionary lewat kaikki.org (ekstrak bahasa Inggris, terjemahan `id`) | arti Indonesia, kelas kata | CC BY-SA, atribusi wajib di halaman "Sumber" |
| `/usr/share/dict/american-english` (104.334 baris) | saringan ejaan | paket sistem, tidak dikirim |
| Korpus sendiri (1.121 bentuk kata) | kata yang sudah teruji tetap menang | milik sendiri |

Ukuran calon (diukur 2026-12-06, `en_50k.txt` disaring dengan kamus ejaan sistem, lema kira-kira dengan potong akhiran):

| Baris teratas daftar | Bentuk kata yang ada di kamus | Lema kira-kira |
|---|---|---|
| 20.000 | 15.207 | 10.041 |
| 30.000 | 21.151 | 13.587 |
| 50.000 | 30.084 | 18.656 |

"vain" di peringkat 5.061, "havoc" di 11.741. Akibatnya: 20.000 LEMA tidak tercapai dari daftar ini saja (paling
banyak sekitar 18.700 sebelum nama diri dan kata kasar dibuang). Dua jalan, keputusan pemilik: (a) hitung 20.000
sebagai bentuk kata yang diajarkan (lema + bentuk turunannya yang punya arti sendiri: `careful`, `carefully`,
`careless`), tercapai dari 30.000 baris teratas; (b) tetap 20.000 lema, dengan sumber frekuensi kedua untuk ekor
daftar. PRD ini memakai (a) sampai pemilik memilih lain; langkah `01-candidates` mengambil 50.000 baris, bukan 30.000.

Wordnet Bahasa: URL yang dicoba menjawab 404; belum dipakai sampai alamat yang benar ditemukan.

### 5.3 Alur pembuatan (tiap langkah satu skrip di `tools/vocab/`, hasil antara tidak di-commit)

1. `01-candidates`: ambil 30.000 lema teratas dari daftar frekuensi; buang nama diri, kata kasar (daftar larangan
   tertulis), bentuk infleksi (simpan lema), kata di bawah 2 huruf.
2. `02-meaning-a`: arti Indonesia dari Wiktionary (terjemahan `id` per makna). Simpan makna paling sering dulu.
3. `03-meaning-b`: agen Opus 5.5 menulis arti Indonesia, kelas kata, satu contoh kalimat Inggris + Indonesia, tanpa
   melihat hasil langkah 2. Paket 400 kata per agen.
4. `04-agree`: kata lolos bila arti A dan B sama atau salah satunya termuat di yang lain setelah dinormalkan. Tidak
   sama → antrean `periksa-tangan`. Tidak ada arti A → agen Opus kedua yang bebas dari agen pertama; lolos hanya
   bila dua agen sama.
5. `05-level`: tingkat 1-10 dari peringkat frekuensi (1 = 1-500, 2 = 501-1.000, 3 = -2.000, 4 = -3.500, 5 = -5.500,
   6 = -8.000, 7 = -11.000, 8 = -14.000, 9 = -17.000, 10 = -20.000). "vain" dan "havoc" jatuh di tingkat 8-10.
6. `06-audience`: anak kecil hanya kata benda konkret tingkat 1-3 yang punya gambar; anak SD tingkat 1-6; dewasa
   semua.
7. `07-art`: gambar per kata, urutan: pustaka `assets/db/lib` → gambar ejaan `assets/spelling` → gambar stok
   berlisensi bebas yang dicatat sumbernya → gambar buatan sendiri (SVG sederhana) → emoji → kartu huruf saja.
8. `08-pack`: tulis `games/data/vocab/level-NN.js`, satu berkas per tingkat, dimuat saat tingkat itu dibuka.

### 5.4 Keputusan yang berubah: emoji

Sampai hari ini emoji dilarang di layar (`audit-no-emoji`). Komentar 4 mengizinkan emoji sebagai pengganti gambar
kata. Aturan baru: emoji hanya boleh di dalam elemen `.kv-pic[data-emoji]` di halaman Kosakata dan soal Rangkai,
ukuran minimal 56 px, tidak pernah sebagai teks tombol atau judul. Gate `audit-no-emoji` mendapat pengecualian
tertulis untuk pemilih itu saja, dan hukum baru menghitung emoji di luar pemilih itu (harus 0).

### 5.5 Tahap rilis (jumlah yang lolos, bukan yang dibuat)

| Tahap | Kata lolos kumulatif | Isi |
|---|---|---|
| B1 | 3.000 | tingkat 1-4, semua dengan contoh; anak SD dan dewasa |
| B2 | 8.000 | tingkat 5-6 (bagian 1 terkirim: 6.057 kata, tingkat 1-5 penuh, tingkat 6 berisi 557 dari 2.500) |
| B3 | 14.000 | tingkat 7-8 (terkirim 2026-12-07: 13.413 kata bank, tingkat 1-7 penuh, tingkat 8 berisi 2.413 dari 3.000; Kosakata 13.637 kata) |
| B4 | 20.000 | tingkat 9-10 |

Tiap tahap satu rilis sendiri. Tahap berikut tidak mulai sebelum hukum tahap ini hijau di CI.

**Tumbuh dengan menambah di belakang (2026-12-07).** Berkas antara tahap B1/B2 (`work/B`, `work/B2`) hilang bersama
worktree agen yang menulisnya. Sejak itu kata yang sudah dikirim dibekukan: `tools/vocab/lib.mjs frozenWords()`
membaca arti, contoh, tingkat, peringkat, sumber, bentuk, kelompok umur, dan gambar dari `games/data/vocab/level-*.js`
dan `provenance.json`. Kata baru melewati langkah A/B/B2 seperti biasa dan ditaruh sesudahnya, jadi isi unit yang
sedang dipelajari tidak bergeser. Bukti: pipeline dijalankan ulang dari direktori kerja kosong tanpa batch B, dan
semua berkas tingkat serta `provenance.json` identik byte per byte.

**Tahap B3 (2026-12-07).** 25 berkas B (9.896 kata baru) dan 19 berkas B2 buta (7.296 kata yang tidak disepakati A dan B
atau tidak dikenal A). Hasil langkah 04: lolos A+B 6.500, lolos B+B2 6.913, antrean periksa tangan 1.923, dilewati 975.
B2 menyelesaikan 79 % kata yang ditanyakan kepadanya. Sampel 200 kata tingkat 7-8 (`sample-b3.txt`) dibaca sesi utama:
tidak ada arti yang salah. Enam kata yang disepakati B dan B2 tetapi artinya memuat angka atau kurung ("ke-18", "S1")
dicatat di `overrides.json`, karena normalisasi membuang bagian itu. Batas yang tercapai dengan sumber ini sekitar
13.400 kata bank, bukan 20.000: sisanya ada di antrean periksa tangan atau tidak ada di daftar frekuensi.
Tingkat di atas 250 kB dipecah menjadi berkas bagian (`level-07.js` bagian 1, `level-07-2.js` bagian 2). `EnglishBank.add`
menunggu semua bagian, lalu menambahkannya menurut urutan bagian, jadi peringkat tidak bergantung urutan muat (hukum SZ tetap 250 kB).

Kandidat dari FrequencyWords en_50k: 18.695. Sesudah kata terakhir yang dikirim (peringkat frekuensi 8.799) ada
9.896 kata baru; 3.494 di antaranya punya sumber A, sisanya butuh pass buta kedua (B2). Perkiraan: sekitar 25 batch
B dan 16 batch B2 (400 kata per batch), dikerjakan subagen dalam beberapa jendela kuota. Batas atas dengan sumber
ini sekitar 15.000 kata lolos; 20.000 butuh daftar frekuensi yang lebih panjang.

### 5.6 Mengurangi pengulangan (komentar 3)

- Sesi Kosakata: 6 kata baru per sesi (sekarang 3-8 per level, tetap), tetapi ulangan hanya dari kotak yang jatuh
  tempo; kata yang sudah di kotak 4-5 tidak muncul lagi di sesi biasa.
- English Adventure: satu sesi tidak boleh memuat dua kalimat dari pola yang sama; kata kunci yang sudah benar 3
  kali berturut-turut diganti kata kunci baru dari tingkat yang sama.
- Ukuran: "kata berbeda per 100 soal" dilaporkan sebelum dan sesudah. Sekarang belum diukur; diukur dulu di B1.

### 5.7 Ukuran muatan

20.000 baris x sekitar 110 byte = sekitar 2,2 MB teks. Dibagi 10 berkas tingkat (sekitar 220 kB, lebih kecil setelah
gzip). Halaman awal memuat tingkat anak itu saja. Paket offline English bertambah satu tingkat tiap anak naik.

### 5.8 Hukum 66B

| Hukum | Bukti |
|---|---|
| B1 tidak ada kata ganda, tidak ada arti kosong, arti berbeda dari katanya | uji node |
| B2 setiap kata lolos punya dua sumber arti yang sepakat, tercatat di `tools/vocab/provenance.json` | uji node: hitung kata tanpa dua sumber = 0 |
| B3 contoh kalimat memuat katanya (atau bentuk infleksinya yang tercatat) dan punya terjemahan | uji node |
| B4 sampel acak 200 kata per tahap dibaca tangan oleh sesi utama; kesalahan arti <= 1 % atau tahap ditolak | daftar sampel + hasil di PRD |
| B5 daftar larangan: 0 kata kasar, 0 nama diri | uji node dengan daftar tertulis |
| B6 kata anak kecil semuanya punya gambar nyata (bukan emoji, bukan huruf) | uji node + gate gambar ada di disk |
| B7 emoji hanya di pemilih yang diizinkan | `audit-no-emoji` dengan pengecualian + hitung di luar = 0 |
| B8 kata berbeda per 100 soal naik dibanding sebelum | simulasi 500 sesi, angka sebelum dan sesudah |
| B9 halaman Kosakata memuat tingkat 1 saja saat awal; berat tercatat | ukur jaringan di browser |
| B10 mutasi: ganti arti satu kata dengan arti kata lain → B2 merah | `--mutate` |

## 6. 66C — Spelling Adventure (G27): jauh lebih banyak kata

Komentar pemilik 2026-12-06: "spelling adventure game juga enhance utk bisa banyak lebih banyak vocabulary".

### 6.1 Keadaan (diukur 2026-12-06)

| Hal | Angka |
|---|---|
| Kata G27 | 330 dalam 24 kategori (daftar `WORDS` 63 + daftar `MORE` 267, rilis `d634708a` 2026-10-10). Koreksi: versi pertama PRD ini menulis 63 karena hanya menghitung `WORDS` |
| Level | 1 = kata <= 5 huruf, 2 = lebih panjang; latihan, tidak pernah dikunci (keputusan pemilik) |
| Tiap kata | gambar, arti Indonesia, `clue`, `pos`, `say` (aturan Scripps), `pos` dicek ke dictionaryapi.dev saat build |
| Gambar bernama siap pakai | `assets/db/lib` sekitar 200 (hewan 50, makanan 39, benda 41, mainan 15, alam 14, kendaraan 10, sekolah 9, taman 17), English pics 246 entri |
| Sumber gambar tambahan | Microsoft Fluent Emoji 3D (MIT, sudah dipakai lewat `tools/spelling_fluent_pics.py`, pinggiran gelap, bukan putih) |
| Gate gambar | `qa-g27-pics` gagal: 92 gambar di bawah 128 px, 49 terpotong |

### 6.2 Aturan yang tidak berubah

- Daftar pemilik (Colors, School, Everyday) tetap apa adanya, tetap di depan, untuk latihan lomba.
- Level tetap latihan, tidak ada kunci.
- Anak tidak pernah melihat kata tanpa gambar di mode bergambar.

### 6.3 Tambahan kata

Kategori Animals, Food, Fruits, Vegetables, Toys, Vehicles, Nature, Body, Clothes, Jobs, Weather, Sports, Music sudah
ada. Gambar lokal yang belum dipakai cukup untuk sekitar 100-150 kata benda baru saja (sisanya merek, nama Indonesia,
pose, atau ganda). Maka:

| Tahap | Isi | Gambar dari | Target total |
|---|---|---|---|
| S1 | tambahan pada kategori yang ada + kategori baru Park, Kitchen, Tools, Sea life, Space, Camping | gambar lokal yang belum dipakai + Fluent Emoji 3D | >= 580 (+250) |
| S2 | kata tanpa gambar dari bank 66B tingkat 1-4 (kata kerja, sifat, abstrak) | tidak ada; ronde 6.4 saja | >= 3.000 |

Daftar pemilik = 17 baris pertama `WORDS` untuk School (9 tambahan di `MORE.school` bukan milik pemilik), ditambah
Colors 11 dan Everyday 4; ketiganya tidak berubah.

### 6.4 Ronde baru (untuk kata tanpa gambar dan untuk intensitas)

| Ronde | Isi | Mulai |
|---|---|---|
| Eja dari arti | arti Indonesia tampil, anak mengeja kata Inggrisnya | S1 |
| Kata hilang | kalimat `say` dengan kata itu kosong | S1 |
| Lebah kilat | 60 detik, kata sebanyak mungkin, ubin huruf | S1 |
| Tanya juri | tombol definisi / jenis kata / kalimat (aturan Scripps yang ada) untuk semua kata baru | S1 |
| Ejaan keliru | empat ejaan, pilih yang benar (pengecoh dari kesalahan umum: huruf ganda, ie/ei, akhiran) | S2 |

### 6.5 Hukum 66C

| Hukum | Bukti |
|---|---|
| C1 tiap kata baru punya arti, `clue`, `pos`, `say` yang memuat katanya; `pos` cocok dengan dua sumber | uji node + catatan sumber |
| C2 tiap kata bergambar: berkas ada, sisi terpanjang >= 128 px, tidak terpotong (`qa-g27-pics` hijau dan masuk CI) | gate |
| C3 daftar pemilik tidak berubah satu huruf pun | uji node membandingkan dengan salinan tercatat |
| C4 jumlah kata per tahap tercapai (S1 >= 580, S2 >= 3.000), dihitung dari `WORDS.length`, bukan dari rencana | uji node, merah sekarang (330) |
| C5 tidak ada gambar orang/makhluk gaib dari Fluent; daftar nama sumber ditulis di skrip | uji node atas peta sumber |
| C6 main nyata: satu sesi per kategori baru selesai di 390x844 dan 844x390, 0 galat | gate browser |
| C7 berat gambar tambahan per tahap <= 3 MB, dimuat per kategori (bukan semuanya saat buka) | ukur jaringan |

## 7. Pembagian kerja (komentar 5)

- Fable (sesi utama): PRD, pembagian tugas, membaca sampel, memutuskan lolos atau tidak, rilis.
- Opus 5.5 (agen, `model: opus`): menulis kode, menulis arti dan contoh kalimat, menjalankan uji.
- Tiap agen: satu worktree, satu tugas kecil, hukum dengan perintah bukti, berhenti setelah dua bukti gagal.
- Paling banyak 2 agen sekaligus kecuali pemilik minta lebih.

## 8. Urutan

1. 66A mesin Rangkai + uji node (tanpa data baru).
2. 66A halaman + gate browser. Rilis.
3. 66B langkah 01-05 untuk tingkat 1-4, sampel dibaca. Rilis B1.
4. 66B gambar dan emoji (keputusan 5.4). Rilis.
5. B2, B3, B4 berurutan.
6. 66C setelah ukuran.

## 9. Batas yang diketahui sejak awal

- Arti dari dua sumber mesin yang sepakat masih bisa salah bersama. Sampel tangan 200 kata per tahap adalah satu-
  satunya pemeriksaan manusia-setara, dan itu dibaca model, bukan penutur asli.
- Kata dengan banyak arti hanya mendapat arti paling sering. Arti kedua tidak diajarkan.
- Tidak ada suara untuk kata baru.
- Gambar stok hanya dipakai bila lisensinya tercatat; bila tidak, kata itu jatuh ke emoji atau kartu huruf.
