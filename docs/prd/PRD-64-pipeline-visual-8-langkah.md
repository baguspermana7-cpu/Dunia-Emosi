# PRD-64: Pipeline visual 8 langkah untuk semua game

Status: rancangan, 2026-12-06. Belum ada kode. Bagian ini berisi pemeriksaan mesin render dan rencana Step 1-4;
Step 5-8 dirancang rinci setelah Step 1-4 diterima di game contoh.

## 1. Komentar pemilik (2026-12-06, apa adanya)

"Semua game saya improve dan ini wajid di semua game. Implementasikan peningkatan visual pada game secara bertahap
mengikuti 8-step pipeline berikut. Kerjakan satu per satu secara modular agar mudah di-tune dan tetap menjaga
performa FPS: 1. Scene Blockout & Shapes … 2. Base Colour … 3. Surface Texture … 4. Material Shading … 5. Mood
Lighting … 6. Atmospheric Fog … 7. Weather & Particle FX … 8. Post-Processing … Sebelum mulai menulis kode, periksa
dulu struktur rendering engine yang sedang dipakai di project ini, lalu ajukan rencana implementasi untuk Step 1-4
terlebih dahulu. Jika perlu blender pakai blender atau yg di artcraft."

## 2. Struktur mesin render (audit baca-kode 2026-12-06; kolom efek = kode ada, belum dilihat di layar)

### 2.1 Pustaka

- PixiJS 8.18.1 (`games/lib/pixi.min.js`). three.js ada di `games/lib/` tetapi tidak dipakai halaman game mana pun.
- Tidak ada mesin 3D. Semua game 2D. Delapan langkah pemilik ditulis untuk adegan 3D (genangan, pantulan, lampu
  titik); di sini tiap langkah dipetakan ke padanan 2D-nya (bagian 3).

### 2.2 Empat kelas halaman

| Kelas | Halaman | Jumlah |
|---|---|---|
| K1 Pixi (WebGL) | balapan-kereta, balapan-kereta-side, lokomotif-pemberani, selamatkan-kereta, mario-pokemon, pokemon-birds, pokemon-bawah-laut, pokemon-run, ducky-volley, monster-candy; hub G10, G13, G13b (lapisan FX Pixi) | 10 + 3 |
| K2 kanvas 2D | mojo-swoptops (+embed), kereta-maze, ejaan-inggris (G27), timmy-kapal (adegan), cek-kemampuan (laut), bengkel-balok, film-play, gym-pokemon; hub G9 | 8 + 1 |
| K3 DOM/SVG dengan adegan | garasi-tempur, kuis-matematika, ayo-berhitung, museum-kereta, stinky-dirty; hub G3, G4, G7, G8, G11, G18, G25 | 5 + 7 |
| K4 DOM belajar/formulir (tanpa adegan main) | english-adventure, english-kosakata, film-anak, enam halaman UAE | 9 |

### 2.3 Modul bersama yang sudah ada

| Modul | Isi | Dimuat | Penjaga |
|---|---|---|---|
| `dunia-cinema.js` | lapisan DOM: cahaya kunci hangat, isi dingin, kabut cakrawala, vinyet, partikel CSS per tema (11 tema) | 22 halaman + hub | tier 0/1/2 dari FPS: naik ke 2 setelah 3 detik >= 55 fps, turun bila < 45 fps 2 detik, 0 bila < 25 fps; `lowEnd` maksimal 1 |
| `dunia-cinema-pixi.js` | filter panggung Pixi: bloom, grade, "form", bayangan (maks 4 lintasan), kabut kedalaman, DoF, vinyet, rim satu sisi | semua halaman ber-PIXI | tier 2 = semua, tier 1 = grade saja; berhenti saat tab tersembunyi |
| `dunia-glfx.js` | WebGL di atas kanvas 2D: bloom, grade, haze, grain, vinyet | 3 halaman + malas | hanya tier 2 |
| `weather-alive.js` | hujan, percikan, riak, badai, salju, kabut, angin | 4 halaman | `lite` = setengah partikel |
| `data/weather-fx.js` | cuaca DOM | 4 halaman | reduced-motion |
| `vfx-engine.js`, `vfx-moments.js`, `vendor/sakuga` | ledakan, aura, tekan tombol | 21 / 10 / 29 halaman | batas partikel hidup |
| `train-bg-engine.js`, `parallax-engine.js` | latar berlapis | 5 / 1 halaman | — |

### 2.4 Langkah mana yang sudah ada

| Langkah | Sudah ada | Belum |
|---|---|---|
| 1 Blockout | tiap game punya lapisan sendiri, tidak ada daftar bersama | daftar lapisan per game, urutan, proporsi |
| 2 Warna dasar | tidak ada aturan bersama | palet per kategori benda, hukum kontras |
| 3 Tekstur permukaan | tidak ada | semuanya |
| 4 Material basah/kusam | tidak ada di mana pun | semuanya |
| 5 Cahaya | cahaya hangat + dingin (DOM), bayangan (Pixi) | lampu titik per adegan, K2 |
| 6 Kabut | kabut kedalaman (Pixi), kabut cakrawala (DOM) | sebaran cahaya di sekitar lampu |
| 7 Cuaca | hujan/percikan/riak di 8 halaman | di lapisan bersama, terikat genangan Step 4 |
| 8 Pasca | bloom, grade, grain (Pixi tier 2, GLFX) | K3, penyetelan per tema |

### 2.5 Yang pernah ditolak atau dicabut (tidak boleh kembali)

- Cincin putih di sekeliling tokoh ("white sticker outline"); rim hanya satu sisi.
- Rim pada wadah level Mario menghapus bata, koin, bukit; Mario dan Run tanpa rim.
- Grade DOM + shader bersama membuat bukit "neon"; grade DOM dibuang.
- Foto HP pemilik: "lembut, bertangga, pucat, tanpa kedalaman" → filter harus pada resolusi game sendiri.
- Kanvas partikel layar penuh menggandakan jeda ketuk (140 ms vs 60 ms); grade `backdrop-filter` +20 ms per ketuk.
- Lapisan sinema di hub G7 hanya mengubah 3,6 % piksel: dinilai tidak berguna.
- Selera pemilik 2026-10-15: aurora, rona navy, hijau neon, ubin kaca = slop.

### 2.6 Gate yang membatasi

`qa-prd58g-motion` (tanpa `transition: all`, tanpa `scale(0)`), `qa-hidden-timers-all` (0 kerja di tab
tersembunyi), `qa-white-outline` (ratchet), `audit-no-emoji`, `qa-no-third-party`, token cache dan precache.
`qa-dunia-cinema` (15 hukum: >= 80 % fps polos pada CPU 4x lambat, >= 85 % detail tepi) dan `qa-perf-budget` ada
tetapi tidak di CI; keduanya dihidupkan sebagai bagian PRD ini.

## 3. Rancangan modul: `DuniaLook`

Satu modul kecil per langkah, satu berkas masing-masing, semua lewat satu pintu:

```
DuniaLook.scene({ id, kind: 'pixi'|'canvas'|'dom', layers: [...], palette, materials, quality })
DuniaLook.step(n, on)        // hidup/matikan satu langkah saat jalan, untuk penyetelan
?look=0..8                   // URL: jalankan sampai langkah ke-n saja
?looktune=1                  // panel penyetel kecil (nilai tiap langkah), hanya dengan parameter ini
```

- Tiap langkah berdiri sendiri dan bisa dimatikan; langkah n tidak boleh rusak bila langkah n+1 mati.
- Tier dari `DuniaCinema` dipakai ulang (tidak ada penjaga FPS kedua). Tiap langkah menyatakan apa yang dikerjakannya
  di tier 0, 1, 2.
- Anggaran: seluruh Step 1-4 paling banyak 1,0 ms per bingkai di tier 2 pada mesin uji dan 0 ms di tier 0; Step 3
  dan 4 dipanggang sekali ke tekstur, bukan dihitung per bingkai.
- `dunia-cinema.js` dan `dunia-cinema-pixi.js` tetap; Step 5, 6, 8 nanti memakainya, bukan menggantinya.

## 4. Rencana Step 1-4

### Step 1 — Scene Blockout & Shapes

Masalah yang diperiksa: benda main tertutup dekorasi, cakrawala terlalu tinggi atau rendah, lapisan depan menutupi
tokoh, proporsi tokoh terhadap latar berbeda antar level.

| Kerja | Rinci |
|---|---|
| 1a Daftar lapisan | tiap game mendaftarkan lapisannya dalam urutan tetap: `sky`, `far`, `mid`, `near`, `ground`, `play` (tokoh, benda main), `fg` (dekorasi depan), `fx`, `ui`. Untuk Pixi = wadah; kanvas = urutan gambar; DOM = `z-index`. Hanya pendaftaran, belum mengubah rupa |
| 1b Ukur | alat `tools/look-blockout.mjs` memotret tiap game per lapisan (lapisan lain disembunyikan) dan melaporkan: letak cakrawala (% tinggi), luas `play` yang tertutup `fg` (%), tinggi tokoh utama terhadap layar (%), ruang aman UI |
| 1c Perbaiki | hanya yang melanggar: `fg` menutupi `play` > 5 %; cakrawala di luar 35-60 %; tokoh utama < 9 % atau > 30 % tinggi layar; benda main di bawah bilah UI |
| Keluaran | tabel sebelum/sesudah per game; tidak ada warna, tekstur, atau efek baru di langkah ini |

Hukum: L1.1 setiap halaman K1-K3 mendaftarkan lapisan (uji statis + browser). L1.2 `fg` menutupi `play` <= 5 % pada
3 ukuran layar. L1.3 cakrawala dan tinggi tokoh di dalam rentang, atau pengecualian tertulis per game dengan alasan.
L1.4 `?look=0` memberi gambar yang sama piksel demi piksel dengan sebelum PRD ini (tidak ada regresi diam).

### Step 2 — Base Colour

| Kerja | Rinci |
|---|---|
| 2a Kategori | `ground`, `structure`, `nature`, `actor-hero`, `actor-other`, `pickup`, `hazard`, `sky`, `ui` |
| 2b Palet per tema | tiap tema (11 tema sinema yang ada) mendapat palet datar: 1 warna dasar + 1 bayangan + 1 terang per kategori, ditulis sebagai token (`--look-ground`, …) dan sebagai tabel JS untuk Pixi/kanvas. Palet diambil dari warna yang SUDAH dominan di seni tiap game (diukur dari gambar), bukan palet baru |
| 2c Terapkan | hanya pada bentuk yang digambar kode (tanah, langit, platform, bilah) dan sebagai `tint` ringan pada lapisan latar. Sprite tokoh tidak diwarnai ulang |
| 2d Kontras | tokoh dan benda main harus terbaca di atas latar: ukur beda luminans rata-rata `play` terhadap latar di belakangnya dari tangkapan layar |

Hukum: L2.1 beda luminans `actor-hero` terhadap latar di kotak sekelilingnya >= 0,25 (skala 0-1) atau kontras tepi
>= 3:1, di tiap level contoh. L2.2 `pickup` dan `hazard` berbeda rona minimal 40° satu dari yang lain dan dari
`ground` (buta warna: juga beda luminans >= 0,15). L2.3 tidak ada rona di pita yang ditolak pemilik (hijau neon,
ungu bawaan) kecuali sudah ada di seni game itu. L2.4 teks UI tetap >= 4,5:1.

### Step 3 — Surface Texture

| Kerja | Rinci |
|---|---|
| 3a Pustaka tekstur | 8-10 tekstur ubin 256x256 skala abu-abu: debu, retak, noda, butir kayu, logam gores, beton, rumput, pasir. Dibuat prosedural (Blender node atau ArtCraft app tekstur, mana yang berhasil dari CLI), disimpan WebP, total <= 150 kB |
| 3b Penerapan | sebagai lapisan `multiply`/`overlay` di atas kategori `ground` dan `structure` saja, kekuatan 8-18 %. Pixi: `TilingSprite` dengan blend di dalam wadah lapisan. Kanvas: pola dipanggang sekali ke kanvas latar. DOM: `background-image` berlapis |
| 3c Panggang | untuk latar yang tidak bergerak, hasil dipanggang sekali ke satu tekstur saat muat; untuk latar bergulir, ubin ikut gulir (tanpa biaya isi tambahan selain satu lintasan) |
| 3d Tidak boleh | tekstur di atas tokoh, benda main, teks, atau UI; butiran yang bergetar saat gulir |

Hukum: L3.1 varians lokal permukaan `ground`/`structure` naik (sebelum: datar) tetapi kontras tokoh L2.1 tidak turun
lebih dari 5 %. L3.2 biaya per bingkai <= 0,3 ms tier 2, 0 di tier 0-1 untuk latar diam (jejak performa, CPU 4x
lambat). L3.3 berat tambahan <= 150 kB, masuk precache. L3.4 tangkapan layar sebelum/sesudah tiap game contoh dilihat;
"kotor" bukan tujuan: game anak tetap cerah.

### Step 4 — Material Shading

| Kerja | Rinci |
|---|---|
| 4a Tanda material | tiap lapisan atau benda yang digambar kode diberi `matte` / `gloss` / `wet` / `metal` / `glass`. Bawaan `matte` |
| 4b Gloss/metal | sorot spekular: garis terang tipis mengikuti arah cahaya kunci tema (arah yang sama dengan `DuniaCinema`), hanya pada bentuk bertanda; untuk sprite: tidak ada (seni sudah punya sorotnya) |
| 4c Wet (genangan) | topeng genangan di lapisan `ground` (bentuk dari tekstur noda Step 3). Di dalam topeng: salinan terbalik adegan di atasnya, dirender ke tekstur setengah resolusi, diburamkan sekali, digelapkan 30 %, ditambah sorot. Pixi: `RenderTexture` diperbarui tiap 2 bingkai. Kanvas: `drawImage` terbalik dari kanvas adegan. DOM: tidak ada pantulan, hanya kilap gradien |
| 4d Di mana | hanya di tema yang masuk akal: jalan kota, dermaga, rel saat hujan, lantai garasi. Padang rumput, angkasa, bawah laut: tidak ada genangan |
| 4e Kaitan | genangan Step 4 menjadi tempat riak dan percikan Step 7; Step 4 tanpa hujan = lantai basah diam |

Hukum: L4.1 tier 2 saja; tier 1 = kilap statis; tier 0 = mati. L4.2 biaya <= 0,6 ms per bingkai tier 2 (CPU 4x
lambat tetap >= 80 % fps polos, hukum 8 `qa-dunia-cinema`). L4.3 pantulan tidak pernah menutupi benda main atau
membuat benda main tampak dua kali di area main (topeng di luar jalur main, diuji dengan kotak benda main). L4.4
jeda ketuk tidak naik lebih dari 5 ms (pelajaran v64.31). L4.5 tab tersembunyi: 0 kerja.

## 5. Penerapan ke semua game ("wajib di semua game")

| Kelas | Step 1 | Step 2 | Step 3 | Step 4 |
|---|---|---|---|---|
| K1 Pixi | penuh | penuh | penuh | penuh (tema yang cocok) |
| K2 kanvas | penuh | penuh | dipanggang | pantulan sederhana |
| K3 DOM dengan adegan | penuh | penuh (token CSS) | `background-image` | kilap saja |
| K4 belajar/formulir | tata letak saja | token warna | tidak (teks harus bersih) | tidak |

K4 tidak mendapat tekstur dan material: halaman baca dan formulir menjadi lebih sulit dibaca dengan permukaan kotor.
Itu penyimpangan dari "semua game" yang disengaja dan tertulis; pemilik bisa membatalkannya.

Urutan gelar:

1. Game contoh, satu per kelas: **Balapan Kereta** (K1), **Mojo** (K2), **Kuis Matematika** (K3). Step 1 sampai 4
   berurutan di ketiganya; tiap langkah = satu rilis dengan tangkapan layar sebelum/sesudah.
2. Setelah contoh diterima pemilik: sisa K1 (9 halaman), lalu K2 (7), lalu K3 (11), tiap gelombang satu langkah.
3. Step 5-8: PRD lanjutan, memakai `dunia-cinema*` yang ada.

## 6. Alat seni

- Tekstur ubin: Blender 4.5 (`~/tools/blender`, tanpa layar) dengan node noise/voronoi → render 256x256; bila gagal
  dari CLI, app tekstur ArtCraft (`craft_tools`), lalu kanvas prosedural sebagai cadangan terakhir.
- Tidak ada model 3D baru di Step 1-4.

## 7. Pembagian kerja

Fable: PRD, hukum, membaca tangkapan layar, memutuskan. Opus 5.5 (agen `model: opus`): kode tiap langkah per game,
alat ukur, gate. Paling banyak 2 agen sekaligus; satu browser bergantian.

## 8. Batas yang diketahui sejak awal

- Ini 2D: "pantulan" dan "lampu" adalah tiruan 2D, bukan cahaya fisik.
- Semua ukuran FPS dari browser tanpa kepala (kompositor perangkat lunak) dengan CPU diperlambat; HP nyata belum diuji.
- Pemilik pernah menolak hasil lapisan sinema yang "pucat"; tiap langkah dibandingkan dengan tangkapan sebelum, dan
  langkah yang membuat gambar lebih pucat dibatalkan, bukan disetel terus.
