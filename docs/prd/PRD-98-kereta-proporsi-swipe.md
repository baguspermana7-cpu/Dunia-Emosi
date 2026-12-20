# PRD-98: Kereta proporsional dan seragam, ganti jalur dengan swipe (Balapan Kereta)

Status: dirancang, belum dikerjakan. Tidak ada file game yang diubah oleh dokumen ini.
Game: `games/balapan-kereta.html` (g14, "Part N/48"). Dibuat 2026-12-20 pada versi v66.18.

## 0. Permintaan owner

Dari layar tablet Android 2000x1314, landscape, "Part 2/48 Bekasi -> Cikarang":

> "ini size/dimension kereta tidak proportional tidak seragam dan ini controlnya pindah lane tidak bisa dengan swipe
> touch. cek game2 lain dan jangan sampai ada kesalahan begini. rancang prd dengan detail jangan menimbulkan bug lain."

Dua keluhan, dan satu perintah tambahan:

1. Ukuran kereta tidak proporsional dan tidak seragam. Di layar: kereta putih panjang (peluru) di jalur atas, kereta uap
   pemain kecil dengan gerbong kecil di jalur tengah, dan keduanya saling menimpa.
2. Pindah jalur tidak bisa dengan swipe sentuh. Hanya tombol panah yang jalan.
3. Periksa game lain untuk dua cacat yang sama.

## 1. Temuan

Semua temuan di bawah dibaca dari kode di worktree ini dan diukur di Chrome headless (puppeteer, viewport tablet
1000x657 CSS px, DPR 2 = 2000x1314 piksel, `hasTouch`, `isMobile`). Layar owner berhasil direproduksi: level 2, pemain
`w003` (uap), NPC acak. Hasilnya sama dengan foto owner: kereta uap pemain dan kereta putih panjang menumpuk.
Screenshot bukti: `/tmp/claude-1000/-home-baguspermana7/a238e02f-dc84-4433-82d2-f824a5e649b7/scratchpad/race-L2.png`
(1000x657) dan `.../race-L2-land.png` (844x390). File ini di luar repo, buat ulang lewat tes di bagian 5.

### 1.1 Ukuran

Fakta ukur (di `app.screen` 1000x657, `G14_UNIFORM_H` = 64, 375 sprite kereta, semuanya `isCharacter`, tidak ada
kereta prosedural yang terpakai):

| Besaran | Min | Median | Maks |
|---|---|---|---|
| tinggi gambar (texture) tergambar | 64 | 64 | 64 |
| lebar tergambar | 48 | 215 | 340 |
| tinggi badan kereta (tanpa cerobong/pantograf) per tinggi sprite | 0,44 | 0,90 | 1,00 |
| tinggi terlihat (kotak alpha) per tinggi texture | 0,78 | 0,93 | 1,00 |

Jadi tingginya "seragam" hanya di angka, tetapi yang dilihat anak (badan kereta) tidak seragam, dan panjangnya
berbeda 7 kali. 83 dari 375 sprite punya badan di bawah 80 % tinggi sprite, 43 di bawah 70 %, 5 di bawah 55 %
(`carly.webp` 0,44, `malivlak-body.webp` 0,46, `world/001.webp` 0,51). Sprite uap dengan cerobong tinggi karena itu
tampak kecil di samping kereta kotak yang badannya penuh.

**Akar 1 (tinggi dihitung dari texture penuh, bukan dari badan).**
`games/balapan-kereta.html:1069` dan `:1070`:

```
const tgtH = (typeof G14_UNIFORM_H !== 'undefined' && G14_UNIFORM_H) ? G14_UNIFORM_H : H * 0.14
let s = tgtH / tex.height
```

`tex.height` mencakup cerobong, pantograf, derek, dan ruang kosong. Dua kereta dengan `tex.height` sama mendapat skala
yang membuat badan satu 100 % dan badan lain 44 % dari tinggi itu. Pemain dan NPC memakai fungsi yang sama:
`:3488` (`img.scale.set(g14TrainScale(tex))`) dan `:3711` (`const _s = g14TrainScale(tex)`).

**Akar 2 (panjang tidak dibatasi).** `:1075`: `const maxW = W * 0.86`. Batas ini tidak pernah kena. Lebar maksimum
tergambar 340 px pada layar 1000 px. Sprite berbentuk rangkaian (kereta peluru, 5 sampai 6 gerbong dalam satu gambar)
berbentuk 5,85 kali lebar per tinggi (`world/239.webp`: 281x48 terlihat). 95 dari 375 sprite tergambar lebih lebar dari
250 px, 212 lebih lebar dari 200 px.

**Akar 3 (tinggi kereta tidak tahu jarak antarjalur).** Tinggi kereta dari `:1772`:

```
G14_UNIFORM_H = Math.round(Math.max(64, Math.min(_bh * 0.11, 175)))
```

yaitu pecahan dari tinggi pita main, dengan lantai 64. Posisi jalur dari `:1473` dan `:1476`:

```
const ys = lr.map(f => Math.round(Math.min(fit.topY + f * fit.scaledH, b.bandBot - 2)))
const lh = Math.max(38, Math.min(ys[1] - ys[0], ys[2] - ys[1]))
```

Jalur ditaruh di rel yang dilukis di latar (`laneRatios` per level), jaraknya tidak sama. Terukur:

| Viewport | laneYs | jarak jalur | tinggi kereta | akibat |
|---|---|---|---|---|
| 1000x657 level 2 | 244, 300, 399 | 56 dan 99 | 64 | badan menyentuh jalur di atasnya |
| 1000x657 level 5 | 213, 294, 354 | 81 dan 60 | 64 | menyentuh |
| 844x390 level 2 | 76, 113, 178 | 37 dan 65 | 64 | menimpa; jalur atas (y 76) hampir di bawah HUD (tinggi HUD 79) |
| 390x844 level 2 | 329, 405, 542 | 76 dan 137 | 64 | longgar |

Di 48 level, 30 level punya dua jarak jalur yang beda lebih dari 15 %, maksimum 1,88 kali (data:
`data/g14-journey/levelNN.json`, `laneRatios.lanes`; level 2 = 0,569 / 0,646 / 0,783). Kereta setinggi 64 px pada jarak
37 px pasti menimpa jalur sebelahnya. Jadi tidak ada angka ukuran yang benar untuk semua jalur selama tinggi tidak
diturunkan dari jarak jalur yang nyata.

**Akar 4 (urutan gambar tidak mengikuti jalur).** `:1795` `L.ai = new PIXI.Container(); stage.addChild(L.ai)` dibuat
sebelum pemain `:3424` `const c = new PIXI.Container(); L.player = c; stage.addChild(c)`, sehingga pemain selalu di
depan. Di dalam `L.ai` urutan = urutan dibuat (`:3749` `L.ai.addChild(c)`), tidak diurutkan menurut Y. NPC pindah
jalur saat balapan (`:3870` `ai.lane += Math.sign(S.targetLane - ai.lane)`), jadi kereta di jalur yang lebih jauh
(atas) bisa terlukis di depan kereta di jalur yang lebih dekat (bawah). Tidak ada `zIndex`, `sortableChildren`, atau
`setChildIndex` di file itu (grep kosong).

**Akar sampingan (rendah).** NPC yang menghadap kiri dicerminkan dengan `img.scale.x = _s * _faceSign` (`:3712`).
Sprite bertulisan (mis. `w238`, "H4") tampil terbalik. Dicatat, di luar lingkup PRD ini.

**Yang sudah benar dan tidak boleh rusak.** Tabrakan memakai `o._lane === S.lane` dan jarak `OBS_SIZE`
(`:4332`, `:4333`), dengan `OBS_SIZE = Math.round(G14_UNIFORM_H * 0.9)` (`:1773`). Hitbox tidak membaca lebar sprite.
Kereta panjang secara visual melewati zona tabrak, itu sudah begitu sekarang dan tidak berubah dari PRD ini.

### 1.2 Swipe

Handler swipe ada, bukan tidak ada. `:6045` sampai `:6051`:

```
let touchY0 = null
const _g14SwipeTarget = document.getElementById('pixi-canvas') || document.documentElement
_g14SwipeTarget.addEventListener('touchstart', e => { touchY0 = e.touches[0].clientY }, {passive:true})
_g14SwipeTarget.addEventListener('touchend', e => { ... if (Math.abs(dy) > 40) { dy < 0 ? laneUp() : laneDn() } ... })
```

Terukur lewat CDP `Input.dispatchTouchEvent` (touchStart, 8 touchMove, touchEnd) di 1000x657, level 2, balapan jalan:

| Gerakan | Hasil |
|---|---|
| swipe naik, mulai di kanvas | jalur 1 ke 0 (jalan) |
| swipe turun, mulai di kanvas, dua kali | 0 ke 1 ke 2 (jalan) |
| flick cepat 3 langkah | 1 ke 0 (jalan) |
| swipe 30 px | tidak pindah (di bawah ambang 40) |
| tap di kanvas | tidak pindah |
| swipe naik, mulai di pita kontrol bawah (y 93 %) | 2 ke 2, GAGAL |
| swipe turun, mulai di pita HUD atas (y 4 %) | 2 ke 2, GAGAL |

Jadi penyebabnya bukan "tidak ada handler". Penyebabnya: handler hanya hidup di `#pixi-canvas`, sementara dua pita
full-lebar menutup kanvas dan menelan sentuhan.

**Akar 5 (pita kontrol menelan swipe).** `:50`: `#ctrl-area{position:fixed;bottom:0;left:0;right:0;z-index:50;...}`
dan `games/g14-hud.css:317` `#ctrl-area { ... }` tidak memberi `pointer-events:none`. Seluruh lebar layar di bawah
garis atas pita itu (y 533 dari 657, 124 px tinggi) adalah `#ctrl-area` atau `.g14-ctrl-center`, bukan kanvas.
Ibu jari anak ada di sana (tombol panah ada di sana). Persentase area layar yang BUKAN kanvas (diukur
`document.elementFromPoint` pada kisi 8 px):

| Viewport | kanvas menerima sentuh | bukan kanvas |
|---|---|---|
| 1000x657 | 76 % | 24 % (ctrl-area 6 %, ctrl-center 7 %, sisanya tombol dan tiket) |
| 844x390 | 59 % | 41 % (ctrl-area 12 %, ctrl-center 12 %) |
| 390x844 | 80 % | 20 % |

`#hud-top` sendiri `pointer-events:none` (terukur), tetapi anaknya `#g14-ticket`, `#g14-coins`, tombol HUD memakai
`pointer-events:auto` (`g14-hud.css:114` (`#g14-coins`), `:154` (`#btn-back`), `:167` (`#g14-ticket`), `:284`), jadi swipe yang mulai di atas kotak tiket mati juga.

**Akar 6 (handler rapuh).** Tidak ada `touchcancel`, tidak ada `pointercancel`, tidak ada pelacak jari
(`e.touches[0]` ditimpa jari kedua), tidak ada syarat arah dominan (diagonal dihitung), ambang tetap 40 px tanpa
mempertimbangkan layar 2000 px. Keputusan hanya dibuat saat `touchend`, jadi swipe terasa lambat.
Tombol panah memakai `ontouchstart="laneUp();event.preventDefault()" onclick="laneUp()"` (`:360`, `:362`); swipe
yang mulai di atas tombol langsung memicu satu jalur dari `ontouchstart`, bukan dari swipe.

**Batas pembuktian.** Di emulasi, swipe di kanvas jalan. Saya belum bisa membuktikan bahwa HANYA Akar 5 yang membuat
tablet owner gagal. Itu perangkat Android nyata. Akar 5 adalah satu-satunya jalur kegagalan yang terbukti pada kode
ini, dan wajar untuk swipe anak (ibu jari dekat tombol). Jika setelah perbaikan tablet owner masih gagal, langkah
berikut ada di bagian 7 (Batas jujur).

## 2. Desain

### 2.1 Aturan skala seragam

Prinsip: setiap kendaraan digambar dengan tinggi BADAN yang sama (badan = bagian bawah tubuh kereta tanpa cerobong,
pantograf, derek), diturunkan dari jarak jalur yang NYATA. Panjang kendaraan tetap panjang aslinya, karena kereta
peluru memang lebih panjang dari lokomotif uap (itu proporsi yang benar, bukan cacat). Cacatnya tinggi badan dan
tumpukan.

Langkah:

1. **Ukur sekali saat build, bukan saat jalan.** Alat baru `tools/build-train-fit.py` (Pillow, seperti
   `tools/trim-sprite-padding.py`) membaca setiap sprite di `assets/train/**` dan menulis `data/train-fit.json`:
   `{ "<url>": { "vis": [x, y, w, h], "bodyH": n, "wheelY": n } }`. `bodyH` = tinggi kotak terlihat dikurangi bagian
   atas sempit (baris pertama dari atas yang lebarnya >= 50 % dari lebar baris terlebar). Sudah diuji di `/tmp`:
   hasilnya 0,44 sampai 1,00 per sprite, 375 sprite. File dibuat otomatis, tidak diedit tangan, ada gerbang kesegaran
   (aturan repo untuk artefak turunan).
2. **Satu sumber ukuran: `g14TrainFit(tex, url)`.** Menggantikan isi `g14TrainScale` (`:1056` sampai `:1078`), nama dan
   pemanggilnya (`:3488`, `:3711`, `:3735` refit NPC) tidak berubah. Rumus:
   - `minGap` = `min(laneYs[1]-laneYs[0], laneYs[2]-laneYs[1])` (jarak NYATA, bukan `laneH` yang dikunci 38).
   - `Bt` (tinggi badan target) = `clamp(0,80 * minGap, 30, 0,11 * tinggiPita)`. Batas atas = rumus lama `:1772`,
     jadi kereta tidak pernah lebih besar dari sekarang.
   - `s = Bt / bodyH`; batas tinggi total: `s = min(s, 1,30 * minGap / visH)`. Cerobong boleh menjorok ke jalur atas
     sampai 30 % `minGap`; badan tidak pernah.
   - Batas lebar aman: `s = min(s, 0,60 * W / visW)`. Aturan lama 0,86 W diperketat ke 0,60 W supaya tidak ada kereta
     lebih dari setengah layar lebih. Dengan `Bt` ~ 45 px dan lebar maksimum 5,85 kali, lebar ~ 263 px < 0,60 * 1000, jadi
     batas ini hampir tidak pernah aktif di tablet; ia melindungi layar ponsel portrait (390 px).
   - Sprite yang kena batas tinggi total ("capped") dicatat di `data/train-fit.json` (`capped:true`). Dari ukur
     bodyFrac: batas 1,30 membuat bodyFrac < 0,62 kena, yaitu 17 dari 375 sprite (4,5 %). Daftar ini dicetak oleh
     alat build dan diperiksa owner.
3. **Tapak di rel.** Jangkar y memakai `wheelY` dari `train-fit.json` (menggantikan `TRAIN_WHEEL_ANCHORS`, yang tetap
   dipakai sampai file baru lolos gerbang dan baru dihapus di fase 3). Roda tetap tepat di y jalur (hukum lama
   `qa-g14-railalign.mjs` tetap berlaku).
4. **Kereta dan rintangan sama skala.** `OBS_SIZE` tetap `round(G14_UNIFORM_H * 0.9)` (`:1773`). `G14_UNIFORM_H` jadi
   `Bt` (alias, tidak diganti namanya, karena 20-an tempat membacanya: `:3431`, `:3692`, `:3701`, `:3741`, `:5763`).
   Dengan begitu tabrakan (`:4333`) tidak bergeser selain karena ukuran layar.
5. **Hitung ulang di semua tempat yang sudah menghitung ulang**: `initPixi` (`:1745`, `:1772`, `:1786`), resize
   (`:5748`, `:5785`), refit NPC `_g14RefitRail` (`:3735`). Aturan tinggi baru dipanggil dari satu fungsi `g14ComputeTrainSize()`;
   empat tempat itu memanggilnya. Tidak ada rumus ketiga.

### 2.2 Urutan gambar dan tidak menimpa

1. Gabungkan NPC dan pemain ke satu wadah `L.trains` dengan `sortableChildren = true`. `zIndex = container.y` (y roda).
   Jalur bawah (y besar, lebih dekat) di depan. Perbarui `zIndex` setiap kali kereta ganti jalur (pemain di
   `tickPlayer`, NPC di tick AI). Sama dengan pola 2.5D yang sudah dipakai untuk bayangan kontak.
2. Aturan tak-menimpa untuk BADAN: karena `Bt <= 0,80 * minGap`, kotak badan dua kereta di jalur berdekatan tidak
   berpotongan (selisih 20 % minGap = minimal 7 px di 844x390). Cerobong boleh menjorok, tetapi lewat urutan z yang
   benar, jadi cerobong kereta bawah tampil DI DEPAN badan kereta atas, bukan menimbun.
3. Tinggi gelembung niat NPC (`_ovLift = -(G14_UNIFORM_H - 18)`, `:3767`) ikut tinggi baru, tidak diubah rumusnya.
4. Jalur atas tidak boleh di bawah HUD: kalau `laneYs[0] - Bt < bandTop` (terjadi di 844x390 dengan y 76 dan Bt 29
   tidak terjadi, tetapi tetap dijaga), `Bt` dikecilkan ke `laneYs[0] - bandTop - 2`.
5. Posisi jalur TIDAK diubah (tetap di rel lukisan, aturan v55.88 dan v56.3 owner). Hanya ukuran yang mengikuti.

Dampak yang harus owner lihat: pada level dengan jarak jalur sempit (level 2 di 1000x657: 56 px), badan kereta jadi
45 px, bukan 64. Kereta tidak lagi menjorok. Angka mutlak lebih kecil di level sempit. Lihat Risiko 4.2.

### 2.3 Swipe

Satu handler baru `g14Swipe` menggantikan dua listener `touchstart` dan `touchend` di `:6045` sampai `:6052`
(keduanya dihapus; pointer event dan touch event menembak untuk sentuhan yang sama, kalau dua-duanya hidup satu
swipe menggeser dua jalur).

1. **Area main = seluruh viewport, bukan hanya kanvas.** Dua perubahan CSS kecil:
   - `#ctrl-area{pointer-events:none}` dan `#ctrl-area button, #g14-tip, .g14-ctrl-right{pointer-events:auto}`
     (pita kontrol tembus sentuhan kecuali tombolnya dan indikator tenaga). Ini mengubah `games/g14-hud.css:317`
     dan `:50` di HTML; tombol panah dan BOOST tetap `auto` (`.g14-lane-btn` sudah `pointer-events:auto`).
   - Kotak tiket HUD tetap `auto` (bisa diketuk), tetapi swipe yang mulai di atasnya dihitung oleh handler di
     `document` (lihat 3), bukan hilang.
2. **Pointer events, bukan touch events.** `pointerdown`, `pointermove`, `pointerup`, `pointercancel` di
   `document` (fase capture, `passive`), hanya untuk `isPrimary`. `pointerId` dilacak; jari kedua diabaikan.
   `setPointerCapture` tidak dipakai di `document`; gerakan di luar kanvas tetap terbaca karena listener di `document`.
3. **Pengecualian target.** Abaikan gerakan jika `e.target.closest('button, a, input, select, textarea, #quiz-ovl,
   #g14-mini-quiz, #g14-map-ovl, #g14-tut, #settings-modal, [role=dialog], [data-noswipe]')`. Swipe yang mulai di
   tombol panah tidak berarti apa-apa dan tidak dobel (tombol sudah memicu dari `ontouchstart`). BOOST dan jeda tidak
   mengganggu.
4. **Keputusan saat bergerak, bukan saat jari diangkat.** Tiap `pointermove`: `dy = y - y0`, `dx = x - x0`. Jika
   `|dy| >= T` dan `|dy| >= 1,5 * |dx|`, panggil `laneUp()` (dy < 0) atau `laneDn()`, set `used = true`, dan tidak
   memanggil lagi sampai `pointerup`. SATU jalur per swipe. `T = max(30, 0,045 * min(innerWidth, innerHeight))`
   (30 px di ponsel, 30 px di tablet 1000x657 = 29,6, jadi 30; di desktop besar tumbuh pelan). Tambahan kecepatan:
   `|dy| >= 16` dan `|dy| / dt >= 0,5 px/ms` dihitung swipe cepat.
5. **Tap tidak pindah jalur.** Tanpa gerakan >= T, `pointerup` tidak melakukan apa-apa. (Berbeda dari g15
   `lokomotif-pemberani`, yang memang memakai tap per jalur: `:3240`.)
6. **`pointercancel` dan `visibilitychange`** menghapus state. Tidak ada batas waktu (g15 punya 600 ms, swipe pelan
   gagal; g14 tidak mengikutinya).
7. **Tidak bentrok dengan gulir halaman.** `html, body` sudah `touch-action:none` (`:23`), kanvas efektif `none`
   (terukur: `getComputedStyle(canvas).touchAction === 'none'`). Tambahkan `touch-action:none` eksplisit di
   `#pixi-canvas` dan `#ctrl-area` (jaga-jaga jika aturan `:23` dilonggarkan); tidak ada gulir di game, jadi tidak
   ada yang hilang.
8. **Gerbang yang sama dengan tombol.** Handler memanggil `laneUp()` dan `laneDn()` yang ada (`:6018`, `:6027`),
   jadi syarat `S.running`, nada, getar, penanda jalur identik dengan tombol dan keyboard. Tombol, keyboard
   (`ArrowUp`, `ArrowDown`) tidak diubah.
9. **Petunjuk.** Tidak menambah teks. (Tutorial pertama `:5144` berbunyi "↑ ↓ pindah jalur kereta"; setelah rilis
   ditambah "atau geser layar", satu baris, hanya jika owner setuju.)

### 2.4 Tidak ada kode baru yang menyentuh

Fisika tabrakan, kesulitan, kecepatan, tombol BOOST, kuis, rintangan, jumlah AI (`AI_COUNT = 2`, `:1176`), bentuk
latar. Hanya ukuran gambar, urutan gambar, dan input.

## 3. Game lain

Sumber: grep seluruh `games/*.html`, `games/*.js`, `games/hub/*.js`, `games/film/**`. Dua cacat dicari: (a) game
jalur/lane tanpa swipe yang bisa dipakai, (b) sprite kereta digambar tanpa skala bersama. Hanya g14 yang diukur
dengan peramban. Sisanya dibaca dari kode; yang ditandai "statis" belum dibuktikan dengan tes sentuh.

| # | File | Cacat | Bukti (file:baris) | Tindakan |
|---|---|---|---|---|
| 1 | `games/balapan-kereta.html` | Ukuran dari texture penuh; panjang 48 sampai 340; jalur tak sama jarak; tak ada urutan z | `:1069`, `:1070`, `:1075`, `:1473`, `:1772`, `:1795`, `:3749` | PRD ini |
| 2 | `games/balapan-kereta.html` | Swipe mati di pita kontrol dan HUD (24 sampai 41 % layar); tak ada pembatalan | `:50`, `:6047`, `:6048`; `g14-hud.css:317` | PRD ini |
| 3 | `games/balapan-kereta-side.html` | Ukuran: pemain `spriteHeight*1.1*0.4 = 0,44 sH`, AI `spriteHeight*1.5*0.65 = 0,975 sH`: AI 2,2 kali lebih tinggi dari pemain padahal "lebih jauh" | `:818` `const targetH = (cfg.spriteHeight \|\| 90) * 1.1 * 0.4`; `:903` `S.aiTrain.scale.set(0.65)`; `:911` `const targetH = (aiCfg.spriteHeight \|\| 90) * 1.5`; `:916` | Samakan: `targetH` AI = `targetH` pemain, `scale 0.65` tetap sebagai kedalaman. Hitung dari `bodyH` fit yang sama. Swipe tidak berlaku (satu rel, lompat dengan tap `:1001`). |
| 4 | `games/lokomotif-pemberani.html` (g15) | Swipe hanya di kanvas dan pita bawah full-lebar `z-index:50` menutup kanvas (statis); batas 600 ms membuang swipe pelan | `:3250`, `:3255`; pita: `:88` `#hud-bottom{position:fixed;bottom:0;left:0;right:0;z-index:50;...}` | Pakai `g14Swipe` yang sama (pindah ke `games/train-swipe.js` bersama, lihat 4.5), `pointer-events:none` pada pita |
| 5 | `games/lokomotif-pemberani.html` (g15) | Ukuran per tipe: tinggi = `spriteHeight` (78 sampai 100, 275 kereta dunia memakai default 90) `*1.3`; ±12 % di antara tipe, panjang bebas, badan tidak dinormalkan | `games/train-character-sprite.js:76` `const targetH = config.spriteHeight \|\| 90`; `:77`; `lokomotif-pemberani.html:1867` | Ganti ke `data/train-fit.json` (bodyH) lewat fungsi bersama; tidak mendesak, satu pemain tanpa lawan di jalur sebelah |
| 6 | `games/timmy-kapal.html` + `games/tk-lanes.js` | Swipe sudah benar (pointer, arah dominan, sekali per gerak). Halaman tidak mendeklarasikan `touch-action` pada root, hanya pada tombol | `tk-lanes.js:959`..`:972`; `:261` | Tidak ada cacat swipe. Cek `touch-action` root (belum diukur) |
| 7 | `games/mojo-chase.js` | Swipe pointer benar; tidak ada `pointercancel`, state `sw` bisa menggantung | `:461`, `:462`..`:466` | Tambah `pointercancel`; hanya kerapian |
| 8 | `games/pokemon-run.html` | Swipe turun (slide) di `document`, benar; pengecualian tombol ada | `:2580`..`:2592`; `:23` touch-action | Tidak ada cacat |
| 9 | `games/selamatkan-kereta.html` (g16) | Tidak ada jalur atau tombol ganti jalur (`laneUp`/`switchLane` 0 kecocokan). Tidak berlaku | grep | Tidak ada |
| 10 | `games/kereta-maze.html` | Tidak ada swipe maupun panah (grep kosong); kemudi bukan jalur. Di luar kelas cacat ini | grep | Tidak ada |
| 11 | `games/mario-pokemon.html`, `monster-candy.html` | 13 `new PIXI.Sprite(` tidak diperiksa ukurannya; bukan kereta atau jalur | grep | Tidak dinilai |

Ringkasan: 3 game dengan cacat nyata (g14, g14-side, g15), 3 game sudah benar (timmy-kapal, mojo-chase, pokemon-run),
2 tidak berlaku, 1 tidak dinilai. Kelas cacat "swipe hanya di kanvas, pita kontrol menelan sentuhan" ada di dua game
(g14, g15) karena g15 menyalin pola g14 (komentar `lokomotif-pemberani.html:3245`: "g14 already had this").

## 4. Rencana dan fase

Fase 1 (swipe, bisa dirilis sendiri, risiko kecil): CSS `pointer-events` pita, handler `g14Swipe`, hapus dua listener
lama, tes sentuh (hukum 5.2). Bump versi game dan `sw.js` token, standar `documentation and standarization` diperbarui
(aturan repo).
Fase 2 (ukuran): `tools/build-train-fit.py` + `data/train-fit.json` + gerbang kesegaran; `g14ComputeTrainSize()`;
`g14TrainFit`; `L.trains` dengan urutan z; hukum 5.1. Screenshot sebelum dan sesudah di tiga viewport diperiksa owner.
Fase 3: `balapan-kereta-side` (ukuran AI), g15 (swipe memakai modul bersama, ukuran memakai fit). Hapus
`TRAIN_WHEEL_ANCHORS` hanya jika gerbang rel lolos dengan `wheelY` baru.

### 4.5 Modul bersama

Swipe dipindah ke `games/train-swipe.js` (IIFE, `window.TrainSwipe.attach({ up, down, canGo, ignore })`), dimuat oleh
g14 dan g15. Satu implementasi, dua pemanggil, sesuai aturan repo "pakai ulang, jangan menulis ulang". Fase 1 boleh
menaruhnya inline di g14 dahulu dan memindahkannya di fase 3.

## 5. Hukum dan pembuktian

Setiap hukum dibuktikan oleh tes headless. Aturan merah dulu: tiap tes harus GAGAL pada kode sekarang sebelum
dipercaya lulus. Kerangka yang sudah dibuktikan jalan pada sesi ini: `Input.dispatchTouchEvent` via
`page.createCDPSession()`, mulai balapan dengan `S.trainCfg = {...}; startRace()` (bukan klik menu), baca `S.lane`.
Tes baru: `tools/qa-g14-proportion.mjs` dan `tools/qa-g14-swipe.mjs` (mengikuti `tools/qa-g14-dimensions.mjs`,
yang hanya membaca `getBounds()` penuh dan karena itu meloloskan kasus owner: tinggi sama 64, badan beda).

### 5.1 Ukuran

| Hukum | Pembuktian | Merah pada kode sekarang? |
|---|---|---|
| P1 Tinggi badan tergambar tiap kereta dalam ±5 % dari `Bt` | Untuk pemain + NPC di 3 viewport, hitung `bodyH * scale` dari `train-fit.json` dan `sprite.scale`; selisih terhadap `Bt` ≤ 5 % | Ya: badan 0,44 sampai 1,00 dari 64 = 28 sampai 64 |
| P2 Seluruh 375 sprite diuji, tiap sprite dipasang di jalur tengah | Loop `PIXI.Assets.load` + `g14TrainFit` (sudah dicoba di sesi ini, 375 sprite, 0 galat); semua dalam ±5 % kecuali `capped`, dan `capped` ≤ 5 % katalog dan sama persis dengan daftar `train-fit.json` | Ya |
| P3 Badan dua kereta di jalur berdekatan tidak berpotongan | Ambil `getBounds` kotak BADAN (turunan dari `bodyH`) pemain dan NPC di jalur sebelah, pada 1000x657 level 2 (jarak 56) dan 844x390 level 2 (jarak 37); irisan = 0 | Ya: bounding kotak 64 tinggi pada jarak 37 |
| P4 Urutan z: kereta jalur bawah di depan | Pindahkan NPC ke jalur lain, baca `zIndex`: monoton menurut Y roda | Ya: tidak ada `zIndex` |
| P5 Roda di rel | `qa-g14-railalign.mjs` (sudah ada) lulus, selisih ≤ 4 px | Lulus (tetap, tidak boleh rusak) |
| P6 Tabrakan tak berubah selain skala | `OBS_SIZE === round(G14_UNIFORM_H*0.9)` pada tiap viewport; jalankan 20 rintangan skrip pada jalur sama, jumlah tabrak sama dengan sebelum perubahan pada layar sama | Lulus; dijadikan penjaga |
| P7 Tidak ada galat halaman dan konsol | `pageerror` dan `console.error` = 0 setelah 15 detik balapan | Lulus |
| P8 Screenshot | 390x844, 1000x657, 844x390, level 2, pemain `w003` (uap), 6 undian NPC termasuk `w238` (peluru). Dilihat mata, bukan hanya angka | Referensi sebelumnya sudah ada (dua file di atas) |

### 5.2 Swipe

| Hukum | Pembuktian | Merah pada kode sekarang? |
|---|---|---|
| S1 Swipe naik (≥ 80 px, vertikal) dari tengah kanvas mengubah jalur tepat 1 | CDP touchStart/Move×8/End, bandingkan `S.lane` sebelum dan sesudah | Lulus sekarang |
| S2 Swipe turun idem | idem | Lulus sekarang |
| S3 Swipe yang mulai di pita kontrol bawah (y 93 %, x 70 %) bekerja | CDP dari `(0.7W, 0.93H)` naik 120 px | **GAGAL sekarang** (2→2, terukur) |
| S4 Swipe yang mulai di pita HUD atas (y 4 %) bekerja | CDP dari `(0.5W, 0.04H)` turun 120 px | **GAGAL sekarang** (2→2, terukur) |
| S5 Satu swipe panjang (300 px) memindah tepat 1 jalur, bukan 2 | CDP 300 px dalam 20 langkah | belum diuji; wajib merah untuk bug dobel jika dua listener (touch dan pointer) dibiarkan |
| S6 Swipe 30 px lambat dan tap tidak memindah jalur | CDP 12 px, CDP tap tanpa gerak | Lulus sekarang |
| S7 Diagonal (dx 100, dy 60) tidak memindah | CDP | Gagal sekarang? belum diuji; dugaan: pindah (tidak ada syarat dominan) |
| S8 Tombol panah, tombol BOOST, tombol jeda, keyboard tetap jalan | klik tombol dengan `touchStart/End` pada pusat tombol, `ArrowUp`; BOOST membuka kuis | Lulus sekarang, jadi penjaga |
| S9 Jari kedua tidak mengganggu | dua titik sentuh; jari kedua bergerak, tidak memicu | belum diuji |
| S10 `pointercancel` (CDP `touchCancel`) membersihkan | `touchCancel` di tengah swipe lalu swipe baru pindah normal | belum diuji |
| S11 Halaman tidak menggulir atau tarik-segarkan saat swipe | `window.scrollY === 0` dan tidak ada `beforeunload`; `getComputedStyle(canvas).touchAction === 'none'` | Lulus sekarang |
| S12 Pita kontrol tembus sentuhan kecuali tombol | `document.elementFromPoint` di sela tombol (pita) mengembalikan `pixi-canvas`; di pusat `btn-boost` mengembalikan `btn-boost` | **GAGAL sekarang** (`ctrl-area`) |

Di 844x390 juga: 41 % layar sekarang tak menerima swipe; target 0 % kecuali tombol, tiket, tombol HUD (kurang dari 8 %).

## 6. Risiko

1. **Hitbox terikat ukuran.** `OBS_SIZE` dan `G14_UNIFORM_H` terhubung (`:1773`). Mengecilkan kereta di level sempit
   mengecilkan zona tabrak dan rintangan sekaligus; permainan terasa lebih longgar di level 2 (jarak 56) daripada
   level 1 (jarak 90). Mitigasi: hukum P6, dan jangan ubah `OBS_SIZE` terpisah dari `Bt`. Kesulitan perlu dicek ulang
   di dua level contoh.
2. **Kereta lebih kecil di level sempit.** Level 2 di 1000x657 turun dari 64 ke 45 px badan. Owner sebelumnya mengeluh
   "kekecilan" (v55.87) dan "terlalu over" (v55.67). Tidak ada angka yang memuaskan ketiganya tanpa mengubah jarak
   jalur. Keputusan owner yang sesungguhnya: pilih (A) tinggi mengikuti jarak jalur (rancangan ini), atau (B) meratakan
   jarak jalur (jarak jalur = rata-rata, rel lukisan tidak lagi pas, bertentangan dengan keinginan lama "di atas rel").
   PRD memilih A; B bukan bagian PRD ini.
3. **Layar pendek (844x390).** Jarak jalur 37 px; badan 29 px; terlihat kecil. Pita kontrol memakan 30 % tinggi layar
   (118 dari 390). Memperbesar pita main berarti mengecilkan HUD dan tombol; di luar lingkup, dicatat sebagai
   pembatas nyata, bukan bug yang bisa dipaksa lewat ukuran sprite.
4. **Dua listener sentuh menggeser 2 jalur.** Pointer event dan touch event menembak keduanya untuk satu sentuhan.
   Mitigasi: hapus listener lama dalam commit yang sama; hukum S5 menangkapnya.
5. **`pointer-events:none` di pita kontrol.** Bisa memutus elemen anak yang belum disebut (indikator tenaga,
   `#g14-tip`, tombol FAB selfie). Mitigasi: hukum S8 dan S12 dan daftar eksplisit `auto` untuk setiap elemen yang
   diketuk; periksa dengan `elementFromPoint` di pusat tiap tombol yang ada di DOM.
6. **Pengecualian target** terlalu luas membuat swipe mati di atas kuis atau modal. Mitigasi: daftar selektor yang
   ditulis jelas, hukum S3 dan tes kuis terbuka (swipe tidak boleh mengubah jalur saat `#quiz-ovl` tampil; ini
   perilaku sekarang karena kanvas tertutup overlay, harus dipertahankan).
7. **`data/train-fit.json` basi.** Sprite baru tanpa entri membuat kereta tanpa data. Mitigasi: fallback ke aturan
   lama `tex.height` bila entri tidak ada, dan gerbang kesegaran build (peringatan merah bila sprite di `assets/train/**`
   tidak ada di json). Pelajaran repo: gerbang yang ada tetapi tidak dipasang tidak melindungi, jadi dipasang di
   `tools/ci-verify.sh`.
8. **Pembaruan ukuran saat resize.** Ada tiga tempat penghitungan ulang yang sudah ada dan satu sprite NPC bisa
   dibangun sebelum `laneYs` final. Mitigasi: satu fungsi `g14ComputeTrainSize()`; tes: putar 844x390 ke 390x844 dan
   ukur ulang (P1 harus tetap lulus).
9. **Cache.** Perubahan `.js`, `.css`, `data/*.json` memerlukan bump token `?v=` dan `sw.js` (aturan repo; sudah
   menjadi sumber bug "kok masih sama").

## 7. Batas jujur

- Swipe: di emulasi sentuh Chrome headless, swipe di kanvas SUDAH jalan pada kode sekarang. Kegagalan yang saya
  buktikan hanya untuk sentuhan yang mulai di pita kontrol dan HUD. Saya belum menjalankan tablet Android owner.
  Jika setelah fase 1 swipe tetap gagal di tablet, kemungkinan lain yang belum saya buktikan: peramban Android memakai
  gestur sistem untuk swipe dari tepi, atau pen/S Pen mengirim event pointer tanpa touch. Langkah: log `pointerType`
  dan `target` di tablet itu (bukan menebak).
- Ukuran: angka `0,80`, `1,30`, `0,60`, `30 px` adalah titik awal yang masuk akal dari ukur, bukan hasil uji persepsi
  anak. Harus dilihat dengan screenshot sebelum dan sesudah di tiga viewport dan, sebaiknya, pada tablet sungguhan.
- `bodyH` diperkirakan dari profil lebar baris (baris pertama dengan lebar ≥ 50 % dari lebar maksimum). Itu benar
  untuk cerobong dan pantograf. Itu salah untuk sprite yang memuat dua benda terpisah (mis. loko + derek, atau kereta
  uap + gerbong dengan celah). Daftar `capped` dan pemeriksaan visual 375 sprite oleh owner diperlukan; saya baru
  melihat 3 sprite secara visual.
- Panjang kereta TIDAK diseragamkan. "Kereta peluru" yang ditampilkan sebagai satu gambar rangkaian lebih panjang
  daripada lokomotif uap, itu benar. Jika owner ingin kereta peluru tidak lebih panjang dari ~3 kali tinggi, perlu
  seni baru atau pemotongan rangkaian (sprite diedit), keduanya di luar PRD ini.
- Tidak ada faktor panjang "dari dunia nyata" per jenis: katalog tidak punya metadata panjang nyata kendaraan.
- Game lain: hanya g14 yang diukur dengan peramban. g15 (`lokomotif-pemberani`) dan `balapan-kereta-side` hanya
  dibaca dari kode; angka 2,2 kali dan "pita menutup kanvas" untuk keduanya adalah penurunan dari kode, belum
  dijalankan.
- Tidak membahas `mario-pokemon` dan `monster-candy` (13 pembuatan sprite, bukan kereta dan bukan jalur).
- Kode lama punya gerbang `tools/qa-g14-dimensions.mjs` yang mengukur `getBounds()` penuh dan meloloskan kasus owner.
  Setelah fase 2 gerbang itu diganti (bukan ditambah) dengan P1 sampai P4, kalau tidak dua gerbang saling
  bertentangan.

## 8. Hasil v66.21 (2026-12-20)

- `games/train-fit.js` (baru): tinggi badan kereta diukur dari sprite (pindai alpha). Setiap kereta digambar dengan
  tinggi badan yang sama per jalur. Jalur depan digambar paling akhir.
- `games/train-swipe.js` (baru): listener ada di `document`, jadi swipe yang dimulai di pita kontrol atau HUD juga
  memindah jalur, tepat 1 per swipe. Ketukan tidak memindah jalur. Tombol dan panah keyboard tetap jalan.
- Hitbox rintangan dipaku ke jendela tabrakan lama (`OBS_HIT`), jadi tingkat kesulitan tidak berubah.
- Game yang diperbaiki:
  - balapan-kereta (g14): ukuran dan swipe.
  - balapan-kereta-side: rasio AI terhadap pemain 1,196 menjadi 0,65. Jalur kode ini baru berjalan kalau AI punya
    sprite.
  - lokomotif-pemberani: swipe dari mana saja.
- Gate `tools/qa-prd98-kereta.mjs`, terpasang, 39/39 di 1000x657, 844x390, 390x844.
  - Merah sebelum fix: g14 P1 worst 0,401; P2 3 sampai 5 pelanggaran urutan; S1 swipe dari pita kontrol 1→1;
    side rasio 1,196; lokomotif S1 1→1.
  - Gate sekarang menunggu lapisan Pixi siap. Tunggu tetap 1,8 s gagal saat mesin sibuk.
- **Belum:**
  - penjaga jalur atas di bawah HUD;
  - ukuran sprite g15;
  - perbandingan jumlah tabrakan 20 rintangan (P6). Hitbox dipaku, tetapi belum diukur.
- Offline: `train-fit.js` dan `train-swipe.js` ditambahkan ke daftar runtime game 14
  (`games/data/offline-runtime.json`).
