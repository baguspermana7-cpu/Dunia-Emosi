# PRD-83: Legenda Mengamuk, babak bonus di akhir Duel Kartu

Status: dibangun (2026-12-13). Kode `games/gym-legend.js` + `gym-legend.css`, sheet `assets/legend/*.webp` +
`games/data/legend-sheets.js`, gate `tools/qa-prd83-legenda.mjs` (+ L1 dan kristal L6 di `qa-prd81-gym-card`).

Asal permintaan (pemilik, 2026-12-12):
- seperti Garasi Tempur, di akhir ada monster besar mengamuk, babak bonus soal cepat-cepatan;
- monsternya Pokémon legenda yang mengamuk;
- ukurannya sekitar 3 kali Pokémon pemain, tidak terlalu besar;
- Pokémon pemain 1 di pojok kiri bawah, Pokémon pemain 2 di kanan atas;
- setiap soal terjawab, keluar serangan proyektil acak ke legenda;
- ada efek bangunan atau bebatuan runtuh acak;
- ada efek khas legenda itu, misalnya Zapdos memunculkan petir acak.

## 1. Kapan muncul [ANAK]
- Setelah setiap Duel Kartu selesai (menang, kalah, atau seri), sebelum layar hasil.
- Dua pemain ikut:
  - Petualangan: anak dan pemimpin gym (komputer);
  - Lawan Teman: Pemain 1 dan Pemain 2.
- Babak ini tidak mengubah hasil duel dan lencana. Hadiahnya terpisah (bagian 6), jadi duel tetap adil.

## 2. Siapa legendanya
Satu dari 25 legenda, dipilih menurut tipe utama gym (Petualangan) atau tipe tim Pemain 1 (Lawan Teman). Kalau ada
beberapa yang cocok, dipilih bergantian menurut jumlah duel yang sudah dimainkan.

Daftar = 25 legenda di aset pemilik. Urutan grid 5×5 di video, baris demi baris: Articuno, Zapdos, Moltres, Mewtwo,
Raikou / Entei, Suicune, Lugia, Ho-Oh, Regirock / Regice, Registeel, Latias, Latios, Kyogre / Groudon, Rayquaza,
Dialga, Palkia, Giratina / Reshiram, Zekrom, Zacian, Zamazenta, Eternatus.

| Tipe | Legenda | Efek khas |
|---|---|---|
| Listrik | Zapdos, Raikou, Zekrom | petir acak dari langit, kilat layar |
| Api | Moltres, Entei, Ho-Oh, Reshiram | hujan bara, tiang api |
| Air | Suicune, Kyogre, Palkia | hujan deras, pusaran air |
| Es | Articuno, Regice | salju, pecahan es jatuh |
| Tanah, Batu | Groudon, Regirock | tanah retak, paku batu |
| Psikis | Mewtwo, Latias, Latios, Lugia | cincin psikis, benda melayang |
| Naga | Rayquaza, Giratina | sabetan angin, kilat hijau / asap gelap |
| Baja | Dialga, Registeel | serpihan logam, cahaya waktu |
| Peri, Petarung | Zacian, Zamazenta | kilau tajam, gelombang perisai |
| Racun, Gelap | Eternatus | layar meredup berdenyut, asap racun |
| Lainnya | menurut tipe terdekat di atas | gelombang kejut |

## 3. Tata letak [ANAK]
```
+--------------------------------------------+
| [panel Pemain 2: soal + 3 jawaban] (dibalik 180° di Lawan Teman)
|                          Pokémon P2 (kanan atas)
|  nyawa legenda ==============              |
|              LEGENDA (3x Pokémon pemain)   |
|        reruntuhan jatuh, efek khas         |
| Pokémon P1 (kiri bawah)                    |
|   [cincin waktu 20]                        |
| [panel Pemain 1: soal + 3 jawaban]         |
+--------------------------------------------+
```
- Ukuran Pokémon pemain: 16 % dari sisi pendek layar (minimal 64 px, maksimal 150 px).
- Ukuran legenda: 3 × ukuran Pokémon pemain, tidak pernah melebihi 92 % lebar atau 60 % tinggi layar.
- Pokémon yang dipakai: jagoan aktif masing-masing pemain di akhir duel (bentuk evolusinya), atau jagoan pertama
  di tim kalau tidak ada yang aktif.
- Petualangan: panel atas berisi chip komputer "sedang berpikir…" dan skor, bukan soal.
- Lawan Teman: panel atas dibalik agar Pemain 2 yang duduk di seberang bisa membaca.

## 4. Jalannya babak
1. Pembuka (1,6 s): layar meredup, guncangan, spanduk "AWAS! <LEGENDA> MENGAMUK!", hitung mundur 3-2-1.
2. 20 detik soal cepat. Soal dari `makeMathQuestion` (tingkat sama dengan duel), 3 pilihan.
3. Jawaban benar:
   - Pokémon pemain menembakkan proyektil acak ke legenda: tipe Pokémon itu (60 %) atau tipe acak (40 %), dari
     `VFX.Poke.launch`;
   - legenda terdorong, berkedip putih, nyawanya turun;
   - angka +poin naik;
   - 3 benar beruntun = KOMBO, poin ganda dan proyektil besar.
4. Jawaban salah: legenda balas menyerang pemain itu (kilat merah di sudutnya, guncangan kecil), kombo hilang.
5. Sepanjang babak, legenda mengamuk:
   - setiap 1,4-2,6 s ada reruntuhan acak: 3-6 batu atau potongan bangunan jatuh dari atas, berputar, pecah jadi debu
     di lantai, layar bergetar;
   - setiap 1,1-2,2 s muncul efek khas sesuai tabel bagian 2;
   - legenda bernapas (skala 1 ↔ 1,03) dan sesekali mengaum: maju, kilat warna tipe.
6. Akhir: nyawa legenda habis → "<Legenda> tenang!"; waktu habis → "<Legenda> pergi…". Skor kedua pemain tampil
   selama 1,8 s, lalu layar hasil duel.

Komputer menjawab dengan kecepatan dan ketepatan tingkatnya (`LEVELS` mesin: pemula 68 % 5,5-10,5 dtk dan
seterusnya), supaya babak bonus adil dengan aturan yang sama.

## 5. Angka
| Hal | Nilai |
|---|---|
| Lama babak | 20 detik |
| Nyawa legenda | 10 pukulan (KOMBO = 2) |
| Poin benar | 1, KOMBO 2 |
| Reruntuhan | tiap 1,4-2,6 detik, 3-6 potong |
| Efek khas | tiap 1,1-2,2 detik |

## 6. Hadiah
- Legenda tenang (nyawa 0) di Petualangan → "Kristal Legenda" +1, disimpan per anak (`legend.crystals`) beserta
  legenda yang pernah ditenangkan (`legend.seen`).
- Skor bonus terbaik disimpan (`legend.best`).
- Tidak menambah bintang lencana gym.

## 7. Gerak
Transform/opacity, ease-out, tanpa pantul. Reduced motion: tanpa reruntuhan dan efek khas, legenda diam, jawaban
benar hanya memberi kilat pudar 150 ms. Semua efek dibuat dan dihapus (tidak menumpuk); jumlah elemen efek dibatasi
60 sekaligus.

| Kejadian | Gerak | Durasi |
|---|---|---|
| pembuka | redup 0 → .55, legenda turun dari atas skala .6 → 1, spanduk | 1600 ms |
| napas | skala 1 ↔ 1,03 | 2400 ms, berulang |
| proyektil | VFX.Poke launch dari Pokémon pemain ke legenda | 300 ms |
| legenda kena | dorong 12 px, putih .4 → 0, angka naik | 380 ms |
| balasan (salah) | kilat merah radial di sudut pemain, guncangan 6 px | 300 ms |
| reruntuhan | jatuh 0 → lantai dengan putaran 90-300°, debu `smoke-puff` | 700-1100 ms |
| petir | garis zigzag putih-kuning dari atas, kilat layar .5 → 0, efek `electric-a` di titik jatuh | 260 ms |
| bara / tiang api | `fire-sparks` / `flamethrower` di lantai acak | 600 ms |
| hujan / pusaran | garis hujan miring, `water-vortex` | 800 ms |
| salju / es | butiran putih, pecahan es berputar jatuh | 900 ms |
| tanah retak | garis retak di lantai, paku batu naik | 600 ms |
| psikis | cincin `gravity` berputar | 700 ms |
| angin | `leaves` melintas | 800 ms |
| hantu / gelap | `smoke-cloud`, layar meredup .25 | 900 ms |
| peri | `sakuras`, kilau | 900 ms |
| baja | serpihan abu-abu berkilau jatuh | 800 ms |
| gelombang kejut | cincin putih membesar | 500 ms |

## 8. Hukum (gate: `tools/qa-prd83-legenda.mjs`)
| Hukum | Klaim |
|---|---|
| L1 | babak muncul setelah duel selesai, sebelum layar hasil, di Petualangan dan Lawan Teman |
| L2 | legenda 2,6-3,4 × lebar Pokémon pemain; Pokémon P1 di kuadran kiri bawah, P2 di kuadran kanan atas |
| L3 | jawaban benar menembakkan proyektil (elemen efek muncul) dan menurunkan nyawa legenda |
| L4 | reruntuhan jatuh dan efek khas tipe legenda muncul tanpa jawaban apa pun dalam 6 detik |
| L5 | legenda dipilih dari tabel menurut tipe; Zapdos memunculkan petir |
| L6 | babak berakhir dalam 20 s + pembuka, lalu layar hasil; kristal tersimpan saat legenda tenang |
| L7 | 0 galat, 0 emoji, target ≥ 48 px, tidak ada geser samping, jumlah elemen efek ≤ 60, di 390x844 dan 844x390 |
| L8 | reduced motion: tanpa reruntuhan dan efek khas |

## 9. Aset dari pemilik (25 legenda, diterima 2026-12-12)
- Berkas: `Legendary25_v2.mp4`, 2000×2000 px, 24 frame, 10 fps (2,4 s berulang), grid 5×5, sel 400×400 px,
  latar biru tua rata `rgb(19,32,58)` (h264, tanpa alfa), legenda bergerak (sayap mengepak) dengan kilau kecil di
  sekitarnya.
- Rencana pemakaian: potong tiap sel menjadi sprite sheet animasi `assets/legend/<slug>.webp` (24 frame), latar biru tua dibuang dengan flood dari tepi plus tepi lembut (bukan colour-key global, supaya bagian gelap
  Zekrom dan Eternatus tidak bolong),
  lalu didaftarkan seperti `GTMonsterSheets` Garasi Tempur.
- Sampai sheet selesai, legenda memakai gambar HD spesies (`pokeSpriteAlt2`), jadi tidak ada gambar rusak.

## 9a. Pemotongan aset (2026-12-13)
- 24 frame × 25 sel dipotong menjadi sheet 6×4 per legenda, sel maksimal 256 px, WebP q84 (total 7,3 MB, ±290 KB
  per legenda; hanya legenda yang muncul yang dimuat).
- Latar dibuang dengan flood dari tepi hanya pada biru tua murni (jarak warna < 16 setelah median 3×3), alfa lembut di
  pita 3 px, warna tepi dilepas dari biru tua (un-premultiply), bintik kilau < 250 px dibuang. Ambang 60 di percobaan
  pertama membuat Zekrom dan Eternatus berlubang (bagian gelapnya tersambung ke tepi); ambang 16 tidak.
- Animasi memakai `GTMonsterAnim` Garasi Tempur (satu loop rAF per legenda, berhenti saat babak ditutup).

## 9b. Hasil (2026-12-13)
| Hukum | Bukti |
|---|---|
| L1 | qa-prd81: babak terlihat sebelum `.gc-result` di permainan nyata, 390x844 dan 844x390 |
| L2 | legenda 3,01-3,03 × Pokémon pemain di 390x844, 844x390, 1000x656; P1 kiri bawah, P2 kanan atas |
| L3 | salah: HP 10 → 10; benar: HP 10 → 9, skor 1, 50-68 node proyektil dan benturan |
| L4/L5 | reruntuhan dan petir Zapdos muncul dalam 6 s tanpa jawaban; pick listrik#0 = Zapdos, api#1 = Entei; 25 sheet ter-decode dengan ukuran benar |
| L6 | babak selesai sendiri dalam ±24,8 s (20 s + pembuka + kartu akhir); menenangkan legenda menambah 1 Kristal Legenda |
| L7 | 0 galat, 0 emoji, tombol jawaban ≥ 48 px, tanpa geser samping, node efek maksimal 12 (batas 60) |
| L8 | gerak dikurangi: 0 reruntuhan dan 0 petir selama 6 s |
| P2 setelah KO | duel sering berakhir dengan jagoan lawan KO (tidak ada yang aktif): babak memakai jagoan terakhir sisi itu; sebelumnya gambar P2 rusak (merah di 390x844 dan 1000x656, `[true,false]`), sekarang kedua gambar termuat di 5 ukuran |

## 10. Batas jujur
- Legenda beranimasi dari sheet pemilik (24 frame, 10 fps); napas, dorong, dan kilat tetap prosedural.
- Komputer menjawab 0,6 × waktu duelnya karena soal bonus lebih pendek; belum diuji pada anak sungguhan.
- Reruntuhan digambar dengan SVG sederhana (batu dan potongan bangunan), bukan aset.
- Belum diuji pada anak sungguhan; 20 detik dipilih sama dengan Monster Rush Garasi Tempur (15 s) ditambah 5 s
  karena ada dua jawaban per soal yang lebih panjang.

## 10. Satu soal untuk dua pemain (pemilik 2026-12-13)
"Kedua pemain muncul pertanyaannya bareng. Cepet2an dan banyak2an jawab." Babak bonus kini memakai SATU soal yang tampil di
kedua panel pada saat yang sama. Ketukan benar pertama mengambil soal (poin, serangan, HP legenda turun); yang lebih lambat
tidak dapat apa-apa. Ketukan salah mengunci pemain itu dari soal itu saja; bila keduanya salah, soal berikutnya datang.
Komputer berlomba pada soal yang sama dengan kecepatan dan ketepatan level mesinnya, dengan bilah berpikir di panelnya.
Kombo pihak lain putus saat soal direbut. Kartu akhir menyebut siapa paling cepat.
Gerbang L9 (qa-prd83): soal dan pilihan sama di dua panel; salah = terkunci, benar sesudahnya tidak dihitung; ketukan benar
pemain lain mengambilnya; soal baru membuka kunci; yang lebih cepat dapat poin, yang lambat tidak. Merah di kode lama
(panel lawan tidak punya soal: `Cannot read properties of null`), hijau 43/0 di 390x844, 844x390, 1000x656.

## 11. Soal masing-masing pemain, tidak berhubungan (pemilik 2026-12-13, menggantikan bagian 10)

Pemilik: "pertanyaan pemain 1 dan 2 saling terhubung, harusnya itu independent, banyak2an tidak berhubungan."

Aturan baru:
- Setiap pemain punya aliran soalnya sendiri.
- Jawaban benar memberi poin dan serangan kepada pemain itu saja, lalu soal berikutnya untuknya datang.
- Jawaban salah hanya membuat pemain itu jeda 0,9 detik.
- Ketukan satu pemain tidak pernah mengubah soal, skor, atau kombo pemain lain.
- Kedua pemain bisa mendapat poin pada saat yang sama.
- Komputer menjawab soalnya sendiri, dengan kecepatan dan ketepatan sesuai level mesinnya.
- Kartu akhir menyebut siapa paling banyak benar.
- Celah uji: `GymLegend.answer(pi)` dan `GymLegend.question(pi)`.

Gerbang L9 (qa-prd83):
- tiap panel punya soalnya sendiri;
- jawaban benar Pemain 2 tidak mengubah soal Pemain 1;
- jawaban salah Pemain 1 tidak mengubah soal maupun skor Pemain 2;
- Pemain 1 mendapat soal baru sesudah jeda;
- dua jawaban benar pada saat yang sama sama-sama mendapat poin.
