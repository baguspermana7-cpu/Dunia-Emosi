# PRD-92 Kartu Taktik: batu evolusi, kondisi (lumpuh, tidur, racun, terbakar), segel bayar LP, kartu miring

Status: dibangun v66.1 (2026-12-18, bagian 8); Jurus Pamungkas v66.2 (bagian 9). Rancangan awal ditulis 2026-12-18.

Permintaan pemilik (2026-12-18): "Kartu2 non pokemon buat tambahin. Misal ada kartu batu petir dipakai bisa instant
evolusi, atau ada serangan yg paralyze atau sleep dan kartu2 lain agar ada meta dan seru gamenya. Atau kartu yg membuat
lawan tidak bisa serang di giliran selanjutnya tapi bayar LP, dan saat tidak bisa serang kartu jadi landscape/horizontal
sebagai indikasi. Rancang detail PRD planningnya. Dan tambahkan 2 feature lain, effect yg jauh lebih keren."

## 1. Keadaan sekarang (dibaca dari kode, bukan ingatan)

- `games/data/gc-cards.js` `SUPPORT`: 12 kartu bantuan (Ramuan, Perisai Cahaya, Semangat, Lagu Ngantuk = `skip`,
  Pusing = `stun`, Serbuk Lemas = `down`, Ayo Ganti, Bintang Ekstra, Ubah Cuaca, Tebak Tipe, Bangkit, Cari Kartu).
- `games/gc-engine.js`:
  - `newStatus()` = `{ stun, resist, down, downT, shield, shieldT }`.
  - Racun ada sebagai `P.poison` (milik pemain, bukan kartu).
  - Evolusi lewat `rights`, yaitu jawaban benar: `EVO_RIGHTS 1`, `EVO_MAX 2`, `EVO_HP +3`, `EVO_DMG +1`.
- **ATURAN ADIL** (kepala `gc-engine.js`, pemilik 2026-12-12 "super adil"). Pukulan hanya ditentukan oleh:
  - jawaban;
  - kecepatan menjawab;
  - tipe kuat +1.

  Selain itu:
  - Kedua sisi punya HP, jurus, dan jumlah jagoan yang sama, dan menerima kartu bantuan yang sama dengan urutan sama.
  - Tidak ada kartu yang mengubah angka pukulan.
- Yang sudah ada tetapi tidak terlihat: "Pusing" sudah membuat jagoan lawan tidak bisa menyerang. Kartunya tetap tegak,
  jadi anak tidak tahu kenapa jurusnya mati.

## 2. Tujuan

1. **Pilihan yang berarti (meta).** Tiap kartu punya lawan alaminya:
   - kondisi dilawan Penawar dan Ganti;
   - segel dilawan oleh harga LP yang dibayar penggunanya;
   - batu evolusi dilawan segel.
2. **Terbaca tanpa membaca.** Jagoan yang tidak bisa menyerang tampil **miring 90 derajat (landscape)**. Tiap kondisi
   punya ikon, warna, dan gerak sendiri. Teks paling banyak 6 kata.
3. **Tetap adil dan tanpa untung-untungan.** Tidak ada lempar koin. Bangun dari tidur dan sembuh dari lumpuh terjadi
   lewat soal (jawab benar = bangun), jadi kemampuan anak yang menentukan, bukan nasib.

## 3. Kartu baru (desain akhir, v66.1)

Desain awal (7 batu bertipe, Segel 4 LP, satu kondisi per jagoan) diganti setelah simulasi. Yang di bawah ini
yang dibangun. Semua kartu taktik memakai jatah `SUPPORT_PER_TURN` (2 per giliran) seperti kartu bantuan lain.

### 3.1 Batu Evolusi (instant evolusi)

- Satu kartu `gc-batu` untuk semua tipe. Tujuh batu bertipe membuat dek bergantung pada tim, dan tim satu tipe
  jadi lebih kuat (K-BAL gagal).
- Efek: jagoan aktif naik 1 tahap sekarang juga, dengan angka yang sama dengan evolusi biasa (`EVO_HP +3`, batas
  `EVO_MAX 2`). Batu hanya mempercepat, tidak menambah. Tanpa biaya Bintang.
- Ditolak dengan alasan: sudah tahap terakhir (`evoMax`), atau jagoan sedang miring (`held`).

### 3.2 Kondisi

Jagoan punya **dua slot**: slot **tahan** (lumpuh, segel, tidur; kartu miring, tidak bisa menyerang) dan slot
**luka** (racun, terbakar, basah). Dengan satu slot, Racun milik sendiri memblokir Segel dan Tidur sendiri.

| Kondisi | Slot | Dari | Efek |
|---|---|---|---|
| Lumpuh | tahan | serangan tipe electric, steel, dragon | tidak bisa menyerang 1 giliran |
| Disegel | tahan | kartu Segel Rantai | tidak bisa menyerang dan tidak dapat Bintang otomatis 1 giliran |
| Tidur | tahan | serangan psychic, fairy, ghost; kartu Lagu Tidur | giliran pertama pasti hilang; giliran berikutnya dibuka dengan soal bangun (benar = bangun dan boleh menyerang, salah = tidur sampai giliran itu habis) |
| Racun | luka | serangan poison, grass, bug; kartu Serbuk Racun | -1 HP di awal 3 gilirannya |
| Terbakar | luka | serangan fire, ground, rock | jurus -1, -1 HP di awal 2 gilirannya |
| Basah | luka | serangan water, ice, flying, fighting, dark, normal | Bintang otomatis berikutnya batal |

Aturan:
- Kondisi dari serangan hanya dari **jurus kuat** (jurus ke-2) yang dijawab **benar dan cepat** (`SPEED_FAST`), dan
  lawan masih berdiri. Kondisi adalah hadiah kecepatan, bukan nasib.
- Sesudah kondisi tahan habis, jagoan **kebal 1 giliran** terhadap kondisi tahan baru. Tidak ada kunci tanpa akhir.
- Ganti jagoan menghapus kondisi. Kondisi melekat pada kartu, bukan pemain.
- Simpanan v66.0 lama (`P.poison`, `stun`) tetap terbaca.

### 3.3 Kartu taktik

| Kartu | Poin dek | Efek |
|---|---|---|
| Segel Rantai | 2 | bayar 2 LP; jagoan lawan disegel. Ditolak kalau LP 2 atau kurang (`lowLP`) |
| Lagu Tidur | 2 | jagoan lawan tertidur |
| Serbuk Racun | 3 | jagoan lawan keracunan |
| Penawar | 2 | hapus kedua slot kondisi jagoanmu, +1 HP |
| Cermin | 2 | kondisi berikutnya yang mengenai jagoanmu berbalik ke pengirimnya, sekali |
| Jaring Tarik | 2 | lawan harus menukar jagoannya; yang ditarik kembali ke tangan dan ke bentuk awal |
| Panggil Teman | 1 | ambil 1 jagoan dan 1 kartu lain dari dek |
| Batu Evolusi | 2 | lihat 3.1 |

Kartu lama tetap: Ramuan 3, Perisai 3, Semangat 2, Bintang 2, Tebak 1, Cari 1, Tukar 1, Lemas 1, Bangkit 1.
Jumlahnya 17 jenis kartu taktik.

### 3.4 Kartu miring: aturan tampilan

- Jagoan dengan kondisi tahan atau yang dilewati diputar 90 derajat (`rotate` + `scale .714`), transisi 420 ms.
  Kotak yang terlihat tetap di dalam kotak tegaknya, di 5 ukuran layar (T1).
- Label kondisi duduk di atas kartu (di layar pendek: di samping kartu), tidak menutup nama atau HP.
- Mengetuk jagoan miring: tidak ada soal, baris pelatih menjelaskan ("Jagoanmu disegel giliran ini.").
- Saat kondisi habis, kartu kembali tegak.
- `prefers-reduced-motion`: efek terbang mati, kartu tetap miring karena itu informasi.

## 4. Dua fitur tambahan

### 4.1 Dek Taktik (selesai, v66.1)

- Di layar Susun tim ada baris "Dek taktik": empat dek siap pakai, "Dekku" kalau sudah disimpan, dan tombol
  "Atur dek".
- Layar Atur dek: 17 kartu, tombol tambah dan kurang. Aturan: **10 kartu**, paling banyak **2 salinan**, paling
  banyak **20 poin**. Simpan hanya aktif kalau dek sah; labelnya menyebut yang kurang ("Pilih 3 lagi", "Poin lebih").
- Dek siap pakai (semuanya sah):

| Dek | Poin | Isi | Gaya |
|---|---|---|---|
| Seimbang | 20 | Ramuan x2, Perisai, Penawar, Bintang x2, Semangat, Tukar, Bangkit, Cari | serba bisa |
| Kendali | 18 | Segel x2, Tidur x2, Racun x2, Lemas, Cari, Tukar, Tebak | mengunci lawan |
| Bertahan | 20 | Penawar x2, Cermin x2, Perisai x2, Ramuan, Bangkit, Cari, Tebak | memantulkan kondisi |
| Evolusi | 17 | Batu x2, Semangat x2, Bintang x2, Cari x2, Jaring, Tebak | tumbuh cepat |

- Gym memakai dek gaya tipenya (`GYM_STYLE`): Kendali untuk psychic, ghost, poison, dark, bug; Bertahan untuk rock,
  steel, ground, fairy, water, ice; Evolusi untuk dragon, fire, fighting, electric, flying; lainnya Seimbang.
- **Keputusan pemilik**: pesan 2026-12-18 ("kartu non pokemon nya itu bener2 lbh bervariasi dan balance agar ada
  suatu meta") dibaca sebagai persetujuan mengganti aturan adil "kartu bantuan sama dengan urutan sama" menjadi
  **anggaran sama**: kedua sisi 10 kartu dan paling banyak 20 poin, jagoan di posisi dek yang sama, angka jagoan
  sama untuk semua. Dek Taktik berlaku di Petualangan dan Lawan Teman.
- Semua 17 kartu taktik langsung tersedia (tidak dikunci paket), supaya meta tidak bergantung pada keberuntungan
  paket.

### 4.2 Jurus Pamungkas (dibangun v66.2)

- Terbuka sekali per duel untuk tiap sisi, ketika LP sisi itu tinggal **10 atau kurang** dan lawan unggul **minimal
  15 LP** (`RULES.FIN_LP`, `FIN_GAP`). Jagoan yang miring (lumpuh, disegel, tidur) tidak bisa memakainya.
- Tidak butuh Bintang. Muncul sebagai tombol merah tua bertepi emas di bawah jurus biasa (ketuk jagoanmu); pelatih
  menunjuknya sebelum saran kartu.
- 3 soal beruntun di panel merah tua dengan 3 titik (hijau benar, merah salah, cincin emas = soal sekarang).
  3 benar = pukulan 10, kurang = 3 per jawaban benar. Perisai menahannya seperti serangan biasa. Giliran selesai.
- Komputer memakai aturan yang sama: diambil saat nilai harapannya (`3(3a - 3a^3) + 10a^3`, a = ketepatan) paling
  tidak sama dengan jurus terbaik saat itu, atau saat tidak ada jurus yang bisa dipakai; jurus biasa yang langsung
  K.O. tetap didahulukan.
- **Ambang diubah dari rancangan** (LP <= 15 dan selisih >= 10): dengan ambang itu Pamungkas muncul di 72 % duel dan
  Kendali lawan Evolusi naik ke 66.7 % (batas M1 65 %), karena segel dan tidur Kendali memblokir Pamungkas Evolusi.
  Diukur pada sampel yang sama: 15/10 = 66.7, 12/12 = 65.8, **10/15 = 63.8** (tanpa Pamungkas 63.7). Dengan 10/15
  Pamungkas muncul di 38-41 % duel.

## 5. Efek (dibangun)

| Momen | Efek |
|---|---|
| Lumpuh | busur listrik di tepi kartu miring, percikan |
| Disegel | 2 rantai emas menyilang dan gembok; LP pembayar terbang sebagai koin dari HUD |
| Tidur | kartu redup, "Z" naik |
| Racun | gelembung hijau keruh dari kaki kartu |
| Terbakar | bara di tepi |
| Basah | tetes air |
| Cermin | cincin pantul, sapuan "DIPANTULKAN!" |
| Batu Evolusi | cincin dan pecahan batu, lalu cut-in evolusi yang sudah ada |

- Larangan pemilik tetap: tanpa emoji, outline putih, violet, navy, glass, neon, hover lift; tanpa krem, coklat,
  atau pastel; target minimal 48 px. Soal bangun memakai panel teal tua.

## 6. Hukum dan gate

| Gate | Hukum |
|---|---|
| `tools/test-prd92-engine.mjs` (Node) | C1 tiap kondisi sesuai tabel (giliran, HP, Bintang, LP); C2 kebal sesudah kondisi tahan, slot tahan dan luka terpisah; C3 Cermin sekali; C4 Batu +1 tahap, berhenti di tahap 2, ditolak saat miring; C5 kondisi hanya dari jurus kuat + benar + cepat; P1 Pamungkas hanya terbuka di LP <= 10 dengan lawan unggul >= 15, sekali, tidak saat miring; P2 3 benar = 10, kurang = 3 per benar, perisai menahan, giliran selesai; P3 komputer dengan aturan sama, K.O. biasa didahulukan; P4 muncul di 5-80 % duel dan pemakainya menang paling banyak 45 % (kesempatan bangkit, bukan tombol menang); D1 aturan dek dan dek siap pakai sah; D2 jagoan di posisi yang sama untuk dua dek berbeda, perintah sama = duel sama; F1 2000 duel dek acak sah tanpa perintah ilegal; M1 meta; M2 keseimbangan tipe; M3 band gym PRD-81 |
| `tools/qa-prd92-tactics.mjs` (browser) | T1 kartu miring di dalam kotaknya di 5 ukuran; T2 jagoan miring tidak bisa menyerang dan alasannya tampil; T3 layar dek di 5 ukuran: 17 kartu, tombol 48 px, tanpa teks terpotong, tanpa geser samping, tanpa emoji; T4 aturan dek di UI dan duel membagikan dek yang disimpan; T5 soal bangun; T6 Segel: rantai, koin, LP berkurang; T7 reduced-motion; T8 Pamungkas di 5 ukuran: tersembunyi sebelum terbuka, tombol >= 48 px tanpa teks terpotong, 3 soal dengan 3 titik, 3 benar = -10 LP lawan, satu salah = -6, lalu habis; T9 komputer memakainya |

## 7. Batas yang jujur

- Meta dan keseimbangan dibuktikan dengan komputer lawan komputer pada akurasi .75 dan waktu jawab 2,5-8 detik.
  Itu bukan bukti untuk anak sungguhan, yang lebih cepat di soal tertentu.
- Segitiga meta lebih tajam dari yang ideal (Kendali lawan Evolusi 62 %), tetapi masih di dalam batas 35-65 %.
- Ikon kartu dan kondisi dibuat sendiri (SVG), tidak memakai seni kartu resmi.

## 8. Hasil (v66.1, 2026-12-18)

Matriks meta (`test-prd92-engine` M1, 300 pasang duel per matchup, kedua sisi bergantian; baris menang lawan kolom):

| % | Seimbang | Kendali | Bertahan | Evolusi |
|---|---|---|---|---|
| Seimbang | - | 48.3 | 46.8 | 42.7 |
| Kendali | 51.7 | - | 42.3 | 62.3 |
| Bertahan | 53.2 | 57.7 | - | 41.7 |
| Evolusi | 57.3 | 37.7 | 58.3 | - |

- Rata-rata tiap dek 45.9-52.1 %. Segitiga: Kendali > Evolusi 62.3, Bertahan > Kendali 57.7, Evolusi > Bertahan 58.3.
- Tim satu tipe lawan tim campuran: 45.0 (dragon) sampai 55.5 (fire), semua di 44-56 %.
- Gym dengan dek gayanya, anak 80 % dengan Seimbang: pemula 75.6, penantang 58.5, juara 51.9 (band PRD-81 terpenuhi).
- F1: 2000 duel dek acak sah: 0 perintah ilegal, 0 duel tak selesai.
- Merah dulu: kedua gate gagal di v66.0k (mesin: tidak ada dek taktik; browser: 8 gagal). Mutasi "tanpa kebal
  sesudah segel" membuat C1 dan C2 gagal.

## 9. Hasil Jurus Pamungkas (v66.2, 2026-12-18)

- `test-prd92-engine` 29/29: P1-P4 hijau; Pamungkas muncul di 37.8 % dari 600 duel, pukulan rata-rata 7.08, pemakainya
  menang 8.8 % (P4 kini memakai aliran tim acak sendiri supaya M1/M2 melihat tim yang sama seperti tanpa P4).
- Meta (M1) dengan Pamungkas: rata-rata dek 46.3-51.7 %, matchup 37.5-62.5 %, segitiga Kendali > Evolusi 62.5,
  Bertahan > Kendali 58.2, Evolusi > Bertahan 58.3. M2 tipe 44.5 (dragon) - 56.0 (fire). M3 gym 74.8 / 58.1 / 53.1.
- `qa-prd92-tactics` T8 di 390x844, 320x568, 844x390, 800x1280, 1280x800 dan T9 hijau; tangkapan layar tombol dan
  panel soal dilihat.
- Merah dulu: tanpa Pamungkas di engine, P1 gagal (`unknownCommand`) dan T8 tidak menemukan tombol.
- `qa-prd81-gym-card`: hukum "HP sebelum benturan" kini hanya menghitung cincin benturan (`gc-ring` tanpa kelas lain);
  cincin efek (Pamungkas, Batu, Cermin, Lumpuh) membaca serangan lama dari log dan memberi 2 alarm palsu.
