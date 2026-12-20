# PRD-99 Duel Kartu: tingkat lawan (Mudah, Sedang, Sulit) dan efek serangan lawan

Status: rancangan, 2026-12-20. Belum ada kode yang diubah. Semua angka "terukur" di bawah dihitung dari kode di repo ini
pada tanggal itu (cara mengulang ada di bagian 9).

## 0. Permintaan pemilik (2026-12-20)

1. "level musuhnya terlalu bodoh, ini buat aja ada easy medium high bisa pilih, rancang prdnya"
   (layar contoh: Lt. Surge 14 LP, pemain 42 LP).
2. "dan serangan musuhnya kok nggak ada projectile dll."

Dua hal, satu PRD: (A) lawan komputer dibuat bisa dipilih Mudah / Sedang / Sulit dan lawan Sedang dan Sulit benar-benar
bermain lebih baik; (B) serangan lawan tampil dengan projectile dan efek yang sama dengan serangan pemain.

## 1. Temuan (dibaca dari kode, bukan ingatan)

### 1.1 Lawan komputer sekarang

Tidak ada pilihan tingkat. Tingkat ditentukan urutan gym, bukan pemain:

- `games/gym-card.js:148` `gymLevel(t)`: gym terakhir wilayah, Rival, dan Tim Roket = `juara`; tiga gym pertama = `pemula`;
  sisanya = `penantang`. Lt. Surge ada di urutan ke-5 Kanto (`games/gym-pokemon.html:1211`) jadi `penantang`.
- `games/gc-engine.js:69`: `LEVELS = { pemula: { acc: 0.6, ms: [5500,10500], sup: 0.6 }, penantang: { acc: 0.7, ms: [4000,9000], sup: 1 }, juara: { acc: 0.74, ms: [3500,8000], sup: 1 } }`.
  (PRD-81 bagian 5.6 menulis 68 %; kodenya 60 %. Kode yang berlaku.)
- Satu-satunya pintu masuk: `games/gym-card.js:1373-1385` `aiLoop()`: `var cmd = E.ai(S.st, lvl)` (baris 1377, pada
  state hidup, bukan salinan), lalu `E.apply`; kalau ditolak mesin, jatuh ke `endTurn` (baris 1381).
- Papan pelatih (`gym-card.js:1153`) memanggil `E.ai(salinan, 'juara', 1)`: itu "saran" untuk anak, tidak ikut berubah.

Keputusan komputer, semuanya di `games/gc-engine.js` fungsi `ai` (693-734) dan `aiSupport` (649-691):

| Keputusan | Kode sekarang | Mengapa lemah |
|---|---|---|
| Jawab soal serangan | `:697` `ok = rand(st) < a`, waktu acak seragam dalam `ms` | Benar/salah adalah lempar koin dengan peluang 60/70/74 %, tidak tahu soalnya. Salah = 1 damage (`WRONG_DMG`). |
| Pilih jagoan maju setelah K.O. | `:702` `return L[0]` | Selalu jagoan pertama di tangan; tidak melihat tipe lawan. |
| Ganti jagoan karena tipe | `:720-723` hanya `level === 'juara'` | Pemula dan penantang (termasuk Surge) tidak pernah ganti ke tipe yang menang. |
| Tunggu bintang untuk jurus kuat | `:729` `level !== 'pemula' && ... && rand(st) < 0.5` lalu `return endTurn` | Terjadi SEBELUM cek K.O. di `:730`. Ia bisa melewatkan giliran padahal jurus lemahnya cukup untuk menjatuhkan lawan. |
| Cek K.O. | `:730` `rightOk >= O.active.hp` | Hanya HP kartu. Tidak melihat LP lawan (pukulan mengurangi HP dan LP sama besar, `:475-476`; LP habis = menang walau kartu masih hidup), tidak melihat Perisai lawan (`:470-473`). |
| Kartu bantuan | `:654` `roll()` = koin `LEVELS[level].sup`; urutan `if` tetap (`:660-689`) | Pemula melewatkan 40 % kesempatan memakai Batu Evolusi (`:662`), Panggil, dll. Penantang/juara tidak ada koin, tetapi urutan tetap, tanpa menimbang situasi. |
| Batu Evolusi | `:662` `by('stone') && (canAtk || star >= 2) && roll()` | Tidak menimbang apakah +3 HP menyelamatkan jagoan dari pukulan berikut. |
| Jaring Tarik | `:669` memakai kartu saat `O.active.hp <= 6` (lawan hampir jatuh) | Menarik lawan yang hampir jatuh membuat lawan memasukkan jagoan segar dan hapus evolusinya (`:562-567`). Kemungkinan merugikan diri sendiri; belum dibuktikan, diuji di langkah 1. |
| Penyembuhan | `:661` `frac <= 0.4` (juara 0.55) | Ambang tetap, tanpa menimbang apakah akan jatuh juga. |
| Jurus Pamungkas | `:709-719` | Sudah memakai nilai harapan; ini bagian terbaik, dipertahankan. |
| Tangan penuh | tidak ada | `draw1` dilewati kalau tangan 7 (`:417` `drawSkip`). Komputer tidak pernah memakai kartu bantuan hanya agar tidak menyia-nyiakan tarikan. |

Catatan tentang "Buang": itu tumpukan Buangan (`P.discard`), bukan perintah. Mesin tidak punya perintah membuang kartu
(`legal()` `:621-636` hanya playMon, playSup, attack, finale, endTurn). Kartu bantuan yang dipakai masuk Buangan
(`exec` `playSup`), dan dek kosong mengocok ulang Buangan (`draw1` `:321-331`). Jadi "buang" bukan keputusan AI.
Energi = Bintang Tenaga: otomatis +1 per giliran, maksimum `STAR_MAX 4` (`:421`); satu-satunya keputusan energi
adalah menabung untuk jurus kuat (baris 729) dan ganti jagoan (biaya `SWAP_STAR 1`, `check` `:265`).

Ada satu lubang informasi tersembunyi: `check` untuk Jaring Tarik membaca TANGAN lawan
(`gc-engine.js:293` `!O.hand.some(... cat === 'mon')`), dan `ai` memilih dari `legal()`, jadi komputer lama diam-diam
tahu apakah pemain memegang jagoan. Dek pemain juga ada di state yang sama. Tingkat baru tidak boleh memakai itu (bagian 3.6).

Satu hal lagi: `ai` memakai `rand(st)` (`:654`, `:697`, `:729`), yaitu RNG permainan itu sendiri. Karena `aiLoop` memanggilnya
pada state hidup (`gym-card.js:1377`), keputusan komputer menggeser urutan kocokan sesudahnya. Deterministik per seed,
tetapi keputusan dan kocokan saling terikat. Tingkat baru memakai aliran acak sendiri (bagian 3.6).

### 1.2 Bukti: mengapa terasa bodoh (diukur)

Pengukuran sementara (skrip di luar repo, 200 duel per kelompok gym, anak acuan = akurasi 80 %, 4,5-9,5 dtk, kebijakan
`penantang` lama, sama dengan `tools/test-gym-card-engine.mjs`):

| Ukuran | Hasil |
|---|---|
| Anak menang lawan kelompok pemula / penantang / juara (lama) | 80,5 % / 61,0 % / 47,5 %; rata-rata ketiganya 63,0 % (pita K2: 70-85 / 55-70 / 40-55) |
| Serangan komputer yang jawabannya salah (1 damage, "meleset") | 1.787 dari 5.432 = 32,9 % |
| Giliran yang diakhiri komputer padahal ada serangan legal | 1.501 dari 1.518 akhir-giliran eksplisit |
| ...di antaranya ada serangan yang bisa menjatuhkan kartu lawan sekarang | 95 kali (jalur `:729` sebelum `:730`) |
| Akhir-giliran eksplisit dengan minimal satu kartu bantuan legal masih di tangan | 1.297 dari 1.518 (angka ini belum tentu salah; sebagian sengaja ditahan) |
| Kalau HANYA kecepatan dan akurasi jawab lawan dinaikkan (keputusan sama), anak 80 % menang | acc 0,60: 82,5 %; 0,70: 62,0 %; 0,80: 42,0 %; 0,90: 20,0 %; 0,95: 12,0 % |

Dua kesimpulan jujur:

1. Sepertiga serangan Surge adalah "meleset" karena koin jawab, bukan karena keputusan. Itu yang paling membuatnya tampak
   bodoh dan juga yang membuat LP-nya 14 melawan 42.
2. Akurasi dan kecepatan jawab adalah tuas terkuat (82 % ke 12 % dengan keputusan tetap). Keputusan kartu punya pengaruh
   kecil menurut desain: aturan adil membuat jawaban dan kecepatan yang menentukan, dan gate K5 membatasi satu jenis kartu
   ke 8 poin (`tools/test-gym-card-engine.mjs`). Jadi tingkat baru HARUS memadukan keputusan lebih baik DAN kemampuan
   menjawab yang naik; keputusan saja tidak akan menggeser menang 20 poin. Ini dijelaskan ke pemain, bukan disembunyikan (3.2).

### 1.3 Efek serangan lawan: dari kode dan dari browser

Kode: serangan lawan memakai fungsi yang sama dengan serangan pemain.

- `gym-card.js:1766` `case 'attack'` memanggil `hit(ev)` untuk kedua sisi; `hit` (`:1580`) memakai `slotCard(ev.p)` dan
  `slotCard(1 - ev.p)` (`:1531`), jadi arah ikut: lawan di atas menembak ke bawah.
- `gym-card.js:1617` `P.signature(type, from, to, opt)` (modul `games/vfx-poke.js:721`) dipanggil tanpa cabang menurut sisi.

Bukti browser (headless 390x844, `GymCard._duel('surge')`, `VFX.Poke.signature` dibungkus untuk merekam panggilan):

| Penyerang | from (y) | to (y) | kind | nodes | landMs |
|---|---|---|---|---|---|
| Pemain (jawab 2 dtk = cepat) | 383 | 65 | sky-bolts | 13 | 1100 |
| Lawan (Surge) | 64 | 383 | sky-bolts | 4 | 320 |

Jadi efeknya berjalan dan arahnya benar (atas ke bawah), tetapi yang tampil untuk lawan adalah versi pendek. Penyebabnya
tiga, semuanya ada di kode:

1. `gym-card.js:1584` `big = superEff || ev.breakdown.speed === 2`, dan `:1616` `crit: speed === 2`. Versi sinematik penuh
   (gate `tools/test-poke-signatures.mjs --table`: normal 20-35 node, 840-890 ms; besar 39-79 node, 1.850-2.150 ms) hanya
   muncul untuk jawaban CEPAT (`SPEED_FAST_MS 4000`, `gc-engine.js:65`) atau super-efektif atau K.O. Waktu jawab lawan
   adalah angka acak dari `LEVELS.ms` (`:697`): pemula 5,5-10,5 dtk, penantang 4-9 dtk, juara 3,5-8 dtk. Pemula dan
   penantang praktis tidak pernah cepat, juara sekitar 11 %.
2. Jawaban salah (`ev.glancing`, `gym-card.js:1586`) tidak memakai `signature` sama sekali: hanya `P.whiff`
   (`vfx-poke.js:224-231`: dua sprite kecil, tanpa benda terbang) dan kartu bergeser 16 px. Komputer menjawab salah 33 %
   (tabel 1.2), jadi satu dari tiga serangan lawan tidak punya projectile. Itu berlaku juga bagi pemain yang salah,
   tetapi anak jarang salah sebanyak itu.
3. Terukur di simulasi (600 duel): serangan lawan yang tampil dengan versi besar hanya 839 dari 5.432 (15,4 %), lewat super-efektif
   atau jawaban cepat (komposisinya belum dipisah); serangan 'kena' yang bukan besar = 77 %.

Jawaban untuk pemilik: bukan arah terbalik dan bukan tidak dipanggil; lawan hampir selalu dapat versi pendek, dan 1 dari
3 serangannya adalah "meleset" tanpa benda terbang. Perbaikannya di bagian 4.

## 2. Tujuan dan bukan tujuan

Tujuan:
- Pemain memilih Mudah / Sedang / Sulit sebelum duel gym; ingatan per anak; bawaan Sedang.
- Sedang dan Sulit memutuskan lebih baik dengan informasi yang sama seperti pemain (tanpa curang).
- Serangan lawan memakai efek penuh yang sama menurut hasil serangan, bukan menurut siapa penyerangnya.
- Semua gate yang ada tetap hijau tanpa dilonggarkan.

Bukan tujuan: Lawan Teman dan turnamen (dua pemain, tidak ada komputer) tidak berubah. Tidak ada kartu atau aturan baru.
Tidak ada pelatihan model atau jaringan. Aturan adil PRD-81 tetap: lawan tidak mendapat HP, jurus, atau kartu lebih.

## 3. Desain A: tingkat lawan

### 3.1 Pemilih (UI)

Tempat: layar versus gym `showVs` (`gym-card.js:932`), tepat di atas tombol "Mulai duel". Bukan di daftar gym (daftar
ada 100+ gym, pemilih di sana akan diulang-ulang).

- Tiga tombol bergaya `role="radiogroup"` memakai pola `gc-cupsw` yang sudah ada (`gym-card.js:809-814`): "Mudah",
  "Sedang", "Sulit", masing-masing `role="radio"` + `aria-checked`. Di bawahnya satu baris keterangan untuk yang
  terpilih, mis. Sedang: "Lawan memilih jurus dengan lebih cermat dan menjawab sedikit lebih cepat."
- Target sentuh minimal 48 x 48 px (aturan K12), teks tidak terpotong di 320 px, tanpa emoji, fokus papan ketik terlihat,
  Panah kiri/kanan memindah pilihan.
- Bawaan Sedang pada anak baru. Pilihan terakhir diingat per anak: disimpan di JSON yang sudah per-anak,
  `S.save.diff` di dalam `KEY = 'dunia-gymcard-v1'` yang dibaca lewat `avatarScopedGet/Set` (`gym-card.js:152-165`).
  Tidak ada kunci baru. Nilai tak dikenal dibaca sebagai 'sedang'.
- Tombol "Lanjutkan duel melawan X" (`gym-card.js:924`) menampilkan tingkat yang tersimpan: "melawan Lt. Surge (Sulit)".
- Gerak: tombol memakai transisi bawaan `.gc-btn`; tidak ada animasi baru. Gerak dikurangi = tanpa transisi.

Duel yang sedang berjalan dibekukan pada tingkatnya: `store()` (`gym-card.js:161`) menyimpan `battle = { tid, st, mode }`;
ditambah `diff`. Muat ulang tidak boleh mengubah lawan. Simpanan lama tanpa `diff` dibaca 'mudah' (jalur lama,
karena duel itu dimulai dengan aturan lama).

### 3.2 Profil tingkat

Tingkat gym lama (pemula, penantang, juara) tetap menentukan kekuatan dasar jawab. Pilihan pemain menambah dua hal:
kebijakan keputusan dan kemampuan jawab.

| | Mudah | Sedang | Sulit |
|---|---|---|---|
| Kebijakan | lama + 2 pengaman (3.3) | serakah satu langkah (3.4) | cari 2 langkah (3.5) |
| acc | `LEVELS[gym].acc` | + 0,07 (maks 0,85) | + 0,13 (maks 0,90) |
| waktu jawab | `LEVELS[gym].ms` | dikali 0,90 | dikali 0,80 |
| koin kartu (`sup`) | seperti `LEVELS` | tidak ada koin, aturan nilai | tidak ada koin, dinilai |
| RNG | RNG permainan (lama) | RNG sendiri | RNG sendiri |

Angka acc dan ms adalah TUAS, bukan hukum; yang hukum adalah pita menang di bagian 5. Nilai awal dipilih dari tabel 1.2
dan dikalibrasi di langkah 4. Menaikkan acc dan ms bukan curang: itu kemampuan menjawab yang disimulasikan, sama seperti
anak yang lebih pintar, dan tidak membaca soal atau jawaban anak. Keterangan di layar mengatakannya terus terang.

### 3.3 Mudah (hampir perilaku sekarang, tanpa kebodohan yang merugikan sendiri)

Jalur lama persis, ditambah dua pengaman yang hanya aktif kalau `diff = 'mudah'`:
- P1: cek "serangan yang bisa menjatuhkan" dilakukan SEBELUM menunggu bintang (urutan `:729`/`:730` dibalik).
- P2: tidak memakai Jaring Tarik pada lawan yang HP-nya hampir habis (`:669` bagian `hp <= 6`).

Janji: pada anak acuan, menang melawan Mudah berubah paling banyak 3 poin dari angka lama per kelompok gym (hukum L5),
dan pita K2 yang ada tetap benar untuk Mudah.

### 3.4 Sedang (serakah satu langkah)

Satu perintah dipilih tiap panggilan `ai` (mesin dipanggil berulang sampai `endTurn`, seperti sekarang). Urutan nilai:

1. K.O. atau menang dulu: ada serangan dengan `rightOk >= HP lawan` setelah dikurangi Perisai lawan, ATAU `rightOk >= LP lawan`
   (menang lewat LP) → serang. Jurus Pamungkas tetap memakai nilai harapan lama (`:709-719`).
2. Selamat dulu: hitung ancaman satu giliran lawan dari informasi publik saja: serangan kartu aktif lawan yang biayanya
   terjangkau dengan bintangnya +1 (`ancaman = total + 2` kalau cepat). Kalau HP kita ≤ ancaman: pakai Ramuan,
   Perisai, Batu Evolusi (+3 HP menyelamatkan?), atau ganti jagoan, mana yang membuat kita selamat.
3. Tipe: ganti jagoan (bayar 1 bintang, sekali per giliran) kalau jagoan di tangan memberi `typeMult >= 1.5` dan kartu aktif
   `<= 0.5`, atau saat K.O. pilih jagoan dengan `typeMult` tertinggi terhadap kartu lawan (ganti `:702`).
4. Batu Evolusi: pakai segera bila legal dan jagoan masih bisa berevolusi (+1 damage dan +3 HP berlaku mulai pukulan ini).
5. Kondisi (Lagu Tidur, Serbuk Racun, Segel Rantai, Pusing, Lemas, Cermin, Jaring): aturan nilai, tanpa koin. Mis. Tidur
   hanya bila lawan punya `star >= 1` (ancaman nyata); Segel hanya bila LP kita > 10 + biaya dan lawan punya jurus kuat
   terjangkau; Jaring hanya bila lawan sudah berevolusi atau bintang >= 2 (bagian `:669` yang `hp <= 6` dibuang).
6. Tangan: bila tangan >= 6 dan masih ada slot kartu bantuan, pakai kartu paling murah yang berguna agar tarikan
   berikut tidak hangus (`drawSkip`).
7. Bintang: jurus kuat ditunggu hanya bila giliran depan jurus itu terjangkau, HP kita > ancaman, dan jurus kuat
   memberi minimal 2 damage lebih (ganti koin 0,5 di `:729`).
8. Selain itu serang dengan jurus bernilai tinggi (total + peluang cepat), bukan selalu jurus 0.

Tidak ada acak selain jawaban soal. Setiap aturan di atas bertanda satu hukum kecil di tools (5, L6).

### 3.5 Sulit (cari dua langkah, lalu aturan Sedang sebagai pemangkas)

Dasar: expectimax dua lapis dengan mesin sungguhan, bukan simulasi sampai akhir.

- Rencana giliran = urutan kartu bantuan (0-2) + ganti jagoan opsional + penutup (jurus 0, jurus 1, Pamungkas, atau
  `endTurn`). Serangan mengakhiri giliran (`afterHit → endTurn`, `gc-engine.js:489-499`), jadi rencana pendek: paling banyak
  sekitar 20 rencana mentah. Aturan Sedang memangkas ke 5-6 rencana terbaik (`topK`, parameter tetap, bukan waktu).
- Tiap rencana dievaluasi pada salinan ringan state (`GCEngine.fork`: salin tanpa `log` dan `seen`), simpul peluang
  jawaban diurai pasti (salah, benar lambat, benar sedang, benar cepat dengan bobot dari `acc` dan `ms` lawan komputer
  itu sendiri; tidak diambil sampelnya).
- Balasan lawan dimodelkan dari informasi publik: serangan kartu aktifnya yang terjangkau dengan bintang +1, akurasi
  anak dibaca dari statistik publik `P.right / (P.right + P.wrong)` dan `P.fast` (tampak di layar), bukan dari tangan.
  Kartu bantuan lawan di tangan TIDAK dimodelkan (tidak diketahui); itu sengaja memihak pemain.
- Nilai akhir: `(LP kita - LP lawan) + 0,5 (HP kita - HP lawan) + selisih jagoan hidup + bonus tipe + penalti bila kartu kita
  jatuh balasan`. Bobot dikunci di berkas data kecil dan diuji monotonik (lebih banyak LP tidak pernah menurunkan nilai).
- Mengapa bukan Monte-Carlo sampai akhir duel: diukur di laptop pengembang, satu duel penuh lewat `apply` asli = 12,7 ms
  (6,5 ms bila `log` dan `seen` dibuang tiap langkah, sekitar 32 perintah per duel, klon state 0,25 ms dari 9,2 KB, bagian
  terbesarnya `log` 4,2 KB). Telepon menengah 4-6 kali lebih lambat: satu rollout sudah memakai seluruh anggaran 50 ms.
  Dua lapis dengan fork ringan ditaksir 5-6 rencana x sekitar 10 operasi x 0,05-0,12 ms = 3-7 ms di laptop, 15-40 ms di
  telepon. Taksiran ini belum diukur untuk kode Sulit (kodenya belum ada); hukum L9 yang memutuskan.
- Determinisme: pembatas kerja adalah JUMLAH rencana (`topK`) dan kedalaman tetap, bukan jam. Pemotongan berdasarkan
  jam akan membuat keputusan berbeda antar mesin dan merusak "satu seed, satu hasil". Jam hanya dipakai sebagai pengaman
  darurat yang jatuh ke Sedang; hukum L9 menuntut pengaman itu tidak pernah menyala di mesin acuan.

### 3.6 Tanpa curang (hukum, bukan niat)

Batas informasi: komputer tidak boleh membaca tangan lawan, dek lawan, urutan dek sendiri, atau RNG permainan.

- Mekanisme: `GCAI.view(st, me)` membuat salinan "pandangan publik": tangan lawan diganti N penanda tak dikenal
  (N = jumlah kartu, tampak di layar), dek lawan dan dek sendiri diganti himpunan tanpa urutan (hanya jumlah), `st.rng` dihapus,
  `st.cards` dipangkas ke kartu yang terlihat (aktif, Buangan, tangan sendiri). Seluruh kode Sedang dan Sulit hanya menerima
  pandangan itu. Mengintip menjadi mustahil secara struktur, bukan hanya dilarang.
- Akibat pada Jaring Tarik: legalitasnya (`gc-engine.js:293`) tidak lagi bisa diketahui dari pandangan. Komputer memakainya
  hanya bila jumlah kartu tangan lawan >= 3 (peluang ada jagoan tinggi); bila mesin menolak, komputer lanjut ke perintah
  berikut tanpa mengorbankan giliran (penolakan tidak mengubah state, `check` sebelum `exec`).
- RNG: Sedang dan Sulit memakai aliran acak sendiri yang diturunkan dari `seed`, nomor giliran, dan angka publik
  (mulberry32, sama dengan mesin). Tidak menyentuh `st.rng`, sehingga keputusan komputer tidak menggeser kocokan.
- Kecepatan dan akurasi jawab lawan tidak diintip dari soal atau jawaban anak. Itu dua angka dari profil 3.2.

### 3.7 Hadiah dan bintang per tingkat

Hadiah tidak berubah menurut tingkat: bintang `1 + (benar >= 2 x salah) + (cepat x 2 >= benar)`
(`gym-card.js:1918`), paket 3 kartu tiap kemenangan (`:1920`). Alasan: bintang menilai anak (jawaban), bukan lawan;
mengubahnya mendorong anak memilih Mudah terus atau frustrasi di Sulit.
Satu tambahan kecil, keputusan pemilik di bagian 10: lencana gym menyimpan tingkat tertinggi yang pernah dimenangkan
(`S.save.diffWon[tid]`), tampil sebagai satu penanda tulisan ("Sulit") di kartu gym. Tanpa kartu atau koin tambahan.
Bonus "Legenda Mengamuk" (`gym-card.js:1879`, membaca `E.LEVELS[gymLevel]`) tidak berubah.

### 3.8 Lawan Teman dan turnamen

`aiLoop` berhenti bila `S.mode !== 'adv'` (`gym-card.js:1375`). Pemilih tidak ditampilkan di layar Lawan Teman atau
turnamen, dan tidak ada panggilan ke `GCAI`. Hukum L12 menjaga ini.

### 3.9 Berkas dan antarmuka

- Baru: `games/gc-ai.js` (`window.GCAI`: `profile(diff, gymLevel)`, `view`, `choose`, `fork`). `gc-engine.js` sekarang 740 baris
  (batas 800): tambahan di sana hanya parameter kelima `diff` pada `ai(st, level, acc, ms, diff)`; bila `diff` kosong, jalan
  lama tanpa perubahan satu byte (hukum L1). Bila `diff` ada dan `GCAI` termuat, `ai` menyerahkan ke `GCAI.choose`.
- `GCEngine.fork(st)`: salin ringan tanpa `log` dan `seen` untuk dipakai Sulit; `apply` publik tetap seperti sekarang.
- `gym-pokemon.html`: satu `<script src="gc-ai.js?v=...">` sebelum `gym-card.js` (sekitar baris 3213), token cache dinaikkan
  (aturan `test-asset-cache-tokens`).
- `gym-card.js`: pemilih, `S.save.diff`, `battle.diff`, `aiLoop` menerusan `diff`, label pada tombol lanjutkan.
- `gym-card.css`: gaya pemilih; kelas `gc-cupsw` dipakai ulang bila cukup.
- Tes: `tools/test-gc-ai.mjs` (baru), `tools/qa-prd99-difficulty.mjs` (baru, browser). Gate lama tidak diubah.

## 4. Desain B: efek serangan lawan

Prinsip: tingkat efek mengikuti HASIL serangan (kena, besar, K.O., meleset), tidak mengikuti siapa penyerang atau berapa
detik jawabannya (waktu jawab lawan itu angka simulasi).

1. Satu fungsi murni `GCEngine.vfxTier(ev)` mengembalikan `miss | hit | big | ko`: `miss` bila `ev.glancing`; `ko` bila
   `ev.hpAfter === 0`; `big` bila `breakdown.superEff` atau `breakdown.speed === 2` atau `ev.dmg >= HEAVY` (`HEAVY` = 5,
   kandidat; dikunci setelah pengukuran di langkah 5); selain itu `hit`. Fungsi tidak membaca `ev.p`. `hit()` memakai
   fungsi ini menggantikan `big` di `gym-card.js:1584`. Pemain ikut dapat versi besar untuk pukulan berat (sedikit lebih
   sering dari sekarang); itu disengaja agar sisi tidak berbeda.
2. Serangan lawan yang meleset: bukan hilang. `miss` memutar `signature` versi kecil yang MELESAT LEWAT target
   (benda terbang berangkat, melewati sisi target, tidak ada ledakan), untuk kedua sisi. Bila rancangan itu ternyata
   menambah kerja `vfx-poke.js` yang besar, cadangannya: `whiff` ditambah satu proyektil kecil dari penyerang
   (tanpa signature penuh). Teks "N meleset" tetap.
3. Arah: sudah benar (atas ke bawah). Hukum L13 menjaganya agar tidak berbalik oleh perubahan layout (kolom di ponsel,
   baris di layar lebar, `gym-card.js:1586-1592`).
4. Gerak dikurangi: tidak berubah. `signature` sudah menjawab `matchMedia('(prefers-reduced-motion: reduce)')` di dalam
   (`vfx-poke.js:730` `red()` → `fade`, 90 + 280 ms, 0 node) untuk kedua sisi.
5. Bagi pemain yang sering menjawab cepat, tampilan tidak menurun: aturan `speed === 2` tetap menghasilkan `big`.

## 5. Hukum (gate) dan cara membuktikannya

Anak acuan (dibekukan di `tools/test-gc-ai.mjs`, tidak berubah walau AI berubah): kebijakan `E.ai(st, 'penantang', acc, ms)`
tanpa `diff`, akurasi 0,8, waktu 4,5-9,5 dtk (`KID_MS`, sama dengan K2). Kelompok gym = tiga kumpulan `gymLevel` pada daftar
`TRAINERS` di `gym-pokemon.html`, seed `100000 + s`, sama dengan `sim()` di gate lama. N sama dengan env `SIM` (1.500
bawaan; standar kesalahan sekitar 1,3 poin).

| # | Hukum | Bukti (perintah, angka) |
|---|---|---|
| L1 | Jalur lama tidak berubah: tanpa `diff`, `E.ai` menghasilkan urutan perintah yang sama persis. | Tanda tangan hash urutan perintah 200 seed x 3 tingkat dicatat SEBELUM perubahan; hash harus sama. Merah dulu: ubah satu baris `:730`, hash harus gagal. |
| L2 | Semua gate lama hijau tanpa dilonggarkan: `test-gym-card-engine.mjs` (K1-K17 termasuk K2, K5, K6, K13), `test-prd92-engine.mjs`, `qa-prd81-gym-card.mjs`, `qa-prd81b-album.mjs`, `qa-prd81c-cup.mjs`, `qa-prd92-tactics.mjs`, `test-poke-signatures.mjs`. | Dijalankan sebelum dan sesudah; keluaran lulus sama. |
| L3 | Pita menang anak acuan per kelompok gym (rata-rata pemula / penantang / juara dengan bobot sama; diukur lama: 63,0 %). | Mudah 58-70 (per kelompok: pita K2 lama 70-85 / 55-70 / 40-55). Sedang 40-55 (55-72 / 40-58 / 25-42). Sulit 18-35 (30-48 / 18-35 / 10-28). Alasan: pemilik menyarankan 70-90 / 45-65 / 20-40; Mudah 70-90 tidak dapat dipenuhi di semua gym karena angka lama sudah 63 % rata-rata (kelompok pemula 80,5 %, juara 47,5 %), jadi Mudah = tingkat lama (pita K2) dan Sedang/Sulit diturunkan sekitar 15 dan 30 poin dari itu. Pita bisa digeser pemilik; harus tetap berurutan. |
| L4 | Urutan: di tiap kelompok gym, menang(Mudah) - menang(Sedang) >= 8 poin dan menang(Sedang) - menang(Sulit) >= 8 poin. | Simulasi yang sama. |
| L5 | Mudah dekat lama: menang anak acuan lawan Mudah beda <= 3 poin dari jalur lama per kelompok gym. | Simulasi berpasangan, seed sama. |
| L6 | Keputusan saja (tanpa menyentuh acc dan ms): bila acc/ms lawan disamakan, Sedang mengalahkan Mudah >= 55 % dan Sulit mengalahkan Sedang >= 55 % dalam duel komputer lawan komputer (kursi bergantian, 1.500 seed). | Simulasi. Angka 55 bukan 65 karena keputusan kartu berpengaruh kecil menurut desain (K5 <= 8 poin per jenis kartu); target 65 dipakai pemilik sebagai contoh. Lantai 55 menjadi 65 hanya bila prototipe langkah 1 membuktikan 65 dapat dicapai. Bila di bawah 55, kekuatan tingkat datang hampir seluruhnya dari acc dan ms dan tulisan layar tetap jujur. |
| L7 | Anak yang akurat dan cepat (acc 0,95, 1,5-3,5 dtk) masih bisa menang: lawan Mudah >= 85 % (K13 lama), Sedang >= 70 %, Sulit >= 50 %. Anak tidak akurat dan lambat (0,4, 9-14 dtk) lawan Mudah <= 25 % (K13 lama). | Simulasi. |
| L8 | Tanpa mengintip (bagian 3.6): untuk 500 state tengah-duel per tingkat, mengganti isi tangan lawan, dek lawan, urutan dek sendiri, dan `st.rng` dengan isi acak lain berukuran sama TIDAK mengubah perintah yang dipilih (Sedang dan Sulit). Ditambah pemeriksaan statis: `games/gc-ai.js` tidak berisi `.hand` / `.deck` / `.rng` di luar `GCAI.view`. | Tes langsung. Merah dulu: sisipkan satu baris yang membaca `players[1-me].hand` di AI → tes harus gagal. |
| L9 | Waktu keputusan: p95 <= 50 ms dan maks <= 120 ms per perintah Sulit pada Chrome dengan `Emulation.setCPUThrottlingRate(6)` di 390x844; Sedang p95 <= 10 ms. Pengaman jam tidak pernah menyala di mesin acuan. | `chrome-devtools` throttle atau Puppeteer CDP, 300 keputusan dari duel nyata; cetak p50/p95/maks. |
| L10 | Deterministik: satu seed + satu urutan jawaban = hash akhir sama, tiga kali jalan, untuk tiap tingkat. Keputusan komputer tidak menggeser kocokan: `st.rng` sebelum dan sesudah `ai(...)` (Sedang, Sulit) sama. | `GCEngine.hash`. |
| L11 | Aman: 2.000 seed x tiga tingkat x semua gym: tidak ada perintah ilegal yang dikirim komputer (kecuali Jaring Tarik yang ditolak tanpa mengubah state), semua duel selesai, tangan <= 7, bintang 0-4, tak ada HP/LP negatif. | Memakai harness K6. |
| L12 | Pemilih (browser, ketukan nyata) di 390x844, 1000x657, 844x390: tiga target >= 48 x 48 px, teks tidak terpotong, tidak ada geser samping, 0 emoji, 0 galat halaman; mengetuk "Sulit" lalu keluar dan masuk lagi (anak yang sama) menampilkan "Sulit" terpilih; anak lain menampilkan "Sedang"; duel Sulit yang dimuat ulang tetap Sulit; layar Lawan Teman dan turnamen tidak punya pemilih dan tidak memanggil `GCAI`. | `tools/qa-prd99-difficulty.mjs`. |
| L13 | Efek lawan: untuk tiap tipe dan tiap tingkat `vfxTier`, serangan lawan menghasilkan rekaman `VFX.Poke.signature` dengan `kind`, `nodes`, dan `landMs` sama seperti serangan pemain; `from.y < to.y` (atas ke bawah) untuk lawan dan `from.y > to.y` untuk pemain; versi `miss` memunculkan minimal satu proyektil bergerak. | Browser: seam baru `GymCard._hit(ev)` memutar `hit` untuk peristiwa sintetis; rekam dengan pembungkus seperti probe di bagian 1.3. Merah dulu: pada kode sekarang tingkat `hit` lawan `landMs` 320 vs 1.100 untuk pukulan berat sama → harus gagal. |
| L14 | Pangsa efek besar: di simulasi, pangsa serangan lawan yang `big` atau `ko` berbeda <= 10 poin dari pangsa anak acuan. Fungsi `vfxTier` tidak membaca `ev.p` (statis). | Simulasi + grep. Sekarang: 15,4 % lawan vs 12,3 % anak (591 dari 4.811) tetapi dengan komposisi berbeda; dihitung ulang dengan `vfxTier`. |
| L15 | Gerak dikurangi: pada `prefers-reduced-motion` serangan lawan menghasilkan `fade` (0 node, <= 450 ms), sama dengan serangan pemain. | `test-poke-signatures.mjs` yang ada + `_hit`. |

## 6. Rencana, berurutan, tiap langkah ada bukti

1. Prototipe keputusan (skrip, belum masuk game): ukur L6 untuk aturan Sedang. Bukti: angka menang keputusan-saja.
   Berhenti bila tidak mencapai 55 % dan lapor ke pemilik (bagian 10).
2. `GCAI.view` + L8 (merah dulu) + L10. Bukti: tes tanpa-intip gagal pada AI yang mengintip, lulus pada yang asli.
3. Sedang lengkap + L1, L5, L11. Bukti: hash jalur lama sama, 2.000 seed bersih.
4. Sulit + L9 (ukur di throttle 6x, hitung `topK`) + L6. Kalibrasi acc/ms ke pita L3, L4, L7.
5. `vfxTier`, `hit()`, `_hit`, proyektil `miss` + L13-L15.
6. Pemilih, simpanan, label lanjutkan + L12, tangkapan layar 390x844, 1000x657, 844x390 dilihat sendiri.
7. Semua gate lama (L2), versi dan token cache dinaikkan, catatan di PRD-81 bagian 5.6 diperbarui (angka 60/70/74 %,
   bukan 68), baris di `docs/prd/README.md`.

## 7. Risiko

- Keputusan kartu berpengaruh kecil (tabel 1.2); tingkat bergantung pada acc dan ms. Bila pemain merasa "Sulit hanya
  menjawab lebih cepat", itu benar adanya; teks pemilih jujur. Mitigasi: L6 diukur lebih dulu (langkah 1).
- Sulit terlalu keras untuk anak 6 tahun yang memilihnya karena penasaran: pita Sulit 18-35 % mungkin membuat frustrasi.
  Mitigasi: Sedang jadi bawaan, label "Sulit" memberi tahu, dan pilihan bisa diganti kapan saja di layar versus tanpa denda.
- Keputusan tidak deterministik kalau ada jam di dalam pemilihan: ditutup oleh `topK` tetap dan L10.
- Biaya klon: bila Sulit lewat 50 ms di throttle 6x, `topK` dikurangi (parameter), bukan Sulit dilemahkan lewat jam.
- Gate K2 dan K13 menjaga tingkat lama; bila `diff` kosong ikut berubah, L1 menangkapnya. Bila Mudah menyimpang >3 poin, L5 menangkapnya.
- Perubahan `big` (4.1) membuat pemain juga melihat versi besar lebih sering; mungkin terasa berlebihan. `HEAVY` bisa dinaikkan;
  keputusan visual pemilik.
- Dua sesi sering mengerjakan repo yang sama (catatan memori paralel): setiap berkas baru memakai nama sendiri dan token cache
  dinaikkan hanya untuk berkas yang disentuh.

## 8. Batas jujur

- Angka bagian 1.2 dan 1.3 berasal dari 200 duel per kelompok dan satu probe browser (Surge, tipe listrik, satu penyerang
  tiap sisi); standar kesalahan sekitar 3-4 poin. Itu cukup untuk arah, bukan untuk pita final.
- Waktu (12,7 ms / 6,5 ms per duel, klon 0,25 ms) diukur di laptop pengembang dengan beban rata-rata sekitar 7. Pengali 4-6x
  untuk telepon adalah asumsi, bukan pengukuran perangkat nyata. Pengukuran throttle 6x di langkah 4 pun hanya pendekatan.
- Pita menang L3, delta acc 0,07 / 0,13, pengali waktu 0,90 / 0,80, `HEAVY` = 5, `topK` = 5-6 adalah rancangan awal.
- Anak acuan adalah model sederhana (peluang benar tetap, waktu acak), seperti catatan PRD-81 bagian 13; anak sungguhan
  belum diukur.
- "Jaring Tarik merugikan diri sendiri" dan "kartu bantuan menganggur" adalah dugaan dari kode dan hitungan, belum
  dibuktikan sebagai kesalahan.
- Pengukuran perilaku mencakup tiga tingkat gym sekaligus; pembagian per tingkat belum dibuat.
- Saya tidak menjalankan gate penuh (`SIM=400` lewat 8 menit dan dihentikan); angka K2 di atas dari skrip ukur terpisah,
  bukan dari gate. Gate penuh dijalankan di langkah 7.
- Hukum L13 menguji bahwa lawan dan pemain mendapat efek yang sama; ia tidak menilai apakah efeknya "keren" bagi pemilik.
  Itu tangkapan layar dan penilaian pemilik.

## 9. Cara mengulang pengukuran

Skrip ukur sementara (di luar repo): memuat `games/data/*.js` dan `games/gc-engine.js` dalam `vm`, mengambil
`PLAYER_PACKAGES` dan `TRAINERS` dari `gym-pokemon.html` seperti `tools/test-gym-card-engine.mjs`, memainkan anak acuan
(sisi 0) melawan `E.ai(st, level)` (sisi 1), dan menghitung peristiwa `attack` per sisi dan alasan `endTurn`. Probe browser:
Puppeteer, `GymCard._duel('surge','adv')`, `VFX.Poke.signature` dibungkus untuk mencatat `from`, `to`, `kind`, `nodes`,
`landMs`. Keduanya dipindahkan jadi `tools/test-gc-ai.mjs` dan `tools/qa-prd99-difficulty.mjs` di langkah 2 dan 6.

## 10. Keputusan untuk pemilik

1. Bawaan Sedang (usulan) atau Mudah (seperti sekarang)?
2. Penanda "tingkat tertinggi yang dimenangkan" di lencana gym (3.7): mau atau tidak? Tanpa hadiah tambahan.
3. Pita menang L3: setuju Mudah = tingkat sekarang (rata-rata 63 %), Sedang sekitar 48 %, Sulit sekitar 27 %?
   Atau pakai angka 70-90 / 45-65 / 20-40 yang disarankan (Mudah lebih mudah dari sekarang)?
4. Versi besar efek untuk pukulan berat (4.1) dan proyektil "meleset" (4.2): setuju untuk kedua sisi?
5. Bila langkah 1 menunjukkan keputusan saja tidak sampai 55 %: tetap lanjut dengan kekuatan dari acc/ms (tulisan layar
   jujur), atau tambah tuas lain (mis. lawan Sulit memulai dengan 1 bintang)? Yang kedua melanggar aturan adil PRD-81 dan
   tidak diusulkan.
