# PRD-92 Kartu Taktik: batu evolusi, kondisi (lumpuh, tidur, racun, terbakar), segel bayar LP, kartu miring

Status: rancangan, 2026-12-18. Belum dibangun.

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

## 3. Kartu baru

Semua kartu taktik memakai jatah `SUPPORT_PER_TURN` (2 per giliran) seperti kartu bantuan sekarang.

### 3.1 Batu Evolusi (instant evolusi)

| Kartu | Untuk tipe | Efek |
|---|---|---|
| Batu Petir | electric | jagoan aktif naik 1 tahap sekarang juga |
| Batu Api | fire | sama |
| Batu Air | water, ice | sama |
| Batu Daun | grass, bug | sama |
| Batu Bulan | fairy, psychic, normal, dark, ghost | sama |
| Batu Bumi | ground, rock, steel, fighting | sama |
| Batu Langit | flying, dragon, poison | sama |

- Tahap naik dengan angka yang sama dengan evolusi biasa (`EVO_HP +3`, `EVO_DMG +1`, batas `EVO_MAX 2`). Adil:
  batu hanya mempercepat, tidak menambah.
- Batu hanya bisa dipakai pada jagoan yang tipenya cocok. Kalau tidak cocok, kartu tidak bisa dimainkan dan
  `E.why()` menjawab "Batu Petir untuk jagoan listrik".
- Biaya 1 Bintang Tenaga, supaya batu bersaing dengan menyerang di giliran yang sama.
- Batu tidak bisa dipakai pada jagoan yang sedang miring (lumpuh, tidur, atau disegel).

### 3.2 Kondisi dari serangan

Jurus ke-2 (biaya 2, kerusakan 8) mendapat efek kondisi **menurut tipe**. Efek hanya terjadi kalau jawaban **cepat**
(`speed === 2`), jadi kondisi adalah hadiah kecepatan, bukan nasib.

| Kondisi | Tipe yang memberi | Efek | Tampilan |
|---|---|---|---|
| Lumpuh | electric, steel, dragon | tidak bisa menyerang 1 giliran | kartu **miring**, busur listrik merayap di tepi |
| Tidur | psychic, fairy, normal, ghost | tidak bisa menyerang sampai bangun; di awal giliran: soal, benar = bangun | kartu **miring**, warna redup, gelembung "Z" naik |
| Racun | poison, grass, bug | -1 HP di awal 3 gilirannya | kartu tegak, gelembung hijau dari bawah, angka HP berdenyut |
| Terbakar | fire, ground, rock | jurus -1, -1 HP di awal 2 gilirannya | kartu tegak, bara di tepi, asap tipis |
| Basah | water, ice, flying, fighting, dark | bintang otomatis berikutnya batal | kartu tegak, tetes air, bintang di HUD berkabut |

Aturan:
- Satu jagoan hanya boleh punya **satu kondisi**. Kondisi baru menggantikan yang lama.
- Ganti jagoan (`swapIn` atau Ayo Ganti) menghapus kondisi. Kondisi melekat pada kartu, bukan pemain. `P.poison`
  dipindah menjadi `status.poison`.
- **Bukti keseimbangan** (law K-BAL):
  - simulasi 4000 duel komputer lawan komputer per pasangan tipe;
  - tingkat menang tiap tipe harus 50 ± 3 %;
  - kalau tidak tercapai, efek atau giliran disesuaikan, dan angkanya dicatat di bagian 8.

### 3.3 Segel (bayar LP) dan kartu taktik lain

| Kartu | Biaya | Efek | Lawan alaminya |
|---|---|---|---|
| **Segel Rantai** | bayar 4 LP | jagoan aktif lawan tidak bisa menyerang giliran depan; kartunya **miring** dan dililit rantai emas | Ayo Ganti (jagoan baru tidak tersegel), Penawar |
| Penawar | - | hapus kondisi dan segel jagoanmu | - |
| Peluit Bangun | - | jagoan tidurmu bangun tanpa soal | - |
| Jaring Tarik | 1 Bintang | lawan harus mengganti jagoannya dengan jagoan lain dari tangannya (komputer atau lawan yang memilih) | Perisai Cahaya |
| Cermin | - | kondisi berikutnya yang mengenai jagoanmu berbalik ke penyerang | serangan tanpa kondisi |
| Teropong | - | lihat 3 kartu teratas dekmu dan susun ulang | - |

- **Pusing** (`gc-pusing`, `stun`) disatukan ke Segel Rantai. ID lama tetap dibaca supaya simpanan lama tidak rusak.
  Segel gratis membuat duel sepihak; harga LP adalah pilihan yang diminta pemilik.
- Lagu Ngantuk (`skip`) tetap ada, tetapi diberi tampilan baru: seluruh sisi lawan meredup dan semua kartunya **miring**
  selama giliran yang dilewati.
- Membayar LP tidak boleh menjatuhkan LP sendiri ke 0. Kalau LP tinggal 4 atau kurang, kartu tidak bisa dimainkan, dan
  `E.why()` menjawab "LP-mu tidak cukup".

### 3.4 Kartu miring: aturan tampilan

- Jagoan yang tidak bisa menyerang (lumpuh, tidur, segel, dilewati) diputar 90 derajat:
  - transisi 420 ms ke arah yang sama tiap kali;
  - jurus redup dan tidak bisa diketuk;
  - ikon kondisi besar di tengah;
  - label dua kata ("Lumpuh 1", "Tidur", "Disegel").
- Saat kondisi habis, kartu kembali tegak lalu menyala sekali, tanda bisa menyerang lagi.
- Di slot arena, kartu miring tetap muat: slot sudah 10em x 14em dan kartu miring 14em x 10em. Ukuran kartu diatur
  ulang (`font-size` slot x 10/14) supaya tidak keluar slot. Hukum: kotak kartu miring di dalam slot, 0 px keluar.

## 4. Dua fitur tambahan

### 4.1 Dek Taktik (menyusun kartu non-Pokemon sendiri)

- Layar baru dari Susun timmu, tab "Taktik":
  - anak memilih **10 kartu taktik** dari koleksinya;
  - setiap kartu punya nilai taktik 1-3;
  - batas total **20 poin**;
  - tiap kartu paling banyak 2 salinan.
- Kartu taktik didapat dari Paket Kartu. Paket gym kini berisi 2 jagoan dan 1 kartu taktik. Kartu kejutan tetap
  jagoan yang belum dimiliki.
- **Keadilan**:
  - Aturan "kartu bantuan yang sama dengan urutan sama" diganti **anggaran sama**: kedua sisi selalu 10 kartu dan
    20 poin. Gym punya dek bertema dengan anggaran yang sama (Misty: Basah, Penawar; Lt. Surge: Batu Petir,
    Lumpuh; dan seterusnya).
  - Angka jagoan tetap sama untuk semua.
  - **Keputusan pemilik dicatat**: perubahan aturan adil ini harus disetujui. Bawaannya, jika belum disetujui, Dek
    Taktik hanya berlaku di Lawan Teman, dan Petualangan tetap memakai urutan cermin.
- Tanpa Dek Taktik buatan sendiri, dek bawaan berisi 10 kartu seimbang (sama seperti sekarang ditambah 2 batu yang
  cocok dengan tim).

### 4.2 Jurus Pamungkas (comeback sinematik)

- Muncul sekali per duel, ketika LP pemain tinggal 15 atau kurang **dan** lawan memimpin minimal 10 LP.
- Tombol emas "Pamungkas" muncul di atas jurus. Ketuk untuk mulai rangkaian 3 soal cepat:
  - 3 benar: pukulan 10 (sama dengan pukulan terbaik biasa, 8 + 2, jadi tidak melanggar batas "tidak ada jagoan
    jatuh dalam 1 pukulan" dari HP 14);
  - kurang dari 3 benar: 3 per jawaban benar.
- Hukum keadilan: kerusakan maksimum Pamungkas sama dengan pukulan biasa terbaik. Yang berbeda hanya tontonannya dan
  kesempatan bangkit dari tertinggal jauh. Komputer juga mendapatkannya dengan syarat yang sama.

## 5. Efek yang jauh lebih keren (bagian dari tiap fase, bukan tambahan belakangan)

| Momen | Efek | Teknik (memakai yang sudah ada) |
|---|---|---|
| Batu evolusi | batu melayang dari tangan ke jagoan, retak, pecah jadi cahaya warna tipe, lalu cut-in evolusi yang sudah ada | `GCTableFX` showcase + `evolveFx` + percikan bertipe |
| Lumpuh | 3 busur listrik merayap di tepi kartu miring, kilat kecil acak tiap 1,2 s | SVG path dash + `VFX.Poke` |
| Tidur | kartu redup 30 %, "Z" bulat naik bergoyang, napas pelan (skala 1 ke 1,02) | CSS opacity/transform saja |
| Racun | gelembung hijau keruh naik dari kaki kartu, HP berdenyut tiap tik | partikel DOM (pool 8) |
| Terbakar | bara di 2 sudut bawah, asap tipis, angka -1 merah melayang | partikel + `DuniaFlow` noise (jika WebGL) |
| Segel Rantai | 2 rantai emas melilit silang lalu mengunci (bunyi "klik"), LP pembayar terbang sebagai 4 bola emas dari HUD ke kartu | SVG stroke-dashoffset + jalur bola WAAPI |
| Kartu kembali tegak | putar balik 420 ms, cincin cahaya sekali | WAAPI |
| Jurus Pamungkas | layar menggelap, garis cepat radial, potret jagoan cut-in penuh, 3 soal dengan bingkai emas, pukulan dengan getar layar dan cahaya tipe | `cutIn` + `GCTableFX` + `DuniaFlow` (opsional) |

- Larangan pemilik tetap berlaku:
  - tanpa emoji;
  - tanpa outline putih;
  - tanpa violet, navy, glass, atau neon;
  - tanpa hover lift;
  - tanpa kata "bounce" atau "spring" di teks yang dilihat anak;
  - target ketuk minimal 48 px.
- Racun memakai hijau keruh (`#6E8B2A` sampai `#3E5A14`), bukan ungu.
- `prefers-reduced-motion`: semua efek diganti satu ikon statis dan perubahan opacity. Kartu tetap miring, karena itu
  informasi, bukan hiasan.

## 6. Fase dan hukum (masing-masing merah dulu di pohon lama)

| Fase | Isi | Hukum (gate) |
|---|---|---|
| F1 mesin | kondisi per kartu (`newStatus` + `para`, `sleep`, `burn`, `wet`, `seal`), satu kondisi per jagoan, `P.poison` ke `status.poison`, soal bangun, legalitas dan `why()`, AI memakai kartu baru | `tools/test-prd92-engine.mjs`: K1 tiap kondisi bekerja persis sesuai tabel (berapa giliran, berapa HP); K2 tidak ada lempar koin (seed yang sama = duel yang sama); K3 batu hanya pada tipe cocok, `why()` benar; K4 Segel tidak bisa saat LP 4 atau kurang; K-BAL 50 ± 3 % per tipe (4000 duel); K5 simpanan v66 lama terbaca (Pusing jadi Segel) |
| F2 kartu dan tampilan | 7 batu + 6 kartu taktik di `gc-cards.js`, seni ikon, kartu miring di slot | `qa-prd92-tactics.mjs`: T1 jagoan tidak bisa menyerang = kartu miring 90 derajat dan muat di slot di 5 ukuran; T2 jurus kartu miring tidak bisa diketuk; T3 label kondisi tidak terpotong, minimal 48 px, 0 emoji |
| F3 efek | tabel bagian 5 | T4 tiap efek punya gerak (dua tangkapan berbeda) dan mati di reduced-motion; T5 frame: median saat efek berjalan paling lambat median diam + 4 ms (cara PRD-91 M3) |
| F4 Dek Taktik | layar tab Taktik, poin, paket berisi kartu taktik, dek gym bertema | T6 dek 10 kartu dan 20 poin dijaga (tidak bisa simpan 11 atau 21); T7 paket gym = 2 jagoan + 1 taktik; T8 anggaran kedua sisi sama |
| F5 Pamungkas | syarat, 3 soal, sinematik | T9 muncul hanya jika LP 15 atau kurang dan tertinggal 10 atau lebih, sekali per duel, juga untuk komputer; T10 kerusakan maksimum 10 |

Setiap fase:
- ditambahkan ke `tools/ci-verify.sh` dan `ci-gate-seconds.json`;
- membangun ulang manifest offline;
- menaikkan token;
- dicek di situs live;
- tangkapan layarnya saya lihat sendiri.

## 7. Batas yang jujur

- K-BAL membuktikan keseimbangan **antar tipe** melawan komputer dengan akurasi tetap. Itu bukan bukti untuk anak
  sungguhan, yang menjawab lebih cepat di soal tertentu.
- Dek Taktik mengubah aturan adil yang ditulis pemilik (bagian 4.1). Sampai pemilik setuju, Dek Taktik hanya aktif di
  Lawan Teman.
- Ikon batu dan kondisi dibuat sendiri (SVG). Tidak memakai seni kartu resmi.

## 8. Hasil

(Diisi per fase: angka K-BAL, tangkapan layar, versi.)
