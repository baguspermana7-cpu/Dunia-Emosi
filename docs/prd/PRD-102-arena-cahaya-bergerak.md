# PRD-102 Arena dengan cahaya bergerak: matahari dan bulan melintas, bayangan ikut berputar

Status: rancangan, 2026-12-20. Belum ada kode game yang diubah. Angka "terukur" dihitung dari kode di repo pada tanggal itu
dan dari satu proses headless (390x844) di port 8431 yang sudah dimatikan; cara mengulang ada di bagian 8.

## 0. Permintaan pemilik (2026-12-20)

> "Yg di pertarungan pokemon itu ada seolah-olah matahari atau bulannya bergerak sehingga lightingnya bergerak, dll.
> Rancang PRD agar lebih keren"

Dua tafsir. (a) Matahari atau bulan terlihat berjalan di langit arena. (b) Cahaya di seluruh adegan ikut bergerak:
arah sorot di kartu, bayangan di lantai, warna langit. Yang dibuat: (b) di semua layar tempur, dan (a) di tempat langit
memang terlihat. Cahayanya adalah produknya; piringan matahari hanya bagian kecil darinya (lihat 1.5 dan 3.5).

## 1. Temuan (dibaca dari kode)

### 1.1 Layar tempur Pokemon yang ada

| # | Layar | Berkas | Latar digambar sebagai |
|---|---|---|---|
| 1 | Duel Kartu (petualangan, Lawan Teman, Piala) | `games/gym-card.js`, `gym-card.css`, `gc-table-fx.js`, `gc-engine.js` | gambar CSS `--gc-arena-bg` di `.gc-table` (`gym-card.js:979`; `gym-card.css:461-462`), kartu di `.gc-slot` di atas `.gc-arena` (`gym-card.js:971`) |
| 2 | Legenda Mengamuk (babak bonus setelah duel) | `games/gym-legend.js`, `gym-legend.css` | gradien gelap tetap di atas gambar yang sama: `gym-legend.css:4`; gambar dipasang lewat `--gc-arena-bg` (`gym-legend.js:296`) |
| 3 | Pertarungan klasik (Gym Pokemon, ada giliran dan kuis) | `games/gym-pokemon.html`, `battle-arena.js` | `#battle-bg` (`gym-pokemon.html:26-27`, gambar diisi `:2450`) ditambah `ba-backdrop` milik BattleArena (`battle-arena.js:322`, drift 14 detik `:197`) |
| 4 | PvP dan Turnamen klasik | `games/data/battle-modes.js` memakai BattleArena | sama dengan 3 (komentar `battle-arena.js:26-27`: "Adopted by gym-pokemon.html + battle-modes.js") |
| 5 | Latih tanding pelatih di Pokemon Run | `games/pokemon-run.html` | `#tr-battle-bg` dengan `filter:brightness(.55) saturate(.8)` tetap (`:103-106`) |

Bukan layar tempur Pokemon dan tidak disentuh: Garasi Tempur (truk, `garasi-tempur.html`, `gt-fx.js`), Mojo Chase, Mario Pokemon,
Pokemon Birds, Pokemon Bawah Laut (tidak ada pertarungan: 0 kemunculan "battle" di dua yang terakhir). `grep -rli "pokemon\|poke" games/*.html`
mengembalikan 13 berkas; yang punya pertarungan hanya 1, 3, 4, 5 di atas.

Mode 1 sampai 4 membuka halaman yang sama, `gym-pokemon.html`, yang memuat semua skripnya (`:602-620`, `:3203-3219`). Jadi satu modul
cahaya yang dimuat di sana mencakup layar 1 sampai 4 tanpa halaman baru.

### 1.2 Satu-satunya latar: tujuh plat potret 893x1600

`gym-pokemon.html:1201` `TRAINERS` punya 105 pelatih. Penghitungan `bg:` pada baris `{id:..., name:...}`:
`gym_m` 35, `gym2_m` 33, `forest_m` 18, `water_m` 8, `water2_m` 8, `water3_m` 1, `volcano_m` 2
(`BG_BASE = '../assets/background/Gym pokemon/'`, `:1460`). Saya membuka ketujuh gambar (`assets/background/Gym pokemon/*_m.webp`):

| Plat | Apa isinya | Langit terlihat? | Sumber cahaya yang masuk akal |
|---|---|---|---|
| `gym2_m` (33 pelatih) | stadion terbuka: langit biru, awan, tribun, lapangan rumput bergaris | ya, ~25 % bagian atas | matahari/bulan di langit |
| `gym_m` (35) | aula tertutup, panel lampu langit-langit sudah menyala | tidak | sorot lampu panggung |
| `forest_m` (18) | rimbun pohon, tajuk menutup | tidak (celah daun) | berkas cahaya lewat daun |
| `water_m` (8) | bawah laut, berkas cahaya dari permukaan sudah dilukis | permukaan | berkas dari permukaan |
| `water2_m`, `water3_m` (9) | laboratorium teknologi, jendela langit di atas | jendela | berkas lewat jendela |
| `volcano_m` (2) | gua lava, langit awan gelap | tidak | cahaya lava dari bawah |

Akibatnya: matahari yang berjalan di langit hanya benar untuk 33 dari 105 pelatih (31 %). Untuk 72 sisanya "cahaya bergerak"
harus berarti hal lain yang masuk akal di plat itu (sorot panggung, berkas daun, berkas air). Satu modul, satu sudut cahaya,
tujuh profil. Bagian 3.5.

### 1.3 Cahaya yang sudah ada, dan mengapa tidak terasa bergerak

1. `DuniaCinema` sudah memasang satu lapisan cahaya di halaman ini. `dunia-cinema.js:54` memetakan `'gym-pokemon': 'arena'`;
   tema `arena` di `:46`. Lapisannya `position:fixed; z-index:2147483000; mix-blend-mode:soft-light` (`:80-81`), berisi kunci hangat
   dari kiri atas (radial di `14 %`/`86 %`, `paint()` `:85-104`), isi dingin, kabut horizon, vinyet. Ia berada DI ATAS kartu dan semua VFX.
   Geraknya hanya figure-eight kecil, tier 2 saja: `dunia-cinema.js:215-220` (`sin(t*0.11)*9`, `sin(t*0.07+1)*7` persen, tiap 100 ms).
   Arah cahaya tidak pernah berubah; tidak ada siang atau malam.
2. Tiap kartu di arena punya titik cahaya sendiri, `--lx/--ly`, yang mengorbit 9 detik tanpa tahu apa pun tentang adegan:
   `gym-card.css:238` `#gc-root .gc-slot .gk.gk-idle { animation: gcIdle ..., gkOrbit 9s linear infinite }`, `:240` `@keyframes gkOrbit`.
   Terukur (390x844, giliran 1, tiga cuplikan berjarak 3,3 detik): `--lx/--ly` = `39.1 %/16.6 %`, `75.8 %/61.8 %`, `23.1 %/46.5 %`
   padahal `GymCard.state().turn` tetap 1. Jadi "cahaya bergerak" sekarang adalah putaran kosmetik per kartu, bukan matahari.
3. Bayangan lantai kartu tetap: `gym-card.css:471` (`.gc-slot::before`, elips 22 px di `bottom:-14px`, selalu lurus ke bawah).
   Bayangan gambar makhluk tetap: `gym-card.css:92` (`drop-shadow(0 .25em .2em ...)`), dan PRD-87a sudah menetapkan aturan
   "bayangan statis; cahaya yang mengorbit hanya menggerakkan lapisan cahaya, tidak pernah box-shadow" (`gym-card.css:234-235`).
   Gradien naungan di `.gk-light` vertikal tetap: `linear-gradient(180deg, rgba(255,255,255,.25), transparent 40%, rgba(0,0,0,.25))` (`gym-card.css:243`).
4. `#battle-bg::after` (klasik) gradien vertikal tetap `rgba(0,0,0,.38)` atas dan `.55` bawah (`gym-pokemon.html:27`).
   `.gc-arena` punya sorot putih statis `radial-gradient(... rgba(255,255,255,.45) ...)` (`gym-card.css:464`).
5. Warna langit hanya satu: langit plat. Tidak ada kode jam atau fase hari di layar tempur. Ada kode waktu hari di tempat lain
   yang bisa dipakai sebagai acuan, tidak sebagai dependensi: `games/scenery-engine.js:25-48` (palet pagi, siang, sore) dan
   `games/mojo-chase-atmos.js:727-746` (`timeOfDay()`). Peringatan: palet `sore` di `scenery-engine.js:40` memakai `0x35306a`
   dan `0x6a4a86` (ungu dan biru tua), yang dilarang pemilik; palet itu TIDAK boleh disalin.

### 1.4 Hal yang harus dipatuhi (dibaca dari kode)

- Tier kualitas: `dunia-cinema.js:66-73`: mulai 1, naik ke 2 setelah 3 detik >= 55 fps, turun kalau dua detik berturut-turut < 45 fps,
  `lowEnd` (memori <= 2 GB atau <= 2 inti, `:65`) dibatasi 1; `?cineq=0|1|2` mengunci tier untuk gerbang (`:73`). Terukur: di headless
  390x844 tier jatuh ke 0 sendiri (`quality: 0`, frame 197 lalu 261 dalam 6,6 detik, kira-kira 10 fps, perangkat lunak). Jadi gerbang
  HARUS mengunci tier; tier otomatis tidak bisa dipakai sebagai bukti di headless.
- Gerak reduced: OS `prefers-reduced-motion` atau `localStorage du-reduced-motion=1` (`dunia-cinema.js:61-64`); `gym-card.js:54`
  `reduced()`; `gym-card.css:219-222` memotong semua animasi jadi 150 ms.
- Satu lapisan soft-light yang digabung terukur 57 fps pada CPU 4x lambat; grade layar penuh dengan `backdrop-filter` 26 fps dan sudah
  dibuang (`dunia-cinema.js:5-17` dan komentar tier `:66-68`). Kanvas layar penuh yang digambar ulang tiap frame menggandakan waktu ketuk-ke-layar
  (`dunia-cinema.js:84-87`). Pelajaran: satu lapisan, tanpa blend yang tidak perlu, gerak berat lewat compositor.
- Filter SVG per elemen pernah menggantung headless 30 detik (599 `feDropShadow`); aturan proyek: satu filter per lapisan, bukan per elemen.
  Kartu sudah punya satu `drop-shadow` per kartu di `gym-card.css:92` dan `filter:` di animasi wind-up `gym-card.js:1593`.
  Modul baru tidak menambah filter apa pun.
- Cuaca ambient sudah ada di arena: `DuniaWeather.mount($('.gc-arena'), ...)` (`gym-card.js:985`), kanvas `z -1`, maksimal 24 gambar per detik,
  berhenti saat tab tersembunyi atau di luar layar (`dunia-weather.js:24`, `:410`). Alir air bergambar `DuniaFlow` di `.gc-table`, `z -1` (`gym-card.js:988`).
  Lapisan baru harus duduk DI ATAS keduanya dan DI BAWAH kartu supaya hujan dan salju ikut ternaungi.
- Z-order efek serangan: `VFX.Poke` memakai `z-index:99994` (`vfx-poke.js:38`), kilat tipe `.gc-flash` `99970` dengan `mix-blend-mode:screen`
  (`gym-card.css:320`), cut-in `99990` (`gym-card.css:544`). Modul baru tetap di bawah semuanya.

### 1.5 Terukur: sebagian besar plat tertutup kartu di ponsel potret

Tangkapan 390x844 (layar Misty, plat `water_m`): panel HUD (8 sampai 135 px) dan kartu (172 sampai 360 px) memakai hampir seluruh lebar;
plat terlihat hanya sebagai garis tipis di antara dan di atasnya. Konsekuensi desain: di ponsel potret piringan matahari nyaris tidak terlihat.
Yang terlihat adalah (1) warna dan kecerahan keseluruhan plat, (2) sorot dan naungan di kartu, (3) bayangan lantai di bawah kartu,
(4) cahaya di tepi. Piringan matahari/bulan dan awan terlihat jelas di lanskap (844x390, 1000x657, 2000x1314). Hukum bukti memakai
perbedaan warna rata-rata dan posisi sorot, bukan "terlihat piringan" (hukum C10).

### 1.6 Titik sambung di kode (tempat modul menempel)

- `startDuel` membangun meja di `gym-card.js:971-977`, memasang cuaca `:985`, alir `:988`, lalu `render()` (`:992`). Tempat pasang: tepat setelah `:988`.
- `render()` dipanggil sesudah tiap event; `GymCard.state()`, `view()`, `busy()` adalah pintu baca (`gym-card.js:1970`, dipakai
  `tools/qa-prd81-gym-card.mjs:23`). Modul membaca `S.st` hanya-baca, seperti `gc-table-fx.js:1-12` ("this file never reads or changes the state" untuk
  perhitungan; ia membaca DOM). Mesin `gc-engine.js` tidak disentuh.
- Urutan serangan di `hit(ev)` `gym-card.js:1583`: wind-up `:1593`, signature `:1617`, dampak `:1625+`, `render()` di akhir `:1643`.
  `VFX.Poke.signature` mengembalikan `{ landMs, ms }`; durasi KO/besar 1400-2200 ms (hukum L2 di `tools/test-poke-signatures.mjs:3-4`).
- DuniaCinema sudah membungkus `VFX.Poke.impact` untuk meredupkan lapisannya sebentar (`dunia-cinema.js:184-189`, `pulse('hit')` -> opasitas `.55*lightK`
  selama 260 ms, `:224`). Itu satu-satunya "peredupan saat serangan" yang ada.

## 2. Tujuan dan bukan tujuan

Tujuan:
1. Cahaya berpindah sungguhan selama duel: matahari (siang) atau bulan (malam) melintas, dan sudut cahaya di kartu, bayangan lantai, dan warna adegan mengikuti.
2. Satu modul untuk semua layar tempur (bagian 1.1 nomor 1 sampai 4; nomor 5 opsional), bukan salinan per layar.
3. Biaya kecil dan terbukti: satu lapisan di jalur dasar, tier tinggi menambah hanya yang jalan di compositor.
4. Teks kartu tetap terbaca di setiap jam (kontras >= 4.5).
5. Efek serangan yang sudah ada tetap persis; cahaya ikut meredup lalu pulih.

Bukan tujuan:
- Mengubah aturan, angka, RNG, atau hasil duel. Mesin tidak disentuh; keputusan komputer tidak disentuh.
- Menggambar ulang plat (tidak ada gambar baru di fase 1 sampai 3; fase 4 opsional).
- Shader WebGL. Alasan: `dunia-cinema-pixi.js` dan `dunia-glfx.js` ada untuk game Pixi/Canvas; arena Duel Kartu adalah DOM, dan GL menambah satu konteks
  di ponsel yang sudah menjalankan `DuniaFlow` (WebGL) pada plat bergambar alir.
- Mengubah kartu di tangan pemain (tray). Kartu tangan tidak ikut disorot; keterbacaan ada di sana.
- Menambah aset audio.

## 3. Desain

### 3.1 Satu modul: `window.ArenaLight` (`games/arena-light.js` + `games/arena-light.css`)

ES5, tanpa build, tanpa pustaka, seperti `dunia-weather.js`. Satu implementasi, dipakai semua layar.

```
var al = ArenaLight.mount(hostEl, { plate: 'gym2_m', skin: 'duel' | 'classic' | 'legend', startHour, progress: () => 0..1, root: sceneRootEl })
al.progress(p)        suapan kemajuan duel 0..1 (hanya-baca dari game; modul tidak pernah menulis ke game)
al.cine(kind, opts)   'windup' | 'impact' | 'end': peredupan saat serangan (3.9)
al.set({ hour, hold }) kunci jam untuk gerbang dan tangkapan layar
al.state()            { on, tier, plate, hour, phase, angle, elev, dim, reduced, ticks, avgMs, p95Ms, layers }
al.destroy()
```

Jalur parameter URL (pola `?cineq=`, `dunia-cinema.js:73`): `?arenalight=0` mati total, `?arenaq=0|1|2` kunci tier, `?arenatime=<jam 0..24>` kunci jam awal.
Tanpa modul (skrip tidak termuat atau melempar galat) duel berjalan persis seperti hari ini: setiap pemanggilan di `gym-card.js` dibungkus
`try { ... } catch (e) {}` seperti `gym-card.js:979-990`.

### 3.2 Keputusan: jam awal = jam lokal perangkat, lalu bergerak mengikuti duel

Opsi yang ditimbang:

| Opsi | Kebaikan | Keburukan |
|---|---|---|
| A. Murni jam dinding nyata | cocok dengan hari anak | duel 4 menit = 1 derajat busur: matahari tidak terlihat bergerak. Gagal permintaan inti. |
| B. Murni kemajuan duel dari jam tetap | gerak jelas | duel selalu mulai dan berakhir di jam yang sama, membosankan |
| C. Jam awal = jam lokal; lalu maju 6 jam dalam-permainan sepanjang duel (kemajuan duel) | gerak jelas; tiap sesi beda; anak bermain jam 19 melihat malam | perlu penjelasan di bagian batas jujur |

Dipilih C. Jam awal `h0` = jam lokal perangkat (`new Date().getHours() + menit/60`), duel memajukan `6 * P` jam dalam-permainan (= 90 derajat busur, 3.3),
`P` kemajuan duel. Alasan: setiap duel menyeberangi minimal satu pergantian visual (12:00 sampai 18:00 menyeberangi jam emas; 18:00 sampai 24:00 senja ke malam;
00:00 sampai 06:00 malam ke fajar; 06:00 sampai 12:00 matahari naik) dan busurnya selalu berubah arah karena sudut diukur dari azimut, bukan dari
ketinggian (yang hampir diam saat tengah hari).

Kemajuan duel `P` (monoton, tidak pernah turun):
`Ptarget = max(giliran / RULES.MAX_TURNS, 1 - min(LP0, LP1) / RULES.LP)`, dengan `RULES.MAX_TURNS = 30` dan `RULES.LP = 44` (`gc-engine.js:64-66`).
LP kecil berarti duel mendekati akhir, jadi klimaks duel jatuh di senja atau bulan penuh. `P` mengejar `Ptarget` dengan konstanta waktu 8 detik
(cahaya meluncur, tidak melompat). Lantai gerak: bila `Ptarget` tidak naik 20 detik, `P` merayap `+0.0007/s` sehingga adegan tidak pernah diam
berlama-lama (sekitar 0,1 derajat per detik; 6 derajat per menit, ~24 px per menit di lebar 390).

Pengecualian: Legenda Mengamuk memakai `P` dari 0,75 ke 1 sepanjang babaknya (waktu pendek, drama akhir). PvP memakai aturan yang sama; cahaya adalah ruang-layar
(satu perangkat, nampan atas diputar 180 derajat oleh CSS `gym-card.css:648`, arena tidak diputar), jadi tidak ada sisi yang "membelakangi matahari".

Pemilih manual (Pagi / Siang / Sore / Malam / Otomatis) tidak dibuat di fase 1; lihat bagian 9 keputusan 3. Saat dikunci, rentang geraknya dipersempit ke 1,5 jam
supaya "Siang" tidak berakhir di senja.

### 3.3 Busur dan sudut cahaya (satu sumber kebenaran)

Jam dalam-permainan `h = h0 + 6P` (mod 24). Surya: 06:00 sampai 18:00; bulan: 18:00 sampai 06:00; keduanya memakai rumus yang sama:
`theta = ((h - 6) mod 12) / 12 * 180` derajat. `theta = 0` cakrawala kiri, 90 tengah, 180 cakrawala kanan.

- Ketinggian `elev = sin(theta)` (0 di cakrawala, 1 di puncak).
- Posisi layar sumber: `sx = 50 - 46 * cos(theta)` persen, `sy = Yh - (Yh - 6) * elev` persen, dengan `Yh` garis cakrawala plat (profil, 3.5; `gym2_m` sekitar 34 %).
- `state().angle` = `theta` (0..180). Inilah besaran yang diuji hukum C1.
- Untuk kartu: titik sorot `--lx = clamp(sx, 14, 86)`, `--ly = 12 + 28 * (1 - elev)` persen (matahari rendah menyorot dari samping dan lebih jauh dari tepi atas);
  sudut naungan `--al-ang = 180 + (theta - 90) * 0.5` derajat (gradien `.gk-light` berputar setengah dari busur: kartu tetap terbaca, tidak terbalik).
- Bayangan lantai: geser `--al-sx = cos(theta) * 10 px` (menjauh dari sumber), panjang `--al-sl = clamp(1 / max(tan(asin(elev)), 0.35), 0.9, 2.2)` (rendah = panjang),
  kepekatan `--al-so = 0.18 + 0.20 * elev` siang, `0.14` bulan.

Pergantian siang ke malam: kunci cahaya berpindah dari matahari ke bulan di cakrawala (`elev` mendekati 0 pada 18:00); kekuatan kunci `k` menurun ke 0
lalu naik lagi dengan warna bulan, jadi tidak ada lompatan posisi.

### 3.4 Kunci langit (keyframe)

Enam kunci, siklik, interpolasi linear dalam ruang cahaya-linear dengan smoothstep antar kunci. Semua warna hangat atau teal-abu; tidak ada ungu, biru tua,
neon, kaca (aturan pemilik 2026-10-15, memori `feedback_design_slop_tells_owner_2026_10_15`).

| Kunci | Jam | Langit atas | Langit horizon | Cahaya kunci | Naungan (ambient) | Kekuatan kunci k | Bintang |
|---|---|---|---|---|---|---|---|
| fajar | 06:00 | `#8FB9C9` | `#F4BE8E` | `#FFC38A` | `#E9C3A0` | 0,70 | 0,15 |
| pagi-siang | 10:00 / 14:00 | `#6FB7E6` | `#CFE8F2` | `#FFF3D2` | `#FFFFFF` | 0,85 | 0 |
| jam emas | 16:30 | `#7FB0C8` | `#F5C27A` | `#FFB867` | `#F2CFA0` | 1,00 | 0 |
| senja | 18:15 | `#5C7F8E` | `#E98B5A` | `#F08A4B` | `#D9A27C` | 0,60 | 0,25 |
| malam | 21:00 | `#1E3A3F` | `#3F5E5A` | bulan `#CFE3E0` | `#6F8F91` | 0,45 | 1,0 |
| larut | 03:00 | `#1B3338` | `#35524F` | bulan `#CFE3E0` | `#6A8A8C` | 0,40 | 1,0 |

Pagar warna (hukum C8, bukan sekadar daftar hex): pita hue 250 sampai 300 derajat dilarang pada semua warna kunci dan pada piksel tangkapan
(pelajaran `feedback_colour_ban_by_hue_not_string`: melarang satu hex meninggalkan 1.238 literal sewarna); hue 205 sampai 250 dengan lightness < 30 % juga dilarang (biru tua).
Malam ditetapkan teal-arang, bukan navy. Selera akhir tetap di pemilik (keputusan 2).

Naungan malam dibatasi: luminans efektif plat di bawah lapisan tidak boleh turun di bawah 55 % luminans siang di area kartu, supaya kartu tidak "tenggelam".
Ini sengaja kompromi antara tampak malam dan terbaca (hukum C2).

### 3.5 Profil per plat (satu modul, tujuh profil)

Profil = tabel data kecil di `arena-light.js`: `{ sky, Yh, shafts, floodlights, clouds, stars, mood }`.

| Plat | Cakram matahari/bulan | Yang bergerak | Siang/malam |
|---|---|---|---|
| `gym2_m` (stadion terbuka) | ya, di langit (topeng langit 3.6) | piringan, awan (bayangan awan di lapangan), bintang malam, lampu stadion senja | penuh |
| `gym_m` (aula tertutup) | tidak | satu sorot panggung menyapu lantai dengan sudut yang sama (`theta`), panel langit-langit sudah menyala di gambar | ambient lebih hangat/dingin saja; tidak ada "malam" literal |
| `forest_m` (hutan) | tidak | 3 berkas cahaya menyudut mengikuti `theta`, bayangan daun bergoyang; malam: berkas bulan putih-teal | penuh via grade |
| `water_m` (laut) | tidak | berkas dari permukaan bergoyang +-12 derajat mengikuti `theta` | malam lebih gelap, berkas lebih tipis |
| `water2_m`, `water3_m` (lab) | tidak | berkas menembus jendela atas mengikuti `theta` | grade ringan |
| `volcano_m` (gua lava) | tidak | cahaya lava dari bawah, berdenyut 2,4 detik; sudut TETAP 90 derajat (dari bawah) | tidak ada jam; hanya denyut |

Jujur tentang gua lava: di sana "matahari bergerak" tidak ada artinya; yang bergerak hanya denyut. Hukum C1 mengecualikan `volcano_m` (2 dari 105 pelatih).

### 3.6 Topeng langit untuk `gym2_m` (satu-satunya plat dengan langit yang diganti)

Lukisan `gym2_m` adalah siang hari. Untuk malam, bagian langit diganti gradien dan bintang. Dibutuhkan topeng alfa: `tools/make-sky-mask.py` menghasilkan
`assets/background/Gym pokemon/gym2_m.sky.webp` (alfa saja, perkiraan 6 sampai 12 KB) dari plat dengan ambang warna biru/putih di atas garis atap tribun,
dipasang sebagai `mask-image` pada satu elemen langit. Diperiksa di fase 0: piksel topeng menutup langit dan tidak menutup tribun/pohon (hitung dan lihat tangkapan).
Tanpa topeng yang lolos, `gym2_m` memakai profil "grade saja" seperti plat lain. Alasan tidak membuat plat malam bergambar di fase 1 sampai 3: plat bergambar AI pernah
rusak (komentar `battle-arena.js:313-316`, "MUTILATED", pemilik: "backdrop nggak boleh termutilasi"); topeng + gradien tidak mengubah piksel plat.

### 3.7 Naungan arah pada kartu dan makhluk (tanpa filter per kartu)

- Makhluk digambar di dalam jendela kartu (`.gk-win img`), jadi naungan makhluk = naungan kartu: lapisan `.gk-light` yang sudah ada (`gym-card.css:242-244`)
  diubah dari `linear-gradient(180deg, ...)` menjadi `linear-gradient(var(--al-ang), ...)`, dan titik sorot `radial-gradient(circle at var(--lx) var(--ly)...)` tetap,
  tetapi `--lx/--ly` sekarang dari `ArenaLight` (diwariskan dari `#gc-root`, `@property` sudah `inherits: true`, `gym-card.css:232-233`).
- `gkOrbit` tidak lagi menimpa: saat modul aktif `#gc-root.al-on .gc-slot .gk.gk-idle { animation: gcIdle 2.8s ease-in-out infinite }` (satu aturan; `gcIdle` goyang tetap).
  `style.setProperty('--lx')` dari jari/mouse (`gym-card.js:1177-1178`) tetap menang karena inline.
- Bayangan lantai (`.gc-slot::before`, `gym-card.css:471`) memakai `transform: translateX(var(--al-sx)) scaleX(var(--al-sl))` dan `opacity: var(--al-so)`; hanya dua elemen, transform dan opasitas.
- Larangan: tidak ada `filter`, `backdrop-filter`, atau animasi `box-shadow` baru. Bayangan `drop-shadow` makhluk (`gym-card.css:92`) tetap statis ke bawah, sesuai PRD-87a; kekurangan jujur ada di bagian 7.
- Kartu tangan tidak ikut (tetap diam, `gym-card.css:237` komentar PRD-87a "hand cards hold still"). Kartu di `.gc-over` (pembesaran) ikut karena di dalam `#gc-root`.
- Kelas BattleArena (klasik): petarung adalah sprite transparan; di sana hanya bayangan lantai (`battle-arena.js:71`) dan grade latar yang mengikuti cahaya.

### 3.8 Bayangan awan, bintang, lampu stadion, berkas cahaya

Semua di dalam satu pembungkus `.al-root` (di dalam `.gc-arena`, `z-index:0`, `pointer-events:none`, `aria-hidden`, `contain: strict`):

- `.al-l` (SEMUA tier >= 1): satu elemen penuh, beberapa gradien dalam satu `background-image` (pola `dunia-cinema.js:85-104`): wash naungan, langit atas/horizon (bermasker di `gym2`),
  radial kunci di `(sx, sy)`, lampu stadion statis, vinyet. Disegarkan 2 Hz (tier 1) atau 5 Hz (tier 2). Ini satu-satunya lapisan yang dicat ulang per tik.
  Tanpa `mix-blend-mode` pada jalur dasar (wash alfa biasa); soft-light hanya pada lapisan kunci tier 2 (satu elemen; pola yang sudah terukur 57 fps di 4x lambat).
- `.al-c` (tier 2, plat langit saja): bayangan awan; tiga bercak radial lunak (`rgba(10,20,30,.16)`, tanpa blur) pada elemen selebar 220 %; `Element.animate`
  `translateX` linear 70 detik berulang. Compositor saja, 0 kerja main-thread per frame. Opasitas = `elev`, 0 saat malam.
- `.al-f` (tier 2): kerucut lampu stadion; 4 elemen kecil menyala berurutan (jeda 120 ms) saat jam 17:30 sampai 19:00, `opacity` saja. Tier 1: sudah ada di `.al-l` sebagai bagian statis.
  Hanya plat langit (`gym2_m`); aula (`gym_m`) lampunya sudah dilukis menyala.
- `.al-r` (tier 2): berkas cahaya (god-rays): `conic-gradient` statis, di-`rotate()` per tik sesuai `theta`, `mask-image` memudar ke bawah, opasitas maksimum 0,18, hanya `elev > 0.15`.
- `.al-g` (tier 2): kilau lensa: bintang silang tipis di `(sx, sy)`, opasitas naik saat matahari antara 8 dan 60 derajat, hanya di plat langit.
- Bintang: statis di `.al-l` (tier 1) atau 12 titik berkedip lewat `opacity` (tier 2); jumlah dibatasi 12.

Keluar layar atau tab tersembunyi: tik berhenti (`document.hidden`, IntersectionObserver seperti `dunia-weather.js:410`).

### 3.9 Anggaran, lapisan, dan tier

| Tier | Isi | Lapisan komposit | Kerja per tik | Pembaruan |
|---|---|---|---|---|
| 0 | tidak ada (halaman persis seperti sebelumnya) | 0 | 0 | 0 |
| 1 | `.al-l` + sorot/sudut kartu + bayangan lantai | 1 | cat ulang `.al-l`, set <= 12 properti CSS, 2 kartu | 2 Hz |
| 2 | tier 1 + awan + lampu + berkas + kilau + bintang berkedip + tendangan tepi saat dampak | <= 5 | sama dengan tier 1, 5 Hz; sisanya compositor | 5 Hz |

- Anggaran: JS per tik p95 <= 1,0 ms pada CPU 4x lambat (CDP `Emulation.setCPUThrottlingRate`, pengganti "ponsel menengah"); selisih interval frame median
  dengan modul vs `?arenalight=0` <= 1 ms; tidak ada frame tambahan jatuh di bawah 45 fps yang tidak ada di sisi kontrol.
- Tier mengikuti `DuniaCinema.state().quality` (satu governor frame, bukan dua yang saling berebut; `dunia-cinema.js:204-212`). Tanpa DuniaCinema: tier 1, dan `?arenaq` menang.
  `lowEnd` membatasi di 1 (`dunia-cinema.js:65`).
- Tik: satu `setInterval`-gaya `requestAnimationFrame` dengan penghitung 200/500 ms (bukan loop 60 Hz); bila elemen tidak terlihat, tidak ada tik.
- Alokasi: nol alokasi per tik (properti CSS ditulis ke satu `style`; gradien dirakit dari potongan string yang di-cache per kunci).
- Berat berkas: `arena-light.js` <= 14 KB, `arena-light.css` <= 3 KB, topeng <= 12 KB. Dimuat `defer` setelah `dunia-weather.js` di `gym-pokemon.html:3219`; ikut token cache `?v=` dan daftar precache `sw.js` (seperti `sw.js:209`).

### 3.10 Gerak berkurang (reduced motion)

`prefers-reduced-motion` atau `du-reduced-motion=1` (sama dengan `dunia-cinema.js:61-64`): waktu langit DIBEKUKAN pada jam awal (`h0`), satu kali gambar, nol tik berikutnya,
nol `Element.animate` (awan, lampu, berkas, kilau, bintang berkedip tidak dibuat), nol peredupan saat serangan (flash game sendiri sudah dilewati saat reduced, `gym-card.js:1625`).
Sorot kartu diam di posisi sesuai jam itu. Yang tetap: warna langit dan naungan sesuai jam, jadi malam tetap terlihat malam. Mengubah preferensi di tengah duel: modul menghancurkan elemen gerak dan membekukan jam (pola `dunia-cinema.js:226`).

### 3.11 Keterbacaan (hukum, bukan niat)

Sasaran teks: semua simpul teks tampak di `#gc-root` pada meja (nama kartu `.gk-n`, nama jurus `.gk-an`, angka HP, LP `.gc-lp`, nama pelatih `.gc-who`, tombol).
- Lapisan modul hanya di dalam `.gc-arena`, di bawah slot; HUD `.gc-side` dan nampan di luar lapisan. Gradien `.gk-light` yang diubah tidak melebihi alfa lama (`.25`, `.95`, `.35` di `gym-card.css:242-244`);
  yang berubah arahnya, bukan kekuatannya. Pada malam kekuatan sorot putih diturunkan (bulan lebih redup), tidak pernah ditambah.
- Pengukuran: pada tiap kunci, sembunyikan teks (`color: transparent` lewat gaya sementara), tangkap kotak tiap simpul teks, ambil persentil 5 (teks putih) atau 95 (teks gelap) luminans latar,
  hitung kontras WCAG terhadap warna teks komputasi. Ambang 4,5 untuk teks normal, 3,0 untuk teks besar (>= 24 px atau >= 18,66 px tebal). Gagal = merah.
- DuniaCinema soft-light di atas kartu sekarang ikut memengaruhi kontras pada halaman ini; di fase 1 ia diminta mengalah (3.12) sehingga kontras yang diukur sama dengan yang dilihat anak.

### 3.12 Interaksi dengan yang sudah ada

- Efek serangan: tidak diubah. `VFX.Poke`, `GCTableFX`, `.gc-flash`, `.gc-ring`, percikan, cut-in, `sweep()` jalan persis seperti sekarang (`gym-card.js:1583-1643`).
  Hukum C11 membuktikan lewat `tools/test-poke-signatures.mjs` dan diff kosong pada `vfx-poke.js`/`gc-table-fx.js`/`gc-engine.js`.
- Peredupan saat serangan: `al.cine('windup', { col, side })` dipanggil di awal wind-up (`gym-card.js:1593`, sejajar `P.windup`); modul menaikkan `.al-v` (vinyet statis,
  `opacity` 0 ke `.35` lewat `Element.animate` 260 ms, `will-change` hanya selama cine) dan menurunkan `k` 25 %. `al.cine('end')` dipanggil di ujung `hit()` (sebelum/sesudah `render()`, `:1643`) dan memulihkan dalam 400 ms.
  Pengaman: pulih otomatis 2,6 detik setelah `windup` (durasi KO terpanjang 2200 ms + 400), pulih pula pada `destroy()` dan saat modul mendeteksi `GymCard.busy() === false` dua tik berturut-turut.
  Tier 2 menambah "tendangan tepi": sudut kunci condong 8 derajat ke sisi penyerang selama 180 ms lalu kembali.
- DuniaCinema: modul meminta satu API kecil `DuniaCinema.yieldLight(true|false)` di `dunia-cinema.js` (~8 baris: menyembunyikan `.dcine.dl`, partikel tetap). Saat `ArenaLight.mount` aktif di meja, lapisan kunci/isi/kabut lama disembunyikan, supaya tidak
  ada dua cahaya (komentar `dunia-cinema.js:191-193` mencatat pelajaran persis ini: cahaya ganda membuat langit terpotong). Dikembalikan saat `destroy()` dan saat keluar ke daftar gym. Bila `yieldLight` tidak ada (versi lama), modul tetap bekerja dan hanya menurunkan kekuatannya 40 %.
- DuniaWeather dan DuniaFlow: tidak diubah; modul duduk di atasnya (1.4). Hujan, salju, angin tetap sesuai tipe gym (`DuniaWeather.pick`).
- `gym-card.css:464` sorot putih statis `.gc-arena` dimatikan saat `al-on` (digantikan wash di `.al-l`); satu baris CSS.
- GymLegend dan BattleArena (fase 3): memanggil `ArenaLight.mount` dengan `skin: 'legend' | 'classic'`; `#battle-bg::after` (`gym-pokemon.html:27`) dan `gym-legend.css:4` hanya dikurangi saat modul aktif.

### 3.13 Berkas yang berubah

Baru: `games/arena-light.js`, `games/arena-light.css`, `assets/background/Gym pokemon/gym2_m.sky.webp`, `tools/make-sky-mask.py`, `tools/qa-prd102-arena-light.mjs`.
Diubah kecil: `games/gym-card.js` (pasang/hancurkan, suap `P`, panggilan `cine`, semua dibungkus try), `games/gym-card.css` (~12 baris `.al-on`), `games/dunia-cinema.js` (`yieldLight`),
`games/gym-pokemon.html` (tag skrip + token `?v=`), `sw.js` (precache). Fase 3: `games/battle-arena.js`, `games/gym-legend.js`/`.css`, `games/data/battle-modes.js` (hanya panggilan mount).
TIDAK disentuh: `gc-engine.js`, `vfx-poke.js`, `gc-table-fx.js`, `data/gc-*.js`.

## 4. Hukum dan bukti (headless, semuanya merah pada kode sekarang)

Gerbang `tools/qa-prd102-arena-light.mjs` (pola `tools/qa-prd81-gym-card.mjs`: ketukan sungguhan, `QA_BASE`, `QA_SHOTS`), tier dikunci `?arenaq=2` dan `?cineq=2` (headless menjatuhkan tier otomatis ke 0, 1.4),
jam dikunci `?arenatime=`. Plat diuji di `gym2_m` (langit), `gym_m` (tertutup), `forest_m`, `water_m` (dipilih lewat pelatih yang memakainya).

| # | Hukum | Bukti (perintah, angka yang dikutip) | Merah sekarang karena |
|---|---|---|---|
| C1 | Sudut cahaya berubah selama duel | Mainkan duel sungguhan (ketukan) di `gym2_m`; cuplik `ArenaLight.state().angle` di 3 momen (`P` ~ 0,05, ~0,5, ~0,95). Selisih berturut-turut >= 25 derajat, monoton. Dan `--lx` kartu arena berkorelasi dengan `angle` (rho >= 0,9 pada 12 cuplikan) | `window.ArenaLight` tidak ada; `--lx` sekarang berputar 9 detik tanpa tahu duel (1.3 nomor 2: 3 cuplikan, giliran tetap 1, `--lx` 39 -> 76 -> 23 %) |
| C2 | Kontras teks kartu >= 4,5 di semua kunci | 6 kunci x 4 viewport (390x844, 1000x657, 844x390, 2000x1314) x semua simpul teks (3.11); cetak min kontras per kunci | belum ada kunci untuk diukur; `ArenaLight.set` tidak ada. Mutasi: naikkan kekuatan naungan malam ke `.9`, gerbang harus mencatat FAIL |
| C3 | Biaya frame | CDP throttle 4x; `state().p95Ms <= 1.0`, `avgMs`; A/B: 7 putaran bergantian `?arenalight=0` vs aktif, server sama, median interval frame selisih <= 1 ms (aturan `feedback_perf_ab_measurement_traps`: kontrol bersamaan, bukan satu garis dasar); `.al-l` satu-satunya elemen yang di-cat ulang per tik (CDP `LayerTree`, hitung lapisan di bawah `.al-root`) | tidak ada modul untuk diukur |
| C4 | Tier dan lapisan | `?arenaq=0`: `.al-root` tidak ada, tangkapan identik dengan `?arenalight=0` (selisih piksel <= 0,1 %); `=1`: tepat 1 lapisan, `getAnimations()` di bawah `.al-root` = 0; `=2`: <= 5 lapisan | modul tidak ada |
| C5 | Gerak berkurang | emulasi `prefers-reduced-motion: reduce`: `getAnimations()` = 0, `ticks <= 1` setelah 10 detik, `angle` tetap pada 3 momen duel, warna langit tetap sesuai `h0` | tidak ada modul; gerbang menolak karena `state()` tidak ada |
| C6 | 0 galat halaman | `pageerror` dan `console.error` = 0 pada 4 viewport x 4 jam x 3 plat; plus skenario "skrip arena-light diblokir" (permintaan di-abort): duel tetap jalan, 0 galat, `hasAL` false | sama: tidak merah karena galat, merah karena `ArenaLight` diharapkan ada |
| C7 | Tanpa filter per elemen | himpunan elemen dengan `getComputedStyle().filter != 'none'` atau `backdropFilter != 'none'` di `#gc-root` sama dengan yang di `main` (tidak bertambah); `grep -n "filter" games/arena-light.js games/arena-light.css` kosong. Mutasi: tempel `filter:blur(1px)` ke `.al-l`, gerbang harus FAIL | grep kosong sekarang karena berkasnya tidak ada; pemeriksaan "ada modul" merah |
| C8 | Palet | gerbang pita hue 250-300 dan biru tua pada semua warna kunci di `arena-light.js`; pindai piksel 4 tangkapan malam/senja: bagian piksel hue 250-300 <= bagian pada plat tanpa modul + 0,5 % | tidak ada kunci untuk dipindai |
| C9 | Peredupan serangan | pada serangan sungguhan: `state().dim >= 0.3` dalam 300 ms sejak `P.windup`, `dim === 0` paling lambat 2,6 detik setelah dampak terakhir (KO juga); jumlah simpul VFX dibuat = dihapus tetap (L4a `test-poke-signatures`) | `dim` tidak ada |
| C10 | Gerak terlihat | tangkapan fajar/siang/jam-emas/malam di 4 viewport: selisih warna rata-rata (Delta E 76) area arena antar kunci bertetangga >= 8; area tray (kartu tangan) selisih <= 0,5 % antar-kunci; lanskap: pusat piringan matahari berpindah >= 12 % lebar antar fajar dan senja | semua tangkapan identik sekarang (selisih 0) |
| C11 | Gerbang lama tidak berubah | `node tools/test-gym-card-engine.mjs`, `node tools/test-poke-signatures.mjs`, `tools/qa-prd81-gym-card.mjs`, `qa-prd81b-album`, `qa-prd81c-cup`, `qa-vfx-poke`, `qa-dunia-cinema`, `qa-dunia-cinema-input`, `qa-gym-pvp-turns`, `qa-poke-battle-layout`, `qa-prd83-legenda`, `qa-prd90-flow`, `qa-prd92-tactics` hijau sebelum DAN sesudah; `git diff --stat` pada `gc-engine.js`, `vfx-poke.js`, `gc-table-fx.js` kosong | hukum jaga (hijau sekarang); dibuktikan merah lewat mutasi: ubah satu angka di `gc-engine.js` pada worktree, `test-gym-card-engine` harus FAIL |
| C12 | Tidak mengubah duel | duel berbenih sama, ArenaLight aktif vs `?arenalight=0`: hash `GymCard.state().log` identik; modul tidak memanggil `rand(st)` | sama dengan C11, hukum jaga; mutasi: panggil `E.rand` dari modul, hash harus berbeda |
| C13 | Bersih setelah keluar | keluar duel lalu mulai lagi: `.al-root` = 0 sebelum mulai kedua, tidak ada rAF/interval/listener sisa (hitung lewat `performance` hook dan `getEventListeners` CDP), `DuniaCinema` dikembalikan (`.dcine.dl` kembali tampil) | tidak ada modul |

Cara merah-sebelum-hijau dikerjakan: gerbang ditulis dulu di fase 0 dan dijalankan pada `main`; harus mencetak merah untuk C1, C2, C3, C4, C5, C6, C7, C8, C9, C10, C13
(semua karena `ArenaLight` tidak ada) dan hijau untuk C11, C12 (jaga). Hanya sesudah itu kode ditulis. Laporan akhir mencantumkan tiap hukum dengan baris kutipan keputusannya.

Tangkapan layar yang harus saya lihat sendiri (bukan hanya dihitung): 4 viewport x 4 jam (fajar, siang, senja, malam) x plat `gym2_m`, ditambah satu per plat lain di 844x390.

## 5. Rilis bertahap

| Fase | Isi | Selesai bila |
|---|---|---|
| 0 | Ukur garis dasar (biaya `.dcine.dl` sekarang, kontras kartu sekarang), `make-sky-mask.py`, gerbang `qa-prd102` ditulis dan merah | gerbang merah pada `main` untuk C1-C10, C13; topeng langit lolos pemeriksaan visual |
| 1 | Modul inti, tier 0 dan 1, Duel Kartu di `gym2_m` dan `gym_m`, kartu, bayangan lantai, grade, `yieldLight`, peredupan serangan, reduced | C1-C9, C11-C13 hijau di dua plat ini |
| 2 | Profil semua plat (`forest`, `water`, `water2/3`, `volcano`), tier 2: awan, lampu stadion, bintang berkedip, berkas, kilau, tendangan tepi | semua hukum hijau di tujuh plat; C10 di semua |
| 3 | Pertarungan klasik, PvP/Turnamen, Legenda Mengamuk; opsional pemilih jam di pengaturan | `qa-poke-battle-layout`, `qa-gym-pvp-turns`, `qa-prd83-legenda` hijau dengan modul aktif |
| 4 (opsional, keputusan pemilik) | Latih tanding Pokemon Run; plat malam bergambar untuk `gym2_m` | selera pemilik |

Satu rilis per fase, rilis kecil, token cache `?v=` dinaikkan di semua skrip (aturan proyek), cek `origin/main` dan `curl` halaman live sesudah dorong
(`feedback_parallel_agent_hunk_staging`: "kok masih sama" dua kali adalah rilis belum terdorong).

## 6. Risiko

| Risiko | Peluang | Dampak | Pencegahan |
|---|---|---|---|
| Cahaya ganda dengan `DuniaCinema` (langit terpotong, kartu terlalu terang) | tinggi bila lupa | sedang | `yieldLight`; C4 dan tangkapan malam memeriksa; versi lama tanpa API turun 40 % |
| Kartu "tenggelam" di malam (kontras) | sedang | tinggi | batas luminans 55 %, C2 mutasi, naungan malam tidak pernah menambah gelap di dalam kartu |
| Topeng langit tidak rapi (menutup tribun atau pohon) | sedang | sedang | fase 0 memeriksa visual dan menghitung; fallback grade saja |
| Biaya di ponsel nyata lebih tinggi dari proksi 4x | sedang | tinggi | tier mengikuti governor `DuniaCinema`; tier 1 hanya satu lapisan 2 Hz; tombol mati `?arenalight=0`; pantau `p95Ms` di `state()` |
| Gerbang flake saat sesi lain memakai headless (`feedback_render_gate_flake_concurrent`) | sedang | rendah | A/B bergantian dan diulang; kunci tier; jangan hentikan peramban sesi lain |
| Timer/anim yatim setelah keluar duel | sedang | sedang | C13; `destroy()` dipanggil dari tempat `S.wx.destroy()` dipanggil |
| Anak merasa malam terlalu gelap atau tak nyaman | rendah | sedang | batas luminans; pemilih jam di fase 3; keputusan pemilik 2 |
| Mengubah `.gk-light` mengubah tampilan yang sudah disetujui | sedang | sedang | hanya arah gradien; alfa tidak naik; K12 dan `qa-prd87-material` menangkap |
| Peringatan tata letak: lapisan baru menutupi ketukan | rendah | tinggi | `pointer-events:none`, di bawah slot; `qa-prd81` K7 (ketukan sungguhan) menjaga |

## 7. Batas jujur

- "Lebih keren" tidak bisa dibuktikan gerbang. Gerbang membuktikan cahaya bergerak, terbaca, murah, dan aman; apakah tampilannya bagus diputuskan pemilik dari tangkapan dan dari ponsel.
- Di ponsel potret piringan matahari nyaris tersembunyi di balik kartu dan HUD (1.5). Efek terkuat di sana adalah warna adegan, sorot di kartu, bayangan lantai. Piringan, awan, bintang terlihat di lanskap dan layar lebar.
- Matahari bergerak sungguhan hanya pada 33 dari 105 pelatih (plat `gym2_m`). Plat lain memakai sorot/berkas yang bergerak dengan sudut yang sama; gua lava hanya berdenyut.
- Plat adalah lukisan siang. Malam adalah wash, langit bermasker, dan lampu; bukan plat malam bergambar. Pohon dan tribun tetap berwarna siang di bawah wash yang gelap. Pemilik mungkin menilai malam "kurang dalam"; opsi fase 4.
- Waktu 6 jam per duel adalah sandiwara: jam awal nyata, geraknya dipercepat oleh duel. Tidak ada klaim kesesuaian astronomi.
- Bayangan makhluk tetap ke bawah (aturan PRD-87a melarang menganimasikan `box-shadow`, dan aturan proyek melarang filter per kartu). Yang berputar: sorot dan naungan kartu serta bayangan lantai.
- Headless adalah perangkat lunak ~10 fps dan menjatuhkan tier sendiri (1.4); biaya absolut ponsel tidak terukur di sini. Pengganti: CPU 4x lambat, A/B bergantian, hitungan lapisan. Saya tidak punya ponsel di tangan; angka p95 nyata dari perangkat anak baru ada setelah rilis (lewat `state()`).
- Hitungan lapisan lewat CDP `LayerTree` adalah proksi untuk "satu lapisan komposit"; Chrome bisa menggabung atau memecah lapisan sendiri.
- Kontras diukur pada persentil piksel di bawah kotak teks, bukan setiap piksel; teks pendek di tepi ukuran kecil bisa lolos sampel.
- Perpustakaan warna di bagian 3.4 adalah rancangan; angka hex akan disetel setelah dilihat. Pagar hue (C8) dan kontras (C2) mengikat, bukan hex-nya.
- Saya hanya mengukur satu layar nyata (Misty, plat `water_m`, 390x844) dan membaca kode untuk sisanya; tangkapan semua plat dibuat di fase 0.

## 8. Cara mengulang pengukuran (temuan 1.3 nomor 2, 1.4, 1.5)

1. `python3 -m http.server 8431 --bind 127.0.0.1` dari akar repo (jangan 8081/8166/8616; port itu milik sesi lain).
2. Puppeteer (`~/rz-work/node_modules/puppeteer`), viewport 390x844 `isMobile`, `localStorage dunia-active-slot=0`; buka `games/gym-pokemon.html`, ketuk
   `#gm-mode [data-gm="card"]`, `[data-act="adv"]`, `.gc-pack:nth-child(2)`, `[data-act="team-next"]`, `.gc-tcard[aria-disabled="false"]`, `[data-act="start"]` (urutan sama dengan `tools/qa-prd81-gym-card.mjs:106-132`).
3. Tiga kali, jeda 3,3 detik: baca `getComputedStyle('#gc-root .gc-slot.me .gk').getPropertyValue('--lx')`, `DuniaCinema.state()`, `GymCard.state().turn`.
   Hasil 2026-12-20: `--lx` 39,1 -> 75,8 -> 23,1 %; giliran 1; `quality: 0`; `frames` 197 -> 225 -> 261; 0 galat halaman.
4. Peta plat: `grep "{id:'..., name:.*bg:'" games/gym-pokemon.html | grep -o "bg:'...'" | sort | uniq -c` (105 pelatih).

## 9. Keputusan untuk pemilik

1. Jam awal. Rekomendasi: jam lokal perangkat, lalu duel memajukan 6 jam (3.2, opsi C). Alternatif: mulai selalu di jam emas, supaya setiap duel terlihat sinematik, dengan harga tidak pernah malam.
2. Kedalaman malam. Rekomendasi: teal-arang dengan batas luminans 55 % agar kartu terbaca; pemilik menilai dari tangkapan fase 1 (malam lebih gelap berarti kontras lebih sulit).
3. Pemilih jam di pengaturan (Otomatis / Pagi / Siang / Sore / Malam). Rekomendasi: fase 3, bukan sekarang; tanpa pemilih, gerbang tetap bisa mengunci jam lewat parameter URL.
4. Plat malam bergambar untuk stadion terbuka (fase 4). Rekomendasi: tunggu penilaian wash di fase 1; plat AI pernah rusak (`battle-arena.js:313-316`).
5. Latih tanding Pokemon Run (fase 4). Rekomendasi: ya bila fase 1 sampai 3 lolos; hanya pemasangan modul dengan profil `grade saja`, sekitar 10 baris.

## 10. Hasil (v66.27, 2026-12-21)
- Rilis v66.27 memasang `games/arena-light.js` + `.css` dan masker langit `gym2_m.sky.webp`.
  - Matahari/bulan menyeberang arena Duel Kartu dan pertarungan klasik.
  - Bayangan lantai dan sisi terang kartu mengikuti jam.
- Gerbang `tools/qa-prd102-arena-light.mjs`, dipasang di `ci-verify.sh`.
  - Pohon gabungan (dengan PRD-100): 79 lulus, 0 gagal, 0 page error.
  - Merah di origin/main (agen): 8 lulus, 28 gagal ("ArenaLight is not defined").
- L16 merah di pohon agen: hutan dE 7,0 dari batas 8.
  - Plat Duel Kartu selain langit terbuka dan lava kini mendapat lapisan malam 1,4 kali (`L.skin === 'duel'`). Lab sebelumnya hanya dE 2,7-7,8.
  - Pertarungan klasik tidak disentuh, sehingga lantai 55 % malamnya tetap terjaga. Penyetelan global yang lebih kuat menurunkannya ke 54 %.
- Pengukuran gerbang diperbaiki, karena duel PRD-100 terus berjalan di antara jepretan:
  - L16 mengukur plat saja (kartu dan panel dikecualikan).
  - L4 mengukur di giliran anak yang diam (`.gc-tray.on`) dan menunggu redupnya serangan habis. Panel tangan dan tombol dikecualikan 16 px.
  - Sebelum perbaikan, nilai baki melompat 16-25 dari 255 karena kartu terbang dan susunan tangan. Sesudahnya 73,8 ±0,2 di 5 fase.
- Belum dikerjakan:
  - Legenda Mengamuk, Pokemon Run, dan pemilih jam.
  - `arena-light.js` berukuran 21,6 KB, di atas batas PRD 14 KB.
- v66.28 (CI v66.27 gagal di 2 shard):
  - L16 water2_m dE 6,9: lapisan malam plat Duel dinaikkan menjadi 1,7 kali. Hasilnya L16 lulus 3 kali berturut-turut, L8 dan L5 tetap lulus.
  - `qa-prd87` M13 "al-l 5bg", padahal anggarannya 4 lapisan: cahaya ambien datar kini memakai `background-color`, bukan lapisan gradien ke-5. Paling banyak 4 lapisan per bingkai, dan `qa-prd87` 130/0.
- v66.29, Legenda Mengamuk (fase 3):
  - Babak bonus memasang cahaya yang sama (`skin: 'legend'`, plat gym). P berjalan dari 0,75 ke 1 sepanjang babak (opsi baru `p0`, `tau`).
  - Lapisan gelap tetap `gym-legend.css` dikurangi saat cahaya aktif. Cahaya hilang bersama babaknya.
  - Gerbang L17 di 390x844 dan 844x390: merah sebelumnya ("skin duel, layer inside .gl-root false, p 0.0184"), sekarang 11/0.
  - Masih belum dikerjakan: Pokemon Run (fase 4, opsional, selera owner), pemilih jam (opsional), dan batas berkas 14 KB.
  - Soal ukuran berkas: `arena-light.js` 22 KB mentah, 8,0 KB gzip, setara `dunia-cinema.js` (8,5 KB gzip). Komentar hanya 1,8 KB. Turun ke 14 KB berarti menulis ulang modul yang baru disetel, jadi tidak dikerjakan.
- v66.29, gerbang L5 diperbaiki (cacat gerbang sejak v66.27, bukan regresi):
  - Gejala: L5 gagal 2 dari 6 run dengan pembacaan berbeda-beda ("44" 3,99 di golden, nama jurus 1,54 di dawn). Kode v66.28 lulus 5 dari 5, tetapi selisih itu kebetulan.
  - Bukti penyebab (tangkapan `l5-outlier-dawn.png`): kartu "Tebak Tipe" yang sedang dimainkan komputer melintas di `#gc-fx-layer` di atas nama kartu. Peredupnya (`gc-show-dim`) juga menggelapkan meja 1,5 detik. Gaya `qa-hide` hanya menyembunyikan teks di `#gc-root`, jadi kartu yang melintas ikut terpotret sebagai "latar".
  - Perbaikan: tiap fase menunggu meja diam (`#gc-fx-layer` kosong dan `GymCard.busy()` false). Lalu diambil 3 tangkapan berjarak 250 ms, dan dipakai median per teks, karena kanvas cuaca tetap bergerak. Satu pembacaan di bawah batas tetap dilaporkan sebagai info, lengkap dengan tangkapannya.
  - Hasil: 3 dari 3 run lulus. Label terlemah "LP" 5,98-5,99 di semua fase, kecuali satu dawn 4,61 dengan median di atas 4,5.
