# PRD-90: Permukaan mengalir hidup (12 teknik shader, untuk semua game)

Status: fase 1 dibangun v66.0j (2026-12-18): kit `DuniaFlow` + Duel Kartu gym air (bagian 7); fase 3 sebagian v66.2-v66.3:
lava gym api Duel Kartu (bagian 8), Garasi Tempur Gunung Api (bagian 9); fase 4 v66.4: cahaya Bawah Laut (bagian 10), v66.6: Garasi Tempur Bawah Laut (bagian 11); fase 5 v66.6: laut beranda Timmy Kapal, preset `sea` (bagian 11); Garasi Tempur Kanyon Lava v66.7 (bagian 12). Pengguna: anak 5-8 tahun.

Pemilik 2026-12-18: "Ini itu bukan hanya air terjun tapi utk semua, audit total apa yg perlu di implementation pada
specific game". Jadi 12 teknik di bawah menjadi **satu kit bersama** (`DuniaFlow`) dengan preset per jenis permukaan,
dan bagian 6 memetakan game mana memakai teknik mana.

## 0. Permintaan pemilik (2026-12-16, urutan asli)

| # | Teknik | Arti di sini |
|---|---|---|
| 1 | No simulation | Dasarnya bidang datar ber-grid, tanpa simulasi fluida. Semua gerak dari tekstur dan waktu. |
| 2 | Panning noise | Noise digeser ke bawah, memberi kesan aliran vertikal |
| 3 | UV distortion | UV diacak oleh noise kedua, supaya aliran tidak monoton |
| 4 | Curvature mask | Mask dari lengkung geometri: bibir atas yang melengkung dibuat lebih buram/putih |
| 5 | Edge falloff | Pinggir kiri-kanan bidang dilembutkan, supaya tidak tampak kotak |
| 6 | Opacity maps | Variasi transparansi: ada tirai air tebal dan tipis |
| 7 | Vertex displacement | Vertex digeser, permukaan bergelombang, tidak rata |
| 8 | Depth gradient | Gradasi warna kolam di bawah: makin jauh dari jatuhan makin dalam (gelap) |
| 9 | Flow maps | Peta arah aliran: air membelok mengikuti bibir tebing, bukan lurus kaku |
| 10 | Particle emitters | Partikel cipratan/tetes di titik jatuh |
| 11 | Soft particles | Kabut lembut di titik air jatuh ke kolam, memudar di batas permukaan kolam |
| 12 | Spectral dispersion | Pelangi tipis di dalam kabut, sentuhan akhir |

## 1. Masalah dan tujuan
- Latar dunia Mojo "Pegunungan" (`assets/db/lib/mojo-bg/waterfall-land.webp` / `-port.webp`) melukis tiga air terjun
  dan kolam berbuih, tetapi diam. Pemilik ingin latar "hidup" (sama dengan PRD lava/salju di `dunia-weather.js`).
- Tujuan: air terjun di gambar itu mengalir, kolamnya berkedalaman, ada cipratan, kabut dan pelangi tipis, tanpa
  mengganti gambar, tanpa mengganggu tombol, ringan di tablet anak.

## 2. Bentuk teknis

### 2.1 Modul baru `games/dunia-flow.js` → `window.DuniaFlow` (preset: `waterfall`, `lavafall`, `river`, `shore`, `caustics`, `mist`)
Pola sama dengan `dunia-glfx.js` (satu kanvas WebGL di atas, gagal = tidak ada apa-apa) dan pemasangan seperti
`DuniaWeather.mount` (host, z, pointer-events none, rAF hanya saat tab terlihat dan host di layar):

```
var wf = DuniaFlow.mount(hostEl, { bgKey, spots, fit: 'cover', z, quality })   // null tanpa WebGL; spots dari data/flow-spots.js
wf.set({ on: { pan: true, uvDistort: true, ... } })   // tiap teknik bisa dimatikan (uji ablasi)
wf.state()   // { frames, avgMs, particles, quality, reduced, spots }
wf.destroy()
```

- `spots` dalam **koordinat gambar** (0..1 dari lebar/tinggi gambar latar), dipetakan lewat transform `cover` yang
  sama dengan CSS latar (posisi tengah), dihitung ulang saat ukuran berubah. Jadi air terjun tetap menempel pada
  air terjun yang dilukis di potret maupun lanskap.
- Data per gambar di `games/data/flow-spots.js` (satu entri per permukaan; `kind` memilih preset):
  `{ 'mojo-bg/waterfall-land': [{ kind:'waterfall', top:[x0,x1,y], lip:k, bottom:[x0,x1,y], pool:{ cx, cy, rx, ry }, tint, depth }...], ... }`.
  Satu entri per air terjun. Bentuk trapesium (atas sedikit lebih sempit), titik bibir tebing (`lip`) untuk teknik 4/9.

### 2.2 Satu air terjun = satu mesh + satu kolam + partikel
| Teknik | Implementasi (WebGL1, GLSL ES 1.0, tanpa ekstensi wajib) |
|---|---|
| 1 | Mesh bidang 12 x 40 sel (vertex buffer statis), tidak ada state fisika. |
| 2 | `n1 = noise(uv * s1 + vec2(0, t * v1))` dari tekstur noise 256² tileable (FastNoiseLite, sudah divendor, dibuat sekali saat mount). Kecepatan `v1` per spot. |
| 3 | `uv += (noise(uv * s2 + vec2(0, t * v2)).rg - .5) * a`, a kecil (0,02-0,05). |
| 4 | Pita atas mesh dilengkungkan (vertex di 15 % atas mengikuti busur bibir tebing); mask `curv = 1 - smoothstep(0, .18, v)` menambah putih busa dan opasitas di bibir. |
| 5 | `edge = smoothstep(0, .18, u) * smoothstep(1, .82, u)` dikalikan ke alpha, ditambah noise supaya tepi tidak lurus. |
| 6 | Peta opasitas: noise ketiga beresolusi rendah, digeser lambat, memberi tirai tebal-tipis (alpha .35-.95). |
| 7 | Vertex shader: `pos.x += sin(v * 9 + t * 3 + seed) * amp * (1 - curv)`, `amp` 0,3-0,6 % lebar layar. |
| 8 | Kolam: elips (mesh kipas) dengan gradasi warna `mix(tintDangkal, tintDalam, smoothstep(0, 1, jarak dari titik jatuh))`, riak cincin dari titik jatuh (sin(jarak*k - t)). |
| 9 | Flow map 32 x 64 dibuat dari data spot (arah condong ke tengah di bibir, lurus di bawah); dua fase sampel bergantian (teknik flow map klasik, crossfade setiap 1,2 dtk) supaya tidak ada sentakan. |
| 10 | Emitter per spot: tetes `gl.POINTS` (sprite lingkaran di shader), lahir di garis jatuh, parabola ke atas-samping, mati di permukaan kolam. Kolam berisi maksimal 80 per spot, total ≤ 240. |
| 11 | Kabut: 6-10 quad billboard besar per spot dengan tekstur lingkaran lembut, bergeser pelan; alpha dikali `smoothstep` jarak ke garis permukaan kolam (pengganti depth-fade karena tidak ada depth buffer di 2D). |
| 12 | Di dalam kabut: pita spektral tipis `hue = f(sudut dari pusat kabut)`, alpha ≤ 0,18. **Batas warna pemilik (tanpa ungu/violet, tanpa neon):** pita dibatasi merah → kuning → hijau → sian, ujung biru-ungu dipudarkan ke 0. |

### 2.3 Kualitas, gerak dikurangi, gagal
- Maks 30 fps. Ukur rata-rata ms per frame; bila > 6 ms selama 2 dtk → kualitas turun (partikel ½, kabut ½, mesh
  12x24); bila masih > 6 ms → hanya teknik 1-6 dan 8. Tidak pernah lebih buruk dari gambar diam.
- `prefers-reduced-motion` atau pengaturan gerak dikurangi: satu frame dirender lalu berhenti (air tetap tampak
  berbusa dan berkedalaman, tidak bergerak).
- Tanpa WebGL / konteks hilang: kanvas dibuang, latar asli tampil seperti sekarang, 0 galat.
- Kanvas `pointer-events: none`, di bawah semua tombol (z seperti `DuniaWeather`).

### 2.4 Tempat dipasang
- **Fase 1:** layar wilayah "Pegunungan" di Mojo (`games/mojo-menu.js backdrop('mojo-bg/waterfall')`), potret dan
  lanskap (tiga air terjun).
- **Fase 2 (setelah fase 1 hijau):** Garasi Tempur arena "Kanyon Air Terjun", Mojo Chase "Air Terjun Rimba", latar
  gym air (Misty) di Duel Kartu. Masing-masing hanya butuh entri di `waterfall-spots.js`.

## 3. Hukum (gate `tools/qa-prd90-flow.mjs`, puppeteer, juga di CI)

| Hukum | Klaim | Bukti |
|---|---|---|
| W1 menempel | tiap spot menutup air terjun yang dilukis: ≥ 80 % piksel "biru-putih terang" di kotak spot pada gambar asli, pada 390x844, 844x390, 1280x800 | sampel piksel gambar + rect spot |
| W2 mengalir ke bawah | korelasi silang daerah spot antara frame t dan t+100 ms: geser vertikal > 0 (ke bawah), geser mendatar < ½ vertikal | 2 tangkapan kanvas |
| W3 tiap teknik nyata | untuk 12 teknik: mematikannya mengubah piksel daerahnya (rata-rata beda > ambang); merah bila teknik palsu | ablasi `set({on})` |
| W4 tepi lembut | alpha di 5 % tepi kiri/kanan spot < 0,2; di tengah > 0,5 | baca piksel |
| W5 kedalaman | luminans kolam turun dari titik jatuh ke tepi jauh (monoton dalam 3 cincin) | sampel cincin |
| W6 partikel terbatas | partikel ≤ 240, lahir di garis jatuh, mati di permukaan kolam | `state()` |
| W7 pelangi patuh | tidak ada piksel kabut dengan hue 260-320° (ungu) di atas alpha 0,05 | sapu hue |
| W8 hemat | rata-rata ≤ 6 ms per frame di headless dengan CPU 4x lambat, atau turun kualitas tercatat; berhenti saat tab tersembunyi; gerak dikurangi = 1 frame | `state()`, `visibilitychange` |
| W9 aman | tanpa WebGL (konteks dipaksa gagal): tidak ada kanvas, latar sama, 0 galat; tombol di layar tetap bisa diketuk (elementFromPoint bukan kanvas) | uji paksa |
| W10 dilihat | tangkapan 390x844 dan 1280x800, plus strip 4 frame (memperlihatkan aliran), dilihat sendiri | berkas png |

Merah dulu: gate dijalankan pada versi tanpa modul (W1-W10 gagal karena tidak ada kanvas), dan W3 diuji dengan satu
teknik dipalsukan (uniform diabaikan) → harus merah untuk teknik itu.

## 4. Berkas
- Baru: `games/dunia-flow.js`, `games/data/flow-spots.js`, `tools/qa-prd90-flow.mjs`.
- Ubah: `games/mojo-menu.js` (pasang/lepas saat layar Pegunungan), halaman Mojo yang memuat menu (tag script),
  `tools/ci-verify.sh`, manifest offline, token rilis.
- Dipakai ulang: `games/vendor/fastnoiselite` (tekstur noise), pola `dunia-glfx.js` (konteks WebGL, gagal aman),
  pola `dunia-weather.js` (mount, rAF hemat, IntersectionObserver). Tidak ada pustaka baru, tidak ada jaringan.

## 5. Batas jujur (ditulis sebelum dibangun)
- Ini ilusi aliran, bukan simulasi air (teknik 1, sesuai permintaan). Air tidak bereaksi pada sentuhan.
- "Soft particles" asli memakai depth buffer adegan 3D; di latar 2D diganti pudar terhadap garis permukaan kolam.
- Pelangi dibatasi tanpa ungu karena aturan warna pemilik; jika pemilik ingin pelangi penuh, itu keputusannya.
- Koordinat spot diukur dari gambar sekarang; gambar latar baru butuh ukur ulang (W1 akan merah bila lupa).

## 6. Audit total: permukaan mengalir di semua game (2026-12-18)

Cara sekarang digambar diperiksa dari kode (`DuniaWeather.mount`, `DuniaGLFX.attach`, kunci latar) dan gambar latar.
`DuniaWeather` = kanvas piksel beresolusi rendah (lava/ombak sebagai pita di bawah, angin/salju/hujan sebagai partikel);
tidak ada game yang menganimasikan air atau lava **yang dilukis di gambar latar**.

| Game / layar | Permukaan di gambar | Sekarang | Preset `DuniaFlow` | Teknik yang dipakai |
|---|---|---|---|---|
| Duel Kartu, gym air (Misty), `assets/background/Gym pokemon/water*_m.webp` | air terjun lengkung di belakang arena, kolam | `DuniaWeather` `waves` (pita ombak piksel di bawah), air terjun diam | `waterfall` + `mist` | 1-12 semua |
| Gym Pokemon G13C, latar `g13c-bg-water*` (3 varian) | air terjun, pancuran, kolam | gambar diam | `waterfall` + `mist` | 1-12 |
| Mojo, dunia Pegunungan `mojo-bg/waterfall-land/-port` | 3 air terjun + kolam berbuih | gambar diam | `waterfall` + `mist` | 1-12 |
| Mojo Chase "Air Terjun Rimba" (`mojo-chases.js` rimba) | air terjun di ujung jalan | `wind` | `waterfall` (jauh, kecil) | 1-7, 9 (tanpa partikel: jauh) |
| Garasi Tempur `kanyon-lava`, `gunung-api` | jatuhan lava, kolam lava | `DuniaWeather` `lava` (pita lava piksel) | `lavafall` | 1-9 + 10 (bara) + 11 (asap panas); 12 **tidak** (pelangi tak masuk akal di lava) |
| Garasi Tempur `pelabuhan`, `bawah-laut`; Mojo `beach-cove`, `beach-dock`, `coast`, `coastal-road` | garis pantai, laut | `waves` (pita) di Garasi; diam di Mojo | `shore` (buih menyapu pasir) | 2, 3, 5, 6, 8, 9 |
| Pokemon Bawah Laut (`pokemon-bawah-laut.html`) | seluruh layar di bawah air | `waves` | `caustics` (pola cahaya di dasar) + berkas cahaya | 2, 3, 6, 11 |
| Gym api / gunung (`volcano_m`) Duel Kartu dan G13C | aliran lava di latar | `lava` (pita) | `lavafall` | 1-11 |
| Kereta (backdrop sungai/jembatan) dan Mojo `broken-bridge`, `canyon-bridge`, `castle-bridge` | sungai di bawah jembatan | diam | `river` (datar, mengalir menyamping) | 2, 3, 5, 6, 8, 9 |
| Game lain (angin, salju, hujan, permen, stadion malam) | tidak ada permukaan cair | `wind`/`snow` | tidak dipakai | - |

Urutan kerja (nilai = sering dilihat × besar di layar × sekarang diam):
1. **Gym air Duel Kartu + G13C** (Misty: gym yang paling sering dimainkan, air terjun memenuhi latar).
2. **Mojo Pegunungan** (layar wilayah, potret dan lanskap).
3. **Garasi Tempur kanyon-lava / gunung-api + gym api** (preset `lavafall`: warna dan kecepatan lain, mesin sama).
4. **Bawah Laut** (`caustics`).
5. **Pantai dan sungai** (`shore`, `river`).

Satu mesin, preset hanya angka: kecepatan aliran, skala noise, warna dangkal/dalam, warna busa, jenis partikel
(tetes air / bara), kabut (uap / asap), pelangi (hanya air). Hukum W1-W10 berlaku per preset; W1 (menempel) diukur per
gambar latar, jadi setiap entri baru di `flow-spots.js` langsung teruji.

## 7. Hasil fase 1 (v66.0j, 2026-12-18)

Dibangun: `games/dunia-flow.js` (satu kanvas WebGL di bawah semua isi host, 12 teknik, maks 30 fps, penurun kualitas,
satu frame diam saat gerak dikurangi, tanpa WebGL = tidak ada kanvas), `games/data/flow-spots.js` (titik per lukisan),
`tools/qa-prd90-flow.mjs` (W1-W10, 30/0, di CI).

Dipasang: Duel Kartu melawan gym yang lukisannya `water_m` (Misty): dua air terjun samping dan dua tirai belakang,
tembus pandang (`gain` 0.45-0.6), tanpa kolam/kabut/pelangi karena gambarnya bawah air. Gym lain: tidak ada kanvas
(W10 memeriksa Brock).

Perubahan dari rancangan, dengan alasan:
- **Mojo Pegunungan tidak dipasang.** Lukisan `mojo-bg/waterfall` tidak pernah tampil: wilayah Pegunungan bermain di
  `rockslide` (`REGION_SCENE.gunung`). Kait di layar main Mojo akan jadi kode mati, jadi dicabut. Dua lukisan air
  terjun Mojo tetap di `flow-spots.js` sebagai bahan uji gate.
- **Pelangi = satu busur tipis**, hanya di satu air terjun per lukisan (`prism: true`), setengah atas, merah sampai
  sian. Versi pertama (cincin di setiap kabut) terlihat seperti gelembung sabun di tangkapan layar, jadi ditolak sebelum
  rilis.
- **Kabut hanya di kaki air terjun yang punya kolam** (bawaan), gaussian, memudar masuk dan keluar.
- Kolam air terjun kiri lanskap Mojo dihapus: kakinya tertutup pohon, kolamnya jadi noda abu-abu di atas pohon. W1 kini
  memeriksa kolam sendiri (>= 0.8 air/busa); kolam lama 0.725 = merah.

Bug yang ditangkap gate sebelum rilis: shader gagal kompilasi (presisi `t` beda di vertex/fragment); kolam tidak
tergambar karena `var quad` di dalam fungsi menutupi buffer `quad` (W3 depth 0, W5 0).

Batas yang tersisa: performa diukur di headless (draw 0.4 ms per frame); tablet sungguhan belum diukur. Lava, sungai,
pantai dan kaustik (bagian 6, prioritas 3-5) belum dibangun saat itu (kemudian: bagian 8-12).

## 8. Fase 3, bagian pertama: lava gym api (v66.2, 2026-12-18)

Dipasang: Duel Kartu melawan gym yang lukisannya `volcano_m` (Kiawe, Red). Empat jatuhan lava dari pita langit
(`gym/volcano_m` di `flow-spots.js`, preset `lavafall` yang sudah ada): dua lebar dengan kolam lava di kakinya
(y 0.29), dua tipis yang berakhir di punggung bukit. Titik diukur dengan pemindaian baris lava terang
(r > 225, g > 95, b < 120); W1 di Python dengan rumus gate: 1.0 / 1.0 / 0.99 / 1.0, kolam 0.925 dan 0.95.

Gate `qa-prd90-flow` diperbaiki dan diperluas:
- W1 kini berjalan untuk **setiap** gambar di `flow-spots.js`. Versi pertama hanya membaca dua gambar Mojo, jadi titik
  `gym/water_m` (Misty) tidak pernah diuji (sekarang 0.82 / 0.80 / 1.0 / 1.0).
- W2-W8 juga untuk `gym/volcano_m`; `prism` tidak diuji di gambar tanpa busur (lava tidak punya pelangi).
- W10 juga melawan Kiawe: satu kanvas aliran di meja, di bawah semua kartu.

Temuan saat memeriksa tangkapan: pita lava piksel `dunia-weather` (mode `lava` untuk gym api) menutup kedua tepi meja
dengan balok oranye setinggi layar, menimpa jatuhan yang dilukis. Di gambar yang lavanya kini mengalir, pita itu tidak
dipasang; tanpa WebGL pita kembali (W10: kanvas cuaca 0 bersama aliran, 1 tanpa WebGL).

## 9. Fase 3, bagian kedua: Garasi Tempur Gunung Api (v66.3, 2026-12-18)

Arena `gunung-api` (Raja Magma, dan pertandingan bebas/PvP yang mengundinya) kini mengalirkan lava lukisannya sendiri:
- lanskap: 5 jatuhan (kaskade kiri dalam dua bagian, mulut tengkorak, jatuhan di bawahnya, satu di kanan) dengan 3 kolam;
- potret: mulut tengkorak.

W1 lanskap: 0.98 / 1.0 / 1.0 / 0.8 / 0.88, kolam 0.9 / 0.975 / 0.9; potret 0.92.

Kanvas dipasang **di dalam lapisan paralaks** `.px-bg`, di samping `.px-img`. Lapisan itu bergeser dan diskalakan tiap
frame, jadi kanvas ikut bergerak tanpa hitungan tambahan (W11: kotak kanvas sama dengan kotak gambar, selisih < 1.5 px).
Saat layar diputar, gambar arena berganti land/port, dan aliran dipasang ulang dengan titik gambar baru. Sebelumnya cuaca
juga tidak dipasang ulang saat diputar dan memakai gambar lama. Pita lava piksel tidak dipasang selama lava mengalir;
tanpa WebGL pita kembali.

Bukti merah: `garasi-tempur.js` lama dengan titik yang sudah ada gagal W11 dua kali (kanvas 0, pita piksel 1); baru 63/63.

Belum: `kanyon-lava`. Air terjunnya dilukis abu-abu bercorak; detektor air W1 (biru atau sangat terang) tidak
mengenalinya, dan jatuhan lavanya tipis (W1 0.45-0.56). Perlu detektor per gambar sebelum dipasang, tidak ditebak.

## 10. Fase 4: cahaya bawah laut, `caustics` (v66.4, 2026-12-18)

Pokemon Bawah Laut digambar dengan kode (PIXI: gradien, sinar diam, pasir), tanpa gambar latar. `DuniaFlow` mendapat
jenis spot ketiga, `caustics`, dan `img: 'host'` (rect 0..1 langsung ke host, tanpa "cover").

Teknik yang dipakai:
- jaring cahaya: dua lapis garis isoline noise (`pow(1 - |2v - 1|, 9)`), digeser ke arah berbeda (2 pan);
- tiap lapis membengkokkan lapis lain (3 uv), jadi garis bergoyang dan tidak sekadar meluncur;
- bercak yang menerang dan meredup pelan (6 opacity);
- sinar miring dari permukaan yang berayun (7 wave);
- jaring paling tajam di dasar (`floor` 0.87 = `FLOOR_Y` game) dan memudar ke atas (8 depth).

Lapisan dipasang `position: fixed`, z 1, sama dengan lapisan cuaca: di atas kanvas PIXI, di bawah semua sprite DOM
(z 37-40) dan HUD (z 50). Ketukan tembus (`pointer-events: none`). Biayanya 0.17 ms per frame.

Gate W12:
- frame sama pada t yang sama, bergerak setelah 0.5 s;
- kelima saklar masing-masing mengubah frame (pan 31, uv 26, opacity 10, wave 18, depth 20);
- alfa dekat dasar 28 vs 7 di air terbuka;
- 0 ungu;
- satu frame diam pada reduced motion;
- di game di bawah HUD;
- tanpa WebGL tidak ada host tersisa.

Merah: mesin lama tidak mengenal `caustics`, dan gate macet di W12.

Gate diperketat di bagian yang sama. W8/W12 reduced motion kini menunggu frame diam stabil, tidak lagi 0.4 s tetap.
W11 menunggu gambar potret, tidak lagi 1.5 s tetap. Di mesin yang sibuk, keduanya gagal pada kode yang benar.

`kanyon-lava` dibangun v66.7 (bagian 12). Fase 5 lihat bagian 11.

G13C (`pokemon-run.html`) sengaja tidak dikerjakan. Gambar gym di sana hanya muncul acak di pertarungan trainer, diredupkan
ke 55 %, dan airnya dilukis sebagai pancuran melengkung. Model jatuhan lurus tidak menempel di lengkungan itu.
Nilainya kecil (redup dan jarang), risikonya salah tempel.

## 11. Garasi Tempur Bawah Laut (v66.6) dan audit fase 5 (2026-12-19)

**Dibangun: kaustik di arena Garasi Tempur `bawah-laut`.** Arena ini di bawah laut dan lantainya pasir.
- Entri `gt-arena/bawah-laut-land` (`floor` 0.7, 4 sinar, `gain` 0.9) dan `-port` (`floor` 0.78, 3 sinar, `gain` 0.85).
- Rect seluruh gambar, dipasang di lapisan parallax seperti Gunung Api, jadi ikut bergerak dengan gambar.
- `floor` land 0.7, bukan 0.82: pasir yang terlihat ada di atas dock kartu. Dengan 0.82, jaringnya jatuh di bawah dock.
- Pita ombak piksel (`waves`) dilewati bila kaustik terpasang, sama seperti aturan lava. Tanpa WebGL pita itu kembali.
- `pelabuhan` tetap memakai pita ombaknya: lautnya hanya garis tipis di horizon.
- Gate:
  - W1 untuk kaustik: separuh atas rect harus air terbuka, biru (b > r + 10) di >= 60 % dari 900 titik. Terukur:
    Bawah Laut .90 land dan .65 port; Pelabuhan .37 dan Gunung Api .09 akan merah.
  - W11: Bawah Laut 1 kanvas di lapisan parallax, kotak sama dengan gambar, 0 kanvas cuaca piksel. Pelabuhan 0 kanvas
    aliran dan 1 pita ombak.
- Hasil terlihat: garis cahaya tipis bergerak di pasir. Sengaja halus; gambar arenanya ramai.

**Fase 5: dibangun sebagai `sea` (air datar), untuk laut di beranda Timmy Kapal.** `shore` dan `river` tidak dibangun:
tidak ada gambar yang sedang tampil dengan pantai atau sungai yang terlihat oleh pemain. Setiap kandidat diperiksa:
- Kereta `bg-bl-jembatan` (level 15, 16, 20-25, 31): sungai di ngarai, y 0.70-0.85 gambar.
  - Landscape: latar papan `center top / 100% 150%`, jadi sungai jatuh di y 1.05-1.28 layar (di luar layar).
  - Potret 390x844: sungai di y 464-717 layar, di bawah papan (152-497) dan panel (501-844). Diukur di level 15.
- Mojo `beach-cove`, `coastal-road`, `garage-harbour`: hanya tampil sebagai thumbnail kecil di kartu wilayah. Layar main
  Mojo tidak memakai gambar-gambar itu.
- Garasi Tempur `pelabuhan`: laut hanya pita tipis di horizon. Pita ombak piksel tetap.

Pelajaran fase 1 berlaku: preset tanpa tempat tampil adalah kode mati, jadi `shore` dan `river` tidak ditulis.

**Laut beranda Timmy Kapal (`sea`, v66.6).** Beranda memakai `tk-scene/sunset-port` sebagai latar penuh (`#home-sky`,
lapisan parallax). Di 1280x800 laut pelabuhan dengan jalur pantulan matahari terlihat di y 410-525 layar. Di potret
sebagian besar laut tertutup tombol.
- Spot `sea`: quad empat sudut (tepi atas = air jauh, tepi bawah = tepi dermaga yang menurun ke kanan), `sun` = kolom
  matahari. Land `[[0.30,0.575],[1,0.575],[1,0.725],[0.30,0.625]]`, sun 0.60; port
  `[[0.38,0.558],[1,0.55],[1,0.685],[0.38,0.585]]`, sun 0.775.
- Teknik:
  - alun panjang yang memadat ke horizon (perspektif `z = 1/(0.85v + 0.15)`) dan bergeser mendekat (2 pan);
  - garis yang bergoyang (3 uv);
  - tepi lembut di empat sisi (5 edge);
  - bercak terang-redup (6 opacity);
  - air jauh lebih samar (8 depth);
  - kilau yang berkedip (7 wave), lebih rapat dan terang di kolom matahari.
- Topeng dari gambar sendiri (`o.mask`, diperkecil ke 512 px): hanya piksel yang terbaca air (biru dominan, atau terang
  di kolom matahari) yang diberi cahaya. Tonggak, kapal dan pelampung tidak dicat. Sebelum topeng dimuat, laut menunggu.
- `o.pos: 'bottom'` untuk gambar `center bottom / cover`.
- Putar layar: gambar ditukar ke versi orientasi baru dan laut dipasang ulang. Sebelumnya beranda tetap memakai gambar
  orientasi pertama.
- Gate W13 (86/86):
  - frame tetap pada t yang sama dan bergerak setelah 0.5 s;
  - keenam saklar mengubah frame;
  - kayu gelap alfa 0.03 vs air 2.5;
  - kilau 3.42 % piksel di kolom matahari vs 0.20 % di tempat lain;
  - 0 ungu, 0.16 ms per frame, satu frame diam saat reduced motion;
  - di game: kanvas di lapisan langit, tombol mulai di atasnya, putar ke potret menukar gambar, tanpa WebGL hanya gambar.
- Merah:
  - mutasi topeng mati membuat kayu menyala (3.23 vs air 2.64);
  - hukum kolom matahari versi pertama merah pada shader pertama (1.17x). Shader lalu diperbaiki dengan kilau yang
    lebih rapat di kolom itu.

Latar level Timmy Kapal (`harbor-dock`, `island-cliff`, `jungle-falls`, `underwater`) ada di belakang papan grid.
Keterlihatannya belum diukur, jadi belum dipasang.

## 12. Garasi Tempur Kanyon Lava (v66.7, 2026-12-19)

Lukisan landscape punya tiga jatuhan lava dan dua air terjun putih. Potret hanya punya air terjun putih.

- Dipasang: tiga jatuhan lava landscape, cakupan W1 (aturan lava r > 190, r > b + 70):
  - cascade di puncak tebing di belakang logo, 0.74;
  - jatuhan kiri atas, 0.96;
  - jatuhan kanan, 0.80.
- Tidak dipasang:
  - segmen lava kiri bawah: berkelok, cakupan terbaik 0.62-0.67 dari tiga ukuran yang dicoba;
  - air terjun putih (land dan potret): untaian putih dengan celah gelap, cakupan air 0.39-0.69. Lembaran yang mengalir
    halus akan mengecat celahnya.
- Landscape: pita lava piksel dilewati karena lavanya sendiri mengalir. Potret: tanpa aliran, pita lava piksel tetap.
- Gate W11: Kanyon Lava 1280x800 1 kanvas di lapisan parallax, kotak sama dengan gambar, 0 kanvas cuaca piksel.
  W1 memeriksa ketiga spot (88/88).

Dengan ini setiap lukisan yang tampil dan punya air atau lava yang bisa dibuat mengalir sudah dipasang. Yang tidak
dipasang ditulis dengan alasannya di bagian 7, 10, 11 dan 12.

## 13. Fase 5b: layar main Timmy Kapal (v66.8, 2026-12-19)

Bagian 11 menunda latar level Timmy Kapal karena keterlihatannya belum diukur. Sekarang diukur di layar main sungguhan
(1280x800, 390x844, 800x1280), dengan papan dan panel di tempatnya: air yang tidak tertutup papan dan panel 9-21 % dari
layar. Peta dunia memperlihatkan 11-18 % (langit di belakang judul) dan atlas 0 %, jadi keduanya tetap diam.

- Dipasang oleh `games/tk-board-look.js` di atas lukisan yang bernapas (`center bottom / cover`), satu kanvas, z 0:
  - `jungle-falls` (Kon-Tiki): laguna saja, `sea` dengan topeng gambar (W1 .68 land, .77 port);
  - `harbor-dock` (Mayflower, Cutty Sark, Queen Mary, Missouri, Arizona): laut terbuka sampai tepi dermaga (.71, .92);
  - `island-cliff` (Calypso, Vasa): teluk di potret saja (.94);
  - `underwater` (Nautilus): jaring kaustik di lantai pasir, seperti Garasi Bawah Laut.
- Tidak dipasang, dengan alasan terukur:
  - dua air terjun putih `jungle-falls` (W1 .87-.94): tertutup panel perintah (landscape) dan papan (potret), 0 %
    terlihat di ketiga ukuran;
  - teluk `island-cliff` landscape: papan menutup seluruh tingginya, 10 % terlihat;
  - `sunset-port` di layar main: dunia harbor-dawn tidak punya papan grid, jadi lukisannya tidak pernah tampil di sana.
- Laut menggantikan kilau partikel di gambar yang sama; gelembung bawah laut tetap. Tanpa WebGL kilau kembali.
- Saat permainan berhenti (`tkg--ask`, jeda) frame terakhir ditahan: `DuniaFlow` mendapat `fx.hold(on)`. Mount dicoba
  sekali per gambar, jadi tanpa WebGL tidak ada percobaan ulang di setiap perubahan gaya.
- Gate W14 (`tools/qa-prd90-flow.mjs`, 102/102): tiap spot >= 15 % terlihat di layar main pada ketiga ukuran; setiap
  kunci `tk-scene` kecuali sunset-port terpasang; satu kanvas di dalam lukisan, ketukan tembus, berjalan, gambar cocok;
  hold saat `tkg--ask`; <= 2 kanvas setelah 9 papan; tanpa WebGL kilau kembali.
- Merah: versi pertama gate merah pada air terjun jungle (0.00 terlihat), teluk island-cliff landscape (0.10) dan
  sunset-port (tidak pernah terpasang); ketiganya lalu dicabut dari daftar dengan alasan di atas.

