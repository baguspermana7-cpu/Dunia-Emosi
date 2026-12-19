# PRD-88: Bengkel Balok, material kayu dan logam, dan permainan yang lebih jelas untuk anak

Status: rancangan (2026-12-13). Belum ada kode. Dasar: kode v65.98 (`games/bengkel-balok.css?v=v65.98-20261213a`).
Asal: permintaan pemilik 2026-12-13 (bagian 0). Aturan umum diambil dari [PRD-87](PRD-87-duel-kartu-material.md),
termasuk keputusan pemiliknya di PRD-87 bagian 15. Lanjutan dari PRD-62, PRD-82, PRD-84, PRD-85, PRD-86.

Isi:
- 0. Permintaan pemilik
- 1. Aturan pemilik yang mengalahkan permintaan
- 2. Keadaan sekarang (diukur)
- 3. Tujuan
- 4. Bukan tujuan
- 5. Berkas token bersama dan tambahan untuk Bengkel
- 6. Aturan komposisi lapisan
- 7. Komponen satu per satu
- 8. Perbaikan produk
- 9. Gerak
- 10. Anggaran performa
- 11. Hukum
- 12. Rilis bertahap
- 13. Risiko
- 14. Batas jujur
- 15. Keputusan yang menunggu pemilik
- 16. Berkas

## 0. Permintaan pemilik (2026-12-13)

"yang game balok deliver better, semua comment-comment general untuk improvement itu berlaku untuk semua game yang
sedang dikerjakan."

Artinya: semua butir umum PRD-87 (P1-P10) berlaku juga untuk Bengkel Balok, dan Bengkel Balok harus lebih baik
sebagai produk, tidak hanya lebih bagus dilihat.

| # | Butir umum dari PRD-87 | Arti untuk Bengkel Balok | Dijawab di |
|---|---|---|---|
| P1 | Pertahankan tata letak, posisi dan alur | Header, dua rel alat, kertas di tengah, baki (pot, panah, tombol, rak) tetap di tempatnya di ketiga ukuran. Urutan tombol tetap. | 4, 11 (N10) |
| P2 | Tidak ada ruang mati, tidak ada kotak kosong | Rel yang separuh kosong, celah 294 px di baki 1280x800, kartu map katalog tanpa gambar, tombol rak yang lebar dengan gambar kecil | 2.4, 7.2, 7.8, 7.9, 7.10, 11 (N9) |
| P3 | Wadah berbingkai menjangkar rel, baki, rak, header | Rel = rak kayu berbingkai, baki = meja kayu, rak = papan rak dengan rel kuningan, header = papan kayu | 7.1, 7.2, 7.8, 7.9 |
| P4 | Hierarki fokus: kertas dan balok paling depan | Bingkai dan serat kayu rendah kontras; kertas paling terang; balok paling jenuh | 6, 11 (N11) |
| P5 | Material berlapis: permukaan, bingkai kayu atau logam, bevel, bayangan dalam | Kayu berserat, perkamen, logam perunggu, besi, emas dari token PRD-87 | 5, 6, 7 |
| P6 | Tombol tebal berbevel dengan keadaan tertekan | Semua tombol: muka perkamen atau logam, bibir 4 px, turun 3 px saat ditekan | 7, 11 (N6) |
| P7 | Cahaya aktif dan terpilih | Alat terpilih, pot terpilih, stempel terpilih di rak, kartu karya yang sedang dibuka | 7, 9 |
| P8 | Lencana angka kontras tinggi | Jumlah kotak di papan baca, angka menara, jumlah kotak per karya, ukuran wajah, lencana koleksi | 7.4, 8.6 |
| P9 | Token dulu, dalam satu berkas bersama | `games/data/dunia-material.css` (dibuat oleh fase 87a); Bengkel menambah blok `--bb-*` di berkas yang sama | 5 |
| P10 | Komposisi berlapis per elemen | Lima lapisan L1-L5 yang sama dengan PRD-87 bagian 6 | 6 |

"Deliver better" (permintaan kedua) dijawab di bagian 8: kejelasan alat, umpan balik setiap ketukan, rasa
Jatuhkan, panduan saat pertama dibuka, simpan dan buka karya, rak, alur hadiah, suara, ukuran sentuh, performa.

## 1. Aturan pemilik yang mengalahkan permintaan

| Aturan pemilik | Bertabrakan dengan | Jalan keluar di PRD ini |
|---|---|---|
| Tanpa emoji | tidak ada | Ikon tetap SVG garis di `icons` (`games/bengkel-balok.js:35`); gate emoji PRD-86 G2-button tetap. |
| Tanpa garis putih di sekeliling apa pun | sorot bevel | Sorot memakai krem `rgba(255,236,190,a)` (L 87 %, bukan putih). Fokus keyboard tetap cincin biru `#1d6fd6` (bukan putih, bukan dongker). Hukum N4. |
| Tanpa hover lift | tidak ada | 0 aturan `:hover` di `bengkel-balok.css` dan di `dunia-material.css` (sekarang 0, dijaga). Stempel terpilih di rak sekarang naik 5 px (`translateY(-5px)`); itu bukan hover, tetapi diganti cahaya supaya satu bahasa dengan PRD-87. Hukum N5, N19. |
| Tanpa violet/ungu, dongker, glassmorphism, hijau neon, aurora | pot warna | Pot "Ungu" (`rgb(148,30,246)`, hue 272) dibuang, diganti "Cokelat". Pot "Hijau" (`rgb(73,246,30)`, hue 108, saturasi 92 %) diturunkan ke saturasi 58 %. Penggeser warna tidak bisa lagi menghasilkan rona 235-300. Lihat 8.9. Hukum N2, N3. |
| Perempuan dan anak perempuan hanya berhijab | tidak ada | Bengkel tidak punya gambar orang. Wajah balok tetap abstrak (`FACE_PARTS` tidak berubah). Tidak ada gambar orang baru. Hukum N24 (0 gambar baru). |
| Pakai ulang kode yang ada | panduan, karya, Jatuhkan | `drawStamps`, `thumbnail`, `tone`, `tock`, `notice`, `say`, `award`, `kick`, `core.settle`, `DuniaEmit`, `dunia-sakuga.js`, token PRD-87. Tidak ada pustaka baru. |
| Target sentuh >= 48 px, kontras >= 4,5 | bingkai dan bibir | Bingkai dan bibir di dalam kotak sentuh yang sama (`box-sizing: border-box`); teks di atas kayu terang (`--bb-wood-hi`, krem 3,67) dilarang. Hukum N7, N8. |
| Hormati gerak dikurangi | panduan berdenyut, jatuh, pantul mendarat | Gerak dikurangi: panduan diam, jatuh langsung, tanpa pantul, tanpa debu. Tekanan tombol tetap (umpan balik wajib, gerak 3 px). Hukum N23. |
| Luring, tanpa build, JS/CSS biasa | berkas token baru | `dunia-material.css` dimuat dengan `<link>` biasa dan didaftarkan di `games/data/offline-manifest.json` untuk halaman Bengkel. Serat kayu dari gradien CSS. Hukum N24. |
| Aset lokal saja | ornamen | Paku dan sekrup dari gradien radial CSS (keputusan PRD-87 bagian 15 butir 4 mengizinkan SVG buatan sendiri; di fase ini tidak perlu). 0 berkas gambar baru. |

## 2. Keadaan sekarang (diukur 2026-12-13 pada kode v65.98)

### 2.1 Cara mengukur
Server statis `python3 -m http.server 8347 --bind 127.0.0.1` dari worktree ini. Puppeteer tanpa kepala di bawah kunci
`/tmp/claude-1000/kereta-browser.lock`, `hasTouch: true`, profil anak `qa-alpha`, suara mati. Skrip ukur sekali
pakai di scratchpad (`measure88.mjs`, `measure88b.mjs`), bukan gate. Ukuran: U1 390x844, U2 844x390, U3 1280x800
(sama dengan `qa-prd86-bengkel-jatuh.mjs`). Screenshot kosong, sesudah membangun 5 kotak, dialog simpan, katalog,
lembar wajah; semuanya saya lihat.

### 2.2 Kotak tata letak (px, [kiri, atas, lebar, tinggi])

| Bagian | U1 390x844 | U2 844x390 | U3 1280x800 |
|---|---|---|---|
| header | [0,0,390,68] | [0,0,844,60] | [0,0,1280,68] |
| bench | [0,68,390,450] | [0,60,526,330] | [0,68,1280,582] |
| rel kiri | [0,70,62,446], 8 tombol 1 kolom | [0,62,110,326], 8 tombol 2 kolom (4+4), tanpa label | [0,70,66,578], 8 tombol 52 px |
| kertas `#world` | [62,70,266,446] | [110,62,358,326] | [66,70,1148,578] |
| rel kanan | [328,70,62,446], 6 tombol | [468,62,58,326], 6 tombol | [1214,70,66,578], 6 tombol |
| papan baca `.readout` | [70,78,144,51] | [118,70,144,51] | [74,78,144,51] |
| baki `.tray` | [0,518,390,326] | [526,60,318,330] (di samping) | [0,650,1280,150] |
| pot | 8 x 88x48, 2 baris | 8 x 70x48, 2 baris | 8 x 48x48 lingkaran, sebaris dengan panah |
| panah `.dpad` | [8,634,204,48] | [536,172,204,48] | [8,658,204,48] |
| rak `.shelf` | [0,744,390,100], 3 stempel 85x82, gambar 56x40 | [528,328,316,60], 3 stempel 60x52, gambar 38x24 | [0,714,1280,86], 5 stempel 226x68, gambar 56x40 |
| bagian kertas dari layar | 36 % | 35 % | 65 % |

Semua 42-44 kontrol yang terlihat berukuran >= 48 px (daftar "kecil" kosong di ketiga ukuran). 223 elemen DOM.
Label rel 11 px, tinta `#2B1D14` di atas krem, rasio 10,6. Judul header krem di atas kayu, 5,45. Papan baca 14,5.

### 2.3 Permukaan dan warna sekarang

| Bagian | Selector | Nilai sekarang |
|---|---|---|
| Header | `header` (css 12) | datar `--wood #8a5a33`, `inset 0 -6px 0 --wood-2` |
| Tombol umum | `button, .control, select, summary` (16-20) | muka datar `--card #fffdf6`, garis 2 px tinta, bibir `0 3px 0` tinta, tertekan `translateY(2px)` + bibir 1 px |
| Terpilih | `button[aria-pressed="true"]` (25) | latar `--sun #ffc93c` datar, tanpa cahaya, tanpa bevel |
| Bench | `.bench` (27) | `--paper`, `border-block: 2px solid` tinta |
| Rel | `.rail` (28-31) | `--strip #f3e3c2` datar, garis 2 px tinta di sisi kertas |
| Kertas | `#world` (canvas) | `#fbf1dc` diisi di `render()` (`bengkel-balok.js:682`), kisi `#e7d8b8`, pita lantai `rgba(138,90,51,.16)` + garis 3 px `#8a5a33` |
| Papan baca | `.readout` (36-38) | pil tinta `#2b1d14` dengan teks kertas, radius 12 |
| Pemberitahuan | `#notice` (39) | pil `--sun` di dasar kertas, `left/right 8px`, garis 2 px tinta |
| Baki | `.tray` (41) | `--strip` datar |
| Pot | `.pots button` (44-45) | lingkaran (U3) atau kotak 14 px (U1, U2) warna `color(h, 0)` datar, bibir `0 4px 0 --pot-2`; terpilih = `outline 3px` tinta |
| Rak | `.shelf` (64-70) | papan `--wood` datar, `inset 0 6px 0 --wood-2`; stempel terpilih naik 5 px |
| Dialog | `dialog` (71-73) | `--strip`, garis 2 px tinta, radius 18, bilah atas `--strip` |
| Latar dialog | `dialog::backdrop` | `#211611c9` (cokelat hangat, bukan dongker) |

Tidak ada tekstur, bevel, bayangan dalam, atau bingkai logam di mana pun. Semua permukaan satu warna datar dengan garis
tinta 2 px. Itu bahasa "mainan kartun" yang bersih, tetapi datar dibanding Duel Kartu setelah PRD-87.

### 2.4 Ruang mati dan kotak kosong yang terukur

| Tempat | U1 | U2 | U3 |
|---|---|---|---|
| Rel kiri, ruang di bawah tombol terakhir | 28 px (6 %) | 118 px (36 %) | 105 px (18 %) |
| Rel kanan, ruang di bawah tombol terakhir | 132 px (30 %) | 14 px (4 %) | 223 px (39 %) |
| Baki, celah antara Simpan dan pot | tidak ada | kira-kira 130 px kosong di kiri "Hapus semua" | 294 px (x 594 sampai 888) |
| Stempel rak: luas gambar dibanding luas tombol | 32 % | 29 % | 15 % (56x40 di tombol 226x68) |
| Katalog: kartu map dengan gambar | 1 dari 25 (hanya "Wajah") | sama | sama |
| Katalog: kartu "0" dan "1" setinggi kartu "Wajah" tetapi hanya berisi angka | ya | ya | ya |

### 2.5 Warna yang melanggar aturan pemilik

| Sumber | Nilai | HSL | Masalah |
|---|---|---|---|
| Pot "Ungu" (`POTS`, `bengkel-balok.js:1555`, hue 76) | `#941EF6` | 273, 92 %, 54 % | violet |
| Pot "Hijau" (hue 30) | `#4AF61E` | 108, 92 %, 54 % | hijau neon; tepat di bawah ambang L 55 % PRD-87 M4, di atasnya begitu kecerahan dinaikkan 2 |
| `color(h, b)` (`bengkel-balok.js:71`) | `hsl(h*3.59, 92%, 54+b*.7%)` | semua rona | penggeser "Warna" 66-83 menghasilkan violet; rona 21-46 dengan kecerahan > 1 menghasilkan hijau neon |
| Pot "Toska" (hue 50) | `#1EF6F4` | 180, 92 %, 54 % | bukan violet, bukan hijau (di luar 75-165). Tetap. Dicatat di 15, K3. |

### 2.6 Rasa main yang terukur

| Hal | Sekarang |
|---|---|
| Pertama dibuka | Kertas kosong, pemberitahuan kosong, papan baca "Satuan tembaga / 0, 0". Tidak ada petunjuk apa yang harus diketuk. |
| Kotak kisi pertama | `zoom = clamp(min(w,h)/9, 26, 52)` (`bengkel-balok.js:746`): U1 30 px, U2 36 px, U3 52 px. Di HP tegak satu kotak 30 px, di bawah 48 px target jari. |
| Tekan tombol (mouse ditahan, U3, `#erase`) | `translateY(2px)`, bibir 3 px -> 1 px. Sentuhan CDP yang ditahan tidak memicu `:active` di Chrome tanpa kepala (transform tetap `none`); gate memakai mouse untuk keadaan tertekan. |
| Hover di atas pot | transform `none` (tidak ada hover lift) |
| Bunyi | Menaruh: nada naik per stempel dalam satu sapuan + ketukan kayu. Urungkan: dua nada turun. Lencana: empat nada naik. Jatuhkan: satu nada saat diketuk dan satu ketukan kayu di 420 ms. Memilih alat, pot, stempel di rak, perbesar, panah: tidak berbunyi (0 sumber suara). |
| Jatuhkan | Semua balok yang melayang memakai waktu yang sama 420 ms (`FALL_MS`), apa pun jaraknya; satu ketukan kayu untuk semuanya; tidak ada pantul mendarat. |
| Pemberitahuan lencana | "Lencana baru di buku koleksi: Balok pertama terpasang". Di U2 pil ini [118,324,340,56] menutupi dasar bangunan di baris lantai (terlihat di screenshot). |
| Dialog simpan | `<select>` Karya 1-3, "Simpan", "Unduh PNG". Mengganti pilihan langsung membuka karya itu (`slot.onchange`, `bengkel-balok.js:1717`), walau judul dialognya "Simpan". Tidak ada gambar karya. Karya sudah tersimpan otomatis di setiap perubahan (`change()` memanggil `save()`), jadi "Simpan" hanya konfirmasi. |
| Unduh PNG | Gambar seukuran kertas yang terlihat (`exportPNG`, `bengkel-balok.js:906`), bukan seluruh karya: balok di luar layar hilang. |
| Katalog | 25 map; 24 hanya berupa angka atau kata. 83 stempel. |

### 2.7 Performa yang terukur (headless, compositing perangkat lunak)

Diukur dengan CDP `Performance.getMetrics`, selisih 4 detik, adegan 39 kotak dengan satu tokoh hidup (wajah di
balok), U3:

| Keadaan | Waktu tugas utas utama per detik | Waktu skrip per detik | Layout dalam 4 dtk | Hitung gaya dalam 4 dtk |
|---|---|---|---|---|
| Kertas kosong, CPU normal | 37 ms | 5 ms | 2 | 31 |
| 39 kotak + 1 tokoh, CPU normal | 314 ms | 48 ms | 156 | 160 |
| 39 kotak + 1 tokoh, CPU 4x | 711 ms | 97 ms | 120 | 120 |

Satu tokoh hidup membuat utas utama sibuk 31 % (CPU normal) dan 71 % (CPU 4x) saat anak tidak menyentuh apa pun.
Sebabnya terlihat di kode: `render()` dijalankan kira-kira 30 kali per detik oleh `live()` dan setiap kali menulis
`textContent` ke `#coords`, `#count`, `#stamp-name` (`bengkel-balok.js:723-726`), walau isinya sama; tiap tulisan
mengganti simpul teks dan memaksa hitung gaya dan layout (kira-kira 39 layout per detik). `updateHandle()` sudah
memakai kunci `handleKey` dan keluar cepat bila alat bukan Wajah, tetapi saat gagang wajah tampil ia membaca
`offsetWidth`/`offsetHeight` setiap bingkai (layout paksa). Seluruh kisi dan
semua balok juga digambar ulang tiap bingkai.

Jatuhkan 13 balok sejauh 1 baris, CPU 4x: 26 bingkai dalam 700 ms, p95 jarak bingkai 33 ms, jarak terpanjang 67 ms
(satu kali jalan).

Laju rAF di adegan yang sama (3 kali, 4 dtk): 241 bingkai, p50 16,7 ms, p95 16,8 ms di CPU normal dan 4x. Angka ini
tidak menunjukkan beban karena rAF tanpa kepala tetap 60 Hz bila satu bingkai murah; beban terlihat di waktu tugas.

## 3. Tujuan

1. Bengkel Balok terasa seperti meja kerja kayu sungguhan dengan perkakas logam: papan kayu berserat, rak alat
   berbingkai, kertas yang dijepit di dalam bingkai, pot cat berkilau, rak stempel dengan rel kuningan. Tata letak
   sama.
2. Tidak ada ruang mati: rel, baki, rak, katalog terisi rapi oleh kontrol atau oleh wadah yang dirancang.
3. Anak 4-7 tahun yang membuka pertama kali tahu harus mengetuk di mana tanpa membaca.
4. Setiap ketukan pada kontrol memberi tiga tanda: muka tombol turun, keadaan berubah, dan (bila suara nyala) satu
   bunyi pendek.
5. Jatuhkan terasa seperti balok jatuh: yang lebih tinggi jatuh lebih lama, mendarat dengan pantul kecil dan bunyi.
6. Karya bisa dilihat, dibuka dan diunduh utuh tanpa kebingungan "simpan" vs "buka".
7. Semua pelanggaran warna di 2.5 hilang; satu berkas token dipakai Duel Kartu dan Bengkel.
8. Utas utama di adegan diam dengan tokoh hidup turun di bawah batas di bagian 10.

## 4. Bukan tujuan

- Mengubah mekanik inti: `games/data/bengkel-balok-core.js` tidak diubah kecuali tidak ada (git diff kosong).
  Format simpan `{ v: 1, stamps }` tetap; karya lama terbuka sama.
- Mengubah urutan atau posisi tombol, ukuran kertas (+-6 px), jumlah slot karya (3), daftar 83 stempel, 24 wajah,
  10 lencana.
- Suara bicara. PRD-55: tanpa suara bicara. Panduan memakai gambar dan teks pendek.
- Fisika yang berjalan sendiri (PRD-85 bagian 5 tetap: Jatuhkan satu ketukan, satu hitungan).
- Duel Kartu. Berkas token bersama dibuat oleh fase 87a; PRD ini hanya menambah blok Bengkel dan menyebut token PRD-87
  yang dipakai.
- Mengganti nama stempel ("Satuan tembaga", "Cincin kosong"). Dicatat di 15, K4.

## 5. Berkas token bersama dan tambahan untuk Bengkel

### 5.1 Berkas
`games/data/dunia-material.css`. Berkas ini dibuat oleh fase 87a (PRD-87 bagian 5) dan berisi token PRD-87. PRD ini
tidak membuat berkas token kedua. Yang dilakukan PRD-88:
1. memuat berkas itu di `games/bengkel-balok.html` sebelum `bengkel-balok.css`;
2. menambah satu blok `/* PRD-88 Bengkel Balok: kayu, kertas, pot */` di akhir berkas yang sama, berisi token
   `--bb-*` di 5.4;
3. memastikan token PRD-87 yang dipakai Bengkel terdefinisi pada `:root` halaman Bengkel. PRD-87 bagian 5 menulis
   tokennya pada selector `#gm-mode, #gc-root, .gk`. Bila fase 87a mempertahankan selector itu, fase 88a memperluasnya
   menjadi `:root, #gm-mode, #gc-root, .gk` (satu baris, tidak mengubah nilai). Hukum N1 membaca nilai terhitung pada
   `document.documentElement` di halaman Bengkel.

Nama token PRD-87 di bawah ditulis seperti di PRD-87 bagian 5 (`--gc-*`). Bila 87a memberi awalan lain di berkas,
PRD-88 mengikuti berkas; gate N1 membaca nama dari berkas, bukan dari teks PRD ini.

### 5.2 Token PRD-87 yang dipakai Bengkel (44)

| Kelompok | Token | Dipakai Bengkel untuk |
|---|---|---|
| Logam emas (4) | `--gc-gold-1..4` | alat terpilih, pot terpilih, stempel terpilih, tombol Simpan, medali, karya yang terbuka |
| Logam perunggu (4) | `--gc-bronze-1..4` | bingkai tombol umum, trim dalam bingkai kertas, bingkai papan baca |
| Logam besi (4) | `--gc-iron-1..4` | bibir pot, paku dan sekrup, tombol panah, tombol mati |
| Logam merah tembaga (4) | `--gc-crimson-1..4` | "Hapus semua" saat menunggu ketukan kedua, papan baca saat alat Hapus |
| Gradien (5) | `--gc-bevel-gold`, `--gc-bevel-bronze`, `--gc-bevel-iron`, `--gc-bevel-crimson`, `--gc-brush` | bingkai lewat `border-box` (L3), guratan sikat di logam |
| Bayangan (7) | `--gc-emboss`, `--gc-emboss-dark`, `--gc-inset-deep`, `--gc-inset-soft`, `--gc-drop`, `--gc-lip-gold`, `--gc-lip-stone` | bevel timbul, ceruk, bayangan jatuh panel, bibir tombol |
| Cahaya (2) | `--gc-glow-active`, `--gc-glow-tip` | terpilih (alat, rak, karya); panduan pertama |
| Permukaan (4) | `--gc-parch`, `--gc-parch-lo`, `--gc-lacquer`, `--gc-lacquer-lo` | muka tombol dan dialog (perkamen); papan baca, gagang wajah, lencana angka (pernis) |
| Teks (5) | `--gc-ink`, `--gc-cream`, `--gc-goldtext`, `--gc-mute`, `--gc-mute-lt` | semua huruf; pasangan yang diizinkan = PRD-87 5.6 |
| Gerak dan ukuran (5) | `--gc-dur-press`, `--gc-dur-glow`, `--gc-dur-breath`, `--gc-target`, `--gc-ease` | tekan 90 ms, cahaya 180 ms, denyut panduan, 48 px, kurva |

`--gc-ease` sekarang ada di `games/gym-card.css`, bukan di daftar 5.11 PRD-87. Supaya Bengkel bisa memakainya, 88a
memindahkannya ke `dunia-material.css` (nilai sama: dibaca dari `gym-card.css` saat itu, tidak ditebak di sini), dan
`gym-card.css` tetap membacanya lewat `var()`. Token batu, perak, mawar, kursi, bar HP, tipe, status, rarity,
ukuran lencana kartu tidak dipakai Bengkel.

### 5.3 Pasangan teks yang dipakai Bengkel (rasio dari nilai token)

| Teks di atas | Rasio |
|---|---|
| krem `#FFF4DC` di kayu `#8A5A33` | 5,35 |
| krem di kayu gelap `#6E4526` | 7,56 |
| krem di kayu dalam `#4A2E19` | 11,34 |
| emas-teks `#FFD66B` di kayu dalam | 8,89 |
| tinta `#2B1D14` di kertas `#FBF1DC` | 14,53 |
| tinta di ceruk rel `#E9D3A8` | 11,13 |
| tinta `#1A1410` di perkamen `#F4E9D2` | 15,14 |
| tinta di perkamen bawah `#E6D5B0` | 12,60 |
| tinta di emas-2 `#F2C14E` | 10,87 |
| tinta di emas-3 `#B8861B` | 5,61 |
| tinta di perunggu-2 `#C98A4B` | 6,27 |
| krem di pernis `#2A2420` | 14,02 |
| emas-teks di pernis | 11,00 |
| krem di merah-tembaga-3 `#8E1A12` | 8,33 |
| redup-terang `#5A4A3A` di ceruk bawah `#DCC08A` | 4,83 |
| malam: krem `#FFF0DF` di ceruk malam `#3A2D27` | 11,85 |

Dilarang: krem di kayu terang `#A8743F` (3,67); teks apa pun di atas pot; krem di emas mana pun (PRD-87 5.6).
Aturan: teks di atas kayu selalu krem atau emas-teks dan hanya di stop `--bb-wood` atau lebih gelap; teks di atas
perkamen, kertas, ceruk, atau logam selalu tinta.

### 5.4 Tambahan Bengkel di berkas yang sama (32 token `--bb-*`)

Kayu (8):

| Token | Nilai siang | Nilai malam (`:root[data-night]`) | Dipakai untuk |
|---|---|---|---|
| `--bb-wood-hi` | `#A8743F` | `#5A4030` | sorot atas papan; tidak pernah di bawah teks |
| `--bb-wood` | `#8A5A33` | `#3B2A20` | badan papan (header, rak, baki samping) |
| `--bb-wood-lo` | `#6E4526` | `#2A1D15` | sisi bawah papan, celah papan |
| `--bb-wood-deep` | `#4A2E19` | `#1E1510` | ceruk gelap: soket rak, dasar plat judul |
| `--bb-wood-grain` | `repeating-linear-gradient(92deg, rgba(74,46,25,.10) 0 2px, transparent 2px 9px), repeating-linear-gradient(88deg, rgba(255,236,190,.05) 0 1px, transparent 1px 17px)` | sama, alpha 0,07 / 0,03 | serat kayu (L1), CSS murni |
| `--bb-bevel-wood` | `linear-gradient(180deg, var(--bb-wood-hi) 0, var(--bb-wood) 30%, var(--bb-wood-lo) 100%)` | sama | bingkai kayu lewat `border-box` (L3), papan header |
| `--bb-plank-edge` | `inset 0 -6px 0 var(--bb-wood-lo)` | sama | tebal papan (pola header sekarang, dijadikan token) |
| `--bb-groove` | `inset 0 2px 0 rgba(74,46,25,.35), inset 0 -1px 0 rgba(255,236,190,.55)` | `inset 0 2px 0 rgba(0,0,0,.45), inset 0 -1px 0 rgba(255,236,190,.18)` | alur pahat pemisah kelompok alat dan celah rak |

Ceruk dan kertas (9):

| Token | Siang | Malam | Dipakai untuk |
|---|---|---|---|
| `--bb-strip` | `#F3E3C2` | `#2F2420` | dasar baki dan rel (nilai `--strip` sekarang) |
| `--bb-well` | `#E9D3A8` | `#3A2D27` | ceruk rel, sumur panah, rak pot |
| `--bb-well-lo` | `#DCC08A` | `#2A1D15` | bawah ceruk (gradien L1), tombol mati |
| `--bb-paper` | `#FBF1DC` | `#211C1B` | kertas (diisi kanvas) |
| `--bb-paper-line` | `#E7D8B8` | `#443631` | garis kisi |
| `--bb-ground-line` | `#8A5A33` | `#6E4526` | garis lantai 3 px |
| `--bb-ground-fill` | `rgba(138,90,51,.16)` | `rgba(110,69,38,.28)` | pita lantai |
| `--bb-ink` | `#2B1D14` | `#FFF0DF` | tinta kanvas dan teks rel (nilai `--ink` sekarang) |
| `--bb-on-wood` | `#FFF6E5` | `#FFF6E5` | teks di atas kayu (nilai `--on-wood` sekarang) |

Pot cat (5):

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--bb-pot-shine` | `radial-gradient(circle at 34% 28%, rgba(255,236,190,.6) 0 18%, transparent 46%)` | kilap glasir di atas warna (L4 di atas L1) |
| `--bb-pot-depth` | `inset 0 -6px 10px rgba(0,0,0,.22), inset 0 2px 0 rgba(255,236,190,.35)` | cat terlihat cekung di dalam pot (L2) |
| `--bb-pot-rim` | `var(--gc-bevel-iron)` | bibir besi pot 3 px (L3) |
| `--bb-pot-lip` | `0 4px 0 var(--pot-2)` | tebal pot; `--pot-2` tetap dihitung JS |
| `--bb-pot-on` | `0 0 0 3px var(--gc-gold-2), 0 0 0 5px var(--gc-gold-4), 0 0 14px rgba(242,193,78,.55)` | pot terpilih (menggantikan `outline 3px` tinta) |

Bingkai dan ornamen (6):

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--bb-frame-paper` | `6px` (U1: `4px`) | tebal bingkai kertas |
| `--bb-frame-rail` | `3px` | tebal bingkai rel dan baki |
| `--bb-nail` | `radial-gradient(circle, var(--gc-iron-1) 0 1.5px, var(--gc-iron-3) 2.5px, transparent 3px)` | paku sudut (`::before`, `background-position` per sudut) |
| `--bb-brass-rail` | `linear-gradient(180deg, var(--gc-gold-1), var(--gc-gold-3) 60%, var(--gc-gold-4))` | rel kuningan 4 px di tepi depan rak |
| `--bb-paper-shade` | `inset 0 3px 8px rgba(74,46,25,.35), inset 0 0 0 1px var(--gc-bronze-3)` | kertas terbenam di dalam bingkai |
| `--bb-plate` | `linear-gradient(180deg, var(--gc-lacquer), var(--gc-lacquer-lo))` | plat pernis (papan baca, gagang wajah, lencana angka) |

Efek kanvas (4), dibaca JS sekali per pergantian siang/malam:

| Token | Nilai | Sekarang di JS |
|---|---|---|
| `--bb-fx-gold` | `#F59E0B` | `GOLD` |
| `--bb-fx-rose` | `#FF7D94` | `ROSE` |
| `--bb-fx-green` | `#22C55E` (142, 71 %, 45 %: bukan neon menurut ambang L >= 55 %) | `GREEN` |
| `--bb-fx-sky` | `#2F86D6` | `SKY` |

Jumlah: 8 + 9 + 5 + 6 + 4 = 32 token `--bb-*`.

Alias lama di `bengkel-balok.css` (`--ink`, `--paper`, `--card`, `--line`, `--wood`, `--wood-2`, `--strip`, `--sun`,
`--on-wood`) tetap ada selama transisi tetapi nilainya menjadi `var(--bb-...)` atau `var(--gc-...)`, supaya tidak ada
hex lepas di `bengkel-balok.css` (hukum N1). `--sun` (`#ffc93c`) tidak dipakai lagi oleh aturan baru; terpilih memakai
emas PRD-87.

Kanvas tidak bisa memakai `var()`. `render()`, `drawGrid()`, `drawGround()`, `exportPNG()`, `drawFx()` membaca token
lewat satu fungsi `paint()` yang memanggil `getComputedStyle(document.documentElement)` saat mulai dan saat tombol
Malam diketuk, lalu menyimpan nilainya. Tidak dibaca per bingkai.

## 6. Aturan komposisi lapisan

Sama dengan PRD-87 bagian 6. Lapisan dipetakan ke mekanisme CSS pada elemen yang sudah ada; DOM tidak bertambah
kecuali yang disebut di bagian 7 dan 8.

| Lapisan | Isi di Bengkel | Mekanisme |
|---|---|---|
| L1 tekstur dasar | serat kayu, perkamen, ceruk, warna cat | lapisan `background` paling bawah pada `padding-box` |
| L2 bayangan dalam / bevel | ceruk, timbul, kertas terbenam, cat cekung | `box-shadow: inset ...` |
| L3 bingkai | kayu berbevel, logam berbevel, paku, rel kuningan | `border: <tebal> solid transparent` + `background: <isi> padding-box, var(--bevel) border-box`; paku di `::before`, `pointer-events: none` |
| L4 isi | ikon, label, gambar stempel, angka | anak yang ada |
| L5 cahaya | terpilih, panduan | `box-shadow` luar statis yang ditukar per kelas atau atribut; denyut hanya `opacity` pada `::after` |

Batas per elemen: paling banyak 4 lapisan `background`, 4 entri `box-shadow`, 2 pseudo-elemen. 0 `mix-blend-mode`,
0 `backdrop-filter`, 0 `filter` di kontrol (Bengkel tidak butuh satu pun).

Hierarki fokus:
- kertas paling terang (L 96 %) dan balok paling jenuh; semua bingkai dan papan lebih gelap dan kurang jenuh dari balok;
- serat kayu alpha <= 0,10; kontras luminans maksimum-minimum serat dalam sampel 64x64 px header <= 0,12;
- bingkai kertas hanya menutupi 4-6 px tepi kertas, digambar di atas kanvas dengan `pointer-events: none`;
- tidak ada ornamen di atas kertas selain bingkai, papan baca, pemberitahuan, gagang wajah.

## 7. Komponen satu per satu

Ukuran: U1 390x844, U2 844x390 (cabang `max-height: 520px` dan `min-width: 640px`), U3 1280x800. Regresi tetap diuji
di 800x1280 dan 1000x656 lewat `qa-prd84` P6. Semua bingkai di dalam kotak yang sama (`box-sizing: border-box`), jadi
kotak di 2.2 tidak berubah lebih dari 6 px (hukum N10).

Keadaan yang ditulis per komponen: diam, terpilih/aktif, tertekan, mati, khusus. "Tidak berlaku" ditulis bila keadaan
itu tidak ada.

### 7.1 Header

Sekarang: papan `--wood` datar, `inset 0 -6px 0` gelap, judul krem, 4 tombol putih bergaris tinta.

| Lapisan | Isi |
|---|---|
| L1 | `--bb-wood-grain` di atas `--bb-bevel-wood` |
| L2 | `--bb-plank-edge` (tebal papan), `--gc-emboss-dark` |
| L3 | tidak ada bingkai luar (header menempel di tepi layar); plat judul: `h1` mendapat dasar `--bb-wood-deep` radius 10, `--gc-inset-soft`, paku `--bb-nail` di kiri dan kanan |
| L4 | judul krem `--bb-on-wood` di `--bb-wood-deep` (11,3); tombol menurut 7.6 |
| L5 | tombol Suara saat mati: tidak bercahaya, ikon berubah (sudah ada) |

Ukuran: tinggi tetap 68 (U1, U3) dan 60 (U2). Plat judul tinggi 40, padding 12 px kiri-kanan, tetap terpotong elipsis
bila sempit (aturan sekarang). Keadaan: diam saja; tombol punya keadaan sendiri (7.6).

### 7.2 Rel alat (kiri: Cap, Wajah, Pindah, Menara, Hapus, Ambil, Geser, Putar; kanan: Jatuh, Besar, Kecil, Tengah, Kisi, Malam)

Sekarang: `--strip` datar, garis 2 px tinta di sisi kertas, tombol menumpuk dari atas, sisa ruang kosong (2.4).

Struktur baru tanpa mengubah urutan:
- Rel = rak kayu berbingkai. Badan rel = ceruk `--bb-well`; bingkai `--bb-frame-rail` kayu.
- Tombol dikelompokkan dengan alur pahat `--bb-groove` setinggi 6 px di antara kelompok. Kelompok kiri: Buat (Cap,
  Wajah), Pindah (Pindah, Menara), Ubah (Hapus, Ambil), Lihat (Geser, Putar). Kelompok kanan: Aksi (Jatuh), Lihat
  (Besar, Kecil, Tengah), Tampilan (Kisi, Malam). Alur adalah `::before` pada tombol pertama tiap kelompok (kelas
  `rail-group-start` di HTML), tidak menambah elemen.
- Sisa ruang dibagi rata: `justify-content: space-between` per kelompok di dalam rel, jarak antar tombol di dalam
  kelompok tetap 4-7 px, jarak antar kelompok mengambil sisanya (paling banyak 32 px). Bila sisanya masih lebih dari
  64 px (rel kanan U1 dan U3), dasar rel menampilkan **sumur stempel aktif** (7.2a). Hasilnya: ruang di bawah tombol
  terakhir <= 16 px atau <= 5 % tinggi rel (hukum N9).

| Lapisan | Rel | Tombol alat |
|---|---|---|
| L1 | `--bb-well` -> `--bb-well-lo` (gradien vertikal), serat sangat tipis | muka `--gc-parch` -> `--gc-parch-lo` |
| L2 | `--gc-inset-deep` di sisi kertas (rel terlihat lebih dalam dari kertas) | `--gc-emboss` |
| L3 | bingkai 3 px `--bb-bevel-wood`, paku di dua sudut luar | bingkai 2 px `--gc-bevel-bronze` lewat `border-box`, bibir `0 4px 0 var(--gc-bronze-4)` |
| L4 | tombol | ikon tinta 24 px, label 12 px berat 800 (sekarang 11 px) |
| L5 | tidak ada | terpilih (`aria-pressed="true"`): muka `--gc-bevel-gold` + `--gc-brush`, bingkai `--gc-gold-4`, bibir `--gc-lip-gold`, cahaya `--gc-glow-active` statis |

Keadaan tombol alat:
- diam: bibir 4 px;
- terpilih: seperti L5; satu alat terpilih pada satu waktu (sudah begitu di `setTool`);
- tertekan (`:active`): muka turun 3 px (`translateY(3px)`), bibir 4 -> 1 px, sorot dalam meredup; 90 ms masuk,
  140 ms keluar;
- mati (Putar saat alat bukan Cap, `disabled`): muka `--bb-well-lo` datar tanpa bevel, ikon `--gc-mute-lt`
  (4,83), tanpa bibir, `opacity` 1 (sekarang `.5`, yang membuat label 11 px kabur);
- khusus: Jatuh adalah aksi (tanpa `aria-pressed`), muka `--gc-bevel-iron` dengan ikon krem (7,87 di besi-3) supaya
  terbaca beda dari alat; Kisi dan Malam adalah sakelar (terpilih = emas seperti alat).

Ukuran per layar:

| | U1 | U2 | U3 |
|---|---|---|---|
| lebar rel | 62 (kiri dan kanan) | 110 kiri (2 kolom), 58 kanan | 66 |
| tombol | 48x48, label 12 px | 48x48, tanpa label (seperti sekarang) | 52x52, label 12 px |
| alur antar kelompok | 6 px + jarak sisa | 6 px | 6 px + jarak sisa |
| sumur stempel aktif | rel kanan, 48x56 | tidak ada (rel kanan penuh) | rel kanan, 52x64 |
| sisa di bawah tombol terakhir (target) | <= 16 px | <= 16 px | <= 16 px |

U2 rel kiri: sisa 118 px dibagi ke 4 baris kelompok (alur 6 px + jarak) sehingga 2 kolom x 4 baris memenuhi tinggi;
tetap 4 + 4, tidak ada yatim (PRD-84 P6 tetap).

### 7.2a Sumur stempel aktif (rel kanan, U1 dan U3)

Satu elemen baru `<button id="active-well">` di akhir rel kanan, hanya tampil bila sisa ruang >= 64 px (diatur CSS
dengan `@media` per ukuran, bukan JS). Isinya kanvas kecil dari `thumbnail(chosen())` dalam warna dan corak sekarang,
jadi anak melihat "yang akan saya taruh". Mengetuknya membuka katalog (sama dengan tombol Katalog di header). Label
aria "Stempel sekarang: <nama>, buka katalog". Ini isi yang berguna, bukan kotak kosong.

| Lapisan | Isi |
|---|---|
| L1 | `--gc-parch` |
| L2 | `--gc-inset-deep` (sumur) |
| L3 | bingkai 2 px `--gc-bevel-gold` |
| L4 | kanvas stempel, lebar 80 % sumur |
| L5 | tidak ada |

Keadaan: diam, tertekan (seperti tombol), mati saat katalog belum termuat (`disabled`, seperti `#catalogue`).

### 7.3 Bingkai kertas

Sekarang: kertas menempel ke rel dengan garis tinta 2 px; `.bench` punya `border-block` tinta.

Struktur: `.workspace::after` (baru, pseudo, `pointer-events: none`, `z-index` di atas kanvas dan di bawah papan baca,
pemberitahuan, gagang wajah) menggambar bingkai di atas tepi kertas. Kanvas tidak mengecil; koordinat ketukan tidak
berubah.

| Lapisan | Isi |
|---|---|
| L1 | kertas dari kanvas (`--bb-paper`), kisi `--bb-paper-line`, pita lantai `--bb-ground-fill`, garis lantai `--bb-ground-line` |
| L2 | `--bb-paper-shade` di `::after` (kertas terbenam 3 px) |
| L3 | bingkai `--bb-frame-paper` `--bb-bevel-wood` lewat `border` transparan + `border-box` pada `::after`; trim dalam 1 px `--gc-bronze-3`; paku di 4 sudut |
| L4 | balok, wajah, tokoh, efek (kanvas) |
| L5 | tidak ada di bingkai; cahaya panduan ada di kanvas (8.4) |

`.bench` kehilangan `border-block` tinta (diganti bingkai). Rel kehilangan garis tinta di sisi kertas (bingkai kertas
yang memisahkan).

Ukuran bingkai: U1 4 px, U2 5 px, U3 6 px. Bingkai menutupi paling banyak 6 px tepi kertas; satu kotak kisi pertama
tetap >= 40 px (8.10), jadi yang tertutup < 15 % satu kotak.

Keadaan: siang dan malam (token malam). Tidak ada keadaan tekan.

### 7.4 Papan baca (`.readout`)

Sekarang: pil tinta 144x51 di kiri atas kertas, nama stempel 15 px, koordinat 13 px, jumlah kotak sebagai teks biasa.

| Lapisan | Isi |
|---|---|
| L1 | `--bb-plate` (pernis) |
| L2 | `--gc-emboss-dark` |
| L3 | bingkai 2 px `--gc-bevel-bronze`; saat alat Hapus: `--gc-bevel-crimson`; saat alat Pindah, Menara, Geser, Ambil: `--gc-bevel-iron` |
| L4 | baris 1: ikon alat aktif 18 px (SVG dari `icons`, krem) + nama krem 15 px; baris 2: koordinat `--gc-mute` 13 px (5,64 di pernis) + lencana jumlah kotak |
| L5 | tidak ada |

Lencana jumlah kotak (P8): pil `--gc-bevel-gold`, angka tinta 14 px berat 800, tinggi 20 px, lebar minimal 28 px,
`font-variant-numeric: tabular-nums`. Hanya tampil bila jari di atas kelompok balok (aturan sekarang); bila tidak,
tidak ada pil kosong.

Ukuran: lebar mengikuti isi, paling banyak `calc(100% - 16px)`; tinggi 54 (U1, U3), 50 (U2). Posisi tetap kiri atas.
`pointer-events: none` tetap.

Keadaan: menurut alat (bingkai berubah warna, jadi anak yang "terjebak" di alat Hapus melihat papan merah tembaga).
Lain tidak berlaku.

### 7.5 Pemberitahuan (`#notice`)

Sekarang: pil kuning di dasar kertas, kiri-kanan 8 px, bisa menutupi bangunan (2.6).

| Lapisan | Isi |
|---|---|
| L1 | `--gc-parch` |
| L2 | `--gc-emboss` |
| L3 | bingkai 2 px `--gc-bevel-gold`, paku kiri dan kanan |
| L4 | teks tinta 15 px berat 800, tengah, paling banyak 2 baris |
| L5 | tidak ada; masuk 160 ms (aturan `notice-in` yang ada) |

Penempatan (perubahan perilaku kecil): `notice()` menghitung kotak bangunan (batas semua sel balok di layar dari
`state.stamps` dan `camera`). Pemberitahuan ditaruh di dasar kertas bila tidak berpotongan dengan kotak itu; kalau
berpotongan, ditaruh di atas, di bawah papan baca (`top: 8px + tinggi papan baca + 6px`); kalau dua-duanya
berpotongan, di dasar dengan lebar sependek teks di sisi yang lebih sepi. Atribut `data-at="bottom|top"` dipakai gate.
Hukum N18.

Ukuran: tinggi 1 baris 40 px, 2 baris 62 px; lebar `min(100% - 16px, 520px)` di tengah. Keadaan: kosong =
`display: none` (sekarang), tampil, panduan (8.4: tetap tampil sampai balok pertama, tanpa batas 2,7 dtk).

### 7.6 Tombol header, tombol baki, tombol dialog (tombol umum)

Berlaku untuk: Beranda, Urungkan, Katalog, Suara, Atur halus (`summary`), Corak, Hapus semua, Simpan (ikon), panah
rak (Sebelumnya, Berikutnya), tombol dialog, tombol gagang wajah.

| Lapisan | Umum | Utama (Simpan di lembar karya, Pasang di Racik) | Bahaya (Hapus semua menunggu) |
|---|---|---|---|
| L1 | `--gc-parch` -> `--gc-parch-lo` | `--gc-bevel-gold` + `--gc-brush` | `--gc-bevel-crimson` |
| L2 | `--gc-emboss` | `--gc-emboss` | `--gc-emboss-dark` |
| L3 | bingkai 2 px `--gc-bevel-bronze`, bibir `0 4px 0 var(--gc-bronze-4)` | bingkai 2 px `--gc-gold-4`, bibir `--gc-lip-gold` | bingkai 2 px `--gc-crimson-4`, bibir `0 4px 0 var(--gc-crimson-4)` |
| L4 | ikon atau teks tinta | tinta | teks krem "Ketuk lagi" (8,33 di crimson-3) |
| L5 | tidak ada | tidak ada | tidak ada (tanpa denyut; batas 2,4 dtk tetap) |

Keadaan semua: diam (bibir 4 px), tertekan (turun 3 px, bibir 1 px, 90/140 ms), mati (muka `--bb-well-lo`, isi
`--gc-mute-lt`, tanpa bibir, tanpa bevel), terpilih hanya untuk `summary` Atur halus yang terbuka (`[open]`: muka emas
seperti alat terpilih). Radius 14 px tetap. Ukuran tidak berubah (>= 48 px, tinggi 48, Hapus semua lebar mengikuti teks).

Tombol "Corak" mendapat contoh corak: kanvas 28x20 di kiri teks, digambar dengan `drawStamps` satu balok 1x1 dalam
warna dan corak sekarang (pakai ulang `thumbnail` dengan ukuran kecil). Teks tetap "Corak: <nama>". Lebar naik paling
banyak 34 px; di U1 baris tombol tetap muat (diukur N9).

### 7.7 Pot warna

Sekarang: delapan bidang warna datar dengan bibir warna gelap; terpilih = outline tinta 3 px.

| Lapisan | Isi |
|---|---|
| L1 | warna cat `var(--pot)` (dihitung `color(h, b)`) |
| L2 | `--bb-pot-depth` (cat terlihat cekung) |
| L3 | bibir besi 3 px `--bb-pot-rim` lewat `border-box`, tebal `--bb-pot-lip` |
| L4 | `--bb-pot-shine` sebagai lapisan background paling atas (kilap glasir); tanpa teks |
| L5 | terpilih: `--bb-pot-on` (cincin emas + cahaya), pengganti `outline` tinta |

Rak pot (wadah): `#pots` mendapat dasar `--bb-well`, `--gc-inset-deep`, bingkai 2 px `--bb-bevel-wood`, radius 16.
Di U3 rak pot mengisi seluruh sisa baris baki (`flex: 1 1 auto`), pot di tengah rak dengan jarak rata; ini menutup
celah 294 px (2.4). Pot tumbuh sampai 56 px di U3 bila ruang ada (tetap lingkaran).

Delapan pot baru (lihat 8.9 untuk alasan):

| Pot | `[hue, nama, kecerahan]` | Warna (b = 0 kecuali disebut) | Bibir `--pot-2` |
|---|---|---|---|
| Merah | `[0, 'Merah', 0]` | `#F61E1E` | `#AF0707` |
| Jingga | `[8, 'Jingga', 0]` | `#F6851E` | `#AF5807` |
| Kuning | `[14, 'Kuning', 0]` | `#F6D31E` | `#AF9407` |
| Hijau | `[30, 'Hijau', 0]` | `#62CE46` (108, 58 %, 54 %) | `#3C9026` |
| Toska | `[50, 'Toska', 0]` | `#1EF6F4` | `#07AFAE` |
| Biru | `[60, 'Biru', 0]` | `#1E76F6` | `#074CAF` |
| Cokelat (baru, ganti Ungu) | `[6, 'Cokelat', -26]` | `#AF4407` (21, 92 %, 36 %) | `#582204` |
| Merah muda | `[90, 'Merah muda', 0]` | `#F61EA3` | `#AF076F` |

`POTS` mendapat elemen ketiga (kecerahan); `ink(h, b)` dipanggil dengan kecerahan pot bila pot punya kecerahan
sendiri, kalau tidak kecerahan sekarang dipertahankan (perilaku sekarang). Pot dianggap terpilih bila hue sama dan
(untuk Cokelat) kecerahan sama.

Keadaan: diam, terpilih (L5), tertekan (turun 3 px, bibir 4 -> 1 px), mati tidak berlaku.

Ukuran:

| | U1 | U2 | U3 |
|---|---|---|---|
| pot | 88x48, radius 14, 4 x 2 | 70x48, radius 14, 4 x 2 | 48-56 px lingkaran, 8 x 1 |
| rak pot | 390 lebar baki x 112 | 318 x 112 | sisa baris baki, tinggi 64 |

### 7.8 Bantalan panah (`.dpad`)

Sekarang: empat tombol putih 48x48 sebaris.

| Lapisan | Sumur panah | Tombol panah |
|---|---|---|
| L1 | `--bb-well` | `--gc-bevel-iron` |
| L2 | `--gc-inset-deep` | `--gc-emboss-dark` |
| L3 | bingkai 2 px `--bb-bevel-wood`, radius 16 | bingkai 2 px `--gc-iron-4`, bibir `--gc-lip-stone` |
| L4 | tombol | panah krem `--gc-cream` 24 px (7,87 di besi-3) |
| L5 | tidak ada | tidak ada |

Keadaan: diam, tertekan (3 px), mati tidak berlaku. Ukuran: tombol 48x48 tetap; sumur menambah 4 px padding, kotak
`.dpad` dari 204x48 jadi 212x56 (+-8 px; hukum N10 memberi pengecualian tertulis untuk `.dpad` dan `#pots`, bukan
untuk kertas).

### 7.9 Rak stempel (`.shelf`)

Sekarang: papan kayu datar, 3 atau 5 tombol putih, gambar 56x40 (U1, U3) atau 38x24 (U2), terpilih naik 5 px.

| Lapisan | Papan rak | Tombol stempel |
|---|---|---|
| L1 | `--bb-wood-grain` di atas `--bb-bevel-wood` | `--gc-parch` -> `--gc-parch-lo` |
| L2 | `--bb-plank-edge` di atas (seperti sekarang `inset 0 6px 0`) | `--gc-emboss` |
| L3 | rel kuningan 4 px `--bb-brass-rail` di tepi depan (`::after` di dasar papan), paku di ujung rel | bingkai 2 px `--gc-bevel-bronze`, bibir `0 4px 0 var(--gc-bronze-4)` |
| L4 | tombol | gambar stempel + nama 12 px (2 baris di U1, U3; 1 baris di U2) |
| L5 | tidak ada | terpilih: bingkai `--gc-bevel-gold` + `--gc-glow-active`, tanpa `translateY` |

Gambar stempel mengikuti tombol: tinggi kanvas `min(72 %, 64px)` tinggi tombol, lebar `min(90 %, 120px)`; kanvas
sumber tetap 120x92 dari `thumbnail()`. Hasil: U1 kira-kira 59x45, U2 43x33, U3 120x49 (luas gambar >= 30 % luas
tombol di ketiga ukuran, hukum N9).

Keadaan: diam, terpilih, tertekan (3 px). Panah Sebelumnya/Berikutnya = tombol umum 7.6. Jumlah stempel yang tampil
tetap (3 di U1 dan U2, 5 di U3).

### 7.10 Dialog: Katalog, Karya (pengganti "Simpan karya"), Wajah

Sekarang: panel `--strip` bergaris tinta 2 px, bilah atas `--strip` bergaris bawah.

| Lapisan | Panel | Bilah atas | Kartu isi (map, wajah, slot karya) |
|---|---|---|---|
| L1 | `--gc-parch` -> `--gc-parch-lo` | `--bb-wood-grain` di atas `--bb-bevel-wood` | `--gc-parch` |
| L2 | `--gc-emboss` | `--bb-plank-edge` | `--gc-emboss` |
| L3 | bingkai 4 px `--bb-bevel-wood`, paku 4 sudut, radius 18 | tidak ada (bagian dari bingkai) | bingkai 2 px `--gc-bevel-bronze`, bibir `0 4px 0 var(--gc-bronze-4)` |
| L4 | isi | judul krem `--bb-on-wood` di kayu (5,35; judul 22 px Fredoka, teks besar) | gambar + nama tinta |
| L5 | tidak ada | tidak ada | terpilih (tab wajah aktif, map terbuka, karya yang sedang dibuka): emas + `--gc-glow-active` |

Latar `dialog::backdrop` tetap `#211611c9`, tanpa blur (tanpa glassmorphism).

Katalog: setiap kartu map mendapat gambar stempel pertama di map itu (`thumbnail(first)`, aturan yang sekarang hanya
dipakai untuk "Wajah", `bengkel-balok.js:1585`), jadi 25 dari 25 kartu bergambar. Kartu map angka menampilkan stempel
angka itu (misalnya map "7" menampilkan balok 7). Tinggi kartu disamakan 96 px (sekarang baris pertama 100 px, sisanya
56 px, yang membuat "0" dan "1" terlihat seperti kotak kosong).

Karya: lihat 8.5. Wajah: struktur sama (tab, kisi 24 wajah, Racik), hanya material. Gagang ukuran wajah
(`#face-handle`) = plat `--bb-plate` dengan bingkai `--gc-bevel-bronze` dan tombol umum 7.6; angka ukuran "100%" =
lencana emas seperti 7.4.

Ukuran dialog tetap `min(650px, 100% - 20px)`, tinggi `86dvh`. Bilah atas 64 px. Kartu: katalog `minmax(96px, 1fr)`
x 96 px; wajah 88 x 76 (sekarang); karya 3 kolom di U3 dan U2, 1 kolom di U1 (8.5).

## 8. Perbaikan produk

Setiap butir punya hukum di bagian 11.

### 8.1 Alat yang jelas untuk anak 4-7 tahun

Masalah: 14 tombol ikon dengan label 11 px (di U2 tanpa label). Anak belum lancar membaca. Alat yang tertinggal
terpilih (misalnya Hapus) membuat ketukan berikutnya menghapus, dan anak tidak tahu kenapa.

Perubahan:
1. Kelompok alat dengan alur pahat (7.2): bentuk rel menunjukkan "ini membuat, ini memindah, ini mengubah, ini melihat".
2. Papan baca menunjukkan ikon alat aktif dan berganti warna bingkai per jenis alat (7.4): Hapus = merah tembaga.
3. Label rel 12 px (dari 11), berat 800, tinta di perkamen (15,1).
4. Petunjuk sekali per alat (8.3).
5. Kembali ke Cap: setelah alat Ambil dipakai sekali (warna dan bentuk diambil), alat kembali ke Cap secara otomatis.
   Sekarang `pickUp()` sudah memanggil `select(index)` yang memanggil `setTool('stamp')` bila stempel dikenal; aturan
   ini dijadikan pasti untuk semua hasil Ambil yang berhasil. Alat lain tetap terpilih sampai diganti (anak memang
   bisa ingin menghapus beberapa balok).

### 8.2 Umpan balik pada setiap ketukan

Tabel kontrol: sekarang dan sesudah. "Visual" = tekan 3 px + perubahan keadaan. "Bunyi" = satu sumber suara (bila
suara nyala). "Pengumuman" = `#announce`.

| Kontrol | Sekarang | Sesudah |
|---|---|---|
| Alat di rel (8 + Kisi, Malam) | tekan 2 px, latar kuning, tanpa bunyi | tekan 3 px, emas + cahaya, bunyi "klik" (`tock(.35)` dengan pelolos rendah 900 Hz), pengumuman nama alat |
| Jatuh | tekan, jatuh atau pesan "Semua balok sudah berdiri", nada 262 | sama + jatuh baru 8.7 |
| Besar, Kecil, Tengah | tekan, kamera meluncur 180 ms, tanpa bunyi | + nada pendek naik (Besar 523) atau turun (Kecil 392), Tengah 440 |
| Panah | tekan, kamera meluncur, tanpa bunyi | + `tock(.3)` |
| Pot | tekan, outline tinta, tanpa bunyi | tekan, cincin emas, bunyi "celup": nada 330 -> 494 dalam 90 ms (osilator yang sama dengan `tone`, frekuensi diubah `linearRampToValueAtTime`) |
| Stempel di rak | tekan, naik 5 px, tanpa bunyi | tekan, bingkai emas, `tone(587)` |
| Corak | teks berganti, tanpa bunyi | + contoh corak berganti (7.6), `tone(659)` |
| Urungkan | memudar/muncul, dua nada turun (ada) | sama |
| Hapus semua | "Ketuk lagi", tanpa bunyi; ketukan kedua menghapus tanpa bunyi | ketukan pertama: muka merah tembaga + `tone(294)`; kedua: semua balok memudar 140 ms (pakai `gone`) + dua nada turun |
| Katalog, Karya, Wajah (buka dialog) | dialog muncul, tanpa bunyi | + `tock(.35)` |
| Kertas (Cap) | balok muncul, nada naik, ketukan kayu, cincin emas (ada) | sama |
| Kertas (Hapus) | balok memudar, nada 196 (ada) | sama |

Aturan: satu ketukan = paling banyak satu bunyi pendek (kecuali urutan yang sudah ada: urungkan dua nada, lencana
empat nada). Volume puncak `tone` tetap 0,075, `tock` paling banyak 0,2. Suara mati = 0 sumber suara (fungsi
`muted()` yang ada). Hukum N14.

### 8.3 Petunjuk sekali per alat

Saat anak memilih sebuah alat untuk pertama kalinya (per anak, kunci avatar `bengkel-balok-hints`, daftar nama alat),
`notice()` menampilkan satu kalimat pendek dan `say()` mengucapkannya ke pembaca layar:

| Alat | Kalimat |
|---|---|
| Cap | "Ketuk kertas untuk menaruh balok" |
| Wajah | "Pilih wajah, lalu ketuk balok" |
| Pindah | "Seret satu balok ke tempat baru" |
| Menara | "Seret menara, semua balok ikut" |
| Hapus | "Ketuk balok untuk menghapusnya" |
| Ambil | "Ketuk balok untuk mengambil warna dan bentuknya" |
| Geser | "Seret kertas untuk melihat ke samping" |

Pilihan kedua dan seterusnya: tidak ada petunjuk. Putar, Jatuh, Besar, Kecil, Tengah, Kisi, Malam adalah aksi dengan
hasil yang langsung terlihat; tidak diberi petunjuk. Hukum N13.

### 8.4 Panduan saat pertama dibuka

Masalah: kertas kosong, tidak ada yang memberi tahu apa yang diketuk (2.6).

Perubahan: bila slot sekarang kosong dan anak belum pernah menaruh balok (kunci avatar `bengkel-balok-guided` belum
ada):
- kanvas menggambar bayangan stempel aktif di sel (0, 2) (tepat di atas lantai) dengan cahaya emas di sekelilingnya
  (`--gc-glow-tip` diterjemahkan ke `shadowBlur` kanvas 0 di siang hari: tidak; cahaya digambar sebagai cincin emas
  2 px alpha 0,6, bukan blur, supaya murah);
- sebuah jari sederhana (jalur kanvas: lingkaran ujung jari dan badan jari, tinta dengan isi krem, bukan putih)
  mengetuk sel itu setiap 1600 ms: turun 6 px, bayangan stempel berkedip ke alpha 0,8, naik lagi;
- pemberitahuan "Ketuk kertas untuk menaruh balok" tetap tampil (tidak hilang setelah 2,7 dtk);
- bayangan stempel memakai warna dan corak yang sedang dipilih, jadi memilih pot langsung terlihat di panduan.

Selesai: balok pertama ditaruh di mana pun -> panduan berhenti, kunci disimpan, pemberitahuan biasa (lencana balok
pertama) mengambil alih. Muat ulang tidak menampilkan panduan lagi. "Hapus semua" tidak menghidupkan panduan lagi.

Gerak dikurangi: jari dan bayangan diam (tanpa ketukan berulang), pemberitahuan tetap. Panduan memakai loop 30
bingkai per detik yang sudah ada (`live()`) hanya selama panduan tampil, dan berhenti saat tab tersembunyi.

`render_game_to_text()` mendapat bidang `guide: 0|1`. Hukum N12.

### 8.5 Menyimpan dan membuka karya

Masalah: dialog "Simpan karya" berisi `<select>` yang sebenarnya membuka karya; tidak ada gambar karya; "Simpan"
hanya konfirmasi; unduhan memotong karya (2.6).

Perubahan: tombol Simpan (ikon, di baki) membuka lembar **Karya** (dialog yang sama, `#save-dialog`, judul "Karya"):
- tiga kartu karya (pengganti `<select>`), masing-masing: gambar karya (kanvas 160x110, karya digambar utuh dan pas
  di kartu dengan `drawStamps` pada kamera yang menghitung batas semua stempel), lencana jumlah kotak (7.4), nama
  "Karya 1/2/3";
- kartu karya yang sedang dibuka: bingkai emas + cahaya + tulisan kecil "Sedang dibuka" tinta;
- kartu karya kosong: gambar kertas kosong dengan garis lantai dan tanda tambah tinta, tulisan "Karya baru". Ini
  tindakan (membuka slot kosong untuk mulai baru), bukan kotak kosong;
- mengetuk kartu lain: karya sekarang sudah tersimpan otomatis (`change()` -> `save()`), lalu karya itu dibuka
  (logika `slot.onchange` yang sekarang dipindah ke fungsi `openSlot(n)`), dialog tertutup, pemberitahuan
  "Karya 2 dibuka", `tock()`;
- tombol "Simpan" (utama, emas): menyimpan (sudah otomatis, tetap dipanggil), kartu yang sedang dibuka berkilau 400 ms
  (opacity), pemberitahuan "Karya tersimpan", lencana `karya_disimpan` (aturan sekarang);
- tombol "Unduh gambar": 8.6;
- baris lencana bengkel (8.8).

Elemen `<select id="slot">` dihapus. `slot`, `slots`, `SAVE_KEY`, format simpan tidak berubah; data lama terbuka sama.
Hukum N16.

### 8.6 Unduh gambar utuh

`exportPNG()` menggambar seluruh karya: batas semua sel stempel + 1 sel tepi, dengan ukuran sel `camera.zoom`
(paling sedikit 24 px, paling besar 48 px) dan sisi terpanjang paling banyak 2048 px (sel diperkecil bila perlu).
Latar kertas `--bb-paper`, kisi tidak digambar (sekarang juga tidak), garis lantai digambar bila lantai ada di dalam
batas. Karya kosong: tombol "Unduh gambar" mati dengan teks "Belum ada balok". Nama berkas tetap `bengkel-balok.png`.
Hukum N17.

### 8.7 Rasa Jatuhkan (PRD-86)

Masalah: semua balok jatuh 420 ms apa pun jaraknya, mendarat bersamaan tanpa pantul, satu ketukan kayu (2.6).

Perubahan (hanya tampilan dan bunyi; `core.settle` tidak berubah, satu langkah urungkan tetap):
- waktu jatuh per stempel `t = 220 ms x sqrt(baris turun)`, paling lama 600 ms (1 baris 220 ms, 4 baris 440 ms,
  7 baris 582 ms); gerak tetap `k * k` (makin cepat) dan tetap `translate` di kanvas;
- mendarat: balok memampat 120 ms (`scale(1.06, .9)` dari kaki balok, lalu kembali dengan `ease`), wajah ikut
  memampat (sudah satu stempel dengan baloknya di `drawStamps`);
- debu: 4 partikel kotak kecil warna `--bb-wood-hi` alpha 0,6 di kedua kaki balok, 260 ms (pakai `addFx` dengan jenis
  baru `dust`, gaya yang sama dengan percikan);
- bunyi: satu `tock()` per waktu mendarat yang berbeda (balok yang mendarat dalam 30 ms yang sama digabung), kekuatan
  `0,5 + 0,1 x baris` paling banyak 1; nada 262 saat diketuk tetap;
- kamera tidak bergerak;
- `render_game_to_text().falling` tetap 1 selama ada yang jatuh (gate PRD-86 G2-motion); bidang baru `landings`
  (jumlah pendaratan yang sudah terjadi pada ketukan terakhir) dan `squash` (jumlah balok yang sedang memampat).

Gerak dikurangi: langsung, tanpa pampat, tanpa debu, satu `tock()`. PRD-86 G2-motion: total 300-700 ms termasuk
ketukan; jatuh terpanjang di adegan gate PRD-86 adalah 2 baris (311 ms) + pampat 120 ms = 431 ms, tetap di dalam
batas. Hukum N15.

### 8.8 Alur hadiah

Sekarang: 10 lencana (`BADGES`); lencana baru = pemberitahuan + medali emas jatuh di kanan atas kertas + percikan +
empat nada + kiriman `DuniaEmit('reward')` ke buku koleksi bersama (PRD-22). Anak tidak bisa melihat lencana Bengkel
di dalam Bengkel.

Perubahan:
1. Pemberitahuan lencana tidak menutupi bangunan (7.5).
2. Medali yang sudah ada mendapat bingkai `--gc-gold-4` 3 px (dari tinta) dan sorot krem (dari `#ffe9a8`, sudah krem).
3. Lembar Karya punya baris "Lencana bengkel": 10 medali kecil 36 px dalam satu baris yang membungkus. Yang sudah
   didapat: medali emas dengan bintang tinta; yang belum: medali besi `--gc-bevel-iron` dengan bintang `--gc-iron-3`,
   tanpa gembok. Angka "3 dari 10" sebagai lencana emas (7.4). Mengetuk medali menampilkan namanya di pemberitahuan
   (`BADGES[id]`) dan `tone(659)`. Ini hanya membaca `earned()` yang sudah ada.
4. Tidak ada lencana baru, tidak ada angka yang berubah.

Hukum N16 (baris lencana) dan N18 (pemberitahuan).

### 8.9 Warna cat dan penggeser warna

Keputusan:
- **Ungu dibuang**, diganti **Cokelat** (`#AF4407`). Alasan: aturan pemilik tanpa violet menang. Cokelat dipilih
  karena delapan pot tetap delapan (tata letak 4 x 2 dan 8 x 1 tetap), cokelat belum ada di palet, dan cocok dengan
  meja kayu (balok kayu, tanah, batang pohon untuk karya anak). Merah muda tetap ada sebagai warna "ungu-ish" yang
  sah (hue 323, di luar 235-300).
- **Hijau diturunkan saturasinya** dari 92 % ke 58 % untuk rona 75-165 di `color()`. Alasan: aturan tanpa hijau neon.
  Ambang PRD-87 M4 (hue 75-165, saturasi >= 70 %, L >= 55 %) dipakai sama. Dengan 58 % tidak ada kecerahan yang
  melewati ambang. Hijau tetap hijau daun terang (`#62CE46`), tinta di atasnya 9,06.
- **Penggeser "Warna"** tidak bisa lagi memilih rona 235-300: `max` penggeser menjadi 82; nilai penggeser `v`
  disimpan sebagai `hue = v < 66 ? v : v + 18` (66 -> 84, 82 -> 100); keluaran angka tetap menunjukkan `v`.
  Balok lama yang tersimpan dengan `hue` 66-83 tetap sah (`validStamp` tidak diubah) dan digambar dengan rona yang
  dijepit: di bawah 267,5 derajat menjadi 230 (biru), di atasnya 305 (magenta). Jadi karya lama yang ungu terlihat
  biru atau magenta, tidak hilang dan tidak rusak.
- **Toska** tetap (hue 180, di luar pita hijau dan violet). Lihat 15, K3.

`color(h, b)` baru (satu fungsi, dipakai pot, balok, thumbnail, ekspor):
`deg = h * 3.59`; `deg` di [235, 267.5) -> 230; di [267.5, 300) -> 305; `sat = 75 <= deg < 165 ? 58 : 92`;
`L = clamp(54 + b * .7, 18, 92)`. Hukum N2, N3 menguji seluruh 101 x 101 pasangan `(h, b)`.

### 8.10 Ukuran sentuh

- Semua kontrol tetap >= 48 px (sekarang sudah; dijaga).
- Kotak kisi pertama di HP: `zoom` awal = `clamp(round(min(w, h) / 9), 40, 52)` di layar dengan sisi pendek kertas
  < 360 px (U1: 266 / 9 = 30 -> 40), aturan sekarang di layar lain (U2 36 -> 40 juga karena sisi pendek 326 < 360;
  U3 52 tetap). Satu kotak 40 px = jari anak masih kena dengan toleransi 1 kotak; kertas U1 tetap menampilkan
  6,6 kotak mendatar dan 11 tegak. Penggeser perbesaran tetap 12-72. Gate PRD-86 memakai kolom -1..2 (4 kotak
  = 160 px < 266) dan tetap jalan.
- Tombol medali di lembar karya 36 px berada di dalam baris yang bisa diketuk 48 px tinggi (kotak sentuh 48 x 48,
  medali digambar 36 di tengah).

### 8.11 Performa tablet Android murah

Masalah terukur di 2.7: satu tokoh hidup = 31-71 % utas utama, kira-kira 39 layout per detik.

Perubahan (tanpa mengubah tampilan):
1. `render()` menulis `#coords`, `#count`, `#stamp-name` hanya bila teksnya berubah (simpan teks terakhir).
   `updateHandle()` menyimpan lebar dan tinggi gagang setelah tampil atau berubah ukuran (bukan membaca
   `offsetWidth`/`offsetHeight` tiap bingkai); kunci `handleKey` yang ada tetap dipakai.
2. Lapisan diam disimpan: kisi, lantai, dan semua stempel yang bukan bagian tokoh hidup digambar ke satu kanvas
   luar layar (`OffscreenCanvas` bila ada, kalau tidak `document.createElement('canvas')`), dengan kunci
   `state.stamps` (identitas), `camera`, `night`, `grid`, ukuran, `pattern` animasi (stempel `pattern === 4` kilau
   tetap digambar per bingkai, bukan dari cache). Bingkai tokoh hidup = `drawImage(cache)` + tokoh + efek.
3. `devicePixelRatio` dibatasi 2 untuk kanvas utama (`Math.min(devicePixelRatio, 2)`). HP dengan DPR 3 tetap tajam
   cukup; kanvas U3 di DPR 3 sekarang 3444 x 1734 px per bingkai.
4. CSS material statis: 0 animasi berulang di CSS. Satu-satunya denyut (panduan) ada di kanvas dan hanya selama
   panduan tampil.
5. Interval 60 ms untuk kedip wajah (`setInterval`, `bengkel-balok.js:731`) tetap, tetapi berhenti bila tidak ada
   wajah (sekarang tetap berjalan dan memfilter stempel tiap 60 ms).

Hukum N20, N21, N22.

## 9. Gerak

Hanya `transform` dan `opacity` di CSS; di kanvas hanya posisi, skala dan alpha. `box-shadow` dan `filter` tidak
dianimasikan berulang.

| Apa | Kapan | Properti | Durasi | Kurva | Ulang | Gerak dikurangi |
|---|---|---|---|---|---|---|
| Tombol tertekan | `:active` | transform 3 px, box-shadow bibir | 90 ms masuk, 140 ms keluar | `--gc-ease` | sekali per tekan | sama (umpan balik wajib) |
| Cahaya terpilih masuk/keluar | ganti `aria-pressed` | opacity `::after` cahaya | 180 ms | `--gc-ease` | sekali | langsung |
| Pemberitahuan masuk | `notice()` | opacity + translateY 8 px (ada) | 160 ms | `cubic-bezier(.23,1,.32,1)` | sekali | opacity saja |
| Lembar dialog | buka/tutup | opacity + translateY 12 px (ada untuk Wajah, diperluas ke Katalog dan Karya) | 150 ms | sama | sekali | opacity 80 ms |
| Panduan (kanvas) | pertama dibuka | jari turun 6 px, alpha bayangan .45 -> .8 | 1600 ms | ease-in-out | sampai balok pertama | diam |
| Balok muncul (ada) | menaruh | skala .6 -> 1 | 160 ms | `ease` kubik | sekali | langsung |
| Jatuh (baru) | Jatuhkan | translate, `k*k` | 220 ms x sqrt(baris), <= 600 ms | percepatan | sekali | langsung |
| Pampat mendarat (baru) | akhir jatuh | skala 1,06 x 0,9 -> 1 | 120 ms | `ease` | sekali | tidak ada |
| Debu (baru) | akhir jatuh | posisi, alpha | 260 ms | `ease` | sekali | tidak ada |
| Kilau karya tersimpan | Simpan | opacity `::after` | 400 ms | `--gc-ease` | sekali | tidak ada |
| Medali, percikan, angka menara, tokoh hidup (ada) | seperti sekarang | seperti sekarang | seperti sekarang | seperti sekarang | seperti sekarang | seperti sekarang (sudah ada) |

Batas: paling banyak 1 loop kanvas berjalan (loop `live()` yang ada, 30 bingkai per detik) dan hanya bila ada tokoh,
balok kilau, atau panduan. 0 animasi CSS berulang di halaman diam (`document.getAnimations()` kosong saat tidak ada
pemberitahuan dan dialog).

## 10. Anggaran performa

Target perangkat: tablet Android murah (4 inti Cortex-A53, GPU Mali kelas bawah). `adb devices` kosong (README PRD),
jadi wakilnya Chrome tanpa kepala dengan CPU diperlambat 4x, ditambah angka struktural.

| Ukuran | Sekarang (2.7) | Batas |
|---|---|---|
| Waktu tugas utas utama, adegan 39 kotak + 1 tokoh, diam 4 dtk, CPU normal | 314 ms/dtk | <= 120 ms/dtk |
| Sama, CPU 4x | 711 ms/dtk | <= 350 ms/dtk |
| Layout dalam 4 dtk diam dengan tokoh | 120-156 | <= 2 |
| Hitung gaya dalam 4 dtk diam dengan tokoh | 120-160 | <= 8 |
| Waktu tugas, kertas kosong tanpa panduan, CPU normal | 37 ms/dtk | <= 40 ms/dtk |
| Waktu tugas, panduan tampil, CPU 4x | belum ada | <= 200 ms/dtk |
| Jatuhkan 13 balok 1 baris, CPU 4x: p95 jarak bingkai / terpanjang | 33 / 67 ms (1 kali jalan) | <= 34 / <= 50 ms (median 3 jalan) |
| Animasi CSS berjalan di halaman diam | 0 | 0 |
| `mix-blend-mode`, `backdrop-filter`, `filter` di kontrol | 0 | 0 |
| Lapisan `background` per elemen / entri `box-shadow` per elemen | 1 / 1 | <= 4 / <= 4 |
| Elemen DOM halaman | 223 | <= 240 (sumur stempel, kartu karya, medali lencana di dialog tertutup) |
| Berkas baru yang diunduh | 0 | 1 (`dunia-material.css`, dipakai bersama Duel Kartu); 0 gambar |
| Backing store kanvas utama U3 di DPR 3 | 3444 x 1734 | <= 2296 x 1156 (DPR dibatasi 2) |

Cara mengukur (gate N20-N22): server statis di port bebas, satu browser, kunci browser bersama; adegan dibangun dengan
ketukan sentuh nyata; CDP `Performance.getMetrics` selisih 4 dtk; `Emulation.setCPUThrottlingRate` 1 dan 4; tiga
kali, median; kode lama diukur di menit yang sama dari worktree terpisah (A/B), karena satu angka lepas tidak cukup.

## 11. Hukum

Gate baru: `tools/qa-prd88-bengkel-material.mjs` (puppeteer, ketukan sentuh nyata untuk kertas, mouse ditahan untuk
keadaan tertekan karena sentuhan CDP yang ditahan tidak memicu `:active` di Chrome tanpa kepala, ukuran U1-U3 + 800x1280
+ 1000x656, `QA_BASE`, satu baris PASS/FAIL per hukum, gaya `qa-prd86`). Bagian statis: `--static` (tanpa browser).
Dijalankan dari `tools/ci-verify.sh` di samping gate Bengkel yang ada dan dari `tools/run-gates.mjs`. Rekaman kotak
tata letak v65.98: `tools/qa-prd88-layout-baseline.json`.

Setiap hukum harus merah dulu: di kode v65.98, atau (bila v65.98 sudah memenuhinya) pada mutasi sengaja yang ditulis
di kolom terakhir.

| Hukum | Klaim | Perintah / bukti | Merah dulu |
|---|---|---|---|
| N1 | 44 token PRD-87 di 5.2 dan 32 token `--bb-*` di 5.4 terdefinisi (nilai terhitung tidak kosong) pada `document.documentElement` halaman Bengkel, siang dan malam; `dunia-material.css` dimuat sekali sebelum `bengkel-balok.css`; 0 hex lepas di `bengkel-balok.css` di luar blok alias; warna kertas kanvas pada piksel (5, 5) dari tepi dalam bingkai sama dengan `--bb-paper` (+-2 per kanal) | `node tools/qa-prd88-bengkel-material.mjs --static` + probe `getPropertyValue` + sampel piksel | v65.98: berkas tidak ada, 0 dari 76 token |
| N2 | Tidak ada violet: untuk semua `h` 0-100 dan `b` -50..50, `color(h, b)` tidak di hue 235-300 dengan saturasi >= 25 %; tidak ada warna terhitung, stop gradien, atau box-shadow violet di halaman (pemindai pita hue `qa-prd74-shell-palette.mjs`); `POTS` tidak punya hue 66-83; penggeser "Warna" pada setiap nilai menghasilkan `hue` di luar 66-83 | evaluasi `color` lewat test seam `BengkelView.color` + pemindai | v65.98: pot Ungu `#941EF6` (273 derajat); `color(76, 0)` violet |
| N3 | Tidak ada hijau neon: `color(h, b)` untuk semua pasangan dan semua warna terhitung tidak di hue 75-165 dengan saturasi >= 70 % dan L >= 55 % | sama | v65.98: `color(30, 2)` = hsl(108, 92 %, 55,4 %) |
| N4 | Tidak ada garis putih: tidak ada `box-shadow` spread, `border`, atau `outline` (kecuali `:focus-visible`) dengan warna L >= 90 %, saturasi <= 20 %, alpha >= 0,5 pada elemen terlihat; pada kanvas, cincin efek dan medali tidak memakai warna L >= 90 % saturasi <= 20 % (pindai `drawFx`, `drawMedal` lewat `getImageData` di tepi cincin) ; `node tools/qa-white-outline.mjs` tetap lulus | probe + gate yang ada | Mutasi: tanam `.pots button { box-shadow: 0 0 0 3px #fff }`, gate harus gagal |
| N5 | Tidak ada hover lift: `grep -c ':hover'` = 0 di `bengkel-balok.css` dan `dunia-material.css`; mouse di atas setiap tombol tidak mengubah `transform` atau `box-shadow` | grep + probe | Mutasi: tanam `button:hover { transform: translateY(-2px) }`, gate harus gagal |
| N6 | Tertekan jelas: mouse ditahan di setiap tombol rel, header, baki, pot, rak, panah, dialog: kotak turun >= 3 px (dari `transform`) dan bibir bawah berkurang >= 2 px; dilepas, kembali dalam <= 200 ms | probe `page.mouse.down` | v65.98: turun 2 px (`translateY(2px)`), gagal batas 3 px |
| N7 | Target sentuh >= 48 px untuk semua kontrol terlihat di 5 ukuran dan di 3 dialog terbuka; kotak kisi awal >= 40 px di U1 dan U2 | probe + `render_game_to_text().camera.zoom` | v65.98: zoom awal U1 30, U2 36 |
| N8 | Kontras teks >= 4,5 dari piksel render (metode `qa-game-a11y`: screenshot kedua dengan teks transparan) untuk semua teks di header, rel, papan baca, pemberitahuan, baki, rak, dialog, siang dan malam; objek grafis (pot terhadap rak pot, ikon) >= 3 | fungsi kontras `qa-game-a11y` | Mutasi: label rel krem di `--bb-wood-hi` (3,67), gate harus gagal |
| N9 | Tidak ada ruang mati: setiap rel, ruang di bawah tombol terakhir <= 16 px atau <= 5 % tinggi rel; setiap baris baki, kontrol + wadah berbingkai menutup >= 92 % lebar dalam baki; luas gambar stempel rak >= 30 % luas tombolnya; 25 dari 25 kartu map katalog punya kanvas | probe | v65.98: rel kanan U1 132 px, rel kiri U2 118 px, rel kanan U3 223 px; celah baki U3 294 px; gambar rak U3 15 %; katalog 1 dari 25 |
| N10 | Tata letak tetap: kotak `header`, `.rail` x 2, `#world`, `.readout`, `.tray`, `.shelf`, `#shelf-items` di 5 ukuran dalam +-6 px dari rekaman v65.98; `.dpad` dan `#pots` dalam +-10 px (pengecualian tertulis 7.7, 7.8); urutan tombol di DOM sama; `qa-prd84` P6 tetap hijau | probe vs `tools/qa-prd88-layout-baseline.json` | Mutasi: `#world` digeser 20 px, gate harus gagal |
| N11 | Lapisan ada: header, rel, bingkai kertas, papan baca, rak pot, rak, panel dialog masing-masing punya >= 2 lapisan `background-image` (tekstur atau gradien + bevel `border-box`) dan >= 1 `box-shadow` inset; setiap elemen <= 4 lapisan background, <= 4 box-shadow; kontras luminans serat kayu dalam sampel 64x64 header <= 0,12; bingkai kertas `pointer-events: none` dan ketukan di sel tepi (kolom pertama yang terlihat) tetap menaruh balok | probe computed style + sampel piksel + ketukan | v65.98: header 0 `background-image` |
| N12 | Panduan pertama: anak baru, slot kosong -> `guide: 1`, pemberitahuan "Ketuk kertas untuk menaruh balok" tetap ada setelah 4 dtk, piksel bayangan stempel di sel (0, 2) berbeda dari kertas; ketukan pertama di mana pun -> `guide: 0`, kunci `bengkel-balok-guided` tersimpan per avatar; muat ulang -> `guide: 0`; anak kedua (avatar lain) -> `guide: 1`; gerak dikurangi -> dua screenshot berjarak 800 ms identik di area panduan | probe + `render_game_to_text` | v65.98: tidak ada bidang `guide`, pemberitahuan kosong saat dibuka |
| N13 | Petunjuk alat: memilih Hapus pertama kali menampilkan "Ketuk balok untuk menghapusnya"; memilih lagi tidak; 7 alat di 8.3 masing-masing tepat sekali per anak; tersimpan lintas muat ulang | probe | v65.98: memilih Hapus tidak menampilkan apa pun |
| N14 | Umpan balik: setiap kontrol di tabel 8.2, diketuk dengan suara nyala, memulai tepat jumlah sumber suara yang tertulis (hitung panggilan `start` pada `AudioScheduledSourceNode` lewat pembungkus prototipe), dan mengubah keadaan yang terbaca di DOM atau `render_game_to_text` dalam <= 100 ms; suara mati -> 0 sumber suara | probe | v65.98: memilih alat 0 sumber, pot 0, Besar 0, panah 0 |
| N15 | Jatuhkan: adegan dengan satu balok melayang 1 baris dan satu 4 baris: balok 1 baris mendarat lebih dulu (`landings` 1 sebelum 2); jatuh terpanjang <= 600 ms + 120 ms pampat; `squash` > 0 pada bingkai setelah mendarat; 2 `tock` terdengar (pembungkus audio) pada waktu yang berbeda >= 80 ms; gerak dikurangi: langsung, `squash` 0, 1 `tock`; semua hukum `qa-prd86` dan G1 `test-bengkel-core` tetap hijau | probe + gate yang ada | v65.98: kedua balok selesai di 420 ms yang sama, tidak ada `landings`/`squash`, 1 `tock` |
| N16 | Karya: lembar Karya tanpa `<select>`; 3 kartu; kartu karya berisi balok punya piksel bukan-kertas > 0 di kanvasnya, kartu kosong bertuliskan "Karya baru"; membuka karya 2 lalu karya 1 mengembalikan stempel karya 1 identik byte (`JSON.stringify`); kartu yang sedang dibuka bercahaya emas; baris lencana menampilkan 10 medali dan angka yang sama dengan `earned().length` | probe | v65.98: dialog punya `<select id="slot">`, 0 kanvas |
| N17 | Unduhan utuh: karya dengan satu balok digeser ke luar layar (panah 20 kali) -> PNG yang diunduh (ditangkap lewat `URL.createObjectURL`) berukuran >= batas sel x zoom dan piksel di posisi balok itu bukan warna kertas | probe | v65.98: PNG seukuran kertas, balok di luar layar tidak ada |
| N18 | Pemberitahuan tidak menutupi bangunan: setelah membangun 5 kotak di lantai dan memicu lencana, kotak `#notice` tidak berpotongan dengan kotak layar semua sel balok, di 5 ukuran | probe (kotak sel dihitung dari `stamps` + `camera`) | v65.98 U2: `#notice` [118,324,340,56] memotong sel baris 2 |
| N19 | Rak: stempel terpilih ditandai bingkai emas dan cahaya, `transform` `none`; >= 3 stempel utuh di layar (P6 tetap) | probe | v65.98: terpilih `translateY(-5px)` |
| N20 | Performa diam: adegan 39 kotak + 1 tokoh, CPU 4x, waktu tugas <= 350 ms/dtk; CPU normal <= 120 ms/dtk; layout <= 2 dan hitung gaya <= 8 dalam 4 dtk; median 3 jalan; tidak lebih buruk dari kode lama di menit yang sama | CDP `Performance.getMetrics` | v65.98: 711 dan 314 ms/dtk, 120-156 layout |
| N21 | Performa jatuh: 13 balok jatuh 1 baris, CPU 4x, p95 jarak bingkai <= 34 ms, terpanjang <= 50 ms (median 3); kanvas utama `width <= 2 x lebar CSS` | rAF + CDP | v65.98: terpanjang 67 ms (1 jalan; dikunci setelah median 3 di 88a); di DPR 3 lebar kanvas 3 x |
| N22 | Halaman diam ringan: 0 animasi CSS berjalan (`document.getAnimations()`) saat tidak ada pemberitahuan atau dialog; 0 elemen dengan `mix-blend-mode`, `backdrop-filter`, atau `filter` di luar dialog | probe | Mutasi: tanam `.rail { animation: x 2s infinite }`, gate harus gagal |
| N23 | Gerak dikurangi: dengan `prefers-reduced-motion: reduce`, 0 animasi berulang, panduan diam, jatuh langsung tanpa pampat dan debu, dialog tanpa geser; tekan tombol tetap 3 px | probe | Mutasi: hapus blok reduced-motion baru, gate harus gagal |
| N24 | Luring: 0 permintaan ke luar origin selama sesi gate; `games/data/dunia-material.css` (dengan token cache yang sama) ada di daftar halaman `games/bengkel-balok.html` di `games/data/offline-manifest.json`; `git diff --stat` 0 berkas gambar baru; `games/data/bengkel-balok-core.js` git diff kosong | log CDP + `grep` manifes + `git diff` | v65.98 sesudah berkas 87a ada: Bengkel tidak memuatnya dan manifes tidak mendaftarnya; mutasi: tanam `url(https://...)` di `--bb-wood-grain`, gate harus gagal |
| N25 | Malam: dengan Malam nyala, tidak ada permukaan dongker (luas >= 600 px persegi, L <= 25 %, hue 200-250, saturasi >= 25 %); N8 diulang di mode malam | pemindai PRD-87 M3 + N8 | Mutasi: `--bb-well` malam = `#1B2A3D`, gate harus gagal |
| N26 | Mata: screenshot 3 ukuran x 8 keadaan (pertama dibuka, panduan, bangunan + lencana, alat Hapus aktif, Jatuhkan di tengah jatuh, Katalog, Karya, Wajah) + siang/malam di U1, semuanya dilihat sendiri, temuan dicatat di bagian Hasil | `QA_SHOTS=<dir> node tools/qa-prd88-bengkel-material.mjs` | tidak berlaku (bukti visual) |

Regresi yang wajib tetap lulus: `node tools/test-bengkel-core.mjs`, `qa-prd62-bengkel.mjs`, `qa-bengkel-reward.mjs`,
`qa-prd82-bengkel-wajah.mjs`, `qa-prd84-bengkel-polish.mjs` (12/12), `qa-prd85-bengkel-selesai.mjs` (7/7),
`qa-prd86-bengkel-jatuh.mjs` (20/20), `qa-game-a11y.mjs` (ratchet tidak naik), `qa-white-outline.mjs`, `qa-no-emoji`,
`bash tools/ci-verify.sh`. Gate Duel Kartu `qa-prd87-material.mjs` M1 juga dijalankan setelah 88a karena 88a menyentuh
`dunia-material.css`.

Test seam baru (satu baris di akhir `bengkel-balok.js`): `globalThis.BengkelView = { color, paint }` untuk N2/N3 dan
N1. Tidak mengubah perilaku.

## 12. Rilis bertahap

Satu fase = satu rilis = satu token bump. Fase berikutnya tidak dimulai sebelum fase sekarang live dan dicek di
github.io dan Vercel. Setiap fase: hukumnya merah di kode lama (atau pada mutasi), hijau di kode baru; screenshot U1-U3
dilihat. 88a menunggu fase 87a (berkas token) sudah ada di `main`.

| Fase | Isi | Hukum yang dibuktikan | Kira-kira ukuran |
|---|---|---|---|
| 88a Fondasi | muat `dunia-material.css`; blok `--bb-*`; selector token `:root` (5.1); alias lama jadi `var()`; `paint()` membaca token untuk kanvas; `color()` baru, pot Cokelat, penggeser tanpa violet; test seam; gate dengan N1-N5, N22, N24, rekaman N10; manifes luring | N1, N2, N3, N4, N5, N10 (rekam), N22, N24, N25 | CSS ~40, JS ~30, data 1 baris |
| 88b Performa | tulis DOM hanya bila berubah; cache lapisan diam; DPR <= 2; interval kedip berhenti tanpa wajah; ukur A/B median 3 | N20, N21 | JS ~50 |
| 88c Bingkai | header, rel dengan kelompok dan alur, sumur stempel aktif, bingkai kertas, papan baca, pemberitahuan dan penempatannya, tombol umum dengan tekan 3 px | N6, N8, N9 (rel), N10, N11, N18 | CSS ~110, JS ~30, HTML 8 kelas + 1 tombol |
| 88d Baki | pot (material, rak pot, ukuran U3), panah, tombol baki, Corak dengan contoh, rak stempel dan gambar yang mengikuti tombol | N6, N7 (target), N9 (baki, rak), N19 | CSS ~80, JS ~15 |
| 88e Dialog dan karya | material dialog, katalog bergambar, lembar Karya (kartu, Simpan, baris lencana), unduh utuh | N9 (katalog), N16, N17 | CSS ~60, JS ~80, HTML dialog Karya |
| 88f Panduan dan umpan balik | panduan pertama, petunjuk alat, bunyi per kontrol, kotak kisi awal 40 px, kembali ke Cap setelah Ambil, Hapus semua berbunyi | N7 (zoom), N12, N13, N14, N23 | JS ~90 |
| 88g Jatuh | waktu jatuh per jarak, pampat, debu, tock per pendaratan, bidang `landings`/`squash` | N15, N21 ulang, N23 | JS ~40 |

Performa (88b) sengaja sebelum material (88c-88e): material dan panduan diukur terhadap batas yang sudah tercapai,
bukan terhadap angka lama yang sudah buruk. Setelah 88g: N1-N26 hijau, bagian Hasil ditambahkan ke PRD ini, status
README diperbarui.

## 13. Risiko

| Risiko | Akibat | Penanganan |
|---|---|---|
| Fase 87a belum selesai atau namanya berubah | 88a tertahan | 88a hanya mulai setelah berkas ada di `main`; N1 membaca nama dari berkas; bila 87a terlambat, 88b (performa) bisa dikerjakan dulu karena tidak butuh token |
| Selector token PRD-87 terbatas ke `#gc-root` | token tidak ada di Bengkel | 5.1 butir 3: perluasan selector satu baris di 88a, `qa-prd87` M1 dijalankan ulang |
| Anak yang suka ungu kehilangan warnanya | keluhan | aturan pemilik menang; Merah muda tetap ada; karya lama ungu tetap terlihat (biru/magenta), tidak hilang; keputusan di 15, K1 |
| Bingkai kertas menutupi balok di tepi | balok di tepi sulit dilihat | bingkai <= 6 px dan ketukan tembus (`pointer-events: none`); N11 menguji ketukan di sel tepi |
| Rel berkelompok mengubah jarak tombol | jari anak yang hafal posisi meleset | urutan dan kolom tetap; hanya jarak antar kelompok; N10 |
| Kayu dan logam terasa berat di layar kecil | pemilik menolak | contoh satu layar (U1) dilihat pemilik sebelum 88c (FigCraft atau HTML statis); selera pemilik menang |
| Cache lapisan diam basi | balok tidak muncul atau muncul dua kali | kunci cache memakai identitas `state.stamps` (selalu objek baru setelah edit, `core.edit`), kamera, malam, kisi, ukuran; gate PRD-62 sampai PRD-86 menangkap balok yang hilang |
| Bunyi per ketukan terlalu ramai | anak atau orang tua terganggu | satu bunyi pendek per ketukan, volume <= 0,075 nada, tombol suara tetap; pemilik bisa minta dikurangi |
| Panduan dianggap mengganggu oleh anak yang sudah bisa | jengkel | hanya sampai balok pertama, sekali per anak |
| Headless bukan tablet | angka performa salah arah | angka struktural (layout, gaya, animasi) tidak bergantung mesin; A/B menit yang sama; tablet diukur saat `adb` tersambung |
| Sesi lain memakai headless bersamaan | angka frame palsu | kunci browser; median 3 |
| Gate PRD-86 bergantung pada zoom awal | G2 gagal setelah zoom 40 | kolom -1..2 tetap di dalam kertas U1 (4 x 40 = 160 < 266); dijalankan di 88f |

## 14. Batas jujur

- Performa diukur di Chrome tanpa kepala dengan compositing perangkat lunak dan CPU 4x. Itu wakil, bukan tablet.
- Angka jatuh di 2.7 satu kali jalan. Batas N21 dikunci setelah median 3 jalan di 88a; bila angka median v65.98 sudah
  di bawah batas, hukum N21 dijadikan "tidak lebih buruk dari v65.98" dan merahnya lewat mutasi (tambah 30 ms kerja per
  bingkai saat jatuh).
- Keadaan tertekan diuji dengan mouse yang ditahan. Sentuhan CDP yang ditahan tidak memicu `:active` di Chrome tanpa
  kepala (diukur: `transform` tetap `none`). Di HP sungguhan `:active` pada sentuh bergantung pada peramban.
- Kontras di 5.3 dihitung dari nilai token. Serat kayu dan gradien menggeser warna di bawah teks; N8 memakai piksel
  render dan angkanya bisa berbeda.
- Anak 4-5 tahun mungkin belum bisa membaca petunjuk alat. Panduan pertama (gambar jari dan bayangan) tidak butuh
  membaca; petunjuk alat butuh. Suara bicara di luar lingkup (PRD-55).
- "Kayu" dan "logam" dibuat dari gradien CSS. Hasilnya lebih sederhana dari ilustrasi kayu sungguhan.
- Satu ukuran 30 px kotak kisi diganti 40 px di HP. Itu mengurangi luas bangunan yang terlihat sekaligus; anak bisa
  memperkecil dengan tombol Kecil.
- Karya lama dengan hue 66-83 berubah warna (biru atau magenta). Datanya tidak berubah; bila aturan violet suatu saat
  dicabut, warnanya kembali.
- `notice()` menghindari bangunan dengan kotak batas, bukan bentuk sebenarnya. Bangunan yang memenuhi seluruh kertas
  tetap bisa tertutup sebagian (kasus ketiga di 7.5).

## 15. Keputusan pemilik

| # | Pertanyaan | Bawaan bila tidak dijawab |
|---|---|---|
| K1 | Pot Ungu diganti Cokelat (8.9)? Pilihan lain: Hitam arang, Putih krem, atau Abu batu. | Cokelat |
| K2 | Tombol Simpan membuka lembar "Karya" dengan gambar tiga karya (8.5), menggantikan dialog dengan daftar pilihan. Setuju? | ya |
| K3 | Toska (`#1EF6F4`) bukan violet dan bukan hijau, tetapi sangat terang. Tetap, atau diturunkan ke saturasi 70 % (`#20B1B6`)? | tetap |
| K4 | Nama stempel seperti "Satuan tembaga", "Cincin kosong", "Lencana" sulit untuk anak. Diganti nama yang lebih sederhana di PRD terpisah? | tidak di PRD ini |
| K5 | Bunyi pendek untuk setiap tombol (8.2). Setuju, atau hanya untuk kertas, pot, dan rak? | setiap tombol |

**Diputuskan 2026-12-13.** Pemilik: "Kamu tentukan yg terbaik."
- K1: Cokelat.
- K2: ya, lembar Karya.
- K3: Toska diturunkan sedikit ke `#20B1B6`, supaya tidak menyilaukan di samping cat lain.
- K4: nama stempel tidak diubah di PRD ini.
- K5: bunyi untuk setiap tombol.

## 16. Berkas

Diubah:
- `games/data/dunia-material.css` (dibuat oleh 87a): blok `--bb-*` (5.4); selector token `:root` (5.1); `--gc-ease`
  dipindah ke sini.
- `games/bengkel-balok.html`: `<link>` ke `dunia-material.css`; kelas `rail-group-start` pada 7 tombol; tombol
  `#active-well`; isi `#save-dialog` menjadi lembar Karya (kartu, Simpan, Unduh gambar, baris lencana), `<select>`
  dihapus; token cache.
- `games/bengkel-balok.css`: alias lama jadi `var()`; semua aturan komponen bagian 7; blok gerak dikurangi baru;
  hapus aturan yang digantikan (`outline` pot terpilih, `translateY(-5px)` rak, `opacity .5` tombol mati, garis tinta
  rel dan bench).
- `games/bengkel-balok.js`: `paint()`, `color()` baru, `POTS` dengan Cokelat dan kecerahan, penggeser tanpa violet,
  tulis DOM hanya bila berubah, cache lapisan diam, DPR <= 2, interval kedip berhenti tanpa wajah, penempatan
  `notice()`, panduan pertama, petunjuk alat, bunyi kontrol, zoom awal 40, kembali ke Cap setelah Ambil, lembar Karya
  (`openSlot`, kartu, baris lencana), `exportPNG` utuh, jatuh per jarak, pampat, debu, `landings`/`squash`,
  test seam `BengkelView`.
- `games/data/offline-manifest.json`: `dunia-material.css` di daftar halaman Bengkel.
- `tools/ci-verify.sh`, `tools/run-gates.mjs`: sambungan gate baru.
- `docs/prd/README.md`: baris PRD-88 dan status per fase.

Baru:
- `tools/qa-prd88-bengkel-material.mjs`: gate N1-N26.
- `tools/qa-prd88-layout-baseline.json`: rekaman kotak tata letak v65.98 untuk N10.

Tidak berubah (dibuktikan dengan `git diff` kosong): `games/data/bengkel-balok-core.js`,
`games/assets/bengkel-balok/manifest.json`, `games/data/save-engine.js`, `games/data/dunia-sakuga.js`,
`games/vendor/sakuga/core.js`, semua berkas gambar.

Dipakai ulang: `drawStamps`, `thumbnail`, `tone`, `tock`, `addFx`, `kick`, `live`, `notice`, `say`, `award`,
`earned`, `celebrate`, `core.settle`, `core.restore`, `core.serialise`, `avatarScopedGet/Set`, `DuniaEmit`,
`DuniaPageMute`, `dunia-sakuga.js`, token PRD-87, pemindai pita hue `qa-prd74-shell-palette.mjs`, metode kontras
`qa-game-a11y.mjs`, `qa-white-outline.mjs`, pola gate `qa-prd86-bengkel-jatuh.mjs`.

## 17. Permintaan pemilik 2026-12-14 (dirilis lebih dulu sebagai fase 88-0)

Pemilik: "Yang balok game sudah? Kok kayak nggak berubah. Wajahnya improved more agar ada karakter yang bervariasi. Dan
saat kotak tidak simetri tangannya tidak menempel di balok. Dan buat beberapa pilihan itu dalam modal yang pop up saat
pilihan. Saat ini kan slide harus klik kanan-kiri lihat opsinya. Sempurnakan PRD-nya."

Jawaban jujur: sampai v65.99d, PRD-88 baru berupa dokumen. Belum ada fase yang dirilis, jadi halaman memang belum
berubah. Tiga permintaan di bawah ini paling terasa oleh anak, sehingga dirilis sebagai fase 88-0 sebelum 88a. 88a-88g
tetap berjalan sesudahnya, dengan urutan di bagian 12.

### 17.1 Tangan dan kaki menempel pada balok

Penyebab (diukur dari kode `drawBody`):
- Bahu digantung di tepi kotak pembatas tokoh (`x0`, `x1`), dan kaki di tengah kotak pembatas.
- Pada bentuk L, T, atau tangga, baris lengan tidak punya sel di tepi itu, jadi tangan melayang di udara. Kaki pun bisa
  berdiri di bawah ruang kosong.

Aturan baru:
- Bahu menempel di sel paling kiri dan paling kanan yang benar-benar ada di baris lengan. Kalau baris itu kosong,
  dipakai baris terdekat yang berisi sel.
- Kaki berdiri di tengah rentang sel baris paling bawah.
- Jarak kaki dibatasi oleh lebar baris itu, bukan oleh lebar kotak pembatas.

### 17.2 Wajah lebih beragam

Wajah tetap digambar sendiri dari bagian-bagian vektor (PRD-82), tanpa gambar unduhan.

Pilihan yang ditambahkan:

| Bagian | Sekarang | Tambahan |
|---|---|---|
| Mata | 6 | Hati, Berbinar, Titik, Tegas (10 total) |
| Mulut | 6 | Gigi kelinci, Tertawa, Cemberut, Kumis, Siul (11 total) |
| Alis | 5 | Tebal (6 total) |
| Hiasan kepala | 7 | Rambut jabrik, Kupluk, Helm proyek, Antena (11 total) |
| Pipi (bagian baru) | selalu merona | Merona (bawaan, sama dengan wajah lama), Tanpa, Bintik, Hidung bulat, Plester (5) |

- Hasilnya 10 x 11 x 6 x 11 x 5 = 36.300 racikan, naik dari 1.260.
- Wajah siap pakai naik dari 24 menjadi 36. Dua belas tokoh baru memakai bagian baru, misalnya Tukang (Helm proyek), Robot
  (Antena, mata Titik), Kakek (Kumis), Jagoan (mata Tegas), Kelinci (Gigi kelinci), Penyayang (mata Hati), dan Sedih
  (Cemberut).
- Tidak ada hiasan yang menandai anak perempuan (aturan hijab: tanpa rambut panjang dan tanpa pita).
- Wajah tersimpan tanpa bagian `cheek` tetap digambar Merona, sama seperti sebelumnya.

### 17.3 Pilihan dalam modal, bukan geser kiri-kanan

Rak stempel saat ini menampilkan 5 stempel dan tombol sebelum/berikutnya, sehingga anak harus mengetuk berkali-kali untuk
melihat pilihan lain.

Aturan baru:
- Tombol sebelum dan berikutnya diganti satu tombol "Semua" (ikon kisi, minimal 48 px).
- Tombol "Semua" membuka modal "Pilih stempel" yang menampilkan semua stempel di rak dalam kisi bergambar sekaligus.
- Mengetuk satu stempel memilihnya, menutup modal, dan membuat rak menampilkan stempel itu.
- Tombol "Corak: polos" tidak lagi berputar di setiap ketukan. Tombol ini membuka modal "Pilih corak" berisi contoh
  setiap corak yang digambar dengan warna balok saat ini.
- Kedua modal memakai `<dialog>` seperti Katalog: tombol tutup, Escape menutup, dan fokus kembali ke tombol pembuka.

### 17.4 Hukum fase 88-0 (gate `tools/qa-prd88-bengkel-material.mjs`)

| Hukum | Klaim | Merah dulu |
|---|---|---|
| N27 | Pada tokoh berbentuk L, T, dan tangga, kedua pangkal lengan dan kedua kaki berada di dalam atau di tepi sel tokoh: ditaruh lewat `render_game_to_text`, posisi pangkal dari test seam `BengkelView.limbs()`, dan jarak ke sel terdekat paling besar 0,1 sel | v65.99d: bentuk L, pangkal lengan kanan 1 sel di luar |
| N28 | Wajah beragam: 36 wajah siap pakai dengan 36 nama berbeda; setiap pilihan di tabel 17.2 muncul di Racik; gambar mini setiap pilihan berbeda satu sama lain (hash piksel); wajah tersimpan lama tanpa `cheek` menggambar piksel yang sama seperti v65.99d | v65.99d: 24 wajah, 0 pilihan Pipi |
| N29 | Modal pilihan: tidak ada tombol `#prev`/`#next`; tombol Semua membuka `dialog[open]` berisi semua stempel rak (83) dalam satu kisi yang hanya digulir ke bawah: tidak ada geser ke samping, dan semua kotak tombol berada di dalam lebar dialog; mengetuk stempel ke-n memilihnya dan menutup dialog; Corak membuka dialog berisi semua corak; Escape menutup; semua target >= 48 px di 5 ukuran | v65.99d: `#prev` ada, Corak berputar |

Regresi yang wajib tetap lulus: qa-prd62, qa-prd82, qa-prd84, qa-prd85, qa-prd86, qa-bengkel-reward, test-bengkel-core.

### 17.5 Hasil fase 88-0 (v65.99-20261214a)

| Hukum | v65.98 (8476) | v65.99-20261214a | Bukti tambahan |
|---|---|---|---|
| N27 | FAIL (seam `BengkelView.limbs` belum ada) | PASS: jarak terbesar ke sel L 0,00, T 0,00, tangga 0,00 | Mutasi `rowSpan` kembali ke kotak pembatas: FAIL, bentuk L bahu kanan di x 2, 0,90 sel dari badan |
| N28 | FAIL (24 wajah) | PASS: 36 wajah; Mata 10, Mulut 11, Alis 6, Hiasan 11, Pipi 5, semua gambar berbeda | Hash gambar 24 wajah lama `e7099e561d` sama persis di v65.98 dan rilis ini |
| N29 | FAIL (`#prev` ada) | PASS di 390x844, 844x390, 800x1280, 1280x800, 1000x657: 83 stempel, tidak ada geser samping, target >= 48 px, Corak 5 pilihan | Screenshot pemilih stempel dan corak di 390 px dilihat |

Gate lama yang mengunci perilaku lama diperbarui ke spesifikasi ini:
- `qa-prd82` K1 sekarang menghitung 36 wajah dan bagian baru.
- `qa-prd62` memilih stempel dan corak lewat pemilih, bukan lewat `#next` dan ketukan Corak berulang.

Regresi: qa-prd62 lulus semua, qa-prd82 19/19, qa-prd84 12/12, qa-prd85 7/7, qa-prd86 20/20, qa-bengkel-reward 2/2, test-bengkel-core lulus.

### 17.6 Warna tambahan di balik tombol + (permintaan pemilik 2026-12-14)

Pemilik: "tambahkan palet warna putih dan hitam, ungu terang dll, kasih tanda + untuk memunculkan beberapa warna lain,
5-7 warna tambahan."

- Rak pot mendapat pot kesembilan bertanda +. Pot itu membuka modal "Warna lain" dengan 7 warna: Putih, Hitam,
  Abu-abu, Ungu terang, Cokelat, Biru muda, Hijau tua.
- Memilih satu warna akan mewarnai balok berikutnya, menutup modal, dan membuat pot + memakai warna itu.
- Putih, hitam, dan abu-abu tidak bisa dibuat dari hue dan kecerahan yang sudah ada, karena saturasinya selalu 92 %.
  Karena itu hue 101 berarti "netral": saturasi 6 %, kecerahan 6-97 %. Tidak ada kolom baru di data simpanan.
  Validasi core menerima hue 0-101. Karya lama tidak berubah.
- Ungu terang dipakai sebagai cat balok atas permintaan pemilik. Larangan violet tetap berlaku untuk permukaan
  antarmuka, bukan untuk warna balok yang dipilih anak.
- Di ponsel, rak pot memakai 5 kolom sehingga 9 pot muat dalam 2 baris, masing-masing minimal 48 px.

| Hukum | Klaim | Merah dulu |
|---|---|---|
| N30 | Pot + (minimal 48 px) membuka dialog berisi 5-7 warna, termasuk Putih, Hitam, dan Ungu terang. Memilih Putih lalu mengetuk kertas menaruh balok yang pikselnya putih (min RGB >= 225, selisih kanal <= 12) dan tetap putih setelah muat ulang. | v65.99e: tidak ada `#pot-more` |

## 18. Gaya balok bernilai, lebih interaktif, efek (permintaan pemilik 2026-12-14; dikerjakan v65.99-20261214j, hasil di 18.9)

### 18.0 Permintaan

Pemilik mengirim empat pesan:
1. "Improve more UIUX-nya, lebih interaktif, lebih bagus dan ada fitur-fitur yang bagus pada game balok."
2. Komentar yang sama untuk game lain (Duel Kartu, Stinky Dirty, kereta, balapan Blippi, Mojo) berlaku juga di sini:
   - partikel, elemen, cahaya, dan detail shader;
   - VFX tombol gaya sakuga (2026-11-17);
   - pipeline visual 8 langkah (2026-12-06).
3. Sebuah riset gaya serial balok angka (warna, gerak, cahaya), dengan pesan "jangan merusak, tidak semua
   diimplementasi, ambil yang bagus-bagus".
4. Lembar 100 wajah serial itu, dengan permintaan untuk dipotong dan dimasukkan sebagai wajah tambahan.

### 18.1 Batas isi (tetap, PRD-62 bagian 0 dan PRD-82 bagian 0)

Lembar 100 wajah itu adalah karakter milik pembuat serialnya. Wajah dari lembar itu tidak dipotong, tidak dijiplak,
dan tidak digambar ulang ke dalam game. Ini juga berlaku untuk ciri yang menandai tokoh serial:
- satu mata besar untuk angka 1;
- satu warna tetap per angka (1 merah, 2 jingga, 3 kuning, dan seterusnya) beserta kode hex komunitasnya;
- aksesori khas per angka, misalnya rambut pelangi untuk 7, kacamata kotak, atau mahkota bergerigi;
- nama tokoh.

Yang boleh diambil adalah prinsip umum mainan balok dan pendidikan matematika. Prinsip seperti ini tidak dimiliki
siapa pun, misalnya: 1 kotak = 1, garis antarunit, cahaya lembut, bayangan lantai, pampat saat mendarat, menghitung
maju, persegi, tangga, dan pasangan genap.

Wajah tambahan tetap dibuat dari bagian vektor sendiri (17.2 sudah menambah 12 tokoh, total 36 wajah).

### 18.2 Analisa riset gaya: yang diambil dan yang tidak

| # | Butir riset | Keputusan | Wujud di Bengkel |
|---|---|---|---|
| G1 | 1 kotak = 1 unit, skala seragam | Ambil (sudah) | Satu sel = satu kotak; tidak berubah |
| G2 | Garis antarunit dalam satu balok panjang supaya bisa dihitung | Ambil | Lekuk tipis di setiap batas sel pada stempel multi-sel (Petak 2-17), dari `--bb-seam`, terlihat siang dan malam |
| G3 | Bevel tumpul dan highlight tepi halus, material semi-doff | Ambil | Sel digambar dengan bevel 4 sisi: atas terang, bawah gelap, sudut membulat 12 % sel. Tanpa kilau kaca |
| G4 | Bayangan lembut di lantai | Ambil | Elips bayangan di bawah setiap kolom yang menyentuh tanah, makin samar bila balok makin tinggi |
| G5 | Latar terang dan bersih, tidak bersaing dengan balok | Ambil (sudah: kertas krem) | Kisi lantai diperhalus; tidak ada dekorasi baru di kertas |
| G6 | Satuan pekat, kelompok sepuluh lebih lembut (nilai tempat) | Ambil sebagai bantuan hitung, bukan sebagai warna tokoh | Papan baca menulis "1 puluhan 3 satuan" untuk tokoh 13 kotak; tidak mengubah warna balok |
| G7 | Satu warna tetap per angka 1-10 dan kelipatan 10 | Tidak | Warna tetap pilihan anak lewat pot |
| G8 | Wajah di blok teratas | Ambil (sudah) | Wajah ditempel di mana pun anak mau; tokoh menoleh ke jari |
| G9 | Lengan situasional, kaki kecil | Ambil (sudah, 17.1 menempel) | Tetap |
| G10 | Squash and stretch saat mendarat | Ambil (88g) | Pampat 120 ms setelah jatuh |
| G11 | Snap saat dua bagian bergabung | Ambil | Fitur F3 |
| G12 | Antisipasi sebelum hasil | Ambil | Jeda 120 ms dan tarikan 4 % sebelum gabung, belah, dan perayaan bentuk |
| G13 | Kilau minimal saat bentuk khusus | Ambil | Fitur F2, maksimal 12 partikel |
| G14 | Kamera stabil, zoom lembut ke detail | Ambil | Tengah dan Besar meluncur 240 ms (sudah ada `glide`); tidak ada kamera bergerak sendiri |
| G15 | Menghitung maju | Ambil | Fitur F1 |
| G16 | Subitizing, persegi n x n, persegi panjang baris x kolom, tangga, ganjil dan genap, pelengkap 10, setengah dan dua kali | Ambil | Fitur F2 dan F4 |
| G17 | Bunyi pop, slide, chime selaras gerak | Ambil | Nada per kotak saat menghitung naik satu langkah tangga nada |
| G18 | Koreografi musik | Ambil, ringan | Fitur F5 |
| G19 | Isometrik 3D | Tidak | Kanvas 2D datar tetap; kedalaman hanya dari bevel dan bayangan (aturan performa tablet) |
| G20 | Lingkungan bernama dari serial | Tidak | Tidak ada |

### 18.3 Fitur interaktif baru

| Fitur | Perilaku | Alat / pemicu |
|---|---|---|
| F1 Hitung | Mengetuk tokoh (alat Cap, ketukan tanpa geser di tubuhnya) membuat setiap kotak menyala satu per satu, dari bawah-kiri ke atas-kanan. Angka 1..n muncul di tengah kotak, 160 ms per kotak (90 ms bila n > 20). Nada naik setiap kotak. Tokoh menyebut hasil di papan baca: "13 kotak: 1 puluhan 3 satuan". Mulut tokoh bergerak selama hitungan. | Ketuk tokoh; tidak menaruh balok di atasnya |
| F2 Bentuk ajaib | Setelah setiap perubahan, kelompok balok diperiksa. Persegi n x n (n >= 2), persegi panjang a x b, tangga 1..k (k >= 3), dan pasangan genap. Bentuk baru memicu kilau 8-12 partikel dari sudut bentuk dan label 1,6 detik, misalnya "Persegi 3 x 3 = 9" atau "Tangga 1 + 2 + 3 = 6". Setiap jenis bentuk memberi lencana pertama kali. | Otomatis |
| F3 Gabung dan belah | Alat Menara yang menjatuhkan satu tokoh tepat menempel tokoh lain menggabungkan keduanya. Tampilannya: tarikan 4 %, snap, satu wajah tetap (yang lebih tinggi), dan label "5 + 3 = 8". Alat baru "Belah" (rel kiri) membelah tokoh di garis tengah kolom atau baris. Kedua bagian bergeser 1 sel menjauh, bagian tanpa wajah mendapat wajah siap pakai acak, dan label berbunyi "8 = 4 + 4". | Alat Menara, alat Belah |
| F4 Genap atau ganjil | Ketukan dua kali pada tokoh menata ulang tampilan (bukan data) menjadi pasangan 2 per baris selama 2 detik. Sisa satu kotak bergoyang. Labelnya "Genap" atau "Ganjil, sisa 1". Setelah itu tampilan kembali. | Ketuk dua kali |
| F5 Pesta | Tombol baru Musik di rel kanan. Lagu pendek 8 ketuk (WebAudio, tanpa berkas) dan semua tokoh melompat bergantian per ketuk. Tekan lagi untuk berhenti. Gerak dikurangi: tidak melompat, hanya lagu. | Tombol Musik |
| F6 Tantangan kecil | Kartu tantangan opsional di papan baca, misalnya "Buat persegi 2 x 2", "Buat tangga 3", "Buat 10 dengan dua tokoh". Bentuk yang terdeteksi F2 menyelesaikannya. Tidak ada waktu dan tidak ada gagal. | Tombol bintang yang sudah ada |
| F7 Wajah ikut emosi | Tokoh yang baru dibelah tampak kaget sebentar. Tokoh yang baru digabung tampak senang. Saat dihitung, tokoh berbicara (mulut terbuka-tutup). | Otomatis |

### 18.4 Efek, cahaya, dan partikel (komentar lintas game)

Pipeline 8 langkah (2026-12-06) dijalankan pada kanvas Bengkel, urut, satu langkah satu ukur performa:

1. Blokir bentuk: lapisan kanvas tetap (kertas, bayangan, balok, wajah, efek, UI).
2. Warna dasar: pot tetap, ditambah 17.6.
3. Cahaya kunci: dari kiri atas, 30 derajat. Sisi atas dan kiri sel +10 % L, sisi bawah dan kanan -14 % L.
4. Bayangan dan oklusi: bayangan lantai G4, dan gelap 8 % di sudut dalam tempat dua balok bersentuhan.
5. Tekstur: serat halus 3 % pada muka sel dari satu pola kanvas 64 px yang dicache.
6. Highlight tepi: garis 1 px L +22 % di tepi atas tiap sel (G3).
7. Efek: partikel debu saat mendarat (88g), kilau F2, cincin tekan tombol F8.
8. Polesan akhir: vignette tipis di tepi kertas (opacity 0,06) dan cahaya mode malam dari lampu meja.

F8, VFX tombol (2026-11-17, gaya sakuga):
- Setiap tombol Bengkel mendapat ledakan tekan 220 ms: cincin yang meluas dari titik sentuh dan 4 garis kecepatan
  pendek.
- Efek digambar di satu kanvas lapisan atas, tidak dengan elemen DOM per tombol.
- Efek berjalan dengan transform dan opacity saja, dan dimatikan untuk gerak dikurangi.
- Tanpa warna putih murni (aturan garis putih). Cincin memakai emas `--gc-gold-2`.

Anggaran:
- Semua efek berbagi satu loop rAF yang sudah ada (`live()`), maksimal 30 fps saat diam.
- Partikel maksimal 40 sekaligus.
- Sel yang dibevel dicache per (warna, corak, ukuran zoom) ke kanvas kecil, jadi biaya bevel sekali per warna, bukan
  per bingkai.
- N20/N21 (bagian 11) tetap berlaku: diam <= 350 ms/detik pada CPU 4x.

### 18.5 Hukum (gate `qa-prd88-bengkel-material.mjs`)

| Hukum | Klaim | Merah dulu |
|---|---|---|
| N31 | Lembar wajah serial tidak dipakai: tidak ada berkas gambar baru di `assets/bengkel-balok` atau `games/assets/bengkel-balok` (`git diff --stat` 0 gambar), wajah tetap dari kode vektor | Mutasi: tambah png wajah, gate gagal |
| N32 | Garis antarunit dan bevel: pada Petak 5, piksel di batas antarsel berbeda >= 12 L dari tengah sel; muka atas sel lebih terang dari muka bawah >= 8 L; bayangan lantai ada di bawah balok di tanah dan tidak ada di bawah balok melayang | v65.99f: Petak 5 satu warna rata |
| N33 | Hitung: ketukan tokoh 13 kotak memunculkan angka 1..13 berurutan (seam `BengkelView.counting()`), 13 nada naik (pembungkus audio), papan baca "13 kotak: 1 puluhan 3 satuan", tidak ada balok baru | v65.99f: ketukan menaruh balok |
| N34 | Bentuk ajaib: 4 kotak 2x2 -> label "Persegi 2 x 2 = 4" dan <= 12 partikel; tangga 1+2+3 -> "Tangga 1 + 2 + 3 = 6"; 2x3 -> "Persegi panjang 2 x 3 = 6"; bentuk yang sama tidak dirayakan dua kali berturut-turut | v65.99f: tidak ada label |
| N35 | Gabung dan belah: tokoh 5 dijatuhkan menempel tokoh 3 -> 1 tokoh, 1 wajah, label "5 + 3 = 8"; Belah tokoh 8 -> 2 tokoh 4 dan 4, masing-masing berwajah, label "8 = 4 + 4"; satu urungkan mengembalikan keadaan sebelumnya identik | v65.99f: tidak ada alat Belah |
| N36 | Genap/ganjil dan Pesta: ketuk dua kali tokoh 7 -> "Ganjil, sisa 1", data stamps tidak berubah; Musik -> 8 ketuk, setiap tokoh melompat >= 1 kali; dengan gerak dikurangi tidak ada lompatan | v65.99f: tidak ada |
| N37 | VFX tombol: menekan setiap tombol rel dan tombol Main memberi tepat 1 efek tekan bersama `dunia-sakuga.js` (PRD-46, `DuniaSakuga.stats.press`), 0 elemen DOM baru per tekan; gerak dikurangi -> 0 efek. Diubah saat dikerjakan: Bengkel sudah memuat efek tekan gaya sakuga PRD-46 di semua tombolnya, jadi ledakan kedua dari Bengkel akan menggambar dua efek per tekan | v65.99f: tidak ada |
| N38 | Performa, CPU 4x: adegan 40 balok + 1 tokoh hidup diam <= 350 ms kerja utas utama per detik (N20); saat tokoh dihitung, p95 callback bingkai (JS) <= 24 ms | Mutasi: loop kerja 2e6 di `drawCount` -> p95 96,8 ms, gagal |

### 18.6 Fase

| Fase | Isi | Hukum |
|---|---|---|
| 88-1 Cahaya dan bevel | Pipeline langkah 1-6 di kanvas, cache sel, bayangan lantai, garis antarunit | N31, N32, N38 |
| 88-2 Hitung dan bentuk | F1, F2, F7, lencana bentuk | N33, N34 |
| 88-3 Gabung dan belah | F3, alat Belah, label persamaan | N35 |
| 88-4 Ritme | F4, F5, F6 | N36 |
| 88-5 VFX | F8, langkah pipeline 7-8 | N37, N38 |

Urutan setelah 88-0: 88-1 sampai 88-5, kemudian fase material lama 88a-88g. 88a menunggu berkas token dari
PRD-87 87a. Setiap fase memakai resep rilis yang sama dan screenshot yang dilihat sendiri.

### 18.7 Bagian wajah umum (dirilis v65.99-20261214d)

Dari lembar wajah pemilik hanya diambil benda umum yang tidak menandai tokoh mana pun. Semuanya digambar ulang
sebagai vektor sendiri.

Bagian baru:
- Mata: Kacamata hitam, Besar kecil.
- Alis: Bergelombang.
- Hiasan kepala: Topi tinggi, Topi bundar, Baret, Topi rimba.
- Pipi: Hidung badut.

Tokoh siap pakai baru: Keren, Pesulap, Heran, Pelukis, Badut, Penjelajah. Total sekarang 42 wajah siap pakai.

Jumlah pilihan Racik:

| Bagian | Pilihan |
|---|---|
| Mata | 12 |
| Mulut | 11 |
| Alis | 7 |
| Hiasan kepala | 15 |
| Pipi | 6 |

Bukti: N28 dan qa-prd82 K1 diperbarui dan lulus. Hash gambar 24 wajah lama tetap `e7099e561d`.

### 18.8 Tiga puluh wajah yang benar-benar beda (owner 2026-12-14)

Owner: "Lebih bervariasi dan diverse bener2 berbeda tambahkan 20-30 variasi wajah". Hasil:
- 30 preset baru, total 72. Semua karakter orisinal, tanpa nomor.
- Bagian baru:
  - mata: pusing (spiral), kacamata selam, penutup mata, topeng, tiga mata, mata silang;
  - mulut: taring, gugup (zig-zag), robot, berjenggot, senyum miring, ompong;
  - hiasan kepala (14): telinga kucing, beruang, kelinci, tanduk, lingkaran cahaya, topi koki, koboi, bajak laut (tanpa tengkorak), penyihir, helm viking, topi pesta, tunas, headphone, topi wisuda;
  - pipi: kumis kucing, keringat, air mata, pipi bintang.
- Hukum N28 sekarang menuntut 72 gambar preset yang semuanya berbeda (hash piksel), bukan hanya nama berbeda. Hitungan bagian: 18/17/7/29/10.
- Anggaran K15 naik dari 450 ke 520 node. Alasannya: tambahan 60 tombol, masing-masing tombol + kanvas. Terukur 474 node.

### 18.9 Hasil (v65.99-20261214j)

Semua fase 88-1 sampai 88-5 dikerjakan dalam satu rilis. Gate `qa-prd88-bengkel-material.mjs` 12/12.

| Hukum | Bukti |
|---|---|
| N31 | 0 gambar di folder aset Bengkel. Mutasi: satu png di `games/assets/bengkel-balok` -> gagal |
| N32 | Garis antarsel L 28,4 vs tengah 54,1; muka atas 62,5 vs bawah 40,0; lantai di bawah kolom 69,8, lantai kosong 82,4, di bawah balok melayang 82,4 |
| N33 | Angka 1..13 dalam 13 langkah; "13 kotak: 1 puluhan 3 satuan"; balok 14 -> 14 |
| N34 | Persegi 2 x 2 = 4, Tangga 1 + 2 + 3 = 6, Persegi panjang 2 x 3 = 6, masing-masing 10 kilau; persegi yang dibangun ulang tidak dirayakan lagi |
| N35 | "Gabung: 5 + 3 = 8" (1 tokoh, 1 wajah); "Belah: 8 = 4 + 4" (2 tokoh 4 kotak, 2 wajah); satu urungkan mengembalikan keadaan identik, dua kali |
| N36 | "7 kotak: Ganjil, sisa 1", data tidak berubah; pesta 9 ketuk, tokoh melompat; gerak dikurangi 3 ketuk, 0 lompatan |
| N37 | 13 tombol, tepat 1 efek tekan masing-masing, elemen 277 -> 277; gerak dikurangi 0 efek |
| N38 | Diam 79-98 ms/dtk; menghitung p95 callback 8 ms. Bandingan beban sama (zoom bolak-balik 2,5 dtk, CPU 4x): p95 jarak bingkai lama 33/33/17 ms, baru 33/17/17 ms |

Perubahan dari rancangan:
- Belah, Musik, dan Tantangan tidak ditaruh di rel. Rel kiri sudah 8 tombol dan rel kanan 6. Tombol ketujuh di rel kanan
  membungkus rel 844x390 dan memperkecil kertas (PRD-84 P6 gagal: kertas 0,30 dari jendela, batas 0,34). Ketiganya
  ada di tombol "Main" (bintang emas, pojok kanan atas kertas) yang membuka satu dialog berisi tiga tombol berlabel.
- F8: efek tekan memakai `dunia-sakuga.js` yang sudah ada (lihat N37). Vignette tipis dan cahaya lampu malam (langkah
  pipeline 8) digambar di kanvas.

Batas jujur:
- Di headless, jarak bingkai saat menghitung 59-83 ms p95 pada CPU 4x, sedangkan JS-nya hanya 8-9 ms. Sisanya raster
  perangkat lunak headless (profil: 2,4 dtk "(program)" dari 2,5 dtk). Ini bukan ukuran perangkat. Karena itu N38
  mengukur JS, dan bandingan beban yang sama menunjukkan tidak ada regresi.


## 19. Hasil 88a Fondasi (v65.99w)

Berkas token `games/data/dunia-material.css` kini ada:
- Blok token PRD-87 dipindah dari `games/gym-card.css` tanpa mengubah nilai. Selectornya diperluas menjadi
  `:root, #gm-mode, #gc-root, .gk`. `--gc-ease` ikut pindah.
- `--gc-ink` untuk halaman tanpa `#gc-root` ditulis hanya di `:root` (`#1A1410`, PRD-87 5.6). Duel Kartu tetap
  memakai tinta `#gc-root` miliknya, termasuk di kartu.
- Ada 32 token `--bb-*` beserta nilai malamnya pada `:root[data-night]`.
- `--bb-pot-lip` diberi cadangan `var(--pot-2, var(--gc-iron-3))`, karena `--pot-2` hanya ada di tiap pot.
- `gym-pokemon.html` dan `bengkel-balok.html` memuat berkas ini sebelum lembar gaya halaman masing-masing.

Perubahan di Bengkel Balok:
- Blok alias lama (`--ink`, `--paper`, `--card`, `--line`, `--wood`, `--wood-2`, `--strip`, `--sun`, `--on-wood`)
  kini membaca token. `--card` siang menjadi perkamen `--gc-parch` (sebelumnya hampir putih `#fffdf6`). `--sun`
  menjadi `--gc-gold-2` / `--gc-gold-3`.
- 0 hex lepas di `bengkel-balok.css`. Fokus papan ketik memakai tinta (sebelumnya biru `#1d6fd6`).
- `paint()` menyalin token kanvas (kertas, garis kisi, lantai, warna efek) sekali saat mulai dan saat Malam diganti.
- `color()`: rona hijau 75-165 derajat memakai saturasi 58 %, jadi tidak ada lagi hijau neon (sebelumnya 1.274
  pasangan).
- Pot Ungu di rak dasar diganti Cokelat `[6, 'Cokelat', -26]` (K1). Cokelat pindah dari baris + ke rak dasar,
  sehingga baris + kini berisi 6 warna.
- Penggeser Warna dibatasi `max` 82. Nilai `v` dipetakan ke rona `v < 66 ? v : v + 18`, sehingga pita violet tidak
  bisa dipilih.
- Seam uji: `BengkelView.color`, `paint`, `sliderHue`.

Penyimpangan dari 8.9, dengan alasan. `color()` tidak menjepit rona 66-83 menjadi biru atau magenta. Pemilik meminta
"Ungu terang" di baris + (17.6, 2026-12-14), setelah 8.9 ditulis, dan 17.6 menyatakan larangan violet berlaku untuk
permukaan antarmuka, bukan cat balok yang dipilih anak. Penjepitan akan mengubah Ungu terang menjadi magenta. Karena
itu violet hanya bisa dicapai lewat pot Ungu terang, dan balok ungu lama tetap ungu. N2 menguji penggeser, rak dasar
dan semua warna antarmuka. Isi dialog + dikecualikan menurut namanya.

Hukum (`qa-prd88-bengkel-material`, `QA_ONLY` memilih hukum):

| Hukum | Hijau | Merah |
|---|---|---|
| N1 | 44 + 32 token terdefinisi siang dan malam; lembar dimuat sekali, sebelum lembar halaman; 0 hex lepas; piksel kertas kanvas = `--bb-paper` (siang); malam `paint().paper` = token, karena cahaya lampu malam kanvas menghangatkan piksel | kode lama: 0 token `--bb-*` |
| N2 | 83 x 101 pasangan penggeser, 8 pot dasar, semua warna terhitung: 0 violet | kode lama: pot `hsl(273 92% 54%)` |
| N3 | 101 x 101 pasangan `color()` dan warna terhitung: 0 hijau neon (batas 165 derajat inklusif) | rumus lama: 1.274 pasangan |
| N4 | 0 garis putih di 390x844 dan 1280x800 | mutasi cincin pot putih: gagal |
| N5 | 0 `:hover` di kedua berkas; 14 tombol rel tidak berubah di bawah mouse | mutasi `button:hover`: gagal |
| N22 | 0 animasi berjalan, 0 elemen blend/filter saat diam | mutasi animasi rel: gagal |
| N24 | 0 permintaan ke luar origin; manifes luring mendaftar `dunia-material.css?v=<token>`; tanpa `url()` | kode lama: manifes tidak mendaftar; mutasi `url(https://…)`: gagal |
| N25 | 0 permukaan dongker saat malam | mutasi `--bb-well` malam `#1B2A3D`: gagal (4 tombol) |

N10 (rekaman tata letak) belum direkam. 88a tidak mengubah tata letak. Rekaman dibuat di awal 88c, fase pertama yang
menggeser kotak.

## 20. Hasil 88b Performa (v65.99x)

Perubahan:
- `render()` menulis `#coords`, `#count`, `#stamp-name` hanya bila teksnya berubah (`setText`).
- Kanvas utama dan ubin sel memakai `devicePixelRatio` paling besar 2.
- Interval kedip 60 ms tidak bekerja bila tidak ada wajah.
- Sumber hitung gaya saat diam ternyata `games/data/page-mute.js`, bukan Bengkel. Tombol suara bersama menulis
  `hidden = true` setiap 300 ms walau sudah tersembunyi, dan setiap tulis atribut memicu hitung gaya (13 dalam 4
  detik pada adegan kosong). Kini atribut hanya ditulis bila berubah. Perbaikan ini berlaku untuk semua game.

Tidak dibuat: cache lapisan diam (8.11 butir 2). Kerja diam sudah jauh di bawah batas tanpa cache, sedangkan cache
membawa risiko balok basi (bagian 13).

| Hukum | Hijau | Merah |
|---|---|---|
| N20 | 39 kotak + 1 wajah: CPU 1x 21-28 ms/dtk, CPU 4x 95-200 ms/dtk, 0 layout, 0 hitung gaya dalam 4 dtk (median 3) | kode lama: 14 hitung gaya dalam 4 dtk |
| N21 | 13 balok jatuh 1 baris, CPU 4x: JS per bingkai p95 4,9 ms, terpanjang 45 ms (median 3); kanvas di DPR 3 = 2,00x lebar CSS | kode lama: 3,00x |

Batas jujur: N21 mengukur JS per bingkai, bukan jarak bingkai. Jarak bingkai headless p95 50 ms, dengan bingkai
terpanjang 100-283 ms. Angka itu didominasi raster perangkat lunak (lihat 18.9) dan dilaporkan saja, tidak menjadi
syarat lulus. Hukum PRD menulis p95 jarak bingkai <= 34 ms. Itu baru bisa diukur di tablet sungguhan (adb belum
tersambung).

## 21. Hasil 88c Bingkai (v65.99y)

Perubahan:
- Header: papan kayu berserat dan berbevel. Judul duduk di plat kayu gelap dengan paku di kiri dan kanan.
- Rel kiri dan kanan: ceruk berbingkai kayu 3 px. Tombol dikelompokkan dengan alur pahat (kelas
  `rail-group-start` pada Pindah, Hapus, Geser, Besar, Kisi). Sisa ruang dibagi di antara kelompok. Padding samping
  rel turun ke 4 px, jadi lebar rel tidak berubah.
- Sumur stempel aktif (`#active-well`) di dasar rel kanan menampilkan `thumbnail(chosen())`. Ketukan membuka
  katalog. Di 844x390 sumur tidak tampil, karena rel kanan sudah penuh.
- Bingkai kertas digambar di `.workspace::after` (kayu, paku di sudut, `pointer-events: none`, dimasker jadi hanya
  tepi). Kertas terbenam digambar di `::before`. `.bench` kehilangan garis tinta.
- Papan baca: plat pernis dengan bingkai perunggu. Bingkai jadi merah tembaga saat Hapus dan besi saat Pindah,
  Menara, Geser, Ambil (`data-tool` diset di `setTool`).
- Pemberitahuan: perkamen dengan bingkai emas dan paku. Bila menutupi bangunan, ia pindah ke atas, di bawah papan
  baca (`data-at`).
- Tombol umum: muka perkamen dengan bingkai perunggu dan bibir 4 px. Saat ditekan turun 3 px dan bibir jadi 1 px
  (90 ms masuk, 140 ms keluar). Terpilih memakai emas. Tombol mati tampil tanpa bevel, `opacity` 1. Jatuh memakai
  besi dengan ikon krem.
- Malam: label tombol mati memakai `--gc-mute`, karena `--gc-mute-lt` hanya 1,93 di ceruk malam (N8 menangkapnya).
- Pot menyimpan bibir warnanya sendiri saat ditekan. Pilihan rak yang terangkat juga turun 3 px saat ditekan.

| Hukum | Hijau | Merah (kode v65.99x) |
|---|---|---|
| N6 | 60 tombol di 2 ukuran: turun 3 px, bibir 4 ke 1, kembali dalam 200 ms | turun 0 px (diam 3, tekan 1) di 58 tombol |
| N8 | 124 teks dan label rel, siang dan malam, 3 ukuran: terendah 4,83 | malam: label tombol terpilih 2,91 |
| N9 | sisa ruang di bawah tombol terakhir 7-13 px | rel kanan 390x844 132 px, 1280x800 223 px; rel kiri 844x390 118 px |
| N10 | 5 ukuran dalam batas rekaman v65.99x | percobaan pertama: rel melebar 8 px, kertas menyempit 12 px (diperbaiki dengan padding rel) |
| N11 | header 3 lapisan/3 bayangan, rel 2/1, papan baca 2/2, bingkai 4/2; serat 0,051; ketukan 2 px di dalam bingkai menaruh balok | header 0 lapisan, rel dan papan baca tanpa lapisan atau bayangan dalam |
| N18 | bangunan digeser ke dasar kertas: pemberitahuan pindah ke atas di 5 ukuran, 0 sel tertutup | pemberitahuan menutup 5 dari 5 sel di 5 ukuran |

Catatan gate: serat N11 diukur sebagai sebaran sepanjang satu baris piksel, karena serat hampir tegak sedangkan
bevel papan bergradasi atas-bawah. Rentang 2-98 % seluruh sampel (0,120) mencampur keduanya.

## 22. Hasil 88d Baki (v65.99z)

Perubahan:
- Pot: cat dengan kilap glasir (`--bb-pot-shine`) dan cekungan (`--bb-pot-depth`), bibir besi 3 px. Pot terpilih
  memakai bingkai emas dan cincin `--bb-pot-on`, menggantikan outline tinta. Saat ditekan turun 3 px dan bibir warna
  jadi 1 px. Pot + memakai muka perkamen dengan bibir besi.
- Rak pot: ceruk berbingkai kayu 2 px, radius 16. Di layar lebar pot berada di tengah rak dengan jarak rata. Di 1280
  ke atas pot tumbuh ke 52 px, bukan 56: 56 px menambah 8 px ke baris dan memakan kertas (N10). Padding rak stempel
  dikurangi 4 px untuk menampung 52 px.
- Panah: tombol besi dengan ikon krem di sumur berbingkai kayu. Tombol tetap 48 px. Sumur tanpa padding: bingkai
  2 px saja, supaya baris tidak memakan kertas.
- Rak stempel: papan berserat dengan rel kuningan dan paku di tepi depan. Stempel terpilih memakai bingkai emas dan
  cahaya, `transform: none` (dulu naik 5 px). Gambar stempel melebar mengikuti tombol (`min(90cqw, 120px)`,
  `object-fit: contain`). Tingginya tetap per ukuran (40 / 26 di 844x390 jadi 24 / 34 di tablet pendek / 42 di layar
  lebar tinggi), karena tinggi tombol berasal dari isinya.
- Tombol Corak menampilkan contoh corak 28x21 di kiri teks (`corakSwatch()` dipanggil dari `shelf()`, jadi ikut
  warna). Di 980-1099 px contoh disembunyikan: sembilan pot berbagi baris itu dan 34 px membuat pot turun baris.
- Zoom awal paling kecil 40 (8.10): kotak pertama 390x844 dari 29 jadi 40, 844x390 dari 37 jadi 40.
- Baki: `padding-top` 4 px; di HP jarak baris dan jarak pot 4 px; di 844x390 rak pot tanpa padding. Semuanya untuk
  menampung bingkai baru tanpa mengecilkan kertas.

| Hukum | Hijau | Merah (kode v65.99y) |
|---|---|---|
| N7 | semua kontrol terlihat >= 48 px di 5 ukuran dan di dialog Katalog, Corak, Simpan; kotak pertama 40 / 40 / 52 / 52 / 51 | kotak pertama 390x844 29 px, 844x390 37 px |
| N9t | pot sama rata (selisih jarak 0); 1280: pot 52 px di tengah rak | 1280: pot 48 px, 206 px dari ujung kiri rak dan 4 px dari ujung kanan |
| N10 | 5 ukuran dalam batas rekaman v65.99x | percobaan pertama: kertas 1000x656 turun 87 px (pot turun baris), 390x844 23 px |
| N19 | terpilih: emas + cahaya, `transform: none`; 3 / 3 / 5 stempel utuh; gambar 40 / 37 / 31 % tombol | naik 5 px; gambar 28 / 24 / 14 % tombol |
| N6 | 78 tekan di 2 ukuran, termasuk pot dan pot + (turun 3 px, bibir 4 ke 1) | pot +: bibir tetap 4 px (aturan id mengalahkan `:active`), diperbaiki |

Batas N10 untuk `#pots` diberi 34 px mendatar. Contoh corak (7.6, paling banyak 34 px) menggeser rak pot ke samping
di barisnya. Batas tegak tetap 10 px, dan kertas tetap 6 px.

## 23. Hasil 88e Dialog dan Karya (v66.0)

Perubahan:
- Semua dialog: panel `--card` -> `--card-lo` dalam bingkai kayu 4 px, radius 18, paku di dua sudut atas. Bingkai
  dibatasi 4 lapisan background (N11), jadi tidak ada paku di dua sudut bawah. Bilah atas kayu berserat dengan judul
  krem 22 px. Panel malam memakai ceruk malam, karena perkamen siang di malam memberi 1,23 pada teks malam (N8d
  menangkapnya).
- Lembar Karya (`#save-dialog`, judul "Karya") menggantikan "Simpan karya". `<select id="slot">` dihapus.
  - Ada 3 kartu dengan gambar karya utuh (`drawWork`, kanvas 160x110) dan lencana jumlah kotak.
  - Kartu kosong menampilkan kertas, garis lantai, dan tanda tambah, dengan tulisan "Karya baru".
  - Kartu yang sedang dibuka memakai emas, cahaya, dan tulisan "Sedang dibuka".
  - Mengetuk kartu lain membuka karya itu (`openSlot(n)`, logika `slot.onchange` yang lama), lalu muncul
    pemberitahuan "Karya n dibuka" dan `tock()`.
  - Simpan (emas) membuat kartu terbuka berkilau 400 ms, lalu dialog tertutup.
  - Baris "Lencana bengkel" berisi 14 medali 36 px dalam kotak sentuh 48 px: emas bila sudah didapat, besi bila
    belum. Hitungan tampil sebagai "n dari 14". Mengetuk medali menampilkan namanya dan `tone(659)`. Jumlah lencana
    14, bukan 10 seperti tertulis di 8.8, karena PRD-88 17-18 menambah empat.
- Unduh utuh (8.6): batas semua sel + 1 sel tepi, ukuran sel 24-48 px, sisi terpanjang paling banyak 2048 px, garis
  lantai bila masuk batas. Karya kosong: tombol mati dengan teks "Belum ada balok".
- Katalog: setiap kartu map memakai gambar stempel pertama di map itu. Map tanpa stempel memakai gambar kertas
  dengan tanda tambah. Tinggi semua kartu sama.
- Gagang wajah: plat pernis berbingkai perunggu; ukuran "100%" jadi lencana emas.
- Medali jatuh: bingkai `--gc-gold-4`, bukan tinta (8.8 butir 2).
- Dialog punya `background-color: var(--card)` di bawah lapisannya. Gate K13 (`qa-prd82`) membaca warna dasar, dan
  tanpa warna itu ia jatuh ke kayu body (2,79 palsu).
- Gate N8/N8d melewati teks yang tertutup atau tergulir keluar dari kotak dialognya (tidak tampil di layar).

| Hukum | Hijau | Merah (kode v65.99z) |
|---|---|---|
| N16 | tanpa `<select>`; 3 kartu; gambar karya 1 punya 1.991 piksel bukan-kertas; kartu kosong "Karya baru"; kartu terbuka emas; "1 dari 14"; buka 2 lalu 1 = karya 1 identik byte | dialog tanpa kartu (gate berhenti di `null`) |
| N17 | satu balok digeser 20 sel ke luar layar: PNG 432x144 pada 48 px per sel, kedua balok tergambar | PNG seukuran kertas, kedua titik balok berwarna kertas |
| N9c | 25 dari 25 kartu map bergambar, semua 100 px | 24 dari 25 tanpa gambar |
| N8d | 166 teks di gagang wajah, Karya, Katalog, Corak, Wajah, siang dan malam: terendah 6,03 | malam "Lencana bengkel" 1,23 (sebelum panel malam); malam tab "Siap pakai" terpilih 2,91 (emas dengan tinta malam terang). Semua pilihan di dalam dialog kini memakai emas dengan tinta gelap |

## 24. Hasil 88f Panduan, petunjuk, bunyi (v66.0b)

Yang dikerjakan (8.1 sampai 8.4):
- Ambil kembali ke Cap setelah satu pengambilan berhasil; ketukan berikutnya menaruh balok dengan warna dan bentuk
  yang diambil.
- Petunjuk pertama per alat: tujuh kalimat 8.3 (Cap, Wajah, Pindah, Menara, Hapus, Ambil, Geser), sekali per anak
  (kunci `bengkel-balok-hints`, per avatar). Hanya dari ketukan tombol, bukan dari `setTool` di kode. Wajah: pada
  pilihan wajah pertama.
- Bunyi per kontrol (tabel 8.2): alat, Kisi, Malam, dan pembuka dialog (Katalog, Karya, Wajah, Corak) = tock ringan
  (filter 900 Hz, kekuatan .35); Besar 523, Kecil 392, Tengah 440; panah tock .3; pot "dip" 330 ke 494 Hz dalam
  90 ms; barang rak 587; corak dipilih 659; Hapus semua ketukan pertama 294 dan tombol jadi merah tua, ketukan kedua
  semua balok memudar lalu dua nada turun. Suara mati = 0 sumber.
- Panduan pertama: anak baru di karya kosong melihat bayangan stempel terpilih di sel (0, 2) dengan cincin emas dan
  jari yang mengetuk tiap 1,6 detik; kalimat "Ketuk kertas untuk menaruh balok" menetap. Diam di gerak dikurangi.
  Balok pertama di mana pun mengakhirinya untuk anak itu (kunci `bengkel-balok-guided`). `render_game_to_text`
  memberi `guide` 1 atau 0.

| Hukum | Hasil | Merah dulu (v66.0) |
|---|---|---|
| N12 | guide 1; kalimat menetap 4 detik; sel (0, 2) bukan kertas (selisih 583); area diam di gerak dikurangi; ketukan pertama mengakhiri; tetap selesai setelah muat ulang dan Hapus semua; anak kedua dipandu | `guide` tidak ada |
| N13 | 7 alat masing-masing sekali berpetunjuk, tidak dua kali, tidak setelah muat ulang | petunjuk tidak ada (bar menampilkan lencana) |
| N13b | Ambil lalu Cap, ketukan berikut menaruh hue yang diambil | (perilaku baru) |
| N14 | 23 kontrol: jumlah sumber bunyi sesuai tabel, halaman berubah dalam 100 ms; suara mati 0 | 0 sumber di 23 kontrol |

Catatan gate: N14 menghitung `start` pada `AudioScheduledSourceNode` dan `AudioBufferSourceNode` (yang kedua punya
`start` sendiri; tanpa itu bunyi tock tidak terhitung).

Perbaikan ikutan: pilihan emas di dialog (88e) kini punya `background-color: var(--gc-gold-2)` di bawah lapisannya.
Gate K13 (`qa-prd82`) membaca warna dasar; tanpa itu tab terpilih terbaca 2,32 di v66.0. Sesudahnya 19/19.

## 25. Hasil 88g Jatuh (v66.0c)

Yang dikerjakan (8.7; `core.settle` tidak berubah, satu langkah urungkan tetap):
- Waktu jatuh per stempel `220 ms x sqrt(baris)`, paling lama 600 ms; gerak tetap `k * k` dan `translate`.
- Mendarat: balok memampat 120 ms dari kakinya (`scale(1.06, .9)`, kembali dengan `ease`); wajah ikut karena satu
  stempel.
- Debu: 4 kotak kecil `--bb-wood-hi` alpha 0,6 dari kedua kaki, 260 ms (`addFx` jenis `dust`).
- Bunyi: satu `tock` per waktu mendarat (pendaratan dalam 30 ms digabung), kekuatan `0,5 + 0,1 x baris` paling
  banyak 1. Nada 262 saat diketuk tetap.
- `render_game_to_text`: `falling` 1 selama ada stempel di udara, `landings` jumlah pendaratan pada ketukan terakhir,
  `squash` jumlah stempel yang sedang memampat.
- Gerak dikurangi: langsung, tanpa pampat dan debu, satu `tock` (sebelumnya tanpa tock).

| Hukum | Hasil | Merah dulu (v66.0b) |
|---|---|---|
| N15 | balok 1 baris dan 4 baris: mendarat 236 dan 452 ms, semua diam 569 ms, tock 228 dan 443 ms | `landings` tidak ada (semua mendarat 420 ms bersama) |
| N21 | 13 balok jatuh 1 baris, CPU 4x: JS bingkai p95 3,4 ms, terpanjang 7,4 ms | (tetap hijau) |
| N23 | gerak dikurangi: jatuh langsung, 0 bingkai pampat, 1 tock, 0 animasi tanpa akhir, dialog Karya diam, tekan 3 px | 0 tock |

N26 (mata): `QA_SHOTS=<dir> node tools/qa-prd88-bengkel-material.mjs` menyimpan 26 gambar (3 ukuran x 8 keadaan, plus
malam dan Karya malam di 390x844). Dilihat sendiri: panduan dengan jari dan cincin emas, petunjuk Hapus, angka 5 dan
"Persegi 2 x 2 = 4", balok di udara saat jatuh (1280x800), Katalog, Karya, Wajah siang dan malam. Temuan: di 390x844
ketukan gate di sel (3, -2) jatuh di luar kertas yang sempit, jadi gambar "jatuh" di ukuran itu tidak menampilkan
balok di udara; ini batas adegan gate, bukan cacat permainan. Dengan 88g, N1-N26 hijau; PRD-88 selesai.

## Perbaikan v66.13: Belah tidak bekerja

Owner 2026-12-19: "BUG PARAH, INI FEATURE BELAH TOKOHNYA TIDAK BISA". Screenshot: menara 2, menara 3 dan persegi 2 x 2,
semuanya tanpa wajah.

**Penyebab 1.** `splitAt` hanya menerima kelompok balok yang sudah punya wajah (`bodiesOf`).
- Menara tanpa wajah menjawab setiap ketukan dengan kalimat yang sama, "Ketuk tokoh yang mau dibelah", dan tetap utuh.
  Bagi anak, alatnya terasa mati.
- Perbaikan: setiap kelompok balok tersambung bisa dibelah. Belahan tanpa wajah mendapat wajah siap pakai, seperti
  aturan semula.
- Ketukan di sel kosong kini berkata "Di sini kosong. Ketuk balok yang mau dibelah".

**Penyebab 2**, ditemukan saat memeriksa: belahan pertama selalu digeser satu sel ke belakang tanpa memeriksa tetangga.
- Di deretan owner (menara berjarak satu sel), persegi yang dibelah menempel ke menara 3.
- Kalimat bacaannya "4 = 2 + 2", tetapi papan menunjukkan 1/2/5.
- Perbaikan: belahan yang digeser harus mendarat di sel kosong, tanpa balok lain di sebelahnya. Urutan coba:
  1. belahan pertama mundur 1;
  2. belahan kedua maju 1;
  3. lalu jarak 2.
- Menara yang dibelah tegak hanya mengangkat belahan atas, tidak pernah ke dalam tanah.
- Tanpa tempat: "Tidak ada tempat untuk membelah. Geser dulu tokohnya", dan papan tidak berubah.

| Hukum | Hasil baru | Merah dulu |
|---|---|---|
| N35b | menara 3 tanpa wajah: "3 = 1 + 2" lalu 1/2; persegi: "4 = 2 + 2"; sel kosong: pesan "kosong", papan tetap | "Ketuk tokoh yang mau dibelah" (pohon v66.12) |
| N35c | persegi di sebelah menara 3: "4 = 2 + 2", kelompok 2/2/2/3, 9 balok di 9 sel | kode antara: kelompok 1/2/5 |

Ke-8 gate Bengkel hijau di pohon baru (prd88 43/43 dengan N35b dan N35c; prd82 19/19; prd86 20/20). Screenshot dilihat.
