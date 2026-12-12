# PRD-81: Gym punya dua mode, Pertarungan Pokémon dan Duel Kartu

Pemilik, 2026-12-12:
> "ok saya suka dengan game type kartu pada garasi monster truck, sekarang pada game pertarungan gym itu kasih 2 mode
> yang saat ini pertarungan pokemon yang saat ini dan 1 lagi mode pertarungan kartu. pastikan seru dan kreatif. rancang
> detail PRD gameplay, mechanic, animasi semuanya dengan sangat super detail"

- **Game:** `games/gym-pokemon.html` (tile peta "13c", Gym Pokémon).
- **Acuan yang disukai pemilik:** Garasi Tempur (G29): `games/garasi-tempur.*`, `gt-engine.js`, `gt-card.js`,
  `gt-fx.js`, `gt-quiz.js`, `data/gt-cards.js`.
- **Status:** rancangan, belum ada kode. Menyetujui PRD ini = "ya" untuk semua butir [ANAK] yang tidak dicoret.
- **Rilis:** tiga rilis berurutan (81a, 81b, 81c). Aturan README berlaku: satu rilis = satu PRD-bagian, yang berikutnya
  baru dimulai setelah yang sekarang live.

---

## 1. Masalah dan tujuan

**Sekarang:**
- Gym punya 114 pemimpin gym dalam 14 grup wilayah, 10 paket tim pemain, dan satu cara bertarung. Anak memilih jurus,
  menjawab soal hitung, lalu jurus mengenai lawan.
- Pemilihan mode yang ada (`BattleModes.show`) berisi Petualangan, PvP, dan Turnamen. Ketiganya tetap pertarungan jurus
  yang sama.
- Setelah beberapa gym, setiap giliran terasa sama: pilih jurus, jawab, pukul. Tidak ada keputusan lain.

**Yang disukai pemilik dari Garasi Tempur:**
- kartu bisa dipegang dan dipilih;
- kartu bantuan dengan efek nyata (stun, perisai, lewati giliran);
- satu jagoan di arena;
- jawaban menentukan kekuatan pukulan;
- Life Point yang adil.

**Tujuan:**
1. Gym punya dua mode yang setara: **Pertarungan Pokémon** (yang sekarang, tidak diubah) dan **Duel Kartu** (baru).
2. Duel Kartu memakai mesin aturan Garasi Tempur yang sudah terbukti, bukan mesin baru dari nol (aturan pemilik:
   "pakai ulang engine yang ada").
3. Duel Kartu punya hal yang **tidak ada di Garasi Tempur**, supaya bukan salinan berganti kulit:
   - medan gym per tipe;
   - kartu andalan pemimpin gym;
   - kombo jawaban beruntun;
   - kartu Tebak Tipe;
   - buka paket kartu;
   - dek yang bisa disusun.
4. Tetap untuk anak 5-8 tahun:
   - satu keputusan besar per giliran;
   - tidak ada teks panjang;
   - setiap aksi yang sah menyala;
   - setiap aksi yang tidak sah punya alasan dalam bahasa Indonesia.

**Bukan tujuan:**
- Mengubah Pertarungan Pokémon. Kode, gate, dan simpanannya tidak disentuh, kecuali satu pintu masuk mode di layar
  pilih gym.
- Meniru permainan kartu komersial mana pun. Lihat bagian 13 (batas jujur).

---

## 2. Gambaran besar

```
Peta Dunia Emosi
  └─ tile "13c" Gym Pokémon
       └─ LAYAR PILIH MODE (baru, 81a)
            ├─ [Pertarungan Pokémon]  → alur lama persis: pilih gym → BattleModes (Petualangan/PvP/Turnamen) → ...
            └─ [Duel Kartu]           → pilih gym (lencana kartu) → layar VS + kartu andalan → meja duel
                                          → menang: paket kartu (81b) → Buku Kartu (81b)
                                          → 2 Pemain di satu tablet (81c)
```

| Rilis | Isi | Ukuran |
|---|---|---|
| **81a** | Layar pilih mode, mesin `gc-engine.js` (turunan `gt-engine.js`), kartu jagoan dari roster gym, 10 kartu bantuan, medan gym, kartu andalan, kombo, meja duel lengkap dengan animasi, lawan komputer, lencana kartu, simpan dan lanjut. | L |
| **81b** | Paket kartu setelah menang (animasi buka paket), Buku Kartu, susun dek (6 jagoan + 14 bantuan), kartu langka berkilau. | M |
| **81c** | 2 Pemain di satu tablet (berhadapan), Turnamen Kartu 4 gym berturut-turut. | M |

---

## 3. Layar pilih mode (81a) [ANAK]

**Kapan muncul:**
- Setiap kali Gym dibuka dari peta.
- Pilihan terakhir diingat per anak (`avatarScopedSet('gym-mode')`) dan kartunya sudah tersorot.
- Anak tetap harus mengetuk satu kali. Tidak ada lompat otomatis, supaya mode kartu tidak tersembunyi.

**Isi (potret 390x844):**
```
┌──────────────────────────────┐
│ [<]        Gym               │  bar atas: tombol kembali 48 px
│                              │
│ ┌──────────────────────────┐ │
│ │  (3 sprite tim pemain     │ │  kartu mode 1: latar arena stadion,
│ │   berdiri, idle)          │ │  3 sprite paket tim aktif
│ │  Pertarungan Pokémon      │ │
│ │  Pilih jurus, jawab soal  │ │  satu baris penjelas
│ │  Lencana 12 / 114         │ │  progres mode ini
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │  (kipas 3 kartu miring,   │ │  kartu mode 2: 3 kartu jagoan dalam kipas,
│ │   kartu tengah berkilau)  │ │  kilau foil menyapu tiap 4 detik
│ │  Duel Kartu    [BARU]     │ │  pita BARU sampai duel pertama selesai
│ │  Pasang kartu, atur siasat│ │
│ │  Lencana kartu 0 / 114    │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```
- **Lanskap 844x390:** dua kartu berdampingan, masing-masing 50% lebar dikurangi jarak 16 px.
- **1280x800:** dua kartu berdampingan dengan lebar maksimum 520 px, di tengah.
- Setiap kartu mode adalah satu tombol (`<button>`), tinggi minimal 160 px. Teks minimal 16 px, judul 24 px Nunito 900.

**Animasi:**
| Saat | Gerak | Durasi, kurva |
|---|---|---|
| Masuk | Dua kartu naik 24 px dan opacity 0 ke 1, kartu kedua tertunda 80 ms | 360 ms, ease-out-quart |
| Idle kartu Duel | Kipas 3 kartu bernapas: rotasi kartu kiri dan kanan ±1,5 deg | 3,2 s loop, ease-in-out-sine |
| Idle kartu Duel | Kilau foil (lapisan gradien) menyapu kiri ke kanan | 900 ms tiap 4 s |
| Ketuk | Kartu turun ke `scale(.97)` dalam 1 frame, lalu dilepas | 90 ms masuk, 160 ms keluar |
| Pilih | Kartu terpilih melebar ke layar penuh (FLIP), yang lain memudar | 420 ms, ease-out-quint |
| Reduced motion | Semua gerak di atas diganti pudar 150 ms | |

Tanpa pantulan dan tanpa elastis (DESIGN.md, bagian Gerak). Tanpa hover lift.

**Pintu masuk teknis:**
- Layar ini dibuat sebelum `startBattle` dibungkus `BattleModes` (baris 648-690 `gym-pokemon.html`).
- Pertarungan Pokémon memanggil alur lama tanpa perubahan.
- Duel Kartu memuat `gym-card.js` secara malas (lazy). Pemain yang tidak membuka Duel Kartu tidak mengunduh berkasnya.

---

## 4. Kartu

### 4.1 Kartu Jagoan

Dibangun dari data yang sudah ada, tanpa data tangan baru:
- pemain: `PLAYER_PACKAGES[*].team`;
- lawan: `TRAINERS[*].team`.

| Kolom kartu | Sumber | Aturan |
|---|---|---|
| Nama | `name` | Apa adanya |
| Gambar | `slug` lewat `poke-sprite-loader.js` | Sprite yang sama dengan Pertarungan Pokémon; gagal muat → siluet bertipe (kontrak `pixiSprite` tidak berlaku di DOM, jadi ada fallback DOM sendiri) |
| Tipe | `type` | Ikon tipe dari `typeIconOrWord` + nama tipe dalam bahasa Indonesia, tidak pernah warna saja |
| HP kartu | `hp` | `round(hp / 10)`, jadi 7-13 |
| Tingkat | paket `tier` | base = 1 bintang, final = 2 bintang, mega = 3 bintang. Lawan: dari urutan gym (bagian 8) |
| Jurus 1 | jurus pertama yang tipenya sama dengan jagoan, kalau tidak ada jurus pertama | biaya 1 Bintang Tenaga, kerusakan `2 + tingkat` |
| Jurus 2 | jurus terkuat berikutnya yang berbeda dari Jurus 1 | biaya 2 Bintang (3 untuk mega), kerusakan `4 + 2 × tingkat` |
| Nama jurus | `move-id-translations.js` | Bahasa Indonesia bila ada terjemahan |
| Kuat lawan | `getWeaknesses` dibalik dari `poke-type-chart.js` | Ditulis: "Kuat lawan Api" |

Semua angka di atas dimulai dari nilai ini, lalu **ditetapkan oleh simulasi** (hukum K2). Angka akhir ditulis kembali
ke PRD ini.

**Anatomi kartu** (digambar dengan kode seperti `gt-card.js`, ukuran dalam em; rasio 5:7):
```
┌───────────────────────────┐
│ [ikon tipe] NAMA     HP 11 │  kepala: warna tipe + pola tipe (garis, titik, gelombang)
│ ┌───────────────────────┐ │
│ │ L0 langit/medan  (0,3)│ │  jendela 3 lapis parallax (sama dengan GTCard)
│ │ L1 SPRITE        (1,0)│ │  sprite keluar bingkai saat menyerang
│ │ L2 kilau         (-0,6)│ │
│ └───────────────────────┘ │
│ (B) Sambaran Petir      3 │  jurus 1: titik bintang = biaya, angka = kerusakan
│ (BB) Petir Besar        6 │  jurus 2
│ Kuat lawan Air   * *      │  kaki: aturan tipe + bintang tingkat
└───────────────────────────┘
```
- **Bingkai:** milik Dunia Emosi (sudut 16 px, palet tipe, pola tipe). Bukan bingkai, simbol, atau tata letak kartu
  komersial mana pun.
- **Teks:** kartu di tangan memakai minimal 14 px; kartu kecil (tangan lawan, dek) hanya punggung kartu.
- **Punggung kartu:** logo Dunia Emosi + pola lencana gym. Tanpa emoji.

### 4.2 Kartu Bantuan (10 jenis)

Delapan efek pertama sudah diuji di `gt-engine.js`. Duel Kartu hanya mengganti nama, gambar, dan teks; logikanya
dipakai ulang lewat `effect`. Dua kartu terakhir baru.

| id | Nama | Efek (`effect`, nilai) | Satu baris di kartu | Gambar |
|---|---|---|---|---|
| `gc-ramuan` | Ramuan | heal 3 | Pulihkan 3 HP jagoanmu | botol |
| `gc-perisai` | Perisai Cahaya | shield 2 | Tahan 2 kerusakan berikutnya | perisai |
| `gc-semangat` | Semangat | boost 2 | Giliran ini jurus +2 | kepalan |
| `gc-ngantuk` | Lagu Ngantuk | skip 1 | Lawan lewat 1 giliran | not musik |
| `gc-pusing` | Pusing | stun 1 | Jagoan lawan tak bisa menyerang giliran depan | bintang berputar |
| `gc-lemas` | Serbuk Lemas | down 2 | Jurus lawan berikutnya -2 | serbuk |
| `gc-tukar` | Ayo Ganti | swapIn | Ganti jagoan dari tangan, gratis | panah putar |
| `gc-bintang` | Bintang Ekstra | star +1 | Bintang Tenaga +1 | bintang |
| `gc-cuaca` | **Ubah Cuaca** (baru) | weather 3 | Ganti medan selama 3 giliran | awan + matahari |
| `gc-tebak` | **Tebak Tipe** (baru) | typeQuiz | Jawab soal tipe: benar = jurus berikutnya +3 | tanda tanya |

**Kartu baru:**
- **Ubah Cuaca.**
  - Anak memilih satu dari tiga cuaca: Cerah, Hujan, atau Badai Pasir. Setiap cuaca digambar dengan `weather-fx.js`
    yang sudah ada.
  - Cuaca menimpa medan gym selama 3 giliran pemilik kartu, lalu medan gym kembali.
- **Tebak Tipe.**
  - Muncul soal bergambar: "Mana yang menang lawan Api?" dengan tiga pilihan ikon tipe besar.
  - Soal dibuat dari `poke-type-chart.js`: hanya pasangan dengan pengali ≥ 2, supaya selalu ada satu jawaban benar.
  - Benar: jurus berikutnya +3. Salah: tidak ada hukuman, dan jawaban yang benar ditunjukkan dengan ramah.
  - Ini satu-satunya soal bukan hitungan. Kartu ini mengajarkan tipe, yang dalam mode jurus hanya terlihat sebagai
    angka.

### 4.3 Kartu Andalan pemimpin gym [ANAK]

- **Satu kartu per tipe utama gym** (18 tipe = 18 kartu), bukan per pemimpin. Jadi 114 pemimpin cukup dengan 18 kartu.
  Tipe utama = tipe yang paling banyak di `trainer.team`.
- **Kapan dimainkan:** komputer memainkannya **sekali per duel**, saat LP-nya pertama kali di bawah 50%.
- **Pemberitahuan:** layar VS menunjukkan kartu itu lebih dulu ("Awas! Kartu andalan Misty: Ombak Besar"), jadi
  anak tahu apa yang akan datang. Ini peringatan, bukan kejutan curang.
- **Kekuatan:** efeknya setara satu atau dua kartu bantuan, tidak lebih.

| Tipe | Kartu | Efek |
|---|---|---|
| Air | Ombak Besar | Bintang Tenaga jagoanmu -1 (minimal 0) |
| Api | Kobaran | Jurus lawan berikutnya +3 |
| Rumput | Akar Kuat | Jagoan lawan pulih 4 |
| Listrik | Sengatan | Jagoanmu pusing 1 giliran (kebal pusing berlaku) |
| Batu | Benteng Batu | Perisai 3 |
| Tanah | Gempa | Satu kartu bantuan acak di tanganmu dibuang |
| Psikis | Tebak Pikiran | Lawan melihat 1 kartu di tanganmu dan membuangnya bila itu Ramuan |
| Hantu | Menghilang | Jurusmu berikutnya meleset (0) kecuali jawabanmu benar |
| Es | Beku | Jagoanmu lewat 1 giliran |
| Naga | Raungan Naga | Lawan +2 kerusakan selama 2 giliran |
| Racun | Kabut Racun | Jagoanmu kehilangan 1 HP di awal 3 giliranmu |
| Serangga | Jaring | Kamu tak bisa memakai Ayo Ganti selama 2 giliran |
| Terbang | Angin Kencang | Jagoanmu ditukar acak dengan kartu jagoan di tanganmu |
| Petarung | Kuda-Kuda | Serangan lawan berikutnya tak bisa kurang dari 4 |
| Baja | Lapisan Baja | Jurusmu -2 selama 2 giliran |
| Peri | Kilau Peri | Lawan pulih 3 dan buang 1 status buruknya |
| Gelap | Curi Kartu | Ambil 1 kartu bantuan acak dari tanganmu |
| Normal | Teriakan | Lawan +1 Bintang Tenaga |

Semua efek dibatasi hukum K5: tidak ada kartu andalan yang membalik duel sendirian.

### 4.4 Dek

- **Dek = 20 kartu: 6 jagoan + 14 bantuan.** Bentuk ini sama dengan Garasi Tempur, karena pemain sudah mengenalnya.
- **81a, dek otomatis:**
  - 6 jagoan pemain = tim paket aktif (`g13c_lastPackage`).
  - Lawan = `trainer.team`, maksimal 6.
  - 14 kartu bantuan dari salah satu dari 4 campuran (lihat `MIX` di `gt-cards.js`). Campuran dipilih menurut tipe
    utama.
  - Ubah Cuaca dan Tebak Tipe masuk ke setiap campuran, masing-masing 1 lembar.
- **81b, dek susunan anak:** lihat bagian 9.

---

## 5. Aturan permainan

Semua aturan dan angka tinggal di satu tempat, `games/gc-engine.js`, dengan API yang sama dengan `GTEngine`:
`create / apply / legal / ai / preview / hash`. Antarmuka hanya membaca keadaan dan memutar ulang event.

### 5.1 Mesin: turunan, bukan salinan

`gt-engine.js` dibuat bisa dipakai dua game:
- **Kartu disuntikkan.** `GTEngine.create({ cards })` menerima pustaka kartu. Default tetap `GTCards`, jadi Garasi
  Tempur tidak berubah.
- **Aturan tambahan lewat kait (hook).** `gc-engine.js` membungkus mesin dengan kait yang terdaftar:
  `onAttackMods`, `onTurnStart`, `onSupport`, `onLowLp`.
- **Bukti Garasi Tempur utuh:** `hash` keadaan untuk 2.000 seed lama harus sama persis sebelum dan sesudah refactor
  (hukum K1).

Bila refactor terbukti terlalu berisiko, `gc-engine.js` boleh menyalin fungsi murni yang perlu. Fungsi salinan itu
harus diuji dengan tes yang sama dengan aslinya, dan alasannya dicatat di bagian Hasil.

### 5.2 Persiapan duel

1. **Undian giliran:** koin lencana gym berputar di tengah meja (bagian 7.2). Anak selalu jalan pertama di 3 gym
   pertama tiap wilayah. Setelah itu undian sungguhan dari seed.
2. **Kocok dan bagi:** masing-masing pihak mendapat 5 kartu. Tangan awal **selalu** punya kartu jagoan (aturan mulligan
   `gt-engine.js`).
3. **Jagoan pertama:** jagoan pertama di tangan otomatis turun ke arena. Di 81a anak tidak memilih, supaya duel cepat
   mulai.
4. **LP awal:** 30 per pihak (titik awal, ditetapkan simulasi K2).
5. **Bintang Tenaga:** pihak pertama mulai dengan 1 bintang.

### 5.3 Satu giliran

Pita tiga langkah di atas tangan, persis seperti Garasi Tempur:
**1 Pasang kartu → 2 Serang (jawab soal) → 3 Selesai.** Langkah berikutnya yang sah selalu menyala.

**Awal giliran (otomatis, berurutan):**
1. Ambil 1 kartu. Kalau tangan sudah 7 kartu, langkah ini dilewati; tidak ada buang paksa.
2. Bintang Tenaga +1, maksimal 4.
3. Efek medan dan status awal giliran berjalan, misalnya Kabut Racun.
4. Kalau terkena Lagu Ngantuk, giliran ini habis dan pihak itu kebal ngantuk di giliran berikutnya.

**Langkah 1: Pasang kartu.**
- Maksimal 2 kartu bantuan per giliran (`SUPPORT_PER_TURN`).
- Kartu jagoan dari tangan bisa menggantikan jagoan di arena. Satu kali per giliran, dan biayanya 1 Bintang (kecuali
  dengan Ayo Ganti).
- Jagoan yang diganti menyimpan lukanya (aturan `wounds` Garasi Tempur), jadi mengganti bukan cara curang untuk sembuh.

**Langkah 2: Serang.**
- Ketuk satu jurus di kartu jagoan. Jurus yang Bintangnya kurang tampil abu-abu dengan alasan:
  "Butuh 2 bintang, kamu punya 1".
- Soal hitung muncul. Pembuatnya `makeMathQuestion` yang sama dengan Pertarungan Pokémon, dengan pemetaan lencana ke
  level yang sama, tetapi memakai **lencana kartu**.
- **Jawaban menentukan pukulan:**
  - Benar: kekuatan penuh + 2.
  - Salah: 25% kekuatan (dibulatkan ke bawah) sebagai "pukulan lemah", lalu jawaban yang benar ditunjukkan dengan
    ramah. Tidak pernah tertulis "SALAH".
- Serangan mengakhiri giliran.

**Langkah 3: Selesai.** Anak boleh selesai tanpa menyerang, misalnya saat menunggu Bintang untuk Jurus 2.

### 5.4 Rumus kerusakan (satu-satunya)

```
kuat   = jurus.dmg
       + tipe        (+2 bila pengali tipe ≥ 2, "SUPER!")
       - lemah       (-1 bila pengali ≤ 0,5; -2 bila pengali 0, tetapi total minimal 1)
       + medan       (aturan medan untuk tipe jagoan, bagian 5.6)
       + semangat    (kartu Semangat, Tebak Tipe benar)
       + kombo       (+4 pada Jurus Pamungkas, bagian 5.5)
       - lemas       (Serbuk Lemas)
total  = max(1, kuat)
benar  → total + 2
salah  → floor((total - kombo) × 0,25)       ; kombo tidak terpakai saat salah, sama seperti Nitro
perisai menyerap lebih dulu, lalu HP jagoan dan LP pemilik berkurang sebanyak sisa kerusakan (termasuk kelebihannya)
```
- Pengali tipe memakai `calcTypeMult` dari `poke-type-chart.js`, sumber yang sama dengan mode jurus. Jadi "super
  efektif" sama artinya di kedua mode.
- Pratinjau di kartu (`preview`) menunjukkan angka total sebelum anak mengetuk, termasuk tanda SUPER atau lemah.

### 5.5 Kombo [ANAK]

- **Pengisian:** tiga lampu kecil di samping LP. Setiap jawaban **benar** menyalakan satu lampu, dan jawaban salah
  mematikan semua lampu.
- **Jurus Pamungkas:** saat tiga lampu menyala, jurus berikutnya menjadi Jurus Pamungkas (+4 kerusakan, animasi
  sinematik di bagian 7.6). Setelah dipakai, lampu kembali 0.
- **Bedanya dengan Nitro Garasi Tempur:** Nitro terisi oleh medan dan kartu. Kombo hanya terisi oleh jawaban benar
  **beruntun**, jadi hadiahnya untuk ketelitian, bukan keberuntungan.
- **Pengaman:** kombo tidak pernah mengurangi kerusakan, dan kartu bantuan tidak bisa mengisinya.

### 5.6 Medan gym [ANAK]

- Setiap gym punya medan dari tipe utamanya. Medan tampil sebagai ikon + satu kalimat di bawah LP lawan dan di
  layar VS.
- Latar meja memakai `bg` gym yang sudah ada (`water_m.webp`, `forest_m.webp`, ...) ditambah lapisan `weather-fx.js`.

| Medan (tipe gym) | Aturan |
|---|---|
| Air, Es | Air dan Es +1; Api -1 |
| Api | Api +1; Rumput dan Es -1 |
| Rumput, Serangga | Rumput dan Serangga +1; Ramuan pulih +1 |
| Listrik | Listrik +1; jawaban benar mengisi 1 Bintang tambahan sekali per giliran |
| Batu, Tanah, Baja, Petarung | Batu/Tanah/Baja/Petarung +1; Perisai menyerap +1 |
| Psikis, Hantu, Peri, Gelap | Tipe gym +1; kartu Tebak Tipe memberi +4, bukan +3 |
| Naga, Terbang, Normal, Racun | Tipe gym +1 |

Cuaca dari kartu Ubah Cuaca menimpa medan selama 3 giliran:
- **Cerah:** Api +1, Air -1.
- **Hujan:** Air +1, Api -1.
- **Badai Pasir:** Batu/Tanah/Baja +1, dan jagoan lain kehilangan 1 HP di awal giliran pemiliknya.

### 5.7 Menang dan seri

- **Menang:** LP lawan 0, atau lawan tidak punya jagoan lagi di dek, tangan, maupun arena.
- **Batas giliran:** 30 giliran per pihak. Kalau tercapai, LP terbanyak menang; kalau LP sama, HP jagoan di arena yang
  menentukan; kalau masih sama, hasilnya seri.
- **Jagoan pingsan (HP 0):** kartu ke tumpukan buang, pihak yang memukul mengambil 1 kartu hadiah (kalau tangan belum
  hampir penuh), dan jagoan berikutnya otomatis naik.

### 5.8 Lawan komputer

Tiga tingkat, turunan `GTEngine.ai`:

| Tingkat | Siapa | Akurasi jawaban komputer | Kartu bantuan |
|---|---|---|---|
| Pemula | gym 1-3 tiap wilayah, grup `anime` | 60% | 60% peluang memakai kartu yang masuk akal |
| Penantang | gym 4+ tiap wilayah | 75% | selalu memakai yang masuk akal |
| Juara | Elite Four, `rivals`, `rockets`, gym terakhir tiap wilayah | 85% | + menyimpan Perisai untuk Jurus 2 lawan, memakai Ayo Ganti untuk keuntungan tipe |

- **Jawaban komputer** diundi dari seed, jadi duel bisa diputar ulang dalam tes.
- **Peragaan:** komputer menampilkan soalnya di gelembung kecil ("Misty menjawab...") selama 900 ms, supaya anak
  melihat bahwa lawan juga harus menjawab.

---

## 6. Meja duel: tata letak

Satu meja, tiga susunan. Sasaran: semua aksi bisa dicapai tanpa menggulir, dan tangan tidak pernah menutupi arena.

**Potret 390x844:**
```
┌──────────────────────────────┐
│ [<] Misty  LP 30 ███████  ooo│  bar lawan: avatar, LP angka besar + bar, 3 lampu kombo, 5 punggung kartu kecil
│ (medan) Air +1, Api -1       │  satu baris medan
│ ┌──────────────────────────┐ │
│ │      [kartu lawan]       │ │  arena atas: kartu jagoan lawan (~150 px lebar), status di sudut
│ │                          │ │
│ │   (koin/kombo/efek di     │ │  ruang tengah: soal, angka kerusakan, efek
│ │    tengah meja)          │ │
│ │      [kartu kamu]        │ │  arena bawah: jagoan kamu (~170 px), jurus bisa diketuk
│ └──────────────────────────┘ │
│ 1 Pasang  >  2 Serang  >  3  │  pita langkah 48 px
│ ┌──┐┌──┐┌──┐┌──┐┌──┐        │  tangan: kipas kartu 5-7, kartu ~84x118 px, geser horizontal bila > 5
│ └──┘└──┘└──┘└──┘└──┘ [Selesai]│
│ Kamu  LP 30 ███████  ooo  BBB│  bar kamu: LP, lampu kombo, Bintang Tenaga (4 slot)
└──────────────────────────────┘
```

**Lanskap 844x390:**
```
┌──────────────────────────────────────────────────────────┐
│[<] Kamu LP 30 ooo BBB │   arena: kartu kamu  VS  kartu lawan   │ Misty LP 30 ooo │
│ tangan vertikal       │   (soal muncul di tengah, di atas     │ medan           │
│ (kipas 5-7, geser)    │    kedua kartu)                       │ punggung kartu  │
│ [Selesai]             │   pita langkah di bawah arena         │                 │
└──────────────────────────────────────────────────────────┘
```
Kolom kiri 260 px, kolom kanan 180 px, dan arena mengisi sisanya.

**1280x800 dan 800x1280:** susunan potret atau lanskap sesuai orientasi, dengan kartu lebih besar (`font-size` kartu
naik), lebar meja maksimal 1100 px di tengah.

**Hukum tata letak (gate K7):**
- Semua tombol dan kartu di tangan ≥ 48 px pada sisi pendeknya.
- Tidak ada geser halaman ke samping.
- Kartu jagoan kamu, jurusnya, dan tombol Selesai berada di dalam layar pada 320x568, 390x844, 844x390, 800x1280,
  dan 1280x800.
- Soal dan empat jawabannya tidak menutupi angka LP.

**Interaksi tangan:**
- **Ketuk kartu:** kartu naik dan membesar ke pratinjau (kartu 1,6x di tengah), dengan tombol besar "Pakai" atau
  "Turunkan ke arena", dan "Batal".
- **Seret kartu ke arena:** cara cepat untuk anak yang sudah paham. Lepas di luar zona = kartu kembali ke tangan.
- **Tekan lama 600 ms:** teks efek dibacakan lewat `speak.js` bila suara menyala.
- **Kartu tidak sah:** tampil abu-abu dengan ikon gembok kecil. Saat diketuk, kartu bergoyang ±4 px (2 kali, 180 ms)
  dan pelatih menulis alasannya, misalnya: "Sudah 2 kartu bantuan giliran ini. Ayo serang!".
- **Ketukan ganda:** setiap perintah ke mesin membawa `id` unik, jadi ketukan ganda dihitung satu aksi (aturan
  `gt-engine.js`).

**Pelatih (coach line):** satu baris di atas pita langkah yang selalu menyebut langkah berguna berikutnya, dan membuat
hanya benda itu yang menyala. Contoh:
- "Turunkan Ramuan, jagoanmu tinggal 3 HP."
- "Ketuk Petir Besar. Air kalah sama Listrik!"
- "Bintangmu kurang untuk Petir Besar. Pakai Sambaran Petir dulu."

Duel pertama punya pengantar 3 kartu, seperti Garasi Tempur:
1. "Ini jagoanmu. Ketuk jurus untuk menyerang."
2. "Jawab soalnya. Benar = pukulan penuh."
3. "Kartu bantuan bikin kuat. Coba satu!"

---

## 7. Animasi: setiap event mesin

Prinsip:
- Gerak hanya `transform` dan `opacity`.
- Kurva ease-out-quart atau ease-out-quint. Tanpa pantulan dan tanpa elastis.
- Umpan balik ketukan dalam satu frame.
- Fungsi efek dipakai ulang dari `gt-fx.js`: `trail`, `lines`, `impact`, `punch`, `recoil`, `cardFlash`, `dust`,
  `slowmo`, `confetti`, `floatText`, `shake`. Panggilan `floatText` di mode ini **tanpa** opsi bounce.
- Sprite memakai `battle-sprite-engine.js` dan efek jurus dari `vfx-poke.js` (sudah ada per tipe).
- Setiap animasi memutar ulang satu event dari mesin. Antarmuka tidak menghitung angka.
- **Reduced motion:** semua gerak diganti pudar 150 ms atau dilewati. Angka kerusakan dan perubahan LP tetap tampil.
- **Anggaran:** maksimal 24 elemen efek hidup sekaligus (`fstat.peak` dari `gt-fx.js`).

### 7.1 Tabel event

| Event mesin | Animasi | Durasi | Suara (`sfx-engine`) |
|---|---|---|---|
| `deal` | Kartu terbang dari dek ke tangan satu per satu: jalur lengkung, rotasi -8 ke 0 deg, tertunda 70 ms per kartu | 380 ms tiap kartu | kertas lembut |
| `mulligan` | Kartu terakhir berbalik, kembali ke dek, satu kartu jagoan datang; pelatih: "Tukar supaya ada jagoan" | 600 ms | kocok |
| `turnStart` | Pita nama giliran meluncur dari samping ("Giliranmu!" / "Giliran Misty"), meja sedikit miring 1 deg ke arah pemain aktif | 500 ms masuk, tahan 600 ms | gong kecil |
| `draw` | Satu kartu dari dek ke tangan, tangan merapat (FLIP) | 360 ms | kertas |
| `autoStar` | Satu slot Bintang menyala dari bawah ke atas, percikan 6 titik | 300 ms | ting |
| `playSupport` | Kartu naik dari tangan ke tengah meja dan membesar 1,4x, terbalik ke muka, cahaya warna efek, lalu menyusut ke ikon status di jagoan target | 700 ms | sesuai efek |
| `heal` | Angka hijau "+3" naik 40 px dan pudar; bar HP terisi dari kiri; daun/cahaya hijau naik dari kaki jagoan | 600 ms | denting naik |
| `shield` | Kubah heksagon tipis muncul di depan kartu (skala 0,8 ke 1, opacity 0 ke 0,7), tetap sebagai lencana "Perisai 2" | 450 ms | dengung |
| `stun` (Pusing) | 3 bintang kecil berputar di atas kartu lawan selama status aktif (loop 1,2 s), kartu miring 3 deg | loop | dengung turun |
| `skip` (Ngantuk) | Not musik melayang ke kartu lawan, kartu meredup 30%, "Zzz" sebagai **gambar** (bukan emoji) | 800 ms | nada lagu 3 not |
| `down` (Lemas) | Serbuk ungu jatuh ke kartu lawan, lencana "-2" | 600 ms | desis |
| `boost` (Semangat) | Kartu jagoan menyala kuning di tepi, angka jurus berkedip ke nilai baru | 500 ms | tiupan naik |
| `swapIn` | Jagoan lama meluncur keluar ke samping (x -120%), yang baru masuk dari tangan dengan rotasi kecil | 520 ms | wus |
| `weather` | Lapisan `weather-fx.js` berganti (hujan/cerah/badai pasir), ikon medan berputar setengah lingkaran ke ikon cuaca, hitungan "3" muncul | 900 ms | sesuai cuaca |
| `typeQuiz` | Tiga ikon tipe besar turun ke tengah; benar: ikon benar membesar dan berkilau, kartu jagoan dapat lencana "+3"; salah: ikon benar ditandai lingkaran hijau, pelatih menjelaskan satu kalimat | 700 ms | sesuai hasil |
| `attack` (benar) | Lihat 7.3 | 1,4-1,8 s | jurus per tipe |
| `attack` (lemah) | Lihat 7.4 | 0,9 s | pukulan pelan |
| `absorbed` | Kubah perisai retak, pecahan berhamburan, angka "diserap 2" abu-abu | 400 ms | kaca |
| `ko` | Lihat 7.5 | 1,6 s | jatuh + gong |
| `koReward` | Satu kartu terbang dari dek pihak pemukul ke tangannya dengan jejak emas | 500 ms | ting |
| `combo` (lampu) | Lampu kombo menyala dengan cincin yang meluas sekali | 300 ms | nada naik per lampu (do, mi, sol) |
| `finisher` | Lihat 7.6 | 2,4 s | sinematik |
| `signature` | Lihat 7.7 | 2,0 s | tema lawan |
| `statusEnd` | Lencana status mengecil dan pudar | 250 ms | |
| `win` / `lose` / `draw` | Lihat 7.8 | | |

### 7.2 Undian giliran

1. Koin lencana gym jatuh ke tengah
   meja dan berputar di sumbu Y, 6 putaran yang melambat. Durasi 1,4 s, ease-out-quint.
   - Gambar koin adalah lencana SVG per tipe yang digambar baru (18 buah). Lencana di `TRAINERS[*].badge` berupa
     emoji, dan `dunia-icons.js` belum punya gambar lencana, jadi keduanya tidak dipakai.
2. Koin berhenti: muka kamu (avatar anak) atau muka lawan (sprite pemimpin gym).
3. Teks "Kamu duluan!" atau "Misty duluan!" muncul.
4. Reduced motion: koin langsung tampil di sisi hasilnya.

### 7.3 Serangan dengan jawaban benar (urutan, total ~1,6 s)

| t (ms) | Yang terjadi |
|---|---|
| 0 | Anak mengetuk jurus: jurus menyala, kartu jagoan naik 12 px |
| 0-300 | Soal muncul di tengah meja (gaya `BattleArena` yang sama dengan mode jurus): kartu sedikit gelap, aura warna tipe di belakang kartu penyerang |
| jawab | Pil jawaban benar mendapat cincin hijau dan tanda centang (gambar) |
| +0-250 | Sprite **keluar dari bingkai kartu** (lapisan L1 membesar 1,3x dan naik di atas bingkai): ciri khas Duel Kartu |
| +250-550 | Sprite menerjang ke kartu lawan (`trail` warna tipe), kartu penyerang condong 6 deg |
| +550 | Efek jurus per tipe dari `vfx-poke.js` di kartu lawan; `impact` + `punch` (kamera mendekat 1,15x, 280 ms) |
| +550-900 | Kartu lawan `recoil` (mundur 14 px, miring -4 deg), kilat putih 60 ms, getar meja 4 px |
| +600 | Angka kerusakan oranye besar keluar dari kartu lawan dan naik 48 px; bila SUPER, label "SUPER!" kuning di atasnya, 1,2x lebih besar |
| +700-1100 | Bar HP kartu lawan turun dengan "bayangan merah" yang menyusul 300 ms kemudian; angka LP lawan menghitung mundur |
| +900-1300 | Sprite kembali ke dalam bingkai, kartu ke posisi |
| +1300 | Lampu kombo menyala bila ini jawaban benar ke-1/2/3 |

### 7.4 Pukulan lemah (jawaban salah)

1. Pil jawaban anak bergetar pelan (tanpa merah menyala). Pil yang benar dilingkari hijau, dan pelatih membacakan:
   "Jawabannya 8. Hampir!".
2. Sprite tidak keluar bingkai. Kartu penyerang hanya mendorong 20 px ke depan, lalu ada `dust` kecil di kartu lawan.
3. Angka kecil abu-abu ("1" atau "0" dengan tulisan "lemah") naik 24 px.
4. Lampu kombo yang menyala padam satu per satu, kanan ke kiri, 80 ms per lampu.
5. Total 0,9 s. Pendek dengan sengaja: salah tidak boleh terasa seperti hukuman panjang.

### 7.5 Jagoan pingsan

1. Kartu lawan berkedip putih 2 kali, 120 ms.
2. Kartu berubah abu-abu (filter grayscale lewat opacity lapisan abu, bukan `filter` animasi), lalu jatuh berputar ke
   tumpukan buang: jalur lengkung, rotasi 0 ke 25 deg, skala 1 ke 0,6. Durasi 700 ms.
3. Lencana "Pingsan!" sebentar di tempat kartu tadi.
4. Kartu hadiah terbang ke tangan pemukul (`koReward`).
5. Jagoan berikutnya masuk dari dek atau tangan: berputar dari punggung ke muka (`rotateY` 180 ke 0), 500 ms.
6. Lawan komputer berkata satu kalimat ("Ayo, Starmie!").

### 7.6 Jurus Pamungkas (kombo 3)

| t (ms) | Yang terjadi |
|---|---|
| 0 | Tiga lampu kombo terbang ke kartu jagoan dan menyatu di sana |
| 0-400 | Layar meredup 40%; garis kecepatan (`lines`) dari tepi ke kartu; `slowmo` 0,5x |
| 400-900 | Kartu jagoan membesar ke tengah layar (1,8x), berputar setengah di sumbu Y; di balik kartu muncul pita nama jurus besar "PAMUNGKAS: Petir Besar" |
| 900-1400 | Sprite keluar bingkai penuh, menerjang dengan efek jurus tipe 2x lebih besar, kamera `punch` 1,3x |
| 1400 | Angka kerusakan sangat besar (1,6x) dengan "+4 PAMUNGKAS" kecil di bawahnya |
| 1400-2400 | Kartu kembali, cahaya meredup, permainan lanjut |

Reduced motion: hanya kartu menyala 300 ms dan angka besar.

### 7.7 Kartu andalan pemimpin gym

1. Layar meredup.
2. Kartu andalan (bingkai emas, latar warna tipe gym) muncul dari sisi lawan dengan rotasi 0 ke 360 deg di sumbu Y,
   900 ms.
3. Kartu berhenti di tengah 1,5x. Nama kartu besar dan efek satu baris dibacakan.
4. Kartu meledak menjadi partikel warna tipe yang menuju targetnya. Efeknya mengikuti tabel 7.1 sesuai jenisnya.
5. Pelatih menenangkan: "Tenang, kamu masih bisa menang. Coba Ramuan."

### 7.8 Akhir duel

- **Menang:**
  - Kartu pemimpin gym berbalik ke punggung.
  - Lencana kartu (lencana gym dengan bingkai kartu perak) jatuh ke tengah meja, berputar, lalu terbang ke "Buku
    Lencana Kartu".
  - `confetti` 1,5 s, lalu tombol "Buka Paket" (81b) dan "Duel lagi".
- **Kalah:**
  - Tidak ada layar merah dan tidak ada kata "Kalah!".
  - Kartu jagoan anak berdiri lagi dengan HP 1 (animasi bangkit), dan pelatih memberi satu saran dari log duel,
    misalnya: "Pakai Perisai sebelum Jurus 2 Misty."
  - Tombol: "Coba lagi" dan "Ganti gym".
- **Seri:** kedua kartu berjabat (dua kartu condong saling menyentuh), lalu tombol yang sama.

### 7.9 Idle dan hidup

- Kartu jagoan di arena bernapas: `translateY` ±2 px, 2,8 s.
- Sprite memakai animasi idle dari `battle-sprite-engine.js` bila ada.
- Kilau foil dan parallax kartu mengikuti jari saat kartu disentuh atau diseret: `GTCard.tilt` dengan fisika pegas
  yang sama dengan `garasi-tempur.js` (baris ~978). Tanpa sensor kemiringan, jadi tanpa izin perangkat. Saat tidak
  disentuh, kilau menyapu sendiri tiap 4 s.
- Kartu di tangan yang bisa dipakai berdenyut tepi tipis setiap 2 s. Hanya kartu yang disarankan pelatih yang menyala
  terang.

---

## 8. Kemajuan dan hadiah

- **Lencana kartu:** terpisah dari lencana jurus. Gym yang sudah ditaklukkan di satu mode tidak otomatis terbuka di
  mode lain.
- **Urutan dan kesulitan:**
  - Gym di Duel Kartu terbuka berurutan per wilayah, sama dengan mode jurus.
  - Tingkat jagoan lawan: gym 1-3 tingkat 1, gym 4-6 tingkat 2, Elite Four dan juara tingkat 3.
  - Level soal: `floor(lencanaKartu / 4) + 1`, dengan batas yang sama dengan `genMathQuestion`.
- **Bintang duel (1-3):** menang = 1; LP sisa ≥ 50% = 2; plus minimal satu Jurus Pamungkas = 3. Bintang tampil di
  kartu gym.
- **Simpan:**
  - Per anak lewat `avatarScopedGet/Set('dunia-gymcard-v1')`:
    `{ v, badges{trainerId:stars}, coll{cardId:n}, deck, tut, last, battle }`.
  - `battle` = keadaan mesin + meta. Muat ulang di tengah duel melanjutkan duel itu, aturan yang sama dengan Garasi
    Tempur.
  - Data rusak tidak boleh membuat layar kosong: nilai default + log, dan duel dimulai ulang.
- **Baris kemajuan di aplikasi utama:** lencana jurus disimpan di kunci `_g13cBadgeKey()` dan dibaca `game.js`
  `getLevelProgress`. Lencana kartu disimpan terpisah, lalu ditambahkan sebagai baris kemajuan sendiri supaya laporan
  orang tua menunjukkan dua mode. Nama baris dipastikan dari `game.js` saat implementasi, bukan ditebak di sini.

---

## 9. Paket kartu, Buku Kartu, susun dek (81b) [ANAK]

**Paket kartu:**
- Menang duel memberi 1 paket berisi 3 kartu. Menang pertama kali di gym itu memberi 2 paket.
- **Isi paket:**
  - Slot 1-2: kartu bantuan biasa.
  - Slot 3: 70% kartu bantuan, 25% kartu jagoan **dari tim gym yang dikalahkan**, 5% versi berkilau.
  - Semua dari seed yang tersimpan, supaya hasil paket bisa diuji.
- **Kartu jagoan dari paket** bisa masuk dek anak. Ini satu-satunya cara memperluas tim di luar paket tim aktif.
- **Animasi buka paket:**

| t (ms) | Yang terjadi |
|---|---|
| 0 | Paket (amplop bergambar lencana gym) di tengah, bergoyang ±2 deg |
| ketuk | Anak mengetuk 3 kali; tiap ketukan merobek sepertiga tepi atas (tiga potongan), getar 2 px |
| ketuk ke-3 | Tepi terbang, cahaya keluar dari celah, 3 kartu naik bertumpuk |
| +0-900 | Kartu menyebar menjadi kipas, semua tertelungkup |
| ketuk kartu | Kartu berbalik (`rotateY`, 450 ms); kartu biasa: kilau tipis; jagoan: sorot cahaya; berkilau: lapisan foil pelangi + partikel bintang 1,2 s + nada khusus |
| akhir | Tombol "Simpan ke Buku" |

- **Batas untuk anak:**
  - Paket tidak pernah bisa dibeli. Tidak ada uang, koin premium, atau iklan. Paket hanya hadiah menang.
  - Tidak ada hitungan mundur dan tidak ada "kesempatan terbatas".
  - Kartu ganda tidak hilang. Lima kartu yang sama boleh ditukar menjadi satu kartu pilihan anak, supaya tidak ada
    rasa "sial".

**Buku Kartu:**
- Halaman per jenis kartu (Jagoan per wilayah, Bantuan, Andalan yang pernah dilihat).
- Kartu yang belum dimiliki tampil sebagai siluet + nama gym tempat mendapatkannya.
- Kartu andalan masuk buku setelah dikalahkan. Kartu andalan hanya untuk dilihat, tidak bisa dipakai di dek.

**Susun dek:**
- Layar dua kolom: dek (20 slot) dan koleksi.
- Aturan dek:
  - tepat 6 jagoan dan 14 bantuan;
  - maksimal 3 lembar kartu bantuan yang sama;
  - jagoan tidak boleh kembar.
- Tombol "Susun otomatis" selalu ada. Dek tidak sah tidak bisa dipakai, dan alasannya ditulis ("Butuh 1 jagoan lagi").

---

## 10. Dua pemain dan turnamen (81c)

- **2 Pemain di satu tablet:**
  - Meja dibagi dua; sisi pemain 2 diputar 180 deg (pola panel jawaban Monster Rush di `gt-quiz.js`).
  - Kartu di tangan masing-masing tertutup saat bukan gilirannya. Layar "Serahkan ke Pemain 2" dengan satu tombol
    besar mencegah mengintip.
  - Soal muncul di sisi pemain yang menyerang.
- **Turnamen Kartu:**
  - 4 gym berturut-turut dari satu wilayah.
  - LP tidak pulih penuh di antara duel: +10, maksimal 30.
  - Hadiah: 3 paket + bingkai lencana emas.
- Gerbang orang tua tidak dibutuhkan, karena tidak ada jaringan dan tidak ada pembelian.

---

## 11. Hukum (gate)

Setiap hukum merah di kode lama (atau di mutasi sengaja) sebelum hijau. Gate mesin:
`tools/test-gym-card-engine.mjs` (node, tanpa browser, masuk `ci-verify.sh`). Gate browser:
`tools/qa-prd81-gym-card.mjs` (runner, di bawah flock + timeout).

| # | Hukum | Bukti | Rilis |
|---|---|---|---|
| K1 | Garasi Tempur tidak berubah: `hash` keadaan dari 2.000 seed x 40 langkah AI sama persis sebelum dan sesudah refactor mesin; semua gate GT yang ada lulus | `test-gym-card-engine` membandingkan dengan rekaman dari `origin/main`; mutasi: ubah `WRONG_PCT` → merah | 81a |
| K2 | Keseimbangan (simulasi 4.000 duel per tingkat): anak berakurasi 80% vs Pemula menang 70-85%, vs Penantang 55-70%, vs Juara 40-55%; median panjang duel 8-14 giliran per pihak; < 2% duel mencapai batas giliran | sim di gate mesin; angka kartu (HP, kerusakan, LP) ditetapkan dari sini dan ditulis ke bagian 4 | 81a |
| K3 | Jawaban menentukan pukulan: benar = total + 2; salah = floor((total - kombo) x 0,25); kombo 3 benar beruntun = +4 sekali, salah mematikan kombo | tes unit dengan angka yang diketahui; mutasi: salah = total → merah | 81a |
| K4 | Rumus tipe sama dengan mode jurus: untuk semua 18 x 18 pasangan tipe, tanda SUPER dan lemah di Duel Kartu sesuai `calcTypeMult` | tes unit 324 pasangan | 81a |
| K5 | Tidak ada kartu andalan atau kartu bantuan yang memutuskan duel sendirian: dalam sim, menghapus satu jenis kartu mana pun mengubah peluang menang anak paling banyak 8 poin persen | sim per jenis kartu | 81a |
| K6 | Kebenaran mesin (2.000 seed): perintah tidak sah tidak mengubah apa pun; id ganda diabaikan; tangan ≤ 7; Bintang 0-4; HP dan LP tidak pernah negatif; setiap duel berakhir; tangan awal selalu punya jagoan; sim deterministik (seed sama = log sama) | gate mesin | 81a |
| K7 | Duel penuh dengan input nyata (ketuk, tanpa `evaluate` untuk aksi) di 390x844, 844x390, 800x1280, 1280x800, plus 320x568 untuk tata letak: 0 galat halaman, 0 emoji, sasaran ≥ 48 px, kontras ≥ 4,5:1, tidak ada geser samping, kartu jagoan + jurus + Selesai di dalam layar; screenshot tiap ukuran dilihat | `qa-prd81-gym-card` | 81a |
| K8 | Pertarungan Pokémon tidak berubah: alur lama (pilih gym → BattleModes → tim → VS → duel) berjalan dengan input nyata, dan semua gate gym yang ada lulus | gate gym lama + langkah mode di `qa-prd81-gym-card` | 81a |
| K9 | Simpan: mode terakhir diingat per anak; duel yang dimuat ulang di tengah melanjutkan keadaan yang sama (`hash` sama); data rusak memulai ulang tanpa layar kosong | gate browser | 81a |
| K10 | Gerak: setiap event 7.1 punya animasi yang benar-benar berjalan (`getAnimations()` > 0 saat event diputar), tidak ada kurva dengan overshoot (`cubic-bezier` dengan y > 1 ditolak), dan dengan reduced motion tidak ada animasi > 200 ms; puncak elemen efek ≤ 24 | gate browser | 81a |
| K11 | Lazy load: membuka Gym lalu memilih Pertarungan Pokémon tidak meminta `gym-card.js` atau `gc-engine.js` | gate browser membaca permintaan jaringan | 81a |
| K12 | Paket: seed sama = isi sama; peluang slot 3 dalam 10.000 paket di 70/25/5 ± 2; tukar 5 ganda = 1 pilihan; tidak ada pembelian, tombol, atau teks harga di mana pun | gate mesin + browser | 81b |
| K13 | Susun dek: dek tidak sah tidak bisa dipakai dan alasannya tampil; "Susun otomatis" selalu menghasilkan dek sah | gate browser | 81b |
| K14 | 2 Pemain: kartu tangan pemain yang tidak aktif tidak pernah terlihat (muka kartu tidak ada di DOM saat bukan gilirannya); sisi pemain 2 terbaca terbalik dengan benar | gate browser + screenshot | 81c |

Tambahan wajib di setiap rilis:
- `audit-no-emoji`, `qa-app-sweep`, `qa-local-refs`, `qa-prd23-offline`;
- manifest offline dibangun ulang (`build-offline-manifest --check` = fresh);
- token cache dinaikkan;
- rasio `!important` di `style.css` tidak naik (CSS baru di `games/gym-card.css`).

---

## 12. Berkas

**Baru:**
- `games/gc-engine.js`: aturan Duel Kartu (kait di atas mesin GT);
- `games/data/gc-cards.js`: pembentuk kartu jagoan dari data gym, 10 kartu bantuan, 18 kartu andalan, medan, campuran
  dek;
- `games/gym-card.js`: layar meja, pelatih, simpan, paket;
- `games/gym-card.css`;
- `tools/test-gym-card-engine.mjs`;
- `tools/qa-prd81-gym-card.mjs`.

**Diubah:**
- `games/gt-engine.js`: kartu bisa disuntik, kait. Tanpa perubahan perilaku (K1).
- `games/gym-pokemon.html`: layar pilih mode dan pemuat malas, tanpa menyentuh logika duel jurus.
- `tools/run-gates.mjs`, `tools/ci-verify.sh`: gate baru.
- `docs/prd/README.md`: baris indeks.
- `DESIGN.md`: bagian kartu Gym.

**Dipakai ulang tanpa diubah:**
- `gt-card.js` (anatomi dan tilt; skin tipe Pokémon lewat kelas sendiri);
- `gt-fx.js`;
- `battle-sprite-engine.js`, `vfx-poke.js`, `weather-fx.js`;
- `poke-type-chart.js`, `math-rules.js`, `move-id-translations.js`;
- `save-engine.js`, `sfx-engine.js`, `speak.js`.

**Gambar baru:** 18 lencana SVG per tipe, 10 gambar kartu bantuan, dan bingkai kartu andalan. Semua digambar dengan
kode, tanpa emoji dan tanpa outline putih.

---

## 13. Batas jujur dan keputusan untuk pemilik

**Batas:**
- **Hak cipta.**
  - Gym sudah memakai nama dan sprite Pokémon dari CDN. Duel Kartu memakai roster dan sprite yang sama, tanpa
    menambah gambar Pokémon baru.
  - Aturan, bingkai kartu, simbol, dan tata letak meja dirancang dari Garasi Tempur milik Dunia Emosi, bukan dari
    permainan kartu Pokémon resmi. Tidak ada energi berwarna per tipe, kartu hadiah, bangku cadangan, biaya mundur,
    atau kartu evolusi bertahap.
  - Risiko memakai nama Pokémon di aplikasi publik sudah ada sebelum PRD ini dan tidak bertambah dengan desain ini.
- **Pemimpin gym perempuan.** Sprite pemimpin gym yang ada dipakai apa adanya di layar VS dan kartu andalan. Aturan
  "perempuan hanya berhijab" berlaku untuk gambar **baru**; PRD ini tidak menggambar orang baru. Kalau aturan itu juga
  berlaku untuk sprite lama di mode baru, pemimpin gym ditampilkan sebagai lencana saja.
- **Keseimbangan dari simulasi.** Peluang menang di K2 memakai anak simulasi berakurasi 80%. Anak sungguhan bisa
  berbeda. Duel menyimpan log (jawaban benar/salah, panjang duel) secara lokal supaya bisa diperiksa nanti; tidak ada
  yang dikirim ke luar.
- **Angka di PRD ini adalah titik awal.** HP, kerusakan, LP, dan batas giliran dikunci oleh K2. Angka akhir ditulis
  ke bagian 4 dan 5 bersama hasil simulasinya.

**Keputusan pemilik** (default dipakai bila tidak dicoret):
1. Nama mode: "Pertarungan Pokémon" dan "Duel Kartu". Default: ya.
2. Layar pilih mode muncul setiap kali Gym dibuka (default), atau langsung ke mode terakhir dengan tombol ganti kecil.
3. Paket kartu dan Buku Kartu (81b): default ya.
4. 2 Pemain dan Turnamen Kartu (81c): default ya, dikerjakan terakhir.

## 14. Hasil

Belum ada. Diisi per rilis dengan angka merah ke hijau, screenshot yang dilihat, dan versi live.
