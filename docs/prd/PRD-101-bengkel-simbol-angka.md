# PRD-101: Bengkel Balok, Angka & Simbol di Accessories Library

Status: fase V+1 (simbol statis) dan V+2 (wajah hidup) dikerjakan (2026-12-20); V+3 (cubit dan pemilih warna) belum.
Gate: `tools/qa-prd101-bengkel-simbol.mjs` (hukum Y1-Y9) dan L10 di `tools/test-bengkel-core.mjs`. Penyimpangan dari rancangan di
bawah, ditulis jujur:
- Glif ditulis tangan sebagai tabel skeleton di `games/data/bengkel-symbols.js`, bukan dihasilkan oleh skrip Python; tidak
  ada raster acuan `tools/fixtures/symbols/`. Pengganti hukum S3a/S3b: gate membaca piksel glif (lubang, titik uji per
  tanda, tepi gelap) dan membandingkan angka dengan angka Nunito yang ditebalkan sama dengan glif.
- Tebal garis angka 0,17 sel (bukan 0,30): pada 0,30 lubang 4, 6, 8, 9 tertutup. Tanda 0,22; kurang 0,24.
- Gerak berkurang: bentuk dan wajahnya tidak bergerak sama sekali (tanpa napas 0,25x); hanya berganti keadaan: setengah
  kedip pelan tiap 5 dtk, wajah senang, mulut terbuka saat bicara, mata mengikuti jari. 12 gambar per detik.
- Kunci tingkat atas `sx` tidak ditulis; `v` tetap 1.
- Simbol di luar layar tidak dikecualikan dari penghitungan (seluruh kanvas digambar ulang tiap bingkai).
Berkas yang dibaca untuk dokumen ini: `games/bengkel-balok.js` (v66.18, 3423 baris), `games/data/bengkel-balok-core.js`,
`games/data/bengkel-accessories.js`, `games/data/bengkel-accessories-sheet1.js`, `games/bengkel-balok.html`,
`tools/build-bengkel-accessories.py`, `tools/build-offline-manifest.mjs`, `docs/prd/PRD-97-bengkel-aksesori.md`.

## 0. Permintaan owner (2026-12-20)

> "Dan yg di library accessories. Itu adopt ini. Bentuk2 ini tambahkan. Buat versi animated jika itu custom wajah.
> Dan pastikan no bug, no error, no mistake. Rancang prd dengan sangat comprehensive dan baru deliver"

Dibaca sebagai:
1. Accessories Library menerima himpunan bentuk dari gambar referensi: titik, tambah, kurang, kali, bagi, pangkat,
   akar, sama dengan, lebih kecil, lebih besar, angka 0 sampai 9, tak terhingga.
2. Bila bentuk itu diberi **wajah custom** (alat Wajah yang sudah ada), bentuk itu menjadi versi **animasi**:
   tokoh hidup.
3. Tanpa bug, tanpa error, tanpa salah. PRD ini selesai dan diperiksa dulu sebelum ada satu baris kode.

Aturan owner yang berlaku di dokumen ini (dari memori dan aturan global):
- seni **asli**: tidak menyalin berkas gambar atau karakter aplikasi referensi;
- **tanpa garis tepi putih** pada seni baru (diganti garis tinta gelap);
- tanpa emoji; tanpa ungu, biru tua (navy), kaca (glass), neon; tanpa efek angkat saat hover;
- teks untuk anak tidak memakai kata "bounce" atau "spring";
- target sentuh 48 px;
- gerak berkurang (reduced motion) lebih lembut tetapi **tidak hilang**.

### 0.1 Satu koreksi hitungan

Permintaan menyebut 20 item. Daftar yang disebut dan yang tampak di gambar referensi berjumlah **21**: 10 angka
(0-9) dan 11 simbol (`+ - x ÷ = < > . ^ √ ∞`). PRD ini dan semua gate memakai **21**. Bila owner memang
menghendaki 20, satu item yang dibuang cukup dihapus dari satu larik (bagian 3.2); tidak ada yang lain berubah.

## 1. Referensi

### 1.1 Gambar yang diberikan owner (ditulis owner dalam pesan, bukan berkas)

Papan pemilih simbol berlatar biru: tombol kembali, lalu kisi bentuk tebal berujung bulat, isi hitam dengan garis
tepi putih tipis. Baris 1: `.` `+` `-` `x` `÷` `^` `√`. Baris 2: `=` `<` `>` `1 2 3 4 5 6`. Baris 3: `7 8 9 0` `∞`.
Ini yang diadopsi: **daftar bentuknya** dan gaya "tebal, ujung bulat". Garis tepi putih dan berkas gambarnya tidak
diadopsi.

### 1.2 Dua video di disk (diekstrak dengan `ffmpeg -vf fps=1` ke `/tmp/claude-1000/symref/`, 19 + 14 bingkai)

Dua video ini **tidak** menunjukkan simbol angka ditaruh atau dianimasikan. Isinya papan pemilih **bagian wajah**
dari aplikasi yang sama, digulir dengan satu jari di tablet bersarung biru tua. Ini hasil pengamatan, bukan
dugaan; saya melihat bingkai berikut.

| Video | Bingkai yang dilihat | Isi |
|---|---|---|
| `VID_20261220_101321.mp4` (18,6 dtk, 1280x720) | `a_001.png`, `a_005.png`, `a_010.png`, `a_015.png`, `a_017.png`, `a_019.png`, lembar `sheetA.png` (semua 19) | Papan bagian wajah. `a_001`: tombol kembali (lingkaran biru muda, panah), lalu baris titik bulat merah/abu/putih, kotak bulat, mulut dan alis kecil (merah, putih, pelangi), bintang, mahkota kecil, bulu mata. `a_005`, `a_010`: bulu mata, kacamata, panel berwarna magenta/abu/pelangi, bentuk bergerigi dan segitiga besar (topeng alis, mulut bergigi). `a_015`: bentuk dasar (lingkaran, segi lima, bintang, segi enam, persegi) merah dan abu; teks "Step Mask Colors". `a_017`, `a_019`: editor warna: sebuah topeng bergambar (dua sayap merah, dua bilah putih) dengan tiga lapis warna per bagian (merah, putih, hitam) yang dihubungkan panah, di bawahnya sepasang pola oranye/kuning. |
| `VID_20261220_101357.mp4` (13,6 dtk, 1280x720) | `b_001.png`, `b_004.png`, `b_008.png`, `b_012.png`, lembar `sheetB.png` (semua 14) | Papan **mata dan wajah** utuh. `b_001`: tombol kembali, lalu ratusan wajah kecil: pasang mata bulat, mata bertopi, mata berwajah, kotak bernomor kecil, mulut merah besar. `b_004`, `b_008`: baris wajah berkarakter (hijau, kuning, merah muda, biru), mata besar bulat putih berpupil ungu, topi kuning, bentuk kucing. `b_012`: baris ke bawah wajah buram (kartu pembaruan masuk di sudut). |

Yang bisa dikatakan dari bingkai (dan hanya itu):
1. Papan dibuka dari tombol kembali di kiri atas; isinya satu kisi besar yang **digulir vertikal** dengan jari; bilah
   gulir ungu di kanan.
2. Setiap bagian adalah **gambar kecil berwarna datar**, banyak varian dari satu jenis (puluhan mulut, mata, topeng).
3. Wajah dibangun dari **bagian terpisah** (mata, mulut, alis, topi, pipi), sama seperti alat Wajah Bengkel
   (`FACE_PRESETS`, `parts.eye/mouth/brow/topper/cheek`).
4. Editor warna per bagian ada (`a_017`, `a_019`): satu bagian punya beberapa lapis warna yang diganti sendiri-sendiri.
5. **Tidak terlihat** di kedua video: bagaimana wajah duduk di atas angka, kedipan atau goyang, ukuran, putar, seret.
   Kedipan, goyang dan cara wajah menempel di angka **tidak dapat diambil dari video**. Bagian 4 dirancang dari
   sistem hidup yang sudah ada di Bengkel (bagian 2), bukan dari video.

Akibat: tidak ada yang dapat disalin dari video, dan memang tidak boleh. Satu-satunya hal yang disarankan video dan
sudah sama dengan Bengkel: wajah dari bagian terpisah dan warna per bagian.

## 2. Temuan: sistem sekarang

### 2.1 Accessories Library (PRD-97, v66.17 dan v66.18)

- Stamp aksesori: `{ vector: 'acc', acc, ox, oy, s, rot, flip, z, color }` pada satu sel jangkar
  (`games/bengkel-balok.js:2240-2246`). Pusatnya = pusat sel jangkar + (ox, oy) sel, bebas dan tidak menempel ke kisi.
  Dalam `ACC_NEAR` = 1,5 sel dari balok ia ikut tokoh itu (`bengkel-balok.js:2247`, `accAnchor` 2292-2300).
- Skala `s` 0,01 sampai 10 (`ACC_MIN`, `ACC_MAX`, `bengkel-balok.js:2335`); validasi di core: `validAcc`
  (`games/data/bengkel-balok-core.js:173-180`), `validStamp` memanggilnya (`:200`).
- Registry modular: kategori dan item `{ id, name, color, w, h }` plus **satu** cara gambar: `path`, `draw` atau
  `src` (`games/data/bengkel-accessories.js:1-9`, `valid` di `:63-64`, `register` di `:71-78`). Item `draw(ctx, w, h,
  color)` sudah didukung dan dipanggil oleh `paintAcc` (`bengkel-balok.js:2262-2271`). **Simbol baru cukup memakai
  `draw`, tanpa mengubah registry.**
- Kategori sekarang: `shapes` (12 bentuk) di `bengkel-accessories.js:62`, dan lima kategori gambar WebP di
  `bengkel-accessories-sheet1.js` (kepala, pakaian, musik, main, benda).
- Gaya gambar bentuk dasar sekarang: isi warna item, tepi `darker(color, .38)`, lebar tepi `max(1.5, z*.05)`
  (`bengkel-balok.js:2258-2264`). Tidak putih; tetapi tepinya turunan warna isi, bukan tinta.
- Antarmuka: menu `#aksesori` (`bengkel-balok.html:113`), dialog `#acc-dialog` dengan tab dan kisi
  (`bengkel-balok.html:201-209`, dibangun `openAccDialog` `bengkel-balok.js:2523-2545`), pegangan `#acc-handle`
  (12 tombol, `bengkel-balok.html:210-223`).
- Menaruh: ketuk item (`armAcc` 2546-2553) lalu ketuk kertas (`placeAcc` 2308-2321), atau seret dari lembar
  (`beginAccDrag` 2555-2604). Satu pilihan = satu bentuk (`pendingAcc = null`, baris 2316).
- Geser: seret aksesori terpilih, 1:1 (`accDrag`, `bengkel-balok.js:1889`, `:1924`, `dropAcc` 2327-2334).
- Besar/kecil, putar 15 derajat, balik, gandakan, lapis, hapus: tombol pegangan (`ACC_EDITS` 2337-2343, `accEdit`
  2344-2353, `accDuplicate` 2354, `accRemove` 2363, `accLayer` 2371). Semua satu langkah undo (`step`, baris 2307).
- **Cubit di kertas** memperbesar **kamera**, bukan aksesori (`bengkel-balok.js:1891-1897`): hanya wajah terpilih
  yang dicubit (`faceResize`). Jadi "cubit mengubah ukuran aksesori" **belum ada** dan baru di PRD ini (bagian 5.3).
- **Putar dengan dua jari** belum ada; putar hanya lewat tombol 15 derajat.
- **Warna per aksesori**: disimpan di stamp (`color`), tetapi **belum ada pemilih warna** ("no picker yet",
  `bengkel-balok.js:2462`; hanya `BengkelView.accColor`). Pemilih warna balok ada: `#pots` dan slider `#hue`,
  `#brightness` (`bengkel-balok.html:75`, `:82-83`), fungsi `color(h, b)` (`bengkel-balok.js:90`), `ink()` (`:1391`).
- Z-urut: aksesori digambar sesudah balok dan wajah, menurut `z` (`bengkel-balok.js:862-869`, `accOrder` 2252).
- Pegang tangan (PRD-97 fase 3): `holdsOf` (`bengkel-balok.js:2412-2431`) hanya memegang item yang punya `hold`
  (`hold?.grips?.length`, baris 2416-2417). Item tanpa `hold` dilewati. 30 item gambar punya `hold`
  (`bengkel-accessories-sheet1.js`). Simbol baru tidak punya `hold`: **tidak dipegang** (keputusan di 5.6).
- Fase 4-5 PRD-97 (perilaku strum, nyanyi, dst.) **belum ada**: tidak ada `games/data/bengkel-acc-behaviours.js`.

### 2.2 Wajah dan gerak hidup

- Wajah = stamp `face-custom` dengan `parts` `{eye, mouth, brow, topper, cheek, pic?}` pada **sel balok**
  (`bengkel-balok.js:2740-2748` `placeFace`; ditolak bila tidak di balok: `core.hitBlock(...) < 0`, baris 2735-2739).
  Core hanya menerima `parts` pada vektor `face-custom` (`bengkel-balok-core.js:198`).
- Gambar wajah: `drawFaceParts(g, parts, anim)` menggambar di kotak satuan 0..1 (mata di x=0,5±0,2, y=0,38;
  `bengkel-balok.js:564-590`, mata `:579`); wajah gambar (`pic`, versi B dan C) lewat `drawPicFace` (`:538-561`), muat dalam
  kotak 0,98 (`k = .98 / max(w, h)`, `:542`). Keduanya tidak peduli bentuk di bawahnya, jadi dapat dipakai di atas bentuk apa pun.
- Hidup: `beat(stamp, now)` jadwal kedip, lirik, bicara, menguap, murni fungsi dari posisi dan jam (`:604-617`);
  `faceState` menambah mood (kaget, senang, mengantuk) dan tawa 1300 ms (`:618-627`; `LAUGH_MS` `:597`).
  Kedip tiap 2-6 dtk, 160 ms (`BLINK_MS`, `:14`).
- Badan hidup: `drawBody` (`:920-967`): napas (`beat = sin(now/520 + x0)`, naik `z*.03`, skala 1 ± 1,2 %,
  `:921-922`, `:954`), tangan dan kaki, goyang menara (`swayOf` `:1040`), mata melirik jari lewat `gaze`
  (`:955-958`), lompat saat tumbuh (`hops` `:921`). Sebuah "tokoh" = kelompok balok yang terhubung dengan paling
  sedikit satu wajah (`census`, `:1463-1478`). **Simbol bukan balok, jadi bukan tokoh**; ia tidak masuk `living`.
- Gerak berkurang yang sekarang: wajah tidak berkedip dan badan tidak bernapas (`faceState` mengembalikan `CALM` bila `reduced()`,
  `:623`; badan `:921`; goyang `:1040`), dan lingkaran gambar hidup tidak berjalan sama sekali: `live()` butuh `!reduced()`
  (`:969-973`). Ini **bukan** "lebih lembut tetapi ada". PRD ini memberi simbol berwajah perilaku yang benar
  (bagian 4.5) dan **tidak mengubah** perilaku wajah balok yang sudah ada (di luar lingkup).

### 2.3 Alat Angka yang sudah ada (tidak diduplikasi)

- Label angka `{ vector: 'num', n }` (`bengkel-balok.js:2119-2237`): **pil** hijau (hidup) atau jingga (bebas) dengan
  teks Nunito 900; pada kelompok balok ia **menampilkan jumlah balok** secara hidup dan ikut kelompok; pada sel
  kosong ia angka bebas 0-100 yang diubah dengan tombol - dan + (`numStep` 2205-2214; core `integer(stamp.n, 0, 100)`,
  `bengkel-balok-core.js:199`). Ia digambar di atas semua (`drawNums`, `:2132-2158`), bukan aksesori.
- Katalog stempel sudah punya lima tanda matematika sebagai **stempel pada sel balok**: `plus`, `minus`, `times`,
  `divide`, `equals` (`games/assets/bengkel-balok/manifest.json`, `vector` yang sama; digambar sebagai teks
  `system-ui` cokelat `#573328` oleh `drawMark`, `bengkel-balok.js:736-748`; whitelist di `:3221`).

Perbedaan, supaya tidak tumpang tindih:

| | Label Angka (ada) | Stempel tanda matematika (ada) | **Simbol baru** |
|---|---|---|---|
| Wujud | pil teks, tidak berbentuk huruf | teks font, 1 sel | bentuk vektor tebal, bebas |
| Arti | **jumlah** balok, hidup | hiasan di sel | bentuk dan identitas (angka "3"), tidak menghitung |
| Posisi | sel; di atas kelompok | sel kisi | bebas, tidak terkunci kisi |
| Ukuran, putar, balik, lapis | tidak | tidak | **ya** (semua alat aksesori) |
| Wajah dan animasi | tidak | tidak | **ya**, bila diberi wajah custom |
| Warna | dua warna tetap | satu warna tetap | warna sendiri per simbol |

Tidak ada yang dihapus atau diubah di dua alat lama. Teks satu kalimat untuk anak di menu: "Angka dan tanda: bentuk
besar yang bisa diberi wajah."

### 2.4 Penyimpanan, offline, gate

- Simpan: `core.serialise` = `{ v: 1, stamps }` (`bengkel-balok-core.js:222`), `restore` menolak `v !== 1` dan
  mengembalikan karya **kosong** (`:206-217`), disimpan per anak di 6 slot (`save`, `bengkel-balok.js:1457-1460`,
  `readSlots` `:1440-1455`). `validStamp` **tidak menolak** kunci tambahan (`:190-204`): kunci baru yang opsional
  tidak merusak simpanan lama, dan halaman lama membiarkan kunci itu lewat. Aksesori dengan id yang tidak dikenal
  halaman tetap disimpan dan digambar sebagai kotak putus-putus (`paintAcc`, `bengkel-balok.js:2270`).
- Undo: `core.undo` dan `step()` (`:2307`), satu langkah per aksi; **tidak ada redo** di Bengkel (tidak ada kata
  `redo` di `bengkel-balok.js` maupun `bengkel-balok-core.js`). Hukum "undo/redo" di bagian 8 hanya mencakup undo.
- Offline: `tools/build-offline-manifest.mjs` mengisi `games/data/offline-manifest.json` dari tag `<script>` halaman
  (`:118-145` untuk berkas data yang menyebut aset). Berkas JS baru yang dimuat lewat `<script>` masuk daftar
  otomatis; simbol vektor **tidak punya berkas gambar**, jadi tidak menambah aset offline.
- Gate yang ada di pohon ini: `tools/qa-bengkel-accessories.mjs`, `qa-bengkel-hold.mjs`, `qa-bengkel-bgm.mjs`,
  `qa-bengkel-pic-faces.mjs`, `qa-bengkel-reward.mjs`, `qa-prd62-bengkel.mjs`, `qa-prd82-bengkel-wajah.mjs`,
  `qa-prd84-bengkel-polish.mjs`, `qa-prd85-bengkel-selesai.mjs`, `qa-prd86-bengkel-jatuh.mjs`,
  `qa-prd88-bengkel-material.mjs`, `test-bengkel-core.mjs`. **`qa-bengkel-stuck` tidak ditemukan** di pohon kerja ini
  (`ls tools | grep stuck` kosong). Bila ada di pohon utama, ia dijalankan juga; bila tidak, hukum S13 menyebut itu.

## 3. Desain: kategori "Angka & Simbol"

### 3.1 Kategori dan berkas

- Kategori baru `angka-simbol`, nama tab **"Angka & Simbol"** (cocok dengan gaya tab yang ada, `openAccDialog`
  2528-2534), didaftarkan oleh berkas baru `games/data/bengkel-symbols.js` memakai `BengkelAccessories.register(...)`
  (`bengkel-accessories.js:71`). Tag `<script defer>` ditaruh sesudah `bengkel-accessories-sheet1.js`
  (`bengkel-balok.html:19`) dan token versi dinaikkan di semua tag (token `?v=` sekarang `v66.18-20261220a`).
- Tab menjadi urutan terakhir; tab pertama tetap "Bentuk dasar" (`accCat = 'shapes'`, `:2246`).
- Berkas bersumber dari **satu spesifikasi** di `tools/build-bengkel-symbols.py` (bagian 3.5), dan berkas JS-nya
  **dihasilkan** (kepala "GENERATED", sama seperti `bengkel-accessories-sheet1.js`), tidak ditulis tangan.

### 3.2 21 item

Urutan di kisi (ramah anak: 1 sampai 9, 0, lalu tanda), urutan referensi dapat dipulihkan dengan satu larik.

| id | nama (aria-label) | w x h (sel) | warna awal |
|---|---|---|---|
| `sym-1` ... `sym-9`, `sym-0` | Angka satu ... Angka sembilan, Angka nol | digit 0,74 x 1,0 (angka 1: 0,60 x 1,0) | siklus 6 warna palet game: `#e63946`, `#f4a261`, `#f4c430`, `#2a9d8f`, `#1e7a3c`, `#2563eb` |
| `sym-plus` | Tanda tambah | 0,9 x 0,9 | `#c2410c` |
| `sym-minus` | Tanda kurang | 0,9 x 0,34 | `#c2410c` |
| `sym-times` | Tanda kali | 0,9 x 0,9 | `#c2410c` |
| `sym-divide` | Tanda bagi | 0,9 x 0,9 | `#c2410c` |
| `sym-equals` | Tanda sama dengan | 0,9 x 0,74 | `#c2410c` |
| `sym-less` | Lebih kecil dari | 0,66 x 0,9 | `#c2410c` |
| `sym-greater` | Lebih besar dari | 0,66 x 0,9 | `#c2410c` |
| `sym-dot` | Titik | 0,44 x 0,44 | `#c2410c` |
| `sym-caret` | Pangkat (tanda topi) | 0,8 x 0,5 | `#c2410c` |
| `sym-root` | Akar kuadrat | 0,9 x 1,0 | `#c2410c` |
| `sym-infinity` | Tak terhingga | 1,1 x 0,56 | `#c2410c` |

Semua id memenuhi `^[a-z0-9-]{1,40}$` (`bengkel-balok-core.js:174` dan `bengkel-accessories.js:63`). Semua warna
awal sudah ada di palet game (`bengkel-accessories.js:42-60`): tidak ada ungu, navy, neon. Tinggi 1,0 sel = satu
balok, jadi angka skala 100 % sama tingginya dengan satu balok.

Nama tidak memakai kata terlarang. Teks tombol "Angka satu" dibacakan lewat `say()` seperti item lain
(`selectAcc`, `bengkel-balok.js:2322-2326`).

### 3.3 Cara gambar: VEKTOR, bukan WebP

Alasan: tajam di semua zoom (skala sampai 1000 %, `ACC_MAX`), warna dapat diganti, 0 berkas (offline dan ratchet
gambar berat tidak tersentuh), garis tepi tinta dapat dihitung. WebP 192 px akan buram di 1000 % dan tidak bisa
diwarnai ulang.

Aturan gaya (satu-satunya sumber: tabel konstanta di spesifikasi, dipakai generator dan renderer):

1. Glif = **garis tengah (skeleton)** yang digambar dengan tebal `SW` ujung dan sambungan bulat
   (`lineCap = lineJoin = 'round'`). `SW` = 0,30 sel untuk semua angka dan tanda; `-` memakai 0,34.
   Skeleton dalam kotak item dikurangi `SW/2` di tiap sisi (supaya ujung bulat tidak keluar kotak item).
2. Bagian yang menebal (titik, titik pada `÷`, gelembung wajah) berupa elips terisi, ikut di dua lintasan.
3. **Dua lintasan** supaya garis tepi menyatu tanpa sambungan di dalam: lintasan 1 menggambar semua stroke dan
   elips dengan warna **tinta** `#2b1d14` (`INK`, `bengkel-balok.js:129`) selebar `SW*z + 2*OL`; lintasan 2
   menggambar bentuk yang sama selebar `SW*z` dengan warna aksesori. `OL = max(1.5, 0,045*z)` px.
4. **Tanpa putih**: tidak ada warna `#fff`/`#fffaf0` di tepi. Tepi selalu tinta. Hukum S3c memeriksanya per piksel.
5. Warna isi bebas (pemilih warna, 5.5); tepi tetap tinta (tidak diturunkan dari isi), supaya terbaca di semua
   warna. Ini berbeda dari bentuk dasar yang memakai `darker(color)` (`:2258`); bentuk dasar tidak diubah.
6. Koordinat dalam sel, titik asal di pusat kotak item, y ke bawah; dibangun langsung dalam px dari `w`, `h`
   (sama seperti `unit()` di `bengkel-accessories.js:16-18`), lebar stroke tidak ikut terskala.
7. Tanpa emoji, tanpa karakter font di aset: glif digambar dari skeleton, bukan `fillText`. Font hanya dipakai
   **sebagai alat uji** (bagian 8, S3b) dan tidak dikirim.

Skeleton asli (bukan salinan berkas atau glif aplikasi referensi): dirancang dari awal di spesifikasi generator.
Digit: kotak skeleton x di [-0,22, 0,22], y di [-0,35, 0,35] (kotak item 0,74 x 1,0 dikurangi `SW/2` = 0,15).
Garis besarnya:

- `0`: elips utuh (rx 0,22, ry 0,35). `1`: tiang tegak, bendera pendek ke kiri-atas, kaki datar di dasar.
- `2`: busur atas lalu diagonal ke kiri-bawah lalu alas datar. `3`: dua busur berpunggung ke kanan, bertemu di tengah.
- `4`: diagonal dari atas ke kiri, palang datar, tiang tegak yang memotong. `5`: atap datar, tiang kiri pendek,
  busur bawah ke kanan. `6`: busur dari kanan-atas ke kiri lalu gelung tertutup di bawah. `7`: atap datar lalu
  diagonal ke kiri-bawah. `8`: dua gelung bertumpuk, gelung bawah sedikit lebih besar. `9`: kebalikan `6`
  diputar setengah putaran.
- Tanda: `+` dua palang tegak lurus; `-` satu palang; `x` dua diagonal; `÷` palang dengan satu titik di atas dan satu
  di bawah (elips penuh r 0,12); `=` dua palang sejajar; `<` `>` dua diagonal bersudut; `.` elips penuh r 0,22;
  `^` dua diagonal naik bertemu di puncak; `√` kait kecil, turun, naik panjang, atap datar ke kanan; `∞` dua
  gelung berpotongan di tengah.

Cara menghadapinya jujur: bentuk yang tepat ditetapkan di generator dan **dilihat** pada lembar kontak render
(bagian 8, S3d), bukan dijanjikan dari kata-kata di atas.

### 3.4 Registry dan data item

Tiap item: `{ id, name, color, w, h, draw(ctx, w, h, color), glyph: { skel, sw }, face: { x, y, s } }`.
`draw` dan metadata `face` dibuat generator. Registry menerima kunci tambahan (`{ color: '#c2410c', w: 1, h: 1, ...item }`
`bengkel-accessories.js:73`), jadi `glyph` dan `face` lewat tanpa mengubah registry. Item **tanpa** `hold`.

### 3.5 Generator `tools/build-bengkel-symbols.py`

Pola sama dengan `tools/build-bengkel-accessories.py`: satu sumber, hasil dapat diulang, `--check` keluar 1 bila ada
berkas keluaran berbeda dari bangunan ulang (`build-bengkel-accessories.py:5-8`).
- Masukan: tabel skeleton + konstanta (bagian 3.3), tabel anchor wajah (4.2).
- Keluaran: `games/data/bengkel-symbols.js` dan 21 raster acuan 256 px (`tools/fixtures/symbols/<id>.png`), digambar
  dengan Pillow oleh **kode terpisah** dari renderer browser (cakram bulat disusun di sepanjang skeleton), dipakai
  hukum S3a. Raster acuan kecil (satu kanal), berkas uji, bukan aset game.
- `--check` juga memverifikasi anchor wajah (S4a) dan bahwa tidak ada `#fff` di kode `draw`.

## 4. Versi animasi: wajah custom pada simbol

### 4.1 Prinsip

Simbol dengan wajah menjadi **tokoh**: ia bernapas, mengedip, melirik jari, bicara saat disentuh. Simbol tanpa wajah
tetap diam. Wajah dipasang oleh **alat Wajah yang sudah ada** (daftar wajah yang sama: A 72 wajah gambar, B dan C
wajah foto lembar owner, wajah buatan sendiri), tidak ada alat baru.

Wajah **tidak** memakai stamp `face-custom` terpisah (butuh sel balok, `bengkel-balok.js:2735`, core
`:198`) dan tidak menjadikan simbol "balok". Wajah disimpan **di dalam stamp simbol** sebagai kunci opsional `face`
(4.3). Dengan itu wajah ikut pindah, putar, balik, skala, hapus, gandakan, lapis, undo dan jatuh bersama simbolnya
tanpa kode sinkron baru.

### 4.2 Tabel anchor wajah per glif

Wajah digambar oleh `drawFaceParts`/`drawPicFace` di kotak satuan 0..1 (bagian 2.2), lalu diletakkan dengan
`translate(x, y); scale(s)` di koordinat kotak item (sel, pusat 0,0, y ke bawah; `s` = sisi kotak wajah dalam sel).
Mata wajah standar: pusat di x=0,5 ± 0,2, jari-jari kira-kira 0,155, y=0,38; mulut sekitar y=0,62-0,70
(`bengkel-balok.js:579`; jari-jari mata 0,155 pada wajah vektor `:638`). Jadi wajah standar menempati kira-kira 0,71·s lebar (mata ±0,2 + jari-jari 0,155) dan 0,55·s tinggi.

Nilai **awal** (dari rancangan skeleton di atas; generator memeriksa dan mempersempit `s` bila perlu, hukum S4a):

| glif | x | y | s | catatan penempatan |
|---|---|---|---|---|
| `0` | 0 | -0,02 | 0,62 | di lubang; mata di atas kertas berbingkai putih mata, tinta di tepinya |
| `1` | 0,02 | -0,08 | 0,55 | pada tiang atas |
| `2` | 0 | -0,16 | 0,58 | di perut busur atas |
| `3` | 0,02 | -0,02 | 0,60 | di persimpangan dua busur |
| `4` | -0,03 | -0,12 | 0,50 | di segitiga tertutup |
| `5` | 0,02 | 0,12 | 0,58 | di perut bawah |
| `6` | 0 | 0,14 | 0,60 | di gelung bawah |
| `7` | 0,04 | -0,20 | 0,50 | di bawah atap |
| `8` | 0 | 0,14 | 0,55 | di gelung bawah (lebih besar) |
| `9` | 0 | -0,14 | 0,60 | di gelung atas |
| `+` | 0 | 0 | 0,50 | di persilangan |
| `-` | 0 | 0 | 0,46 | di palang (palang 0,34 tebal) |
| `x` | 0 | 0 | 0,50 | di persilangan |
| `÷` | 0 | 0 | 0,46 | di palang, di antara dua titik |
| `=` | 0 | 0 | 0,50 | di antara dua palang |
| `<` | 0,08 | 0 | 0,45 | dekat sisi lebar |
| `>` | -0,08 | 0 | 0,45 | dekat sisi lebar |
| `.` | 0 | 0 | 0,40 | titik besar |
| `^` | 0 | 0,08 | 0,36 | di bawah puncak |
| `√` | 0,12 | 0 | 0,50 | di bawah atap |
| `∞` | 0 | 0 | 0,40 | di persilangan |

Aturan yang membuat tabel ini dapat diuji dan bukan selera (S4a): untuk wajah standar (`FACE_PRESETS[0]`, mata
`round`, mulut `smile`), dua cakram mata dan titik tengah mulut harus **berada di dalam lambung cembung
(convex hull) siluet glif**, dan garis tinta glif tidak boleh tertutup mata lebih dari 35 % luas kotak mata.
Mata berada di atas isi glif atau di atas lubangnya; mata punya sklera putih dan tepi tinta, jadi tetap terbaca di
atas kertas. Wajah dengan bagian lebar (kacamata hitam, penutup mata, topi di atas kepala, kumis) boleh keluar dari
glif; itu **diterima** dan tidak dipotong (aksesori tidak pernah dipotong, `bengkel-balok.js:2243-2244`).

### 4.3 Data (perubahan skema) dan migrasi

Stamp simbol berwajah:

```
{ key:'acc', vector:'acc', x, y, hue, brightness, cells:[[0,0]],
  acc:'sym-3', ox, oy, s, rot, flip, z, color,
  face: { parts: { eye, mouth, brow, topper, cheek, pic? }, t: <int detik, opsional> } }
```

- `face.parts` divalidasi oleh `core.validParts` yang sudah ada (`bengkel-balok-core.js:183-189`).
  `face` hanya sah pada stamp `acc`, dan hanya bila `acc` berawalan `sym-` (simbol). Aturan baru di `validAcc`:
  `stamp.face === undefined || (typeof stamp.face === 'object' && validParts(stamp.face.parts) && /^sym-/.test(stamp.acc))`.
- **Versi: tidak menaikkan `v`.** `core.restore` menolak `v !== 1` dan memberi karya kosong
  (`bengkel-balok-core.js:209`, `:216`), lalu `save()` menimpa slot dengan karya kosong itu
  (`bengkel-balok.js:1457-1460`). Cache PWA offline bisa menyajikan halaman lama; `v: 2` berarti **kehilangan karya
  anak** pada halaman lama. Jadi `v` tetap 1 dan perubahannya **hanya penambahan kunci opsional**. Penanda skema
  ditambahkan sebagai kunci tingkat atas opsional `sx: 1` (simbol-berwajah) yang hanya ditulis bila ada paling
  sedikit satu stamp `face` pada simbol; halaman lama mengabaikannya (JSON.parse biasa) dan `restore` tidak memeriksanya.
- **Migrasi:** tidak ada yang perlu diubah pada simpanan lama; stamp tanpa `face` identik byte demi byte
  (S7). Normalizer `migrateAcc` (di `restore`): hanya membuang `face` yang tidak sah (parts rusak) **tanpa**
  membuang stamp-nya, dengan catatan konsol nol (bukan error), supaya satu bagian rusak tidak mengosongkan karya.
- **Maju-mundur:** halaman lama membuka simpanan baru: id `sym-*` tidak dikenal, digambar sebagai kotak putus-putus
  (`bengkel-balok.js:2270`), `face` dan semua kunci tetap ada di objek stamp (`restore` mengembalikan stamp apa
  adanya, `bengkel-balok-core.js:211`; `patch` memakai penyebaran objek), jadi menyimpan ulang dari halaman lama
  tidak menghapusnya. Dibuktikan di S7b dengan pohon commit `03f4d53a`.
- Batas ukuran: satu stamp berwajah sekitar 300 byte; batas `STAMP_LIMIT` 5000 (`bengkel-balok-core.js:8`) tidak
  berubah, jadi simpanan terburuk < 1,5 MB, di bawah ruang localStorage per anak yang dipakai `avatarScopedSet`.
  (Ruang tepat per peramban tidak dijanjikan; dicatat di bagian risiko.)

### 4.4 Menempel dan melepas wajah

Menempel:
1. Alat Wajah aktif dan satu wajah dipilih di lembar (`pendingFace`), sama seperti sekarang.
2. Ketuk di atas simbol. `placeFace` (`bengkel-balok.js:2735`) diubah: **sebelum** menolak "Ketuk balok untuk
   menempelkan wajah", periksa `accAt(p)` terbatas pada item `sym-*`. Bila simbol berada di titik itu, wajah
   ditempel pada simbol itu, bukan pada balok. Bila ada balok dan simbol di titik yang sama, yang **digambar paling
   atas** menang (aksesori digambar sesudah balok, `:868`), jadi simbol menang; konsisten dengan yang terlihat.
3. Satu langkah undo (`step`). Simbol yang sudah punya wajah: wajah baru **mengganti** wajah lama (satu langkah).
4. Umpan balik sama seperti wajah di balok: pop `POP_MS`, tawa `LAUGH_MS` (1300 ms), cincin dan percikan, nada 523,
   `say('Wajah ... menempel di simbol Angka tiga.')`. Dengan gerak berkurang: tanpa percikan, tawa jadi mata senang
   saja (4.5).

Melepas:
- Tombol baru `#acc-unface` ("Lepas wajah", 48 px) di `#acc-handle`, tampil hanya bila simbol terpilih berwajah.
  Ia menghapus kunci `face` (satu langkah undo). Tombol "Hapus" yang ada tetap menghapus seluruh simbol.
- Wajah juga bisa diganti lewat alat Wajah (langkah 3).
- Memilih: ketuk simbol berwajah di alat Aksesori memilih **simbol** (tombol aksesori), bukan wajah. Ukuran wajah
  mengikuti `s` anchor dan tidak punya kendali sendiri di v1 (ukuran wajah = ukuran simbol, supaya tidak ada dua
  skala yang bisa tidak cocok).

Hal yang terjadi bila simbol digerakkan: wajah ada di dalam `drawAcc` (`bengkel-balok.js:2272-2281`), setelah
`translate`, `rotate`, `scale(-1,1)` (balik), jadi ikut semuanya. Balik: **posisi** mata dipantulkan, tetapi gambar
wajah **tidak** dibalik (angka yang dibalik tetap memakai wajah tegak). Putar: wajah ikut miring bersama glif
(itu tokohnya miring). Pantulan wajah dibuat dengan menggambar wajah **di luar** `scale(-1,1)`: titik pusat
dihitung `x_anchor * (flip ? -1 : 1)`.

### 4.5 Gerak hidup simbol berwajah

Dihitung oleh satu fungsi murni baru `symAnim(stamp, now, calm)` yang mengembalikan
`{ lift, sx, sy, shear, hop, face }`. Memakai fungsi yang sudah ada, bukan jadwal baru:

| Gerak | Normal | Gerak berkurang |
|---|---|---|
| Napas | `beat = sin(now/520 + fase)`; naik `0,03 * tinggi`, skala y `1 + beat*.012`, x `1 - beat*.012` (nilai `drawBody` `bengkel-balok.js:921-922`, `:954`), tumpuan di dasar glif | periode dua kali (`now/1040`), amplitudo **0,25x** (naik `0,0075 * tinggi`, skala `.003`) |
| Goyang | geser `sin(now/900 + fase) * .02` di sekitar kaki (seperti `swayOf` `:1040`) | **0** (diganti napas lembut di atas) |
| Kedip | `beat().blink` (2-6 dtk, 160 ms) lewat `faceState` | kedip **tetap ada** tetapi pelan: tiap 5 dtk, 320 ms, tutup sebagian (`blink >= .35`), tanpa kedip cepat |
| Lirik | `beat().pupil` seperti sekarang; mata ikut jari lewat `gaze` (`:955-958`) bila jari di kertas | lirik acak **dimatikan**; ikut jari **tetap ada** (itu jawaban atas sentuhan, bukan gerak sendiri) |
| Bicara, menguap | `beat().open` | **dimatikan**; hanya "bicara" saat disentuh (mulut buka sedang 900 ms) |
| Pop saat ditempel | `POP_MS` 160 ms | memudar masuk (opasitas), tanpa skala |
| Lompat | tap pada simbol terpilih: `hops` 420 ms, `0,28*z` (`:922`) | satu denyut skala 1,0 ke 1,04 ke 1,0, 300 ms |
| Tawa saat ditempel | `LAUGH_MS` 1300 ms (`faceState`) | mata senang statis 1300 ms |

- Fase unik per simbol: `mix32(stamp.x + stamp.z, stamp.y)` (`:602`), jadi dua simbol dengan jangkar sama tidak
  berkedip serentak (`beat` hanya memakai `x`,`y`; `z` ditambahkan karena `z` selalu unik per aksesori, `accTop`
  `:2306`, `accLayer` `:2371-2389`).
- Menyapa jari: `drawFace.look` diatur sebelum menggambar wajah dan dikosongkan sesudahnya (pola `:955-961`).
- Menyentuh simbol berwajah (memilihnya) membuatnya "mengucapkan namanya": `say(name)` yang sudah ada
  (`selectAcc`, `:2322-2326`) ditambah `talk.set(stamp, now + 900)` sehingga mulutnya bergerak.
- **Bingkai hidup.** `live()` sekarang butuh `!reduced()` (`:969-973`). Diubah menjadi: hidup bila ada simbol
  berwajah **di layar**; kecepatan `time - last > 30` ms normal dan `> 80` ms (sekitar 12 fps) bila gerak
  berkurang. Perilaku `live()` untuk balok, pola 4 dan tokoh balok tidak berubah (gate PRD-82 `:496` memeriksa
  `reduced()` pada JS dan CSS, tidak berubah).
- Tab tidak terlihat: `document.hidden` menghentikan (sama seperti sekarang). Simbol di luar layar tidak dihitung
  (cek kotak sebelum `symAnim`).
- Tanpa kedip dan napas pada simbol **tanpa** wajah: `symAnim` tidak dipanggil, `drawAcc` mengikuti jalur lama.

### 4.6 Tidak berlaku atau dipilih tidak

- **Pegang tangan (PRD-97 fase 3): tidak berlaku.** Simbol tidak punya `hold`, jadi `holdsOf` melewatinya
  (`:2416-2417`). Simbol berwajah **tidak punya lengan dan kaki**; ia karakter datar. Alasan: lengan dua ruas
  (`solveArm`, `:2434`) dan kaki disusun dari baris balok (`limbs` `:914-918`); glif tidak punya "baris". Menambah
  lengan adalah fase tersendiri bila owner menghendaki, tidak di PRD ini.
- **Menjadi bagian tokoh balok:** simbol yang jangkarnya dalam 1,5 sel dari balok ikut pindah, jatuh dan terbelah
  bersama balok (`accAnchor`, `:2292-2300`; core: dekorasi ikut balok di bawah sel pertamanya, `bengkel-balok-core.js:141-145`).
  Simbol berwajah **tidak** dihitung sebagai wajah tokoh (`isFace`, `:711` hanya melihat vektor `face-*`) dan tidak
  masuk `census` (`:1463`), jadi tokoh balok yang ada tidak berubah perilakunya karena simbol berwajah di dekatnya.
- **Menghitung:** simbol tidak menghitung dan tidak menambah jumlah balok (label Angka tetap satu-satunya penghitung).

## 5. Interaksi

### 5.1 Menaruh

Sama dengan aksesori lain: ketuk item di lembar lalu ketuk kertas (`armAcc`, `placeAcc`), atau seret dari lembar
ke kertas (`beginAccDrag`, `endAccDrag` `:2555-2604`). Tidak ada kode baru; item dari registry langsung bekerja.
Pintasan baru: tidak ada (frekuensi rendah, tidak perlu).

### 5.2 Pindah, putar, balik, hapus, undo

Tidak berubah: seret 1:1 (`:1924`), putar 15 derajat dengan tombol (`ACC_EDITS` `:2337-2343`), balik, gandakan,
hapus (`:2363`), lapis (`:2371`). Semua satu langkah undo (`step`, `:2307`). Dengan gandakan, wajah ikut
(`accDuplicate` menyalin stamp lengkap, `:2357`).

### 5.3 Ubah ukuran dengan cubit (BARU)

Sekarang hanya tombol - dan + (kali 1,25 dan 0,8). Baru: dengan satu simbol terpilih dan alat Aksesori, **cubit dua
jari di dekat simbol** mengubah `s` 1:1, mengikuti pola `faceResize` (`:1892-1897`, `:1907-1911`), dijepit di
`ACC_MIN` dan `ACC_MAX` (`accScale` `:2336`), satu langkah undo untuk satu cubitan. Cubit jauh dari simbol tetap
memperbesar kamera. Berlaku untuk **semua** aksesori (bukan hanya simbol), karena satu alat tidak boleh punya dua
perilaku; ini keputusan yang diumumkan, dan dicek di S9. Putar dua jari: ditunda (tombol 15 derajat cukup; risiko
salah tafsir dengan cubit).

### 5.4 Z-urut dengan balok

Tidak berubah: aksesori di atas balok dan wajah, urut menurut `z` (`:862-869`). Simbol berwajah digambar dengan
simbolnya; wajah balok di bawahnya tidak tertutup oleh nama atau aura simbol.

### 5.5 Warna: pemilih (menyelesaikan "belum ada pemilih")

Pemilih warna aksesori belum ada (bagian 2.1). Simbol tanpa warna yang bisa diganti kurang berguna (angka 5
warna). Rancangan: saat alat Aksesori aktif dan satu simbol terpilih, **`#pots` dan slider `#hue`/`#brightness`
yang sudah ada** mengubah warna simbol itu lewat `color(h, b)` (`:90`) menjadi `#rrggbb`, disimpan di
`stamp.color` (`core.patch`, seperti `accColor` `:2462-2469`), satu langkah undo per lepas jari. Alasan memakai yang
ada: tidak ada kontrol baru yang harus dipelajari anak; kendali sudah 48 px. Risiko: pot juga mengatur tinta
balok berikutnya (`ink()` `:1391`); saat simbol terpilih, tinta balok **tidak** ikut berubah (lihat risiko R5).
Bila uji menunjukkan panel warna tidak terjangkau di alat Aksesori, jalan cadangan: baris 8 warna di `#acc-handle`.
Hukum S10.

### 5.6 Aksesibilitas

- Target sentuh: tiap tombol lembar dan pegangan >= 48 px (gate A9 sudah memeriksanya `qa-bengkel-accessories.mjs:401`);
  hukum S11 memeriksa `#acc-unface` dan tombol baru.
- `aria-label` Indonesia di tiap item ("Angka tiga"), tab `role="tab"` (`:2531`), `say()` membacakan nama.
- Warna bukan satu-satunya pembeda: bentuk glif sendiri yang menjadi pembeda; anak tidak harus melihat warna.
- Gerak berkurang: bagian 4.5. Tidak ada efek kedip cepat (kedip normal 160 ms tidak lebih dari tiga kali per detik).
- Tidak ada emoji di teks, label, atau simbol (S11).

## 6. Anggaran performa, offline, simpanan

- Gambar simbol per bingkai: dua stroke per glif, <= 40 segmen. Anggaran terukur: 100 simbol di zoom 60 px, biaya
  loop `drawAcc` median <= 4 ms di headless (S12). Bila terlampaui, tambah cache bitmap per (id, warna, ukuran,
  dpr) berukuran <= 256 px dengan batas 300 entri (pola `tile()` `:787-807`), dan gambar vektor langsung di atas
  256 px; tidak ditambahkan sebelum diukur.
- Simbol berwajah beranimasi: 20 simbol hidup <= 6 ms per bingkai di headless; bila terlampaui, hanya yang terlihat
  di layar yang dihitung dan frame turun ke 20 fps. Simbol berwajah gambar (`pic`) memakai `blit` dari atlas yang
  sama dengan wajah balok (`atlasFor` `:518`): tidak ada aset baru.
- Offline: nol berkas aset baru. `bengkel-symbols.js` masuk `games/data/offline-manifest.json` lewat
  `tools/build-offline-manifest.mjs` (halaman ini sudah terdaftar `bengkel-balok.html`, entri
  `games/data/offline-manifest.json:40470`); hukum S12b: manifest sesudah `--check` memuat berkas itu, dan halaman
  memuat simbol dengan jaringan mati.
- Simpanan: nol berkas baru, stamp 250-300 byte, batas `STAMP_LIMIT` tidak berubah. Fixture lama di S7.
- Token versi: seluruh tag `?v=` di `bengkel-balok.html` dinaikkan bersamaan (`:13-24`), supaya tidak ada campuran
  skrip lama dan baru.

## 7. Risiko dan batas jujur

| # | Risiko | Penanganan |
|---|---|---|
| R1 | Anchor wajah: tabel 4.2 adalah nilai awal dari rancangan, belum dilihat di layar | S4a mekanis (lambung cembung) dan S3d lembar kontak dilihat sebelum rilis; angka diperbaiki di generator |
| R2 | Glif terbaca sebagai angka yang salah (3 vs 8, 6 vs 9) | S3b klasifikasi terhadap font uji; S3d dilihat |
| R3 | Seni "mirip aplikasi referensi" | seni dirancang dari skeleton sendiri; hanya **daftar bentuk** dan gaya tebal-bulat yang diadopsi; tepi putih tidak dipakai; tidak ada berkas dari aplikasi |
| R4 | `live()` diubah (gerak berkurang menyalakan bingkai) bisa menggeser gate lama | S13 menjalankan semua gate; perubahan terbatas pada kondisi `need` untuk simbol berwajah |
| R5 | Pot warna saat simbol terpilih mengubah tinta balok berikutnya | di alat Aksesori dengan simbol terpilih, pot hanya mengubah simbol; diuji S10 |
| R6 | Cubit pada aksesori mengubah perilaku kamera lama | hanya bila satu aksesori terpilih dan titik cubit dalam kotaknya (+8 px); cubit lain tetap kamera; S9 |
| R7 | Save v1 tanpa `sx`: halaman lama menaruh `face` di kotak putus-putus | diterima; tidak ada kehilangan data (S7b) |
| R8 | Ruang localStorage penuh | tidak berubah dari sekarang (`avatarScopedSet` mengembalikan status); tidak diukur ulang di PRD ini |
| R9 | Beberapa sesi paralel menyentuh `bengkel-balok.js` yang sama | PRD-97 fase 4-5 juga menyentuh berkas itu; merge diperiksa per fase, tiap sesi hanya mengubah berkas sendiri |
| R10 | iOS asli tidak ada di sini | performa dibuktikan di headless dan diukur, tidak dijanjikan untuk iOS |

Batas jujur:
- Tidak ada video yang menunjukkan cara wajah duduk di angka di aplikasi referensi; rancangan animasi (bagian 4)
  berasal dari sistem hidup Bengkel, bukan dari referensi.
- Simbol berwajah tidak punya tangan dan kaki; tidak memegang benda (4.6).
- Ukuran wajah di simbol ikut ukuran simbol; tidak ada skala wajah sendiri.
- Tidak ada redo di Bengkel; PRD ini tidak menambahnya.
- Putar dua jari ditunda.
- Anchor wajah dijamin muat untuk wajah standar saja; wajah lebar boleh keluar dari glif.
- Kualitas rupa glif (apakah bagus, bukan hanya terbaca) tetap penilaian mata; owner dapat mengoreksi angka
  skeleton di generator dan membangun ulang.

## 8. Hukum dan bukti (headless, merah dulu di pohon lama)

Semua dijalankan di peramban headless lewat gate baru `tools/qa-prd101-bengkel-simbol.mjs`, ditulis dari kontrak ini
**sebelum** fitur ada (seperti `qa-bengkel-accessories.mjs`, kepala berkas), dengan server di port bebas (bukan
8081 dan bukan 8166) dan kunci peramban bersama:
`TMPDIR=$HOME/.cache/qa-tmp flock -w 3500 /tmp/claude-1000/kereta-browser.lock timeout 900 env QA_BASE=http://127.0.0.1:<port> node tools/qa-prd101-bengkel-simbol.mjs`
(pola `qa-bengkel-accessories.mjs:3-8`). Tiap hukum berjalan walau hukum sebelumnya gagal. Tiap hukum punya mutasi
yang sengaja membuatnya merah; hukum yang tidak bisa merah tidak dipercaya.

| Hukum | Klaim | Bukti | Merah di pohon lama karena |
|---|---|---|---|
| **S1** | 21 simbol ada | `BengkelAccessories.items('angka-simbol')` panjang 21, id tepat yang di 3.2, `name` Indonesia, tab "Angka & Simbol" ada di dialog | kategori belum ada: 0/21 |
| **S2** | tiap simbol tergambar tidak kosong di 3 zoom | tiap id ditaruh di zoom 12, 36, 72 (batas `ZOOM_MIN`, `ZOOM_MAX` `:13`); piksel non-kertas dalam kotaknya >= 12 % luas kotak dan >= 1 piksel tinta; 63 pemeriksaan | item tidak ada; mutasi `SW=0` merah |
| **S3a** | bentuk cocok dengan acuan generator | raster `draw` 256 px vs `tools/fixtures/symbols/<id>.png`: IoU >= 0,8 untuk 21 | tidak ada glif; mutasi skeleton `3` digeser merah |
| **S3b** | terbaca (independen dari generator) | 10 angka vs font Nunito Bold (`~/.local/share/fonts/Nunito.ttf`, alat uji, tidak dikirim): tiap angka paling mirip dirinya sendiri, selisih terbaik dan kedua >= 0,03; 11 tanda vs 11 acuan: tiap tanda paling mirip dirinya | mutasi `3` dibuat mirip `8` gagal di S3b |
| **S3c** | tanpa garis putih | tiap piksel tepi luar (alfa > 0 bersebelahan alfa 0) punya luma < 80; 0 piksel > 200 pada cincin tepi; kode `draw` tak mengandung `#fff`/`#fffaf0` | mutasi tepi putih gagal |
| **S3d** | dilihat | lembar kontak 21 simbol x 3 zoom, tersimpan di `QA_SHOTS`, saya lihat sebelum rilis | (bukti visual, bukan angka) |
| **S4a** | anchor wajah muat | untuk 21 glif: dua cakram mata dan titik mulut wajah standar dalam lambung cembung; tinta tertutup mata <= 35 % | mutasi anchor `s` x 2 gagal |
| **S4** | wajah pada simbol benar-benar menempel | dengan ketukan nyata: alat Wajah, pilih wajah, ketuk simbol: stamp memiliki `face.parts`, bukan stamp `face-custom`; hitung stamp bertambah 0; satu langkah undo | pohon lama: "Ketuk balok untuk menempelkan wajah" (`:2737`), tidak menempel |
| **S5** | wajah bergerak (normal) | simbol `sym-8` berwajah, zoom 72, ambil 200 bingkai kanvas tiap 30 ms selama 6 dtk: selisih piksel dalam kotak mata > 0 di >= 1 bingkai (kedip) **dan** kotak batas glif bergeser >= 1 px (napas) | tidak ada animasi |
| **S5b** | gerak berkurang lebih lembut, tidak nol | emulasi `prefers-reduced-motion: reduce`: selisih piksel mata > 0 dalam 12 dtk (kedip pelan ada); pergeseran napas > 0 dan <= 0,35 x nilai S5; jumlah render per detik <= 14 (seam `BengkelView.symFrames`) | pohon lama: `live()` berhenti: 0 |
| **S5c** | mengikuti jari | gerak pointer ke kiri dan kanan: posisi pupil (seam `BengkelView.symFace()`) berubah menurut arah | tidak ada |
| **S6** | simpan lalu muat ulang identik | taruh 5 simbol, 2 berwajah, ubah warna dan ukuran, `reload`: `render_game_to_text().accs` dan `JSON.stringify(state.stamps)` identik | tidak ada simbol |
| **S7** | simpanan lama tidak berubah | fixture `tools/fixtures/bengkel-save-v66.18.json` dibuat dari pohon `03f4d53a` (12 bentuk, gambar, wajah, label Angka, balok): dimuat di pohon baru, `stamps` identik (deep-equal), hash piksel kanvas sama pada gerak berkurang (render statis) | tidak merah pada fixture lama (hukum ini harus **hijau** di pohon lama dan baru; merahnya dibuktikan dengan mutasi yang membuang satu kunci) |
| **S7b** | maju-mundur | simpanan baru (simbol + wajah) dimuat di pohon `03f4d53a`: 0 galat halaman, stamp lain utuh, simbol tampil kotak putus-putus; simpan ulang dari pohon lama: kunci `face` masih ada | mutasi: `restore` yang membuang kunci tak dikenal gagal |
| **S8** | undo | taruh, tempel wajah, warnai, hapus = 4 langkah; 4 undo kembali ke keadaan awal persis (deep-equal) | tidak ada |
| **S9** | interaksi nyata | ketukan nyata (bukan evaluasi): menaruh dengan ketuk dan dengan seret, pindah, cubit mengubah `s` 1:1 (+/- 2 %), cubit jauh dari simbol mengubah kamera, putar, balik, gandakan membawa wajah, hapus; z-urut di atas balok | cubit aksesori belum ada |
| **S10** | warna | pot dan slider mengubah warna simbol terpilih, bukan tinta balok; 1 langkah undo | tidak ada pemilih |
| **S11** | kualitas | di 390x844, 1000x657, 844x390 dan 2000x1314 (tablet): semua tombol lembar dan pegangan >= 48 px, pegangan di atas kertas, 0 emoji, 0 galat halaman, 0 `console.error`, tidak ada kata "bounce" atau "spring" di teks anak | `#acc-unface` belum ada |
| **S12** | performa | 100 simbol: loop `drawAcc` median <= 4 ms; 20 simbol hidup <= 6 ms/bingkai; angka diukur dan dicetak | tidak ada simbol |
| **S12b** | offline | `build-offline-manifest.mjs --check`: halaman memuat `bengkel-symbols.js`; dengan jaringan dimatikan (`setOfflineMode`) halaman memuat dan 21 simbol ada | berkas belum ada |
| **S13** | gate lama tidak berubah | `qa-bengkel-accessories` (A1-A9, 11/11), `qa-bengkel-hold` (5/5), `qa-bengkel-bgm`, `qa-bengkel-pic-faces`, `qa-bengkel-reward`, `qa-prd62`, `qa-prd82`, `qa-prd84`, `qa-prd85`, `qa-prd86`, `qa-prd88`, `test-bengkel-core.mjs`: hasil sama dengan baseline v66.18 yang dijalankan **sebelum** perubahan; bila `qa-bengkel-stuck` ada di pohon utama, juga | gate dijalankan sebelum dan sesudah, perbedaan dilaporkan |

Aturan bukti: tiap hukum dibuktikan dengan satu baris keluaran yang dikutip (angka, waktu, kode keluar); semua
yang visual berupa tangkapan layar yang **saya lihat**. Gate yang lulus tetapi hasil yang tampak salah
(kegagalan yang diingat dari kalkulator kosong) dicegah oleh S3d dan S9 yang melihat dan mengetuk hasil sebenarnya.

Pemeriksaan tambahan yang bukan hukum bernilai angka: `tools/build-bengkel-symbols.py --check` (hasil tidak basi,
bagian 3.5) dan pengecekan konsol: 0 pesan error, 0 `pageerror`.

## 9. Rilis bertahap

Penomoran: PRD-97 menyimpan v66.19 untuk fase 4-5 yang belum dikerjakan (`PRD-97:310-313`). PRD ini memakai versi
berikutnya yang kosong saat dikerjakan; di bawah ditulis `V+1`, `V+2`, `V+3`.

| Fase | Isi | Hukum |
|---|---|---|
| `V+1` Simbol statis | `bengkel-symbols.js`, generator, 21 simbol vektor dengan tinta, tab "Angka & Simbol", offline | S1, S2, S3a-d, S6 (tanpa wajah), S7, S7b, S12, S12b, S13 |
| `V+2` Wajah hidup | `face` di stamp, `validAcc`, tempel/lepas, `symAnim`, bingkai gerak berkurang, `#acc-unface` | S4, S4a, S5, S5b, S5c, S6, S8 |
| `V+3` Cubit dan warna | cubit mengubah ukuran aksesori, pemilih warna (pot) | S9, S10, S11 |

Tiap rilis berlalu bila: hukum fase merah dulu di pohon lama, lalu hijau; semua gate Bengkel (S13) sama dengan
baseline; `ci-verify static` hijau; token versi `?v=` seragam; `offline-manifest` dibangun ulang; pemeriksaan **live**
sesudah dorong (periksa `origin/main` dan ambil berkas langsung, bukan hanya status CI). Tidak ada komit dari PRD ini.

## 10. Daftar berkas yang akan berubah (bukan sekarang)

Baru: `games/data/bengkel-symbols.js` (dihasilkan), `tools/build-bengkel-symbols.py`, `tools/qa-prd101-bengkel-simbol.mjs`,
`tools/fixtures/symbols/*.png`, `tools/fixtures/bengkel-save-v66.18.json`.
Diubah: `games/bengkel-balok.html` (tag skrip, `#acc-unface`, token versi), `games/bengkel-balok.js`
(`placeFace`, `drawAcc`, `symAnim`, `live`, cubit, pot, seam `symFrames`/`symFace`), `games/data/bengkel-balok-core.js`
(`validAcc` untuk `face`, `restore` normalizer), `games/bengkel-balok.css` (gaya tombol baru bila perlu),
`games/data/offline-manifest.json` (dibangun ulang), `docs/prd/README.md` (indeks).
Tidak berubah: registry (`bengkel-accessories.js`), bentuk dasar, 100 gambar, alat Angka, stempel `plus`...`equals`,
`drawBody`, `holdsOf`.
