# PRD-100 Duel Kartu: 13 kartu taktik baru (Kartu Jaga, Taktik Kilat, Arena, Alat) dan hadiah menang 6 kartu

Status: rancangan (2026-12-20, revisi 2 sesudah pesan lanjutan pemilik). Dokumen ini tidak mengubah kode.
Terkait: PRD-92 (Kartu Taktik, kondisi, Dek Taktik), PRD-94 (serangan sinematik). PRD-99 (kesulitan AI dan VFX serangan
musuh) ditulis paralel oleh sesi lain: dokumen ini hanya menyediakan titik sambung ke PRD-99 (bagian 8).

## 1. Permintaan pemilik dan keputusan

> "kartu non pokemonnya kurang banyak, coba belajar dari kartu2 yugioh, kartu2 pokemon ... buat 10-15 lagi kartu non
> pokemon. misal ada kartu trap bisa dipasang, biar nggak banyak 1 trap aja bisa dipasang. misal ada seperti mirror
> force, atau ubah pokemon yang mau menyerang jadi bertahan. dll. gunakan symbol yang sangat bagus dan detail, ada
> effect cinematic. dive research"

Pesan lanjutan:
1. "Atau kartu kurangi serangan musuh 1 giliran berikutnya jadi 50%" -> ada kartu yang membuat serangan musuh di
   giliran berikutnya hanya 50 persen (Jubah Redam, bagian 5).
2. "Atau nggak usah deh trap card, atau gimana ya. Kamu aja deh putusin" -> pemilik menyerahkan keputusan.
3. "Dan kalau menang jangan hanya dapat 3 kartu buat aja dapat 6 kartu" -> bagian 9 (Hadiah menang: 6 kartu).

### 1.1 Keputusan: tanpa jebakan tersembunyi, diganti Kartu Jaga yang terlihat
Tidak ada kartu tertutup (face-down). Yang ada adalah **Zona Jaga**: tepat **satu** Kartu Jaga per pemain, dimainkan
**terbuka** di giliran sendiri, aktif di giliran lawan berikutnya, lalu dibuang saat menyala atau saat giliran pemilik
dimulai lagi. Alasan:
1. Anak 5-9 membaca keadaan yang terlihat jauh lebih baik daripada kartu rahasia. Kartu Jaga terbuka menjadi teka-teki
   yang bisa dipecahkan ("ada Dinding Pantul, aku pakai jurus kecil dulu"), bukan kejutan yang terasa curang.
2. Tidak ada informasi tersembunyi baru. AI tidak perlu menebak dan tidak bisa mengintip: "tidak mengintip" benar dengan
   sendirinya, tanpa fungsi `view`, tanpa kartu Kaca Pengintai, tanpa aturan rahasia untuk PvP satu layar.
3. Tanpa rantai dan tanpa jendela balasan: satu zona, satu pemicu, selesai (bagian 4).
4. Kartu mirip Mirror Force dan "ubah penyerang jadi bertahan" tetap ada, hanya terbuka.
Yang dikorbankan: unsur kejutan Yu-Gi-Oh. Penggantinya: permainan membaca-dan-menghindar (lawan bisa mengakalinya), yang
lebih cocok untuk usia ini. Keputusan ini mengikuti pesan pemilik "kamu aja deh putusin"; bila pemilik menginginkan kartu
tertutup kelak, kartu-kartunya bisa dipakai ulang, tetapi mode tertutup butuh penyaring informasi untuk AI dan PvP satu
layar, jadi hanya dikerjakan bila diminta (bagian 11, butir 11).

Tafsir lain: "banyak, 1 aja bisa dipasang" = banyak jenis Kartu Jaga (7), slot satu. "Symbol sangat bagus dan detail" =
ikon SVG buatan sendiri yang lebih rinci dari ikon taktik sekarang, tanpa seni resmi. "Cinematic" = tiap kartu punya
momen pasang dan momen menyala, paling lama 1,2 detik; gerak dikurangi = pudar pendek.

## 2. Temuan: sistem sekarang (dibaca dari kode)

### 2.1 Data kartu (`games/data/gc-cards.js`)
- `SUPPORT` `:44-66`: 20 kartu taktik didefinisikan; hanya 17 yang bisa masuk dek (`PTS`, `:75-77`; Ngantuk, Pusing, Ubah
  Cuaca keluar sejak aturan adil, `:67-71`).
- Aturan dek: `DECK_N 10`, `DECK_PTS 20`, `DECK_COPY 2` (`:78`), `deckCheck` (`:90-101`). Dek siap pakai `PRESET` (`:80-85`),
  gaya gym `GYM_STYLE` (`:86-88`). `C.deck()` (`:185-197`) membagi 6 jagoan, lalu 10 kartu taktik pilihan atau `MIX`.

### 2.2 Mesin (`games/gc-engine.js`, murni, deterministik)
- Aturan adil (`:16-21`) sudah dilonggarkan PRD-92 bagian 4.1 menjadi "anggaran sama". PRD-100 tetap: kedua sisi 10 kartu,
  20 poin.
- `RULES` (`:64-67`): `LP 44`, `SUPPORT_PER_TURN 2`, `HAND_LIMIT 7`, `STAR_MAX 4`, `EVO_MAX 2`, `MAX_TURNS 30`.
- Serangan dua langkah: `attack` hanya membuka soal (`:591-593`, fase `challenge`); `answer` memanggil `resolveAttack`
  (`:453-487`): damage `:457`, perisai `:470-473`, HP dan LP turun `:474-476`, evolusi `:463-467`, kondisi dari jurus kuat
  cepat `:482-485`, lalu `afterHit` (`:489-499`) yang hanya memeriksa K.O. pihak yang dipukul.
- Kondisi: dua slot di kartu, tahan (`para, seal, sleep`; set `HOLD`, `:107`) dan luka (`poison, burn, wet`), `:92-116`;
  `setCond` dipantulkan Cermin (`:118-131`); kebal 1 giliran sesudah lepas tahan (`:132-137`).
- `monState` membuat status baru tiap jagoan masuk (`:145-150`): apa pun yang menempel di kartu harus dibuang saat keluar.
- `check()` menolak perintah dari pemain yang bukan gilirannya (`:249`). `startTurn` mereset jatah (`:394-399`).
- `draw1` mengocok ulang Buangan hanya untuk `cat === 'sup'` (`:324`): kartu baru tetap `cat 'sup'`.

### 2.3 UI
- Ikon kartu taktik: string SVG 64x64 per kunci `effect`: `SUP_SVG` (`games/gym-card.js:273-294`), warna `SUP_COLOR`
  (`:262-263`), pita `SUP_RIB` (`:270-271`), kartu dirakit `supCard` (`:295-301`), cahaya efek `GCTableFX.KIND`
  (`games/gc-table-fx.js:18-27`). Tidak ada generator dan tidak ada gate kelengkapan ikon. Satu-satunya gate warna:
  `tools/qa-prd87-material.mjs:328`.
- Efek: `play(events)` (`gym-card.js:1756-1838`); kasus `support` memanggil `GCTableFX.showcase` 1,5 detik
  (`:1781-1788`, `gc-table-fx.js:67-93`); `effect` (`:114-161`), rantai (`:163-174`), koin LP (`:176-185`); pita `sweep()`
  (`gym-card.js:1548-1561`, gerak dikurangi = pudar 1,1 dtk). `reduced()` membuat efek terbang selesai seketika
  (`gc-table-fx.js:28, 53, 70`).
- HUD `.gc-side` dengan `.gc-lp` dan `.gc-hud-row` (`gym-card.js:969, 976`; `gym-card.css:474-483, 625`).
  **`.gc-field` disembunyikan di meja** (`gym-card.css:463`): tidak ada tempat tampil Arena.
- Layar dek: ubin per kartu (`gym-card.js:733-764`), 48 px (`gym-card.css:49`). Kartu miring = tidak bisa menyerang:
  `COND[..].side` (`gym-card.js:37-38`). Seam uji `GymCard._set` (`:1979`). AI menerima state penuh (`:1377`).

### 2.4 Gate yang ada
`tools/test-prd92-engine.mjs` (F1 2.000 duel dek acak `:228-244`; M1 meta 4 dek, 45-55 persen, 35-65 persen, segitiga
>= 53 persen `:246-267`; M3 gym `:285`), `tools/qa-prd92-tactics.mjs` (5 ukuran `:20`; T3 "17 kartu" `:8`),
`tools/test-gym-card-engine.mjs` K5 (`:222`), `tools/test-poke-signatures.mjs` (pola gate sinematik, pudar 370 ms),
`tools/qa-prd81b-album.mjs` (album dan hadiah), `tools/ci-verify.sh:31-34, 369`.

### 2.5 Celah
| # | Celah | Bukti |
|---|---|---|
| G1 | Tidak ada kartu yang menjaga di giliran lawan; tidak ada titik sambung sebelum soal atau sebelum damage | `:249`, `:591-593`, `:453-487` |
| G2 | Tidak ada sikap Bertahan: hanya kondisi tahan menghentikan serangan, tidak ada pengurang damage yang menempel | `:107`, perisai `:536` |
| G3 | Tidak ada pengurang serangan musuh 50 persen (hanya Serbuk Lemas -2 dan Perisai 2) | `gc-cards.js:50, 46` |
| G4 | Tidak ada kartu yang menempel di jagoan (Alat) | `:145-150` |
| G5 | Tidak ada kartu Arena; gym `field` hanya hiasan (`:201`), cuaca sementara (`:572`) | `gym-card.css:463` |
| G6 | Semua kartu taktik berbagi jatah 2 per giliran; tidak ada aksi gratis | `:64, 270` |
| G7 | Menambah ikon = menyunting 4 peta tangan; tidak ada gate kelengkapan ikon | bagian 2.3 |
| G8 | **Cacat laten**: LP 0 karena racun tidak mengakhiri duel | di bawah |
| G9 | Hadiah menang hanya 3 kartu | bagian 9 |

Bukti G8 (probe saya, hanya baca; `/tmp/claude-1000/-home-baguspermana7/a238e02f-dc84-4433-82d2-f824a5e649b7/scratchpad/lp0.mjs`
memuat berkas asli): jagoan diberi racun dan LP 2; dua giliran racun kemudian keluarannya
`after poison turn: phase turn winner null lp0 1` lalu `after 2nd poison: phase turn winner null lp0 0`. `hurt()`
(`gc-engine.js:351-358`) menurunkan LP tanpa `finish`; `afterHit` hanya memeriksa pihak yang dipukul (`:497`). Pantulan
Kartu Jaga memakai jalur sama, jadi diperbaiki di fase 0.

## 3. Riset

Aturan dibaca dari halaman yang di-fetch pada 2026-12-20. Yang diambil mekanik, bukan nama atau seni.

| Sumber | URL | Aturan yang dikutip | Yang kami ambil | Mengapa cocok anak 5-9 |
|---|---|---|---|---|
| Yu-Gi-Oh Trap Card | https://yugioh.fandom.com/wiki/Trap_Card | "A Trap Card must first be Set and can only be activated after the current turn has finished. After that, it may be activated during either player's turn." Counter hanya bisa dibalas Counter | Pasang di giliran sendiri, menyala di giliran lawan. **Tidak** mengambil sisi tertutup, rantai, dan kecepatan | Satu aturan: "pasang, lalu tunggu". Tertutup dan rantai dibuang (bagian 1.1) |
| Mirror Force | https://yugipedia.com/wiki/Mirror_Force | "When an opponent's monster declares an attack: Destroy all your opponent's Attack Position monsters." | Pemicu "lawan menyerang" + efek yang membalik keadaan -> Dinding Pantul | Satu kalimat; momen "kena kamu!" |
| Magic Cylinder | https://yugipedia.com/wiki/Magic_Cylinder | "negate the attack, and if you do, inflict damage to your opponent equal to its ATK" | Serangan dipantulkan sebagai damage -> rumus separuh | Penyerang dihukum pukulannya sendiri |
| Negate Attack | https://yugipedia.com/wiki/Negate_Attack | "negate the attack, then end the Battle Phase" | Serangan batal, giliran serang berakhir -> Sikap Bertahan | Jelas, tanpa hitungan |
| Book of Moon | https://yugipedia.com/wiki/Book_of_Moon | "...change that target to face-down Defense Position." | Mengubah posisi lawan -> Sikap Bertahan | Persis maksud "jadi bertahan" |
| Posisi tempur | https://yugioh.fandom.com/wiki/Battle_Position | Posisi Serang vs Bertahan; ganti posisi sekali per giliran | Bertahan = tidak menyerang, kena lebih kecil | Dua posisi; kartu miring sudah ada |
| Waboku | https://yugipedia.com/wiki/Waboku | "You take no battle damage this turn." | Ide meredam serangan satu giliran -> Jubah Redam (50 persen, bukan 0) | Menjawab permintaan pemilik |
| Trap Hole | https://yugipedia.com/wiki/Trap_Hole | "When your opponent Normal or Flip Summons a monster with 1000 or more ATK: ... destroy that target." | Pemicu "lawan memasukkan jagoan" -> Lubang Licin (kerusakan kecil, tidak menghancurkan) | Hukuman kecil untuk ganti jagoan |
| Sakuretsu Armor | https://yugipedia.com/wiki/Sakuretsu_Armor | "Target the attacking monster; destroy that target." | Tidak diambil: jagoan tidak pernah dibuang karena kartu | Terlalu keras untuk anak |
| Quick-Play Spell | https://yugipedia.com/wiki/Quick-Play_Spell_Card | "can be activated from the turn player's hand at any point" | Kartu cepat -> Taktik Kilat: tidak makan jatah giliran, tanpa jendela balasan | Tidak ada interupsi |
| Field Spell | https://yugipedia.com/wiki/Field_Spell_Card | "Each player may only control 1 Field Spell Card ... the previous Field Spell Card is sent to the Graveyard" | Satu arena, yang baru menggantikan | Satu tempat, satu label |
| Pokemon Stadium | https://bulbapedia.bulbagarden.net/wiki/Stadium_card_(TCG) | "Only one Stadium card may be in play at any given time, and its effects apply to both players during a game." | Arena untuk dua pihak (adil), terlihat | Simetris dan terbuka |
| Pokemon Supporter | https://bulbapedia.bulbagarden.net/wiki/Supporter_card_(TCG) | "Players are allowed to play only one Supporter card during their turn." | Dua kelas biaya aksi: biasa makan jatah, Kilat gratis tetapi satu per giliran | Dua kelas, bukan tiga |
| Pokemon Tool | https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Tool_card_(TCG) | "Pokémon Tools typically provide a positive effect to the Pokémon it is attached to as long as they remain attached." | Alat menempel di jagoan, hilang saat jagoan keluar | Benda kecil terlihat di kartu |
| Choice Belt | https://bulbapedia.bulbagarden.net/wiki/Choice_Belt_(TCG) | Alat: "The attacks of the Pokémon this card is attached to do 30 more damage..." | Alat penambah serangan -> Sabuk Tekad (+1) | Satu angka |
| Counter Catcher | https://bulbapedia.bulbagarden.net/wiki/Counter_Catcher_(TCG) | "You can play this card only if you have more Prize cards remaining than your opponent." | Kartu bersyarat "hanya bila tertinggal" -> Kejar Poin | Anak yang kalah dibantu |
| Lost Vacuum | https://bulbapedia.bulbagarden.net/wiki/Lost_Vacuum_(TCG) | "...Choose a Pokémon Tool attached to any Pokémon, or any Stadium in play, and put it in the Lost Zone." (biaya: buang kartu lain) | Penghapus alat atau arena dengan biaya -> Sapu Bersih (biaya 2 LP; juga menghapus Kartu Jaga lawan) | Selalu ada jawaban untuk tiap kartu |
| Switch, Escape Rope, Rare Candy, Boss's Orders | https://bulbapedia.bulbagarden.net/wiki/Switch_(TCG) , https://bulbapedia.bulbagarden.net/wiki/Escape_Rope_(TCG) , https://bulbapedia.bulbagarden.net/wiki/Rare_Candy_(TCG) , https://bulbapedia.bulbagarden.net/wiki/Boss%27s_Orders_(TCG) | Switch: "Switch 1 of your Benched Pokémon with your Active Pokémon." Rare Candy: evolusi dari tangan | **Sudah ada** di game ini sebagai Ayo Ganti, Batu Evolusi, Jaring Tarik. Boss's Orders butuh melihat tangan lawan: ditolak | Menghindari kartu ganda |

Ditolak dari riset: sisi tertutup, rantai dan kecepatan Yu-Gi-Oh (maksimal satu jawaban per pemicu), menghancurkan
jagoan, Prize dan Lost Zone. Dunia Pokemon TCG sendiri semua terbuka: Stadium dan Tool terlihat di meja, itu dasar
keputusan 1.1.

## 4. Desain: Zona Jaga

### 4.1 Aturan inti
1. Tiap pemain punya **satu** Zona Jaga. Isinya satu Kartu Jaga terbuka atau kosong.
2. **Memasang** = `playSup` dari tangan di fase `turn`, bila zona kosong dan jagoan aktif ada. Zona selalu kosong di awal
   giliran pemilik (kartu sebelumnya sudah dibuang, poin 5), jadi "satu Jaga per giliran" berlaku sendirinya;
   percobaan kedua ditolak `'guardFull'`.
3. **Biaya pasang**: 1 dari 2 jatah kartu per giliran (`SUPPORT_PER_TURN`, `gc-engine.js:64`), 0 LP, tanpa Bintang,
   tidak memakai serangan. Alasan: Kartu Jaga hanya bertahan satu giliran lawan, jadi harganya satu jatah (bersaing
   dengan Ramuan dan Perisai) sudah cukup; LP juga dipakai sebagai HP total (`hurt`, `:351`), anak yang tertinggal
   tidak dihukum lagi.
4. **Aktif** di giliran lawan berikutnya. **Dibuang** ke Buangan (`P.discard`) pada salah satu: (a) menyala, (b) awal
   giliran pemilik berikutnya (`startTurn`, `gc-engine.js:398`), (c) dihapus Sapu Bersih. Buangan sudah mengocok ulang
   kartu bantuan (`:324`), jadi kartu bisa kembali.
5. Pemicu hanya dari tindakan **lawan**; Kartu Jaga pemilik tidak menyala di gilirannya sendiri.
6. **Satu balasan, tanpa rantai.** Satu zona = paling banyak satu Kartu Jaga menyala per pemicu, dan selama efeknya
   dijalankan `st.resolving = true` (tidak ada pemicu lain). Kartu Jaga menyala **satu kali** lalu pergi.
7. **Tanpa fase baru.** Kartu Jaga tidak pernah membuka soal; fase tetap `turn/challenge/...`: tidak ada keadaan macet baru.
8. Jurus Pamungkas tidak bisa dijawab Kartu Jaga mana pun (kesempatan bangkit, PRD-92 bagian 4.2).
9. Taktik Kilat tidak bisa dibatalkan Peluit Larangan: Sapu Bersih selalu bisa menjawab.
10. Semua terlihat: kartu di zona dan lencana efeknya terbaca kedua pemain. Tidak ada informasi baru yang disembunyikan.

### 4.2 Momen pemicu dan urutan
```
attack dipilih
  -> [pemicu 'declare']   Sikap Bertahan            (sebelum soal; Bintang jurus tetap dibayar)
  -> soal dibuka, jawaban masuk, damage dihitung
  -> [pemicu 'hitStrong'] Dinding Pantul            (jurus kuat + jawaban benar; sebelum perisai)
  -> [pemicu 'hit']       Jubah Redam               (serangan apa pun yang kena; damage jadi separuh, sebelum perisai)
  -> perisai menyerap, HP dan LP turun
  -> [pemicu 'lethal']    Tameng Terakhir           (bila HP akan 0)
  -> K.O., kondisi dari jurus cepat, giliran berakhir
```
Pemicu lain: `tactic` (lawan memainkan taktik biasa, Arena, atau Alat -> Peluit Larangan; menyala setelah kartu masuk
Buangan dan peristiwa `support` terkirim, sebelum efek jalan); `evolve` (jawaban benar atau Batu Evolusi -> Jerat
Tumbuh); `enter` (lawan **sengaja** memasukkan jagoan: Ayo Ganti, ganti jagoan, Jaring Tarik -> Lubang Licin; maju
karena K.O. tidak memicu, supaya anak tidak dihukum untuk keadaan terpaksa).

### 4.3 Petunjuk yang terlihat (nilai tambah karena terbuka)
Tombol jurus di layar penyerang menampilkan lencana kecil bila Kartu Jaga lawan akan menjawab jurus itu (mis. perisai
bergaris pada jurus kuat bila ada Dinding Pantul). Lencana ini memakai informasi yang sudah terlihat; anak yang belum
membaca tetap mengerti lewat ikon.

### 4.4 Momen pasang, menyala, dan padam (sinematik)
- **Pasang** (<= 0,6 dtk): kartu meluncur dari tangan ke zona (`GCTableFX.fly`, `gc-table-fx.js:50-64`), bingkai
  menyala sekali, aura tipis menetap (transform dan opacity) selama aktif.
- **Menyala** (<= 1,2 dtk total, pita teks ikut paralel): kartu di zona naik ke tengah (skala 1,15, meja meredup ringan,
  0-180 ms), gerak khas kartu (180-900 ms), kartu menyusut ke Buangan (900-1.200 ms).
- **Padam** (kadaluarsa): kartu memudar turun ke Buangan, 300 ms, tanpa pita.
- **Gerak dikurangi**: pasang = kartu muncul memudar (150 ms); menyala = pudar jadi wajah dan nilai berubah, <= 370 ms
  (angka sama dengan `test-poke-signatures`, PRD-94); tanpa `sweep` karena versi gerak-dikurangi memakan 1,1 detik
  (`gym-card.js:1555`); teks ditulis di baris pelatih (`.gc-coach`).

## 5. Tiga belas kartu baru

Jenis: **Kartu Jaga** (7), **Taktik Kilat** (2), **Arena** (2), **Alat** (2). Poin dan angka adalah **nilai awal**; angka
akhir ditetapkan simulasi (bagian 10), seperti PRD-92.

Aturan jenis:
- **Jaga, Arena, Alat**: memakai 1 jatah dari 2 per giliran (`gc-engine.js:270`).
- **Kilat**: tidak memakai jatah, paling banyak **1 Kilat per giliran** (`P.quick`).
- Batas dek (tambahan pada 10 kartu, 20 poin, 2 salinan): paling banyak **3 Kartu Jaga**, **2 Arena**, **2 Alat** total.
  Dek lama tetap sah.

### 5.1 Ringkasan

| # | Nama | Jenis | Poin | Pemicu | Efek (aturan) | Lawan alami |
|---|---|---|---|---|---|---|
| 1 | Dinding Pantul | Jaga | 3 | jurus kuat lawan dijawab benar | Kamu tidak kena apa-apa dan perisai tidak terpakai. Penyerang kena separuh damage itu (dibulatkan ke atas, paling banyak 5; HP tidak di bawah 1) | jurus kecil; Sapu Bersih; tidak menyerang |
| 2 | Sikap Bertahan | Jaga | 3 | lawan memilih serangan apa pun, sebelum soal | Serangan batal (Bintang jurus tetap dibayar), giliran lawan berakhir. Jagoannya **Bertahan** sampai akhir gilirannya berikutnya: tidak bisa menyerang dan kena separuh damage (dibulatkan ke atas) | Gelang Penangkal; Cermin; Penawar; Sapu |
| 3 | Jubah Redam | Jaga | 3 | serangan lawan yang kena, giliran berikutnya | Serangan lawan di giliran berikutnya hanya **50 persen** (dibulatkan ke atas) sebelum perisai. Tidak membatalkan apa pun, jawaban tetap dihitung untuk evolusi | serangan lebih awal; Sapu; Ayo Ganti tak menolong |
| 4 | Jerat Tumbuh | Jaga | 2 | lawan akan berevolusi | Evolusi batal. Jawaban benar itu tidak dihitung untuk evolusi, atau Batu Evolusi terbuang | tidak berevolusi; Sapu |
| 5 | Peluit Larangan | Jaga | 3 | lawan memainkan taktik biasa, Arena, atau Alat | Bayar 2 LP: kartu itu batal dan masuk Buangan, efeknya tidak jalan. Ditolak bila LP <= 2 (Jaga tetap terpasang) | Taktik Kilat tak bisa dibatalkan |
| 6 | Tameng Terakhir | Jaga | 2 | pukulan yang membuat HP jagoanmu 0 | Jagoanmu tersisa 1 HP; LP hanya turun sebanyak HP yang hilang | Segel/Tidur (tidak ada pukulan); racun |
| 7 | Lubang Licin | Jaga | 1 | lawan sengaja memasukkan jagoan | Jagoan yang masuk kena 3 kerusakan (HP tidak di bawah 1; LP ikut turun) | tidak ganti jagoan |
| 8 | Sapu Bersih | Kilat | 2 | dimainkan | Bayar 2 LP: buang **Kartu Jaga lawan**, atau **arena**, atau **alat lawan** (pilih satu). Ditolak bila tak ada target atau LP <= 2 | tidak ada target |
| 9 | Kejar Poin | Kilat | 2 | dimainkan | Hanya bila LP-mu lebih rendah **8 atau lebih** dari lawan: jagoanmu pulih 3 HP dan Bintang +1 | tidak tertinggal (ditolak) |
| 10 | Taman Pemulih | Arena | 2 | dimainkan | Di awal giliran tiap pemain, jagoan aktif yang terluka pulih 1 HP (LP ikut naik seperti Ramuan), dua pihak. Tetap sampai diganti | Arena lain; Sapu; menyerang lebih cepat |
| 11 | Gelanggang Sunyi | Arena | 2 | dimainkan | Kartu Jaga tidak bisa dipasang dan tidak bisa menyala (dua pihak); Kartu Jaga yang terpasang padam dan dibuang | Arena lain; Sapu |
| 12 | Sabuk Tekad | Alat | 3 | dipasang di jagoan aktif | Semua jurus jagoan ini +1. Hilang bila jagoan keluar atau K.O. | Sapu; Jaring Tarik |
| 13 | Gelang Penangkal | Alat | 2 | dipasang di jagoan aktif | Jagoan ini kebal Lumpuh, Disegel, Tidur, Bertahan. Hilang bila jagoan keluar atau K.O. | Sapu; racun dan bakar tetap kena |

Alasan Jubah Redam menjadi Kartu Jaga (bukan taktik biasa): "kurangi serangan musuh giliran berikutnya jadi 50 persen"
persis memenuhi definisi Jaga (dimainkan sekarang, bekerja di giliran lawan, lalu selesai). Sebagai taktik biasa ia akan
berbaur dengan Serbuk Lemas (`gc-cards.js:50`, -2, 1 poin); sebagai Jaga ia punya zona, ikon, dan lawan alami sendiri.
Pembeda dari Sikap Bertahan: Jubah Redam tidak membatalkan serangan dan tidak mengunci jagoan, hanya memangkas; Sikap
Bertahan menghilangkan satu serangan dan satu giliran tetapi pemiliknya ikut kena separuh.

Teks kartu (<= 12 kata): mis. Dinding Pantul "Jurus kuat lawan memantul: dia kena separuhnya." Jubah Redam "Serangan lawan
giliran depan jadi separuh."

### 5.2 Rincian
Konvensi ikon: `viewBox 0 0 64 64`; >= 6 bentuk bertingkat (dasar, bayangan, sorot, aksen, detail kecil); isi datar dengan
garis luar gelap 2,5-3, sama dengan ikon sekarang (`gym-card.js:273-294`); tanpa `<text>`, tanpa emoji, tanpa seni
resmi. Kartu Jaga berbingkai rel merah bata `#8E2A1B` dan pita "JAGA" supaya jenisnya terbaca tanpa membaca. Warna kartu
sudah dicek terhadap pita violet/navy (hue 235-300): semuanya lolos (H 5-209; Jubah Redam `#7A8F2A` H 71).

**1. Dinding Pantul** (`gc-pantul`, `#1F8A9A`, pita "PANTUL")
- Ikon: tameng kristal segi enam dari 7 faset (segi enam tengah + 6 segitiga; nada cyan `#7FD3DE`, `#4FB6C4`, `#1F8A9A`,
  garis `#0E4A55`), sorot putih diagonal di dua faset atas. Dari kiri satu anak panah jingga menabrak permukaan; dari titik
  tabrak keluar anak panah kedua berlawanan arah dengan tiga percikan. Dasar dua kaki batu pendek.
- Menyala: dinding kristal naik di depan jagoan yang diserang (scaleY 0->1, 200 ms); proyektil serangan (efek tipe PRD-94)
  berhenti di dinding, dinding memutih sekali, lalu bayangan proyektil yang sama bergerak mundur ke penyerang (jalur
  ditukar). Penyerang bergetar 6 px, angka -N melayang. 1,15 dtk. Gerak dikurangi: dinding memudar, angka -N, 370 ms.
- Aturan: peristiwa `attack` tetap dikirim (`dmg 0, reflected`), lalu `reflect`; pantulan memakai `hurt()` (lantai 1 HP).
- Titik tuning: pecahan 1/2, batas 5. Karena terlihat, umpan jurus kecil menghindarinya; itu disengaja.

**2. Sikap Bertahan** (`gc-bertahan`, `#C2571A`, pita "BERTAHAN")
- Ikon: tameng bulat berpaku tiga (elips sedikit perspektif, jingga bata) dengan perisai kecil putih di tengah; dua tanda
  kurung emas besar "( )" menekan dari kiri dan kanan; di atasnya anak panah merah patah dua dengan serpihan.
- Menyala: cahaya `windup` penyerang (`gym-card.js:1594`) dibalik: menyusut ke tengah (skala 1.06 -> .9, kecerahan turun)
  sementara dua kurung emas menutup dari sisi kartu; kartu penyerang berputar miring 90 derajat (tampilan "tidak bisa
  menyerang" yang sudah ada) dengan lencana perisai. 1,2 dtk. Gerak dikurangi: kartu langsung miring (informasi), pudar 370 ms.
- Aturan: menaruh kondisi tahan baru `guard` lewat `setCond` (Cermin memantulkan, Penawar dan Ayo Ganti menghapus, Gelang
  menolak). Penyerang langsung mengakhiri gilirannya dan `tickStatus` mengurangi 1 (`gc-engine.js:383-392`), jadi kondisi
  dipasang 2 giliran agar masih berlaku di giliran penyerang berikutnya. Bila kondisi gagal dipasang, serangan **tetap batal**.
  Damage separuh dipakai di `resolveAttack` sebelum perisai; preview menampilkan angka barunya.
- Titik tuning: `GUARD_DIV` (2) dan durasi (2). Bila terlalu kuat: hanya "tidak menyerang 1 giliran" tanpa separuh.

**3. Jubah Redam** (`gc-jubah`, `#7A8F2A`, pita "REDAM")
- Ikon: jubah berlapis bantalan jatuh menyelimuti bahu jagoan (bentuk lonceng, jahitan belah ketupat 3x3, tudung kecil);
  di kiri satu bintang benturan besar yang mengecil menjadi bintang kecil di kanan melewati jubah; di bawah, lingkaran
  terisi separuh (bentuk "50 persen" dari bidang, bukan teks).
- Menyala: jubah terbentang dari atas kartu jagoan (translateY + scaleY, 220 ms), proyektil menghantam dengan cincin kecil
  redup, angka damage mengecil dari N ke N/2 (dua angka: N dicoret, N/2 muncul), jubah mengendap lalu menyusut ke Buangan.
  1,1 dtk. Gerak dikurangi: angka N/2 muncul memudar, 370 ms.
- Aturan: pemicu `hit` pertama di giliran lawan berikutnya; `dmg = ceil(dmg / 2)` sebelum perisai. Menyala sekali.
  Kadaluarsa bila lawan tidak menyerang.
- Seimbang: pada jurus kecil (3-5) hanya -1 sampai -2; pada jurus kuat (8-12) -4 sampai -6. Lawan mengakalinya dengan
  tidak menyerang kuat, tetapi itu tetap menunda mereka satu giliran. Titik tuning: poin (3), pecahan.

**4. Jerat Tumbuh** (`gc-tumbuh`, `#4E8A1F`, pita "JERAT")
- Ikon: jaring tali dari tiga sulur hijau saling silang membungkus satu bibit bertunas (dua daun, satu kuncup emas)
  yang ditarik ke atas oleh panah kecil; empat duri di simpul; garis tanah.
- Menyala: saat cincin evolusi mekar, enam sulur tumbuh dari tepi bawah kartu (skala dari pangkal, opacity) dan melilit;
  cincin evolusi menyusut ke satu titik lalu pecah jadi 8 serpihan daun. 1,1 dtk. Gerak dikurangi: kartu lawan berkedip
  hijau pudar sekali, 370 ms.
- Aturan: evolusi karena jawaban benar -> `A.rights` dikurangi 1; Batu Evolusi tetap terpakai dan Bintang dibayar.
  Hampir selalu menyala (jawaban benar pertama sudah evolusi, `EVO_RIGHTS 1`, `gc-engine.js:66`).

**5. Peluit Larangan** (`gc-peluit`, `#C23B2E`, pita "LARANG")
- Ikon: peluit depan (ruang udara merah, corong persegi, cincin gantung emas) dengan tiga busur suara putih; di belakangnya
  kartu kecil miring dicoret palang diagonal tebal.
- Menyala: kartu lawan yang sedang tampil di tengah (`showcase`) membeku (kecerahan), tiga cincin suara mengembang dari
  zona (scale .4 -> 1.6, opacity); palang diagonal menyapu kartu, kartu retak dua sobekan yang bergeser dan jatuh;
  dua koin LP terbang dari LP pemilik (`GCTableFX.coins`, `gc-table-fx.js:176-185`). 1,2 dtk. Gerak dikurangi: kartu
  lawan memudar jadi abu, "dibatalkan", 370 ms.
- Aturan: ditolak bila LP <= 2 (pola `lowLP`, `gc-engine.js:289`), Jaga tetap terpasang.

**6. Tameng Terakhir** (`gc-tameng`, `#D49A00`, pita "TAHAN")
- Ikon: hati emas dengan retakan bergerigi ditutup pita pengikat emas gelap berpaku dua; di tengah angka "1" besar putih
  dari bentuk jalur (bukan teks); setengah lingkaran tameng di bawah hati.
- Menyala: pada pukulan mematikan, gerak melambat 120 ms (hit-stop), kubah emas setengah lingkaran menyala di atas jagoan,
  bar HP turun ke 0 lalu terpantul ke 1 (skala saja), cincin cahaya mengembang. 1,2 dtk. Gerak dikurangi: kubah muncul
  memudar, HP 1, 370 ms.
- Aturan: kelebihan damage hilang; Pamungkas tidak dijawab Kartu Jaga.

**7. Lubang Licin** (`gc-licin`, `#2E8F6B`, pita "LICIN")
- Ikon: tanah dengan lubang elips gelap berbingkai lendir hijau, dua tetes lendir jatuh dari tepi, jejak kaki tergelincir
  (dua cap bergaris panjang).
- Menyala: elips gelap membuka di dasar kartu yang baru masuk (scaleX 0 -> 1), kartu melorot 10 px lalu memantul, tiga
  tetes lendir terbang (`gc-pt drop`), angka -3. 1,0 dtk. Gerak dikurangi: angka -3 dan kedip hijau pudar, 370 ms.
- Seimbang: sering tidak menyala (lawan tidak ganti jagoan), maka 1 poin; berfungsi sebagai penghalang ganti jagoan.

**8. Sapu Bersih** (`gc-sapu`, `#C77D14`, pita "SAPU")
- Ikon: sapu ijuk dari samping (gagang bergaris emas dua, ikatan merah di leher, 5 helai ijuk), tiga gumpalan debu putih di
  depan sapuan, satu bintang kecil.
- Dimainkan: sapu menyapu melintasi sasaran (translateX 520 ms), tiga debu membuyar; Kartu Jaga sasaran retak dua pecahan
  yang bergeser lalu jatuh ke Buangan pemiliknya; dua koin LP bayar terbang. 1,1 dtk. Gerak dikurangi: sasaran memudar, 370 ms.
- Aturan: `playSup` membawa `target: 'guard' | 'arena' | 'tool'`; `legal()` hanya mengeluarkan target yang ada.

**9. Kejar Poin** (`gc-kejar`, `#B8861B`, pita "KEJAR")
- Ikon: tiga anak tangga naik berwarna emas makin terang, di puncak bintang besar; di bawah ukuran garis LP separuh
  terisi dengan panah emas ke atas.
- Dimainkan: tiga panah naik dari bar LP pemain (translateY, opacity), bar LP berdenyut hangat, "+3", bintang bertambah.
  0,9 dtk. Gerak dikurangi: "+3" memudar.
- Aturan: `check` menolak `'notBehind'` bila `O.lp - P.lp < 8`.

**10. Taman Pemulih** (`gc-taman`, `#3E9B3A`, pita "TAMAN")
- Ikon: petak taman bundar (elips lantai) dengan tanaman bertunas empat daun dan tanda tambah putih di daun tengah,
  pagar rendah di kiri dan kanan, dua kupu-kupu kecil dari bentuk dasar.
- Dimainkan: sinar hijau lembut (`gc-show-rays` yang ada), 8 kelopak daun jatuh pelan melintasi arena (transform dan
  opacity), label arena muncul. 1,2 dtk. Tiap awal giliran: "+1" hijau dan kilau di jagoan yang pulih. Gerak dikurangi:
  label memudar, "+1" tanpa kilau.
- Aturan: di `turnBody` sesudah ambil kartu (`gc-engine.js:415-427`): pulih 1 bila HP < maks.

**11. Gelanggang Sunyi** (`gc-sunyi`, `#5E7F94`, pita "SUNYI")
- Ikon: bel baja dari depan dengan garis coret diagonal tebal, tiga riak melingkar di bawah, lingkaran batu setengah
  terlihat sebagai panggung.
- Dimainkan: riak abu-biru mengembang dari tengah arena ke tepi (scale, opacity, 600 ms); zona Jaga menerima kunci kecil;
  suara meredam 400 ms bila audio aktif. 1,0 dtk. Gerak dikurangi: kunci memudar.
- Aturan: `st.arena.id === 'gc-sunyi'` -> `playSup` Kartu Jaga ditolak `'sunyi'`; saat arena masuk, Kartu Jaga yang
  terpasang dibuang; `springGuard` kembali tanpa efek.

**12. Sabuk Tekad** (`gc-sabuk`, `#D2452B`, pita "SABUK")
- Ikon: sabuk melingkar (jahitan 6 titik) dengan gesper bulat emas besar bergambar zig-zag petir-api merah dan sorot
  kecil kiri atas.
- Dimainkan: kartu terbang dari tangan ke jagoan (`GCTableFX.fly`, 420 ms), pita cahaya emas menyapu kartu jagoan, lalu
  lencana 24 px melekat di sudut kanan atas. 0,9 dtk. Gerak dikurangi: lencana memudar, 150 ms.
- Aturan: `tr.tool = inst`; `preview()` menambah +1 ke `base` (`gc-engine.js:219`); kartu menampilkan angka baru.
- Titik tuning: 4 poin atau +1 hanya jurus kuat bila terlalu kuat.

**13. Gelang Penangkal** (`gc-gelang`, `#2A9D8F`, pita "KEBAL")
- Ikon: cincin pergelangan teal dengan tiga manik, satu permata besar berbentuk perisai putih, dua kilap; di belakang,
  tiga simbol kondisi kecil dicoret (petir, rantai, "Z" dari jalur).
- Dimainkan: cincin teal jatuh dari atas ke kartu jagoan, berputar sekali (rotateZ 360 + scale), berdenyut, menyusut
  menjadi lencana. 0,9 dtk. Gerak dikurangi: lencana memudar.
- Aturan: `condBlock` mengembalikan `'ward'` untuk kondisi tahan (`gc-engine.js:110-115`); `check` Segel menolak sebelum
  bayar, supaya LP tidak hilang percuma.

## 6. Perubahan mesin (`games/gc-engine.js`, `games/data/gc-cards.js`)

### 6.1 Bentuk state (tambahan; semua opsional agar simpanan lama terbaca)
```
P.guard = null | { inst, set: turn }       // Zona Jaga, terbuka
P.quick = 0                                // Kilat yang sudah dimainkan giliran ini
st.arena = null | { id, owner }            // satu arena untuk dua pihak
active.tool = null | inst                  // alat di jagoan aktif (menempel di kartu)
status.cond = 'guard'                      // kondisi tahan baru (Bertahan), masuk HOLD dan COND
st.resolving = false                       // penjaga "tanpa rantai"
```
Simpanan lama: `undefined` dibaca `null`. `E.hash` (`gc-engine.js:738`) ikut memuat `st.arena`; `P.guard` sudah masuk
lewat `st.players`. Tidak ada `view`, `peek`, atau penyaring: semua terlihat.

### 6.2 Kartu dan data
- 13 entri `SUPPORT` baru dengan `kind: 'guard'|'quick'|'arena'|'tool'` dan `cat: 'sup'` (bukan kategori baru, supaya
  `draw1` tetap mengocok Buangan, `gc-engine.js:324`).
- `PTS`: Pantul 3, Bertahan 3, Jubah 3, Jerat 2, Peluit 3, Tameng 2, Licin 1, Sapu 2, Kejar 2, Taman 2, Sunyi 2, Sabuk 3,
  Gelang 2. `deckCheck` menambah kode `'guards'`, `'arenas'`, `'tools'` (batas 3, 2, 2).
- Dek siap pakai baru **Jaga** (18 poin, 10 kartu, 3 Jaga): Dinding Pantul, Jubah Redam, Jerat Tumbuh, Sapu Bersih,
  Ramuan, Cari Kartu x2, Ayo Ganti, Tebak Tipe, Bangkit (3+3+2+2+3+1+1+1+1+1 = 18). Empat dek lama **tidak diubah**
  supaya M1 tetap sebanding; `GYM_STYLE` tidak diubah sampai M3 lolos.

### 6.3 Perintah dan peristiwa
- Kartu Jaga masuk lewat `playSup` (cek baru: zona kosong, bukan Arena Sunyi). Tidak ada perintah baru kecuali `target`
  pada Sapu Bersih. `legal()` mengeluarkan satu perintah per target Sapu yang ada.
- Peristiwa baru: `guardSet {p, card}`, `guardFire {p, card, trig}`, `guardEnd {p, card, why: 'expire'|'swept'|'sunyi'}`,
  `attackCancel {p}`, `reflect {p, amount}`, `arena {id, owner}`, `arenaEnd`, `toolOn {p, card}`, `toolLost {p, card}`.

### 6.4 Titik sisip
| Titik | Lokasi sekarang | Perubahan |
|---|---|---|
| declare | `exec` kasus `attack` (`gc-engine.js:591-593`) | `springGuard(st, 1-pi, 'declare')`. Bila menyala: kurangi Bintang jurus, `attackCancel`, taruh `guard`, `endTurn`; soal tidak dibuka |
| hitStrong | `resolveAttack`, antara `:457` dan `:470` | jurus kuat + benar: `springGuard(.., 'hitStrong')`; Pantul: damage pembela 0, perisai tidak disentuh, `hurt()` penyerang separuh |
| hit | sama | `springGuard(.., 'hit')`; Jubah: `dmg = ceil(dmg / 2)` |
| lethal | setelah `:473` | bila `dmg >= O.active.hp`: `springGuard(.., 'lethal')`; Tameng: `dmg = hp - 1` |
| evolve | `resolveAttack` `:463-467` dan stone `:555` | `springGuard(.., 'evolve')` sebelum `evolveNow`; Jerat melewati evolusi |
| tactic | `exec playSup` sesudah `:533` | `springGuard(.., 'tactic')`; bila batal `return` sebelum efek |
| enter | `exec playMon` `:521-528`, `swapIn` `:542-548`, `pull` `:562-568` | setelah `P.active` terpasang; **bukan** `promote` sesudah K.O. |
| padam | `startTurn` sesudah `:398` | Kartu Jaga milik pemain yang mulai giliran dibuang (`guardEnd expire`) |
| LP 0 | `afterHit` `:489-499` dan `hurt` `:351-358` | periksa LP 0 kedua sisi dan akhiri duel (**memperbaiki G8**) |
| alat keluar | `playMon` swap, `swapIn`, `pull`, K.O. | `dropTool()` ke Buangan pemilik |
| arena | awal `turnBody` (`:415`) | Taman Pemulih pulih 1; Sunyi diperiksa di `check` dan `springGuard` |
| Kilat | `check` `playSup` (`:270`) | `P.quick >= 1` ditolak `'quickLimit'`; Kilat tidak menaikkan `P.played`; `P.quick` direset di `startTurn` |

`springGuard(st, pi, trig, ctx, ev)`: tidak berbuat apa pun bila `st.resolving`, zona kosong, Arena Sunyi, atau pemicu tak
cocok. Bila cocok: `st.resolving = true`, kartu ke Buangan, `P.guard = null`, `guardFire`, efek, `st.resolving = false`.
Satu Kartu Jaga tidak mungkin menyala dua kali. Tidak diubah: `RULES` yang ada, 6 jagoan, HP 14, dua jurus, LP 44,
aturan Pamungkas, perisai, kondisi PRD-92.

## 7. UI

### 7.1 Zona Jaga di HUD
- Satu tombol `.gc-guardslot` di tiap `.gc-hud` (`gym-card.js:969, 976`), di `.gc-hud-row` setelah Bintang; boleh
  membungkus (`flex-wrap`, `gym-card.css:625`). Target >= 48x48 px; isi kartu mini 40x56 menampilkan **ikon dan pita**
  kartu yang aktif (terbuka untuk kedua pemain).
- Tiga keadaan: **kosong** (garis putus, tulisan "Jaga"); **aktif** (kartu mini dengan aura pelan lewat transform/opacity
  dan label "sampai giliranmu" di sisi pemilik); **padam** (ikon kunci bila Gelanggang Sunyi).
- Ketuk = lembar kecil berisi kartu dan aturannya, untuk zona siapa pun (terbuka). Tanpa hover.
- `aria-label`: "Kartu Jaga lawan: Dinding Pantul. Jurus kuat dipantulkan."

### 7.2 Arena, alat, kondisi
- Arena: strip `.gc-arenabar` di tepi atas `.gc-arena` (karena `.gc-field` disembunyikan, `gym-card.css:463`); tinggi
  tampak 32 px, area ketuk >= 48 px; ikon, nama, pemilik; ketuk = aturan.
- Alat: lencana 24 px di sudut kanan atas kartu jagoan; angka serangan kartu ikut (Sabuk +1) karena `cardHTML` membaca
  `a.dmg + evo * EVO_DMG` (`gym-card.js:262-264`), perlu menerima tambahan alat.
- Bertahan: kartu miring 90 derajat seperti kondisi tahan lain (`gym-card.js:37-38`) dengan lencana perisai.
- Lencana petunjuk pada tombol jurus (bagian 4.3).

### 7.3 Layar dek
- 30 kartu; tab penyaring **Semua, Jaga, Kilat, Arena, Alat, Biasa** (6 tab >= 48 px, `role="tablist"`). Ubin menampilkan
  jenis di pita; tambah/kurang 48 px (`gym-card.js:764`).
- Pesan batas: "Paling banyak 3 kartu jaga", "Paling banyak 2 arena", "Paling banyak 2 alat" (`deckSync`,
  `gym-card.js:734-753`). Dek siap pakai di `tdeckRow` (`:725-732`) menjadi lima tombol; teks <= 6 kata.

### 7.4 Larangan gaya pemilik
Tanpa emoji, violet, navy, kaca (glass), neon; tanpa hover-lift; tanpa krem dan pastel; target >= 48 px. Lolos gerbang
violet `tools/qa-prd87-material.mjs:328` (14 warna dicek: `#1F8A9A #C2571A #7A8F2A #4E8A1F #C23B2E #D49A00 #2E8F6B #D2452B
#2A9D8F #3E9B3A #5E7F94 #C77D14 #B8861B #8E2A1B`, tidak ada yang H 235-300).

### 7.5 Jalur ikon
Sekarang: lima peta tangan terpisah tanpa generator dan tanpa gate kelengkapan (bagian 2.3). Usulan:
1. **Satu sumber** `games/data/gc-art.js`: `{ id: { svg, color, ribbon, kind } }` untuk 13 kartu baru; berkas ini menyisipkan
   entrinya ke `SUP_SVG`, `SUP_COLOR`, `SUP_RIB` dan `GCTableFX.KIND` saat dimuat. Tanpa build. Kartu lama tidak dipindah.
2. **Sumber gambar**: SVG buatan tangan menurut konvensi 5.2, dilihat pada 64, 96, 160 px. Papan mockup 13 ikon dan 7
   bingkai Jaga digambar dulu di FigCraft (`figcraft-cli`), diekspor SVG, disetujui pemilik sebelum masuk kode.
3. **Gate `tools/test-gc-art.mjs`** (Node): tiap kartu punya `svg`, `color`, `ribbon`, `KIND` (merah dengan mutasi
   "hapus satu entri"); tiap SVG `viewBox="0 0 64 64"`, >= 6 bentuk, tanpa `<text>`, `<image>`, emoji, <= 4 KB; warna lolos
   pita hue 235-300; `ribbon` <= 12 karakter, teks kartu <= 70 karakter; tidak ada dua SVG identik, tidak ada yang sama
   dengan ikon lama.
4. **Gate tampilan** di `qa-prd100-guard.mjs`: 13 ubin dirender di layar dek, tangkapan layar dilihat sendiri pada 390x844
   dan 844x390, tidak ada teks terpotong.

## 8. AI per tingkat (titik sambung ke PRD-99)

PRD-99 memiliki ukuran kesulitan AI. Kontraknya: `LEVELS[level]` (`gc-engine.js:69`) mendapat knob `guardSet`, `guardRead`.
Nilai awal (boleh diganti PRD-99):

| Perilaku | pemula | penantang | juara |
|---|---|---|---|
| Memasang Kartu Jaga bila punya dan zona kosong | 0,5 | 1 | 1 |
| Memilih Jaga yang cocok dengan keadaan publik (lawan HP rendah -> Tameng; sering jurus kuat -> Pantul; evolusi -> Jerat) | tidak, kartu pertama | sebagian | ya |
| Membaca Kartu Jaga lawan sebelum menyerang (jurus kecil dulu bila Dinding Pantul, tidak menyerang bila Sikap Bertahan dan masih ada jalan lain) | tidak | untuk Pantul | untuk semua |
| Memakai Sapu Bersih pada Jaga lawan | tidak | bila punya jurus kuat | juga alat Gelang yang mengunci |
| Arena dan Alat | seperti kartu lain (`LEVELS.sup`) | sama | sama |

- Tidak ada rahasia: AI membaca zona yang sama dengan yang terlihat anak. Tidak ada cara mengintip karena tidak ada
  yang tersembunyi.
- Adil: AI memakai dek bergaya gym (`GYM_STYLE`, `gc-cards.js:86-88`) dengan anggaran sama (10 kartu, 20 poin).
- Kode: `aiSupport` (`gc-engine.js:649-691`) mendapat cabang Jaga, Arena, Alat, Sapu, Kejar; `ai` (`:693-734`) mendapat
  langkah "baca Jaga lawan" sebelum memilih jurus.

## 9. Hadiah menang: 6 kartu

Permintaan: "kalau menang jangan hanya dapat 3 kartu buat aja dapat 6 kartu". "Kartu" di sini adalah **kartu jagoan
koleksi** (Buku Kartu), bukan kartu taktik.

### 9.1 Kode sekarang
- `result()` (`games/gym-card.js:1907-1926`): hanya bila `st.winner === 0 && !pvp` (`:1916`) lencana disimpan dan
  `S.prize = reward(S.tid)` (`:1920`). Kalah, seri, atau keluar: `S.prize = null` (`:1915`). Dijaga sekali per duel oleh
  `S.resultFor` (`:1910-1911`).
- `reward()` (`:419-423`) memanggil `rewardFrom(t.team, wildSlug)` (`:434-449`): **2** kartu dari tim gym, yang belum
  dimiliki dulu (`:439-441`), ditambah **1** kartu liar dari seluruh database yang belum dimiliki (`:443-445`); tiap kartu
  menambah `album[slug]` (`:446`), lalu `store()` (`:447`). Penanda `wild: i === 2` (`:446`).
- Label amplop "3 kartu" tertulis tetap (`:474`). Baris kartu `.gc-pk-row` (`gym-card.css:1110-1112`): ukuran huruf
  portrait dihitung dari lebar `(100vw - 56px) / 21`, animasi naik hanya sampai anak ke-3 (`:1181-1182`).
- Pemain lawan teman memakai fungsi yang sama: `rewardPvp` (`:426-432`) dan cup (`:1924`); gate `qa-prd81b-album.mjs`
  B18 mengharuskan 3 kartu untuk Lawan Teman (`:27`).
- Penyimpanan per anak: `store()` menulis lewat `avatarScopedSet` (`:161-165`; `games/data/save-engine.js:146`
  `avatarScopedGet`), jadi koleksi terpisah per avatar.
- Gate yang mengunci angka 3: `tools/qa-prd81b-album.mjs` B2 (`:6-8`; `want = Math.min(2, before.unowned) + 1`,
  `pk.cards === 3`, tunggu 3 `.gc-pk-card`) dan B8a.

### 9.2 Perubahan
- `rewardFrom(team, wildSlug, n)` dengan konstanta `REWARD_TEAM = 3`, `REWARD_WILD = 3`. Menang petualangan memanggil dengan
  6 (3 dari tim gym, yang belum dimiliki dulu; 3 liar berbeda dari seluruh katalog, belum dimiliki lebih dulu, tidak sama
  dengan yang sudah terambil di paket itu). Bila tim gym punya kurang dari 3 spesies unik, urutan mengulang seperti sekarang
  (`:440`). Bila katalog hampir habis, liar diambil dari sisa yang belum dimiliki lalu dari semuanya (pola `:444`).
- Penanda `wild: i >= REWARD_TEAM`; benih uji `wildSlug` mengisi liar pertama.
- **Lawan Teman dan cup tetap 3** (parameter bawaan 3). Pemilik hanya menyebut "kalau menang" dalam duel melawan gym;
  bila ingin PvP ikut 6, cukup ubah satu angka (bagian 11 butir 11).
- Label amplop memakai `R.cards.length` ("6 kartu"), bukan teks tetap.
- Tata letak 6 kartu: dua baris tiga di portrait (ukuran huruf dihitung ulang dengan `(100vh - 200px) / 62` selain lebar),
  baris pendek di lanskap; animasi naik sampai anak ke-6; tombol "Buka semua" dan "Selesai" tetap >= 48 px.

### 9.3 Pengaruh pada laju koleksi dan duplikat
- Katalog >= 1.000 spesies (`qa-prd81b-album.mjs` B1, `:4-5`). Kartu baru per kemenangan paling banyak
  `min(3, tim belum dimiliki) + 3` (dulu `min(2, ...) + 1`): 6 dibanding 3.
- Setelah tim sebuah gym sudah dimiliki, tiap kemenangan ulang tetap memberi **3 spesies baru** dari liar (dulu 1): koleksi
  penuh butuh sekitar sepertiga kemenangan (>= ~330 dibanding >= ~1.000, tanpa menghitung tim gym). Tetap tidak realistis
  untuk dituntaskan; yang berubah adalah rasa "selalu dapat sesuatu yang baru".
- Duplikat: slot tim 3 (dulu 2) berarti kemenangan ulang pada gym yang timnya sudah lengkap memberi sampai 3 duplikat.
  Duplikat hanya menaikkan hitungan (`album[slug]`), yang saya temukan dipakai untuk lencana angka `gc-alb-n`
  (`gym-card.js:525`) dan untuk status "dimiliki"; tidak ada kekuatan permainan. Penggunaan lain tidak saya telusuri
  tuntas (`:589`, `:883`, `:696`).
- Waktu buka paket: 6 kartu = 6 ketukan atau satu "Buka semua" (`gym-card.js:487-488`).

### 9.4 Hukum dan bukti (`tools/qa-prd81b-album.mjs` diperbarui, ditambah `qa-prd100-reward.mjs`)
| Kode | Hukum | Bukti | Merah dulu |
|---|---|---|---|
| R1 | Menang duel gym petualangan memberi **tepat 6 kartu**: `S.prize.cards.length === 6`; jumlah seluruh `album[slug]` naik tepat 6; spesies baru = `min(3, tim belum dimiliki) + 3` | seam `GymCard._result()` pada state menang (pola B2, `qa-prd81b-album.mjs:150-163`), baca `GymCard.save().album` | pohon sekarang: 3 (B2 sekarang lulus dengan 3, hukum 6 gagal) |
| R2 | Disimpan per anak: sesudah muat ulang halaman, `album` anak A memuat 6 kartu itu; ganti ke avatar B: album B tidak berubah; kembali ke A: tetap | `page.reload()`, ganti avatar lewat `avatarScopedSet`, bandingkan | - |
| R3 | Kalah, seri, dan keluar tidak memberi apa pun: `S.prize === null`, jumlah album tidak berubah | skenario `winner = 1`, `winner = null`, dan tombol Keluar | - |
| R4 | Satu duel satu hadiah: `_result()` dua kali tetap 6, bukan 12 (`S.resultFor`, `:1910-1911`) | panggil dua kali | mutasi: lepas penjaga -> 12, gagal |
| R5 | Lawan Teman dan cup tetap 3 (B18 tidak berubah) | skenario PvP | - |
| R6 | Layar paket di 390x844, 320x568, 844x390, 1000x657, 1280x800: label amplop "6 kartu"; sesudah sobek 6 `.gc-pk-card` tertutup; semua di dalam layar; tidak ada geser samping; tombol >= 48 px; 6 ketukan nyata membuka semua; lalu "Selesai" dan "Buku Kartu" muncul | puppeteer, ketukan nyata, tangkapan layar dilihat | pohon sekarang: 3 kartu, gagal |
| R7 | Tidak ada kartu ganda dalam satu paket di bagian liar, dan liar belum dimiliki selama masih ada yang belum dimiliki | 500 paket pada album acak | - |
| R8 | Gerak dikurangi: paket tetap terbuka dan terbaca tanpa animasi naik | emulasi `prefers-reduced-motion` | - |

Pembaruan gate lama: B2/B8a dari 3 menjadi 6 (merah bila lupa), B18 tetap 3. Fase 0 (rilis kecil, mandiri dari kartu
taktik) memuat bagian 9 ini lebih dulu.

## 10. Hukum dan bukti (kartu taktik)

Format: hukum, cara bukti, merah dulu (pada pohon lama atau dengan mutasi). Hukum hadiah ada di bagian 9.4.

### 10.1 Mesin (`tools/test-prd100-engine.mjs`, Node, tanpa peramban)
| Kode | Hukum | Bukti | Merah dulu |
|---|---|---|---|
| E1 | 2.000 benih x 3 tingkat x dek acak sah: tiap duel selesai, AI tidak mengirim perintah ilegal, `legal()` tidak kosong di fase giliran, tangan <= 7, Bintang 0-4, HP dan LP tidak negatif | hitungan harus 0 semua | pohon sekarang: kartu baru `unknown` |
| E2 | Satu Kartu Jaga per pemain: percobaan kedua ditolak `'guardFull'`; `P.guard` tidak pernah berisi dua kartu; di awal giliran pemilik zona selalu kosong (kadaluarsa) | invarian tiap langkah, 2.000 duel | mutasi: hapus cek -> gagal; mutasi: jangan buang saat `startTurn` -> gagal |
| E3 | Menyala tepat sekali: `guardFire` per kartu <= 1; sesudahnya `P.guard === null`; tidak ada `guardFire` saat zona kosong; tidak pernah menyala di giliran pemiliknya | hitungan peristiwa | mutasi: jangan kosongkan zona -> gagal |
| E4 | Tanpa rantai: dalam satu pemicu paling banyak satu `guardFire`; efek Kartu Jaga tidak memicu Kartu Jaga lain | `st.resolving` + hitungan | mutasi: lepas penjaga -> gagal |
| E5 | 13 kartu bekerja sesuai 5.1 dengan angka tepat (Pantul separuh, batas 5, perisai utuh, lantai 1 HP; Bertahan batal + Bintang dibayar + Bertahan 2 giliran + separuh; Jubah 50 persen dibulatkan ke atas, sekali, kadaluarsa bila tak diserang; Jerat -1 jawaban; Peluit bayar 2 dan ditolak LP <= 2; Tameng HP 1 dan LP benar; Licin hanya ganti sukarela; Sabuk +1 dan hilang saat keluar; Gelang menolak dan tidak memotong LP Segel; Taman; Sunyi membuang Jaga; Sapu tiga target; Kejar `notBehind`) | 13+ skenario terarah, hitung angka | merah di pohon lama (`unknownCommand`) |
| E6 | Tidak ada informasi tersembunyi baru: tidak ada field state baru yang UI sembunyikan; peristiwa `guardSet` memuat id kartu | pemindaian bentuk state | - |
| E7 | Tidak macet: tidak ada fase baru; 2.000 duel selesai atau berhenti di `MAX_TURNS` dengan `finish`; arena dan alat tidak meninggalkan sisa sesudah K.O.; **rasio duel yang mencapai batas giliran tidak naik lebih dari 5 poin persentase dari dek lama** (mencegah penahanan tanpa akhir) | cek akhir tiap duel | - |
| E8 | **Perbaikan G8**: LP 0 karena racun atau pantulan mengakhiri duel dengan pemenang benar | skenario probe bagian 2.5 dan pantulan | merah di pohon sekarang: `winner null lp0 0` |
| E9 | Keseimbangan: M1 diperluas ke 5 dek (4 lama + Jaga): rata-rata tiap dek 45-55 persen, tiap pasangan 35-65 persen, segitiga lama tetap >= 53 persen; M2 tipe 44-56; M3 gym PRD-81 tetap dalam pita | `test-prd92-engine` yang ada, ditambah kolom Jaga | pohon sekarang tidak punya dek ke-5 (merah) |
| E10 | Tidak mati dan tidak otomatis: tiap kartu baru dimainkan atau menyala di 20-70 persen duel yang memuatnya; mengganti 2 slot dek dasar dengan kartu itu menggeser menang paling banyak 8 poin (pola K5, `test-gym-card-engine.mjs:222`) | simulasi pasangan dek sama dengan dan tanpa kartu | kartu dibuat terlalu kuat sengaja -> gagal |
| E11 | Simpanan lama tanpa `guard`, `arena`, `tool` termuat dan duel selesai | state sintetis lama | - |
| E12 | Dek: batas 3 Jaga, 2 Arena, 2 Alat ditegakkan `deckCheck`; dek lama sah; dek Jaga siap pakai sah (18 poin, 10 kartu) | tes tabel | - |

### 10.2 Peramban nyata (`tools/qa-prd100-guard.mjs`, pola `qa-prd92-tactics.mjs`; ukuran 390x844, 1000x657, 844x390 ditambah 5 ukuran lama)
| Kode | Hukum | Bukti | Merah dulu |
|---|---|---|---|
| U1 | Memasang Kartu Jaga lewat ketukan nyata pada kartu di tangan: zona berubah dari kosong ke aktif dan terbuka (nama terbaca), kartu hilang dari tangan, jatah berkurang 1; ketukan kedua pada Jaga lain: "Kartu Jaga sudah terpasang." | ketuk `.gc-hand .gk`, baca DOM | pohon sekarang tanpa zona -> gagal |
| U2 | Target >= 48 px pada zona Jaga, tab dek, tombol tambah/kurang, area arena; tanpa teks terpotong, tanpa geser samping, tanpa emoji | `getBoundingClientRect` | - |
| U3 | Menyala nyata untuk tiap 7 Kartu Jaga: lawan menyerang -> kartu zona naik -> nama tampil -> nilai efek benar | `GymCard._set` menyiapkan, ketukan nyata untuk aksi pemain, tangkapan layar dilihat | - |
| U4 | Sinematik <= 1,2 dtk (diukur dari simpul efek pertama sampai node terakhir dihapus, per kartu); pasang <= 0,6 dtk; **gerak dikurangi**: keyframes hanya `opacity` (`document.getAnimations()`), <= 370 ms | emulasi `prefers-reduced-motion: reduce` | - |
| U5 | Tanpa node bocor: jumlah node `#gc-fx-layer` sebelum = sesudah | hitung | - |
| U6 | Terbuka: Kartu Jaga lawan terbaca di DOM (nama di `aria-label` dan lembar ketuk); lencana petunjuk tampil pada tombol jurus yang akan dijawab | baca DOM | - |
| U7 | Arena dan alat tampil di 8 ukuran: strip arena terlihat, lencana alat tidak menutup nama atau HP, angka serangan mengikuti Sabuk | DOM + tangkapan | - |
| U8 | Layar dek: 30 kartu, tab menyaring benar, batas "3 jaga, 2 arena, 2 alat" ditegakkan dan pesannya tampil; dek tersimpan dibagikan di duel | ketuk nyata | `qa-prd92-tactics` T3 diperbarui dari 17 ke 30 (merah bila lupa) |
| U9 | Penyerang yang Bertahan miring 90 derajat di 8 ukuran dan tidak bisa menyerang; alasan tampil | seperti PRD-92 T1-T2 | - |
| U10 | Komputer memasang dan memicu Kartu Jaga sesuai tingkat; **0 error halaman** dan konsol | `page.on('pageerror')`, konsol | - |
| U11 | Duel penuh melawan AI dengan dek Jaga di 3 ukuran tanpa macet | main sampai selesai | - |

### 10.3 Regresi wajib tetap hijau
`tools/test-gym-card-engine.mjs`, `tools/test-prd92-engine.mjs`, `tools/qa-prd81-gym-card.mjs`, `tools/qa-prd92-tactics.mjs`
(T3 diperbarui), `tools/qa-prd81b-album.mjs` (B2, B8a diperbarui), `tools/test-poke-signatures.mjs`,
`tools/qa-prd87-material.mjs`. Catatan PRD-92 bagian 9: hukum "HP sebelum benturan" di `qa-prd81-gym-card` hanya menghitung
cincin benturan; cincin efek Kartu Jaga memakai kelas lain agar tidak memicu alarm palsu.

## 11. Risiko dan batas yang jujur

1. **Angka belum teruji.** Poin, pecahan pantulan, batas 5, Licin 3, separuh Bertahan, 50 persen Jubah adalah tebakan
   awal; tidak ada yang dijalankan oleh dokumen ini. Simulasi E9-E10 yang menetapkan dan bisa mengganti kartu.
2. **Keseimbangan lima dek belum diketahui.** Dugaan: dek Jaga kuat lawan Evolusi (Jerat, Jubah), lemah lawan Kendali
   (tidak ada serangan, Kartu Jaga tidak menyala dan kadaluarsa). Itu hipotesis.
3. **Bukan anak sungguhan.** Meta dibuktikan komputer lawan komputer (akurasi .75, 2,5-8 dtk), seperti PRD-92 bagian 7.
4. **Penahanan.** Kartu Jaga terbuka yang kadaluarsa tiap giliran bisa dipakai terus oleh dek berat Jaga; dibatasi 3 Jaga
   per dek, jatah 2 per giliran, `MAX_TURNS 30`, dan hukum E7 (rasio mencapai batas giliran).
5. **Sikap Bertahan memotong serangan sebelum soal.** Anak yang sudah menekan jurus kehilangan kesempatan menjawab.
   Mitigasi: Kartu Jaga terlihat dan lencana petunjuk memberi tahu sebelum mengetuk (4.3). Tetap perlu uji pada anak 5-9.
6. **Beban baca.** 30 kartu di layar dek; tab membantu, tetapi anak 5 tahun belum membaca. Pita jenis, ikon, warna menanggung
   pesan; teks <= 12 kata.
7. **Lonjakan efek.** 13 sinematik baru pada perangkat lemah; transform dan opacity, dihapus sendiri, tetapi fps belum diukur
   (gate manual seperti `qa-poke-cinematic`, PRD-94).
8. **Cacat laten G8** ada di pohon sekarang dan diperbaiki lebih dulu.
9. **AI sudah melihat tangan lawan untuk legalitas** (`gc-engine.js:293`); di luar cakupan PRD ini.
10. **Seni resmi.** Semua ikon dan nama orisinal Indonesia; tanpa nama kartu, seni, atau istilah dagang permainan lain.
11. **Keputusan yang masih bisa diubah pemilik** (nilai awal ada): (a) tanpa kartu tertutup (1.1); bila kelak diinginkan,
    tambahan mode tertutup memerlukan penyaring informasi untuk AI dan PvP satu layar, jadi hanya bila diminta;
    (b) biaya pasang = 1 jatah; (c) Arena tetap sampai diganti; (d) Pamungkas kebal Kartu Jaga; (e) Sapu Bersih bayar 2 LP;
    (f) hadiah 6 kartu hanya untuk menang melawan gym, PvP dan cup tetap 3; (g) 3 kartu tim + 3 liar.
12. Hadiah 6 kartu mempercepat koleksi sekitar tiga kali (bagian 9.3); bila pemilik menganggap Buku Kartu terlalu cepat
    lengkap, ubah `REWARD_WILD`.

## 12. Rencana rilis bertahap

| Fase | Isi | Gerbang selesai |
|---|---|---|
| 0a | Hadiah menang 6 kartu (bagian 9): `rewardFrom` n, label, tata letak, B2/B8a diperbarui, R1-R8 | R1-R8 hijau (merah dulu pada pohon sekarang); regresi 81b hijau |
| 0b | Perbaiki G8 (LP 0 mengakhiri duel); E8 merah dulu lalu hijau | E8 hijau, gate lama hijau |
| 1 | Mesin: Zona Jaga, `springGuard`, Dinding Pantul, Sikap Bertahan, Jubah Redam, Tameng Terakhir, Sapu Bersih; UI belum menampilkan (flag `GUARD_ON` mati) | E1-E8, E10 untuk 5 kartu; simulasi 2.000 duel |
| 2 | UI: Zona Jaga, pasang dan menyala 5 kartu, lencana petunjuk, tab dek, ikon 5 kartu (papan FigCraft disetujui pemilik) | U1-U6, `test-gc-art` untuk 5 kartu |
| 3 | Jaga sisa (Jerat Tumbuh, Peluit Larangan, Lubang Licin) dan Kilat (Kejar Poin) | E5 untuk semua, U3 untuk 7 Kartu Jaga |
| 4 | Alat (Sabuk, Gelang) dan Arena (Taman, Sunyi) + strip arena + lencana alat | E5 lengkap, U7 |
| 5 | AI per tingkat (sambung PRD-99), dek Jaga, M1 lima dek, M3 gym, tuning poin | E9, E10 hijau; pita meta terpenuhi |
| 6 | Poles: ikon final 13 kartu, tangkapan layar semua ukuran, gerak dikurangi, regresi penuh, `sw.js` dan nomor versi | seluruh bagian 10 dan 9.4; 0 error halaman |

Setiap fase dirilis bila gerbangnya hijau; nomor versi diambil saat rilis.


## 13. Hasil (v66.27, 2026-12-21)
- Rilis v66.27 memuat kartu taktik (13 kartu, `games/data/gc-art.js` untuk gambarnya) dan zona Kartu Jaga yang menghadap ke atas.
- Gerbang `tools/qa-prd100-kartu-taktik.mjs` (+ `qa-prd100-browser.mjs`), dipasang di `ci-verify.sh` sesudah PRD-99.
  - Pohon gabungan: 127 lulus, 0 gagal. Bagian mesin saja: 83/0 dalam 43 detik.
  - Merah di origin/main (dijalankan agen): B1 "17 cards (13 with a kind chip: 0), 0 tabs", B2 "0 played", B6 "GymCard.guardMs is not a function".
- Gerbang lama di pohon gabungan: `qa-prd81` 193/0, `qa-prd81b` 36/0, `qa-prd81c` 11/0, `qa-prd99` 83/0.
- Preset dek Jaga disetel ulang menjadi 16 poin, rata-rata 48,5 %; `test-prd92-engine` 29/0.
- Belum dikerjakan:
  - `GYM_STYLE` belum diubah, jadi dek gym komputer belum memakai kartu baru.
  - Lencana petunjuk di tombol serang belum ada.
- v66.28: `qa-prd92-tactics` T3 masih mengharapkan 17 kartu di layar dek, padahal sekarang 17 + 13 = 30. Gerbang sudah diperbarui; hasil 33/0.
- v66.29:
  - **Gym komputer.** `GYM_STYLE` memberi dek Jaga ke gym hantu dan serangga, jadi komputer ikut memakai Kartu Jaga. Bukti di `test-prd92-engine`:
    - M3b merah sebelumnya: "ghost FAIL kendali".
    - M3 tetap dalam pita: pemula 72,6 %, penantang 58,5 %, juara 52,0 %. Total 31/0.
  - **Lencana petunjuk (4.3, U6).** Tombol jurus memakai ikon Kartu Jaga lawan bila kartu itu akan menjawab jurus tersebut (`GCEngine.guardHint`). Gerbang B8 di `qa-prd100-browser`:
    - Merah sebelumnya: "badges on attacks [] (want [1])".
    - Sekarang hijau di 3 ukuran: Pantul hanya pada jurus kuat, Bertahan pada keduanya, Jerat Tumbuh dan tanpa kartu jaga tidak ada lencana.
    - Lencana 30 px, tidak menutup nama atau angka. Tangkapan layar sudah dilihat.
