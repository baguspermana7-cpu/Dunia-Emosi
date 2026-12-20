# PRD-81: Gym punya dua mode, Pertarungan Pokémon dan Duel Kartu

Status: 81a dibangun (2026-12-12). 81b (Paket Kartu, Buku Kartu, Tim Buatanku) dibangun v66.0i (2026-12-16, bagian 19).
Meja TCG, kartu langka, paket tersegel, nama jurus dua bahasa, tab wilayah, cari dan favorit: v66.0j (bagian 20).
Turnamen 4 anak (81c) dibangun v66.5 (2026-12-19, bagian 10). Main lewat dua perangkat tidak dibangun (alasan di bagian 10).
Pemilik: anak 5-8 tahun, dimainkan sendiri atau berdua di satu HP/tablet.

Tanda: **[ANAK]** = bagian yang dilihat anak. Angka yang ditulis di sini adalah angka di kode. Kalau kode berubah,
dokumen ini ikut berubah dalam rilis yang sama.

## 0. Permintaan pemilik (urutan masuk, 2026-12-12)

| # | Permintaan | Jawaban di 81a |
|---|---|---|
| 1 | Gym diberi 2 mode: pertarungan sekarang + mode kartu, seru dan kreatif | Layar pilih mode, Pertarungan Pokémon tidak diubah (bagian 3) |
| 2 | Desain kartu harus sebagus Garasi Tempur | Bahasa kartu yang sama: bingkai warna tipe, kepala gelap, jendela gambar, baris jurus, pita (bagian 4) |
| 3 | Tidak ada simbol emoji, harus super keren | Semua ikon digambar sebagai SVG di kode; gate memeriksa 0 emoji |
| 4 | Tidak ada tulisan terpotong atau salah lain | Huruf mengecil otomatis lalu pindah baris; gate memeriksa tidak ada teks yang meluap |
| 5 | Pakai simbol, bukan kalimat ("lemah dengan …") | Kaki kartu memakai ikon tipe dengan + dan − |
| 6 | Detail: shader, cahaya, bayangan | Lapisan cahaya, kilau, holo dan bayangan yang mengikuti jari (bagian 7.9) |
| 7 | Karakter dan area gambar lebih besar; bingkai teks hanya setinggi tulisan | Jendela gambar mengisi kartu, baris teks dipadatkan (bagian 4.1) |
| 8 | Efek serangan sangat imersif | Pokémon melompat keluar dari kartu, proyektil VFX bersama, kilat, cincin kejut, percikan, kamera bergetar (bagian 7.3) |
| 9 | Super adil: yang berpengaruh hanya kecepatan, benar/salah, sedikit elemen | Aturan adil (bagian 5) dengan bukti simulasi (hukum K13) |
| 10 | Kartu "kembalikan 1 Pokémon dari buangan" dan "ambil dari dek" | Bangkit dan Cari Kartu (bagian 4.2) |
| 11 | Hanya 6 Pokémon per kartu/dek, bisa evolusi, Mega, X, dan lainnya | Dek 6 jagoan, evolusi 2 tahap lewat jawaban benar (bagian 5.5) |
| 12 | Di awal pilih tim (batch) dan mode, misal petualangan atau PvP | Layar mulai: pilih tim, lalu Petualangan atau Lawan Teman (bagian 3) |
| 13 | Ikon tidak statis, misal api berkobar | Ikon tipe bergerak sesuai unsurnya (bagian 7.10) |
| 14 | Daftar gym jelek: harus kartu pelatih dengan lencana dan 3 Pokémon kecil | Kartu pelatih: latar gym, wajah pelatih (atau Pokémon utama bila aturan hijab), medali lencana asli, papan nama, 3 Pokémon terkuat, gembok "Kalahkan X" (bagian 3.4) |
| 15 | Pilih tim jelek, tanpa daftar nama Pokémon | Kotak dek berwarna tipe: 3 Pokémon menumpuk di jendela bercahaya, papan nama, jumlah jagoan, tanda centang emas |
| 16 | Layar mode harus seperti game AAA | Dua panel poster bergambar (Petualangan: latar gym + tim + pelatih; Lawan Teman: dua tim berhadapan dengan VS), latar arena |
| 17 | Meja penuh layar, tanpa ruang kosong di samping, tanpa tulisan "4 dtk", "Coba kartu…", "1 Pasang kartu…" | Satu adegan memenuhi layar di semua orientasi: kartu diagonal, HUD melayang berwajah pelatih, baki kartu kipas seperti dipegang (bagian 6) |
| 18 | Bar HP dan LP kurang animasi | Bar tebal dengan jejak kerusakan yang menyusut, angka menghitung mundur, HUD bergetar saat kena, hijau berkilau saat pulih, kuning dan merah berdenyut saat HP rendah |
| 19 | Evolusi harus diawali transisi dari pelatih | Cut-in: pita miring meluncur dengan pelatih dan seruan "Ayo, Pikachu! Berevolusi!" (1,6 s), lalu siluet dan cahaya |

## 1. Masalah dan tujuan

Pertarungan Pokémon yang sekarang hanya meminta anak memilih jurus lalu menjawab soal. Anak yang suka mode kartu
Garasi Tempur ingin hal yang sama di Gym: menyusun langkah, memakai kartu bantuan, melihat jagoannya tumbuh.

Tujuan:
- Ada mode kedua, Duel Kartu, yang punya siasat tetapi tetap mudah dibaca anak 5 tahun: tiga langkah per giliran.
- Hasil duel ditentukan oleh kemampuan anak (hitung benar dan cepat), bukan keberuntungan kartu atau Pokémon yang
  "lebih kuat". Pemilik meminta ini secara tegas.
- Mode lama tetap utuh. Garasi Tempur tidak disentuh.

Bukan tujuan 81a: jual-beli kartu, dek susunan sendiri, main daring.

## 2. Gambaran besar

```
Gym  ->  [Pilih mode]  ->  Pertarungan Pokémon (lama, tidak diubah)
                       ->  Duel Kartu -> [Pilih tim] -> [Pilih mode duel] -> Petualangan -> daftar gym -> VS -> meja
                                                                          -> Lawan Teman -> Pemain 2 pilih tim -> meja
```

Satu mesin aturan (`games/gc-engine.js`), murni dan deterministik. Layar (`games/gym-card.js`) hanya membaca keadaan,
mengirim perintah, dan memutar ulang event sebagai gerak.

## 3. Layar mulai [ANAK]

### 3.1 Pilih mode Gym
- Muncul tiap kali halaman Gym dibuka (`games/gym-mode.js`). Dua kartu besar:
  - "Pertarungan Pokémon: pilih jurus, jawab soal" dengan hitungan lencana lama;
  - "Duel Kartu: pasang kartu, atur siasat" dengan hitungan lencana kartu dan tanda BARU sampai duel pertama.
- Pilihan terakhir diingat per anak (`avatarScopedSet('gym-mode')`).
- Pertarungan Pokémon hanya menutup lapisan ini; daftar gym lama ada di bawahnya.

### 3.2 Pilih tim (batch)
- Semua paket di `PLAYER_PACKAGES` tampil sebagai ubin (3 gambar Pokémon, nama paket, 6 nama jagoan).
- Tim yang dipilih diingat di simpanan Duel Kartu (`pack`). Kalau belum pernah memilih, dipakai tim aktif Gym.
- Kalau ada duel yang belum selesai, di atas daftar muncul "Lanjutkan duel …".

### 3.3 Pilih mode duel
- **Petualangan**: lawan pemimpin gym satu per satu, kumpulkan lencana kartu (bintang 1-3). Gym berikutnya di wilayah
  yang sama terbuka setelah gym sebelumnya dikalahkan.
- **Lawan Teman**: dua anak, satu layar. Pemain 2 memilih tim, lalu duel dimulai. Setiap ganti giliran muncul layar
  "Giliran berikutnya: Pemain 2. Berikan HP, lalu ketuk Siap", baru meja berputar ke sisi pemain itu, sehingga tangan
  lawan tidak terlihat.
- Di bawahnya ada kotak "Aturan adil" dengan ikon: jam (cepat +2/+1), centang (benar penuh, salah 1), ikon tipe (+1),
  bintang ungu (2 jawaban benar = evolusi).

## 4. Kartu

Bahasa kartu Garasi Tempur (`gt-card.js`, `.gc` di `garasi-tempur.css`) dipakai ulang dengan warna tipe Pokémon.

### 4.1 Kartu Jagoan (anatomi, atas ke bawah) [ANAK]

| Bagian | Isi | Catatan |
|---|---|---|
| Bingkai | gradasi warna tipe (terang → tipe → gelap), garis miring halus | jagoan Mega: cincin ungu bercahaya |
| Kepala | ikon tipe bergerak, nama (bentuk evolusi sekarang), HP | nama mengecil sendiri, tidak pernah terpotong |
| Jendela | gambar HD Pokémon, latar tekstur prosedural per tipe (FastNoiseLite), bayangan lantai, kilau | gambar sedikit melebihi jendela agar menonjol |
| Jurus ×2 | bintang biaya, nama jurus, angka kerusakan | setinggi tulisan saja; angka sudah termasuk bonus evolusi |
| Kaki | ikon tipe yang dikalahkan (+), ikon tipe yang mengalahkannya (−), 2 bintang evolusi | bintang terisi sebagian sesuai jawaban benar |
| Lapisan cahaya | holo, cahaya lembut, kilau titik | mengikuti jari; diam = berputar pelan |

Semua jagoan punya **angka yang sama**: HP 8, jurus ringan 1 bintang / 3 kerusakan, jurus kuat 2 bintang / 8.
Nama jurus diambil dari jurus asli Pokémon itu (diterjemahkan lewat `moveID`), kalau tidak ada dipakai nama per tipe.

### 4.2 Kartu Bantuan (10 lembar per dek, sama untuk kedua pihak) [ANAK]

| Kartu | Jumlah | Efek | Pita |
|---|---|---|---|
| Ramuan | 2 | pulihkan 3 HP jagoan aktif | PULIH |
| Perisai Cahaya | 2 | tahan 2 kerusakan berikutnya (2 giliran) | BERTAHAN |
| Bintang Ekstra | 2 | Bintang Tenaga +1 | TENAGA |
| Ayo Ganti | 1 | ganti jagoan dari tangan, gratis | GANTI JAGOAN |
| Tebak Tipe | 1 | soal tipe; benar = jurus +1 giliran ini | TEBAK |
| Bangkit | 1 | kembalikan 1 jagoan pingsan ke tangan (setengah HP, kembali ke bentuk awal) | BANGKIT |
| Cari Kartu | 1 | ambil 2 kartu dari dek | AMBIL KARTU |

Dikeluarkan dari dek demi keadilan (definisinya tetap ada supaya simpanan lama terbaca): Semangat (+2), Lagu Ngantuk
(lewat giliran), Pusing, Serbuk Lemas (−2), Ubah Cuaca. Kartu Andalan pemimpin gym dan efek medan juga dihapus dari
aturan: semuanya mengubah angka tanpa lewat kecepatan atau jawaban.

Setiap kartu bantuan punya gambar SVG sendiri (botol, perisai, bintang, panah putar, tanda tanya, hati, dua kartu).

### 4.3 Dek
- 6 jagoan + 10 bantuan = 16 kartu. Tim yang kurang dari 6 diulang dari awal (Brock dengan 2 Pokémon tetap punya 6 kartu).
- Urutan kartu: satu kocokan JENIS kartu dipakai untuk kedua dek. Kedua pemain mendapat kartu bantuan yang sama di
  posisi yang sama; jagoan di posisi yang sama (masing-masing jagoannya sendiri).
- Tangan awal 5 kartu, selalu ada jagoan. Batas tangan 7.

## 5. Aturan (satu-satunya tempat: `gc-engine.js`)

### 5.1 Satu giliran [ANAK]
1. **Pasang kartu**: turunkan jagoan, ganti jagoan (1 bintang, sekali per giliran), atau pakai sampai 2 kartu bantuan.
2. **Serang**: ketuk kartu jagoanmu, muncul dua tombol jurus besar. Pilih jurus, lalu jawab soal hitung.
3. **Selesai**: kalau tidak menyerang, ketuk Selesai. Bintang bertambah 1 di awal giliran (maksimal 4).

### 5.2 Rumus pukulan (adil)

```
jawaban salah                 -> 1
jawaban benar                 -> jurus + elemen + evolusi + Tebak Tipe + kecepatan
  jurus      : 3 (ringan) atau 8 (kuat)
  elemen     : +1 kalau tipe penyerang kuat terhadap tipe lawan (calcTypeMult >= 1.5); tipe lemah tidak mengurangi
  evolusi    : +1 per tahap evolusi jagoan penyerang
  Tebak Tipe : +1 kalau soal tipe giliran ini dijawab benar
  kecepatan  : +2 kalau dijawab dalam 4 detik, +1 dalam 8 detik, +0 setelahnya
Perisai lawan menyerap dulu, sisanya mengurangi HP jagoan dan LP pemain.
```

- Waktu diukur dari soal tampil sampai anak mengetuk jawaban (`performance.now()`), lalu dikirim ke mesin sebagai `ms`.
- Di soal ada bilah waktu: hijau (+2), kuning (+1), abu (+0), dengan angka bonus di ujungnya.
- Jurus kuat = dua pukulan ringan cepat (8 = 2 × (3 + 1) dengan rata-rata bonus), jadi menabung bintang adalah
  pilihan siasat, bukan jalan pintas.

### 5.3 Apa yang tidak berpengaruh (sengaja)
- Pokémon apa yang dipilih: HP dan jurus semua sama; bintang "langka" dari paket hanya tampilan.
- Urutan kartu bantuan: sama untuk kedua pihak.
- Siapa duluan: lemparan koin di mesin (acak per duel).
- Medan gym, cuaca, kombo, kartu andalan: tidak ada di aturan adil.

### 5.4 Menang
- LP lawan 36 menjadi 0, atau lawan kehabisan jagoan.
- Batas 30 putaran: LP lebih besar menang; sama = seri. (Di simulasi tidak pernah tercapai: 0,0 %.)

### 5.5 Evolusi [ANAK]
- Setiap 2 jawaban benar oleh jagoan yang sama → naik 1 tahap, maksimal 2 tahap.
- Setiap tahap, untuk semua spesies: HP maksimal +2 (dan HP sekarang +2), semua jurus +1.
- Bentuknya mengikuti rantai evolusi asli:
  - spesies punya evolusi berikutnya → jadi spesies itu (Charmander → Charmeleon → Charizard);
  - sudah bentuk akhir dan punya bentuk Mega → "Mega <nama>" dengan cincin ungu;
  - punya Gigantamax → "Raksasa <nama>" dengan cahaya merah dan gambar lebih besar;
  - tidak punya keduanya → "Super <nama>" dengan aura emas.
- Data: `games/data/gc-evo.js`, dibuat oleh `tools/build-gc-evo.mjs` dari CSV PokeAPI (456 evolusi, 85 Mega,
  26 Gigantamax; sha256 CSV tertulis di kepala berkas). Cabang (Eevee) memilih anak dengan tipe utama yang sama,
  kalau tidak ada, anak pertama.
- Jagoan yang pingsan lalu Bangkit kembali ke bentuk awal.
- Bintang di kaki kartu menunjukkan kemajuan: penuh = tahap tercapai, sebagian = jawaban benar menuju tahap berikutnya.

### 5.6 Lawan komputer (Petualangan)
| Tingkat | Gym | Benar | Waktu jawab |
|---|---|---|---|
| pemula | 3 gym pertama tiap wilayah | 60 % (kode `LEVELS`; tertulis 68 % di sini sebelum PRD-99) | 5,5-10,5 dtk |
| penantang | gym tengah | 70 % | 4-9 dtk |
| juara | gym terakhir wilayah, Rival, Tim Roket | 74 % | 3,5-8 dtk |

Komputer memakai kartu bantuan dengan aturan sederhana (Ramuan saat HP rendah, Perisai sebelum jurus kuat lawan,
Cari Kartu, Bangkit), memilih jurus yang bisa menjatuhkan lawan, dan kadang menabung bintang untuk jurus kuat.
Garis pelatih di meja memakai saran komputer tingkat juara untuk menyorot langkah yang baik.
PRD-99: pemain memilih Mudah / Sedang / Sulit sebelum duel gym; tabel di atas adalah dasar jawaban, pilihan itu menambah kebijakan keputusan dan kemampuan jawab (lihat PRD-99).

## 6. Meja duel: tata letak [ANAK]

Potret (HP):
```
[Lawan  LP ===========  ●●●●●● jagoan tersisa]
[jam 4 dtk +2 | jam 8 dtk +1 | bintang 2 benar = evolusi]
[            arena: latar gym                 ]
[        kartu jagoan lawan (atas)            ]
[        kartu jagoanmu (bawah, bisa diketuk) ]
[garis pelatih: saran satu kalimat            ]
[1 Pasang kartu | 2 Serang | 3 Selesai        ]
[tangan: kartu bergeser ke samping   [Selesai]]
[Keluar  LP ======  ●●●●●●   bintang ★★☆☆     ]
```
Landscape pendek (tinggi ≤ 520 px): tiga kolom 250 px / arena / 190 px (tangan kiri, arena tengah, lawan kanan).
Tablet: kartu membesar menurut ukuran arena (`container-type: size`, ukuran huruf dalam `cqh`/`cqw`).
Tombol Selesai menempel di kanan tangan sehingga selalu terlihat.

### 6.1 Meja v2 (2026-12-12)
- Latar gym menutupi seluruh meja. Kartu lawan kanan atas, kartu sendiri kiri bawah (potret dinaikkan 96 px agar
  tidak tertutup HUD). Bayangan lantai di bawah tiap kartu.
- HUD melayang: wajah pelatih dalam lingkaran (lawan bingkai emas, sendiri biru), nama, LP dengan bar dan jejak,
  titik jagoan tersisa, bintang tenaga.
- Baki kartu di bawah: kartu dikipas mengitari pusat seperti `layoutHand` Garasi Tempur, tiap kartu menyisakan
  ≥ 48 px, kartu saran terangkat, tombol Selesai emas berdenyut saat tidak ada langkah lain.
- Ukuran kartu mengikuti tinggi dan lebar arena (`cqh`/`cqw`) dengan batas tablet, sehingga tidak ada tumpang
  tindih dari 320x568 sampai 1280x800.
- Teks pelatih tetap ada hanya untuk pembaca layar.

## 7. Gerak dan efek

Aturan umum: transform/opacity saja, kurva ease-out (`cubic-bezier(.25,1,.5,1)` dan `(.22,1,.36,1)`), tanpa pantul.
`prefers-reduced-motion`: semua gerak menjadi pudar ≤ 150 ms, efek partikel dan putaran mati.

### 7.1 Tabel event mesin → gerak

| Event | Gerak | Durasi |
|---|---|---|
| coin | koin berputar 5 kali jatuh ke tengah, lalu spanduk "<nama> duluan!" | 1400 + 1000 ms |
| playMon | kartu naik dari tangan (atau turun dari atas untuk lawan), skala .85 → 1 | 520 ms |
| promote | kartu berputar dari 90° ke 0° | 500 ms |
| support | spanduk nama kartu | 1000 ms |
| heal | angka hijau naik + efek VFX.Poke heal | 900 ms |
| status (perisai) | VFX.Poke shield | 260 ms |
| attack (benar) | urutan 7.3 | ~1,6 s |
| attack (salah) | 7.4 | ~0,9 s |
| evolve | 7.5 | ~2,6 s |
| ko | spanduk "<nama> pingsan!" | 1000 ms |
| revive | spanduk "<nama> bangkit lagi!" | 1000 ms |
| turnStart (anak, Petualangan) | spanduk "Giliranmu!" | 1000 ms |
| ganti pemain (Lawan Teman) | layar serah HP | menunggu ketukan |

### 7.2 Soal
- Muncul di tengah dengan judul jurus dan "cepat dan benar = N".
- Bilah waktu berjalan 8 detik, warna berubah di detik 4 dan 8.
- Benar: tombol hijau dan "Cepat sekali! +2" / "Benar! +1" / "Benar!" (420 ms). Salah: jawaban benar diberi tanda,
  "Jawabannya N. Hampir!" (1100 ms).

### 7.3 Serangan dengan jawaban benar (pemilik: harus menonjol dan imersif)
1. Ancang-ancang 260 ms: kartu membesar 1,06 dan bercahaya warna tipe; VFX.Poke windup.
2. Pokémon keluar dari kartu 380 ms: salinan gambar melompat ke arah lawan (skala 1 → 1,7 → 1,55), gambar di kartu
   kosong sementara.
3. Serangan 300 ms: proyektil, jejak dan bentuk inti per tipe dari `vfx-poke.js` (api bola, listrik petir, daun,
   kristal es, batu, dll.).
4. Dampak: kilat layar warna tipe (300 ms, 420 ms kalau SUPER atau CEPAT), cincin kejut 480 ms, 12 percikan
   (22 kalau besar), kartu lawan terdorong dan memutih sesaat 420 ms, arena "terpukul" skala 1,035 selama 260-360 ms.
5. Angka kerusakan naik dari kartu lawan dengan label SUPER! atau CEPAT!; versi besar 46 px.
6. Pokémon kembali ke kartunya 360 ms.

### 7.4 Jawaban salah
Pukulan meleset kecil (VFX.Poke whiff), kartu maju-mundur 420 ms, angka "1 meleset".

### 7.5 Evolusi
1. Gambar menjadi siluet putih bercahaya, membesar, mengecil, membesar (1100 ms), bersamaan dengan pilar cahaya
   (putih untuk evolusi, ungu Mega, merah Gigantamax, emas Super).
2. Bentuk baru muncul dari putih ke warna asli (600 ms) dengan 26 percikan.
3. Spanduk emas: "Charmander berevolusi jadi Charmeleon!" atau "Mega Starmie!".
Bentuk baru tidak terlihat sebelum animasi ini (keadaan ditahan di layar sampai saatnya).

### 7.6 Akhir duel
Petualangan menang: "Menang!", lencana, 1-3 bintang (menang; benar ≥ 2× salah; sedikitnya separuh jawaban benar
termasuk cepat), 18 konfeti. Kalah: "Hampir!" dengan satu saran (hitung pelan-pelan, atau jawab lebih cepat).
Lawan Teman: "<nama> menang!" dan hitungan benar/cepat kedua pemain.

### 7.9 Cahaya, bayangan, holo
- Titik cahaya `--lx/--ly` (properti CSS terdaftar) mengikuti jari di kartu arena dan kartu besar; kartu miring ke
  arahnya (±7° Y, ±6° X).
- Lapisan: cahaya lembut (soft-light), kilau titik (overlay), holo pelangi (color-dodge, dimasker tekstur tipe),
  bayangan jatuh yang bergeser berlawanan dengan cahaya, bayangan lantai di bawah Pokémon, gambar bergeser sedikit
  (paralaks).
- Diam: cahaya berputar pelan 9 detik. Kilau kaca melintas tiap 5 detik.

### 7.10 Ikon tipe hidup (pemilik: tidak statis)
| Tipe | Gerak |
|---|---|
| Api | berkobar (skala dan miring bergantian 0,9 s) + cahaya oranye berdenyut |
| Air | tetes menggembung 1,8 s |
| Listrik | berkedip menyambar 1,6 s + cahaya kuning |
| Rumput, Serangga | bergoyang dari pangkal 2,2 s |
| Es, Peri | berputar pelan 6 s |
| Psikis, Hantu, Gelap | berdenyut 2,4 s |
| Terbang, Naga | melayang 2 s |
| Batu, Tanah, Baja, Petarung, Racun, Normal | membesar halus 2,6 s |

## 8. Simpanan
Per anak: `avatarScopedSet('dunia-gymcard-v1')` berisi JSON `{v:1, badges:{trainerId:bintang}, played, tut, pack,
battle:{tid, st, mode}}`. Duel yang sedang berjalan disimpan setelah setiap perintah; muat ulang halaman →
"Lanjutkan duel" mengembalikan keadaan yang persis sama. Simpanan duel dari aturan lama (sebelum aturan adil)
dibuang, lencananya tetap.

## 9. Paket kartu, Buku Kartu, susun dek (81b)
Dibangun v66.0i, lihat bagian 19. Keadilan tetap: semua jagoan punya angka yang sama (`gc-cards.js mon()`), jadi
koleksi dan tim buatan sendiri tidak menambah angka apa pun. Tidak ada kartu langka.

## 10. Lawan Teman dan turnamen (81c)
- Lawan Teman di satu layar: **dibangun** di 81a (bagian 3.3).
- Turnamen 4 anak di satu perangkat: **dibangun** v66.5 (2026-12-19).
  - Masuk dari Lawan Teman: pilihan "Duel 2 pemain | Turnamen 4 pemain" di atas layar nama.
  - Layar nama: 4 pemain, masing-masing nama dan wajah. Nama yang sama dua kali diberi nomor kursinya.
  - Bagan: Semifinal 1 (pemain 1 lawan 2), Semifinal 2 (3 lawan 4), lalu Final para pemenang. Pertandingan berikutnya
    diberi bingkai emas; tombol "Mulai Semifinal 1" dan seterusnya.
  - Satu pertandingan = satu duel Lawan Teman biasa antara dua pemain itu (pilih tim masing-masing, duel, pita hasil).
    Pemenang naik sendiri, lalu layar kembali ke bagan.
  - Seri: pertandingan itu diulang (turnamen butuh pemenang). Kembali dari pilih tim: pertandingan belum dimainkan.
  - Muat ulang di tengah duel: "Lanjutkan duel" melanjutkannya dan hasilnya tetap masuk bagan.
  - Juara: pelat merah lak dengan bingkai emas, wajah bermahkota, "Juara: nama". Tombol "Turnamen baru".
  - Nama Lawan Teman yang tersimpan tidak ikut berubah.
  - Bagan adalah modul murni `games/data/gc-cup.js` (tidak mengubah data yang diberikan). Simpanan yang rusak dibuang.
  - Gate: `tools/test-gc-cup.mjs` (C1-C4, 2.000 turnamen acak) dan `tools/qa-prd81c-cup.mjs` (T1-T7, ketukan nyata,
    5 ukuran layar).
- Main lewat dua perangkat: **tidak dibangun.** Dua perangkat butuh jalur jaringan di antara keduanya (server
  pensinyalan atau relay). Aplikasi ini tanpa server dan tanpa layanan berbayar, jadi fitur ini ditunda sampai ada
  keputusan pemilik soal server.

## 11. Hukum (gate)

Mesin: `node tools/test-gym-card-engine.mjs` (SIM=4000 untuk rilis). Layar: `QA_BASE=http://127.0.0.1:<port>
node tools/qa-prd81-gym-card.mjs` (puppeteer, ketukan nyata, 5 ukuran). Hasil di bagian 14.

| Hukum | Klaim | Bukti |
|---|---|---|
| K1 | gt-engine.js dan gt-cards.js tidak berubah | `git diff HEAD` kosong |
| K2 | anak 80 % benar, 4,5-9,5 dtk: pemula 70-85 %, penantang 55-70 %, juara 40-55 %; median 8-14 putaran; batas putaran < 2 % | simulasi |
| K3 | salah = 1; benar = total +2 / +1 / +0 menurut waktu; jawaban salah yang cepat tetap 1 | uji langsung |
| K4 | 324 pasangan tipe mengikuti `calcTypeMult` | semua pasangan |
| K5 | membuang satu jenis kartu bantuan menggeser menang ≤ 8 poin | simulasi |
| K6 | 2.000 seed: perintah ilegal tidak mengubah apa pun, id ganda diabaikan, tangan ≤ 7, bintang 0-4, tak ada HP/LP negatif, semua duel selesai, deterministik | simulasi |
| K7 | duel penuh selesai dengan ketukan nyata di 390x844, 844x390, 800x1280, 1280x800, 320x568 | browser |
| K8 | pemilih mode menampilkan dua mode; Pertarungan Pokémon membuka daftar gym lama | browser |
| K9 | muat ulang di tengah duel → Lanjutkan → keadaan sama persis; setelah hasil, simpanan duel kosong | browser |
| K10 | cahaya kartu mengikuti jari (lapisan ada, `--ry` > 4°, `--lx` > 80 %) | browser |
| K12 | tidak ada teks terpotong, tidak ada geser samping, target ≥ 48 px, 0 emoji, 0 galat halaman | browser, tiap langkah |
| K13 | adil: semua jagoan sama, kartu bantuan sama urutannya, skill sama ≈ 50 %, anak akurat+cepat ≥ 85 % lawan juara, anak tidak akurat+lambat ≤ 25 % lawan pemula, kecepatan ≥ 20 poin, benar/salah ≥ 30 poin, elemen 3-25 poin dan lebih kecil dari keduanya | simulasi |
| K15 | cut-in evolusi menampilkan pelatih (gerak penuh), tanpa cut-in saat gerak dikurangi; HUD menampilkan dua wajah | browser |
| K14 | evolusi: 2 tahap lewat jawaban benar, +2 HP tiap tahap, bentuk mengikuti rantai → Mega/Gigantamax → aura; terjadi di permainan nyata | mesin + browser |

## 12. Berkas
- `games/gym-mode.js`: pemilih mode Gym.
- `games/gym-card.js`: semua layar Duel Kartu, gerak, soal, simpanan.
- `games/gym-card.css`: kartu, meja, layar mulai, efek, ikon hidup.
- `games/gc-engine.js`: aturan.
- `games/data/gc-cards.js`: kartu, dek, angka sama untuk semua jagoan.
- `games/data/gc-evo.js` (dibuat) + `tools/build-gc-evo.mjs`.
- `games/vendor/fastnoiselite/` (MIT, v1.1.1, sha256 dipaku) + `tools/test-vendor-fastnoiselite.mjs`.
- Gate: `tools/test-gym-card-engine.mjs`, `tools/qa-prd81-gym-card.mjs`.
- Dipakai ulang: `vfx-poke.js` / `vfx-engine.js` (efek serangan), `SFXEngine.playMoveByType`, `makeMathQuestion`,
  `calcTypeMult`, `pokeSpriteAlt2`, `avatarScopedGet/Set`, latar gym.

## 13. Batas jujur
- **Gambar Mega dan Gigantamax asli tidak ada di aset lokal** (hanya 1025 gambar spesies). Tahap puncak memakai gambar
  spesies terakhir dengan efek Mega/Raksasa. Gambar asli perlu diunduh; menunggu keputusan pemilik.
- Kecepatan menguntungkan anak yang sudah lancar membaca angka. Batas 4 dan 8 detik dipilih untuk anak 6 tahun dan
  belum diukur pada anak sungguhan.
- Simulasi memakai model anak sederhana (peluang benar tetap, waktu acak dalam rentang). Pita K2 adalah rancangan.
- Lawan Teman hanya satu perangkat; layar serah HP mengandalkan kejujuran anak.
- Tebak Tipe masih memberi +1 dari pengetahuan tipe (elemen, pengaruh kecil). Soal tipe tidak diberi waktu.
- Pertarungan Pokémon lama tidak ikut aturan adil; hanya Duel Kartu.

## 14. Hasil (2026-12-12)
- Mesin (`SIM=400`, cepat): 36 lolos, 0 gagal. Skill sama: sisi 0 menang 51,0 %. Akurat+cepat lawan juara 89,5 %.
  Tidak akurat+lambat lawan pemula 6,5 %. Cepat 80,7 % vs lambat 44,5 % (36 poin). Benar 95 % 82,7 % vs 55 % 24,8 %
  (58 poin). Elemen semua kuat 70,8 % vs semua lemah 56,3 % (14,5 poin). K2: pemula 78,5 %, penantang 61,3 %, juara
  44,3 %, median 12 putaran, batas 0,0 %. K5 terbesar 4,0 poin (Perisai).
- Browser 390x844 + 844x390: 43 lolos, 0 gagal; duel penuh selesai (288 dan 80 langkah), evolusi sampai tahap 2 di
  permainan nyata, Lawan Teman menyerahkan giliran 3 kali dengan dua sudut pandang.
- Merah dulu: gate layar gagal di versi sebelum perbaikan (target 44 px tombol Keluar, baris jurus 28 px, duel tidak
  selesai dalam 400 langkah); gate mesin K2 gagal pada angka awal (menang 67/41/31 %) dan K13 elemen gagal pada ±1
  untuk tipe lemah (26,3 poin) sebelum tipe lemah dibuat 0.

## 15. Perbaikan pemilik 2026-12-13 (v65.96)
Keluhan pemilik dan jawabannya:
- "pemain 1 tetap di bawah dan pemain 2 di atas": Lawan Teman memakai kursi tetap seperti Garasi Tempur. Pemain 1 di
  bawah, pemain 2 di atas dengan baki kartu, HUD dan kartunya diputar 180 derajat. Saat giliran ganti, hanya baki
  yang menyala yang berganti, dan soal serta banner diputar ke pemain yang sedang main. Layar "Berikan HP" dihapus.
  Ketukan pada kartu pemain lain tidak berbuat apa-apa.
- "setelah mode kartu langsung pilihan pvp atau adventure": Duel Kartu dibuka di pilihan mode. Petualangan: tim,
  lalu gym. Lawan Teman: nama pemain 1 dan 2 (maks 12 huruf) dan wajah, lalu tim pemain 1, lalu tim pemain 2.
  Nama dan wajah disimpan di `save.pvp`.
- "tidak ada gambar avatar trainer": wajah dipilih dari 6 trainer dan 3 tokoh berhijab milik aplikasi (aturan
  hijab). Wajah dipotong ke kepala.
- "healthbar sangat kurang": bar HP kartu lebih tebal dan bertulis "HP x / y"; bintang tenaga di kedua HUD.
- "kartu saya tiba-tiba ganti": KO jatuh abu-abu dengan banner "X pingsan!", lalu "<pemain>: maju, Y!".
- "kena serangan tapi healthbar tidak berkurang": mesin benar (simulasi 400 duel, 5639 serangan, 0 selisih HP).
  Sekitar 3 % serangan ditahan penuh oleh Perisai, dan dulu hanya tertulis "0 (diserap 1)". Sekarang ada banner
  "Perisai X menahan serangan!". Kasus lain yang sama tampaknya adalah KO lalu jagoan baru penuh HP, dan itu
  sekarang diumumkan.
- "tidak ada backsound": duel memakai lagu gym Pertarungan Pokemon dengan volume 25 %, mengikuti setelan Suara,
  berhenti di layar hasil, saat keluar, dan saat tab disembunyikan.
- Pemilih tim lama tidak lagi muncul otomatis di atas pilihan mode. Pada kunjungan pertama, ia dibuka saat
  Pertarungan Pokemon dipilih.

Gate `qa-prd81`: 146 lolos, 0 gagal di 5 ukuran. Hukum baru dan buktinya:
- Mode muncul pertama.
- Nama dan wajah, lalu tim per pemain.
- Kursi tetap selama minimal 3+3 giliran tanpa layar serah.
- Soal pemain 2 diputar.
- Kartu pemain lain mati.
- Angka dan bar HP sama dengan state di setiap jeda.
- Ada banner KO dan "maju".
- Lagu gym diputar dengan volume 20-30 %.

Semua hukum baru merah pada mutasi (volume 0,6, teks KO diganti, soal tidak diputar, bar HP dipaku penuh) atau pada
kode lama (mode tidak muncul pertama).

## 16. Banner lewat dan evolusi asli (v65.97, owner 2026-12-13)
- "ada pokemon kalah itu ada banner lewat K.O, atau event-event lainnya": pita miring selebar layar dengan garis
  laju lewat dari kiri ke kanan, berisi kata besar dan satu baris keterangan. Ada untuk:
  - K.O. (merah);
  - SANGAT EFEKTIF (jingga);
  - DITAHAN (perisai, biru);
  - KOMBO x (3 benar berturut-turut);
  - BANGKIT;
  - BONUS KARTU (sesudah K.O.);
  - CUACA;
  - TERTIDUR.
  Di Lawan Teman tulisannya diputar ke pemain yang bersangkutan.
- "jangan evolusinya sekedar super" dan "ada mega tapi gambar nggak berubah": tahap evolusi kini selalu punya
  gambar baru:
  - spesies berikutnya yang asli, atau
  - bentuk Mega atau Gigantamax spesies itu, dengan gambar resminya.
  - Sumbernya PokeAPI/sprites official-artwork, diunduh dengan izin pemilik 2026-12-13: 111 bentuk (85 Mega, 26
    Gigantamax), webp di `assets/Pokemon/forms/`, 2,9 MB. Datanya `games/data/gc-forms.js`, dibuat oleh
    `tools/build-gc-forms.mjs`.

  Kalau tidak ada bentuk lagi, tahapnya jadi "KEKUATAN NAIK!" dengan nama dan gambar tetap (tidak disebut evolusi).
  Kekuatan per tahap tetap sama untuk semua spesies, jadi keseimbangan tidak berubah (K2 juara 41,4 %).
  "Super X" dan "Raksasa X" dihapus. Enam kartu tim Mega (Charizard X, Venusaur, Blastoise, Gardevoir, Lucario,
  Gengar) kini memakai gambar Mega aslinya.
- "kartunya berganti padahal belum serang": mesin memberi keadaan akhir, jagoan pengganti sudah di arena, dan dulu
  tampilan menggambarnya sebelum K.O. ditampilkan. Kini jagoan yang pingsan tetap di arena dengan HP 0 sampai pita
  K.O. selesai, baru penggantinya maju. Pergantian jagoan oleh pemain atau lawan diumumkan dengan pita "GANTI JAGOAN!".
- "pokemon jangan keluar dari frame saat menyerang": klon yang terbang keluar kartu dihapus. Pokemon menyentak
  sedikit di dalam jendela kartunya, 7 px ke arah lawan.
- Hukum mesin K14:
  - rantai Charmander, Charmeleon, Charizard, lalu Mega Charizard X;
  - setiap nama baru membawa gambar yang ada;
  - 6 kartu tim Mega punya gambar.

  Merah ketika folder gambar disingkirkan: 6 kartu hilang.
- Hukum layar:
  - saat setiap K.O., arena masih menampilkan jagoan dengan HP 0. Merah ketika penahan dimatikan: HP 8, pengganti
    sudah tampil;
  - 0 klon terbang. Merah pada v65.96: 6 klon dalam 323 langkah.
- Gate layar: pita K.O. pada setengah waktunya menutup layar dengan katanya di dalam layar, dan ada minimal 2 jenis
  pita. Merah pada v65.96 (tidak ada pita) dan pada easing satu kurva (pita sudah keluar 329 px di tengah waktu).

## 17. Akhir pertandingan, pilih jagoan, kartu lurus, wajah utuh (v65.99, pemilik 2026-12-13)

**Akhir pertandingan**

Pemilik: "setelah melawan pokemon legendaris pertandingannya harusnya sudah selesai, perhitungan akhir + bonus, 2-3 detik
perayaan pemenang, terus ke menu awal."

- Layar hasil kini adalah hitungan akhir per pemain: LP sisa + bonus Legenda = total.
- Pemenang ditentukan oleh total. Kalau total seri, pemenang duel yang dipakai.
- Lencana gym tetap dari kemenangan duel.
- Perayaan berjalan 3 detik: judul pemenang, konfeti, dan bilah waktu.
- Sesudah itu menu awal muncul sendiri. Tombol "Main lagi", "Duel lagi", "Ganti gym", dan "Menu" dihapus.

**Pilih jagoan sesudah K.O.**

Pemilik: "saat KO harusnya pemain bisa memilih Pokemon mana yang akan dikeluarkan."

- Kalau di tangan ada 2 jagoan atau lebih, giliran berhenti di fase mesin `promote`.
- Layar "Pilih jagoan berikutnya" menampilkan kartu tiap jagoan: HP saat masuk, tipe, dan jurus. Nama lawan juga ditampilkan.
- Kalau hanya ada 1 jagoan, atau jagoan hanya ada di dek, jagoan itu masuk sendiri seperti dulu.
- Komputer memilih yang pertama, sama dengan aturan lama. Keseimbangan tidak berubah (K2 juara 41,4 %).

**Tidak ada kilasan sebelum serangan**

Pemilik: "pokemon ganti sebelum projectile/perhitungan, sekilas aneh."

- Penyebab: tampilan digambar ulang dengan keadaan akhir mesin sebelum animasi berjalan.
- Kini tiap kursi menahan tampilannya (HP, LP, kartu arena) sampai event-nya diputar:
  - HP dan LP turun saat serangan kena;
  - jagoan yang pingsan tetap di arena dengan HP 0 selama pita K.O.;
  - slot kosong sampai jagoan baru diumumkan "maju".

**Kartu lurus**

Pemilik: "layout kartunya berhadapan lurus, tidak perlu diagonal; yang diagonal saat sesi bonus."

- Layar tegak: kedua kartu satu kolom di kanan, kedua HUD di kiri. Kolom di tengah akan tertutup HUD di HP 320-390 px.
  Pemilik 2026-12-15 (digambar di screenshot): "LP vertical (dan nggak terlalu panjang) dan tetap pokemonnya saling
  berhadapan". Di layar tegak (Petualangan) setiap HUD berdiri tegak di kolom kiri, sejajar kartunya sendiri (HUD
  lawan di samping kartu lawan, HUD kita di samping kartu kita); bar LP berjalan dari bawah ke atas; lebar HUD <= 33 %
  layar; kartu membesar sesuai tinggi arena. Di HP pendek (tinggi <= 700 px) angka LP berdiri di samping bar.
  Gate `qa-prd81` H1: HUD lebih tinggi dari lebarnya, lebar <= 40 % layar, bar LP tinggi >= 3x lebar, HUD di kiri
  kartunya dan bertumpang tinggi >= 50 %, dua HUD tidak bertumpuk. Merah di v65.99p: 390x844 HUD 234x72, bar 127x12.
- Tanpa dialog "Cara main 1/3" (pemilik 2026-12-15: "gak usah ada kotak dialog petunjuk main 1/3 nggak perlu itu").
  Kartu yang menyala sudah menunjukkan langkah berikutnya. Gate `qa-prd81` T1: 0 dialog; merah di v65.99p: 3.
- Layar lebar: kedua kartu satu kolom di tengah, kartu lawan di atas, kartu kita di bawah. Sebelumnya satu baris
  berdampingan; pemilik 2026-12-15: "kok masih samping-sampingan? tidak berhadap-hadapan". Lawan Teman sudah begini
  sejak v65.99l. Gate `qa-prd81`: satu kolom (selisih pusat <= 4 px) dan lawan di atas, di semua ukuran.
- Legenda Mengamuk tetap diagonal.

**Avatar**

Pemilik: "avatarnya terpotong nggak bagus, nggak perlu pilihan avatar perempuan."

- Tinggal enam trainer laki-laki. Wajah perempuan yang tersimpan diganti ke wajah bawaan kursinya.
- Setiap sprite trainer punya kotak kepala-bahu sendiri di `games/data/gc-faces.js`, dibuat oleh
  `tools/build-gc-faces.py`:
  - 6 diatur tangan;
  - 50 diukur dari kepala;
  - 3 dengan rambut atau topi tinggi digeser ke bawah;
  - lembar kontaknya sudah diperiksa.
- Sprite piksel digambar tajam.
- Wajah gym leader di HUD memakai potongan yang sama.

**Hukum baru**

Hukum qa-prd81 berikut merah di v65.98 (8 gagal) lalu hijau:
- HP target saat serangan kena (kode lama: 4 dari 8 serangan sudah digambar lebih dulu, termasuk HP 8 pengganti);
- hitungan akhir tanpa tombol main lagi;
- kembali ke menu dalam 4,5 detik;
- pilihan jagoan;
- kartu lurus di petualangan dan PvP;
- enam wajah dengan potongannya.

Hukum mesin K16: fase `promote` hanya menerima jagoan di tangan, dan pilihan terakhir benar-benar masuk.

## 18. Mekanik: ruang untuk bertahan dan berevolusi (v65.99, pemilik 2026-12-13)

Pemilik: "HP dan serangan sama, membuat tidak ada kesempatan Pokemon untuk bertahan dan melakukan evolusi. Improve mekanik
dan meta."

| | Lama | Baru |
|---|---|---|
| HP jagoan | 8 | 14 |
| Jurus | 3 (1 bintang), 8 (2 bintang) | sama |
| Pukulan terbaik jagoan baru | 8 + 2 cepat = 10 = HP penuh | 8 + 1 tipe + 2 cepat = 11 < 14 |
| Evolusi | tiap 2 jawaban benar, +2 HP | tiap 1 jawaban benar, +3 HP |
| LP | 36 | 44 (duel tetap 12-13 giliran) |
| AI pemula, ketepatan | 0,68 | 0,60 (pemula kembali ke pita 70-85 %) |

Akibatnya (simulasi 300-1.500 duel):
- K.O. sekali pukul dari HP penuh turun dari 447 dari 1.573 K.O. menjadi 0.
- Median pukulan sampai tumbang naik dari 2 menjadi 4-5.
- Rata-rata ada 3,5 evolusi tahap 2 per duel.
- Lebih banyak jagoan maju per duel, sehingga pilihan jagoan sesudah K.O. benar-benar terpakai.
- Kecepatan dan jawaban benar tetap menentukan.

Keseimbangan K2 (anak 80 % benar):

| Level | Menang | Pita |
|---|---|---|
| pemula | 80,5 % | 70-85 % |
| penantang | 63,3 % | 55-70 % |
| juara | 48,3 % | 40-55 % |

Median duel 12-13 giliran, 0 % habis waktu.

Hukum mesin K17: tidak ada K.O. sekali pukul dari HP penuh, median ≥ 3 pukulan sampai tumbang, dan ≥ 2 evolusi
jagoan anak per duel. K17 merah di angka lama, hijau di angka baru.

### Intip kartu lawan (v65.99v)

Di ponsel mendatar (844x390) kartu arena hanya ~78 px lebar karena kedua kartu ditumpuk dalam satu kolom (keputusan
pemilik: berhadapan, bukan berdampingan). Nama jurus dan angkanya tidak terbaca.

Ketuk kartu lawan di arena untuk membuka salinan besar kartu yang sama (HP, bintang, jurus) dengan tombol Tutup.
Intip hanya membaca: bisa dibuka di giliran siapa pun, tidak terbuka saat animasi berjalan atau saat overlay lain
terbuka. Di ponsel mendatar tombol Tutup ada di samping kartu.

Hukum M19 (`qa-prd87`): salinan >= 1,6x lebar kartu arena (atau >= 60 % lebar layar bila kartu arena sudah besar),
muat di layar, Tutup >= 48 px dan menutupnya. Merah sebelum fitur: tidak ada salinan (kartu 78 px).

## 19. 81b: Buku Kartu, Paket Kartu, Tim Buatanku (v66.0i, 2026-12-16)

Pemilik: "Game kartu pokemon selesaikan. Improve more lebih jauh lebih bagus dan keren." Lalu: "Buku kartu kok cuma
500an, harusnya database pokemon ada 1000an."

**[ANAK] Buku Kartu.** Poster ketiga di layar mode (di bawah dua poster saat tegak, kolom ketiga saat miring): kipas tiga
kartu terakhir, "n / N". Isinya setiap spesies di database permainan (`POKEMON_DB` di `game.js`, 1.024 spesies) dalam
urutan Pokédex, ditambah 7 bentuk yang hanya ada di tim gym: 1.031 slot. Kartu yang dimiliki: bingkai warna tipe,
gambar, nama, nomor Pokédex, jumlah salinan; ketuk = kartu besar. Yang belum: siluet gelap dengan nomornya, bukan tombol.
- `games/data/gc-dex.js` dibuat oleh `tools/build-gc-dex.mjs` dari `POKEMON_DB` (halaman Gym tidak memuat `game.js`);
  CI menjalankan `--check` agar daftar tidak basi.
- Gambar slot memakai thumbnail `pokemondb_hd_alt2/thumb/` (1.024 berkas, 4,8 MB, dimuat malas), dan
  `content-visibility: auto` agar 1.031 slot tidak digambar sekaligus.

**[ANAK] Awal.** Anak mulai dengan kartu tim yang sedang dipakai, ditambah tim setiap gym yang lencananya sudah didapat
sebelum 81b (anak lama tidak kehilangan apa-apa).

**[ANAK] Paket Kartu.** Setelah perayaan menang Petualangan: 3 kartu tertutup. Dua dari tim gym yang dikalahkan (yang
belum dimiliki lebih dulu; baru setelah seluruh tim gym itu terkumpul, salinan). Satu kartu liar dari seluruh database,
selalu spesies yang belum dimiliki selama masih ada; jadi setiap slot Buku Kartu bisa terisi. Ketuk satu kartu =
berbalik 3D (640 ms), kartu baru diberi cahaya emas dan pita BARU, bunyi bintang (baru) atau koin (salinan). "Buka semua"
membalik bergiliran. Sesudah semua terbuka: Selesai atau Buku Kartu. Gerak dikurangi: tanpa balik dan tanpa denyut.
Lawan Teman tidak memberi paket (dua anak di satu perangkat berbagi satu simpanan).

**[ANAK] Tim Buatanku.** Di layar pilih tim, ubin "Susun timmu": pilih tepat 6 dari kartu yang dimiliki (Simpan baru
aktif pada 6), lalu ubin "Tim Buatanku" muncul dan terpilih. Dipakai di Petualangan dan Lawan Teman.

**Simpanan.** `album: {slug: salinan}` dan `mine: [slug x6]` di `dunia-gymcard-v1` yang sama (per anak).

**Hukum** (`tools/qa-prd81b-album.mjs`, di CI):

| Hukum | Klaim | Bukti |
|---|---|---|
| B1 | album = setiap spesies database (>= 1.000), anak baru memiliki tim yang dipakai, poster "n / N" | 6 dimiliki dari 1.031, database 1.024 |
| B2 | menang gym → paket 3 tertutup: 2 dari tim gym + 1 liar dari database; baru = min(2, kartu tim yang belum dimiliki) + 1; album bertambah tepat sebanyak itu | Misty: 6 → 9 (2 tim + 1 liar) |
| B3 | ketukan nyata membalik; BARU pada kartu baru; lalu Selesai + Buku Kartu | 3 terbalik, 3 BARU |
| B4 | album tetap setelah muat ulang; satu gym memberi seluruh timnya sebelum salinan; kartu liar selalu spesies baru | 9 → 9; 6 paket Misty: N0N0N0w ×2, lalu o1o1N0w ×4 |
| B5 | satu slot per kartu katalog; dimiliki = tombol >= 48 px membuka kartu besar; belum = siluet bukan tombol | 1.031 slot |
| B6 | Simpan hanya pada 6; jagoan duel = 6 pilihan; angka sama dengan semua kartu | MON_HP, serangan sama |
| B7 | 390x844, 844x390, 1280x800, 320x568: tidak ada teks terpotong (juga oleh bingkai), geser samping, target < 48 px, emoji, galat | 0 |

Merah dulu: gate gagal di versi v66.0h (tidak ada Buku Kartu); `qa-prd81-gym-card` kini menuntut Paket Kartu (bukan menu)
sesudah perayaan bila anak menang, menu bila tidak (195 lolos); B1 gagal pada katalog dari tim saja (546 slot, keluhan
pemilik). Probe "terpotong oleh bingkai" gagal saat aturan pindah baris plat poster dilepas ("Lencana 0 / 105" di
844x390 dan 320x568, "Lawan Teman" di 320x568 sudah terpotong sebelum 81b).

**Batas jujur.**
- Semua kartu sama kuat, jadi koleksi tidak mengubah menang/kalah; nilainya mengumpulkan dan memilih tim kesukaan.
- Satu kartu liar per kemenangan: mengisi 1.031 slot butuh ratusan kemenangan. Itu disengaja (koleksi panjang), belum
  diuji pada anak sungguhan.
- Hasil duel di gate dibuat menang lewat test seam `_result()` setelah duel asli dimulai; satu duel penuh dimainkan
  oleh `qa-prd81-gym-card.mjs`.

## 20. v66.0j: meja kartu (dek dan Buangan), kartu langka, paket tersegel, dua bahasa (2026-12-16..18)

Permintaan pemilik: "Lebih jauh lbh bagus, lebih keren"; "yg ditulis font size itu english, dibawahnya tulisan indo
serangannya font size 40-50 %"; "improve kartu2nya, uiux, skill card effect2, menarik, tcg feature dan ada deck trash
mekanik".

| Fitur | Isi | Angka berubah? |
|---|---|---|
| Nama jurus dua bahasa | nama resmi Inggris di ukuran baris, nama Indonesia di bawahnya 46 % (`gk-en` / `gk-id`); 36 nama Inggris cadangan per tipe (`GCCards.MOVE_EN`) | tidak |
| Kartu langka | 79 legendaris (tier 4 di POKEMON_DB): bingkai emas, kilau melintas, 5 kerlip, label LANGKA; dibuka dengan sinar emas berputar, percikan dan bunyi levelup | tidak (hukum B8b membandingkan HP dan jurus dengan kartu biasa) |
| Paket tersegel | foil warna tipe gym, ujung bergerigi, lencana gym; ketuk = sobek, 3 kartu naik | - |
| Buku Kartu | 10 tab wilayah + Favorit dalam satu baris dengan penanda yang tepi depannya bergerak dulu; cari nama/nomor (ikon melebar jadi kolom); hati favorit berisi cairan merah; kerangka berkilau berubah jadi kartu saat gambar tiba | - |
| Dek dan Buangan | tiap pemain punya dek (jumlah) dan Buangan (kartu teratas + jumlah, bisa diketuk untuk melihat isinya); lawan di Petualangan: di panel HUD-nya | - (aturan dek/buang/kocok ulang sudah di mesin sejak 81a) |
| Efek kartu skill | kartu yang dimainkan naik ke tengah, meja meredup, cahaya + sinar warna efeknya, lalu jatuh ke Buangan; Semangat = bara naik, Serbuk Lemas = debu turun, Lagu Ngantuk = Z melayang, Pusing = cincin bintang, Bintang Ekstra = semburan bintang; K.O. = kartu jatuh ke Buangan; dek habis = kartu terbang dari Buangan ke dek + "KOCOK ULANG!"; tarik kartu = kartu terbang dari dek ke tangan | tidak |

Hitungan Buangan tidak mendahului animasi: `S.th` menahan kartu yang masih terbang (dibuktikan: di tengah animasi 0,
sesudah mendarat 1; sebelum perbaikan sudah 1 saat kartu masih di udara).

Gate: `qa-prd81b-album.mjs` B8a/B8b/B9/B10/B11/B12 (paket tersegel, kartu langka adil, tab wilayah, dua bahasa, cari,
favorit), merah di pohon v66.0i lebih dulu. `qa-prd81-gym-card.mjs` 122/0 dan `qa-prd87-material.mjs` 124/0 di pohon
baru; mesin `test-gym-card-engine.mjs` 40/0 (mesin tidak diubah).

Perbaikan v66.0j yang ditemukan saat membuktikan: di 320x568 panel lawan (kini memuat dek dan Buangan) menimpa panel
pemain 19 px dan menutup angka Buangan lawan; pada potret pendek (tinggi <= 640) bilah LP tegak jadi 10 x 30 px (tetap tegak: H1 menuntut tinggi >= 3x lebar; versi
24 px pertama gagal H1 di CI). Hukum baru
M15h di `qa-prd87-material.mjs`: kedua panel HUD tidak bertumpuk di 6 ukuran (merah 2006 px2 sebelum perbaikan). Baseline
tata letak M15 direkam ulang untuk meja baru (panel lawan lebih tinggi, tangan 8-14 px lebih sempit karena tumpukan).
Baris tab Buku Kartu yang terjepit 14 px: lihat PRD-91 bagian 5.

Ditemukan CI v66.0j (K12, 320x568): kartu di layar "Pilih jagoan berikutnya" mewarisi font kartu overlay (20 px) di kolom
113 px, jadi kartu hanya 5,5em padahal tata letaknya 10em; dengan tiga jagoan nama turun ke 7 px dan tetap terpotong
("Charmand", "Vine W", "Scratc"). Kini font kartu pilih = 10cqw dari kolomnya sendiri (maks 24 px / 3,6vh). Seam K.O.
gate juga memindah jagoan dari dek ke tangan dulu, supaya hukum pilih jagoan selalu punya pilihan (CI 390x844 picks []).

## 21. v66.0k (owner 2026-12-18, tablet)

- Buku Kartu: setiap slot bisa diketuk, termasuk kartu yang belum dimiliki. Kartu keluar dari slotnya tertutup, membesar
  ke tengah, berbalik ke wajahnya, lalu mendarat di panggung bercahaya warna tipe (sinar berputar, butir cahaya naik,
  percikan, kilau melintas). Kartu bisa diseret untuk dimiringkan. Kartu yang belum dimiliki menampilkan pita
  "Belum punya" di atas kartu (gambar tetap utuh) dan cara mendapatkannya. Tutup atau Esc mengembalikan kartu ke slotnya.
  Gate 81b B13.
- Susun timmu: tab wilayah (hanya wilayah yang punya kartu), baris tim 6 slot, Simpan di bilah atas dengan label
  "Pilih n lagi". Ketukan tidak lagi membangun ulang seluruh layar: 0,7-0,9 detik per ketuk pada 1.031 kartu (CPU 4x)
  menjadi 2-11 ms. Gate 81b B14.
- Lawan Teman: pemenang tampil di pita merah-emas besar dengan wajah dan nama, sekali untuk tiap sisi meja (satu
  diputar 180 derajat). Perayaan diperpanjang dari 3 ke 6 detik. `result()` kini hanya berjalan sekali per duel;
  panggilan kedua sebelumnya menggambar pita ganda dan membaca `players` dari null. Gate 81b B15.
- Nama "Farfetch'd" dan "Sirfetch'd" tampil sebagai `&#39;`: `build-gc-dex.mjs` kini mengurai entitas HTML. Gate 81b B16.

## 22. v66.1 (owner 2026-12-18): saring tipe di Susun timmu, Kartu Taktik (PRD-92)

- Susun timmu: baris chip tipe (pilih satu atau beberapa, misalnya Air + Naga) menyaring kartu milik anak; "Semua
  tipe" menghapus saringan; jumlah kartu yang tampil ditulis ("57 kartu: Air + Naga"). Gate `qa-prd81b-album` B17.
- Kartu non-Pokemon: lihat [PRD-92](PRD-92-kartu-taktik.md). Aturan adil berubah dari "kartu bantuan sama, urutan
  sama" menjadi "anggaran sama" (10 kartu, paling banyak 20 poin, jagoan di posisi dek yang sama). Band K2 bagian ini
  tetap terpenuhi dengan gym memakai dek gaya tipenya (PRD-92 M3).
