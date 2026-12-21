# PRD-105: Efek serangan Pokemon tetap tampil saat perangkat minta "gerak dikurangi"

Status: dirancang 2026-12-21. Basis: `origin/main` 706957c7 (v66.28).

## 0. Laporan owner (2026-12-21, foto tablet, Duel Kartu PvP dan Legenda Mengamuk)

> "Serangan projectile vfx dll nggak keluar di pertarungan pokemon? Find root cause, rancang prd. No bug no mistake"
> "Ini juga tidak ada projectile vfx serangan dll banyak effect2 tidak keluar" (foto Legenda Mengamuk, Moltres)
> "Mega greninja kok terbalik"

Laporan di hari yang sama tentang Bengkel ("kok static dan tidak bergoyang2 kecil", PRD-104) punya akar yang sama.

## 1. Akar masalah (dibuktikan)

### 1.1 Bukti di browser
Probe `scratchpad/probe-vfx.mjs` dan `probe-vfx-pvp.mjs`:
- Viewport 800 x 1280 potret, sama dengan tablet di foto.
- Satu serangan Quick Attack dijalankan lewat ketukan nyata.
- Node efek dihitung tiap 40 ms selama 2,5 detik.

| Mode duel | `prefers-reduced-motion` | Node efek sekaligus (maks) | Jenis |
|---|---|---|---|
| lawan gym | tidak | 56 | proyektil svg, `gc-flash`, `gc-ring`, `gc-spark` |
| lawan gym | reduce | 7 | hanya div pudar, tanpa proyektil |
| PvP | tidak | 62 | proyektil svg, `gc-flash`, `gc-ring`, `gc-spark` |
| PvP | reduce | 7 | hanya div pudar, tanpa proyektil |

Tangkapan layar `scratchpad/vfx/vfx-normal.png` dan `vfx-reduce.png` sudah dilihat:
- normal: cincin tipe, inti proyektil, dan percikan;
- reduce: hanya bayangan samar di kartu penyerang.

`VFX.Poke.ready()` bernilai true di kedua mode, jadi data efek termuat. Yang mematikan efek adalah cabang gerak dikurangi.

### 1.2 Bukti di kode
Setiap modul pertarungan memperlakukan "gerak dikurangi" sebagai "tanpa efek":

| Berkas | Baris | Perilaku saat reduce |
|---|---|---|
| `games/vfx-poke.js` | `:736` `signature()` | Langsung `return { kind: 'fade' }`. Tidak ada proyektil. |
| `games/vfx-poke.js` | `:185` `launch()` | Tidak ada inti dan petir, hanya jejak. |
| `games/vfx-poke.js` | `:106-124`, `:147`, `:156` | Ledakan hanya opacity. Tidak ada guncangan dan hentakan. |
| `games/gym-card.js` | `:62` `anim()` | **Setiap animasi diubah menjadi opacity saja.** Terjangan, hentakan, kartu terbang, dan K.O. ikut hilang. |
| `games/gym-card.js` | `:1658`, `:1686`, `:1711` | Tidak ada percikan, terjangan, flash, cincin, dan guncangan kamera. |
| `games/gym-card.js` | `:1919`, `:1932`, `:1999`, `:2008` | Pamer kartu taktik, efek status, sinematik Kartu Jaga, dan jatuhnya K.O. dilewati. |
| `games/gym-legend.js` | `:155` | Kekacauan Legenda (batu, petir) tidak jalan. |
| `games/gym-legend.js` | `:225` | Serangan pemain ke Legenda hanya flash putih 150 ms. |
| `games/gym-legend.js` | `:333-336` | Hitung mundur 3-2-1 dan masuknya Legenda dilewati. |
| `games/battle-arena.js` | `:46`, `:267` | Terjangan, bola energi, dan guncangan dilewati. |
| `games/bengkel-balok.js` | `:982`, `:628`, `:718` | Karakter diam total (PRD-104). |

Asal setelan:
- Tidak ada kode aplikasi yang menulis `du-reduced-motion`.
- Satu-satunya sumber adalah sistem operasi. Di Android, setelan "Hapus animasi" dan mode hemat daya di banyak tablet Samsung menyalakan `prefers-reduced-motion: reduce` di Chrome.
- Ketiga laporan berasal dari satu tablet pada hari yang sama, dan semuanya cocok dengan setelan ini.

Batas bukti: setelan tablet owner tidak bisa saya baca dari sini. Kesimpulannya disusun dari tiga hal:
- perilaku yang direproduksi persis;
- tidak ada penyebab lain yang bertahan;
- gejala yang sama di tiga modul berbeda.

Desain di bawah memperbaiki masalah apa pun setelan perangkatnya, dan menambah penanda yang memperlihatkan setelan itu ke orang tua (bagian 3.3).

### 1.3 Penyebab lain yang sudah disingkirkan
- **Data efek tidak termuat:** `VFX.Poke.ready()` true. `vfx-engine.js`, `data/vfx-db.js` dan `vfx-poke.js` ada di precache `sw.js`, dengan token rilis.
- **Mode PvP:** dengan gerak normal, efek PvP keluar 62 node, lebih banyak dari mode lawan gym.
- **Tier perangkat lemah:** `vfx-poke.js` dan `vfx-engine.js` tidak membaca `deviceMemory`, `hardwareConcurrency`, atau tier sinematik.
- **Versi lama di perangkat:** foto Duel memperlihatkan zona Kartu Jaga (P1/P2), yang baru ada sejak v66.27.

### 1.4 Aturan owner yang dilanggar
Aturan owner: "Reduced motion gentler but not absent". Kode sekarang menjalankan "absent". Beberapa gerbang malah mengunci perilaku yang salah itu:
- `qa-prd100-browser` B4: "only opacity";
- `qa-prd103` H8: "reduced motion = opacity only";
- `qa-prd82` K11b: "no idle loops";
- `qa-prd87` M11.

## 2. Tujuan dan bukan tujuan

Tujuan:
1. Satu kebijakan gerak untuk semua modul, dengan dua tingkat: **penuh** dan **lembut**. Tidak ada tingkat "mati".
2. Pada tingkat lembut, setiap serangan tetap memperlihatkan efek ini:
   - proyektil terbang dari penyerang ke sasaran;
   - ledakan di sasaran;
   - hentakan kecil kartu sasaran;
   - angka kerusakan.

   Juga tetap tampil:
   - Legenda Mengamuk: masuk, kekacauan, dan serangan pemain;
   - Kartu Jaga: menyala dan padam;
   - K.O.;
   - kartu taktik.
3. Tingkat lembut tetap aman untuk anak yang sensitif terhadap gerak:
   - tanpa guncangan layar, zoom kamera, letterbox, dan kilat;
   - jarak gerak paling banyak separuh;
   - partikel paling banyak 30 %;
   - durasi 1,25 kali.
4. Setelan di aplikasi untuk orang tua: "Efek gerak: Ikuti perangkat / Penuh / Lembut". Halaman setelan menampilkan apa yang diminta perangkat.
5. Mega Greninja tegak (bagian 8).

Bukan tujuan:
- Tidak mengubah isi efek pada tingkat penuh. Gerbang VFX yang ada tetap hijau.
- Tidak menambah suara, aset, atau pustaka.
- Tidak mengubah mesin duel atau aturan.

## 3. Desain

### 3.1 Kebijakan bersama: `games/motion-level.js` (baru, sekitar 2 KB, ES5)
```
DuniaMotion.level()     -> 'full' | 'gentle'
DuniaMotion.k           -> { dist: 1 | .5, parts: 1 | .3, dur: 1 | 1.25, shake: true | false, flash: 1 | .35, zoom: true | false }
DuniaMotion.source()    -> 'app-full' | 'app-gentle' | 'device-reduce' | 'device-normal'
DuniaMotion.on(fn)      -> dipanggil bila setelan berubah (matchMedia change + storage event)
```
Aturan tingkat:
- `localStorage['du-motion']` berisi `'full'` atau `'gentle'` (pilihan orang tua) dan menang atas perangkat.
- Tanpa pilihan, `prefers-reduced-motion: reduce` berarti gentle, selain itu full.
- `du-reduced-motion=1` yang lama dibaca sebagai gentle (kompatibel).

`reduced()` di setiap modul tidak lagi berarti "lewati efek". Artinya menjadi `DuniaMotion.level() === 'gentle'`, dan dipakai untuk memilih versi lembut.

### 3.2 Versi lembut per modul

| Modul | Penuh (tidak berubah) | Lembut (baru) |
|---|---|---|
| `vfx-poke.signature()` | rencana per tipe, letterbox dan vignette bila besar | rencana yang sama dengan `big=false`. Tanpa letterbox, vignette, guncangan, dan pecahan. Partikel `* .3`, durasi `* 1.25`. Proyektil tetap terbang. |
| `vfx-poke.launch()` | inti, petir, jejak | inti dan petir tetap, tanpa putaran. Jejak tiap 135 ms (bukan 45 ms). |
| `vfx-poke` ledakan | cincin skala 1,5 -> 0,85, 6 percikan | cincin skala .8 -> 1,1 dengan opacity, 2 percikan |
| `gym-card.anim()` | apa adanya | transform tetap, translasi dikalikan `k.dist`, rotasi paling banyak 6 derajat, skala dibatasi ke 0,9-1,1. Tidak dipaksa menjadi opacity. |
| `gym-card.hit()` | terjangan 7 px, flash .55-.85, cincin, 12-22 percikan, guncangan arena | terjangan 3,5 px, kilau lembut puncak .35 (sekali), cincin, 4-7 percikan, tanpa guncangan arena |
| Kartu taktik, Kartu Jaga, K.O. | sinematik penuh | sinematik yang sama dengan jarak separuh, tanpa getar, dalam batas waktu yang sama (Kartu Jaga <= 1,2 dtk) |
| `gym-legend` | hitung mundur, masuk, kekacauan, serangan | hitung mundur tetap (teks), masuk pudar dan turun 20 px, kekacauan dengan batu dan petir yang lebih sedikit dan lebih lambat (tanpa guncangan), serangan berupa proyektil lembut |
| `battle-arena` | terjangan, bola energi, guncangan | terjangan separuh, bola energi tetap, tanpa guncangan |
| `bengkel-balok` | PRD-104 | PRD-104 |

Batas keamanan, berlaku di kedua tingkat:
- Tidak ada area terang yang berkedip lebih dari 3 kali per detik (WCAG 2.3.1).
- Pada tingkat lembut, guncangan layar, zoom kamera, dan letterbox dilarang.

### 3.3 Setelan orang tua
- Tempat: area orang tua di `index.html`, di samping setelan yang ada ("Waktu main"). Dilindungi gerbang orang tua yang sama.
- Tiga pilihan tombol >= 48 px: "Ikuti perangkat" (default), "Penuh", "Lembut".
- Baris keterangan menampilkan apa yang diminta perangkat:
  - "Perangkat ini meminta gerak dikurangi: efek tampil versi lembut."
  - "Perangkat tidak meminta gerak dikurangi."
- Tidak ada tampilan apa pun di layar anak.

### 3.4 Biaya
- Tingkat lembut memakai lebih sedikit node daripada tingkat penuh: paling banyak 30 % partikel.
- `motion-level.js` dimuat sebelum modul efek, ikut token cache dan precache.

## 4. Hukum dan bukti (masing-masing harus merah di v66.28)

Gerbang baru: `tools/qa-prd105-gerak-lembut.mjs`. Diukur di 800 x 1280, 390 x 844 dan 1280 x 800, dengan emulasi `prefers-reduced-motion: reduce`.

| Hukum | Isi | Merah di v66.28 |
|---|---|---|
| V1 | Duel (lawan gym dan PvP), serangan benar, tingkat lembut. Ada node proyektil yang bergerak >= 40 % jarak penyerang-sasaran. Ada ledakan di sasaran (node dalam 60 px dari pusat sasaran). Kartu sasaran bertranslasi >= 2 px. | 7 node, tanpa proyektil |
| V2 | Tingkat lembut aman. Tidak ada animasi pada `.gc-arena` atau `#gc-root` (guncangan). Tidak ada letterbox atau vignette. Kilau puncak <= .35. Kecerahan berubah > 10 % paling banyak 3 kali per detik. Jumlah node <= 35 % dari tingkat penuh. | - (hukum batas) |
| V3 | Legenda, tingkat lembut. Batu atau petir kekacauan muncul >= 3 kali dalam 20 detik. Serangan benar pemain menerbangkan proyektil ke Legenda. Hitung mundur tampil. | `:155` return, tanpa kekacauan |
| V4 | Pertarungan klasik, tingkat lembut. Bola energi tampil dan berpindah dari penyerang ke sasaran. | dilewati |
| V5 | Setelan. Memilih "Penuh" saat perangkat reduce menghasilkan efek penuh (node >= 50). Memilih "Lembut" saat perangkat normal menghasilkan versi lembut. Setelan bertahan setelah muat ulang. Keterangan perangkat benar di kedua emulasi. | setelan belum ada |
| V6 | Tingkat penuh tidak berubah. `qa-prd99`, `qa-prd100`, `qa-prd87`, `qa-poke-battle-layout`, `qa-prd83-legenda` dan gerbang VFX yang ada tetap hijau. Jumlah node penuh tetap 56 +- 10 %. | hijau sekarang |
| V7 | 0 page error, 0 emoji, di semua ukuran dan kedua tingkat. | - |

Gerbang lama yang mengunci "absent" diubah ke aturan owner. Setiap perubahan ditulis di gerbangnya, dengan alasan:
- `qa-prd100-browser` B4: dari "only opacity" menjadi "transform kecil diizinkan (putar <= 6 derajat, skala .85-1,15, tanpa guncangan), batas waktu sama dengan normal (1,2 detik)".
  Revisi saat implementasi: batas 370 ms dari draf pertama dibuang. Pada tingkat lembut, pamer kartu dan Kartu Jaga tetap tampil penuh durasinya, hanya lebih tenang. Batas 370 ms hanya masuk akal untuk "efek dibuang".
- `qa-prd103` H8: dari "opacity only" menjadi "tanpa guncangan dan zoom, jarak <= 50 %".
- `qa-prd82` K11b: dari "no idle loops" menjadi "kedip dan lirik 2 kali lebih jarang, tetap ada".
- `qa-prd87` M11: loop tanpa akhir tetap dilarang, kecuali napas dan goyang Bengkel yang lembut (PRD-104).

Ditemukan saat regresi penuh (2026-12-21). Gerbang lain yang juga mengunci "lembut = hilang" dan diubah ke aturan yang sama:
- `qa-prd83-legenda` L8: dari "tanpa puing dan petir" menjadi "puing dan petir tetap datang, lebih sedikit (1-60 % dari tingkat penuh dalam 6 detik yang sama)". L8 lama mengunci persis keluhan owner di Legenda Moltres.
- `qa-prd81-gym-card` K15: cut-in pelatih saat evolusi sekarang tampil di tingkat lembut. Pita memudar di tempatnya dan bergeser 6 %, tidak lagi melintasi layar.
- `qa-vfx-poke` G10 reduced: dari "fades only" menjadi "serangan lembut tetap bergerak lewat transform dan bersih sesudahnya".
- `qa-prd101-bengkel-simbol` Y5b: dari "siluet tetap, <= 14 render per detik" menjadi "bergerak paling banyak separuh gerak normal + 1 px, kedip tetap ada".
- `qa-prd100-browser` B4: `skewX` pita cut-in tidak dihitung sebagai putaran (kemiringan tetap, tidak bergerak). Zoom hanya dihitung pada bagian UI meja yang lebarnya >= 100 px (kartu, slot, meja), bukan pada ledakan kena `vfx-poke`, karena ledakan itu memang efek yang diminta owner.
- Ditemukan oleh CI v66.29 (4e6c6ccb, shard berhenti di kegagalan pertama): `qa-prd99` L15 (sekarang "gentle", <= 900 ms, sebelumnya fade <= 450 ms), `qa-prd92-tactics` T7 (kartu yang disegel tetap miring 90 derajat, rantai boleh terbang lembut), `qa-prd62-bengkel` H-c (karakter dengan gerak dikurangi punya >= 2 gambar berbeda, sebelumnya tepat 1). Setelah itu, 13 gerbang CI lain yang mengemulasi reduce pada modul yang diubah dijalankan semua dan hijau.
- `qa-prd100-browser` B5: "bocor" diukur setelah meja benar-benar diam. Pamer kartu pendukung komputer (1,5 detik) yang kebetulan sedang tampil dulu terbaca sebagai bocor, padahal node itu pergi sendiri.

Biaya yang ditemukan dan diperbaiki: `qa-prd88` N20/N38. Di v66.28, tingkat dikurangi tidak menggambar apa pun saat diam. Versi lembut pertama menggambar 10 kali per detik dari putaran `requestAnimationFrame` 60 Hz. Pada adegan 40 balok + 1 wajah, kerja utas utama jadi 253 ms/detik pada CPU 1x dan 689 pada 4x (batas 120 dan 350). Sekarang, saat lembut dan tidak ada yang tampil atau dipandu, satu bingkai per 200 ms dari timer: 20 ms/detik pada 1x, 53 pada 4x. Goyang lembut bergerak sekitar 1 px per langkah, dan kedip lembut (320 ms) selalu tertangkap.

Tangkapan layar yang dilihat sendiri: satu serangan per mode (lawan gym, PvP, Legenda, klasik), masing-masing di tingkat penuh dan lembut, pada 800 x 1280.

### 4.1 Catatan implementasi (2026-12-21)
- Di `gym-card.js` dan `gc-table-fx.js`, `reduced()` lama (artinya "lewati efek") hanya bernilai true di halaman yang tidak memuat `motion-level.js`. Pelembutan diatur oleh `gentle()`. Alasannya: gym-card punya lebih dari 30 titik `!reduced()` (pamer kartu, Kartu Jaga, K.O., hadiah). Mengubah semuanya satu per satu mudah terlewat. Dengan pemisahan ini, setiap efek tetap jalan dan `anim()` melembutkannya lewat `soften()`.
- `soften()`: putar dekoratif di bawah 30 derajat dibatasi 6 derajat, skala dibatasi .85-1,15, `brightness` dibatasi 1,3. Posisi tidak diubah, jadi kartu tetap mendarat di zonanya.
- `vfx-engine.projectileDb`: kepala proyektil tetap terbang di tingkat lembut, 1,25 kali lebih lambat, lengkung separuh, jejak 3 kali lebih jarang, tanpa putaran.
- Pengukur "travel" di V1 versi pertama salah. Ia memberi 82 % pada kode lama dari node yang hanya diam di garis serang. Sekarang node yang sama harus bergerak sepanjang garis.

## 5. Urutan kerja
1. `motion-level.js` + setelan orang tua. Bukti: V5.
2. `vfx-poke` lembut dan `gym-card.anim/hit`. Bukti: V1, V2.
3. Kartu taktik, Kartu Jaga, K.O. di tingkat lembut. Bukti: B3/B4 baru.
4. `gym-legend` dan `battle-arena`. Bukti: V3, V4.
5. Ubah gerbang lama, lalu jalankan regresi penuh. Bukti: V6, V7.
6. Rilis, CI hijau, cek live.

## 6. Batas jujur
- Setelan tablet owner tidak terbaca dari sini. Setelah rilis, keterangan di setelan orang tua memperlihatkannya langsung di perangkat itu.
- Angka "lembut" (separuh jarak, 30 % partikel, kilau .35) dipilih supaya tetap jelas dan tetap tenang. Angka itu belum diuji pada anak yang sensitif terhadap gerak.

## 7. Hasil
v66.29 (2026-12-21). `qa-prd105-gerak-lembut`: 24 lulus, 0 gagal, 0 error halaman.

| Hukum | v66.28 | v66.29 |
|---|---|---|
| V1 Duel gerak dikurangi | proyektil 0 %, sasaran 0 px | 98-108 % jalan, mendarat, sasaran terdorong 55-82 px (390x844, 800x1280 gym dan PvP, 1280x800) |
| V2 tenang | - | tanpa guncangan, letterbox, vignette; kilau <= 0,35; node <= 35 % dari penuh |
| V3 Legenda | chaos 0, proyektil 0 % | 8-10 kepingan chaos dalam 12 detik, proyektil 85-99 % |
| V4 pertarungan klasik | 0 % | 84 % |
| V5 setelan | belum ada | "Ikuti tablet / Penuh / Lembut", catatan perangkat benar, bertahan setelah muat ulang |
| `test-poke-signatures` L3 | 'fade' | 11/11: jurus pamungkas lembut terbang dan mendarat |

Regresi hijau: `qa-prd100` 142/0, `qa-prd81` 193/0, `qa-prd83` (L8: lembut 32 vs penuh 97 node-sampel), `qa-prd87` 130/0, `qa-prd102` 89/0, `qa-prd103` 8/8, `qa-vfx-moments` 26/0, `qa-poke-battle-layout` 5/5, `qa-vfx-poke` 68/68 (G10).

Bug lama yang ditemukan oleh gerbang ini: di `vfx-poke.js`, `drop()` memasukkan elemen `<svg>` petir ke pool. Node itu lalu dipakai ulang sebagai kepala proyektil atau ledakan kena, tanpa ukuran dan tak terlihat. Di v66.28, `qa-vfx-poke` G10 gagal 2 tipe karena ini (ledakan null). Sekarang pool hanya menyimpan `div`. Dari 5 run di v66.29, semuanya lulus.

Biaya `motion-level.js` versi pertama: `DuniaMotion.gentle()` membaca `localStorage` dan `matchMedia` setiap kali dipanggil, padahal efek memanggilnya per partikel dan per bingkai. A/B pada beban yang sama: p95 `qa-mojo-fx` 83 ms (v66.28 67 ms), fps `qa-poke-cinematic` sekitar 10 % lebih rendah. Sekarang level disimpan dan dihitung ulang hanya saat perangkat, tab lain, atau `set()` mengubahnya. Emulasi reduce di tengah halaman tetap terbaca (probe: full, lalu gentle, lalu full). Hasilnya: p95 66,8 ms, fps setara v66.28, dan 1 juta pemanggilan `gentle()` hanya 4 ms.

`qa-prd83` L8 di CI: hitungan node-sampel 6 detik terbaca 37 vs 49 pada runner yang lambat. Sekarang yang dihitung adalah kepingan yang muncul selama 14 detik, dengan batas <= 70 %. Hasil: v66.28 0 vs 23 (merah), v66.29 12 vs 26 (46 %).

Gerbang di luar CI yang juga mengunci "lembut = fade": `qa-poke-cinematic` L3 sekarang meminta "gentle, <= 900 ms, tidak ada node sig* yang beranimasi, tidak ada sisa". Di v66.28 hasilnya merah (`kind fade`), di v66.29 hijau.

Gagal yang sudah ada di v66.28 dan sama di v66.29 (A/B, bukan regresi, gerbang di luar CI): `qa-dunia-cinema` 10/15 (bengkel-balok tanpa lapisan sinema; perf cek-kemampuan 14 vs 61 fps), `qa-poke-cinematic` L4 fps headless di bawah 50, `qa-sakuga-buttons` crash di 3 halaman UAE yang tidak disentuh rilis ini, `qa-mojo-fx` perf 4x (median 33,3 ms di kedua versi).

Perf `qa-vfx-poke` "busiest attack" sama di kedua versi (p90 28-31 ms pada CPU 4x). Saat mesin sibuk (load 4), kedua versi melewati batas yang sama. Ini dicatat sebagai beban mesin, bukan regresi.

Tangkapan dilihat: lembar Pengaturan 390 px (baris "Efek gerak", tombol 48 px), Legenda Moltres setelah serangan lembut, meja PvP setelah serangan.

## 8. Mega Greninja terbalik (selesai di v66.29)
- Akar masalah: berkas `assets/Pokemon/forms/greninja-mega.webp` adalah artwork resmi yang menggambar Mega Greninja menggantung terbalik di bawah shuriken air. Kode tidak membaliknya. Di kartu dan di Legenda, gambar itu terbaca sebagai gambar rusak.
- Perbaikan: berkas diputar 180 derajat. Sekarang ia berdiri di atas shurikennya.
- Bukti: gerbang `tools/test-form-art-upright.mjs`.
  - Merah sebelum diputar: "widest row ... at y 85 of 468 (18 %)".
  - Hijau sesudahnya: "y 381 of 468 (81 %)".
  - 110 bentuk lain diperiksa dengan mata lewat lembar kontak `scratchpad/forms0.png` dan `forms1.png`. Semuanya tegak.
- Batas: URL gambar tidak bertoken. Cache aset memakai stale-while-revalidate (`sw.js:457`), jadi tablet yang sudah menyimpan gambar lama bisa menampilkannya sekali lagi sebelum berganti.
