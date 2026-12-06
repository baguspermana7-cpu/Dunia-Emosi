# PRD-68: Performa semua game — animasi lebih bagus, beban lebih ringan

Status: rancangan, 2026-12-06. Langkah pertama = ukur. Belum ada kode.

## 1. Komentar pemilik (2026-12-06, apa adanya)

"dan increase performance dari game semua dunia emosi, tepi justru lebih bagus animasi2 tapi performancenya tidak
berat"

## 2. Yang sudah diketahui (dari audit render PRD-64 §2)

- Penjaga FPS ada di 5 tempat terpisah: `dunia-cinema.js` (tier 0/1/2), `mojo-chase.js`, `tk-steer.js`, `tk-lanes.js`,
  `tk-cinema.js`. Tidak ada satu sumber "kualitas" bersama.
- Pemeriksaan perangkat lemah hanya di `dunia-cinema.js:65` (`deviceMemory <= 2 || hardwareConcurrency <= 2`).
- `qa-perf-budget.mjs` (berat, jumlah request, DOM per halaman; naik > 5 % gagal) dan `qa-dunia-cinema.mjs` (hukum 8:
  >= 80 % fps polos pada CPU 4x lambat) ada tetapi TIDAK di CI.
- Pelajaran lama: kanvas partikel layar penuh menggandakan jeda ketuk (140 ms vs 60 ms); `backdrop-filter` +20 ms per
  ketuk; panel tersembunyi dibangun dan dicat ulang terus (1,01 MB markup, 1.241 mutasi per 20 detik); filter SVG per
  simbol = tab 30 detik di headless.
- Tab tersembunyi: 0 kerja timer sudah dijaga (`qa-hidden-timers-all`, di CI).

## 3. Langkah 68A — ukur dulu (tidak ada perbaikan sebelum tabel ini ada)

Alat baru `tools/perf-census.mjs`, satu baris per halaman game (35 halaman + hub G3-G25), CPU diperlambat 4x, layar
390x844, profil baru (tanpa cache) dan profil hangat:

| Kolom | Cara ukur |
|---|---|
| muat: LCP, total byte, byte JS, jumlah request | Performance API + jaringan CDP |
| main: fps median dan p5 selama 10 detik main otomatis (bot yang sudah ada bila ada, kalau tidak: ketuk acak di area main) | `requestAnimationFrame` |
| tugas panjang: jumlah dan total ms > 50 ms selama 10 detik | `PerformanceObserver('longtask')` |
| jeda ketuk: waktu dari `pointerdown` ke cat berikutnya, median 10 ketuk | event timing |
| memori: heap JS setelah 10 detik | `performance.memory` |
| elemen DOM, node animasi CSS berjalan | `document.getAnimations()` |

Keluaran: `docs/perf/census-YYYY-MM-DD.md` + JSON. Halaman diurutkan dari yang terburuk. Angka dari headless dengan
kompositor perangkat lunak: dipakai untuk membandingkan sebelum/sesudah di mesin yang sama, bukan angka HP nyata.

### 3.1 Temuan pertama (2026-12-06): headless tanpa GPU menipu

Sensus pertama (tanpa flag GPU) menaruh lima game Pixi di dasar: ducky-volley 4 fps, monster-candy 4, bawah-laut 5,
birds 5, pokemon-run 10, dengan tugas panjang sekitar 10 detik dari 10 detik dan jeda ketuk 416-952 ms. Dua uji
kendali membalik kesimpulan itu:

| monster-candy, CPU 4x lambat | fps median / p5 | tugas panjang | ketuk |
|---|---|---|---|
| headless, WebGL perangkat lunak | 5 / 3 | 46, 9.581 ms | 616 ms |
| sama, lapisan sinema mati (`?nocine=1`) | 4 / 3 | 40, 9.701 ms | 672 ms |
| headless dengan GPU (`--use-angle=gl`) | 60 / 60 | 0 | 72 ms |
| headless dengan GPU (`--use-angle=vulkan`) | 60 / 60 | 0 | 80 ms |

Jadi beban itu milik WebGL tiruan di CPU, bukan milik game, dan lapisan sinema tidak berperan. Sensus resmi memakai
`CENSUS_GPU=gl`. HP tanpa akselerasi WebGL memang akan seburuk baris pertama; `DuniaQuality` (68B) harus mengenali
`renderer` perangkat lunak (WEBGL_debug_renderer_info: SwiftShader/llvmpipe) dan turun ke tier 0.

## 4. Langkah 68B — satu sumber kualitas: `DuniaQuality`

- Satu modul kecil yang dipakai semua game: `DuniaQuality.tier` (0/1/2), `on(change)`, aturan naik/turun dari fps yang
  sama dengan `dunia-cinema.js` sekarang (dipindah, bukan ditulis ulang), ditambah tanda perangkat lemah.
- `dunia-cinema.js`, `mojo-chase.js`, `tk-*` membaca dari sini; penjaga mereka sendiri dihapus satu per satu, tiap
  penggantian dibuktikan dengan sensus sebelum/sesudah.
- Tiap efek animasi menyatakan biayanya per tier (partikel penuh / setengah / statis).

## 5. Langkah 68C — perbaikan per halaman, dari daftar terburuk

Aturan perbaikan (urut dari yang paling sering menolong):

1. Animasi hanya `transform` dan `opacity`; tidak ada animasi `width/height/top/left/box-shadow/filter` per bingkai.
2. Partikel: kolam objek, batas hidup, tier; tidak ada kanvas layar penuh di atas tombol.
3. Panel dan layar tersembunyi tidak dibangun sampai dibuka, tidak dicat ulang saat tersembunyi.
4. Gambar: ukuran sesuai tampilan (bukan 1024 px untuk ikon 56 px), `decoding="async"`, dimuat saat dibutuhkan.
5. Skrip: `defer`, modul permainan dimuat saat game dibuka, bukan di hub.
6. Tidak ada `backdrop-filter`, filter SVG per simbol, atau `box-shadow` beranimasi.

## 6. Langkah 68D — animasi lebih bagus dengan biaya tetap

Animasi baru hanya lewat jalur murah: sprite sheet/kanvas yang dipanggang sekali, CSS transform, atau klip pendek yang
dibuat di luar (Remotion, `effectcraft`, Blender) lalu diputar sebagai WebP animasi/video kecil. Tiap animasi baru
membawa angka biayanya dari sensus. Animasi 2D bingkai: `anicraft` (ArtCraft; ekspor GIF, MP4/WebM, sprite sheet, Lottie), dipasang 2026-12-06;
sprite sheet adalah keluaran yang dipakai di game (satu gambar, diputar dengan `background-position` atau Pixi).

## 7. Hukum

| Hukum | Bukti |
|---|---|
| P1 sensus lengkap: setiap halaman game punya baris; 0 halaman gagal diukur | `perf-census.mjs` |
| P2 setelah 68C: p5 fps >= 45 pada CPU 4x lambat untuk setiap game aksi, atau alasan tertulis per game | sensus sesudah |
| P3 jeda ketuk median <= 100 ms di setiap halaman | sensus |
| P4 tidak ada halaman yang memburuk > 5 % pada byte, request, atau tugas panjang dibanding sensus awal | `qa-perf-budget` masuk CI dengan baseline baru |
| P5 `qa-dunia-cinema` hukum 8 (>= 80 % fps polos) masuk CI | ci-verify |
| P6 tiap animasi baru: angka biaya di PR dan sensus halaman itu tidak memburuk | sensus sebelum/sesudah |

## 8. Urutan

68A sensus → laporan ke pemilik (10 halaman terburuk) → 68B → 68C per halaman, 3-5 halaman per rilis → 68D bersama
PRD-64 Step 5-8.
